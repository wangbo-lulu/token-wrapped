export function openWriter(stats,tr,apply) {
  const lang=document.documentElement.lang
  const dialog=document.createElement('dialog')
  dialog.id='writer'
  dialog.setAttribute('aria-labelledby','writer-title')
  const labels=['DeepSeek','OpenAI',tr('智谱 GLM','GLM'),tr('本地 Ollama（免 Key）','Local Ollama (no key)'),tr('自定义中转站','Custom endpoint')]
  const generate=tr('立即生成 AI 灵魂文案','Generate my AI story')
  dialog.innerHTML=`<div class="writer-panel">
    <div class="writer-top">
      <div class="writer-star" aria-hidden="true">✦</div>
      <div><h2 id="writer-title">${tr('AI 深度解读','AI commentary')}</h2>
      <p>${tr('让 AI 写下你的开场白和年末短笺。','Let AI write your opening line and year-end letter.')}</p></div>
      <button id="writer-close" aria-label="${tr('关闭','Close')}">×</button>
    </div>
    <fieldset>
      <legend>${tr('选择服务商','Choose a provider')}</legend>
      <div class="providers">${labels.map((name,i)=>`<label><input type="radio" name="provider" value="${i}"><span>${name}</span></label>`).join('')}</div>
      <label class="key-label">API Key<input id="ai-key" type="password" autocomplete="off" spellcheck="false"></label>
      <details><summary>${tr('自定义接口/模型','Customize endpoint / model')}<span></span></summary>
        <label>Base URL<input id="ai-base" type="url" autocomplete="off" spellcheck="false"></label>
        <label>Model<input id="ai-model" autocomplete="off" spellcheck="false"></label>
      </details>
    </fieldset>
    <div class="writer-privacy">
      <b><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 2 3 6v6q1 7 9 10 8-3 9-10V6zM8 12l3 3 5-6"/></svg>${tr('不发送聊天记录或真实项目名','No chat messages or real project names')}</b>
      ${tr('Key 仅在浏览器内存直连你所选接口，不存本地、不经过第三方，仅发送脱敏统计摘要','Your key stays in memory and goes directly to your chosen provider. Only anonymized statistics are sent. No local storage or intermediary.')}
    </div>
    <p role="alert"></p>
    <button id="generate">✦　${generate}</button>
  </div>`
  const get=q=>dialog.querySelector(q)
  const key=get('#ai-key'), base=get('#ai-base'), model=get('#ai-model')
  const error=get('[role=alert]'), button=get('#generate'), fields=get('fieldset')
  const details=get('details')
  let controller
  function choose(i){
    base.value=presets[i].base
    model.value=presets[i].model
    get('summary span').textContent=model.value
    details.open=!base.value
    key.value=''
    key.disabled=i===3
    key.placeholder=key.disabled?tr('免填，使用本机模型','No key needed'):tr('粘贴你的 API Key','Paste your API key')
    error.textContent=''
  }
  get('.providers').onchange=e=>choose(Number(e.target.value))
  get('input[type=radio]').checked=true
  choose(0)
  base.oninput=()=>{
    if(presets[get('.providers input:checked').value].base)key.value=''
    key.disabled=false
    key.placeholder=tr('粘贴你的 API Key','Paste your API key')
  }
  model.oninput=()=>{get('summary span').textContent=model.value}
  function close(){
    controller?.abort()
    key.value=''
    dialog.close()
    dialog.remove()
    removeEventListener('pagehide',close)
  }
  get('#writer-close').onclick=close
  dialog.oncancel=e=>{e.preventDefault();close()}
  dialog.onclick=e=>{if(e.target===dialog)close()}
  let start
  get('.writer-top').ontouchstart=e=>{start=e.touches[0].clientY}
  get('.writer-top').ontouchend=e=>{if(e.changedTouches[0].clientY-start>60)close()}
  addEventListener('pagehide',close)
  document.body.append(dialog)
  dialog.showModal()
  button.onclick=async()=>{
    const secret=key.value.trim(), writingModel=model.value.trim()
    let target
    try { target=endpoint(base.value.trim()) }
    catch {
      details.open=true
      error.textContent=tr('请输入可信的 HTTPS 地址，本机接口也可用 HTTP。','Use a trusted HTTPS URL, or HTTP on localhost.')
      return base.focus()
    }
    if(!writingModel){
      details.open=true
      error.textContent=tr('请填写模型名称。','Enter a model name.')
      return model.focus()
    }
    if(!target.local&&!secret){
      error.textContent=tr('请粘贴 API Key，或选用本地 Ollama。','Paste your API key or choose local Ollama.')
      return key.focus()
    }
    const {body,projects}=storyRequest(stats,lang,writingModel)
    if(secret&&(body.includes(secret)||target.url.href.includes(secret))){
      error.textContent=tr('请只在 API Key 栏填写密钥。','Enter the key only in the API Key field.')
      return
    }
    const headers={'Content-Type':'application/json'}
    if(secret)headers.authorization=['Bearer',secret].join(' ')
    fields.disabled=button.disabled=true
    button.textContent=tr('正在为你写作…','Writing your story…')
    error.textContent=''
    controller=new AbortController()
    const timeout=setTimeout(()=>controller.abort(),60000)
    let failure=tr('连接失败。请检查地址和网络，若接口不支持浏览器跨域（CORS），请在终端运行 --ai。','Check your connection and URL. If the provider blocks browser requests (CORS), run --ai in a terminal.')
    try {
      const request=window.fetch.bind(window)
      const response=await request(target.url,{method:'POST',headers,body,signal:controller.signal,
        redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'})
      if(!response.ok){
        const code=response.status
        error.textContent=code===401||code===403?tr('请检查 Key 是否正确、是否有权使用该模型。','Check your key and access to this model.')
          :code===402||code===429?tr('请检查账户余额和调用额度，或稍后重试。','Check your balance and rate limits or retry later.')
          :tr('请求失败，请检查接口和模型名称。','Request failed. Check your endpoint and model.')+' ('+code+')'
        return
      }
      failure=tr('返回的文案格式不完整，请重试或换一个模型。','Incomplete story. Retry or choose a different model.')
      const data=await response.json()
      const copy=validate(data.choices[0].message.content,projects)
      if(secret&&JSON.stringify(copy).includes(secret))throw new Error()
      if(!dialog.open)return
      apply({lang,model:writingModel,...copy})
      close()
      const toast=document.querySelector('#toast')
      toast.textContent=tr('✨ AI 深度解读已生效','✨ AI commentary applied')
      clearTimeout(toast.timer)
      toast.timer=setTimeout(()=>{toast.textContent=''},3000)
    } catch {
      error.textContent=controller.signal.aborted?tr('请求超时，请稍后重试。','Timed out. Please retry.'):failure
    } finally {
      clearTimeout(timeout)
      fields.disabled=button.disabled=false
      button.textContent='✦　'+generate
    }
  }
}
