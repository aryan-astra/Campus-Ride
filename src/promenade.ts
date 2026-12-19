import * as T from 'three'
import { campus } from './data.ts'
import { Parts } from './geometry.ts'

// All three approaches face south. Use their actual facade frames, including
// the slight turn of Tech Park, to keep post shoes on the stair treads.
function entrance(id:number,edge:number,details:T.Group){
  const points=campus.buildings.find(b=>b.id===id)!.points
  let a=points[edge],b=points[(edge+1)%points.length]
  if(a[0]>b[0])[a,b]=[b,a]
  details.position.set((a[0]+b[0])/2,0,(a[1]+b[1])/2)
  details.rotation.y=-Math.atan2(b[1]-a[1],b[0]-a[0])
  return details
}

const steel=new T.MeshStandardMaterial({metalness:.63,roughness:.28})
const tube=new T.CylinderGeometry(1,1,1,10)
const silver='#d0dadd',satin='#a4b2bb'

// The flights match Face.stairs in architecture/landmarks. The open centre
// and terracotta pots follow pano 006. The extension's rail style is inferred.
function handrails(offset:number,start:number,rise:number,run:number,count:number){
  const p=new Parts()
  const step=run/count,drop=rise/count
  const z0=start+step*.5,z1=start+run-step*.5
  const angle=Math.atan2(rise,run),bend=.105
  for(const x of [-offset,offset]){
    const pipe=(y:number,z:number,yy:number,zz:number,r:number,c=silver,join=.002)=>{
      const a=Math.atan2(zz-z,yy-y)
      p.add(tube,c,x,(y+yy)/2,(z+zz)/2,r,Math.hypot(yy-y,zz-z)+join,r,0,0,a)
    }
    // Rounded returns tangent to the pitched grip and vertical end posts.
    const elbow=(y:number,z:number,side:number)=>{
      const sweep=Math.PI/2+side*angle
      const base=y+.94-bend*Math.tan(sweep/2)
      let u=base,v=z
      for(let i=1;i<=5;i++){
        const a=sweep*i/5,yy=base+bend*Math.sin(a),zz=z+side*bend*(1-Math.cos(a))
        pipe(u,v,yy,zz,.034,silver,.014)
        u=yy;v=zz
      }
      return {u,v,base}
    }
    const high=elbow(rise,z0,1),low=elbow(drop,z1,-1)
    pipe(high.u,high.v,low.u,low.v,.034)
    const bays=Math.ceil((run-step)/1.22)
    for(let j=0;j<=bays;j++){
      const i=Math.round(j*(count-1)/bays)
      const z=z0+i*step,y=rise-i*drop
      const end=j===0||j===bays
      const top=j===0?high.base:j===bays?low.base:y+.94
      pipe(y,z,top,z,end?.034:.024)
      pipe(y,z,y+.024,z,.079,satin)
      pipe(y+.024,z,y+.063,z,.048)
      pipe(y+.063,z,y+.071,z,.041,'#56626b')
      if(!end)pipe(top-.088,z,top-.049,z,.032,satin)
    }
    for(const h of [.31,.59])pipe(rise+h,z0,drop+h,z1,.015,satin)
  }
  const g=p.finish()
  for(const m of g.children)(m as T.InstancedMesh).material=steel
  return g
}

// Pano 009: blue turned balusters, pale coping and white globe finials.
// Continue the existing terrace piers at ±15.13 m down both stair edges.
function auditorium(){
  const p=new Parts()
  const blue='#4584a3',dark='#286687',ivory='#fff6dd',white='#faf8f0'
  const baluster=new T.LatheGeometry([
    [.081,0],[.081,.057],[.05,.082],[.044,.19],[.072,.31],
    [.076,.37],[.048,.45],[.046,.49],[.08,.51],[.08,.565]
  ].map(([r,h])=>new T.Vector2(r,h)),10)
  const a=7.36,b=10.25,length=b-a
  const slope=Math.atan2(1.16,2.75)
  for(const x of [-15.13,15.13]){
    const beam=(color:string,y:number,w:number,h:number)=>{
      p.box(color,x,.58+y,(a+b)/2,w,h,length/Math.cos(slope),0,0,slope)
    }
    beam(dark,.104,.49,.23)
    beam(blue,.245,.45,.071)
    beam(blue,.812,.42,.105)
    beam(white,.88,.48,.056)
    for(let j=1;j<=8;j++){
      const z=a+j*.31
      p.add(baluster,blue,x,.25+.58+((a+b)/2-z)*Math.tan(slope),z)
    }
    p.box(dark,x,.115,b,.89,.23,.88)
    p.box(blue,x,.45,b,.81,.46,.8)
    p.box(white,x,.715,b,.9,.086,.89)
    p.box(ivory,x,.99,b,.73,.49,.72)
    p.box(white,x,1.27,b,.85,.086,.84)
    p.box(white,x,1.328,b,.92,.042,.91)
    p.cyl('#a9b2ac',x,1.39,b,.148,.084)
    p.ball('#ffffff',x,1.66,b,.267)
  }
  return p.finish()
}

export function createPromenade():T.Group {
  const root=new T.Group()
  root.name='Campus entrance railings'
  root.add(
    entrance(188582618,4,handrails(12.97,3.43,3.5,6.52,20)),
    entrance(676318049,2,handrails(10.43,.16,1.94,4.16,12)),
    entrance(64399878,5,auditorium())
  )
  return root
}
