import { drawCard } from './card.mjs'

function preview(data, lang, theme) {
  const canvas = document.querySelector('canvas')
  const toolbar = document.querySelector('nav')
  const download = document.querySelector('#export')
  const hint = document.querySelector('output')
  const status = document.querySelector('[role=status]')
  let cells
  function render() {
    const zh = lang === 'zh'
    document.documentElement.lang = zh ? 'zh-CN' : 'en'
    document.documentElement.dataset.theme = theme
    document.title = (data.year === 'all' ? 'All time' : data.year) + ' · AI Coding Wrapped'
    toolbar.querySelectorAll('[data-lang], [data-theme]').forEach(b => {
      b.setAttribute('aria-pressed', b.dataset.lang === lang || b.dataset.theme === theme)
    })
    document.querySelector('#light span').textContent = zh ? '浅白' : 'Light'
    document.querySelector('#dark span').textContent = zh ? '暗黑' : 'Dark'
    download.querySelector('span').textContent = zh ? '导出高清 PNG' : 'Export PNG'
    download.title = (zh ? '下载高清战绩卡' : 'Download your card') + ' · 1200 × 1500'
    status.textContent = ''
    cells = drawCard(canvas, data, lang, theme)
  }
  toolbar.addEventListener('click', event => {
    const button = event.target.closest('button')
    if (!button || button === download) return
    lang = button.dataset.lang || lang
    theme = button.dataset.theme || theme
    render()
  })
  download.onclick = () => {
    download.disabled = true
    canvas.toBlob(blob => {
      download.disabled = false
      if (!blob) {
        status.textContent = lang === 'zh' ? 'PNG 生成失败，请重试。' : 'PNG export failed. Try again.'
        return
      }
      const link = document.createElement('a')
      link.download = ['token-wrapped', data.year, lang, theme].join('-') + '.png'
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
    hint.textContent = cell.day + ' · ' + cell.n.toLocaleString('en-US') + ' tokens'
    hint.style.left = Math.min(72, Math.max(28, x / 12)) + '%'
    hint.style.top = cell.y / 15 + '%'
  }
  canvas.onpointerleave = () => { hint.hidden = true }
  render()
}

export function render(data, { lang = 'en', theme = 'light' } = {}) {
  const payload = JSON.stringify(data).replaceAll('<', '\\u003c')
  return `<!doctype html>
<html lang="${lang}" data-theme="${theme}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data: blob:">
<link rel="icon" href="data:,">
<title>AI Coding Wrapped</title>
<style>
*{box-sizing:border-box}
:root{--page:#F6F7F9;--surface:#fff;--text:#111827;--secondary:#546176;--line:#dfe5ef;--accent:#1D4ED8;--on:#fff;--active:#eaf0ff;--shadow:#1333690e}
:root[data-theme=dark]{color-scheme:dark;--page:#0B0F17;--surface:#121826;--text:#f9faff;--secondary:#b4bfd3;--line:#293750;--accent:#9BC2FF;--on:#10192B;--active:#223657;--shadow:#0004}
body{margin:0;background:var(--page);color:var(--text);font:14px/1.25 system-ui,"Microsoft YaHei",sans-serif;font-variant-numeric:tabular-nums}
main{width:min(600px,calc(100% - 32px));margin:clamp(18px,4vh,46px) auto 30px}
nav,section,button{display:flex;align-items:center}
nav{gap:10px;margin-bottom:18px}
section{background:var(--surface);border:1px solid var(--line);border-radius:13px;padding:3px}
button{font:inherit;font-weight:600;color:var(--secondary);padding:0 14px;min-width:46px;height:36px;gap:7px;justify-content:center;border:0;background:none;border-radius:9px;cursor:pointer;white-space:nowrap;touch-action:manipulation}
button[aria-pressed=true]{color:var(--accent);background:var(--active)}
button:focus-visible{outline:3px solid var(--accent);outline-offset:3px}
button:hover{color:var(--text)}
button:disabled{opacity:.65}
#export{margin-left:auto;height:44px;padding:0 18px;border-radius:12px;background:var(--accent);color:var(--on)}
#export:hover{filter:brightness(1.1)}
small{font-size:12px;opacity:.9}
svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
figure{margin:0;position:relative}
canvas{display:block;width:100%;height:auto;border-radius:22px;background:var(--surface);box-shadow:0 16px 48px var(--shadow),0 0 0 1px var(--line)}
output{position:absolute;transform:translate(-50%,-125%);pointer-events:none;background:var(--text);color:var(--surface);border-radius:7px;padding:7px 11px;font-size:12px;white-space:nowrap}
[role=status]{text-align:center}
@media(max-width:560px){
 main{width:calc(100% - 20px);margin-top:14px}nav{gap:5px;margin-bottom:12px}
 section{padding:1px}button,#export{min-width:44px;height:44px;padding:0 7px;gap:4px;font-size:13px}
 #export{height:48px;padding:0 10px}section svg{display:none}canvas{border-radius:14px}
}
@media(max-width:365px){#export svg,small{display:none}#export{padding:0 6px}nav{gap:3px}}
</style>
</head>
<body>
<main>
<nav>
<section>
<button data-lang="zh" lang="zh">中文</button><button data-lang="en" lang="en">EN</button>
</section>
<section>
<button id="light" data-theme="light"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/></svg><span>Light</span></button>
<button id="dark" data-theme="dark"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 15.5A9 9 0 0 1 8.5 4 9 9 0 1 0 20 15.5Z"/></svg><span>Dark</span></button>
</section>
<button id="export"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg><span>Export PNG</span><small>2×</small></button>
</nav>
<figure><canvas width="1200" height="1500" role="img"></canvas><output hidden></output></figure>
<div role="status"></div>
</main>
<script>
${drawCard.toString()}
(${preview.toString()})(${payload},${JSON.stringify(lang)},${JSON.stringify(theme)})
</script>
</body>
</html>`
}
