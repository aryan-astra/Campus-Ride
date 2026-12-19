import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { paint } from './geometry.ts'
import { solid } from './motion.ts'

const pi = Math.PI
const amber = '#f5af16', sun = '#ffca39', red = '#ad2b28', ivory = '#f4ede0'
const rubber = '#171d22', grey = '#434b53', steel = '#aab5b9', glaze = '#294050'
const navy = '#173968', blue = '#28638c', white = '#ffffff'
type Position = [number, number, number]
type Rect = [number, number, number, number]

// Use a common atlas so painted panels, windows and solid trim can share a mesh.
const school: Rect = [8,8,1008,104], front: Rect = [8,122,640,96], cab: Rect = [668,122,348,96]
const stop: Rect = [8,230,1008,110], plate: Rect = [8,352,296,78], logo: Rect = [320,352,256,78]
const pane: Rect = [8,444,496,412], wind: Rect = [520,444,496,412], contact: Rect = [8,868,496,148]
function streetAtlas() {
  return paint(1024,1024,c=>{
    c.fillStyle=white
    c.fillRect(0,0,1024,1024)
    function sign(rect:Rect, bg:string, color:string, text:string, font:number) {
      const [x,y,w,h]=rect
      c.fillStyle=bg
      c.fillRect(x-3,y-3,w+6,h+6)
      c.fillStyle=color
      c.font='900 '+font+'px Arial, sans-serif'
      c.textAlign='center'
      c.textBaseline='middle'
      c.fillText(text,x+w/2,y+h*.54,w*.95)
    }
    sign(school,amber,'#7d1e1c','S R M   U N I V E R S I T Y',96)
    sign(front,rubber,sun,'SRM UNIVERSITY',74)
    sign(cab,sun,rubber,'AUTO',86)
    sign(stop,navy,ivory,'SRM    •    CAMPUS SHUTTLE',78)
    sign(plate,sun,rubber,'TN 19  8246',54)
    sign(logo,red,ivory,'SRM',72)
    for(const [x,y,w,h] of [pane,wind]) {
      const g=c.createLinearGradient(x,y,x,y+h)
      g.addColorStop(0,'#253244')
      g.addColorStop(.44,'#526a79')
      g.addColorStop(.52,'#344658')
      g.addColorStop(1,'#1b2732')
      c.fillStyle=g
      c.fillRect(x,y,w,h)
      c.fillStyle='#192633'
      for(let k=0;k<2;k++){
        c.beginPath()
        c.roundRect(x+20+k*254,y+255,186,153,32)
        c.fill()
      }
      c.fillStyle='rgba(210,235,249,.08)'
      c.beginPath()
      c.moveTo(x+321,y);c.lineTo(x+415,y);c.lineTo(x+212,y+h);c.lineTo(x+118,y+h)
      c.fill()
      if(x===pane[0]){
        for(const dh of [81,289,342]) {
          c.fillStyle='#111923';c.fillRect(x,y+dh,w,10)
          c.fillStyle='#90a1a7';c.fillRect(x,y+dh,w,3)
        }
        c.fillStyle='#171b22'
        c.fillRect(x+w*.5,y,11,288)
      }
    }
    const [x,y,w,h]=contact
    c.translate(x+w/2,y+h/2)
    c.scale(w/2,h/2)
    const g=c.createRadialGradient(0,0,0,0,0,1)
    g.addColorStop(0,'#241f1c');g.addColorStop(.55,'#3f3b36');g.addColorStop(1,'#797771')
    c.fillStyle=g;c.fillRect(-1,-1,2,2)
  })
}

const cube = new T.BoxGeometry()
const plane = new T.PlaneGeometry()
const disk = new T.CylinderGeometry(1,1,1,12).rotateZ(pi/2)
const wheelArch = new T.CylinderGeometry(1,1,1,10,1,false,0,pi).rotateZ(pi/2)
const moulding = new RoundedBoxGeometry(1,1,1,1,.114)
const bikeTyre = new T.TorusGeometry(.318,.025,4,16).rotateY(pi/2)
const rounded = new T.SphereGeometry(1,10,6)
const yAxis = new T.Vector3(0,1,0)

