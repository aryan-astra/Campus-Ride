import * as T from 'three'
import {createComputing} from './computing.ts'
import {createTheatre} from './theatre.ts'
import {paint,Parts} from './geometry.ts'
import {randomSequence,type Point} from './data.ts'

const wing=8.4,back=-8.7,front=10,width=16.7,half=Math.PI/2
const ivory='#f5f0e9',stone='#c7aca1',gold='#f6b91c',bronze='#975e39',dark='#33272a'
const steel='#abacad',blue='#163766',oak='#a66239',ink='#28272a'
const exitX=2.73

// The lobby in panorama 010 has polished stone bands turning through the
// room. Paint in floor metres, with the north edge of the map at the top.
function marble(){
  const rand=randomSequence(7923)
  return paint(2048,1152,c=>{
    c.scale(2048/(2*width),1152/(front-back))
    c.translate(width,-back)
    c.fillStyle='#dcbfa9';c.fillRect(-17,-9,34,20)
    for(let j=-9;j<10;j++)for(let i=-17;i<17;i++){
      c.fillStyle=rand()>.5?'#854c3510':'#fffad412'
      c.fillRect(i,j,1,1)
      c.strokeStyle='#84594252';c.lineWidth=.008;c.strokeRect(i,j,1,1)
    }
    const band=(color:string,w:number,points:Point[])=>{
      c.beginPath()
      for(const [x,z] of points)c.lineTo(x,z)
      c.strokeStyle=color;c.lineWidth=w;c.stroke()
    }
    for(const s of [-1,1]){
      c.save();c.scale(s,1)
      band('#884737',.64,[[0,4.6],[4.6,0],[0,-4.6]])
      band('#243841',.46,[[0,5.81],[5.81,0],[0,-5.81]])
      band('#8d503f',.51,[[0,7.2],[5.24,7.2],[5.24,10]])
      band('#733b33',.42,[[6.1,10],[6.1,4.1],[15.2,4.1],[15.2,-7.2],[7,-7.2],[7,-8.7]])
      band('#263639',.25,[[8.4,4.1],[8.4,1.91],[6.52,0],[8.4,-1.91],[8.4,-7.2]])
      band('#693932',.17,[[9.7,4.1],[9.7,1.91],[11.59,0],[9.7,-1.91],[9.7,-7.2]])
      for(const x of [5.3,12.5])for(const z of [-3.8,4.1]){
        const g=c.createRadialGradient(x,z,.14,x,z,1.62)
        g.addColorStop(0,'#341c12bf');g.addColorStop(1,'#341c1200')
        c.fillStyle=g;c.fillRect(x-1.7,z-1.7,3.4,3.4)
      }
      c.restore()
    }
    // Broad specular streaks beneath the curtain wall.
    for(let j=-2;j<=2;j++){
      const x=j*2.54
      const sheen=c.createLinearGradient(x,.6,x,9.6)
      sheen.addColorStop(0,'#bddfff00');sheen.addColorStop(1,'#e7f7ff99')
      c.fillStyle=sheen;c.fillRect(x-1.22,.6,2.44,9)
    }
    const data=c.getImageData(0,0,2048,1152)
    for(let i=0;i<data.data.length;i+=4){
      const d=(rand()+rand()-1)*23
      for(let j=0;j<3;j++)data.data[i+j]+=d
    }
    c.putImageData(data,0,0)
  })
}

function darkTiles(){
  return paint(1024,1024,c=>{
    const g=c.createLinearGradient(0,0,1024,0)
    for(const [x,t] of [[0,'#1e1f2b'],[.22,'#232c43'],[.32,'#587695'],[.42,'#222c40'],[.58,'#354762'],[.7,'#202030'],[1,'#19222f']] as const)g.addColorStop(x,t)
    c.fillStyle=g;c.fillRect(0,0,1024,1024)
    const rand=randomSequence(996)
    for(let i=0;i<16;i++)for(let j=0;j<16;j++){
      c.fillStyle=rand()<.6?'#14203635':'#9ab9dd0b'
      c.fillRect(i*64,j*64,64,64)
      c.strokeStyle='#bcd0dc42';c.lineWidth=1.4;c.strokeRect(i*64,j*64,64,64)
    }
    c.textAlign='center';c.fillStyle='#f0fafa';c.shadowColor='#11182c';c.shadowBlur=9;c.shadowOffsetY=9
    c.font='bold 95px Georgia,serif';c.fillText('SRM',512,363)
    c.font='italic bold 121px Georgia,serif';c.fillText('Tech Park',512,502)
  })
}

