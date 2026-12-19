import * as THREE from 'three'
import { bikeComputer, roadTyre, textile } from './vehicle/bikeDetail.ts'
import { carDistance, mountLevels, vehicleShadows } from './vehicle/distance.ts'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import carUrl from './vehicle/carmine.glb?url'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

type Vehicle = {
  root: THREE.Group
  update: (dt: number, speed: number, steer: number, braking: boolean, firstPerson?: boolean, parked?: boolean) => void
}

type Point = [number, number, number]
type Section = [y: number, width: number, depth: number, z?: number, x?: number, tone?: number]
const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const tau = Math.PI * 2
const sides = [-1, 1]
const up = v(0, 1, 0)

function pivot(parent: THREE.Group, x = 0, y = 0, z = 0) {
  const group = new THREE.Group()
  group.position.set(x, y, z)
  parent.add(group)
  return group
}

// Color the individual parts at assembly time. Each rigid assembly shares one
// draw call, even for small details like spoke nipples and zipper pulls.
class Parts {
  private geometries: THREE.BufferGeometry[] = []
  private add(g: THREE.BufferGeometry, color: number, center: Point, rotation?: Point) {
    if (!g.index) g.setIndex(Array.from({length:g.getAttribute('position').count},(_,i)=>i))
    g.deleteAttribute('uv')
    if (rotation) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rotation)))
    g.translate(...center)
    if (!g.getAttribute('color')) {
      const colors = new Float32Array(g.getAttribute('position').count * 3)
      const c = new THREE.Color(color)
      for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i)
      g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    }
    this.geometries.push(g)
  }

  ball(color: number, center: Point, size: Point, rotation?: Point, steps = 12) {
    this.add(new THREE.SphereGeometry(1, steps, Math.ceil(steps * .64)).scale(...size), color, center, rotation)
  }

  box(color: number, center: Point, size: Point, radius = 0, rotation?: Point) {
    const g = radius ? new RoundedBoxGeometry(...size, 1, radius) : new THREE.BoxGeometry(...size)
    this.add(g, color, center, rotation)
  }

  rod(color: number, a: Point, b: Point, r: number, end = r, sides = 10) {
    const axis = v(...b).sub(v(...a))
    const geo = new THREE.CylinderGeometry(end, r, axis.length(), sides)
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, axis.normalize()))
    this.add(geo, color, [(a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2])
  }

  wire(color: number, points: Point[], radius: number, sides = 6) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => v(...p)))
    this.add(new THREE.TubeGeometry(curve, points.length * 3, radius, sides), color, [0, 0, 0])
  }

  ring(color: number, center: Point, radius: number, thickness: number, segments = 36, edges = 6) {
    this.add(new THREE.TorusGeometry(radius, thickness, edges, segments), color, center, [0, Math.PI/2, 0])
  }

  // Rounded cross sections allow different waist, shoulder, and fabric profiles.
  loft(color: number, rows: Section[], exponent = 1, steps = 20) {
    const xyz: number[] = [], colors: number[] = [], indices: number[] = []
    const power = (a: number) => Math.sign(a) * Math.pow(Math.abs(a), exponent)
    const tint = new THREE.Color(color)
    for (const [i, [y, w, d, z = 0, x = 0, tone = 1]] of rows.entries()) {
      for (let j = 0; j < steps; j++) {
        const t = j * tau / steps
        xyz.push(x + w * power(Math.sin(t)), y, z + d * power(Math.cos(t)))
        colors.push(tint.r*tone, tint.g*tone, tint.b*tone)
        if (i) {
          const a = (i-1)*steps+j, b = (i-1)*steps+(j+1)%steps
          indices.push(a,b,a+steps, a+steps,b,b+steps)
        }
      }
    }
    this.surface(xyz, indices, color, colors)
  }

  surface(xyz: number[], indices: number[], tint: number, colors?: number[]) {
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3))
    if (colors) geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    this.add(geo, tint, [0, 0, 0])
  }

  bake(parent: THREE.Group, metalness = .06, roughness = .68, clearcoat = 0) {
    const geo = mergeGeometries(this.geometries)
    for (const g of this.geometries) g.dispose()
    this.geometries.length = 0
    const finish = {vertexColors:true, metalness, roughness}
    const mat = clearcoat
      ? new THREE.MeshPhysicalMaterial({...finish, clearcoat, clearcoatRoughness:.19})
      : new THREE.MeshStandardMaterial(finish)
    const mesh = new THREE.Mesh(geo, mat)
    mesh.castShadow = mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
}

const rubber = 0x181b22, graphite = 0x2a303b, alloy = 0xafbbc3, ice = 0xf5f4eb
const enamel = 0xef411d, darkRed = 0x9f281b
const skin = 0xa95e3c, hair = 0x201811, denim = 0x303d52, jersey = 0x096368

function bicycleWheel(parent: THREE.Group, front: boolean) {
  const axle = pivot(parent, 0, .348, front ? -.53 : .53)
  const detail = new THREE.Group()
  const wheel = new Parts()
  // 700C wheel with gum sidewalls and a recessed aero rim.
  roadTyre(detail)
  for (const s of sides) {
    wheel.rod(graphite, [0,0,0], [s*.049,0,0], .014, .01)
    wheel.rod(rubber, [s*.025,0,0], [s*.029,0,0], .026, .026, 20)
    wheel.rod(alloy, [s*.047,0,0], [s*.059,0,0], .008)
  }
  for (let i = 0; i < 28; i++) {
    const a = i*tau/28, b = a + (i%4<2 ? .67 : -.67)
    const radial = (r: number): Point => [0, Math.cos(a)*r, Math.sin(a)*r]
    wheel.rod(i%2 ? 0x8f9ba2 : 0x6e7783,
      [i%2 ? .026 : -.026, Math.cos(b)*.02, Math.sin(b)*.02], radial(.287), .00135, .00135, 4)
    wheel.rod(graphite, radial(.273), radial(.288), .0021, .0023, 5)
    if (i%14===0) {
      wheel.box(ice, radial(.296), [.024,.01,.048], 0, [a,0,0])
      wheel.box(enamel, radial(.2965), [.024,.011,.008], 0, [a,0,0])
    }
  }
  wheel.rod(rubber, [0,0,.285], [0,0,.258], .003)
  wheel.ring(alloy, [-.037,0,0], .074, .0045)
  wheel.ring(0x8b9198, [-.037,0,0], .067, .004)
  for (let i = 0; i < 6; i++) {
    const a = i*tau/6
    wheel.rod(alloy, [-.037,.018*Math.sin(a),.018*Math.cos(a)],
      [-.037,.068*Math.sin(a+.33),.068*Math.cos(a+.33)], .007, .005, 5)
  }
  if (!front) {
    wheel.rod(0x6c7782, [.03,0,0],[.052,0,0], .064,.024,24)
    for (let i=0; i < 6; i++) wheel.ring(0x99a8b2, [.03+i*.004,0,0], .064-i*.007, .002, 22)
  }
  wheel.bake(detail, .53, .35)
  // Preserve the rim silhouette and spoke lacing for the shadow map and
  // distant views. The original rider and all articulated joints stay live.
  const distant=new THREE.Group(),rim=new Parts()
  rim.ring(rubber,[0,0,0],.326,.022,40,6)
  rim.ring(graphite,[0,0,0],.298,.014,40,5)
  for(const s of sides)rim.ring(0xbc8651,[s*.017,0,0],.319,.005,32,4)
  rim.rod(graphite,[-.049,0,0],[.049,0,0],.021,.021,8)
  for(let i=0;i<28;i++){
    const a=i*tau/28
    rim.rod(0x8f9ba2,[i%2?.026:-.026,0,0],[0,Math.cos(a)*.288,Math.sin(a)*.288],.0014,.0014,3)
  }
  rim.bake(distant,.12,.57)
  mountLevels(axle,detail,distant,10)
  return axle
}

