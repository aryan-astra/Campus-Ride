import { curtainMaterial, cushion, hangCurtain } from './roomTextiles.ts'
import { Reflector } from "three/addons/objects/Reflector.js"
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Parts, paint } from './geometry.ts'

// Room 820. Distances are estimated from the tour, see docs/adhiyaman.md.
export function createAdhiyaman() {
  const scene = new T.Scene()
  scene.background = new T.Color('#141822')
  const parts = new Parts()
  const half = Math.PI/2
  const box = parts.box.bind(parts)
  const cyl = parts.cyl.bind(parts)
  const white="#fffaf2",iron="#24212a",silver="#96a3ab",teak="#85512c",green="#15623d"
  const ball=parts.ball.bind(parts)
  const blocks:number[][]=[]
  function obstacle(x:number,z:number,w:number,d:number) {
    blocks.push([x-w/2-.143,z-d/2-.143,x+w/2+.143,z+d/2+.143])
  }

  scene.add(new T.HemisphereLight(0xfaffff,0xdad4ca,2.07))
  const sun = new T.DirectionalLight(0xfff0d5,.48)
  sun.position.set(-4,6,3)
  scene.add(sun)
  for(const [x,z] of [[.838,-2.5],[2.871,-2.63],[1,-5.55]]){
    const fill=new T.PointLight(0xf9faff,z< -5?2.8:4.6,5)
    fill.position.set(x,2.5,z)
    scene.add(fill)
  }
  // Panels with the same texture share one draw call across all rows.
  const panels = new Map<T.Texture,T.Matrix4[]>()
  const transparent=new Set<T.Texture>()
  const pose=new T.Object3D()
  function panel(map:T.Texture,x:number,y:number,z:number,w:number,h:number,yaw=0,pitch=0) {
    pose.position.set(x,y,z)
    pose.rotation.set(pitch,yaw,0,'YXZ')
    pose.scale.set(w,h,1)
    pose.updateMatrix()
    if(!panels.has(map))panels.set(map,[])
    panels.get(map)!.push(pose.matrix.clone())
  }

  const shade=paint(96,96,c=>{
    const grad=c.createRadialGradient(48,48,4,48,48,48)
    grad.addColorStop(0,'rgba(21,23,28,.54)')
    grad.addColorStop(.55,'rgba(23,24,29,.3)')
    grad.addColorStop(1,'rgba(23,24,29,0)')
    c.fillStyle=grad;c.fillRect(0,0,96,96)
  })
  transparent.add(shade)
  function shadow(x:number,z:number,w:number,d:number,y=.005){
    panel(shade,x,y,z,w,d,0,-half)
  }
  let seed=820
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const round=new RoundedBoxGeometry(1,1,1,2,.105)
  function soft(col:string,x:number,y:number,z:number,w:number,h:number,d:number,yaw=0){
    parts.add(round,col,x,y,z,w,h,d,yaw)
  }
  const grain=paint(384,768,c=>{
    const g=c.createLinearGradient(0,0,220,740)
    g.addColorStop(0,'#bb8651');g.addColorStop(.44,'#daa96d');g.addColorStop(1,'#b47744')
    c.fillStyle=g;c.fillRect(0,0,384,768)
    for(let i=0;i<2800;i++){
      c.fillStyle=rnd()<.5?'#6427000d':'#ffffce10'
      c.fillRect(384*rnd(),850*rnd()-180,rnd()*4,420*rnd())
    }
  })
  function tiles(w:number,h:number,bath=false){
    return paint(768,1024,c=>{
      c.fillStyle='#948975';c.fillRect(0,0,768,1024)
      for(let i=0;i<w;i++)for(let j=0;j<h;j++){
        const x=i*768/w,z=j*1024/h
        const g=c.createLinearGradient(x,z,x+710/w,z+960/h)
        const grey=bath?'#c3aa90':'#d1cbc2', light=bath?'#ead5ba':'#eee8db'
        g.addColorStop(0,grey);g.addColorStop(.21+rnd()*.6,light);g.addColorStop(1,grey)
        c.fillStyle=g;c.fillRect(x+.5,z+.5,768/w-1,1024/h-1)
      }
      for(let i=0;i<17000;i++){
        const x=rnd()*768,y=rnd()*1024
        c.strokeStyle=i%2?'#56290609':'#fffff01a'
        c.beginPath();c.moveTo(x,y);c.lineTo(x+rnd()*17-13,y+rnd()*38);c.stroke()
      }
      const g=c.createLinearGradient(0,0,768,0)
      for(const [k,opacity] of [[0,.42],[.2,.1],[.53,0],[.76,.06],[1,.37]])g.addColorStop(k,'rgba(33,21,17,'+opacity+')')
      c.fillStyle=g;c.fillRect(0,0,768,1024)
    })
  }
  panel(tiles(7,13),1.8,0,-3.45,3.6,6.9,0,-half)
  const plaster='#f8eee0',rim='#525953',pi=Math.PI
  box(plaster,-.08,1.5,-3.45,.16,3,6.9)
  box(plaster,3.68,1.5,-3.45,.16,3,6.9)
  box(plaster,1.8,1.5,.06,3.6,3,.12)
  box(plaster,1.8,1.5,-6.96,3.6,3,.12)
  box('#faf7ef',1.8,3.04,-3.45,3.6,.08,6.9)
  box(plaster,1.025,1.5,-4.67,2.05,3,.14)
  obstacle(1.025,-4.67,2.05,.14)
  for(const [z,d] of [[-4.7,.2],[-6.31,1.18]]){
    box(plaster,1.99,1.5,z,.12,3,d)
    obstacle(1.99,z,.12,d)
  }
  box(plaster,1.99,2.6,-5.25,.12,.8,1)
  for(const x of [0,3.6]){
    box(rim,x,.057,-3.45,.042,.114,6.9)
    box('#efe6d3',x,2.87,-3.45,.23,.26,6.9)
    box(white,x,2.944,-3.45,.33,.085,6.9)
    box(white,x,2.986,-3.45,.4,.065,6.9)
    const a=x<1?1:-1
    box('#d9dad9',x+a*.033,2.432,-2.89,.055,.073,1.29)
    for(const z of [-3.49,-2.29])box('#485788',x+a*.068,2.432,z,.071,.062,.062)
    box('#ffffff',x+a*.076,2.43,-2.89,.037,.038,1.17)
    const tube=paint(64,512,c=>{
      c.fillStyle='white';c.fillRect(0,0,64,512)
    })
    panel(tube,x+a*.096,2.432,-2.89,1.15,.036,a*half)
    for(const z of [-1.96,-3.96]){
      box(white,x+a*.018,1.235,z,.032,.096,.174)
      for(const dz of [-.05,.05])for(const s of [-.012,.012,0])
        ball(iron,x+a*.035,1.23+(s?0:.022),z+dz+s,.005)
    }
  }
  for(const z of [0,-4.6,-6.9]){
    const w=z===-4.6?2.04:3.6
    box(rim,w/2,.05,z,.99*w,.1,.036)
    box(white,w/2,2.95,z,w,.1,.165)
  }
  const spill=paint(256,64,c=>{
    const bloom=c.createRadialGradient(128,32,8,128,32,128)
    bloom.addColorStop(0,'#f3faff88');bloom.addColorStop(.45,'#e6efff33');bloom.addColorStop(1,'#f0fbff00')
    c.scale(1,.25);c.translate(0,96)
    c.fillStyle=bloom;c.fillRect(0,-96,256,256)
  })
  transparent.add(spill)
  for(const x of [.103,3.497])panel(spill,x,2.43,-2.89,2.37,.52,x<1?half:-half)
  panel(shade,1.1,2.5,-4.596,1.63,.726)
  panel(shade,1.97,1.05,-.007,1.46,2.97,pi)
  // Wardrobes face inwards. A dark transom opens onto the corridor.
  function mirror(x:number,y:number,z:number,w:number,h:number,angle:number){
    const glass=new Reflector(new T.PlaneGeometry(w,h),{textureWidth:512,textureHeight:512,multisample:0,color:0x959794})
    glass.position.set(x,y,z);glass.rotation.y=angle
    scene.add(glass)
  }
  box('#1a242b',1.18,2.458,-.018,.97,.77,.04)
  for(let i=0;i<=7;i++)box('#606461',.7+i*.136,2.46,-.05,.018,.79,.016)
  for(let i=0;i<=5;i++)box('#575651',1.18,2.08+i*.152,-.054,.97,.015,.011)
  for(const [x,z,side] of [[.687,-.31,0],[1.707,-.31,0],[3.29,-5.65,1]]){
    box('#ba8856',x,1.056,z,side?.6:1.008,2.11,side?1.008:.6)
    obstacle(x,z,side?.6:1.008,side?1.008:.6)
    shadow(x,z,1.89,1.85)
    for(const sign of [-1,1]){
      const u=x-(side?.312:.247*sign),v=z-(side?.247*sign:.312)
      box('#744931',u,1.067,v,side?.028:.494,2.01,side?.494:.028)
      panel(grain,u-side*.015,1.067,v-(1-side)*.015,.488,2.004,side?-half:pi)
      const px=u+(side?-.056:.167*sign),pz=v+(side?.167*sign:-.056)
      soft(iron,px,.977,pz,.019,.18,.019)
      for(const y of [.892,1.063])box(iron,px+.016*side,y,pz+.016*(1-side),side?.051:.016,.015,side?.016:.051)
      ball(silver,px+.028*side,.81,pz+.028*(1-side),.018)
    }
  }
  box('#9c6d48',1.96,1.23,-.651,.39,1.31,.034)
  mirror(1.96,1.23,-.671,.366,1.284,pi)
  // Entry door, chipped surround, eight hooks, pull, bolt and two pinned sheets.
  function hooks(x:number,z:number,side=0,width=.64){
    box('#342629',x,1.82,z,side?.026:width,.038,side?width:.026)
    for(let i=0;i<8;i++){
      const d=(i-3.5)*width/7.4
      box(iron,x+(side?.036:d),1.826,z+(side?d:-.036),side?.062:.007,.007,side?.007:.062)
      box(iron,x+(side?.067:d),1.843,z+(side?d:-.067),.009,.04,.009)
    }
  }
  hooks(.034,-1.15,1,.86)
  box(teak,2.808,1.115,-.027,1.066,2.23,.054)
  box('#efece7',2.808,1.088,-.052,.978,2.176,.036)
  for(let i=0;i<96;i++){
    const x=2.33+rnd()*.94
    box(i%2?'#d0c5b3':'#e7decf',x,2.18+rnd()*.015,-.072,.004+rnd()*.022,rnd()*.03,.002)
  }
  hooks(2.808,-.088)
  for(const y of [1.006,1.184])box(silver,2.396,y,-.11,.038,.038,.094)
  soft('#44332d',2.396,1.097,-.154,.025,.211,.025)
  box('#8e9696',2.395,.904,-.099,.24,.046,.031)
  box(silver,2.37,.902,-.122,.23,.018,.022)
  box(silver,2.445,.884,-.139,.017,.056,.021)
  const notices=paint(864,1376,c=>{
    c.fillStyle='#e3e5bf';c.fillRect(58,0,748,569)
    c.fillStyle='#f5f2f5';c.fillRect(0,658,864,718)
    c.fillStyle='#232222';c.textAlign='center';c.font='bold 19px Arial'
    c.fillText('SRMIST HOSTELS',432,40)
    c.fillText('(Abstract of Hostel rules)',432,68)
    c.font='bold 18px Arial';c.fillText('STUDENT MENU 22.07.2025 (SRMIST Hostel Mess)',432,726)
    // Reproduce document layout without inventing policy or menu details.
    c.font='bold 15px Arial'
    ;['DAY','BREAKFAST','LUNCH','SNACKS','DINNER'].forEach((s,i)=>c.fillText(s,[69,224,443,618,759][i],768))
    c.lineWidth=2;c.strokeStyle='#433f43'
    for(let i=0;i<8;i++){
      const y=i*77+741
      for(const [x,w] of [[27,87],[114,213],[327,231],[558,116],[674,168]]){
        c.strokeRect(x,y,w,i?77:40)
        if(!i)continue
        if(x===27){
          c.fillText(['','MON','TUE','WED','THU','FRI','SAT','SUN'][i],x+41,y+36)
        }else for(let l=0;l<6;l++)for(let k=0;k<w-38;k+=27)c.fillRect(x+15+k,y+9+l*10,12+12*rnd(),4)
      }
      const line=101+56*i
      c.fillRect(104,line,7,7)
      for(let j=0;j<3;j++)for(let k=0;k<(j===2?381:600);k+=38)c.fillRect(128+k,line+16*j,12+rnd()*23,7)
    }
  })
  transparent.add(notices)
  panel(notices,2.81,1.386,-.075,.411,.654,pi)
  for(const x of [2.617,3.002])ball('#565652',x,1.38,-.079,.011,.011,.006)

  // Steel cots occupy one continuous run. Each cover is woven over a bevelled mattress.
  const bloom=['#d68278','#f9b39f','#dfb6cb','#b18eaf','#de7777']
  function weave(style:number){
    const cloth=paint(1024,512,c=>{
      c.fillStyle=['#24212f','#b8a49e','#922d39','#5a5862','#808d97'][style]
      c.fillRect(0,0,1024,512)
      if(style===0){
        for(let y=-30;y<555;y+=82)for(let x=-20;x<1050;x+=94){
          const u=x+rnd()*44,v=y+rnd()*36
          for(let i=0;i<18;i++){
            const a=i*2.4
            c.fillStyle=i%3?'#617469':'#8e8192'
            c.beginPath();c.ellipse(u+Math.cos(a)*31,v+Math.sin(a)*29,9,4,a,0,2*pi);c.fill()
          }
          for(let i=0;i<4;i++){
            const cx=u+Math.cos(i*2.4)*22,cy=v+Math.sin(i*2.4)*22
            c.fillStyle=bloom[(rnd()*5)|0]
            for(let j=0;j<7;j++){
              const a=j*2*pi/7
              c.beginPath();c.ellipse(cx+Math.cos(a)*9,cy+Math.sin(a)*9,8,6,a+.25,0,2*pi);c.fill()
            }
            c.fillStyle='#bb494c';c.beginPath();c.arc(cx,cy,5,0,pi*2);c.fill()
          }
        }
      }else if(style===1){
        const checks=['#eae6de','#91accb','#315d95','#f2eedf','#a7928e','#4f6786','#eee0bd','#8e778a','#d1c1ae']
        for(let i=0;i<8;i++)for(let j=0;j<5;j++){
          c.fillStyle=checks[(i*5+j*2)%9];c.fillRect(i*130,j*112,130,112)
          c.fillStyle='#ffffff2b';c.fillRect(i*130+114,j*112,16,112)
        }
      }else if(style===2){
        for(let i=0;i<13;i++)for(let j=0;j<7;j++){
          const x=i*82,y=j*82,a=(i+j)%2
          c.fillStyle=a?'#f0d8cc':['#930d1e','#692a32','#b33846','#2b2026'][(i+2*j)%4]
          c.fillRect(x,y,82,82)
          c.save();c.translate(x+41,y+41);c.rotate(pi/4)
          c.fillStyle=a?'#902336':'#f9e4d4'
          const q=a?35:13
          for(const [u,v] of a?[[0,0]]:[[-18,-18],[18,-18],[-18,18],[18,18]])c.fillRect(u-q/2,v-q/2,q,q)
          c.restore()
        }
      }else{
        c.lineWidth=style===3?11:6;c.strokeStyle='#f2f0ec'
        for(let i=-1;i<10;i++)for(let j=-1;j<7;j++){
          const x=i*132+(j%2)*66,y=j*98
          c.beginPath();c.moveTo(x,y-75);c.bezierCurveTo(x+11,y-24,x+61,y-61,x+66,y)
          c.bezierCurveTo(x+61,y+61,x+11,y+24,x,y+75);c.stroke()
          c.beginPath();c.moveTo(x,y-75);c.bezierCurveTo(x-11,y-24,x-61,y-61,x-66,y)
          c.bezierCurveTo(x-61,y+61,x-11,y+24,x,y+75);c.stroke()
          if(style===4){c.beginPath();c.arc(x,y,23,0,pi*2);c.stroke()}
        }
      }
      // Thread texture and soft side shading.
      c.fillStyle='#18182c16'
      for(let k=0;k<1024;k+=3)c.fillRect(k,0,1,512)
      c.fillStyle='#fff9ef20'
      for(let k=0;k<512;k+=3)c.fillRect(0,k,1024,1)
      const g=c.createLinearGradient(0,0,0,512)
      g.addColorStop(0,'#240d2244');g.addColorStop(.15,'#240d2200')
      g.addColorStop(.8,'#240d2200');g.addColorStop(1,'#240d2238')
      c.fillStyle=g;c.fillRect(0,0,1024,512)
    })
    return cloth
  }
  const textiles=[0,1,2,3,4].map(weave)
  function bedding(i:number,x:number,y:number,z:number,w:number,h:number,d:number,yaw=0){
    cushion(scene,textiles[i],x,y,z,w,h,d,yaw,i>2)
  }
  for(let i=0;i<3;i++){
    const z=-2.155-i*.954
    obstacle(1,z,1.96,.947)
    for(const x of [.073,1.928])for(const dz of [-.45,.45]){
      const high=x<1?.817:.482
      box(green,x,high/2,z+dz,.046,high,.043)
      box('#212b25',x,.027,z+dz,.052,.05,.048)
    }
    for(const d of [-.458,.458])box(green,1,.419,z+d,1.927,.074,.035)
    box('#14492f',1,.416,z,1.931,.043,.924)
    box(green,.073,.798,z,.054,.051,.924)
    for(let j=0;j<5;j++)box(green,.073,.609,z-.383+j*.19,.021,.368,.021)
    box(green,1.928,.465,z,.042,.048,.93)
    bedding(i,1,.524,z,1.86,.163,.916)
    shadow(1,z,3.9,1.77)
    shadow(.86,z,3.7,1.8,.008)
    if(i!==1){
      const col=i===0?'#d3847c':'#889989'
      const pillow=new T.SphereGeometry(1,32,22)
      const p=pillow.getAttribute('position')
      const inflate=(v:number)=>Math.sign(v)*Math.pow(Math.abs(v),.51)
      for(let k=0;k<p.count;k++){
        const x=inflate(p.getX(k)),y=inflate(p.getY(k)),v=inflate(p.getZ(k))
        p.setXYZ(k,.21*x,.085*y*(1-.085*Math.sin(17*v)*Math.abs(x))+.02*x*v,.36*v)
      }
      pillow.computeVertexNormals()
      const pillowX=i===2?.623:.354
      parts.add(pillow,col,pillowX,.678,z,1,1,1,(i-1)*.109)
      // Smaller matching red bolster against the head rail at 01:19.
      if(i===2){
        cushion(scene,textiles[2],.255,.762,z,.314,.308,.733,-.041,true)
        shadow(.255,z,.616,1.074,.612)
      }
      if(i===0)for(let j=0;j<29;j++){
        const a=rnd()*.302-.151,b=rnd()*.498-.249
        const h=.678+.086*Math.pow(1-a**4/.21**4-b**4/.36**4,.25)
        ball('#ebafa5',.354+a,h,z+b,.012,.004,.014)
      }
      shadow(pillowX,z,.794,1.084,.607)
    }
    if(i<2){
      for(let j=0;j<2;j++)bedding(3+i,1.61,.637+j*.048,z,.576-.03*j,.057,.816,-.036)
      shadow(1.6,z,1.3,1.17,.609)
    }
    const desk=-2.04-i*1.063
    box('#ac7043',3.285,.767,desk,.58,.046,1.019)
    panel(grain,3.285,.792,desk,.582,1.02,0,-half)
    for(const x of [3.036,3.532]){
      for(const dz of [-.468,.468])box('#555d60',x,.375,desk+dz,.038,.752,.038)
      box('#596368',x,.716,desk,.034,.054,.959)
    }
    box('#505253',3.534,.174,desk,.032,.039,.941)
    box('#747777',3.274,.375,desk,.475,.024,.89)
    obstacle(3.302,desk,.594,1.019)
    const cx=2.938+i*.021
    for(const dz of [-.194,.194]){
      box(iron,cx-.17,.43,desk+dz,.018,.858,.018,0,.078)
      box(iron,cx+.154,.219,desk+dz,.021,.44,.021,0,.068)
      box(iron,cx,.188,desk+dz,.343,.016,.017)
    }
    soft('#27262a',cx,.46,desk,.415,.052,.445)
    soft('#282629',cx-.206,.816,desk,.044,.197,.437)
    obstacle(cx,desk,.464,.446)
    shadow(3.106,desk,1.73,1.22)
  }
  // Heat pump, wall control, fan and clothesline.
  soft('#fafbfa',1.101,2.549,-4.454,1.03,.306,.248)
  box('#a6a69e',1.1,2.485,-4.33,.973,.006,.008)
  box('#20252a',1.1,2.445,-4.329,.889,.05,.015)
  for(let j=0;j<3;j++)box('#58626b',1.1,2.428+.017*j,-4.319,.87,.003,.021)
  for(const x of [1.472,1.493])ball('#adf879',x,2.508,-4.328,.006)
  box(white,1.855,1.248,-4.571,.126,.098,.025)
  box('#b35457',1.87,1.258,-4.554,.027,.036,.009)
  const brown='#472e2c'
  cyl(brown,1.78,2.858,-2.63,.016,.277)
  cyl(brown,1.78,2.939,-2.63,.038,.119,2)
  cyl(brown,1.78,2.68,-2.63,.095,.106,.35)
  ball(brown,1.78,2.621,-2.63,.133,.062,.133)
  const rotor=new T.Group()
  rotor.position.set(1.78,2.632,-2.63)
  for(let i=0;i<3;i++){
    const a=i*2*pi/3
    const wing=new T.Mesh(new T.BoxGeometry(.535,.012,.125),new T.MeshLambertMaterial({color:brown}))
    wing.position.set(.378*Math.cos(a),0,-.378*Math.sin(a))
    wing.rotation.set(.086,a,0,'YXZ');rotor.add(wing)
  }
  scene.add(rotor)
  parts.line('#333459',[3.595,-4.35],[2.057,-6.737],2.122,.005,.005)
  for(const t of [.12,.243,.365,.75,.828]){
    const x=3.595-1.538*t,z=-4.35-2.387*t
    box(t<.3?'#ffb958':'#68969b',x,2.105,z,.017,.062,.014,.37)
  }
  // Slatted metal security window looking towards the opposite block at night.
  const outside=paint(512,512,c=>{
    c.fillStyle='#20242d';c.fillRect(0,0,512,512)
    for(let i=0;i<5;i++)for(let j=0;j<5;j++){
      c.fillStyle='#11131b';c.fillRect(i*110,j*118,87,66)
      c.fillStyle=rnd()<.3?'#cfbb89':'#191c23'
      c.fillRect(i*110+2,j*118+6,81,59)
      c.fillStyle='#2e2c28';c.fillRect(i*110+44,j*118,5,64)
    }
    c.fillStyle='#38342c77'
    for(let i=0;i<512;i+=4){c.fillRect(i,0,.8,512);c.fillRect(0,i,512,.8)}
  })
  panel(outside,2.815,1.599,-6.889,1.29,1.44)
  for(let i=0;i<9;i++)box('#b7a686',2.169+i*.161,1.6,-6.845,i%4?.011:.044,1.48,.027)
  for(let i=0;i<11;i++)box('#ceb995',2.815,.88+i*.144,-6.821,1.326,i%10?.011:.046,.023)
  box('#504634',2.818,2.374,-6.697,1.443,.022,.024)
  hangCurtain(scene,curtainMaterial('maroon'),2.567,2.374,-6.697,0,.933,1.661,6)
  cyl('#282925',2.34,.168,-6.487,.144,.33,1.124)
  cyl('#484842',2.34,.344,-6.487,.171,.026)
  obstacle(2.34,-6.487,.322,.322)
  for(const [x,z] of [[2.807,-.486],[2.335,-4.93]])ball('#183b2e',x,.005,z,.264,.009,.374)
  // The wood bath door is held open in the alcove to keep the route accessible.
  for(const z of [-4.822,-5.703])box(teak,1.999,1.117,z,.162,2.234,.064)
  box(teak,1.999,2.182,-5.257,.16,.079,.938)
  box('#814927',2.126,1.086,-4.421,.046,2.146,.835)
  box('#7a421e',2.151,1.085,-4.421,.01,2.023,.755)
  for(let j=0;j<96;j++)box(j%2?'#844b27':'#874d27',2.158,1.09,-4.795+.008*j,.002,1.923*rnd(),.004)
  box(silver,2.216,1.05,-4.086,.018,.163,.025)
  for(const y of [.977,1.121])box(silver,2.18,y,-4.086,.068,.026,.025)
  obstacle(2.126,-4.421,.046,.835)
  const marble=tiles(5,5,true), dado=tiles(4,2,true)
  const porcelain=tiles(4,4)
  for(const [x,z,w,angle] of [[.965,-4.75,1.93,pi],[.965,-6.889,1.93,0],[.012,-5.818,2.144,half],[1.918,-6.31,1.18,-half]]){
    panel(dado,x,.366,z,w,.732,angle)
    panel(porcelain,x,1.665,z,w,1.865,angle)
  }
  panel(marble,.964,.006,-5.815,1.928,2.147,0,-half)
  box('#f5eee1',.965,2.725,-5.817,1.93,.069,2.14)
  cyl(white,1.012,2.672,-5.82,.102,.045)
  // Separate wet area and raised WC plinth.
  box('#99816d',.452,.064,-6.46,.905,.127,.848)
  panel(marble,.452,.129,-6.46,.905,.848,0,-half)
  box('#59575a',.238,.014,-5.828,.142,.009,.142)
  for(let k=0;k<6;k++)box(silver,.184+k*.021,.02,-5.828,.009,.009,.132)
  const china='#f6f8fc'
  soft(china,.472,.709,-6.752,.422,.462,.226)
  soft(china,.472,.949,-6.752,.448,.055,.246)
  cyl(silver,.47,.978,-6.707,.038,.017)
  soft(china,.472,.29,-6.498,.238,.315,.412)
  ball(china,.472,.423,-6.386,.201,.134,.276)
  ball('#c0c6c6',.472,.532,-6.386,.201,.034,.276)
  ball(china,.472,.556,-6.386,.213,.045,.288)
  obstacle(.472,-6.465,.463,.806)
  box('#e5dcd0',1.419,1.35,-6.827,.792,2.698,.143)
  soft(china,1.413,.816,-6.649,.612,.119,.178)
  // A revolved cross-section gives the basin an inset bowl and a rolled edge.
  const basin=new T.LatheGeometry([[0,.032],[.24,.04],[.61,.265],[.87,.45],[1,.875],[.992,.985],[.938,1.01],[.875,.972],[.736,.696],[.526,.413],[.217,.312],[0,.306]].map(([r,y])=>new T.Vector2(r,y)),48)
  parts.add(basin,china,1.413,.689,-6.49,.309,.202,.225)
  shadow(1.413,-6.515,1.19,1,.011)
  ball(silver,1.41,.754,-6.491,.029,.005,.026)
  cyl('#dededb',1.416,.531,-6.535,.038,.336)
  box(silver,1.412,.37,-6.651,.07,.067,.283)
  const pipe=(color:string,r:number,points:number[][])=>{
    const curve=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)))
    parts.add(new T.TubeGeometry(curve,32,r,10),color,0,0,0)
  }
  pipe(silver,.016,[[1.41,.876,-6.68],[1.41,1.043,-6.68],[1.41,1.105,-6.645],[1.41,1.116,-6.56],[1.41,1.068,-6.52]])
  pipe(china,.012,[[.074,.83,-6.112],[.143,.337,-6.233],[.188,.265,-6.364],[.22,.298,-6.557],[.233,.492,-6.861]])
  soft(china,.072,.858,-6.112,.032,.166,.039)
  soft(china,.076,.932,-6.078,.038,.05,.089)
  cyl(silver,1.41,.893,-6.68,.042,.082)
  box(silver,1.417,.93,-6.68,.186,.02,.021)
  shadow(.471,-6.496,.959,.783,.134)

  cyl(silver,1.41,1.071,-6.521,.021,.03)
  obstacle(1.413,-6.575,.652,.6)
  box(silver,1.412,1.527,-6.725,.635,.793,.062)
  mirror(1.412,1.527,-6.688,.583,.741,0)
  box('#1e272a',1.412,2.217,-6.739,.64,.423,.091)
  for(let i=0;i<4;i++)box('#555758',1.412,2.122+i*.071,-6.682,.602,.057,.016,0,0,.62)
  for(const z of [-5.218,-5.358]){
    ball(silver,.037,.89,z,.046)
    box(silver,.081,.89,z,.085,.028,.027)
  }
  soft(silver,.126,.89,-5.291,.044,.054,.201)
  box(silver,.187,.874,-5.29,.142,.036,.039)
  box(silver,.145,2.236,-5.29,.253,.028,.031)
  ball(silver,.24,2.199,-5.29,.093,.028,.097,.53)
  for(let i=0;i<10;i++){
    const a=i*pi/5
    ball('#415665',.253+.058*Math.cos(a),2.173+.034*Math.cos(a),-5.29+.062*Math.sin(a),.004)
  }
  soft(silver,.093,1.26,-5.715,.152,.021,.401)
  soft(white,.115,1.299,-5.615,.092,.063,.13)
  soft('#f8a99f',.115,1.338,-5.615,.067,.019,.104)
  cyl('#439978',.098,1.364,-5.804,.041,.183)
  cyl(iron,.096,1.475,-5.804,.013,.051)
  box(iron,.096,1.509,-5.831,.025,.012,.082)
  for(const x of [.32,.87])box(silver,x,1.69,-4.818,.026,.029,.116)
  box(silver,.595,1.69,-4.876,.613,.022,.022)
  soft('#2252a9',.665,1.497,-4.883,.208,.406,.042)
  cyl('#299bc8',.487,.167,-4.974,.141,.314,.87)
  cyl('#68d5ef',.487,.037,-4.974,.163,.032)
  cyl('#485861',.191,.151,-4.961,.119,.298,1.19)
  cyl('#1f363a',.191,.302,-4.961,.123,.008)
  cyl('#cdbeaf',.899,.149,-4.976,.141,.289,.82)
  obstacle(.511,-4.971,1.071,.311)
  scene.add(parts.finish(false))
  const plane=new T.PlaneGeometry()
  for(const [map,matrices] of panels){
    const alpha=transparent.has(map)
    const material=new T.MeshBasicMaterial({map,transparent:alpha,depthWrite:!alpha,side:T.FrontSide})
    material.forceSinglePass=true
    const batch=new T.InstancedMesh(plane,material,matrices.length)
    matrices.forEach((matrix,i)=>batch.setMatrixAt(i,matrix))
    scene.add(batch)
  }
  panels.clear()
  function canMove(x:number,z:number){
    if(x<.164||x>3.432||z< -6.51||z> -.167)return false
    return !blocks.some(([x0,z0,x1,z1])=>x>x0&&x<x1&&z>z0&&z<z1)
  }
  function update(dt:number,_x:number,_z:number){rotor.rotation.y+=dt*4.139}
  const spawn:[number,number]=[2.422,-1.253]
  const exit:[number,number]=[2.808,-.22]
  return {scene,spawn,exit,yaw:-.253,canMove,update}
}
