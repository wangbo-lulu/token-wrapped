import { readFileSync } from 'node:fs'
import { lines, project } from './project.mjs'

const tokenFields = {
  input_tokens: true, output_tokens: true, cached_input_tokens: true,
  cache_read_input_tokens: true, cache_creation_input_tokens: true,
  cache_write_input_tokens: true, total_tokens: true
}
const tokens = {
  input: true, output: true, thoughts: true, tool: true, cached: true,
  reasoning: true, cache: { read: true, write: true }
}
const message = {
  id: 'id', type: true, model: true, timestamp: true, tokens,
  role: true, modelID: true, time: { created: true, completed: true }
}
const record = {
  ...message, requestId: 'id', message: { id: 'id', model: true, usage: tokenFields },
  payload: {
    type: true, model: true, response_id: 'id', usage: tokenFields,
    info: { total_token_usage: tokenFields, last_token_usage: tokenFields }
  }
}

// A common, disjoint accounting unit. ID digests are used only in the
// in-memory de-duplication map and never become fields of an observation.
export function collect(map, tool, id, model, time, input = 0, output = 0, read = 0, write = 0) {
  const counts = [input, output, read, write]
  if (!counts.every(n => Number.isSafeInteger(n) && n >= 0) || !counts.some(Boolean)) return
  const timestamp = new Date(time).getTime()
  if (time == null || !Number.isFinite(timestamp)) return
  const name = typeof model === 'string'
    ? model.replace(/^(openai|google|anthropic|deepseek|openrouter)\//i, '') : ''
  const row = {
    tool, model: /^[a-z0-9][\w.+-]{0,79}$/i.test(name) ? name : 'Unknown', timestamp,
    input_tokens: input, output_tokens: output, cache_read_tokens: read, cache_write_tokens: write
  }
  const key = tool + ':' + (id || [timestamp, row.model, ...counts].join(','))
  const old = map.get(key)
  // Replayed streaming blocks can carry provisional output counts.
  if (!old || output >= old.output_tokens) map.set(key, row)
}

function codexCounts(u) {
  return [u.input_tokens ?? 0, u.output_tokens ?? 0, u.cached_input_tokens ?? 0,
    u.cache_write_input_tokens ?? 0]
}

function codex(row, state, map) {
  const p = row.payload
  if (row.type === 'turn_context' || row.type === 'session_meta') {
    if (p.model) state.model = p.model
    return
  }
  let counts
  if (row.type === 'token_usage_record' && p.usage) {
    // New rollouts emit a per-response record, followed by a token_count
    // mirror. One file may also contain older, event-only history.
    counts = codexCounts(p.usage)
    state.pending = counts.join()
  } else if (row.type === 'event_msg' && p.type === 'token_count' && p.info) {
    const { total_token_usage: total, last_token_usage: last } = p.info
    if (!total && !last) return
    if (total) {
      const next = codexCounts(total)
      const mark = total.total_tokens ?? next[0] + next[1]
      if (mark === state.mark) return // rate-limit refresh
      counts = last ? codexCounts(last) : mark > state.mark
        ? next.map((n, i) => n - state.previous[i]) : next
      state.mark = mark
      state.previous = next
    } else counts = codexCounts(last)
    const mirror = state.pending === counts.join()
    state.pending = undefined
    if (mirror) return
  } else return
  // Input contains cache hits/writes. Output already includes reasoning.
  const [input, output, read, write] = counts
  collect(map, 'Codex CLI', p.response_id, p.model ?? state.model, row.timestamp,
    input - read - write, output, read, write)
}

function chat(row, map) {
  const { tokens: t, id } = row
  if (!t) return
  if (row.type === 'gemini') {
    // promptTokenCount includes cachedContentTokenCount. Tool prompts
    // and model thoughts are separate components of totalTokenCount.
    collect(map, 'Gemini CLI', id, row.model, row.timestamp,
      (t.input ?? 0) - (t.cached ?? 0) + (t.tool ?? 0),
      (t.output ?? 0) + (t.thoughts ?? 0), t.cached)
  } else if (row.role === 'assistant') {
    collect(map, 'OpenCode', id, row.modelID, row.time?.completed ?? row.time?.created,
      t.input, (t.output ?? 0) + (t.reasoning ?? 0), t.cache?.read, t.cache?.write)
  }
}

export function jsonLines(file, map) {
  const state = {}
  for (const line of lines(file)) {
    if (!line.includes('"usage"') && !line.includes('"token_count"') &&
        !line.includes('"turn_context"') && !line.includes('"session_meta"') &&
        !line.includes('"tokens"')) continue
    const row = project(line, record)
    if (!row) continue
    if (row.payload) codex(row, state, map)
    else if (row.type === 'assistant' && row.message?.usage) {
      // Claude streams multiple blocks with the same message ID.
      // Here cache reads and creations are *additional* to fresh input.
      const m = row.message, u = m.usage
      collect(map, 'Claude Code', m.id || row.requestId, m.model, row.timestamp,
        u.input_tokens, u.output_tokens, u.cache_read_input_tokens, u.cache_creation_input_tokens)
    } else chat(row, map)
  }
}

export function chatFile(file, map) {
  const row = project(readFileSync(file), { ...message, messages: [message] })
  if (!row) return
  if (row.messages) {
    for (const m of row.messages) chat(m, map)
  } else chat(row, map)
}

const request = {
  tokensIn: true, tokensOut: true, cacheReads: true, cacheWrites: true,
  model: true, modelId: true, apiProtocol: true
}

export function extension(file, tool, map) {
  const data = readFileSync(file)
  const rows = project(data, [{ ts: true, say: true, text: 'offset', model: true }])
  if (!rows) return
  for (const row of rows) {
    if (row.say !== 'api_req_started' || !row.text) continue
    // Only inspect the encoded API metadata, never unescape a request body.
    const r = project(data.subarray(...row.text), request, true)
    if (!r) continue
    const model = r.modelId ?? r.model ?? row.model
    const inclusive = r.apiProtocol === 'openai' || /^(openai\/)?(gpt-|o[134]-)/i.test(model)
    const cached = inclusive ? (r.cacheReads ?? 0) + (r.cacheWrites ?? 0) : 0
    collect(map, tool, row.ts, model, row.ts, (r.tokensIn ?? 0) - cached,
      r.tokensOut, r.cacheReads, r.cacheWrites)
  }
}
