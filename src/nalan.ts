import * as T from 'three'
import { paint, Parts } from './geometry.ts'
import { randomSequence } from './data.ts'

// Shared by the furniture, the seating marks on the floor and collision tests.
// The entrance faces a full-length passage and a crossing halfway down the hall.
const sides=[-1,1], pi=Math.PI, half=pi/2
const rows=[-13.3,-9.5,-5.7,-1.9,1.9,5.7,9.5,13.3]
const banks=[-18.95,-7.83,7.83,18.95]
const posts=[-19.4,-14.38,-8.1,-2.26,2.26,8.1,14.38,19.4]
const beams=[-15.2,-11.4,-7.6,-3.8,3.8,7.6,11.4,15.2]
const strips=[-22.17,-16.37,-10.69,-5.18,0,5.18,10.69,16.37,22.17]
const white='#ffffff', porcelain='#fffaf0', cream='#f7eacb', black='#352831', steel='#bfc5c6'
const grey='#8b9092', gold='#e5b65e'
const canMove=(x:number,z:number)=>{
  const u=Math.abs(x),v=Math.abs(z)
  if(u>23.94||v>17.52||v>16.99&&u>2.3)return false
  if(z< -15.44&&Math.abs(x+4.4)<.75)return false
  for(const row of rows)if(Math.abs(z-row)<1.14){
    for(const bank of banks)if(Math.abs(x-bank)<5.08)return false
  }
  for(const beam of beams)if(Math.abs(z-beam)<.54){
    for(const post of posts)if(Math.abs(x-post)<.54)return false
  }
  return true
}

