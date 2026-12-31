import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { collect } from './logs.mjs'

// Protobuf wire reader for Antigravity step and workspace metadata. Skip unrelated
// fields by length. Never select step_payload, titles, or generation bodies.
function field(bytes, number) {
  let i = 0
  function integer() {
    let value = 0, factor = 1
    for (let n = 0; n < 10 && i < bytes.length; n++) {
      const b = bytes[i++]
      value += (b & 127) * factor
      if (b < 128) return value
      factor *= 128
    }
    return NaN
  }
  while (i < bytes.length) {
    const tag = integer(), type = tag % 8
    if (!tag) return
    const match = (tag >>> 3) === number
    if (type === 0) {
      const value = integer()
      if (match) return value
    } else if (type === 2) {
      const size = integer()
      if (!Number.isFinite(size) || i + size > bytes.length) return
      if (match) return bytes.subarray(i, i + size)
      i += size
    } else if (type === 1 || type === 5) i += type === 1 ? 8 : 4
    else return
  }
}

// Model enum families observed in desktop and CLI metadata.
const models = {
  1427: 'gemini-4-carbon', 1530: 'gemini-4-hydrogen',
  1532: 'gemini-4-neon', 1533: 'gemini-4-neon', 1535: 'gemini-4-neon'
}

export function antigravity(metadata, map, meta) {
  const time = field(metadata, 1), usage = field(metadata, 9)
  if (!time || !usage) return
  const timestamp = field(time, 1) * 1000 + Math.floor((field(time, 2) ?? 0) / 1e6)
  const id = field(usage, 1)
  // Field 3 already includes reasoning (9) and visible output (10).
  // Field 2 is fresh input, so cache hits (5) are additive here.
  collect(map, 'Antigravity', null, models[id] ?? (id ? 'Antigravity-' + id : undefined),
    timestamp, field(usage, 2), field(usage, 3), field(usage, 5), field(usage, 4), meta)
}

function openCode(db, map, hasParts) {
  // One message can span several model calls. Use its step-finish rows
  // when present, falling back to the message counters, never both.
  const steps = hasParts ? `
    SELECT message_id AS mid, json_extract(data, '$.tokens') AS t
    FROM part WHERE json_valid(data) AND json_extract(data, '$.type') = 'step-finish'
      AND json_type(data, '$.tokens') = 'object'` : 'SELECT NULL mid, NULL t WHERE 0'
  const rows = db.prepare(`
    WITH steps AS (${steps}),
    calls AS (
      SELECT m.id, json_extract(m.data,'$.path.cwd') AS cwd, json_extract(m.data,'$.sessionID') AS session, json_extract(m.data,'$.modelID') AS model,
        COALESCE(json_extract(m.data,'$.time.completed'), m.time_created) AS stamp,
        COALESCE(s.t, json_extract(m.data, '$.tokens')) AS t
      FROM message m LEFT JOIN steps s ON m.id = s.mid
      WHERE json_valid(m.data) AND json_extract(m.data,'$.role') = 'assistant'
    )
    SELECT id, cwd, session, model, stamp, SUM(json_extract(t, '$.input')) AS fresh,
      SUM(COALESCE(json_extract(t, '$.output'),0) + COALESCE(json_extract(t, '$.reasoning'),0)) AS generated,
      SUM(COALESCE(json_extract(t, '$.cache.read'),0)) AS hits,
      SUM(COALESCE(json_extract(t, '$.cache.write'),0)) AS writes
    FROM calls WHERE t IS NOT NULL GROUP BY id`).all()
  for (const r of rows) {
    const id = createHash('sha256').update(r.id).digest('hex')
    collect(map, 'OpenCode', id, r.model, r.stamp, r.fresh, r.generated, r.hits, r.writes, { cwd: r.cwd, session: r.session })
  }
}

let warned = false
export function database(file, map) {
  const sqlite = process.getBuiltinModule?.('node:sqlite')
  if (!sqlite) {
    if (!warned) console.error('SQLite logs skipped. Use Node.js 22.13+ for local database support.')
    warned = true
    return
  }
  const db = new sqlite.DatabaseSync(file, { readOnly: true })
  try {
    db.exec('PRAGMA busy_timeout=3000')
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(r => r.name)
    if (tables.includes('steps') && tables.includes('trajectory_meta')) {
      const meta = { session: file }
      if (tables.includes('trajectory_metadata_blob')) {
        const blob = db.prepare('SELECT data FROM trajectory_metadata_blob LIMIT 1').get()?.data
        const root = blob && field(blob, 7)
        if (root instanceof Uint8Array) {
          const uri = Buffer.from(root).toString()
          if (uri.startsWith('file:///') && URL.canParse(uri)) {
            try { meta.cwd = fileURLToPath(uri) }
            catch { console.error('Unsupported local workspace URI in conversation metadata.') }
          }
        }
      }
      const rows = db.prepare('SELECT metadata FROM steps WHERE metadata IS NOT NULL')
      for (const { metadata } of rows.all()) antigravity(metadata, map, meta)
    } else if (tables.includes('message')) openCode(db, map, tables.includes('part'))
  } finally {
    db.close()
  }
}
