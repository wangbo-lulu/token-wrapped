export function compact(n, zh, hero = false) {
  const scale = zh ? [[1e8, '亿'], [1e4, '万']] : [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']]
  const [k, unit] = scale.find(([v]) => n >= v) || [1, '']
  const amount = n / k
  const places = k === 1 || (!hero && amount >= 100) ? 0 : hero && amount < 10 ? 2 : 1
  return [amount.toFixed(places), unit]
}

// This function is also the offline renderer embedded in each HTML file.
// All measurements use the actual 1200 × 1500 export pixel grid.
export function drawCard(canvas, s, lang, theme) {
  const g = canvas.getContext('2d')
  const dark = theme === 'dark', zh = lang === 'zh'
  const tr = (cn, en) => zh ? cn : en
  const paper = dark ? '#121826' : '#FFFFFF'
  const ink = dark ? '#F9FAFF' : '#111827'
  const muted = dark ? '#ADBBCF' : '#58677D'
  const blue = dark ? '#8DBBFF' : '#1D4ED8'
  const gold = dark ? '#FFC477' : '#D97706'
  const section = dark ? '#1A2333' : '#F5F7FB'
  const rule = dark ? '#303C51' : '#DFE5EF'
  const heat = dark ? ['#222D41', '#2A4871', '#396CBB', '#659FFF', '#B8DCFF']
    : ['#ECF0F6', '#CFDFFC', '#91B7FB', '#4E84EE', '#1D4ED8']
  const font = 'Arial, "Helvetica Neue", "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif'
  const months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
  const year = s.year === 'all' ? Number(Object.keys(s.dailyMap).at(-1)?.slice(0, 4) || new Date().getFullYear()) : s.year
  const period = s.year === 'all' ? 'ALL TIME' : year
  const label = period + '  AI CODING WRAPPED'
  const money = n => n.toLocaleString('en-US', { maximumFractionDigits: n < 10 ? 2 : 0 })
  function rect(x, y, w, h, r, color) {
    g.beginPath()
    g.roundRect(x, y, w, h, r)
    g.fillStyle = color
    g.fill()
  }
  function text(str, x, y, size, weight = 500, color = ink, align = 'left', width = 1100, spacing = 0) {
    g.font = weight + ' ' + size + 'px ' + font
    g.letterSpacing = spacing + 'px'
    g.textAlign = align
    g.fillStyle = color
    if (g.measureText(str).width > width) {
      size = Math.max(20, Math.floor(size * width / g.measureText(str).width))
      g.font = weight + ' ' + size + 'px ' + font
      if (g.measureText(str).width > width) {
        while (str.length && g.measureText(str + '…').width > width) str = str.slice(0, -1)
        str += '…'
      }
    }
    g.fillText(str, x, y)
    return g.measureText(str).width
  }
  function icon(path, x, y, color, scale = 1, stroke = 2) {
    g.save()
    g.translate(x, y)
    g.scale(scale, scale)
    g.strokeStyle = color
    g.lineWidth = stroke
    g.lineJoin = g.lineCap = 'round'
    g.stroke(new Path2D(path))
    g.restore()
  }
  function orbit() {
    // A twisted ring of fine elliptical contours, with a single amber satellite.
    g.save()
    g.translate(912, 331)
    g.rotate(-.42)
    const tau = 2 * Math.PI
    for (let i = 0; i < 86; i++) {
      const a = i * tau / 86
      const x = 130 * Math.cos(a)
      const y = 73 * Math.sin(a)
      const tilt = a * 1.5 + .35
      g.strokeStyle = dark ? 'rgba(132,184,255,.76)' : 'rgba(29,78,216,.79)'
      g.lineWidth = 2.15
      g.beginPath()
      g.ellipse(x, y, 84, 36, tilt, 0, tau)
      g.stroke()
    }
    g.restore()
    rect(1050, 191, 28, 28, 14, gold)
  }
  rect(0, 0, 1200, 1500, 0, paper)
  // Masthead
  g.save()
  g.translate(76, 58)
  g.transform(1, 0, -.31, 1, 0, 0)
  for (let i = 0; i < 3; i++) rect(i * 16, 0, 11, 40, 2, i === 2 ? gold : blue)
  g.restore()
  text(label, 144, 89, 27, 700, ink, 'left', 654, 2.3)
  const badge = s.persona[lang]
  const badgeWidth = (zh ? 28 : 15) * badge.length + 88
  rect(1136 - badgeWidth, 46, badgeWidth, 64, 32, dark ? '#1E3151' : '#EDF3FF')
  icon('M12 1 Q13 11 23 12 Q13 13 12 23 Q11 13 1 12 Q11 11 12 1Z',
    1156 - badgeWidth, 63, blue, 1.25)
  text(badge, 1136 - badgeWidth / 2 + 18, 88, 27, 700, blue, 'center', badgeWidth - 70)
  rect(64, 143, 1072, 2, 1, rule)
  orbit()
  text(tr('累计 Token', 'TOTAL TOKENS'), 66, 222, zh ? 32 : 26, 700, muted, 'left', 540, zh ? 0 : 2.2)
  const [value, unit] = compact(s.totalTokens, zh, true)
  const size = text(value, 56, 389, 184, 700, ink, 'left', unit ? 506 : 628, -7)
  text(unit, 76 + size, 387, zh ? 84 : 116, 700, blue, 'left', 124)
  const partial = s.unpricedTokens > 0
  const estimate = partial && s.unpricedTokens === s.totalTokens ? '—' :
    '~$' + money(s.estimatedCostUsd)
  const costWidth = text(estimate, 66, 465, 49, 700, blue, 'left', 330, -1)
  text(partial ? tr('已知模型 API 估值', 'API estimate · partial') : tr('按公开 API 单价估算', 'Estimated API value'),
    86 + costWidth, 462, 27, 500, muted, 'left', 595 - costWidth)

  // Four comparable metrics, in reading order.
  const peak = s.peakDay, night = s.nightOwl
  const peakDate = peak?.date.split('-').map(Number)
  const when = peak ? tr(peakDate[1] + ' 月 ' + peakDate[2] + ' 日', months[peakDate[1] - 1] + ' ' + peakDate[2]) : '—'
  const items = [
    [tr('单日峰值', 'Peak day'), peak ? compact(peak.tokens, zh).join('') : '—', when,
      'M2 19 9 6 13 13 16 9 22 19Z'],
    [tr('最长连肝', 'Best streak'), String(s.longestStreak), tr('连续活跃天数', 'days in a row'),
      'M12 2 C13 9 4 10 5 16 A7 7 0 0 0 19 16 Q20 11 16 8 Q16 12 13 12 Q16 7 12 2Z'],
    [tr('活跃天数', 'Active days'), String(s.activeDays), tr('有记录的天数', 'days coding'),
      'M4 5H20V21H4Z M8 3V7 M16 3V7 M4 10H20 M9 15L11 17L15 13'],
    [tr('深夜占比', 'Night owl'), (100 * night.ratio).toFixed(1) + '%', tr('最晚 ', 'Latest ') + (night.latest || '—'),
      'M19 16A9 9 0 0 1 8 4A9 9 0 1 0 19 16Z M17 3V9 M14 6H20']
  ]
  rect(64, 524, 1072, 190, 26, section)
  items.forEach(([title, number, detail, glyph], i) => {
    const x = 98 + 268 * i
    if (i) rect(x - 34, 559, 2, 120, 1, rule)
    icon(glyph, x, 555, i === 1 || i === 3 ? gold : blue, 1.28, 1.85)
    text(title, x + 42, 580, 26, 600, muted, 'left', 169)
    text(number, x, 644, 51, 700, ink, 'left', 211, -1.3)
    text(detail, x + 1, 682, 23, 500, muted, 'left', 212)
  })

  const dates = Object.keys(s.dailyMap).filter(day => day.startsWith(year + '-'))
  const values = dates.map(day => s.dailyMap[day]).filter(Boolean).sort((a, b) => a - b)
  const title = tr('每日用量', 'Daily activity')
  text((s.year === 'all' ? year + '  ' : '') + title, 64, 798, 35, 700, ink, 'left', 660, -.6)
  text(tr('少', 'Less'), 901, 796, 22, 500, muted, 'right')
  heat.forEach((color, i) => rect(919 + i * 27, 778, 21, 21, 5, color))
  text(tr('多', 'More'), 1064, 796, 22, 500, muted)
  // Monday-first weeks, with partial weeks preserved on both ends.
  const offset = (new Date(Date.UTC(year, 0, 1)).getUTCDay() + 6) % 7
  const step = 1076 / (Math.ceil((dates.length + offset) / 7) || 53)
  const cells = []
  dates.forEach((day, index) => {
    const n = s.dailyMap[day], col = Math.floor((index + offset) / 7)
    const x = Math.round(64 + col * step), y = 875 + ((index + offset) % 7) * 20
    if (day.endsWith('-01')) {
      const month = Number(day.slice(5, 7))
      text(tr(month + '月', months[month - 1]), x, 854, 22, 500, muted)
    }
    const level = n ? 1 + [.25, .5, .75].filter(q => n >= values[Math.floor(values.length * q)]).length : 0
    rect(x, y, 16, 16, 3.5, heat[level])
    cells.push({ x, y, day, n })
  })
  if (!values.length) {
    rect(64, 870, 1072, 146, 14, section)
    text(tr('暂无用量记录', 'No usage recorded'), 600, 950, 32, 600, muted, 'center')
    cells.length = 0
  }

  function bars(x, title, groups, color) {
    text(title, x, 1106, 35, 700, ink, 'left', 490, -.5)
    Object.entries(groups).slice(0, 3).forEach(([name, count], i) => {
      const y = 1173 + 85 * i
      const ratio = count / s.totalTokens
      const display = name === 'Unknown' ? tr('未标明型号', 'Unknown') : name
      text(display, x, y, 28, 600, ink, 'left', 362)
      text((ratio * 100).toFixed(1) + '%', x + 488, y, 25, 600, muted, 'right')
      rect(x, y + 17, 488, 12, 6, rule)
      rect(x, y + 17, Math.max(5, Math.round(ratio * 488)), 12, 6, color)
    })
  }
  bars(64, tr('常用工具', 'Top tools'), s.byTool, blue)
  bars(648, tr('常用模型', 'Top models'), s.byModel, dark ? '#B7C6DE' : '#42536F')
  rect(599, 1080, 2, 292, 1, rule)
  rect(64, 1412, 1072, 2, 1, rule)
  icon('M5 10H19V21H5Z M8 10V7 A4 4 0 0 1 16 7V10 M12 14V17', 63, 1440, muted, 1.18, 1.65)
  text('100% Local · Zero Cloud Upload', 105, 1463, 23, 500, muted)
  text('github.com/wangbo-lulu/token-wrapped', 1136, 1463, 23, 500, muted, 'right')
  canvas.setAttribute('aria-label', [label, badge, s.totalTokens.toLocaleString('en-US') +
    ' tokens', estimate, ...items.map(row => row.slice(0, 3).join(' '))].join(' · '))
  return cells
}