function bicycleFrame(parent: THREE.Group) {
  const frame = new Parts()
  const crank: Point = [0,.302,.111], seat: Point = [0,.805,.235]
  const head: Point = [0,.868,-.406]
  frame.rod(enamel, crank, seat, .025, .02, 16)
  frame.rod(enamel, crank, [0,.738,-.44], .037, .027, 16)
  frame.rod(enamel, seat, head, .018, .026, 16)
  frame.rod(enamel, [0,.72,-.446], head, .031, .028, 16)
  frame.rod(rubber, [0,.712,-.448],[0,.732,-.443], .031)
  frame.rod(graphite, [0,.802,.2345], [0,.938,.266], .016)
  frame.rod(graphite, seat, [0,.825,.24], .022)
  frame.rod(graphite, [0,.86,-.408], [0,.93,-.39], .02)
  for (const s of sides) {
    frame.rod(enamel, [0,.782,.229], [s*.054,.348,.53], .014,.009)
    frame.rod(enamel, [s*.024,.302,.111], [s*.054,.348,.53], .016,.011)
    frame.rod(darkRed, [s*.052,.348,.53], [s*.058,.348,.53], .019)
    frame.rod(graphite, [s*.053,.348,.53], [s*.063,.348,.53], .01)
    frame.wire(alloy, [[s*.018,.919,.159],[s*.024,.928,.247],[s*.024,.918,.287],[s*.03,.935,.35]],.004)
  }
  frame.rod(0x272b32, [-.052,.302,.111],[.052,.302,.111], .036)
  // A single sculpted saddle, with a tapered nose and split rear pads.
  const saddle=new Parts()
  saddle.loft(rubber,[
    [.922,.001,.001,.25],[.925,.047,.116,.245],[.936,.07,.134,.243],
    [.951,.076,.142,.244],[.959,.072,.134,.246],[.961,.001,.001,.25]
  ],.83)
  for(const side of sides){
    saddle.ball(graphite,[side*.035,.956,.292],[.043,.015,.095],[-.041,0,0])
    saddle.wire(0xa1a6a0,[[side*.045,.95,.371],[side*.066,.95,.321],[side*.072,.948,.278]],.0019)
  }
  saddle.bake(parent,0,.84)
  // Chainstay guard, clamp hardware, guide collar and fork stripes.
  frame.rod(graphite,[.036,.318,.257],[.05,.342,.475],.016,.013)
  frame.box(rubber,[0,.814,.26],[.042,.024,.021],.005)
  frame.rod(alloy,[-.024,.815,.26],[.024,.815,.26],.005,.005,6)
  frame.rod(alloy,[0,.874,-.405],[0,.882,-.403],.024)
  frame.rod(rubber,[0,.882,-.403],[0,.918,-.393],.022)
  frame.rod(darkRed,[0,.8132,.152],[0,.8373,-.094],.0208,.0235,16)
  frame.rod(ice,[0,.8373,-.094],[0,.8389,-.11],.0235,.0237,16)
  frame.rod(ice,[0,.8399,-.12],[0,.8405,-.126],.0239,.024,16)
  // Folding side stand. The leg is deployed only after dismounting.
  frame.box(graphite,[-.044,.333,.406],[.027,.053,.047],.007)
  const stand=pivot(parent,-.052,.325,.406)
  const leg=new Parts()
  leg.rod(graphite,[0,0,0],[-.138,-.294,.066],.009,.007)
  leg.box(rubber,[-.14,-.298,.066],[.027,.021,.057],.004,[0,0,-.105])
  leg.rod(alloy,[-.016,0,0],[.006,0,0],.01,.01,6)
  leg.bake(stand,.19,.49)
  frame.box(rubber, [0,.868,.277], [.061,.039,.048], .012)
  frame.box(0x850d19, [0,.869,.301], [.052,.028,.014], .006)
  const emitter = new THREE.Mesh(new RoundedBoxGeometry(.043,.018,.011, 1,.006),
    new THREE.MeshStandardMaterial({color:0xff2839, emissive:0xfc0010}))
  emitter.position.set(0,.869,.308)
  parent.add(emitter)
  // The chainring mounts to the right crank. The derailleur stays on the frame.
  frame.rod(rubber,[.055,.393,.111],[.042,.392,.53],.0044)
  frame.rod(graphite,[.051,.348,.53],[.054,.236,.55],.011)
  frame.ring(rubber,[.054,.236,.55],.019,.004,16)
  frame.rod(0x414854,[.054,.217,.55],[.056,.211,.111],.0044)
  frame.rod(0x414854,[.055,.236,.57],[.043,.348,.574],.0044)
  frame.box(graphite,[-.047,.392,.47],[.024,.051,.047], .009)
  frame.wire(rubber,[[-.046,.41,.47],[-.053,.518,.397],[-.022,.786,.214],[-.024,.84,-.352]],.003)
  // Bright reflective paint on the down tube.
  frame.rod(ice,[0,.495,-.134],[0,.581,-.242],.034,.032,14)
  frame.rod(rubber,[0,.586,-.248],[0,.598,-.263],.032,.031,14)
  frame.bake(parent, .31,.315,.62)
  return { lamp:emitter.material,stand }
}

// The fork and controls rotate together around the headset.
function handlebars(parent: THREE.Group) {
  const steer = pivot(parent, 0,.87,-.406)
  const fork = pivot(steer, 0,-.87,.406)
  const bar = new Parts()
  bar.rod(rubber, [-.041,.688,-.454],[.041,.688,-.454],.029)
  bar.rod(graphite, [0,.674,-.457],[0,.715,-.449],.025)
  bar.rod(graphite, [0,.925,-.391],[0,.96,-.493],.021,.017)
  bar.rod(0x10161c,[0,.926,-.392],[0,.951,-.386],.021,.021,18)
  bar.rod(0x8f9ba2,[0,.95,-.386],[0,.954,-.385],.008,.008,12)
  bar.rod(rubber,[0,.954,-.385],[0,.955,-.385],.004,.004,6)
  bar.rod(rubber, [-.03,.96,-.493],[.03,.96,-.493],.021)
  for (const s of sides) {
    bar.rod(enamel, [s*.039,.692,-.453],[s*.053,.348,-.53],.021,.012)
    bar.rod(graphite, [s*.053,.348,-.53],[s*.06,.348,-.53],.016)
    bar.rod(alloy, [s*.058,.348,-.53],[s*.064,.348,-.53],.007)
    bar.rod(rubber, [s*.048,.477,-.502],[s*.053,.348,-.53],.017,.013)
    bar.wire(graphite, [[0,.96,-.493],[s*.091,.968,-.491],[s*.164,1.005,-.477],[s*.306,1.012,-.45]], .0135,10)
    bar.rod(rubber, [s*.195,1.008,-.47],[s*.314,1.012,-.448],.0185,.0185,14)
    bar.rod(0x697179, [s*.185,1.006,-.473],[s*.197,1.007,-.47],.019)
    bar.rod(graphite, [s*.168,1.004,-.477],[s*.185,.975,-.521],.014,.009)
    bar.wire(alloy, [[s*.185,.975,-.521],[s*.201,.97,-.522],[s*.263,.959,-.512],[s*.282,.959,-.517]], .005)
    bar.wire(rubber, [[s*.17,.989,-.493],[s*.135,.949,-.564],[-s*.029,.875,-.563],[-s*.062,.819,-.441],[-s*.02,.83,-.323]], .0035)
    bar.rod(enamel,[s*.31,1.012,-.449],[s*.316,1.012,-.448], .02)
  }
  bar.box(graphite,[-.047,.39,-.47],[.026,.04,.052], .008)
  bar.wire(rubber,[[-.036,.831,-.47],[-.056,.716,-.477],[-.073,.447,-.459],[-.054,.392,-.471]], .003)
  bar.box(graphite, [0,.965,-.545], [.073,.054,.071],.017)
  bar.box(ice, [0,.966,-.581], [.062,.04,.009],.004)
  // Instrument cradle, silicone bezel and front light bracket.
  bar.rod(graphite,[0,.966,-.504],[0,1.042,-.548],.012)
  bar.box(0x10161c,[0,1.047,-.536],[.1,.086,.026],.008,[-.91,0,0])
  bar.box(0x72818a,[0,1.055,-.529],[.094,.075,.008],.004,[-.91,0,0])
  bar.box(0x131c22,[0,1.057,-.527],[.09,.071,.006],.003,[-.91,0,0])
  for(const s of sides){
    bar.rod(0x868e92,[s*.042,.963,-.494],[s*.047,.964,-.494],.015)
    bar.rod(0xd3d7d5,[s*.021,.968,-.476],[s*.021,.971,-.473],.004,.004,6)
    bar.rod(enamel,[s*.181,1.005,-.474],[s*.184,1.006,-.473],.02)
    bar.box(rubber,[s*.166,.989,-.466],[.033,.027,.041],.007,[0,-s*.22,0])
    bar.rod(graphite,[s*.176,.99,-.461],[s*.206,.98,-.435],.006)
    bar.box(rubber,[s*.212,.98,-.434],[.023,.009,.019],.003,[.15,s*.44,0])
    for(let k=0;k<4;k++){
      const x=.201+k*.005
      bar.rod(0x383e44,[s*x,1.008,-.469+k*.001],[s*(x+.002),1.008,-.469+k*.001],.0193,.0193,12)
    }
    bar.rod(ice,[s*.042,.586,-.477],[s*.044,.563,-.482],.0197,.0195)
    bar.rod(rubber,[s*.044,.556,-.484],[s*.044,.55,-.485],.019)
  }
  bar.bake(fork,.31,.41)
  return { steer, fork }
}