// Build the four reusable models in local coordinates. Copies share indexed
// geometry, while each parking bay can be culled independently.
class Model {
  pieces:T.BufferGeometry[]=[]
  add(source:T.BufferGeometry, color:string, at:Position, size:Position, rotation?:Position|T.Quaternion, decal?:Rect) {
    const g=source.clone().scale(...size)
    if(!g.index) g.setIndex(Array.from({length:g.getAttribute('position').count},(_,i)=>i))
    if(rotation) g.applyQuaternion(rotation instanceof T.Quaternion ? rotation :
      new T.Quaternion().setFromEuler(new T.Euler(...rotation,'YXZ')))
    g.translate(...at)
    const uv=g.getAttribute('uv'), c=new T.Color(color), colors=new Float32Array(3*uv.count)
    for(let i=0;i<uv.count;i++) {
      if(decal) {
        uv.setXY(i,(decal[0]+uv.getX(i)*decal[2])/1024,1-(decal[1]+(1-uv.getY(i))*decal[3])/1024)
      } else uv.setXY(i,.85,.088)
      c.toArray(colors,3*i)
    }
    g.setAttribute('color',new T.BufferAttribute(colors,3))
    this.pieces.push(g)
  }
  box(c:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,rz=0) {
    this.add(cube,c,[x,y,z],[w,h,d],rx||rz?[rx,0,rz]:undefined)
  }
  label(rect:Rect,x:number,y:number,z:number,w:number,h:number,yaw=0,tilt=0) {
    this.add(plane,white,[x,y,z],[w,h,1],[tilt,yaw,0],rect)
  }
  rod(c:string,a:Position,b:Position,r:number) {
    const v=new T.Vector3(...b).sub(new T.Vector3(...a))
    const mid:Position=[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2]
    this.add(cube,c,mid,[r,v.length(),r],new T.Quaternion().setFromUnitVectors(yAxis,v.normalize()))
  }
  pad(w:number,d:number) {
    this.box('#797771',0,-.041,0,w,.106,d)
    for(const s of [-1,1]) this.box('#e1dac3',s*(w/2-.11),.014,0,.05,.003,d-.3)
    this.label(contact,0,.018,0,d*.99,w*.98,pi/2,-pi/2)
  }
  wheel(x:number,z:number,r:number) {
    const s=Math.sign(x)
    this.add(disk,rubber,[x,r+.014,z],[r*.6,r,r])
    for(const [ratio,col,offset] of [[.66,grey,.31],[.53,steel,.34],[.22,grey,.38]] as const) {
      this.add(disk,col,[x+s*r*offset,r+.014,z],[r*.05,r*ratio,r*ratio])
    }
  }
  bake() {
    const geometry=mergeGeometries(this.pieces)
    for(const g of this.pieces) g.dispose()
    return geometry
  }
}

