import { campus, destinations, distanceSq, within, walkOnly, type Point, type Road } from './data.ts'

export type Mode = 'bike' | 'car'
export interface Driver { x:number, z:number, yaw:number, speed:number, steer:number, mode:Mode, trip:number }
export const start = (): Driver => ({...destinations[0], speed:0, steer:0, mode:'bike',trip:0})
export const clamp=(x:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,x))
export const damp=(a:number,b:number,rate:number,t:number)=>a+(b-a)*(1-Math.exp(-rate*t))

// Index long segments over a fine grid so that collision cost depends on local density.
type Segment={a:Point,b:Point,r:Road}
type Block={test:(x:number,z:number,r:number)=>boolean,water?:boolean}
const cell=(x:number,z:number)=>Math.floor(x/20)*1000+Math.floor(z/20)
const grid=new Map<number,{roads:Segment[],blocks:Block[]}>()
function register(x0:number,z0:number,x1:number,z1:number,block?:Block,line?:Segment){
  for(let i=Math.floor(x0/20);i<=Math.floor(x1/20);i++){
    for(let j=Math.floor(z0/20);j<=Math.floor(z1/20);j++){
      const k=i*1000+j
      if(!grid.has(k))grid.set(k,{roads:[],blocks:[]})
      const c=grid.get(k)!
      if(block)c.blocks.push(block)
      if(line)c.roads.push(line)
    }
  }
}
for(const r of campus.roads)for(let i=1;i<r.points.length;i++){
  const a=r.points[i-1],b=r.points[i],s=14
  register(Math.min(a[0],b[0])-s,Math.min(a[1],b[1])-s,Math.max(a[0],b[0])+s,Math.max(a[1],b[1])+s,undefined,{a,b,r})
}
export function roadClearance(x:number,z:number,skip=0){
  let closest=Infinity
  for(const {a,b,r} of grid.get(cell(x,z))?.roads||[]){
    if(skip!==r.id) closest=Math.min(closest,Math.sqrt(distanceSq(x,z,a,b))-r.width/2)
  }
  return closest
}
const java = campus.buildings.find(b => b.id === 188582617)!
function insideJava(x:number,z:number,radius:number) {
  if (x<30-radius || x>77+radius || z< -63-radius || z> -15+radius) return false
  if (within(x,z,java.points)) return true
  for(let i=0,j=java.points.length-1;i<java.points.length;j=i++){
    if(distanceSq(x,z,java.points[i],java.points[j])<radius*radius)return true
  }
  return false
}
// Keep trees, vehicles and street furniture out of the pedestrian courtyard.
export function blockedForPlanting(x:number,z:number,radius:number) {
  return insideJava(x,z,radius)||blocked(x,z,radius)
}

for(const f of [...campus.buildings,...campus.areas.filter(a=>a.kind==='water')]){
  const xs=f.points.map(p=>p[0]), zs=f.points.map(p=>p[1])
  const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...zs),b=Math.max(...zs)
  register(l-4,t-4,r+4,b+4,{water:f.kind==='water',test:(x,z,radius)=>{
    if(x<l-radius||x>r+radius||z<t-radius||z>b+radius) return false
    if(f.holes?.some(h=>within(x,z,h)))return false
    if(within(x,z,f.points))return true
    for(let i=0,j=f.points.length-1;i<f.points.length;j=i++)
      if(distanceSq(x,z,f.points[i],f.points[j])<radius*radius)return true
    return false
  }})
}
export function solid(x:number,z:number,r:number) {
  const k=r+3
  register(x-k,z-k,x+k,z+k,{test:(a,b,d)=>(a-x)**2+(b-z)**2<(r+d)**2})
}
export function blocked(x:number,z:number,r:number) {
  const [a,b,c,d]=campus.bounds
  if(x<a+6||x>c-6||z<b+6||z>d-6)return true
  for (const ob of grid.get(cell(x,z))?.blocks||[])
    if(ob.test(x,z,r)&&(!ob.water||roadClearance(x,z)>0)) return true
  return false
}
solid(-133.4,3.54,9.55)
solid(89.3,6.36,8.9)
solid(-301.8,-6.1,1.25)
for(const z of [-5.45,-17.15,6.25])solid(-290.3,z,z===-5.45?1.36:2.55)

// The paved approaches to the gate and hospital extend past their road centrelines.
export function paved(x:number,z:number,margin=0){
  if((x>=-322&&x<=-281&&z>=-24&&z<=13.3)||(x>=353&&x<=404&&Math.abs(z)<18))return true
  for(const {a,b,r} of grid.get(cell(x,z))?.roads||[]){
    if(!walkOnly.has(r.kind)&&distanceSq(x,z,a,b)<(r.width/2+margin)**2)return true
  }
  return false
}
export function canDrive(x:number,z:number,yaw:number,mode:Mode) {
  const car=mode==='car'
  const r=car?.93:.32, offset=car?1.13:.58
  const dx=offset*Math.sin(yaw),dz=-offset*Math.cos(yaw)
  return paved(x,z,car?-.26:.18)&&!(blocked(x,z,r)||blocked(x+dx,z+dz,r)||blocked(x-dx,z-dz,r))
}
export function integrate(d:Driver,dt:number,pedal:number,turn:number,brake:boolean){
  const car=d.mode==='car', u=Math.abs(d.speed)
  const max=car?16.67:8.9
  const backwards=d.speed*pedal<0
  const slow=brake||backwards||pedal===0
  if(slow){
    const friction=brake?11:backwards?7:(car?1.65:.68)+.015*u*u
    d.speed=Math.sign(d.speed)*Math.max(0,u-dt*friction)
  } else {
    const target=pedal>0?max:car?-4.3:-2.5
    d.speed+=clamp(target-d.speed,-5.8*dt,(car?5.6:3.05)*dt)
  }
  d.steer=damp(d.steer,turn,turn?6.7:10,dt)
  const steerAngle=(car?.55:.48)/(1+u*u*(car?.007:.02))
  const yaw=d.yaw+Math.tan(d.steer*steerAngle)*d.speed*dt/(car?2.52:1.08)
  const travel=d.speed*dt
  const x=d.x+Math.sin(yaw)*travel,z=d.z-Math.cos(yaw)*travel
  if(canDrive(x,z,yaw,d.mode)){
    d.x=x; d.z=z; d.yaw=yaw; d.trip+=Math.abs(travel)
    return true
  }
  d.speed=0
  return false
}
