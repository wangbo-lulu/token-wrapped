import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { scan } from '../src/scanners/index.mjs'
import { antigravity } from '../src/scanners/database.mjs'
import { archive } from '../src/scanners/archive.mjs'
import { project } from '../src/scanners/project.mjs'

const stamp = '2026-08-16T10:30:00.000Z'
const ms = Date.parse(stamp)
const jsonl = (...rows) => rows.map(r => typeof r === 'string' ? r : JSON.stringify(r)).join('\n')
function logs(t, files) {
  const home = mkdtempSync(join(tmpdir(), 'tw-check-'))
  t.after(() => rmSync(home, { recursive: true, force: true }))
  for (const [name, data] of Object.entries(files)) {
    const path = join(home, name)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, typeof data === 'string' || Buffer.isBuffer(data) ? data : JSON.stringify(data))
  }
  return home
}
const counts = row => [row.input_tokens, row.output_tokens, row.cache_read_tokens, row.cache_write_tokens]

test('Codex joins old counters and new responses, skips repeated snapshots and damaged lines', async t => {
  const usage = (input_tokens, output_tokens, cached_input_tokens) => ({
    input_tokens, output_tokens, cached_input_tokens, total_tokens: input_tokens + output_tokens,
    reasoning_output_tokens: 2
  })
  const event = (total, last, timestamp = stamp) => ({
    type: 'event_msg', timestamp, payload: { type: 'token_count',
      info: { total_token_usage: total, last_token_usage: last } }
  })
  const call = { ...usage(40, 6, 15), cache_write_input_tokens: 5 }
  const fresh = { timestamp: stamp, type: 'token_usage_record',
    payload: { response_id: 'sample-response', usage: call, model: 'gpt-5.4' } }
  const file = jsonl(
    { type: 'turn_context', payload: { model: 'gpt-5.5', cwd: 'do-not-keep' } },
    event(usage(100, 10, 60)), '{ "usage": , }',
    event(usage(100, 10, 60), usage(100, 10, 60), ms + 1000),
    event(usage(110, 15, 60), undefined, ms + 2000),
    fresh, fresh, event(usage(150, 21, 75), call, ms + 3000),
    event(usage(20, 4, 10), undefined, ms + 4000)
  )
  const home = logs(t, { '.codex/sessions/sample.jsonl': file, '.codex/archived_sessions/copy.jsonl': file })
  const rows = await scan({ home })
  assert.deepEqual(rows.map(counts), [[40, 10, 60, 0], [10, 5, 0, 0], [20, 6, 15, 5], [10, 4, 10, 0]])
  assert.equal(rows[2].model, 'gpt-5.4')
  assert.equal(rows[0].model, 'gpt-5.5')
  assert.equal(rows[3].tool, 'Codex CLI')
})

test('Claude keeps the largest streamed output and never projects content, paths or identifiers', async t => {
  const block = output_tokens => ({
    type: 'assistant', timestamp: stamp, requestId: 'private-keyword',
    message: { id: 'private-id', model: 'claude-sonnet-4-6',
      content: [{ text: 'private text'.repeat(40000), usage: { output_tokens: 9000 } }],
      usage: { input_tokens: 11, output_tokens, cache_creation_input_tokens: 12, cache_read_input_tokens: 27 }
    }
  })
  const raw = jsonl(block(1), block(7), block(2))
  const home = logs(t, { '.claude/projects/log.jsonl': raw })
  const rows = await scan({ home })
  assert.deepEqual(rows, [{ tool: 'Claude Code', timestamp: ms, model: 'claude-sonnet-4-6',
    input_tokens: 11, output_tokens: 7, cache_read_tokens: 27, cache_write_tokens: 12 }])
  const selected = project(Buffer.from(JSON.stringify(block(7))), { message: { model: true } })
  assert.equal(JSON.stringify(selected), '{"message":{"model":"claude-sonnet-4-6"}}')
})

test('Gemini JSON and JSONL migration copies count once, with cache, tools and thinking separated', async t => {
  const msg = { type: 'gemini', timestamp: stamp, model: 'gemini-3.1-pro', id: 'one',
    tokens: { input: 50, output: 4, cached: 48, thoughts: 3, tool: 2, total: 59 } }
  const home = logs(t, {
    '.gemini/tmp/example/chats/session-a.json': { messages: [msg] },
    '.gemini/tmp/example/chats/session-a.jsonl': jsonl({ type: 'user' }, msg, msg)
  })
  const rows = await scan({ home })
  assert.deepEqual(rows.map(counts), [[4, 7, 48, 0]])
  assert.equal(rows[0].tool, 'Gemini CLI')
})

test('OpenCode JSON uses disjoint counters and message IDs', async t => {
  const msg = { role: 'assistant', id: 'one', modelID: 'deepseek-v4-pro', time: { created: ms },
    tokens: { input: 7, output: 9, reasoning: 3, cache: { read: 12, write: 4 }, total: 35 } }
  const home = logs(t, { 'more/msg_a.json': msg, 'more/msg_b.json': msg })
  const rows = await scan({ home, includeDirs: [join(home, 'more')] })
  assert.deepEqual(rows.map(counts), [[7, 12, 12, 4]])
  assert.equal(rows[0].tool, 'OpenCode')
})

test('Cline and Roo read only embedded usage, including escaped quotes and replayed snapshots', async t => {
  const start = { say: 'api_req_started', ts: ms, text: JSON.stringify({
    request: 'ignored "tokensIn":5500', tokensIn: 60, tokensOut: 8, cacheReads: 10,
    cacheWrites: 2, modelId: 'gpt-5.4'
  }) }
  const events = [{ ...start, say: 'text' }, start, start, { ...start, text: '{' }]
  const home = logs(t, { '.cline/data/tasks/1/ui_messages.json': events, 'roo/ui_messages.json': events })
  const rows = await scan({ home, includeDirs: [join(home, 'roo')] })
  assert.deepEqual(rows.map(r => r.tool), ['Cline', 'Roo Code'])
  assert.deepEqual(rows.map(counts), [[48, 8, 10, 2], [48, 8, 10, 2]])
})

