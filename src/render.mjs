import { readFileSync } from 'node:fs'
import { compact, drawCard } from './card.mjs'
import { sculpture, nightSky } from './art.mjs'

const css = readFileSync(new URL('./story.css', import.meta.url), 'utf8')

function preview(data, lang, theme, view) {
  const $ = id => document.getElementById(id)
  const root = document.documentElement
  const scenes = [...document.querySelectorAll('main > section')]
  const steps = [...$('tracks').children]
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const tr = (zh, en) => lang === 'zh' ? zh : en
  const set = (id, zh, en = zh) => { $(id).textContent = tr(zh, en) }
  const format = n => n.toLocaleString('en-US')
  const percent = n => n > 0 && n < .0005 ? '<0.1%' : (n * 100).toFixed(1) + '%'
  const all = data.year === 'all'
  const year = all ? Number(Object.keys(data.dailyMap).at(-1)?.slice(0, 4) || new Date().getFullYear()) : data.year
  const names = () => tr(['序章', '年度用量', '高光时刻', '夜的刻度', '年度搭档', '年度战绩'],
    ['Overture', 'Token count', 'Peak day', 'After hours', 'Your team', 'Your card'])
  let page = view === 'card' ? 5 : 0
  let paused = motion.matches, timer, counter, cells

  function calendar() {
    const dates = Object.keys(data.dailyMap).filter(d => d.startsWith(year + '-')).sort()
    const values = dates.map(d => data.dailyMap[d]).filter(Boolean).sort((a, b) => a - b)
    const offset = (new Date(Date.UTC(year, 0, 1)).getUTCDay() + 6) % 7
    const weeks = Array.from({ length: Math.ceil((dates.length + offset) / 7) }, (_, i) => {
      const column = document.createElement('div')
      column.style.setProperty('--i', i)
      return column
    })
    const months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
    dates.forEach((day, i) => {
      const value = data.dailyMap[day]
      const column = weeks[Math.floor((i + offset) / 7)]
      const dot = document.createElement('i')
      dot.style.gridRow = (i + offset) % 7 + 1
      const level = value ? 1 + [.25, .5, .75].filter(q => value >= values[Math.floor(values.length * q)]).length : 0
      dot.className = 'level' + level
      if (day === data.peakDay?.date) dot.classList.add('peak-dot')
      dot.title = day + ' · ' + format(value) + ' tokens'
      column.append(dot)
      if (day.endsWith('-01')) {
        const m = Number(day.slice(5, 7))
        column.dataset.month = tr(m + '月', months[m - 1])
      }
    })
    $('calendar').replaceChildren(...weeks)
    set('calendar-year', year + ' 年每日用量', year + ' · Daily activity')
    set('less', '少', 'Less')
    set('more', '多', 'More')
  }

  function rankings(id, entries) {
    const rows = Object.entries(entries).slice(0, 3).map(([name, n], i) => {
      const row = document.createElement('div')
      row.className = 'rank'
      row.innerHTML = '<strong></strong><span></span><div><i></i></div>'
      row.firstChild.textContent = name === 'Unknown' ? tr('未标明型号', 'Unknown') : name
      row.firstChild.title = row.firstChild.textContent
      row.children[1].textContent = percent(n / data.totalTokens)
      row.style.setProperty('--share', n / data.totalTokens)
      row.style.setProperty('--i', i + (id === 'models' ? 1 : 0))
      return row
    })
    $(id).replaceChildren(...rows)
  }

  function count() {
    cancelAnimationFrame(counter)
    const [target, unit] = compact(data.totalTokens, lang === 'zh', true)
    const decimals = target.split('.')[1]?.length ?? 0
    set('unit', unit)
    $('amount').style.setProperty('--digits', Math.max(4, target.length))
    if (motion.matches) return set('number', target)
    let start
    function tick(now) {
      start ??= now
      const p = (now - start) / 1600
      if (p >= 1) return set('number', target)
      set('number', (Number(target) * (1 - 2 ** (-10 * p))).toFixed(decimals))
      counter = requestAnimationFrame(tick)
    }
    set('number', (0).toFixed(decimals))
    counter = requestAnimationFrame(tick)
  }

  function copy() {
    const zh = lang === 'zh'
    const period = all ? tr('历年', 'All time') : String(year)
    root.lang = zh ? 'zh-CN' : 'en'
    root.dataset.theme = theme
    document.title = period + ' · AI Coding Wrapped'
    $('language').setAttribute('aria-label', tr('Switch to English', '切换到中文'))
    const light = theme === 'light'
    set('mode', light ? '暗色' : '浅色', light ? 'Dark' : 'Light')
    set('skip-label', '跳至战绩卡', 'Skip to card')
    set('year', all ? 'ALL TIME' : year)
    set('question', (all ? '这些年' : '这一年') + '，你与 AI 并肩写下了怎样的故事？',
      'What did you and AI write together' + (all ? '?' : ' this year?'))
    set('start-label', all ? '开启我的历年报告' : '开启我的 ' + period + ' 年度报告',
      'Open my ' + (all ? 'all-time' : year) + ' recap')
    set('total-label', all ? '你和 AI 一共用掉了' : '这一年，你和 AI 一共用掉了',
      all ? 'You and AI have used' : 'This year, you and AI used')
    set('exact', format(data.totalTokens) + ' TOKENS')
    const cost = data.estimatedCostUsd.toLocaleString('en-US', { maximumFractionDigits: data.estimatedCostUsd < 10 ? 2 : 0 })
    const partial = data.unpricedTokens > 0
    set('value', partial && data.unpricedTokens === data.totalTokens ? '—' : '~$' + cost + ' USD')
    set('estimate', partial ? '已知单价的 API 估值' : '按公开 API 单价估算',
      partial ? 'Partial API estimate' : 'Estimated API value')
    const books = format(Math.round(data.totalTokens / 1e5))
    const pages = format(Math.round(data.totalTokens / 500))
    if (data.totalTokens >= 1e5) set('scale',
      '按每册 10 万 Token 来算，足以装满约 ' + books + ' 册书。',
      'At 100,000 tokens per book, that’s about ' + books + ' books.')
    else if (data.totalTokens >= 500) set('scale',
      '按每页 500 Token 来算，约有 ' + pages + ' 页。', 'At 500 tokens a page, that’s about ' + pages + ' pages.')
    else set('scale', data.totalTokens ? '故事从第一页开始。' : '这段时间还没有用量记录。',
      data.totalTokens ? 'The first page of your story.' : 'No usage recorded for this period.')

    const peak = data.peakDay
    set('peak-label', '用量最高的一天', 'Your busiest day')
    if (peak) {
      const date = new Date(peak.date + 'T12:00:00')
      set('peak-date', date.toLocaleDateString(tr('zh-CN', 'en-US'), {
        year: all ? 'numeric' : undefined, month: 'long', day: 'numeric'
      }))
    } else set('peak-date', '暂无记录', 'No activity')
    set('peak-number', peak ? compact(peak.tokens, zh).join('') : '—')
    set('peak-title', '单日 Token', 'Tokens that day')
    set('streak', data.longestStreak + (zh ? ' 天' : ''))
    set('streak-title', '最长连肝', 'Days in a row')
    set('days', data.activeDays + (zh ? ' 天' : ''))
    set('days-title', '活跃天数', 'Active days')
    calendar()

    const { ratio, latest } = data.nightOwl
    set('night-share', percent(ratio))
    $('arc').style.setProperty('--remaining', 1 - ratio)
    $('arc').style.opacity = ratio ? 1 : 0
    set('night-title', '深夜写码占比', 'After-hours activity')
    if (ratio) {
      set('night-before', '最晚的一次，你在', 'Your latest session')
      set('night-focus', latest)
      set('night-after', '仍在敲下指令。', 'and you were still coding.')
      set('night-note', '窗外安静了，思路还醒着。', 'The city was quiet. Your mind was wide awake.')
    } else {
      set('night-before', '凌晨五点以前', 'Between midnight and 5 am')
      set('night-focus', latest ? '规律作息派' : '—', latest ? 'Off the clock' : '—')
      set('night-after', '没有留下深夜记录。', 'No late-night requests.')
      set('night-note', '好好休息，明天再写。', 'Some ideas can wait for morning.')
    }
    $('night-focus').classList.toggle('words', !ratio)
    const [lead, tokens] = Object.entries(data.byModel)[0] ?? []
    set('team-label', '你的首席搭档模型', 'Your go-to model')
    $('lead').style.setProperty('--length', Math.max(14, lead?.length ?? 0))
    set('lead', !lead || lead === 'Unknown' ? tr('未标明型号', 'Unknown') : lead)
    set('lead-share', tokens ? percent(tokens / data.totalTokens) : '—')
    set('tool-title', '主力工具', 'Top tools')
    set('model-title', '常用模型', 'Top models')
    rankings('tools', data.byTool)
    rankings('models', data.byModel)

    set('award-label', all ? '你的编程称号' : '你的年度称号', 'Your coding persona')
    set('award', data.persona[lang])
    set('export-label', '导出高清 PNG 战绩卡', 'Export PNG card')
    set('replay-label', '再看一遍', 'Replay')
    set('hint', '滚动或按方向键翻页', 'Scroll or use the arrow keys')
    set('touch-hint', '上下或左右滑动翻页', 'Swipe to turn the page')
    steps.forEach((b, i) => b.setAttribute('aria-label', (i + 1) + ' · ' + names()[i]))
    $('prev').setAttribute('aria-label', tr('上一屏', 'Previous'))
    $('next').setAttribute('aria-label', tr('下一屏', 'Next'))
  }

  function playback() {
    $('pause').hidden = !timer
    $('pause').dataset.paused = paused
    $('pause').setAttribute('aria-label', paused ? tr('自动翻页', 'Play') : tr('暂停自动翻页', 'Pause'))
    if (timer) paused || document.hidden ? timer.pause() : timer.play()
  }
  function paint() {
    set('chapter', names()[page])
    set('status', '')
    if (page === 1) count()
    if (page === 5) cells = drawCard($('card'), data, lang, theme)
    playback()
  }
  function go(next) {
    if (next < 0 || next > 5) return
    cancelAnimationFrame(counter)
    timer?.cancel()
    timer = null
    $('tooltip').hidden = true
    page = next
    root.dataset.page = page + 1
    root.dataset.view = view
    scenes.forEach((scene, i) => { scene.hidden = i !== page })
    set('index', '0' + (page + 1))
    $('prev').disabled = !page
    steps.forEach((step, i) => {
      step.setAttribute('aria-current', i === page ? 'step' : 'false')
      step.classList.toggle('filled', i <= page)
    })
    // The cover waits for the reader. The finale stays put for export.
    if (page > 0 && page < 5) {
      timer = steps[page].querySelector('i').animate(
        [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 10000, fill: 'forwards' })
      timer.onfinish = () => go(page + 1)
    }
    paint()
  }
  function replay() {
    view = 'story'
    paused = motion.matches
    go(0)
  }
  function toggle() {
    if (!page) return go(1)
    if (page === 5) return replay()
    paused = !paused
    playback()
  }

  steps.forEach((step, i) => { step.onclick = () => go(i) })
  $('pause').onclick = toggle
  $('start').onclick = () => go(1)
  $('skip').onclick = () => go(5)
  $('prev').onclick = () => go(page - 1)
  $('next').onclick = () => go(page + 1)
  $('replay').onclick = replay
  $('language').onclick = () => { lang = tr('en', 'zh'); copy(); paint() }
  $('theme').onclick = () => {
    theme = theme === 'light' ? 'dark' : 'light'
    copy()
    paint()
  }
  document.addEventListener('visibilitychange', playback)
  motion.onchange = () => { paused = motion.matches; paint() }
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return
    if (e.code === 'Space') {
      e.preventDefault()
      if (!e.repeat) toggle()
    } else if (view === 'story' && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault()
      go(page + (e.key === 'ArrowRight' ? 1 : -1))
    }
  })
  const main = document.querySelector('main')
  main.onclick = e => {
    if (page === 5 || e.target.closest('button')) return
    go(page + (e.clientX < innerWidth / 2 ? -1 : 1))
  }
  let lastWheel = -Infinity
  window.addEventListener('wheel', e => {
    if (view === 'card' || e.ctrlKey) return
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
    const idle = e.timeStamp - lastWheel
    lastWheel = e.timeStamp
    if (idle > 250 && d) go(page + Math.sign(d))
  }, { passive: true })
  let touch
  main.addEventListener('touchstart', e => {
    touch = e.touches.length === 1 && !e.target.closest('button') ? e.touches[0] : null
  }, { passive: true })
  main.addEventListener('touchend', e => {
    if (!touch || view === 'card') return
    const end = e.changedTouches[0]
    const x = touch.clientX - end.clientX, y = touch.clientY - end.clientY
    touch = null
    const delta = Math.abs(x) > Math.abs(y) ? x : y
    if (Math.abs(delta) >= 38) {
      e.preventDefault()
      go(page + Math.sign(delta))
    }
  }, { passive: false })

  const canvas = $('card'), hint = $('tooltip'), download = $('export')
  download.onclick = () => {
    download.disabled = true
    const name = ['token-wrapped', data.year, lang, theme].join('-') + '.png'
    canvas.toBlob(blob => {
      download.disabled = false
      if (!blob) return set('status', 'PNG 生成失败，请重试。', 'PNG export failed. Try again.')
      const link = document.createElement('a')
      link.download = name
      link.href = URL.createObjectURL(blob)
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 30000)
    }, 'image/png')
  }
  canvas.onpointermove = event => {
    const box = canvas.getBoundingClientRect()
    const x = (event.clientX - box.left) * canvas.width / box.width
    const y = (event.clientY - box.top) * canvas.height / box.height
    const cell = cells.find(c => x >= c.x && x < c.x + 20 && y >= c.y && y < c.y + 20)
    hint.hidden = !cell
    if (!cell) return
    hint.textContent = cell.day + ' · ' + format(cell.n) + ' tokens'
    hint.style.left = Math.min(72, Math.max(28, x / 12)) + '%'
    hint.style.top = cell.y / 15 + '%'
  }
  canvas.onpointerleave = () => { hint.hidden = true }
  copy()
  go(page)
  sculpture($('knot'))
  nightSky($('sky'))
  const waves = Array.from({ length: 48 }, (_, i) =>
    `<path d="M -30 ${130 + i * 6} C 300 ${620 - 9 * i} 650 ${60 + 6 * i} 970 ${290 - 4 * i} S 1410 530 1630 ${150 + i * 7}"/>`)
  document.querySelectorAll('.waves').forEach(svg => { svg.innerHTML = waves.join('') })
}

