import * as T from 'three'
import { Parts, paint } from './geometry.ts'
import { randomSequence } from './data.ts'
import { beds, benches, bins, javaSolids, partitions, shadeTrees, stalls, tables } from './javaLayout.ts'
import type { Plant } from './vegetation.ts'

declare const __JAVA_PHOTOS__: string

const half = Math.PI/2, cream = '#efe7d5', iron = '#494643', lime = '#f4cf20'
const shops: Record<string,[title:string, background:string, letters:string, detail:string]> = {
  Sharjah: ['Sharjah','#fff6ec','#b21d28','Fresh Juices'],
  Chocomans: ['Chocomans','#5a3025','#ffecca','CAKES    •    BAKES    •    DESSERTS'],
  Biryani: ['BIRYANI HOUSE','#801b17','#ffe992','INDIAN    CHINESE    TANDOOR'],
  Nutty: ['Nutty','#fff3de','#2e8650','The Shake Shop'],
  Latha: ['LATHA','#ba201f','#ffffff','SUPER MARKET'],
  Evergreen: ['EVERGREEN','#224735','#ffffff','PURE VEG'],
  Amul: ['Amul','#ee9a0e','#ffffff',''],
  Fresh: ['FRESH JUICE','#d32223','#ffffff',''],
  Dosa: ['DOSA','#147151','#ffffe2','SOUTH INDIAN'],
  Desserts: ['Shakes & Desserts','#fff5d8','#a03b36',''],
  Zinger: ['Zinger','#471b13','#fff6de',''],
  Subway: ['SUBWAY','#008447','#ffe029',''],
  Yuris: ['YURIS FOODS','#853e2e','#fff1bd',''],
  'Sunny Days':['SUNNY DAYS','#ee6e2e','#ffffff',''],
  Google: ['GOOGLE','#162922','#fc5140','FOOD PARK'],
  Java: ['JAVA','#193328','#ffffe7','FOOD COURT'],
  Foodking: ['Foodking','#f1e6cd','#b94138',''],
  Bins: ['NEVER MIX DRY AND WET WASTE','#225449','#ffffff','WET WASTE                 DRY WASTE'],
  AmulCase: ['Amul','#103f82','#ffffff','ICE CREAM'],
  Menu: ['MENU','#293c38','#ffffff',''],
  Notice: ['ATTENTION STUDENTS','#f1f4f0','#ad241c',''],
  Gallery: ['DESSERTS','#53372a','#e8cd8a',''],
  Mural: ['','#223552','',''],
  Mosaic: ['','#d0a079','',''],
  Cones: ['ICE CREAM CONES','#fbfaf1','#c12e23',''],
}

