import * as T from 'three'
import type { Point } from './data.ts'

export function paint(w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void) {
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  draw(canvas.getContext('2d')!)
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=8
  return tex
}
const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,12,9)
const cylinders=new Map<string,T.CylinderGeometry>()
const material=new T.MeshLambertMaterial()
const pose=new T.Object3D()
// Partition large batches into tiles to keep the shadow and view frusta useful.
export class Parts {
  private batches=new Map<string,{geo:T.BufferGeometry,poses:T.Matrix4[],colors:T.Color[]}>()
  root=new T.Group()
  constructor(private tileSize=0){}
  add(geo:T.BufferGeometry,color:string,x:number,y:number,z:number,w=1,h=1,d=1,ry=0,rz=0,rx=0){
    pose.position.set(x,y,z)
    pose.scale.set(w,h,d)
    pose.rotation.set(rx,ry,rz,'YXZ')
    pose.updateMatrix()
    this.addMatrix(geo,color,pose.matrix)
  }
  addMatrix(geo:T.BufferGeometry,color:string,m:T.Matrix4){
    const s=this.tileSize, e=m.elements
    const key=geo.id+(s?'|'+Math.floor(e[12]/s)+'|'+Math.floor(e[14]/s):'')
    if(!this.batches.has(key))this.batches.set(key,{geo,poses:[],colors:[]})
    const b=this.batches.get(key)!
    b.poses.push(m.clone());b.colors.push(new T.Color(color))
  }
  box(c:string,x:number,y:number,z:number,w:number,h:number,d:number,ry=0,rz=0,rx=0){
    this.add(cube,c,x,y,z,w,h,d,ry,rz,rx)
  }
  ball(c:string,x:number,y:number,z:number,rx:number,ry=rx,rz=rx,tilt=0){
    this.add(sphere,c,x,y,z,rx,ry,rz,0,tilt)
  }
  cyl(c:string,x:number,y:number,z:number,r:number,h:number,ratio=1,n=16) {
    const key=ratio+'_'+n
    if(!cylinders.has(key))cylinders.set(key,new T.CylinderGeometry(ratio,1,1,n))
    this.add(cylinders.get(key)!,c,x,y,z,r,h,r)
  }
  line(c:string,a:Point,b:Point,y:number,h:number,w:number){
    const dx=b[0]-a[0],dz=b[1]-a[1]
    this.box(c,a[0]+dx/2,y,a[1]+dz/2,Math.hypot(dx,dz)+.009,h,w,-Math.atan2(dz,dx))
  }
  panel(tex:T.Texture,x:number,y:number,z:number,w:number,h:number,ry=0,transparent=false){
    const p=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshLambertMaterial({map:tex,transparent,alphaTest:transparent?.1:0}))
    p.position.set(x,y,z);p.rotation.y=ry;p.receiveShadow=true
    this.root.add(p)
    return p
  }
  finish(cast=true){
    for(const {geo,poses,colors} of this.batches.values()){
      const mesh=new T.InstancedMesh(geo,material,poses.length)
      for(let i=0;i<poses.length;i++){
        mesh.setMatrixAt(i,poses[i]);mesh.setColorAt(i,colors[i])
      }
      mesh.castShadow=cast;mesh.receiveShadow=true
      this.root.add(mesh)
    }
    this.batches.clear()
    return this.root
  }
}
