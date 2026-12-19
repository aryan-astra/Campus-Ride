import { curtainMaterial, cushion, hangCurtain } from './roomTextiles.ts'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

type Ink = string | THREE.Material
type Canvas = CanvasRenderingContext2D
type Rect = [number, number, number, number]

/** Malligai F. The lift journey is condensed into the lobby’s centre passage. */
export function createFirstYear() {
  const scene = new THREE.Scene()
  const half = Math.PI / 2
  scene.background = new THREE.Color('#e3f4ff')
  scene.add(new THREE.HemisphereLight(0xfff9f0,0xf3e5d6,1.59))
  const sun = new THREE.DirectionalLight(0xfffaff,.92)
  sun.position.set(4,6,2)
  scene.add(sun)
  function light(x:number,y:number,z:number,color:number,strength:number,range:number) {
    const lamp = new THREE.PointLight(color,strength,range)
    lamp.position.set(x,y,z)
    scene.add(lamp)
  }
  light(0,2.88,.75,0xfff8dc,11,8)
  light(1.18,2.9,-6.9,0xe1f2ff,12,8)
  light(-4.61,2.46,-5.48,0xfff9e5,7.5,6)
  light(.68,2.42,-15.53,0xddeaff,5,7)
  light(.68,2.42,-23.33,0xddeaff,5,7)
  let seed = 137
  const roll = () => ((seed = Math.imul(seed,1664525) + 1013904223 >>> 0) / 4294967296)
  const paint='#fff3d9', white='#faf7f2', trim='#602f37', blue='#12508e'
  const sign='#163969', frame='#272933', steel='#a0a2a6', ebony='#373337'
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

  // Project grain and grout in metres across differently sized parts of the same surface.
  function finish(color:string, style:'oak'|'stone'|'tile'|'plaster', scale=1) {
    const map=texture(384,384,c=>{
      c.fillStyle=color
      c.fillRect(0,0,384,384)
      if(style==='tile'){
        for(let i=0;i<150;i++){
          c.strokeStyle='#87575f13'
          c.lineWidth=roll()*6
          const x=roll()*384,y=roll()*384
          c.beginPath(); c.moveTo(x,y)
          c.lineTo(x+17,y+15); c.lineTo(x+19,y+25); c.lineTo(x+40,y+45); c.stroke()
        }
      }
      for(let i=0;i<10000;i++){
        c.fillStyle=style==='oak'?(i%2?'#42211a08':'#fff4cb0a'):(i%2?'#43253314':'#fffce821')
        c.fillRect(roll()*384,roll()*384,roll()*(style==='oak'?88:4),roll()*(style==='stone'?5:style==='oak'?1:2))
      }
      if(style==='tile'||style==='stone'){
        c.strokeStyle='#32262550';c.lineWidth=1.8
        c.strokeRect(0,0,384,384)
      }
    })
    map.wrapS=map.wrapT=THREE.RepeatWrapping
    map.repeat.setScalar(1/scale)
    return new THREE.MeshLambertMaterial({map})
  }
  const tile=finish('#f9f5f5','tile',.32), wall=finish('#fff1d4','plaster')
  const granite=finish('#855951','stone',.55), floor=finish('#774d40','stone',.64)
  const oak=finish('#b67d4e','oak'), cedar=finish('#924d29','oak')
  const blueTile=finish('#98a4b7','stone',.42),clay=finish('#ad7351','stone',.42)
  const stone=finish('#a0abb2','stone',1.8), linen=finish('#e7dfcf','plaster')
  function slab(mat:Ink,x:number,y:number,z:number,w:number,h:number,d:number,solid=false){
    if(typeof mat==='string')box(mat,x,y,z,w,h,d)
    else{
      const g=new THREE.BoxGeometry(w,h,d).toNonIndexed()
      const {position:p,normal:n,uv}=g.attributes
      for(let i=0;i<p.count;i++){
        const u=n.getX(i)?p.getZ(i)+z:p.getX(i)+x
        const v=n.getY(i)?p.getZ(i)+z:p.getY(i)+y
        uv.setXY(i,u,v)
      }
      place(g,mat,x,y,z)
    }
    if(solid)block(x,z,w,d)
  }
  function tag(text:string,x:number,y:number,z:number,w:number,h:number,ry=0,bg=sign,fg='#ffffff'){
    const hpx=Math.min(512,Math.round(h*768/w))
    face(print(768,hpx,c=>{
      c.fillStyle=bg;c.fillRect(0,0,768,hpx)
      c.lineWidth=3;c.strokeStyle=fg;c.strokeRect(6,6,756,hpx-12)
      c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle'
      c.font='bold '+Math.round(hpx*.64)+'px sans-serif'
      c.fillText(text,384,hpx*.54,710)
    }),x,y,z,w,h,ry)
  }
  function strip(x:number,y:number,z:number,w:number,side=false){
    box(steel,x,y,z,side?.07:w+.08,.075,side?w+.08:.07)
    box(glow,x,y-.015,z,side?.089:w,.051,side?w:.089)
  }
  function panel(x:number,z:number,w:number,d:number){
    slab(tile,x,.695,z,w,1.39,d,true)
    box(trim,x,.042,z,w+.01,.084,d+.01)
    box(trim,x,1.445,z,w+.012,.11,d+.012)
    slab(wall,x,2.35,z,w,1.7,d)
  }
  function lock(x:number,z:number,width=.31){
    for(const dx of [-1,1])box(ebony,x+dx*width*.34,1.02,z,.042,.079,.036)
    tube(steel,x,1.04,z+.021,.017,width,0,half)
    box(ebony,x+.022,.996,z+.022,.017,.11,.02)
  }
  function outlet(x:number,z:number,y=1.25){
    box('#eee6d4',x,y,z,.202,.108,.02)
    for(const dx of [-.065,-.027])box(white,x+dx,y,z+.013,.024,.047,.013)
    for(const dx of [-.017,.017,0])box(ebony,x+.04+dx,y+(dx?-.009:.014),z+.014,.008,.01,.004)
  }
  function fan(x:number,z:number){
    tube(ebony,x,2.95,z,.018,.48)
    tube(ebony,x,2.75,z,.101,.104,0,0,.149)
    tube('#d5b376',x,2.71,z,.118,.01)
    const rotor=new THREE.Group()
    rotor.position.set(x,2.754,z)
    const material=new THREE.MeshLambertMaterial({color:'#4b352a'})
    const blade=new THREE.BoxGeometry(.519,.019,.109)
    for(let j=0;j<3;j++){
      const a=j*2*Math.PI/3
      const mesh=new THREE.Mesh(blade,material)
      mesh.rotation.set(.09,a,0,'YXZ')
      mesh.position.set(.34*Math.cos(a),0,-.34*Math.sin(a))
      rotor.add(mesh)
    }
    scene.add(rotor);fans.push(rotor)
  }
  const outside=print(768,512,c=>{
    const g=c.createLinearGradient(0,0,0,512)
    g.addColorStop(0,'#deeaff');g.addColorStop(.4,'#fffcf1');g.addColorStop(1,'#a3b39f')
    c.fillStyle=g;c.fillRect(0,0,768,512)
    for(let k=0;k<3;k++){
      c.fillStyle=['#bdcddd','#d9dfe0','#e1e6eb'][k]
      const x=k===2?462:k*161-16,y=k===2?73:182+44*k
      c.fillRect(x,y,340,480)
      c.fillStyle=['#8297ae','#a1adb6','#8798a3'][k]
      for(let a=0;a<5;a++)for(let b=0;b<6;b++)c.fillRect(x+14+a*67,y+22+b*74,41,27)
    }
    for(let i=0;i<560;i++){
      const x=roll()*768,y=483+roll()*73-131*Math.sin(x*.008)
      c.fillStyle=i%2?'#859f68ae':'#638467ae'
      c.beginPath();c.arc(x,y,8+roll()*19,0,Math.PI*2);c.fill()
    }
  },true)
  // Decorative diamonds and scrolls in the window grilles. All windows face along x.
  function windowBars(x:number,z:number,w:number,lit=true){
    const glass=lit?outside:'#38424d'
    box(glass,x,1.59,z,.06,1.56,w)
    const front=x-Math.sign(x)*.055
    for(const y of [.8,1.58,2.38])box(frame,front,y,z,.036,.044,w+.06)
    const count=Math.round(w/.57)
    for(let j=0;j<=count;j++){
      const p=z-w/2+w*j/count
      box(frame,front,1.59,p,.034,1.59,.04)
      if(j===count)break
      const center=p+w/count/2
      for(const dz of [-.116,.116])box(ebony,front,1.59,center+dz,.024,1.54,.012)
      for(const s of [-1,1]){
        for(const t of [-1,1])box(frame,front,1.59+s*.17,center+t*.122,.024,.424,.02,0,-s*t*.623)
        for(const t of [-1,1])place(new THREE.TorusGeometry(.057,.009,4,16),ebony,front,1.59+s*.53,center+t*.057,0,half)
      }
    }
  }

  // Reception and the glazed entrance.
  slab(floor,0,-.06,.5,10,.12,7)
  for(const x of [-2.3,-.94,.94,2.3]) box(ebony,x,.002,.5,.06,.003,7)
  for(const z of [-2.6,.8,3.54])box(ebony,0,.002,z,10,.004,.058)
  box(white,0,3.27,.5,10,.14,7)
  panel(-5,.5,.16,7);panel(5,.5,.16,7)
  panel(-3.2,-3,3.6,.16);panel(3.2,-3,3.6,.16)
  for(const s of [-1,1]){
    panel(s*3.48,4,3.04,.16)
    windowBars(s*4.88,1.52,3,false)
    for(const z of [-1.77,2.23]){
      const x=s*2.32
      slab(granite,x,1.6,z,.58,3.2,.58,true)
      for(const y of [.17,1.27,2.55]){
        box(white,x,y,z,.595,.081,.595)
        box(frame,x,y,z,.602,.029,.602)
      }
      shadow(x,z,1.72,1.72)
    }
    for(const z of [-1.77,2.23])box(white,0,3.055,z,10,.29,.4)
    fan(s*3.69,.2)
    box(white,s*2.32,3.07,.5,.34,.26,7)
    strip(s*1.51,3.14,.55,1.2,true)
    for(let j=0;j<4;j++){
      const x=s*(.82+j*.33)
      slab(cedar,x,1.21,3.93,.085,2.42,.12)
    }
    for(const y of [.12,.64,1.4,2.29])slab(cedar,s*1.386,y,3.93,1.16,.089,.12)
    box('#afc1c8',s*1.37,1.18,3.991,1.15,2.28,.021)
    block(s*1.37,3.93,1.19,.14)
    for(const t of [-1,1])box(cedar,s*1.36,1.808,3.93,.095,1.3,.12,0,0,0,t*.82)
    slab(cedar,s*.79,1.17,3.56,.078,2.34,.8,true)
    box(steel,s*.736,1.04,3.32,.069,.28,.048)
  }
  box(wall,0,2.785,4,4,.83,.18)
  // Non-playable approach visible beyond the return threshold.
  face(outside,0,1.77,7.6,10,4.86,Math.PI)
  box('#d48663',0,-.072,5.81,10,.14,3.72)
  box('#444543',0,.002,4.659,1.6,.015,.976)
  for(const s of [-1,1]){
    box(white,s*2.373,.137,5.88,1.819,.274,3.73)
    for(let i=0;i<28;i++)place(new THREE.IcosahedronGeometry(.235,0),i%2?'#79a044':'#628e42',s*(1.69+roll()*.962),.363+roll()*.193,4.25+roll()*3.4)
  }
  block(0,4,1.6,.075)
  tag('MALLIGAI   •   F',0,2.654,3.88,1.66,.33,Math.PI)
  tag('EXIT',0,2.248,3.87,.46,.152,Math.PI,'#1e6750')
  // The lift and floor marker identify the shortened storey transition.
  slab(granite,3.51,1.302,-2.865,2.334,2.604,.144,true)
  box(ebony,3.51,1.164,-2.777,1.733,2.328,.049)
  for(const s of [-1,1])box('#baa886',3.51+s*.414,1.142,-2.746,.812,2.284,.034)
  box(frame,2.5,1.38,-2.751,.134,.472,.111)
  tube(steel,2.5,1.323,-2.689,.032,.018,half)
  tag('5',3.53,2.441,-2.763,.206,.16,0,'#210c13','#ff5c34')
  box('#be2b2a',4.814,1.351,-2.456,.166,.666,.562)
  box('#632528',4.718,1.351,-2.456,.045,.543,.451)
  box(white,4.687,1.351,-2.456,.028,.054,.296)
  tag('5   FLOOR',-1.308,2.432,-3.846,.661,.207,half)
  box(frame,-2.32,1.491,-1.232,.763,.051,.536)
  for(const x of [-2.503,-2.137])box(frame,x,1.359,-1.344,.029,.322,.17,0,-.59)
  // Desk, notices, period television and newspaper stand.
  function chair(x:number,z:number,s:number){
    box(frame,x,.443,z,.433,.065,.458,.03)
    box(ebony,x+s*.212,.748,z,.057,.238,.441,.028,0,0,-s*.085)
    for(const d of [-.194,.194]){
      for(const t of [-1,1])tube(frame,x+t*.181,.29,z+d,.016,.568)
      tube(frame,x,.592,z+d,.019,.434,0,half)
      tube(frame,x+s*.211,.672,z+d,.014,.28)
    }
    shadow(x,z,.99,.89)
  }
  for(const s of [-1,1]){
    for(let j=0;j<5;j++)chair(3.449+s*.945,-.863+j*.645,s)
    block(3.449+s*.945,.42,.5,3.11)
  }
  box('#cac39a',3.45,.433,.42,1.044,.866,3.4)
  box(ebony,3.45,.86,.42,1.214,.052,3.6)
  box('#eee5b4',3.45,.9,.42,1.214,.04,3.6)
  block(3.45,.42,1.22,3.6)
  shadow(3.45,.42,3.91,5.16)
  box(cedar,-3.42,1.74,-2.876,2.27,1.18,.044)
  box(sign,-3.42,1.74,-2.844,2.21,1.12,.04)
  for(let j=0;j<5;j++){
    const x=-4.24+j*.415, y=1.89+roll()*.111
    box(white,x,y,-2.815,.313,.418,.018)
    for(let t=0;t<8;t++)box(t?steel:trim,x,y+.123-.031*t,-2.801,.232,.009,.008)
  }
  tag('NOTICE BOARD',-3.42,2.442,-2.868,1.11,.17)
  for(let j=0;j<3;j++){
    const x=-4.11+j*.714
    slab(linen,x,.454,-2.3,.707,.908,.681)
    chair(-4.448,-.85+j*.641,-1)
  }
  block(-4.44,-.22,.49,1.88)
  box(paint,-3.39,.937,-2.3,2.28,.076,.81)
  block(-3.39,-2.3,2.28,.81)
  box('#aea07d',-2.32,1.783,-1.305,.705,.53,.429,.029)
  box('#22303a',-2.32,1.78,-1.081,.617,.435,.083,.038)
  for(const x of [-2.77,-1.87])tube(frame,x,.599,1.662,.018,1.251,-.27)
  for(let i=0;i<4;i++){
    const z=1.766-.078*i,y=.239+i*.26
    for(const dy of [0,.125])tube(frame,-2.32,y+dy,z,.012,.922,0,half)
    for(const d of [-1,1])box(white,-2.32+d*.193,y+.137,z-.045,.332,.262,.039,0,-.27)
    box(sign,-2.32,y+.193,z-.003,.61,.022,.015)
  }
  block(-2.32,1.61,.922,.58)
  tube('#c91f28',4.74,1.122,-.54,.109,.551)
  tube(ebony,4.74,1.462,-.54,.04,.139)
  box('#b12724',4.74,1.54,-.54,.047,.041,.2)

  // Fifth-floor gallery. A sightline through the lobby keeps both destinations visible.
  const galleryEnd=-12
  slab(blueTile,0,-.06,-7.5,2.8,.12,9)
  box(white,0,3.26,-7.5,2.8,.12,9)
  panel(-1.4,-4.005,.16,2.01)
  panel(-1.4,-9.08,.16,5.84)
  box(wall,-1.4,2.77,-5.585,.16,.86,1.195)
  panel(-1.042,galleryEnd,.716,.16)
  panel(1.042,galleryEnd,.716,.16)
  box(wall,0,2.77,galleryEnd,1.37,.86,.16)
  tag('COMMON WASHROOM',0,2.542,-11.894,1.39,.176)
  for(const s of [-1,1]){
    box(blue,s*.653,1.177,-12,.071,2.354,.198)
    box(blue,-1.4,1.175,-5.585+s*.555,.198,2.35,.07)
  }
  box(blue,0,2.32,-12,1.34,.078,.19)
  box(blue,-1.4,2.32,-5.585,.19,.078,1.17)
  slab(blue,-.586,1.144,-12.77,.069,2.288,1.19,true)
  tube('#4b372a',-.53,1.025,-13.171,.019,.28,half)
  tag('TWIN ROOM',-1.293,2.507,-5.585,.98,.17,half)
  for(const z of [-4.54,-6.51,-7.18,-8.89,-10.55]){
    box(steel,-1.305,1.68,z,.041,.164,.114)
    box(white,-1.277,1.68,z,.018,.061,.044)
  }
  box(white,1.387,.462,-7.5,.22,.924,9);block(1.387,-7.5,.22,9)
  box(stone,1.387,.957,-7.5,.246,.066,9)
  for(const z of [-3.21,-6.09,-9.12,-11.79]){
    box(white,1.365,1.6,z,.38,3.2,.384)
    block(1.365,z,.38,.384)
    box(white,0,3.09,z,2.8,.22,.38)
    shadow(1.23,z,.48,1.22)
  }
  for(const z of [-8.26,-10.82]){
    slab(blue,-1.274,1.122,z,.07,2.244,1.028)
    box(frame,-1.299,2.491,z,.088,.323,.889)
    for(let j=-3;j<=3;j++)box(steel,-1.239,2.491,z+j*.122,.022,.323,.014)
    tube(steel,-1.209,1.018,z-.309,.018,.312,half)
  }
  for(const z of [-4.76,-8.12,-10.9]){
    tube(white,0,3.125,z,.094,.082)
    tube(glow,0,3.075,z,.061,.041)
  }
  for(const z of [-3.07,-11.93])box(white,6.78,-6,z,10.81,20,.16)
  box(white,12.08,-6,-7.5,.16,20,9)
  for(let j=0;j<=5;j++){
    const y=-3.2*j
    box(white,10.63,y,-7.5,2.8,.24,9)
    box(white,9.313,y+.5,-7.5,.171,1,9)
    for(const z of [-4.33,-7.5,-10.65]){
      box(white,9.344,y+1.6,z+1.388,.339,3.2,.34)
      box('#1e3650',11.955,y+1.075,z,.076,2.15,.959)
      box('#293342',11.945,y+2.541,z,.078,.377,.889)
    }
    for(const z of [-4.33,-10.65]){
      const s=Math.sign(z+7.5)
      box(white,5.337,y,z,7.78,.24,2.52)
      box(white,5.337,y+.463,z-s*1.168,7.78,.926,.186)
      for(const x of [2.9,5.34,7.78]){
        box('#3e444b',x,y+1.604,z+s*1.153,1.53,1.05,.12)
        for(let i=-2;i<=2;i++)box('#6c6e72',x+i*.26,y+1.604,z+s*1.08,.028,1.05,.039)
      }
    }
  }
  for(const x of [2.34,8.85])tube('#bd362b',x,-6.4,-5.95,.054,19.2)
  box('#595453',6.2,-16,-7.5,11,.12,9)
  for(let j=0;j<11;j++)box(steel,1.3+j*1.004,3.94,-7.5,.062,.038,9)
  tube(steel,-1.932,2.84,-10,.019,.8,half)
  for(const z of [-4.344,-7.842,-11.154])shadow(-1.294,z,.556,5.793)
  box(white,0,3.016,-3,2.91,.37,.152)
  tag('MALLIGAI   •   5',0,3.011,-2.907,1.354,.178)
  for(const x of [-4.736,4.736])shadow(x,.259,.957,8.212)
  // Stainless cooler, tap, exposed filter housings and wall cabling.
  const cooler=.934
  block(cooler,-10.61,.604,1.033)
  box(steel,cooler,.481,-10.61,.604,.962,1.033,.023)
  box(frame,cooler,.96,-10.61,.616,.08,1.04)
  box('#c2cdd1',1.15,1.151,-10.61,.199,.384,1.033)
  for(const z of [-10.89,-10.44]){
    tube(steel,.96,1.277,z,.029,.181,0,half)
    tube(ebony,.881,1.242,z,.024,.092)
    tube(blue,.92,1.312,z,.016,.087)
    tube(white,1.086,1.644,z,.09,.388)
    tube('#273038',1.086,1.851,z,.098,.06)
    for(let j=0;j<6;j++)box(ebony,.619,.149+.041*j,z,.021,.013,.317)
  }
  tube(frame,1.115,2.1,-10.98,.012,1.62)
  shadow(.884,-10.62,1.22,1.61)

  // The two beds run from the gallery to the recessed cupboards.
  const roomZ=-5.585
  slab(linen,-3.56,-.06,roomZ,4.32,.12,3.84)
  box(white,-3.56,3.268,roomZ,4.32,.136,3.84)
  for(const z of [-3.665,-7.505]){
    slab(wall,-3.56,1.6,z,4.32,3.2,.149,true)
    slab(oak,-3.56,.06,z,4.32,.12,.165)
    strip(-3.71,2.462,z-Math.sign(z-roomZ)*.109,1.2)
  }
  slab(wall,-5.72,1.6,roomZ,.17,3.2,3.84,true)
  windowBars(-5.59,roomZ,2.184)
  box(paint,-5.488,.786,roomZ,.245,.069,2.233)
  const curtain=curtainMaterial('diamond')
  tube(steel,-5.459,2.418,roomZ,.016,2.28,half)
  for(const s of [-1,1])hangCurtain(scene,curtain,-5.459,2.418,roomZ+s*.788,half,.557,1.49,4)
  // 06:59 and 07:11, dark floral print, ochre pillow, and lavender on
  // the opposite cot. The colour fields and repeats are estimates.
  function cotton(kind:'floral'|'lilac'|'pillow'|'fold'){
    return texture(768,384,c=>{
      const lilac=kind==='lilac'
      c.fillStyle={floral:'#4b202c',lilac:'#947ab6',pillow:'#a35c23',fold:'#d99072'}[kind]
      c.fillRect(0,0,768,384)
      const step=lilac?131:kind==='pillow'?272:88
      if(lilac){
        c.strokeStyle='#675193';c.lineWidth=3
        for(let x=-512;x<1024;x+=33)for(const s of [-1,1]){
          c.beginPath(); c.moveTo(x,0);c.lineTo(x+s*384,384);c.stroke()
        }
      }
      for(let j=-1;j<7;j++)for(let i=-1;i<11;i++){
        c.save()
        c.translate(step*(i+.3+.45*(j%2)),step*(j+.4))
        const tone=lilac?'#edc67d':kind==='pillow'?(i%2?'#fff7c9':'#ea6980'):i%2?'#d78d73':'#f4c79c'
        c.rotate(roll()*6)
        for(let k=0;k<11;k++){
          c.rotate(2*Math.PI/11)
          c.beginPath();c.ellipse(0,step*.214,step*.079,step*.161,.22,0,2*Math.PI)
          c.fillStyle=tone;c.fill();c.strokeStyle='#6d2a5588';c.lineWidth=1.7;c.stroke()
          c.beginPath();c.ellipse(0,step*.192,step*.022,step*.088,.29,0,2*Math.PI)
          c.fillStyle='#fff2eca6';c.fill()
        }
        c.beginPath();c.arc(0,0,.11*step,0,2*Math.PI);c.fillStyle='#b45e52';c.fill()
        c.restore()
      }
      if(lilac)for(const v of [48,310]){
        c.fillStyle='#e3c995';c.fillRect(0,v,768,26)
        c.fillStyle='#674681';c.fillRect(0,v+9,768,8)
      }
      for(let i=0;i<768;i+=3){
        c.fillStyle='#2c163720';c.fillRect(i,0,1,384)
        c.fillStyle='#fff6db24';c.fillRect(0,i,768,1)
      }
    })
  }
  fan(-3.49,roomZ)
  slab(blue,-2.012,1.138,-6.079,1.03,2.276,.071,true)
  lock(-2.337,-6.023)
  for(const s of [-1,1]){
    const z=roomZ+s*1.417
    slab(wall,-5.273,1.285,z,.734,2.57,.817,true)
    box('#c6b590',-4.897,1.263,z,.057,2.526,.845)
    if(s>0){
      for(const t of [-1,1])box('#efe2bd',-4.858,1.25,z+t*.198,.052,2.39,.389)
      for(const t of [-1,1])box(ebony,-4.812,1.034,z+t*.087,.044,.077,.041)
      tube(steel,-4.784,1.04,z,.019,.277,half)
      box(ebony,-4.775,.963,z,.039,.109,.065)
    }else{
      box('#8f7c59',-4.858,1.268,z,.033,2.39,.754)
      for(const y of [.163,.53,.907,2.408])box('#e0d1ac',-4.71,y,z,.31,.044,.754)
      tube(steel,-4.712,2.166,z,.017,.769,half)
      for(const t of [-1,1]){
        box('#f3e6bf',-4.694,1.255,z+t*.369,.421,2.395,.048)
        for(const y of [.31,2.25])box(steel,-4.841,y,z+t*.398,.076,.083,.019)
      }
      block(-4.69,z,.432,.83)
    }
    const bedZ=roomZ+s*1.333
    const cover=cotton(s<0?'lilac':'floral')
    const mattressX=s<0?-3.388:-3.653
    box(frame,mattressX,.397,bedZ,1.969,.064,.866)
    for(const t of [-1,1]){
      const x=mattressX+t*.964
      for(const q of [-1,1])tube(frame,x,t<0?.352:.244,bedZ+q*.412,.022,t<0?.704:.488)
      tube(frame,x,t<0?.704:.488,bedZ,.022,.845,half)
    }
    cushion(scene,cover,mattressX,.502,bedZ,1.93,.152,.862)
    const pillowX=mattressX-.714
    cushion(scene,cotton(s<0?'lilac':'pillow'),pillowX,.637,bedZ,.436,.133,.729,-.042,true)
    if(s<0){
      const fold=cotton('fold')
      for(let i=0;i<2;i++)cushion(scene,fold,pillowX,.733+.042*i,bedZ,.434,.051,.676,.025+i*.051)
    }
    shadow(pillowX,bedZ,.715,1.13,.59)
    shadow(mattressX,bedZ,2.79,1.53)
    block(mattressX,bedZ,1.997,.873)
    const p=roomZ+s*.52
    slab(oak,-5.039,.754,p,.77,.054,1.029,true)
    for(const t of [-1,1])for(const q of [-1,1])box(frame,-5.039+t*.328,.368,p+q*.459,.036,.736,.036)
    shadow(-5.039,p,1.51,2.33)
    chair(-4.464,p,1)
    block(-4.464,p,.471,.458)
    // Unoccupied hanging pegs above each bed.
    const wallZ=roomZ+s*1.827
    for(const x of [-3.28,-3.127,-2.974]){
      tube(steel,x,1.939,wallZ,.015,.086,half)
      tube(steel,x,1.956,wallZ-s*.04,.011,.054)
    }
  }
  outlet(-3.245,-7.41)
  box('#eee6d4',-3.82,1.23,-3.755,.173,.102,.035)
  for(const dx of [-.043,-.006])box(white,-3.82+dx,1.23,-3.775,.026,.051,.015)
  for(const dx of [-.016,.016,0])box(ebony,-3.776+dx,1.23+(dx?-.01:.015),-3.775,.008,.01,.005)
  // Twelve labelled cubicles, two ranks of four basins and three urinals.
  const end=-25.2
  slab(blueTile,-.29,-.06,-18.6,5.02,.12,13.2)
  for(const x of [-1.841,1.428])slab(clay,x,.001,-18.6,x<0?1.904:1.532,.007,13.2)
  box(white,-.29,3.26,-18.6,5.02,.12,13.2)
  for(const x of [-2.8,2.2])panel(x,-18.6,.165,13.2)
  panel(-.29,end,5.02,.16)
  for(const x of [-2.09,1.81])panel(x,-12,x<0?1.43:.83,.16)
  box(blue,1.361,1.145,-25.092,1.14,2.29,.054)
  for(let i=0;i<5;i++)for(let j=0;j<12;j++)box('#778695',-2.33+j*.216,2.065+i*.116,-25.109,.135,.065,.016)
  for(const z of [-12.3,-15.01,-17.03,-19.196,-21.55,-24.31]){
    box(paint,-.29,2.851,z,5.034,.698,.268)
    shadow(0,z,3,1.867,.009)
  }
  for(let i=0;i<13;i++){
    const z=-12-i*1.1
    if(i>0&&i<12)panel(-1.821,z,1.882,.149)
    if(i===12)break
    const p=z-.55
    box(wall,-.947,2.713,p,.168,.974,1.1)
    slab(oak,-.945,2.218,p,.174,.071,1.028)
    for(const s of [-1,1])slab(oak,-.951,1.112,p+s*.449,.144,2.224,.067)
    const open=i===2||i===5
    tag('WC  '+String(i+1).padStart(2,'0'),-.848,2.228,p,.33,.068,half,'#39281d')
    if(open){
      slab(oak,-1.425,1.102,p+.384,.843,2.105,.063,true)
      block(-1.4,p+.48,1.234,.312)
      if(i===2){
        box(white,-2.51,.809,p,.248,.422,.446,.034)
        place(new THREE.CylinderGeometry(.202,.129,.346,24).scale(1.39,1,1),white,-2.239,.224,p)
        place(new THREE.TorusGeometry(.193,.041,8,24).scale(1.364,1,1),linen,-2.212,.421,p,half)
        block(-2.336,p,.736,.45)
      }else{
        box(white,-1.943,.035,p,.661,.049,.498,.022)
        box(stone,-1.943,.062,p,.482,.017,.213,.006)
        for(const s of [-1,1])for(let j=0;j<10;j++)box(linen,-2.19+j*.038,.063,p+s*.188,.015,.012,.09)
      }
      tube(steel,-2.606,.691,p-.283,.027,.23,0,half)
      tube(steel,-2.499,.649,p-.283,.027,.09)
    }else{
      slab(oak,-.948,1.103,p,.064,2.13,.819,true)
      block(-.948,p,.131,1.12)
      tube(steel,-.891,1.009,p-.339,.015,.143)
    }
  }
  const porcelain='#fff4d9'
  const mirror=print(1024,256,c=>{
    c.fillStyle='#d8d6d0';c.fillRect(0,0,1024,256)
    c.fillStyle='#705354';c.fillRect(0,156,1024,25)
    for(let j=0;j<4;j++){
      c.fillStyle='#695243'; c.fillRect(17+262*j,9,214,256)
      c.fillStyle='#926d52'; c.fillRect(23+262*j,19,202,256)
    }
    const gradient=c.createLinearGradient(0,50,230,550)
    gradient.addColorStop(0,'#d5e4ec99');gradient.addColorStop(.57,'#bcc7cc60');gradient.addColorStop(1,'#fafafaab')
    c.fillStyle=gradient;c.fillRect(0,0,1024,256)
  })
  for(const z of [-15.053,-22.558]){
    for(const s of [-1,1])panel(1.521,z+s*1.843,1.311,.162)
    slab(stone,1.72,.789,z,.772,.069,3.542,true)
    slab(stone,2.086,.98,z,.089,.351,3.542)
    for(const s of [-1,1])box(steel,2.061,1.569+s*.424,z,.054,.045,3.46)
    face(mirror,2.05,1.569,z,3.46,.839,-half)
    strip(2.054,2.224,z,1.45,true)
    for(let j=-2;j<=2;j++)slab(tile,1.727,.394,z+j*.856,.729,.788,.065)
    for(let j=0;j<4;j++){
      const p=z+(j-1.5)*.856
      place(new THREE.SphereGeometry(.201,24,12).scale(1,.4,1.282),porcelain,1.649,.763,p)
      place(new THREE.TorusGeometry(.197,.021,8,32).scale(1,1.29,1),porcelain,1.649,.853,p,half)
      place(new THREE.CircleGeometry(.193,24).scale(1,1.258,1),'#ecd9ba',1.649,.838,p,-half)
      tube(steel,1.625,.846,p,.031,.019)
      tube(steel,1.926,.903,p,.032,.192)
      tube(steel,1.856,.987,p,.023,.17,0,half)
      tube(steel,1.779,.965,p,.021,.048)
      box('#d6dce1',1.927,1.023,p,.092,.015,.042)
    }
    shadow(1.629,z,1.654,4.969,.018)
  }
  for(let j=0;j<3;j++){
    const z=-18.799+(j-1)*1.034
    box(white,2.006,.788,z,.162,.67,.413,.078)
    box(white,1.897,.534,z,.422,.192,.42,.085)
    tube(steel,2.053,1.308,z,.019,.42)
    tube(steel,1.986,1.489,z,.034,.211,0,half)
    block(1.922,z,.512,.41)
    if(j<2)slab(stone,1.773,.892,z-.517,.749,1.569,.061,true)
  }

  for(const [mat,pieces] of batches) {
    scene.add(new THREE.Mesh(mergeGeometries(pieces),mat))
    for(const p of pieces)p.dispose()
  }
  batches.clear()
  function canMove(x:number,z:number) {
    const r=.184
    return !obstacles.some(([x0,z0,x1,z1])=>x>x0-r&&x<x1+r&&z>z0-r&&z<z1+r)
  }
  function update(dt:number,_x:number,_z:number) {
    for(const rotor of fans)rotor.rotation.y+=dt*4.86
  }
  const spawn:[number,number]=[0,2.23]
  const exit:[number,number]=[0,3.67]
  return {scene,spawn,exit,yaw:0,canMove,update}
}
