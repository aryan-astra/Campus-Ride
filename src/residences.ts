import * as T from 'three'
import { campus, hostelWells, hostelLaneZ, randomSequence, type Point } from './data.ts'
import { Parts, paint } from './geometry.ts'
import { solid } from './motion.ts'

const brass='#d1a34b', iron='#362438', steel='#b5bdbc', dark='#515953', sandstone='#c8bb9d', trim='#ede3ce'
const tube=new T.CylinderGeometry(1,1,1,8)
const up=new T.Vector3(0,1,0)
type Local=[number,number,number]

/** Coordinates are along the frontage, up, and out from the wall. */
class Front {
  readonly p:Parts
  readonly x:number
  readonly z:number
  readonly yaw:number
  private cos:number
  private sin:number
  constructor(p:Parts,x:number,z:number,yaw=0) {
    this.p=p; this.x=x; this.z=z; this.yaw=yaw
    this.cos=Math.cos(yaw); this.sin=Math.sin(yaw)
  }
  pt(u:number,y:number,d:number) {
    return new T.Vector3(this.x+u*this.cos+d*this.sin,y,this.z-u*this.sin+d*this.cos)
  }
  box(color:string,u:number,y:number,d:number,w:number,h:number,depth:number,tilt=0) {
    const v=this.pt(u,y,d)
    this.p.box(color,v.x,y,v.z,w,h,depth,this.yaw,tilt)
  }
  tube(color:string,a:Local,b:Local,r=.024) {
    const start=this.pt(...a),axis=this.pt(...b).sub(start)
    const center=start.addScaledVector(axis,.5),scale=new T.Vector3(r,axis.length(),r)
    this.p.addMatrix(tube,color,new T.Matrix4().compose(center,new T.Quaternion().setFromUnitVectors(up,axis.normalize()),scale))
  }
  post(color:string,u:number,d:number,a:number,b:number,r=.024) {
    this.tube(color,[u,a,d],[u,b,d],r)
  }
  obstacle(u:number,d:number,r:number) {
    const v=this.pt(u,0,d)
    solid(v.x,v.z,r)
  }
  sign(tex:T.Texture,u:number,y:number,d:number,w:number,h:number,transparent=false) {
    const v=this.pt(u,y,d)
    this.p.panel(tex,v.x,y,v.z,w,h,this.yaw,transparent)
  }
}

function plate(title:string,bg='#15597c',sub='') {
  return paint(512,160,c=>{
    c.fillStyle=bg;c.fillRect(0,0,512,160)
    c.strokeStyle='#f4efe3';c.lineWidth=4;c.strokeRect(7,7,498,146)
    c.fillStyle='#faf6ed';c.font='bold 77px sans-serif';c.textAlign='center'
    c.fillText(title,256,sub?82:106,467)
    if(sub){
      c.font='bold 34px sans-serif';c.fillText(sub,256,130,445)
    }
  })
}