// Each row follows the two bones from shoulder to hand, or hip to ankle.
// A continuous sleeve of vertices bridges each bend, even at the top of a pedal stroke.
type JointRow = [along: number, radius: number, depth: number, tint: number]
function limb(parent: THREE.Group, profile: JointRow[], side: number, isLeg: boolean) {
  const steps = 16
  const geo = new THREE.BufferGeometry()
  const positions = new THREE.BufferAttribute(new Float32Array(profile.length*steps*3), 3)
  positions.setUsage(THREE.DynamicDrawUsage)
  geo.setAttribute('position', positions)
  const offsets: number[] = [], colors: number[] = [], indices: number[] = []
  for (const [i,[,,,tint]] of profile.entries()) {
    for (let j = 0; j < steps; j++) {
      const t = j*tau/steps
      offsets.push(Math.sin(t),Math.cos(t))
      const c = new THREE.Color(tint)
      if (isLeg && j === (side>0?4:12)) c.multiplyScalar(1.25)
      colors.push(c.r,c.g,c.b)
      if (i) {
        const a = (i-1)*steps+j, b = (i-1)*steps+(j+1)%steps
        indices.push(a,b,a+steps,a+steps,b,b+steps)
      }
    }
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  const mesh = new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.86}))
  if(isLeg){
    const uv=new THREE.BufferAttribute(new Float32Array(profile.length*steps*2),2)
    for(let i=0;i<profile.length;i++)for(let j=0;j<steps;j++)uv.setXY(i*steps+j,j*2/steps,profile[i][0]*2.5)
    geo.setAttribute('uv',uv)
    textile(mesh)
  }
  mesh.castShadow = mesh.receiveShadow = true
  mesh.frustumCulled = false
  parent.add(mesh)
  const direction = v(), first = v(), second = v(), tangent = v(), joint = v(), center = v()
  const across = v(), front = v(), right = v(1,0,0)
  const pole = isLeg ? v(side*.04,0,-1) : v(side*.46,-.9,.9)
  const a = isLeg ? .435 : .326, b = isLeg ? .428 : .294
  return (start: THREE.Vector3, end: THREE.Vector3, elbow?:THREE.Vector3) => {
    // Analytic two-link inverse kinematics with a pole for elbow or knee direction.
    const length = direction.subVectors(end,start).length()
    direction.normalize()
    const x = (a*a-b*b+length*length)/(2*length)
    const h = Math.sqrt(Math.max(0,a*a-x*x))
    front.copy(pole).addScaledVector(direction,-direction.dot(pole)).normalize()
    if(elbow)joint.copy(elbow)
    else joint.copy(start).addScaledVector(direction,x).addScaledVector(front,h)
    first.subVectors(joint,start)
    second.subVectors(end,joint)
    let k = 0
    for (const [t,w,d] of profile) {
      const blend = THREE.MathUtils.clamp((t-.75)*2,0,1)
      const u = .25*blend*blend+Math.max(0,t-1.25)
      center.copy(start).addScaledVector(first,t-u).addScaledVector(second,u)
      tangent.lerpVectors(first,second,blend).normalize()
      front.crossVectors(right,tangent).normalize()
      across.crossVectors(tangent,front)
      for (let i=0; i<steps; i++) {
        const dx = offsets[k*2]*w, dz = offsets[k*2+1]*d
        positions.setXYZ(k++, center.x+dx*across.x+dz*front.x, center.y+dx*across.y+dz*front.y, center.z+dx*across.z+dz*front.z)
      }
    }
    positions.needsUpdate = true
    geo.computeVertexNormals()
  }
}

function pedalAndLeg(parent: THREE.Group, person: THREE.Group, side: number) {
  const leg = limb(person, [
    [-.19,.005,.005,denim],[-.12,.072,.07,denim],[.04,.092,.103,denim],[.23,.089,.098,denim],
    [.57,.072,.076,denim],[.73,.063,.068,denim],[.8,.066,.069,0x313e54],
    [.86,.062,.062,0x273348],[.92,.065,.066,0x364358],[1,.063,.069,denim],
    [1.08,.059,.06,denim],[1.15,.056,.059,0x283449],[1.24,.059,.066,denim],
    [1.4,.057,.063,denim],[1.68,.048,.051,denim],[1.72,.05,.05,0x36445b],
    [1.77,.047,.047,denim],[1.795,.046,.047,denim],[1.801,.049,.05,0x425571],
    [1.88,.049,.05,0x425571],[1.885,.036,.039,0x192231],[1.89,.034,.037,ice],[2.04,.034,.036,ice]
  ],side,true)
  const crank = pivot(parent,0,.302,.111)
  const arm = new Parts()
  arm.rod(graphite, [side*.065,0,0],[side*.081,-.17,0],.018,.01)
  arm.rod(graphite,[0,0,0],[side*.075,0,0],.017)
  arm.rod(alloy,[side*.075,0,0],[side*.078,0,0],.008)
  if(side>0){
    arm.ring(graphite,[.057,0,0], .084,.007)
    arm.ring(alloy,[.057,0,0], .091,.003)
    for (let i = 0; i < 5; i++) {
      const a = i*tau/5
      arm.rod(graphite,[.056,0,0],[.056,.084*Math.sin(a),.084*Math.cos(a)],.012,.007,6)
      arm.rod(alloy,[.063,.075*Math.sin(a),.075*Math.cos(a)],[.068,.075*Math.sin(a),.075*Math.cos(a)],.004,.004,6)
    }
  }
  arm.bake(crank,.44,.34)
  const shoe = pivot(parent)
  const foot = new Parts()
  foot.rod(alloy,[-.056,0,0],[.056,0,0],.008)
  foot.box(rubber,[0,0,0],[.107,.019,.085],.006)
  foot.box(0xffa12e,[0,0,.042],[.076,.012,.004])
  foot.bake(shoe)
  const sneaker=pivot(person)
  const fabric=new Parts()
  fabric.loft(0xe2ddd0,[
    [.008,.001,.001],[.009,.049,.133,.009],[.015,.056,.14,.01],
    [.031,.057,.141,.011],[.038,.055,.139,.011],[.041,.001,.001,.01]
  ],.56)
  fabric.loft(ice,[
    [.033,.053,.138,.011],[.057,.054,.134,.012],[.072,.053,.119,.022],
    [.082,.05,.088,.044],[.097,.047,.071,.069],[.113,.046,.059,.083],
    [.118,.044,.047,.087],[.119,.002,.002,.087]
  ],.73)
  fabric.box(jersey,[0,.087,.138],[.059,.048,.016],.006)
  fabric.box(0xdfba72,[0,.109,.146],[.039,.008,.003])
  for(const s of sides) {
    fabric.rod(jersey,[s*.052,.042,.005],[s*.05,.079,.067],.005)
    fabric.rod(jersey,[s*.052,.042,.023],[s*.049,.079,.084],.005)
  }
  for (let n=0; n<4; n++) fabric.rod(0xc4c5c3,[-.028,.077+n*.006,-.031+n*.014],[.028,.077+n*.006,-.031+n*.014],.003)
  fabric.bake(sneaker)
  const ankle = v(), hip = v(side*.082,1.053,.25)
  return (phase: number) => {
    crank.rotation.x = -phase
    shoe.position.set(side*.14,.302-.17*Math.cos(phase),.111+.17*Math.sin(phase))
    shoe.rotation.x = -.115-.159*Math.cos(phase-.47)
    sneaker.position.copy(shoe.position);sneaker.rotation.copy(shoe.rotation)
    ankle.set(0,.094,.08).applyQuaternion(shoe.quaternion).add(shoe.position)
    leg(hip,ankle)
  }
}

