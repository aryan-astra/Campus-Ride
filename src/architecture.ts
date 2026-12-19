import * as THREE from 'three'
import type {Building,Point} from './data'
import { Photo as P, photograph } from './architecture/photographs'
import { Batch, Face, walls } from './architecture/geometry'
import { Finish as F, Surfaces } from './architecture/material'
import { lakeHostel, dMess } from './architecture/lakeHostels'
import { gym } from './architecture/gym'
import { nalan } from './architecture/nalan'
import { museum, vendhar } from './architecture/vendhar'
import { auditorium, hostel, medical, portico, prayerHalls, school, shrine, techPark, university, extension, newHostel } from './architecture/landmarks'

const MALLIGAI=-279, N_BLOCK=1428764543
const UB=718914045, TP=188582618, TP2=676318049, AUDITORIUM=64399878
const GENERAL=64400353, MEDICAL=740697947, HOTEL=64399872, IHM=64399865
const BEL=616844036, JAVA=188582617, VENDHAR=1447067897, NALAN=1443283733
const ARCH=188582615, MBA=188582627, BIO=64400114, RAMAN=748948558
const ivory=0xf3f1e8, porcelain=0xeef2f1, trim=0xd6d4cd
const fixedFloors:Record<number,number>={
  [UB]:15,[TP]:15,[TP2]:15,[HOTEL]:5,[IHM]:5,[GENERAL]:7,[MEDICAL]:6,
  [BEL]:6,[ARCH]:6,[MBA]:6,[BIO]:8,[RAMAN]:10,[JAVA]:1,[VENDHAR]:2,
  64399867:11,64399882:5,64399874:6,64400116:8,676318048:9,
  1544044762:1,1447068326:1,188582608:4,188582621:7,
  1447068325:4,1428764542:7,[N_BLOCK]:20,[MALLIGAI]:7,1428764544:9,1428764545:5,718914044:10,
}
const whiteStone=[0xf5eee0,0xf4f1e6,0xf8f7ed,0xe6e8e5,0xece2d2,0xeee7d8]
const pinkStone=[0xf4dbcf,0xf1d4c5,0xe8ccc0]

// Facade estimates from the overlapping campus panoramas. Leave the
// separately modelled parapets out of the wall height.
const roofDeck:Record<number,number> = {
  [UB]:66.52, [IHM]:21.58, [TP]:69, [VENDHAR]:9, [AUDITORIUM]:13.5, [NALAN]:12.8,
}
export function dimensions(b:Building){
  const hangar=/hangar|peb building/i.test(b.name||'')
  const guest=b.kind==='hostel'
  const temple=b.kind==='place_of_worship'
  const floors = fixedFloors[b.id]??b.levels??(guest?10:temple?1:hangar?2:b.kind==='university'?5:2+(b.id%4))
  const h=b.height??roofDeck[b.id]??(b.kind==='food_court'?5.7:temple?3.3:hangar?8.8:floors*(guest?3.17:3.53))
  const palette=[BEL,IHM,HOTEL,64399874].includes(b.id)?pinkStone:whiteStone
  const color=b.id===TP||b.id===TP2?porcelain:palette[Math.abs(b.id)%palette.length]
  return {hangar,guest,temple,floors,h,color}
}

function parapet(f:Face,h:number,near:Batch){
  const m=f.width/2
  f.box(m,h+.24,-.02,f.width+.17,.59,.34,ivory)
  const d=f.in(near)
  d.box(m,h+.57,-.02,f.width+.25,.1,.43,0xa8a9a7)
  d.box(m,h-.19,.06,f.width+.18,.09,.31,0x9fa1a1)
}

