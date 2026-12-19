import { curtainMaterial, cushion, hangCurtain } from './roomTextiles.ts'
import * as T from 'three'
import { Parts, paint } from './geometry.ts'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

type Canvas = CanvasRenderingContext2D
type Rect = [number, number, number, number]

/** N Block. The ground floor, residential landing and dining hall are connected
 * as an edited walk, following the cuts in the hostel tour. See docs/nelson.md. */
export function createNelson() {
  const scene = new T.Scene(), p = new Parts()
  const box = p.box.bind(p), ball = p.ball.bind(p), cyl = p.cyl.bind(p)
  const pi = Math.PI, half = pi / 2, white = '#fffef7', steel = '#69717a'
  const silver = '#bfc5c9', dark = '#323338', grey = '#8d8d8b', red = '#ba3431'
  const blue = '#203d64', ash = '#d4d2c7', wood = '#dfc9a0', ivory = '#f2efdc'
  const fans: T.Group[] = [], blocks: Rect[] = []
  const obstacle = (x:number,z:number,w:number,d:number) => blocks.push([x-w/2,z-d/2,x+w/2,z+d/2])
  scene.background = new T.Color(0xe1f1ff)
  const fill = new T.DirectionalLight(0xfff8e8, .88)
  fill.position.set(-3,6,-4)
  scene.add(fill,new T.HemisphereLight(0xfffdf8,0xeee4d7,1.96))
  for (const [x,y,z,s] of [[0,4,10,29],[-1,2.25,1,11],[5.7,2.268,-10,5.2],[0,2.8,-7,8],[0,2.8,-14,7],
    [-5,2.3,-10,11],[-1,2.45,-18,4],[-.3,2.42,-21,5],[-.55,1.55,-23.65,6]]) {
    const light = new T.PointLight(z===-23.65 ? 0xd2edff : 0xfff8ee,s,8,2)
    light.position.set(x,y,z)
    scene.add(light)
  }

  // Bake grain, wear and light falloff into small, reusable textures.
  let seed = 4618
  const random = () => (seed = (Math.imul(1664525, seed)+1013904223)>>>0) / 4294967296
  const grain = (c:Canvas,w:number,h:number,n:number) => {
    const data = c.getImageData(0,0,w,h)
    for(let i=0;i<data.data.length;i+=4) {
      const a = (random()-.5)*n
      for(let k=i;k<i+3;k++) data.data[k]+=a
    }
    c.putImageData(data,0,0)
  }
  function shade(c:Canvas,x:number,y:number,w:number,h:number,strength=.36) {
    c.save()
    c.translate(x,y); c.scale(w,h)
    const g=c.createRadialGradient(0,0,0,0,0,1)
    g.addColorStop(0,'rgba(25,22,20,'+strength+')')
    g.addColorStop(1,'rgba(25,22,20,0)')
    c.fillStyle=g; c.fillRect(-1,-1,2,2)
    c.restore()
  }
  function tiles(c:Canvas,w:number,h:number,t:number,color:string) {
    c.fillStyle=color; c.fillRect(0,0,w,h)
    for(let y=0;y<h;y+=t) for(let x=0;x<w;x+=t) {
      c.fillStyle='rgba(40,37,32,'+random()*.045+')'
      c.fillRect(x,y,t,t)
      c.strokeStyle='#443b3338';c.strokeRect(x,y,t,t)
      c.strokeStyle='#ffffff55';c.strokeRect(x+1,y+1,t-2,t-2)
    }
  }
  const birch = paint(256,512,c=>{
    c.fillStyle='#edd7ad';c.fillRect(0,0,256,512)
    for(let i=0;i<1600;i++) {
      c.strokeStyle=random()>.4?'#8765350f':'#ffffed25'
      c.lineWidth=random()*3
      const x=random()*256, y=random()*600-100
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+5,y+120,x+1,y+200);c.stroke()
    }
    grain(c,256,512,11)
  })
  const granite = paint(512,256,c=>{
    c.fillStyle='#373436';c.fillRect(0,0,512,256)
    for(let i=0;i<16000;i++) {
      c.fillStyle=random()>.37?'#100b055e':'#f7ead333'
      c.fillRect(random()*512,random()*256,random()*3,random()*2)
    }
    grain(c,512,256,26)
  })
  const metal = paint(256,512,c=>{
    const g=c.createLinearGradient(0,10,256,45)
    for(const [i,col] of ['#807e79','#c9c6bd','#e2dfd6','#bbb8af','#a8a59f','#cfcbc3','#999892'].entries())g.addColorStop(i/6,col)
    c.fillStyle=g;c.fillRect(0,0,256,512)
    for(let i=0;i<512;i++){
      c.fillStyle='rgba(35,34,30,'+random()*.055+')';c.fillRect(0,i,256,1)
    }
    grain(c,256,512,10)
  })
  const frost = paint(256,256,c=>{
    const g=c.createLinearGradient(0,0,0,256)
    g.addColorStop(0,'#effbff');g.addColorStop(.46,'#fffefb');g.addColorStop(1,'#b4c1b1')
    c.fillStyle=g;c.fillRect(0,0,256,256)
    for(let i=0;i<100;i++)shade(c,random()*256,180+random()*100,45,15,.018)
    grain(c,256,256,24)
  })
  const panel = (map:T.Texture,x:number,y:number,z:number,w:number,h:number,r=0) => p.panel(map,x,y,z,w,h,r)
  const batches = new Map<T.Material,T.BufferGeometry[]>()
  const lit=new T.MeshBasicMaterial({color:0xfffef9})
  const glow=new T.MeshBasicMaterial({map:frost})
  const mats = new Map<T.Texture,T.Material>()
  function slab(tex:T.Texture|T.Material,x:number,y:number,z:number,w:number,h:number,d:number,ry=0,round=0) {
    if(tex instanceof T.Texture&&!mats.has(tex))mats.set(tex,new T.MeshLambertMaterial({map:tex}))
    const mat=tex instanceof T.Texture ? mats.get(tex)! : tex
    const g = round ? new RoundedBoxGeometry(w,h,d,2,round) : new T.BoxGeometry(w,h,d).toNonIndexed()
    g.rotateY(ry).translate(x,y,z)
    if(!batches.has(mat))batches.set(mat,[])
    batches.get(mat)!.push(g)
  }
  const label=(text:string,x:number,y:number,z:number,w:number,h:number,r=0,bg=blue,fg=white)=>{
    const tex=paint(512,128,c=>{
      c.fillStyle=bg;c.fillRect(0,0,512,128)
      c.strokeStyle=fg;c.lineWidth=2;c.strokeRect(5,5,502,118)
      c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle'
      c.font='bold 74px Arial'; c.fillText(text,256,70,470)
    })
    panel(tex,x,y,z,w,h,r)
  }
  const tube = (x:number,h:number,z:number,w=1.22) => {
    box(ash,x,h-.025,z,w+.07,.05,.105)
    slab(lit,x,h-.06,z,w,.04,.047)
  }
  function fan(x:number,y:number,z:number,color=white) {
    cyl(white,x,y-.13,z,.016,.26);cyl(ivory,x,y-.025,z,.087,.05)
    cyl(color,x,y-.28,z,.136,.082);cyl('#9c8f6c',x,y-.3,z,.14,.013)
    ball(color,x,y-.324,z,.11,.041,.11)
    const blades=new Parts()
    for(let i=0;i<3;i++) {
      const a=i*2*pi/3
      blades.box(color,.345*Math.cos(a),0,-.345*Math.sin(a),.48,.012,.115,a,0,.1)
    }
    const group=blades.finish(false)
    group.position.set(x,y-.277,z);scene.add(group); fans.push(group)
  }
  function chair(x:number,z:number,r:number,color=ivory) {
    const part=(c:string,u:number,y:number,v:number,w:number,h:number,d:number,tilt=0)=>{
      box(c,x+u*Math.cos(r)+v*Math.sin(r),y,z+v*Math.cos(r)-u*Math.sin(r),w,h,d,r,0,tilt)
    }
    for(const a of [-1,1]) for(const b of [-1,1])part(color,a*.18,.215,b*.188,.032,.46,.038,-b*.1)
    part(color,0,.449,0,.44,.05,.439)
    part(color,0,.658,.231,.43,.46,.039,.105)
    part(color,0,.459,.073,.448,.039,.276)
    obstacle(x,z,.42,.44)
  }
  function table(x:number,z:number,w:number,d:number,study=false) {
    for(const a of [-1,1]) for(const b of [-1,1]) box(steel,x+a*(w/2-.034),.365,z+b*(d/2-.034),.031,.73,.031)
    for(const b of [-1,1])box(steel,x,.695,z+b*(d/2-.034),w-.04,.053,.035)
    slab(study?birch:metal,x,.748,z,w,.04,d)
    if(study){
      slab(birch,x,.647,z,w-.07,.15,d-.11)
      box(dark,x+w/2-.025,.67,z,.026,.016,.123)
      box(steel,x-w/2+.034,.2,z,.033,.033,d-.05)
    }
    obstacle(x,z,w,d)
  }
  // Broad polished tiles, dark inlays and local contact shading.
  function floor(x:number,z:number,w:number,d:number,color:string,decorate?:(c:Canvas,u:number,v:number)=>void) {
    const u=Math.round(w*100),v=Math.round(d*100)
    const tex=paint(u,v,c=>{
      tiles(c,u,v,60,color)
      decorate?.(c,u,v)
      for(const [x0,z0,x1,z1] of blocks){
        const a=u/2+100*((x0+x1)/2-x), b=v/2+100*((z0+z1)/2-z)
        shade(c,a,b,(x1-x0)*73+20,(z1-z0)*74+20,.5)
      }
      for(let i=0;i<20;i++){
        c.strokeStyle='rgba(56,39,25,'+(.028-i*.0014)+')';c.strokeRect(i,i,u-2*i,v-2*i)
      }
      grain(c,u,v,8)
    })
    panel(tex,x,0,z,w,d).rotation.x=-half
  }

  // Double-height entrance and glazed reception.
  box(white,0,6.05,9.5,11.6,.1,7.2)
  box(white,0,4.6,5.96,11.5,3,.2)
  box(white,0,1.55,13.13,11.6,3.1,.16)
  slab(glow,0,3,13.025,10.95,5.92,.04)
  for(let i=-4;i<=4;i++)box(dark,i*1.34,3,12.98,.055,6,.085)
  for(const h of [.06,2.48,3.47,5.95])box(dark,0,h,12.98,10.8,.074,.085)
  for(const s of [-1,1]) {
    box(steel,s*.135,1.22,12.91,.036,.79,.042)
    box('#d9dfc2',s*5.68,3,9.5,.16,6,7.16)
    box(ivory,s*5.65,1.58,9.5,.13,3.16,7.16)
    box('#979998',s*5.57,1.57,9.5,.046,.14,7)
    box(steel,s*5.57,.08,9.5,.044,.16,7)
    box(ivory,s*5.07,1.57,5.97,1.1,3.14,.18)
    for(const x of [1.82,4.07]) {
      box(white,s*x,1.58,6.75,.58,3.16,.67)
      box('#a4a395',s*x,1.56,6.75,.59,.148,.68)
      obstacle(s*x,6.75,.58,.67)
    }
    for(const x of [.83,2.85,4.72]){
      slab(metal,s*x,.476,6.77,.228,.952,1.4,0,.055)
      box(dark,s*x,.963,6.77,.218,.034,1.34)
      box('#425960',s*x,1.025,7.19,.16,.129,.212,0,0,.26)
      slab(lit,s*x,1.073,7.29,.102,.023,.023)
      obstacle(s*x,6.77,.25,1.4)
    }
  }
  box(white,0,3.194,6.41,11.2,.21,1.59)
  box('#899e9c',0,3.84,7.08,11.2,1.06,.044)
  box(dark,0,4.38,7.08,11.22,.066,.071)
  for(let i=-5;i<=5;i++)box(silver,i*1.08,3.84,7.09,.055,1.07,.074)
  label('N BLOCK',0,3.767,7.156,2.05,.498)
  for(let i=-2;i<=2;i++)tube(i*2,6,10,1.4)
  box(dark,5.545,1.824,9.34,.09,1.81,4.66)
  box('#565f61',5.493,1.824,9.34,.022,1.72,4.55)
  for(let i=-2;i<=2;i++)box(dark,5.46,1.824,9.34+i*1.14,.066,1.8,.046)
  slab(granite,5.409,.916,9.34,.36,.07,4.7)
  obstacle(5.44,9.34,.44,4.7)
  label('RECEPTION',5.53,2.93,9.34,1.25,.26,-half)
  chair(4.865,8.2,half,'#abbc58')
  cyl(steel,4.76,.04,9.05,.264,.05);cyl(silver,4.76,.702,9.05,.025,1.35)
  ball(silver,4.76,1.34,9.05,.073,.28,.28)
  for(let i=0;i<16;i++)box(steel,4.678,1.34,9.05,.011,.012,.58,0,0,pi*i/16)
  obstacle(4.76,9.05,.33,.49)
  for(let i=0;i<32;i++) box(grey,-5.52,.2+i*.076,9.84,.11,.045,2,0,.26)
  label('HOSTEL OFFICE',-5.43,2.99,9.84,1.47,.265,half)

  // Lift bank: brushed steel, narrow vision panels and separate call stations.
  box(white,0,3.22,1,9.2,.14,10.1)
  for(const s of [-1,1]) {
    box(ash,s*4.56,1.6,1,.12,3.2,10)
    box(grey,s*4.48,1.49,1,.05,.143,10)
    box(steel,s*4.48,.08,1,.05,.16,10)
    box(ash,s*3,1.6,-4,3,3.2,.146)
    box(grey,s*3,1.49,-3.91,3,.145,.05)
  }
  for(const z of [-2.72,-.24,2.24,4.72]) {
    slab(metal,4.435,1.55,z,.118,3.1,2.46)
    box(dark,4.344,1.174,z,.093,2.348,1.696)
    for(const s of [-1,1]){
      slab(metal,4.297,1.123,z+s*.347,.027,2.246,.684)
      box(steel,4.269,1.488,z+s*.26,.038,.554,.221)
      slab(glow,4.246,1.488,z+s*.26,.018,.49,.163)
      for(let i=-2;i<=2;i++)box(steel,4.23,1.488+i*.093,z+s*.26,.02,.016,.184)
    }
    box(dark,4.349,1.23,z-1.013,.07,.379,.117)
    for(const y of [1.177,1.282])ball(silver,4.302,y,z-1.013,.016,.03,.03)
    label('▲  02',4.365,2.52,z,.458,.149,-half,dark,'#ffb448')
    obstacle(4.36,z,.31,2.48)
  }
  const rules=paint(320,320,c=>{
    c.fillStyle='white';c.fillRect(0,0,320,320)
    for(const [i,s] of ['♨','♫','⚽','⚑'].entries()){
      const x=80+(i%2)*160,y=80+Math.floor(i/2)*160
      c.fillStyle='#252525';c.font='74px sans-serif';c.textAlign='center';c.fillText(s,x,y+23)
      c.strokeStyle='#bd2620';c.lineWidth=11;c.beginPath();c.arc(x,y,57,0,2*pi);c.moveTo(x-40,y-40);c.lineTo(x+40,y+40);c.stroke()
    }
  })
  panel(rules,4.362,2.027,3.53,.608,.608,-half)
  for(const z of [-1.5,3.5]){
    slab(birch,2.45,3.125,z,3.7,.065,3.87)
    for(let i=0;i<32;i++)box('#704d36',2.45,3.075,z-1.86+i*.12,3.68,.056,.115)
    box(white,2.48,3.019,z,.935,.093,.935)
    box(steel,2.48,2.967,z,.789,.025,.789)
    box(white,2.48,2.944,z,.59,.025,.59)
    for(let i=0;i<19;i++)box(ash,2.48,2.925,z-.265+i*.029,.575,.023,.015)
  }
  for(let i=-3;i<=5;i+=2) for(const x of [-3.23,-.81,.293])slab(lit,x,3.128,i,.17,.047,.175)
  table(2.48,4.51,1.5,.736,true)
  chair(2.5,3.847,pi,'#a8402c'); chair(1.426,4.5,-half,'#cfad65')
  box(red,-3.27,1.519,-3.845,1.11,1.53,.212)
  box('#6c3733',-3.27,1.498,-3.728,.926,1.287,.036)
  for(const x of [-3.5,-3.04]){cyl(red,x,1.31,-3.633,.114,.67);ball(red,x,1.63,-3.633,.11,.11,.11);box(dark,x,1.755,-3.633,.162,.057,.04)}
  label('FIRE',-3.27,2.005,-3.693,.453,.157,0,red)
  obstacle(-3.27,-3.798,1.12,.55)
  chair(-2.08,-3.58,pi)
  for(let i=-3;i<6;i+=2){
    slab(glow,-4.477,1.8,i,.066,1.88,1.72)
    for(let j=-3;j<=3;j++)box(steel,-4.423,1.8,i+j*.255,.033,1.86,.021)
    for(let j=-3;j<=3;j++)box(steel,-4.422,1.8+j*.291,i,.033,.021,1.7)
  }

  // Second-floor corridor and a through opening into the dining space.
  function door(s:number,z:number,name:string,fire=false) {
    const x=s*1.456, leaf=fire?blue:'#96958f'
    box(steel,x,.01,z,.201,.02,1.15)
    box('#5e6265',x,1.136,z,.086,2.272,1.18)
    box(leaf,x-s*.055,1.098,z,.041,2.196,1.052)
    if(fire) {
      box(silver,x-s*.126,.957,z,.148,.066,.833)
      box(white,x-s*.079,1.639,z,.024,.556,.212)
      label('FIRE EXIT',x-s*.084,1.253,z,.594,.154,-s*half,'#216955')
    } else {
      box(silver,x-s*.134,1.08,z+.405,.034,.326,.032)
      for(const y of [.946,1.224])box(steel,x-s*.108,y,z+.405,.085,.031,.032)
      ball(dark,x-s*.089,.85,z+.405,.026,.035,.035)
      ball('#5a5550',x-s*.085,1.531,z,.014,.017,.017)
    }
    label(name,x-s*.077,2.401,z,name.length>6?1.047:.489,.15,-s*half)
  }
  box(white,0,3.153,-10.05,3.2,.128,12.21)
  for(const s of [-1,1]){
    const segment=(z:number,d:number,col:string)=>{
      box(col,1.565*s,1.545,z,.13,3.09,d)
      box('#dadad3',1.49*s,.697,z,.035,1.394,d)
      box('#9c9b97',1.488*s,1.439,z,.042,.094,d)
      box('#88857e',1.486*s,.07,z,.042,.14,d)
    }
    segment(-6.5,5,white)
    segment(-13.5,5,'#f9edcf')

  }
  for(let i=0;i<5;i++){
    const z=-5.346-i*2.302
    if(i!==2)door(1,z,['212 A','212','','NETWORK ROOM','209'][i])
    if(i!==2)door(-1,z,['STAIR','211','','208','207'][i],i===0)
    box(white,0,2.959,z,3,.25,.25)
    tube(0,2.828,z)
  }
  for(const [x,r] of [[-.984,.043],[-.806,.024],[1.062,.055],[1.23,.048]]){
    box(x<0?red:silver,x,2.789,-10,r*2,r*2,12.05)
    for(let z=-5;z>-16;z-=2) box(steel,x,2.793,z,r*2.15,r*2.15,.045)
  }
  const disc=paint(192,192,c=>{
    c.fillStyle=blue;c.beginPath();c.arc(96,96,95,0,2*pi);c.fill()
    c.fillStyle='white';c.font='bold 121px Arial';c.textAlign='center';c.fillText('2',96,139)
  })
  p.panel(disc,1.981,1.988,-3.91,.65,.65,0,true)
  label('↑   ROOMS',0,2.633,-4.31,1.14,.228)
  box(blue,0,2.633,-4.356,1.161,.239,.077)
  for(const x of [-.448,.448])cyl(steel,x,2.938,-4.34,.009,.429)
  box(red,-1.43,1.391,-6.342,.103,.142,.138)
  box(white,-1.4,1.549,-6.638,.158,.292,.124)
  box(white,-1.359,1.554,-6.62,.11,.219,.056)
  for(const x of [-1.192,-.698]){
    cyl('#228b97',x,.441,-4.559,.201,.734,1.065)
    cyl('#186878',x,.837,-4.559,.235,.056)
    ball('#39a3ab',x,.882,-4.559,.225,.08,.225)
    ball(dark,x,.091,-4.601,.102,.094,.118)
    obstacle(x,-4.559,.46,.46)
  }
  slab(metal,-1.16,.685,-11.534,.595,1.37,.737)
  box(steel,-.857,.956,-11.534,.04,.469,.681)
  for(let j=0;j<10;j++)box(steel,-.855,.137+j*.048,-11.534,.016,.013,.55)
  for(const s of [-1,1]){
    box(silver,-.787,1.111,-11.534+s*.172,.17,.038,.05)
    box(silver,-.722,1.073,-11.534+s*.172,.046,.085,.048)
  }
  obstacle(-1.145,-11.534,.681,.795)
  label('DRINKING WATER',-.847,1.289,-11.53,.636,.121,half)
  label('DINING HALL',-1.475,2.474,-10,1.184,.19,half)
  box(white,-1.581,2.742,-10,.172,.684,2.032)
  box(white,-5.07,3.25,-10,7.1,.16,9.8)
  for(const z of [-5.24,-14.76]){
    box(white,-5.07,1.6,z,7.1,3.2,.145)
    for(const x of [-3,-5.18,-7.36]){
      slab(glow,x,1.9,z+(z<-10?.09:-.09),1.887,1.71,.049)
      for(let i=-4;i<=4;i++)box(steel,x+i*.216,1.91,z+(z<-10?.13:-.13),.022,1.76,.028)
    }
  }
  box(white,-8.581,1.6,-10,.162,3.2,9.6)
  for(let i=0;i<2;i++) {
    const x=-3.25-i*2.186
    for(const z of [-7.52,-12.48]){
      table(x,z,.774,2.82)
      for(const s of [-1,1]) for(const a of [-1,0,1]) chair(x+s*.624,z+a*.81,s*half,a===1?ivory:'#9ba877')
      tube(x,3.12,z)
    }
    fan(x,3.148,-10)
    box(red,x+.866,2.942,-10,.059,.059,9.6)
  }
  slab(metal,-7.56,.449,-10,.768,.898,6.286)
  slab(granite,-7.56,.921,-10,.902,.074,6.391)
  for(let i=0;i<7;i++){
    slab(metal,-7.527,.991,-7.498-i*.822,.598,.074,.719)
    box(steel,-7.527,1.031,-7.498-i*.822,.506,.016,.623)
  }
  obstacle(-7.56,-10,.917,6.42)
  label('DINING HALL',-8.485,2.047,-10,1.66,.29,half)

  // Twin room with a recessed wash area on the left of the entry passage.
  const plaster='#f7f5ee'
  box(plaster,0,3.042,-20,5.35,.135,8.12)
  for(const s of [-1,1]) {
    box(plaster,s*1.62,1.5,-16,2.164,3,.164)
    box(steel,s*.541,1.139,-16,.067,2.278,.206)
    box(plaster,s*2.62,1.51,-20,.134,3.02,8.11)
    box(ash,s*2.535,.067,-20,.042,.134,8.11)
  }
  box(plaster,0,2.623,-16,1.132,.759,.164)
  label('206',0,2.451,-15.907,.574,.163)
  box(steel,0,2.225,-16,1.155,.086,.207)
  box('#959592',.496,1.089,-16.58,.051,2.178,1.001)
  box(steel,.448,2.043,-16.247,.074,.093,.331)
  box(silver,.446,2.148,-16.225,.063,.024,.41,0,0,-.316)
  box(silver,.406,1.032,-16.95,.026,.323,.026)
  for(const y of [.908,1.156])box(steel,.442,y,-16.95,.087,.024,.024)
  obstacle(.486,-16.58,.12,1.03)
  box(plaster,1.596,1.5,-17.515,.123,3,2.942)
  box(plaster,2.087,1.5,-18.96,1.018,3,.122)
  obstacle(2.071,-17.514,1.081,3.035)
  function outlets(x:number,y:number,z:number,s:number) {
    box(white,x,y,z,.023,.109,.277)
    for(let i=0;i<2;i++){
      const z0=z-.085+i*.09
      for(const a of [-1,1])ball(dark,x+s*.013,y-.012,z0+a*.013,.007,.006,.006)
      ball(dark,x+s*.013,y+.016,z0,.007,.008,.008)
    }
    box(ash,x+s*.014,y,z+.089,.016,.077,.035)
  }
  // The right wall carries a full-length mirror, controller and hook rail.
  box(steel,1.517,1.388,-17.789,.047,1.844,.727)
  const mirror=paint(256,512,c=>{
    const g=c.createLinearGradient(0,0,188,511)
    g.addColorStop(0,'#c0c7c6');g.addColorStop(.39,'#f4f2ea');g.addColorStop(1,'#a7acaa')
    c.fillStyle=g;c.fillRect(0,0,256,512)
    c.fillStyle='#ffffff42'; c.transform(1,0,-.38,1,0,0)
    c.fillRect(207,0,38,512);c.fillRect(256,0,11,512)
  })
  panel(mirror,1.491,1.388,-17.789,.688,1.799,-half)
  box(white,1.497,1.592,-18.461,.074,.154,.174)
  box(dark,1.452,1.61,-18.461,.022,.091,.117)
  for(const z of [-18.502,-18.464,-18.426])box(ash,1.455,1.542,z,.018,.018,.024)
  // Small white wall unit to the left of the air grille seen at 02:56.
  box(white,1.43,2.575,-19.121,.177,.236,.071)
  for(let j=0;j<5;j++)box(ash,1.43,2.498+j*.013,-19.158,.12,.004,.005)
  box('#49ad82',1.434,2.614,-19.158,.013,.012,.004)
  box(dark,1.502,1.914,-16.678,.054,.054,.622)
  for(let i=0;i<6;i++)box(dark,1.456,1.951,-16.422-i*.106,.033,.094,.024,0,-.366)
  outlets(1.518,1.238,-17.19,-1)
  box(plaster,.35,2.735,-18.102,2.399,.514,1.981)
  box(silver,.35,2.697,-19.109,2.033,.247,.056)
  box(steel,.35,2.697,-19.142,1.963,.204,.016)
  for(let i=0;i<9;i++)box(white,.35,2.618+i*.022,-19.161,1.949,.012,.024,0,0,-.285)
  tube(.372,2.47,-18.254,.75)
  const bathTiles=paint(512,512,c=>{tiles(c,512,512,102.4,'#edeade');grain(c,512,512,8)})
  const darkTiles=paint(512,512,c=>{tiles(c,512,512,102.4,'#696964');grain(c,512,512,13)})
  box(plaster,-1.719,1.5,-18.968,1.684,3,.143)
  box(plaster,-.887,1.5,-18.472,.122,3,1.037)
  box(plaster,-.887,1.5,-16.243,.122,3,.327)
  box(plaster,-.887,2.649,-17.154,.122,.702,1.686)
  box(plaster,-1.768,1.5,-17.384,1.52,3,.105)
  for(const z of [-18.968,-17.384])obstacle(-1.707,z,1.723,.138)
  obstacle(-.887,-18.48,.122,1.049)
  obstacle(-.887,-16.243,.122,.327)
  panel(darkTiles,-2.544,1.485,-17.48,2.831,2.97,half)
  panel(bathTiles,-1.71,1.485,-18.884,1.714,2.97)
  panel(bathTiles,-1.71,1.485,-16.093,1.714,2.97,pi)
  for(const z of [-16.87,-18.101])tube(-1.76,2.94,z,.779)
  // Toilet and hand spray.
  box(white,-2.386,.667,-16.769,.215,.547,.467)
  ball(white,-2.141,.265,-16.769,.355,.212,.22)
  ball(white,-2.163,.154,-16.769,.252,.147,.169)
  ball(ivory,-2.08,.46,-16.769,.296,.047,.213)
  ball(silver,-2.372,.95,-16.769,.048,.02,.047)
  box(silver,-2.472,.778,-17.182,.115,.381,.043)
  obstacle(-2.16,-16.769,.792,.451)
  box(silver,-2.327,2.18,-18.115,.416,.038,.038)
  cyl(silver,-2.136,2.145,-18.115,.098,.048)
  cyl(silver,-2.485,1.654,-18.115,.018,1.06)
  for(const s of [-1,1])ball(silver,-2.44,1.071,-18.115+s*.093,.059,.052,.052)
  slab(granite,-.523,.844,-18.462,.579,.061,.828)
  slab(birch,-.525,.436,-18.462,.524,.765,.804)
  ball(white,-.495,.887,-18.46,.234,.074,.302)
  ball('#d5d7d5',-.488,.919,-18.46,.178,.056,.237)
  cyl(silver,-.744,.984,-18.46,.022,.241)
  box(silver,-.671,1.096,-18.46,.181,.038,.039)
  box(steel,-.815,1.688,-18.462,.045,.979,.787)
  panel(mirror,-.787,1.688,-18.462,.744,.939,half)
  obstacle(-.523,-18.462,.59,.841)
  outlets(-.794,1.192,-18.139,1)

  // Frosted sliding sash, barred grille, full-width storage under granite.
  box(plaster,0,1.5,-24.073,5.26,3,.146)
  slab(glow,-.15,1.863,-23.975,3.847,1.676,.033)
  for(let i=-9;i<=9;i++)box(steel,-.15+i*.206,1.869,-23.927,.018,1.68,.022)
  for(let i=-4;i<=4;i++)box(steel,-.15,1.869+i*.202,-23.926,3.838,.018,.023)
  for(const s of [-1,1]){
    box(white,-.15,1.869+s*.848,-23.888,3.957,.092,.104)
    for(const dx of [1.937,.041])box(white,-.15+s*dx,1.866,-23.874,.073,1.703,.098)
  }
  box(steel,-.086,1.661,-23.788,.028,.142,.038)
  for(let i=0;i<8;i++) {
    const x=-2.1875+i*.625
    slab(birch,x,.439,-23.67,.619,.786,.614)
    box('#5b4e42',x+(i%2?-.256:.256),.636,-23.351,.022,.172,.025)
  }
  slab(granite,0,.867,-23.657,5.078,.068,.678)
  obstacle(0,-23.657,5.078,.681)
  box(steel,0,2.842,-23.66,4.964,.04,.038)
  const taupe=curtainMaterial('taupe')
  for(const s of [-1,1])hangCurtain(scene,taupe,1.606*s,2.842,-23.66,0,1.364,1.894,10)

  // The headboard wall has faint paint marks and two double sockets.
  const yellow=paint(960,600,c=>{
    const g=c.createLinearGradient(0,0,0,600)
    g.addColorStop(0,'#e2d5a1');g.addColorStop(.25,'#f7e9b5');g.addColorStop(1,'#dcc987')
    c.fillStyle=g;c.fillRect(0,0,960,600)
    for(let i=0;i<350;i++) {
      const x=random()*960,y=random()*600
      c.strokeStyle='rgba(91,74,52,'+random()*.19+')'
      c.beginPath();c.moveTo(x,y);c.lineTo(x+random()*11,y+random()*5);c.stroke()
    }
    for(let x=75;x<960;x+=370)shade(c,x,497,169,142,.25)
    grain(c,960,600,8)
  })
  panel(yellow,-2.549,1.528,-21.211,4.334,2.886,half)
  function bedding(isBlue:boolean) {
    return paint(768,384,c=>{
      c.fillStyle=isBlue?'#3e58a5':'#982f38';c.fillRect(0,0,768,384)
      for(let row=-1;row<5;row++) for(let col=0;col<9;col++){
        const x=col*(isBlue?218:131)+(row%2)*76+39,y=row*(isBlue?174:118)+36
        c.save();c.translate(x,y);c.rotate(random()*6)
        for(let i=0;i<6;i++){
          c.rotate(pi/3)
          c.beginPath();c.ellipse(0,isBlue?32:19,isBlue?21:11,isBlue?34:16,.256,0,2*pi)
          c.fillStyle=isBlue?'#e9cc84':'#ecb77233';c.fill()
          c.strokeStyle=isBlue?'#a48052':'#e7b675bb';c.lineWidth=2;c.stroke()
          for(let j=0;j<7;j++){
            c.beginPath();c.moveTo(0,2);c.lineTo(j*2-8,13+random()*8);c.stroke()
          }
          c.beginPath();c.ellipse(9,isBlue?77:39,5,10,.94,0,2*pi);c.fillStyle='#efd38d';c.fill()
        }
        c.restore()
      }
      for(let s=-1;s<=1;s+=2)for(let i=-512;i<1221;i+=41){
        c.beginPath();c.moveTo(i,0)
        for(let y=0;y<=389;y+=3)c.lineTo(i+s*y+3*Math.sin(y*.215),y)
        c.strokeStyle='#00000035';c.lineWidth=2;c.stroke()
        c.translate(1,0);c.strokeStyle='#fffbf249';c.lineWidth=1;c.stroke();c.translate(-1,0)
      }
      grain(c,768,384,22)
    })
  }
  for(const [i,z] of [-19.601,-21.549].entries()) {
    const x=-1.467
    for(const a of [-1,1])for(const b of [-1,1]){
      const h=a===-1?.998:.484
      box('#52515a',x+a*.976,h/2,z+b*.459,.05,h,.052)
      box(dark,x+a*.976,.034,z+b*.459,.059,.068,.063)
    }
    for(const s of [-1,1]) {
      box('#535462',x,.433,z+s*.455,1.995,.078,.057)
      box('#535462',x+s*.977,.433,z,.052,.078,.955)
    }
    slab(birch,x-.977,.715,z,.046,.491,.894)
    box('#484b56',x-.977,.978,z,.054,.051,.966)
    box('#57545a',x,.437,z,1.944,.049,.873)
    cushion(scene,bedding(!i),x,.547,z,1.898,.168,.912)
    if(!i){
      const cotton=paint(256,128,c=>{
        c.fillStyle='#eee9de';c.fillRect(0,0,256,128);grain(c,256,128,14)
      })
      cushion(scene,cotton,x-.642,.685,z,.414,.108,.703,-.119,true)
    }
    obstacle(x,z,2,.966)
    table(-2.146,z-.949,.672,.816,true)
    chair(-1.418,z-.949,half)
    outlets(-2.531,1.136,z-.949,1)
  }
  // Wall storage opposite the beds. Vertical inset pulls and a dark plinth.
  box('#80674e',2.244,1.08,-20.262,.54,2.16,2.298)
  for(let i=0;i<4;i++) {
    const z=-19.411-i*.571
    slab(birch,1.959,1.121,z,.057,2.06,.565)
    box('#4a3f35',1.926,1.11,z+(i%2?.236:-.236),.018,.192,.044)
    box('#998477',1.915,1.11,z+(i%2?.236:-.236),.013,.161,.018)
  }
  obstacle(2.238,-20.262,.651,2.302)
  for(const z of [-20.098,-22.122])fan(-.153,2.971,z)
  for(const x of [-1.627,1.321])tube(x,2.968,-21.065,1.183)
  cyl(white,.244,2.934,-19.152,.102,.087)
  cyl(ash,.244,2.901,-19.152,.077,.041)

  // Second room type, 03:37. Bare white bed platforms and darker fixtures.
  // Its opening faces the dining entrance to keep both side rooms easy to find.
  box(plaster,1.561,2.66,-10,.144,.86,1.21)
  for(const s of [-1,1]){
    box(plaster,1.561,1.535,-10+s*.77,.144,3.07,.466)
    box(steel,1.561,1.116,-10+s*.536,.205,2.232,.062)
    box(plaster,5.21,1.548,-10+s*2.242,7.258,3.1,.146)
    box(ash,5.21,.057,-10+s*2.156,7.258,.114,.047)
  }
  box(steel,1.561,2.212,-10,.205,.073,1.117)
  label('213',1.462,2.427,-10,.477,.145,-half)
  box(white,5.201,3.132,-10,7.23,.15,4.49)
  box(plaster,8.789,1.546,-10,.142,3.092,4.56)
  box('#ebe0aa',5.958,1.561,-12.142,5.452,3,.048)
  for(const x of [3.942,5.551,7.16]){
    for(const s of [-1,1]) {
      box(dark,x+s*.43,.421,-11.061,.046,.067,1.986)
      for(const a of [-1,1]) {
        const h=a<0?.927:.436
        box(dark,x+s*.43,h/2,-11.061+a*.968,.045,h,.045)
      }
    }
    box('#f4f4e8',x,.42,-11.06,.818,.046,1.94)
    box('#f3f1e6',x,.661,-12.027,.829,.47,.036)
    box(dark,x,.908,-12.027,.877,.037,.049)
    obstacle(x,-11.061,.898,1.986)
    table(x+.803,-11.734,.687,.672)
    box(white,x+.803,.671,-11.687,.623,.133,.593)
    box(white,x+.803,.765,-11.734,.698,.027,.682)
    ball(steel,x+.803,.675,-11.379,.017,.017,.014)
    chair(x+.803,-11.137,0,x<5?'#dbad53':x<6?ivory:'#be4928')
    box(white,x+.79,1.242,-12.104,.251,.09,.022)
    for(const d of [-.03,.03])cyl(ash,x+.79+d,1.242,-12.085,.013,.033)
  }
  // A pair of doors is open at 03:53. The divider separates a tall
  // hanging bay from a smaller drawer and shelf stack.
  for(let i=0;i<6;i++) {
    const x=3.805+i*.564
    const cream='#f2f0e7'
    if(i===2||i===3){
      const side=i===2?-1:1
      box('#bdbca9',x,1.204,-7.884,.564,2.371,.048)
      for(const t of [-1,1])box(cream,x+t*.272,1.204,-8.208,.02,2.371,.654)
      for(const y of i===2?[.087,2.34]:[.087,.432,.801,1.154,1.926,2.34]){
        box('#deddd0',x,y,-8.208,.532,.032,.65)
        box(cream,x,y,-8.532,.532,.032,.013)
      }
      if(i===2){
        p.add(new T.CylinderGeometry(.013,.013,.522,12),steel,x,2.159,-8.241,1,1,1,0,half)
      }else{
        box(cream,x,1.047,-8.481,.506,.179,.086)
        box(dark,x,1.029,-8.526,.151,.047,.017)
        box('#b7ac96',x,1.029,-8.536,.128,.031,.007)
        ball(steel,x,1.094,-8.53,.014,.014,.013)
      }
      const edge=x+side*.266
      box(cream,edge,1.204,-8.822,.031,2.371,.555)
      for(const y of [.281,1.16,2.105]){
        box(steel,edge-side*.031,y,-8.557,.051,.064,.043)
        box('#8b8278',edge-side*.022,y,-8.612,.021,.032,.087)
      }
      box(dark,edge+side*.018,1.09,-9.056,.015,.196,.039)
      obstacle(edge,-8.822,.044,.563)
    }else{
      box(cream,x,1.204,-8.208,.556,2.371,.727)
      const pull=x+(i%2?-.232:.232)
      box(dark,pull,1.09,-8.579,.041,.196,.029)
      box('#938e82',pull,1.09,-8.595,.026,.164,.007)
      ball(steel,pull,.942,-8.577,.013,.013,.009)
    }
  }
  obstacle(5.206,-8.204,3.372,.756)
  slab(glow,8.696,1.759,-10,.036,1.519,2.877)
  for(let i=-8;i<=8;i++)box(steel,8.667,1.769,-10+i*.18,.032,1.541,.023)
  for(let i=-4;i<=4;i++)box(steel,8.667,1.76+i*.19,-10,.032,.02,2.885)
  box(silver,8.539,2.67,-10,.04,.035,3.18)
  const navy=curtainMaterial('teal')
  for(const s of [-1,1])hangCurtain(scene,navy,8.539,2.67,-10+s*.903,-half,1.235,1.783,9)
  box(white,5.111,2.597,-8.016,1.044,.353,.348)
  box(steel,5.111,2.479,-8.201,.973,.084,.031)
  for(let i=0;i<4;i++)box(ash,5.111,2.448+i*.022,-8.223,.976,.011,.026)
  for(const x of [4.216,6.818]) {
    fan(x,3.038,-10.072,dark)
    tube(x,3.042,-11.624,1.079)
  }
  box(plaster,2.475,1.5,-8.637,1.73,3,1.575)
  box('#a9a9a6',2.524,1.108,-9.461,.807,2.216,.064)
  box(silver,2.237,1.03,-9.517,.034,.291,.036)
  obstacle(2.475,-8.644,1.747,1.673)
  box(plaster,2.522,1.5,-11.453,1.741,3,1.452)
  box(silver,2.55,1.342,-10.701,.806,1.731,.066)
  panel(mirror,2.55,1.342,-10.664,.766,1.695)
  obstacle(2.522,-11.423,1.741,1.551)
  floor(5.1,-10,7.2,4.4,'#f9f5ee')

  // Floors are added after collision rectangles to bake object contact shadows.
  floor(0,9.5,11.2,7,'#d2d0c5',(c,w,h)=>{
    c.fillStyle='#535351'
    for(let x=130;x<w;x+=214)c.fillRect(x,18,9,h-72)
  })
  floor(0,1,9,10,'#c7c4ba',(c,w,h)=>{
    c.fillStyle='#fffcedb8';c.fillRect(79,0,399,h)
    c.fillStyle='#d4d1c887';c.fillRect(127,0,294,h)
    c.fillStyle='#4a4a48'
    for(let z=38;z<h;z+=246)c.fillRect(587,z,8,143)
    c.fillRect(0,0,w,7)
  })
  floor(0,-10,3,12,'#f4f1e7',(c,w,h)=>{
    c.fillStyle='#dad9d2ac';c.fillRect(47,0,w-94,h)
    c.fillStyle='#e3ca7e65';c.fillRect(0,0,w,h*.38)
    c.fillStyle='#63625f';c.fillRect(0,h*.38,w,6)
  })
  floor(-5,-10,7,9.6,'#eeeae1')
  floor(0,-20,5.2,8,'#faf6ec')
  const spawn:[number,number]=[0,11.36],exit:[number,number]=[0,12.86]
  function canMove(x:number,z:number) {
    const radius=.176, ax=Math.abs(x)
    if(z>12.99||z< -23.81)return false
    if(z>6-radius && ax>5.37)return false
    if(z> -4-radius && z<6+radius && ax>4.271)return false
    if(z> -16-radius && z< -4+radius) {
      if(x>1.292){
        if(x>8.42||z> -8.069||z< -11.921||x<1.861&&Math.abs(z+10)>.309)return false
      } else if(z> -9-radius||z< -11+radius) {
        if(ax>1.292&&!(x< -1.826&&x> -8.23&&z< -5.58&&z> -14.42))return false
      } else if(x< -8.23)return false
    }
    if(z< -16.0+radius && ax>2.33)return false
    if(Math.abs(z+16)<radius+.087 && ax>.511-radius)return false
    return !blocks.some(([x0,z0,x1,z1])=>x>x0-radius&&x<x1+radius&&z>z0-radius&&z<z1+radius)
  }
  function update(dt:number,_x:number,_z:number) {
    for(const f of fans)f.rotation.y+=dt*4.31
  }
  scene.add(p.finish(false))
  for(const [mat,geos] of batches) {
    scene.add(new T.Mesh(mergeGeometries(geos),mat))
    for(const g of geos)g.dispose()
  }
  batches.clear()
  return {scene,spawn,exit,yaw:0,canMove,update}
}