function placard(label:string,color=blue){
  return paint(768,128,c=>{
    c.fillStyle=color;c.fillRect(0,0,768,128)
    c.lineWidth=3;c.strokeStyle='#d2e5fb';c.strokeRect(5,5,758,118)
    c.fillStyle='white';c.font='bold 68px sans-serif';c.textAlign='center';c.textBaseline='middle'
    c.fillText(label,384,68,690)
  })
}

function courtyard(){
  return paint(1280,512,c=>{
    const rand=randomSequence(92)
    const sky=c.createLinearGradient(0,0,0,512)
    sky.addColorStop(0,'#a4d2f4');sky.addColorStop(.75,'#ffffff')
    c.fillStyle=sky;c.fillRect(0,0,1280,512)
    c.fillStyle='#dbd4c6';c.fillRect(0,360,1280,152)
    c.fillStyle='#ece8df';c.fillRect(0,375,1280,16)
    // Distant paving and tree line outside the entry glass.
    c.fillStyle='#b2b0a8';c.fillRect(0,364,1280,19)
    c.fillStyle='#e1e3dc';c.fillRect(0,378,1280,8)
    for(let i=-4;i<5;i++){
      c.beginPath();c.moveTo(640+65*i,386);c.lineTo(640+140*i,512)
      c.strokeStyle='#a8a6a2';c.lineWidth=1.2;c.stroke()
    }
    for(let i=0;i<240;i++){
      const x=rand()*1280,y=303+rand()*34
      c.fillStyle='#606c50';c.fillRect(x,y,4,362-y)
      for(let j=0;j<22;j++){
        c.beginPath();c.arc(x+72*rand()-36,y+56*rand()-28,4+rand()*11,0,Math.PI*2)
        c.fillStyle=['#95b670','#688957','#bdcf7a','#53664c'][j%4];c.fill()
      }
    }
    c.fillStyle='#afb1a2';c.fillRect(570,348,140,18)
    c.fillStyle='#77766b';c.fillRect(606,316,68,32)
    c.fillStyle='#4b5457';c.fillRect(600,311,80,7)
    c.fillStyle='#303f44';c.fillRect(631,260,18,51)
    c.beginPath();c.ellipse(640,254,8,11,0,0,Math.PI*2);c.fill()
    c.fillStyle='#eff6ef3b';c.fillRect(0,0,1280,512)
  })
}

