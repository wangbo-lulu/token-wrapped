import test from 'node:test'
import assert from 'node:assert/strict'
import { stats } from '../src/stats.mjs'
import { medals, comparisons, fortunes } from '../src/extras.mjs'

const row = (d, tool, n) => ({ timestamp:new Date(2026,0,d,4,59).getTime(), tool, model:'unknown',
  input_tokens:n, output_tokens:0, cache_read_tokens:0, cache_write_tokens:0 })

test('daily leaders sum records per tool, ignoring zero usage and preserving calendar ties',()=>{
  const s=stats([row(2,'B',8),row(2,'A',6),row(2,'A',5),row(1,'C',19),row(4,'B',0)],2026)
  assert.deepEqual(s.dailyDetails['2026-01-02'],{tool:'A',toolTokens:11,tokens:19})
  assert.equal(s.dailyDetails['2026-01-04'],undefined)
  assert.equal(s.latestDate,'2026-01-02')
  assert.equal(s.lastDay,s.streakEnd)
  assert.deepEqual(s.peakDay,{date:'2026-01-01',tokens:19})
  assert.deepEqual(s.byTool,{C:19,A:11,B:8})
  assert.equal(s.totalTokens,38)
})
test('awards unlock on actual thresholds and carry the records that earned them',()=>{
  const s=stats(Array.from({length:14},(_,j)=>row(j+1,'T'+j%3,j===0?1e10:1)),2026)
  s.languages={JS:1,TS:1,SQL:1,HTML:1,CSS:1}
  const list=medals(s,true)
  assert.deepEqual(list.map(x=>x.title),['百亿俱乐部','单日十亿战神','凌晨四点见','多脑联军','连击狂魔','全栈造物主'])
  assert.match(list[1].value,/10,000,000,000/)
  const one=medals({...stats([row(1,'A',1)],2026),languages:{}},true)
  assert.equal(one.length,4)
  assert.ok(!one.some(x=>x.title.includes('亿')))
  assert.deepEqual(medals(stats([],2026),false),[])
})
test('four equivalents distinguish reference cost from unpriced tokens and fortunes are bilingual',()=>{
  const s={totalTokens:1350000,estimatedCostUsd:1299,unpricedTokens:0}
  const cards=comparisons(s,true)
  assert.equal(cards.length,4)
  assert.match(cards[0],/1 遍/)
  assert.match(cards[1],/0.03 年/)
  assert.match(cards[2],/649 杯瑞幸或 1 台 MacBook/)
  assert.match(cards[3],/13.5 本/)
  assert.doesNotMatch(comparisons({...s,unpricedTokens:s.totalTokens},false)[2],/\$/)
  assert.equal(fortunes(true).length,fortunes(false).length)
  assert.ok(new Set(fortunes(true)).size>10)
})
