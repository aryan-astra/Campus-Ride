import * as T from 'three'
import { randomSequence } from './data.ts'
import { paint } from './geometry.ts'

declare const __LIBRARY_TILE__:string
declare const __LIBRARY_PAVERS__:string

// Terrace coordinates follow the University Building's east face. +z marks
// distance from the facade, +x runs north. Scenes 067, 220 and 253.
export function libraryGarden(loader:T.TextureLoader){
  const group=new T.Group()
  const rng=randomSequence(220),angle=1.6564890385
  const cos=Math.cos(angle),sin=Math.sin(angle)
  const tile=typeof __LIBRARY_TILE__==='string'&&__LIBRARY_TILE__
  const cotta=tile?loader.load(tile):paint(512,512,g=>{
    g.fillStyle='#ae5748';g.fillRect(0,0,512,512)
    g.strokeStyle='#813e36';g.lineWidth=3
    for(let i=0;i<2;i++)for(let j=0;j<2;j++)g.strokeRect(i*256,j*256,256,256)
    for(let i=0;i<=2;i++)for(const r of [44,79,114,149,184]){
      g.beginPath();g.arc(512*i-256,256,r,0,Math.PI*2);g.stroke()
    }
  })
  const shingle=paint(512,512,g=>{
    g.fillStyle='#736c61';g.fillRect(0,0,512,512)
    for(let i=0;i<45;i++)for(let j=0;j<45;j++){
      const x=(i+.5)*512/45,y=(j+.5)*512/45
      const tone=42+Math.round(36*rng())
      g.fillStyle='hsl(39,15%,'+tone+'%)'
      g.beginPath();g.ellipse(x,y,4+rng()*3,4+rng()*1.9,rng()*6.28,0,2*Math.PI);g.fill()
      g.fillStyle='#fffbf288';g.fillRect(x-2.6,y-2.6,2.5,1.9)
    }
  })
  const darkStone=shingle.clone()
  const blocks=typeof __LIBRARY_PAVERS__==='string'&&__LIBRARY_PAVERS__
  const pavers=blocks?loader.load(blocks):paint(512,512,g=>{
    g.fillStyle='#827468';g.fillRect(0,0,512,512)
    for(let j=0;j<16;j++)for(let i=-1;i<8;i++){
      const x=64*i+32*(j%2),y=32*j
      g.fillStyle='hsl(36,16%,'+(65+14*rng())+'%)'
      g.fillRect(x,y,62,30)
      g.fillStyle='#fff8';g.fillRect(x,y+1,61,1)
    }
  })
  const paintMark=paint(512,512,g=>{
    g.strokeStyle='#d2a145';g.lineWidth=8;g.strokeRect(7,7,498,498)
    g.globalCompositeOperation='destination-out'
    for(let i=0;i<6000;i++){
      g.fillStyle='rgba(0,0,0,'+rng()+')';g.fillRect(rng()*512,rng()*512,2+5*rng(),3)
    }
  })
  for(const tex of [cotta,shingle,darkStone,paintMark,pavers]){
    tex.wrapS=tex.wrapT=T.RepeatWrapping
    tex.anisotropy=8
    tex.colorSpace=T.SRGBColorSpace
  }
  const red=new T.MeshLambertMaterial({map:cotta,color:0xffe4d8})
  const pale=new T.MeshLambertMaterial({map:shingle})
  const charcoal=new T.MeshLambertMaterial({map:darkStone,color:0x433e3e})
  const outline=new T.MeshLambertMaterial({map:paintMark,alphaTest:.48})
  const planes=new Map<T.Material,{xyz:number[],uv:number[],tri:number[]}>()
  function rect(material:T.Material,x:number,z:number,y:number,w:number,d:number,repeat=1){
    if(!planes.has(material))planes.set(material,{xyz:[],uv:[],tri:[]})
    const b=planes.get(material)!,i=b.xyz.length/3
    for(const [u,v] of [[0,0],[0,1],[1,1],[1,0]]){
      const dx=x+(u-.5)*w,dz=z+(v-.5)*d
      b.xyz.push(-144.325+cos*dx+sin*dz,y,-48.62-sin*dx+cos*dz)
      b.uv.push(u*w/repeat,v*d/repeat)
    }
    b.tri.push(i,i+1,i+2,i,i+2,i+3)
  }
  // Follow the edge of MG Road. Its bearing differs from the wall's
  // by 12 degrees. A rectangle here leaves soil at the crossing or
  // sticks out into the traffic lane at the southern end.
  const apron=new T.MeshLambertMaterial({map:pavers,color:0xf4eadc})
  const path={xyz:[] as number[],uv:[] as number[],tri:[] as number[]}
  planes.set(apron,path)
  for(let i=0;i<=12;i++){
    const dx=-15.72+39.48*i/12
    for(const dz of [9.25,14.02+.211*dx]){
      path.xyz.push(-144.325+cos*dx+sin*dz,.012,-48.62-sin*dx+cos*dz)
      path.uv.push(dx/2.25,(dz-9.25)/2.25)
    }
    const a=i*2
    if(i>0)path.tri.push(a-2,a-1,a+1,a-2,a+1,a)
  }
  rect(red,0,6.31,.127,26.8,6.61,1.05)
  for(const lane of [-3,-.14,2.72])for(let j=0;j<4;j++)rect(outline,lane,3.96+1.54*j,.139,.68,.68,.68)
  for(const s of [-1,1]){
    rect(pale,s*6.4,7.15,.156,1.16,4.45)
    for(let j=0;j<3;j++)rect(charcoal,s*6.4,5.91+1.24*j,.164,1.163,.23)
    const width=s>0?10.6:6.13,x=s>0?17.93:12.08
    rect(charcoal,s*x,6.69,.149,width,4.97)
    const count=s>0?6:4,span=width/count
    for(let j=0;j<count;j++)for(const k of [-1,1]){
      const u=x-width*.5+span*(j+.5)
      rect(pale,s*u,6.69+k*1.24,.162,span-.26,2.16)
    }
  }
  for(const [material,b] of planes){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(b.xyz,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2))
    g.setIndex(b.tri);g.computeVertexNormals()
    const mesh=new T.Mesh(g,material)
    mesh.name='Library plaza';mesh.receiveShadow=true
    group.add(mesh)
  }
  return group
}
