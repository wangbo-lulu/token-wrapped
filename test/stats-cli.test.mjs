import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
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

test('CLI writes a self-contained bilingual HTML file and a plain piped summary', t => {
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
  assert.match(html, /<canvas width="1200" height="1500"/)
  assert.doesNotMatch(html, /https?:\/\/|fetch\(|XMLHttpRequest|WebSocket/)
  assert.doesNotMatch(render(stats([usage('2026-03-01', 1, '</script><bad>')], 2026)), /<bad>/)
})

test('bad CLI arguments fail with a useful error', () => {
  const result = cli('--year', 'yesterday')
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /--year YYYY/)
})
