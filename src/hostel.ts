import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

type Ink = string | THREE.Material
type Canvas = CanvasRenderingContext2D
type Rect = [number, number, number, number]

/**
 * The common room uses details from SRMIST's Abdul Kalam lobby panorama.
 * The adjoining twin room and its furnishings are illustrative.
 */
export function createHostel() {
  const scene = new THREE.Scene()
  const half = Math.PI / 2
  scene.background = new THREE.Color('#d1efff')
  const sun = new THREE.DirectionalLight(0xfff2da, 1.13)
  sun.position.set(-3, 6, -4)
  const light = new THREE.PointLight(0xfff3eb, 8, 7, 2)
  light.position.set(0, 2.75, 1.1)
  const daylight = new THREE.PointLight(0xe3f4ff, 11, 7, 2)
  daylight.position.set(0, 2.2, -3.2)
  const lobby = new THREE.PointLight(0xfff3db, 14, 9, 2)
  lobby.position.set(0, 2.85, 5.85)
  scene.add(sun, light, daylight, lobby, new THREE.HemisphereLight(0xf9f6ed, 0xd9d1cc, 1.96))

  let seed = 7227
  const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296)
  const fabric = '#faf7eb', teak = '#a86637', dark = '#583821', trim = '#312e32'
  const brass = '#edb76a', steel = '#34434b', plaster = '#fff4da', navy = '#1d405a'
  const red = '#922b27', aqua = '#2b8781', tile = '#f8f5e8'
  const bookColors = [aqua, '#d76e39', '#ddaa36', '#61778d', red, '#224662']
  const base = new THREE.MeshLambertMaterial({vertexColors: true})
  const glow = new THREE.MeshBasicMaterial({color: 0xfffffa})
  const batches = new Map<THREE.Material, THREE.BufferGeometry[]>()
  const obstacles: Rect[] = []
  const fans: THREE.Group[] = []
  const block = (x:number,z:number,w:number,d:number) => obstacles.push([x-w/2,z-d/2,x+w/2,z+d/2])

  function texture(w:number,h:number,draw:(ctx:Canvas)=>void) {
    const el = document.createElement('canvas')
    el.width = w
    el.height = h
    draw(el.getContext('2d')!)
    const map = new THREE.CanvasTexture(el)
    map.colorSpace = THREE.SRGBColorSpace
    map.anisotropy = 4
    return map
  }

  // Bake transforms and colours for small fittings into one static batch per material.
  function place(geometry:THREE.BufferGeometry, ink:Ink, x:number,y:number,z:number, rx=0,ry=0,rz=0) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry
    g.rotateX(rx).rotateZ(rz).rotateY(ry).translate(x,y,z)
    const mat = typeof ink === 'string' ? base : ink
    if (typeof ink === 'string') {
      const c = new THREE.Color(ink)
      const colors = new Float32Array(g.attributes.position.count*3)
      for (let i=0;i<colors.length;i+=3) c.toArray(colors,i)
      g.setAttribute('color',new THREE.BufferAttribute(colors,3))
    }
    if (!batches.has(mat)) batches.set(mat,[])
    batches.get(mat)!.push(g)
  }
  function box(c:Ink,x:number,y:number,z:number,w:number,h:number,d:number,r=0,rx=0,ry=0,rz=0) {
    place(r ? new RoundedBoxGeometry(w,h,d,1,r) : new THREE.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz)
  }
  function tube(c:Ink,x:number,y:number,z:number,r:number,h:number,rx=0,rz=0,rTop=r) {
    place(new THREE.CylinderGeometry(rTop,r,h,16),c,x,y,z,rx,0,rz)
  }
  function face(c:Ink,x:number,y:number,z:number,w:number,h:number,ry=0,rx=0) {
    place(new THREE.PlaneGeometry(w,h),c,x,y,z,rx,ry)
  }
  function print(w:number,h:number,draw:(ctx:Canvas)=>void, luminous=false) {
    const map = texture(w,h,draw)
    return luminous ? new THREE.MeshBasicMaterial({map}) : new THREE.MeshLambertMaterial({map})
  }

  const shade = new THREE.MeshBasicMaterial({
    transparent:true,depthWrite:false,
    map:texture(128,128,ctx=>{
      const grad=ctx.createRadialGradient(64,64,0,64,64,64)
      grad.addColorStop(0,'rgba(37,25,18,.55)')
      grad.addColorStop(.58,'rgba(37,25,18,.29)')
      grad.addColorStop(1,'rgba(37,25,18,0)')
      ctx.fillStyle=grad
      ctx.fillRect(0,0,128,128)
    })
  })
  const shadow=(x:number,z:number,w:number,d:number,y=.008) => face(shade,x,y,z,w,d,0,-half)
  function marble(w:number,d:number) {
    const map = texture(512,512,ctx=>{
      for(let i=0;i<4;i++)for(let j=0;j<4;j++) {
        ctx.fillStyle=['#d9c7ae','#e0d1bb','#decab6','#e0d0ba'][Math.floor(random()*4)]
        ctx.fillRect(i*128,j*128,128,128)
        ctx.strokeStyle='#a99885'
        ctx.lineWidth=.85
        ctx.strokeRect(i*128,j*128,128,128)
      }
      for(let i=0;i<5000;i++) {
        ctx.fillStyle=i%2?'#614c3110':'#ffefda24'
        ctx.fillRect(random()*512,random()*512,random()*14,random()*2)
      }
    })
    map.wrapS = map.wrapT = THREE.RepeatWrapping
    map.repeat.set(w/2.4,d/2.4)
    return new THREE.MeshLambertMaterial({map})
  }
  function room(w:number,z0:number,z1:number) {
    const d=z1-z0, z=(z0+z1)/2
    face(marble(w,d),0,0,z,w,d,0,-half)
    const paint = new THREE.MeshBasicMaterial({map:texture(128,128,c=>{
      const gradient=c.createRadialGradient(64,64,12,64,64,82)
      gradient.addColorStop(0,'#fdf5e3')
      gradient.addColorStop(1,'#d3c5ac')
      c.fillStyle=gradient
      c.fillRect(0,0,128,128)
    })})
    face(paint,0,3.2,z,w,d,0,half)
    for(const s of [-1,1]) {
      box(plaster,s*(w/2+.07),1.6,z,.14,3.2,d)
      box(trim,s*(w/2-.012),.05,z,.03,.1,d)
      box('#d4bc9b',s*(w/2-.02),3.15,z,.05,.09,d)
    }
  }
  room(5.2,-3.2,3.18)
  room(9.2,3.18,8.6)
  box(plaster,0,.465,-3.28,5.2,.93,.16)
  box(plaster,0,2.94,-3.28,5.2,.52,.16)
  box(teak,0,.93,-3.18,3.67,.07,.33,.016)
  for(const s of [-1,1]) {
    box(plaster,s*2.175,1.8,-3.28,.85,1.76,.16)
    box(plaster,s*2.615,1.6,3.09,3.97,3.2,.18)
    box(trim,s*1.62,.05,2.99,1.96,.1,.03)
    box('#c09261',s*2.574,1.02,-.08,.04,.055,6.15)
  }
  box(plaster,0,2.76,3.09,1.26,.88,.18)

  // Window grille, track, daylight, and a small outdoor scene with real parallax.
  box('#c0dfbd',0,-1.9,-11,38,.1,18)
  for(let i=-8;i<=8;i++) {
    const x=i*2.55
    box('#eee0c3',x,.4,-18,2.6,9,1)
    for(let j=-1;j<3;j++) {
      box('#6c9197',x,j*2.4,-17.45,1.42,1.55,.12)
      box('#fff7dd',x,j*2.4,-17.34,.06,1.6,.1)
      box('#fff7dd',x,j*2.4+.86,-17.24,1.75,.12,.6)
    }
  }
  for(let i=0;i<14;i++){
    const x=random()*19-9.5, z=-6-random()*9, y=random()*2.5-.2
    tube('#8a775a',x,y/2-1,z,.11,y+2)
    for(let j=0;j<8;j++) {
      const r=.65+random()*.63
      place(new THREE.IcosahedronGeometry(r,0),['#799b51','#629044','#a1bd65','#577f4c'][j%4],
        x+random()*2-1,y+random()*1.75-.6,z+random()*2-1)
    }
  }
  for (const x of [-1.75,0,1.75]) box(steel,x,1.79,-3.22,.064,1.78,.095)
  for (const y of [.96,2.68]) box(steel,0,y,-3.23,3.56,.06,.09)
  for(let i=0;i<8;i++)tube(steel,0,1.13+i*.195,-3.26,.009,3.5,0,half)
  for(const x of [-1.16,-.58,.58,1.16])tube(steel,x,1.81,-3.26,.008,1.74)
  tube(dark,0,2.83,-3.02,.022,4.5,0,half)
  for(const s of [-1,1]){
    // Fabric ripple along the rod with the lower hem drawn to one side.
    const drape = new THREE.PlaneGeometry(1,1,72,14)
    const pos=drape.attributes.position
    for(let i=0;i<pos.count;i++){
      const u=pos.getX(i)+.5, v=pos.getY(i)+.5
      const wave=Math.sin(u*Math.PI*12)
      pos.setXYZ(i,s*(2.21-(.58+.31*v+.14*Math.cos(v*5))*u),.5+v*2.3+.014*wave,-3+.046*wave)
    }
    drape.computeVertexNormals()
    const curtain=new THREE.MeshLambertMaterial({color:'#348080',side:THREE.DoubleSide})
    place(drape,curtain,0,0,0)
    for(let i=0;i<7;i++) place(new THREE.TorusGeometry(.042,.005,6,12),brass,s*(1.29+i*.148),2.81,-3.02,0,half)
  }

  const sunshine=new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,map:texture(512,512,ctx=>{
    ctx.fillStyle='#fff7be66'
    for(let x=0;x<6;x++)for(let y=0;y<9;y++)ctx.fillRect(x*85+2,y*57+2,81,53)
  })})
  const beam=new THREE.PlaneGeometry(2.65,2.6)
  const coords=beam.attributes.position
  for(let i=0;i<coords.count;i++) coords.setX(i,coords.getX(i)-coords.getY(i)*.36)
  place(beam,sunshine,.35,.014,-.9,-half)

  function fan(x:number,z:number) {
    tube(trim,x,3.15,z,.1,.11,0,0,.13)
    tube(trim,x,3,z,.018,.27)
    tube(trim,x,2.84,z,.124,.1,0,0,.11)
    tube(brass,x,2.808,z,.125,.013)
    const blade = new THREE.BoxGeometry(.59,.018,.127)
    const mat = new THREE.MeshLambertMaterial({color:trim})
    const rotor=new THREE.Group()
    for(let i=0;i<3;i++){
      const a=i*2*Math.PI/3
      const wing=new THREE.Mesh(blade,mat)
      wing.position.set(.39*Math.cos(a),0,-.39*Math.sin(a))
      wing.rotation.set(.095,a,0,'YXZ')
      rotor.add(wing)
    }
    rotor.position.set(x,2.84,z)
    scene.add(rotor)
    fans.push(rotor)
  }
  fan(0,-.54)
  for(const s of [-1,1]){
    fan(s*2.4,5.68)
    box('#9b9f99',s*2.56,2.68,-.21,.07,.1,1.36)
    tube(glow,s*2.5,2.67,-.21,.032,1.28,half)
  }

  function bed(s:number) {
    const x=s*1.88
    const cloth=s<0?'#436d96':'#ce7746'
    const stripe=s<0?'#253f64':'#8a493d'
    block(x,-.33,1.15,2.18)
    shadow(x,-.33,2.1,3.35)
    shadow(x,-.33,1.64,2.73)
    for(const a of [-1,1])for(const b of [-1,1]){
      box(dark,x+a*.5,.2,-.33+b*.96,.07,.4,.07)
      shadow(x+a*.5,-.33+b*.96,.3,.32)
    }
    box(teak,x,.37,-.33,1.11,.14,2.09,.03)
    box(dark,x,.64,-1.39,1.135,.74,.065,.025)
    for(let i=0;i<3;i++)box(teak,x,.64+i*.122,-1.35,1.04,.111,.025,.01)
    box(fabric,x,.54,-.33,1.08,.21,2.02,.085)
    const blanket = new RoundedBoxGeometry(1.11,.19,1.4,2,.066)
    const p = blanket.attributes.position, uv=blanket.attributes.uv
    for(let i=0;i<p.count;i++)uv.setXY(i,.5+p.getX(i)/1.11,.5-p.getZ(i)/1.4)
    const pattern=print(256,512,c=>{
      c.fillStyle=cloth;c.fillRect(0,0,256,512)
      for(let i=0;i<5;i++){
        c.fillStyle=i===2?stripe:'#f8deaf'
        c.fillRect(0,358+i*16,256,i===2?11:4)
      }
      c.fillStyle='#ffffff0d'
      for(let i=0;i<256;i+=3)c.fillRect(i,0,1,512)
    })
    place(blanket,pattern,x,.59,-.008)
    box('#fff4d7',x,.693,-.63,1.1,.065,.18,.032)
    box(fabric,x,.738,-1.083,.84,.195,.445,.09,-.17,.04*s)
    box(stripe,x-.29*s,.85,-1.115,.34,.325,.141,.058,-.24,.12*s,.055*s)
    box('#f7ebd4',x-.29*s,.855,-1.037,.055,.22,.007,0,-.24,.12*s,.055*s)
    box(teak,x,.47,.73,1.14,.3,.064,.025)
    box(dark,x,.6,.73,1.17,.065,.077,.023)
    // Matching wardrobes near the entrance, with handles and air slots.
    const wx=s*2.24
    block(wx,2.28,.77,1.36)
    shadow(wx,2.28,1.45,2)
    box(dark,wx,1.13,2.28,.69,2.26,1.36,.024)
    for(const b of [-1,1]){
      box('#b57848',s*1.89,1.14,2.28+b*.33,.05,2.185,.64,.012)
      tube(brass,s*1.828,1.18,2.28+b*.09,.016,.23)
      for(let k=0;k<3;k++) box(dark,s*1.861,1.97-k*.046,2.28+b*.33,.012,.016,.38)
    }
  }

  function study(s:number) {
    const x=s*1.37
    block(x,-2.71,1.67,.75)
    shadow(x,-2.69,2.52,1.52)
    box(teak,x,.775,-2.71,1.68,.074,.76,.025)
    box(dark,x,.403,-3,1.59,.66,.055)
    box(dark,x-s*.756,.375,-2.7,.067,.75,.675)
    box(dark,x+s*.54,.37,-2.685,.473,.735,.669)
    for(let i=0;i<3;i++){
      box(teak,x+s*.54,.162+i*.215,-2.347,.452,.2,.038,.01)
      box(brass,x+s*.54,.188+i*.215,-2.303,.145,.023,.055,.008)
    }
    const cx=x-s*.145
    block(cx,-1.991,.52,.55)
    shadow(cx,-1.991,1.015,1.1)
    for(const a of [-1,1])for(const b of [-1,1]){
      tube(steel,cx+.2*a,.232,-1.991+.191*b,.018,.464)
    }
    box(teak,cx,.455,-1.991,.495,.059,.491,.025)
    for(const a of [-1,1])tube(steel,cx+.19*a,.666,-1.8,.018,.47,-.12)
    box(teak,cx,.821,-1.773,.493,.22,.05,.025,-.12)
    shadow(cx,-2.68,.77,.52,.816)
    if(s<0){
      box('#75828a',cx,.832,-2.67,.503,.035,.307,.016)
      box(steel,cx,.851,-2.73,.46,.006,.147)
      box('#b1bcc3',cx,.852,-2.578,.153,.005,.084)
      box(steel,cx,1.007,-2.856,.51,.347,.025,.011,-.15)
      const screen=print(512,320,c=>{
        c.fillStyle='#172936';c.fillRect(0,0,512,320)
        c.fillStyle='#456076';c.fillRect(0,0,512,24);c.fillRect(0,0,92,320)
        for(let i=0;i<18;i++){
          c.fillStyle=['#5eb7cf','#ffb984','#e1f0d3'][i%3]
          c.fillRect(110+(i%4)*14,35+i*15,30+random()*206,5)
        }
      },true)
      face(screen,cx,1.007,-2.841,.477,.302,0,-.15)
    } else {
      for(const a of [-1,1]){
        box(fabric,cx+a*.144,.828,-2.64,.287,.029,.34,.009)
        for(let i=0;i<9;i++)box('#89a1ae',cx+a*.144,.844,-2.757+i*.027,.193,.001,.003)
      }
      tube(navy,cx+.125,.851,-2.652,.006,.181,half)
    }
    for(let i=0;i<4;i++){
      box(bookColors[i],x+s*.556,.84+i*.049,-2.725,.28,.046,.38,.007,0,.06*i)
      box('#efe2ca',x+s*.556,.84+i*.049,-2.54,.255,.037,.008,0,0,.06*i)
    }
    const lx=x-s*.651
    tube(steel,lx,.83,-2.81,.088,.04)
    tube(steel,lx,.996,-2.81,.012,.317)
    tube(brass,lx+s*.047,1.197,-2.81,.009,.14,0,-.78*s)
    tube(s>0?aqua:navy,lx+s*.133,1.222,-2.81,.102,.12,0,.55*s,.048)
    tube(glow,lx+s*.164,1.17,-2.81,.088,.012,0,.55*s)
    const bottle=x+s*.767
    tube('#607e89',bottle,.955,-2.528,.043,.287)
    tube(steel,bottle,1.11,-2.528,.032,.035)
  }
  for(const s of [-1,1]) {bed(s);study(s)}

  function plaque(text:string, color:string, textColor='#fff') {
    return print(768,144,c=>{
      c.fillStyle=color;c.fillRect(0,0,768,144)
      c.strokeStyle=textColor;c.lineWidth=3;c.strokeRect(8,8,752,128)
      c.fillStyle=textColor;c.textAlign='center';c.textBaseline='middle'
      c.font='bold 72px sans-serif';c.fillText(text,384,75,710)
    })
  }
  function board(x:number,y:number,z:number,w:number,h:number,ry:number,title:string,color:string) {
    const art=print(768,512,c=>{
      c.fillStyle=dark;c.fillRect(0,0,768,512)
      c.fillStyle=color;c.fillRect(14,14,740,484)
      c.fillStyle='#fff3dc';c.fillRect(76,45,616,62)
      c.fillStyle=navy;c.font='bold 38px sans-serif';c.textAlign='center';c.fillText(title,384,90,560)
      for(let i=0;i<5;i++){
        c.save();c.translate(104+i*137,142+random()*39)
        c.rotate((random()-.5)*.21)
        c.fillStyle=i%2?'#ffe0a0':'#fefefa';c.fillRect(-60,0,120,210)
        c.fillStyle=bookColors[i];c.fillRect(-44,22,75,12)
        c.fillStyle='#758487'
        for(let j=0;j<13;j++) c.fillRect(-45,49+j*10,50+random()*40,3)
        c.fillStyle=red;c.beginPath();c.arc(0,7,7,0,Math.PI*2);c.fill()
        c.restore()
      }
      for(let i=0;i<5;i++){
        c.fillStyle=['#e2958b','#ffcc70','#99bfbd'][i%3]
        c.fillRect(68+i*133,397,95,70)
      }
    })
    face(art,x,y,z,w,h,ry)
  }
  board(-2.59,1.75,-.69,1.52,.99,half,'SEMESTER PLANNER','#34696a')
  const poster=print(512,720,c=>{
    c.fillStyle='#fff4d6';c.fillRect(0,0,512,720)
    const grad=c.createLinearGradient(0,30,0,605)
    grad.addColorStop(0,'#f0ad58');grad.addColorStop(1,'#f46850')
    c.fillStyle=grad;c.fillRect(24,24,464,557)
    c.fillStyle='#ffecb2';c.beginPath();c.arc(326,230,83,0,2*Math.PI);c.fill()
    for(let i=0;i<4;i++){
      c.fillStyle=['#a76a47','#537778','#206060','#163e50'][i]
      c.beginPath();c.moveTo(24,580)
      for(let x=24;x<=488;x+=8)c.lineTo(x,307+i*64+46*Math.sin((x+110*i)/86)+random()*5)
      c.lineTo(488,580);c.fill()
    }
    c.fillStyle=navy;c.font='bold 53px sans-serif';c.fillText('THE NILGIRIS',70,664)
  })
  face(poster,2.588,1.8,-.63,.83,1.15,-half)
  for(const s of [-1,1]){
    box(teak,2.434*s,1.73,.778,.33,.047,.82,.012)
    block(2.434*s,.778,.33,.82)
    for(let i=0;i<7;i++){
      const h=.17+random()*.12
      box(bookColors[i%6],s*2.447,1.754+h/2,.435+i*.053,.205,h,.049,.004)
      box(brass,s*2.343,1.832,.435+i*.053,.006,.017,.046)
    }
    tube('#c45d3a',s*2.43,1.84,1.017,.069,.171,0,0,.091)
    for(let i=0;i<8;i++) {
      const a=random()*Math.PI*2
      place(new THREE.SphereGeometry(1,8,5).scale(.041,.14,.023),i%2?'#317649':'#75a54a',
        s*2.43+.058*Math.sin(a),1.995,1.01+.058*Math.cos(a),.63,a)
    }
  }
  // The bedroom door opens into the lobby when approached from either side.
  for(const s of [-1,1])box(teak,s*.625,1.17,3.09,.09,2.34,.267)
  box(teak,0,2.34,3.09,1.34,.11,.267)
  face(plaque('ROOM   118',navy),0,2.604,3.19,.86,.161)
  const pivot=new THREE.Group()
  pivot.position.set(.58,0,3.09)
  scene.add(pivot)
  function doorPart(color:string,x:number,y:number,z:number,w:number,h:number,d:number) {
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshLambertMaterial({color}))
    mesh.position.set(x,y,z)
    pivot.add(mesh)
  }
  doorPart(teak,-.58,1.14,0,1.16,2.28,.053)
  for(const s of [-1,1]){
    for(let i=0;i<3;i++) {
      doorPart(dark,-.58,.402+.738*i,s*.029,.957,.594,.011)
      doorPart('#bb7942',-.58,.402+.738*i,s*.038,.92,.552,.014)
    }
    doorPart(brass,-1.053,1.03,s*.05,.064,.179,.04)
    doorPart(brass,-.985,1.04,s*.094,.169,.04,.067)
  }

  // Reception, noticeboard, benches, vending machine and stone tile trim.
  box(plaster,0,1.6,8.69,9.2,3.2,.18)
  const surfaces:[number,number,number,number][]=[
    [0,8.59,9.2,Math.PI],[4.59,5.89,5.42,-half],[-4.59,5.89,5.42,half],
    [-2.62,3.19,3.96,0],[2.62,3.19,3.96,0]
  ]
  for(const [x,z,w,ry] of surfaces) {
    const dx=Math.sin(ry),dz=Math.cos(ry)
    const tiles=print(1024,256,c=>{
      c.fillStyle=tile;c.fillRect(0,0,1024,256)
      c.strokeStyle='#baa891';c.lineWidth=1.1
      const step=1024/Math.round(w/.35)
      for(let i=0;i<1023;i+=step)for(let j=0;j<256;j+=51.2)c.strokeRect(i,j,step,51.2)
    })
    face(tiles,x,.903,z,w,1.806,ry)
    box(red,x+.01*dx,1.85,z+.01*dz,w,.1,.02,0,0,ry)
    box(trim,x+.01*dx,.053,z+.01*dz,w,.106,.022,0,0,ry)
    box(trim,x+.42*dx,.003,z+.42*dz,w-.7,.005,.065,0,0,ry)
  }
  board(4.56,1.574,5.81,2.31,1.22,-half,'HOSTEL NOTICES',navy)
  face(plaque('RECEPTION',navy),-1,2.31,8.57,1.56,.292,Math.PI)
  face(plaque('COMMON ROOM',navy),2.66,2.54,3.19,1.31,.246)
  for(const x of [-2.81,1.18]) {
    block(x,6.11,.395,.481)
    box(tile,x,1.6,6.11,.395,3.2,.481)
    box(red,x,1.85,6.11,.405,.106,.491)
    box(trim,x,.059,6.11,.42,.118,.51)
    shadow(x,6.11,1.12,1.15)
  }
  for(const x of [-3.7,-.74,2.76])for(const z of [4.38,7.53])tube(glow,x,3.177,z,.116,.027)
  block(-.9,7.274,3.46,.92)
  shadow(-.9,7.274,5.1,1.977)
  box(navy,-.9,.49,7.274,3.46,.98,.92)
  box(teak,-.9,.99,7.274,3.59,.079,1.006,.02)
  for(const x of [-1.97,.17])box('#e6bd87',x,.491,6.802,1.178,.789,.027)
  box(steel,-1.58,1.036,7.29,.324,.022,.21)
  box(steel,-1.58,1.185,7.29,.061,.293,.054)
  box(trim,-1.58,1.33,7.29,.564,.329,.058,.02)
  box(fabric,-.365,1.067,7.33,.53,.073,.33)
  for(let i=0;i<4;i++){
    const z=4.826+i*.645
    box(steel,-4,.497,z,.59,.099,.616,.042)
    box(steel,-4.26,.761,z,.095,.537,.616,.043,0,0,.136)
    tube('#aeb0b5',-4,.265,z,.027,.46)
    box('#9ca1a6',-4,.048,z,.577,.035,.065)
    shadow(-4,z,1.44,.98)
  }
  block(-4.045,5.791,.666,2.59)
  for(const x of [-3.64,2.105]) {
    box(dark,x,1.178,8.548,1.396,2.356,.081)
    box(teak,x,1.137,8.491,1.276,2.274,.065)
    for(const s of [-1,1]){
      box('#3f585d',x+s*.3,1.61,8.452,.505,1.047,.021)
      box('#b77d41',x+s*.3,.55,8.452,.5,.822,.021)
    }
    box(brass,x+.45,1.004,8.428,.15,.049,.08)
  }
  box('#5d802b',3.642,1.005,7.96,1.123,2.01,.907,.048)
  block(3.642,7.96,1.123,.907)
  box(steel,3.642,1.199,7.494,1.02,1.43,.049)
  for(let i=0;i<5;i++)for(let j=0;j<5;j++){
    const x=3.272+i*.156,y=.668+j*.26
    tube(bookColors[(i+j)%6],x,y,7.439,.053,.188)
    tube(fabric,x,y,7.439,.054,.043)
    tube('#a9bcbf',x,y+.096,7.439,.054,.009)
  }
  box(trim,3.642,.304,7.49,.696,.18,.071)
  shadow(3.642,7.96,1.92,1.55)

  for(const [mat,pieces] of batches) {
    const g=mergeGeometries(pieces)
    scene.add(new THREE.Mesh(g,mat))
    for(const p of pieces)p.dispose()
  }
  batches.clear()

  function canMove(x:number,z:number) {
    const radius=.184
    if(z<-3.2+radius||z>8.56-radius||Math.abs(x)>(z<3.18?2.6:4.57)-radius)return false
    if(z>3-radius && z<3.18+radius && Math.abs(x)>.58-radius)return false
    const ax=.58-x,az=z-3.09,angle=pivot.rotation.y
    const q=THREE.MathUtils.clamp(ax*Math.cos(angle)+az*Math.sin(angle),0,1.16)
    if(Math.hypot(ax-q*Math.cos(angle),az-q*Math.sin(angle))<radius+.034)return false
    return !obstacles.some(([x0,z0,x1,z1])=>x>x0-radius&&x<x1+radius&&z>z0-radius&&z<z1+radius)
  }
  function update(dt:number,x:number,z:number) {
    for(const fan of fans)fan.rotation.y+=dt*4.86
    const open=Math.hypot(x,z-3.09)<2.1
    pivot.rotation.y=THREE.MathUtils.damp(pivot.rotation.y,open?half:0,5,dt)
  }
  const spawn:[number,number]=[.05,2.38]
  return {scene,spawn,yaw:-.009,canMove,update}
}