test('Cursor CSV handles quoted extra columns and avoids counting overlapping exports twice', async t => {
  const csv = 'Date,User,Model,Input (w/ Cache Write),Input (w/o Cache Write),Cache Read,Output Tokens,Total Tokens\r\n' +
    stamp + ',"discard, me",gpt-5.4,13,11,5,4,33'
  const home = logs(t, { '.cursor/usage/usage.csv': csv, '.cursor/usage/usage-2.csv': csv })
  const rows = await scan({ home })
  assert.deepEqual(rows.map(counts), [[11, 4, 5, 13]])
  assert.equal(rows[0].tool, 'Cursor')
})

test('Antigravity step counts cache once, ignores thinking breakdown and repeated steps', () => {
  const map = new Map()
  // seconds = 1, model enum = 1532. Received 11 = thinking 4 + final 7.
  const metadata = Buffer.from([10, 2, 8, 1, 74, 15, 8, 252, 11, 16, 20, 24, 11, 32, 2, 40, 30, 72, 4, 80, 7])
  for (const data of [metadata, metadata, metadata.subarray(0, 9)]) antigravity(data, map)
  const rows = [...map.values()]
  assert.deepEqual(rows.map(counts), [[20, 11, 30, 2]])
  assert.equal(rows[0].model, 'gemini-4-neon')
  assert.equal(rows[0].timestamp, 1000)
})

const sqlite = process.getBuiltinModule?.('node:sqlite')
test('OpenCode database sums multiple completed steps instead of re-adding its message', { skip: !sqlite }, async t => {
  const home = logs(t, {})
  const db = new sqlite.DatabaseSync(join(home, 'opencode.db'))
  db.exec('CREATE TABLE message(id TEXT, time_created INTEGER, data TEXT); CREATE TABLE part(message_id TEXT, data TEXT)')
  db.prepare('INSERT INTO message VALUES (?,?,?)').run('m', ms, JSON.stringify({
    modelID: 'gpt-5.4', role: 'assistant', tokens: { input: 99, output: 1 }
  }))
  const insert = db.prepare('INSERT INTO part VALUES (?, ?)')
  for (const input of [2, 3]) insert.run('m', JSON.stringify({ type: 'step-finish',
    tokens: { input, output: 1, reasoning: 2, cache: { read: 9, write: 3 } } }))
  db.close()
  const rows = await scan({ home, includeDirs: [home] })
  assert.deepEqual(rows.map(counts), [[5, 6, 18, 6]])
})

// One standard frame, raw blocks. No compressor or local log fixtures required.
function frame(text) {
  const data = Buffer.from(text)
  const header = Buffer.from([0x28,0xb5,0x2f,0xfd,0xa0,0,0,0,0])
  header.writeUInt32LE(data.length,5)
  const blocks = [header]
  for (let i=0; i<data.length; i+=131072) {
    const block = data.subarray(i,i+131072), tag = Buffer.alloc(3)
    tag.writeUIntLE(8*block.length + Number(i+block.length===data.length),0,3)
    blocks.push(tag,block)
  }
  return Buffer.concat(blocks)
}

test('archives share response IDs and legacy counters across roots, with multi-block lines and no final newline', async t => {
  const usage = { input_tokens:80, output_tokens:4, cached_input_tokens:40, cache_write_input_tokens:10 }
  const response = { type:'token_usage_record', timestamp:stamp, payload:{response_id:'id-a',usage} }
  const total = (timestamp,counts,last) => ({ timestamp,type:'event_msg',payload:{
    type:'token_count',info:{total_token_usage:counts,last_token_usage:last} } })
  const old = total(ms-1,{input_tokens:10,output_tokens:1})
  const file = jsonl(old,total(ms,{input_tokens:15,output_tokens:3}),
    response,total(ms+1,{input_tokens:95,output_tokens:7,cached_input_tokens:40,cache_write_input_tokens:10},usage))
  const home = logs(t,{
    '.codex/sessions/a.jsonl': jsonl(response),
    '.codex/provider-switcher/backups/old.jsonl': jsonl(old),
    '.codex/archived_sessions/a.jsonl.zst': frame(file),
    'extra/b.jsonl.zst': frame(jsonl({type:'assistant',timestamp:stamp,message:{
      content:'discarded'.repeat(60000),usage:{input_tokens:3,output_tokens:1}
    }}))
  })
  const rows = await scan({home,includeDirs:[join(home,'extra')]})
  assert.deepEqual(rows.map(counts),[[30,4,40,10],[10,1,0,0],[5,2,0,0],[3,1,0,0]])
  assert.doesNotMatch(JSON.stringify(rows),/discarded|id-a/)
})

test('JS decoder streams compressed matches across blocks and concatenated frames, rejects truncation', async t => {
  // Zstandard compression of "abc" repeated 113000 times followed by "x".
  const sample = Buffer.from('28b52ffda0392c05005c0000186162630100faffe66e084c000008630100fcff3910025500001062780100342c391002','hex')
  const home = logs(t,{'good.zst':Buffer.concat([sample,frame('\nend')]),'bad.zst':sample.subarray(0,-2)})
  const lines = []
  await archive(join(home,'good.zst'),line=>lines.push(line.toString()),'js')
  assert.deepEqual(lines,['abc'.repeat(113000)+'x','end'])
  await assert.rejects(archive(join(home,'bad.zst'),()=>{},'js'),/Cannot decode/)
})
