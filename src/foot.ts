import { blocked, clamp, terraceHeight, terraceBarrier, type Driver } from './motion.ts'
import { destinations, type Point } from './data.ts'

export type Pose={x:number,z:number,yaw:number}
export type Door=Pose & { name:string, description:string, stop:number, exit?:Point }
const tech=(u:number)=>({x:144.373+u*Math.cos(-.07798),z:-171.308+u*Math.sin(-.07798),yaw:-.07798})
// Java is part of the outdoor world. Walk through the gate into the courtyard.
export const java:Door={name:'Java Food Court',description:'Open courtyard and food stalls',stop:6,x:53,z:-13,yaw:0}
export const entrances:Door[]=[
  {name:'Adhiyaman',description:'Room 820 and attached bath',stop:15,x:-70.58,z:175.629,yaw:1.57193},
  {name:'Central Library',description:'Reading hall and stacks',stop:3,x:-141.889,z:-45.858,yaw:-1.65649,exit:[0,10.95]},
  {name:'Computing lab',description:'Tech Park · left doors',stop:8,...tech(-2.73)},
  {name:'Lecture hall',description:'Tech Park · right doors',stop:8,...tech(2.73)},
  {name:'Oori',description:'Four-bed room and washrooms',stop:14,x:-65.67,z:132.104,yaw:1.57308},
  {name:'Malligai F Block',description:'Twin room and common bath',stop:22,x:102.76,z:300,yaw:Math.PI/2},
  {name:'N Block',description:'Lobby, dining and residence',stop:23,x:254.1,z:260.5,yaw:1.607},
  java,
  {name:'University Building',description:'West lobby and canteen',stop:1,x:-212.597,z:-44.953,yaw:1.724876},
  // Third door to the right of the globe on the 11-bay south facade.
  {name:'T. P. Ganesan Auditorium',description:'Right of the globe · main hall',stop:10,x:314.324,z:-177.455,yaw:-.000948},
  // Fifth shop bay from the north end of the restaurant wing, facing the plaza.
  {name:'Vendhar Square',description:'Food gallery and upstairs dining',stop:24,x:171.510,z:-127.606,yaw:1.57943},
  {name:'Nalan Block',description:'Hostel dining hall',stop:25,x:36.445,z:177.332,yaw:1.58986}
]
// Only enclosed destinations have room slots in the world.
export const doors=entrances.filter(d=>d!==java)
// Academic buildings use their full stair and terrace profiles in motion.ts.
const lowSteps=doors.filter(d=>d.stop!==1&&d.stop!==3&&d.stop!==8&&d.stop!==10&&d.stop!==25)
export const near=(a:Pick<Pose,'x'|'z'>,b:Pick<Pose,'x'|'z'>)=>Math.hypot(a.x-b.x,a.z-b.z)
export function approach(p:Pose,back=1.15,side=0){
  return {x:p.x-back*Math.sin(p.yaw)+side*Math.cos(p.yaw),z:p.z+back*Math.cos(p.yaw)+side*Math.sin(p.yaw),yaw:p.yaw}
}
export function doorFor(stop:typeof destinations[number]){return entrances.findIndex(d=>destinations[d.stop]===stop)}
export function entranceTarget(d:Door){
  return d===java?approach(d,-9):approach(d)
}
export function doorway(p:Pose,d:Door){
  const x=p.x-d.x,z=p.z-d.z
  return {front:z*Math.cos(d.yaw)-x*Math.sin(d.yaw),side:x*Math.cos(d.yaw)+z*Math.sin(d.yaw)}
}
export function nearbyDoor(p:Pose){
  return doors.findIndex(d=>{
    const {front,side}=doorway(p,d)
    return front>=-.12&&front<2.65&&Math.abs(side)<1.96
  })
}
// Forward intent prevents walking past a doorway, backing up or leaving a
// room from immediately opening it again.
export function walkThrough(p:Pose,forward:number){
  if(forward<=0)return -1
  const i=nearbyDoor(p)
  if(i<0||Math.cos(p.yaw-doors[i].yaw)<.36)return -1
  const {front,side}=doorway(p,doors[i])
  return front<=.64&&Math.abs(side)<1.65?i:-1
}
export function elevation(p:Pose){
  const y=terraceHeight(p.x,p.z)
  if(y>0)return y
  for(const d of lowSteps){
    const {front,side}=doorway(p,d)
    if(front>=-.6&&front<.84&&Math.abs(side)<3)return .32*clamp((.84-front)/.84,0,1)
  }
  return 0
}
function clearOfVehicle(x:number,z:number,d:Driver){
  const dx=x-d.x,dz=z-d.z
  const side=dx*Math.cos(d.yaw)+dz*Math.sin(d.yaw)
  const forward=dx*Math.sin(d.yaw)-dz*Math.cos(d.yaw)
  return Math.abs(side)>=(d.mode==='car'?1.14:.48)||Math.abs(forward)>=(d.mode==='car'?2.41:1.19)
}
export function onFoot(x:number,z:number,d?:Driver,radius=.24){
  if(blocked(x,z,radius)||terraceBarrier(x,z,radius)||(d&&!clearOfVehicle(x,z,d)))return false
  // Façade geometry projects in front of the simplified map footprint.
  // Hold the walker at the threshold until they use the door.
  for(const d of lowSteps){
    const a=x-d.x,b=z-d.z
    if(Math.abs(a)>16||Math.abs(b)>16)continue
    const out=b*Math.cos(d.yaw)-a*Math.sin(d.yaw)
    const halfWidth=d.stop===23?5.1:3.2
    if(out<.23&&out> -3&&Math.abs(a*Math.cos(d.yaw)+b*Math.sin(d.yaw))<halfWidth)return false
  }
  return true
}
export function dismount(driver:Driver){
  if(Math.abs(driver.speed)>.65)return
  for(const back of [0,.7,-.7,1.4,-1.4])for(const side of [1,-1]){
    const p=approach(driver,back,(driver.mode==='car'?1.49:.91)*side)
    if(onFoot(p.x,p.z,driver))return p
  }
}
export function advance(p:Pose,dt:number,move:number,turn:number,strafe:number,speed:number,canMove:(x:number,z:number)=>boolean){
  const n=Math.max(1,Math.ceil(dt*speed/.065))
  const step=dt*speed/(n*Math.max(1,Math.hypot(move,strafe)))
  let walked=0
  for(let i=0;i<n;i++){
    p.yaw+=turn*dt*1.91/n
    const a=Math.sin(p.yaw),b=Math.cos(p.yaw)
    const dx=(a*move+b*strafe)*step,dz=(-b*move+a*strafe)*step
    const x=p.x,z=p.z
    if(canMove(x+dx,z))p.x+=dx
    if(canMove(p.x,z+dz))p.z+=dz
    walked+=Math.hypot(p.x-x,p.z-z)
  }
  return walked
}
