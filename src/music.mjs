// Three original arrangements scheduled against the audio clock.
export function music() {
  let ctx, master, next, timer, track=0, beat=0, rise
  const chords=[[48,55,64,71,74],[43,55,62,69,71],[45,52,60,67,71],[41,53,60,64,69],
    [40,52,59,64,67],[43,50,59,62,69],[38,50,57,65,72],[41,48,55,64,69]]
  function voice(midi,time,volume,duration,type='sine',attack=.02,detune=0){
    const osc=ctx.createOscillator(), env=ctx.createGain()
    osc.type=type
    osc.frequency.value=440*2**((midi-69)/12)
    osc.detune.value=detune
    env.gain.setValueAtTime(0,time)
    env.gain.linearRampToValueAtTime(volume,time+attack)
    env.gain.exponentialRampToValueAtTime(.0001,time+duration)
    osc.connect(env).connect(master)
    osc.start(time)
    osc.stop(time+duration)
  }
  function fill(){
    if(next<ctx.currentTime)next=ctx.currentTime+.02
    while(next<ctx.currentTime+.6){
      const c=chords[Math.floor(beat/8)%8], i=beat%8
      if(track===0){
        if(!i)voice(c[0]-12,next,.09,5)
        if(i!==7){
          const key=c[[0,2,3,1,4,2,3][i]]
          voice(key,next,i%2?.048:.08,4.8)
          voice(key+12,next,.016,2.3,'sine',.008,2)
          voice(key+19,next,.005,1.4)
        }
      }else if(track===1){
        if(!i)c.slice(0,4).forEach((key,j)=>voice(key-5,next+j*.2,.049,12,'sine',2,3-j*2))
        if(i===3||i===6)voice(c[i===3?4:2]+7,next,.025,6,'triangle',.8)
      }else{
        voice(c[[2,1,3,2,4,1,3,4][i]]+(i===6?12:0),next,.026,.165,'square',.006)
        if(i%2===0)voice(c[i===4?1:0]-12,next,.09,.29,'triangle')
      }
      next+=[.485,.81,.184][track]
      beat++
    }
  }
  function charge(on){
    if(rise){rise.stop();rise=null}
    if(!on||!ctx)return
    rise=ctx.createOscillator()
    const g=ctx.createGain(), t=ctx.currentTime
    rise.frequency.setValueAtTime(210,t)
    rise.frequency.exponentialRampToValueAtTime(980,t+1.2)
    g.gain.setValueAtTime(.0001,t)
    g.gain.linearRampToValueAtTime(.058,t+1)
    g.gain.linearRampToValueAtTime(0,t+1.2)
    rise.connect(g).connect(master)
    rise.start()
    rise.stop(t+1.21)
  }
  async function play(on,id){
    if(!ctx)ctx=new AudioContext()
    clearInterval(timer)
    if(master)master.gain.setTargetAtTime(0,ctx.currentTime,.045)
    if(!on)return
    track=id
    beat=0
    master=ctx.createGain()
    master.gain.value=0
    master.connect(ctx.destination)
    master.gain.setTargetAtTime(.65,ctx.currentTime,.18)
    next=ctx.currentTime+.035
    fill()
    timer=setInterval(fill,250)
    await ctx.resume()
  }
  return {play,charge}
}
