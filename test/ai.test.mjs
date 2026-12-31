import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { writeStory } from '../src/ai.mjs'
import { render } from '../src/render.mjs'
import { stats } from '../src/stats.mjs'

const summary = {
  ...stats([],2026), peakProject:{ totalCommits:3 }, keywords:{修复:4}, languages:{Rust:7},
  byTool:{Cursor:20}, byModel:{'private-model':20}, anonymized:true,
  projects:[{ name:'private-project', keywords:{重构:3,实测:2}, languages:{Rust:7}, tokens:20, sessions:2, commits:3, title:'private-title' }]
}
const story = {
  introSubtitle:'屏幕那一端，藏着你替明天省下的时间。',
  projectNotes:{ P1:'写得少，改得巧。' },
  peakStory:'那天的光标闪了又闪，你把纠缠在一起的线头，耐心地一根一根分开。',
  nightStory:'只剩下键盘的声音时，你还在等最后一行结果。',
  collabReview:'你的提交里写满了修复。我刚想夸你一遍就写对了，你已经把边界条件列了一屏。跟你搭档，连我都学会先看一眼测试结果了。',
  personaTitle:'补丁裁缝', personaMotto:'把细节缝进明天。',
  letterToNextYear:'明年碰到难解的问题，记得也给自己留个暂停键。屏幕暗下去的时候，我们都可以歇一歇。等清晨第一杯咖啡放在桌边，再一起看看昨天卡住的地方。'
}
const response = data => ({ok:true,json:async()=>({choices:[{message:{content:JSON.stringify(data)}}]})})
const secret = randomUUID()
const env = { TOKEN_WRAPPED_API_KEY:secret, TOKEN_WRAPPED_BASE_URL:'https://example.org/v1/',
  TOKEN_WRAPPED_MODEL:'writer', DEEPSEEK_API_KEY:randomUUID(), OPENAI_API_KEY:randomUUID() }

test('only aggregate ranks go out and only selected prose comes back into HTML', async () => {
  let call
  const ai = await writeStory(summary,{lang:'zh'},env,async (url,init)=>{
    call={url,init}
    return response({...story,debug:secret,projectNotes:{...story.projectNotes,extra:secret}})
  })
  assert.equal(call.url.href,'https://example.org/v1/chat/completions')
  assert.ok(call.init.headers.Authorization==='Bearer '+secret)
  assert.equal(call.init.redirect,'error')
  assert.doesNotMatch(call.init.body,/private-|Cursor|dailyMap|Authorization/)
  assert.ok(!call.init.body.includes(secret))
  const payload=JSON.parse(call.init.body)
  assert.equal(payload.model,'writer')
  const [project] = JSON.parse(payload.messages[1].content).projects
  assert.equal(project.key,'P1')
  assert.equal(project.language,'Rust')
  assert.deepEqual(project.keywords,['重构','实测'])
  assert.match(payload.messages[0].content,/严禁推断对话轮数/)
  for (const key of [env.TOKEN_WRAPPED_API_KEY,env.DEEPSEEK_API_KEY,env.OPENAI_API_KEY])
    assert.ok(!call.init.body.includes(key) && !JSON.stringify(ai).includes(key))
  assert.deepEqual(ai,{...story,lang:'zh',model:'writer'})
  const html=render({...summary,projects:[],ai})
  assert.ok(!html.includes(secret))
  assert.doesNotMatch(html,/Bearer |Authorization|example\.org/)
  assert.match(html,/补丁裁缝/)
})

test('provider precedence, CLI overrides and loopback without cloud authorization', async () => {
  const calls=[]
  const request=async (url,{body,headers})=>{
    calls.push([url.href,JSON.parse(body).model,!!headers.Authorization])
    return response(story)
  }
  const options={lang:'en'}
  await writeStory(summary,options,{DEEPSEEK_API_KEY:secret,OPENAI_API_KEY:secret},request)
  await writeStory(summary,options,{OPENAI_API_KEY:secret},request)
  for(const config of [{},env])await writeStory(summary,{...options,'ai-base-url':'http://127.0.0.1:11434/v1','ai-model':'local:7b'},config,request)
  assert.deepEqual(calls,[
    ['https://api.deepseek.com/v1/chat/completions','deepseek-chat',true],
    ['https://api.openai.com/v1/chat/completions','gpt-4o-mini',true],
    ...Array(2).fill(['http://127.0.0.1:11434/v1/chat/completions','local:7b',false])
  ])
})

test('failures use offline copy without leaking errors, malformed replies or reflected credentials', async t=>{
  const warnings=[]
  const log=console.error
  console.error=message=>warnings.push(message)
  t.after(()=>{console.error=log})
  const cases=[
    [{},async()=>{throw Error('unexpected request')},'missing API key'],
    [env,async()=>{throw new DOMException(secret,'TimeoutError')},'timed out'],
    [env,async()=>({ok:false,status:401,statusText:secret}),'401'],
    [env,async()=>({ok:true,json:async()=>({choices:[{message:{content:secret}}]})}),'invalid JSON'],
    [env,async()=>response({...story,projectNotes:{}}),'invalid JSON'],
    [env,async()=>response({...story,personaMotto:secret}),'sensitive response']
  ]
  for(const [config,request,reason] of cases){
    const result=await writeStory(summary,{lang:'en'},config,request)
    assert.equal(result,undefined)
    assert.ok(warnings.at(-1).includes(reason))
    assert.match(warnings.at(-1),/offline/)
  }
  assert.ok(!warnings.join('').includes(secret))
})

test('the CLI stays offline without --ai and for aggregate JSON even with credentials',t=>{
  const dir=mkdtempSync(join(tmpdir(),'tw-offline-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  for(const args of [[],['--ai','--json']]){
    const run=spawnSync(process.execPath,['--no-experimental-fetch','bin/cli.mjs','--demo','--no-open','--out',
      join(dir,'report'),...args],{encoding:'utf8',env:{...process.env,...env}})
    assert.equal(run.status,0)
    assert.equal(run.stderr,'')
    assert.ok(!run.stdout.includes(secret))
  }
})


test('private and masked recaps send the same ranked identifiers to cloud writers', async()=>{
  const payloads=[]
  for(const anonymized of [false,true]){
    const local={...summary,anonymized,byModel:{'private-project':20}}
    const ai=await writeStory(local,{lang:'zh'},{DEEPSEEK_API_KEY:secret},async(url,{body})=>{
      assert.doesNotMatch(body,/private-|Cursor/)
      payloads.push(JSON.parse(JSON.parse(body).messages[1].content))
      return response(story)
    })
    assert.equal(ai.personaTitle,story.personaTitle)
    if(!anonymized)assert.match(render({...local,ai}),/private-project/)
  }
  assert.deepEqual(payloads[0],payloads[1])
  assert.equal(payloads[0].projects[0].key,'P1')
  assert.equal(payloads[0].models[0].name,'M1')
  assert.equal(payloads[0].tools[0].name,'T1')
})
