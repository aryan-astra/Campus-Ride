import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { paint } from './geometry.ts'
import { solid } from './motion.ts'

const pi = Math.PI
const amber = '#f5af16', sun = '#ffca39', red = '#ad2b28', ivory = '#f4ede0'
const rubber = '#171d22', grey = '#434b53', steel = '#aab5b9'
const white = '#ffffff'
type Position = [number, number, number]
type Rect = [number, number, number, number]

// Use a common atlas so painted panels, windows and solid trim can share a mesh.
const cab: Rect = [668,122,348,96]
const plate: Rect = [8,352,296,78]
const wind: Rect = [520,444,496,412], contact: Rect = [8,868,496,148]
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
    sign(cab,sun,rubber,'AUTO',86)
    sign(plate,sun,rubber,'TN 19  8246',54)
    {
      const [x,y,w,h]=wind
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
const moulding = new RoundedBoxGeometry(1,1,1,1,.114)
const bikeTyre = new T.TorusGeometry(.318,.025,4,16).rotateY(pi/2)
const rounded = new T.SphereGeometry(1,10,6)
const yAxis = new T.Vector3(0,1,0)

// Build the street models in local coordinates. Copies share indexed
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

export function createStreet():T.Group {
  const root=new T.Group()
  root.name='Campus transport'
  const material=new T.MeshLambertMaterial({vertexColors:true,map:streetAtlas()})
  const auto=autoRickshaw(), rack=cycleRack()
  function place(model:T.BufferGeometry,x:number,z:number,yaw:number) {
    const node=new T.Mesh(model,material)
    node.position.set(x,0,z)
    node.rotation.y=yaw
    node.castShadow=node.receiveShadow=true
    root.add(node)
    // Overlapping discs follow the long axis instead of blocking the road
    // with a single, oversized bounding sphere.
    const wide=model===rack
    const angle=wide ? yaw+pi/2 : yaw
    const [steps,spacing,r]=wide ? [2,.85,.868] : [1,.711,.687]
    for(let i=-steps;i<=steps;i++) solid(x+i*spacing*Math.sin(angle),z+i*spacing*Math.cos(angle),r)
  }
  // Auto stand opposite the forecourt in tour scene 079.
  for(let i=0;i<6;i++) place(auto,-326.83-.088*i,-18.4+3.48*i,-pi/2+.041)
  place(rack,-87.09,85,pi/2+.016)
  place(rack,-86.1,148,pi/2+.016)
  place(rack,-10.44,124,pi/2-.043)
  place(rack,36,-10.07,.006)
  place(rack,128.5,-153.237,-.063)
  // The first bay beside the covered hostel gate is visible in 268f.
  place(rack,-10.07,251.63,.042)
  place(rack,73.95,253.42,.047)
  return root
}
