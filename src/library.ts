import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

type Ctx=CanvasRenderingContext2D
type Rect=[number,number,number,number]
type Mat=T.Material
const half=Math.PI/2
const honey=0xce9558, oak=0xf3d79d, trim=0x82634a, stone=0xfffdf1, white=0xffffff
const chrome=0xadb7bd, navy=0x163f65, graphite=0x302e2b, ink=0x4c4944, chair=0xe0c299

/**
 * A continuous, explorable interpretation of SRM's Central Library. The foyer,
 * book stacks, reading desks and carrels are grouped on one accessible level.
 * Visual references: SRMIST panoramas 007, 154–156, 174–175 and 178–182.
 */
export function createLibrary(origin?:readonly [number,number]){
  const connected=!!origin
  const scene=new T.Scene()
  scene.background=new T.Color(0xd7edfc)
  scene.fog=new T.FogExp2(0xfbf1da,.013)
  const daylight=new T.DirectionalLight(0xfff4de,.85)
  daylight.position.set(4,7,-3)
  scene.add(daylight,new T.HemisphereLight(0xfaf7ee,0xe8d9c4,2.07))
  for(const [x,y,z,color,power] of [[0,3.5,1,0xffefce,12],[-7,3.52,-5,0xfff6e3,13],[7,3.53,-9,0xe2f6ff,17],[0,3.53,9,0xfff7df,12]]){
    const lamp=new T.PointLight(color,power,8,2)
    lamp.position.set(x,y,z)
    scene.add(lamp)
  }
  let seed=6362
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const obstacles:Rect[]=[]
  const block=(x:number,z:number,w:number,d:number)=>obstacles.push([x-w/2,z-d/2,x+w/2,z+d/2])
  function paint(w:number,h:number,fn:(ctx:Ctx)=>void){
    const canvas=document.createElement('canvas')
    canvas.width=w;canvas.height=h
    fn(canvas.getContext('2d')!)
    const map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=2
    return map
  }
  // Repeating primitives and even individual books share instance buffers.
  const groups=new Map<T.BufferGeometry,Map<Mat,{matrices:T.Matrix4[],colors:number[]}>>()
  const cube=new T.BoxGeometry(), plane=new T.PlaneGeometry()
  const barrel=new T.CylinderGeometry(.5,.5,1,10)
  const cushion=new RoundedBoxGeometry(1,1,1,1,.15)
  const base=new T.MeshLambertMaterial()
  const luminous=new T.MeshBasicMaterial()
  const glass=new T.MeshLambertMaterial({transparent:true,opacity:.23,depthWrite:false})
  const wood=new T.MeshLambertMaterial({map:paint(256,256,g=>{
    g.fillStyle='#fffdf6';g.fillRect(0,0,256,256)
    for(let j=0;j<1400;j++){
      g.fillStyle=j%2?'#7542200c':'#ffdaae1b'
      g.fillRect(random()*256,random()*256,10+random()*160,random()*2)
    }
  })})
  const shadow=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:paint(128,128,g=>{
    const grad=g.createRadialGradient(64,64,2,64,64,64)
    grad.addColorStop(0,'#341e0d91');grad.addColorStop(.5,'#39271258');grad.addColorStop(1,'#36200800')
    g.fillStyle=grad;g.fillRect(0,0,128,128)
  })})
  const transform=new T.Object3D()
  function put(shape:T.BufferGeometry,mat:Mat,col:number,x:number,y:number,z:number,w:number,h:number,d:number,ry=0,rx=0,rz=0){
    if(!groups.has(shape))groups.set(shape,new Map())
    const arr=groups.get(shape)!
    if(!arr.has(mat))arr.set(mat,{matrices:[],colors:[]})
    const group=arr.get(mat)!
    transform.position.set(x,y,z);transform.scale.set(w,h,d)
    transform.rotation.set(rx,ry,rz,'YXZ');transform.updateMatrix()
    group.matrices.push(transform.matrix.clone());group.colors.push(col)
  }
  function box(c:number,x:number,y:number,z:number,w:number,h:number,d:number,mat:Mat=base,ry=0){
    put(cube,mat,c,x,y,z,w,h,d,ry)
  }
  function face(mat:Mat,x:number,y:number,z:number,w:number,h:number,ry=0,rx=0){
    put(plane,mat,white,x,y,z,w,h,1,ry,rx)
  }
  function shade(x:number,z:number,w:number,d:number,y=.006){face(shadow,x,y,z,w,d,0,-half)}
  function pillar(c:number,x:number,y:number,z:number,width:number,h:number){
    put(barrel,base,c,x,y,z,width,h,width)
  }
  function label(text:string,x:number,y:number,z:number,w:number,h:number,ry=0,bg='#143b72',fg='#ffffff'){
    const mat=new T.MeshBasicMaterial({map:paint(512,96,g=>{
      g.fillStyle=bg;g.fillRect(0,0,512,96)
      g.lineWidth=2;g.strokeStyle=fg;g.strokeRect(5,5,502,86)
      g.fillStyle=fg;g.font='bold 54px "Liberation Sans",Arial,sans-serif'
      g.textAlign='center';g.textBaseline='middle';g.fillText(text,256,50,472)
    })})
    face(mat,x,y,z,w,h,ry)
  }
  function pattern(ceiling:boolean){
    const map=paint(512,512,g=>{
      for(let i=0;i<4;i++)for(let j=0;j<4;j++){
        g.fillStyle=ceiling?'#fffef8':['#f8edd7','#f7ead5','#faf0dd','#f3e6ce'][Math.floor(random()*4)]
        g.fillRect(i*128,j*128,128,128)
        g.strokeStyle=ceiling?'#e8e5d9':'#b5a68d';g.lineWidth=ceiling?.64:1.14
        g.strokeRect(i*128,j*128,128,128)
      }
      for(let i=0;i<9000;i++){
        g.fillStyle=i%2?'#f6f3df20':'#735f4210'
        g.fillRect(random()*512,random()*512,random()*6,random()*1.8)
      }
    })
    map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(8,9)
    return new T.MeshLambertMaterial({map})
  }
  // Mirror the regular ceiling light grid analytically on the polished tiles.
  const floor=pattern(false)
  floor.onBeforeCompile=shader=>{
    shader.uniforms.libraryOrigin={value:new T.Vector2(...(origin??[0,0]))}
    shader.fragmentShader='uniform vec2 libraryOrigin;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 viewRay=inverseTransformDirection(-vViewPosition,viewMatrix);
      vec2 ceilingHit=cameraPosition.xz-libraryOrigin+viewRay.xz*(cameraPosition.y+3.31)/max(.04,-viewRay.y);
      vec2 q=abs(mod(ceilingHit+vec2(1.35,1.5),vec2(2.7,3.))-vec2(1.35,1.5));
      float spot=length(q);
      float visible=1.-smoothstep(10.,12.,max(abs(ceilingHit.x),abs(ceilingHit.y)));
      outgoingLight+=vec3(.89,.94,1.)*(.14*exp(-5.*spot)+.42*(1.-smoothstep(.09,.22,spot)))*visible;
      #include <opaque_fragment>
    `)
  }
  const H=3.38
  face(floor,0,0,0,22,24,0,-half)
  face(pattern(true),0,H,0,22,24,0,half)
  box(stone,0,H/2,12.06,22,H,.12)
  for(const s of [-1,1]){
    if(connected&&s<0){
      // 174 looks from the lift pair down the open passage into 007.
      box(stone,-11.06,H/2,-2.45,.12,H,19.1)
      box(stone,-11.06,H/2,11.55,.12,H,.9)
      box(trim,-10.98,.07,-2.45,.055,.14,19.1)
      box(trim,-10.98,.07,11.55,.055,.14,.9)
      box(stone,-11.06,3.035,9.1,.12,.69,4)
      label('EXIT    ↑',-10.977,2.902,9.1,1.11,.25,half,'#176f5a')
    }else{
      box(stone,s*11.06,H/2,0,.12,H,24)
      box(trim,s*10.98,.07,0,.055,.14,24)
    }
    box(0x3d5c76,s*1.96,.002,0,.128,.003,24)
  }
  for(const z of [7.84,10.82]){
    box(0x3d5c76,0,.002,z,22,.003,.125)
    for(const side of [-1,1])box(0x3d5c76,side*1.96,.005,z,.39,.005,.39,base,Math.PI/4)
  }
  if(!connected)label('LIBRARY',0,H-.46,11.804,2.86,.57,Math.PI,'#272f36','#fcf7d9')
  else label('EXIT    →',0,H-.46,11.774,1.612,.319,Math.PI,'#176f5a')
  for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
    const x=i*2.7,z=j*3
    box(chrome,x,H-.03,z,.43,.063,.43)
    box(white,x,H-.064,z,.37,.009,.37,luminous)
    if((i+j)%2===0){
      box(0x77736b,x+1.22,H-.013,z-.72,.43,.03,.4)
      for(let k=0;k<6;k++)box(0xa8a698,x+1.22,H-.032,z-.87+.06*k,.42,.02,.025)
    }
  }
  // Tall north-facing glazing with a second layer of greenery beyond it.
  box(stone,0,.42,-12.07,22,.84,.14)
  box(stone,0,3.12,-12.07,22,.55,.14)
  box(trim,0,.82,-11.97,22,.072,.3,wood)
  for(let i=-3;i<=3;i++){
    const x=i*3.2
    box(stone,x,1.82,-12.08,.81,2.16,.16)
    box(ink,x,1.82,-11.98,.061,2.16,.084)
    box(ink,x,2.23,-11.99,3.11,.061,.085)
    for(const s of [-1,1])box(ink,x+s*1.58,1.86,-11.99,.07,2.05,.09)
  }
  box(0x92bfe2,0,1.87,-12.13,22,2.08,.02,glass)
  box(0xd4e8d1,0,-1.5,-21,50,.2,19)
  const leaves=new T.IcosahedronGeometry(.5,0)
  for(let i=0;i<28;i++){
    const x=random()*34-17,z=-14-random()*6,y=random()*2.5
    pillar(0x796348,x,y*.5-1,z,.19,y+2)
    for(let j=0;j<7;j++)put(leaves,base,[0x8caa59,0x639347,0x4c8352,0xb1c574][j%4],
      x+random()*2.4-1.2,y+random()*1.5,z+random()*2-1,2.1,1.49,1.93,random())
  }
  for(let i=-10;i<=10;i++){
    box(0xf3e3c3,i*2.4,1,-22,2.41,14,.7)
    for(let j=0;j<3;j++)box(0x8fadb4,i*2.4,.7+j*2.65,-21.6,1.62,1.54,.16)
  }
  for(const s of [-1,1])for(const z of [-8,-2,4,9.8]){
    const x=2.44*s
    block(x,z,.76,.77);shade(x,z,1.9,1.9)
    box(honey,x,H/2,z,.74,H,.74,wood)
    for(const q of [-1,1]){
      box(oak,x,1.72,z+.375*q,.54,3.13,.035,wood)
      box(oak,x+.375*q,1.72,z,.035,3.13,.54,wood)
    }
    box(trim,x,.09,z,.8,.18,.8)
    box(trim,x,3.25,z,.9,.13,.9)
    box(honey,x,3.33,z,1.05,.1,1.05,wood)
    if(z<6)box(0xe8d4b2,x,3.32,z,.48,.11,6.1,wood)
  }
  // Book textures include small accession labels and gilded spine titles.
  const book=new T.BoxGeometry()
  // Only the outward faces receive the spine artwork.
  const normal=book.getAttribute('normal'),uv=book.getAttribute('uv')
  for(let i=0;i<normal.count;i++)if(Math.abs(normal.getZ(i))<.5)uv.setXY(i,.5,.978)
  const spines=['MECHANICS','COMPUTING','PHYSICS','ANALYSIS','DESIGN','STRUCTURES','ELECTRONICS','MATERIALS']
    .map((name,i)=>new T.MeshLambertMaterial({map:paint(64,256,g=>{
      g.fillStyle='#fffdf7';g.fillRect(0,0,64,256)
      g.fillStyle='#463b236f';g.fillRect(0,0,4,256);g.fillRect(61,0,3,256)
      for(const y of [11,17,169,241])g.fillRect(0,y,64,3)
      g.save();g.translate(23,29);g.rotate(half)
      g.font='bold 18px serif';g.fillStyle='#17171d';g.fillText(name,0,0,128);g.restore()
      g.fillStyle='#eeeac5';g.fillRect(5,184,54,41)
      g.fillStyle='#2b373a';g.font='bold 16px sans-serif';g.fillText(String(526+i*17),18,209)
    })}))
  const covers=[0xd75d41,0xd4ba92,0x64899d,0x28786a,0x884c50,0x6899b6,0xbaa467,0xffc057,0x4a6698,0xded5bc]
  function bookcase(x:number,z:number,bay:number){
    const len=3.18
    block(x,z,len,.66);shade(x,z,4.4,1.6)
    box(trim,x,1,z,len,1.98,.1,wood)
    for(const s of [-1,1]){
      box(honey,x+s*1.57,.99,z,.066,1.98,.65,wood)
      box(oak,x+s*.53,.99,z,.031,1.98,.62,wood)
      box(oak,x+s*1.61,1,z,.021,1.83,.48,wood)
    }
    box(trim,x,.044,z,len,.089,.59)
    for(let r=0;r<6;r++){
      const h=.11+.363*r
      box(oak,x,h,z,len,.044,.65,wood)
      if(r===5)break
      for(let section=-1;section<=1;section++){
        const mid=x+section*1.05
        let u=mid-.477
        const limit=mid+.482-(random()<.17?.24:0)
        while(u<limit-.075){
          const width=.034+random()*.041
          const ht=.213+random()*.116
          const mat=spines[Math.floor(random()*8)]
          const col=covers[Math.floor(random()*covers.length)]
          // One instance spans both sides of the stack.
          put(book,mat,col,u+width*.5,h+.021+ht*.5,z+(random()-.5)*.015,width-.003,ht,.53+random()*.066)
          u+=width
        }
      }
    }
    box(honey,x,1.982,z,len+.07,.076,.7,wood)
    const signX=x+1.62
    label('0'+(bay+1)+'  /  '+(510+bay*20),signX,1.68,z,.53,.172,half)
  }
  let index=0
  for(const z of [-9,-6.38,-3.76,-1.14])for(const x of [-8.54,-4.94])bookcase(x,z,index++)

  const paper=new T.MeshLambertMaterial({map:paint(256,256,g=>{
    g.fillStyle='#fffde9';g.fillRect(0,0,256,256)
    g.fillStyle='#8c7770';g.font='bold 11px serif';g.fillText('JOURNAL    /    47',21,26)
    for(let i=0;i<25;i++)g.fillRect(21,42+7.36*i,128+random()*91,2)
    g.fillRect(116,238,18,3)
  })})
  const monitor=new T.MeshBasicMaterial({map:paint(512,320,g=>{
    g.fillStyle='#e6edf2';g.fillRect(0,0,512,320)
    g.fillStyle='#135172';g.fillRect(0,0,512,52);g.fillRect(0,0,113,320)
    g.fillStyle='#f3fbff';g.font='bold 22px sans-serif';g.fillText('SRM    /    LIBRARY CATALOGUE',24,34)
    for(let i=0;i<6;i++){
      g.fillStyle='#77a9bc';g.fillRect(20,79+i*37,71,7)
      g.fillStyle='#274252';g.fillRect(157,80+i*37,164+random()*104,8)
      g.fillStyle='#8a9da3';g.fillRect(157,94+i*37,116+random()*100,5)
    }
  })})
  function laptop(x:number,z:number,y:number,s:number){
    box(chrome,x,y+.012,z,.38,.024,.24)
    box(ink,x,y+.026,z-.033*s,.33,.005,.12)
    box(0x8a9193,x,y+.026,z+.068*s,.11,.005,.054)
    const a=s>0?0:Math.PI
    put(cube,base,graphite,x,y+.141,z-.136*s,.38,.252,.017,a,-.18)
    face(monitor,x,y+.141,z-.127*s,.349,.214,a,-.18)
  }
  function study(x:number,z:number,y:number,side:number){
    shade(x,z,.78,.55,y+.002)
    for(const s of [-1,1]){
      box(0xb4804a,x+.1*s,y+.024,z,.2,.048,.28)
      box(0xfff5de,x+.099*s,y+.029,z,.197,.046,.27)
      face(paper,x+.099*s,y+.053,z,.197,.264,side>0?0:Math.PI,-half)
    }
    box(navy,x+.244,y+.006,z,.013,.012,.15,base,.21)
  }
  function stack(x:number,z:number,y:number,num:number){
    shade(x,z,.66,.49,y+.002)
    for(let i=0;i<num;i++){
      const rot=(random()-.5)*.16
      box(covers[Math.floor(random()*10)],x,y+i*.041+.02,z,.239,.041,.322,base,rot)
      box(0xfaefd9,x,y+i*.041+.02,z,.23,.028,.324,base,rot)
    }
  }
  function seat(x:number,z:number,s:number){
    block(x,z,.63,.64);shade(x,z,1.25,1.24)
    pillar(ink,x,.246,z,.077,.374)
    for(let j=0;j<5;j++){
      const a=j*2*Math.PI/5,dx=Math.sin(a),dz=Math.cos(a)
      box(graphite,x+dx*.158,.098,z+dz*.158,.051,.044,.321,base,a)
      box(ink,x+dx*.282,.046,z+dz*.282,.052,.09,.08,base,a)
    }
    put(cushion,base,chair,x,.462,z,.57,.112,.543)
    put(cushion,base,0xd7b78b,x,.703,z+s*.263,.546,.455,.094,0,s*.138)
    for(let j=0;j<3;j++)box(0xcaa47b,x,.648+j*.078,z+s*(.205+j*.011),.49,.008,.012)
    for(const q of [-1,1]){
      box(graphite,x+q*.282,.52,z,.032,.24,.054)
      box(graphite,x+q*.282,.634,z,.042,.043,.295)
    }
  }
  function table(x:number,z:number,n:number,carrel=false){
    const w=3.12,d=1.39
    block(x,z,w,d);shade(x,z,w*1.46,d*1.88)
    box(oak,x,.759,z,w,.071,d,wood)
    box(0xd0b68e,x,.796,z,w-.43,.006,d-.39,wood)
    for(const s of [-1,1]){
      box(trim,x,.69,z+s*.571,w-.31,.111,.05,wood)
      for(const q of [-1,1]){
        const dx=x+q*1.42,dz=z+s*.546
        box(honey,dx,.36,dz,.129,.72,.134,wood)
        shade(dx,dz,.4,.4)
      }
      for(const i of [-1,0,1]){
        const dx=x+i*.912
        seat(dx,z+s*(.953+random()*.136),s)
        if((i+s+n)%5===0)laptop(dx,z+s*.395,.8,s)
        else if((i+n+s)%3===0)study(dx,z+s*.37,.8,s)
      }
      stack(x+s*1.283,z,.8,2+n%3)
    }
    if(carrel){
      box(trim,x,1.05,z,w,.508,.06,wood)
      for(const s of [-1,1]){
        box(oak,x,1.054,z+.037*s,w-.055,.447,.02,wood)
        box(oak,x+s*.462,1.043,z,.051,.5,d,wood)
        box(trim,x+s*.462,1.292,z,.06,.025,d)
      }
    }
  }
  let n=0
  for(const z of [-8.95,-4.64,-.33,3.78])for(const x of [4.94,8.55])table(x,z,n++,z>3)
  // Circulation desk and book return.
  block(-6.78,2.71,5.28,1.05)
  shade(-6.78,2.71,6.9,2.24)
  box(honey,-6.78,.502,2.71,5.28,1.004,1,wood)
  box(trim,-6.78,.075,2.71,5.38,.15,1.04,wood)
  box(trim,-6.78,1,2.71,5.48,.08,1.13,wood)
  box(oak,-6.78,1.047,2.71,5.52,.025,1.15,wood)
  for(let i=0;i<4;i++)box(oak,-8.68+i*1.27,.576,3.214,1.211,.737,.04,wood)
  label('ISSUE   /   RETURN',-6.78,.592,3.244,1.98,.36)
  for(const x of [-8.08,-5.48]){
    seat(x,1.55,-1)
    box(graphite,x,1.076,2.69,.386,.03,.22)
    box(ink,x,1.199,2.69,.069,.275,.063)
    box(graphite,x,1.38,2.691,.609,.393,.049)
    face(monitor,x,1.38,2.663,.576,.348,Math.PI)
    box(ink,x,1.073,2.356,.414,.029,.126)
    stack(x-.616,2.779,1.06,3)
  }
  // Visible wayfinding on both sides of the library.
  function hanging(text:string,x:number,z:number,w:number){
    box(0x193657,x,2.784,z,w,.396,.098)
    for(const s of [-1,1]){
      pillar(ink,x+w*.401*s,3.187,z,.012,.411)
      label(text,x,2.785,z+s*.054,w-.015,.388,s>0?0:Math.PI)
    }
  }
  hanging('READING HALL',0,-1.29,2.31)
  hanging('BOOK STACKS',-5.15,.478,2.04)
  hanging('REFERENCE',6.19,1.94,2.05)
  hanging('CIRCULATION',-6.78,3.166,2.2)
  // Entrance wall separates the reading hall and the elevator lobby.
  for(const s of [-1,1]){
    const x=s*6.65
    block(x,6.58,8.7,.23)
    box(stone,x,H/2,6.58,8.7,H,.22)
    box(trim,x,.091,6.58,8.71,.182,.26)
    box(honey,s*2.24,1.66,6.58,.31,3.32,.45,wood)
    box(honey,x,2.954,6.58,8.8,.483,.31,wood)
    for(let i=0;i<7;i++){
      box(0xd6c49e,s*(3.02+i*1.19),2.95,6.58,1.132,.39,.339,wood)
    }
    for(let i=0;i<2;i++){
      const x=s*(.632+1.211*i)
      block(x,6.58,.281,1.27)
      put(cushion,base,chrome,x,.542,6.58,.27,1.084,1.242)
      box(ink,x,1.085,6.58,.223,.022,.985)
      box(0x85f599,x,1.103,6.956,.118,.011,.068,luminous)
      box(0x98d2dc,x,1.103,6.218,.118,.011,.068,luminous)
      shade(x,6.58,.68,1.84)
    }
    // Secondary lanes have fixed glass barriers. The centre lane opens.
    block(s*1.223,6.58,1.1,.06)
    box(0x46a097,s*1.223,.634,6.58,1.014,.692,.052,glass)
    box(chrome,s*1.223,.979,6.58,1.01,.018,.057)
  }
  const doors:T.Mesh[]=[]
  for(const s of [-1,1]){
    const door=new T.Mesh(new T.BoxGeometry(.495,.716,.055),new T.MeshLambertMaterial({
      color:0x52aba6,transparent:true,opacity:.47,depthWrite:false
    }))
    door.position.set(s*.25,.652,6.58)
    doors.push(door);scene.add(door)
  }
  box(stone,0,3.08,6.58,4.66,.59,.31)
  label('CENTRAL LIBRARY',0,3.066,6.747,2.97,.49)
  label('EXIT    ↑',0,3.066,6.415,1.49,.429,Math.PI,'#176f5a')
  // A pair of brushed-steel lift doors, announcement boards and foyer benches.
  box(graphite,0,1.432,11.92,6.66,2.864,.24)
  block(0,11.92,6.66,.28)
  for(const s of [-1,1]){
    const x=s*1.68
    box(ink,x,1.186,11.77,1.764,2.372,.149)
    for(const q of [-1,1]){
      box(0xa7a4a0,x+q*.386,1.137,11.682,.758,2.271,.045)
      box(chrome,x+q*.77,1.141,11.656,.036,2.29,.083)
      box(0xd6d6c7,x+q*.534,1.22,11.654,.036,2.138,.012)
    }
    label('LIFT  '+(s<0?'01':'02'),x,2.572,11.79,1.07,.264,Math.PI)
    box(chrome,s*.635,1.192,11.74,.175,.374,.044)
    box(0x8ce59d,s*.635,1.274,11.712,.07,.065,.011,luminous)
    const bx=s*7.08
    if(connected&&s<0){
      // Deposit counter return and wood card index at the corner in 174r.
      block(-7.537,7.121,6.878,.721)
      box(oak,-7.537,.524,7.121,6.878,1.048,.721,wood)
      box(trim,-7.537,.055,7.121,6.912,.11,.734)
      box(trim,-7.537,1.075,7.121,6.975,.051,.781)
      for(let j=0;j<9;j++){
        const u=-10.577+j*.763
        box(honey,u,1.453,6.798,.754,.649,.183,wood)
        box(0x503c2d,u,1.509,6.901,.704,.528,.042)
        box(0xefddb8,u,.54,7.482,.748,.917,.031,wood)
      }
      label('CENTRAL LIBRARY',-7.628,2.162,6.718,2.576,.341)
      for(const x of [-3.791,-3.101])for(const z of [6.98,7.539])box(trim,x,.36,z,.051,.72,.051)
      box(honey,-3.446,.989,7.258,.868,.699,.736,wood)
      block(-3.446,7.258,.868,.736)
      for(let ix=-1;ix<=1;ix++)for(let iy=0;iy<4;iy++){
        const x=-3.446+ix*.259,y=.753+iy*.154
        box(trim,x,y,7.639,.253,.148,.028,wood)
        box(0xe4c37d,x,y,7.672,.079,.025,.046)
      }
      // Sliding glass leaves stand open, with blue circular marks as in 175.
      for(const sx of [-1,1]){
        const x=sx*1.647
        box(0x81c9d3,x,1.29,7.645,1.149,2.58,.038,glass)
        block(x,7.645,1.149,.044)
        box(chrome,x,2.61,7.645,1.179,.07,.083)
        for(const d of [-1,1])box(chrome,x+d*.573,1.29,7.645,.024,2.58,.047)
        for(const y of [.38,.424,.468])box(white,x,y,7.682,1.143,.016,.021)
        put(barrel,base,0xfafae9,x,1.443,7.672,.33,.021,.33,0,half)
        put(barrel,base,navy,x,1.443,7.69,.299,.021,.299,0,half)
        label('SRM',x,1.444,7.709,.23,.103)
      }
      box(honey,0,2.676,7.645,4.6,.11,.184,wood)
      continue
    }
    block(bx,9.734,3.744,.69);shade(bx,9.73,4.74,1.62)
    for(let i=-2;i<=2;i++){
      const x=bx+i*.706
      put(cushion,base,0x983e42,x,.481,9.75,.677,.116,.631)
      put(cushion,base,0x9e353e,x,.744,10.023,.677,.515,.118,0,.164)
      pillar(ink,x,.228,9.75,.066,.456)
      box(ink,x,.051,9.75,.558,.069,.074)
    }
    box(ink,bx,.366,9.75,3.47,.079,.096)
    const notice=new T.MeshLambertMaterial({map:paint(768,448,g=>{
      g.fillStyle='#885829';g.fillRect(0,0,768,448)
      g.fillStyle='#145470';g.fillRect(15,15,738,418)
      g.fillStyle='#fff4d7';g.font='bold 39px sans-serif'
      g.fillText(s<0?'LIBRARY SERVICES':'NEW ARRIVALS',56,88)
      for(let i=0;i<5;i++){
        const dx=54+i*134
        g.fillStyle=['#ffe9cc','#e8f8ff','#fffbc2'][i%3];g.fillRect(dx,129,116,244)
        g.fillStyle='#34506c';g.fillRect(dx+13,151,86,17)
        g.fillStyle='#948887'
        for(let j=0;j<15;j++)g.fillRect(dx+13,189+j*10,35+random()*56,4)
      }
    })})
    face(notice,bx,1.733,11.985,3.144,1.827,Math.PI)
  }
  // Quiet study notices and subject posters at the ends of the aisles.
  const topics=['DESIGN','MATHEMATICS','ENGINEERING','COMPUTING']
  for(let j=0;j<4;j++){
    const poster=new T.MeshBasicMaterial({map:paint(384,512,g=>{
      g.fillStyle='#fff3d6';g.fillRect(0,0,384,512)
      g.fillStyle=['#a64f2e','#186474','#2e4d69','#387662'][j]
      g.fillRect(11,11,362,323)
      g.save();g.translate(192,167)
      g.strokeStyle='#ffda93';g.lineWidth=3.2
      for(let i=0;i<21;i++){
        g.rotate(.14)
        g.strokeRect(-94+i*1.8,-94+i*2.7,188-i*3.6,188-i*4)
      }
      g.restore()
      g.textAlign='center';g.fillStyle='#273849';g.font='bold 34px sans-serif';g.fillText(topics[j],192,402,317)
      g.font='20px sans-serif';g.fillText('SRM   /   CENTRAL LIBRARY',192,457)
    })})
    for(const s of [-1,1]){
      const z=-8.01+j*3.72
      box(trim,10.953*s,1.82,z,.081,1.37,1.06,wood)
      face(poster,10.903*s,1.82,z,1,1.31,-s*half)
      if(j%2===1) {
        const center=z-1.78
        box(0xece7da,10.844*s,2.78,center,.289,.385,1.24)
        for(let k=0;k<4;k++)box(0x8a8275,10.694*s,2.64+k*.02,center,.021,.016,1.12)
        box(0x479159,10.696*s,2.83,center+.48,.022,.031,.037)
      }
    }
  }
  label('SILENCE  PLEASE',2.44,1.88,-1.594,.521,.14)
  label('QUIET  ZONE',-2.44,1.88,-1.594,.521,.14)
  const clockArt=new T.MeshBasicMaterial({map:paint(384,384,g=>{
    g.fillStyle='#fffdf2';g.fillRect(0,0,384,384)
    g.translate(192,192)
    g.lineWidth=14;g.strokeStyle='#413d31';g.beginPath();g.arc(0,0,181,0,2*Math.PI);g.stroke()
    g.fillStyle='#25231f'
    for(let i=0;i<60;i++){g.rotate(Math.PI/30);g.fillRect(i%5?-2:-5,147,i%5?4:10,i%5?12:26)}
  })})
  face(clockArt,0,2.47,11.784,.55,.55,Math.PI)
  const hands=[.134,.196].map(len=>{
    const hand=new T.Mesh(new T.BoxGeometry(.017,len,.009).translate(0,len/2,0),new T.MeshBasicMaterial({color:graphite}))
    hand.position.set(0,2.47,11.77)
    scene.add(hand)
    return hand
  })

  for(const [shape,byMat] of groups)for(const [mat,{matrices,colors}] of byMat){
    const mesh=new T.InstancedMesh(shape,mat,matrices.length)
    const c=new T.Color()
    for(let i=0;i<matrices.length;i++){
      mesh.setMatrixAt(i,matrices[i]);mesh.setColorAt(i,c.setHex(colors[i]))
    }
    mesh.computeBoundingSphere()
    scene.add(mesh)
  }
  groups.clear()
  function canMove(x:number,z:number){
    const r=.194
    if(connected&&x< -10.77&&x>= -11&&z>7.39&&z<10.81)return true
    if(Math.abs(x)>10.77||Math.abs(z)>11.65)return false
    for(const o of obstacles)if(x>o[0]-r&&x<o[2]+r&&z>o[1]-r&&z<o[3]+r)return false
    return true
  }
  const clock=new Date()
  let seconds=clock.getUTCHours()*3600+clock.getUTCMinutes()*60+clock.getUTCSeconds()+19800
  function update(dt:number,x:number,z:number){
    const open=Math.hypot(x,z-6.58)<1.99
    for(const gate of doors){
      gate.position.x=T.MathUtils.damp(gate.position.x,Math.sign(gate.position.x)*(open?.745:.25),8,dt)
    }
    seconds+=dt
    hands[0].rotation.z=Math.PI*seconds/21600
    hands[1].rotation.z=Math.PI*seconds/1800
  }
  const spawn:[number,number]=[-.16,3.45]
  update(0,...spawn)
  return {scene,spawn,yaw:-.018,canMove,update}
}
