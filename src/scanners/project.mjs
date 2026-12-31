import { openSync, closeSync, readSync } from 'node:fs'
import { createHash } from 'node:crypto'

// JSONL can contain multi-megabyte tool responses. Keep raw bytes only for
// the current chunk/line. Never turn a whole log line into a JS string.
export function* lines(file) {
  const fd = openSync(file, 'r')
  const chunk = Buffer.allocUnsafe(256 * 1024)
  const tail = []
  try {
    let n
    while ((n = readSync(fd, chunk)) > 0) {
      const data = chunk.subarray(0, n)
      let start = 0, end
      while ((end = data.indexOf(10, start)) !== -1) {
        const line = data.subarray(start, end)
        yield tail.length ? Buffer.concat([...tail, line]) : line
        tail.length = 0
        start = end + 1
      }
      if (start < n) tail.push(Buffer.from(data.subarray(start)))
    }
    if (tail.length) yield Buffer.concat(tail)
  } finally {
    closeSync(fd)
  }
}

// Walk JSON syntax as bytes. Only scalar leaves explicitly selected by
// the schema are decoded. Unknown subtrees (including keys) stay opaque.
// Some extension records contain JSON encoded inside a JSON string. In that
// mode a delimiter is \" and a literal quote is \\\", so count the slashes.
export function project(bytes, schema, embedded = false) {
  let i = bytes[0] === 239 && bytes[1] === 187 && bytes[2] === 191 ? 3 : 0
  const invalid = () => { throw new SyntaxError('Invalid log record') }
  function space() {
    while (bytes[i] === 32 || bytes[i] === 9 || bytes[i] === 13 || bytes[i] === 10) i++
  }
  function string(mode) {
    if (embedded && bytes[i++] !== 92) invalid()
    if (bytes[i++] !== 34) invalid()
    const start = i
    for (;;) {
      const quote = bytes.indexOf(34, i)
      if (quote < 0) invalid()
      let j = quote
      while (bytes[j - 1] === 92) j--
      i = quote + 1
      if ((quote - j) % (embedded ? 4 : 2) !== Number(embedded)) continue
      const end = quote - Number(embedded)
      if (mode === 'offset') return [start, end]
      if (mode === 'id') return createHash('sha256').update(bytes.subarray(start, end)).digest('hex')
      if (mode === 'meta' ? end - start > 8192 : mode !== true || end - start > 160) return
      const value = bytes.toString('utf8', start, end)
      if (!value.includes('\\')) return value
      return JSON.parse('"' + value + '"')
    }
  }
  function read(rule, depth) {
    if (depth > 256) invalid()
    space()
    const c = bytes[i]
    if (c === 34 || (embedded && c === 92)) return string(rule)
    if (c === 123 || c === 91) {
      const array = c === 91
      const close = array ? 93 : 125
      const keep = rule && typeof rule === 'object' && Array.isArray(rule) === array
      const out = keep ? (array ? [] : Object.create(null)) : undefined
      i++
      space()
      if (bytes[i] !== close) {
        for (;;) {
          if (array) {
            const item = read(keep && rule[0], depth + 1)
            if (keep && item) out.push(item)
          } else {
            const key = string(Boolean(keep))
            space()
            if (bytes[i++] !== 58) invalid()
            const field = keep && Object.hasOwn(rule, key) && rule[key]
            const value = read(field, depth + 1)
            if (field && value !== undefined) out[key] = value
          }
          space()
          if (bytes[i] !== 44) break
          i++
          space()
        }
      }
      if (bytes[i++] !== close) invalid()
      return out
    }
    const start = i
    while (i < bytes.length && bytes[i] > 32 && bytes[i] !== 44 && bytes[i] !== 93 && bytes[i] !== 125) i++
    if (start === i || i - start > 64) invalid()
    const scalar = JSON.parse(bytes.toString('ascii', start, i))
    if (rule === true) return scalar
  }
  try {
    const out = read(schema, 0)
    space()
    if (i !== bytes.length) invalid()
    return out
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error
    // A truncated or damaged record must not hide subsequent valid entries.
    return undefined
  }
}
