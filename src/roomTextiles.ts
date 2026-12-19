import * as T from 'three'
import { paint } from './geometry.ts'

type Fabric = 'maroon' | 'coral' | 'diamond' | 'teal' | 'taupe'
const tau = Math.PI * 2

// Each room uses a single fabric map across its window panels. The red cloth
// in Oori transmits daylight, with the grille visible in silhouette.
export function curtainMaterial(kind:Fabric) {
  const map=paint(512,768,c=>{
    c.fillStyle={maroon:'#7f1f37',coral:'#d06956',diamond:'#793d2c',teal:'#355362',taupe:'#97806d'}[kind]
    c.fillRect(0,0,512,768)
    if(kind==='diamond'){
      c.lineWidth=2
      for(let i=0;i<34;i++)for(let j=0;j<8;j++){
        const x=72*j+36*(i%2),y=24*i
        c.strokeStyle='#341925'
        c.beginPath();c.moveTo(x,y-24);c.lineTo(x-36,y);c.lineTo(x,y+24);c.lineTo(x+36,y);c.closePath();c.stroke()
        for(let a=0;a<tau;a+=tau/6){
          c.beginPath();c.ellipse(x+Math.cos(a)*7,y+Math.sin(a)*5,6,3,a,0,tau)
          c.fillStyle='#b7744b';c.fill()
        }
      }
    }
    if(kind==='coral'){
      for(let i=0;i<=18;i++) {
        c.fillStyle=i%9?'#4b10211a':'#48131929';c.fillRect(19+26.3*i,42,4,678)
      }
      for(let i=0;i<10;i++){
        c.fillStyle='#48131926';c.fillRect(19,41+i*75,476,8)
      }
      const rim=c.createRadialGradient(256,385,51,256,385,398)
      rim.addColorStop(0,'#ffc2a3a1');rim.addColorStop(1,'#41091b55')
      c.fillStyle=rim;c.fillRect(0,0,512,768)
    }
    c.fillStyle='#24132125'
    for(let k=0;k<512;k+=3)c.fillRect(k,0,1,768)
    c.fillStyle='#ffffff18'
    for(let k=0;k<768;k+=3)c.fillRect(0,k,512,1)
    c.fillStyle='#130a1a49'
    c.fillRect(0,0,512,23);c.fillRect(0,750,512,18)
    c.fillStyle='#f8eadf7a'
    for(const y of [19,22,749,752])c.fillRect(0,y,512,1)
  })
  return new T.MeshLambertMaterial({map,side:T.DoubleSide,vertexColors:true,
    emissiveMap:map,emissive:kind==='coral'?0xb09184:0x595154})
}

export function hangCurtain(scene:T.Scene,mat:T.Material,x:number,rod:number,z:number,yaw:number,w:number,h:number,folds:number) {
  const cloth=new T.PlaneGeometry(w,h,folds*10,18)
  const pos=cloth.attributes.position
  const tint=new T.BufferAttribute(new Float32Array(pos.count*3),3)
  for(let i=0;i<pos.count;i++){
    const u=pos.getX(i)/w+.5,t=.5-pos.getY(i)/h
    const wave=Math.sin(tau*folds*u+.24*Math.sin(21*u)*t+.56*Math.sin(13*u)*t*t)
    const flank=Math.cos(25*u+1.1*t)
    const depth=wave*(.035+.013*t)+.009*flank*t
    const y=-.022-t*h+.018*t*t*(Math.sin(23*u+1)+.41*wave)
    const tone=(.78+.17*wave+.05*flank)*(.73+.27*Math.min(t*10,1))
    pos.setXYZ(i,(u-.5)*w+t*t*.026*Math.sin(9*u),y,depth)
    tint.setXYZ(i,tone,tone,tone)
  }
  cloth.setAttribute('color',tint)
  cloth.computeVertexNormals()
  const sheet=new T.Mesh(cloth,mat)
  sheet.position.set(x,rod,z);sheet.rotation.y=yaw
  scene.add(sheet)
  const loops=new T.InstancedMesh(new T.TorusGeometry(.031,.005,6,16),new T.MeshLambertMaterial({color:0x53463c}),folds*2)
  for(let i=0;i<folds*2;i++){
    const m=new T.Matrix4().makeRotationY(Math.PI/2)
    loops.setMatrixAt(i,m.setPosition(((i+.5)/(folds*2)-.5)*w,-.012,0))
  }
  sheet.add(loops)
}

// Preserve print scale from the top down over the sides. A subtle quilted
// surface, a piping line at the edge and darker lower seam keep cots from
// reading as perfectly rigid blocks at eye level.
export function cushion(scene:T.Scene,map:T.Texture,x:number,y:number,z:number,w:number,h:number,d:number,yaw=0,soft=false){
  const geometry=new T.BoxGeometry(2,2,2,32,10,24)
  const radius=h*(soft?.47:.29)
  const {position:p,uv,normal}=geometry.attributes
  const tint=new T.BufferAttribute(new Float32Array(p.count*3),3)
  const n=new T.Vector3()
  // Allocate two rows at the turn of every edge. The central span keeps
  // enough subdivisions to model puckering without baking it into the print.
  const wing=(a:number,t:number)=>Math.sign(a)*Math.max((Math.abs(a)-t)/(1-t),0)
  const flat=(a:number,t:number,length:number)=>T.MathUtils.clamp(a/t,-1,1)*(length/2-radius)
  for(let i=0;i<p.count;i++){
    const a=p.getX(i),b=p.getY(i),c=p.getZ(i)
    n.set(wing(a,.875),wing(b,.6),wing(c,5/6)).normalize()
    const px=flat(a,.875,w)+radius*n.x
    const py=flat(b,.6,h)+radius*n.y
    const pz=flat(c,5/6,d)+radius*n.z
    const u=2*px/w,v=2*pz/d,t=py/h+.5
    const wrinkle=Math.sin(43*px+17*pz)*Math.sin(5*px+12*pz)
    const edge=Math.max(Math.abs(u),Math.abs(v))
    const puff=(1-u*u)*(1-v*v)
    const raise=h*(soft?.19:.035)*puff+h*(soft?.061:.024)*wrinkle
    p.setXYZ(i,px,py+t*raise,pz)
    normal.setXYZ(i,n.x,n.y,n.z)
    const fall=h*(1-t)
    uv.setXY(i,.5+(px+fall*u**5)/(w+2*h),.5-(pz+fall*v**5)/(d+2*h))
    const piping=Math.abs(b-.6)<.005 ? .18 : 0
    const value=(.80+.2*t+.045*wrinkle)*(1-.24*edge**12+piping)
    tint.setXYZ(i,value,value,value)
  }
  geometry.setAttribute('color',tint)
  const mesh=new T.Mesh(geometry,new T.MeshLambertMaterial({map,vertexColors:true}))
  mesh.position.set(x,y,z);mesh.rotation.y=yaw
  scene.add(mesh)
}