// One indexed texture batch for all signs, murals, cabinets and notices.
// Standalone builds without local tour media still have the painted versions.
function surfaces(){
  const rand=randomSequence(4302), ids=Object.keys(shops)
  const width=512,height=224,cols=4,rows=Math.ceil(ids.length/cols)
  const origin=(i:number)=>[i%cols*width,Math.floor(i/cols)*height]
  const atlas=paint(width*cols,height*rows,c=>{
    ids.forEach((id,i)=>{
      const [title,base,ink,sub]=shops[id]
      const [x,y]=origin(i)
      c.save();c.translate(x,y);c.beginPath();c.rect(0,0,width,height);c.clip()
      c.fillStyle=base;c.fillRect(0,0,width,height)
      const label=(line:string,y:number,size:number,color:string)=>{
        c.fillStyle=color;c.font='bold '+size+'px '+(['Amul','Zinger','Sharjah','Chocomans'].includes(id)?'Georgia,serif':'Arial,sans-serif')
        c.textAlign='center';c.textBaseline='middle';c.fillText(line,256,y,472)
      }
      label(title,sub?87:112,sub?110:128,ink)
      if(sub)label(sub,175,45,id==='Google'?'#a7f988':ink)
      if(id==='Menu'||id==='Notice'){
        c.fillStyle=base;c.fillRect(0,0,width,height)
        label(title,29,34,ink)
        ;(id==='Menu'?['Sandwiches       Fries','Masala Tea    •    Coffee','Lime Soda      Fresh Juice','Milk Shakes    Desserts']:['Keep our campus clean','Please use the bins','Separate wet and dry waste','Thank you']).forEach((line,j)=>label(line,72+j*39,26,id==='Menu'?cream:iron))
      }
      if(id==='Mosaic'||id==='Mural'){
        for(let k=0;k<(id==='Mosaic'?490:21);k++){
          c.save();c.translate(rand()*512,rand()*224);c.rotate(rand()*2-1)
          c.fillStyle=(id==='Mosaic'?['#936344','#fff0c5','#fdf3e9','#deab78']:['#fcde00','#f55920','#f6d92e','#3274b1'])[k%4]
          if(id==='Mosaic')c.fillRect(-12,-12,24,24)
          else {c.fillRect(-150,-9,300,18);c.strokeRect(-150,-9,300,18)}
          c.restore()
        }
      }
      if(id==='Gallery'){
        c.fillStyle='#362823';c.fillRect(0,0,512,224)
        for(let r=0;r<3;r++){
          c.fillStyle='#e2d9ca';c.fillRect(0,r*74+64,512,8)
          for(let j=0;j<8;j++){
            c.fillStyle=['#f4d886','#733828','#cc795d'][Math.floor(rand()*3)]
            c.fillRect(j*62+17,r*74+39,43,25)
            c.fillStyle=cream;c.fillRect(j*62+17,r*74+35,43,6)
          }
        }
      }
      if(id==='Cones'){
        c.fillStyle=base;c.fillRect(0,0,512,224);label(title,28,36,ink)
        for(let j=0;j<4;j++){
          const x=106+j*100
          c.fillStyle='#c57c3e';c.beginPath();c.moveTo(x-38,105);c.lineTo(x+38,105);c.lineTo(x,194);c.fill()
          c.fillStyle=['#f4858b','#ddbe79','#895043','#a2cf8a'][j]
          c.beginPath();c.arc(x,94,42,0,Math.PI*2);c.fill()
        }
      }
      const fade=c.createLinearGradient(0,0,0,height)
      fade.addColorStop(0,'#281d1845');fade.addColorStop(.34,'#faf4dd10');fade.addColorStop(1,'#3c251720')
      c.fillStyle=fade;c.fillRect(0,0,width,height)
      c.restore()
    })
  })
  if(typeof __JAVA_PHOTOS__==='string'&&__JAVA_PHOTOS__){
    new T.ImageLoader().load(__JAVA_PHOTOS__,image=>{
      const c=(atlas.image as HTMLCanvasElement).getContext('2d')!
      ;['Sharjah','Chocomans','Biryani','Nutty','Latha','Mural','Gallery','Mosaic'].forEach((id,i)=>{
        const [x,y]=origin(ids.indexOf(id))
        c.drawImage(image,(i%2)*width,Math.floor(i/2)*height,width,height,x,y,width,height)
      })
      atlas.needsUpdate=true
    })
  }
  const vertices:number[]=[],uv:number[]=[],indices:number[]=[]
  function panel(id:string,x:number,y:number,z:number,w:number,h:number,yaw=0){
    const [px,py]=origin(ids.indexOf(id)),i=vertices.length/3
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      vertices.push(x+(u-.5)*Math.cos(yaw)*w,y+(v-.5)*h,z-(u-.5)*Math.sin(yaw)*w)
      uv.push((px+3+u*(width-6))/(width*cols),1-(py+3+(1-v)*(height-6))/(height*rows))
    }
    indices.push(i,i+1,i+2,i,i+2,i+3)
  }
  function mesh(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals()
    const mesh=new T.Mesh(g,new T.MeshLambertMaterial({map:atlas,emissiveMap:atlas,emissive:0x484843}))
    mesh.receiveShadow=true
    return mesh
  }
  return {panel,mesh}
}

