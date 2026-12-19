import type { Driver, Surface } from './physics.ts'

// No recordings or network requests. All sound is synthesised on gesture.
// Pitch follows wheel speed and engine load. Footfall timing uses ground
// actually covered, so pressing forward against a wall makes no footsteps.
export function mixLevels(d:Driver,throttle:number,wet:boolean){
  const u=Math.abs(d.speed),car=d.mode==='car',run=Math.min(1,u/11)
  const rough:Record<Surface,number>={asphalt:1,pavers:1.43,gravel:1.9,shoulder:1.6,footpath:1.18,ground:1.25}
  const effort=d.braking?0:Math.abs(throttle)
  // Three ratios keep the note down on the longer straight roads.
  const ratio=d.speed<0?9.5:u<5?12.1:u<10?7.3:4.76
  const hz=29+u*ratio+6*effort
  return {
    hz, engine:car?.047+effort*.032+run*.018:0,
    tyre:run*(car?.085:.056)*rough[d.surface]*(wet?1.45:1),
    corner:Math.min(.089,(d.braking?.036:0)+Math.max(0,Math.abs(d.lateralSpeed)-.38)*.057)*run,
    air:Math.min(.175,.00155*u*u),freewheel:!car&&!d.braking&&!effort?run*.044:0
  }
}

function startSound(ctx:AudioContext){
  const bus=ctx.createDynamicsCompressor()
  bus.threshold.value=-13;bus.knee.value=9;bus.ratio.value=4
  bus.connect(ctx.destination)
  const noise=ctx.createBuffer(1,Math.round(ctx.sampleRate*3.41),ctx.sampleRate)
  const samples=noise.getChannelData(0)
  for(let i=0;i<samples.length;i++)samples[i]=2*Math.random()-1
  const source=ctx.createBufferSource()
  source.buffer=noise;source.loop=true;source.start()
  const voices:GainNode[]=[]
  function voice(from:AudioNode){
    const amp=ctx.createGain()
    amp.gain.value=0;from.connect(amp).connect(bus)
    voices.push(amp);return amp.gain
  }
  function band(type:BiquadFilterType,hz:number,q:number){
    const filter=ctx.createBiquadFilter()
    filter.type=type;filter.frequency.value=hz;filter.Q.value=q
    source.connect(filter);return {filter,volume:voice(filter)}
  }
  const wind=band('lowpass',500,.6),tyres=band('bandpass',955,.68)
  const scrub=band('bandpass',1750,3),chain=band('bandpass',3170,5.2)
  const tick=ctx.createOscillator(),pulse=ctx.createGain()
  pulse.gain.value=0;tick.type='sawtooth';tick.connect(pulse).connect(chain.volume);tick.start()
  const motor=ctx.createOscillator(),harmonics=new Float32Array([0,1,.43,.61,.18,.11,.24,.117,.14,.038,.07,.025])
  motor.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(harmonics.length),harmonics))
  const engine=voice(motor)
  motor.start()
  let distance=.32,side=1
  function quiet(){
    for(const amp of voices)amp.gain.setTargetAtTime(0,ctx.currentTime,.038)
    pulse.gain.setTargetAtTime(0,ctx.currentTime,.01)
    distance=.32
  }
  function step(inside:boolean,soft:boolean){
    const t=ctx.currentTime,rate=.9+Math.random()*.18
    const buffer=ctx.createBufferSource(),pan=ctx.createStereoPanner()
    buffer.buffer=noise
    pan.pan.value=side*.18;side=-side
    pan.connect(bus)
    const taps=inside?[[178,.16,.15,0],[2700,.066,.056,.026],[600,.037,.16,.08]]:
      [[126,.145,.11,0],[soft?1700:2180,soft?.119:.071,soft?.18:.083,.02]]
    for(const [hz,gain,duration,dt] of taps){
      const b=ctx.createBiquadFilter(),amp=ctx.createGain()
      b.type='bandpass';b.frequency.value=hz*rate;b.Q.value=hz<200?.95:1.8
      const a=amp.gain
      a.setValueAtTime(0,t);a.setValueAtTime(0,t+dt)
      a.linearRampToValueAtTime(gain,t+dt+.008)
      a.exponentialRampToValueAtTime(.00001,t+dt+duration)
      buffer.connect(b).connect(amp).connect(pan)
    }
    buffer.start(t,Math.random()*2.7,.27)
  }
  function update(d:Driver,pedal:number,wet:boolean,walk:number|undefined,inside:boolean,soft:boolean){
    const now=ctx.currentTime
    if(walk!==undefined){
      distance+=walk
      if(distance>.784){distance%=.784;step(inside,soft)}
      return
    }
    const u=Math.abs(d.speed),m=mixLevels(d,pedal,wet)
    const target=(p:AudioParam,value:number,t=.077)=>p.setTargetAtTime(value,now,t)
    target(wind.volume,m.air,.13);target(wind.filter.frequency,320+u*68)
    target(tyres.volume,m.tyre);target(tyres.filter.frequency,(wet?1610:770)+u*45)
    target(engine,m.engine)
    target(motor.frequency,m.hz,.112)
    target(tick.frequency,8.7*u+1)
    target(chain.volume,m.freewheel);target(pulse.gain,m.freewheel*.87)
    target(scrub.volume,m.corner)
  }
  function signal(car:boolean){
    const now=ctx.currentTime
    for(const [hz,t,g,decay] of car?[[392,0,.076,.27],[493,0,.074,.27]]:[[1542,0,.091,.83],[3677,0,.041,.61],[1542,.127,.073,1.14],[3191,.127,.056,.58]]){
      const o=ctx.createOscillator(),vol=ctx.createGain()
      o.type=car?'sawtooth':'sine';o.frequency.value=hz
      vol.gain.setValueAtTime(.001,now+t)
      vol.gain.linearRampToValueAtTime(g,now+t+.01)
      if(car)vol.gain.setValueAtTime(g,now+t+.19)
      vol.gain.exponentialRampToValueAtTime(.0001,now+t+decay)
      o.connect(vol).connect(bus);o.start(t+now);o.stop(now+t+decay)
    }
  }
  quiet()
  return {signal,quiet,update}
}

export function makeSound(){
  let ctx:AudioContext|undefined,graph:ReturnType<typeof startSound>|undefined,enabled=false
  function toggle(){
    if(!window.AudioContext)return false
    if(!ctx){ctx=new AudioContext();graph=startSound(ctx)}
    enabled=!enabled
    if(enabled)void ctx.resume()
    else {graph?.quiet();void ctx.suspend()}
    return enabled
  }
  return {
    toggle,enabled:()=>enabled,quiet:()=>graph?.quiet(),
    signal(car:boolean){if(!enabled)toggle();graph?.signal(car)},
    update(d:Driver,pedal:number,wet:boolean,walk:number|undefined,inside:boolean,soft:boolean){
      if(enabled)graph?.update(d,pedal,wet,walk,inside,soft)
    }
  }
}
