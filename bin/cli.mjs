#!/usr/bin/env node
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { scan } from '../src/scanners/index.mjs'
import { stats } from '../src/stats.mjs'
import { inventory } from '../src/scanners/ecosystem.mjs'
import { workspace } from '../src/scanners/workspace.mjs'
import { demo, sampleHistory } from '../src/demo.mjs'
import { render } from '../src/render.mjs'
import { writeStory } from '../src/ai.mjs'

const help = `token-wrapped 2.0.0
  --demo                Use fictional data only
  --year YYYY|all       Calendar year (default: this year)
  --lang en|zh          Language (default: en)
  --theme light|dark    Initial appearance (default: dark)
  --view story|card     Ten scenes or the poster (default: story)
  --anonymize           Remove project names from output
  --ai                  Send rank-only identifiers and aggregates for optional AI writing (HTML only)
  --ai-base-url URL     Chat Completions API base, including /v1
  --ai-model MODEL      Override the writing model
  --repos DIR           Also find Git repositories here (repeatable)
  --include-dir DIR     Add a local log folder (repeatable)
  --out FILE            Write HTML, or JSON with --json
  --no-open             Don't launch a browser
  --json                Print aggregate JSON only
  --help                Show these options`

function options(args) {
  const o = { lang: 'en', theme: 'dark', repos: [], view: 'story', year: new Date().getFullYear(), includeDirs: [] }
  while (args.length) {
    const key = args.shift()
    if (['--demo', '--anonymize', '--no-open', '--json', '--help', '--ai'].includes(key)) {
      o[key.slice(2)] = true
      continue
    }
    if (!['--year', '--repos', '--lang', '--theme', '--view', '--out', '--include-dir', '--ai-base-url', '--ai-model'].includes(key)) {
      throw new Error('Unknown option. Run token-wrapped --help.')
    }
    const value = args.shift()
    if (!value || value.startsWith('--')) throw new Error('Missing value for ' + key)
    if (key === '--include-dir') o.includeDirs.push(value)
    else if (key === '--repos') o.repos.push(resolve(value))
    else o[key.slice(2)] = value
  }
  if (o.year !== 'all') {
    if (!/^[1-9]\d{3}$/.test(o.year)) throw new Error('Use --year YYYY or --year all.')
    o.year = Number(o.year)
  }
  if (!['zh', 'en'].includes(o.lang)) throw new Error('Use --lang zh or --lang en.')
  if (!['light', 'dark'].includes(o.theme)) throw new Error('Use --theme light or --theme dark.')
  if (!['story', 'card'].includes(o.view)) throw new Error('Use --view story or --view card.')
  return o
}

function open(file) {
  const url = pathToFileURL(file).href
  const [program, ...args] = process.platform === 'win32'
    ? ['rundll32.exe', 'url.dll,FileProtocolHandler', url]
    : [process.platform === 'darwin' ? 'open' : 'xdg-open', url]
  const child = spawn(program, args, { stdio: 'ignore', windowsHide: true })
  child.on('error', () => { console.error('Could not launch a browser. Open the HTML file above.') })
  child.on('exit', code => {
    if (code) console.error('Browser exited with code ' + code + '. Open the HTML file above.')
  })
}

function summary(s, lang) {
  const color = process.stdout.isTTY && !('NO_COLOR' in process.env)
  const bold = str => color ? '\x1b[1;36m' + str + '\x1b[0m' : str
  const label = (zh, en) => lang === 'zh' ? zh : en
  const amount = n => n.toLocaleString('en-US')
  const partial = s.unpricedTokens > 0
  const cost = partial && s.unpricedTokens === s.totalTokens ? '—' : '~$' + amount(s.estimatedCostUsd)
  console.log('\n  ' + bold(String(s.year).toUpperCase() + '  AI CODING WRAPPED') + '  /  ' + s.persona[lang])
  console.log('  ' + bold(amount(s.totalTokens)) + ' tokens   ' + cost + ' ' +
    label('公开 API 估值', 'public API estimate'))
  console.log('  ' + s.activeDays + label(' 天活跃', ' active days') + '   ' +
    s.longestStreak + label(' 天最长连肝', '-day streak') + '   ' +
    (s.nightOwl.ratio * 100).toFixed(1) + label('% 深夜', '% at night'))
  if (partial) console.log('  ' + amount(s.unpricedTokens) + label(' tokens 未计价', ' tokens unpriced'))
  if (!s.totalTokens) console.log('  ' + label('未找到用量，可试用 --demo。', 'No usage found. Try --demo.'))
}

async function main() {
  const o = options(process.argv.slice(2))
  if (o.help) return console.log(help)
  // Keep writing credentials out of Git and browser child processes.
  const credentials = { TOKEN_WRAPPED_BASE_URL:process.env.TOKEN_WRAPPED_BASE_URL, TOKEN_WRAPPED_MODEL:process.env.TOKEN_WRAPPED_MODEL }
  for (const key of ['TOKEN_WRAPPED_API_KEY','DEEPSEEK_API_KEY','OPENAI_API_KEY']) {
    credentials[key] = process.env[key]
    delete process.env[key]
  }
  const ledger = inventory(o.year)
  const rows = o.demo ? demo(o.year) : await scan({ ...o, ledger })
  const result = stats(rows, o.year)
  result.ecosystem = ledger.summarize(rows, result.byTool)
  Object.assign(result, workspace(rows, result, { ...o, ledger, sample: o.demo && sampleHistory(o.year) }))
  if (o.ai && !o.json) {
    result.ai = await writeStory(result, o, credentials)
  }
  const content = o.json ? JSON.stringify(result, null, 2) + '\n' : render(result, o)
  if (o.json) process.stdout.write(content)
  if (o.json && !o.out) return
  const file = o.out ? resolve(o.out) : join(mkdtempSync(join(tmpdir(), 'token-wrapped-')), 'index.html')
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, content, { mode: 0o600 })
  if (!o.json) {
    summary(result, o.lang)
    console.log('  ' + file + '\n')
    if (!o['no-open']) open(file)
  }
}

try {
  await main()
} catch (error) {
  console.error('token-wrapped: ' + (error.code ? 'Local scan or output failed (' + error.code + ').' : error.message))
  process.exitCode = 1
}
