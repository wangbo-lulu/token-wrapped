export function story(s) {
  const $=selector=>document.querySelector(selector), root=document.documentElement
  const sections=[...document.querySelectorAll('section')], steps=[...document.querySelectorAll('nav button')]
  const draw=stage($('#stage')), audio=music(), pointer={x:0,y:0}
  const {projects,ecosystem,peakProject:peak,peakDay,nightOwl,byModel,totalTokens}=s
  let zh=root.lang==='zh',light=root.dataset.theme==='light',masked=s.anonymized
  let index=root.dataset.view==='card'?9:0, selected=0, featured=0, motion=true, sound=false, autoplay=false
  let start, frame, timer, ui, counters, art, dateRoll
  const tr=(cn,en)=>zh?cn:en, num=n=>n.toLocaleString('en-US')
  const pct=n=>(n*100).toFixed(1)+'%'
  const fmt=n=>compact(n,zh).join('')
  const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
  const name=j=>projects[j]?(masked?projects[j].alias[root.lang]:projects[j].name):'—'
  const label=j=>esc(name(j))
  const period=s.year==='all'?'ALL TIME':s.year
  const model=Object.keys(byModel)[0], first=s.firstDay, latest=nightOwl.latest
  const languages=Object.entries(s.languages), words=Object.entries(s.keywords)
  const totals=projects.reduce((o,p)=>({share:o.share+p.share,commits:o.commits+p.commits}),{share:0,commits:0})
  const palette={TypeScript:'#459afa',JavaScript:'#ffce4c',Rust:'#ff8260',Python:'#49d5cd',CSS:'#c983ff',HTML:'#ff754e',Shell:'#92dd68',SQL:'#74b0fa',Markdown:'#9e9ef6'}
  const hues=languages.slice(0,4).map(([l],i)=>palette[l]||['#cc98ff','#ffd892','#80e5b2','#8e91ff'][i])
  if(!hues.length)hues.push('#83affe','#8cf7dc','#de99ff')
  const dictionary={修复:'Fix',优化:'Tune',上线:'Ship',实测:'Test',架构:'Design',重构:'Refactor',移动端:'Mobile',自动化:'Automate',权限:'Access',界面:'UI',排查:'Debug',打包:'Build',文档:'Docs',数据库:'Data'}
  const word=k=>zh?k:dictionary[k]
  const axes=[Object.keys(byModel).length/6,s.longestStreak/30,s.requests/(s.activeDays||1)/120,nightOwl.ratio/.4,languages.length/8].map(v=>Math.min(v,1))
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
  const tag=(n,cn,en)=>`<small>${String(n).padStart(2,'0')}　/　${tr(cn,en)}</small>`
  const metric=(n,d=0)=>`<b data-n="${n}" data-d="${d}">${num(n)}</b>`
  function page(copy,visual='') {
    sections[index].innerHTML=`<article>${copy}</article><div class="art">${visual}</div>`
    art=$('.art')
  }
  function bars(entries,denom) {
    return entries.map(([l,v],i)=>`<div class="barrow"><span>${esc(l)}</span><i style="--width:${v/denom*100}%;--color:${hues[i%hues.length]}"></i>${pct(v/denom)}</div>`).join('')
  }
  function projectPage() {
    const p=projects[selected]
    const note=ai?.projectNotes['P'+(selected+1)]
    const group=Math.floor(selected/6)*6
    page(`${tag(4,'项目宇宙','PROJECT ORBITS')}
      <h2>${tr('你的项目宇宙','Your project universe')}</h2>
      <p>${tr('辨认出 '+projects.length+' 个项目，覆盖 '+pct(totals.share)+' 的用量。',projects.length+' projects · '+pct(totals.share)+' of tokens attributed.')}</p>
      ${p?`<div id="detail" class="glass">
        <small>${selected===0?tr('年度头号主战场','MOST ACTIVE PROJECT'):tr('项目','PROJECT')+' '+(selected+1)+' / '+projects.length}</small>
        <h3>${label(selected)}</h3>
        <div class="metrics">
        <span>${p.activeDays}<em>${tr('活跃天','days')}</em></span>
        <span>${p.sessions}<em>${tr('会话','sessions')}</em></span>
        <span>${p.commits}<em>${tr('仓库提交','repo commits')}</em></span>
        <span>${pct(p.share)}<em>${tr('用量占比','token share')}</em></span></div>
        <div class="changes">${Object.keys(p.languages)[0]||tr('无语言记录','No language data')}　 <b>+${num(p.additions)}</b>　−${num(p.deletions)}</div>
        <div class="caption">${note?esc(note):p.tokens?tr('你把 '+fmt(p.tokens)+' Token 留在了这里。',fmt(p.tokens)+' tokens went into this project.'):!p.commits?tr('这里留有会话记录，用量未公开。','Sessions found without token counts.'):tr('这颗星由本地 Git 足迹点亮。','Local Git history lit this star.')}</div>
        </div>
        <div class="switch"><button id="earlier">‹</button><span>${tr('点星球探索 · 按用量排序','Tap planets · ranked by tokens')}</span><button id="later">›</button></div>`:tr('用 --repos 指定本地 Git 目录即可点亮星球。','Add a local Git folder with --repos to light up this sky.')}`)
    ui.planets=projects.slice(group,group+6).map((p,j)=>{
      const id=group+j, el=document.createElement('button')
      el.className='planet'
      el.innerHTML=`<span>${label(id)}</span>`
      el.setAttribute('aria-pressed',selected===id)
      el.onclick=()=>choose(id)
      art.append(el)
      return {id,element:el,weight:projects[0].tokens?p.tokens/projects[0].tokens:p.commits/Math.max(1,projects[0].commits)}
    })
    if(p){
      $('#earlier').onclick=()=>choose((selected+projects.length-1)%projects.length)
      $('#later').onclick=()=>choose((selected+1)%projects.length)
    }
    function choose(id){
      selected=id
      autoplay=false
      show(index,false)
    }
  }
  function content(){
    ai=s.ai?.lang===root.lang?s.ai:null
    const noData=tr('这一年还没有可用的用量记录。','No recorded usage in this period.')
    const [value,unit]=compact(totalTokens,zh,true)
    const isNight=latest&&nightOwl.ratio>0
    const terms=words.slice(0,6)
    switch(index) {
      case 0:
        page(`<small>✦　${tr('致屏幕前不曾停下的你','TO YOU, STILL AT THE KEYBOARD')}</small>
          <h1 class="${s.year==='all'?'all':''}">${period}</h1><h2>${tr('我的 AI 传记','My AI memoir')}</h2>
          <p>${ai?esc(ai.introSubtitle):tr('这一年，AI 见证了你的每一次推翻与重建。','A year of tearing things down and building them back up.')}</p>
          <button class="primary" id="open">${tr('开启我的 '+period+' AI 传记','Open my '+period+' recap')}　✦</button>`)
        $('#open').onclick=()=>{if(!sound&&!muted)toggleAudio();show(1)}
        break
      case 1:
        page(`${tag(2,'初遇 · 时间的起点','FIRST CONTACT')}
          <h2>${tr('还记得这一天吗？','Remember this day?')}</h2>
          <h1 id="date">${first?first.slice(5).replace('-',' / '):'—'}</h1>
          <p>${first?tr('从 '+first+' 的第一条用量记录开始，<br>你和 AI 并肩走过了 '+metric(s.activeDays)+' 个日夜，<br>留下 '+metric(s.requests)+' 次思维碰撞。','From the first record on '+first+',<br>you shared '+metric(s.activeDays)+' days and '+metric(s.requests)+' exchanges with AI.'):noData}</p>`)
        break
      case 2:
        page(`${tag(3,'算力回响','THE SOUND OF SCALE')}
          <h2>${tr('你的思绪，有多大声？','How loud were your ideas?')}</h2>
          <h1>${metric(+value,value.split('.')[1]?.length||0)}<sub>${unit}</sub></h1>
          <small>${num(totalTokens)} TOKENS</small>
          <p>${tr('按每本 10 万 Token 换算，约为 ','At 100k tokens per book, about ')}<b>${num(Math.round(totalTokens/1e5))}</b>${tr(' 本书的体量。',' volumes.')}</p>
          <div class="note">${tr('已知费率估值','Priced usage')}　${s.unpricedTokens===totalTokens?'—':'≈ $'+num(s.estimatedCostUsd)+' USD'}
          ${s.unpricedTokens?'<br>'+fmt(s.unpricedTokens)+tr(' Token 未计价',' tokens unpriced'):''}</div>`)
        break
      case 3: projectPage();break
      case 4: {
        const sum=languages.reduce((n,[,v])=>n+v,0)
        const year=s.year==='all'?Object.keys(s.quarterly).at(-1)?.slice(0,4):s.year
        page(`${tag(5,'代码光谱','CODE SPECTRUM')}
          <h2>${languages.length?languages[0][0]+tr('，是你的底色。',' in your DNA.'):tr('等待第一束光','Waiting for color')}</h2>
          <p>${tr('按提交涉及的文件次数 · 主力语言','Leading languages by file changes')}</p>
          <div class="bars">${bars(languages.slice(0,5),sum)}</div>
          <div class="timeline">${[1,2,3,4].map(q=>{
            const lead=s.quarterly[year+'-Q'+q]
            return `<div><b>Q${q}</b> ${label(lead?.project)}</div>`
          }).join('')}</div>`)
        break
      }
      case 5: {
        const year=s.year==='all'?Object.keys(s.dailyMap).at(-1)?.slice(0,4):s.year
        const values=Object.entries(s.dailyMap).filter(([day])=>day.startsWith(year+'-'))
        const max=Math.max(...values.map(([,n])=>n),1)
        const story=peak.project===null?tr('当天没有可归因的项目。','No project link that day.'):
          tr((peak.tokens?'那天，能追溯到的最多思绪落在 ':'按当天仓库提交数，最热闹的是 ')+label(peak.project)+'。<br>这个仓库留下了 '+peak.commits+' 次提交。',
          label(peak.project)+' led by '+(peak.tokens?'attributed tokens':'commits')+' · '+peak.commits+' repo commits.')
        page(`${tag(6,'最滚烫的那一天','PEAK DAY')}
          <h1>${peakDay?.date.slice(5).replace('-',' / ')||'—'}</h1>
          <h3>${num(peakDay?.tokens||0)} Tokens</h3>
          <p>${!peakDay?noData:ai?esc(ai.peakStory):story}</p>
          <p>${tr('最长连续活跃 ','Longest streak ')}<b>${s.longestStreak}</b>${tr(' 天',' days')}</p>`,
          `<div class="heat"><small>${year||'—'}　 /　${tr('每一格都是一天','ONE CELL PER DAY')}</small><div class="matrix">${values.map(([day,n],j)=>`<i title="${day} · ${num(n)}" style="--a:${n ? .25+.75*Math.sqrt(n/max) : .09};--j:${Math.floor(j/7)}" class="${n===max?'hot':''}"></i>`).join('')}</div></div>`)
        break
      }
      case 6:
        page(`${tag(7,'深夜独白','AFTER HOURS')}
          <h2>${tr('最晚的那一次','One last thought')}</h2>
          <h1>${latest||'—'}</h1>
          <p>${!latest?noData:ai?esc(ai.nightStory):isNight?tr('窗外的城市睡了。<br>你的屏幕和思路，还醒着。','The city was asleep.<br>Your screen and your thoughts were still awake.'):tr('你把凌晨留给了睡眠。','You kept the small hours for sleep.')}</p>`,
          `<div class="clock"><strong>${pct(nightOwl.ratio)}</strong><small>00:00 – 04:59</small></div>`)
        break
      case 7: {
        const review=terms.length?tr('“'+word(terms[0][0])+'”出现了 '+terms[0][1]+' 次。'+(terms[0][0]==='修复'?'今年的你，没少替昨天的自己收拾残局。':'连提交记录都学会了你的口头禅。'),
          '“'+word(terms[0][0])+'” appeared '+terms[0][1]+' times. Even your history knows your catchphrase.'):fortune()
        page(`${tag(8,'协作雷达','COLLABORATION')}
          <h2>${ai?tr('AI 眼中的你','Through AI’s eyes'):tr('你和 AI 的默契','Your rhythm with AI')}</h2>
          <p>${ai?esc(ai.collabReview):review}</p>${credit()}
          <div class="cloud">${terms.map(([k,n],j)=>`<span class="glass" style="--j:${j}">${word(k)}　${n}</span>`).join('')}</div>
          ${terms.length?`<div class="note">${tr('取自会话与提交标题中的通用工程词','Common terms in session and commit titles')}</div>`:''}`)
        break
      }
      case 8:
        page(`${tag(9,'年度首席搭档','PARTNER OF THE YEAR')}<h2>${tr('你的 AI 梦之队','Your AI ensemble')}</h2>
          <div class="note">${tr('按 Token 排序 · 无用量记录时展示活跃次数或天数','By tokens · activity shown when token counts are unavailable')}</div>
          <div class="roster">${tools().map(([tool,value])=>`<div><b>${esc(tool)}</b><span>${value}</span></div>`).join('')||noData}</div>
          ${traces.length?`<div class="traces glass">${tr('另检出本机痕迹','Local traces only')}　${traces.map(esc).join(' · ')}</div>`:''}`,
          `<div id="vinyl" class="glass"><small>${period}　/　NO. 01</small><div class="disc"></div>
          <h3>${esc(model||'—')}</h3><strong>${model?pct(byModel[model]/totalTokens):'—'}</strong></div>`)
        break
      case 9: finale();break
    }
  }
  function finale(){
    const title=ai?.personaTitle||s.persona[root.lang]
    const heading=s.year==='all'?tr('写给明年的你','A letter for next year'):tr('写给 '+(s.year+1)+' 年的你','A letter to you in '+(s.year+1))
    page(`${tag(10,'终章 · 年度签文','YOUR YEAR IN CODE')}
      <h2>${esc(title)}</h2>
      <p>${esc(fortune())}</p>
      ${ai?`<div class="letter"><strong>${heading}</strong>
        ${esc(ai.letterToNextYear)}${credit()}</div>`:''}
      <div id="options"><button id="private" ${s.anonymized?'disabled':''}></button><button id="edition"></button></div>
      ${projects.length?`<button id="feature">${tr('切换年度主打项目','Change featured project')}　↻<b>${label(featured)}</b></button>`:''}
      <div id="actions"></div>
      <button id="replay">${tr('↺　重播完整年度报告','↺　Replay my year')}</button>`)
    const poster=$('#poster').content.cloneNode(true)
    art.append(poster)
    $('#actions').append($('#export'))
    $('#edition').textContent=light?tr('浅白典藏','Ivory'):tr('暗夜宇宙','Midnight')
    $('#edition').onclick=toggleTheme
    $('#private').textContent=maskLabel()
    $('#private').onclick=togglePrivacy
    if(projects.length)$('#feature').onclick=()=>{
      featured=(featured+1)%projects.length
      $('#feature b').textContent=name(featured)
      paint()
    }
    function paint(){ drawCard($('#card'),s,root.lang,light,name(featured),fortune(),tools(),title) }
    paint()
    $('#export').textContent=tr('导出高清 PNG 分享海报','Save PNG poster')+'　↓'
    $('#export').title='1200 × 1800'
    $('#export').onclick=()=>{
      const link=document.createElement('a')
      link.href=$('#card').toDataURL('image/png')
      link.download='token-wrapped-'+s.year+'.png'
      link.click()
    }
    $('#replay').onclick=()=>{selected=0;show(0)}
  }
  function tick(now){
    const age=motion?Math.max(0,(now-start)/1000):2.2
    const k=1-(1-Math.min(1,age/1.35))**4
    for(const b of counters) {
      const value=Number(b.dataset.n)*k,d=+b.dataset.d
      b.textContent=d?value.toFixed(d):num(Math.round(value))
    }
    if(dateRoll&&first)dateRoll.textContent=age>=1?first.slice(5).replace('-',' / '):
      (1+Math.floor(age*68)%12)+' / '+(1+Math.floor(age*154)%28)
    if(age>=1.35){counters=[];dateRoll=null}
    draw(index,motion?now/1000:2,age,art.getBoundingClientRect(),ui)
    if(motion)frame=requestAnimationFrame(tick)
  }
  function control(selector,text,label,active){
    const b=$(selector)
    if(text!==null)b.textContent=text
    b.title=label
    b.setAttribute('aria-label',label)
    if(active!==undefined)b.setAttribute('aria-pressed',active)
  }
  const maskLabel=()=>tr('脱敏：'+(masked?'开':'关'),'Mask '+(masked?'on':'off'))
  function show(i,animate=true){
    cancelAnimationFrame(frame)
    clearTimeout(timer)
    if(!i||i===9)autoplay=false
    sections[index].replaceChildren()
    sections[index].hidden=true
    index=i
    root.dataset.scene=i
    root.dataset.motion=motion?'on':'off'
    root.dataset.theme=light?'light':'dark'
    root.lang=zh?'zh':'en'
    sections[i].hidden=false
    sections[i].classList.toggle('enter',animate)
    sections[i].scrollTop=0
    ui={light,pointer,selected,hues,ratio:nightOwl.ratio,axes,labels:zh?
      ['多脑编排','攻坚耐力','极速迭代','深夜火力','工程广度']:['Models','Streak','Pace','Night','Breadth']}
    content()
    counters=[...document.querySelectorAll('[data-n]')]
    dateRoll=$('#date')
    steps.forEach((el,j)=>el.classList.toggle('filled',j<=i))
    document.querySelectorAll('article > *').forEach((el,j)=>el.style.setProperty('--i',j))
    $('#position').textContent=String(i+1).padStart(2,'0')+'   /   10'
    $('#prev').disabled=!i
    $('#next').disabled=i===9
    $('#play').hidden=!i||i===9
    control('#prev','←',tr('上一幕','Previous'))
    control('#next','→',tr('下一幕','Next'))
    control('#play',autoplay?'Ⅱ':'▷',tr(autoplay?'暂停翻页':'自动翻页',autoplay?'Pause':'Autoplay'),autoplay)
    control('#mask',maskLabel(),tr('隐私','Privacy · ')+maskLabel(),masked)
    $('#mask').disabled=s.anonymized
    control('#theme',light?'☾':'☼',tr('切换明暗','Switch theme'))
    control('#lang',zh?'EN':'中',tr('English','中文'))
    control('#jump','▧',tr('直达海报','Poster'))
    control('#motion',tr('动效：'+(motion?'开':'关'),'FX '+(motion?'on':'off')),tr('动效','Motion'),motion)
    soundLabel()
    start=performance.now()-(animate?0:2200)
    tick(performance.now())
    if(autoplay)timer=setTimeout(()=>show(index+1),12000)
  }
  let muted=false
  function soundLabel(){control('#sound',null,tr(sound?'音乐开 · 静音':'音乐关 · 播放',sound?'Mute':'Play music'),sound)}
  async function toggleAudio(){
    sound=!sound
    muted=!sound
    soundLabel()
    try { await audio(sound) }
    catch {
      sound=false
      soundLabel()
      $('#position').textContent=tr('浏览器不支持音频','Audio unavailable')
    }
  }
  function togglePrivacy(){if(!s.anonymized){masked=!masked;show(index,false)}}
  function toggleTheme(){light=!light;show(index,false)}
  $('#mask').onclick=togglePrivacy
  $('#theme').onclick=toggleTheme
  $('#sound').onclick=toggleAudio
  $('#motion').onclick=()=>{motion=!motion;show(index,false)}
  $('#lang').onclick=()=>{zh=!zh;show(index,false)}
  $('#jump').onclick=()=>show(9)
  $('#play').onclick=()=>{autoplay=!autoplay;show(index,false)}
  steps.forEach((el,i)=>el.onclick=()=>show(i))
  function move(delta){
    if(index+delta>=0 && index+delta<10)show(index+delta)
  }
  $('#prev').onclick=()=>move(-1)
  $('#next').onclick=()=>move(1)
  addEventListener('keydown',e=>{
    if(e.isComposing)return
    if(['ArrowRight','ArrowDown'].includes(e.key))move(1)
    if(['ArrowLeft','ArrowUp'].includes(e.key))move(-1)
    if(e.key===' '&&e.target.tagName!=='BUTTON'&&index&&index<9){e.preventDefault();$('#play').click()}
  })
  let touch,lastWheel=0
  addEventListener('pointermove',e=>{
    if(!motion)return
    pointer.x=e.clientX/innerWidth-.5
    pointer.y=e.clientY/innerHeight-.5
    root.style.setProperty('--x',pointer.x)
    root.style.setProperty('--y',pointer.y)
  })
  addEventListener('touchstart',e=>{touch=e.touches[0]},{passive:true})
  addEventListener('touchend',e=>{
    if(!touch||e.target.closest('button,.roster'))return
    const dx=touch.clientX-e.changedTouches[0].clientX,dy=touch.clientY-e.changedTouches[0].clientY
    if(Math.abs(dx)>Math.abs(dy)&&Math.abs(dx)>52)move(Math.sign(dx))
    else if(Math.abs(dy)>62 && sections[index].scrollHeight<=sections[index].clientHeight+1)move(Math.sign(dy))
  })
  addEventListener('wheel',e=>{
    if(e.target.closest('.roster')||sections[index].scrollHeight>sections[index].clientHeight+1)return
    if(Math.abs(e.deltaY)>22&&performance.now()-lastWheel>720){
      lastWheel=performance.now()
      move(Math.sign(e.deltaY))
    }
  },{passive:true})
  addEventListener('resize',()=>{if(!motion)tick(performance.now())})
  show(index)
}