type Rectangle=[number,number,number,number]
function buildFoyer(){
  const parts=new Parts(),box=parts.box.bind(parts)
  const blocks:Rectangle[]=[]
  const block=(x:number,z:number,w:number,d:number)=>blocks.push([x-w/2-.23,z-d/2-.23,x+w/2+.23,z+d/2+.23])
  const floor=parts.panel(marble(),0,0,(front+back)*.5,2*width,front-back)
  floor.rotation.x=-half
  box(ivory,0,7.46,.65,33.7,.25,18.87)
  const exterior=parts.panel(courtyard(),0,3.69,10.14,22,7.5,Math.PI)
  exterior.material.emissive.set('#acb9c5');exterior.material.emissiveMap=exterior.material.map
  const rearPanel=parts.panel(darkTiles(),0,3.67,-7.32,6.34,7.34)
  for(let s=-1;s<=1;s+=2)box(dark,s*3.14,3.65,-8.04,.16,7.3,1.44)
  // Cylindrical tile wall behind the benches, convex toward the entry.
  const wall=new T.PlaneGeometry(6.4,7.34,32,1)
  const coords=wall.attributes.position
  for(let i=0;i<coords.count;i++)coords.setZ(i,-.073*coords.getX(i)**2)
  wall.computeVertexNormals()
  rearPanel.geometry.dispose()
  rearPanel.geometry=wall
  block(0,-7.94,6.35,1.54)
  const signs=[placard('COMPUTING LAB'),placard('LECTURE HALL')]
  const exit=placard('EXIT','#106047')
  const srmlogo=paint(128,128,c=>{
    c.fillStyle='#ddaa51';c.beginPath();c.arc(64,64,63,0,Math.PI*2);c.fill()
    c.fillStyle=blue;c.beginPath();c.arc(64,64,57,0,Math.PI*2);c.fill()
    c.fillStyle='white';c.font='bold 38px serif';c.fillText('SRM',18,75)
  })
  const pane=paint(256,256,c=>{
    const grad=c.createLinearGradient(0,0,128,256)
    grad.addColorStop(0,'#698788');grad.addColorStop(.52,'#b3cbc4');grad.addColorStop(1,'#698e90')
    c.fillStyle=grad;c.fillRect(0,0,256,256)
    for(let i=0;i<4;i++){
      c.fillStyle='#cee0df35';c.fillRect(7+64*i,0,39,256)
    }
    c.fillStyle='#f4ffea';c.fillRect(74,60,29,6);c.fillRect(168,60,29,6)
  })
  // Overhead diamond coffers echo the stone pattern below.
  for(let j=0;j<3;j++)for(let i=0;i<4;i++){
    const angle=(i+.5)*half
    box(j===1?stone:ivory,(2.05+.217*j)*Math.sin(angle),7.27-j*.06,-.22+(2.05+.217*j)*Math.cos(angle),
      4.19+.436*j,.13,.22,angle)
  }
  for(const x of [-13,-9,-5,-2,2,5,9,13])for(const z of [-6.8,-2,2,6.8]){
    box(steel,x,7.313,z,.52,.06,.52)
    box('#fffffb',x,7.27,z,.45,.036,.45)
  }
  box(ivory,0,5.45,5.24,10.63,.74,.62)
  for(const s of [-1,1]){
    // South glazing is divided into two entrance leaves and sidelights.
    box(ivory,s*13.86,3.62,10.03,5.86,7.4,.22)
    box(ivory,s*16.8,3.62,.65,.22,7.4,18.9)
    for(const x of [1.69,3.77,6.22,8.6,10.87]){
      box(steel,s*x,3.68,9.98,.071,7.36,.082)
      if(x<4)box(ink,s*x,1.55,9.93,.061,3.1,.065)
    }
    box(steel,s*5.49,3.16,9.96,10.98,.102,.124)
    box(steel,s*5.49,5.48,9.96,10.98,.102,.124)
    box(steel,s*exitX,1.51,9.98,.053,3.01,.064)
    for(const offset of [-.15,.15])box(steel,s*exitX+offset,1.31,9.87,.04,.72,.064)
    parts.panel(exit,s*exitX,3.37,9.84,1.36,.26,Math.PI)
    for(const x of [1.05,4.83,7.39,9.73])parts.panel(srmlogo,x*s,1.52,9.85,.32,.32,Math.PI,true)
    box(gold,s*5.3,3.65,8.28,1.24,7.31,1.42)
    box('#ffcb34',s*5.3,1.15,8.28,1.42,2.3,1.6)
    block(s*5.3,8.28,1.42,1.6)
    box(gold,s*7.67,6.16,8.28,6.36,.64,1.41)
    for(const x of [5.3,12.5])for(const z of [-3.8,4.1]){
      box(ivory,s*x,3.65,z,1.03,7.32,1.03)
      box(stone,s*x,.65,z,1.14,1.3,1.14)
      box('#8b5545',s*x,1.27,z,1.16,.109,1.16)
      for(const sign of [-1,1]){
        box('#935848',s*x,.639,z+sign*.576,.931,.965,.022)
        box('#935848',s*x+sign*.576,.639,z,.022,.965,.931)
      }
      block(s*x,z,1.16,1.16)
    }
    // Open gallery with glazed rail, framed inner windows and return air grilles.
    box(ivory,s*9.89,3.78,-6.38,13.6,.62,4.4)
    box(stone,s*9.89,4.103,-4.17,13.65,.08,.058)
    box(ivory,s*14.81,3.78,-.12,3.83,.62,8.5)
    for(let i=0;i<6;i++){
      const x=s*(4.32+2.25*i)
      parts.panel(pane,x,5.36,-8.58,2.18,2.26)
      box(steel,x+s*1.1,5.39,-8.56,.073,2.53,.11)
      box(steel,x,4.62,-4.2,2.26,.986,.066)
      box('#94b6b0',x,4.64,-4.16,2.19,.901,.06)
      box(bronze,x,5.17,-4.19,2.31,.086,.097)
      for(let j=-7;j<=7;j++)box('#b4b5af',x+j*.081,3.77,-4.157,.038,.215,.056)
    }
    for(let j=0;j<4;j++){
      parts.panel(pane,s*16.63,5.44,-3.1+j*2.82,2.72,2.41,-s*half)
      box(steel,s*12.94,4.68,-3.1+j*2.1,.074,1.12,2.09)
      box('#96b4ae',s*12.903,4.65,-3.1+j*2.1,.053,.97,2.01)
      box(bronze,s*12.94,5.26,-3.1+j*2.1,.127,.08,2.13)
    }
    // Finish the common wall on the lobby side of both wing walls (18 cm).
    const center=wing*s
    box(ivory,s*(wing-1.05)/2,3.66,back+.11,wing-1.05,7.33,.18)
    box(ivory,s*(width+wing+1.05)/2,3.66,back+.11,width-wing-1.05,7.33,.18)
    box(ivory,center,4.96,back+.11,2.1,4.72,.18)
    for(const offset of [-1.04,1.04]){
      box('#543930',center+offset,1.31,back+.14,.13,2.62,.25)
      box(steel,center+offset,1.18,back+.272,.038,.43,.039)
    }
    box(dark,center,2.59,back+.148,2.21,.12,.27)
    parts.panel(signs[s<0?0:1],center,2.998,back+.227,3.12,.52)
    for(const j of [4.93,12.5]){
      box(steel,s*j,1.9,back+.229,3.07,1.45,.126)
      parts.panel(pane,s*j,1.88,back+.305,2.94,1.35)
      box(ink,s*j,1.04,back+.381,3.3,.102,.415)
      box(ivory,s*j,.5,back+.279,3.11,1,.25)
      block(s*j,back+.356,3.3,.36)
    }
    for(const z of [-3,2.14,5.67]){
      box(dark,s*16.62,1.313,z,.176,2.633,1.942)
      for(const k of [-1,1]){
        box('#573f3b',s*16.5,1.28,z+.448*k,.07,2.51,.871)
        box('#263a41',s*16.448,1.62,z+.46*k,.058,1.22,.584)
        box(steel,s*16.39,1.15,z+.12*k,.052,.424,.05)
      }
    }
  }
  // Linked slat benches in front of the black wall.
  for(let j=-2;j<=2;j++){
    const x=j*1.71
    for(let i=0;i<4;i++){
      box(oak,x,.427,-6.02-i*.121,1.628,.063,.108)
      box(oak,x,.603+i*.117,-6.498,1.628,.101,.052,.0,0,-.125)
    }
    for(const sign of [-1,1]){
      box(ink,x+.644*sign,.25,-6.21,.067,.492,.454)
      box(ink,x+.644*sign,.692,-6.537,.067,.632,.066)
      box(steel,x+.775*sign,.586,-6.14,.038,.037,.47)
      box(steel,x+.775*sign,.53,-5.949,.038,.234,.04)
    }
  }
  block(0,-6.228,8.46,.74)
  // Security desk, small display and a bank of brass turnstiles.
  box(oak,-8.51,.5,5.328,2.69,1,1.14)
  box('#e7d3aa',-8.51,1.04,5.328,2.82,.095,1.26)
  box(ink,-8.39,1.46,5.31,.72,.399,.067)
  box(steel,-8.39,1.24,5.31,.155,.269,.133)
  box(dark,-8.42,1.11,5.022,.621,.044,.214)
  block(-8.51,5.328,2.82,1.26)
  for(let j=0;j<4;j++){
    const x=7.29+j*1.51
    box('#ac7435',x,.544,5.42,.41,1.088,1.63)
    box('#e0bd74',x,1.09,5.42,.44,.069,1.724)
    box(ink,x,1.125,5.87,.239,.044,.39)
    box('#49b3a2',x,1.153,5.87,.182,.024,.189)
    if(j<3)box('#b5d0c6',x+.737,.628,5.37,1.18,.89,.055)
  }
  block(9.555,5.42,5,1.72)
  return {root:parts.finish(false),blocks}
}