function riderArm(parent: THREE.Group, fork: THREE.Group, side: number) {
  const arm = limb(parent, [
    [-.13,.008,.008,jersey],[-.088,.047,.046,jersey],[.04,.065,.066,jersey],
    [.22,.065,.072,jersey],[.34,.059,.065,jersey],[.4,.061,.061,0x0c6a6c],
    [.48,.058,.059,jersey],[.51,.059,.059,0x0b555a],[.57,.059,.059,0x0b555a],
    [.582,.047,.047,0x753621],[.6,.046,.047,skin],[.72,.047,.047,skin],
    [.9,.039,.04,skin],[1,.039,.039,skin],[1.15,.042,.042,skin],
    [1.3,.042,.041,skin],[1.66,.032,.032,skin],[1.91,.027,.024,skin],[2.06,.029,.023,skin]
  ],side,false)
  const fingers = new Parts()
  // Fingerless road gloves. Shape the seams around the knuckles, leaving
  // fingertips exposed below the flat-bar grip.
  fingers.ball(0x19242b,[side*.253,1.032,-.45],[.051,.029,.055],[0,-side*.21,0],16)
  fingers.ball(0x31434b,[side*.253,1.047,-.45],[.043,.018,.042],[0,-side*.21,0])
  fingers.rod(rubber,[side*.252,1.033,-.431],[side*.25,1.041,-.408],.034,.031,16)
  fingers.rod(0x0e7778,[side*.25,1.04,-.411],[side*.25,1.042,-.406],.032,.032,16)
  fingers.wire(0xdae2da,[[side*.226,1.06,-.451],[side*.252,1.065,-.446],[side*.281,1.059,-.438]],.0024)
  fingers.wire(jersey,[[side*.224,1.06,-.458],[side*.254,1.065,-.453],[side*.285,1.057,-.445]],.0036)
  for(let n=0;n<4;n++){
    const x=side*(.222+n*.021),z=-.478+n*.004
    fingers.wire(rubber,[[x,1.044,-.446],[x,1.041,z],[x,1.024,z-.01]],.0115)
    fingers.wire(skin,[[x,1.024,z-.01],[x,1.003,z-.008],[x,.993,z+.007]],.0095)
  }
  fingers.ball(rubber,[side*.212,1.019,-.444],[.017,.023,.027])
  fingers.ball(skin,[side*.21,1.002,-.452],[.014,.015,.025])
  if (side < 0) {
    fingers.rod(rubber,[-.248,1.044,-.406],[-.248,1.059,-.383],.032)
    fingers.box(graphite,[-.249,1.074,-.406],[.043,.014,.037],.006,[.68,0,0])
    fingers.box(0x39646d,[-.249,1.081,-.412],[.034,.009,.028],.004,[.68,0,0])
  }
  fingers.bake(fork)
  const shoulder = v(), wrist = v(), elbow = v()
  return (torso: THREE.Group, steering: THREE.Group) => {
    shoulder.set(side*.173,.448,-.004).applyQuaternion(torso.quaternion).add(torso.position)
    wrist.set(side*.251,1.036,-.422).sub(steering.position).applyQuaternion(steering.quaternion).add(steering.position)
    // In the chest-mounted view, keep the upper arms outside the lens
    // during tight turns. The wrist stays locked to its actual grip.
    if(!torso.visible){
      shoulder.set(side*.27,1.387,.13)
      elbow.set(side*.34,1.065+(wrist.y-1.036)*.32,-.097+(wrist.z+.422)*.25)
      arm(shoulder,wrist,elbow)
    }else arm(shoulder,wrist)
  }
}

function backpack(parent: THREE.Group) {
  const bag = new Parts()
  const gold = 0xdd9120, sun = 0xe69c28, ochre = 0xc3771e, trim = 0x202c37
  bag.loft(trim,[
    [.075,.001,.001,.13],[.081,.128,.057,.132],[.153,.149,.056,.138],
    [.39,.144,.048,.128],[.462,.121,.041,.132],[.472,.001,.001,.13]
  ], .7)
  bag.loft(gold,[
    [.062,.001,.001,.188],[.066,.103,.054,.188],[.077,.131,.069,.188],
    [.101,.147,.084,.188,0,.72],[.248,.15,.081,.185,0,.87],[.264,.149,.08,.185,0,.7],
    [.282,.149,.08,.184],[.377,.148,.077,.182],
    [.432,.14,.072,.181,0,1.08],[.465,.119,.062,.181],[.489,.085,.048,.179],
    [.497,.052,.039,.179],[.5,.001,.001,.179]
  ], .67,32)
  bag.loft(trim,[
    [.05,.001,.001,.19],[.056,.121,.062,.19],[.073,.151,.083,.19],
    [.094,.154,.089,.19],[.11,.154,.089,.19],[.113,.142,.083,.19]
  ],.67,32)
  bag.loft(ochre,[
    [.105,.001,.001,.27],[.114,.105,.023,.269],[.14,.128,.031,.266],
    [.241,.125,.028,.265],[.257,.119,.024,.265],[.271,.09,.009,.262],[.272,.001,.001,.26]
  ],.58,24)
  bag.loft(sun,[
    [.114,.001,.001,.278],[.117,.096,.021,.278],[.133,.122,.027,.276],
    [.167,.124,.029,.276],[.223,.122,.026,.274],[.236,.116,.023,.275],
    [.247,.085,.014,.272],[.25,.001,.001,.272]
  ],.58,24)
  // Bound pocket seam, piping and the tiny woven pull at the top of the zip.
  bag.wire(0xad6518, [[-.122,.144,.286],[-.098,.122,.299],[0,.121,.301],[.098,.122,.299],[.122,.144,.286]],.0024)
  bag.wire(0xf4b348, [[-.119,.226,.289],[-.09,.237,.301],[0,.239,.302],[.09,.237,.301],[.119,.226,.289]],.0018)
  bag.wire(trim,[[-.12,.223,.288],[-.092,.234,.3],[0,.235,.3],[.092,.234,.3],[.12,.223,.288]],.004)
  bag.box(trim,[0,.157,.303],[.204,.02,.009],.004)
  bag.box(0xdedccc,[0,.157,.309],[.137,.009,.004])
  bag.wire(0x162632,[[-.055,.485,.15],[-.049,.519,.155],[0,.53,.155],[.049,.519,.155],[.055,.485,.15]],.009)
  bag.wire(trim,[[-.148,.155,.226],[-.145,.352,.221],[-.126,.433,.222],[-.073,.486,.213],
    [0,.496,.212],[.073,.486,.213],[.126,.433,.222],[.145,.352,.221],[.148,.155,.226]],.005)
  for (const s of sides) {
    bag.wire(trim,[[s*.089,.431,.142],[s*.125,.494,.091],[s*.119,.51,.009],
      [s*.131,.477,-.065],[s*.145,.389,-.087],[s*.149,.309,-.074]],.024)
    bag.wire(trim,[[s*.15,.324,-.074],[s*.155,.238,-.049],[s*.16,.168,.062],[s*.139,.12,.145]],.012)
    bag.wire(ochre,[[s*.127,.484,.106],[s*.125,.532,.012],[s*.132,.5,-.053],[s*.142,.415,-.107]],.005)
    bag.box(0x313842,[s*.15,.302,-.083],[.041,.042,.023],.006)
    bag.box(trim,[s*.143,.128,.19],[.054,.043,.083],.011)
    bag.box(0x374352,[s*.155,.169,.19],[.043,.078,.094],.012)
    bag.box(trim,[s*.155,.205,.19],[.048,.016,.101],.006)
    bag.rod(alloy, [s*.095,.239,.304],[s*.103,.208,.315],.0035)
    bag.box(trim,[s*.104,.203,.314],[.011,.021,.006],.002)
  }
  // Brushed steel water bottle in the side pocket.
  bag.rod(0x91bcb9,[.16,.202,.189],[.16,.282,.189],.035,.034,16)
  bag.rod(0xa7d9cc,[.16,.282,.189],[.16,.303,.189],.034,.021,16)
  bag.rod(rubber,[.16,.303,.189],[.16,.329,.189],.022,.022,16)
  for(const s of sides){
    const seam:Point[]=[[s*.135,.122,.235],[s*.134,.236,.234],[s*.132,.327,.229],
      [s*.127,.416,.222],[s*.103,.455,.221],[s*.046,.488,.22]]
    bag.wire(0x945116,seam,.0029)
    bag.wire(0xf0b549,seam.map(([x,y,z])=>[x-s*.004,y,z+.002]),.0018)
  }
  bag.box(trim,[0,.355,.262],[.122,.064,.01],.005,[.038,0,0])
  textile(bag.bake(parent,.02,.82))
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#202c37'
  ctx.fillRect(0,0,256,128)
  ctx.strokeStyle = '#ad9667'
  ctx.lineWidth = 2
  ctx.setLineDash([6,3])
  ctx.strokeRect(4,4,248,120)
  ctx.fillStyle = '#fffaee'
  ctx.textAlign = 'center'
  ctx.font = '900 95px Arial, sans-serif'
  ctx.fillText('SRM',128,96)
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(.116,.058),
    new THREE.MeshStandardMaterial({map, roughness:.84}))
  badge.position.set(0,.355,.268)
  badge.rotation.x = .038
  parent.add(badge)
}

