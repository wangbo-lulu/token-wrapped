export function comparisons(s,zh) {
  const n=s.totalTokens, cost=s.estimatedCostUsd
  const fmt=x=>x.toLocaleString('en-US',{maximumFractionDigits:2})
  const trilogy=fmt(n/1350000), years=fmt(n/1.5/60/60/24/365), books=fmt(n/1e5)
  const cash=`≈ $${fmt(cost)}`, coffee=fmt(Math.floor(cost/2)), mac=fmt(Math.floor(cost/1299))
  const estimate=s.unpricedTokens===n ? (zh?'暂无已知费率':'No priced tokens') : zh?
    `公开费率估值 ${cash}，约 ${coffee} 杯瑞幸或 ${mac} 台 MacBook`:
    `${cash} at list rates ≈ ${coffee} coffees or ${mac} MacBooks`
  return zh?[
    `像把《三体》三部曲，从头到尾读了 ${trilogy} 遍`,
    `每分钟打 60 个字，连敲 ${years} 年也不歇手`,
    estimate+(s.unpricedTokens?`（${fmt(s.unpricedTokens)} Token 未计价）`:''),
    `摞成一座书塔，足有 ${books} 本十万 Token 的厚书`
  ]:[
    `About ${trilogy} reads of the entire Three-Body trilogy`,
    `Typing nonstop at 60 characters a minute for ${years} years`,
    estimate+(s.unpricedTokens?` (${fmt(s.unpricedTokens)} unpriced)`:''),
    `A tower of ${books} books at 100,000 tokens each`
  ]
}

export function medals(s,zh) {
  if(!s.totalTokens)return []
  const tr=(a,b)=>zh?a:b, num=n=>n.toLocaleString('en-US')
  const result=[]
  function add(icon,title,value,note){result.push({icon,title,value,note})}
  const n=s.totalTokens, peak=s.peakDay, tools=Object.keys(s.byTool).length, langs=Object.keys(s.languages).length
  add(0,n>=1e10?tr('百亿俱乐部','10B club'):n>=1e9?tr('十亿俱乐部','Billion club'):tr('初次点火','Ignition'),
    num(n)+' Tokens',tr('我的算盘申请了一块宽屏。','My abacus wants a wider screen.'))
  add(1,peak.tokens>=1e9?tr('单日十亿战神','Billion day'):tr('巅峰时刻','Summit'),
    peak.date+' · '+num(peak.tokens)+' Tokens',tr('这一格热得可以煎蛋。','Hot enough to fry an egg.'))
  if(s.nightOwl.latest.startsWith('04:'))add(2,tr('凌晨四点见','4 AM club'),s.latestDate+' · '+s.nightOwl.latest,
    tr('早班的鸟和你打了个照面。','The early bird waved hello.'))
  if(tools>=3)add(3,tr('多脑联军','Ensemble'),tools+tr(' 种有用量的工具',' metered tools'),
    tr('全员到齐，今天谁写会议纪要？','A full house. Who takes minutes?'))
  add(4,s.longestStreak>=14?tr('连击狂魔','On fire'):tr('日历留印','First mark'),
    tr('连续活跃 ','Best streak · ')+s.longestStreak+tr(' 天',' days'),tr('日历也有了自己的摩斯密码。','Your calendar learned Morse code.'))
  if(langs>=5)add(5,tr('全栈造物主','Polyglot'),langs+tr(' 种文件语言',' file languages'),
    tr('连分号都得先看文件后缀。','Even punctuation checks the file extension.'))
  else if(result.length<4)add(5,tr('时间旅人','Time capsule'),s.firstDay+' — '+s.lastDay,
    tr('第一步也值得存档。','Every first step deserves a save.'))
  return result
}

export function fortunes(zh){
  return zh?['一把过审 / 周五晚改库','提前下班 / 梦里调试','灵感爆发 / 忘记保存','写好注释 / 只写「临时」','一次编过 / 盲猜参数','多晒太阳 / 咖啡续命','周末出游 / 随身带活','读懂报错 / 玄学重启','大胆重构 / 裸奔上线','准时吃饭 / 空腹开会','写个小工具 / 重造轮子','合并顺利 / 强推主线'].map(x=>'上上签 · 宜 '+x.replace(' / ','　忌 ')):
  ['First-pass review / Friday migrations','Leave early / Debugging dreams','Bright ideas / Unsaved edits','Kind comments / TODO forever','Green builds / Guessing flags','Sunshine / Coffee marathons','A getaway / Packing work','Read the error / Ritual reboots','Refactor / Skip tests','Lunch / Hungry meetings','Tiny tools / Reinvent wheels','Clean merges / Force pushes'].map(x=>'Lucky · '+x.replace(' / ',' · Avoid '))
}
