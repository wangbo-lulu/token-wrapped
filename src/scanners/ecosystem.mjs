import { createHash } from 'node:crypto'
import { existsSync, readdirSync } from 'node:fs'
import { join, basename } from 'node:path'
import { collect, origins } from './logs.mjs'
import { archive } from './archive.mjs'
import { lines, project } from './project.mjs'

export function inventory(year) {
  const tools = new Map(), contexts = new Map()
  const qoderBilled = new Set()
  function detect(tool) {
    if (!tools.has(tool)) tools.set(tool, { sessions: new Set(), days: new Set() })
    return tools.get(tool)
  }
  function activity(tool, session, time, meta) {
    if (!time) return
    const date = new Date(time)
    if (!Number.isFinite(+date) || year !== 'all' && date.getFullYear() !== year) return
    const entry = detect(tool)
    if (session) entry.sessions.add(session)
    entry.days.add(date.toDateString())
    if (meta?.cwd && session) {
      const id = [tool,session,date.toDateString(),meta.cwd].join('\0')
      if (!contexts.has(id)) contexts.set(id,{ timestamp:+date, meta })
    }
  }
  function summarize(rows, byTool) {
    for (const row of rows) activity(row.tool, origins.get(row)?.session, row.timestamp)
    return [...tools].map(([tool, {sessions,days}]) => ({
      tool, sessions: sessions.size, activeDays: days.size, tokens: byTool[tool] ?? null
    })).sort((a,b) => b.tokens - a.tokens || b.activeDays - a.activeDays)
  }
  return { detect, activity, summarize, contexts, qoderBilled }
}

const traces = {
  'Codex CLI': ['.codex'], 'Claude Code': ['.claude'], 'Gemini CLI': ['.gemini/tmp'],
  Antigravity: ['.gemini/antigravity','.gemini/antigravity-cli','@Antigravity'],
  Orca: ['@orca'], Cursor: ['.cursor','@Cursor'], Windsurf: ['.windsurf','@Windsurf','.codeium/windsurf'],
  Cline: ['.cline'], 'Roo Code': ['.roo'], OpenCode: ['.local/share/opencode','.config/opencode','@OpenCode'],
  Trae: ['.trae','.trae-cn','@Trae','@Trae CN'], Qoder: ['.qoder','.qoder-cn','@Qoder','@com.qodercn.app.stable'],
  QoderCLI: ['.qodercli','@Qoder/qodercli'], WorkBuddy: ['.workbuddy','@WorkBuddy'], CodeBuddy: ['.codebuddy','@CodeBuddy'],
  Kiro: ['.kiro','@Kiro'], 'GitHub Copilot': ['.copilot','@github-copilot'], Aider: ['.aider','.aider.chat.history.md','.aider.conf.yml'],
  'Cherry Studio': ['@CherryStudio','@Cherry Studio'], DeepSeek: ['@DeepSeek','@@deepseek-ai/dsh-desktop'],
  Doubao: ['@Doubao','Doubao/chats'], ChatGPT: ['@ChatGPT','@com.openai.chat'], Claude: ['@Claude'],
  Continue: ['.continue'], Zed: ['.config/zed','@Zed']
}
const editors = ['Code','Code - Insiders','Cursor','Windsurf','VSCodium','Trae','Trae CN','Kiro','Qoder']

