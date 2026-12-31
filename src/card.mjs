export function compact(n, zh, hero = false) {
  const scale = zh ? [[1e8, '亿'], [1e4, '万']] : [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']]
  const [k, unit] = scale.find(([v]) => n >= v) || [1, '']
  const amount = n / k
  const places = k === 1 || (!hero && amount >= 100) ? 0 : hero && amount < 10 ? 2 : 1
  return [amount.toFixed(places), unit]
}

export function drawCard(canvas,s,lang,light,name,quote,tools) {
  const g=canvas.getContext('2d'), zh=lang==='zh'
  const tr=(a,b)=>zh?a:b
  const ink=light?'#191e40':'#fff6e7', soft=light?'#4b5276':'#c6c9e0', accent=light?'#934720':'#ffd394'
  const grad=g.createLinearGradient(0,0,900,1800)
  grad.addColorStop(0,light?'#fff9ea':'#0b1026')
  grad.addColorStop(.38,light?'#d7dffc':'#343367')
  grad.addColorStop(1,light?'#fff9f1':'#0a1021')
  g.fillStyle=grad
  g.fillRect(0,0,1200,1800)
  function text(value,x,y,size,color=ink,weight=500,max=1036,font='Arial, Microsoft YaHei, sans-serif') {
    g.fillStyle=color
    g.font=weight+' '+size+'px '+font
    g.textAlign='left'
    g.fillText(value,x,y,max)
  }
  function line(y) {
    g.fillStyle=soft+'66'
    g.fillRect(80,y,1040,2)
  }
  g.save()
  g.translate(908,374)
  g.rotate(-.58)
  for(let i=0;i<84;i++){
    g.beginPath()
    g.ellipse(0,0,200+i*2,75+i*1.16,i*.008,0,Math.PI*2)
    g.strokeStyle='hsla('+(190+i*2)+',90%,'+(light?42:79)+'%,.49)'
    g.lineWidth=1.8
    g.stroke()
  }
  for(let j=0;j<480;j++){
    g.fillStyle=ink+'90'
    g.fillRect(Math.sin(j*72)*680,Math.cos(j*23)*430,2+j%4,2+j%4)
  }
  const ball=g.createRadialGradient(-55,-57,4,0,0,125)
  ;['#fffbee','#fac680','#ec907e','#673a76','#1c224b'].forEach((c,i)=>ball.addColorStop(i/4,c))
  g.beginPath();g.arc(0,0,124,0,Math.PI*2);g.fillStyle=ball;g.fill()
  g.restore()
  g.strokeStyle=accent+'99';g.strokeRect(38,38,1124,1724)
  text('✦  TOKEN WRAPPED     /     '+(s.year==='all'?'ALL TIME':s.year),80,125,34,accent,600)
  line(162)
  text(s.persona[lang],78,316,88,ink,700,625)
  text(quote,82,402,30,ink,500,640)
  text(tr('我的年度主打项目','MY PROJECT OF THE YEAR'),84,535,28,soft,600)
  text(name,78,621,62,accent,700)
  line(687)
  text(s.totalTokens.toLocaleString('en-US'),76,834,118,ink,600)
  text('TOKENS     /     '+(Object.keys(s.byModel)[0]||'—'),83,902,36,accent)
  const metrics=[[s.activeDays,tr('活跃天数','ACTIVE DAYS')],[s.longestStreak,tr('连续天数','DAY STREAK')],
    [s.nightOwl.latest||'—',tr('最晚时刻','LATEST')],[s.projects.length,tr('项目','PROJECTS')]]
  metrics.forEach(([n,label],j)=>{
    text(n,80+j*268,1032,64,ink,600,245)
    text(label,80+j*268,1082,26,soft)
  })
  line(1135)
  text(tr('我的 AI 梦之队','MY AI ENSEMBLE')+'   /   '+tools.length,80,1203,34,accent,600)
  const cols=tools.length>14?3:2,rows=Math.ceil(tools.length/cols)
  const gap=Math.min(60,380/rows),width=1040/cols
  tools.forEach(([tool,value],i)=>{
    const x=80+(i%cols)*width,y=1270+Math.floor(i/cols)*gap
    text(tool,x,y,Math.min(gap*.62,29),ink,600,width*.43)
    text(value,x+width*.46,y,Math.min(gap*.55,25),soft,500,width*.5)
  })
  line(1660)
  text(tr('留给下一年的自己。','A LETTER TO NEXT YEAR.'),80,1720,31,accent)
  text('✦   01  /  01',931,1720,28,soft)
}
