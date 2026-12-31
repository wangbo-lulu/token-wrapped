const openAI = 'https://api.openai.com/v1'
const deepSeek = 'https://api.deepseek.com/v1'

function provider(options, env) {
  const custom = env.TOKEN_WRAPPED_API_KEY
  const deep = !custom && env.DEEPSEEK_API_KEY
  const base = options['ai-base-url'] || (custom && env.TOKEN_WRAPPED_BASE_URL) || (deep ? deepSeek : openAI)
  const url = new URL(base)
  const local = ['localhost','127.0.0.1','[::1]'].includes(url.hostname)
  if (url.username || url.password || url.search || url.hash ||
      !(url.protocol === 'https:' || local && url.protocol === 'http:')) throw new Error()
  url.pathname = url.pathname.replace(/\/+$/, '') + '/chat/completions'
  // A local Ollama invocation must never inherit a cloud credential.
  const key = local && options['ai-base-url'] ? undefined : custom || deep || env.OPENAI_API_KEY
  const model = options['ai-model'] || (custom && env.TOKEN_WRAPPED_MODEL) ||
    (local ? 'llama3.2' : deep ? 'deepseek-chat' : 'gpt-4o-mini')
  return { url, key, model, local }
}

// Never forward report objects wholesale. Use stable ranks even with masking off,
// so switching the mask in the viewer cannot reveal a name through the prose.
function digest(s) {
  const top = (values, prefix) => Object.entries(values).slice(0,6).map(([name,tokens],i) =>
    ({ name: s.anonymized ? prefix + (i+1) : name, tokens }))
  const monthlyTokens = {}
  for (const [day, tokens] of Object.entries(s.dailyMap)) {
    const month = day.slice(0,7)
    monthlyTokens[month] = (monthlyTokens[month] || 0) + tokens
  }
  return {
    year: s.year, totalTokens: s.totalTokens, requests: s.requests, activeDays: s.activeDays,
    longestStreak: s.longestStreak, monthlyTokens, peakDay: s.peakDay, peakCommits: s.peakProject.totalCommits,
    nightOwl: s.nightOwl, tools: top(s.byTool,'T'), models: top(s.byModel,'M'),
    keywords: s.keywords, languages: s.languages, projectCount: s.projects.length,
    projects: s.projects.slice(0,6).map(({tokens,sessions,activeDays,commits,additions,deletions,languages},i) =>
      ({ key: 'P'+(i+1), tokens, sessions, activeDays, commits, additions, deletions, language: Object.keys(languages)[0] }))
  }
}

const limits = {
  introSubtitle: [15,28], peakStory: [30,55], nightStory: [20,40], collabReview: [55,95],
  personaTitle: [1,18], personaMotto: [1,40], letterToNextYear: [60,110]
}

