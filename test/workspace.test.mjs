import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { inventory } from '../src/scanners/ecosystem.mjs'
import { scan } from '../src/scanners/index.mjs'
import { workspace } from '../src/scanners/workspace.mjs'
import { stats } from '../src/stats.mjs'
import { render } from '../src/render.mjs'

function sandbox(t) {
  const home = mkdtempSync(join(tmpdir(),'tw-work-'))
  t.after(()=>rmSync(home,{recursive:true,force:true}))
  return home
}
const day = '2026-04-13T12:00:00'
function log(home,folder,rows) {
  mkdirSync(join(home,folder),{recursive:true})
  writeFileSync(join(home,folder,'sample.jsonl'),rows.map(row=>JSON.stringify(row)).join('\n'))
}
test('joins nested cwd, repository history, keyword whitelist and date boundaries without leaking names',async t =>{
  const home=sandbox(t), root=join(home,'fictional-river')
  mkdirSync(join(root,'lib'),{recursive:true})
  function git(date,...args){
    execFileSync('git',['-c','user.name=Test','-c','user.email=test@example.invalid','-c','commit.gpgsign=false',...args],
      {cwd:root,env:{...process.env,GIT_AUTHOR_DATE:date,GIT_COMMITTER_DATE:date},stdio:'pipe'})
  }
  git(day,'init','-q')
  function commit(date,body,title){
    writeFileSync(join(root,'lib','file name.ts'),body)
    git(date,'add','.')
    git(date,'commit','-qm',title)
  }
  commit('2025-12-31T12:00:00','one\n','release')
  commit(day,'two\nthree\n','fix: confidential')
  git(day,'commit','--allow-empty','-qm','test')
  commit('2027-01-01T12:00:00','four\n','release')
  log(home,'.codex/sessions',[
    {type:'session_meta',payload:{cwd:join(root,'lib'),id:'local',title:'优化 confidential'}},
    ...[1,2].map(n=>({type:'token_usage_record',timestamp:day,payload:{response_id:'r'+n,usage:{input_tokens:11,output_tokens:4}}}))
  ])
  const rows=await scan({home}), s=stats(rows,2026), w=workspace(rows,s,{repos:[home,root]})
  assert.equal(w.projects.length,1)
  const [p]=w.projects
  assert.equal(p.name,'fictional-river')
  assert.deepEqual([p.sessions,p.tokens,p.share,p.commits,p.activeDays,p.additions,p.deletions],[1,30,1,2,1,2,1])
  assert.deepEqual(p.languages,{TypeScript:1})
  assert.deepEqual(w.languageLines,{TypeScript:3})
  assert.equal(w.quarterly['2026-Q2'].project,0)
  assert.deepEqual(w.peakProject,{project:0,commits:2,totalCommits:2,tokens:30})
  assert.deepEqual(p.keywords,{优化:1,修复:1,实测:1})
  assert.deepEqual(w.keywords,{优化:1,修复:1,实测:1})
  assert.ok(!JSON.stringify(w).includes('confidential'))
  assert.ok(!JSON.stringify(rows).includes(home))
  const safe=workspace(rows,s,{anonymize:true})
  assert.equal(safe.projects[0].alias.zh,'全栈工作台 α')
  assert.doesNotMatch(render({...s,...safe}),/fictional-river|confidential/)
})
test('Buddy function calls, cache-inclusive input, duplicates and activity-only sessions',async t =>{
  const home=sandbox(t),ledger=inventory(2026)
  const row={type:'function_call',timestamp:day,id:'req',sessionId:'s',message:{usage:{
    total_tokens:25,input_tokens:21,output_tokens:4,cache_read_input_tokens:17}}}
  log(home,'.workbuddy/projects',[row,row])
  log(home,'.codebuddy/projects',[{...row,id:'req2'}])
  log(home,'.claude/projects',[{type:'user',sessionId:'u',timestamp:day}])
  log(home,'.codex/sessions',[{type:'token_usage_record',timestamp:day,payload:{response_id:'mirror',usage:{input_tokens:13}}}])
  const dir=join(home,process.platform==='win32'?'AppData/Roaming':process.platform==='darwin'?'Library/Application Support':'.config')
  log(dir,'orca/codex-runtime-home/home/sessions',[{type:'token_usage_record',timestamp:day,payload:{response_id:'mirror',usage:{input_tokens:13}}}])
  const rows=await scan({home,ledger}),s=stats(rows,2026)
  assert.equal(s.totalTokens,63)
  assert.equal(s.cacheReadTokens,34)
  assert.equal(rows.length,3)
  const tools=ledger.summarize(rows,s.byTool)
  assert.deepEqual(tools.find(r=>r.tool==='Claude Code'),{tool:'Claude Code',activeDays:1,sessions:1,tokens:null})
})
const sqlite=process.getBuiltinModule?.('node:sqlite')
test('Qoder turn totals stay disjoint and Orca contributes activity only',{skip:!sqlite},async t =>{
  const home=sandbox(t),ledger=inventory(2026)
  const config=join(home,process.platform==='win32'?'AppData/Roaming':process.platform==='darwin'?'Library/Application Support':'.config')
  for (const [folder,name] of [['Qoder','main.sqlite'],['orca','agent-session-domain.db']]) {
    mkdirSync(join(config,folder),{recursive:true})
    const db=new sqlite.DatabaseSync(join(config,folder,name))
    if(folder==='Qoder')db.exec("CREATE TABLE chat_sessions(session_id,cwd); INSERT INTO chat_sessions VALUES('a',NULL); CREATE TABLE chat_session_messages(session_id,turn_id,created_at,turn_total_tokens); INSERT INTO chat_session_messages VALUES('a',2,1780000000000,500),('a',2,1780000000000,500)")
    else db.exec("CREATE TABLE journal_items(session_id,turn_completed_at); INSERT INTO journal_items VALUES('a',1780000000000)")
    db.close()
  }
  const compact = sessionId => ({sessionId,type:'system',timestamp:day,uuid:'compact-'+sessionId,
    compactUsage:{input_tokens:40,cache_read_input_tokens:30,output_tokens:4}})
  log(home,'.qoder-cn/projects',[compact('a'),compact('b'),compact('b')])
  const rows=await scan({home,ledger}),s=stats(rows,2026)
  assert.equal(s.totalTokens,544)
  assert.equal(s.cacheReadTokens,30)
  assert.equal(s.unclassifiedTokens,500)
  assert.equal(s.unpricedTokens,544)
  assert.equal(ledger.summarize(rows,s.byTool).find(r=>r.tool==='Orca').activeDays,1)
})