function campusBus() {
  const m=new Model()
  m.pad(3.75,11.8)
  m.box(grey,0,.43,0,1.87,.34,9.76)
  m.box(amber,0,1.16,0,2.42,.6,10.08)
  m.box(rubber,0,1.995,0,2.403,1.09,10.06)
  m.add(moulding,amber,[0,2.678,0],[2.43,.286,10.12])
  m.box(amber,0,2.676,0,2.379,.252,10.07)
  m.box(sun,0,2.865,0,2.26,.104,9.98)
  for(const z of [-2.55,.05,2.69]) {
    m.box(amber,0,2.943,z,1.19,.075,.89)
    m.box('#b87a19',0,2.985,z,1.12,.017,.81)
  }
  for(const s of [-1,1]){
    for(const [z,d] of [[-4.315,1.44],[.09,4.98],[4.4,1.26]]) {
      m.box(amber,s*1.1,.63,z,.232,.5,d)
      m.box(grey,s*1.1,.39,z,.239,.075,d)
    }
    for(const z of [-3,3.18]){
      m.add(wheelArch,rubber,[s*1.054,.461,z],[.25,.575,.575])
      m.wheel(s*1.099,z,.458)
      for(let k=0;k<6;k++){
        const a=k*pi/3
        m.box(grey,s*1.261,.472+.165*Math.sin(a),z+.165*Math.cos(a),.022,.052,.052)
      }
    }
    for(const [color,y,h] of [[red,.928,.089],[ivory,1.001,.038],[red,1.422,.051],[ivory,2.591,.049]] as const) {
      m.box(color,s*1.216,y,0,.017,h,10.02)
    }
    for(let i=0;i<8;i++){
      const z=-4.34+i*1.24
      m.label(pane,1.208*s,2.001,z,1.157,.966,s*pi/2)
      m.box(amber,s*1.207,1.997,z+.62,.042,1.077,.043)
    }
    m.label(school,s*1.221,1.206,.31,5.7,.344,s*pi/2)
    m.box(amber,s*1.183,1.98,-4.995,.073,1.14,.129)
    m.box(amber,s*1.183,1.98,4.987,.073,1.14,.134)
    m.rod(rubber,[s*1.14,2.507,-4.919],[s*1.473,2.456,-5.186],.04)
    m.box(rubber,s*1.478,2.275,-5.164,.182,.405,.125)
    m.box(steel,s*1.478,2.275,-5.097,.145,.35,.022)
    m.box(grey,0,.451,s*5.019,2.403,.215,.119)
    m.box(amber,0,.782,s*4.941,2.39,.416,.176)
    m.label(plate,0,.759,s*5.047,.551,.146,s<0?pi:0)
    for(let j=0;j<3;j++){
      m.box(j===0?sun:'#d53424',s*.994,.78+j*.169,5.06,.248,.122,.053)
    }
    m.box(rubber,s*.935,.875,-5.05,.414,.222,.035)
    m.box(ivory,s*.913,.883,-5.078,.302,.128,.038)
    m.box('#ff7c13',s*1.108,.884,-5.079,.072,.129,.04)
    m.rod(rubber,[s*.26,1.504,-5.072],[s*.886,1.958,-5.069],.025)
    m.box(ivory,s*.963,2.703,-5.073,.17,.103,.055)
    m.box(red,s*.963,2.703,5.073,.17,.103,.055)
  }
  m.box(rubber,-1.236,1.495,-4.327,.039,2.081,1.046)
  for(const z of [-4.56,-4.089]){
    m.box(glaze,-1.262,1.516,z,.021,1.83,.398)
    m.box(steel,-1.277,1.06,z,.014,.032,.395)
  }
  m.label(wind,0,2.01,-5.038,2.238,.949,pi)
  m.box(rubber,0,1.999,-5.059,.04,1,.036)
  m.label(front,0,2.686,-5.07,1.61,.229,pi)
  m.label(pane,0,2.012,5.041,2.196,.929)
  m.label(logo,0,1.214,5.06,.751,.23)
  for(let i=0;i<4;i++) m.box(grey,0,.981+i*.073,-5.06,1.29,.04,.016)
  m.label(logo,0,1.297,-5.076,.44,.135,pi)
  return m.bake()
}