const icon = path => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`
const arrow = icon('M4 12h16m-7-7 7 7-7 7')
const star = '<svg class="star" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 0Q21 19 40 20Q21 21 20 40Q19 21 0 20Q19 19 20 0Z"/></svg>'
const wave = '<svg class="waves" aria-hidden="true" viewBox="0 0 1600 600" preserveAspectRatio="none"></svg>'

export function render(data, { lang = 'en', theme = 'light', view = 'story' } = {}) {
  const payload = JSON.stringify(data).replaceAll('<', '\\u003c')
  return `<!doctype html>
<html lang="${lang}" data-theme="${theme}" data-view="${view}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data: blob:">
<link rel="icon" href="data:,">
<title>AI Coding Wrapped</title>
<style>${css}</style>
</head>
<body>
<header>
  <nav id="tracks">${'<button><span><i></i></span></button>'.repeat(6)}</nav>
  <div class="bar">
    <div class="brand"><b><i></i><i></i><i></i></b><span>token-wrapped</span></div>
    <div class="controls">
      <button id="pause">${icon('M8 5v14M16 5v14')}${icon('M7 5v14l12-7Z')}</button>
      <button id="language"><span>中</span><small>/</small><span>EN</span></button>
      <button id="theme">${icon('M20 15A9 9 0 0 1 9 4 9 9 0 1 0 20 15Z')}${icon('M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1')}<span id="mode"></span></button>
      <button id="skip"><span id="skip-label"></span>${icon('M6 18 18 6M7 6h11v11')}</button>
    </div>
  </div>
