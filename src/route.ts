import { campus, type Point } from './data.ts'
import { blocked,paved,roadClearance } from './motion.ts'
import { near,type Pose } from './foot.ts'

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
function terrain(n:number){
  if(cost[n])return cost[n]
  const x=X(n),z=Z(n)
  if(blocked(x,z,.46))return cost[n]=255
  return cost[n]=paved(x,z,-.45)?1:paved(x,z,.04)?2:roadClearance(x,z)<.34?3:7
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
// A* over the same measured grid used by the world. Amber segments suggest roads,
// dotted segments are approaches on foot. The route never moves the player.
const scores=new Float32Array(count),via=new Int32Array(count)
const seen=new Uint32Array(count),closed=new Uint32Array(count)
let generation=0
export function route(start:Position,goal:Position):Point[]{
  const first=closest(start),last=closest(goal),tx=X(last),tz=Z(last)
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
      if(closed[k]===generation||terrain(k)===255)continue
      if(j>=4&&(terrain(n+offsets[j%2])===255||terrain(n+offsets[j<6?2:3])===255))continue
      const score=scores[n]+(j<4?1:Math.SQRT2)*terrain(k)
      if(seen[k]===generation&&scores[k]<=score)continue
      seen[k]=generation;scores[k]=score;via[k]=n
      const dx=Math.abs(X(k)-tx),dz=Math.abs(Z(k)-tz)
      enqueue(k,score+(Math.max(dx,dz)+.414*Math.min(dx,dz))/spacing)
    }
  }
  const points:Point[]=[[goal.x,goal.z]]
  for(let i=nearest;i!==first;i=via[i])points.push([X(i),Z(i)])
  points.push([start.x,start.z])
  return points.reverse()
}

export function guidance(start:Position,goal:Position,points:Point[]){
  let best=Infinity,next=0
  for(let i=0;i<Math.min(18,points.length);i++){
    const d=Math.hypot(points[i][0]-start.x,points[i][1]-start.z)
    if(d<best){best=d;next=i}
  }
  if(next)points.splice(0,next)
  if(best>6)points=route(start,goal)
  const target=points[Math.min(points.length-1,5)]
  let metres=0,x=start.x,z=start.z
  for(const p of points){metres+=Math.hypot(p[0]-x,p[1]-z);[x,z]=p}
  if(near(start,goal)<6)metres=near(start,goal)
  return {points,metres,bearing:Math.atan2(target[0]-start.x,start.z-target[1])}
}