function riderBody(parent: THREE.Group) {
  const torso = pivot(parent,0,1.06,.246)
  const body = new Parts()
  body.loft(denim,[
    [-.087,.001,.001,.02],[-.076,.11,.091,.019],[-.04,.15,.121,.021],
    [.021,.159,.128,.015],[.061,.143,.112],[.107,.121,.106],[.11,.001,.001]
  ],.82)
  body.loft(jersey,[
    [-.004,.148,.125,.012,0,.64],[.004,.167,.144,.015,0,.72],[.024,.168,.146,.015,0,.88],[.028,.167,.145,.015],[.051,.165,.137,.015],
    [.064,.158,.132,.014,0,.92],[.09,.155,.12,.012],[.127,.149,.113,.002],
    [.144,.153,.115],[.16,.151,.114,0,0,.91],[.189,.15,.108,-.003],
    [.224,.148,.111,-.003],[.303,.156,.123,-.01],[.374,.178,.124,-.01],
    [.426,.199,.11,-.009],[.458,.202,.09,-.009],[.476,.181,.08,-.009],
    [.496,.125,.069,-.014],[.505,.079,.065,-.014],[.508,.001,.001]
  ],.83,28)
  body.rod(skin,[0,.451,-.017],[0,.611,-.009],.072,.054,18)
  body.rod(0x073e43,[0,.491,-.015],[0,.515,-.014],.086,.078,22)
  body.rod(0x167677,[0,.508,-.014],[0,.518,-.014],.08,.078,22)
  textile(body.bake(torso,.01,.87))
  backpack(torso)
  return torso
}

function riderHead(parent: THREE.Group) {
  const head = pivot(parent,0,1.631,-.109)
  const face = new Parts()
  face.loft(skin,[
    [-.112,.001,.001,-.052],[-.106,.036,.039,-.048],[-.089,.056,.063,-.03],
    [-.057,.074,.083,-.012],[-.026,.081,.093,-.004],[.02,.079,.099,-.002],
    [.061,.076,.097],[.09,.061,.073],[.113,.001,.001]
  ],.88,24)
  face.ball(skin,[0,-.032,-.099],[.015,.026,.017],[.25,0,0])
  face.ball(0x70382e,[0,-.068,-.094],[.026,.004,.003])
  face.ball(hair,[0,.016,.036],[.09,.102,.088])
  face.ball(hair,[0,-.027,.063],[.077,.065,.055])
  for (const s of sides) {
    face.ball(skin,[s*.076,-.023,.002],[.02,.034,.019],[.12,0,0])
    face.ball(0x8d472d,[s*.093,-.026,.001],[.005,.02,.012])
    face.ball(hair,[s*.074,.011,-.003],[.016,.049,.033])
    face.wire(graphite,[[s*.095,.024,.075],[s*.079,-.055,.019],[s*.073,-.07,-.023],[s*.088,.049,-.048]],.006)
    face.wire(rubber,[[s*.074,-.066,-.022],[s*.053,-.099,-.027],[0,-.114,-.03]],.006)
    face.box(rubber,[s*.042,-.002,-.097],[.078,.043,.018],.008,[.05,-s*.363,0])
    face.box(0x23435a,[s*.043,-.001,-.101],[.068,.034,.015],.007,[.05,-s*.363,0])
    face.rod(rubber,[s*.077,.009,-.085],[s*.089,.008,.017],.0055)
  }
  face.rod(rubber,[-.039,.01,-.107],[.039,.01,-.107],.005)
  face.bake(head,.03,.77)

  const shell = new Parts()
  shell.ball(0x171d24,[0,.05,0],[.109,.091,.135],[.165,0,0],24)
  shell.ball(0x252b32,[0,.029,.06],[.1,.064,.084],[.08,0,0],20)
  // Mold the shell as curved ribs over black impact foam, leaving air channels.
  function rib(lo: number, hi: number, color: number) {
    const xyz: number[] = [], indices: number[] = [], colors: number[] = []
    const c = new THREE.Color(color)
    for (let i=0; i<=24; i++) {
      const t = -1.5+3.32*i/24
      const pinch = .064*Math.pow(Math.sin(i*Math.PI/24),.7)
      for (let j=0; j<=6; j++) {
        const edge = j === 0 || j === 6
        const theta = THREE.MathUtils.lerp(lo+pinch,hi-pinch,j/6)
        const scale = (edge ? .965 : 1)*Math.cos(theta)
        xyz.push(.116*Math.sin(theta)*(edge ? .97 : 1),
          .037+scale*(.122*Math.cos(t)-.027*Math.sin(t)),.154*scale*Math.sin(t))
        const shade = edge ? .56 : 1
        colors.push(c.r*shade,c.g*shade,c.b*shade)
        if (i && j) {
          const a = i*7+j-8
          indices.push(a,a+7,a+1, a+1,a+7,a+8)
        }
      }
    }
    shell.surface(xyz,indices,color,colors)
  }
  rib(-.21,.21,ice)
  for (const s of sides) {
    for (const [lo,hi] of [[.198,.587],[.57,1.015],[.987,1.56]]) {
      rib(s>0 ? lo : -hi, s>0 ? hi : -lo, ice)
    }
    shell.ball(ice,[s*.09,.036,.012],[.025,.023,.079],[.2,0,0])
  }
  shell.box(rubber,[0,-.006,.144],[.068,.026,.014],.006,[-.13,0,0])
  shell.box(0xdd2f22,[0,-.005,.152],[.052,.011,.006],.003,[-.13,0,0])
  shell.bake(head,.17,.32,.51)
  return head
}

