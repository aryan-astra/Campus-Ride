import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { paint, Parts } from './geometry.ts'
import { randomSequence } from './data.ts'

const pi=Math.PI,half=pi/2
type Rect=[number,number,number,number]
type Canvas=CanvasRenderingContext2D

/** UB lobby, a compressed admissions and library link, and the UB canteen.
 * Panorama references, dimensions and interpretation in docs/university.md.
 */
export function createUniversity(connected=false){
  const scene=new T.Scene(),p=new Parts(14)
  const box=p.box.bind(p),ball=p.ball.bind(p),cyl=p.cyl.bind(p)
  const ivory='#f7f2e4', marble='#e2dbce',white='#fffef9',ink='#1d2231',silver='#a5b0b9'
  const gold='#d1a554',oak='#ac672c',navy='#194486',red='#a8183a',orange='#ed6716'
  const random=randomSequence(217)
  scene.background=new T.Color(0xc9e4ee)
  scene.fog=new T.FogExp2(0xf8f5ed,.011)
  const sun=new T.DirectionalLight(0xfff5e6,.73)
  sun.position.set(-5,7,4)
  scene.add(sun,new T.HemisphereLight(0xfffdf6,0xded7ce,1.89))
  for(const [x,y,z,power] of [[0,4.5,3,27],[0,4.6,-4,24],[-8,4.8,1,20],[8,4.8,1,20],[-6,2.9,-9,13],[5,4.3,-10,27],[5,2.95,-20,12],[5,2.95,-26,14],[5,2.95,-32,16]]){
    const lamp=new T.PointLight(z< -15?0xfdf8e8:0xffefd1,power,y*2,2)
    lamp.position.set(x,y,z);scene.add(lamp)
  }
  const obstacles:Rect[]=[]
  function block(x:number,z:number,w:number,d:number){
    obstacles.push([x-w/2,z-d/2,x+w/2,z+d/2])
  }
  function solid(c:string,x:number,y:number,z:number,w:number,h:number,d:number){
    box(c,x,y,z,w,h,d);block(x,z,w,d)
  }
  const base=new T.MeshLambertMaterial(),lit=new T.MeshBasicMaterial()
  const glass=new T.MeshPhongMaterial({transparent:true,opacity:.22,color:0x85b2bc,shininess:72,depthWrite:false})
  const tabletop=new T.MeshPhongMaterial({transparent:true,opacity:.46,color:0x8faaa5,specular:0xb2dedc,shininess:23,depthWrite:false})
  const steel=new T.MeshPhongMaterial({color:0xa9b0ac,specular:0xc6c7be,shininess:16})
  const plane=new T.PlaneGeometry(),cube=new T.BoxGeometry(),disc=new T.CylinderGeometry(1,1,1,32)
  const cushion=new RoundedBoxGeometry(1,1,1,2,.109)
  const rod=new T.CylinderGeometry(1,1,1,9)
  const pose=new T.Object3D()
  const groups=new Map<T.Material,Map<T.BufferGeometry,[T.Matrix4,T.Color][]>>()
  function add(mat:T.Material,geo:T.BufferGeometry,c:string,x:number,y:number,z:number,w:number,h:number,d:number,ry=0,rx=0,rz=0){
    pose.position.set(x,y,z);pose.scale.set(w,h,d)
    pose.rotation.set(rx,ry,rz,'YXZ');pose.updateMatrix()
    if(!groups.has(mat))groups.set(mat,new Map())
    const batch=groups.get(mat)!
    if(!batch.has(geo))batch.set(geo,[])
    batch.get(geo)!.push([pose.matrix.clone(),new T.Color(c)])
  }
  function face(mat:T.Material,x:number,y:number,z:number,w:number,h:number,ry=0,rx=0,tint=white){
    add(mat,plane,tint,x,y,z,w,h,1,ry,rx)
  }
  function rail(x:number,y:number,z:number,u:number,v:number,q:number,r=.014){
    const dx=u-x,dy=v-y,dz=q-z
    add(steel,rod,white,(x+u)/2,(y+v)/2,(z+q)/2,r,Math.hypot(dx,dy,dz),r,Math.atan2(dx,dz),Math.atan2(Math.hypot(dx,dz),dy))
  }
  function panel(w:number,h:number,draw:(c:Canvas)=>void,luminous=false){
    const map=paint(w,h,draw)
    return luminous?new T.MeshBasicMaterial({map}):new T.MeshLambertMaterial({map})
  }
  function grain(c:Canvas,w:number,h:number,strength:number){
    const data=c.getImageData(0,0,w,h)
    for(let i=0;i<data.data.length;i+=4){
      const n=(random()-.5)*strength
      for(let k=0;k<3;k++)data.data[i+k]+=n
    }
    c.putImageData(data,0,0)
  }
  function text(c:Canvas,line:string,x:number,y:number,width:number,size:number,color=white){
    c.fillStyle=color;c.font='bold '+size+'px sans-serif';c.textAlign='center';c.textBaseline='middle'
    c.fillText(line,x,y,width)
  }
  const signs=new Map<string,T.Material>()
  function sign(line:string,x:number,y:number,z:number,w:number,h:number,ry=0,color=navy){
    const key=line+color
    if(!signs.has(key))signs.set(key,panel(768,128,c=>{
      c.fillStyle=color;c.fillRect(0,0,768,128);text(c,line,384,68,721,79)
    },true))
    face(signs.get(key)!,x,y,z,w,h,ry)
  }
  const fade=paint(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    g.addColorStop(0,'#fff');g.addColorStop(.56,'#ffffff77');g.addColorStop(1,'#ffffff00')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  })
  const shade=new T.MeshBasicMaterial({map:fade,color:0x281e15,transparent:true,opacity:.45,depthWrite:false})
  const gleam=new T.MeshBasicMaterial({map:fade,color:0xfffdfa,transparent:true,opacity:.55,depthWrite:false})
  function shadow(x:number,z:number,w:number,d:number){face(shade,x,.008,z,w,d,0,-half)}
  const wood=panel(256,512,c=>{
    c.fillStyle='#bd7a3b';c.fillRect(0,0,256,512)
    for(let i=0;i<2000;i++){
      c.strokeStyle=i%2?'#fff4da14':'#37181415';c.lineWidth=.3+random()*2
      const x=random()*256,y=random()*600-130
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+random()*3,y+90,x+1,y+180);c.stroke()
    }
    grain(c,256,512,12)
  })
  const lattice=panel(256,1024,c=>{
    c.fillStyle='#f9edc2';c.fillRect(0,0,256,1024)
    for(let j=0;j<41;j++)for(let i=0;i<6;i++){
      const x=i*51.2+(j%2)*25.6,y=j*25.6
      c.save();c.translate(x,y);c.rotate(pi/4)
      const g=c.createLinearGradient(-13,-13,14,15)
      g.addColorStop(0,'#94815b');g.addColorStop(.4,'#c8b583');g.addColorStop(1,'#efdfaa')
      c.fillStyle=g;c.fillRect(-14,-14,28,28)
      c.strokeStyle='#fff6d7';c.lineWidth=3;c.strokeRect(-16,-16,32,32)
      c.fillStyle='#87724444';c.fillRect(-5,-5,10,10)
      c.restore()
    }
    grain(c,256,1024,17)
  })
  function floor(x:number,z:number,w:number,d:number,h:number,main=false){
    const W=w*64,H=d*64
    const mat=panel(W,H,c=>{
      c.fillStyle=main?'#e2d7c1':'#ede9df';c.fillRect(0,0,W,H)
      for(let i=0;i<W;i+=48)for(let j=0;j<H;j+=48){
        c.fillStyle='rgba(255,251,242,'+random()*.19+')';c.fillRect(i,j,48,48)
        c.lineWidth=.8;c.strokeStyle=main?'#9b8f812a':'#79695858';c.strokeRect(i,j,48,48)
      }
      if(main){
        c.fillStyle='#f2f1ea'
        for(const u of [240,718,1196])c.fillRect(u,0,100,H)
        for(const v of [207,777])c.fillRect(0,v,W,89)
        for(let i=0;i<2300;i++){
          let u=random()*W,v=random()*H
          c.beginPath();c.moveTo(u,v)
          for(let j=0;j<24;j++){u+=random()*9-4;v+=random()*7-4.8;c.lineTo(u,v)}
          c.strokeStyle=i%2?'#744a3014':'#ffffff36';c.lineWidth=random()*2;c.stroke()
        }
        c.fillStyle='#273345'
        for(const u of [240,331,1196,1287]){
          c.fillRect(u,0,9,H)
          for(let j=10;j<H;j+=45){
            c.save();c.translate(u+(u===240||u===1196?49:-41),j)
            c.rotate(pi/4);c.fillRect(-3,-3,6,6);c.restore()
          }
        }
        for(const v of [207,288,777,858]){
          c.fillRect(0,v,W,8)
          for(let j=11;j<W;j+=41){
            c.save();c.translate(j,v+(v===207||v===777?44:-37))
            c.rotate(pi/4);c.fillRect(-3,-3,6,6);c.restore()
          }
        }
        c.fillStyle='#e2d7c1';c.fillRect(718,297,100,480)
        c.strokeStyle='#cc9e39';c.lineWidth=2
        for(const u of [692,795])for(let j=0;j<3;j++)c.strokeRect(u,120+68*j,49,52)
      }else if(z===-11){
        c.fillStyle='#41576b'
        for(const u of [115,359,613,803])c.fillRect(u,0,18,H)
        for(const v of [126,498])c.fillRect(0,v,W,17)
      }
      grain(c,W,H,12)
    })
    face(mat,x,0,z,w,d,0,-half)
    box(white,x,h+.08,z,w,.16,d)
    for(let u=x-w/2+1;u<x+w/2;u+=2.4)for(let v=z-d/2+1;v<z+d/2;v+=2.56){
      const canteen=z< -16
      add(lit,canteen?cube:disc,'#fffffa',u,h-.016,v,canteen?.394:.095,.027,canteen?.394:.095)
      face(gleam,u,h-.035,v,1.21,1.21,0,half)
      face(gleam,u,.004,v,.544,canteen?.9:1.31,0,-half)
      if(canteen){
        box('#716b5e',u+1.03,h-.017,v,.411,.03,.408)
        for(let j=-4;j<5;j++)box('#bbb5a7',u+1.03,h-.036,v+j*.043,.397,.012,.014)
      }
    }
  }
  floor(0,2,24,16,6.8,true)
  floor(-6.5,-11,11,10,3.21)
  floor(5.5,-11,13,10,6.45)
  floor(5.5,-25.5,13,19,3.09)
  // Main lobby. Low stepped marble bases and cream lattice piers support
  // three rectangular ceiling recesses with ring lights on slender cables.
  for(const x of [-8,0,8]){
    for(const s of [-1,1]){
      box(white,x+s*2.85,6.58,2,.542,.44,13.7)
      box('#bdb59e',x+s*2.596,6.586,2,.054,.401,13.12)
      box(white,x,6.58,2+s*6.61,5.324,.44,.475)
      for(const t of [-1,1]){
        box('#8f8466',x+s*1.78,6.746,2+t*2.08,.468,.111,.431)
        for(let j=-5;j<=5;j++)box('#625d4a',x+s*1.78,6.68,2+t*2.08+j*.035,.445,.031,.014)
      }
    }
    for(let i=0;i<3;i++)cyl(gold,x+.248*Math.cos(i*2*pi/3),6.13,2+.248*Math.sin(i*2*pi/3),.007,1.32)
    cyl('#d9b876',x,6.761,2,.14,.076)
    add(lit,disc,'#fff4cb',x,5.414,2,.619,.161,.619)
    cyl(gold,x,5.322,2,.572,.041)
    ball('#ffefb1',x,5.306,2,.317,.127,.317)
    face(gleam,x,5.244,2,2.27,2.27,0,half)
  }
  function pillar(x:number,z:number,timber=false){
    const height=timber?6.45:6.8
    solid(timber?oak:'#f5e5ba',x,height/2,z,1.12,height,1.12)
    for(let j=0;j<4;j++){
      const a=j*half,u=Math.sin(a),v=Math.cos(a)
      face(timber?wood:lattice,x+.562*u,height/2,z+.562*v,timber?.75:.948,timber?6.3:5.83,a)
      if(timber)for(const s of [-1,1])box('#dbb590',x+.57*u+s*.421*v,3.19,z+.57*v-s*.421*u,.047,6.332,.02,a)
    }
    if(!timber){
      solid(marble,x,.251,z,1.494,.502,1.494)
      for(const y of [.218,.475])box('#3d4045',x,y,z,1.515,.046,1.515)
      for(const y of [.554,6.223,6.451,6.601]){
        const w=y===6.223?1.202:1.376
        box('#e7d4a8',x,y,z,w,.113,w)
      }
      for(let i=-4;i<5;i++)for(const s of [-1,1]){
        box('#eedeb8',x+i*.136,6.339,z+s*.61,.098,.128,.062)
        box('#eedeb8',x+s*.61,6.339,z+i*.136,.062,.128,.098)
      }
    }
    shadow(x,z,3.25,3.25)
  }
  for(const x of [-9.65,-3.75,3.75,9.65])for(const z of [-4.93,5.842])pillar(x,z)
  for(const x of [1.22,9.68])for(const z of [-8.07,-14.12])pillar(x,z,true)
  // Original painted elevations stand in for the rows of framed campus
  // photographs. Window bands and massing vary between framed views.
  const views=Array.from({length:7},(_,i)=>panel(480,272,c=>{
    const sky=c.createLinearGradient(0,0,0,221)
    sky.addColorStop(0,'#2a729f');sky.addColorStop(.72,'#a9d4e7');sky.addColorStop(1,'#fcf8e1')
    c.fillStyle=sky;c.fillRect(0,0,480,272)
    for(let j=0;j<180;j++){
      c.fillStyle='#ffffff24';c.beginPath()
      c.ellipse(80+130*(j%3)+random()*86,20+37*(j%3)+random()*26,random()*39,random()*10,.05,0,2*pi);c.fill()
    }
    c.fillStyle='#748c46';c.fillRect(0,208,480,64)
    for(let j=0;j<4;j++){
      const x=35+113*j,y=(i===0?117:33)+random()*68
      c.fillStyle=['#efeba8','#ffeee9','#eee8dc','#d4b69f','#e4f2f0','#c28471','#e2d1bb'][i]
      c.fillRect(x,y,110,213-y)
      for(let a=y+8;a<206;a+=16){
        c.fillStyle='#687e88';c.fillRect(x,a-3,110,3)
        for(let k=0;k<7;k++){
          c.fillStyle=random()>.6?'#6c9da6':'#253f53'
          c.fillRect(x+k*15+4,a,11,10)
        }
      }
    }
    for(let j=0;j<180;j++){
      const x=random()*480,y=199+random()*18
      c.fillStyle=random()>.53?'#224927':'#427b39'
      c.beginPath();c.arc(x,y,random()*14,0,2*pi);c.fill()
    }
    grain(c,480,272,21)
  },true))
  function picture(x:number,y:number,z:number,w:number,h:number,ry:number,i:number){
    const u=Math.sin(ry),v=Math.cos(ry)
    box('#5c4329',x,y,z,w,h,.046,ry)
    box('#e3ba69',x+u*.026,y,z+v*.026,w-.04,h-.04,.02,ry)
    face(views[i%7],x+u*.038,y,z+v*.038,w-.097,h-.096,ry)
  }
  function doorway(x:number,z:number,width:number){
    const edge=width/2
    for(const s of [-1,1]){
      solid('#724425',x+s*edge,1.361,z,.127,2.722,.207)
      box('#a36f42',x+s*(edge-.552),1.35,z,.055,2.672,.094)
      for(let j=0;j<3;j++)box(gold,x+s*(edge-.286),.396+j*.833,z,.526,.018,.045)
      add(glass,cube,white,x+s*(edge-.289),1.354,z,.544,2.674,.032)
      block(x+s*(edge-.289),z,.544,.105)
      for(const t of [-1,1]){
        rail(x+s*(edge-.519),.86,z+t*.096,x+s*(edge-.519),1.588,z+t*.096,.019)
      }
    }
    box(oak,x,2.69,z,width,.106,.211)
  }
  for(const s of [-1,1]){
    box(white,s*12.091,3.4,2,.182,6.8,16.25)
    if(!connected||s<0)box(white,s*12.091,1.611,-11,.182,3.222,10)
    box(white,s*6.842,1.371,10.083,10.316,2.747,.166)
    for(const t of [-1,1]){
      const x=s*7.262+t*1.285
      box('#5f3929',x,1.33,9.973,2.492,2.648,.071)
      face(views[t+3],x,1.33,9.93,2.338,2.505,pi)
      add(glass,cube,white,x,1.33,9.918,2.348,2.52,.021)
      box(oak,x,1.33,9.889,.054,2.505,.041)
    }
    box(white,s*10.733,1.344,-6,2.534,2.69,.11)
    box(white,s*6,5.015,-6.123,12,3.635,.244)
    for(let j=-1;j<2;j++){
      picture(s*11.932,3.33,1.82+2.462*j,2.285,1.393,-s*half,4+j+s)
      picture(s*(6.84+j*2.13),3.91,-5.948,2.026,1.448,0,j+3+s)
    }
    for(let j=-5;j<=5;j++){
      box('#97aa9e',s*5.96+j*1.081,5.732,-5.962,1.064,1.604,.049)
      box('#adbfb3',s*5.96+j*1.081,5.732,-5.928,.97,1.496,.023)
      for(let a=-4;a<=4;a++)box('#9bafa5',s*5.96+j*1.081+a*.104,5.732,-5.906,.01,1.48,.016)
    }
  }
  box(white,0,4.769,10.085,24,4.062,.17)
  box(white,0,2.969,-6,24,.514,.173)
  box(white,0,4.88,8.205,24,3.83,3.572)
  // Portrait on the fascia above the open door and exit board.
  for(const i of [-1,0,1])picture(i*2.128,i===0?4.009:3.671,6.365,i===0?1.4:1.928,i===0?1.895:1.303,pi,2+i)
  // The portrait edges are recessed into the soffit on the entrance side.
  box(white,0,2.923,6.396,23.996,.108,.184)
  for(const x of [-1.237,1.237])add(lit,disc,white,x,2.95,7.574,.09,.047,.09)
  doorway(0,9.911,3.354)
  sign('EXIT',0,2.849,9.847,.801,.197,pi,'#ac1f1a')
  box('#61574b',0,-.067,11.691,5.8,.109,3.63)
  face(views[0],0,1.604,13.424,6.63,3.411,pi)
  box('#257054',0,.006,10.587,1.694,.016,.74)
  // Trophy wall, stepped plinths, awards and the rounded front desk.
  solid('#663d25',0,1.326,-5.741,6.186,2.652,.546)
  for(let i=-4;i<=4;i++){
    const x=i*.671
    box('#462c20',x,1.408,-5.45,.642,2.133,.065)
    const rows=i%3===0?3:4
    for(let j=0;j<rows;j++){
      const y=.419+j*2.07/rows,r=.075+random()*.038
      const metal=random()>.78?'#cfcebd':'#e3b646'
      box('#925d33',x,y,-5.25,.659,.039,.401)
      for(const sign of [-1,1]){
        const u=x+sign*.141
        box('#3c2517',u,y+.067,-5.23,.182,.093,.155)
        box(metal,u,y+.065,-5.149,.09,.04,.008)
        cyl(metal,u,y+.174,-5.23,.027,.139,1.83)
        cyl(metal,u,y+.278,-5.23,r*.444,.146,2.11)
        cyl('#9f793b',u,y+.355,-5.23,r,.02)
        for(const t of [-1,1])ball(metal,u+t*r*.847,y+.293,-5.229,.032,.064,.025)
        if(rows===3)ball(metal,u,y+.422,-5.23,.062,.087,.062)
      }
    }
    add(glass,cube,white,x,1.353,-5.026,.664,2.18,.016)
    box(gold,x+.333,1.353,-5.009,.013,2.208,.021)
  }
  box(oak,0,2.589,-5.367,6.283,.125,.862)
  block(0,-5.238,6.283,.571)
  picture(0,3.691,-5.904,4.924,1.13,0,0)
  sign('SRM INSTITUTE OF SCIENCE & TECHNOLOGY',0,2.955,-5.874,3.137,.228)
  const clock=panel(192,192,c=>{
    c.fillStyle=ivory;c.fillRect(0,0,192,192)
    for(let i=0;i<12;i++)text(c,String(i||12),96+Math.sin(i*pi/6)*74,96-Math.cos(i*pi/6)*74,21,18,ink)
    c.strokeStyle=ink;c.lineWidth=4;c.beginPath();c.moveTo(60,63);c.lineTo(96,96);c.lineTo(157,67);c.stroke()
  })
  box(gold,0,4.596,-5.931,.549,.549,.106)
  face(clock,0,4.596,-5.852,.515,.515)
  add(base,disc,'#eee1be',0,.54,-3.33,1.653,1.078,.794)
  add(base,disc,ivory,0,1.111,-3.33,1.707,.087,.858)
  add(base,disc,'#ae905e',0,.073,-3.33,1.669,.08,.81)
  block(0,-3.33,3.421,1.68);shadow(0,-3.33,5.63,2.851)
  sign('RECEPTION',0,1.036,-2.461,.67,.256)
  for(const s of [-1,1]){
    box(ink,s*.746,1.287,-3.203,.286,.27,.042)
    box('#383739',s*.746,1.16,-3.203,.332,.023,.14)
    const x=s*1.905
    solid('#ebdfcb',x,.47,6.198,.411,.94,4.066)
    for(const y of [.118,.81])box('#972039',x,y,6.198,.45,.161,4.101)
    box('#e7d7ae',x,.969,6.198,.532,.069,4.225)
    shadow(x,6.198,1.14,5.85)
  }
  // Powder-coated linked waiting seats with polished metal rails.
  function seats(x:number,z:number,tone:string){
    for(let j=-1;j<=1;j++){
      const u=x+j*.604
      add(base,cushion,tone,u,.467,z,.564,.078,.48)
      add(base,cushion,tone,u,.735,z+.245,.564,.492,.063,0,.158)
      for(const s of [-1,1]){
        rail(u+s*.276,.449,z-.19,u+s*.276,.456,z+.232,.016)
        rail(u+s*.276,.456,z+.232,u+s*.276,.963,z+.292,.016)
      }
    }
    for(const s of [-1,1]){
      const u=x+s*.721
      rail(u,.048,z,u,.417,z,.042)
      rail(u,.059,z-.319,u,.059,z+.293,.03)
      rail(x+s*.94,.398,z-.129,x+s*.94,.638,z-.176,.023)
      rail(x+s*.94,.638,z-.176,x+s*.94,.663,z+.241,.023)
      rail(x+s*.94,.663,z+.241,x+s*.94,.399,z+.246,.023)
    }
    box('#47484b',x,.396,z,1.883,.066,.096)
    block(x,z,1.902,.635);shadow(x,z,2.822,1.173)
  }
  for(const x of [-5.856,-7.924])for(const z of [4.857,6.24])seats(x,z,'#303c4c')
  // Reuse a spray of double-sided curved leaves for every potted palm.
  const leaves=new T.BufferGeometry(),pts:number[]=[],colors:number[]=[]
  for(let j=0;j<32;j++){
    const a=j*2.399,r=.115+random()*.503,h=1.36-.96*r+random()*.422
    const point=(t:number,side:number)=>{
      const width=.034*side*Math.sin(t*pi)
      return [Math.cos(a)*r*t+Math.sin(a)*width,h*t+.39*Math.sin(t*pi),Math.sin(a)*r*t-Math.cos(a)*width]
    }
    for(let k=0;k<8;k++){
      const t=k/8,b=t+.125
      const c=new T.Color().setHSL(.247+random()*.048,.589,.164+.143*b)
      pts.push(...point(t,-1),...point(b,-1),...point(t,1),...point(t,1),...point(b,-1),...point(b,1))
      for(let q=0;q<6;q++)colors.push(c.r,c.g,c.b)
    }
  }
  leaves.setAttribute('position',new T.Float32BufferAttribute(pts,3));leaves.setAttribute('color',new T.Float32BufferAttribute(colors,3));leaves.computeVertexNormals()
  const green=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  for(const [x,z] of [[-4.771,4.891],[4.865,4.85],[-2.71,-4.334],[3.944,-3.592],[-11.43,-2.8],[-11.43,-1.29],[-11.43,.14],[-8.521,-10.318],[-2.711,-11.287],[-2.47,9.38],[2.62,9.39],[1.419,10.923],[-1.419,10.923]]){
    cyl('#902228',x,.191,z,.174,.372,1.279);cyl('#ad2b27',x,.366,z,.236,.065)
    cyl('#4c361d',x,.403,z,.201,.019)
    add(green,leaves,white,x,.372,z,1,1,1,random()*pi)
    block(x,z,.458,.458);shadow(x,z,1.146,.953)
  }
  // The tour jumps between the UB admissions hall (219) and the Central
  // Library atrium (007). Two openings keep both areas easy to reach.
  solid(white,-6.477,1.639,-15.93,11.046,3.277,.14)
  box(white,5.533,4.81,-15.942,12.94,3.274,.118)
  box(white,11.995,4.844,-11,.19,3.27,10)
  box(white,-1,4.838,-11,.187,3.256,10)
  solid(white,-1,1.596,-7.427,.187,3.192,2.875)
  solid(white,-1,1.596,-14.453,.187,3.192,3.10)
  for(const side of [-1,1]){
    const x=5.5+side*3.99
    solid(marble,x,1.531,-15.966,4.973,3.062,.127)
    box('#344154',x,.089,-15.872,4.988,.172,.073)
    for(let i=-2;i<3;i++){
      box('#92abac',5.5+side*6.347,5.32,-11+i*1.904,.062,1.809,1.871)
      box('#becac0',5.5+side*6.309,5.32,-11+i*1.904,.047,1.696,1.736)
    }
    for(let j=0;j<4;j++){
      const u=5.5+side*(.734+j*1.483)
      box('#a4b6af',u,5.225,-15.835,1.467,1.908,.042)
      box('#d8e0d5',u,5.225,-15.805,1.38,1.79,.042)

    }
  }
  // Wide glazed entrance to the canteen. A section is already open.
  doorway(5.5,-15.77,3.125)
  for(const s of [-1,1]){
    const x=5.5+s*1.319
    box(ink,x,.096,-15.969,.17,.197,.101)
    box(oak,x,1.487,-15.969,.108,2.974,.106)
    box(marble,x,2.929,-15.909,.725,.502,.252)
  }
  sign('UB CANTEEN',5.5,2.861,-15.717,2.432,.381,.0,'#902423')
  sign('EXIT',5.5,2.764,-16.041,.89,.273,pi,'#197046')
  for(const x of [1.91,9.09]){
    box('#613a26',x,1.493,-15.751,3.838,2.955,.081)
    for(const dx of [-.9,.9]){
      box('#35444a',x+dx,1.475,-15.685,1.71,2.801,.079)
      add(glass,cube,white,x+dx,1.475,-15.611,1.692,2.78,.043)
      for(let j=0;j<3;j++)box('#445055',x+dx,.664+j*.033,-15.578,1.67,.014,.012)
    }
  }
  // Admissions counter, two service windows and paired metal lift doors.
  solid('#eee2c5',-6.325,.489,-14.174,6.392,.978,.867)
  box('#42333a',-6.325,.106,-14.174,6.466,.207,.914)
  box('#42333a',-6.325,1.01,-14.174,6.536,.126,.97)
  for(const x of [-8.999,-4.001]){
    box(gold,x,1.66,-15.834,1.723,1.362,.134)
    box('#999393',x,1.66,-15.758,1.641,1.239,.036)
    box(oak,x,1.307,-15.689,1.731,.065,.304)
    sign(x< -5?'ADMISSION ENQUIRY - 2':'ADMISSION ENQUIRY - 1',x,2.367,-15.719,1.86,.243)
  }
  for(const x of [-7.517,-5.471])sign('SRM',x,1.706,-15.813,1.144,.419,0,'#576a85')
  for(const z of [-12.172,-9.268]){
    box('#797a75',-11.959,1.262,z,.085,2.526,1.816)
    for(const s of [-1,1])add(steel,cube,'#f4efdd',-11.891,1.216,z+s*.419,.066,2.432,.824)
    box(ink,-11.911,2.641,z,.109,.141,.407)
    box('#6d807d',-11.849,1.22,z+1.116,.112,.446,.161)
    for(const y of [1.145,1.307])ball(silver,-11.787,y,z+1.116,.015,.037,.038)
  }
  solid(marble,7.53,.512,-5.167,2.43,1.024,.691)
  box(red,7.53,.964,-5.167,2.44,.109,.714)
  box(red,7.53,.091,-5.167,2.44,.182,.714)
  if(connected){
    sign('CENTRAL LIBRARY   ←',5.948,2.969,-5.891,2.376,.271)
    solid(white,5.72,1.343,-5.987,6.051,2.686,.074)
    picture(5.061,1.445,-5.911,1.795,1.303,0,4)
  }else sign('UB CANTEEN   ↑',6.247,2.969,-5.891,1.735,.271)
  sign(connected?'LIBRARY   ·   CANTEEN   ↑':'ADMISSIONS   ↑',-6.053,2.969,-5.891,connected?2.79:1.735,.271)
  sign('MAIN EXIT   ↑',connected?-6.053:5.346,2.969,-6.132,1.735,.271,pi)
  // A floor-standing display on the lobby’s left and the paired
  // blue-tinted windows opposite it, seen looking sideways in 217.
  solid('#62584c',-11.172,.753,2.519,.147,1.506,2.333)
  box(ink,-11.153,1.369,2.519,.176,1.321,2.59)
  box('#24364b',-11.058,1.369,2.519,.026,1.21,2.441)
  add(glass,cube,white,-11.04,1.369,2.519,.012,1.211,2.442)
  box('#776449',-11.043,.711,2.519,.375,.039,2.708)
  for(const s of [-1,1]){
    box('#383d3f',-11.11,.09,2.519+s*.952,.606,.073,.091)
    box('#245a75',11.899,1.322,1.791+s*1.416,.136,2.187,1.651)
    box('#3a433d',11.813,1.332,1.791+s*1.416,.034,.041,1.587)
    for(let i=-1;i<2;i++){
      box('#558395',11.822,1.332,1.791+s*1.416+i*.513,.013,2.011,.469)
    }
  }
  solid('#e3dfd3',11.454,.573,1.791,.803,1.146,1.669)
  box('#b3ad9f',11.454,1.174,1.791,.825,.068,1.694)
  for(const s of [-1,1])box(ink,11.048,.843,1.791+s*.411,.025,.162,.231)
  // Library threshold along the atrium wall.
  if(connected){
    // 007 looks past the left end of the deposit counter into 174.
    // Preserve a 3.8 m passage between it and the atrium column.
    solid(white,12.065,1.61,-15.0,.13,3.22,2)
    solid(white,12.065,1.61,-8.12,.13,3.22,4.24)
    box(marble,11.624,3.255,-11,.728,1.028,9.97)
    sign('CENTRAL LIBRARY',11.25,3.026,-11,3.835,.485,-half)
    solid('#d6b98a',11.436,.527,-8.051,1.08,1.054,3.71)
    box('#914815',11.436,1.079,-8.051,1.128,.066,3.785)
    for(let j=0;j<9;j++)for(let k=0;k<3;k++){
      const z=-9.706+j*.411
      box('#956f48',11.894,1.307+k*.404,z,.197,.4,.409)
      box('#473025',11.789,1.307+k*.404,z,.024,.345,.363)
    }
    for(const t of [-1,1]){
      const z=-11.99+1.98*t
      box('#76472e',11.92,1.394,z,.24,2.788,.134)
      box(ink,11.894,.087,z,.263,.174,.164)
      block(11.92,z,.24,.134)
    }
    box('#85502a',11.925,2.722,-12,.24,.085,4.105)
    // The outer glass entrance faces the canteen. A painted view beyond
    // the doors echoes scene 220's red terrace, railings and greenery.
    solid(white,1.481,1.361,-6.083,5.166,2.722,.166)
    solid(white,9.925,1.361,-6.083,4.15,2.722,.166)
    doorway(5.958,-6.107,3.764)
    sign('EXIT',5.958,2.91,-6.269,.932,.257,pi,'#18664f')
    sign('WEST LOBBY   →',2.578,2.5,-6.18,2.308,.321,pi)
    sign('LIBRARY   ←',8.557,2.486,-6.183,1.309,.277,pi)
  }else{
    solid('#d6b98a',11.394,.518,-11,1.083,1.036,4.379)
    box('#934714',11.394,1.05,-11,1.091,.082,4.407)
    box(marble,11.649,3.396,-11,.632,1.093,8.392)
    sign('CENTRAL LIBRARY',11.318,3.469,-11,3.363,.509,-half)
    for(let j=0;j<12;j++)for(let k=0;k<3;k++){
      const z=-13.31+j*.414
      box('#875936',11.986,1.283+k*.446,z,.17,.431,.402)
      box('#473025',11.891,1.283+k*.446,z,.029,.378,.353)
    }
  }
  if(connected){
    // Turn the west lobby route into the side of the atrium. The visual
    // east exit is a recessed glass door with a view toward the terrace.
    for(const x of [2.274,9.24])seats(x,-6.76,x<7?red:'#9b9e99')
    block(5.958,-6.026,3.84,.05)
    const terrace=panel(768,384,c=>{
      const sky=c.createLinearGradient(0,0,0,384)
      sky.addColorStop(0,'#9accff');sky.addColorStop(.58,'#edf8fd')
      c.fillStyle=sky;c.fillRect(0,0,768,384)
      for(let j=0;j<1200;j++){
        c.fillStyle=['#45733d','#587f38','#7d9c51','#668a45'][j%4]
        c.beginPath();c.arc(random()*768,128+random()*122,3+random()*23,0,2*pi);c.fill()
      }
      c.fillStyle='#bb7765';c.fillRect(0,233,768,151)
      c.fillStyle='#f4ede5';c.fillRect(0,223,768,17)
      c.fillStyle='#e2ebea';c.fillRect(0,168,768,5)
      for(let i=0;i<=10;i++)c.fillRect(i*79,168,4,64)
      for(let j=0;j<8;j++){
        c.fillStyle='#e1a18f';c.fillRect(0,233+j*j*3,768,1.3)
      }
    },true)
    face(terrace,5.958,1.327,-6.035,3.854,2.699,pi)
    box(white,5.958,1.372,-6.018,3.88,2.753,.025)
    sign('LIBRARY   ·   CANTEEN   →',-4.65,2.487,-8.904,2.428,.286)
    box('#825831',-4.65,2.484,-8.94,2.496,.351,.059)
    for(const x of [-5.45,-3.85])rail(x,2.646,-8.94,x,3.227,-8.94,.012)
  }else for(const x of [6.88,8.97])seats(x,-6.763,x<7?red:'#9b9e99')
  if(!connected)solid(white,.401,1.365,-6.16,7.872,2.73,.12)
  for(const s of [-1,1]){
    box('#5d3e30',5.5+s*4.23,6.196,-11.071,.968,.515,8.838)
    box('#ba9367',5.5+s*4.23,5.915,-11.071,.844,.067,8.831)
    box('#5d3e30',5.5,6.196,-11.071+s*3.039,8.461,.515,.959)
    box('#ba9367',5.5,5.915,-11.071+s*3.039,8.398,.067,.826)
    box('#750e2e',2.73+s*.724,1.65,-6.254,1.343,.64,.069)
    for(const d of [-.21,0,.21]){
      box(ivory,2.73+s*.724+d,1.65,-6.296,.168,.313,.015)
      for(let j=-3;j<4;j++)box('#aaa5a3',2.73+s*.724+d,1.65+j*.036,-6.307,.143,.012,.009)
    }
    rail(5.5+s*.24,6.396,-11,5.5+s*.24,5.22,-11,.008)
  }
  add(lit,disc,'#fff3c4',5.5,5.201,-11,.56,.146,.56)
  cyl(gold,5.5,5.109,-11,.39,.035)
  for(const [x,color] of [[1.808,'#0762b5'],[2.21,'#138576'] ]as const){
    cyl(color,x,.331,-13.243,.17,.662,1.145)
    ball(color,x,.674,-13.243,.198,.183,.199)
    box('#152c32',x,.737,-13.059,.218,.093,.023)
    block(x,-13.243,.385,.393)
  }
  // Dining room. Reference 160 looks from the first two rows to the
  // glass lobby doors. The long axis stays open between the table groups.
  box(white,5.5,1.55,-35.064,13,.127+3,.128)
  for(const s of [-1,1]){
    const x=5.5+6.55*s
    box(white,x,1.546,-25.5,.1,3.092,19)
    box('#4f4d4c',x-s*.059,.063,-25.5,.042,.126,19)
    for(const z of [-21.07,-26.863]){
      const u=5.5+s*4.582
      solid('#352920',u,1.545,z,.977,3.09,.947)
      for(let i=0;i<4;i++)face(wood,u+.489*Math.sin(i*half),1.542,z+.489*Math.cos(i*half),.833,2.815,i*half,0,'#f4dec0')
      shadow(u,z,1.76,1.641)
    }
    for(const j of [0,1,2]){
      const z=-28.229-1.473*j
      box('#404c51',x-s*.073,1.973,z,.083,1.83,1.473)
      face(lit,x-s*.125,1.983,z,1.384,1.721,-s*half,0,'#e0f5ff')
      box('#657373',x-s*.137,1.97,z,.037,.052,1.446)
    }
  }
  function dining(x:number,z:number,seats:number){
    block(x,z,1.155,1.155)
    add(tabletop,disc,white,x,.763,z,.607,.024,.607)
    add(steel,disc,'#aaaa9b',x,.747,z,.142,.021,.142)
    cyl('#efe375',x,.78,z,.061,.004)
    for(const s of [-1,1])for(const t of [-1,1]){
      rail(x+s*.319,.035,z+t*.279,x-s*.215,.726,z-t*.214,.027)
      cyl(ink,x+s*.319,.024,z+t*.279,.032,.029)
    }
    for(let j=0;j<seats;j++){
      const angle=j*pi/2
      const u=Math.sin(angle),v=Math.cos(angle)
      const cx=x+.743*u,cz=z+.743*v
      add(base,cushion,orange,cx,.464,cz,.491,.063,.44,angle)
      add(base,cushion,orange,cx+.206*u,.653,cz+.206*v,.493,.491,.056,angle,.107)
      for(const a of [-1,1])for(const b of [-1,1]){
        const dx=a*v+b*u,dz=-a*u+b*v
        rail(cx+dx*.212,.026,cz+dz*.212,cx+dx*.142,.444,cz+dz*.142,.013)
        cyl('#333231',cx+dx*.212,.019,cz+dz*.212,.019,.023)
      }
      block(cx,cz,.491,.482);shadow(cx,cz,.893,.93)
    }
    shadow(x,z,1.412,1.523)
  }
  for(const x of [1.087,9.914])for(const z of [-18.52,-23.863])dining(x,z,4)
  for(const x of [3.472,7.492])for(const z of [-18.41,-21.105,-24.027,-26.78])dining(x,z,4)
  dining(10.22,-28.787,3)
  solid(oak,1.71,.624,-26.866,.612,1.248,1.286)
  for(const z of [-26.564,-27.174]){
    box('#3e2216',2.021,1.047,z,.021,.235,.52)
    box('#9c5e1c',2.023,.5,z,.023,.727,.511)
    box('#b5762c',2.036,.5,z,.012,.649,.431)
  }
  // Far end of the canteen (176). The snack counter has a honey-coloured
  // grid of glazed shelves. The perpendicular service run has a red fascia.
  const brand=panel(672,328,c=>{
    c.fillStyle='#b61f1d';c.fillRect(0,0,672,328)
    c.fillStyle='#fcf4e0';c.beginPath();c.moveTo(0,0);c.lineTo(0,84)
    c.bezierCurveTo(112,21,156,182,252,122);c.bezierCurveTo(388,30,459,217,672,61)
    c.lineTo(672,0);c.closePath();c.fill()
    c.beginPath();c.ellipse(336,76,89,48,-.125,0,2*pi)
    c.fillStyle='#1d2952';c.fill();c.lineWidth=6;c.strokeStyle='#d5b271';c.stroke()
    text(c,'Dairy Day',336,77,147,27)
    text(c,'SRMIST FOOD JOINT',336,203,571,47)
    for(let i=0;i<9;i++){
      const x=92+61*i
      c.fillStyle=i%2?'#e8b178':'#ea9379';c.beginPath();c.moveTo(x-16,285);c.lineTo(x+15,285);c.lineTo(x,328);c.fill()
      c.beginPath();c.arc(x,276,20,0,pi*2);c.fillStyle=['#ebc8b5','#bf6959','#e19bb3'][i%3];c.fill()
    }
  })
  solid('#281f1b',6.923,.542,-31.399,7.443,1.084,.864)
  add(steel,cube,white,6.923,1.102,-31.399,7.512,.076,.934)
  for(let i=0;i<3;i++){
    const x=4.463+i*2.462
    face(brand,x,.548,-30.953,2.414,.945)
    face(brand,x,2.035,-34.851,2.414,1.81)
  }
  for(let i=0;i<5;i++){
    const x=5.15+i*.724
    add(steel,cube,white,x,1.166,-31.426,.696,.083,.644)
    for(const s of [-1,1]){
      add(steel,disc,white,x,1.231,-31.431+s*.165,.157,.049,.157)
      ball('#343236',x,1.273,-31.431+s*.165,.023,.025,.023)
    }
  }
  for(let i=0;i<8;i++)add(steel,disc,white,4.534,1.157+i*.036,-31.313,.163,.044,.163)
  for(const x of [3.64,5.048,8.443,10.221])box(silver,x,1.534,-31.389,.031,.794,.031)
  add(glass,cube,white,6.936,1.761,-31.398,6.635,.356,.019)
  box(silver,6.936,1.951,-31.398,6.635,.028,.039)
  for(const y of [1.252,1.574,1.908]){
    box('#7a8180',9.321,y,-31.392,1.689,.018,.588)
    if(y<1.9)for(let j=0;j<7;j++)for(let k=0;k<3;k++)
      ball('#b9772e',8.699+j*.214,y+.09,-31.574+k*.179,.09,.084,.077)
  }
  solid('#35271f',-.343,.512,-30.715,1.309,1.024,5.967)
  box(ink,-.303,1.046,-30.716,1.382,.08,6.065)
  const stock=panel(1024,300,c=>{
    c.fillStyle='#383127';c.fillRect(0,0,1024,300)
    for(let i=0;i<4;i++)for(let j=0;j<43;j++){
      const x=j*24,y=i*74
      c.fillStyle=i<2?'#608075':'#583f26';c.fillRect(x+3,y+18,19,51)
      c.fillRect(x+8,y+7,10,19)
      c.fillStyle=['#2a8469','#d03c20','#ccbd23','#227ac8','#fa7d36'][(i+Math.floor(j/5))%5]
      c.fillRect(x+4,y+26,17,29);c.fillRect(x+7,y+4,12,5)
      c.fillStyle='#ede1c9ca';c.fillRect(x+6,y+36,13,4);c.fillRect(x+5,y+21,2,43)
      c.fillStyle='#ce9859';c.fillRect(x,y+70,26,4)
    }
    grain(c,1024,300,25)
  })
  face(stock,-.823,1.965,-30.714,5.853,1.775,half)
  for(let i=0;i<7;i++){
    const z=-28.175-i*.848
    face(wood,.318,.527,z,.766,.867,half)
    box(orange,-.349,1.931,z+.42,.06,1.734,.044)
    for(let j=0;j<6;j++){
      const a=z-.293+j*.118
      const col=['#a82d1d','#d98526','#27785e','#1a5269','#d2b524','#ba5424'][i%6]
      cyl('#426663',-.542,1.208,a,.044,.218)
      cyl(col,-.542,1.217,a,.046,.116)
      cyl('#62958a',-.542,1.338,a,.037,.056,.49)
      cyl(col,-.542,1.382,a,.024,.02)
    }
  }
  for(const y of [1.491,1.98,2.357,2.809]){
    box(orange,-.357,y,-30.714,.055,.047,5.934)
    box(oak,-.575,y,-30.714,.405,.034,5.932)
  }
  add(glass,cube,white,-.305,2.149,-30.714,.019,1.996,5.933)
  const dispenserZ=-27.321
  for(let j=0;j<2;j++){
    const x=-.605+j*.534
    solid(white,x,.446,dispenserZ,.491,.892,.43)
    box('#27609c',x,.651,dispenserZ+.219,.428,.272,.031)
    for(const s of [-1,1])box(s<0?'#24459d':'#971c14',x+s*.081,.73,dispenserZ+.247,.031,.096,.061)
    cyl('#407ac1',x,1.121,dispenserZ,.189,.386)
    ball('#5289cb',x,1.312,dispenserZ,.189,.04,.189)
  }
  solid('#6e6c66',1.932,.519,-33.206,2.048,1.038,.817)
  face(brand,1.932,.41,-32.787,1.955,.762)
  sign('JUICE COUNTER',1.932,.923,-32.782,1.974,.239,0,'#364150')
  for(const s of [-1,1])box(silver,1.932+s*.98,1.46,-33.187,.047,.86,.052)
  for(const y of [1.059,1.452,1.886])box(silver,1.932,y,-33.172,2.055,.028,.623)
  for(let i=0;i<11;i++)for(let j=0;j<2;j++)ball(['#c68a39','#c6aa29','#75a139'][i%3],1.1+i*.163,1.541,-33.124-j*.19,.084,.089,.088)
  const markers=panel(128,128,c=>{
    c.fillStyle='#f1db64';c.fillRect(0,0,128,128)
    c.beginPath();c.arc(64,64,56,0,2*pi);c.fillStyle=white;c.fill()
    c.fillStyle=ink
    for(const s of [-1,1]){
      c.beginPath();c.ellipse(64+s*17,52,10,23,-s*.126,0,2*pi);c.fill()
      c.beginPath();c.ellipse(64+s*15,88,8,10,0,0,2*pi);c.fill()
    }
  })
  for(const x of [1.193,2.405,3.617])for(const z of [-29.142,-30.33]){
    add(markers,disc,white,x,.004,z,.113,.006,.113,-half)
  }
  // Pedestal fans at the ends of the serveries (176).
  const rotors:T.Group[]=[]
  for(const [x,z] of [[11.398,-30.515],[.786,-28.294]]){
    cyl(ink,x,.035,z,.238,.067)
    cyl(ink,x,.653,z,.026,1.241)
    cyl('#72716a',x,.98,z,.018,.521)
    ball('#66615b',x,1.391,z-.064,.084,.09,.121)
    const rotor=new T.Group()
    rotor.position.set(x,1.391,z)
    for(let j=0;j<3;j++){
      const blade=new T.Mesh(new T.SphereGeometry(1,16,9),new T.MeshLambertMaterial({color:'#738083'}))
      blade.scale.set(.139,.056,.012)
      blade.rotation.z=j*2*pi/3
      blade.position.set(.133*Math.cos(blade.rotation.z),.133*Math.sin(blade.rotation.z),0)
      rotor.add(blade)
    }
    rotors.push(rotor);scene.add(rotor)
    for(let j=0;j<17;j++){
      const a=j*pi/17
      rail(x+.288*Math.cos(a),1.391+.288*Math.sin(a),z+.043,x-.288*Math.cos(a),1.391-.288*Math.sin(a),z+.043,.003)
    }
    for(let j=1;j<6;j++)p.add(new T.TorusGeometry(.057*j,.0035,5,32),ink,x,1.391,z+.043)
    ball('#8d8d86',x,1.391,z+.046,.056,.056,.022)
    block(x,z,.48,.48)
  }
  for(const [mat,byGeometry] of groups)for(const [geo,entries] of byGeometry){
    const mesh=new T.InstancedMesh(geo,mat,entries.length)
    for(let i=0;i<entries.length;i++){
      const [matrix,color]=entries[i]
      mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)
    }
    scene.add(mesh)
  }
  groups.clear()
  scene.add(p.finish(false))
  function canMove(x:number,z:number){
    const r=.184
    if(connected&&x>11.78&&x<=12&&z> -13.71&&z< -10.29)return true
    if(z>10-r||z< -35+r||Math.abs(x)>12-r||(x< -1+r&&z< -16+r))return false
    for(const o of obstacles)if(x>o[0]-r&&x<o[2]+r&&z>o[1]-r&&z<o[3]+r)return false
    return true
  }
  const spawn:[number,number]=[0,8.1]
  const exit:[number,number]=[0,9.5]
  function update(dt:number,_x:number,_z:number){
    for(const rotor of rotors)rotor.rotation.z+=dt*7.76
  }
  return {scene,spawn,exit,yaw:0,canMove,update}
}