export function* extras(home, config, ledger, map) {
  for (const [tool, paths] of Object.entries(traces)) {
    if (paths.some(p => existsSync(p.startsWith('@') ? join(config,p.slice(1)) : join(home,p)))) ledger.detect(tool)
  }
  for (const [tool, paths] of Object.entries({
    WorkBuddy: ['.workbuddy/projects'], CodeBuddy: ['.codebuddy/projects'],
    Qoder: ['.qoder-cn/projects','.qoder/projects'], QoderCLI: ['.qodercli/projects','.qodercli/sessions'],
    'GitHub Copilot': ['.copilot/session-state'], Kiro: ['.kiro/sessions'], 'Roo Code': ['.roo/tasks'],
    Trae: ['.trae/sessions','.trae-cn/sessions'], Windsurf: ['.windsurf/sessions'], Cursor: ['.cursor/projects'],
    'Cherry Studio': ['.cherry-studio/sessions']
  })) for (const p of paths) yield [join(home,p),tool]
  for (const app of editors) {
    const user = join(config,app,'User')
    for (const [ext,tool] of [['github.copilot-chat','GitHub Copilot'],['saoudrizwan.claude-dev','Cline'],['rooveterinaryinc.roo-cline','Roo Code']]) {
      const dir = join(user,'globalStorage',ext)
      if (existsSync(dir)) ledger.detect(tool)
      if (tool !== 'GitHub Copilot') yield [join(dir,'tasks'),tool]
    }
    const store = join(user,'workspaceStorage')
    if (existsSync(store)) for (const item of readdirSync(store,{withFileTypes:true})) {
      if (item.isDirectory() && app.startsWith('Code')) yield [join(store,item.name,'chatSessions'),'GitHub Copilot']
    }
  }
  yield [join(config,'orca/background-run-usage'),'Codex CLI']
  for (const child of ['sessions','archived_sessions']) yield [join(config,'orca/codex-runtime-home/home',child),'Codex CLI']
  for (const name of ['com.qodercn.app.stable','com.qoder.app.stable','Qoder','orca','WorkBuddy']) {
    const file = name === 'WorkBuddy' ? join(home,'.workbuddy/workbuddy.db') : join(config,name,name === 'orca' ? 'agent-session-domain.db' : 'main.sqlite')
    if (!existsSync(file)) continue
    const sqlite = process.getBuiltinModule?.('node:sqlite')
    if (!sqlite) { console.error('Desktop activity databases require Node.js 22.13+.'); continue }
    const db = new sqlite.DatabaseSync(file,{readOnly:true})
    try {
      db.exec('PRAGMA busy_timeout=3000')
      const has = (t,c) => db.prepare('SELECT 1 FROM pragma_table_info(?) WHERE name=?').get(t,c)
      if (name === 'WorkBuddy' && has('sessions','last_activity_at')) {
        // 'session_usage.used' is a context snapshot. Never add it to per-call usage.
        for (const r of db.prepare('SELECT id,cwd,created_at,last_activity_at FROM sessions').all()) {
          const session = createHash('sha256').update(r.id).digest('hex')
          for (const time of [r.created_at,r.last_activity_at])
            ledger.activity('WorkBuddy',session,time,{session,cwd:r.cwd})
        }
      }
      if (has('journal_items','turn_completed_at')) {
        // Orca hosts native providers. Its journal is evidence of activity only.
        for (const r of db.prepare('SELECT DISTINCT session_id,turn_completed_at FROM journal_items WHERE turn_completed_at>0').all())
          ledger.activity('Orca',r.session_id,r.turn_completed_at)
      }
      if (has('chat_session_messages','session_id')) {
        const total = has('chat_session_messages','turn_total_tokens') ? 'MAX(m.turn_total_tokens)' : 'NULL'
        const rows = db.prepare('SELECT m.session_id AS session,m.turn_id AS turn, MAX(m.created_at) AS stamp,' +
          total + ' AS total,s.cwd FROM chat_session_messages m JOIN chat_sessions s USING(session_id) GROUP BY m.session_id, m.turn_id').all()
        for (const r of rows) {
          const session = createHash('sha256').update(r.session).digest('hex')
          ledger.activity('Qoder',session,r.stamp,{session,cwd:r.cwd})
          // A turn total has no trustworthy input/output breakdown or price.
          if (r.total > 0 && r.turn != null) {
            ledger.qoderBilled.add(session)
            collect(map,'Qoder',session+':'+r.turn,'Unknown',r.stamp,0,0,0,0,
              { session, cwd:r.cwd },r.total)
          }
        }
      }
    } finally { db.close() }
  }
}

// VS Code chat journals store the creation and last-message dates in the header.
export function copilot(file, ledger) {
  const schema = { creationDate:true, lastMessageDate:true }
  let found = false
  function parse(line) {
    if (found) return
    const header = project(line,{...schema,v:schema})
    if (!header) return
    const data = header.v || header
    for (const stamp of [data.creationDate,data.lastMessageDate]) ledger.activity('GitHub Copilot',basename(file),stamp)
    found = true
  }
  if (file.endsWith('.zst')) return archive(file, parse)
  for (const line of lines(file)) {
    parse(line)
    if (found) break
  }
}
