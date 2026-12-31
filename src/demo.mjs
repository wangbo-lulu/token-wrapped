import { origins } from './scanners/logs.mjs'

const names = ['nebula-cli','pulse-ui','chrono-sync','atlas-docs']
// Deterministic, entirely fictional activity in local calendar time.
export function demo(year) {
  const y = year === 'all' ? 2026 : Number(year)
  let seed = 2026
  const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32)
  const sources = [
    ['Codex CLI', 'gpt-5.4'], ['Claude Code', 'claude-sonnet-4-6'],
    ['Gemini CLI', 'gemini-3.1-pro'], ['OpenCode', 'deepseek-v4-pro'],
    ['Claude Code', 'claude-opus-4-6'], ['Cursor', 'gpt-5.4']
  ]
  const data = []
  for (let d = 1; d <= 366; d++) {
    const day = new Date(y, 0, d)
    if (day.getFullYear() !== y) break
    const weekend = [0, 6].includes(day.getDay())
    if ((d < 118 || d > 169) && random() < (weekend ? .47 : .095)) continue
    const load = (weekend ? .6 : 1) * (.55 + d / 380) * (.35 + random() ** 2 * 2)
    const count = d === 294 ? 260 : Math.round(load * 72)
    for (let n = 0; n < count; n++) {
      const r = random()
      const [tool, model] = sources[r < .39 ? 0 : r < .66 ? 1 : r < .82 ? 2 : r < .91 ? 3 : r < .97 ? 4 : 5]
      const hour = random() < .175 ? random() * 4.7 : 8 + random() * 16
      const timestamp = new Date(y, 0, d, 0, Math.floor(hour * 60)).getTime()
      const focus = Math.floor(day.getMonth()/3)
      const index = n % 4 === 0 ? (d+n/4)%4 : focus
      data.push({
        tool, model, timestamp,
        input_tokens: Math.floor(4800 + random() * 25000),
        output_tokens: Math.floor(200 + random() * 2900),
        cache_read_tokens: Math.floor(27000 + random() * 132000),
        cache_write_tokens: tool === 'Claude Code' ? Math.floor(17000 * random()) : 0
      })
      origins.set(data.at(-1), { cwd: names[index], session: [tool,d,index].join('-') })
    }
  }
  return data
}

export function sampleHistory(year) {
  const langs = [['Rust','Shell'],['TypeScript','CSS'],['Python','SQL'],['Markdown','HTML']]
  const words = ['fix','优化','deploy','test','架构','重构','mobile','automation','auth','UI','debug','build','docs']
  return Array.from({length: 964}, (_,i) => {
    const day = new Date(Date.UTC(year === 'all' ? 2026 : year,0,1+i%365)).toISOString().slice(0,10)
    const index = Math.floor(Number(day.slice(5,7)-1)/3)
    return [names[index], day, words[i%(i%2 ? words.length : 6)], [[10+i%200, i%49, langs[index][i%5 ? 0 : 1]]]]
  })
}
