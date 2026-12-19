import { techApproach as tp, campus, destinations, distanceSq, within, walkOnly, type Point, type Road } from './data.ts'

import { javaSolids } from './javaLayout.ts'
import { clamp, dynamics, type Driver, type Mode, type Surface } from './physics.ts'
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
// The south-facing steps project from the short end of the gym into
// the hostel lane. The public approach remains open past the lowest tread.
solidBox(100.5,234.56,3.7,1.12)
// Kiosk counters and service area between the hostel wings in scene 270.
solidBox(48,254.96,7.64,4.28)
// The Java building outline encloses an open courtyard with individual stalls.
for (const [x,z,w,d] of javaSolids) solidBox(x,z,w,d)
function solidBox(x:number,z:number,w:number,d:number){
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
// Shared by the geometry and all vehicle and pedestrian collision checks.
// Keep the OSM road alignment. Local +x runs south and +z runs west.
// See docs/ub-geometry.md for measured spans and the uncertainty in the pose.
export const archGate={
  x:-290.3,z:-5.45,road:6.44,radius:4.15,spring:6.88,
  tower:13.7,halfWidth:2.58,depth:4.36,footRadius:.93,
  statueX:-.24,statueZ:11.5
} as const
const {x:gateX,z:gateZ,road,radius,tower,halfWidth,depth,footRadius}=archGate
const jamb=(halfWidth+footRadius)/2
solid(gateX-archGate.statueZ,gateZ+archGate.statueX,1.52)
solidBox(gateX,gateZ,2.95,2*(road-radius)+.24)
for(const side of [-1,1]){
  const towerZ=gateZ+side*tower
  const margin=tower-halfWidth-road-radius
  solidBox(gateX,gateZ+side*(road+radius+margin/2),2.48,margin)
  for(const sign of [-1,1]){
    solidBox(gateX,towerZ+sign*jamb,depth,halfWidth-footRadius)
    solidBox(gateX,towerZ+sign*1.93,depth+.7,1.15)
    for(const base of [road-radius,road+radius])solidBox(gateX+sign*1.18,gateZ+side*base,1,1)
  }
}

// Match the local coordinates of Face.stairs in architecture/landmarks.
// u is distance along the facade from its centre and d projects outwards.
function facade(id:number,edge:number,reverse=false){
  const ring=campus.buildings.find(b=>b.id===id)!.points
  const a=ring.at(edge)!,b=ring[(edge+1)%ring.length]
  const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2
  const width=Math.hypot(b[0]-a[0],b[1]-a[1])
  const dx=(b[0]-a[0])/width*(reverse?-1:1)
  const dz=(b[1]-a[1])/width*(reverse?-1:1)
  return {x,z,dx,dz,width,point:(u:number,d:number):Point=>[x+dx*u-dz*d,z+dz*u+dx*d]}
}
const university=facade(718914045,0),bank=facade(718914045,1),library=facade(718914045,2)
const tech=facade(188582618,4),extension=facade(676318049,2,true),auditorium=facade(64399878,5)
const court:Point[]=[university.point(-12.3,11.3),[-263,-50.25],[-263,-32.95],university.point(12.3,11.3)]

// Ease across each riser so walking in either direction follows the same
// tread heights without snapping the eye by 16–18 cm in a single frame.
function stairs(d:number,top:number,run:number,rise:number,count:number){
  const t=(top+run-d)*count/run
  if(t>=count-.5)return rise
  if(t<=-.5)return 0
  const i=Math.floor(t+.5),a=t+.5-i
  return rise*(i+a*a*(3-2*a))/count
}

const sannasi=facade(1447068325,-1,true),nalan=facade(1443283733,0)
// The south end of the library terrace stops at the bend in MG Road.
const libraryReach=(u:number)=>u<0?15.7:23.75
const fronts=[university,bank,library,tech,extension,auditorium,sannasi,nalan]
export function terraceHeight(x:number,z:number){
  for(const f of fronts){
    const a=x-f.x,b=z-f.z
    if(Math.abs(a)>40||Math.abs(b)>40)continue
    const u=a*f.dx+b*f.dz,d=b*f.dx-a*f.dz,w=Math.abs(u)
    if(d<0)continue
    if(f===university){
      if(d<=6.8&&w<=f.width/2+.1)return 1.6
      if(d<11.55&&w<=12.5){
        const centre=w<2.4
        return Math.max(.076,stairs(d,centre?6.82:6.8,4.5,centre?1.63:1.6,10))
      }
    }else if(f===bank){
      if(d>=3.84&&d<=6.32&&Math.abs(u+f.width/2-18.6)<=18.015)return .21
    }else if(f===library){
      if(w<=7.61&&d<=3.18)return Math.max(.11,stairs(d,2.06,.94,.4,3))
      if(w<=13.4&&d>=2.1&&d<=9.6)return .11
      if(w<=libraryReach(u)&&d>=3.2&&d<=9.6)return .114
      if(w>=6.11&&w<=7.61&&d>9.6&&d<10.58)return .11*(10.58-d)/.98
    }else if(f===tech){
      if(u<tp.left||u>tp.right)continue
      if(w>14){
        // Sloping green shoulders start just above ground at the toe.
        if(d>tp.top+tp.run)return 0
        return .2+5*clamp((tp.top+tp.run-d)/(tp.run-3),0,1)
      }
      if(d<=tp.top+tp.run+.3){
        const middle=tp.top+(tp.run-tp.land)/2
        if(d<middle)return stairs(d,tp.top,middle-tp.top,tp.rise/2,tp.count/2)+tp.rise/2
        if(d<=middle+tp.land)return tp.rise/2
        return stairs(d,middle+tp.land,middle-tp.top,tp.rise/2,tp.count/2)
      }
    }else if(f===extension){
      if(w<=10.75&&d<4.5)return stairs(d,.16,4.16,1.94,12)
    }else if(f===nalan){
      if(w<=6.5&&d<=2.34)return .68
      if(w<=14.51&&d>=.42&&d<=2.34)return .68-clamp(w-6.5,0,8)*.66/8
      if(w<=3.2&&d>2.34&&d<3.87)return stairs(d,2.34,1.36,.68,4)
    }else if(f===sannasi){
      if(u>=3.1&&u<=9.39&&d>=2.36&&d<=3.8)return .42-.40*Math.max(0,u-4.34)/5.05
      if(w<4.35&&d<3.53)return stairs(d,2.34,1.02,.42,3)
    }else if(f===auditorium){
      if(d<=7.635&&w<=25.5)return 1.16
      if(d<10.52&&w<=15)return stairs(d,7.56,2.75,1.16,7)
    }
  }
  return x>=-263&&x<=-220&&z>=-59&&z<=-32&&within(x,z,court) ? .076 : 0
}

// Side parapets, handrails and solid projections. Walking onto a landing
// must happen from the foot of the stairs, never through a raised edge.
export function terraceBarrier(x:number,z:number,r:number){
  for(const f of fronts){
    const a=x-f.x,b=z-f.z
    if(Math.abs(a)>40||Math.abs(b)>40)continue
    const u=a*f.dx+b*f.dz,d=b*f.dx-a*f.dz,w=Math.abs(u)
    if(d< -r||d>(f===tech?tp.top+tp.run+1.6:11.9)+r)continue
    if(f===university){
      if(w<=f.width/2+.1+r){
        if(d<.67+r)return true
        if(d<6.8+r&&(w>f.width/2-.06-r||w>12.5-r&&d>6.48-r))return true
        if(d<11.84+r&&d>6.48-r&&w>=12.5-r&&w<=13.57+r)return true
        if(d>=4.73-r&&d<=6.61+r)
          for(const column of [2,6,12,16])if(Math.abs(w-column)<.60+r)return true
      }
    }else if(f===library){
      if(w<8.97+r&&d<2.24+r)return true
      if(w>7.44-r&&w<8.97+r&&d<3.2+r)return true
      // Metal information stand and bin frame, just left of the double doors.
      if(Math.abs(u+8.09)<.51+r&&Math.abs(d-5.41)<.284+r)return true
      if(Math.abs(u+6.992)<.856+r&&Math.abs(d-4.09)<.225+r)return true
      if(Math.abs(w-10.49)<2.18+r&&Math.abs(d-3.55)<.73+r)return true
      if(Math.abs(w-6.4)<.62+r&&Math.abs(d-7.15)<2.245+r)return true
      if(Math.abs(w-6.13)<.032+r&&Math.abs(d-9.81)<.70+r)return true
      if(w>7-r&&w<libraryReach(u)+r&&Math.abs(d-9.64)<.42+r)return true
      if(Math.abs(w-libraryReach(u))<.24+r&&Math.abs(d-6.41)<3.24+r)return true
    }else if(f===tech){
      if(d<2.48+r&&w<13.2+r)return true
      if(w>12.89-r&&w<14.22+r&&d<tp.top+tp.run+r)return true
      if((Math.abs(u-tp.left)<.15+r||Math.abs(u-tp.right)<.15+r)&&d<tp.top+tp.run+r)return true
      // Protect the exposed sides of the raised banks.
      if(u>=tp.left-r&&u<=tp.right+r&&w>14&&d<9.29+r)return true
      if(Math.abs(u-tp.sign)<3.76+r&&Math.abs(d-tp.top-tp.run-.63)<.4+r)return true
    }else if(f===extension){
      if(w<10.75+r&&d<.18+r)return true
      if(w>10.35-r&&w<10.75+r&&d<4.32+r)return true
      if(Math.abs(w-11.68)<.98+r&&d<2.21+r)return true
    }else if(f===nalan){
      if(w<14.5+r&&d<.18+r)return true
      if(w>3.2-r&&w<14.5+r&&Math.abs(d-2.34)<.045+r)return true
      if(w>6.5-r&&w<14.5+r&&Math.abs(d-.42)<.045+r)return true
      if(Math.abs(w-3.2)<.045+r&&d>=2.34-r&&d<=3.7+r)return true
    }else if(f===sannasi){
      if(w<4.35+r&&d<1.12+r)return true
      if(Math.abs(w-3.79)<.37+r&&Math.abs(d-1.90)<.37+r)return true
      if(u>3.1-r&&u<9.39+r&&(Math.abs(d-2.36)<.04+r||Math.abs(d-3.8)<.04+r))return true
      if(Math.abs(u+3.98)<.04+r&&Math.abs(d-2.94)<.56+r)return true
    }else if(f===auditorium){
      if(w<25.5+r&&d<.42+r)return true
      if(w>14.67-r&&w<15.59+r&&d>6.565-r&&d<10.705+r)return true
      if(w>14.67-r&&w<25.5+r&&d>6.565-r&&d<7.635+r)return true
      if(Math.abs(w-25.5)<.12+r&&d<7.635+r)return true
      if(w<5.24+r&&Math.abs(d-5.67)<1.06+r)return true
      if(w*w+(d-5.62)**2<(1.36+r)**2)return true
    }
  }
  if(x>=-264&&x<=-220&&z>=-60&&z<=-31)
    for(const i of [0,2])if(distanceSq(x,z,court[i],court[i+1])<(.4+r)**2)return true
  return false
}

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
      if(r.id===696139674&&z>=230.14)return 'pavers'
      if(surface==='ground')return 'gravel'
      return surface==='paving_stones'?'pavers':'asphalt'
    }else if(d<(r.width/2+.86)**2)edge=true
  }
  if(x>=-14&&x<=120.83&&z>=230.14&&z<=255)return 'pavers'
  if(apron(x,z,0))return 'pavers'
  if(path)return 'footpath'
  if(edge||apron(x,z,.65))return 'shoulder'
  return 'ground'
}

function vehicleObstacle(x:number,z:number,r:number){
  if(Math.abs(x-gateX)<depth/2+r&&Math.abs(Math.abs(z-gateZ)-tower)<halfWidth+r)return true
  if(blockedForPlanting(x,z,r))return true
  // The Tech Park flight and sign project past the mapped building footprint.
  if(x>102&&x<182&&z< -161&&z> -195){
    const a=x-tech.x,b=z-tech.z
    const u=a*tech.dx+b*tech.dz,d=b*tech.dx-a*tech.dz
    if(u>=tp.left-r&&u<=tp.right+r&&d<=tp.top+tp.run+1.1+r)return true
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
