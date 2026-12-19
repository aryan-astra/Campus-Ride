import { campus, type Point } from './data.ts'
import { blocked,paved,roadClearance,type Driver } from './motion.ts'
import { near,onFoot,type Pose } from './foot.ts'

type Position=Pick<Pose,'x'|'z'>
const spacing=2
const [west,north,east,south]=campus.bounds
const width=Math.ceil((east-west)/spacing)
const count=width*Math.ceil((south-north)/spacing)
const cost=new Uint8Array(count)
const X=(n:number)=>west+n%width*spacing
const Z=(n:number)=>north+Math.floor(n/width)*spacing
const index=(p:Position)=>Math.round((p.x-west)/spacing)+width*Math.round((p.z-north)/spacing)
const offsets=[1,-1,width,-width,width+1,width-1,-width+1,-width-1]
// The Tech Park steps project past the mapped footprint. Show the last
// vehicle length before them as part of the walk, including the landing.
const atSteps=(x:number,z:number)=>x>=128&&x<=162&&z<=-164&&z>=-195
export const walkingLeg=(x:number,z:number)=>atSteps(x,z)||!paved(x,z)

function terrain(n:number){
  if(cost[n])return cost[n]
  const x=X(n),z=Z(n)
  if(!onFoot(x,z,undefined,.46))return cost[n]=255
  // Leave enough lateral space for cars on the riding leg.
  if(atSteps(x,z))return cost[n]=7
  if(paved(x,z,-.45))return cost[n]=blocked(x,z,1.55)?3:1
  return cost[n]=paved(x,z,.04)?2:roadClearance(x,z)<.34?3:7
}
function closest(p:Position){
  const a=index(p)
  if(terrain(a)<255)return a
  for(let r=1;r<=5;r++)for(let x=-r;x<=r;x++)for(let z=-r;z<=r;z++){
    const k=a+x+z*width
    if(terrain(k)<255)return k
  }
  return a
}
// A* over the collision grid. Guidance never moves the player.
const scores=new Float32Array(count),via=new Int32Array(count)
const seen=new Uint32Array(count),closed=new Uint32Array(count)
let generation=0
const impassable=new Uint8Array(count)

// A pole or handrail can fit between clear grid points. Check each used
// edge once in both directions. If a crossing is blocked, test the nearby
// edges too, so the next search can go around the entire rail.
const checked=new Uint8Array(count)
function crossesObstacle(i:number,j:number){
  const mask=1<<j
  if(checked[i]&mask)return !!(impassable[i]&mask)
  const k=i+offsets[j],reverse=1<<offsets.indexOf(-offsets[j])
  checked[i]|=mask
  checked[k]|=reverse
  const x=X(i),z=Z(i),dx=X(k)-x,dz=Z(k)-z
  for(let step=1;step<10;step++){
    if(onFoot(x+dx*step/10,z+dz*step/10,undefined,.28))continue
    impassable[i]|=mask
    impassable[k]|=reverse
    return true
  }
  return false
}
function inspectNearby(i:number){
  for(let row=-2;row<=2;row++)for(let col=-2;col<=2;col++){
    const n=i+col+row*width
    if(terrain(n)===255)continue
    for(let j=0;j<8;j++)if(terrain(n+offsets[j])!==255)crossesObstacle(n,j)
  }
}
export function route(start:Position,goal:Position,parked?:Driver):Point[]{
  const first=closest(start),last=closest(goal)
  let points:Point[]=[]
  for(let pass=0;pass<4;pass++){
    const result=search(first,last,goal)
    points=result.points
    if(!result.retry)break
  }
  points.unshift([start.x,start.z])
  return parked?leaveVehicle(points,parked):points
}