export function javaPlants():Plant[]{
  const rand=randomSequence(1982)
  const plants:Plant[]=shadeTrees.map(([x,z,height])=>({kind:'tree',treeWell:true,x,z,height,width:height*(z> -20?1.02:.79)}))
  for(const [x,z,w] of beds){
    for(let i=0;i<16;i++)plants.push({kind:'bush',x:x+(i-7.5)*w/16,z:z+.5-rand(),height:1.3+rand()*.7,width:2})
    for(let i=-1;i<=1;i++)plants.push({kind:'palm',x:x+5.6*i,z:z+.22,height:6.1+rand()*2.1})
  }
  return plants
}

function paving(root:T.Group){
  const rand=randomSequence(423)
  const stone=paint(512,512,c=>{
    c.fillStyle='#746c60';c.fillRect(0,0,512,512)
    for(let row=-1;row<16;row++)for(let col=-1;col<8;col++){
      const x=64*col+32*(row&1),y=32*row
      const g=158+Math.floor(rand()*43)
      c.fillStyle=col===2&&row>3&&row<12?'rgb('+g+','+(g-55)+','+(g-63)+')':'rgb('+(g+6)+','+g+','+(g-10)+')'
      c.fillRect(x+1,y+1,62,30)
      c.fillStyle='#fcf8e456';c.fillRect(x+2,y+1,60,2)
      c.fillStyle='#31271938';c.fillRect(x+2,y+29,60,2)
    }
    for(let j=0;j<26000;j++){
      c.fillStyle=rand()>.7?'#fffcec24':'#39281914';c.fillRect(rand()*512,rand()*512,1+2*rand(),2)
    }
  })
  stone.wrapS=stone.wrapT=T.RepeatWrapping;stone.repeat.set(21,23)
  const slab=new T.PlaneGeometry(44,47).rotateX(-half)
  const floor=new T.Mesh(slab,new T.MeshLambertMaterial({map:stone}))
  floor.position.set(53.5,.024,-38.85);floor.receiveShadow=true;root.add(floor)
  const shade=paint(768,768,c=>{
    c.scale(768/44,768/47);c.translate(-31.5,62.35)
    c.fillStyle='#221f1716'
    for(const [x,z,w,d] of javaSolids){
      for(const r of [.08,.25,.5,.9]){
        c.beginPath();c.roundRect(x-w/2-r,z-d/2-r,w+2*r,d+2*r,r);c.fill()
      }
    }
    c.fillStyle='#28201735';c.fillRect(48,-50,14,20)
    for(const [x,z] of shadeTrees){
      const g=c.createRadialGradient(x,z,0,x,z,5)
      g.addColorStop(0,'#11180968');g.addColorStop(1,'#18200600');c.fillStyle=g;c.fillRect(x-5,z-5,10,10)
    }
  })
  const overlay=new T.Mesh(slab,new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}))
  overlay.position.copy(floor.position);root.add(overlay)
}