function autoRickshaw() {
  const m=new Model()
  m.pad(2.28,3.69)
  m.box(amber,0,.392,.197,1.279,.193,2.22)
  m.box(grey,0,.511,.155,1.243,.092,2.048)
  m.box(amber,0,.667,.938,1.311,.453,.676)
  m.box(rubber,0,1.206,1.227,1.32,.738,.109)
  m.label(wind,0,1.296,1.29,.813,.324)
  m.box(amber,0,.747,-.863,1.026,.524,.331)
  m.add(rounded,amber,[0,.702,-1.018],[.542,.25,.234])
  m.add(rounded,sun,[0,.476,-1.149],[.152,.112,.323])
  m.box(rubber,0,1.271,-.869,1.079,.539,.064,.193)
  m.label(wind,0,1.262,-.909,.976,.461,pi,-.193)
  m.rod(rubber,[-.071,1.048,-.982],[.338,1.313,-.927],.018)
  m.add(moulding,rubber,[0,1.562,.236],[1.341,.131,2.208])
  m.add(rounded,'#29292b',[0,1.596,.236],[.676,.156,1.099])
  m.box(rubber,0,1.698,-.767,.424,.149,.095)
  m.label(cab,0,1.699,-.822,.386,.108,pi)
  m.box('#572c23',0,.738,.653,1.16,.116,.489)
  m.box('#723d33',0,.947,.858,1.172,.422,.121,-.132)
  m.box(rubber,0,.693,-.207,.565,.135,.412)
  m.box(rubber,0,.887,-.029,.565,.38,.082,-.134)
  m.box(grey,0,.914,-.629,.726,.04,.045)
  m.rod(grey,[0,.932,-.638],[0,.603,-.751],.075)
  m.add(disk,rubber,[0,.253,-1.128],[.153,.241,.241])
  for(const s of [-1,1]) {
    m.add(disk,steel,[s*.081,.253,-1.128],[.018,.139,.139])
    m.wheel(s*.613,.86,.246)
    m.rod(amber,[s*.094,.246,-1.128],[s*.094,.654,-.932],.043)
    m.rod(rubber,[s*.537,1.487,-.761],[s*.574,.502,-.897],.048)
    m.rod(rubber,[s*.624,1.544,.232],[s*.624,.435,.179],.051)
    m.rod(steel,[s*.543,.841,-.867],[s*.756,1.115,-.99],.02)
    m.add(rounded,rubber,[s*.756,1.127,-.996],[.083,.108,.041])
    m.box(amber,s*.539,.747,-.815,.111,.512,.337)
    m.box(rubber,s*.541,1.006,-.837,.118,.04,.311)
    m.box(amber,s*.606,.689,.148,.135,.464,.244)
    m.box(amber,s*.617,.64,.831,.112,.191,.934)
    m.box(red,s*.678,.681,.86,.016,.054,.839)
    m.box(steel,s*.598,.338,-.036,.204,.051,1.388)
    m.box(rubber,s*.637,1.193,1.055,.073,.737,.446)
    m.box(rubber,s*.546,.726,-1.013,.138,.215,.115)
    m.box(ivory,s*.546,.731,-1.074,.104,.141,.031)
    m.box(red,s*.519,.641,1.287,.142,.181,.052)
  }
  m.label(plate,0,.647,1.305,.394,.103)
  m.box(rubber,0,.955,-1.099,.37,.104,.143)
  m.label(plate,0,.955,-1.175,.35,.094,pi)
  m.add(rounded,rubber,[0,.754,-1.243],[.114,.115,.044])
  m.add(rounded,ivory,[0,.754,-1.261],[.097,.098,.042])
  for(let i=0;i<3;i++)m.box(grey,0,.402+i*.049,1.31,.56,.022,.023)
  return m.bake()
}

function cycleRack() {
  const m=new Model()
  m.pad(4.87,2.58)
  m.box(steel,0,.124,-.641,4.41,.081,.075)
  const colors=['#ca4530','#2e779b','#eda938','#25675b','#b74460']
  for(const [i,col] of colors.entries()) {
    const x=(i-2)*.855
    const handle=.941+(i%3)*.038, seat=.908+((i*7)%3)*.044
    for(const s of [-1,1]) {
      const z=s*.535
      m.add(bikeTyre,rubber,[x,.356,z],[1,1,1])
      for(let k=0;k<4;k++){
        const a=k*pi/4
        m.box('#868e90',x,.356,z,.009,.624,.009,a)
      }
      if(s>0) m.rod(col,[x,.356,z],[x,.302,.083],.036)
      m.rod(col,[x,.356,z],[x,.803,s*.31-.085],.027)
    }
    m.rod(col,[x,.302,.083],[x,.803,-.395],.047)
    m.rod(col,[x,.302,.083],[x,.806,.224],.039)
    m.rod(col,[x,.806,.224],[x,.803,-.395],.042)
    m.rod(grey,[x,.793,.224],[x,seat,.259],.037)
    m.rod(grey,[x,.776,-.397],[x,handle,-.43],.036)
    m.box(rubber,x,seat,.232,.166,.054,.235)
    m.box(grey,x,handle,-.431,.594,.033,.03)
    m.box(red,x,seat-.07,.292,.062,.047,.026)
    m.box(grey,x,.299,.08,.287,.033,.037)
    m.box(grey,x-.055,.344,.29,.018,.024,.429,-.122)
    for(const s of [-1,1]) {
      m.box(rubber,x+s*.253,handle,-.43,.127,.04,.051)
      m.box(steel,x+s*.058,.215,-.726,.028,.405,.028)
    }
  }
  return m.bake()
}

