import * as T from 'three'
import {createUniversity} from './university.ts'
import {createLibrary} from './library.ts'
import type {Point} from './data.ts'

// Align the passage beside the counter in 007 with the left wall of 174.
// Both modules share one walking surface. Only exterior doors change scenes.
const libraryX=23,libraryZ=-21.1,join=12
const exits=[
  {door:1,x:5.958,z:-6.48},
  {door:7,x:0,z:9.5}
]
type Walkable=(x:number,z:number)=>boolean

// Flood outward from both thresholds on a 16 cm grid once. Routing from
// the nearest reachable exit avoids pointing through desks or turnstiles.
function exitGuide(canMove:Walkable){
  const step=.16,cols=301,rows=301,n=cols*rows
  const next=new Int32Array(n).fill(-1),cost=new Float32Array(n)
  const door=new Uint8Array(n),queue=new Int32Array(n)
  const x=(i:number)=>((i%cols)-80)*step
  const z=(i:number)=>(Math.floor(i/cols)-225)*step
  const cell=(a:number,b:number)=>(Math.round(b/step)+225)*cols+Math.round(a/step)+80
  let end=0
  for(const e of exits){
    const i=cell(e.x,e.z)
    next[i]=i;door[i]=e.door;queue[end++]=i
    cost[i]=Math.hypot(x(i)-e.x,z(i)-e.z)
  }
  for(let head=0;head<end;head++){
    const i=queue[head]
    for(const j of [i-1,i+1,i-cols,i+cols]){
      if(next[j]!==-1)continue
      if(!canMove(x(j),z(j))){next[j]=-2;continue}
      next[j]=i;cost[j]=cost[i]+step;door[j]=door[i];queue[end++]=j
    }
  }
  const offsets=[0,-1,1,-cols,cols,cols-1,cols+1,-cols+1,-cols-1]
  const chain=new Int32Array(19)
  function route(a:number,b:number){
    const k=cell(a,b)
    let i=k
    for(const delta of offsets)if(next[k+delta]>=0){i=k+delta;break}
    const e=door[i]===1?exits[0]:exits[1]
    const direct=Math.hypot(e.x-a,e.z-b)
    const heading=(u:number,v:number)=>Math.atan2(u-a,b-v)
    if(direct<1.8||next[i]<0)return {distance:direct,angle:heading(e.x,e.z),door:e.door}
    // Look ahead along the route as far as a collision-free segment allows.
    chain[0]=i
    let last=0
    while(last+1<chain.length&&next[chain[last]]!==chain[last]){
      chain[last+1]=next[chain[last]]
      last++
    }
    for(let l=last;l>0;l--){
      const j=chain[l],u=x(j)-a,v=z(j)-b
      const count=Math.ceil(Math.hypot(u,v)/.055)
      let clear=true
      for(let t=1;t<count;t++)if(!canMove(a+u*t/count,b+v*t/count)){clear=false;break}
      if(clear){i=j;break}
    }
    return {distance:Math.max(direct,cost[i]+Math.hypot(x(i)-a,z(i)-b)),angle:heading(x(i),z(i)),door:e.door}
  }
  let lastX=NaN,lastZ=NaN,target:ReturnType<typeof route>
  return (x:number,z:number,yaw:number)=>{
    if(lastX!==x||lastZ!==z){
      target=route(x,z)
      lastX=x;lastZ=z
    }
    return {distance:target.distance,door:target.door,angle:target.angle-yaw}
  }
}

export function createAcademic(){
  const ub=createUniversity(true),library=createLibrary([libraryX,libraryZ])
  const scene=ub.scene
  const west=new T.Group(),east=new T.Group()
  west.name='University Building'
  east.name='Central Library'
  for(const object of scene.children.slice())if(!(object instanceof T.Light))west.add(object)
  for(const object of library.scene.children.slice())if(!(object instanceof T.Light))east.add(object)
  east.position.set(libraryX,0,libraryZ)
  scene.add(west,east)
  // Share a single set of lights. The count stays fixed across the doorway,
  // so entering the reading hall does not change the material program keys.
  for(const child of library.scene.children.slice())if(child instanceof T.PointLight){
    child.position.add(east.position)
    scene.add(child)
  }
  function canMove(x:number,z:number){
    return x<=join?ub.canMove(x,z):library.canMove(x-libraryX,z-libraryZ)
  }
  const guide=exitGuide(canMove)
  function arrive(index:number){
    const spawn:Point=[5.958,-7.982]
    return index===1?{spawn,yaw:.584}:{spawn:ub.spawn,yaw:ub.yaw}
  }
  function zone(x:number,z:number){
    if(x>join)return z<libraryZ+7.645?'Central Library':'Central Library lobby'
    if(z< -15.94)return 'UB canteen'
    if(z< -6)return x< -1?'Admissions':'Central Library lobby'
    return 'University Building'
  }
  function update(dt:number,x:number,z:number){
    // Keep a little extra visibility beyond the lines through the door
    // jambs. In particular, a diagonal glance through the turnstile from
    // the eastern desks can still reveal a sliver of the atrium.
    if(x< -1)east.visible=z< -8.72+.43*(-1-x)&&z> -13.04-.26*(-1-x)
    else if(z< -16&&x<join)east.visible=x<7.3+.76*(z+16)
    else east.visible=z< -5.92
    west.visible=x<join+.25||z> -14.78-.55*Math.max(0,x-20.5)
    if(west.visible)ub.update(dt,x,z)
    library.update(dt,x-libraryX,z-libraryZ)
  }
  return {scene,...arrive(1),arrive,canMove,update,guide,zone}
}
