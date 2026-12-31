export function radar(axes){
  const at=(r,i)=>[270+r*Math.sin(i*Math.PI*.4),245-r*Math.cos(i*Math.PI*.4)]
  const points=f=>axes.map((a,i)=>at(f(a),i).join(',')).join(' ')
  const score=a=>Math.round(Math.min(1,a[1]/a[2])*100)
  const radius=a=>84+.83*score(a)
  return `<svg class="chart" viewBox="0 0 540 480">
    <defs><linearGradient id="blue" x2="0.6" y2="1"><stop stop-color="#245af1" stop-opacity=".55"/><stop offset="1" stop-color="#75bcff" stop-opacity=".1"/></linearGradient></defs>
    ${[84,105,126,147,167].map(r=>`<polygon points="${points(()=>r)}" fill="none" stroke="#bdc9e0" stroke-dasharray="${r===167?'0':'4 4'}"/>`).join('')}
    ${axes.map((_,i)=>`<path d="M270 245 L${at(167,i)}" stroke="#bec8de"/>`).join('')}
    <polygon class="area" points="${points(radius)}" fill="url(#blue)" stroke="#2563eb" stroke-linejoin="round" stroke-width="3"/>
    ${axes.map((a,i)=>{
      const [x,y]=at(radius(a),i),[tx,ty]=at(218,i)
      return `<g tabindex="0" role="button" data-axis="${i}" aria-label="${a[0]} ${score(a)}">
        <circle cx="${x}" cy="${y}" r="19" fill="transparent"/>
        <circle cx="${x}" cy="${y}" r="7" fill="#2563eb" stroke="white" stroke-width="3"/>
        <text x="${tx}" y="${ty}" text-anchor="middle">${a[0]}<tspan x="${tx}" dy="31">${score(a)}</tspan></text></g>`
    }).join('')}</svg>`
}

export function insignia(i){
  const paths=[
    'M22 40L36 25H64L78 40L50 73ZM22 40H78M36 25L42 40L50 73L58 40L64 25M42 40L50 25L58 40',
    'M20 68L45 27L58 48L65 38L82 68ZM34 46L43 43L49 50L55 44M47 68L58 48M64 24V30M61 27H67',
    'M60 22A26 26 0 1 0 78 54A23 23 0 0 1 60 22ZM34 25V43M25 34H43M64 58V68M59 63H69',
    'M50 20L77 36V65L50 80L23 65V36ZM23 36L50 51L77 36M50 51V80M23 65L50 20L77 65ZM23 36L50 80L77 36Z',
    'M54 17L27 54H46L41 83L74 42H54ZM35 26L23 42M66 72L76 59',
    'M20 38L50 22L80 38L50 54ZM20 50L50 66L80 50M20 62L50 78L80 62'
  ]
  return `<svg viewBox="0 0 100 100" aria-hidden="true">
    <defs><linearGradient id="foil${i}" x1="0" x2=".83" y2="1"><stop stop-color="#a06825"/><stop offset=".31" stop-color="#fff6bd"/><stop offset=".52" stop-color="#ce903b"/><stop offset=".76" stop-color="#fff0b6"/><stop offset="1" stop-color="#8a5618"/></linearGradient></defs>
    <g fill="none" stroke="url(#foil${i})">
      <circle cx="50" cy="50" r="48" stroke-width="2"/>
      <circle cx="50" cy="50" r="44" stroke-width="4" stroke-dasharray="1.1 2.36"/>
      <circle cx="50" cy="50" r="39"/>
      <path d="${paths[i]}" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"/>
    </g></svg>`
}
