import * as T from 'three'
import { libraryGarden } from './libraryGarden.ts'
import { createKerbs } from './kerbs.ts'
import { Parts, paint } from './geometry.ts'
import shapes from './surfaces.json'
import { campus, randomSequence, type Point } from './data.ts'
import pavement from './art/asphalt_04.jpg'
import soil from './art/rocky_terrain_02.jpg'
import walk from './art/grass_path_2.jpg'

declare const __LIBRARY_PAVERS__:string
declare const __WEST_COURT__:string
declare const __FORECOURT_PHOTOS__:string
function cobbles(){
  const rand=randomSequence(9472)
  return paint(1024,1024,c=>{
    c.fillStyle='#545452';c.fillRect(0,0,1024,1024)
    // Staggered fans, each ring made of individually cut trapezoids.
    for(let j=-2;j<8;j++)for(let i=-1;i<4;i++){
      const x=i*512+j%2*256,y=j*170.666667
      const tone=139+rand()*22
      for(let k=10;k>0;k--){
        const r=k*25.6,steps=Math.round(k*Math.PI),phase=rand()-.5
        for(let l=-1;l<=steps;l++){
          const a=(l+phase)*Math.PI/steps,b=a+Math.PI/steps
          const v=tone+(k===10?-45:0)+rand()*31-16
          c.beginPath()
          c.arc(x,y,r,a,b)
          c.arc(x,y,r-25.6,b,a,true)
          c.closePath()
          c.fillStyle='rgb('+v+','+(v+4)+','+(v+5)+')'
          c.fill();c.strokeStyle='#555653';c.lineWidth=1.7;c.stroke()
          c.beginPath();c.arc(x,y,r-1.4,a,b);c.strokeStyle='rgba(255,255,255,.2)';c.stroke()
        }
      }
    }
    const pix=c.getImageData(0,0,1024,1024)
    for(let i=0;i<pix.data.length;i+=4){
      const f=rand()*50-25
      for(let j=0;j<3;j++)pix.data[i+j]+=f
    }
    c.putImageData(pix,0,0)
  })
}
function groundMat(t:T.Texture,color=0xffffff){
  t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
  return new T.MeshLambertMaterial({map:t,color})
}
export function createGround(loader:T.TextureLoader) {
  const root=new T.Group(), p=new Parts(145)
  function surface(g:number[][][][],y:number,scale:number,m:T.Material){
    const verts:number[]=[],normals:number[]=[],uv:number[]=[],index:number[]=[]
    for(const a of g){
      const [border,...holes]=a.map(r=>r.map(([x,z])=>new T.Vector2(x,z)))
      const tri=T.ShapeUtils.triangulateShape(border,holes)
      const base=verts.length/3
      for(const [u,v,w] of tri)index.push(base+u,base+w,base+v)
      for(const {x,y:z} of [border,...holes].flat()){
        verts.push(x,y,z);normals.push(0,1,0);uv.push(x/scale,z/scale)
      }
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
    geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(index)
    const mesh=new T.Mesh(geo,m);mesh.receiveShadow=true;root.add(mesh)
  }
  // Large near-clipped triangles can lose depth precision and cover the
  // road on some GPUs. Keep the soil in 48 m cells, still in one draw.
  const base=new T.PlaneGeometry(3000,2600,64,56).rotateX(-Math.PI/2).translate(0,-.06,0)
  const {uv,position}=base.attributes
  for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i)/25,position.getZ(i)/25)
  const terrain=new T.Mesh(base,groundMat(loader.load(soil),0xe5ffe8))
  terrain.receiveShadow=true;root.add(terrain)
  surface(shapes.paving,0,8,groundMat(loader.load(pavement),0xceced1))
  surface(shapes.paths,-.004,6,groundMat(loader.load(walk),0xe2dbd0))
  const tile=typeof __FORECOURT_PHOTOS__==='string'&&__FORECOURT_PHOTOS__
  const stone=tile?loader.load(tile):cobbles()
  if(tile)stone.rotation=-Math.PI/2
  surface([[[[-322.5,-24],[-281,-24],[-281,13.3],[-322.5,13.3]]]],.009,tile?2.94:7,groundMat(stone))
  // Forecourt from 006 and 289. Tie into the asphalt at the service
  // lane, extending under the sloping embankments and the stair plinth.
  surface([[[[105.1,-176.3],[181.4,-181.6],[181.7,-162.52],[105.1,-164.09]]]],
    .009,5.7,groundMat(loader.load(pavement),0xf3eee4))
  // Main Campus 09:28. Scalloped paving follows the avenue between
  // the Vendhar museum exterior and its restaurant access lane.
  surface([[[[155.3,-148.5],[168.8,-148.5],[169.9,-18.7],[156.5,-18.7]]]],.009,tile?2.94:7,groundMat(stone,0xceced1))
  // The brick-paved hostel lane connects the two ramp ends to the
  // service paths. Its width tapers alongside Sannasi C Block.
  const blocks=typeof __LIBRARY_PAVERS__==='string'&&__LIBRARY_PAVERS__
  const walkMat=groundMat(blocks?loader.load(blocks):loader.load(pavement),blocks?0xc3c1b6:0xfff6e3)
  surface([[[[29.64,145.04],[37.27,145.04],[35.6,232.95],[26.94,232.95],
    [27.46,187.08],[10.26,186.67],[10.31,165.17],[29.64,165.25]]]],.01,blocks?2.62:5,walkMat)
  // The ornamental paving continues north from the entrance road to
  // the University's west court. The library meets the eastern footpath.
  const court=groundMat(stone,0xf7eee0)
  surface([[[[-317,-23.98],[-286,-23.98],[-263,-33],[-263,-50.29],[-314,-50.29]]]],.008,tile?2.94:7,court)
  const medallion=typeof __WEST_COURT__==='string'&&__WEST_COURT__
  const inlay=medallion?loader.load(medallion):paint(512,512,c=>{
    c.fillStyle='#534744';c.fillRect(0,0,512,512)
    c.translate(256,256)
    c.strokeStyle='#efdbba';c.lineWidth=11;c.beginPath();c.arc(0,0,235,0,Math.PI*2);c.stroke()
    c.fillStyle='#b08067'
    for(let i=0;i<8;i++){
      c.beginPath();c.ellipse(0,133,62,92,0,0,Math.PI*2);c.fill()
      c.rotate(Math.PI*.25)
    }
  })
  const inlayMesh=new T.Mesh(new T.PlaneGeometry(11.65,10.7).rotateX(-Math.PI/2),groundMat(inlay))
  inlayMesh.position.set(-269,.016,-41.6)
  inlayMesh.rotation.y=-Math.PI/2
  inlayMesh.receiveShadow=true
  const decor=new T.Group()
  decor.add(inlayMesh);root.add(decor)
  // Terrace surfaces are already in world coordinates, so include
  // them in the ground lighting pass. Keep the 3D decoration separate.
  const garden=libraryGarden(loader)
  root.add(...garden.children)
  const paving=groundMat(loader.load(pavement),0xe5e3db)
  surface([
    [[[-280.2,-44],[-268.9,-44],[-263,-32.95],[-242,-32.7],[-242,-15.5],[-280,-17.1]]]
  ],-.006,6.8,paving)
  for(const a of campus.areas) {
    const water=a.kind==='water',sport=a.kind==='pitch'||a.kind==='playground'
    if(!water&&!sport&&a.kind!=='parking')continue
    const color=water?0x4196a9:a.sport==='tennis'?0x548f83:a.sport==='basketball'?0x5188a3:sport?0xc28f64:0x9f9888
    surface([[a.points,...a.holes||[]]],-.021,8,new T.MeshLambertMaterial({color}))
    if(sport&&a.points.length>=4){
      const pts=a.points, cx=pts.reduce((t,a)=>t+a[0],0)/pts.length,cz=pts.reduce((t,a)=>t+a[1],0)/pts.length
      const yaw=-Math.atan2(pts[1][1]-pts[0][1],pts[1][0]-pts[0][0])
      const sin=Math.sin(yaw),cos=Math.cos(yaw)
      function court(x:number,y:number,z:number,w:number,h:number,d:number,c='#ffffff'){
        p.box(c,cx+x*cos+z*sin,y,cz-x*sin+z*cos,w,h,d,yaw)
      }
      const tennis=a.sport==='tennis',basket=a.sport==='basketball',w=tennis?11:14,l=tennis?23.78:26
      for(const i of [-1,1]){
        court(i*w*.5,-.01,0,.085,.01,l);court(0,-.01,i*l*.5,w,.01,.085)
        if(tennis){
          court(i*4.12,-.01,0,.085,.01,l);court(0,-.01,i*6.4,8.3,.01,.085)
          court(0,-.01,i*3.2,.085,.01,6.4)
        }
        if(basket){
          court(0,1.64,i*14,.18,3.33,.18,'#404748');court(0,3.52,i*13.2,1.8,1.05,.1)
          court(0,3.3,i*13.6,.12,.1,.8);court(0,3.05,i*12.9,.5,.08,.55,'#e36b28')
          court(0,-.012,i*10.3,4.9,.009,5.4,'#d47c42')
        }else{
          court(i*(w/2+.5),1.16,0,.08,2.4,.08)
        }
      }
      court(0,-.01,0,w,.01,.085)
      if(!basket){
        const top=tennis?.94:2.3
        court(0,top,0,w+1,.055,.055)
        for(let i=1;i<9;i++)court(0,top-i*.094,0,w+1,.015,.015,'#41454a')
      }
    }
  }
  root.add(createKerbs(shapes.curb as Point[][]))
  for(const r of campus.railways){
    for(let i=1;i<r.points.length;i++){
      const a=r.points[i-1],b=r.points[i],angle=Math.atan2(b[1]-a[1],b[0]-a[0])
      p.line('#8d745c',a,b,.012,.05,3.25)
      for(const d of [-.84,.84]){
        const rail=([x,z]:Point):Point=>[x+Math.sin(angle)*d,z-Math.cos(angle)*d]
        p.line('#474448',rail(a),rail(b),.085,.12,.11)
      }
    }
  }
  root.add(p.finish(false))
  return root
}
