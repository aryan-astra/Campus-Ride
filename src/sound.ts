// Start the audio graph only in response to an explicit gesture.
export function makeSound(){
  let ctx:AudioContext|undefined,wind:GainNode,engine:GainNode,osc:OscillatorNode,tone:BiquadFilterNode
  let enabled=false
  function toggle(){
    if(!window.AudioContext)return false
    if(!ctx){
      ctx=new AudioContext()
      const buffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
      const samples=buffer.getChannelData(0)
      for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
      const src=ctx.createBufferSource()
      src.buffer=buffer;src.loop=true
      tone=ctx.createBiquadFilter();tone.type='lowpass'
      wind=ctx.createGain();wind.gain.value=0
      src.connect(tone).connect(wind).connect(ctx.destination);src.start()
      osc=ctx.createOscillator();osc.type='triangle'
      engine=ctx.createGain();engine.gain.value=0
      osc.connect(engine).connect(ctx.destination);osc.start()
    }
    enabled=!enabled
    if(enabled)void ctx.resume()
    else void ctx.suspend()
    return enabled
  }
  function update(car:boolean,speed:number,silent:boolean){
    if(!ctx||!enabled)return
    const time=ctx.currentTime,u=Math.abs(speed)
    wind.gain.setTargetAtTime(silent?0:.033+u*.014,time,.13)
    tone.frequency.setTargetAtTime(370+u*75,time,.16)
    engine.gain.setTargetAtTime(silent||!car?0:.038+.004*u,time,.08)
    osc.frequency.setTargetAtTime(42+u*6,time,.095)
  }
  function signal(car:boolean){
    if(!enabled)toggle()
    if(!ctx)return
    const now=ctx.currentTime
    for(const [hz,t,g,decay] of car?[[392,0,.095,.27],[493,0,.097,.27]]:[[1542,0,.091,.83],[3677,0,.041,.61],[1542,.127,.073,1.14],[3191,.127,.056,.58]]){
      const o=ctx.createOscillator(),vol=ctx.createGain()
      o.type=car?'sawtooth':'sine';o.frequency.value=hz
      vol.gain.setValueAtTime(.001,now+t)
      vol.gain.linearRampToValueAtTime(g,now+t+.01)
      if(car)vol.gain.setValueAtTime(g,now+t+.19)
      vol.gain.exponentialRampToValueAtTime(.0001,now+t+decay)
      o.connect(vol).connect(ctx.destination);o.start(t+now);o.stop(now+t+decay)
    }
  }
  return {toggle,update,signal,enabled:()=>enabled}
}