// Build a compact distance field once per shared lobby. Both front doors
// are valid exits. Follow a visible stretch of the path so the arrow can
// lead around the benches, workstation rows and stage rails.
function exitRoutes(canMove:(x:number,z:number)=>boolean){
  const scale=5,cols=171,rows=211,total=cols*rows
  const cost=new Int16Array(total),next=new Int32Array(total)
  const x=(i:number)=>(i%cols-85)/scale,z=(i:number)=>9.6-Math.floor(i/cols)/scale
  const index=(a:number,b:number)=>Math.round((9.6-b)*scale)*cols+Math.round(a*scale)+85
  const queue=new Int32Array(total)
  let end=0
  for(const s of [-1,1]){
    const i=index(s*exitX,9.6)
    cost[i]=1;next[i]=i;queue[end++]=i
  }
  for(let n=0;n<end;n++){
    const i=queue[n]
    for(const j of [i+cols,i-1,i+1,i-cols]){
      if(j<0||j>=total||cost[j]!==0)continue
      if(!canMove(x(j),z(j))){cost[j]=-1;continue}
      next[j]=i;cost[j]=cost[i]+1;queue[end++]=j
    }
  }
  return (a:number,b:number,yaw:number)=>{
    const side=a<0?-1:1
    const dx=side*exitX-a,dz=front-.2-b
    const distance=Math.hypot(dx,dz)
    const direct={distance,angle:Math.atan2(dx,-dz)-yaw,door:a<0?2:3}
    if(distance<=1.8)return direct
    let i=index(a,Math.min(9.6,b))
    if(!(cost[i]>0)){
      // The nearest cell centre can fall just past an obstacle edge.
      const k=i
      for(const offset of [1,-1,cols,-cols,cols-1,cols+1,-cols+1,-cols-1]){
        if(cost[k+offset]>0){i=k+offset;break}
      }
      if(!(cost[i]>0))return direct
    }
    for(let n=0;n<18;n++){
      const j=next[i]
      if(j===i)break
      const u=x(j)-a,v=z(j)-b
      let visible=true
      for(let t=1;t<=16;t++){
        if(!canMove(a+u*t/16,b+v*t/16)){visible=false;break}
      }
      if(!visible)break
      i=j
    }
    return {distance:Math.max(distance,(cost[i]-1)/scale+Math.hypot(x(i)-a,z(i)-b)),
      angle:Math.atan2(x(i)-a,b-z(i))-yaw,door:direct.door}
  }
}