function details(f:Face,b:Building,h:number,floors:number,near:Batch) {
  const w=f.width,m=w/2
  const d=f.in(near)
  d.box(m,.24,.07,w+.1,.48,.23,0xb6b1a5)
  d.box(m,.52,.09,w+.18,.08,.29,0xd7d2c7)
  if(w<9)return
  const old=b.id===IHM||b.id===HOTEL||b.id===BEL
  const ribs=old||b.kind==='hostel'||b.id===GENERAL
  if(ribs){
    const count=Math.max(1,Math.round(w/(b.id===HOTEL?3.23:old?6.2:12)))
    for(let j=0;j<=count;j++){
      const x=.16+(w-.32)*j/count
      f.box(x,h/2,.13,old?.56:.48,h,.42,old?0xf1d1ba:ivory)
      if(old)d.box(x-.23,h/2,.32,.14,h,.16,0xe3b39e)
    }
  }
  for(let j=1;j<floors;j++){
    const y=h*j/floors
    d.box(m,y,.11,w+.08,.16,.48,old?0xfde4ce:trim)
    if(old)d.box(m,y-.16,.05,w,.12,.22,0xb98772)
  }
  // Shallow sunshades and an occasional split-system compressor.
  const n=Math.max(1,Math.round(w/4.22)),pitch=w/n
  if(w<18||b.id===TP||b.id===GENERAL)return
  for(let k=0;k<n;k++){
    const u=pitch*(k+.5)
    if(!ribs&&k%2===0)d.box(u,h/floors*.85,.22,pitch*.71,.12,.67,trim)
    if((k+b.id)%4!==0||(b.kind==='hostel'&&Math.abs(u-m)<5.8))continue
    const y=h/floors*(1.42+(k*3)%(Math.max(1,floors-1)))
    d.box(u-.3,y,.34,.94,.64,.49,0xb6b9b8)
    d.panel(u-.37,y-.25,.59,.57,.54,0xd7d9da,F.fan)
    d.box(u-.28,y-.38,.28,1.02,.1,.76,0x848789)
    d.box(u+.29,y-.67,.12,.063,1.72,.09,0xbcbcb9)
  }
}

function rooftop(f:Face,h:number,near:Batch){
  if(f.width<12)return
  const n=f.in(near), u=f.width*.34
  n.box(u,h+.98,-4.36,5.1,1.96,3.87,0xcccecb)
  n.box(u,h+1.98,-4.36,5.42,.17,4.18,0xadaea7)
  n.panel(u,h+.35,-2.38,3.82,1.23,0x9ba8b0,F.mesh,2,1)
  for(let i=0;i<2;i++){
    n.box(u+4.25+2.38*i,h+.42,-4.36,1.97,.87,1.02,0xb4b6b0)
    n.panel(u+4.25+2.38*i,h+.078,-3.82,1.45,.7,0xc3c6c5,F.fan,2)
  }
  n.box(u+1.12,h+3.18,-3.68,.087,3.83,.087,0x687079)
}

function wallStyle(f:Face,b:Building,h:number,floors:number,color:number,inner:boolean){
  const w=f.width,m=w/2
  const blank=w<3||b.kind==='place_of_worship'||b.id===AUDITORIUM||b.kind==='food_court'
  const finish=blank?F.stucco:b.kind==='hostel'?F.balcony:(b.id===GENERAL||b.id===MEDICAL||b.id===TP||b.id===TP2||b.id===IHM)?F.window:F.office
  const spacing=b.id===IHM?6.2:b.id===HOTEL?3.23:4.22
  const count=Math.max(1,Math.round(w/spacing))
  f.panel(m,-.04,0,w,h+.04,color,finish,count,blank?1:floors)
  if(!blank&&w>3.5){
    const offset=.042
    if(b.id===HOTEL)photograph(f,P.hotel,m,0,offset,w,h,Math.max(1,count*.25),floors*.5)
    else if(b.id===BEL)photograph(f,P.lab,m,0,offset,w,h,Math.max(1,Math.round(w/21)),floors*.5)
    else if(b.id===IHM)photograph(f,P.institute,m,0,offset,w,h,Math.max(1,count*.5),floors*.5)
    else if(b.id===TP||b.id===TP2){
      photograph(f,P.offices,m,0,offset,w,h,Math.max(1,Math.round(w/20)),floors/8)
    }else if(b.kind==='hostel'){
      const long=w>39&&w<50&&b.points[0][0]<0&&b.id!==64399874
      if(long)photograph(f,P.vents,m,0,offset,w,h,2,floors/8)
      else photograph(f,P.residence,m,0,offset,w,h,Math.max(1,w/14.5),floors/4)
    }else if(b.kind==='university'||b.id===GENERAL||b.id===MEDICAL){
      photograph(f,P.offices,m,0,offset,w,h,Math.max(1,w/19),floors/8)
    }
  }
  if(!inner&&w>2)f.panel(m,0,.048,w,.43,0x9d988f,F.stone,count,1)
}

