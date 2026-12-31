// Snapshot of public USD rates / 1M tokens, standard short context.
// [fresh input, output, cached input, short cache write]. Sources in README.
const prices = [
  [/^gpt-6\.[23]-astra/, [8, 40, .4, 10]],
  [/^gpt-6-astra/, [10, 50, 1, 12.5]],
  [/^gpt-6\.[12]-sol/, [2, 10, .1, 2.5]],
  [/^gpt-6\.1-terra/, [1, 5, .05, 1.25]],
  [/^gpt-5\.6-sol/, [5, 30, .5, 6.25]],
  [/^gpt-5\.6-terra/, [2, 12, .2, 2.5]],
  [/^gpt-5\.5(?!-pro)/, [5, 30, .5, 5]],
  [/^gpt-5\.4-mini/, [.75, 4.5, .075, .75]],
  [/^gpt-5\.4(?!-pro|-nano)/, [2.5, 15, .25, 2.5]],
  [/^gpt-5\.(2|3-codex)(?!-pro)/, [1.75, 14, .175, 1.75]],
  [/^gpt-5(?:\.1)?(?:-codex)?$/, [1.25, 10, .125, 1.25]],
  [/^claude-(?:3-[57]-sonnet|sonnet-4)/, [3, 15, .3, 3.75]],
  [/^claude-opus-4[.-][5678]/, [5, 25, .5, 6.25]],
  [/^claude-opus-4(?:$|[.-]1)/, [15, 75, 1.5, 18.75]],
  [/^claude-haiku-4[.-]5/, [1, 5, .1, 1.25]],
  [/^gemini-4-carbon/, [4, 20, .2, 4]],
  [/^gemini-4-neon/, [3, 15, .15, 3]],
  [/^gemini-4-hydrogen/, [1.5, 7.5, .075, 1.5]],
  [/^gemini-3(?:\.1)?-pro/, [2, 12, .2, 2]],
  [/^gemini-3-flash/, [.5, 3, .05, .5]],
  [/^gemini-2\.5-pro/, [1.25, 10, .125, 1.25]],
  [/^gemini-2\.5-flash(?!-lite)/, [.3, 2.5, .03, .3]],
  [/^deepseek-(v4(?:\.1)?-)?flash/, [.15, .6, .003, .15]],
  [/^deepseek-v4-pro/, [.66, 1.98, .022, .66]]
]

function persona(total, night, tools, streak) {
  if (!total) return { en: 'Blank Canvas', zh: '静待开篇' }
  if (night >= .25) return { en: 'Midnight Architect', zh: '深夜架构师' }
  if (tools >= 4) return { en: 'Model Maestro', zh: '多脑编排大师' }
  if (total >= 1e9) return { en: 'Token Dynamo', zh: 'Token 焚化炉' }
  if (streak >= 14) return { en: 'Evergreen Coder', zh: '稳健常青树' }
  return { en: 'Code Explorer', zh: '代码探险家' }
}

const pad = n => String(n).padStart(2, '0')
const ranked = map => Object.fromEntries([...map].sort(([a, x], [b, y]) => y - x || a.localeCompare(b)))

export function stats(rows, year = new Date().getFullYear()) {
  const tools = new Map(), models = new Map(), days = new Map()
  const dailyTools = new Map(), dailyDetails = {}
  let latestDate, streakEnd
  let totalTokens = 0, inputTokens = 0, outputTokens = 0, cacheReadTokens = 0, cacheWriteTokens = 0
  let unclassifiedTokens = 0, price = 0, unpricedTokens = 0, night = 0, requests = 0, latest = -1
  for (const row of rows) {
    const date = new Date(row.timestamp)
    const y = date.getFullYear()
    if (year !== 'all' && y !== Number(year)) continue
    const { tool, model, input_tokens: input, output_tokens: output,
      cache_read_tokens: read, cache_write_tokens: write } = row
    const extra = row.unclassified_tokens || 0
    unclassifiedTokens += extra
    const total = input + output + read + write + extra
    if (!total) continue
    const day = [y, pad(date.getMonth() + 1), pad(date.getDate())].join('-')
    days.set(day, (days.get(day) || 0) + total)
    if (!dailyTools.has(day)) dailyTools.set(day, new Map())
    const counts = dailyTools.get(day)
    counts.set(tool, (counts.get(tool) || 0) + total)
    tools.set(tool, (tools.get(tool) || 0) + total)
    models.set(model, (models.get(model) || 0) + total)
    totalTokens += total
    inputTokens += input
    outputTokens += output
    cacheReadTokens += read
    cacheWriteTokens += write
    const rate = prices.find(([pattern]) => pattern.test(model.toLowerCase()))?.[1]
    if (rate) price += input * rate[0] + output * rate[1] + read * rate[2] + write * rate[3]
    else unpricedTokens += total

    requests++
    const minute = date.getHours() * 60 + date.getMinutes()
    if (minute < 300) night++
    // Sort the after-midnight portion after 23:59, with a 05:00 cutover.
    const clock = minute < 300 ? minute + 1440 : minute
    if (clock > latest || clock === latest && day > latestDate) latestDate = day
    latest = Math.max(latest, clock)
  }

  let previous, run = 0, longestStreak = 0, peakDay = null
  const dates = [...days.keys()].sort()
  for (const day of dates) {
    // ISO calendar dates represent whole days, even across DST changes.
    const ordinal = Date.parse(day) / 86400000
    run = ordinal === previous + 1 ? run + 1 : 1
    previous = ordinal
    if (run > longestStreak) streakEnd = day
    const [tool, toolTokens] = Object.entries(ranked(dailyTools.get(day)))[0]
    dailyDetails[day] = { tokens: days.get(day), tool, toolTokens }
    longestStreak = Math.max(longestStreak, run)
    if (!peakDay || days.get(day) > peakDay.tokens) peakDay = { date: day, tokens: days.get(day) }
  }
  const dailyMap = {}
  const years = year === 'all' ? new Set(dates.map(d => Number(d.slice(0, 4)))) : [Number(year)]
  for (const y of years) {
    for (let t = Date.UTC(y, 0, 1); t < Date.UTC(y + 1, 0, 1); t += 86400000) {
      const key = new Date(t).toISOString().slice(0, 10)
      dailyMap[key] = days.get(key) ?? 0
    }
  }
  const ratio = requests ? night / requests : 0
  return {
    year, totalTokens, unclassifiedTokens, inputTokens, outputTokens, cacheReadTokens, cacheWriteTokens,
    estimatedCostUsd: Math.round(price / 10000) / 100, unpricedTokens,
    firstDay: dates[0] || null, peakDay, longestStreak, activeDays: dates.length, requests,
    nightOwl: { latest: latest < 0 ? null : pad(Math.floor(latest / 60) % 24) + ':' + pad(latest % 60), ratio },
    dailyDetails, latestDate: latestDate || null, lastDay: dates.at(-1) || null, streakEnd: streakEnd || null,
    dailyMap, byTool: ranked(tools), byModel: ranked(models),
    persona: persona(totalTokens, ratio, tools.size, longestStreak)
  }
}
