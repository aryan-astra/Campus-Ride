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
  Java: ['JAVA','#ebe9de','#303b31','FOOD COURT'],
  Foodking: ['Foodking','#f1e6cd','#b94138',''],
  Bins: ['NEVER MIX DRY AND WET WASTE','#225449','#ffffff','WET WASTE                 DRY WASTE'],
  AmulCase: ['Amul','#103f82','#ffffff','ICE CREAM'],
  Menu: ['MENU','#293c38','#ffffff',''],
  Notice: ['ATTENTION STUDENTS','#f1f4f0','#ad241c',''],
  Gallery: ['DESSERTS','#53372a','#e8cd8a',''],
  Mural: ['','#223552','',''],
  Mosaic: ['','#d0a079','',''],
  Cones: ['ICE CREAM CONES','#fbfaf1','#c12e23',''],
  BottleCase: ['','#3d4754','',''],
  DryGoods: ['','#362e26','',''],
  Fruit: ['','#203625','',''],
  AmulPoster: ['','#19588a','',''],
  Chips: ['','#e5d6b5','',''],
  Tiling: ['','#e4dfd3','',''],
  NoDrugs: ['','#e6e6e1','',''],
  Solar: ['','#eea000','',''],
  Shutter: ['','#aca393','',''],
  Plinth: ['','#c4b8a5','',''],
  Queens: ['QUEENS COURT','#54256b','#f2e5ac',''],
  Coke: ['','#ac291e','',''],
  Pizza: ['','#f1eed6','',''],
  Awning: ['','#9b1722','',''],
}