// An injection-moulded dining chair. The seat edge rolls over the front and
// a pair of tapered rails surrounds the opening in the curved back.
function chair(){
  const vertices:number[]=[],tints:number[]=[],indices:number[]=[]
  function point(x:number,y:number,z:number,shade:number){
    vertices.push(x,y,z)
    tints.push(shade,shade*.89,shade*.92)
  }
  function join(a:number,b:number){
    indices.push(a,a+1,b,a+1,b+1,b)
  }
  for(const i of sides)for(const j of sides){
    const first=vertices.length/3
    for(let l=0;l<=4;l++)for(const t of [0,1]){
      const a=l*pi/2+pi/4,r=t?.037:.025
      point(i*(.202-.025*t)+r*Math.sin(a),.013+t*.411,j*(.211-.043*t)+r*Math.cos(a),t?.78:.38)
    }
    for(let l=0;l<4;l++)join(first+2*l,first+2*l+2)
  }
  // Ring cross-sections at seat edge and seat surface.
  const begin=vertices.length/3, n=16
  for(let i=0;i<n;i++){
    const a=i*2*pi/n,edge=(v:number)=>Math.sign(v)*Math.pow(Math.abs(v),.37)
    for(const [r,y,c] of [[1,.401,.53],[1,.443,1],[.89,.454,1.1],[.5,.439,.79]]){
      point(.224*r*edge(Math.cos(a)),y,.225*r*edge(Math.sin(a)),c)
    }
  }
  const centre=vertices.length/3
  point(0,.436,0,.81)
  for(let i=0;i<n;i++){
    const a=begin+i*4,b=begin+((i+1)%n)*4
    for(let j=0;j<3;j++)join(a+j,b+j)
    indices.push(a+3,b+3,centre)
  }
  function back(u:number,v:number,c:number){
    point(.22*u,v,.219-.045*u*u+.18*(v-.43),c)
  }
  // Continuous rounded frame around the finger opening, curved both along
  // the shoulders and across the back. The rim rolls over the outer edge.
  const frame=vertices.length/3
  for(let j=0;j<=24;j++){
    const a=j*pi/12,curve=(v:number)=>Math.sign(v)*Math.pow(Math.abs(v),.36)
    const x=curve(Math.cos(a)),y=curve(Math.sin(a))
    const w=.993-y*.049
    back(w*x,.664+.245*y,.89)
    back(w*x*.931,.664+.229*y,1.08)
    back(.415*x,.65+.163*y,.91)
    back(.37*x,.65+.147*y,.74)
    if(j){
      const u=frame+4*(j-1)
      for(let v=0;v<3;v++)join(u+v,u+4+v)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('color',new T.Float32BufferAttribute(tints,3))
  g.setIndex(indices);g.computeVertexNormals()
  return g
}

export function createNalan(){
  const scene=new T.Scene(),parts=new Parts()
  const box=parts.box.bind(parts),cyl=parts.cyl.bind(parts)
  const rand=randomSequence(196)
  scene.background=new T.Color(0xe7e6df)
  scene.fog=new T.FogExp2(0xf9f6ec,.007)
  scene.add(new T.HemisphereLight(0xfffcf9,0xd5cbc1,2.57))
  const sun=new T.DirectionalLight(0xe6f2ff,.85)
  sun.position.set(-9,11,5)
  scene.add(sun)
  for(const x of [-10.69,0,10.69])for(const z of [-8.2,8.2]){
    const lamp=new T.PointLight(0xfff8e7,17,13)
    lamp.position.set(x,4.18,z);scene.add(lamp)
  }

  const pose=new T.Object3D(),plane=new T.PlaneGeometry(),cube=new T.BoxGeometry()
  const batches=new Map<T.Material,Map<T.BufferGeometry,[T.Matrix4,T.Color][]>>()
  function add(mat:T.Material,g:T.BufferGeometry,x:number,y:number,z:number,w:number,h:number,d:number,color=white,ry=0,rx=0,rz=0){
    pose.position.set(x,y,z);pose.scale.set(w,h,d)
    pose.rotation.set(rx,ry,rz,'YXZ');pose.updateMatrix()
    if(!batches.has(mat))batches.set(mat,new Map())
    const groups=batches.get(mat)!
    if(!groups.has(g))groups.set(g,[])
    groups.get(g)!.push([pose.matrix.clone(),new T.Color(color)])
  }
  const face=(m:T.Material,x:number,y:number,z:number,w:number,h:number,ry=0,rx=0,c=white)=>add(m,plane,x,y,z,w,h,1,c,ry,rx)
  const glow=new T.MeshBasicMaterial({color:new T.Color(2.8,2.91,3.4)})
  const metal=new T.MeshPhongMaterial({specular:0xebf3ff,shininess:39})
  const tube=new T.CylinderGeometry(1,1,1,7,1,true)
  const disc=new T.CylinderGeometry(1,1,1,20)
  const brass=new T.MeshPhongMaterial({specular:0xffebb3,shininess:44})
  const moulded=new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true,shininess:32,specular:0x915552})
  const seat=chair()

  // Draw tiled stone, seat spacing tape and diffuse contact shadows into a
  // single floor map. The specular response still changes with the viewpoint.
  const floor=paint(2048,1536,c=>{
    const image=c.createImageData(512,512)
    const tone=new Float32Array(512*512)
    for(let i=0;i<tone.length;i++)tone[i]=rand()-.5
    function noise(x:number,z:number){
      const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j
      const a=(j&511)*512,b=((j+1)&511)*512,p=i&511,q=(i+1)&511
      return (tone[a+p]*(1-u)+tone[a+q]*u)*(1-v)+(tone[b+p]*(1-u)+tone[b+q]*u)*v
    }
    for(let y=0,k=0;y<512;y++)for(let x=0;x<512;x++,k+=4){
      const tile=((x>>6)*41+(y>>6)*3)&511
      const a=(x+y)*.027,b=(y-x)*.024
      const w=noise(a,b)+.26*noise(a*4,b*4)+.06*noise(x*.39,y*.28)
      const grain=78+18*noise(a*1.3+w,b*4+w)+10*w+3*noise(x,y)+9*tone[tile]
      const vein=7*Math.pow(Math.abs(Math.cos(9*w+y*.083)),10)
      const v=grain+vein-(x%64===0||y%64===0?8:0)
      image.data[k]=v+7;image.data[k+1]=v+1;image.data[k+2]=v;image.data[k+3]=255
    }
    for(let i=0;i<4;i++)for(let j=0;j<3;j++)c.putImageData(image,i*512,j*512)
    c.translate(1024,768);c.scale(2048/50,1536/36)
    function shade(x:number,z:number,w:number,d:number,strength:number){
      c.save();c.translate(x,z);c.scale(w,d)
      const g=c.createRadialGradient(0,0,0,0,0,1)
      g.addColorStop(0,'rgba(21,8,4,'+strength+')');g.addColorStop(1,'rgba(21,8,4,0)')
      c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
    }
    for(const x of banks)for(const z of rows){
      shade(x,z,7.15,1.81,.72)
      for(const s of sides)for(let i=-6;i<=6;i++){
        const u=x+i*.746,v=z+s*.69
        shade(u,v,.6,.51,.46)
        if(i%2===0){
          c.strokeStyle='#f44753';c.lineWidth=.048
          c.strokeRect(u-.334,v-.325,.668,.65)
        }
      }
    }
    for(const x of posts)for(const z of beams)shade(x,z,1.44,1.45,.71)
    for(const x of strips)for(let i=-4;i<=4;i++){
      const z=i*3.8
      const g=c.createRadialGradient(x,z,0,x,z,2)
      g.addColorStop(0,'#f9ffd220');g.addColorStop(1,'#ffffff00')
      c.fillStyle=g;c.fillRect(x-2,z-2,4,4)
    }
  })
  function polished(map:T.Texture,rough:boolean){
    const mat=new T.MeshPhongMaterial({map,shininess:rough?17:55,specular:rough?0x3c3637:0xa0a5aa})
    // Reflect the repeating grid of ceiling lights in the steel and stone.
    mat.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 vWorld;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vWorld=(modelMatrix * instanceMatrix * vec4(transformed,1.)).xyz;
      `)
      shader.fragmentShader='varying vec3 vWorld;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 dir=vWorld-cameraPosition;
        vec2 p=vWorld.xz+dir.xz*(4.38-vWorld.y)/max(.16,-dir.y);
        vec2 delta=abs(mod(p+vec2(2.75,1.9),vec2(5.5,3.8))-vec2(2.75,1.9));
        float light=exp(-dot(delta,delta)*1.74)+.63*exp(-dot(delta,delta)*8.);
        float fade=1.-smoothstep(6.,24.,length(dir));
        float spec=light*fade+${rough?'.12':'.27'};
        outgoingLight+=vec3(.91,.96,1.)*spec*${rough?'.14':'.49'}*smoothstep(.12,1.,-dir.y);
        #include <opaque_fragment>
      `)
    }
    mat.customProgramCacheKey=()=>rough?'nalan-stone':'nalan-steel'
    return mat
  }
  face(polished(floor,true),0,0,0,50,36,0,-half)
  const brushed=paint(512,128,c=>{
    c.fillStyle='#bcc2bd';c.fillRect(0,0,512,128)
    for(let i=0;i<850;i++){
      c.fillStyle=i%2?'#ffffff16':'#0d171a11'
      c.fillRect(rand()*630-160,rand()*128,rand()*210,.57)
    }
    c.strokeStyle='#7c8585';c.lineWidth=2;c.strokeRect(0,0,512,128)
  })
  const stainless=polished(brushed,false)

  // Four long banks flank the central aisle. Chairs face each other and
  // slide a little in or out under the table edges.
  for(const z of rows)for(const x of banks){
    add(metal,cube,x,.762,z,9.71,.063,.9,steel)
    for(let i=-2;i<=2;i++)face(stainless,x+i*1.94,.795,z,1.938,.889,0,-half)
    for(const s of sides){
      add(metal,cube,x,.705,z+s*.38,9.6,.08,.039,grey)
      for(let j=0;j<6;j++){
        const u=x+(j-2.5)*1.89
        add(metal,tube,u,.387,z+s*.362,.022,.723,.022)
        cyl(black,u,.021,z+s*.362,.032,.042)
        if(s===1)add(metal,cube,u,.195,z,.035,.037,.725)
      }
      for(let j=-6;j<=6;j++){
        const u=x+j*.746+(rand()-.5)*.095,v=z+s*(.585+rand()*.087)
        const tint=rand()<.68?'#e21b38':'#c91529'
        add(moulded,seat,u,0,v,1,1,1,tint,(s>0?0:pi)+(rand()-.5)*.115)
      }
    }
    for(let i=-2;i<=2;i++){
      const u=x+1.96*i
      if(rand()<.66)add(brass,cube,u,.798,z,.27,.004,.18,'#f9d64b',rand()*.05)
      else {
        add(metal,disc,u,.811,z,.159,.024,.159,steel)
        add(metal,disc,u,.823,z,.142,.004,.142,'#858885')
        for(const dx of [-.055,.055])add(metal,disc,u+dx,.851,z-.055,.049,.059,.049,steel)
      }
    }
  }
  // Coffer grid and suspended fans. One shared rotor mesh rotates independently
  // of the stationary pendant, motor housing and ceiling canopy.
  box(cream,0,4.72,0,50,.18,36)
  box('#d6dae2',0,4.563,0,50,.09,36)
  for(const x of posts)box(cream,x,4.285,0,.404,.536,36)
  for(const z of beams)box(cream,0,4.391,z,50,.346,.31)
  const halo=paint(96,96,c=>{
    const g=c.createRadialGradient(48,48,0,48,48,48)
    g.addColorStop(0,'#ffffff');g.addColorStop(.22,'#fffef5b0')
    g.addColorStop(.56,'#fffeed45');g.addColorStop(1,'#ffffff00')
    c.fillStyle=g;c.fillRect(0,0,96,96)
  })
  const bloom=new T.MeshBasicMaterial({map:halo,transparent:true,opacity:.76,depthWrite:false,blending:T.AdditiveBlending})
  const fans:[number,number,number,number][]=[]
  for(const x of strips)for(let i=-4;i<=4;i++){
    const z=i*3.8
    const y=i===0?4.48:4.15
    box(grey,x,y+.038,z,.42,.066,.146)
    add(glow,cube,x,y,z,.36,.051,.109)
    face(bloom,x,y-.027,z,2.43,2.18,0,half)
    for(const k of [-1,1]){
      box('#aaa7a3',x+k*.188,y,z,.037,.068,.131)
    }
    const h=3.27,u=z+1.72
    fans.push([x,u,rand()*pi,rand()<.16?0:4+rand()*3.4])
    cyl(black,x,4.46,u,.061,.124,.61,8)
    cyl('#604145',x,3.907,u,.013,1.07,1,5)
    cyl(black,x,h+.108,u,.064,.141,.69,8)
    cyl('#3a2a32',x,h,u,.127,.114,1,10)
    cyl('#453438',x,h-.075,u,.089,.049,1.29,10)
    cyl(gold,x,h-.024,u,.13,.013,1,10)
  }
  const blades:number[]=[]
  for(let i=0;i<3;i++){
    const a=i*pi*2/3
    for(const [x,y,z] of [[.084,.004,-.026],[.575,.013,-.059],[.605,-.011,.06],
      [.084,.004,-.026],[.605,-.011,.06],[.084,-.01,.026]]){
      blades.push(x*Math.cos(a)+z*Math.sin(a),y,z*Math.cos(a)-x*Math.sin(a))
    }
  }
  const rotor=new T.BufferGeometry()
  rotor.setAttribute('position',new T.Float32BufferAttribute(blades,3))
  rotor.computeVertexNormals()
  const rotors=new T.InstancedMesh(rotor,new T.MeshLambertMaterial({color:'#382834',side:T.DoubleSide}),fans.length)
  rotors.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(rotors)
  function update(dt:number){
    fans.forEach((fan,i)=>{
      fan[2]=(fan[2]+dt*fan[3])%(2*pi)
      pose.matrix.makeRotationY(fan[2]).setPosition(fan[0],3.27,fan[1])
      rotors.setMatrixAt(i,pose.matrix)
    })
    rotors.instanceMatrix.needsUpdate=true
  }
  update(0)

  // Granite, amber chip inlay, a dark picture frame and the blue louvred
  // insect traps visible on the aisle-facing sides of the piers in 196b.
  function panel(w:number,h:number,draw:(ctx:CanvasRenderingContext2D)=>void){
    return new T.MeshLambertMaterial({map:paint(w,h,draw)})
  }
  const mosaic=panel(152,384,c=>{
    c.fillStyle='#dc9a31';c.fillRect(0,0,152,384)
    for(let i=0;i<1340;i++){
      const x=rand()*152,y=rand()*384,r=3+rand()*7
      c.beginPath();c.moveTo(x-r,y-.68*r);c.lineTo(x+.57*r,y-r)
      c.lineTo(x+r,y+.79*r);c.lineTo(x-r*.82,y+r);c.closePath()
      c.fillStyle=['#ffdd68','#ba6122','#eda636','#d07b29','#faba35','#ffce54','#a54c1f'][i%7]
      c.fill();c.lineWidth=.74;c.strokeStyle='#7a420aa3';c.stroke()
    }
    c.lineWidth=7;c.strokeStyle='#f5b851';c.strokeRect(3,3,146,378)
  })
  const art=panel(256,136,c=>{
    c.fillStyle='#f3eae0';c.fillRect(0,0,256,136)
    c.fillStyle='#cbb788';c.fillRect(8,8,240,120)
    c.fillStyle='#dfe6df';c.fillRect(12,12,232,112)
    for(let i=0;i<66;i++){
      const x=rand()*216+18
      c.fillStyle=['#82a077','#517659','#9fb47c','#44654e'][i%4]
      c.beginPath();c.arc(x,76+rand()*28,4+rand()*10,0,pi*2);c.fill()
    }
    c.fillStyle='#dfd3b7';c.fillRect(91,23,79,79)
    for(let i=0;i<6;i++)for(let j=0;j<4;j++){
      c.fillStyle='#45618a';c.fillRect(96+i*12,29+j*17,8,13)
    }
    c.fillStyle='#bca383';c.fillRect(12,108,232,16)
  })
  const blue=new T.MeshBasicMaterial({color:new T.Color(.11,1.24,4.9)})
  for(const x of posts)for(const z of beams){
    box(cream,x,2.1,z,.427,4.2,.427)
    box('#332832',x,1.077,z,.482,2.155,.482)
    box('#16151b',x,.294,z,.5,.578,.5)
    for(let i=0;i<4;i++){
      const a=i*half,s=Math.sin(a),t=Math.cos(a)
      face(mosaic,x+.242*s,1.331,z+.242*t,.406,1.422,a)
      if((x*s+z*t)<0&&i%2===1){
        box('#643c29',x+.253*s,2.416,z,.47,.272,.071,a)
        face(art,x+.292*s,2.416,z,.438,.245,a)
      }
    }
    if(Math.abs(x)===2.26||Math.abs(x)===14.38){
      const s=Math.sign(x)
      box('#262629',x-s*.308,1.726,z,.153,.357,.465)
      add(blue,cube,x-s*.387,1.71,z,.025,.182,.424)
      face(bloom,x-s*.408,1.709,z,.81,.48,-s*half,0,'#3468ed')
      for(let k=-2;k<=2;k++)box('#343947',x-s*.402,1.71+k*.048,z,.023,.017,.449)
      box('#16161a',x-s*.329,1.546,z,.17,.041,.491)
    }
  }

  // Supply cart off the central aisle, parked beside the kitchen doors.
  for(const x of [-4.83,-3.97])for(const z of [-16.88,-15.84]){
    add(metal,tube,x,.534,z,.026,.947,.026)
    cyl(black,x,.065,z,.057,.103,1,9)
  }
  for(const y of [.149,.46,.763]){
    add(metal,cube,-4.4,y,-16.36,.925,.048,1.086)
    for(const x of [-4.842,-3.958])add(metal,cube,x,y+.049,-16.36,.024,.068,1.018)
    for(let i=0;i<8;i++){
      add(metal,disc,-4.561,y+.04+i*.018,-16.143,.171,.018,.171,steel)
    }
    add(metal,disc,-4.206,y+.127,-16.519,.178,.195,.178,steel)
    add(metal,disc,-4.206,y+.228,-16.519,.161,.017,.161,'#555456')
  }
  for(const z of [-16.88,-15.84])add(metal,cube,-4.4,1,z,.9,.036,.036)

  // Broad service hatches and window bays set into cream tiled returns.
  const tile=panel(320,640,c=>{
    c.fillStyle='#efe7d8';c.fillRect(0,0,320,640)
    for(let i=0;i<5;i++)for(let j=0;j<10;j++){
      c.strokeStyle='#a4a19c';c.lineWidth=1.35;c.strokeRect(i*64,j*64,64,64)
      c.strokeStyle='#fffff0';c.strokeRect(i*64+1,j*64+1,62,62)
    }
    for(let i=0;i<4;i++)for(let j=0;j<10;j++){
      const x=i*64+64,y=j*64
      c.save();c.translate(x,y);c.rotate(pi/4)
      c.fillStyle=(i+j)%2?'#a8834b':'#d6ad66';c.fillRect(-11,-11,22,22)
      c.fillStyle='#fff6d0';c.fillRect(-7,-7,14,14)
      c.fillStyle='#956433';c.fillRect(-4,-4,8,8);c.restore()
    }
  })
  const window=panel(256,256,c=>{
    const g=c.createLinearGradient(0,0,0,256)
    g.addColorStop(0,'#4a4d4e');g.addColorStop(.43,'#43544e');g.addColorStop(1,'#7e9ca1')
    c.fillStyle=g;c.fillRect(0,0,256,256)
    for(let i=0;i<290;i++){
      c.beginPath();c.arc(rand()*256,rand()*256,rand()*18+4,0,2*pi)
      c.fillStyle=i%2?'#bdcc7920':'#142b371d';c.fill()
    }
    c.strokeStyle='#fcf4da';c.lineWidth=8;c.strokeRect(0,0,256,256)
    c.strokeStyle='#d0cabf';c.strokeRect(128,0,128,256);c.strokeRect(0,151,256,105)
    c.fillStyle='#e4ebeb61';c.fillRect(30,16,68,6)
  })
  function label(line:string,bg:string,fg=white){
    return panel(512,96,c=>{
      c.fillStyle=bg;c.fillRect(0,0,512,96)
      c.strokeStyle=fg;c.lineWidth=2;c.strokeRect(5,5,502,86)
      c.fillStyle=fg;c.font='bold 58px sans-serif';c.textAlign='center';c.textBaseline='middle'
      c.fillText(line,256,52,486)
    })
  }
  const exitSign=label('E X I T','#095b36'),hallSign=label('NALAN BLOCK','#1e4671')
  const hygiene=label('WASH HANDS','#243d6b')
  const notice=panel(256,320,c=>{
    c.fillStyle='#f9e482';c.fillRect(0,0,256,320)
    c.fillStyle='#a01e0c';c.fillRect(8,9,240,45)
    c.fillStyle=white;c.font='bold 29px sans-serif';c.textAlign='center';c.fillText('PLEASE',128,42)
    c.fillStyle='#272027';c.font='bold 32px sans-serif'
    c.fillText('RETURN',128,105);c.fillText('PLATES',128,145)
    c.lineWidth=9;c.strokeStyle='#965b29'
    c.beginPath();c.arc(128,230,53,0,2*pi);c.stroke()
    c.beginPath();c.arc(128,230,33,0,2*pi);c.stroke()
    c.fillRect(42,181,7,91);c.fillRect(204,181,7,91)
  })
  for(const x of posts)if(Math.abs(x)===2.26)for(const z of beams){
    face(notice,x,1.782,z+.248,.287,.357)
    face(notice,x,1.782,z-.248,.287,.357,pi)
  }
  for(const side of sides){
    const z=18*side,angle=side===1?pi:0
    box(porcelain,0,2.27,z+side*.14,50,4.6,.28)
    box('#bab3a7',0,1.3,z-side*.031,50,2.6,.075)
    box('#484045',0,.18,z-side*.11,50,.36,.09)
    box(gold,0,2.68,z-side*.087,50,.046,.12)
    box(cream,0,2.86,z-side*.07,50,.22,.11)
    for(let i=-6;i<=6;i++){
      if(!i)continue
      const u=i*3.82
      face(tile,u,1.479,z-side*.135,3.81,2.25,angle)
      box('#504443',u,1.66,z-side*.165,3.151,1.59,.057)
      face(window,u,1.663,z-side*.208,3.07,1.51,angle)
      box('#473f39',u,.846,z-side*.235,3.29,.086,.531)
      if(i%3===0)box('#373b3e',u,3.523,z-side*.18,.358,.322,.32)
    }
    box('#713f25',0,1.37,z-side*.207,4.783,2.74,.218)
    box('#242125',0,1.315,z-side*.336,4.52,2.63,.095)
    for(const s of sides){
      const x=s*1.124
      box('#a46a3d',x,1.27,z-side*.41,2.16,2.54,.084)
      face(window,x,1.75,z-side*.464,1.758,1.184,angle)
      box('#7b4b2c',x,.585,z-side*.47,1.756,.773,.034)
      add(metal,cube,s*.239,1.05,z-side*.534,.04,.394,.084)
    }
    box('#4d382b',0,2.904,z-side*.306,2.56,.51,.118)
    face(side===1?exitSign:hallSign,0,2.904,z-side*.374,2.494,.453,angle)
  }
  for(const s of sides){
    box(porcelain,s*25.11,2.26,0,.24,4.55,36)
    box(cream,s*24.915,2.855,0,.29,.43,36)
    box('#5f534a',s*24.924,1.24,0,.162,2.48,36)
    for(const z of [-11.58,0,11.58])face(hygiene,s*24.755,2.827,z,1.806,.339,-s*half)
    for(let j=-4;j<=4;j++){
      const z=j*3.86
      box('#292820',s*24.812,1.76,z,.14,1.708,3.33)
      face(window,s*24.73,1.76,z,3.12,1.55,-s*half)
      face(tile,s*24.729,1.4,z+1.76,.606,2.474,-s*half)
      add(metal,cube,s*24.59,.888,z,.684,.095,3.78,white)
      add(metal,cube,s*24.746,.436,z,.303,.853,3.7,'#abb1b3')
      for(const k of [-1,0,1]){
        const q=z+k*.86
        add(metal,disc,s*24.572,1.018,q,.166,.181,.166)
        add(metal,disc,s*24.572,1.112,q,.17,.02,.17,'#d7dad9')
        cyl(black,s*24.572,1.151,q,.035,.068)
      }
    }
  }
  for(const [material,groups] of batches)for(const [geometry,items] of groups){
    const mesh=new T.InstancedMesh(geometry,material,items.length)
    items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)})
    scene.add(mesh)
  }
  scene.add(parts.finish(false))
  return {scene,spawn:[0,16],yaw:0,exit:[0,17.5],canMove,update}
}
