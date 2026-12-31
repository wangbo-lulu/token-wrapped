// An original, slow piano miniature. Schedule against the audio clock.
export function music() {
  let ctx, master, next, timer, beat = 0
  const chords = [[48,55,64,71,74],[43,55,62,69,71],[45,52,60,67,71],[41,53,60,64,69],
    [40,52,59,64,67],[43,50,59,62,69],[38,50,57,65,72],[41,48,55,64,69]]
  function note(midi, when, level) {
    const pitch = 440 * 2**((midi-69)/12)
    for (const [partial,gain] of [[1,1],[2.002,.24],[3.006,.063]]) {
      const osc=ctx.createOscillator(), env=ctx.createGain()
      osc.frequency.value=pitch*partial
      env.gain.setValueAtTime(0,when)
      env.gain.linearRampToValueAtTime(level*gain,when+.022)
      env.gain.exponentialRampToValueAtTime(.0001,when+4.8/partial)
      osc.connect(env).connect(master)
      osc.start(when)
      osc.stop(when+5)
    }
  }
  function fill() {
    while(next < ctx.currentTime+.8){
      const chord=chords[Math.floor(beat/8)%8], i=beat%8
      if(i===0)note(chord[0]-12,next,.095)
      if(i!==7)note(chord[[0,2,3,1,4,2,3][i]],next,i%2?.043:.074)
      if(i===4 && beat%24===4)note(chord[2]+12,next+.12,.032)
      next+=.485
      beat++
    }
  }
  return async on => {
    if(!ctx){
      ctx=new AudioContext()
      master=ctx.createGain()
      master.gain.value=0
      master.connect(ctx.destination)
    }
    clearInterval(timer)
    if(on) {
      await ctx.resume()
      next=ctx.currentTime+.035
      fill()
      timer=setInterval(fill,300)
    }
    master.gain.cancelScheduledValues(ctx.currentTime)
    master.gain.setTargetAtTime(on ? .65 : 0,ctx.currentTime,on ? .42 : .055)
  }
}