</header>
<main>
  <section id="intro" hidden>
    <div class="mesh"></div>
    <div class="cover-art" aria-hidden="true">
      <i class="orbit"></i><i class="orbit alt"></i><canvas id="knot" width="1720" height="1720"></canvas>
      <i class="sun"></i><i class="bead"></i>${star}${star}
    </div>
    <div class="cover">
      <div class="year rise"><span id="year"></span><i></i>${star}</div>
      <h1><span class="rise">AI CODING</span><span class="rise">WRAPPED</span></h1>
      <p class="rise" id="question"></p>
      <div class="rise open"><button class="primary" id="start"><span id="start-label"></span>${arrow}</button></div>
    </div>
  </section>
  <section id="tokens" hidden>
    ${wave}${wave}
    <div class="roll">
      <h2 class="rise" id="total-label"></h2>
      <div id="amount" class="rise"><strong id="number"></strong><span id="unit"></span>${star}</div>
      <div id="exact" class="rise"></div>
      <div class="rise price"><span id="estimate"></span><strong id="value"></strong></div>
      <p class="rise" id="scale"></p>
    </div>
  </section>
  <section id="peak" hidden>
    <div class="stats">
      <h2 class="kicker rise" id="peak-label"></h2>
      <div class="date rise"><strong id="peak-date"></strong>${star}</div>
      <div class="metrics rise">
        <div><strong id="peak-number"></strong><span id="peak-title"></span></div>
        <div><strong id="streak"></strong><span id="streak-title"></span></div>
        <div><strong id="days"></strong><span id="days-title"></span></div>
      </div>
      <div class="map">
        <div class="legend"><b id="calendar-year"></b><span id="less"></span>${[0,1,2,3,4].map(i => `<i class="level${i}"></i>`).join('')}<span id="more"></span></div>
        <div id="calendar"></div>
      </div>
    </div>
  </section>
  <section id="night" hidden>
    <canvas id="sky" width="2400" height="1600" aria-hidden="true"></canvas>
    <div class="midnight">
      <div class="dial rise">
        <div class="ticks"></div>${star}
        <svg viewBox="0 0 240 240" aria-hidden="true" class="meter">
          <circle cx="120" cy="120" r="102"/><circle id="arc" cx="120" cy="120" r="102" pathLength="1"/>
        </svg>
        <div class="moon"></div><strong id="night-share"></strong><div id="night-title"></div>
        <small>00:00 – 05:00</small>
      </div>
      <div class="late"><h2 class="rise" id="night-before"></h2><strong class="rise" id="night-focus"></strong>
        <p class="rise" id="night-after"></p><p class="rise" id="night-note"></p></div>
    </div>
  </section>
  <section id="team" hidden>
    <div class="mesh"></div>
    <div class="team">
      <h2 class="kicker rise" id="team-label"></h2>
      <div class="lead rise"><strong id="lead"></strong><span id="lead-share"></span></div>
      <div class="ranks">
        <div><h3 id="tool-title"></h3><div id="tools"></div></div>
        <div><h3 id="model-title"></h3><div id="models"></div></div>
      </div>
    </div>
  </section>
  <section id="finale" hidden>
    <div class="final">
      <div class="medal"><div class="seal">${star}</div><h2 id="award-label"></h2><strong id="award"></strong></div>
      <figure><canvas width="1200" height="1500" id="card" role="img"></canvas><output id="tooltip" hidden></output></figure>
    </div>
  </section>
</main>
<footer>
  <div class="chapter"><strong id="index"></strong><i></i>06<span id="chapter" aria-live="polite"></span></div>
  <div class="hint"><span id="hint"></span><span id="touch-hint"></span></div>
  <div class="arrows"><button id="prev">${arrow}</button><button id="next">${arrow}</button></div>
  <div class="actions">
    <button id="replay">${icon('M4 5v6h6M4 11a8 8 0 1 1 2 7')}<span id="replay-label"></span></button>
    <button class="primary" id="export">${icon('M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4')}<span id="export-label"></span><small>2×</small></button>
  </div>
  <div id="status" role="status"></div>
</footer>
<script>
${compact.toString()}
${drawCard.toString()}
${sculpture.toString()}
${nightSky.toString()}
(${preview.toString()})(${payload},${JSON.stringify(lang)},${JSON.stringify(theme)},${JSON.stringify(view)})
</script>
</body>
</html>`
}
