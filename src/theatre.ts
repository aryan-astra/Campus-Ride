import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { paint, Parts } from './geometry.ts'
import { randomSequence } from './data.ts'

const pi=Math.PI, half=pi/2
const ivory='#fbf2df', ink='#26303b', midnight='#152330', blue='#154981', gold='#edb950'
const oak='#be7427', honey='#e09a42', dark='#804117', rail='#643728', steel='#b4b9ba'
const burgundy='#8e143e'
type Rect=[number,number,number,number]

// SRM's lecture hall panoramas 039 and 041 show opposite ends of the room.
// The tier spacing and widened crossing behind row five allow continuous walking.
export function createTheatre(openDoor=false) {
  const scene=new T.Scene(), p=new Parts()
  const random=randomSequence(418)
  const sun=new T.DirectionalLight(0xfff1db,1.02)
  sun.position.set(-2,5,2)
  scene.add(sun,new T.HemisphereLight(0xfffaf0,0xe3d7d3,2.07))
  for(const [x,z] of [[0,-8.4],[-3,-3.8],[3,4.4],[0,8.8]]) {
    const fill=new T.PointLight(z<-6?0xffebcb:0xddefff,z<-6?28:19,9.4,2)
    fill.position.set(x,4.45,z)
    scene.add(fill)
  }
  const obstacles:Rect[]=[]
  function block(x:number,z:number,w:number,d:number){
    obstacles.push([x-w/2,z-d/2,x+w/2,z+d/2])
  }

  // Combine repeated floor, wall and light panels into one draw per finish.
  const panels=new Map<T.Material,T.Matrix4[]>()
  function face(mat:T.Material,x:number,y:number,z:number,w:number,h:number,yaw=0,pitch=0) {
    const q=new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,0,'YXZ'))
    const matrix=new T.Matrix4().compose(new T.Vector3(x,y,z),q,new T.Vector3(w,h,1))
    if(!panels.has(mat)) panels.set(mat,[])
    panels.get(mat)!.push(matrix)
  }
  function painted(w:number,h:number,paintPanel:(c:CanvasRenderingContext2D)=>void,lit=false) {
    const map=paint(w,h,paintPanel)
    return lit?new T.MeshBasicMaterial({map}):new T.MeshLambertMaterial({map})
  }
  function soft(color:string,alpha:number) {
    const map=paint(64,64,c=>{
      const g=c.createRadialGradient(32,32,0,32,32,32)
      g.addColorStop(0,'#ffffff')
      g.addColorStop(.58,'#ffffff75')
      g.addColorStop(1,'#ffffff00')
      c.fillStyle=g;c.fillRect(0,0,64,64)
    })
    return new T.MeshBasicMaterial({map,color,opacity:alpha,transparent:true,depthWrite:false})
  }
  const shadow=soft('#28181b',.52), bloom=soft('#ffffef',.6)
  const glow=new T.MeshBasicMaterial({color:0xfaffff})
  function shade(x:number,y:number,z:number,w:number,d:number){
    face(shadow,x,y+.006,z,w,d,0,-half)
  }

  const tiles=painted(2048,192,c=>{
    for(let k=0;k<32;k++)for(let j=0;j<3;j++){
      const aisle=k>=14&&k<18
      c.fillStyle=aisle?['#976663','#a5706b','#95615d'][(k*7+j*2)%3]:['#d2c2ad','#d1c3b3','#cec0ad'][(k+j*2)%3]
      c.fillRect(64*k,64*j,64,64)
      c.strokeStyle=aisle?'#dfa68f':'#ab9c84'
      c.lineWidth=.8
      c.strokeRect(k*64,j*64,64,64)
    }
    for(let n=0;n<32000;n++){
      c.fillStyle=n%2?'#43241b22':'#fffbef32'
      c.fillRect(random()*2048,random()*192,1.6,1.3)
    }
  })
  const parquet=painted(2048,512,c=>{
    for(let j=0;j<30;j++){
      let x=-random()*205
      while(x<2048){
        const l=170+random()*190
        c.fillStyle=['#d3a36a','#dfb47e','#e2b57c','#ddb073','#e8bf84'][Math.floor(random()*5)]
        c.fillRect(x,j*18,l,18)
        c.strokeStyle='#6e40144f';c.strokeRect(x,j*18,l,18)
        for(let k=0;k<25;k++) {
          c.fillStyle=k%2?'#70441518':'#ffe7bd3d'
          c.fillRect(x+random()*l*.72,j*18+random()*17,random()*l*.22,1)
        }
        x+=l
      }
    }
  })
  const wood=painted(768,128,c=>{
    const tone=c.createLinearGradient(0,0,0,128)
    tone.addColorStop(0,'#cf883a');tone.addColorStop(.18,'#d79a50')
    tone.addColorStop(.8,'#e3a457');tone.addColorStop(1,'#edb86b')
    c.fillStyle=tone;c.fillRect(0,0,768,128)
    for(let i=0;i<2700;i++){
      c.fillStyle=i%2?'#70311616':'#fff2be21'
      c.fillRect(random()*768,random()*128,random()*93,.82)
    }
  })
  // Slotted metal modesty panels from the lecture theatre insert at 00:16.
  const grille=painted(768,128,c=>{
    const metal=c.createLinearGradient(0,0,0,128)
    metal.addColorStop(0,'#686965');metal.addColorStop(.16,'#bdbeb7');metal.addColorStop(1,'#858986')
    c.fillStyle=metal;c.fillRect(0,0,768,128)
    for(let u=0;u<4;u++){
      const x=192*u
      c.fillStyle='#737673';c.fillRect(x,0,3,128)
      c.fillStyle='#e4e2d7';c.fillRect(x+3,0,2,128)
      for(let j=0;j<10;j++)for(let i=0;i<16;i++){
        const dx=x+12+i*10.7+(j%2)*4,dy=14+j*10.5
        c.fillStyle='#d6d6cb';c.fillRect(dx,dy+1.8,5,5)
        c.fillStyle='#414647';c.fillRect(dx,dy,5,5)
      }
    }
  })
  const panelsWall=painted(1024,384,c=>{
    c.fillStyle='#e7e5db';c.fillRect(0,0,1024,384)
    for(let i=0;i<40;i++)for(let j=0;j<15;j++){
      c.fillStyle=i%2?'#c5c3b9':'#cecac0'
      c.fillRect(i*25.6+1.1,j*25.6+1.1,23.4,23.4)
      c.fillStyle='#8c89837d'
      for(let k=0;k<4;k++)for(let l=0;l<4;l++)c.fillRect(i*25.6+4+5.5*k,j*25.6+4+5.5*l,1.5,1.5)
    }
  })
  const ceiling=painted(1536,2048,c=>{
    c.fillStyle='#f2eadc';c.fillRect(0,0,1536,2048)
    for(let j=0;j<32;j++)for(let i=0;i<24;i++){
      c.strokeStyle='#948c80';c.lineWidth=1.1
      c.strokeRect(i*64,j*64,64,64)
      if(i%5===1 && j%4===1){
        c.fillStyle='#cccac1';c.fillRect(i*64+5,j*64+5,54,54)
        c.fillStyle='#96948f'
        for(let n=0;n<13;n++)c.fillRect(i*64+9,j*64+10+n*3.45,46,1.8)
      }
    }
  },true)
  const beamSign=painted(1536,138,c=>{
    c.fillStyle='#ede9e1';c.fillRect(0,0,1536,138)
    c.fillStyle='#153a77';c.textAlign='center'
    c.font='900 110px Arial, sans-serif';c.fillText('LEARN. LEAP. LEAD.',768,111,1190)
    for(const x of [78,1458]){
      c.lineWidth=6;c.strokeStyle='#20407b'
      c.beginPath();c.arc(x,69,58,0,2*pi);c.stroke()
      c.font='900 39px Arial, sans-serif';c.fillText('SRM',x,84)
      c.fillStyle='#c5972a';c.fillRect(x-31,42,62,6);c.fillRect(x-31,92,62,6)
      c.fillStyle='#153a77'
    }
  })
  const lecternSign=painted(400,240,c=>{
    c.fillStyle='#17396f';c.fillRect(0,0,400,240)
    c.textAlign='center';c.fillStyle='#fffbe7';c.font='bold 126px Georgia,serif'
    c.fillText('SRM',200,145)
    c.font='bold 32px Arial,sans-serif';c.fillText('UNIVERSITY',200,194)
    c.strokeStyle='#eabc5f';c.lineWidth=6;c.strokeRect(9,9,382,222)
  })

  const edge=8, height=5.14, depth=22.46
  const stage=.64, rise=.141, pitch=1.22, start=-3.95, cross=1.08
  const rows=Array.from({length:10},(_,i)=>start+i*pitch+(i>=5?cross:0))
  const top=rows.length*rise, rear=11.23
  p.box('#826453',0,-.086,0,edge*2,.17,depth)
  for(const s of [-1,1]){
    p.box(ivory,s*(edge+.09),height/2,0,.18,height,depth)
    face(panelsWall,s*(edge-.005),height/2,1.92,18.61,height,-s*half)
    if(openDoor&&s>0){
      const threshold=top+2.6
      for(const side of [-1,1]){
        p.box(ivory,side*4.525,height/2,rear+.09,6.95,height,.18)
        face(panelsWall,side*4.525,height/2,rear-.006,6.95,height,pi)
        p.box(dark,side*1.034,top+1.3,rear-.025,.1,2.6,.237)
        p.box(oak,side*1.036,top+1.28,rear-.56,.098,2.56,1)
        p.box(gold,side*.945,top+1.09,rear-.985,.087,.358,.051)
      }
      p.box(ivory,0,(height+threshold)/2,rear+.09,2.1,height-threshold,.18)
    }else p.box(ivory,0,height/2,s*(rear+.09),2*edge,height,.18)
  }
  if(!openDoor)face(panelsWall,0,height/2,rear-.006,16,height,pi)
  p.box('#ede9df',0,height+.082,0,16.1,.16,depth)
  face(ceiling,0,height,0,16,depth,0,half)
  for(let i=0;i<6;i++)for(let j=0;j<8;j++){
    const x=(i-2.5)*2.6667,z=(j-3.5)*2.8
    p.box('#a4a29d',x,height-.025,z,.634,.052,.636)
    face(glow,x,height-.055,z,.575,.572,0,half)
    face(bloom,x,height-.061,z,1.98,1.98,0,half)
    for(const s of [-1,1])p.box('#e0e3e3',x+s*.094,height-.06,z,.008,.015,.59)
  }

  // Low cross-beam, suspended projector, and wall-mounted speakers.
  p.box('#ece6d9',0,height-.336,.04,16,.675,.62)
  face(beamSign,0,height-.34,-.278,6.34,.57,pi)
  p.cyl('#687073',0,4.61,-3.1,.028,1.06)
  p.box('#d9d6cb',0,4.086,-3.1,.612,.173,.405)
  p.box(ink,.142,4.09,-3.312,.175,.146,.041)
  face(glow,.142,4.09,-3.336,.108,.098,pi)
  for(let k=0;k<8;k++)p.box(steel,-.241+.032*k,4.08,-3.307,.014,.076,.015)
  for(const s of [-1,1]){
    for(const z of [-6.16,-2.37,1.14,5.11,9.29]){
      p.box(blue,s*7.804,2.552,z,.392,5.126,.617)
      p.box('#102b52',s*7.769,5.05,z,.465,.179,.692)
      if(z<2) {
        p.box(ink,s*7.514,3.53,z,.314,.47,.394,0,-s*.235)
        p.box(midnight,s*7.354,3.54,z,.039,.388,.339,0,-s*.235)
      }
    }
  }
  function door(x:number,y:number,z:number) {
    p.box('#694831',x,y+1.165,z,1.962,2.331,.201)
    for(const s of [-1,1]) {
      p.box('#e3d6b8',x+s*.45,y+1.121,z,.891,2.238,.238)
      for(const a of [-1,1]){
        for(const b of [1.33,1.86])p.box('#253440',x+s*.45+a*.191,y+b,z,.327,.432,.25)
        p.box('#ccba9c',x+s*.45+a*.189,y+.554,z,.323,.809,.251)
      }
      p.box('#907e5a',x+s*.124,y+1.012,z,.053,.349,.322)
    }
  }
  for(const x of [-5.84,0,5.84])if(!openDoor||x!==0)door(x,top,rear-.038)
  door(6.21,stage,-11.128)

  const softBox=new RoundedBoxGeometry(1,1,1,1,.187)
  const rounded=(c:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0)=>
    p.add(softBox,c,x,y,z,w,h,d,0,0,rx)

  function chair(x:number,y:number,z:number) {
    const cloth=['#00a497','#0aa495','#04afa4','#069a96'][Math.floor(random()*4)]
    const back='#293646'
    shade(x,y,z,.861,.806)
    rounded(cloth,x,y+.462,z,.471,.084,.445)
    rounded(back,x,y+.761,z+.191,.45,.531,.101,.136)
    rounded(cloth,x,y+.767,z+.153,.463,.532,.081,.136)
    p.box(ink,x,y+.401,z,.35,.041,.349)
    p.cyl(ink,x,y+.236,z,.041,.35,1,8)
    for(let i=0;i<3;i++){
      const a=pi*i/3
      p.box(ink,x,y+.087,z,.508,.048,.047,a)
      for(const s of [-1,1])p.box(midnight,x+.237*s*Math.cos(a),y+.042,z-.237*s*Math.sin(a),.051,.081,.053,a)
    }
  }

  // Each landing is level beneath the desks. The same heights govern the
  // stairs below and the camera, including both ends of the cross aisle.
  for(const [i,z] of rows.entries()){
    const y=(i+1)*rise, d=(rows[i+1]??rear)-z
    p.box('#8c6152',0,y/2-.003,z+d/2,16,y,d)
    face(tiles,0,y,z+d/2,16,d,0,-half)
    p.box('#d7b895',0,y-.016,z+.015,16,.031,.03)
    for(const s of [-1,1]){
      p.box(oak,s*7.937,y+.184,z+d/2,.116,.366,d)
      p.box(honey,s*7.92,y+.369,z+d/2,.155,.026,d)
      for(let bank=0;bank<2;bank++){
        const x=s*(2.435+bank*2.87)
        block(x,z+.61,2.867,1.058)
        shade(x,y,z+.406,4.1,1.361)
        p.box(oak,x,y+.49,z+.15,2.842,.548,.061)
        face(grille,x,y+.482,z+.118,2.81,.492,pi)
        p.box(honey,x,y+.781,z+.328,2.846,.064,.527)
        face(wood,x,y+.815,z+.335,2.844,.505,0,-half)
        p.box(dark,x,y+.717,z+.553,2.81,.059,.039)
        p.box(oak,x,y+.854,z+.148,2.844,.092,.169)
        p.box(honey,x,y+.899,z+.148,2.847,.022,.177)
        for(const a of [-1,1])p.box(oak,x+a*1.373,y+.393,z+.33,.074,.782,.502)
        for(let k=0;k<4;k++){
          const dx=x+(k-1.5)*.689
          chair(dx,y,z+.869+.047*(random()-.5))
          p.box(ivory,dx,y+.853,z+.236,.133,.058,.01)
          for(const a of [-1,1])p.box('#574f48',dx+a*.019,y+.856,z+.244,.008,.016,.009)
        }
      }
    }
  }
  face(tiles,0,0,(-6.54+start)/2,16,6.54+start,0,-half)
  p.box(oak,0,stage/2,-8.883,16,stage,4.7)
  face(parquet,0,stage+.003,-8.876,16,4.685,0,-half)
  p.box(honey,0,stage-.034,-6.522,16,.069,.084)
  face(wood,0,.297,-6.529,10.268,.564)
  p.box(gold,0,.55,-6.524,10.268,.019,.021)
  block(0,-6.53,10.25,.115)
  for(const s of [-1,1]){
    block(7.423*s,-6.53,1.24,.124)
    const x=s*5.988
    for(let i=0;i<4;i++){
      const h=stage*(i+1)/4, z=-5.43-i*.32
      p.box(rail,x,h/2,z,1.671,h,.321)
      p.box('#be8755',x,h-.014,z,1.678,.033,.317)
      p.box('#f9da8d',x,h-.019,z+.161,1.679,.031,.014)
    }
    for(const a of [-1,1]){
      const xx=x+a*.844
      block(xx,-5.854,.092,1.434)
      p.box(rail,xx,1.02,-5.91,.075,.062,1.495,0,0,.455)
      for(let i=0;i<5;i++){
        p.box(rail,xx,.398+i*.149,-5.29-.304*i,.045,.718,.046)
      }
    }
    p.box(rail,s*2.492,.819,-6.539,4.982,.051,.058)
    p.box(rail,s*2.492,1.017,-6.539,4.982,.061,.058)
    for(let i=0;i<17;i++)p.box(rail,s*(.123+i*.296),.836,-6.539,.036,.391,.036)
    p.box('#831922',s*7.293,.293,-6.049,.173,.538,.18)
    p.cyl('#d63021',s*7.293,.308,-6.049,.116,.484,1,12)
    p.box(ink,s*7.293,.588,-6.049,.225,.06,.11)
    block(s*7.293,-6.049,.22,.242)
  }

  // Gathered velvet, with the folds modeled into its surface and darker valleys.
  const curtain=new T.PlaneGeometry(10.153,4.407,426,9)
  const verts=curtain.getAttribute('position')
  const shades=new Float32Array(verts.count*3)
  for(let i=0;i<verts.count;i++){
    const x=verts.getX(i), y=verts.getY(i), phase=33*x+.207*y*Math.sin(x*4.6)
    const fold=Math.sin(phase)+.3*Math.cos(phase*2.1)
    verts.setZ(i,.047*fold+.085*Math.cos(x*2.17))
    new T.Color('#831841').multiplyScalar(.765+.288*fold-.023*y).toArray(shades,i*3)
  }
  curtain.setAttribute('color',new T.BufferAttribute(shades,3))
  curtain.computeVertexNormals()
  const drape=new T.Mesh(curtain,new T.MeshPhongMaterial({vertexColors:true,specular:0x411022,shininess:13}))
  drape.position.set(0,2.894,-10.83)
  scene.add(drape)
  p.box('#480e22',0,2.87,-11.015,10.3,4.502,.128)
  p.box(rail,0,5.057,-10.739,10.43,.171,.327)
  // Five upholstered guest chairs are oriented towards the seating.
  for(let k=-2;k<=2;k++){
    const x=k*.843, z=-8.94
    shade(x,stage,z,.946,.84)
    rounded(burgundy,x,stage+.466,z,.572,.105,.533)
    rounded(burgundy,x,stage+.774,z-.24,.567,.633,.13,-.097)
    for(let j=0;j<4;j++)p.box('#730e32',x,stage+.752+.061*j,z-.168-j*.006,.469,.009,.015)
    for(const a of [-1,1]){
      p.box(ink,x+a*.292,stage+.684,z,.046,.046,.484)
      for(const b of [-1,1])p.box(ink,x+a*.29,stage+.347,z+b*.208,.036,.677,.037)
    }
    block(x,z,.607,.62)
  }
  p.box(oak,0,stage+.433,-7.98,1.34,.082,.583)
  for(const x of [-.57,.57])p.box(dark,x,stage+.21,-7.98,.096,.424,.507)
  block(0,-7.98,1.34,.583)
  shade(0,stage,-7.98,1.943,1.049)
  const lx=-4.16,lz=-7.78
  p.box(dark,lx,stage+.076,lz,.823,.136,.626)
  p.box(oak,lx,stage+.618,lz,.679,1.018,.507)
  p.box('#e6ac60',lx,stage+.638,lz+.258,.579,.877,.014)
  p.box(rail,lx,stage+1.144,lz,.864,.084,.621,0,0,-.135)
  face(lecternSign,lx,stage+.753,lz+.269,.475,.285)
  p.cyl(ink,lx-.244,stage+1.303,lz-.153,.013,.367,1,8)
  p.box(ink,lx-.244,stage+1.472,lz-.247,.029,.027,.22,0,0,.1)
  p.ball(midnight,lx-.244,stage+1.46,lz-.378,.034,.034,.071)
  shade(lx,stage,lz,1.625,1.008)
  block(lx,lz,.88,.634)

  // Folding partition against the stage-right wall.
  for(let i=0;i<3;i++){
    const z=-9.93+1.145*i
    p.box('#486164',7.818,stage+1.193,z,.064,1.747,1.141)
    p.box('#e3dec8',7.775,stage+1.193,z,.039,1.671,1.059)
    p.box('#496165',7.818,stage+.235,z-.516,.052,.424,.062)
    p.box('#496165',7.818,stage+.035,z-.516,.429,.065,.081)
  }
  // White downlights leave soft pools of light on the stage wings.
  for(const side of [-1,1]){
    face(bloom,side*6.36,3.475,-11.199,3.149,2.66)
    face(bloom,side*7.966,3.362,-8.938,3.786,2.91,-side*half)
  }
  scene.add(p.finish(false))
  for(const [mat,poses] of panels){
    const batch=new T.InstancedMesh(new T.PlaneGeometry(),mat,poses.length)
    poses.forEach((matrix,i)=>batch.setMatrixAt(i,matrix))
    scene.add(batch)
  }
  // Ease the viewpoint over each step's leading edge, preserving flat landings.
  function eyeHeight(x:number,z:number) {
    let y=1.625
    for(const row of rows)y+=rise*T.MathUtils.smoothstep(z,row-.143,row+.143)
    if(Math.abs(Math.abs(x)-5.988)<.906){
      for(let j=0;j<4;j++)y+=stage/4*T.MathUtils.smoothstep(-z,5.11+(j+.5)*.32,5.11+(j+1.5)*.32)
    }else if(z< -6.53)y+=stage
    return y
  }
  function canMove(x:number,z:number) {
    if(openDoor&&z>10.0&&Math.abs(Math.abs(x)-1.035)<.30)return false
    if(openDoor&&Math.abs(x)<.75&&z>10.75&&z<=rear+.02)return true
    if(Math.abs(x)>7.389||z>10.762||z< -10.446)return false
    return !obstacles.some(([a,b,c,d])=>x>a-.166&&z>b-.166&&x<c+.166&&z<d+.166)
  }
  function update(_dt:number,_x:number,_z:number) {}
  const spawn:[number,number]=[0,8.68]
  return {scene,spawn,yaw:0,canMove,update,eyeHeight}
}