export function createJava(){
  const p=new Parts(), box=p.box.bind(p), rand=randomSequence(4301)
  const {panel,mesh}=surfaces()
  paving(p.root)
  for(const [name,x,z,width,yaw,depth] of stalls){
    const cos=Math.cos(yaw),sin=Math.sin(yaw),w=width/2
    const wall=shops[name][1], retail=name==='Latha'||name==='Yuris'
    const block=(c:string,u:number,y:number,v:number,dx:number,dy:number,dz:number,tilt=0)=>
      box(c,x+u*cos+v*sin,y,z-u*sin+v*cos,dx,dy,dz,yaw,0,tilt)
    const face=(id:string,u:number,y:number,v:number,dx:number,dy:number)=>
      panel(id,x+u*cos+v*sin,y,z-u*sin+v*cos,dx,dy,yaw)
    block('#aba498',0,.09,-depth/2+.54,width,.18,depth+1.08)
    block('#ded3be',0,.182,.46,width,.03,1.16)
    block('#cdc5b4',0,1.66,-depth+.12,width,3.28,.24)
    block('#322e27',0,1.5,-2.26,width-.13,2.86,.12)
    block('#634d3c',0,.27,-depth-.013,width,.44,.047)
    for(let u=-w+.08;u<w-.02;u+=.208)block('#b2a892',u,1.76,-depth-.014,.043,2.86,.032)
    block('#f5e6bf',0,3.11,-depth/2,width,.13,depth)
    for(const s of [-1,1]){
      block('#cac1ac',s*(w-.093),1.65,-depth/2,.18,3.25,depth)
      block(wall,s*(w-.29),1.68,-.05,.56,2.96,.19)
      block('#afa899',s*(w-.59),1.68,-.04,.057,3,.155)
      block(iron,s*(w-.28),2.74,.54,.05,.06,1.34)
      if(name==='Sunny Days'||name==='Yuris'){
        for(let j=.1;j<depth;j+=.152)block('#b1aa9d',s*w,1.76,-j,.025,2.85,.026)
        block('#846350',s*w,.298,-depth/2,.041,.137,depth)
      }
    }
    block('#797971',0,3.31,-depth/2+.46,width,.124,depth+1.56,.052)
    for(let i=-w+.06;i<w;i+=.21)block('#a19e92',i,3.39,-depth/2+.46,.048,.045,depth+1.56,.052)
    block('#d7d2c5',0,2.807,.66,width-.04,.949,.234)
    face(name,0,2.81,.782,width-.1,.893)
    if(name==='Yuris'||name==='Sharjah'||name==='Dosa'){
      block('#3e423e',0,2.483,.944,width-.14,.046,.721,.33)
      for(let i=-w+.083;i<w-.263;i+=.411)block('#e5dcc4',i,2.51,.944,.193,.025,.72,.33)
    }
    block('#494745',0,2.36,.64,width,.055,.27)
    block('#fff6c3',0,2.241,-.35,width*.63,.08,.12)
    if(name==='Sunny Days'||name==='Biryani'){
      block(name==='Sunny Days'?'#93908c':'#76362a',0,1.22,-.18,width-1,2.15,.083)
      for(let i=0;i<24;i++)block('#42372d',0,.25+i*.089,-.13,width-1,.014,.02)
      continue
    }
    block('#867c6e',0,.592,-.48,width-1.02,.87,.86)
    block(wall,0,.655,-.034,width-1.14,.765,.065)
    block('#d8d1bd',0,1.062,-.413,width-1.01,.088,.963)
    block('#6d6258',0,.242,-.031,width-1.13,.125,.075)
    const sweets=name==='Amul'||name==='Chocomans'||name==='Desserts'
    if(sweets){
      block('#867f76',0,1.343,-.39,width*.56,.583,.8)
      face('Gallery',0,1.348,.021,width*.55,.532)
      block('#e6ddc8',0,1.666,-.39,width*.56+.05,.066,.83)
      face(name==='Amul'?'AmulCase':name,0,.674,.004,width*.55,.682)
    }
    face('Menu',w-.294,1.66,.054,.496,.591)
    if(retail){
      for(let j=-2;j<=2;j++){
        const u=j*.7
        for(let k=0;k<3;k++){
          const y=1.273+.249*k
          block('#746c60',u,y,-.36,.66,.034,.484)
          for(let r=-1;r<=1;r++){
            block(['#bc4436','#dfb33f','#427785'][r+1],u+r*.194,y+.11,-.296,.165,.163,.173)
            block('#f6e3be',u+r*.194,y+.11,-.206,.151,.044,.016)
          }
        }
      }
    }
    if(name==='Amul'){
      block('#0d4077',-w+.231,1.12,.125,.53,1.86,.116)
      face('AmulCase',-w+.231,1.55,.192,.494,.421)
      face('Cones',-w+.231,.973,.192,.494,.63)
    }
    const pack=['#edb536','#9d2518','#21664c','#246fb5','#dc643c','#b6ad8d']
    for(let i=0;i<3;i++){
      block('#816854',0,1.025+i*.43,-1.87,width-1,.052,.46)
      for(let j=0;j<16;j++){
        const h=.17+rand()*.185
        const u=(j-7.5)*(width-1.1)/16
        if(retail||name==='Amul'||name==='Nutty'||name==='Chocomans'){
          block(pack[Math.floor(rand()*pack.length)],u,1.05+i*.43+h/2,-1.793,.19,h,.16)
          block('#ebd5b1',u,1.05+i*.43+h*.53,-1.71,.16,.066,.01)
        }else if(j%3===1){
          block('#b5b3a1',u,1.123+i*.43,-1.783,.34,.14,.26)
          block('#d5d2c5',u,1.197+i*.43,-1.783,.372,.02,.301)
        }
      }
    }
    for(let i=0;i<4;i++){
      const u=-w+.79+.17*i
      p.cyl(['#e59a2b','#b43815','#e6e2d2','#8b9888'][i],x+cos*u-.27*sin,1.228,z-sin*u-.27*cos,.067,.24,1,8)
    }
    if(name==='Amul'||name==='Latha'||name==='Nutty'){
      for(let i=-2;i<=2;i++)face('Cones',1.08*i,2.22,.825,.312,.41)
    }
  }

  // Foodking. Low wall, tiled inset and a wire screen right up to the eaves.
  const screen=paint(64,64,c=>{
    c.fillStyle='#6c5a46'
    for(let i=0;i<64;i+=8){c.fillRect(i,0,1.24,64);c.fillRect(0,i,64,1.24)}
  })
  screen.wrapS=screen.wrapT=T.RepeatWrapping;screen.anisotropy=2
  const screens:number[]=[],uv:number[]=[],ix:number[]=[]
  for(const [x,z,w,d] of partitions){
    const yaw=w>d?0:half,length=Math.max(w,d)
    const n=Math.ceil(length/2.55)
    box('#b3a693',x,.145,z,w+.008,.28,d+.008)
    box(cream,x,.87,z,w,1.34,d)
    box('#f9f6f3',x,1.526,z,w+.07,.084,d+.07)
    box('#8d7565',x,2.97,z,w,.09,d)
    const cos=Math.cos(yaw),sin=Math.sin(yaw)
    for(let k=0;k<=n;k++){
      const u=length*(k/n-.5),xx=x+u*cos,zz=z-u*sin
      box('#877967',xx,2.29,zz,.077,1.56,.077)
      if(k===n)continue
      const width=length/n,centerX=xx+width/2*cos,centerZ=zz-width/2*sin
      for(const side of [-1,1]){
        const facing=side>0?yaw:yaw+Math.PI
        box('#b68c54',centerX+side*.1*sin,.841,centerZ+side*.1*cos,width,.86,.017,yaw)
        panel(z===-30&&side===1?'Mural':'Mosaic',centerX+side*.111*sin,.842,centerZ+side*.111*cos,width-.017,.724,facing)
      }
    }
    const i=screens.length/3
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      screens.push(x+cos*(u-.5)*length,1.56+v*1.43,z-sin*(u-.5)*length)
      uv.push(u*length*2.65,v*3.8)
    }
    ix.push(i,i+1,i+2,i,i+2,i+3)
  }
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(screens,3))
  geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setIndex(ix);geom.computeVertexNormals()
  p.root.add(new T.Mesh(geom,new T.MeshLambertMaterial({map:screen,side:T.DoubleSide,transparent:true,depthWrite:false})))
  for(const s of [-1,1]){
    box('#9b4935',55+s*3.7,3.95,-40,7.77,.118,20.98,0,-s*.245)
    for(let k=0;k<92;k++){
      box(k%3?'#c86043':'#b95536',55+s*3.7,4.021,-50.4+k*.228,7.72,.067,.081,0,-s*.245)
    }
    box('#8b4230',55+s*7.45,3.01,-40,.104,.23,21)
    for(let z=-49.7;z< -29;z+=3.25){
      box('#624533',55+s*3.7,3.793,z,7.7,.118,.124,0,-s*.245)
      box(iron,55,2.96,z,14.2,.082,.081)
      box('#fffce2',55+s*3.48,2.89,z,1.6,.075,.096)
    }
    const triangle=new T.Shape().moveTo(-7,0).lineTo(0,1.85).lineTo(7,0).closePath()
    p.add(new T.ExtrudeGeometry(triangle,{depth:.116,bevelEnabled:false}),'#b85838',55,2.99,-40+s*10-.058)
  }
  box('#ac4832',55,4.94,-40,.21,.18,21.1)
  // Curved shelter over the west door, including the semicircular fascia.
  const awning=new T.CylinderGeometry(1.88,1.88,2.92,24,1,true,Math.PI*.5,Math.PI)
  awning.rotateZ(half);awning.rotateX(half)
  const canopy=new T.Mesh(awning,new T.MeshLambertMaterial({color:'#85887f',side:T.DoubleSide}))
  canopy.scale.y=.45;canopy.position.set(46.87,2.55,-33.5);canopy.castShadow=true;p.root.add(canopy)
  const head=new T.Shape().moveTo(-1.88,0).absellipse(0,0,1.88,.83,Math.PI,0,true,0).closePath()
  p.add(new T.ExtrudeGeometry(head,{depth:.089,bevelEnabled:false}),cream,45.47,2.55,-33.5,1,1,1,-half)
  panel('Foodking',45.365,2.87,-33.5,2.43,.49,-half)
  for(const z of [-35.37,-31.63])box(iron,46.92,2.552,z,3.03,.098,.065)
  box('#d8d0be',47.54,1.31,-30.9,.95,2.57,1.8)
  box('#6e6860',47.54,2.587,-30.9,1.14,.078,1.94)
  box('#685247',47.54,.154,-30.9,.987,.24,1.82)
  for(let j=0;j<4;j++)box('#bdb3a3',47.54,.37+j*.291,-30.9,.971,.019,1.82)
  panel('Menu',47.059,1.83,-30.9,1.29,.764,-half)
  panel('Notice',53.74,2.004,-29.872,1.064,.92)
  panel('Notice',47.867,1.936,-41.26,1.298,.89,-half)
  // Basins and taps against the longer western wall.
  box('#ded9cc',47.6,.79,-48,.8,.33,2.85)
  for(const z of [-47.2,-48,-48.8]){
    box('#8b8980',47.6,.963,z,.541,.044,.66)
    box('#aaaaa8',47.83,1.145,z,.046,.383,.046)
    box('#c3c2bb',47.727,1.335,z,.24,.038,.038)
    box('#d8d5cf',47.7,.363,z,.11,.751,.11)
  }
  for(const [x,z,w] of tables){
    box('#754637',x,.79,z,w,.083,.846)
    box('#f1d6aa',x,.84,z,w,.032,.846)
    for(const s of [-1,1]){
      box('#9d9991',x+s*.89,.413,z,.118,.793,.658)
      for(const u of [-.87,0,.87]){
        const c=rand()>.47?'#d04931':'#91332a'
        const xx=x+u,zz=z+s*.828
        box(c,xx,.466,zz,.48,.065,.489)
        box(c,xx,.729,zz+s*.236,.48,.544,.057,0,0,s*.09)
        for(const i of [-1,1])for(const j of [-1,1])box(c,xx+.199*i,.247,zz+.169*j,.041,.456,.049)
      }
    }
  }
  for(const [x,z,w,d] of benches){
    const yaw=d>w?half:0
    box('#dad3bf',x,.298,z,3.67,.49,.409,yaw)
    box('#f7f2e4',x,.659,z,4,.183,.6,yaw)
    box('#ae775c',x,.754,z,4,.026,.6,yaw)
    for(const s of [-1,1])box(cream,x+s*1.75*Math.cos(yaw),.336,z-s*1.75*Math.sin(yaw),.256,.62,.55,yaw)
  }
  for(const [x,z,a] of bins){
    for(const s of [-1,1]){
      const xx=x+s*.313*Math.cos(a),zz=z-s*.313*Math.sin(a)
      p.cyl(s===1?'#214ab0':'#256d52',xx,.425,zz,.226,.57,1.22,10)
      p.cyl('#2f2d30',xx,.72,zz,.288,.16,1,10)
      p.cyl('#141515',xx,.806,zz,.241,.015,1,10)
      for(const j of [-1,1])box(iron,x+s*.572*Math.cos(a)+j*.24*Math.sin(a),.327,z-s*.572*Math.sin(a)+j*.24*Math.cos(a),.033,.598,.033,a)
    }
    box(iron,x,.153,z,1.23,.064,.502,a)
    panel('Bins',x+.317*Math.sin(a),.455,z+.317*Math.cos(a),1.23,.231,a)
  }
  for(const [x,z] of shadeTrees){
    box('#d5d2be',x,.097,z,1.043,.16,1.043)
    box('#74523e',x,.179,z,.856,.03,.856)
  }
  for(const [x,z,w,d] of beds){
    box('#d1cdbf',x,.219,z,w,.452,d)
    for(let i=0;i<10;i++){
      box('#97937a',x-w/2+w*(i+.5)/10,.081,z+d/2,.017,.15,.04)
      box('#e8e0ca',x-w/2+w*(i+.5)/10,.46,z+d/2-.056,w/10-.016,.03,.137)
    }
    box('#504533',x,.445,z,w-.26,.091,d-.24)
    for(const s of [-1,1])box('#d6b538',x+s*(w/2-.545),.228,z+d/2,.099,.44,.03)
  }
  // MG Road guard post, low barrier, notice board and entrance pillars.
  for(const [x,z] of [[56.4,-15.6],[49.9,-16.6]]){
    box('#914d32',x,1.12,z,.49,2.24,.49);box('#d2b591',x,2.23,z,.54,.131,.54)
    for(let j=0;j<14;j++)box('#ad7854',x,.112+j*.147,z,.503,.018,.503)
  }
  for(const s of [-1,1]){
    box('#b89228',49.75+s*.43,1.91,-15.3,1.09,.075,1.62,0,-s*.551)
    for(const side of [-1,1])box(lime,49.75+s*.614,.865,-15.3+side*.634,.047,1.73,.047)
  }
  box('#e8ac27',49.75,1.19,-15.3,1.28,.087,1.3)
  box('#2776b0',49.75,.825,-15.31,.991,.475,.921)
  box('#ae8c47',49.75,.56,-15.31,1.13,.063,1.045)
  for(const s of [-1,1]){
    box(lime,49.75+s*.32,.295,-14.67,.045,.65,.046,0,s*.49)
    box(lime,49.75+s*.623,1.222,-15.31,.036,.079,1.29)
  }
  box('#584539',49.75,1.562,-15.75,.79,.42,.079)
  box('#236796',49.75,1.579,-15.694,.67,.285,.018)
  box(cream,49.75,1.222,-15.22,.453,.024,.375)
  box('#fdcf54',49.75,.49,-15.28,1.17,.085,1.08)
  box('#7c715f',50.715,.842,-16.64,.055,1.694,.068)
  box(cream,50.715,1.385,-16.58,1.022,1.293,.065)
  panel('Notice',50.715,1.41,-16.54,.934,1.166)
  for(const x of [46.3,47.76,49.22])box('#bfbab0',x,.53,-13.03,.046,.962,.046)
  box('#ded9ca',47.76,.978,-13.03,3.03,.057,.055)
  p.cyl('#d65b31',48.85,.36,-12.79,.187,.681,.17,12)
  p.cyl('#f6e8ce',48.85,.416,-12.79,.109,.106,.8,12)
  box('#994433',48.85,.034,-12.79,.398,.066,.398)
  box('#8d7c61',57.83,2.37,-13.93,.089,4.78,.089)
  box(cream,57.83,3.71,-13.82,3.35,1.347,.102)
  panel('Java',57.83,3.713,-13.76,3.281,1.285)
  // Thin utility runs over the court.
  p.line('#322c27',[37,-28],[48,-35],3.16,.016,.013)
  p.line('#322c27',[61,-29],[69,-22],3.29,.016,.013)
  p.line('#322c27',[65,-57],[52,-49],3.535,.016,.013)
  const root=p.finish()
  root.add(mesh())
  root.name='Java Green food court'
  return root
}
