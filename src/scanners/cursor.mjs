import { lines } from './project.mjs'
import { collect } from './logs.mjs'

// Cursor's local transcripts don't reliably carry usage. Its CSV export
// does. Project just the named columns (team exports can also list people).
function fields(bytes, columns) {
  const result = []
  let quoted = false, start = 0, index = 0
  for (let i = 0; i <= bytes.length; i++) {
    if (bytes[i] === 34) quoted = !quoted
    if (!quoted && (bytes[i] === 44 || i === bytes.length)) {
      if (!columns || columns.has(index)) {
        result[index] = bytes.toString('utf8', start, i).trim().replace(/^"|"$/g, '')
      }
      index++
      start = i + 1
    }
  }
  return result
}

export function cursor(file, map) {
  let columns, selection
  for (const line of lines(file)) {
    if (!columns) {
      const header = fields(line)
      columns = ['Date', 'Model', 'Input (w/o Cache Write)', 'Output Tokens',
        'Cache Read', 'Input (w/ Cache Write)'].map(name => header.indexOf(name))
      if (columns[2] < 0) columns[2] = header.indexOf('Input Tokens')
      if (columns.slice(0, 4).includes(-1)) return
      selection = new Set(columns)
      continue
    }
    const row = fields(line, selection)
    const [time, model, ...counts] = columns.map(i => i === -1 ? '0' : row[i])
    // "w/ Cache Write" and "w/o Cache Write" are separate buckets.
    collect(map, 'Cursor', null, model, time, ...counts.map(Number))
  }
}