function createBike(): Vehicle {
  const root = new THREE.Group()
  const bike = pivot(root)
  const { lamp,stand } = bicycleFrame(bike)
  const { steer, fork } = handlebars(bike)
  const computer=bikeComputer(fork)
  const column=v(0,.522,.124).normalize()
  const front = bicycleWheel(fork,true)
  const rear = bicycleWheel(bike,false)
  const person = pivot(bike), hands = pivot(fork)
  const body = riderBody(person)
  const head = riderHead(person)
  const legs = sides.map(s => pedalAndLeg(bike,person,s))
  const arms = sides.map(s => riderArm(person,hands,s))
  // Chest-mounted first-person view keeps the rider’s hands and controls in frame.
  const cockpit = pivot(bike,0,1.305,.023)
  cockpit.name = 'cockpit'
  let phase = .65, lean = 0, steering = 0, posed = false, cadence = 0
  function update(dt: number, speed: number, input: number, braking: boolean, firstPerson = false, parked = false) {
    person.visible = hands.visible = !parked
    stand.visible=parked
    computer(speed,braking,parked)
    const changeView=body.visible===firstPerson
    head.visible = body.visible = !firstPerson
    const moving = Math.min(1,Math.abs(speed)/4)
    const spin = dt*speed/.348
    const previousPhase = phase, previousSteering = steering
    const pitch = body.rotation.x, roll = body.rotation.z
    rear.rotation.x = (rear.rotation.x-spin)%tau
    front.rotation.x = (front.rotation.x-spin/Math.cos(steering))%tau
    // A freewheel lets the rider stop pedalling before the wheels come to rest.
    const rate = braking || parked ? 0 : THREE.MathUtils.clamp(speed/(.348*2.95),-11,11)
    cadence = THREE.MathUtils.damp(cadence,rate,rate ? 16 : 11,dt)
    if (Math.abs(cadence)<.012) cadence=0
    phase = (phase + cadence*dt)%tau
    // Match the speed-sensitive steering lock and curve radius in physics.ts.
    const angle=parked?0:-input*.48/(1+.02*speed*speed)
    const lateral=Math.tan(angle)*speed*speed/1.08
    lean = THREE.MathUtils.damp(lean,.42*Math.tanh(lateral/5.7),8,dt)
    steering = THREE.MathUtils.damp(steering,angle,22,dt)
    bike.rotation.z = parked ? .105 : lean
    steer.quaternion.setFromAxisAngle(column,steering)
    lamp.emissiveIntensity = parked ? 0 : braking ? 3 : .37
    body.rotation.set(-.557 + .009*moving*Math.cos(phase*2),steering*.27,.028*moving*Math.sin(phase)-lean*.14)
    head.rotation.set(-.03,steering*.64,-lean*.36)
    head.position.y = 1.631+.004*moving*Math.cos(phase*2)
    if (phase !== previousPhase || !posed) {
      legs[0](phase+Math.PI)
      legs[1](phase)
    }
    if (!posed || changeView || pitch !== body.rotation.x || roll !== body.rotation.z || previousSteering !== steering) {
      for (const arm of arms) arm(body,steer)
    }
    posed = true
  }
  update(0,0,0,false)
  return { root, update }
}

// Add localized occlusion beneath each contact patch. This also grounds the
// vehicles on devices running with shadow maps disabled.
function contactShadow(car: boolean) {
  const width = car ? 3.68 : 1.78, length = car ? 6.2 : 2.8
  const pixels = new Uint8Array(96*192*4)
  for (let row=0; row<192; row++) {
    const z = (row-95.5)*length/192
    const dz = Math.abs(z)
    for (let col=0; col<96; col++) {
      const x = Math.abs((col-47.5)*width/96)
      // Broad penumbra, dark sill, then the four small tyre contact patches.
      const body = car
        ? .33*Math.exp(-((x/1.18)**3+(dz/2.30)**4)) + .48*Math.exp(-((x/.93)**6+(dz/1.98)**8))
        : .19*Math.exp(-((x/.44)**2+(z/.79)**4)) + .14*Math.exp(-((x/.182)**2+(z/.71)**4))
      const tread = car
        ? .51*Math.exp(-(((x-.832)/.195)**2+((Math.abs(z+.135)-1.335)/.24)**2))
        : .72*Math.exp(-((x/.083)**2+((dz-.53)/.181)**2))
      pixels[(row*96+col)*4+3] = 255*Math.min(.95,body+tread)
    }
  }
  const map = new THREE.DataTexture(pixels,96,192)
  map.minFilter = map.magFilter = THREE.LinearFilter
  map.needsUpdate = true
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(width,length),
    new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}))
  shadow.rotation.x = -Math.PI/2
  shadow.position.y = .016
  return shadow
}

export function createVehicle(kind: 'bike'|'car'): Vehicle {
  const car = kind === 'car'
  const vehicle = car ? createCar() : createBike()
  vehicle.root.name = kind
  vehicleShadows(vehicle.root)
  vehicle.root.add(contactShadow(car))
  return vehicle
}

// Car Concept by Eric Chadwick / DGG, CC BY 4.0. See vehicle/CREDITS.md.
// The steering column and caliper pivots are independent of the rotating discs.
const tyreRadius = .3663
const wheelbase = 2.67

function cockpitDisplay() {
  const canvas=document.createElement('canvas')
  canvas.width=768
  canvas.height=192
  const c=canvas.getContext('2d')!
  const map=new THREE.CanvasTexture(canvas)
  map.flipY=false
  map.colorSpace=THREE.SRGBColorSpace
  map.anisotropy=4
  const material=new THREE.MeshBasicMaterial({map})
  let previous=''
  function update(speed:number,braking:boolean,parked:boolean) {
    const kph=Math.round(Math.abs(speed)*3.6)
    const gear=parked?'P':speed<-.01?'R':'D'
    const id=gear+kph+braking
    if(previous===id)return
    previous=id
    c.fillStyle='#080f18'
    c.fillRect(0,0,768,192)
    c.textAlign='center'
    c.strokeStyle='#7b8d9c'
    c.lineWidth=3
    c.beginPath()
    c.moveTo(37,162);c.lineTo(111,17);c.lineTo(664,17);c.lineTo(734,162)
    c.stroke()
    if(parked){map.needsUpdate=true;return}
    c.fillStyle='#e9faff'
    c.font='italic 800 112px Arial, sans-serif'
    c.fillText(String(kph),393,130)
    c.fillStyle='#8fcddd'
    c.font='bold 26px Arial, sans-serif'
    c.fillText('km/h',389,163)
    c.fillStyle=braking?'#ff4b32':'#f1e3ce'
    c.font='bold 46px Arial, sans-serif'
    c.fillText(gear,556,107)
    c.font='700 18px Arial, sans-serif'
    c.fillText(braking?'BRAKE':'DRIVE',556,135)
    for(let i=0;i<11;i++){
      c.fillStyle=i<2+kph/7 ? i>8?'#ff552d':'#8deafe':'#364452'
      c.fillRect(140+i*12,109-i*4,8,13+i*4)
    }
    c.fillStyle='#c6d8e3'
    c.fillText('P O W E R',203,147)
    map.needsUpdate=true
  }
  return {material,update}
}

function plateFinish(){
  const canvas=document.createElement('canvas')
  canvas.width=768;canvas.height=192
  const c=canvas.getContext('2d')!
  c.fillStyle='#131921';c.fillRect(0,0,768,192)
  c.fillStyle='#f6f6e9';c.fillRect(43,24,682,142)
  c.fillStyle='#154f88';c.fillRect(43,24,119,142)
  c.textAlign='center';c.fillStyle='white';c.font='700 39px Arial'
  c.fillText('SRM',102,110)
  c.fillStyle='#1a212a';c.font='800 110px Arial'
  c.fillText('CAMPUS',443,135)
  for(const x of [181,700]){
    c.beginPath();c.arc(x,93,6,0,tau);c.fill()
  }
  const map=new THREE.CanvasTexture(canvas)
  map.colorSpace=THREE.SRGBColorSpace
  map.anisotropy=4
  return new THREE.MeshStandardMaterial({map,roughness:.46})
}

