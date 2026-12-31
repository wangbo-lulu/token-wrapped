// The stage uses CSS pixels. Only the active chapter draws.
export function stage(canvas) {
  const g = canvas.getContext('2d'), tau = Math.PI*2
  const { cos, sin, min, max, sqrt, PI } = Math
  let w, h, seed = 51
  const random = () => (seed = seed*16807%2147483647)/2147483647
  const stars = Array.from({length:1600}, () => [random(),random(),random(),random()])
  function size() {
    w = innerWidth
    h = innerHeight
    const d = min(devicePixelRatio,2)
    canvas.width = w*d
    canvas.height = h*d
    g.scale(d,d)
  }
  function disk(x,y,r,c) {
    g.fillStyle=c
    g.beginPath()
    g.arc(x,y,r,0,tau)
    g.fill()
  }
  function gradient(grad,colors) {
    colors.forEach((c,i) => grad.addColorStop(i/(colors.length-1),c))
    return grad
  }
  function glow(x,y,r,c) {
    disk(x,y,r,gradient(g.createRadialGradient(x,y,0,x,y,r),[c,c.slice(0,7)+'00']))
  }
  function ellipse(x,y,a,b,angle,c,width=1,start=0,end=tau) {
    g.beginPath()
    g.ellipse(x,y,a,b,angle,start,end)
    g.strokeStyle=c
    g.lineWidth=width
    g.stroke()
  }
  function polygon(points,fill,stroke,close=true) {
    g.beginPath()
    for (const [x,y] of points) g.lineTo(x,y)
    if (close) g.closePath()
    if(fill) { g.fillStyle=fill;g.fill() }
    if(stroke) { g.strokeStyle=stroke;g.lineWidth=1;g.stroke() }
  }
  function flare(x,y,r,c) {
    glow(x,y,r,c+'60')
    polygon([[x-r,y],[x-r*.09,y-r*.08],[x,y-r*.76],[x+r*.09,y-r*.08],[x+r,y],
      [x+r*.09,y+r*.08],[x,y+r*.76],[x-r*.09,y+r*.08]],c)
  }
  function planet(x,y,r,c,ring) {
    glow(x,y,r*1.75,c+'66')
    disk(x,y,r,gradient(g.createRadialGradient(x-r*.5,y-r*.67,0,x,y,r*1.14),
      ['#fff7df',c,c,'#252746','#060920']))
    ellipse(x,y,r,r,0,c+'cc',1.2)
    if(ring) ellipse(x,y,r*1.58,r*.3,-.35,'#fff2cdac',1.5,0,PI)
  }
  function cosmos(t,r,light) {
    const colors=['#4968ff','#91fcff','#b398ff','#fc98db','#ffbd72']
    g.save()
    g.rotate(-.43+.08*sin(t*.37))
    g.globalCompositeOperation=light?'source-over':'lighter'
    for(let i=0;i<5;i++) {
      const a=i*1.3+t*.3
      glow(cos(a)*r*.78,sin(a)*r*.52,r*.92,colors[i]+(light?'44':'45'))
    }
    const c=gradient(g.createLinearGradient(-r,0,r,0),['#7161ff00','#337dff41','#a3fbff32','#fe9eff38','#ffca7b00'])
    for(let j=0;j<56;j++) {
      const a=j/56, phase=t*.4+a*3, k=1+.11*sin(phase)
      ellipse(0,0,r*(.75+a*.54),r*(.34+a*.22)*k,.3*sin(phase),c,1.2)
    }
    for(const [a,b,c,d] of stars) {
      const rad=(a+.3)*r, theta=b*tau+t*(.16+.14*a)
      const dx=rad*cos(theta),dy=rad*sin(theta)*.54+r*.12*sin(3*theta+t*.53)+r*(d-.5)**3
      g.fillStyle=colors[Math.floor(c*5)]+(d>.93?'e0':'58')
      g.fillRect(dx,dy,c*2+.4,c*2+.4)
    }
    for(let i=0;i<4;i++) {
      const a=(i*.89+t*.21), rx=r*(.93+.09*i),ry=r*(.34+.13*i)
      g.save()
      g.rotate(.13+i*.73+.14*sin(t*.3))
      ellipse(0,0,rx,ry,0,light?'#38449868':'#e2dbff6a',.9)
      ellipse(0,0,rx,ry,0,'#ffebc0',1.6,a-.33,a)
      flare(rx*cos(a),ry*sin(a),r*.05,'#fff2d6')
      g.restore()
    }
    g.restore()
    // Faceted pearl envelope with a folded flap and a wax star.
    g.save()
    g.rotate(-.16+sin(t*.6)*.045)
    g.translate(0,sin(t*.94)*r*.043)
    g.scale(r/300,r/300)
    const metal=colors=>gradient(g.createLinearGradient(-170,-95,155,122),colors)
    const A=[-165,-103], B=[165,-103], C=[165,103], D=[-165,103]
    g.shadowColor='#849dff'
    g.shadowBlur=32
    polygon([A,B,C,D],metal(['#896ad7','#383863','#699aed']),'#e7dfff')
    g.shadowBlur=0
    polygon([A,[0,30],D],metal(['#e7eaff','#c2c6fb','#766fb6']),'#ecf8ff')
    polygon([B,[0,30],C],metal(['#ebebff','#a898e3','#efb7ca']),'#fbe4fa')
    polygon([D,[0,-8],C],metal(['#9ea5f8','#fff3db','#d3c7ff','#8b8ad2']),'#fff')
    g.shadowColor='#25155277';g.shadowBlur=15;g.shadowOffsetY=9
    polygon([A,B,[0,34]],metal(['#e6d4fe','#fbf3eb','#ace3ff','#cbadff','#ffc89e']),'#fff')
    g.shadowBlur=0;g.shadowOffsetY=0
    disk(0,27,29,gradient(g.createLinearGradient(-22,3,17,51),['#fff5c5','#d59552','#985021','#ffdd91']))
    ellipse(0,27,23,23,0,'#ffde98',2)
    flare(0,27,20,'#fff7cd')
    flare(-165,-103,21,'#ffffff')
    flare(164,103,14,'#fff1d7')
    g.restore()
  }

  function draw(i,t,age,box,ui) {
    const { light, pointer, planets, hues, ratio, axes, labels, selected }=ui
    if(w!==innerWidth||h!==innerHeight)size()
    g.clearRect(0,0,w,h)
    const ink=light?'#25315b':'#f6f3ff', gold=light?'#b45423':'#ffdc96'
    const r=min(box.width,box.height)*.45
    const x=box.left+box.width/2, y=box.top+box.height/2
    const k=min(age/1.45,1), ease=1-(1-k)**3
    for(let j=0; j<(w<700?180:500); j++){
      const [a,b,c,d]=stars[j]
      const X=(a*w+t*3*d+pointer.x*d*16+w)%w,Y=b*h+sin(t*.5+c*20)*5+pointer.y*c*12
      g.globalAlpha=.48+.4*sin(b*35+t*1.6)
      if(j%41===0)flare(X,Y,5+c*6,j%2?gold:ink)
      else { g.fillStyle=ink;g.fillRect(X,Y,1.8*c+.3,1.8*c+.3) }
    }
    g.globalAlpha=1
    g.save()
    g.translate(x,y)
    if(i===0) {
      g.translate(pointer.x*18,pointer.y*15)
      cosmos(t,r,light)
    } else if (i===1) {
      glow(0,0,r*1.6,'#ff965267')
      for(let j=0;j<40;j++) {
        ellipse(0,0,r*(.28+j*.023),r*(.28+j*.023),0,gold+'35',1,j*.21+t*.5,j*.21+t*.5+4)
      }
      planet(0,0,r*.29,'#ffc565')
      for(let j=0;j<60;j++) {
        const a=j*tau/60
        g.save();g.rotate(a)
        g.fillStyle=gold
        g.fillRect(r*.85,0,r*(j%5?.025:.095),2)
        g.restore()
      }
      flare(cos(t)*r*.85,sin(t)*r*.85,24,gold)
      if(age<1.2)for(const [a,b,c] of stars.slice(0,220)){
        const u=age*(b+.35)*w
        g.globalAlpha=1-age/1.2
        disk(cos(a*tau)*u,sin(a*tau)*u,c*3,gold)
      }
    } else if(i===2) {
      glow(0,0,r*1.4,'#7bf7ff'+(age<1?'75':'40'))
      for(let j=0;j<210;j++){
        const a=j/210,q=a*2-1
        const v=(.12+.44*Math.abs(sin(12*a+t*1.4))+.41*Math.abs(cos(a*23-t*1.8)))*(1-q*q)
        g.fillStyle='hsla('+(182+92*a)+',94%,'+(light?42:74)+'%,.82)'
        const h=r*v*(.42+.56*Math.abs(cos(j*4+t*4)))
        g.fillRect(q*r*1.14,-h,r*.006,h*2)
      }
      for (const [a,b,c] of stars.slice(0,330)){
        const u=r*(.32+c*1.1+(1-ease)*4)
        disk(cos(a*tau+t*.13)*u,sin(a*tau+t*.13)*u,b*1.7,ink)
      }
    } else if (i===3) {
      const n=planets.length
      for(let j=0;j<5;j++)ellipse(0,0,r*(.35+j*.19),r*(.27+j*.14),-.26,ink+'42')
      glow(0,0,r*.52,'#ffae557f')
      planet(0,0,r*(.115+.009*sin(t*2)),'#ffb440')
      for(let j=0;j<n;j++) {
        const p=planets[j],a=t*.105+j*tau/n-.6
        const radius=r*(.68+.18*(j%2))
        const X=cos(a)*radius,Y=sin(a)*radius*.89-X*.14
        const R=r*(.075+.102*sqrt(p.weight))*(1+.09*sin(a))
        if(p.id===selected){
          glow(X,Y,R*2.4,'#ffdb8866')
          ellipse(X,Y,R+8,R+8,0,gold,1.8,t,t+5.3)
        }
        planet(X,Y,R,['#ffc479','#87cdff','#c190ff','#62e8ce','#fb99b8','#a2b1fd'][j],true)
        disk(X+cos(t+a)*R*.63,Y+sin(t+a)*R*.38,R*.087,'#ffffffa0')
        p.element.style.transform='translate(-50%,-50%) translate('+X+'px,'+Y+'px)'
        p.element.style.setProperty('--offset',R+12+'px')
      }
    } else if(i===4) {
      const z=r*.78
      glow(0,0,r*1.25,hues[0]+'77')
      g.save()
      g.beginPath();g.arc(0,0,z,0,tau);g.clip()
      disk(0,0,z,'#181d45')
      for(let j=0;j<7;j++){
        const a=t*.48+j*2.7
        glow(cos(a)*z*.66,sin(a*1.4)*z*.77,z,hues[j%hues.length]+'ef')
      }
      for(let j=0;j<75;j++){
        const a=j/75
        g.beginPath()
        g.moveTo(-z,z*(a-.4))
        g.bezierCurveTo(-z*.3,z*sin(t*.7+3*a)*2,z*.4,z*cos(t*.7+a*2)*2,z,z*(a-.6))
        g.lineWidth=1.8;g.strokeStyle='#ffffff24';g.stroke()
      }
      ellipse(0,0,z-3,z-3,0,'#ffffffba',6)
      glow(-z*.45,-z*.62,z*.39,'#ffffffbd')
      g.restore()
      ellipse(0,0,r*1.04,r*.87,t*.22,ink+'77')
    } else if(i===5) {
      glow(0,0,r*1.5,'#ff620066')
      for(let j=0;j<7;j++){
        const X=sin(t*.61+j*2)*r
        polygon([[0,-h],[X-r*.28,h],[X+r*.24,h]],'#ffcc6310')
      }
      for(const [a,b,c] of stars.slice(0,250)){
        disk((a-.5)*r*2,r-((b+t*.14*c)%1)*r*2,c*2,gold)
      }
    } else if(i===6) {
      const z=r*.7
      for(let j=0;j<9;j++) {
        const a=(t*.28+j*.49)%1, X=w*(stars[j][0]*1.6-.24)-x-a*w*.4,Y=a*h*.88-y
        const beam=gradient(g.createLinearGradient(X,Y,X+124,Y-83),[ink,ink+'00'])
        polygon([[X,Y],[X+124,Y-83],[X+2,Y+1]],beam)
      }
      glow(0,0,z*1.39,'#689aff38')
      ellipse(0,0,z,z,0,ink+'40',3)
      if(ratio)ellipse(0,0,z,z,0,gold,5,-PI/2,tau*ratio*ease-PI/2)
      for(let j=0;j<60;j++){
        g.save();g.rotate(j*tau/60)
        g.fillStyle=ink+'af';g.fillRect(z*.88,0,z*(j%5?.02:.07),1.6);g.restore()
      }
      const angle=t*.27-PI/2
      flare(cos(angle)*z,sin(angle)*z,14,gold)
      g.translate(-x,-y)
      for(let j=0;j<w/29+1;j++){
        const high=(.06+.14*stars[j][0])*h
        g.fillStyle=light?'#68799e':'#03071a'
        g.fillRect(j*29,h-high,30,high)
        for(let l=0;l<high/11;l++)for(let m=0;m<3;m++){
          const c=stars[j*3+m][l%4]
          if(sin(l*13+j*m+2*c+t*.24)>.6) {
            g.fillStyle='#ffdb8b'+(c>.6?'cc':'57');g.fillRect(j*29+4+m*8,h-high+6+l*11,3,5)
          }
        }
      }
    } else if(i===7) {
      const point=(j,v)=>[cos(j*tau/5-PI/2)*v*r*.61,sin(j*tau/5-PI/2)*v*r*.61]
      for(let n=1;n<=5;n++)polygon(axes.map((v,j)=>point(j,n/5)),null,ink+'47')
      g.textAlign='center';g.textBaseline='middle';g.font='600 '+(r<200?12:16)+'px sans-serif'
      labels.forEach((label,j)=>{
        const [X,Y]=point(j,1.24)
        polygon([[0,0],point(j,1)],null,ink+'55')
        g.fillStyle=ink;g.fillText(label,X,Y,r*.65)
      })
      const shape=axes.map((v,j)=>point(j,v*ease))
      const ice=light?'#245cac':'#94d4ff', amber=light?'#b46c10':'#ffda99'
      const wash=colors=>gradient(g.createLinearGradient(-r*.4,-r*.4,r*.38,r*.46),colors)
      polygon(shape,wash([ice+'68',ice+'28',amber+'62']))
      g.strokeStyle=wash([ice,light?'#527cc0':'#e4ecff',amber])
      g.lineWidth=2.4
      g.shadowColor=ice;g.shadowBlur=light?4:14;g.stroke()
      g.shadowBlur=0
      shape.forEach(([X,Y],j)=>{
        const color=j===1||j===2?amber:ice
        glow(X,Y,16,color+'80')
        disk(X,Y,3.5,color)
        flare(X,Y,10+sin(t*2)*3,light?color:ink)
      })
    } else if(i===8) {
      glow(0,0,r*1.35,'#ed84ff49')
      for(let j=1;j<26;j++)ellipse(0,0,r*(.52+j*.025),r*(.42+j*.025),t*.24+j*.045,ink+'2f')
    } else {
      g.translate(-x,-y)
      for(let j=0;j<6;j++){
        const a=((age+j*1.17)%3.5)/3.5, X=(j+.55)*w/6, Y=h*(.18+.46*stars[j][0])
        const c=j%2?gold:light?'#506cb2':'#b2dcff'
        g.globalAlpha=(1-a)**1.55
        for(let m=0;m<95;m++){
          const angle=m*2.4, len=(.5+stars[m][1])*min(w,h)*.25
          const pos=b=>[X+cos(angle)*len*sqrt(b),Y+sin(angle)*len*sqrt(b)+b*b*110]
          polygon([pos(max(.001,a-.046)),pos(a)],null,c)
          disk(...pos(a),1.5,c)
        }
      }
    }
    g.restore()
  }
  return draw
}
