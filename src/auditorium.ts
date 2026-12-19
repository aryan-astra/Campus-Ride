import * as T from 'three'
import { paint, Parts } from './geometry.ts'
import { randomSequence } from './data.ts'

const pi=Math.PI,half=pi/2
const sides=[-1,1]
const width=34.8, wall=width/2, back=22.08, ceiling=12.16
const apron=-16.3, stage=1.38, stairRun=2.68, count=8, stairCenter=10.61
const rise=.214, depth=1.054, pitch=.552
const white='#f7f4e9',cream='#eee6d6',black='#17191d',steel='#aeb7bc'
const blue='#11396d',oak='#b96e21',gold='#d39e57'
const blueRows=19,redRows=9,firstBlue=-.63
type SeatRow={z:number,y:number,blue:boolean}
const banks=[{x:-12.541,n:12},{x:0,n:28},{x:12.541,n:12}]
const rowList:SeatRow[]=[]
for(let j=0;j<redRows;j++)rowList.push({z:-11.68+j*depth,y:0,blue:false})
for(let j=0;j<blueRows;j++)rowList.push({z:firstBlue+j*depth,y:(j+1)*rise,blue:true})

// These profiles are shared by the visible risers and the walking surface.
// A short ease over each nosing prevents a camera jump on a stair.
function floorHeight(x:number,z:number){
  if(z<=apron)return stage
  if(z<apron+stairRun&&Math.abs(Math.abs(x)-stairCenter)<1.15){
    let y=0
    for(let i=1;i<=count;i++){
      const edge=apron+i*stairRun/count
      y+=stage/count*(1-T.MathUtils.smoothstep(z,edge-.182,edge))
    }
    return y
  }
  const t=(z-firstBlue+depth*.5)/depth
  const i=Math.floor(t)
  return Math.max(0,Math.min(blueRows,i+T.MathUtils.smoothstep(t-i,0,.26)))*rise
}
function canMove(x:number,z:number){
  const a=Math.abs(x)
  if(a>wall-.78||z>back-.24||z< -25.05)return false
  if(z<apron-.22){
    if(a>15.95)return false
    if(a>11.52&&z> -17.795)return false
    if(z> -17.09&&Math.abs(Math.abs(a-stairCenter)-1.108)<.201)return false
    if(x>11.915&&x<13.361&&z< -18.302&&z> -19.511)return false
    if(x< -12.24&&x> -15.88&&z> -20.46&&z< -19.02)return false
    return true
  }
  // Access to the platform is exclusively via the two side flights.
  if(a>16.37&&z< -6.135&&z> -12.089)return false
  if(z<apron+.24&&Math.abs(a-stairCenter)>.91)return false
  if(z<apron+stairRun+.16&&(Math.abs(a-stairCenter)>.91&&Math.abs(a-stairCenter)<1.36))return false
  if(z<apron+1.08&&a>11.82)return false
  if(z<apron+.887&&Math.abs(a-6.64)<.815)return false
  for(const row of rowList){
    if(z<row.z-.434||z>row.z+.471)continue
    for(const bank of banks)if(Math.abs(x-bank.x)<pitch*bank.n*.5+.163)return false
  }
  return true
}