function carDriver(shell:THREE.Group,steering:THREE.Group){
  const person=pivot(shell),hands=pivot(steering),sleeves=pivot(shell)
  const torso=new Parts()
  const shirt=0x233340
  torso.ball(shirt,[0,.659,-.065],[.19,.237,.106],[-.31,0,0])
  torso.rod(skin,[0,.826,-.05],[0,.944,-.087],.063,.052)
  torso.ball(skin,[0,.959,-.105],[.086,.113,.094],[-.1,0,0],20)
  torso.ball(hair,[0,1.016,-.084],[.093,.083,.104],[-.19,0,0],20)
  torso.ball(hair,[0,.97,-.029],[.077,.076,.05])
  torso.ball(skin,[0,.95,-.199],[.015,.024,.017])
  torso.wire(rubber,[[-.158,.812,-.135],[0,.655,-.174],[.14,.486,-.23]],.018)
  for(const s of sides){
    torso.ball(skin,[.084*s,.944,-.086],[.016,.028,.018])
    torso.ball(0x191e27,[.04*s,.976,-.183],[.043,.022,.012],[0,-s*.31,0])
    torso.ball(shirt,[.149*s,.765,-.088],[.062,.076,.072])
    torso.rod(denim,[s*.094,.441,-.14],[s*.147,.445,-.52],.081,.06)
  }
  torso.bake(person,.015,.8)
  const palms=new Parts()
  const arms=sides.map(s=>{
    palms.ball(0x272d33,[s*.135,.039,.008],[.038,.049,.043],[0,0,-s*.26])
    palms.ball(0x3c444a,[s*.114,.056,.025],[.018,.032,.016],[.34,0,s*.47])
    for(let j=0;j<4;j++){
      const theta=.151+j*.112
      palms.ball(0x171b21,[s*.139*Math.cos(theta),.135*Math.sin(theta),-.016],[.022,.009,.016])
    }
    palms.wire(0x982b21,[[s*.111,.071,.022],[s*.137,.061,.043],[s*.16,.037,.033]],.0023)
    const pose=limb(sleeves,[[-.07,.047,.045,shirt],[0,.059,.067,shirt],[.5,.055,.059,shirt],
      [.56,.055,.054,shirt],[.57,.046,.045,skin],[.8,.044,.043,skin],[1,.038,.038,skin],
      [1.22,.042,.042,skin],[1.68,.029,.029,skin],[1.77,.032,.032,0x222831],[1.82,.032,.032,0xac3028],
      [1.85,.032,.032,0x262c33],[2.06,.028,.026,0x272d33]],s,false)
    const shoulder=v(.159*s,.765,-.088), wrist=v()
    return ()=>{
      wrist.set(s*.135,.039,.026).applyQuaternion(steering.quaternion).add(steering.position)
      pose(shoulder,wrist)
    }
  })
  palms.bake(hands,.08,.61)
  return (parked:boolean,firstPerson:boolean,moved:boolean)=>{
    person.visible=!parked&&!firstPerson
    hands.visible=sleeves.visible=!parked
    if(moved)for(const pose of arms)pose()
  }
}

// Fit the rear trim to cross sections sampled from the compound-curved hatch.
function rearFascia(shell:THREE.Group,tail:THREE.MeshBasicMaterial) {
  const trim=new Parts(), polished=new Parts()
  const recess=0x11151d, metal=0xc3c8ce
  trim.box(recess,[0,.329,2.04],[.512,.14,.05],.019,[.188,0,0])
  trim.box(0x363b41,[0,.329,2.066],[.478,.117,.009],.008,[.188,0,0])
  const plate=new THREE.Mesh(new THREE.PlaneGeometry(.492,.123),plateFinish())
  plate.position.set(0,.329,2.073)
  plate.rotation.x=.188
  plate.receiveShadow=true
  shell.add(plate)
  // Curved continuous LED with a chamfered dark lens surround.
  const lens=new THREE.PlaneGeometry(1,1,52,6)
  const points=lens.getAttribute('position')
  function ribbon(width:number,y:number,height:number,d:number) {
    const geo=lens.clone()
    const p=geo.getAttribute('position')
    for(let i=0;i<p.count;i++){
      const x=width*points.getX(i)
      const k=x*x
      const h=y+.055*k+height*points.getY(i)
      const z=2.021-.515*(h-.82)-.111*k-.088*k*k+d
      p.setXYZ(i,x,h,z)
    }
    geo.computeVertexNormals()
    return geo
  }
  const insert=new THREE.Mesh(ribbon(1.38,.825,.059,.007),new THREE.MeshStandardMaterial({
    color:0x2c0b12,metalness:.39,roughness:.225
  }))
  const diode=new THREE.Mesh(ribbon(1.354,.829,.012,.014),tail)
  const glowMap=new Uint8Array(128*16*4)
  for(let j=0;j<16;j++)for(let i=0;i<128;i++){
    const r=Math.abs(j-7.5)/8
    const falloff=(1-r)**3*(1-((i-63.5)/64)**30)
    glowMap.set([255,255,255,Math.round(255*falloff)],4*(128*j+i))
  }
  const map=new THREE.DataTexture(glowMap,128,16)
  map.magFilter=map.minFilter=THREE.LinearFilter
  map.needsUpdate=true
  const glow=new THREE.Mesh(ribbon(1.42,.829,.145,.018),new THREE.MeshBasicMaterial({
    map,color:0xff2311,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false
  }))
  shell.add(insert,diode,glow)
  lens.dispose()
  // Original chrome wing emblem above a recessed release.
  trim.ball(recess,[0,.692,2.052],[.095,.04,.013])
  for(const s of sides){
    polished.wire(metal,[[0,.691,2.067],[s*.024,.674,2.067],[s*.091,.712,2.061],[s*.035,.706,2.067]],.0058)
    polished.wire(0x8a949d,[[0,.686,2.069],[s*.024,.693,2.069],[s*.036,.704,2.068]],.003)
    trim.box(recess,[s*.134,.404,2.059],[.087,.017,.015],.005)
    polished.box(0xedebe0,[s*.134,.401,2.067],[.068,.005,.006])
    // Hatch reveal and lower reflector assemblies.
    trim.wire(0x35151c,[[s*.684,.847,1.89],[s*.644,.771,1.987],[s*.611,.661,2.017],[s*.551,.579,2.038],[s*.432,.558,2.055],[0,.554,2.072]],.0032)
    for(const x of [.347,.676]){
      const z=x<.5?2.053:2.014
      trim.ball(0x4a1e28,[x*s,.479,z],[.015,.015,.007])
      trim.ball(0x8f1421,[x*s,.479,z+.003],[.012,.012,.007])
    }
    trim.wire(recess,[[s*.451,.421,2.052],[s*.554,.42,2.038],[s*.749,.394,1.994]],.019)
    trim.wire(0xf33429,[[s*.459,.421,2.067],[s*.554,.42,2.049],[s*.744,.394,2.009]],.009)
    polished.wire(0xaebaca,[[s*.301,.391,2.061],[s*.443,.381,2.049],[s*.669,.354,2.011],[s*.788,.321,1.971]],.004)
    // Split rear diffuser with a machined edge on each exhaust outlet.
    trim.ball(recess,[s*.495,.298,2.018],[.117,.057,.03])
    polished.ball(metal,[s*.495,.299,2.031],[.103,.048,.028])
    trim.ball(0x0b0d0e,[s*.495,.3,2.043],[.093,.039,.026])
    for(const x of [.088,.224,.353])trim.box(0x1e242a,[s*x,.205,1.969],[.017,.106,.158],.005,[.24,0,0])
  }
  trim.bake(shell,.21,.4)
  polished.bake(shell,.74,.217)
  const reverse=new THREE.MeshBasicMaterial({color:0xeaf5ff})
  for(const s of sides){
    const lamp=new THREE.Mesh(new RoundedBoxGeometry(.086,.012,.018,1,.004),reverse)
    lamp.position.set(.39*s,.42,2.065)
    lamp.rotation.y=s*.118
    shell.add(lamp)
  }
  return {glow,reverse}
}