function search(first:number,last:number,goal:Position){
  const tx=X(last),tz=Z(last)
  const heap:number[]=[],priorities:number[]=[]
  function enqueue(node:number,key:number){
    let i=heap.length
    while(i){
      const p=(i-1)>>1
      if(priorities[p]<=key)break
      heap[i]=heap[p];priorities[i]=priorities[p];i=p
    }
    heap[i]=node;priorities[i]=key
  }
  function pop(){
    const n=heap[0],j=heap.pop()!,key=priorities.pop()!
    if(heap.length){
      let i=0
      while(i*2+1<heap.length){
        let c=i*2+1
        if(priorities[c+1]<priorities[c])c++
        if(priorities[c]>=key)break
        heap[i]=heap[c];priorities[i]=priorities[c];i=c
      }
      heap[i]=j;priorities[i]=key
    }
    return n
  }
  generation++
  enqueue(first,0);scores[first]=0;seen[first]=generation
  let nearest=first,dist=Infinity
  while(heap.length){
    const n=pop()
    if(closed[n]===generation)continue
    closed[n]=generation
    const error=(X(n)-tx)**2+(Z(n)-tz)**2
    if(error<dist){nearest=n;dist=error}
    if(n===last)break
    for(let j=0;j<8;j++){
      const k=n+offsets[j]
      if(closed[k]===generation||terrain(k)===255||(impassable[n]&(1<<j)))continue
      if(j>=4&&(terrain(n+offsets[j%2])===255||terrain(n+offsets[j<6?2:3])===255))continue
      const score=scores[n]+(j<4?1:Math.SQRT2)*terrain(k)
      if(seen[k]===generation&&scores[k]<=score)continue
      seen[k]=generation;scores[k]=score;via[k]=n
      const dx=Math.abs(X(k)-tx),dz=Math.abs(Z(k)-tz)
      enqueue(k,score+(Math.max(dx,dz)+.414*Math.min(dx,dz))/spacing)
    }
  }
  const points:Point[]=[[goal.x,goal.z]]
  let retry=false
  for(let i=nearest;i!==first;i=via[i]){
    points.push([X(i),Z(i)])
    if(crossesObstacle(i,offsets.indexOf(via[i]-i))){
      inspectNearby(i)
      retry=true
    }
  }
  return {points:points.reverse(),retry}
}

// The parked vehicle stays solid when walking. Connect the first clear
// waypoint to the dismount position around its corners, on either side.
function leaveVehicle(points:Point[],d:Driver){
  const [x,z]=points[0]
  if(Math.hypot(x-d.x,z-d.z)>4||points.length<3)return points
  const clear=([a,b]:Point,[u,v]:Point)=>{
    const n=Math.ceil(Math.hypot(u-a,v-b)/.14)
    for(let j=1;j<=n;j++)if(!onFoot(a+(u-a)*j/n,b+(v-b)*j/n,d))return false
    return true
  }
  const r=d.mode==='car'?1.4:.78,h=d.mode==='car'?2.72:1.48
  const sin=Math.sin(d.yaw),cos=Math.cos(d.yaw)
  const corners:Point[]=[[r,h],[-r,h],[-r,-h],[r,-h]].map(([u,v])=>[d.x+u*cos-v*sin,d.z+u*sin+v*cos])
  for(let i=1;i<Math.min(6,points.length);i++){
    const target=points[i]
    if(Math.hypot(target[0]-d.x,target[1]-d.z)<h+.75)continue
    const options:Point[][]=[[]]
    for(let a=0;a<4;a++){
      options.push([corners[a]])
      for(const b of [-1,1])options.push([corners[a],corners[(a+b+4)%4]])
    }
    let length=Infinity,link:Point[]|undefined
    for(const via of options){
      let prev=points[0],dist=0
      for(const p of [...via,target]){
        if(!clear(prev,p)){dist=Infinity;break}
        dist+=Math.hypot(p[0]-prev[0],p[1]-prev[1])
        prev=p
      }
      if(dist<length){length=dist;link=via}
    }
    if(link){points.splice(1,i-1,...link);break}
  }
  return points
}

export function guidance(start:Position,goal:Position,points:Point[],parked?:Driver){
  let best=Infinity,next=0
  for(let i=0;i<Math.min(18,points.length);i++){
    const d=Math.hypot(points[i][0]-start.x,points[i][1]-start.z)
    if(d<best){best=d;next=i}
  }
  if(next)points.splice(0,next)
  if(best>(parked?3.5:6))points=route(start,goal,parked)
  const atVehicle=parked&&near(parked,start)<4
  const target=points[Math.min(points.length-1,atVehicle&&near(start,goal)>6?1:parked?2:5)]
  let metres=0,x=start.x,z=start.z,roadEnd=Infinity
  for(let i=0;i<points.length;i++){
    const [a,b]=points[i]
    metres+=Math.hypot(a-x,b-z)
    if(!parked&&roadEnd===Infinity&&walkingLeg(a,b)&&
       (i+1===points.length||walkingLeg(...points[i+1])))roadEnd=metres
    x=a;z=b
  }
  if(near(start,goal)<6)metres=near(start,goal)
  return {points,metres,roadEnd,bearing:Math.atan2(target[0]-start.x,start.z-target[1])}
}
