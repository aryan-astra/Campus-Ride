import * as THREE from 'three'
import type { Building, Point } from '../data'
import { Finish, Surfaces } from './material'

type Vec = [number,number,number]
const up:Vec=[0,1,0], down:Vec=[0,-1,0]
const colors = new Map<number, THREE.Color>()

// Geometry in one tile lives in shared, indexed buffers. No per-window objects
// or materials survive the build. Normals and linear colours fit in byte arrays.
export class Batch {
  private pos:number[]=[]
  private norm:number[]=[]
  private color:number[]=[]
  private uv:number[]=[]
  private idx:number[]=[]
  constructor(public surfaces:Surfaces) {}

  private vertex(p:Vec,n:Vec,color:number,u:number,v:number,finish:number) {
    let c=colors.get(color)
    if(!c){c=new THREE.Color(color);colors.set(color,c)}
    this.pos.push(...p)
    this.norm.push(Math.round(n[0]*127),Math.round(n[1]*127),Math.round(n[2]*127))
    this.color.push(Math.round(c.r*255),Math.round(c.g*255),Math.round(c.b*255))
    this.uv.push(u,v,finish)
  }

  quad(a:Vec,b:Vec,c:Vec,d:Vec,n:Vec,color:number,finish=0,u=1,v=1,u0=0,v0=0) {
    const i=this.pos.length/3
    this.vertex(a,n,color,u0,v0,finish)
    this.vertex(b,n,color,u,v0,finish)
    this.vertex(c,n,color,u,v,finish)
    this.vertex(d,n,color,u0,v,finish)
    this.idx.push(i,i+1,i+2,i,i+2,i+3)
  }

  roof(b:Building,y:number,color:number) {
    const rings=[b.points,...b.holes??[]].map(p=>p.map(([x,z])=>new THREE.Vector2(x,z)))
    const triangles=THREE.ShapeUtils.triangulateShape(rings[0],rings.slice(1))
    const i=this.pos.length/3
    for(const ring of rings) for(const p of ring){
      this.vertex([p.x,y,p.y],up,color,p.x*.1,p.y*.1,Finish.stucco)
    }
    for(const [a,b,c] of triangles)this.idx.push(i+a,i+c,i+b)
  }

  mesh(){
    if(!this.idx.length)return
    const g=new THREE.BufferGeometry()
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.pos,3))
    g.setAttribute('normal',new THREE.Int8BufferAttribute(this.norm,3,true))
    g.setAttribute('color',new THREE.Uint8BufferAttribute(this.color,3,true))
    g.setAttribute('finishUV',new THREE.Float32BufferAttribute(this.uv,3))
    g.setIndex(this.idx)
    g.computeBoundingBox()
    g.computeBoundingSphere()
    const m=new THREE.Mesh(g,this.surfaces.material)
    m.castShadow=true
    m.receiveShadow=true
    m.matrixAutoUpdate=false
    return m
  }
}

// Local facade coordinates: horizontal along the wall, elevation above grade,
// distance in front of the wall. Box positions are centres, panel bases are at y.
export class Face {
  readonly width:number
  readonly x:number
  readonly z:number
  readonly outward:Vec
  private readonly inward:Vec
  private readonly left:Vec
  private readonly right:Vec
  constructor(public geo:Batch,public a:Point,public b:Point) {
    this.width=Math.hypot(b[0]-a[0],b[1]-a[1])
    this.x=(b[0]-a[0])/this.width
    this.z=(b[1]-a[1])/this.width
    this.outward=[-this.z,0,this.x]
    this.inward=[this.z,0,-this.x]
    this.left=[-this.x,0,-this.z]
    this.right=[this.x,0,this.z]
  }
  in(geo:Batch){return new Face(geo,this.a,this.b)}
  pt(u:number,y:number,d:number):Vec {
    return [this.a[0]+this.x*u-this.z*d,y,this.a[1]+this.z*u+this.x*d]
  }
  panel(u:number,y:number,d:number,w:number,h:number,col:number,finish=0,cols=1,rows=1){
    const x=u-w*.5, r=u+w*.5
    this.geo.quad(this.pt(x,y,d),this.pt(r,y,d),this.pt(r,y+h,d),this.pt(x,y+h,d),this.outward,col,finish,cols,rows)
  }
  sign(name:string,u:number,y:number,d:number,w:number,h:number,bg='#134677',fg='#ffffff') {
    const slot=this.geo.surfaces.label(name,bg,fg,w/h)
    this.panel(u,y-h*.5,d,w,h,0xffffff,slot)
  }
  gable(u:number,y:number,d:number,w:number,h:number,col:number){
    const top=this.pt(u,y+h,d)
    this.geo.quad(this.pt(u-w/2,y,d),this.pt(u+w/2,y,d),top,top,this.outward,col)
  }
  box(u:number,y:number,d:number,w:number,h:number,t:number,col:number){
    const x0=u-w*.5,x1=u+w*.5,y0=y-h*.5,y1=y+h*.5,d0=d-t*.5,d1=d+t*.5
    const a=this.pt(x0,y0,d1),b=this.pt(x1,y0,d1),c=this.pt(x1,y1,d1),e=this.pt(x0,y1,d1)
    const A=this.pt(x0,y0,d0),B=this.pt(x1,y0,d0),C=this.pt(x1,y1,d0),E=this.pt(x0,y1,d0)
    this.geo.quad(a,b,c,e,this.outward,col)
    this.geo.quad(B,A,E,C,this.inward,col)
    this.geo.quad(A,a,e,E,this.left,col)
    this.geo.quad(b,B,C,c,this.right,col)
    this.geo.quad(e,c,C,E,up,col)
    this.geo.quad(A,B,b,a,down,col)
  }
  drum(u:number,y:number,d:number,r:number,h:number,top:number,col:number,n=12){
    const center=this.pt(u,y+h,d)
    const [cx,,cz]=center
    const slope=(r-top)/h
    const l=Math.hypot(1,slope)
    for(let i=0;i<n;i++){
      const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n
      const v=(t:number,R:number,Y:number):Vec=>[cx+R*Math.sin(t),Y,cz+R*Math.cos(t)]
      const p=v(a,top,y+h),q=v(b,top,y+h)
      this.geo.quad(v(a,r,y),v(b,r,y),q,p,[Math.sin((a+b)*.5)/l,slope/l,Math.cos((a+b)*.5)/l],col)
      if(top>0)this.geo.quad(p,q,center,center,up,col)
    }
  }
  stairs(u:number,d:number,w:number,h:number,depth:number,col:number,steps:number,accent?:number){
    for(let i=0;i<steps;i++){
      const y=h*(steps-i)/steps
      const z=d+depth*(i+.5)/steps
      this.box(u,y/2,z,w,y,depth/steps,col)
      if(accent)this.box(u,y-.028,z+depth/(steps*2),w,.056,.035,accent)
    }
  }
}
export function walls(b:Building,geo:Batch,ring=b.points,inner=false){
  let area=0
  for(let i=0;i<ring.length;i++){
    const [x,z]=ring[i], [u,v]=ring[(i+1)%ring.length]
    area+=x*v-u*z
  }
  const flip=(area>0)!==inner
  return ring.map((a,i)=>{
    const c=ring[(i+1)%ring.length]
    return flip?new Face(geo,c,a):new Face(geo,a,c)
  })
}