function instrumentTrim(shell:THREE.Group,steering:THREE.Group){
  const panel=new Parts(),buttons=new Parts()
  for(const s of sides){
    // Floating dashboard vents and machined adjusters.
    const mount:[number,number,number]=[-.5,-s*.368,0]
    const x=.319*s,z=-1.175
    panel.box(0x161c22,[x,.789,z],[.232,.085,.074],.024,mount)
    panel.box(0x3e4650,[x-s*.01,.786,z+.031],[.214,.067,.021],.01,mount)
    panel.box(0x080d12,[x-s*.012,.783,z+.041],[.205,.056,.016],.008,mount)
    for(let j=-1;j<=1;j++){
      panel.box(0x656d74,[x-s*.014,.78+j*.014,z+.052+j*.007],[.19,.003,.011],.001,mount)
    }
    panel.box(0xd4d6db,[x-s*.011,.78,z+.061],[.041,.008,.015],.003,mount)
    // Steering spoke controls and polished wheel badge.
    buttons.box(0x35383e,[s*.066,.007,.031],[.053,.034,.011],.006)
    for(let j=0;j<3;j++){
      buttons.box(0x12171c,[s*(.05+j*.015),.009,.04],[.013,.022,.008],.002)
      buttons.box(j===1?0xf4e3d8:0x8eacbc,[s*(.05+j*.015),.011,.046],[.006,.002,.001])
    }
    buttons.wire(0xcad4d7,[[0,.006,.062],[s*.008,.002,.061],[s*.022,.012,.059],[s*.011,.009,.06]],.0019)
  }
  panel.bake(shell,.25,.394)
  buttons.bake(steering,.36,.31)
}

function createCar(): Vehicle {
  const root=new THREE.Group()
  const shell=pivot(root)
  const cockpit=pivot(shell,0,1.022,-.169)
  cockpit.name='cockpit'
  const steering=pivot(shell,-.00078,.67157,-.66856)
  const poseDriver=carDriver(shell,steering)
  const dash=cockpitDisplay()
  const tail=new THREE.MeshBasicMaterial({color:0xff2613})
  const {glow,reverse}=rearFascia(shell,tail)
  instrumentTrim(shell,steering)
  const lamps=new THREE.MeshBasicMaterial({color:0xc9f0ff})
  const signal=new THREE.MeshBasicMaterial({color:0x63241c})
  const wheels:{axle:THREE.Group,wheel:THREE.Group,side:number,front:boolean,key:string}[]=[]
  for(const front of [true,false])for(const side of sides){
    const key=(front?'front':'rear')+(side>0?'Right':'Left')
    const axle=pivot(root,side*(front?.830:.835),tyreRadius,front?-1.197:1.473)
    const wheel=pivot(axle)
    wheels.push({axle,wheel,side,front,key})
  }
  // The GLB and Meshopt decoder are included in the offline build. GLTFLoader
  // holds DefaultLoadingManager open until textures and compressed meshes finish.
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const installDistance=carDistance(loader,shell,wheels,{tail,lamps,signal})
  loader.load(carUrl,({scene})=>{
    const parts=new Map<string,THREE.Object3D>()
    for(const obj of scene.children)parts.set(obj.name,obj)
    function part(name:string){
      const node=parts.get(name)
      if(!node)throw new Error('Missing car component '+name)
      return node
    }
    for(const {wheel,axle,key} of wheels){
      wheel.add(part(key+'Wheel'))
      axle.add(part(key+'Caliper'))
    }
    steering.add(part('steering'))
    shell.add(part('body'))
    const paints=new Set<THREE.MeshStandardMaterial>()
    for(const part of parts.values())part.traverse(obj=>{
      if(!(obj instanceof THREE.Mesh))return
      const m=obj.material as THREE.MeshStandardMaterial
      obj.castShadow=m.name!=='Glass'&&m.name!=='Brakelight'&&m.name!=='Headlight'
      obj.receiveShadow=m.name!=='Glass'
      if(m.name==='Dashboard')obj.material=dash.material
      if(m.name==='Headlight')obj.material=lamps
      if(m.name==='Brakelight')obj.material=tail
      if(m.name==='Signallight')obj.material=signal
      if(paints.has(m))return
      paints.add(m)
      const finish=(color:number,metalness:number,roughness:number)=>{
        m.color.setHex(color);m.metalness=metalness;m.roughness=roughness
      }
      switch(m.name){
        case 'Paint 1 Carmine':
          finish(0xc51427,.62,.218)
          if(m instanceof THREE.MeshPhysicalMaterial){m.clearcoat=1;m.clearcoatRoughness=.119}
          m.normalScale.setScalar(.153)
          m.aoMapIntensity=.48
          break
        case 'Paint 2 Carmine':
          finish(0x252d38,.55,.26)
          if(m instanceof THREE.MeshPhysicalMaterial){m.clearcoat=.91;m.clearcoatRoughness=.132}
          m.normalScale.setScalar(.12)
          break
        case 'Glass':
          finish(0x1a3646,.22,.098)
          m.depthWrite=false;m.transparent=true;m.opacity=.68;m.side=THREE.FrontSide
          break
        case 'Graphite':finish(0x1c2126,.1,.49);break
        case 'Interior 3 Carmine':finish(0x9e271e,.025,.52);break
        case 'Interior 1':case 'Interior 2':case 'Panel Sides':finish(0x272e37,.06,.55);break
        case 'Rim1':finish(0x949aa5,.68,.257);break
        case 'Rim2':finish(0xe1e8eb,.9,.157);break
        case 'Brake':finish(0xe63219,.45,.245);break
        case 'Tireside':finish(0x1e2126,.04,.67);break
        case 'Tiretread':finish(0x24272c,.065,.65);break
      }
    })
    installDistance(parts)
  })

  let lastSpeed=0, rack=0, load=0, pedal=0
  function update(dt:number,speed:number,steer:number,braking:boolean,firstPerson=false,parked=false) {
    const target=parked ? 0 : steer*.55/(1+.007*speed*speed)
    rack=THREE.MathUtils.damp(rack,target,23,dt)
    if(Math.abs(rack)<.0001)rack=0
    const curve=Math.tan(rack)/wheelbase
    for(const w of wheels){
      const ratio=1-w.side*Math.abs(w.axle.position.x)*curve
      const turn=w.front?Math.atan(wheelbase*curve/ratio):0
      w.wheel.rotation.x=(w.wheel.rotation.x-dt*speed*ratio/(tyreRadius*Math.cos(turn)))%tau
      w.axle.rotation.y=-turn
    }
    const angle=-rack*1.79
    const moved=angle!==steering.rotation.z||!dt
    steering.rotation.z=angle
    poseDriver(parked,firstPerson,moved)
    const acceleration=dt>0 ? THREE.MathUtils.clamp((speed-lastSpeed)/dt,-11,11) : 0
    lastSpeed=speed
    load=THREE.MathUtils.damp(load,parked?0:acceleration,10,dt)
    shell.rotation.z=THREE.MathUtils.damp(shell.rotation.z,.031*Math.tanh(curve*speed*speed/9),8,dt)
    shell.rotation.x=THREE.MathUtils.damp(shell.rotation.x,.0021*load,11,dt)
    pedal=THREE.MathUtils.damp(pedal,braking&&!parked?1:0,26,dt)
    tail.color.setRGB(parked?.26:1.3+pedal*1.94,.013+.12*pedal,.005+.044*pedal)
    glow.visible=!firstPerson&&!parked
    glow.material.opacity=.33+.55*pedal
    reverse.color.setHex(speed<-.01&&!parked?0xeaf5ff:0x747678)
    lamps.color.setScalar(parked?.18:1.3)
    dash.update(speed,braking,parked)
  }
  update(0,0,0,false)
  return {root,update}
}
