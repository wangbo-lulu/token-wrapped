import { readdirSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, join, resolve, sep } from 'node:path'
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

function* roots(home) {
  const native = home === homedir()
  const config = native && (process.env.APPDATA || process.env.XDG_CONFIG_HOME) ||
    join(home, process.platform === 'darwin' ? 'Library/Application Support' :
      process.platform === 'win32' ? 'AppData/Roaming' : '.config')
  const codex = native && process.env.CODEX_HOME || join(home, '.codex')
  yield join(codex, 'sessions')
  yield join(codex, 'archived_sessions')
  yield join(native && process.env.CLAUDE_CONFIG_DIR || join(home, '.claude'), 'projects')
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
  for (const editor of ['Code', 'Code - Insiders', 'Cursor', 'VSCodium', 'Windsurf']) {
    for (const ext of ['saoudrizwan.claude-dev', 'rooveterinaryinc.roo-cline']) {
      yield join(config, editor, 'User/globalStorage', ext, 'tasks')
    }
  }
}

function* files(path) {
  for (const entry of entries(path)) {
    if (entry.isDirectory() && !['.git', 'node_modules'].includes(entry.name)) {
      yield* files(join(path, entry.name))
    } else if (entry.isFile()) yield join(path, entry.name)
  }
}

export function scan({ home = process.env.TOKEN_WRAPPED_HOME || homedir(), includeDirs = [] } = {}) {
  const map = new Map(), seen = new Set()
  for (const folder of includeDirs) {
    if (!statSync(folder).isDirectory()) throw new Error('Expected a directory for --include-dir.')
  }
  for (const root of [...roots(home), ...includeDirs.map(p => resolve(p))]) {
    const single = basename(root) === 'opencode.db'
    if (single && !statSync(root, { throwIfNoEntry: false })) continue
    for (const file of single ? [root] : files(root)) {
      const name = basename(file)
      if (seen.has(file)) continue
      seen.add(file)
      if (name.endsWith('.jsonl')) jsonLines(file, map)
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