// Room identities 2 and 3 share the same atrium, furniture, collision map
// and room cache key. The rear doors open directly onto each centre aisle.
export function createTechLobby(){
  const scene=new T.Scene()
  scene.background=new T.Color('#c7deef')
  const foyer=buildFoyer()
  scene.add(foyer.root)
  scene.add(new T.HemisphereLight(0xfffdfa,0xe3d9cd,2.27))
  const sun=new T.DirectionalLight(0xfff7ef,1.03)
  sun.position.set(-3,6,4)
  scene.add(sun)
  const lab=createComputing(true),theatre=createTheatre(true)
  const upper=theatre.eyeHeight(0,11.23)-1.625
  function attach(room:T.Scene,x:number,y:number,z:number){
    const group=new T.Group()
    group.position.set(x,y,z)
    for(const child of room.children.slice())if(!(child instanceof T.Light))group.add(child)
    scene.add(group)
    return group
  }
  const left=attach(lab.scene,-wing,0,back-6)
  const right=attach(theatre.scene,wing,-upper,back-11.23)
  // Keep a fixed number of lights when the far wing is culled. Changing
  // the count triggers shader recompilation on the first doorway crossing.
  function light(group:T.Group,z:number,y:number,color:number,power:number){
    const fill=new T.PointLight(color,power,10)
    fill.position.copy(group.position).add(new T.Vector3(0,y,z))
    scene.add(fill)
  }
  light(left,0,2.8,0xe2f3ff,14)
  light(right,-8.4,4.45,0xffebcb,28)
  light(right,5.7,4.45,0xddefff,21)
  function canMove(x:number,z:number){
    if(z<back)return x<0?lab.canMove(x+wing,z-left.position.z):theatre.canMove(x-wing,z-right.position.z)
    if(z>front-.28||Math.abs(x)>width-.46)return false
    const u=Math.abs(Math.abs(x)-wing)
    if(z<back+.48&&u>.75)return false
    for(const [l,t,r,b] of foyer.blocks)if(x>l&&x<r&&z>t&&z<b)return false
    return true
  }
  const guide=exitRoutes(canMove)
  function eyeHeight(x:number,z:number){
    return z<back&&x>0?theatre.eyeHeight(x-wing,z-right.position.z)-upper:1.625
  }
  function update(dt:number,x:number,z:number){
    // A visitor in one wing cannot see through its wall into the other.
    // The foyer remains visible through both doorways.
    left.visible=z>=back-.2||x<0
    right.visible=z>=back-.2||x>0
    if(left.visible)lab.update(dt,x+wing,z-left.position.z)
  }
  function arrive(index:number){
    const side=index===2?-1:1
    const spawn:Point=[side*exitX,front-1.66]
    return {spawn,yaw:Math.atan2(side*(wing-exitX),spawn[1]-back+1.05)}
  }
  function zone(x:number,z:number){
    return z<back?(x<0?'Computing lab':'Lecture hall'):'Tech Park lobby'
  }
  return {scene,...arrive(2),canMove,update,eyeHeight,arrive,guide,zone}
}
