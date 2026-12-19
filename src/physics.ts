// Metres, seconds and radians. Positive yaw points right, with zero facing north.
export type Mode = 'car' | 'bike'
export type Surface = 'asphalt' | 'pavers' | 'gravel' | 'shoulder' | 'footpath' | 'ground'
export interface Driver {
  x:number, z:number, yaw:number, speed:number, steer:number, mode:Mode, trip:number,
  lateralSpeed:number, yawRate:number, braking:boolean, surface:Surface
}

export const clamp=(x:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,x))
export const damp=(a:number,b:number,rate:number,t:number)=>a+(b-a)*(1-Math.exp(-rate*t))

// Effective tyre friction and extra rolling resistance in m/s².
const terrain:Record<Surface,[number,number]> = {
  asphalt:[.97,0], pavers:[.87,.19], gravel:[.65,.62], shoulder:[.51,1.23],
  footpath:[.46,1.4], ground:[.42,1.8]
}

export function dynamics(d:Driver,dt:number,pedal:number,turn:number,brake:boolean,wet:boolean) {
  const car=d.mode==='car'
  const speed=Math.abs(d.speed),reverse=pedal*d.speed<0
  const [friction,rolling]=terrain[d.surface]
  const grip=9.81*friction*(wet?.73:1)
  const wheelbase=car?2.67:1.08
  // Opposing pedal first stops the vehicle. Space never applies reverse torque.
  d.braking=brake||reverse
  if(speed===0)d.lateralSpeed=d.yawRate=0
  turn=clamp(turn,-1,1)
  pedal=clamp(pedal,-1,1)
  // Finite rack speed plus a damped return to centre, even at parking speed.
  const lockRate=car?4.35:5.6
  const rack=damp(d.steer,turn,turn===0?11:7.8,dt)
  d.steer+=clamp(rack-d.steer,-lockRate*dt,lockRate*dt)
  if(!turn&&Math.abs(d.steer)<.0001)d.steer=0
  const angle=d.steer*(car?.55:.48)/(1+speed*speed*(car?.007:.02))
  const curvature=Math.tan(angle)/wheelbase

  const max=pedal>0?(car?16.67:8.9):(car?4.3:2.5)
  // Available power falls off towards the speed limiter. Air drag increases
  // with speed squared. Pedalling and engine torque produce distinct coast-down.
  const drive=pedal<0?(car?3.25:1.65):car?5.7:3.28
  const resistance=rolling+(car?.24:.11)+(car?.0024:.006)*speed*speed
  const torque=Math.abs(pedal)*drive/(1+(speed/(car?15:9))**2)
  const coast=car?.86:.22
  // Bicycle braking is also limited by forward weight transfer.
  const stopping=car?(brake?9.15:7.2):Math.min(brake?5.4:4.3,.64*grip)
  const force=d.braking?-stopping:pedal===0?-coast:torque
  // A single tyre friction budget is shared by braking/acceleration and
  // cornering. Retain a little steering authority under maximum braking.
  const longitudinal=clamp(force,-.95*grip,.85*grip)
  const lateralLimit=Math.sqrt(grip*grip-longitudinal*longitudinal)*(car?1:.76)
  const scrub=Math.min(Math.abs(curvature)*speed*speed,lateralLimit)*(car?.052:.079)
  const u=Math.max(0,speed+(longitudinal-resistance-scrub)*dt)
  d.speed=(Math.sign(d.speed)||Math.sign(pedal))*(d.braking||!pedal?u:Math.min(max,u))
  if(Math.abs(d.speed)<1e-5){
    d.speed=d.yawRate=d.lateralSpeed=0
    return
  }

  // Bicycle model at the centre of the wheelbase. Limit yaw by available
  // lateral acceleration. Across a grip change, tyres need time to take a set.
  const limit=lateralLimit/Math.max(.25,Math.abs(d.speed))
  const desired=clamp(d.speed*curvature,-limit,limit)
  d.yawRate=damp(d.yawRate,desired,car?10:15,dt)
  const sideTarget=.5*wheelbase*d.yawRate
  const forceNeeded=(sideTarget-d.lateralSpeed)*(car?11:16)+d.speed*d.yawRate
  const sideForce=clamp(forceNeeded,-lateralLimit,lateralLimit)
  d.lateralSpeed+=dt*(sideForce-d.speed*d.yawRate)
  // Static friction takes over as the vehicle comes to rest.
  d.lateralSpeed=clamp(d.lateralSpeed,-u*.48,u*.48)
}