function buildBuilding(b:Building,far:Batch,near:Batch){
  const {hangar,guest,temple,h,color,floors}=dimensions(b)
  const fs=walls(b,far)
  const longest=fs.reduce((best,f)=>f.width>best.width?f:best)
  const toward=(x:number,z:number)=>fs.reduce((best,f)=>{
    const score=(a:Face)=>(a.outward[0]*x+a.outward[2]*z)*Math.min(28,a.width)
    return score(f)>score(best)?f:best
  })
  far.roof(b,h,hangar?0x8baec9:0xbcbab4)
  if(b.id===-3279){gym(fs,near,h);return}
  if(b.id===-283||b.id===-273||b.id===718914044){
    lakeHostel(fs,near,b,h,b.id===718914044?4:3)
    return
  }
  if(b.id===-1447){museum(fs,near);return}
  if(b.id===VENDHAR){vendhar(fs,near);return}
  if(b.id===NALAN){nalan(fs,near,h);return}
  if(b.id===N_BLOCK){newHostel(fs,near,h);return}
  if(b.id===UB){university(fs,near,h);return}
  for(const hole of b.holes??[])for(const f of walls(b,far,hole,true))wallStyle(f,b,h,floors,color,true)
  for(let i=0;i<fs.length;i++){
    const f=fs[i]
    f.box(f.width/2,.055,0,f.width+.16,.31,.28,0x857e72)
    if(b.id===241765446&&i===2){dMess(f,near,h);continue}
    if(b.id===TP2&&i===2)continue
    if(b.id===TP&&[2,4,7,8].includes(i))continue
    if(hangar){
      f.panel(f.width*.5,0,0,f.width,h,0xdee4dd,F.awning,f.width/4)
      f.panel(f.width*.5,h*.71,.05,f.width,1.12,0xacc0cb,F.office,f.width/3.7)
      f.box(f.width*.5,h,0,f.width+.68,.47,.84,0x75aacc)
      continue
    }
    wallStyle(f,b,h,floors,color,false)
    if(b.id===AUDITORIUM||temple||b.kind==='food_court')continue
    parapet(f,h,near)
    if([ARCH,MBA,BIO].includes(b.id))continue
    if(b.id===IHM&&i===0)continue
    if(guest&&((b.id===1447068325&&i===0)||(b.id===1443234347&&i>6)))continue
    details(f,b,h,floors,near)
  }

  if(!temple&&!hangar&&b.kind!=='food_court')rooftop(longest,h,near)
  if(b.id===241765446)return
  if(b.id===TP2){extension(fs[2],near,h);return}
  if(b.id===TP){techPark(fs,near,h);return}
  if(b.id===AUDITORIUM){auditorium(fs,near,h);return}
  if(b.id===MEDICAL||b.id===GENERAL){medical(fs,near,h,b.id===GENERAL);return}
  if(b.id===ARCH||b.id===MBA||b.id===BIO){
    const bio=b.id===BIO
    school(bio?toward(0,1):toward(1,0),h,bio?'School of Bioengineering':b.id===MBA?'Faculty of Management':'School of Architecture',bio)
    return
  }
  if(temple){
    if(b.id===1447068326)prayerHalls(new Face(far,[-15.76,25.79],[-55.9,26.61]),near,h)
    else shrine(toward(0,1),b.name||'',h)
    return
  }
  if(guest){
    const west=b.id!==MALLIGAI&&b.points[0][0]<100
    const split=b.id===1443234347
    const f=split?new Face(far,[-69.32,158],b.points[7]):west?toward(-1,0):toward(0,-1)
    if(split)wallStyle(f,b,h,floors,color,false)
    const name=split?'Adhiyaman':(b.name||'Hostel').replace(/ Hostel$/,'')
    hostel(f,near,h,floors,name,b.id===1447068325?fs[0]:undefined)
    return
  }
  if(!b.name)return
  const entry:Record<number,number> = {
    [TP2]:2,[HOTEL]:0,[IHM]:3,[BEL]:2,[RAMAN]:1,188582608:3,
    188582614:1,188582621:3,188582623:0,188582626:0
  }
  const f=fs[entry[b.id]]??longest
  const m=f.width*.5
  if(hangar) {
    f.panel(m,0,.13,Math.min(f.width*.8,24),5.86,0xacbccc,F.mesh,4,3)
    f.sign(b.name,m,7.28,.18,14.28,1.09)
    return
  }
  if(b.id===IHM){
    // Official IHM view 234. Two classroom bays and one deeply recessed
    // corridor face the gate, with tall plaster pilasters between them.
    const side=fs[0],w=side.width
    const north=w*.735
    side.box(north+(w-north)*.5,h*.5,.17,w-north,h,.48,0xccafa1)
    side.panel(north*.5,0,.12,north,h,0xffd6c9,F.window,2,5)
    photograph(side,P.institute,north*.5,0,.16,north,h,1,2.5)
    photograph(side,P.passage,north+(w-north)*.5,0,.43,w-north,h,1,2.5)
    for(const x of [.15,north*.5,north,w-.14]){
      side.box(x,h*.5,.43,.33,h,.63,0xe9cbbd)
      side.box(x,h*.5,.75,.19,h,.024,0xffe8dd)
      for(let i=1;i<=5;i++)side.box(x,h*i/5,.45,.46,.18,.73,0xe7cebf)
    }
    for(let i=1;i<=5;i++){
      side.box(w*.5,i*h/5,.28,w,.28,.83,0xe3bda8)
      side.box(w*.5,i*h/5+.16,.36,w,.082,.89,0xffe7d9)
    }
    side.box(w*.5,h+.71,.18,w+.49,1.47,.66,0xe5beb0)
    side.box(w*.5,h+1.39,.27,w+.81,.35,.98,0xeacfc1)
    for(let i=0;i<24;i++)side.gable(.31+i*(w-.62)/23,h+.39,.54,.48,.27,0xbc9789)
    const d=f.in(near)
    for(let j=0;j<6;j++){
      const x=9+j*20.8
      d.box(x,3.06,1.67,11.7,.19,3.98,0x699780)
      d.panel(x,2.85,3.68,11.72,.31,0x699780,F.awning,5)
      for(const s of [-1,1]) d.box(x+s*5.34,1.47,3.32,.095,3.12,.095,0x70817d)
    }
  }
  const name=b.id===BEL?'Basic Engineering Lab':b.id===RAMAN?'SIR C. V. RAMAN RESEARCH PARK':b.id===IHM?'SRM INSTITUTE OF HOTEL MANAGEMENT':b.name
  const width=Math.min(f.width*.82,Math.max(8.2,name.length*.44+2.4))
  if(f.width>9)portico(f,m,width,b.id===RAMAN?1.18:2.85,name,3.77,ivory,b.id===RAMAN?'#372f29':undefined)
}