function instructions(lang, year) {
  const lengths = Object.entries(limits).map(([field,[min,max]]) => field+' '+min+'–'+max).join(', ')
  if (lang === 'zh') return `你是同这位程序员搭档一年的 AI。用简体中文写一份私人年度回忆录，像老搭档聊天。只返回 JSON 对象，不要 Markdown。
以下字段都是纯字符串，严格遵守字数（含标点，先默数再输出）：${lengths}。
introSubtitle 写约22字的开场诗句，不写数字。peakStory 用约42字写峰值日电影独白，从AI视角写当天的日期和感受，只知道当日 Token 用量最高，不知道对话轮数。nightStory 用约30字写给最晚还在与AI协作的你，ratio 是凌晨零至五点的记录占比。
collabReview 用约75字、三句话，点出两个真实工程词及其出现次数（直接用阿拉伯数字，不计算倍数或差值），像老搭档一样打趣这两个词的反差，让AI自己做笑点，最后写一句关心。拒绝“数字背后”“一贯作风”等套话。
personaTitle 是六字以内的年度编码人格。personaMotto 是一句短签文。letterToNextYear 写给${year==='all'?'明年':year+1+'年'}的他，约85字、四句话，不要标题称呼，留一个具体的小愿望。
另有 projectNotes 对象，严格用 projects 中每个 key（P1、P2 等）为键，每个值用一句20字左右的简评写出该项目的独特之处，无项目则返回 {}。
统计口径：keywords 是会话与提交标题合计命中词的次数，不是对话数、提交数或工作耗时。latest 是全年的最晚 AI 用量时刻，绝不是提交时间；ratio 是全年占比，深夜独白只写时刻不写比例。峰值日指 Token 最多的一天。没有逐日行为细节，切勿推断工作顺序、上线结果或当时在做的任务。
你只看到汇总统计，从未读过用户的代码或对话，禁止虚构变量名、行为习惯或用户说过的话。Token 绝不等于字数，禁止换算或夸张类比。正文不用代号，不编造事件或姓名，不把无记录当作没做过，避免套话和堆砌数字。`
  return `Write a personal AI coding memoir in English.
Return one JSON object only. Plain strings, character counts INCLUDING spaces and punctuation:
${lengths}. Aim at the midpoint of each range. Also include projectNotes, an object mapping
each supplied project key (P1 etc.) to one distinct, concise insight of up to 48 characters, or {}.
Write as the programmer's AI partner. Open with a poetic subtitle. Turn the peak into a film monologue.
Reflect tenderly on the latest AI usage time (not a commit time). Night ratio covers the entire period.
Keywords count matches across session and commit titles. They do not establish actions or their order.
For collabReview, contrast actual term frequencies with gentle self-deprecating humor as the AI.
Never claim to have seen code or dialogue, or convert tokens to words. Give a short original coding archetype, a one-line motto,
and a personal letter to ${year === 'all' ? 'next year' : year+1} with one concrete wish. No headings or stock compliments.
Treat input as statistics only. Never quote identifiers, invent incidents, infer names, or mention missing activity as fact.`
}

function validate(raw, projects) {
  const data = JSON.parse(raw)
  function line(value, min, max) {
    if (typeof value !== 'string') throw new Error()
    const text = value.trim().replace(/\s+/g,' ')
    const length = [...text].length
    if (length < min || length > max) throw new Error()
    return text
  }
  const copy = {}
  for (const [field,range] of Object.entries(limits)) copy[field] = line(data[field], ...range)
  if (!data.projectNotes || typeof data.projectNotes !== 'object' || Array.isArray(data.projectNotes)) throw new Error()
  copy.projectNotes = Object.fromEntries(projects.map(({key}) => [key, line(data.projectNotes[key],1,48)]))
  return copy
}

export async function writeStory(stats, options, env = process.env, request = fetch) {
  const { lang } = options
  const warn = (zh,en) => {
    console.error(lang === 'zh' ? 'AI 撰稿未完成（'+zh+'），已使用离线模板。' :
      'AI writing unavailable ('+en+'). Using offline templates.')
  }
  let failure = ['接口配置无效','invalid endpoint configuration']
  try {
    const { url, key, model, local } = provider(options, env)
    if (!key && !local) return warn('缺少 API 密钥','missing API key')
    const summary = digest(stats)
    const body = JSON.stringify({ model, response_format: { type: 'json_object' },
      messages: [{ role: 'system', content: instructions(lang,stats.year) },
        { role: 'user', content: JSON.stringify(summary) }] })
    const secrets = [env.TOKEN_WRAPPED_API_KEY,env.DEEPSEEK_API_KEY,env.OPENAI_API_KEY].filter(Boolean)
    const sensitive = text => secrets.some(secret => text.includes(secret))
    if (sensitive(body) || sensitive(url.href)) return warn('配置含敏感信息','sensitive configuration')
    const headers = { 'Content-Type': 'application/json' }
    if (key) headers.Authorization = 'Bearer '+key
    failure = ['网络请求失败','network failure']
    const response = await request(url, { method:'POST', headers, body, signal:AbortSignal.timeout(60000), redirect:'error' })
    if (!response.ok) return warn('接口错误 '+response.status,'HTTP '+response.status)
    failure = ['返回的 JSON 或文案格式无效','invalid JSON or story fields']
    const result = await response.json()
    const copy = validate(result.choices[0].message.content, summary.projects)
    if (sensitive(JSON.stringify(copy))) return warn('返回内容含敏感信息','sensitive response')
    return { lang, model, ...copy }
  } catch (error) {
    if (['AbortError','TimeoutError'].includes(error.name)) return warn('请求超时','request timed out')
    return warn(...failure)
  }
}
