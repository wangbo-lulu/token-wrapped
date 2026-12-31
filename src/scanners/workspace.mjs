import { spawnSync } from 'node:child_process'
import { realpathSync, statSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, extname, isAbsolute, join, resolve } from 'node:path'
import { origins } from './logs.mjs'

const languages = {
  ts: 'TypeScript', tsx: 'TypeScript', mts: 'TypeScript', js: 'JavaScript', jsx: 'JavaScript',
  mjs: 'JavaScript', cjs: 'JavaScript', vue: 'Vue', svelte: 'Svelte', py: 'Python', rs: 'Rust',
  css: 'CSS', scss: 'CSS', html: 'HTML', sh: 'Shell', bash: 'Shell', ps1: 'Shell', sql: 'SQL',
  go: 'Go', java: 'Java', c: 'C', h: 'C', cpp: 'C++', cs: 'C#', rb: 'Ruby', php: 'PHP',
  kt: 'Kotlin', swift: 'Swift', dart: 'Dart', md: 'Markdown', lua: 'Lua', zig: 'Zig'
}

const vocabulary = {
  修复: /修复|修正|\b(?:fix(?:ed|es)?|bugfix)\b/i, 优化: /优化|提速|\b(?:perf|optimi[zs]\w*)\b/i,
  上线: /上线|发布|部署|\b(?:deploy|release)\b/i, 实测: /测试|实测|验收|\btests?\b/i,
  架构: /架构|\barchitecture\b/i, 重构: /重构|\brefactor\w*\b/i,
  移动端: /移动端|手机|\bmobile\b/i, 自动化: /自动化|\b(?:ci|automat\w*)\b/i,
  权限: /权限|鉴权|\b(?:auth|permissions?)\b/i, 界面: /界面|布局|\b(?:ui|layout)\b/i,
  排查: /排查|诊断|\bdebug\w*\b/i, 打包: /打包|\b(?:build|bundle)\b/i,
  文档: /文档|\bdocs?\b/i, 数据库: /数据库|\b(?:sql|database)\b/i
}
const rank = counts => Object.fromEntries(Object.entries(counts).sort((a,b) => b[1] - a[1]))
const dayOf = d => [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-')
const stat = p => statSync(p, { throwIfNoEntry: false })

function git(root, ...args) {
  const run = spawnSync('git', ['--no-pager', '-C', root, ...args], {
    windowsHide: true, encoding: 'utf8', maxBuffer: 128 * 1024 * 1024,
    env: { ...process.env, LC_ALL: 'C', GIT_NO_LAZY_FETCH: '1', GIT_OPTIONAL_LOCKS: '0', GIT_ALLOW_PROTOCOL: '' }
  })
  if (run.error || run.status) {
    const reason = run.error?.code || (/not a git repository/.test(run.stderr) ? 'invalid repository' :
      /dubious ownership/.test(run.stderr) ? 'unsafe ownership' : 'exit '+run.status)
    if (reason === 'invalid repository' && args[0] === 'rev-parse') {
      console.error('Unlinked Git worktree skipped. Its session usage remains in overall totals.')
      return null
    }
    throw new Error('Cannot read Git history ('+args[0]+', '+reason+'). Check permissions and local objects.')
  }
  return run.stdout
}

// A linked worktree and its main checkout share history.
function repository(dir) {
  for (let p = dir; p !== dirname(p); p = dirname(p)) {
    const marker = stat(join(p, '.git'))
    if (marker?.isDirectory()) return p
    if (marker?.isFile()) {
      const gitDir = git(p, 'rev-parse', '--git-common-dir')
      if (!gitDir) return null
      const common = resolve(p, gitDir.trim())
      return basename(common) === '.git' ? dirname(common) : p
    }
  }
}

function* discover(dir) {
  if (stat(join(dir, '.git'))) {
    const root = repository(dir)
    if (root) yield root
    return
  }
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory() && !entry.name.startsWith('.') && !['node_modules','vendor','dist','build'].includes(entry.name))
      yield* discover(join(dir, entry.name))
  }
}

function history(root, year, commit) {
  if (!git(root, 'for-each-ref', '--count=1', '--format=%(objectname)')) return
  const range = year === 'all' ? [] : ['--since-as-filter=@' + (new Date(year,0,1)/1000 - 1),
    '--until=@' + (new Date(year+1,0,1)/1000)]
  // NUL delimiters keep tabs/newlines in filenames out of the subject and counts.
  const log = git(root, 'log', '--all', '--no-ext-diff', '--no-textconv', '--no-renames',
    '--no-show-signature', '--numstat', '-z', '--format=%x00%ct%x00%s', ...range)
  for (const entry of log.split('\0\0')) {
    const [ts, title, ...files] = entry.replace(/^\0/, '').split('\0')
    if (!ts) continue
    const date = new Date(Number(ts)*1000)
    if (year !== 'all' && date.getFullYear() !== year) continue
    const changes = []
    for (const file of files) {
      const match = /^\n?(\d+|-)\t(\d+|-)\t([\s\S]+)$/.exec(file)
      if (!match || match[1] === '-') continue
      changes.push([+match[1], +match[2], languages[extname(match[3]).slice(1).toLowerCase()]])
    }
    commit(dayOf(date), title, changes)
  }
}

