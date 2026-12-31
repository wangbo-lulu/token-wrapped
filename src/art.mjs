export function stage(canvas,id,ui){
  const g=canvas.getContext('2d'), tau=Math.PI*2, {light}=ui
  const backdrop=document.createElement('canvas'), b=backdrop.getContext('2d')
  let w,h,scale
  const scenery=[3,6,9].includes(id)
  if(scenery){
    backdrop.className='backdrop'
    backdrop.setAttribute('aria-hidden','true')
    canvas.before(backdrop)
  }
  const rnd=i=>Math.abs(Math.sin(i*731.563)*8943.273)%1
  const sparks=[]
  function disc(c,x,y,r,color){
    c.fillStyle=color
    c.beginPath()
    c.arc(x,y,r,0,tau)
    c.fill()
  }
  function glow(x,y,r,color){
    const f=b.createRadialGradient(x,y,0,x,y,r)
    f.addColorStop(0,color)
    f.addColorStop(1,color.slice(0,7)+'00')
    b.fillStyle=f
    b.fillRect(x-r,y-r,2*r,2*r)
  }
  function windowLights(){
    for(let i=1;i<105;i++){
      const x=w*rnd(i),y=h*(.26+.68*rnd(i+711))
      if(Math.abs(x/w-.5)<.22)continue
      const r=6+42*rnd(77+i), warm=rnd(i+19)>.49
      const c=warm?'#ffac50':'#458ad3'
      glow(x,y,r*2.7,c+'26')
      disc(b,x,y,r,c+'25')
      if(i%4===0)glow(x,y,r*1.12,warm?'#ffe0aaba':'#9dddffaa')
    }
    for(let j=1;j<820;j++){
      const x=w*rnd(j+157), y=h*rnd(j+223), r=.5+2.7*rnd(j+9)
      b.fillStyle='#02081145'
      b.beginPath();b.ellipse(x,y,r,r*1.4,.25,0,tau);b.fill()
      disc(b,x+.12*r,y+.78*r,.51*r,'#d6e5f032')
    }
  }
  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight
    scale=Math.min(2,devicePixelRatio)
    canvas.width=Math.round(w*scale)
    canvas.height=Math.round(h*scale)
    if(scenery){
      backdrop.width=canvas.width
      backdrop.height=canvas.height
    }
    g.setTransform(scale,0,0,scale,0,0)
    b.setTransform(scale,0,0,scale,0,0)
    if(id===6)windowLights()
    if(id===3||id===9)for(let i=1;i<490;i++)disc(b,w*rnd(i),h*rnd(i+862),.2+rnd(2*i),light?'#5963a372':'#ffe7b484')
    if(id===3){
      const cx=w*.5,cy=h*.5
      glow(cx,cy,h*.46,'#ec805478')
      glow(cx,cy,h*.21,'#ffb34daa')
      disc(b,cx,cy,Math.min(w*.045,h*.088),'#ffe3aa')
      const slots=[[-.45,-.63],[.67,.45],[-.79,.3],[.25,-.78],[-.12,.82],[.88,-.29]]
      ui.planets.forEach((el,i)=>{
        const [dx,dy]=slots[i]
        const x=dx*w*.46,y=dy*h*.46
        const a=w*.47, ry=Math.abs(y)/Math.sqrt(1-(x/a)**2)
        b.beginPath();b.ellipse(cx,cy,a,ry,0,0,tau)
        b.strokeStyle=light?'#5267b964':'#dfd7ff46';b.stroke()
        el.style.left=cx+x+'px'
        el.style.top=cy+y+'px'
      })
    }
  }
  function pulse(age){
    const {days,from,to,max}=ui
    const step=w/Math.max(days.length,1), n=Math.min(days.length,Math.ceil(days.length*age/.98))
    const cy=h*.55
    g.fillStyle='#8f6e5314'
    for(let x=0;x<w;x+=step*7)g.fillRect(x,0,1,h)
    for(let y=cy%22;y<h;y+=22)g.fillRect(0,y,w,1)
    g.fillStyle='#fa602323'
    g.fillRect(from*step,0,(to-from+1)*step,h)
    g.lineWidth=1.3;g.lineJoin='round'
    for(let j=0;j<n;j++){
      const x=j*step,y=days[j]?h*(.05+.47*Math.sqrt(days[j]/max)):0
      g.strokeStyle=j>=from&&j<=to?'#ff5423':days[j]?'#332a23':'#ac9a82'
      g.beginPath()
      g.moveTo(x,cy);g.lineTo(x+step*.3,cy-y);g.lineTo(x+step*.68,cy+y*.66)
      g.lineTo(x+step,cy);g.stroke()
    }
    const tip=age<1?n*step:(to+.5)*step
    disc(g,tip,cy,10+Math.sin(age*3)*4,'#ff510634')
    disc(g,tip,cy,4,'#ff5529')
  }
  function waves(t){
    const grad=g.createLinearGradient(0,0,w,0)
    grad.addColorStop(0,'#34bafd')
    grad.addColorStop(.28,'#4cf3ff')
    grad.addColorStop(.5,'#4361ff')
    grad.addColorStop(.8,'#9670ff')
    grad.addColorStop(1,'#44ecff')
    g.strokeStyle=grad
    g.lineWidth=1.15
    for(let i=0;i<36;i++){
      g.globalAlpha=.09+.36*(i/36)**2
      g.beginPath()
      const phase=t*.66+i*.056
      for(let x=0;x<=w+3;x+=5){
        const u=x/w
        const y=Math.sin(u*13+phase)*.13+Math.cos(u*26-1.6*phase)*.072+Math.cos(u*6+t+i*.078)*.099
        g.lineTo(x,h*(.49+y*(.42+Math.abs(u-.5)*1.65)))
      }
      g.stroke()
    }
    g.globalAlpha=1
  }
  function rain(t){
    g.strokeStyle=light?'#30487b44':'#d9eeff3d'
    g.lineWidth=.75
    g.beginPath()
    for(let i=1;i<320;i++){
      const v=.3+rnd(i+407), len=9+v*20
      const x=((w+80)*rnd(i+7)-t*110*v)%(w+80)
      const y=((h+60)*rnd(i+17)+t*510*v)%(h+60)
      const left=(x+w+80)%(w+80)-30
      g.moveTo(left,y);g.lineTo(left+.22*len,y-len)
    }
    g.stroke()
  }
  function burst(x,y,time){
    sparks.push({x,y,time,color:['#fdb563','#90f5ff','#fe91ab','#c5b1ff'][Math.floor(Math.random()*4)]})
    if(sparks.length>12)sparks.shift()
  }
  function fireworks(t){
    for(const {x,y,time,color} of sparks){
      const a=t-time
      if(a<0||a>2)continue
      g.strokeStyle=color
      for(let i=1;i<=84;i++){
        const d=(1-Math.exp(-a*2.5))*(.35+rnd(i))*Math.min(w*.24,h*.19)
        const dx=Math.cos(i*2.4)*d,dy=Math.sin(i*2.4)*d
        g.globalAlpha=(1-a/2)*(.65+.35*Math.sin(i+t*15))
        g.lineWidth=i%3+1
        g.beginPath()
        g.moveTo(x+dx*.88,y+dy*.88+30*a*a)
        g.lineTo(x+dx,y+dy+30*a*a)
        g.stroke()
      }
    }
    g.globalAlpha=1
  }
  resize()
  function paint(t,age){
    g.clearRect(0,0,w,h)
    if(id===1)pulse(age)
    if(id===2)waves(t)
    if(id===6)rain(t*(ui.still?.18:1))
    if(id===9){
      fireworks(t)
      return sparks.some(spark=>t-spark.time<2)
    }
    return id!==3
  }
  return {paint,resize,burst}
}