// Interlocking blocks and bands of red brick in tour scenes 269, 277 and 279.
function pavers(bands=false){
  const rand=randomSequence(94323)
  const map=paint(1024,1024,c=>{
    c.fillStyle='#70695c';c.fillRect(0,0,1024,1024)
    for(let j=-1;j<32;j++)for(let i=-1;i<16;i++){
      const red=bands?(j>=1&&j<4):(j>=1&&j<4)||i===4
      c.save();c.translate(64*i,32*j)
      c.beginPath()
      for(const [x,y] of [[1,1],[15,1],[15,7],[49,7],[49,1],[63,1],[63,31],[49,31],[49,37],[15,37],[15,31],[1,31]])c.lineTo(x,y)
      c.closePath();c.fillStyle=red?'#b67659':bands?'#c5c5bc':'#c5b899';c.fill()
      c.globalAlpha=rand()*.15;c.fillStyle=rand()<.5?'#271710':'#ffffff';c.fill()
      c.globalAlpha=.42;c.strokeStyle='#e7dac1';c.lineWidth=1.5;c.stroke()
      c.restore()
    }
    const image=c.getImageData(0,0,1024,1024)
    for(let i=0;i<image.data.length;i+=4) {
      const v=(rand()+rand()-1)*40
      for(let j=0;j<3;j++)image.data[i+j]+=v
    }
    c.putImageData(image,0,0)
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  return new T.MeshLambertMaterial({map})
}

function pave(f:Front,m:T.Material,w:number,depth:number,offset=0) {
  const geo=new T.PlaneGeometry(w,depth).rotateX(-Math.PI/2)
  const uv=geo.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/5.12+.21,uv.getY(i)*depth/5.12)
  const mesh=new T.Mesh(geo,m)
  mesh.position.copy(f.pt(0,.008,offset+depth*.5))
  mesh.rotation.y=f.yaw;mesh.receiveShadow=true
  f.p.root.add(mesh)
}

function rails(f:Front,u:number,d:number,start:number,end:number,run:number,color=steel) {
  const n=Math.ceil(run/1.22)
  for(let i=0;i<=n;i++){
    const v=d+run*i/n,y=start+(end-start)*i/n
    f.post(color,u,v,y-.05,y+.9,.031)
    f.post(dark,u,v,y-.04,y+.05,.058)
    if(i<n)for(let j=0;j<3;j++)f.obstacle(u,v+j*run/(n*3),.048)
    else f.obstacle(u,v,.048)
  }
  for(const y of [.26,.53,.91]) {
    f.tube(color,[u,y+start,d],[u,y+end,d+run],y>.8?.038:.018)
  }
  f.tube(color,[u,.91+end,d+run],[u,.91+end,d+run+.16],.038)
  f.post(color,u,d+run+.16,.8+end,.92+end,.038)
}

function pier(f:Front,u:number) {
  f.box(sandstone,u,1.55,0,.91,3.24,.9)
  for(let j=0;j<7;j++){
    f.box(['#c1b396','#bab39e','#d7c8ae'][j%3],u,j*.382+.56,0,.95,.374,.94)
  }
  for(const s of [-1,1]) {
    f.box('#ad9d81',u,1.61,.48*s,.59,2.66,.057)
    f.box('#d9ccb5',u,1.61,.532*s,.4,2.36,.072)
  }
  for(const [y,w,h] of [[.17,1,.45],[3.04,1.04,.2],[3.22,1.16,.16],[3.32,1.23,.07]]) {
    f.box(trim,u,y,0,w,h,w)
  }
  const v=f.pt(u,0,0)
  f.post(dark,u,0,3.32,3.47,.17)
  f.p.ball('#fff9e2',v.x,3.64,v.z,.285,.245,.285)
  f.obstacle(u,0,.59)
}

// Both leaves are modelled already swung open, including the bowed ironwork,
// brass spear tips and round gate numbers seen from the road in panorama 274.
function gateLeaf(p:Parts,x:number,s:number,badge:T.Texture){
  const f=new Front(p,x,26,-Math.PI/2-s*.069)
  const w=3.87
  f.box(iron,w/2,.34,0,w,.51,.084)
  const top=(u:number)=>2.84-.28*Math.sin(u/w*Math.PI)
  for(let i=0;i<=20;i++){
    const u=w*i/20,y=top(u)
    f.post(iron,u,0,.48,y+.04,i%10?.021:.053)
    if(i>0)f.tube(iron,[u-w/20,top(u-w/20),0],[u,y,0],.041)
    const q=f.pt(u,0,0)
    p.cyl(brass,q.x,y+.107,q.z,.047,.162,.01,6)
    for(const h of [.619,1.39,2.25])p.ball(brass,q.x,h,q.z,.039,.071,.039)
    if(i%2===0)f.obstacle(u,0,.085)
    if(i===20)continue
    const m=u+w/40
    for(const t of [-1,1]) {
      f.tube(iron,[u,1.39,0],[m,1.39+t*.115,0],.014)
      f.tube(iron,[u+w/20,1.39,0],[m,1.39+t*.115,0],.014)
    }
  }
  for(const h of [.57,1.39,2.26])f.box(iron,w/2,h,0,w,.066,.115)
  for(let i=0;i<9;i++)f.box('#433144',.215+i*.43,.33,0,.39,.395,.092)
  const g=s===1?f:new Front(p,f.pt(w,0,0).x,f.pt(w,0,0).z,f.yaw+Math.PI)
  g.sign(badge,w*.5,1.85,.094,.77,.77,true)
  g.sign(plate('S1   •   HOSTELS'),w*.5,1.362,.092,.9,.225)
  g.sign(plate('NOTICE',s>0?'#236e6c':'#9f2937','ID CARDS'),.78,1.66,.071,1.01,.45)
}

function booth(f:Front){
  f.box('#cab386',0,1.54,0,3.26,3.12,2.85)
  f.box(trim,0,.35,0,3.37,.8,2.97)
  f.box(trim,0,3.07,0,3.78,.21,3.3)
  // Course by course, a shallow hipped tile roof.
  for(let i=0;i<12;i++){
    f.box(i%2?'#d6ae62':'#d3a855',0,3.21+i*.063,0,3.86-i*.276,.086,3.42-i*.276)
  }
  f.box('#554634',0,1.75,1.44,2.13,1.34,.081)
  f.box('#354752',0,1.75,1.49,1.99,1.22,.04)
  for(let j=-7;j<=7;j++)f.post(steel,j*.133,1.53,1.14,2.35,.012)
  for(const y of [1.37,1.95])f.box(steel,0,y,1.53,2.08,.027,.027)
  f.box(trim,0,1.071,1.64,2.34,.087,.43)
  f.sign(plate('SECURITY'),0,2.694,1.445,1.17,.328)
  for(const a of [-1,1]){
    f.box('#614b37',a*1.644,1.81,0,.06,1.41,1.65)
    f.box('#536672',a*1.69,1.81,0,.045,1.25,1.49)
    for(let j=-5;j<=5;j++)f.post(steel,a*1.737,j*.131,1.19,2.44,.012)
  }
  for(const a of [-.81,.81])for(const b of [-.67,.67])f.obstacle(a,b,.95)
}

function entrance(p:Parts,m:T.Material){
  const x=-81.32
  const front=new Front(p,x,26,Math.PI)
  const badge=paint(256,256,c=>{
    c.fillStyle='#1179ae';c.beginPath();c.arc(128,128,123,0,7);c.fill()
    c.strokeStyle='#c9b771';c.lineWidth=6;c.stroke()
    c.fillStyle='#edfaff';c.font='bold 117px sans-serif';c.textAlign='center';c.fillText('S1',128,171,206)
  })
  pave(front,m,20.64,11.72,-6.88)
  for(const s of [-1,1]){
    pier(front,s*4.64)
    gateLeaf(p,x+s*4.193,s,badge)
  }
  pier(front,-7.52)
  bins(front,-8.42,.97)
  booth(new Front(p,-89.57,27.4,Math.PI))
  // A portable yellow mesh barrier sits off the carriageway beside the guard.
  const b=new Front(p,-87.98,23.83,Math.PI+.23)
  const yellow='#e3ab21'
  for(const s of [-1,1]){
    b.post(yellow,s,0,.06,1.52,.035)
    b.tube(yellow,[s,.065,-.38],[s,.065,.38],.043)
    b.tube(yellow,[s,.065,.38],[s,.96,0],.021)
    b.obstacle(s,0,.12)
  }
  for(let i=-7;i<8;i++)b.post(yellow,i*.128,0,.28,1.44,.014)
  for(const y of [.28,1.43])b.box(yellow,0,y,0,2.1,.055,.056)
  b.sign(plate('SRM INSTITUTE','#14547c','HOSTEL ROAD'),0,.966,.042,1.92,.51)
}

// The covered walk has thin braces under the rolled roof, a continuous
// seating ledge broken at each doorway and fluorescent strips below the ribs.
function canopy(f:Front,w:number,scale:number) {
  const n=Math.max(1,Math.round(w/3.84))|1
  for(let j=0;j<=n;j++){
    const u=(j/n-.5)*(w-.54)
    f.tube(dark,[u,2.91,1.99*scale],[u,3.42,1.03*scale],.018)
    f.tube(dark,[u,2.89,2.35*scale],[u,3.23,3.37*scale],.021)
    f.tube(dark,[u,2.53,3.97*scale-.08],[u,2.89,3.21*scale],.018)
    f.box(steel,u,3.415,1.18*scale,.044,.052,2.34*scale)
    if(j%2===1&&j<n) {
      f.box(dark,u,3.345,1.54*scale,1.35,.094,.18)
      f.box('#fffbe1',u,3.297,1.54*scale,1.28,.053,.118)
    }
  }
  for(const s of [-1,1]){
    const span=w*.235,u=s*w*.249
    f.box('#c7bb9a',u,.202,1.34,span,.466,.54)
    f.box('#71685f',u,.454,1.34,span+.055,.061,.57)
    for(let i=0;i<8;i++) {
      f.obstacle(u+span*((i+.5)/8-.5),1.25,.391)
    }
    const k=s*w*.173
    f.box('#6e6957',k,1.78,1.29,2.56,1.23,.101)
    f.box('#384345',k,1.78,1.35,2.46,1.12,.039)
    for(let j=0;j<5;j++){
      const a=k+(j-2)*.417
      f.box(j===3?'#f0e5b7':'#e4e5df',a,1.86,1.385,.345,.494,.009)
      for(let i=0;i<6;i++)f.box(i===0?'#9d513e':'#91928b',a,2.032-i*.062,1.392,.267-i*.012,.017,.006)
    }
    for(const a of [-1,1])f.post(dark,k+a*1.12,1.28,.39,1.28,.036)
  }
}

function gateReader(f:Front,u:number) {
  f.box(dark,u,.658,1.71,.23,1.13,.17)
  f.box(steel,u,.7,1.756,.214,1.09,.12)
  f.box('#222629',u,1.224,1.775,.246,.319,.183)
  f.box('#2a979b',u,1.256,1.873,.18,.151,.024)
  f.box('#61ba65',u,1.411,1.78,.199,.062,.157)
  f.obstacle(u,1.71,.132)
}

function bins(f:Front,u:number,d:number) {
  for(const s of [-1,1]){
    const color=s>0?'#107671':'#0a65aa',k=u+s*.331
    const v=f.pt(k,0,d)
    f.post(color,k,d,.127,.786,.269)
    f.post(color,k,d,.768,.876,.296)
    f.p.ball(color,v.x,.84,v.z,.276,.24,.276)
    f.box('#1f282b',k,.91,d+.247,.316,.098,.033)
    f.box(trim,k,.578,d+.266,.24,.128,.023)
    f.post(dark,u+s*.662,d,.015,.78,.024)
    f.obstacle(k,d,.276)
  }
  for(const y of [.142,.471])f.box(dark,u,y,d+.233,1.39,.058,.033)
}

function sannasi(f:Front) {
  // The ramp climbs along the facade to meet the top of the C Block stairs.
  const slope=Math.atan2(.4,5.05),run=Math.hypot(.4,5.05)
  f.box('#a95139',6.86,.17,3.08,run,.114,1.53,-slope)
  f.box('#be6447',3.66,.423,3.08,1.41,.041,1.52)
  for(const d of [2.36,3.8]) {
    f.box('#735950',6.86,.051,d,run,.243,.084,-slope)
    for(let j=0;j<=5;j++){
      const u=4.34+j*1.01,y=.42-j*.08
      f.post(brass,u,d,y-.05,y+.92,.031)
      f.obstacle(u,d,.058)
    }
    for(const y of [.27,.59,.92]){
      f.tube(brass,[4.34,y+.42,d],[9.39,y+.02,d],.03)
      f.tube(brass,[3.1,y+.42,d],[4.34,y+.42,d],.03)
    }
    f.post(brass,3.1,d,.42,1.34,.029)
  }
  rails(f,-3.98,2.38,.42,.025,1.12,brass)
  // Blue C Block placard at the end of the planted edge.
  f.post(brass,-6.36,4.38,.02,2.18,.055)
  f.box(dark,-6.36,1.97,4.38,2.19,.592,.064)
  f.sign(plate('C  BLOCK','#135885','SANNASI'),-6.36,1.97,4.418,2.14,.55)
  f.obstacle(-6.36,4.38,.072)
  bins(f,-7.663,4.38)
}

function hostel(p:Parts,m:T.Material,id:number,depth:number) {
  const b=campus.buildings.find(b=>b.id===id)!
  // Match the segment used by the architecture mesh, including the shallow
  // diagonal of Adhiyaman's two connected west walls.
  const a:Point=id===-279?b.points.at(-1)!:id===1443234347?[-69.32,158]:b.points[0]
  const c=id===1443234347?b.points[7]:id===-279?b.points[0]:id===1428764543?b.points[1]:b.points.at(-1)!
  const width=Math.hypot(c[0]-a[0],c[1]-a[1])
  const f=new Front(p,(a[0]+c[0])*.5,(a[1]+c[1])*.5,-Math.atan2(c[1]-a[1],c[0]-a[0]))
  if(id!==-279)pave(f,m,id===1428764543?24:width,depth)
  if(id===1447068325){sannasi(f);return}
  if(id===1428764543) {
    for(const s of [-1,1]){
      rails(f,s*4.84,1.21,.3,.024,.824)
      for(let j=0;j<3;j++){
        const u=s*(3.83+j*2.42)
        f.post(steel,u,7.22,0,.82,.08)
        f.post(dark,u,7.22,.69,.743,.086)
        f.obstacle(u,7.22,.08)
      }
    }
    return
  }
  const door=Math.min(width*.161,6.14)
  if(id===-279){
    bins(f,-6.24,4.05)
    for(const s of [-1,1]){
      f.box('#f1ede0',s*3.29,.154,4.72,.21,.309,5.66)
      rails(f,s*3.29,2.116,.31,.31,5.25)
      rails(f,s*2.97,1.39,.32,.091,.75)
      // Red apron meets the shared paving without an exposed soil strip.
      f.box('#b66f51',s*3.184,.061,4.75,.198,.091,5.45)
    }
    return
  }
  canopy(f,width,id===241765449?2.17/3.97:id===1216059333?3.21/3.97:1)
  for(const s of [-1,1]){
    rails(f,s*(door*.5+.166),1.483,.32,.03,.68)
    if(id===1443234346||id===1443234347)gateReader(f,s*2.185)
    if(id===1443234348||id===1443234346){
      const u=s*5.08
      f.post(dark,u,4.26,.015,.786,.068)
      for(let j=0;j<3;j++)f.post('#dfb13b',u,4.26,.169+j*.247,.28+j*.247,.072)
      f.obstacle(u,4.26,.075)
    }
  }
  if(id===1443234346||id===1443234347) {
    f.box('#2c6652',0,.023,2.575,3.42,.036,.93)
    for(const s of [-1,1])f.box('#7aaa73',s*1.58,.044,2.575,.073,.01,.88)
  }
}

function sideGate(p:Parts,m:T.Material){
  // The timber-panelled women's hostel entrance in panorama 060.
  const f=new Front(p,222,191,Math.PI)
  pave(f,m,11.63,34.8,-24.9)
  for(const s of [-1,1]){
    const u=s*3.72
    f.box(dark,u,1.265,0,3.73,2.53,.143)
    for(let j=0;j<15;j++){
      f.box(j%2?'#a16b49':'#9c6945',u+(j-7)*.239,1.265,0,.229,2.38,.164)
      if(j%2===0)f.obstacle(u+(j-7)*.239,0,.118)
    }
    f.box(trim,u,1.375,.099,.342,.493,.02)
    f.box('#568096',u,1.511,.117,.286,.051,.023)
    f.box('#c3c2b1',s*5.823,1.3,0,.53,2.64,.57)
    f.box(trim,s*5.823,2.693,0,.64,.139,.68)
    f.obstacle(s*5.823,0,.334)
  }
  booth(new Front(p,214.24,190.36,Math.PI))
  f.box('#268e7e',5.2,.417,1.73,1.847,.815,.83)
  f.box('#70b0a6',5.2,.823,1.73,1.929,.047,.88)
  f.obstacle(5.2,1.73,.63)
}

function westVerge(p:Parts) {
  // Low white edging opposite Paari and Adhiyaman, opening up for the
  // cycle stands. Height and breaks are estimated from scenes 266 and 272.
  const yaw=-Math.atan2(238.25-9.66,3.63)
  const f=new Front(p,-81.58,9.66,yaw)
  for(const [from,to] of [[34,79],[91,113],[117,142],[154,184],[192,224]]){
    const n=Math.ceil((to-from)/3)
    for(let i=0;i<n;i++){
      const u=from-9.66+(to-from)*(i+.5)/n,w=(to-from)/n
      f.box(i%3===0?'#cdcbb9':'#d6d4c3',u,.166,4.955,w-.012,.412,.235)
      f.box(trim,u,.401,4.955,w-.008,.066,.286)
      f.box('#938a71',u,.04,4.839,w-.012,.114,.043)
    }
  }
  // Low wheel loops bent from gold-painted tubing alongside Nelson Mandela.
  for(const start of [189,200]){
    for(const d of [4.08,4.67])f.box('#815c29',start+2.31,.059,d,4.82,.084,.072)
    for(let j=0;j<9;j++){
      const u=start+j*.572
      for(let k=0;k<5;k++){
        const arc=(i:number):Local=>[u,.051+.415*Math.sin(i*Math.PI/5),4.38+.31*Math.cos(i*Math.PI/5)]
        f.tube('#cc8d2b',arc(k),arc(k+1),.021)
      }
      f.obstacle(u,4.38,.205)
    }
  }
}

declare const __HOSTEL_SHOP__:string

// The kiosk on the lane, seen looking between the two white wings
// in scene 270. Reduce the shop's depth to keep the rear passage clear.
function snackShop(p:Parts){
  const f=new Front(p,48,253,Math.PI)
  const rand=randomSequence(2700)
  f.box('#81755f',0,.074,-2.03,7.64,.14,4.14)
  f.box('#433531',0,1.44,-3.96,7.61,2.78,.16)
  f.box('#bec1ad',0,2.858,-1.94,7.78,.136,4.67)
  f.box('#11678c',0,2.873,.47,7.8,.096,.15)
  for(let j=-30;j<=30;j++)f.box(j%2?'#3388a8':'#297491',j*.129,2.917,-1.94,.072,.072,4.89)
  for(const s of [-1,1]){
    const x=s*2.59,shutter=s===1?'#4e372b':'#116589'
    f.box(s===1?'#e3dec8':'#b7881f',x,1.415,-2,2.46,2.83,4)
    f.box(s===1?'#2687a4':'#bde0de',x,.522,.023,1.57,.77,.05)
    f.box('#33302d',x,1.72,.04,1.6,1.55,.088)
    for(let j=0;j<28;j++)f.box(shutter,x,1.02+j*.052,.088,1.51,.047,.06)
    f.box('#342b22',x,2.52,.103,1.67,.12,.18)
    f.box('#b7aea0',x,.936,.135,1.72,.051,.29)
    f.tube('#522a1f',[s*1.02,2.76,-.14],[s*1.02,3.51,-.14],.038)
  }
  f.box('#b91c34',0,3.25,-.11,2.21,.62,.086)
  f.box('#942824',0,2.476,.036,2.72,.625,.114)
  f.box('#2d2621',0,.444,-1.72,2.71,.7,1.1)
  f.box('#857464',0,.815,-1.72,2.73,.053,1.17)
  f.box('#e5c896',0,1.641,-3.51,2.65,1.97,.032)
  const packs=['#932024','#345a75','#db9f27','#396842','#c24f1d','#bdb291']
  for(let shelf=0;shelf<4;shelf++){
    f.box('#6e4936',0,.84+.425*shelf,-3.28,2.69,.041,.53)
    for(let j=-8;j<=8;j++){
      const h=.172+rand()*.178
      f.box(packs[Math.floor(rand()*packs.length)],j*.15,.864+.425*shelf+h*.5,-3.14,.135,h,.17)
    }
  }
  for(let i=0;i<5;i++)for(let j=0;j<8;j++) {
    f.box(packs[(i+j*2)%packs.length],.43+i*.17,1+j*.154,-.19,.145,.15,.058,.062*(i-2))
  }
  if(typeof __HOSTEL_SHOP__==='string'&&__HOSTEL_SHOP__){
    // Draw just the boards and menu panels onto this one texture. The
    // person in front of the original shop is outside all five crops.
    const sheet=new T.TextureLoader().load(__HOSTEL_SHOP__)
    sheet.colorSpace=T.SRGBColorSpace
    sheet.anisotropy=4
    const board=(x:number,y:number,z:number,w:number,h:number,u:number,v:number,du:number,dv:number)=>{
      const point=f.pt(x,y,z), mesh=p.panel(sheet,point.x,y,point.z,w,h,Math.PI)
      const uv=mesh.geometry.attributes.uv
      for(let i=0;i<uv.count;i++)uv.setXY(i,u+.004+uv.getX(i)*(du-.008),1-v-dv+.004+uv.getY(i)*(dv-.008))
    }
    board(0,3.25,-.059,2.2,.6,0,0,1,.25)
    board(0,2.476,.106,2.704,.606,0,.25,1,.25)
    board(-2.59,.522,.063,1.562,.762,0,.5,2/3,.5)
    for(const i of [0,1])board(-3.56+i*1.94,1.59,.111,.341,1.23,(4+i)/6,.5,1/6,.5)
  }else{
    f.sign(plate('PRINCESS','#ae1b29','COLLECTIONS'),0,3.25,-.059,2.2,.6)
  }
}

// The same strip of interlocking pavers runs past all four entrances
// in scenes 268, 283, 271, 270, 273 and 279. It continues between the
// buildings. Only the mapped service road takes vehicles.
function hostelLane(p:Parts) {
  const m=pavers(true)
  const run=(lo:number,hi:number,north:number,south:number)=>{
    const f=new Front(p,(lo+hi)*.5,north)
    pave(f,m,hi-lo,south-north)
  }
  run(-14,120.83,230.14,255)
  for(const [from,to] of [[11,18],[44,52],[78,91]])run(from,to,255,326)
  const rand=randomSequence(270)
  for(const x of hostelWells){
    const z=hostelLaneZ
    p.box('#594938',x,.143,z,1.612,.284,1.612)
    for(const s of [-1,1]){
      for(const [y,h,w,c] of [[.183,.352,.168,'#d6d4ca'],[.371,.052,.199,'#f0efe6']] as const){
        p.box(c,x+s*.868,y,z,w,h,1.744+w)
        p.box(c,x,y,z+s*.868,1.736-w,h,w)
      }
      p.box('#b4b6b2',x+s*.952,.089,z,.012,.162,1.86)
    }
    // Dry leaves caught in the sheltered edges of the planters.
    for(let j=0;j<15;j++){
      const a=rand()*Math.PI*2,r=1.04+rand()*.9
      p.box(j%3?'#9f8852':'#674f30',x+Math.cos(a)*r,.014,z+Math.sin(a)*r,.095,.006,.041,a)
    }
    solid(x,z,1.09)
  }
  // Gate wall at the eastern end shown behind the bins in the back
  // face of 279. Leave the approach behind the gym clear.
  const end=new Front(p,120.52,249,-Math.PI/2)
  end.box('#c0bdb0',0,1.08,0,12.04,2.16,.21)
  end.box('#e6e5de',0,2.174,0,12.15,.107,.34)
  for(let i=-6;i<=6;i+=3){
    end.box('#d7d7d1',i,1.107,.071,.38,2.217,.355)
    end.box('#e6e5de',i,2.242,.071,.468,.115,.438)
  }
  for(let i=0;i<=30;i++)end.obstacle(-6+i*.4,0,.19)
}

export function createResidences():T.Group{
  const p=new Parts(84),m=pavers()
  p.root.name='Residence gates and approaches'
  entrance(p,m)
  sideGate(p,m)
  westVerge(p)
  hostelLane(p)
  snackShop(p)
  for(const [id,depth] of [
    [1216059333,4.4],[241765449,2.09],[1443234346,11.95],
    [1443234347,6.75],[1443234348,8.53],[1443234349,7.1],
    [1447068325,10.63],[-279,12.65],[1428764543,11.16],
  ])hostel(p,m,id,depth)
  return p.finish()
}
