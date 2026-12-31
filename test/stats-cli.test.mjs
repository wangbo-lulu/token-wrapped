import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { Script } from 'node:vm'
import { compact } from '../src/card.mjs'
import { stats } from '../src/stats.mjs'
import { render } from '../src/render.mjs'

function usage(time, input, model = 'gpt-5.4') {
  return { timestamp: new Date(time).getTime(), tool: 'Codex CLI', model,
    input_tokens: input, output_tokens: 0, cache_read_tokens: 0, cache_write_tokens: 0 }
}

test('calendar filters, streaks, peak and 05:00 boundary use local dates and request share', () => {
  const rows = [
    usage('2025-12-31T23:59', 100), usage('2026-01-01T05:00', 3),
    usage('2026-01-02T00:00', 6), usage('2026-01-02T04:59', 7),
    usage('2026-01-04T23:58', 1)
  ]
  const s = stats(rows, 2026)
  assert.equal(s.totalTokens, 17)
  assert.equal(s.longestStreak, 2)
  assert.equal(s.activeDays, 3)
  assert.deepEqual(s.peakDay, { date: '2026-01-02', tokens: 13 })
  assert.deepEqual(s.nightOwl, { latest: '04:59', ratio: .5 })
  assert.equal(s.dailyMap['2026-01-03'], 0)
  assert.equal(Object.keys(s.dailyMap).length, 365)
  assert.equal(s.persona.zh, '深夜架构师')
  assert.equal(stats(rows, 'all').longestStreak, 3)
  assert.equal(stats(rows, 'all').totalTokens, 117)
  assert.equal(stats([], 2024).nightOwl.latest, null)
  assert.equal(Object.keys(stats([], 2024).dailyMap).length, 366)
})

test('pricing considers all four disjoint buckets and reports unpriced models', () => {
  const time = '2026-02-21T12:00'
  const s = stats([
    { ...usage(time, 1e6, 'claude-sonnet-4-6'), tool: 'Claude Code',
      output_tokens: 1e6, cache_read_tokens: 1e6, cache_write_tokens: 1e6 },
    usage(time, 17, 'unknown-model'), usage(time, 1e6)
  ], 2026)
  assert.equal(s.totalTokens, 5000017)
  assert.equal(s.estimatedCostUsd, 24.55)
  assert.equal(s.unpricedTokens, 17)
  assert.equal(Object.keys(s.byTool)[0], 'Claude Code')
  assert.equal(Object.keys(s.byModel)[0], 'claude-sonnet-4-6')
  assert.equal(s.inputTokens + s.outputTokens + s.cacheReadTokens + s.cacheWriteTokens, s.totalTokens)
})

function cli(...args) {
  return spawnSync(process.execPath, ['bin/cli.mjs', ...args], { encoding: 'utf8' })
}

test('demo JSON is deterministic and does not access the provided log directory', () => {
  const one = cli('--demo', '--json', '--year', '2026', '--include-dir', 'missing-demo-directory')
  const two = cli('--demo', '--json', '--year', '2026')
  assert.equal(one.status, 0, one.stderr)
  assert.equal(one.stdout, two.stdout)
  const data = JSON.parse(one.stdout)
  assert.ok(data.totalTokens > 1e9 && data.activeDays > 200)
  assert.equal(data.unpricedTokens, 0)
  assert.equal(Object.values(data.dailyMap).reduce((a, b) => a + b), data.totalTokens)
})

test('story and card use the same compact numbers in both languages', () => {
  assert.deepEqual(compact(2384974498, true, true), ['23.8', '亿'])
  assert.deepEqual(compact(2384974498, false, true), ['2.38', 'B'])
  assert.deepEqual(compact(29808278, true), ['2981', '万'])
  assert.deepEqual(compact(0, false), ['0', ''])
})

test('CLI defaults to a ten-scene offline story with an executable inline script', t => {
  const dir = mkdtempSync(join(tmpdir(), 'tw-cli-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const output = join(dir, 'demo card.html')
  const result = cli('--demo', '--no-open', '--year', 'all', '--lang', 'zh', '--theme', 'dark', '--out', output)
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /AI CODING WRAPPED.*多脑编排大师/)
  assert.match(result.stdout, /% 深夜/)
  assert.doesNotMatch(result.stdout, /\x1b/)
  const html = readFileSync(output, 'utf8')
  assert.match(html, /lang="zh" data-theme="dark"/)
  assert.match(html, /data-view="story"/)
  assert.deepEqual(Array.from(html.matchAll(/<section id="(\w+)"/g), m => m[1]),
    ['intro', 'first', 'tokens', 'projects', 'spectrum', 'peak', 'night', 'radar', 'team', 'finale'])
  assert.doesNotMatch(html, /prefers-reduced-motion/)
  assert.match(html, /requestAnimationFrame/)
  assert.match(html, /new AudioContext/)
  assert.match(html, /id="motion"/)
  new Script(html.split('<script>')[1].split('</script>')[0])
  assert.match(html, /<canvas width="1200" height="1800"/)
  assert.doesNotMatch(html, /https?:\/\/|fetch\(|XMLHttpRequest|WebSocket/)
  assert.doesNotMatch(render(stats([usage('2026-03-01', 1, '</script><bad>')], 2026)), /<bad>/)
})

test('--view card opens the share card directly and leaves the JSON report unchanged', t => {
  const dir = mkdtempSync(join(tmpdir(), 'tw-view-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const output = join(dir, 'card.html')
  const result = cli('--demo', '--view', 'card', '--no-open', '--out', output)
  assert.equal(result.status, 0, result.stderr)
  const html = readFileSync(output, 'utf8')
  assert.match(html, /data-view="card"/)
  assert.match(html, /<canvas width="1200" height="1800" id="card"/)
  assert.match(html, /id="export"/)
  const json = view => {
    const run = cli('--demo', '--view', view, '--json')
    assert.equal(run.status, 0, run.stderr)
    return JSON.parse(run.stdout)
  }
  assert.deepEqual(json('story'), json('card'))
})

test('bad CLI arguments fail with a useful error', () => {
  const result = cli('--year', 'yesterday')
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /--year YYYY/)
  const invalid = cli('--demo', '--view', 'film')
  assert.notEqual(invalid.status, 0)
  assert.match(invalid.stderr, /--view story or --view card/)
})
test('demo orbits and poster use four fictional projects and CLI masking is irreversible', () => {
  const args = ['--demo','--json','--year','2026','--repos','unused-in-demo']
  const regular = JSON.parse(cli(...args).stdout)
  assert.deepEqual(regular.projects.map(p=>p.name).sort(),['atlas-docs','chrono-sync','nebula-cli','pulse-ui'])
  assert.equal(regular.projects.reduce((sum,p)=>sum+p.tokens,0),regular.totalTokens)
  const masked = JSON.parse(cli(...args,'--anonymize').stdout)
  assert.equal(masked.anonymized,true)
  assert.equal(new Set(masked.projects.map(p=>p.alias.en)).size,4)
  assert.doesNotMatch(render(masked), /atlas-docs|chrono-sync|nebula-cli|pulse-ui/)
})