// One indexed texture batch for all signs, murals, cabinets and notices.
// Standalone builds without local tour media still have the painted versions.
function surfaces(){
  const rand=randomSequence(4302), ids=Object.keys(shops)
  const width=512,height=224,cols=4,rows=Math.ceil(ids.length/cols)+1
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
      if(id==='Amul'||id==='AmulCase'){
        c.fillStyle=id==='Amul'?'#df9511':'#154271';c.fillRect(0,0,512,224)
        const bilingual=id==='Amul'
        c.fillStyle='#fffbec';c.font='bold 90px Georgia,serif'
        c.textAlign='center';c.fillText('Amul',bilingual?133:256,bilingual?119:85,209)
        if(bilingual){
          c.font='bold 62px sans-serif';c.fillText('அமுல்',365,119,206)
          c.strokeStyle='#fcda76';c.lineWidth=2;c.strokeRect(4,7,504,210)
        }else{
          label('ICE CREAM',180,36,cream)
        }
      }
      if(id==='Coke'){
        c.beginPath();c.moveTo(0,166);c.bezierCurveTo(160,73,366,267,512,115)
        c.strokeStyle='#f2efcf';c.lineWidth=26;c.stroke()
        c.font='italic bold 72px Georgia,serif';c.textAlign='center'
        c.fillStyle='#fff7e3';c.fillText('Coca-Cola',256,103)
      }
      if(id==='Pizza'){
        c.strokeStyle='#50684a';c.lineWidth=8;c.strokeRect(13,11,486,202)
        label('LONGLIVE',77,68,'#a3251d')
        label('PIZZA',155,59,'#21704c')
      }
      if(id==='BottleCase'||id==='DryGoods'){
        // Shelf faces stay in the shared atlas. Caps, shoulders, necks and
        // label reflections remain visible without a mesh per product.
        for(let j=0;j<4;j++){
          const top=j*56
          const tray=c.createLinearGradient(0,top,0,top+56)
          tray.addColorStop(0,'#11151b');tray.addColorStop(1,'#473428')
          c.fillStyle=tray;c.fillRect(0,top,512,56)
          let x=2
          while(x<503){
            const drinks=id==='BottleCase'
            const color=['#31834a','#ac2319','#ffa827','#456c83','#375f39','#bcc7ca','#477dc0','#de8e23'][Math.floor(rand()*8)]
            const w=drinks?13+rand()*6:19+rand()*14
            const h=drinks?36+rand()*10:22+rand()*16
            const n=1+Math.floor(rand()*6)
            for(let k=0;k<n&&x<505;k++){
              const y=top+51-h
              if(drinks){
                c.fillStyle=['#46795c','#34272b','#714633','#7e8764'][j]
                c.beginPath();c.roundRect(x,y+8,w-2,h-8,3);c.fill()
                c.fillRect(x+w*.31,y+3,w*.28,9)
                c.fillStyle=color;c.fillRect(x+w*.25,y,w*.38,4)
              }else{
                c.fillStyle=color;c.fillRect(x,y,w-2,h)
                c.fillStyle='#f3c548';c.fillRect(x,y+1,w-2,2)
              }
              c.fillStyle=drinks?color:'#e9dbb4'
              c.fillRect(x,y+.368*h,w-2,.353*h)
              c.fillStyle=drinks?'#f2efe4':'#453423';c.fillRect(x+2,y+.48*h,w-7,2)
              c.fillStyle='#feeede5c';c.fillRect(x+1,y+9,1.6,h-10)
              x+=w
            }
            x+=rand()*7
          }
          c.fillStyle='#735748';c.fillRect(0,top+51,512,5)
          c.fillStyle='#ffd89d';c.fillRect(0,top+51,512,2)
        }
        const sheen=c.createLinearGradient(74,112,371,214)
        sheen.addColorStop(0,'#eeeeed00');sheen.addColorStop(.3,'#cee5ef27')
        sheen.addColorStop(.34,'#f4fffc13');sheen.addColorStop(.66,'#f5f9ed06');sheen.addColorStop(1,'#222b3b22')
        c.fillStyle=sheen;c.fillRect(0,0,512,224)
      }
      if(id==='Fruit'){
        for(let j=0;j<3;j++){
          for(let q=0;q<62;q++){
            const px=((q%20)*25)+rand()*12,py=j*73+rand()*31+24
            const g=c.createRadialGradient(px-4,py-3,2,px,py,12)
            g.addColorStop(0,['#d5e477','#f5c056','#c04634'][j]);g.addColorStop(1,['#65832e','#b64816','#64251e'][j])
            c.fillStyle=g;c.beginPath();c.arc(px,py,9+3*rand(),0,Math.PI*2);c.fill()
          }
          c.fillStyle='#91804b';c.fillRect(0,j*73+65,512,7)
        }
      }
      if(id==='AmulPoster'){
        const g=c.createLinearGradient(0,0,512,224)
        g.addColorStop(0,'#0c2a58');g.addColorStop(1,'#3381aa')
        c.fillStyle=g;c.fillRect(0,0,512,224)
        for(let j=0;j<5;j++){
          c.save();c.translate(267+j*47,120+rand()*17);c.rotate((j-2)*.266)
          c.fillStyle='#dcaa68';c.fillRect(-6,32,12,44)
          c.fillStyle=['#b15438','#b5ba84','#fee5b1','#913e22','#ee9567'][j]
          c.beginPath();c.roundRect(-26,-69,52,113,19);c.fill()
          c.fillStyle='#fff8df8a';c.fillRect(-17,-53,5,68)
          c.restore()
        }
        c.fillStyle=cream;c.textAlign='center';c.font='bold 62px Georgia,serif';c.fillText('Amul',119,89,188)
        c.font='bold 27px sans-serif';c.fillText('ICE CREAM',119,142,196)
      }
      if(id==='NoDrugs'){
        c.lineWidth=16;c.strokeStyle='#a7281d';c.beginPath();c.ellipse(256,112,173,89,0,0,Math.PI*2);c.stroke()
        label('DRUGS',113,66,'#303132')
        c.beginPath();c.moveTo(136,46);c.lineTo(376,177);c.stroke()
      }
      if(id==='Tiling'){
        for(let j=0;j<8;j++)for(let i=0;i<13;i++){
          c.fillStyle=j===2?'#8e2719':'#e1e1d9';c.fillRect(i*42,j*28,41,27)
          c.fillStyle='#ffffff2e';c.fillRect(i*42+1,j*28+1,41,2)
        }
      }
      if(id==='Shutter'){
        const step=14
        for(let u=0;u<512;u+=step){
          c.fillStyle='#3528184c';c.fillRect(u,0,step*.12,224)
          c.fillStyle='#f2e4d13b';c.fillRect(u+step*.14,0,step*.18,224)
        }
      }
      if(id==='Plinth'||id==='Chips'){
        for(let i=0;i<260;i++){
          const a=rand()*512,b=224-Math.pow(rand(),3)*213
          c.fillStyle=rand()>.5?'#544d3538':'#fffce840'
          c.beginPath();c.ellipse(a,b,rand()*9,rand()*3,rand(),0,2*Math.PI);c.fill()
        }
        const wear=c.createLinearGradient(0,0,0,224)
        wear.addColorStop(0,'#4f46340d');wear.addColorStop(.58,'#453f310d')
        wear.addColorStop(.85,'#39392536');wear.addColorStop(1,'#3440289c')
        c.fillStyle=wear;c.fillRect(0,0,512,224)
        c.strokeStyle='#7b695060';c.lineWidth=2
        c.beginPath();c.moveTo(197,221);c.lineTo(192,137);c.lineTo(198,103);c.lineTo(188,81);c.stroke()
      }
      if(id==='Solar'){
        c.fillStyle='#eabba0';c.fillRect(0,0,512,224)
        for(let j=0;j<3;j++){
          const px=211+j*113,py=112
          c.fillStyle=['#c07541','#fff2aa','#db7058'][j]
          c.beginPath();c.arc(px,py,53,0,Math.PI*2);c.fill()
          c.fillStyle='#fffaca';c.fillRect(px-25,py-18,50,27)
        }
        c.fillStyle='#bf251f';c.font='bold 51px Georgia,serif';c.fillText('Amul',87,111,128)
      }
      if(id==='Awning'){
        for(let u=0;u<512;u+=13){
          c.fillStyle=u%2?'#872120':'#9e271f';c.fillRect(u,0,13,224)
        }
        c.strokeStyle='#421119';c.lineWidth=11;c.strokeRect(6,6,500,212)
      }
      if(id==='Foodking'){
        c.fillStyle='#eee1c5';c.fillRect(0,0,512,224)
        c.fillStyle='#952b20';c.font='italic bold 78px Georgia,serif';c.textAlign='center';c.fillText('Foodking',281,119,373)
        c.beginPath();c.ellipse(61,107,34,47,-.41,0,Math.PI*2);c.fill()
        c.fillStyle='#d9b976';c.beginPath();c.ellipse(62,98,13,34,.37,0,Math.PI*2);c.fill()
        c.fillStyle='#90351e';c.fillRect(109,161,337,4)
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
  // A single painted wall spans the entrance. Its original photograph
  // supplies the centre motif in private builds. Worn paint blends the edges.
  function entranceMural(photo?:HTMLImageElement){
    const c=(atlas.image as HTMLCanvasElement).getContext('2d')!
    const rng=randomSequence(3025)
    c.save();c.translate(0,(rows-1)*height);c.beginPath();c.rect(0,0,width*cols,height);c.clip()
    c.fillStyle='#694640';c.fillRect(0,0,2048,224)
    for(let j=0;j<33;j++){
      const u=j*71-125,v=134+rng()*71
      c.save();c.translate(u,v);c.rotate(rng()*1.48-.74)
      c.beginPath();c.moveTo(-95,61);c.lineTo(-113,-71)
      c.bezierCurveTo(-98,-123,17,-89,53,-72)
      c.lineTo(144,-107);c.lineTo(50,-29);c.lineTo(14,-55)
      c.quadraticCurveTo(-63,-31,66,39);c.lineTo(-121,101);c.closePath()
      c.strokeStyle='#342838';c.lineWidth=27;c.stroke()
      c.strokeStyle=j%2?'#b2402a':'#2d4663';c.lineWidth=16;c.stroke()
      c.fillStyle=['#d5bb30','#ad441f','#30476a','#e1c533','#ae592e'][j%5];c.fill()
      c.restore()
    }
    if(photo){
      c.save();c.filter='brightness(82%) saturate(78%)'
      c.drawImage(photo,512,448,512,224,712,0,491,224)
      c.restore()
    }
    // Exposed pale paint, joints, and discolouration near the ground pipe.
    for(let i=0;i<9000;i++){
      const u=rng()*2048,v=rng()*224
      c.fillStyle=i%2?'#daece544':'#2e21233e'
      c.fillRect(u,v,rng()*3,rng()*5)
    }
    for(let k=0;k<39;k++){
      const x=2048*rng(),y=k%3?rng()*39:224-rng()*32
      c.fillStyle=k%2?'#dccfb7a1':'#44313067'
      for(let j=0;j<30;j++)c.fillRect(x+rng()*21,y+rng()*24,2+rng()*5,rng()*8)
    }
    for(const x of [257,498,708,957,1206,1455,1704,1953]){
      c.fillStyle='#26171760';c.fillRect(x,0,3,224)
      c.fillStyle='#f1ebcc4d';c.fillRect(x+3,0,1,224)
    }
    const grad=c.createLinearGradient(0,0,0,224)
    grad.addColorStop(0,'#14212b80');grad.addColorStop(.3,'#13213329');grad.addColorStop(.81,'#483b3034');grad.addColorStop(1,'#2018138e')
    c.fillStyle=grad;c.fillRect(0,0,2048,224)
    c.restore()
  }
  entranceMural()
  if(typeof __JAVA_PHOTOS__==='string'&&__JAVA_PHOTOS__){
    new T.ImageLoader().load(__JAVA_PHOTOS__,image=>{
      const c=(atlas.image as HTMLCanvasElement).getContext('2d')!
      ;['Sharjah','Chocomans','Biryani','Nutty','Latha','Mural','Gallery','Mosaic'].forEach((id,i)=>{
        const [x,y]=origin(ids.indexOf(id))
        c.drawImage(image,(i%2)*width,Math.floor(i/2)*height,width,height,x,y,width,height)
      })
      const [mx,my]=origin(ids.indexOf('Mural'))
      c.fillStyle='#402c2d56';c.fillRect(mx,my,width,height)
      entranceMural(image)
      atlas.needsUpdate=true
    })
  }
  const vertices:number[]=[],uv:number[]=[],indices:number[]=[]
  function panel(id:string,x:number,y:number,z:number,w:number,h:number,yaw=0){
    const long=id==='EntranceMural'
    const [px,py]=long?[0,(rows-1)*height]:origin(ids.indexOf(id)),i=vertices.length/3
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      vertices.push(x+(u-.5)*Math.cos(yaw)*w,y+(v-.5)*h,z-(u-.5)*Math.sin(yaw)*w)
      uv.push((px+3+u*((long?width*cols:width)-6))/(width*cols),1-(py+3+(1-v)*(height-6))/(height*rows))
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
    for(let i=0;i<18;i++){
      const u=x+(i-8.5)*w/18
      plants.push({kind:'bush',variegated:true,x:u,z:z+1.21+rand()*.25,height:.93+rand()*.49,width:1.69})
      plants.push({kind:'bush',variegated:true,x:u,z:z-.36-rand()*.51,height:1.69+rand()*.54,width:2.1})
    }
    for(let i=-1;i<=1;i++)plants.push({kind:'palm',x:x+5.6*i,z:z+.22,height:6.1+rand()*2.1})
  }
  // The tree on the round nose of the bed partly hides the Yuris fascia
  // in both the road panorama (248r) and the Java album (2).
  plants.push({kind:'tree',treeWell:true,x:56.69,z:-14.29,height:8.52,width:7.48,rotation:1.18},
    {kind:'tree',treeWell:true,x:48.12,z:-14.86,height:8.7,width:9.2,rotation:3.03},
    {kind:'palm',x:61.19,z:-14.19,height:5.1,width:5.72},
    {kind:'palm',x:58.17,z:-14.92,height:3.09,width:4.74})
  // A narrow belt of foliage closes the view through the gap beside
  // Sunny Days. The side passage stays clear of shrubs and tree wells.
  for(const [x,z] of [[31.65,-18.15],[32.01,-20.66],[31.85,-22.223],[32.02,-24.09],[31.8,-30.08],[31.8,-32.93]]){
    plants.push({kind:'bush',x,z,height:1.45+rand()*.67,width:1.81})
  }
  return plants
}

function paving(root:T.Group){
  const rand=randomSequence(423)
  const stone=paint(512,512,c=>{
    c.fillStyle='#6b6c54';c.fillRect(0,0,512,512)
    // Worn interlocking blocks. The red striping is applied separately
    // to avoid repeating the same red chevron every two metres.
    for(let row=-1;row<=12;row++)for(let col=-1;col<=6;col++){
      const x=(col+.5*(row&1))*512/6,y=row*512/12
      const tone=Math.floor(150+rand()*48)
      const worn=rand()>.86
      c.save();c.translate(x,y);c.scale(512/6,512/12)
      c.beginPath()
      for(const [u,v] of [[.021,.03],[.218,.03],[.26,.142],[.74,.142],[.782,.03],[.979,.03],
                           [.979,.968],[.82,.968],[.76,1.088],[.24,1.088],[.18,.968],[.021,.968]])c.lineTo(u,v)
      c.closePath()
      c.fillStyle='rgb('+(tone+4)+','+(tone-(worn?13:0))+','+(tone-10)+')';c.fill()
      c.lineJoin='round';c.lineWidth=.024;c.strokeStyle='#4a403048';c.stroke()
      c.beginPath();c.moveTo(.033,.881);c.lineTo(.033,.051);c.lineTo(.209,.051);c.lineTo(.26,.162);c.lineTo(.732,.162)
      c.strokeStyle='#fff8e475';c.lineWidth=.026;c.stroke()
      c.restore()
      for(let j=0;j<17;j++){
        c.fillStyle=j%2?'#3a39243c':'#6d783540'
        c.fillRect(x-2+rand()*5,y+rand()*42,1+rand()*5,1+rand()*3)
      }
    }
    for(let j=0;j<26000;j++){
      c.fillStyle=rand()>.7?'#fffcec24':'#39281914';c.fillRect(rand()*512,rand()*512,1+2*rand(),2)
    }
  })
  stone.wrapS=stone.wrapT=T.RepeatWrapping;stone.repeat.set(19,21)
  const slab=new T.PlaneGeometry(44,47).rotateX(-half)
  const floor=new T.Mesh(slab,new T.MeshLambertMaterial({map:stone}))
  floor.position.set(53.5,.024,-38.85);floor.receiveShadow=true;root.add(floor)
  const shade=paint(768,768,c=>{
    c.scale(768/44,768/47);c.translate(-31.5,62.35)
    // Sparse, faded brick-red paving and irregular dust along the kerbs.
    c.fillStyle='#a72b242d'
    for(const x of [39.7,47.5,57.5,64.79]){
      for(let j=0;j<176;j++){
        const z=-28.41-j*.156
        if(rand()>.16)c.fillRect(x+(j%2)*.179,z,.713,.155)
      }
    }
    for(let j=0;j<151;j++){
      const x=32+rand()*42,z=-60+rand()*44,r=.22+rand()*2
      const stain=c.createRadialGradient(x,z,0,x,z,r)
      stain.addColorStop(0,j%3?'#53281323':'#34412236');stain.addColorStop(1,'#24241900')
      c.fillStyle=stain;c.fillRect(x-r,z-r,2*r,2*r)
    }
    c.fillStyle='#221f1716'
    for(const [x,z,w,d] of javaSolids){
      for(const r of [.08,.25,.5,.9]){
        c.beginPath();c.roundRect(x-w/2-r,z-d/2-r,w+2*r,d+2*r,r);c.fill()
      }
    }
    c.fillStyle='#20181448';c.fillRect(48,-50,14,20)
    c.fillStyle='#8d442a96';c.fillRect(48,-36.74,14,3.57)
    c.fillStyle='#c4927a6e'
    for(let k=0;k<34;k++)c.fillRect(48+k*.414,-36.74,.018,3.57)
    for(let k=0;k<9;k++)c.fillRect(48,-36.67+k*.414,14,.018)
    c.fillStyle='#141b1736';c.fillRect(32.59,-29.07,5.359,4.25)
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
    panel('Shutter',x-(depth+.016)*sin,1.78,z-(depth+.016)*cos,width-.041,2.909,yaw+Math.PI)
    panel('Plinth',x-(depth+.041)*sin,.275,z-(depth+.041)*cos,width-.041,.392,yaw+Math.PI)
    block('#f5e6bf',0,3.11,-depth/2,width,.13,depth)
    for(const s of [-1,1]){
      block('#cac1ac',s*(w-.093),1.65,-depth/2,.18,3.25,depth)
      block(wall,s*(w-.29),1.68,-.05,.56,2.96,.19)
      block('#afa899',s*(w-.59),1.68,-.04,.057,3,.155)
      block(iron,s*(w-.28),2.74,.286,.05,.058,.669)
      // A capped end and a common front drip edge close the corrugations.
      block('#57564e',s*(w-.019),3.253,-depth/2+.46,.04,.174,depth+1.554,.052)
      block('#5f594e',s*(w-.276),2.192,.297,.037,.041,.612,-.591)
      panel('Shutter',x+s*w*cos-(depth/2)*sin,1.76,z-s*w*sin-(depth/2)*cos,depth-.06,2.868,yaw+s*half)
      panel('Plinth',x+s*w*cos-(depth/2)*sin,.247,z-s*w*sin-(depth/2)*cos,depth-.06,.368,yaw+s*half)
      face('Chips',s*(w-.308),.263,.054,.561,.216)

    }
    block('#797971',0,3.31,-depth/2+.46,width,.124,depth+1.56,.052)
    for(let i=-w+.06;i<w;i+=.21)block('#a19e92',i,3.39,-depth/2+.46,.048,.045,depth+1.56,.052)
    block('#4d4b42',0,3.124,1.238,width,.143,.046)
    block('#858577',0,3.213,1.254,width,.036,.087)
    block('#362f27',0,2.812,.317,width-.471,.762,.026)
    face('Plinth',0,.11,1.083,width-.018,.147)
    for(let i=1;i<Math.ceil(width);i++){
      block('#837869',width*i/Math.ceil(width)-w,.198,.53,.009,.004,.991)
    }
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
      block('#988776',0,.347,-.095,width-1.017,.024,.066)
      block('#51473e',0,.414,-.068,.246,.035,.042)
      continue
    }
    block('#867c6e',0,.592,-.48,width-1.02,.87,.86)
    block(wall,0,.655,-.034,width-1.14,.765,.065)
    block('#d8d1bd',0,1.062,-.413,width-1.01,.088,.963)
    block('#6d6258',0,.242,-.031,width-1.13,.125,.075)
    const caseWidth=width*.45
    if(name==='Amul'){
      // Newer yellow and blue kiosk, Main Campus 02:25. The freezer
      // units have individual glass lids, dark rubber seals and vent grilles.
      for(const s of [-1,1]){
        const u=s*1.075
        block('#154273',u,.652,-.108,2.106,.821,.401)
        face(s<0?'AmulCase':'AmulPoster',u,.668,.101,2.039,.669)
        block('#d8d8cc',u,1.059,-.287,2.133,.08,.889)
        for(const a of [-1,1]){
          block('#233f51',u+.516*a,1.108,-.318,.994,.022,.657)
          block('#829ba4',u+.516*a,1.122,-.318,.968,.019,.603)
          block('#dedbca',u+.099*a,1.156,-.274,.037,.044,.204)
        }
      }
      for(const s of [-1,1]){
        const u=s*(w-.523)
        block('#123663',u,1.117,.063,.989,1.817,.415)
        block('#ebe6d1',u,1.189,.276,.909,1.521,.024)
        face(s===1?'BottleCase':'AmulPoster',u,1.262,.296,.796,1.237)
        face('AmulCase',u,1.995,.292,.951,.241)
        for(let i=0;i<6;i++)block('#979b9b',u,.312+i*.034,.288,.769,.014,.023)
        block(iron,u+s*.351,1.191,.323,.031,.312,.023)
      }
    }else if(name==='Chocomans'||name==='Desserts'){
      block('#867f76',0,1.396,-.39,caseWidth,.687,.8)
      face('Gallery',0,1.388,.022,caseWidth-.062,.608)
      block('#e6ddc8',0,1.743,-.39,caseWidth+.05,.066,.83)
      block('#fff1bd',0,1.691,.044,caseWidth-.07,.024,.031)
      face(name,0,.674,.004,caseWidth,.68)
      for(const s of [-1,1])block('#494643',s*(caseWidth/2-.023),1.373,.051,.043,.652,.051)
    }
    if(name!=='Amul')face('Menu',w-.294,1.66,.054,.456,.641)
    const drinks=name==='Amul'||name==='Nutty'||name==='Fresh'||name==='Sharjah'
    const food=retail||name==='Chocomans'||name==='Desserts'
    // Shelves recessed behind the counter, with a shallow foreground
    // rack at Latha and actual bottle silhouettes in the open bays.
    for(const s of [-1,1]){
      const u=(w-.61)*s*.5
      const mode=name==='Amul'?(s===1?'BottleCase':'DryGoods'):drinks?(s===-1?'BottleCase':'Fruit'):food?(s===1?'DryGoods':'BottleCase'):'Tiling'
      face(mode,u,1.716,-1.837,w-.638,1.296)
      for(let k=0;k<4;k++)block('#706459',u,1.063+k*.321,-1.771,w-.628,.026,.223)
    }
    if(retail){
      block('#38362f',-1.211,1.551,-.27,2.035,.859,.331)
      face('DryGoods',-1.211,1.551,-.095,1.953,.797)
      block('#ae9e83',-1.211,1.987,-.283,2.114,.046,.354)
      block('#951d1a',1.559,1.591,-.207,1.41,1.004,.404)
      face('BottleCase',1.559,1.537,.004,1.336,.805)
      face('Coke',1.559,2.04,.004,1.364,.207)
      block('#675642',.151,1.539,-.458,.049,.952,.629)
      block('#fbdf94',.06,1.107,-.123,.763,.023,.61)
    }
    if((drinks&&name!=='Amul')||retail){
      const colors=['#8a370e','#3e6f3a','#2a2621','#295054','#c1c5a8']
      for(let j=0;j<4;j++){
        const u=retail?.004+j*.132:.516+j*.119
        const h=.165+rand()*.105
        const xx=x+cos*u-.139*sin,zz=z-sin*u-.139*cos
        const color=colors[(j+Math.floor(rand()*3))%colors.length]
        p.cyl(color,xx,1.123+h*.5,zz,.043,h,1,8)
        p.cyl(color,xx,1.123+h+.023,zz,.043,.052,.435,8)
        p.cyl(j%2?'#efe2c1':'#cd4425',xx,1.123+h+.059,zz,.022,.021,1,8)
        p.cyl(j%3?'#b6bba5':'#b64932',xx,1.123+h*.48,zz,.044,.087,1,8)
      }
    }else if(!food&&name!=='Amul'){
      for(let j=0;j<3;j++){
        const u=.568*j-.371
        block('#8e8e81',u,1.174,-.288,.454,.146,.354)
        block('#ceccc0',u,1.249,-.288,.482,.022,.364)
        block('#38342d',u,1.278,-.288,.107,.032,.034)
      }
    }
    if(name==='Amul'||name==='Nutty'||name==='Latha'){
      for(let i=-2;i<=2;i++){
        const u=1.024*i,h=.326+.127*rand(),v=.88+.17*rand()
        block('#533832',u,2.355,v,.018,.187,.014)
        block('#f0ebe1',u,2.252-h/2,v,.311,h,.019)
        face(i%2?'Cones':name==='Latha'?'Coke':'Solar',u,2.252-h/2,v+.012,.303,h-.016)
      }
    }
  }
  // The Sunny Days shutter faces a covered side lane adjoining Amul.
  // Leave both ends open, matching the shaded gap in the tour at 00:08.
  box('#716c62',35.123,3.035,-26.976,5.414,.122,4.571,.0,.042)
  for(let k=0;k<23;k++)box('#928d82',32.55+k*.234,3.113,-26.976,.079,.036,4.568,0,.042)
  for(const x of [32.72,37.66])box('#463d33',x,2.932,-26.974,.092,.171,4.638)
  for(const [x,z] of [[32.72,-29.03],[37.66,-24.88]]){
    box('#58534a',x,1.484,z,.13,2.971,.14)
    box('#867562',x,.097,z,.22,.194,.224)
  }
  for(const z of [-29.101,-24.861])box('#4f483d',35.123,2.898,z,5.323,.141,.122)
  // Short red awning on the side of the shutter visible in the newer
  // Amul sightline. The court stays open under it.
  box('#921d27',40.95,2.799,-24.401,5.984,.078,2.873,0,0,-.164)
  box('#6d1920',40.95,2.524,-25.801,5.969,.192,.039)
  panel('Awning',40.95,2.521,-25.832,5.938,.173,Math.PI)
  for(let j=-2;j<=2;j++)box('#332827',40.95+1.447*j,2.752,-24.401,.043,.058,2.875,0,0,-.164)
  // Foodking. Low wall, tiled inset and a wire screen right up to the eaves.
  const screen=paint(64,64,c=>{
    c.fillStyle='#3c342a'
    for(let i=0;i<64;i+=8){c.fillRect(i,0,1.24,64);c.fillRect(0,i,64,1.24)}
  })
  screen.wrapS=screen.wrapT=T.RepeatWrapping;screen.anisotropy=2
  const screens:number[]=[],uv:number[]=[],ix:number[]=[]
  for(const [x,z,w,d] of partitions){
    const yaw=w>d?0:half,length=Math.max(w,d)
    const n=Math.ceil(length/2.55)
    box('#b3a693',x,.145,z,w+.008,.28,d+.008)
    box(cream,x,.87,z,w,1.34,d)
    box('#e8e1d6',x,1.526,z,w+.07,.084,d+.07)
    box('#8d7565',x,2.97,z,w,.09,d)
    const cos=Math.cos(yaw),sin=Math.sin(yaw)
    for(let k=0;k<=n;k++){
      const u=length*(k/n-.5),xx=x+u*cos,zz=z-u*sin
      box('#685d4e',xx,2.29,zz,.077,1.56,.077)
      box('#463d39',xx,1.61,zz,.106,.093,.107)
      if(k===n)continue
      const width=length/n,centerX=xx+width/2*cos,centerZ=zz-width/2*sin
      for(const side of [-1,1]){
        const facing=side>0?yaw:yaw+Math.PI
        const px=centerX+side*.111*sin,pz=centerZ+side*.111*cos
        panel('Plinth',px,.209,pz,width-.004,.351,facing)
        if(z===-30&&side===1){
          if(k===0)panel(x<57?'EntranceMural':'Mural',x,.837,z+.113,length-.011,1.308)
        }else if((x===48&&side===1)||(x===62&&side===-1)){
          panel('Tiling',px,.884,pz,width-.012,1.127,facing)
        }else{
          box('#ae804f',centerX+side*.1*sin,.841,centerZ+side*.1*cos,width,.92,.017,yaw)
          panel('Mosaic',px,.842,pz,width-.008,.781,facing)
        }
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
  const netting=new T.MeshLambertMaterial({map:screen,side:T.DoubleSide,transparent:true,depthWrite:false})
  netting.forceSinglePass=true
  p.root.add(new T.Mesh(geom,netting))
  // Fixed pipe along the bottom of the mural runs to a red standpipe
  // clear of the south opening. Notice boards hang from the mesh frame.
  const pipe=new T.CylinderGeometry(1,1,1,10)
  p.add(pipe,'#963833',52.47,.179,-29.843,.057,8.914,.057,0,half)
  p.cyl('#9a3c37',56.912,.708,-29.842,.057,1.058,1,10)
  box('#83302c',56.912,1.259,-29.842,.213,.079,.111)
  for(const x of [48.392,50.517,52.531,54.379,56.45])box('#dfd7bd',x,.102,-29.843,.18,.151,.109)
  box('#756b5b',51.577,2.129,-29.918,.886,.868,.092)
  panel('NoDrugs',51.577,2.129,-29.867,.827,.808)
  box('#74644b',53.74,2.096,-29.918,1.418,1.016,.082)
  panel('Notice',53.74,2.096,-29.872,1.381,.975)
  for(const s of [-1,1])box('#736644',53.74+.514*s,2.762,-29.931,.022,.362,.031)

  for(const s of [-1,1]){
    box('#9b4935',55+s*3.7,3.95,-40,7.77,.118,20.98,0,-s*.245)
    for(let k=0;k<92;k++){
      box(k%3?'#c86043':'#b95536',55+s*3.7,4.021,-50.4+k*.228,7.72,.067,.081,0,-s*.245)
    }
    box('#8b4230',55+s*7.45,3.01,-40,.104,.23,21)
    for(let z=-49.7;z< -29;z+=3.25){
      if(z> -36&&z< -31.5)continue
      box('#624533',55+s*3.7,3.793,z,7.7,.118,.124,0,-s*.245)
      if(s===1)box(iron,55,2.96,z,14.2,.082,.081)
      box('#fffce2',55+s*3.48,2.89,z,1.6,.075,.096)
    }
    const triangle=new T.Shape().moveTo(-7.02,0).lineTo(0,1.847).lineTo(7.02,0).closePath()
    p.add(new T.ExtrudeGeometry(triangle,{depth:.116,bevelEnabled:false}),'#a95439',55,2.99,-40+s*10-.058)
    const z=-40+s*10.066
    for(let j=-16;j<=16;j++){
      const h=1.741-Math.abs(j)*.105
      box(j%2?'#a04e33':'#ac563c',55+.399*j,3.009+h/2,z,.043,h,.029)
    }
    // Edge boards touch the drip rail and meet the rounded ridge cap.
    for(const t of [-1,1]){
      box('#94432d',55+t*3.737,3.929,-40+s*10.497,7.75,.156,.128,0,-t*.245)
      box('#c16b4d',55+t*3.737,3.996,-40+s*10.539,7.74,.043,.083,0,-t*.245)
    }
    box('#65382d',55,3.006,z,14.104,.076,.066)
  }
  p.add(pipe,'#99422e',55,4.871,-40,.11,21.107,.11,0,0,half)

  // Curved shelter over the west door, including the semicircular fascia.
  const awning=new T.CylinderGeometry(1.88,1.88,2.92,24,1,true,Math.PI*.5,Math.PI)
  awning.rotateZ(half);awning.rotateX(half)
  const canopy=new T.Mesh(awning,new T.MeshLambertMaterial({color:'#85887f',side:T.DoubleSide}))
  canopy.scale.y=.45;canopy.position.set(46.87,2.55,-33.5);canopy.castShadow=true;p.root.add(canopy)
  const head=new T.Shape().moveTo(-1.88,0).absellipse(0,0,1.88,.83,Math.PI,0,true,0).closePath()
  p.add(new T.ExtrudeGeometry(head,{depth:.089,bevelEnabled:false}),cream,45.47,2.55,-33.5,1,1,1,-half)
  panel('Foodking',45.365,2.87,-33.5,2.43,.49,-half)
  for(const z of [-35.37,-31.63])box(iron,46.92,2.552,z,3.03,.098,.065)
  for(let j=1;j<18;j++){
    const a=Math.PI*j/18
    box('#68665d',46.917,2.55+.846*Math.sin(a),-33.5+1.882*Math.cos(a),2.868,.032,.038)
  }
  box('#d8d0be',47.54,1.31,-30.9,.95,2.57,1.8)
  box('#6e6860',47.54,2.587,-30.9,1.14,.078,1.94)
  box('#685247',47.54,.154,-30.9,.987,.24,1.82)
  for(let j=0;j<4;j++)box('#bdb3a3',47.54,.37+j*.291,-30.9,.971,.019,1.82)
  panel('Menu',47.059,1.862,-30.9,1.29,.764,-half)
  panel('Chips',47.058,.735,-30.9,1.788,.916,-half)
  panel('Plinth',47.056,.153,-30.9,1.797,.213,-half)
  // The opposite service door sits under the smaller pale metal hood
  // visible beside the pizza sign in the official clip around 00:17.
  box('#ede3d4',62.665,2.563,-46.531,1.59,.078,3.298,0,-.125)
  box('#978b74',63.455,2.416,-46.531,.052,.189,3.31)
  for(let i=-8;i<=8;i++)box('#d4c6b5',62.661,2.609,-46.531+i*.193,1.583,.037,.058,0,-.125)
  panel('Pizza',63.488,2.388,-46.531,1.155,.362,half)
  box('#c0ad8d',63.455,2.388,-46.531,.041,.417,1.197)
  panel('Notice',47.867,1.936,-41.26,1.298,.89,-half)
  // Basins and taps against the longer western wall.
  box('#ded9cc',47.6,.79,-48,.8,.33,2.85)
  for(const z of [-47.2,-48,-48.8]){
    box('#8b8980',47.6,.963,z,.541,.044,.66)
    box('#aaaaa8',47.83,1.145,z,.046,.383,.046)
    box('#c3c2bb',47.727,1.335,z,.24,.038,.038)
    box('#d8d5cf',47.7,.363,z,.11,.751,.11)
  }
  // Student Life 06:00–06:33 shows the interior corrugated arch and
  // horizontal white tie rods over a reddish tiled aisle.
  const arch=(a:number)=>[2.523+.346*Math.sin(a),-34.347+1.626*Math.cos(a)]
  for(let i=0;i<20;i++){
    const [y,z]=arch(Math.PI*i/20),[v,w]=arch(Math.PI*(i+1)/20)
    const tilt=-Math.atan2(v-y,w-z)
    box(i%2?'#aaa89c':'#b3aea1',54.992,(y+v)/2,(z+w)/2,13.909,.039,Math.hypot(w-z,v-y)+.006,0,0,tilt)
    if(i%2===0)box('#ded9c9',54.991,y-.023,z,13.906,.041,.027)
    for(const x of [48.43,52.506,56.561,60.656])
      box('#e6e6d9',x,(y+v)/2-.046,(z+w)/2,.048,.052,Math.hypot(w-z,v-y)+.006,0,0,tilt)
  }
  for(const s of [-1,1]){
    box('#d9dacb',55,2.489,-34.347+s*1.626,13.912,.076,.117)
    for(const x of [48.43,52.506,56.561,60.656]){
      const rise=4.844-.251*Math.abs(x-55)-2.49
      box('#93897b',x,2.49+rise/2,-34.347+s*1.626,.052,rise,.059)
    }
    for(const x of [50.5,55,59.45]){
      box('#f9f5df',x,2.433,-34.347+s*1.626,2.271,.049,.065)
    }
  }
  box('#635956',61.799,2.323,-34.348,.075,.36,2.171)
  panel('Queens',61.754,2.328,-34.348,2.131,.319,-half)
  for(const side of [-1,1])box('#797667',61.799,2.643,-34.348+.96*side,.023,.371,.027)
  for(const [x,z,w] of tables){
    box('#754637',x,.79,z,w,.083,.846)
    box('#f1d6aa',x,.84,z,w,.032,.846)
    for(const s of [-1,1]){
      box('#9d9991',x+s*.89,.413,z,.118,.793,.658)
      for(const u of [-.87,0,.87]){
        const c=rand()>.47?'#d04931':'#91332a'
        const xx=x+u,zz=z+s*.828
        box(c,xx,.466,zz,.48,.065,.489)
        box(c,xx,.833,zz+s*.241,.476,.264,.051,0,0,s*.094)
        for(const j of [-1,1])box(c,xx+.21*j,.598,zz+s*.218,.046,.283,.038,0,0,s*.124)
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
    // Separate capstones, recessed earth and dry leaves follow the square
    // wells under the trees in the official Java album, photos 0 and 1.
    box('#634937',x,.077,z,.889,.104,.889)
    for(const s of [-1,1]){
      box('#b9b2a0',x+s*.478,.096,z,.092,.161,1.044)
      box('#c7beab',x,.096,z+s*.478,.856,.161,.092)
      panel('Plinth',x,.103,z+s*.526,1.042,.15,s===1?0:Math.PI)
      panel('Plinth',x+s*.526,.103,z,1.042,.15,s*half)
    }
    for(let j=0;j<7;j++){
      const a=rand()*Math.PI*2,r=.39+rand()*.5
      box(j%2?'#806a29':'#544522',x+Math.cos(a)*r,r<.509?.135:.028,z+Math.sin(a)*r,.084,.005,.034,a)
    }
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
  // White masonry curves around the base of the tree beside the right post.
  for(let j=0;j<=16;j++){
    const a=j*Math.PI/16
    box(j===4||j===9||j===14?'#d2b14d':'#e0decd',57.18-1.426*Math.sin(a),.207,-15.055+1.636*Math.cos(a),.145,.412,.331,-half-a)
    box('#e8e5d9',57.18-1.426*Math.sin(a),.421,-15.055+1.636*Math.cos(a),.168,.042,.333,-half-a)
  }
  p.add(new T.CylinderGeometry(1,1,1,32),'#54463a',57.18,.346,-15.055,1.403,.062,1.588)
  // MG Road guard post, low barrier, notice board and entrance pillars.
  for(const [x,z] of [[56.4,-15.6],[49.9,-16.6]]){
    box('#914d32',x,.98,z,.49,1.96,.49);box('#c7ac83',x,1.99,z,.549,.123,.54)
    for(let j=0;j<13;j++)box('#916348',x,.112+j*.147,z,.503,.014,.503)
  }
  for(const s of [-1,1]){
    box('#b89228',49.75+s*.43,1.91,-15.3,1.09,.075,1.62,0,-s*.551)
    for(const side of [-1,1])box(lime,49.75+s*.614,.865,-15.3+side*.634,.047,1.73,.047)
  }
  // Open lattice below the two sloping yellow sheets.
  for(const k of [-1,1]){
    const z=-15.3+k*.776
    box(lime,49.75,1.692,z,1.837,.044,.043)
    box(lime,49.75,1.982,z,.048,.578,.046)
    for(let j=-5;j<=5;j++){
      const h=.53-.094*Math.abs(j)
      box('#e7b714',49.75+.157*j,1.695+h/2,z,.011,h,.012)
    }
  }
  for(let i=-3;i<=3;i++)box(lime,49.75+i*.154,.321,-14.663,.019,.537,.02)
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
  for(const x of [43.82,45.62,47.42,49.22])box('#bfbab0',x,.409,-13.03,.035,.815,.035)
  box('#ded9ca',46.52,.818,-13.03,5.473,.041,.041)
  box('#544938',45.62,1.15,-13.03,.036,.843,.033)
  const disc=new T.CylinderGeometry(.306,.306,.032,20)
  p.add(disc,'#544975',45.62,1.566,-13.03,1,1,1,0,0,half)
  for(let j=-1;j<=1;j++)box(cream,45.62,1.566+j*.067,-13.01,j===0?.379:.304,.021,.018)
  p.cyl('#d65b31',48.85,.356,-12.79,.187,.674,.17,12)
  p.cyl('#f6e8ce',48.85,.416,-12.79,.109,.106,.8,12)
  box('#88372b',48.85,.012,-12.79,.416,.084,.416)
  const sideYaw=-1.14
  box('#766345',57.093,2.014,-15.31,.062,4.028,.062)
  box('#b5af98',57.093,3.56,-15.31,2.396,.812,.073,sideYaw)
  panel('Java',57.055,3.56,-15.292,2.339,.766,sideYaw)
  // Utility lines are fixed to the metal fascia and wall brackets.
  // Each follows a shallow sag with a little slack over the lane.
  function wire(start:number[],end:number[],sag:number){
    const [x,y,z]=start,[u,v,w]=end
    const yaw=-Math.atan2(w-z,u-x)
    const span=Math.hypot(u-x,w-z)/8
    for(const pt of [start,end])box('#3a322c',pt[0],pt[1],pt[2],.089,.117,.084)
    const vertical=(t:number)=>y+(v-y)*t-sag*4*t*(1-t)
    for(let k=0;k<8;k++){
      const t=(k+.5)/8,a=vertical(k/8),b=vertical((k+1)/8)
      box('#332d24',x+t*(u-x),(a+b)/2,z+t*(w-z),Math.hypot(span,b-a)+.009,.016,.016,yaw,Math.atan2(b-a,span))
    }
  }
  wire([38.834,3.146,-31.67],[47.54,3.084,-38.11],.27)
  wire([61.811,3.203,-30],[68.252,3.143,-24.65],.191)
  wire([65.19,3.134,-55.362],[54.764,3.017,-50.023],.298)
  const root=p.finish()
  root.add(mesh())
  root.name='Java Green food court'
  return root
}
