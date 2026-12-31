import { readFileSync } from 'node:fs'
import { compact, drawCard } from './card.mjs'
import { stage } from './art.mjs'
import { music } from './music.mjs'
import { comparisons, medals, fortunes } from './extras.mjs'
import { radar, insignia } from './illustrations.mjs'
import { story } from './story.mjs'
import { browserWriter } from './ai.mjs'
import { openWriter } from './writer.mjs'

const css = readFileSync(new URL('./story.css',import.meta.url),'utf8')
const chapters = ['intro','first','tokens','projects','spectrum','peak','night','radar','team','finale']

export function render(data,{lang='en',theme='dark',view='story'}={}) {
  const safe = JSON.stringify(data).replaceAll('<','\\u003c')
  return `<!DOCTYPE html>
<html lang="${lang}" data-theme="${theme}" data-view="${view}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Token Wrapped · AI ${data.year}</title><style>${css}</style></head>
<body><header><nav>${chapters.map((id,i)=>'<button data-index="'+i+'" aria-label="'+(i+1)+'"><i></i></button>').join('')}</nav>
<div class="bar"><strong>✦ <span>TOKEN WRAPPED</span></strong><aside>
<button id="sound"><i></i></button><button id="track"></button><button id="motion"></button><button id="mask"></button>
<button id="theme"></button><button id="lang"></button><button id="jump"></button><button id="ai" aria-haspopup="dialog"></button>
</aside></div></header>
<main>${chapters.map(id=>'<section id="'+id+'" hidden></section>').join('')}</main>
<template id="poster"><canvas width="1200" height="1800" id="card"></canvas><button id="export" class="primary"></button></template>
<footer><span id="position"></span><div><button id="prev">←</button><button id="play"></button><button id="next">→</button></div></footer>
<div id="toast" role="status"></div>
<script>
${browserWriter}
${[compact,drawCard,stage,music,comparisons,medals,fortunes,radar,insignia,openWriter,story].join('\n')}
story(${safe})
</script></body></html>`
}
