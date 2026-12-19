import { campus, destinations, distanceSq, within, walkOnly, type Point, type Road } from './data.ts'

import { javaSolids } from './javaLayout.ts'
import { dynamics, type Driver, type Mode, type Surface } from './physics.ts'
export { clamp, damp, type Driver, type Mode, type Surface } from './physics.ts'
export const start = (): Driver => ({...destinations[0], speed:0, steer:0, mode:'bike',trip:0,
  yawRate:0,lateralSpeed:0,braking:false,surface:'pavers'})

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
  if(f===java)continue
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
// The Java building outline encloses an open courtyard with individual stalls.
for (const [x,z,w,d] of javaSolids) {
  const a=w/2,b=d/2
  register(x-a-4,z-b-4,x+a+4,z+b+4,{test:(px,pz,r)=>{
    const dx=Math.abs(px-x)-a,dz=Math.abs(pz-z)-b
    return (dx<=0&&dz<=0)||Math.max(0,dx)**2+Math.max(0,dz)**2<r*r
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

// Match tools/surfaces.py and the Arch Gate apron in ground.ts. The UB and
// Library aprons are footways. Driveable paving stops at Tech Park's steps.
const parking=campus.areas.filter(a=>a.kind==='parking').map(a=>{
  const x=a.points.map(p=>p[0]),z=a.points.map(p=>p[1])
  return {ring:a.points,minX:Math.min(...x),maxX:Math.max(...x),minZ:Math.min(...z),maxZ:Math.max(...z)}
})
function apron(x:number,z:number,margin:number){
  if(x>=-322.5-margin&&x<=-281+margin&&z>=-24-margin&&z<=13.3+margin)return true
  if(x>=353-margin&&x<=404+margin&&z>=-17-margin&&z<=18+margin)return true
  if(x>=116-margin&&x<=163+margin&&z>=-164-margin&&z<=-155+margin)return true
  for(const lot of parking){
    const outer=Math.max(0,margin)
    if(x<lot.minX-outer||x>lot.maxX+outer||z<lot.minZ-outer||z>lot.maxZ+outer)continue
    const ring=lot.ring
    const interior=within(x,z,ring)
    if((margin>0&&!interior)||(margin<0&&interior)){
      for(let i=0,j=ring.length-1;i<ring.length;j=i++){
        if(distanceSq(x,z,ring[i],ring[j])<margin*margin)return !interior
      }
    }
    if(interior)return true
  }
  return false
}

export function paved(x:number,z:number,margin=0){
  if(apron(x,z,margin))return true
  for(const {a,b,r} of grid.get(cell(x,z))?.roads||[]){
    if(!walkOnly.has(r.kind)&&distanceSq(x,z,a,b)<(r.width/2+margin)**2)return true
  }
  return false
}

export function surfaceAt(x:number,z:number):Surface {
  let path=false,edge=false
  if(x>=-322.5&&x<=-281&&z>=-24&&z<=13.3)return 'pavers'
  for(const {a,b,r} of grid.get(cell(x,z))?.roads||[]){
    const d=distanceSq(x,z,a,b)
    if(walkOnly.has(r.kind)){
      if(d<(r.width/2)**2)path=true
    }else if(d<=(r.width/2)**2){
      const surface=(r as Road & {surface?:string}).surface
      if(surface==='ground')return 'gravel'
      return surface==='paving_stones'?'pavers':'asphalt'
    }else if(d<(r.width/2+.86)**2)edge=true
  }
  if(apron(x,z,0))return 'pavers'
  if(path)return 'footpath'
  if(edge||apron(x,z,.65))return 'shoulder'
  return 'ground'
}

function vehicleObstacle(x:number,z:number,r:number){
  if(blockedForPlanting(x,z,r))return true
  // The Tech Park flight and sign project past the mapped building footprint.
  if(x>126&&x<162&&z< -161&&z> -176){
    const u=x-144.373,v=z+171.308
    if(u*.0779+v*.99696<7.57+r&&Math.abs(u*.99696-v*.0779)<14+r)return true
  }
  return false
}

export function canDrive(x:number,z:number,yaw:number,mode:Mode){
  const surface=surfaceAt(x,z)
  if(surface==='ground'||surface==='footpath')return false
  const car=mode==='car', radius=car?.96:.33, offset=car?1.27:.61
  const dx=offset*Math.sin(yaw),dz=-offset*Math.cos(yaw)
  return !(vehicleObstacle(x,z,radius)||vehicleObstacle(x+dx,z+dz,radius)||vehicleObstacle(x-dx,z-dz,radius))
}

function move(d:Driver,x:number,z:number,yaw:number){
  d.trip+=Math.hypot(x-d.x,z-d.z)
  d.x=x; d.z=z; d.yaw=yaw
}

// Narrow-phase collision response. At most 19 cm per step, less than the
// smallest vehicle radius. Use the same shape tests for rails, props, walls
// and pavement boundaries so reverse always has a clear way back.
function contact(d:Driver,dx:number,dz:number,angle:number){
  const valid=(tx:number,tz:number,yaw:number)=>canDrive(d.x+tx,d.z+tz,d.yaw+yaw,d.mode)
  // At a wall a turn can swing the rear axle into the obstacle even when
  // backing away. Drop just the rotation when translation alone is safe.
  if(angle!==0&&valid(dx,dz,0)){
    move(d,d.x+dx,d.z+dz,d.yaw)
    d.yawRate=0
    return true
  }
  let lo=0,hi=1
  for(let i=0;i<7;i++){
    const t=(lo+hi)/2
    if(valid(dx*t,dz*t,angle*t))lo=t
    else hi=t
  }
  move(d,d.x+dx*lo,d.z+dz*lo,d.yaw+angle*lo)
  // Sample the free arc around the contact. Refine its endpoints to avoid
  // turning a grazing hit on a slightly angled wall into a complete stop.
  function clear(theta:number){return valid(.022*Math.cos(theta),.022*Math.sin(theta),0)}
  let nx=0,nz=0
  let wasFree=clear(0)
  for(let i=1;i<=8;i++){
    const theta=i*Math.PI/4,free=clear(theta)
    if(free!==wasFree){
      let a=theta-Math.PI/4,b=theta
      for(let k=0;k<6;k++){
        const mid=(a+b)/2
        if(clear(mid)===wasFree)a=mid
        else b=mid
      }
      // Integral of the unit normal over the free arc.
      const edge=(a+b)/2,sign=free?-1:1
      nx+=sign*Math.sin(edge);nz-=sign*Math.cos(edge)
      wasFree=free
    }
  }
  const length=Math.hypot(nx,nz), travel=Math.hypot(dx,dz)
  if(length>1e-5&&travel>1e-8){
    nx/=length;nz/=length
    const normal=Math.min(0,dx*nx+dz*nz)
    if(-normal<.43*travel){
      const tx=(dx-normal*nx)*(1-lo),tz=(dz-normal*nz)*(1-lo)
      const clearance=Math.min(.004,travel*.10)
      const x=tx+clearance*nx,z=tz+clearance*nz
      const rotation=angle*(1-lo)
      const canTurn=valid(x,z,rotation)
      if(canTurn||valid(x,z,0)){
        move(d,d.x+x,d.z+z,d.yaw+(canTurn?rotation:0))
        const forward=nx*Math.sin(d.yaw)-nz*Math.cos(d.yaw)
        const side=nx*Math.cos(d.yaw)+nz*Math.sin(d.yaw)
        const inward=Math.min(0,d.speed*forward+d.lateralSpeed*side)
        d.speed-=inward*forward
        d.lateralSpeed-=inward*side
        if(!canTurn)d.yawRate=0
        return true
      }
    }
  }
  d.speed=d.lateralSpeed=d.yawRate=0
  return false
}

export function integrate(d:Driver,dt:number,pedal:number,turn:number,brake:boolean,wet=false){
  const n=Math.max(1,Math.ceil(dt*90)),step=dt/n
  for(let i=0;i<n;i++){
    d.surface=surfaceAt(d.x,d.z)
    dynamics(d,step,pedal,turn,brake,wet)
    if(!d.speed)continue
    const angle=d.yawRate*step,heading=d.yaw+angle*.5
    const sin=Math.sin(heading),cos=Math.cos(heading)
    const dx=step*(d.speed*sin+d.lateralSpeed*cos),dz=step*(-d.speed*cos+d.lateralSpeed*sin)
    if(canDrive(d.x+dx,d.z+dz,d.yaw+angle,d.mode))move(d,d.x+dx,d.z+dz,d.yaw+angle)
    else if(!contact(d,dx,dz,angle))return false
  }
  return true
}
