export function story(s) {
  const $=selector=>document.querySelector(selector), root=document.documentElement
  const sections=[...document.querySelectorAll('section')], steps=[...document.querySelectorAll('nav button')]
  const audio=music()
  const {projects,ecosystem,peakDay,nightOwl,byModel,totalTokens}=s
  let zh=root.lang==='zh',light=root.dataset.theme==='light',masked=s.anonymized
  let index=root.dataset.view==='card'?9:0, selected=0, featured=0, motion=true, sound=false, autoplay=false
  let frame, timer, ui, draw, pane, track=0, muted=false, flip=0, fortuneIndex=-1
  let revealed=index===9, lock=0, hold, chosenDay=peakDay?.date
  const $$=q=>[...pane.querySelectorAll(q)]
  const get=q=>pane.querySelector(q)
  const canvas='<canvas class="stage" aria-hidden="true"></canvas>'
  const noData=()=>tr('还没有用量记录','No usage yet')
  const heading=(key,cn,en)=>`<small>${key}</small><h2>${tr(cn,en)}</h2>`
  const md=day=>day?.slice(5).replace('-','.')||'—'
  const tr=(cn,en)=>zh?cn:en, num=n=>n.toLocaleString('en-US')
  const pct=n=>(n*100).toFixed(1)+'%'
  const fmt=n=>compact(n,zh).join('')
  const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
  const name=j=>projects[j]?(masked?projects[j].alias[root.lang]:projects[j].name):'—'
  const label=j=>esc(name(j))
  const period=s.year==='all'?'ALL TIME':s.year
  const model=Object.keys(byModel)[0], first=s.firstDay, latest=nightOwl.latest
  const languages=Object.entries(s.languages), words=Object.entries(s.keywords)
  const palette={TypeScript:'#459afa',JavaScript:'#ffce4c',Rust:'#ff8260',Python:'#49d5cd',CSS:'#c983ff',HTML:'#ff754e',Shell:'#92dd68',SQL:'#74b0fa',Markdown:'#9e9ef6'}
  const dictionary={修复:'Fix',优化:'Tune',上线:'Ship',实测:'Test',架构:'Design',重构:'Refactor',移动端:'Mobile',自动化:'Automate',权限:'Access',界面:'UI',排查:'Debug',打包:'Build',文档:'Docs',数据库:'Data'}
  const word=k=>zh?k:dictionary[k]||k
  const active=({tokens,sessions,activeDays})=>tokens>0||sessions>0||activeDays>0
  const traces=ecosystem.filter(tool=>!active(tool)).map(({tool})=>tool)
  let ai
  function credit(){
    return ai?`<div class="credit">✦ ${tr('AI 深度解读','AI commentary')} · ${esc(ai.model)}</div>`:''
  }
  function fortune(){
    if(ai)return ai.personaMotto
    if(!totalTokens)return tr('把第一行留给明天。','Tomorrow holds the first line.')
    if(nightOwl.ratio>.25)return tr('愿明年的灵感也肯在白天敲门。','May inspiration visit by daylight, too.')
    if(s.longestStreak>30)return tr('好多天连成了一条自己的路。','Day by day, you made a path.')
    if(words[0]?.[0]==='修复')return tr('每一次修好，都让明天轻松一点。','Each fix left tomorrow a little lighter.')
    return tr('今年的最后一行，是明年的开头。','Your last line starts a new chapter.')
  }
  function tools(){
    return ecosystem.filter(active).map(({tool,tokens,sessions,activeDays})=>{
      const activity=[sessions&&tr(sessions+' 次',sessions+' chats'),activeDays&&tr(activeDays+' 天',activeDays+' d')].filter(Boolean).join(' · ')
      const value=tokens?fmt(tokens)+' · '+pct(tokens/totalTokens):activity
      return [tool,value]
    })
  }
  function opening(){
    pane.innerHTML=`<div class="cover">
      <small>VOLUME　/　${period}　　 ✧ 　　AI MEMOIR</small>
      <h1>${period}</h1>
      <p>${esc(ai?.introSubtitle||tr('光标在深夜一闪，四季便从指尖流过。','A blinking cursor, four seasons at your fingertips.'))}</p>
      <button id="open"><i>✦</i>${tr('拆封我的 ','Unseal my ')+period}</button></div>`
    get('#open').onclick=()=>move(1)
  }
  function timeline(){
    const dates=Object.keys(s.dailyMap).filter(k=>k>=first&&k<=s.lastDay)
    ui.days=dates.map(k=>s.dailyMap[k])
    ui.max=peakDay?.tokens||1
    ui.to=dates.indexOf(s.streakEnd)
    ui.from=ui.to-s.longestStreak+1
    const span=d=>s.year==='all'?d:md(d)
    pane.innerHTML=`<div class="paper">
      <div class="kicker"><small>THE FIRST SIGNAL　 /　${period}</small><b>${tr('从第一行对话到年终','From the first signal')}</b></div>
      <h1 class="${s.year==='all'?'wide':''}">${first?`${span(first)} <em>—</em> ${span(s.lastDay)}`:noData()}</h1>
      <div class="pulse">${canvas}</div>
      <div class="kicker"><span>${first?tr('●　最长连击 ','●　Longest streak ')+md(dates[ui.from])+' — '+md(s.streakEnd):''}</span><button id="restart">${tr('再听一次心跳','Replay pulse')}　↻</button></div>
      <div class="figures">${[[s.activeDays,tr('活跃天数','Active days')],[s.longestStreak,tr('最长连击 · 天','Day streak')],[s.requests,tr('累计有效调用','Usage records')]].map(([n,l])=>`<div><b>${num(n)}</b><span>${l}</span></div>`).join('')}</div></div>`
    get('#restart').onclick=()=>{startArt(true);if(sound)audio.charge(true)}
  }
  function tokens(){
    const [value,unit]=compact(totalTokens,zh,true)
    pane.innerHTML=canvas+`<div class="echo">
      ${heading('SIGNAL　 /　RESONANCE','你的思绪，有多大声？','How loud were your thoughts?')}
      <h1><b>${value}</b><span>${unit}</span></h1>
      <strong>${num(totalTokens)} TOKENS</strong>
      <button id="flip"><span></span><small></small></button></div>`
    const list=comparisons(s,zh)
    const update=()=>{
      get('#flip span').textContent=list[flip]
      get('#flip small').textContent=`0${flip+1} / 04　`+tr('点一下换个比喻','Tap for another comparison')+' ↻'
    }
    get('#flip').onclick=()=>{
      flip=(flip+1)%4
      update()
      if(motion)get('#flip').animate([{transform:'perspective(700px) rotateX(-75deg)',opacity:.2},{transform:'none',opacity:1}],{duration:420,easing:ease})
    }
    update()
  }
  function stack(entries){
    const sum=entries.reduce((n,[,v])=>n+v,0)
    return `<div class="stack">${entries.map(([l,v],j)=>`<i title="${esc(l)} ${pct(v/sum)}" style="flex:${v};background:${color(l,j)}"></i>`).join('')}</div>`
  }
  const color=(l,i)=>palette[l]||['#dc956e','#ca95fb','#66bafa','#f5b041','#a9b1fc','#eb7cac'][i%6]
  function orbits(){
    const p=projects[selected], group=Math.floor(selected/6)*6
    const note=ai?.projectNotes['P'+(selected+1)]
    pane.innerHTML=`<div class="orbit">
      <small>${tr('项目宇宙　 /　按用量点星探索','PROJECT ORBITS　/　BY TOKENS')}　 ·　 ${projects.length}</small>
      <div class="space">${canvas}${projects.slice(group,group+6).map((item,j)=>`<button class="planet" title="${label(group+j)}" aria-pressed="${selected===group+j}" style="--tone:${[36,282,8,187,340,215][j]};--size:${Math.round(36+53*Math.sqrt(item.tokens/(projects[0].tokens||1)))}px">${j+group+1}</button>`).join('')}</div>
      ${p?`<div id="detail"><button id="earlier">‹</button>
        <div><small>${tr('年度主战场','PROJECT')}　${selected+1} / ${projects.length}</small>
        <h2>${label(selected)}</h2>
        <div class="metrics"><span>${p.activeDays} ${tr('活跃天','days')}</span><span>${p.sessions} ${tr('会话','sessions')}</span>
        <span>${num(p.commits)} ${tr('提交','commits')}</span><span>${pct(p.share)} Tokens</span></div>
        ${stack(Object.entries(p.languages))}
        <div class="dim">${esc(Object.keys(p.languages)[0]||'')}　+${num(p.additions)}　−${num(p.deletions)}</div>
        <p>${esc(note||num(p.tokens)+' Tokens')}</p></div><button id="later">›</button></div>`:
        tr('用 --repos 指定本地 Git 目录即可点亮星球。','Add a Git folder with --repos to discover planets.')}</div>`
    ui.planets=$$('.planet')
    function choose(j){
      selected=(j+projects.length)%projects.length
      autoplay=false
      show(3,false)
    }
    ui.planets.forEach((el,j)=>el.onclick=()=>choose(group+j))
    if(!p)return
    get('#earlier').onclick=()=>choose(selected-1)
    get('#later').onclick=()=>choose(selected+1)
  }
  function spectrum(){
    const sum=languages.reduce((n,[,v])=>n+v,0)
    const year=s.year==='all'?Object.keys(s.quarterly).at(-1)?.slice(0,4):s.year
    const add=projects.reduce((n,p)=>n+p.additions,0), del=projects.reduce((n,p)=>n+p.deletions,0)
    pane.innerHTML=`<div class="gene">
      ${heading('SOURCE　 /　DNA','你的技术底色','Your code DNA')}
      <div class="bento"><div>
        <small>${tr('文件变更占比　 /　增删行数','FILE CHANGES　 /　CHANGED LINES')}</small>
        ${stack(languages)}
        ${languages.slice(0,6).map(([l,v],j)=>`<button class="langrow" style="--key:${color(l,j)}"><i></i><b>${esc(l)}</b><span>${pct(v/sum)}</span><span>${num(s.languageLines[l])}</span></button>`).join('')||tr('未发现 Git 语言记录','No Git language data')}
      </div><div class="net"><small>${tr('仓库净增行数','NET LINES')}</small>
        <strong>${add>=del?'+':''}${num(add-del)}</strong>
        <span>+${num(add)}　/　−${num(del)}</span></div>
      <div class="quarters"><small>${year||'—'}　 /　${tr('季度主力迁移','QUARTERLY LEADS')}</small>
        ${[1,2,3,4].map(q=>`<div>Q${q}　<span>${label(s.quarterly[year+'-Q'+q]?.project)}</span></div>`).join('')}</div></div></div>`
    const bars=$$('.stack i')
    $$('.langrow').forEach((row,j)=>{
      row.onpointerenter=row.onclick=row.onfocus=()=>bars.forEach((el,i)=>el.style.opacity=i===j?1:.22)
      row.onpointerleave=row.onblur=()=>bars.forEach(el=>el.style.opacity=1)
    })
  }

  function heat(){
    const year=peakDay?.date.slice(0,4)||s.year
    const dates=Object.keys(s.dailyMap).filter(k=>k.startsWith(year+'-'))
    const hot=peakDay?.tokens||1
    const high=tr('炽热','Blazing'), mid=tr('活跃','Busy'), low=tr('微光','Spark')
    const level=d=>s.dailyMap[d]/hot
    const matrix=days=>`<div class="matrix" style="--cols:${Math.ceil(days.length/7)}">
      ${days.map((d,j)=>{
        const month=d.endsWith('-01')?`<span style="grid-column:${1+Math.floor(j/7)};grid-row:1">${d.slice(5,7)}</span>`:''
        const pos=`grid-row:${j%7+2};grid-column:${Math.floor(j/7)+1}`
        const tag=s.dailyMap[d]?'button':'i'
        return month+`<${tag} data-day="${d}" title="${d} · ${num(s.dailyMap[d])}" style="${pos};--heat:${Math.round(100*level(d)**.37)}%" class="${d===peakDay?.date?'hot':''}"></${tag}>`
      }).join('')}</div>`
    const june=dates.findIndex(d=>d.endsWith('-07-01'))
    pane.innerHTML=`<div class="lava">
      <div class="kicker"><h2>${tr('年度最强战役','The hottest day')}</h2><small>${year}　 /　${tr('点亮一格，回到那天','TAP A DAY')}</small></div>
      <div class="year">${matrix(dates)}</div><div class="halves">${matrix(dates.slice(0,june))}${matrix(dates.slice(june))}</div>
      <div class="battle">
        <div><small>PEAK　 /　${year}</small>
        <h1>${md(peakDay?.date).replace('.',' / ')}</h1>
        <strong>${num(peakDay?.tokens||0)} Tokens</strong>
        <p>${!peakDay?noData():ai?esc(ai.peakStory):tr('那天的热力图，亮得像一场日出。','The calendar lit up like sunrise.')}</p></div>
        <div id="daily" aria-live="polite"></div></div></div>`
    function pick(d){
      chosenDay=d
      const detail=s.dailyDetails[d]
      if(!detail)return
      const {tokens,tool,toolTokens}=detail
      const l=level(d)
      $$('.matrix button').forEach(el=>el.classList.toggle('picked',el.dataset.day===d))
      get('#daily').innerHTML=`<small>${tr('当日战报','DAILY REPORT')}　/　${d}</small>
        <h3>${num(tokens)} <em>Tokens</em></h3><div>${tr('主力工具','Top tool')}　<b>${esc(tool)} · ${pct(toolTokens/tokens)}</b></div>
        <div>${tr('活跃程度','Activity')}　<b>${l>=.5?high:l>=.1?mid:low} · ${tr('峰值的 ','')+pct(l)+tr('',' of peak')}</b></div>
        <div class="gauge"><i style="width:${pct(l)}"></i></div>`
      if(motion)get('#daily').animate([{opacity:.5,transform:'translateY(7px)'},{opacity:1,transform:'none'}],300)
    }
    $$('.matrix button').forEach(el=>el.onclick=()=>pick(el.dataset.day))
    pick(chosenDay)
  }
  function night(){
    pane.innerHTML=canvas+`<div class="midnight">
      <small>${tr('深夜剧场','AFTER HOURS')}　 /　${s.latestDate||'—'}</small>
      <button class="clock" title="${tr('轻点，听雨慢下来','Tap to slow the rain')}">${latest||'—'}</button>
      <div>00:00 — 04:59　 /　${tr('深夜调用占比','Night share')}　<b>${pct(nightOwl.ratio)}</b></div>
      <p>${esc(!latest?noData():ai?.nightStory||(nightOwl.ratio?tr('窗外的城市睡了。你的屏幕和思路，还醒着。','The city slept. Your screen and your ideas stayed awake.'):tr('凌晨的几个小时，光标安静了下来。','The cursor rested in the small hours.')))}</p>
      <button id="slow">${tr('轻点放慢雨幕','Slow the rain')}　Ⅱ</button></div>`
    get('.clock').onclick=get('#slow').onclick=()=>{
      ui.still=!ui.still
      pane.classList.toggle('still',ui.still)
      get('#slow').textContent=ui.still?tr('恢复雨速　▷','Resume rain　▷'):tr('轻点放慢雨幕　Ⅱ','Slow the rain　Ⅱ')
    }
  }
  function review(){
    const terms=words.slice(0,6), count=Object.keys(byModel).length
    const axes=[
      [tr('多脑编排','Models'),count,6,tr('个模型','models')],
      [tr('攻坚耐力','Streak'),s.longestStreak,30,tr('天连续活跃','days in a row')],
      [tr('极速迭代','Pace'),s.requests/(s.activeDays||1),120,tr('条日均调用','records per active day')],
      [tr('深夜火力','Night'),nightOwl.ratio*100,40,tr('% 深夜占比','% at night')],
      [tr('工程广度','Breadth'),languages.length,8,tr('种文件语言','file languages')]
    ]
    const copy=terms.length?tr(`“${word(terms[0][0])}”出现了 ${terms[0][1]} 次。连我都学会了你的口头禅。`,
      `“${word(terms[0][0])}” appeared ${terms[0][1]} times. Even your history knows your catchphrase.`):fortune()
    pane.innerHTML=`<div class="spread"><div class="column">
      ${heading('PORTRAIT　 /　'+period,'AI 眼中的你','Through AI’s eyes')}
      <blockquote>${esc(ai?.collabReview||copy)}</blockquote>${credit()}
      <div class="cloud">${terms.map(([k,n])=>`<span>${esc(word(k))}<b>${num(n)}</b></span>`).join('')}</div>
      ${terms.length?`<div class="dim">${tr('会话与提交标题中的工程词频','Terms in session and commit titles')}</div>`:''}</div>
      <div class="instrument">${radar(axes)}<div id="reason"></div></div></div>`
    $$('[data-axis]').forEach((el,i)=>{
      const [name,n,max,unit]=axes[i]
      el.onmouseenter=el.onclick=el.onfocus=()=>get('#reason').textContent=`${name}　${num(n)} ${unit}　/　${max} `+tr('为满分','for 100')
    })
    get('#reason').textContent=tr('轻点维度，查看得分依据　·　满分 100','Tap an axis to see how it scores · out of 100')
  }
  function gallery(){
    const awards=medals(s,zh), list=tools()
    pane.innerHTML=`<div class="hall">
      <div class="band">${heading('THE ENSEMBLE　 /　'+period,'你的 AI 梦之队','Your AI ensemble')}
      <div class="dim">${tr('按 Token 排序，无用量时列出会话或活跃天数','By tokens, then recorded activity')}</div>
      <div class="roster">${list.map(([tool,value],j)=>`<div><em>${String(j+1).padStart(2,'0')}</em><div><b>${esc(tool)}</b><span>${value}</span></div></div>`).join('')||noData()}</div>
      ${traces.length?`<div class="traces">${tr('另检出本机痕迹','Local traces only')}　${traces.map(esc).join(' · ')}</div>`:''}
      <div class="chief">✧　${tr('首席模型','Top model')}　<b>${esc(model||'—')}</b>　${model?pct(byModel[model]/totalTokens):'—'}</div></div>
      <div class="awards"><small>✦　${period}　✦</small>
      <h3>${tr('烫金成就勋章墙','Hall of medals')}</h3>
      <div class="medals">${awards.map(({icon,title})=>`<button>${insignia(icon)}<b>${title}</b></button>`).join('')}</div>
      <div id="unlocked" aria-live="polite">${awards.length?tr('轻点勋章，揭晓解锁战绩','Tap a medal to read your record'):noData()}</div></div></div>`
    $$('.medals button').forEach((el,i)=>el.onclick=()=>{
      const a=awards[i]
      if(motion)el.querySelector('svg').animate([{transform:'rotateY(0)'},{transform:'rotateY(360deg)'}],540)
      get('#unlocked').innerHTML=`<b>${a.title} · ${a.value}</b><br>${a.note}`
    })
  }

  function surprise(){
    pane.innerHTML=canvas+`<div class="mystery">
      <small>✦　${period}　 /　SOUL ARCHIVE　✦</small>
      <button id="hold"><span>✧<b>${tr('长按 1.2 秒','Hold 1.2s')}</b></span></button>
      <h2>${tr('解码你的 AI 灵魂人格','Decode your AI persona')}</h2>
      <button id="skip">${tr('直接揭晓','Reveal now')}　→</button></div>`
    const button=get('#hold')
    function reveal(){
      stopHold()
      revealed=true
      show(9,false)
      if(motion){
        get('.ending').animate([{opacity:0,transform:'scale(.94)'},{opacity:1,transform:'none'}],{duration:600,easing:ease})
        for(let i=0;i<8;i++)draw.burst(innerWidth*(.05+.13*i),innerHeight*(.14+Math.random()*.44),performance.now()/1000+.08*i)
        startArt(false)
      }
    }
    function begin(){
      if(hold)return
      button.classList.add('loading')
      if(sound)audio.charge(true)
      hold=setTimeout(reveal,1200)
    }
    button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);begin()}
    button.onpointerup=button.onpointercancel=button.onlostpointercapture=button.onblur=stopHold
    button.oncontextmenu=e=>e.preventDefault()
    button.onkeydown=e=>{if(!e.isComposing&&['Enter',' '].includes(e.key))begin()}
    button.onkeyup=stopHold
    get('#skip').onclick=reveal
  }
  function stopHold(){
    clearTimeout(hold)
    hold=null
    audio.charge(false)
    get('#hold')?.classList.remove('loading')
  }
  function finale(){
    if(!revealed)return surprise()
    const title=ai?.personaTitle||s.persona[root.lang], slips=fortunes(zh)
    const year=s.year==='all'?tr('明年','next year'):s.year+1
    pane.innerHTML=canvas+`<div class="ending"><div>
      <small>✦　SSR　 /　${tr('年度灵魂人格','PERSONA OF THE YEAR')}</small>
      <h2>${esc(title)}</h2><p>${esc(fortune())}</p>
      <div class="letter"><strong>${tr('写给 '+year+' 的你','A letter to you in '+year)}</strong>
      ${esc(ai?.letterToNextYear||tr('新的一年，愿每一次灵感都有机会落地，也愿你偶尔合上电脑，让风和阳光占满整个下午。','May your ideas find a home, and may you close the laptop for long afternoons in the sun.'))}</div>
      <button id="draw">${tr('🎋 摇一支 '+year+' AI 运势签','Draw a fortune for '+year)}　↻</button>
      <div id="slip" aria-live="polite"></div>
      ${projects.length?`<button id="feature">${tr('切换年度主打项目','Change featured project')}　↻　<b>${label(featured)}</b></button>`:''}
      <button id="replay">${tr('↺　重播完整年度报告','↺　Replay my year')}</button></div><div class="print"></div></div>`
    get('.print').append($('#poster').content.cloneNode(true))
    function paint(){
      const slip=slips[fortuneIndex]
      get('#slip').textContent=slip||''
      drawCard(get('#card'),s,root.lang,light,name(featured),fortune(),tools(),title,slip)
    }
    get('#draw').onclick=()=>{
      fortuneIndex=(fortuneIndex+1+Math.floor(Math.random()*(slips.length-(fortuneIndex<0?0:1))))%slips.length
      if(motion){
        get('#draw').animate([0,4,-4,3,-3,0].map(a=>({transform:`rotate(${a}deg)`})),430)
        get('#slip').animate([{opacity:0,transform:'translateY(-9px)'},{opacity:1,transform:'none'}],500)
      }
      paint()
    }
    if(projects.length)get('#feature').onclick=()=>{
      featured=(featured+1)%projects.length
      get('#feature b').textContent=name(featured)
      paint()
    }
    paint()
    get('#export').textContent=tr('导出高清 PNG 分享海报','Save PNG poster')+'　↓'
    get('#export').title='1200 × 1800'
    get('#export').onclick=()=>{
      const link=document.createElement('a')
      link.href=get('#card').toDataURL('image/png')
      link.download='token-wrapped-'+s.year+'.png'
      link.click()
    }
    get('#replay').onclick=()=>{selected=featured=flip=0;fortuneIndex=-1;revealed=false;show(0)}
  }

  const ease='cubic-bezier(.22,1,.36,1)'

  function startArt(enter){
    cancelAnimationFrame(frame)
    if(!draw)return
    const start=performance.now(), roll=get('.echo h1 b')
    const [v]=compact(totalTokens,zh,true), decimals=v.split('.')[1]?.length||0
    let counting=!!roll
    function tick(now){
      const age=motion&&enter?Math.max(0,(now-start)/1000):2
      if(counting){
        roll.textContent=(+v*(1-(1-Math.min(1,age/1.2))**4)).toFixed(decimals)
        if(age>=1.2)counting=false
      }
      const active=draw.paint(motion?now/1000:2,age)
      if(motion&&active)frame=requestAnimationFrame(tick)
    }
    tick(start)
  }

  function control(selector,text,label,active){
    const b=$(selector)
    if(text!==null)b.textContent=text
    b.title=label
    b.setAttribute('aria-label',label)
    if(active!==undefined)b.setAttribute('aria-pressed',active)
  }

  function hud(){
    steps.forEach((el,j)=>el.classList.toggle('filled',j<=index))
    $('#position').textContent=String(index+1).padStart(2,'0')+'   /   10'
    $('#prev').disabled=!index
    $('#next').disabled=index===9
    $('#play').hidden=!index||index===9
    control('#prev','←',tr('上一幕','Previous'))
    control('#next','→',tr('下一幕','Next'))
    control('#play',autoplay?'Ⅱ':'▷',tr(autoplay?'暂停翻页':'自动翻页',autoplay?'Pause':'Autoplay'),autoplay)
    const mask=tr('脱敏：'+(masked?'开':'关'),'Mask '+(masked?'on':'off'))
    control('#mask',mask,s.anonymized?tr('分享版已锁定脱敏','Mask locked'):mask,masked)
    $('#mask').disabled=s.anonymized
    control('#theme',light?'☾':'☼',tr('主题 · 剧场 / 浅色典藏','Theme · theater / ivory'),light)
    control('#lang',zh?'EN':'中',tr('English','中文'))
    control('#jump','▧',tr('直达海报','Poster'))
    control('#ai',tr('✨ AI 解读','✨ AI'),tr('✨ AI 解读','✨ AI'))
    control('#motion',tr('动效：'+(motion?'开':'关'),'FX '+(motion?'on':'off')),tr('动效','Motion'),motion)
    control('#sound',null,tr(sound?'音乐开 · 静音':'音乐关 · 播放',sound?'Mute':'Play music'),sound)
    const song=tr(['深夜钢琴','星际氛围','轻快 8-bit'],['Piano','Space','8-bit'])[track]
    control('#track',song+' ⏭',tr('切歌 · ','Next · ')+song)
  }

  async function play(on){
    sound=on
    muted=!on
    hud()
    try{await audio.play(on,track)}
    catch{
      sound=false
      hud()
      $('#position').textContent=tr('浏览器不支持音频','Audio unavailable')
    }
  }

  function show(i,animate=true){
    const now=performance.now()
    if(animate&&pane&&(now<lock||index===i))return
    const previous=pane, direction=i>=index?1:-1
    cancelAnimationFrame(frame)
    clearTimeout(timer)
    if(previous)stopHold()
    if(i===0||i===9)autoplay=false
    if(previous&&previous!==sections[i]){
      previous.inert=true
      const retire=()=>{
        if(previous===pane)return
        previous.hidden=true
        previous.replaceChildren()
      }
      if(motion&&animate){
        previous.animate([{transform:'none'},{transform:`translateX(${-direction*1.8}%) scale(1.05)`}],
          {duration:560,easing:ease,fill:'forwards'})
        setTimeout(retire,560)
      }else setTimeout(retire,0)
      if(!index&&i===1&&!muted&&!sound)play(true)
    }
    index=i
    pane=sections[i]
    pane.getAnimations().forEach(a=>a.cancel())
    sections.forEach(el=>el.style.zIndex=el===pane?2:1)
    pane.hidden=false
    pane.inert=false
    pane.classList.remove('still')
    root.dataset.scene=i
    root.dataset.motion=motion?'on':'off'
    root.dataset.theme=light?'light':'dark'
    root.lang=zh?'zh':'en'
    pane.scrollTop=0
    ui={light}
    ai=s.ai?.lang===root.lang?s.ai:null
    const scenes=[opening,timeline,tokens,orbits,spectrum,heat,night,review,gallery,finale]
    scenes[i]()
    draw=get('.stage')?stage(get('.stage'),i,ui):null
    startArt(animate)
    hud()
    if(motion&&animate){
      if(previous){
        lock=performance.now()+575
        pane.animate([{opacity:0,transform:`translateX(${direction*1.5}%) scale(1.04)`},{opacity:1,transform:'none'}],{duration:560,easing:ease})
      }
      const items=get(':scope > div')
      ;[...items.children].forEach((el,j)=>el.animate([{opacity:0,transform:`translateY(${direction*20}px)`},{opacity:1,transform:'none'}],
        {duration:540,delay:90+Math.min(3,j)*90,easing:ease,fill:'backwards'}))
    }
    if(autoplay)timer=setTimeout(()=>show(index+1),12000)
  }

  function move(delta){
    if(index+delta>=0&&index+delta<10&&performance.now()>=lock){
      show(index+delta)
      if(!motion)lock=performance.now()+220
    }
  }

  function bind(){
    $('#ai').onclick=()=>{
      autoplay=false
      clearTimeout(timer)
      hud()
      openWriter(s,tr,copy=>{
        s.ai=copy
        show(index,false)
      })
    }
    $('#mask').onclick=()=>{if(!s.anonymized){masked=!masked;show(index,false)}}
    $('#theme').onclick=()=>{light=!light;show(index,false)}
    $('#sound').onclick=()=>play(!sound)
    $('#track').onclick=()=>{track=(track+1)%3;play(true)}
    $('#motion').onclick=()=>{motion=!motion;show(index,false)}
    $('#lang').onclick=()=>{zh=!zh;show(index,false)}
    $('#jump').onclick=()=>{revealed=true;show(9,index!==9)}
    $('#play').onclick=()=>{autoplay=!autoplay;show(index,false)}
    $('#prev').onclick=()=>move(-1)
    $('#next').onclick=()=>move(1)
    steps.forEach((el,i)=>el.onclick=()=>show(i))
    addEventListener('keydown',e=>{
      if(e.isComposing||e.repeat||$('#writer'))return
      if(['ArrowRight','ArrowDown'].includes(e.key))move(1)
      if(['ArrowLeft','ArrowUp'].includes(e.key))move(-1)
      if(e.key===' '&&e.target.tagName!=='BUTTON'&&index&&index<9){e.preventDefault();$('#play').click()}
    })
    addEventListener('click',e=>{
      if(index===9&&motion&&!e.target.closest('button,header,footer,#card,#writer')){
        draw.burst(e.clientX,e.clientY,performance.now()/1000)
        startArt(false)
      }
      if(autoplay&&e.target.closest('section button')){
        autoplay=false
        clearTimeout(timer)
        hud()
      }
    })
    let touch,lastWheel=0
    addEventListener('touchstart',e=>{touch=e.touches[0]},{passive:true})
    addEventListener('touchend',e=>{
      if(!touch||e.target.closest('button,#writer'))return
      const dx=touch.clientX-e.changedTouches[0].clientX,dy=touch.clientY-e.changedTouches[0].clientY
      if(Math.abs(dx)>Math.abs(dy)&&Math.abs(dx)>52)move(Math.sign(dx))
      else if(Math.abs(dy)>62&&pane.scrollHeight<=pane.clientHeight+1)move(Math.sign(dy))
    })
    addEventListener('wheel',e=>{
      if($('#writer')||pane.scrollHeight>pane.clientHeight+1)return
      const now=performance.now(), pause=now-lastWheel
      lastWheel=now
      if(Math.abs(e.deltaY)>22&&pause>175)move(Math.sign(e.deltaY))
    },{passive:true})
    addEventListener('resize',()=>{draw?.resize();startArt(false)})
    addEventListener('blur',stopHold)
  }

  // Bake one grain tile instead of rasterizing a full-screen noise filter on every transition.
  const grain=document.createElement('canvas')
  grain.width=grain.height=96
  const g=grain.getContext('2d'), noise=g.createImageData(96,96)
  for(let i=0;i<noise.data.length;i+=4){
    noise.data[i]=noise.data[i+1]=noise.data[i+2]=Math.random()*255
    noise.data[i+3]=115
  }
  g.putImageData(noise,0,0)
  root.style.setProperty('--grain','url('+grain.toDataURL()+')')
  bind()

  show(index)
}