// Rounded outlines, shared vertices and up to three rings preserve the
// moulded shells and velvet cushions. Distant batches omit recessed trim.
function chairGeometry(isBlue:boolean,detailed:boolean){
  const pos:number[]=[],color:number[]=[],indices:number[]=[],uv:number[]=[]
  const cushion=new T.Color(isBlue?'#0758b6':'#7a1230')
  const resin=new T.Color(isBlue?'#30343c':'#4a1424')
  const trim=new T.Color(isBlue?'#3c414a':'#451721')
  const arm=new T.Color('#424349'),feet=new T.Color('#2e2e32')
  function vertex(x:number,y:number,z:number,c:T.Color,gain:number){
    pos.push(x,y,z);uv.push(x*2,(y-z)*2)
    color.push(c.r*gain,c.g*gain,c.b*gain)
  }
  function prism(c:T.Color,x:number,y:number,z:number,w:number,h:number,d:number,tilt=0,edge=0){
    const co=Math.cos(tilt),si=Math.sin(tilt)
    const rings=edge&&detailed?3:2
    const n=edge?(detailed?12:8):4,start=pos.length/3
    for(let k=0;k<rings;k++){
      const t=k/(rings-1)
      const a=w/2-(edge&&detailed&&k!==1?.012:0),b=h/2-(edge&&detailed&&k!==1?.012:0)
      const q=d*(t-.5)
      const round=edge*.293
      const points=edge&&detailed?
        [[a,b-edge],[a-round,b-round],[a-edge,b],[-a+edge,b],[-a+round,b-round],[-a,b-edge],
         [-a,-b+edge],[-a+round,-b+round],[-a+edge,-b],[a-edge,-b],[a-round,-b+round],[a,-b+edge]]:
        edge?[[a,b-edge],[a-edge,b],[-a+edge,b],[-a,b-edge],[-a,-b+edge],[-a+edge,-b],[a-edge,-b],[a,-b+edge]]:
        [[a,b],[-a,b],[-a,-b],[a,-b]]
      for(const [u,v] of points){
        vertex(x+u,y+v*co-q*si,z+v*si+q*co,c,(v>0?1.13:.73)*(edge&&k===1?1.03:.9))
      }
    }
    const last=start+n*(rings-1)
    for(let j=1;j<n-1;j++)indices.push(start,start+j+1,start+j,last,last+j,last+j+1)
    for(let k=0;k<rings-1;k++)for(let j=0;j<n;j++){
      const a=start+k*n+j,b=start+k*n+(j+1)%n
      indices.push(a,b,a+n,b,b+n,a+n)
    }
  }
  prism(resin,0,.754,.229,.515,.649,.084,.133,detailed?.049:0)
  prism(cushion,0,.769,.151,.487,.641,.135,.133,.058)
  prism(cushion,0,.473,-.035,.48,.481,.122,-half,detailed?.051:0)
  prism(arm,-.259,.67,-.025,.067,.428,.061,-half+.026)
  prism(feet,-.259,.325,.017,.046,.648,.134)
  prism(trim,0,.304,-.056,.511,.156,.238)
  if(detailed){
    prism(trim,0,.393,-.02,.487,.466,.069,-half)
    prism(feet,-.26,.032,.007,.101,.051,.337)
    prism(resin,-.25,.437,.17,.056,.371,.065,.134)
    prism(feet,0,.259,.087,.528,.053,.04)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(color,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(indices);geometry.computeVertexNormals()
  return geometry
}

/** T. P. Ganesan Auditorium. The hall and stage are aligned using tour views 222 and 223. */
export function createAuditorium(){
  const scene=new T.Scene(),p=new Parts()
  scene.background=new T.Color('#272635')
  scene.fog=new T.FogExp2('#edebde',.0031)
  scene.add(new T.HemisphereLight(0xfffcf5,0xc7b6ab,1.91))
  const key=new T.DirectionalLight(0xfff4e2,1.08)
  key.position.set(-4,13,6)
  scene.add(key)
  for(const [x,y,z,power] of [[-6,7.51,-20,55],[6,7.51,-20,55],[-9,7.37,-5,26],[9,7.37,-5,26],[0,7.1,8,22]]){
    const light=new T.PointLight(z< -16?0xfff3dc:0xeaf4ff,power,18,2)
    light.position.set(x,y,z)
    scene.add(light)
  }
  const box=p.box.bind(p)
  const mat=new T.MeshLambertMaterial(),lit=new T.MeshBasicMaterial()
  const plane=new T.PlaneGeometry(),cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,8)
  const pose=new T.Object3D(),random=randomSequence(223)
  const groups=new Map<T.Material,Map<T.BufferGeometry,[T.Matrix4,T.Color][]>>()
  function add(m:T.Material,g:T.BufferGeometry,c:string,x:number,y:number,z:number,w:number,h:number,d:number,ry=0,rx=0,rz=0){
    pose.position.set(x,y,z);pose.scale.set(w,h,d)
    pose.rotation.set(rx,ry,rz,'YXZ');pose.updateMatrix()
    if(!groups.has(m))groups.set(m,new Map())
    const group=groups.get(m)!
    if(!group.has(g))group.set(g,[])
    group.get(g)!.push([pose.matrix.clone(),new T.Color(c)])
  }
  function face(m:T.Material,x:number,y:number,z:number,w:number,h:number,ry=0,rx=0,c='#ffffff'){
    add(m,plane,c,x,y,z,w,h,1,ry,rx)
  }
  function rail(x:number,y:number,z:number,a:number,b:number,c:number,r=.023,color=steel){
    const dx=a-x,dy=b-y,dz=c-z
    add(mat,tube,color,(x+a)*.5,(y+b)*.5,(z+c)*.5,r,Math.hypot(dx,dy,dz),r,
      Math.atan2(dx,dz),Math.atan2(Math.hypot(dx,dz),dy))
  }
  function panel(w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void,unlit=false){
    const map=paint(w,h,draw)
    return unlit?new T.MeshBasicMaterial({map}):new T.MeshLambertMaterial({map})
  }
  function texture(c:CanvasRenderingContext2D,amount:number){
    const w=c.canvas.width,h=c.canvas.height,data=c.getImageData(0,0,w,h)
    for(let i=0;i<data.data.length;i+=4){
      const v=amount*(random()-.5)
      data.data[i]+=v;data.data[i+1]+=v;data.data[i+2]+=v
    }
    c.putImageData(data,0,0)
  }
  // Tiled ceiling, acoustic panels and warm hardwood. The seams in each
  // canvas continue across its neighbours when repeated on the room shell.
  const ceilingTile=panel(512,512,c=>{
    c.fillStyle='#e9e5db';c.fillRect(0,0,512,512)
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      const x=i*64,y=j*64
      c.fillStyle=['#e7e4d9','#e3e0d7','#e8e6e1'][Math.floor(random()*3)]
      c.fillRect(x,y,64,64)
      c.strokeStyle='#aaa498';c.lineWidth=1.4;c.strokeRect(x,y,64,64)
      c.strokeStyle='#fcf5e8';c.lineWidth=1;c.strokeRect(x+1,y+1,62,62)
    }
    texture(c,10)
  })
  const acoustic=panel(384,384,c=>{
    c.fillStyle='#fffdf3';c.fillRect(0,0,384,384)
    for(let i=0;i<6;i++)for(let j=0;j<6;j++){
      const x=i*64,y=j*64
      c.fillStyle=['#eae7dc','#e5e1d6','#e9e8e2'][Math.floor(random()*3)]
      c.fillRect(x+2,y+2,60,60)
      c.fillStyle='#aca99f'
      for(let k=0;k<12;k++)for(let l=0;l<12;l++)c.fillRect(x+5+k*4.84,y+5+l*4.84,1.8,1.8)
    }
    texture(c,10)
  })
  function oakPanel(boards:boolean){
    return panel(1024,512,c=>{
      const h=boards?24:512
      for(let j=0;j<512;j+=h){
        let i=boards?-234*random():0
        while(i<1024){
          const l=boards?138+random()*240:1024
          c.fillStyle=boards?['#e2bc8b','#deb37d','#dbae78','#daad76','#e7c298'][Math.floor(random()*5)]:'#c37c2e'
          c.fillRect(i,j,l,h)
          c.strokeStyle=boards?'#67442188':'#834008';c.strokeRect(i,j,l,h)
          for(let t=0;t<(boards?63:3000);t++){
            c.fillStyle=t%2?'#451a0a16':'#ffffdd1a'
            const u=i+random()*l*.87
            c.fillRect(u,j+random()*h,Math.min(10+random()*l*.36,i+l-u),.8+random()*.88)
          }
          i+=l
        }
      }
      texture(c,13)
    })
  }
  const walnut=oakPanel(false),boards=oakPanel(true)
  const granite=panel(512,512,c=>{
    c.fillStyle='#645d54';c.fillRect(0,0,512,512)
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      c.fillStyle=['#71695d','#716557','#6b6359','#706554'][Math.floor(random()*4)]
      c.fillRect(i*128+1,j*128+1,127,127)
      c.strokeStyle='#b39e8571';c.strokeRect(i*128,j*128,128,128)
    }
    for(let i=0;i<10700;i++){
      c.fillStyle=i%2?'#f8edde38':'#22191255'
      c.fillRect(random()*512,random()*512,random()*1.77,random()*1.67)
    }
    texture(c,17)
  })
  const tread=panel(256,256,c=>{
    c.fillStyle='#aca9a0';c.fillRect(0,0,256,256)
    for(let i=0;i<7500;i++){
      c.fillStyle=i%2?'#4334294c':'#fbf9ef61'
      c.fillRect(random()*256,random()*256,random()*2.36,random()*1.35)
    }
    c.strokeStyle='#737266';c.lineWidth=1;c.strokeRect(0,0,256,256)
    c.fillStyle='#d7d6c9';c.fillRect(0,2,255,2)
  })
  for(const [m,w,h] of [[ceilingTile,7,10],[acoustic,2,4],[walnut,1,1],[boards,4.1,3.08],
    [granite,10,5],[tread,32,1]] as const){
    const map=m.map!
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.repeat.set(w,h)
  }
  // Reflect the actual grid of luminous ceiling panels across the varnish.
  // A ray mirrored at the floor meets the ceiling in world coordinates.
  // The footprint widens as the view becomes oblique to avoid sparkling.
  const lightX=3.02,lightZ=2.97
  function polish(m:T.Material,amount:number){
    m.customProgramCacheKey=()=>'auditorium-floor-'+amount
    m.onBeforeCompile=shader=>{
      shader.uniforms.polish={value:amount}
      shader.fragmentShader='uniform float polish;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 v = inverseTransformDirection(vViewPosition,viewMatrix);
        vec3 p = cameraPosition - v * length(vViewPosition);
        float dist = (12.16-p.y)/max(.019,v.y);
        vec2 at = p.xz-dist*v.xz;
        vec2 radial = (at - vec2(0.,1.1))/vec2(3.02,2.97);
        vec2 d = abs(fract(radial+.5)-.5);
        float r = max(d.x,d.y);
        float cone = 1.-smoothstep(.085,.22,r);
        float lamp = 1.-smoothstep(.039,.105,r);
        float clip = 1.-smoothstep(.0,1.5,max(abs(at.x)-15.68,max(at.y-19.5,-17.48-at.y)));
        float sheen = (.018+.72*pow(1.-clamp(v.y,0.,1.),2.)) * polish;
        outgoingLight += clip*vec3(1.,.954,.827)*(lamp*.68+cone*.19+.065)*sheen;
        #include <opaque_fragment>
      `)
    }
  }
  polish(granite,1)
  polish(boards,.37)
  box('#3e3a34',0,-.193,-2.77,width,.37,50.08)
  const stepsBegin=firstBlue-depth*.5
  face(granite,0,0,(stepsBegin+apron)*.5,width,stepsBegin-apron,0,-half)
  const platformStart=firstBlue+(blueRows-.5)*depth
  for(let i=0;i<blueRows;i++){
    const y=(i+1)*rise,z=firstBlue+i*depth
    box('#77756a',0,y*.5,z,width,y-.006,depth)
    face(tread,0,y,z,width,depth,0,-half)
    box('#5e5a4f',0,y-.021,z-depth*.5,width,.038,.019)
    for(const direction of sides){
      for(const dx of [8.47,16.42]){
        const length=dx<10?1.43:.836
        box('#393a38',direction*dx,y-.035,z-depth*.5-.014,length,.061,.036)
        add(lit,cube,'#ffdc9a',direction*dx,y-.036,z-depth*.5-.035,length*.96,.025,.013)
      }
    }
  }
  const top=blueRows*rise
  box('#96938c',0,top*.5,(back+platformStart)*.5,width,top-.004,back-platformStart)
  for(let j=0;j<3;j++)face(tread,0,top,platformStart+(j+.5)*(back-platformStart)/3,width,(back-platformStart)/3,0,-half)
  // Stage deck, side stairs, the cream panelled front and brass trim.
  const end=-25.64
  box('#f0e3cf',0,stage*.5-.01,(apron+end)*.5,33.38,stage-.02,apron-end)
  face(boards,0,stage,(apron+end)*.5,33.38,apron-end,0,-half)
  box('#e2ccac',0,stage-.059,apron+.057,18.68,.113,.141)
  box(white,0,stage-.157,apron+.028,18.72,.087,.224)
  box('#c5b398',0,.12,apron+.033,18.72,.218,.158)
  for(let j=-7;j<=7;j++){
    const x=j*1.219
    box('#f4ecdc',x,stage*.51,apron+.047,1.157,.921,.092)
    box('#b9ac9a',x,stage*.51,apron+.105,1.063,.749,.038)
    box('#e8ddca',x,stage*.51,apron+.13,.99,.694,.042)
  }
  box('#887045',0,.455,apron+.164,1.921,.774,.114)
  box('#b99e74',0,.456,apron+.224,1.82,.677,.029)
  for(const s of sides){
    for(let i=0;i<count;i++){
      const y=stage*(1-i/count),z=apron+stairRun*(i+.5)/count
      box('#a8997f',s*stairCenter,y*.5,z,2.31,y-.012,stairRun/count)
      box(cream,s*stairCenter,y-.014,z,2.32,.028,stairRun/count+.014)
      box('#716964',s*stairCenter,y-.029,z+.171,2.27,.042,.014)
    }
    for(const sign of sides){
      const x=s*stairCenter+sign*1.108
      for(let k=0;k<=4;k++){
        const z=apron+k*stairRun/4,y=stage*(1-k/4)
        rail(x,y-.03,z,x,y+.931,z,.039)
        p.cyl('#888780',x,y+.034,z,.071,.14)
        p.ball(steel,x,y+.959,z,.064)
      }
      for(const y of [.325,.584,.915])rail(x,stage+y,apron,x,y,apron+stairRun,y>.8?.04:.022)
    }
    box('#e6dcc6',s*14.446,.53,apron+.335,5.32,1.06,.681)
    box(white,s*14.446,1.071,apron+.336,5.39,.092,.74)
    for(const k of [-1,1]){
      const x=s*6.64+.593*k
      rail(x,.01,apron+.531,x,.72,apron+.531)
      rail(x,.01,apron+.083,x,.72,apron+.083)
    }
    box(white,s*6.64,.757,apron+.312,1.296,.064,.576)
  }
  // Seat backs use a shared painted stencil atlas. A single draw places all
  // the numbers at the same tilt as the moulded housings.
  const numbers=panel(1024,256,c=>{
    c.fillStyle='#000';c.fillRect(0,0,1024,256)
    c.textAlign='center';c.textBaseline='middle'
    c.font='bold 24px "Liberation Sans",sans-serif';c.fillStyle='#e9e7d9'
    for(let k=0;k<52;k++)c.fillText(String(k+1),32+64*(k%16),32+Math.floor(k/16)*64)
  })
  const positions:number[]=[],coords:number[]=[],index:number[]=[]
  function number(x:number,y:number,z:number,k:number){
    const a=positions.length/3
    const q=k%16,r=3-Math.floor(k/16)
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      const t=(v-.5)*.119
      positions.push(x+(u-.5)*.126,y+.946+t,z+.305+t*.134)
      coords.push((q+u)/16,(r+v)/4)
    }
    index.push(a,a+1,a+2,a,a+2,a+3)
  }
  const shells=[false,true].map(b=>[chairGeometry(b,false),chairGeometry(b,true)])
  const velvetMap=paint(256,256,c=>{
    c.fillStyle='#f3f0eb';c.fillRect(0,0,256,256)
    for(let x=0;x<256;x+=4){
      c.fillStyle='#86654d18';c.fillRect(x,0,1,256)
      c.fillStyle='#ffffff63';c.fillRect(0,x,256,1)
    }
    for(let i=0;i<7;i++){
      const x=105+i*8
      c.fillStyle='#3344661b';c.fillRect(x,0,3,256)
      c.fillStyle='#ffffff32';c.fillRect(x+3,0,3,256)
    }
    texture(c,22)
  })
  velvetMap.wrapS=velvetMap.wrapT=T.RepeatWrapping
  const seats=new T.MeshPhongMaterial({vertexColors:true,specular:0x242126,shininess:18,map:velvetMap})
  const sections:{x:number,z:number,mesh:T.InstancedMesh,blue:boolean,depth:number}[]=[]
  const col=new T.Color()
  const fade=paint(64,64,c=>{
    const g=c.createRadialGradient(32,32,0,32,32,32)
    g.addColorStop(0,'white');g.addColorStop(.48,'#ffffffc0');g.addColorStop(1,'#ffffff00')
    c.fillStyle=g;c.fillRect(0,0,64,64)
  })
  const shadow=new T.MeshBasicMaterial({map:fade,color:0x201c24,transparent:true,depthWrite:false,opacity:.72})
  const softShadow=new T.MeshBasicMaterial({map:fade,color:0x141527,transparent:true,depthWrite:false,opacity:.242})
  const warm=new T.MeshBasicMaterial({map:fade,color:0xffeba4,transparent:true,depthWrite:false,opacity:.068,blending:T.AdditiveBlending})
  const glow=new T.MeshBasicMaterial({map:fade,color:0xfff9e7,transparent:true,depthWrite:false,opacity:.302,blending:T.AdditiveBlending})
  const rowCount=5
  for(let b=0;b<2;b++)for(const bank of banks){
    const list=rowList.filter(row=>row.blue===!!b)
    for(let start=0;start<list.length;start+=rowCount){
      const subset=list.slice(start,start+rowCount)
      const total=subset.length*bank.n
      const g=new T.InstancedMesh(shells[b][1],seats,total)
      let serial=0
      for(const row of subset){
        const {y,z}=row
        const w=bank.n*pitch
        face(shadow,bank.x,y+.009,z,w+1.25,.91,0,-half)
        for(let i=0;i<bank.n;i++){
          const x=bank.x+(i-(bank.n-1)*.5)*pitch
          g.setMatrixAt(serial,new T.Matrix4().makeTranslation(x,y,z))
          g.setColorAt(serial++,col.setScalar(.85+.215*random()))
          number(x,y,z,i+(bank.x===0?12:bank.x>0?40:0))
        }
        const end=bank.x+w*.5-.017
        box('#30333a',end,y+.334,z,.048,.661,.119)
        box('#40424a',end,y+.67,z,.063,.055,.434)
      }
      scene.add(g)
      sections.push({x:bank.x,z:subset[Math.floor(subset.length*.5)].z,mesh:g,blue:!!b,depth:subset.length*depth})
    }
  }
  // Keep all four LOD meshes owned by this room, so the interior cache
  // releases the inactive geometries as well as the currently drawn tier.
  for(const pair of shells)for(const geo of pair){
    const holder=new T.Mesh(geo,seats)
    holder.visible=false
    scene.add(holder)
  }
  const labels=new T.BufferGeometry()
  labels.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  labels.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
  labels.setIndex(index);labels.computeVertexNormals()
  const ink=new T.MeshBasicMaterial({map:numbers.map!,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  scene.add(new T.Mesh(labels,ink))
  // The ivory ceiling gently pitches toward a shallow ridge. The grid spans
  // the audience and the apron. A lower, brighter soffit covers the rostrum.
  const ceilingAt=(x:number)=>ceiling-.069*Math.abs(x)
  const lid=new T.PlaneGeometry(width,back-apron+.02,20,1)
  lid.rotateX(half)
  const vertices=lid.getAttribute('position')
  for(let i=0;i<vertices.count;i++)vertices.setY(i,ceilingAt(vertices.getX(i)))
  lid.computeVertexNormals()
  const roof=new T.Mesh(lid,ceilingTile)
  roof.position.set(0,.003,(back+apron)*.5)
  scene.add(roof)
  // Louvres and assorted square diffusers interrupt the luminous grid.
  const highTile=panel(96,96,c=>{
    c.fillStyle='#544f47';c.fillRect(0,0,96,96)
    c.strokeStyle='#adaaa3';c.lineWidth=3
    for(let i=0;i<12;i++){const a=i*4;c.strokeRect(a,a,96-2*a,96-2*a)}
  })
  for(let i=-5;i<=5;i++)for(let j=-5;j<=6;j++){
    const x=i*lightX,z=1.1+j*lightZ,y=ceilingAt(x)
    box('#b7b2a9',x,y-.044,z,.69,.105,.678)
    add(lit,cube,'#fffbe8',x,y-.122,z,.598,.052,.604)
    face(glow,x,y-.224,z,2.33,2.33,0,half)
    face(glow,x,y-.191,z,1.33,1.33,0,half)
    if(i<5&&j<6)face(highTile,x+lightX*.5,ceilingAt(x+lightX*.5)-.027,z+lightZ*.5,.327,.327,0,half)
  }
  // Paired wood-framed windows, blue acoustic columns and the lower hall
  // doors. On the rising tiers the wainscot also rises one bay at a time.
  const glass=panel(128,192,c=>{
    const g=c.createLinearGradient(0,0,0,192)
    g.addColorStop(0,'#192337');g.addColorStop(.65,'#33405b');g.addColorStop(1,'#0b1427')
    c.fillStyle=g;c.fillRect(0,0,128,192)
    c.fillStyle='#bdcde533'
    for(let j=0;j<5;j++)c.fillRect(2+j*26,12,7,151-j*9)
    c.fillStyle='#fbe4a277';c.fillRect(0,74,128,4)
    texture(c,15)
  })
  const exitPanel=panel(384,96,c=>{
    c.fillStyle='#376453';c.fillRect(0,0,384,96)
    c.fillStyle='white';c.textAlign='center';c.font='bold 72px Arial,sans-serif';c.fillText('EXIT',192,73)
  },true)
  function wallBay(x:number,y:number,z:number,angle:number,door:boolean,exit=false){
    const cos=Math.cos(angle),sin=Math.sin(angle)
    const w=door?2.37:1.23,h=door?2.57:1.68
    function beam(c:string,a:number,b:number,t:number,w:number,h:number,d:number){
      box(c,x+a*cos+t*sin,y+b,z-a*sin+t*cos,w,h,d,angle)
    }
    function card(material:T.Material,a:number,b:number,t:number,w:number,h:number){
      face(material,x+a*cos+t*sin,y+b,z-a*sin+t*cos,w,h,angle)
    }
    beam('#633e22',0,h*.5,.077,w+.161,h+.164,.162)
    beam('#39221a',0,h*.5,.173,w+.058,h+.061,.067)
    beam(white,0,h*.5,.211,w-.037,h-.03,.032)
    const paneH=door?.91:h-.19
    card(glass,0,h-.084-paneH*.5,.234,w-.17,paneH)
    for(let j=-1;j<=1;j++)beam(white,j*(w-.211)/4,h-.084-paneH*.5,.245,j?.04:.075,paneH,.036)
    for(let j=1;j<(door?2:4);j++)beam(white,0,h-.084-paneH*j/(door?2:4),.248,w-.167,.045,.039)
    beam(cream,0,.01,.242,w+.19,.086,.142)
    if(door){
      for(const s of sides){
        beam('#ddd4c1',s*w*.243,.759,.235,w*.423,1.31,.043)
        beam('#ece7da',s*w*.243,.753,.273,w*.387,1.248,.05)
        beam('#7e786f',s*.071,1.096,.312,.041,.431,.074)
      }
      beam('#876f5a',0,h*.5,.265,.032,h,.056)
      beam(oak,0,h+.195,.171,1.41,.223,.091)
      if(exit)card(exitPanel,0,h+.33,.243,1.22,.305)
      else add(lit,cube,'#ffe0a7',x+.24*sin,y+h+.194,z+.24*cos,.48,.105,.05,angle)
    }
  }
  const bays=8,total=back-apron,span=total/bays
  for(const s of sides){
    const angle=-s*half
    box('#e6e2d7',s*(wall+.115),ceiling*.5,(apron+back)*.5,.228,ceiling,total)
    for(let j=0;j<bays;j++){
      const z=apron+span*(j+.5)
      const floor=floorHeight(s*15,z),wainscot=2.89+floor*.72
      face(acoustic,s*(wall-.048),(ceiling+wainscot)*.5,z,span,ceiling-wainscot,angle)
      box('#af732e',s*(wall-.085),wainscot*.5,z,.169,wainscot,span)
      face(walnut,s*(wall-.187),wainscot*.5,z,span,wainscot,angle)
      for(const [y,h,c] of [[wainscot-.044,.113,'#e4a243'],[wainscot+.206,.175,'#422918'],[floor+.087,.166,'#473323']] as const)
        box(c,s*(wall-.18),y,z,.238,h,span)
      for(const k of sides){
        const t=z+k*span*.235
        const door=j===0&&k>0||j===2&&k<0||j===1&&k>0
        if(j<4)wallBay(s*(wall-.13),door?.014:.966,t,angle,door)
        const upperDoor=(j===6&&k>0)||(j===7&&k>0)
        if(!upperDoor)wallBay(s*(wall-.015),5.519,t,angle,false)
        else wallBay(s*(wall-.086),floorHeight(s*16,t),t,angle,true)
        box('#93918b',s*(wall-.083),9.78,t,.081,.224,.918)
        for(const a of [-1,0,1])box('#535155',s*(wall-.139),9.78+a*.055,t,.021,.024,.82)
      }
      if(j%2===0){
        box('#323035',s*(wall-.241),5.117,z,.388,.584,.347)
        box('#191b23',s*(wall-.446),5.114,z,.046,.543,.286)
        box('#9c9a96',s*(wall-.484),5.098,z,.033,.062,.055)
      }
      const x=s*(wall-.246),a=z-span*.5
      box(blue,x,(ceiling+wainscot)*.5,a,.491,ceiling-wainscot,.952)
      box('#143059',x-s*.242,(ceiling+wainscot)*.5,a,.049,ceiling-wainscot,.788)
      box('#9f631d',x,wainscot*.5,a,.485,wainscot,.948)
      box('#e0a146',x,wainscot-.016,a,.569,.178,1.112)
      box(cream,x-s*.265,wainscot+.305,a,.069,.184,.714)
      for(let i=0;i<5;i++)box('#57716d',x-s*.302,wainscot+.305,a+(i-2)*.107,.019,.044,.055)
    }
  }
  box(cream,0,ceiling*.5,back+.104,width,ceiling,.209)
  for(let j=-3;j<=3;j++)face(acoustic,width*j/7,(ceiling+top)*.5,back-.009,width/7,ceiling-top,pi)
  for(const v of [-13.66,-6.84,0,6.84,13.66])wallBay(v,top+.026,back,pi,true,v===0)
  box('#714e37',0,top+.105,back-.06,width,.205,.101)
  // Proscenium. The splayed side panels extend behind the side stair rails.
  for(const s of sides){
    const xc=s*14.616
    box('#acaba4',xc,ceiling*.5,apron-.494,5.535,ceiling,1.348)
    for(let i=0;i<4;i++)for(let j=0;j<5;j++){
      const x=s*(12.546+i*1.385),y=(j+.5)*2.368
      box(j%2?'#ccc8bc':'#d0ccc1',x,y,apron+.205,1.376,2.355,.088)
    }
    box('#b8b5a9',s*11.894,6.01,apron-.644,.233,11.83,1.81)
    box('#dfdad1',s*16.684,5.905,apron-.513,.298,11.53,1.549)
    box('#ede9dc',s*13.226,5.797,apron+.287,3.303,.082,.117)
    box('#fbf6ec',s*16.739,ceiling*.5,-20.944,.23,ceiling,9.368)
    box('#483f39',s*16.589,2.012,-20.944,.084,1.286,9.368)
    box('#2f3034',s*16.446,5.493,-21.272,.611,.532,.658)
    wallBay(s*16.528,stage,-23.797,-s*half,true)
  }
  // A backing closes the thin wedge between the flat stage soffit and
  // the main pitched ceiling where they meet the two wings.
  box('#c2bbae',0,11.073,-16.647,34.833,2.095,.341)
  box('#dbd4c9',0,10.338,-21.04,33.48,.257,9.446)
  box(white,0,5.96,-25.758,33.48,11.92,.25)
  for(let j=-5;j<=5;j++){
    add(lit,cube,'#fffdf9',j*2.797,10.18,-18.364,.644,.058,.636)
    add(lit,cube,'#fffdf9',j*2.797,10.18,-22.383,.644,.058,.636)
    face(glow,j*2.797,10.08,-18.364,1.91,1.91,0,half)
  }
  const motto=panel(2048,192,c=>{
    const grad=c.createLinearGradient(0,0,0,192)
    grad.addColorStop(0,'#aaa59f');grad.addColorStop(.43,'#e7ded0');grad.addColorStop(1,'#d2c7b8')
    c.fillStyle=grad;c.fillRect(0,0,2048,192)
    for(let j=0;j<16;j++){
      c.fillStyle='#756d63';c.fillRect(j*128,0,1.8,192)
      c.fillStyle='#fffdf5dd';c.fillRect(j*128+2,0,1.35,192)
    }
    for(const x of [261,1787]){
      c.save();c.translate(x,96)
      c.fillStyle='#fff8e7';c.beginPath();c.arc(0,0,63,0,pi*2);c.fill()
      c.strokeStyle='#877560';c.lineWidth=2;c.stroke()
      c.fillStyle='#1c4a80';c.beginPath();c.arc(0,0,49,0,pi*2);c.fill()
      c.fillStyle='#ece2c6'
      c.beginPath()
      for(let j=0;j<32;j++){
        const a=2*pi*j/32,r=j%2?29:37
        c.lineTo(r*Math.cos(a),r*Math.sin(a))
      }
      c.closePath();c.fill()
      c.fillStyle='#164177';c.font='bold 21px Arial,sans-serif';c.textAlign='center';c.fillText('SRM',0,7)
      c.restore()
    }
    c.font='900 116px Arial,sans-serif';c.textAlign='center';c.textBaseline='middle'
    c.strokeStyle='#fffdf6';c.lineWidth=7;c.fillStyle='#172d54'
    c.strokeText('LEARN. LEAP. LEAD',1024,101,1324);c.fillText('LEARN. LEAP. LEAD',1024,101,1324)
    texture(c,13)
  })
  box('#b3aa9f',0,10.993,apron-.29,23.69,2.403,.997)
  face(motto,0,10.992,apron+.219,23.69,2.405)
  box('#9e9382',0,9.776,apron-.25,23.699,.064,.994)
  // Soft scallops of the pelmet, with a gilt rope following the lower edge.
  const drape=new T.PlaneGeometry(23.51,.569,224,2)
  const dp=drape.getAttribute('position')
  for(let i=0;i<dp.count;i++){
    const x=dp.getX(i),low=dp.getY(i)<0
    const phase=(x/23.51+.5)*14*pi
    dp.setXYZ(i,x,dp.getY(i)-.168*Math.abs(Math.sin(phase))*(low?1:.44),.042*Math.sin(phase*8.))
  }
  drape.computeVertexNormals()
  const header=new T.Mesh(drape,new T.MeshPhongMaterial({color:0x101831,specular:0x342343,side:T.DoubleSide}))
  header.position.set(0,9.613,apron-.601)
  scene.add(header)
  for(let j=0;j<14;j++)for(let i=0;i<6;i++){
    const x=23.51*((j+i/6)/14-.5)
    const y=(a:number)=>9.343-.168*Math.sin(a*pi/6)
    rail(x,y(i),apron-.538,x+23.51/84,y(i+1),apron-.538,.023,gold)
    if(!i)p.ball(gold,x,9.316,apron-.536,.046)
  }
  for(let i=0;i<=6;i++){
    const x=(i-3)*3.317
    box(black,x,9.13,apron-.69,.037,.321,.043)
    box('#372d28',x,8.979,apron-.68,.55,.28,.158)
    add(lit,cube,'#fffce9',x,8.951,apron-.592,.449,.176,.072)
    face(glow,x,8.952,apron-.518,1.08,.887)
  }
  // Deep, irregular folds in the indigo stage curtain. The lower hem rises
  // slightly at the seams, leaving the supporting track visible.
  const cloth=new T.PlaneGeometry(21.94,8.691,584,18)
  const verticesCloth=cloth.getAttribute('position')
  const shade=new Float32Array(verticesCloth.count*3)
  for(let i=0;i<verticesCloth.count;i++){
    const x=verticesCloth.getX(i),y=verticesCloth.getY(i),t=.5+y/8.691
    const phase=x*16.3+.34*Math.sin(x*7.4)+.08*Math.cos(1.4*y)+.26*Math.sin(y*.36+x)
    const fold=.105*Math.sin(phase)+.027*Math.cos(3.1*phase)+.039*Math.sin(x*9.4)
    const bottom=Math.pow(1-t,12)
    verticesCloth.setXYZ(i,x,y+bottom*(.032+.027*Math.cos(x*3.4)+.024*Math.sin(phase)),fold)
    const intensity=(.63+.329*t+.19*Math.sin(phase)+.091*Math.sin(x*1.13))*(1-.49*bottom)
    const lightWash=Math.pow(Math.max(0,Math.cos(x*2.247)),4)*t*t
    new T.Color('#143768').multiplyScalar(intensity+.52*lightWash).toArray(shade,i*3)
  }
  cloth.setAttribute('color',new T.BufferAttribute(shade,3));cloth.computeVertexNormals()
  const curtain=new T.Mesh(cloth,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
  // The blackout backing eliminates pinholes at the grazing angles of the
  // deep pleats while the lower rail and the two side seams remain visible.
  box('#091733',0,5.893,-25.587,21.969,8.735,.037)
  curtain.position.set(0,5.884,-25.361);scene.add(curtain)
  box('#171d29',0,1.444,-25.491,22.24,.127,.211)
  for(let i=-5;i<=5;i++)p.cyl(steel,i*1.94,1.435,-25.248,.043,.11)
  for(const s of sides){
    box(white,s*11.152,5.85,-25.417,.402,9.212,.396)
    box('#4b4645',s*13.919,2.125,-25.566,5.228,1.44,.093)
    for(let j=0;j<6;j++)box('#88796b',s*(11.67+j*.899),9.198,-25.518,.513,.162,.077)
  }
  // Hinged stage access hatch, registration mark and low wooden desk at
  // stage left, visible beside the handrail in the stage panorama.
  for(const x of [-4.158,-2.937])box('#8e6b50',x,stage+.002,-17.54,.019,.005,2.344)
  for(const z of [-16.373,-18.704])box('#8e6b50',-3.547,stage+.002,z,1.236,.005,.019)
  box('#db4923',0,stage+.004,-20.95,.85,.008,.143)
  box('#74432d',-14.046,1.726,-19.712,3.128,.679,1.028)
  box('#e2b976',-14.046,1.749,-19.712,3.154,.614,1.06)
  box('#915f30',-14.046,2.116,-19.712,3.237,.125,1.13)
  box('#cfac72',-14.046,2.178,-19.712,3.245,.065,1.144)
  for(const s of sides){
    const x=s*11.746
    // Flown line arrays curve forward below paired bass enclosures.
    for(const d of [-.31,.31])rail(x+d,ceilingAt(x)-.031,-13.86,x+d,9.57,-13.86,.016,black)
    for(const y of [9.747,10.137]){
      box('#39383d',x,y,-13.84,1.24,.375,.72)
      box('#181c20',x,y,-13.445,1.137,.292,.091)
      for(const k of sides)box('#434044',x+k*.312,y,-13.397,.422,.18,.018)
    }
    let z=-13.158,y=9.661
    for(let k=0;k<9;k++){
      const angle=.046+k*.091
      box('#15171c',x,y,z,.865,.225,.502,0,0,angle)
      box('#323439',x,y-.243*Math.sin(angle),z+.243*Math.cos(angle),.813,.176,.044,0,0,angle)
      for(const a of sides)box('#696a6a',x+a*.413,y,z,.017,.165,.418,0,0,angle)
      y-=.213*Math.cos(angle);z-=.213*Math.sin(angle)
    }
  }
  // Small stage-right reading stand with a red surround and natural
  // timber inset. Opposite it, the access desk sits against the far wing.
  const sx=12.604,sz=-18.91
  box('#542315',sx,stage+.047,sz,.966,.089,.725)
  box('#9b241e',sx,stage+.521,sz,.929,1.011,.649)
  box('#d3b17c',sx,stage+.522,sz+.329,.788,.838,.037)
  box('#dbb785',sx-.464,stage+.522,sz,.039,.833,.541)
  box('#a53224',sx,stage+1.114,sz,.995,.099,.69,0,0,-.132)
  box('#7e281d',sx,stage+1.126,sz-.344,.996,.175,.044)
  face(shadow,sx,stage+.01,sz,1.84,1.42,0,-half)
  face(shadow,-14.046,stage+.01,-19.712,5.59,2.4,0,-half)
  // Short returns at the mouths of the stage stairways.
  for(const s of sides){
    for(const sign of sides){
      const x=s*stairCenter+sign*1.108
      rail(x,stage,-16.853,x,stage+.931,-16.853,.039)
      p.ball(steel,x,stage+.959,-16.853,.064)
      for(const a of [.325,.584,.915])
        rail(x,stage+a,-16.853,x,stage+a,apron,a>.8?.04:.022)
    }
    for(let i=0;i<4;i++){
      const z=-11.847+i*1.821
      rail(s*16.584,.034,z,s*16.584,.944,z,.033)
      p.cyl('#ac9e78',s*16.584,.051,z,.087,.1)
    }
    for(let i=0;i<3;i++)rail(s*16.584,.293+i*.33,-11.847,s*16.584,.293+i*.33,-6.384)
    // The narrow return in the wing, seen in 223r. The offstage passage
    // ends at a closed door, beyond the edge of the playable platform.
    for(const z of [-20.973,-22.177,-23.385])rail(s*16.263,stage,z,s*16.263,stage+.88,z)
    for(const y of [.197,.425,.646,.865])rail(s*16.263,stage+y,-20.973,s*16.263,stage+y,-23.385)
    // Dark edge beneath the lower wall, then a warm glow on the panels.
    for(let i=0;i<8;i++){
      const z=apron+span*(i+.5),level=floorHeight(0,z),y=2.89+level*.72
      face(warm,s*(wall-.35),y-.921,z,span,2.812,-s*half)
      face(warm,s*(wall-.32),9.721,z,span,3.711,-s*half)
      if(i<3)face(shadow,s*(wall-.541),.012,z,span*1.67,1.573,-s*half,-half)
    }
    for(const y of [.24,.47,.91])rail(s*16.263,stage+y,-23.385,s*16.512,stage+y,-23.385)
    // Wash lamps beside the curtains illuminate the crest of each fold.
    face(warm,s*6.847,9.603,-25.076,7.378,4.816)
    face(warm,s*3.093,9.468,-25.076,7.163,4.736)
    for(let j=0;j<8;j++){
      const z=apron+span*(j+.5)
      face(softShadow,s*(wall-.35),9.724,z,span*1.316,2.714,-s*half,0,'#686b76')
    }
  }
  // Flush repeated frames, trim and lights into instanced material batches.
  for(const [material,batches] of groups)for(const [geometry,entries] of batches){
    const mesh=new T.InstancedMesh(geometry,material,entries.length)
    entries.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)})
    scene.add(mesh)
  }
  groups.clear()
  scene.add(p.finish(false))
  const spawn:[number,number]=[0,19.6],exit:[number,number]=[0,21.5]
  function eyeHeight(x:number,z:number){return 1.625+floorHeight(x,z)}
  function update(_dt:number,x:number,z:number){
    for(const block of sections){
      const distance=Math.max(0,Math.abs(block.x-x)-(block.x===0?7.8:3.31))**2+Math.max(0,Math.abs(block.z-z)-block.depth*.5)**2
      block.mesh.geometry=shells[+block.blue][distance<2.37**2?1:0]
    }
  }
  update(0,...spawn)
  return {scene,spawn,yaw:0,exit,canMove,eyeHeight,update}
}
