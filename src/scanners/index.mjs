import { extras, inventory, copilot } from './ecosystem.mjs'
import { readdirSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, join, resolve, sep } from 'node:path'
import { lines, project } from './project.mjs'
import { chatFile, extension, jsonLines } from './logs.mjs'
import { cursor } from './cursor.mjs'
import { database } from './database.mjs'

function entries(path) {
  try {
    return readdirSync(path, { withFileTypes: true })
  } catch (error) {
    if (error.code === 'ENOENT') return []
    throw error
  }
}

function* roots(home, ledger, map) {
  const native = home === homedir()
  const config = native && (process.env.APPDATA || process.env.XDG_CONFIG_HOME) ||
    join(home, process.platform === 'darwin' ? 'Library/Application Support' :
      process.platform === 'win32' ? 'AppData/Roaming' : '.config')
  const codex = native && process.env.CODEX_HOME || join(home, '.codex')
  yield join(codex, 'sessions')
  yield join(codex, 'archived_sessions')
  yield join(codex, 'provider-switcher/backups')
  yield [join(native && process.env.CLAUDE_CONFIG_DIR || join(home, '.claude'), 'projects'), 'Claude Code']
  yield join(home, '.gemini/tmp')
  for (const name of ['antigravity', 'antigravity-cli', 'antigravity-insiders']) {
    yield join(home, '.gemini', name, 'conversations')
  }
  const sessions = join(config, 'orca/agy-sessions')
  for (const dir of entries(sessions)) {
    if (dir.isDirectory()) yield join(sessions, dir.name, 'conversations')
  }
  const data = native && process.env.XDG_DATA_HOME || join(home, '.local/share')
  yield join(data, 'opencode/storage/message')
  yield join(data, 'opencode', 'opencode.db')
  yield join(home, '.cursor/usage')
  yield join(home, '.cline/data/tasks')
  yield* extras(home, config, ledger, map)
}

function* files(path) {
  for (const entry of entries(path)) {
    if (entry.isDirectory() && !['.git', 'node_modules'].includes(entry.name)) {
      yield* files(join(path, entry.name))
    } else if (entry.isFile()) yield join(path, entry.name)
  }
}

export async function scan({ home = process.env.TOKEN_WRAPPED_HOME || homedir(), includeDirs = [], ledger = inventory('all') } = {}) {
  const map = new Map(), seen = new Set()
  for (const folder of includeDirs) {
    if (!statSync(folder).isDirectory()) throw new Error('Expected a directory for --include-dir.')
  }
  const titles = new Map()
  const index = join(home === homedir() && process.env.CODEX_HOME || join(home, '.codex'), 'session_index.jsonl')
  if (statSync(index, { throwIfNoEntry: false })) {
    for (const line of lines(index)) {
      const entry = project(line, { id: 'id', thread_name: 'meta' })
      if (entry?.id) titles.set(entry.id, entry.thread_name)
    }
  }
  for (const source of [...roots(home, ledger, map), ...includeDirs.map(p => resolve(p))]) {
    const [root, tool] = Array.isArray(source) ? source : [source]
    const single = basename(root) === 'opencode.db'
    if (single && !statSync(root, { throwIfNoEntry: false })) continue
    for (const file of single ? [root] : files(root)) {
      const name = basename(file)
      if (seen.has(file)) continue
      seen.add(file)
      if (tool === 'GitHub Copilot' && root.endsWith('chatSessions') && /\.jsonl?(?:\.zst)?$/.test(name)) await copilot(file, ledger)
      else if (/\.jsonl(?:\.zst)?$/.test(name)) await jsonLines(file, map, titles, tool, ledger)
      else if (name === 'ui_messages.json') {
        const roo = /(?:^|[\\/])(?:rooveterinaryinc\.roo-cline|\.?roo(?:[ -]code)?)[\\/]/i.test(file)
        extension(file, roo ? 'Roo Code' : 'Cline', map)
      } else if (/^(session-|msg_).*\.json$/.test(name) ||
          (name.endsWith('.json') && file.includes(sep + 'message' + sep))) chatFile(file, map)
      else if (/^(?:usage|cursor).*\.csv$/i.test(name)) cursor(file, map)
      else if (name === 'opencode.db' || (name.endsWith('.db') &&
        (basename(resolve(file, '..')) === 'conversations' || /^[\da-f-]{36}\.db$/i.test(name)))) {
        database(file, map)
      }
    }
  }
  return [...map.values()]
}