function shuttleStop() {
  const m=new Model()
  m.box('#c5c1b0',0,.022,0,5.94,.148,1.98)
  m.box(blue,0,2.515,0,5.736,.122,1.938,-.078)
  m.box(navy,0,2.48,.939,5.818,.349,.102)
  m.box(sun,0,2.31,.95,5.83,.042,.113)
  m.label(stop,0,2.486,.997,3.046,.286)
  m.box('#598094',0,1.405,-.795,5.411,1.895,.038)
  m.box('#afc6c9',0,1.418,-.764,5.4,.132,.021)
  m.box('#afc6c9',0,1.536,-.764,5.4,.037,.021)
  for(const s of [-1,1]){
    for(const x of [2.726,.908]){
      m.box(navy,s*x,1.264,-.73,.104,2.424,.108)
      m.rod(navy,[s*x,1.762,-.717],[s*x,2.533,.728],.106)
      m.box(steel,s*x,.19,-.739,.235,.387,.227)
    }
    for(const x of [.223,1.997]) m.box(grey,s*x,.346,-.193,.091,.516,.474)
    for(let j=0;j<4;j++)m.box('#a65a2e',s*1.156,.605,-.391+j*.135,2.162,.073,.117)
    for(let j=0;j<3;j++)m.box('#c07a45',s*1.156,.788+j*.133,-.456,2.162,.112,.07)
    m.box(grey,s*1.156,.746,-.506,1.978,.328,.044)
    m.box(steel,s*2.744,1.228,.686,.074,2.38,.074)
  }
  return m.bake()
}

export function createStreet():T.Group {
  const root=new T.Group()
  root.name='Campus transport'
  const material=new T.MeshLambertMaterial({vertexColors:true,map:streetAtlas()})
  const bus=campusBus(), auto=autoRickshaw(), rack=cycleRack(), shelter=shuttleStop()
  function place(model:T.BufferGeometry,x:number,z:number,yaw:number) {
    const node=new T.Mesh(model,material)
    node.position.set(x,0,z)
    node.rotation.y=yaw
    node.castShadow=node.receiveShadow=true
    root.add(node)
    // Overlapping discs follow the long axis instead of blocking the road
    // with a single, oversized bounding sphere.
    const wide=model===rack || model===shelter
    const angle=wide ? yaw+pi/2 : yaw
    const [steps,spacing,r]=model===bus ? [3,1.32,1.22] : model===auto ? [1,.711,.687] :
      model===rack ? [2,.85,.868] : [3,.717,.806]
    for(let i=-steps;i<=steps;i++) solid(x+i*spacing*Math.sin(angle),z+i*spacing*Math.cos(angle),r)
  }
  // Near the hotel and on opposite sides of the hostel loop.
  place(bus,-302.5,-109,pi-.058)
  place(bus,-87.42,61,.016)
  place(bus,-71.58,219,pi+.016)
  for(let i=0;i<3;i++) place(auto,-326.33-.117*i,-26.35+2.43*i,-pi/2+.041)
  place(rack,-87.09,85,pi/2+.016)
  place(rack,-86.1,148,pi/2+.016)
  place(rack,-10.44,124,pi/2-.043)
  place(rack,36,-10.07,.006)
  place(rack,128.5,-153.237,-.063)
  place(shelter,-265,-18.29,-.05)
  place(shelter,-304.657,-97,-pi/2-.058)
  place(shelter,-8.927,95,pi/2-.031)
  place(shelter,60.43,-10.24,.006)
  place(shelter,118,-154.52,.011)
  return root
}