function alias(index, lang) {
  const letter = 'αβγδεζηθικλμνξοπρστυφχψω'[index] || String(index+1)
  const [zh,en] = ({
    TypeScript: ['全栈工作台','Full-stack lab'], JavaScript: ['交互工坊','Interaction studio'],
    Python: ['自动化引擎','Automation engine'], Rust: ['星核引擎','Stellar engine'],
    HTML: ['光影画布','Light canvas'], CSS: ['光影画布','Light canvas'], Markdown: ['知识星图','Knowledge atlas']
  })[lang] || ['深空计划','Deep space']
  return { zh: zh+' '+letter, en: en+' '+letter }
}

export function workspace(rows, summary, { repos = [], anonymize = false, sample, ledger } = {}) {
  const { year, peakDay, totalTokens } = summary
  const projects = new Map(), paths = new Map(), roots = new Set(), titles = new Set()
  const keywords = {}, spectrum = {}, languageLines = {}
  function words(title, project) {
    if (title) for (const [key,re] of Object.entries(vocabulary)) {
      if (re.test(title)) {
        keywords[key] = (keywords[key] || 0) + 1
        if (project) project.keywords[key] = (project.keywords[key] || 0) + 1
      }
    }
  }
  function activity(root, day) {
    if (!projects.has(root)) projects.set(root, { name: basename(root), days: new Map(), sessions: new Set(),
      tokens: 0, commits: 0, additions: 0, deletions: 0, languages: {}, keywords: {} })
    const p = projects.get(root)
    if (!p.days.has(day)) p.days.set(day, { tokens: 0, commits: 0 })
    return p
  }
  function locate(cwd) {
    if (!isAbsolute(cwd) || /^[\\/]{2}/.test(cwd) || cwd.includes('\0') || !stat(cwd)?.isDirectory()) return
    const dir = realpathSync.native(cwd)
    const root = repository(dir)
    if (root === null) return
    if (root) roots.add(root)
    else if (dir === homedir() || dir === dirname(dir) ||
      !['package.json','Cargo.toml','go.mod','pyproject.toml','pom.xml','requirements.txt','CMakeLists.txt','build.gradle','index.html']
        .some(file => stat(join(dir,file))?.isFile())) return
    return root || dir
  }
  if (!sample) for (const dir of repos) {
    if (!stat(dir)?.isDirectory()) throw new Error('Expected a local directory for --repos.')
    for (const root of discover(realpathSync.native(dir))) roots.add(root)
  }
  function attribute(timestamp,meta,amount) {
    if (!meta) return
    const date = new Date(timestamp)
    if (year !== 'all' && date.getFullYear() !== year) return
    const { cwd, session, title } = meta
    if (typeof cwd === 'string' && !paths.has(cwd)) paths.set(cwd, sample ? cwd : locate(cwd))
    const root = paths.get(cwd), day = dayOf(date)
    const p = root && activity(root, day)
    if (title && !titles.has(session)) { words(title,p); titles.add(session) }
    if (!p) return
    p.tokens += amount
    p.days.get(day).tokens += amount
    if (session) p.sessions.add(session)
  }
  for (const row of rows) attribute(row.timestamp, origins.get(row),
    row.input_tokens + row.output_tokens + row.cache_read_tokens + row.cache_write_tokens + (row.unclassified_tokens || 0))
  if (ledger) for (const {timestamp,meta} of ledger.contexts.values()) attribute(timestamp,meta,0)
  function commit(root, day, title, changes) {
    const p = activity(root, day)
    words(title,p)
    p.commits++
    p.days.get(day).commits++
    for (const [add, del, lang] of changes) {
      p.additions += add
      p.deletions += del
      if (lang) {
        p.languages[lang] = (p.languages[lang] || 0) + 1
        languageLines[lang] = (languageLines[lang] || 0) + add + del
        spectrum[lang] = (spectrum[lang] || 0) + 1
      }
    }
  }
  if (sample) for (const args of sample) commit(...args)
  else for (const root of roots) history(root, year, (...args) => commit(root, ...args))

  const sorted = [...projects.values()].sort((a,b) => b.tokens - a.tokens || b.commits - a.commits)
  const quarters = {}, peak = { project: null, commits: 0, tokens: 0, totalCommits: 0 }
  const leads = (a,b) => !b || a.tokens > b.tokens || (a.tokens === b.tokens && a.commits > b.commits)
  const list = sorted.map(({days,sessions,languages,name,...p}, project) => {
    const periods = {}
    for (const [day, counts] of days) {
      const q = day.slice(0,4) + '-Q' + Math.ceil(Number(day.slice(5,7))/3)
      const period = periods[q] ??= { project, tokens: 0, commits: 0 }
      period.tokens += counts.tokens
      period.commits += counts.commits
      if (day === peakDay?.date) {
        peak.totalCommits += counts.commits
        if (leads(counts, peak)) Object.assign(peak, counts, {project})
      }
    }
    for (const [q,v] of Object.entries(periods)) if (leads(v, quarters[q])) quarters[q] = v
    const langs = rank(languages)
    return { ...p, ...(!anonymize && { name }), alias: alias(project, Object.keys(langs)[0]),
      sessions: sessions.size, activeDays: days.size, share: totalTokens ? p.tokens/totalTokens : 0, languages: langs, keywords: rank(p.keywords) }
  })
  return { projects: list, quarterly: Object.fromEntries(Object.entries(quarters).sort()), peakProject: peak,
    languages: rank(spectrum), languageLines, keywords: rank(keywords), anonymized: anonymize }
}
