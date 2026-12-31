import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { execFile, spawnSync } from 'node:child_process'
import { promisify } from 'node:util'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'

function demo(t,locale,...args) {
  const dir=mkdtempSync(join(tmpdir(),'tw-v21-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true,maxRetries:3}))
  const file=join(dir,'report.html')
  const run=spawnSync(process.execPath,['bin/cli.mjs','--demo','--year','2026','--no-open','--out',file,...args],
    {encoding:'utf8',timeout:10000,env:{SystemRoot:process.env.SystemRoot,...locale}})
  assert.equal(run.status,0,run.stderr)
  return {dir,file,html:readFileSync(file,'utf8'),warning:run.stderr}
}

test('locale follows LC_ALL, LANG and the platform, unless --lang overrides them',t=>{
  for(const [env,lang,...args] of [
    [{LANG:'zh_CN.UTF-8'},'zh'],[{LC_ALL:'zh-Hant',LANG:'en_US'},'zh'],[{LANG:'en_US'},'en'],
    [{LANG:'zh_CN'},'en','--lang','en'],[{LC_ALL:'C'},'zh','--lang','zh']
  ]){
    assert.ok(demo(t,env,...args).html.includes('<html lang="'+lang+'"'))
  }
})

test('non-TTY --ai without credentials warns and completes offline',t=>{
  const {html,warning}=demo(t,{LANG:'en_US'},'--ai')
  assert.match(warning,/missing API key.*offline/)
  assert.doesNotMatch(warning,/Choose a provider/)
  assert.ok(html.includes('id="intro"'))
})

const story = {
  introSubtitle:'光标替春天写下序言，回车键收好了冬天。',
  projectNotes:Object.fromEntries([1,2,3,4].map(i=>['P'+i,'行星 '+i+' 已经收到来自地球的回信。'])),
  peakStory:'日历中那一格比其余日子都亮，我在一整片光里，认出了属于这一年的峰值。',
  nightStory:'最晚的那一刻，屏幕还亮着，愿你今晚能早点休息。',
  collabReview:'你的词典里有优化，也有实测。我正想得意地说完美，你就提醒我再看看测试结果。连我这个搭档都学会了，先核对数字再下结论。',
  personaTitle:'星图绘师', personaMotto:'把好奇心留给明天。',
  letterToNextYear:'新的一年，愿你有更多从容散步的午后。偶尔放下键盘，去听一听公园里的鸟鸣。遇到有趣的事，别急着把它记成待办。每个不被打扰的周末，都值得慢慢度过。'
}
function mock(receive) {
  return createServer(async (req,res)=>{
    res.setHeader('Access-Control-Allow-Origin','*')
    res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS')
    res.setHeader('Access-Control-Allow-Headers','authorization, content-type')
    res.setHeader('Access-Control-Allow-Private-Network','true')
    if(req.method==='OPTIONS')return res.writeHead(204).end()
    let body=''
    for await(const chunk of req)body+=chunk
    receive(req,body)
    res.setHeader('Content-Type','application/json')
    res.end(JSON.stringify({choices:[{message:{content:JSON.stringify(story)}}]}))
  })
}

// Run inside the generated offline file, with no driver or npm packages.
async function exercise(base,expected) {
  const q=s=>document.querySelector(s)
  const check=(value,message)=>{if(!value)throw Error(message)}
  const secret=crypto.randomUUID()
  const drawn=[]
  const ctx=CanvasRenderingContext2D.prototype, original=ctx.fillText
  ctx.fillText=function(text,...args){
    if(this.canvas.id==='card')drawn.push(text)
    return original.call(this,text,...args)
  }
  q('#motion').click()
  q('#ai').click()
  const key=q('#ai-key'), url=q('#ai-base'), model=q('#ai-model'), choices=document.querySelectorAll('.providers input')
  check(choices.length===5&&choices[0].checked&&!q('details').open&&key.type==='password','initial dialog')
  const defaults=[
    ['https://api.deepseek.com/v1','deepseek-chat'],['https://api.openai.com/v1','gpt-4o-mini'],
    ['https://open.bigmodel.cn/api/paas/v4','glm-4-flash'],['http://127.0.0.1:11434/v1','qwen2.5:7b'],['','']
  ]
  for(const [i,choice] of choices.entries()){
    choice.click()
    check(url.value===defaults[i][0]&&model.value===defaults[i][1]&&key.disabled===(i===3),'preset '+i)
  }
  check(q('details').open&&calls===0&&!performance.getEntriesByType('resource').length,'offline before generation')
  key.value=secret
  url.value=base
  url.dispatchEvent(new Event('input'))
  model.value='test-model'
  check(!document.documentElement.outerHTML.includes(secret),'password appeared in markup')
  await q('#generate').onclick()
  check(!q('#writer')&&calls===1&&q('#toast').textContent.includes('已生效'),'apply without reloading')
  check(q('#intro p').textContent===expected.introSubtitle,'intro')
  for(const [i,selector,line] of [[3,'#detail p',expected.projectNotes.P1],[5,'.battle p',expected.peakStory],
    [6,'.midnight p',expected.nightStory],[7,'blockquote',expected.collabReview]]){
    document.querySelectorAll('nav button')[i].click()
    check(q(selector).textContent===line,'scene '+i)
  }
  q('#jump').click()
  check(q('.ending h2').textContent===expected.personaTitle&&q('.ending p').textContent===expected.personaMotto,'persona')
  check(q('.letter').textContent.includes(expected.letterToNextYear),'letter')
  check(drawn.includes(expected.personaTitle)&&drawn.includes(expected.personaMotto)&&!drawn.join('').includes(secret),'poster')
  check(!key.value&&!localStorage.length&&!sessionStorage.length&&!writes,'persistent storage')
  check(!document.documentElement.outerHTML.includes(secret)&&!location.href.includes(secret),'HTML or URL')
}

test('browser presets, offline startup and private mock generation refresh the story and poster',async t=>{
  const chrome=[process.env.CHROME_PATH,
    ...['ProgramFiles','ProgramFiles(x86)','LOCALAPPDATA'].flatMap(k=>['Google/Chrome','Microsoft/Edge'].map(
      app=>join(process.env[k]||'',app,'Application',app.startsWith('Google')?'chrome.exe':'msedge.exe'))),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser'
  ].find(p=>p&&existsSync(p))
  if(!chrome)return t.skip('Set CHROME_PATH to run the Chromium integration test')
  const {dir,file,html}=demo(t,{LANG:'zh_CN'})
  const requests=[]
  const server=mock((req,body)=>{
    const auth=req.headers.authorization
    requests.push({url:req.url,body,authorized:!!auth?.startsWith('Bearer '),leaked:!!auth&&body.includes(auth.slice(7))})
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>server.close())
  const base='http://127.0.0.1:'+server.address().port+'/v1'
  const guard=`let calls=0,writes=0
    const send=window.fetch.bind(window)
    window.fetch=(url,init)=>{
      calls++
      if(url.href!==${JSON.stringify(base+'/chat/completions')})throw Error('unexpected URL')
      return send(url,init)
    }
    Storage.prototype.setItem=()=>{writes++}
  `
  const run=`<script>(${exercise})(${JSON.stringify(base)},${JSON.stringify(story)})
    .then(()=>document.body.textContent='PASS',e=>document.body.textContent='FAIL '+e.message)</script>`
  const original=html.replace('<script>',()=>'<script>'+guard).replace('</body>',()=>run+'</body>')
  writeFileSync(file,original)
  const {stdout}=await promisify(execFile)(chrome,['--headless=new','--disable-background-networking','--no-first-run',
    '--user-data-dir='+join(dir,'profile'),'--incognito','--virtual-time-budget=8000','--dump-dom',pathToFileURL(file).href],
    {timeout:25000,maxBuffer:4e6,windowsHide:true})
  assert.ok(stdout.includes('<body>PASS</body>'),stdout.match(/<body>FAIL [^<]*/)?.[0]||'Browser did not finish')
  assert.equal(requests.length,1)
  const [req]=requests
  assert.equal(req.url,'/v1/chat/completions')
  assert.ok(req.authorized&&!req.leaked)
  assert.doesNotMatch(req.body,/atlas-docs|chrono-sync|nebula-cli|pulse-ui|dailyMap|byModel/)
  const payload=JSON.parse(req.body)
  assert.equal(payload.response_format.type,'json_object')
  assert.equal(payload.model,'test-model')
  assert.deepEqual(JSON.parse(payload.messages[1].content).projects.map(p=>p.key),['P1','P2','P3','P4'])
  assert.ok(readFileSync(file,'utf8')===original,'Generated HTML changed on disk')
})
