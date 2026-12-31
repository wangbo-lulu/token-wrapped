#!/usr/bin/env node
import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'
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
import { presets, endpoint, writeStory } from '../src/ai.mjs'

const help = `token-wrapped 2.1.0
  --demo                Use fictional data only
  --year YYYY|all       Calendar year (default: this year)
  --lang en|zh          Language (auto: Chinese for zh locales, otherwise English)
  --theme light|dark    Initial appearance (default: dark)
  --view story|card     Ten scenes or the poster (default: story)
  --anonymize           Remove project names from output
  --ai                  Optional AI writing from aggregates (HTML only, interactive without a key)
  --ai-base-url URL     Chat Completions API base, including /v1
  --ai-model MODEL      Override the writing model
  --repos DIR           Also find Git repositories here (repeatable)
  --include-dir DIR     Add a local log folder (repeatable)
  --out FILE            Write HTML, or JSON with --json
  --no-open             Don't launch a browser
  --json                Print aggregate JSON only
  --help                Show these options`

function options(args) {
  const o = { theme: 'dark', repos: [], view: 'story', year: new Date().getFullYear(), includeDirs: [] }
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
  o.lang ??= /^zh/i.test(process.env.LC_ALL || process.env.LANG || Intl.DateTimeFormat().resolvedOptions().locale) ? 'zh' : 'en'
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

async function guide(o, credentials) {
  const tr = (zh,en) => o.lang === 'zh' ? zh : en
  let hidden = false
  const output = new Writable({
    write(chunk, encoding, done) {
      if (!hidden) process.stderr.write(chunk)
      done()
    }
  })
  const rl = createInterface({ input:process.stdin, output, terminal:true, historySize:0 })
  try {
    let base = o['ai-base-url'], model = o['ai-model']
    if (!base) {
      const choice = (await rl.question(tr(
        '1/2  选择接口：1) DeepSeek（默认）  2) OpenAI  3) 智谱 GLM  4) 本地 Ollama  5) 自定义中转站\n> ',
        '1/2  Choose a provider: 1) DeepSeek (default)  2) OpenAI  3) GLM  4) Local Ollama  5) Custom\n> '
      ))).trim() || '1'
      if (!/^[1-5]$/.test(choice)) throw new Error(tr('请选择 1 到 5。','Choose 1 through 5.'))
      const preset = presets[Number(choice)-1]
      base = preset.base || (await rl.question('Base URL > ')).trim()
      model ||= preset.model || (await rl.question('Model > ')).trim()
      if (!model) throw new Error(tr('请填入模型名称。','Enter a model name.'))
      o['ai-base-url'] = base
      o['ai-model'] = model
    }
    let target
    try { target = endpoint(base) }
    catch { throw new Error(tr('请使用可信的 HTTPS 地址，本机接口也可用 HTTP。','Use a trusted HTTPS URL, or HTTP on localhost.')) }
    if (target.local) return
    process.stderr.write(tr('2/2  粘贴 API Key，仅本次使用，输入隐藏，回车跳过','2/2  Paste API key, hidden for this run only. Enter to skip')+' ('+target.url.host+') > ')
    hidden = true
    credentials.TOKEN_WRAPPED_API_KEY = (await rl.question('')).trim()
    process.stderr.write('\n')
  } finally {
    rl.close()
  }
}

async function main() {
  const o = options(process.argv.slice(2))
  if (o.help) return console.log(help)
  // Keep writing credentials out of Git and browser child processes.
  const credentials = { TOKEN_WRAPPED_BASE_URL:process.env.TOKEN_WRAPPED_BASE_URL, TOKEN_WRAPPED_MODEL:process.env.TOKEN_WRAPPED_MODEL }
  for (const key of ['TOKEN_WRAPPED_API_KEY','DEEPSEEK_API_KEY','OPENAI_API_KEY']) {
    if (o.ai && !o.json) credentials[key] = process.env[key]
    delete process.env[key]
  }
  const ledger = inventory(o.year)
  const rows = o.demo ? demo(o.year) : await scan({ ...o, ledger })
  const result = stats(rows, o.year)
  result.ecosystem = ledger.summarize(rows, result.byTool)
  Object.assign(result, workspace(rows, result, { ...o, ledger, sample: o.demo && sampleHistory(o.year) }))
  if (o.ai && !o.json) {
    if (!credentials.TOKEN_WRAPPED_API_KEY && !credentials.DEEPSEEK_API_KEY && !credentials.OPENAI_API_KEY) {
      o['ai-base-url'] ||= credentials.TOKEN_WRAPPED_BASE_URL
      o['ai-model'] ||= credentials.TOKEN_WRAPPED_MODEL
      if (process.stdin.isTTY) await guide(o, credentials)
    }
    result.ai = await writeStory(result, o, credentials)
    delete credentials.TOKEN_WRAPPED_API_KEY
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