// Each tile keeps its silhouette and principal signage at long range. Short
// range tiles add cornices, window reveals, air conditioners and railings.
export function createArchitecture(buildings: Building[]) {
  const root=new THREE.Group()
  root.name='SRM campus architecture'
  const surfaces=new Surfaces()
  const tiles=new Map<string,{far:Batch,near:Batch}>()
  const visible:{mesh:THREE.Mesh,box:THREE.Box3,near:boolean}[]=[]
  for(const b of buildings){
    if(b.points.length<3||b.id===JAVA)continue
    const [x,z]=b.points.reduce<Point>((p,q)=>[p[0]+q[0]/b.points.length,p[1]+q[1]/b.points.length],[0,0])
    const tile=[UB,TP,GENERAL,MEDICAL].includes(b.id)?String(b.id):Math.floor(x/127)+'/'+Math.floor(z/127)
    if(!tiles.has(tile))tiles.set(tile,{far:new Batch(surfaces),near:new Batch(surfaces)})
    const {far,near}=tiles.get(tile)!
    buildBuilding(b,far,near)
  }
  for(const [id,{far,near}] of tiles){
    for(const batch of [far,near]){
      const mesh=batch.mesh()
      if(!mesh)continue
      mesh.name='Campus '+id+(batch===near?' details':'')
      if(batch===near)mesh.castShadow=false
      root.add(mesh)
      visible.push({mesh,box:mesh.geometry.boundingBox!,near:batch===near})
    }
  }
  tiles.clear()
  const detailDistance=[56,87,122,175], viewDistance=[371,469,557,655]
  function update(x:number,z:number,quality:number){
    const q=Math.min(3,Math.max(0,quality|0))
    for(const {mesh,box,near} of visible) {
      const dx=Math.max(0,box.min.x-x,x-box.max.x)
      const dz=Math.max(0,box.min.z-z,z-box.max.z)
      const d=dx*dx+dz*dz
      const cutoff=near?detailDistance[q]:viewDistance[q]
      mesh.visible=d<cutoff*cutoff
      mesh.castShadow=!near&&q>0&&d<240*240
    }
  }
  return {root,update}
}
