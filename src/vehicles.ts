import * as THREE from 'three'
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
  const wheel = new Parts()
  // 700C wheel with gum sidewalls and a recessed aero rim.
  wheel.ring(rubber, [0,0,0], .327, .021, 64, 12)
  for (const s of sides) {
    wheel.ring(0xbc8651, [s*.0175,0,0], .321, .0037, 64)
    wheel.ring(0xd6ae77, [s*.0168,0,0], .316, .0036, 64)
    wheel.ring(graphite, [s*.008,0,0], .306, .009, 64)
    wheel.ring(alloy, [s*.014,0,0], .31, .0015, 64)
    wheel.rod(graphite, [0,0,0], [s*.049,0,0], .014, .01)
    wheel.rod(rubber, [s*.025,0,0], [s*.029,0,0], .026, .026, 20)
    wheel.rod(alloy, [s*.047,0,0], [s*.059,0,0], .008)
  }
  wheel.ring(0x242935, [0,0,0], .295, .011, 64)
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
  wheel.bake(axle, .25, .57)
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
  frame.ball(rubber,[0,.945,.3],[.087,.031,.105])
  frame.ball(graphite,[0,.943,.209],[.044,.023,.119])
  frame.ball(0x11161a,[0,.938,.277],[.08,.022,.119])
  frame.box(rubber, [0,.868,.277], [.061,.039,.048], .012)
  frame.box(0x850d19, [0,.869,.301], [.052,.028,.014], .006)
  const emitter = new THREE.Mesh(new RoundedBoxGeometry(.043,.018,.011, 1,.006),
    new THREE.MeshStandardMaterial({color:0xff2839, emissive:0xfc0010}))
  emitter.position.set(0,.869,.308)
  parent.add(emitter)
  // Chain, chainring, and rear derailleur.
  frame.ring(graphite,[.057,.302,.111], .084,.007)
  frame.ring(alloy,[.057,.302,.111], .091,.003)
  for (let i = 0; i < 5; i++) {
    const a = i*tau/5
    frame.rod(graphite,[.056,.302,.111],[.056,.302+.084*Math.sin(a),.111+.084*Math.cos(a)],.012,.007,6)
  }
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
  return emitter.material
}

// The fork and controls rotate together around the headset.
function handlebars(parent: THREE.Group) {
  const steer = pivot(parent, 0,.87,-.406)
  const fork = pivot(steer, 0,-.87,.406)
  const bar = new Parts()
  bar.rod(rubber, [-.041,.688,-.454],[.041,.688,-.454],.029)
  bar.rod(graphite, [0,.674,-.457],[0,.715,-.449],.025)
  bar.rod(graphite, [0,.925,-.391],[0,.96,-.493],.021,.017)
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
  bar.bake(fork,.23,.44)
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
  mesh.castShadow = mesh.receiveShadow = true
  mesh.frustumCulled = false
  parent.add(mesh)
  const direction = v(), first = v(), second = v(), tangent = v(), joint = v(), center = v()
  const across = v(), front = v(), right = v(1,0,0)
  const pole = isLeg ? v(side*.04,0,-1) : v(side*.46,-.9,.9)
  const a = isLeg ? .435 : .326, b = isLeg ? .428 : .294
  return (start: THREE.Vector3, end: THREE.Vector3) => {
    // Analytic two-link inverse kinematics with a pole for elbow or knee direction.
    const length = direction.subVectors(end,start).length()
    direction.normalize()
    const x = (a*a-b*b+length*length)/(2*length)
    const h = Math.sqrt(Math.max(0,a*a-x*x))
    front.copy(pole).addScaledVector(direction,-direction.dot(pole)).normalize()
    joint.copy(start).addScaledVector(direction,x).addScaledVector(front,h)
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
  arm.bake(crank,.3,.44)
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
  fingers.ball(skin,[side*.253,1.032,-.449],[.049,.028,.053],[0,-side*.21,0])
  for (let n=0; n<4; n++) {
    const x = side*(.223+n*.019)
    fingers.wire(skin,[[x,1.026,-.447],[x,1.037,-.479+n*.004],[x,1.018,-.486+n*.004],[x,1.001,-.481+n*.004]],.0107)
  }
  fingers.ball(skin,[side*.213,1.007,-.447],[.015,.016,.027])
  if (side < 0) {
    fingers.rod(rubber,[-.248,1.044,-.406],[-.248,1.059,-.383],.032)
    fingers.box(graphite,[-.249,1.074,-.406],[.043,.014,.037],.006,[.68,0,0])
    fingers.box(0x39646d,[-.249,1.081,-.412],[.034,.009,.028],.004,[.68,0,0])
  }
  fingers.bake(fork)
  const shoulder = v(), wrist = v()
  return (torso: THREE.Group, steering: THREE.Group) => {
    shoulder.set(side*.173,.448,-.004).applyQuaternion(torso.quaternion).add(torso.position)
    wrist.set(side*.251,1.036,-.422).sub(steering.position).applyQuaternion(steering.quaternion).add(steering.position)
    arm(shoulder,wrist)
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
    [.101,.147,.084,.188],[.248,.15,.081,.185],[.377,.148,.077,.182],
    [.432,.14,.072,.181],[.465,.119,.062,.181],[.489,.085,.048,.179],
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
  bag.box(trim,[0,.355,.262],[.122,.064,.01],.005,[.038,0,0])
  bag.bake(parent,.02,.82)
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#202c37'
  ctx.fillRect(0,0,256,128)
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
  body.bake(torso,.01,.87)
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
  const lamp = bicycleFrame(bike)
  const { steer, fork } = handlebars(bike)
  const front = bicycleWheel(fork,true)
  const rear = bicycleWheel(bike,false)
  const person = pivot(bike), hands = pivot(fork)
  const body = riderBody(person)
  const head = riderHead(person)
  const legs = sides.map(s => pedalAndLeg(bike,person,s))
  const arms = sides.map(s => riderArm(person,hands,s))
  // Chest-mounted first-person view keeps the rider’s hands and controls in frame.
  const cockpit = pivot(bike,0,1.355,.018)
  cockpit.name = 'cockpit'
  let phase = .65, lean = 0, steering = 0, posed = false, cadence = 0
  function update(dt: number, speed: number, input: number, braking: boolean, firstPerson = false, parked = false) {
    person.visible = hands.visible = !parked
    head.visible = body.visible = !firstPerson
    const moving = Math.min(1,Math.abs(speed)/4)
    const spin = dt*speed/.348
    const previousPhase = phase, previousSteering = steering
    const pitch = body.rotation.x, roll = body.rotation.z
    rear.rotation.x = front.rotation.x = (rear.rotation.x-spin)%tau
    // A freewheel lets the rider stop pedalling before the wheels come to rest.
    const rate = braking || parked ? 0 : THREE.MathUtils.clamp(speed/(.348*2.95),-11,11)
    cadence = THREE.MathUtils.damp(cadence,rate,rate ? 16 : 11,dt)
    if (Math.abs(cadence)<.012) cadence=0
    phase = (phase + cadence*dt)%tau
    lean = THREE.MathUtils.damp(lean,-input*moving*.275,7,dt)
    steering = THREE.MathUtils.damp(steering,-input*(.275-.16*moving),13,dt)
    bike.rotation.z = parked ? -.105 : lean
    steer.rotation.y = steering
    lamp.emissiveIntensity = parked ? 0 : braking ? 3 : .37
    body.rotation.set(-.557 + .009*moving*Math.cos(phase*2),steering*.27,.028*moving*Math.sin(phase)-lean*.14)
    head.rotation.set(-.03,steering*.64,-lean*.36)
    head.position.y = 1.631+.004*moving*Math.cos(phase*2)
    if (phase !== previousPhase || !posed) {
      legs[0](phase+Math.PI)
      legs[1](phase)
    }
    if (!posed || pitch !== body.rotation.x || roll !== body.rotation.z || previousSteering !== steering) {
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
    const z = Math.abs((row-95.5)*length/192)
    for (let col=0; col<96; col++) {
      const x = Math.abs((col-47.5)*width/96)
      // Broad penumbra, dark sill, then the four small tyre contact patches.
      const body = car
        ? .33*Math.exp(-((x/1.18)**3+(z/2.30)**4)) + .48*Math.exp(-((x/.93)**6+(z/1.98)**8))
        : .19*Math.exp(-((x/.44)**2+(z/.79)**4)) + .14*Math.exp(-((x/.182)**2+(z/.71)**4))
      const tread = car
        ? .51*Math.exp(-(((x-.784)/.195)**2+((z-1.3)/.24)**2))
        : .72*Math.exp(-((x/.083)**2+((z-.53)/.181)**2))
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
  vehicle.root.add(contactShadow(car))
  return vehicle
}

function createCar() {
  const root = new THREE.Group()
  const shell = new THREE.Group()
  root.add(shell)
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
  type P = THREE.Vector3
  type Material = THREE.Material
  const {sin, cos, PI, abs, sqrt, exp} = Math
  const mix = THREE.MathUtils.lerp
  // A satin pearl base under a thin glossy lacquer gives two different
  // highlight widths. The glazing reflects independently of the painted shell.
  const paint = new THREE.MeshPhysicalMaterial({
    vertexColors:true, metalness:.35, roughness:.305, clearcoat:.92, clearcoatRoughness:.138
  })
  const satin = new THREE.MeshStandardMaterial({vertexColors:true, metalness:.09, roughness:.58})
  const chrome = new THREE.MeshStandardMaterial({vertexColors:true, metalness:.83, roughness:.151})
  const glass = new THREE.MeshPhysicalMaterial({
    vertexColors:true, metalness:.28, roughness:.118, transparent:true, opacity:.77, depthWrite:false,
    ior:1.55, specularIntensity:1, clearcoat:.63, clearcoatRoughness:.091
  })
  const light = new THREE.MeshBasicMaterial({vertexColors:true})
  const tail = new THREE.MeshBasicMaterial({vertexColors:true})
  const stop = new THREE.MeshBasicMaterial({vertexColors:true})
  const pearl = 0xeeeae1, black = 0x12181e, grey = 0x3b434a, alloy = 0xf4f6ff

  // Bake all rigid trim and panels into one draw per finish. Moving assemblies
  // (the wheel, steering knuckles, etc.) have their own local coordinates.
  const parts = new Map<THREE.Group, Map<Material, THREE.BufferGeometry[]>>()
  let parent = shell
  function put(geo:THREE.BufferGeometry, mat:Material, tint:number) {
    const count = geo.getAttribute('position').count
    if(!geo.index) geo.setIndex(Array.from({length:count},(_,i)=>i))
    geo.deleteAttribute('uv')
    const color = new THREE.Color(tint)
    const colors = new Float32Array(3*count)
    const pos=geo.getAttribute('position')
    const normal=geo.getAttribute('normal')
    for(let i=0;i<count;i++) {
      const y=pos.getY(i), z=pos.getZ(i)
      let tone=1
      if (mat===paint && tint===pearl) {
        // Local ambient occlusion beneath the sills, rear lip and wheel flares.
        const arch=abs(Math.hypot(abs(z)-1.3,y-.335)-.382)
        const archShade=abs(pos.getX(i))>.77 ? .31*exp(-arch*29) : 0
        const lipShade=z>1.84 ? .27*exp(-abs(y-.848)*23) : 0
        const under=.34*exp(-Math.max(0,y-.168)*5.6)
        tone=(1-under)*(1-archShade)*(1-lipShade)*(1+.115*normal.getY(i))
      } else if (mat===glass) {
        tone=.48+.58*sin(PI*THREE.MathUtils.clamp((y-.858)/.66,0,1))
      }
      colors[i*3]=color.r*tone
      colors[i*3+1]=color.g*tone
      colors[i*3+2]=color.b*tone
    }
    geo.setAttribute('color',new THREE.BufferAttribute(colors,3))
    if(!parts.has(parent)) parts.set(parent,new Map())
    const batch = parts.get(parent)!
    if(!batch.has(mat)) batch.set(mat,[])
    batch.get(mat)!.push(geo)
  }
  function box(c:P, w:number, h:number, d:number, mat:Material, color:number, rx=0, ry=0, rz=0) {
    put(new THREE.BoxGeometry(w,h,d).rotateX(rx).rotateY(ry).rotateZ(rz).translate(c.x,c.y,c.z),mat,color)
  }
  function oval(c:P,x:number,y:number,z:number,mat:Material,color:number) {
    put(new THREE.SphereGeometry(1,x<.06?9:16,x<.06?6:9).scale(x,y,z).translate(c.x,c.y,c.z),mat,color)
  }
  function line(points:P[], r:number, mat:Material, color:number, segments=points.length-1) {
    put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),segments,r,r>.014?6:4,false),mat,color)
  }
  function edge(fn:(u:number)=>P, r:number, mat:Material, color:number, n=20) {
    line(Array.from({length:n+1},(_,i)=>fn(i/n)),r,mat,color)
  }
  function panel(fn:(u:number,v:number)=>P, mat:Material, color:number, nx:number, ny:number, flip=false) {
    const points:P[]=[], indices:number[]=[]
    for(let j=0;j<=ny;j++) for(let i=0;i<=nx;i++) {
      const a = points.length
      points.push(fn(i/nx,j/ny))
      if(i<nx && j<ny) {
        const b=a+1,d=a+nx+1,c=d+1
        if(flip) indices.push(a,c,b,a,d,c)
        else indices.push(a,b,c,a,c,d)
      }
    }
    const geo = new THREE.BufferGeometry().setFromPoints(points).setIndex(indices)
    geo.computeVertexNormals()
    put(geo,mat,color)
  }

  // The waistline and track are shared by the door skins, fenders and bumpers.
  const axle = 1.30, end = 1.856
  const belt = (z:number) => .967+.044*z-.030*Math.max(0,-z-.98)**2
  const track = (z:number) => .893+.023*exp(-(((abs(z)-axle)/.46)**2))-.069*(Math.max(0,abs(z)-1.46)/.4)**2
  const sideX = (z:number,y:number) => {
    const h = Math.max(0,belt(z)-y)
    return track(z)-.045*exp(-34*h)+.008*exp(-(((h-.066)/.049)**2))-.011*exp(-(((h-.14)/.029)**2))
       -.024*exp(-(((y-.357)/.145)**2))-.026*exp(-Math.max(0,y-.168)*27)
  }
  function side(s:number,z:number,y:number,offset=0) {
    return V(s*(sideX(z,y)+offset),y,z)
  }
  function bumper(s:number,u:number,y:number,offset=0) {
    const depth = (s>0?.205:.234)-.024*exp(-(((y-.565)/.09)**2))-.045*exp(-(((y-.166)/.087)**2))
    return V(u*sideX(s*end,y), y, s*(end+depth*sqrt(Math.max(0,1-abs(u)**5))+offset))
  }
  // Wrap horizontal strips around the compound curvature of the nose and tail.
  function strip(s:number,a:number,b:number,low:(t:number)=>number,high:(t:number)=>number,
                 offset:number,mat:Material,tint:number,n=32) {
    panel((t,v)=>bumper(s,mix(a,b,t),mix(low(t),high(t),v),offset),mat,tint,n,Math.max(1,Math.ceil((high(.5)-low(.5))/.088)),s*(b-a)<0)
  }

  const lower:P[]=[]
  const run = (a:number,b:number,n:number) => {
    for(let k=0;k<n;k++) lower.push(V(0,.17,mix(a,b,k/n)))
  }
  for(const z of [-axle,axle]) {
    run(z<0?-end:-axle+.398,z-.398,z<0?8:36)
    for(let i=0;i<=32;i++) lower.push(V(0,.335+.383*sin(PI*i/32),z-.383*cos(PI*i/32)))
  }
  run(axle+.398,end,8)
  lower.push(V(0,.17,end))

  for(const s of [-1,1]) {
    panel((u,v)=>{
      const p = lower[Math.round(u*(lower.length-1))]
      return side(s,p.z,mix(p.y,belt(p.z),v))
    },paint,pearl,lower.length-1,23,s>0)
    panel((u,v)=>bumper(s,2*u-1,mix(.17,belt(s*end),v)),paint,pearl,60,26,s<0)
    for(const z of [-axle,axle]) {
      const arch = (t:number,r:number) => side(s,z-r*cos(PI*t),.335+r*sin(PI*t),.003)
      panel((u,v)=>arch(u,.382+.019*v),paint,pearl,32,2,s>0)
      panel((u,v)=>arch(u,.382).add(V(-s*.292*v,0,0)),satin,black,32,1,s<0)
      edge(t=>arch(t,.381),.009,satin,black,32)
      edge(t=>arch(t,.397),.0032,paint,0xf4f5fc,32)
      for(const dir of [-1,1]) {
        const a = arch(dir<0?0:1,.382), b = side(s,z+dir*.398,.17)
        line([a,b],.009,satin,black)
        panel((u,v)=>a.clone().lerp(b,u).add(V(-s*.292*v,0,0)),satin,black,1,1,s*dir>0)
      }
    }
    box(V(s*.855,.162,0),.095,.061,1.806,satin,black)
    box(V(s*.902,.181,0),.009,.014,1.785,chrome,alloy)
    box(V(s*.766,.283,0),.175,.235,1.809,satin,black)
    for(const [a,b] of [[-.872,-.835],[.154,.137],[1.235,1.211]]) {
      const y0 = a>1 ? .714 : .199
      edge(t=>side(s,mix(b,a,t)+(a>1?.015:-.034)*sin(PI*t),mix(y0,belt(a),t),.002),.004,satin,grey,20)
    }
    for(const z of [-.001,1.016]) {
      const y=belt(z)-.118
      oval(side(s,z,y,.002),.014,.027,.103,satin,grey)
      oval(side(s,z,y+.01,.016),.022,.019,.097,paint,pearl)
      box(side(s,z+.057,y+.01,.037),.006,.01,.027,satin,black)
    }
  }
  box(V(0,.208,0),1.27,.089,3.83,satin,black)
  box(V(0,.461,.078),1.466,.414,1.75,satin,black)

  // A common set of rails gives the windscreen, glazing, pillars and roof
  // precisely coincident boundaries. Side glass renders only from outside.
  const front = -.926
  const roofEdge = (r:number) => V(.653+.031*sin(PI*r),1.431+.047*sin(PI*r),mix(-.096,1.455,r))
  function windowSide(s:number,r:number,t:number) {
    const z = mix(front,end,r)
    const p = side(1,z,belt(z)).lerp(roofEdge(r),t)
    p.x = s*(p.x+.028*sin(PI*t))
    return p
  }
  function roof(u:number,r:number,d=0) {
    const p=roofEdge(r)
    return V(u*p.x,p.y+.042*(1-u*u)+d,p.z+mix(-.183,.042,r)*(1-u*u))
  }
  function screen(s:number,u:number,t:number,d=0) {
    const p=windowSide(1,s<0?0:1,t), k=1-u*u
    const inset = s<0 ? -.204*k : bumper(1,u,belt(end)).z-end
    const z=p.z+mix(inset,(s<0?-.183:.042)*k,t)+s*(.028*sin(PI*t)*k+d)
    return V(u*p.x,p.y+mix(s<0?.033:0,.042,t)*k,z)
  }
  panel((u,r)=>{
    u=u*2-1
    const nose = bumper(-1,u,belt(-end)), base = screen(-1,u,0)
    const p = nose.clone().lerp(base,r)
    const z=mix(-end,front,r)
    p.x=u*sideX(z,belt(z))
    p.y=belt(z)+.033*r*(1-u*u)+.047*sin(PI*r)*(1-u*u)
       +.026*sin(PI*r)*exp(-(((abs(u)-.728+.131*r)/.078)**2))
    return p
  },paint,pearl,56,20,true)

  panel((u,r)=>roof(u*2-1,r),paint,pearl,32,26,true)
  panel((u,r)=>roof((u*2-1)*.898,.025+r*.842,.005),paint,black,28,24,true)
  panel((u,r)=>roof((u*2-1)*.86,.042+r*.798,.008),paint,0x233642,28,24,true)
  for(const s of [-1,1]) {
    edge(r=>roof(s*.949,r,.002),.007,satin,black,24)
    const frame = (a:number,b:number,c:number,d:number,mat:Material,tint:number) =>
      panel((u,v)=>screen(s,mix(a,b,u),mix(c,d,v)),mat,tint,24,8,s<0)
    frame(-1,-.92,0,1,paint,pearl)
    frame(.92,1,0,1,paint,pearl)
    frame(-.92,.92,0,.073,satin,black)
    frame(-.92,.92,.929,1,satin,black)
    frame(-.92,.92,.073,.929,glass,0x294050)
    edge(t=>screen(s,-.92,t),.013,satin,black)
    edge(t=>screen(s,.92,t),.013,satin,black)
    const pillar = (a:number,b:number,c:number,d:number,mat:Material,tint:number) =>
      panel((u,v)=>windowSide(s,mix(a,b,u),mix(c,d,v)),mat,tint,12,10,s>0)
    pillar(0,.036,0,1,paint,pearl)
    pillar(.036,.052,0,1,satin,black)
    pillar(.052,.381,.065,.942,glass,0x233947)
    pillar(.381,.44,0,1,satin,black)
    pillar(.44,.787,.065,.942,glass,0x233947)
    pillar(.787,.805,0,1,satin,black)
    pillar(.805,.872,.065,.942,glass,0x15232d)
    pillar(.872,.889,0,1,satin,black)
    pillar(.889,1,0,1,paint,pearl)
    pillar(.052,.872,0,.065,satin,black)
    pillar(.052,.872,.942,1,satin,black)
    edge(t=>windowSide(s,.037+.86*t,.012),.007,chrome,alloy)
    edge(t=>side(s,mix(-.863,1.557,t),belt(mix(-.863,1.557,t))-.061,.002),.0031,paint,0xfcfcf7,48)
    edge(t=>windowSide(s,.037+.86*t,.977),.008,satin,black)
    edge(t=>windowSide(s,.389,t),.004,paint,grey)

    line([V(s*.782,1.012,-.65),V(s*.884,1.05,-.649),V(s*.983,1.07,-.638)],.034,satin,black)
    oval(V(s*.782,1.012,-.65),.039,.039,.039,satin,black)
    oval(V(s*.99,1.079,-.642),.134,.075,.093,satin,black)
    oval(V(s*.99,1.1,-.658),.135,.061,.085,paint,pearl)
    oval(V(s*.991,1.079,-.569),.112,.057,.022,chrome,0xb1c8d4)
    edge(t=>V(s*(.975+.148*sin(t*1.485)),1.088,-.659-.084*cos(t*1.485)),.007,light,0xffe3ab)
  }

  // Recessed rear lamps, continuous light bar, roof spoiler and wiper.
  strip(1,-.978,.978,t=>.871-.008*(2*t-1)**2,t=>.968+.022*(2*t-1)**2,.009,paint,black,68)
  strip(1,-.951,.951,t=>.925+.021*(2*t-1)**2,t=>.942+.021*(2*t-1)**2,.018,tail,0xff3520,68)
  strip(1,-.951,.951,t=>.934+.021*(2*t-1)**2,t=>.938+.021*(2*t-1)**2,.019,tail,0xff876d,68)
  // A soft lens halo follows the curved light bar. Keep it on the lamp itself
  // so it cannot shine through the vehicle in the driver's view.
  const haloPixels=new Uint8Array(64*64*4)
  for(let j=0;j<64;j++)for(let i=0;i<64;i++){
    const u=(i-31.5)/32, v=(j-31.5)/32
    const core=.53*exp(-v*v*35), fringe=.47*exp(-v*v*3.8)
    haloPixels.set([255,255,255,255*(core+fringe)*(1-u**18)*(.54+.46*u*u)],4*(j*64+i))
  }
  const haloMap=new THREE.DataTexture(haloPixels,64,64)
  haloMap.magFilter=haloMap.minFilter=THREE.LinearFilter
  haloMap.needsUpdate=true
  const haloMat=new THREE.MeshBasicMaterial({
    map:haloMap,color:0xff2511,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending
  })
  const haloGeo=new THREE.PlaneGeometry(1,1,40,6)
  const pts=haloGeo.getAttribute('position')
  for(let i=0;i<pts.count;i++){
    const u=2*pts.getX(i)
    const p=bumper(1,u,.935+.018*u*u+.27*pts.getY(i),.031)
    pts.setXYZ(i,p.x,p.y,p.z)
  }
  const halo = new THREE.Mesh(haloGeo,haloMat)
  shell.add(halo)
  for(const s of [-1,1]) {
    strip(1,.49*s,.99*s,t=>.866-.086*t,t=>.98+.013*t,.014,paint,0x570b19)
    strip(1,.49*s,.99*s,t=>.872-.056*t,t=>.971+.013*t,.019,paint,black)
    strip(1,.41*s,.983*s,t=>.928+.015*t,t=>.962+.014*t,.025,tail,0xff4134)
    strip(1,.612*s,.982*s,t=>.875-.055*t,t=>.888-.041*t,.022,tail,0xff4b36)
    strip(1,.953*s,.983*s,t=>.822-.004*t,t=>.96-.003*t,.025,tail,0xff5147)
    strip(1,.626*s,.83*s,t=>.888-.019*t,t=>.903-.019*t,.023,chrome,0xd4ebf2)
    for(let i=0;i<3;i++) {
      const u=.84+i*.038
      strip(1,u*s,(u+.023)*s,t=>.874-.012*t,()=>.916,.022,tail,0xff4b34,4)
    }
    panel((t,v)=>side(s,end-.226*t,mix(.804+.126*t,.982-.018*t,v),.009),paint,0x631221,16,4,s<0)
    edge(t=>side(s,end-.226*t,.959-.012*t,.017),.013,tail,0xff5143)
    panel((u,v)=>bumper(1,.988*s,mix(.783,.993,v),.014)
      .lerp(side(s,end,mix(.804,.982,v),.009),u),paint,0x631221,4,3,s<0)
    line([bumper(1,.976*s,.958,.025),side(s,end,.959,.017)],.013,tail,0xff5143)
    edge(t=>bumper(1,s*(.835-.065*t),1.044-.055*t,.004),.004,satin,grey)
    edge(t=>bumper(1,s*(.823-.095*t),.784-.243*t,.004),.004,satin,grey)
    edge(t=>bumper(1,s*.728*t,.52+.021*t*t,.004),.004,satin,grey)
    edge(t=>bumper(1,s*.997*t,.49+.024*t*t,.006),.008,paint,0xc6c8c5,40)
    edge(t=>screen(1,.888*s,t,.005),.004,satin,grey)
  }
  // Tiny recessed parking sensors, edge of the hatch and two plate lamps.
  for(const s of sides){
    for(const x of [.47,.838]){
      const p=bumper(1,x*s,.474,.008)
      oval(p,.016,.016,.006,satin,grey)
      oval(p.clone().add(V(0,0,.004)),.012,.012,.005,paint,pearl)
    }
    box(V(s*.191,.708,2.069),.071,.01,.021,satin,grey)
    box(V(s*.191,.704,2.077),.048,.005,.014,light,0xfff2d4)
    edge(t=>bumper(1,.895*s*t,.858-.007*t,.009),.0029,chrome,0xacb3bc)
  }
  panel((u,v)=>{
    u=2*u-1
    return V(u*(.697-.018*v),1.461+.051*(1-u*u)+.022*sin(PI*v)-.013*v,1.413+.252*v+.048*(1-u*u))
  },paint,pearl,28,8,true)
  panel((u,v)=>{
    u=2*u-1
    return V(.679*u,1.449+.051*(1-u*u)-.043*v,1.664+.048*(1-u*u)-.012*v)
  },paint,pearl,28,2,true)
  panel((u,v)=>{
    u=2*u-1
    return V(.679*u,1.407+.051*(1-u*u)-.014*(1-v),1.486+.166*v+.048*(1-u*u))
  },satin,black,28,2)
  edge(t=>V(.68*(t-.5),1.45+.006*sin(PI*t),1.701+.006*sin(PI*t)),.011,stop,0xff3e32)
  for(let j=1;j<9;j++) edge(t=>screen(1,1.79*t-.895,.093+j*.086,.004),.001,satin,0x584842,28)
  line([screen(1,.048,.086,.022),screen(1,-.136,.128,.025),screen(1,-.444,.157,.024)],.011,satin,black,12)
  edge(t=>screen(1,-.672+.545*t,.176,.024),.008,satin,black)
  oval(screen(1,.041,.094,.02),.034,.028,.024,satin,grey)
  oval(V(0,1.512,1.174),.049,.045,.109,satin,black)
  line([V(0,1.518,1.104),V(0,1.607,1.229),V(0,1.529,1.245)],.021,satin,black,7)

  // Black valance, polished outlets and finned diffuser.
  strip(1,-.982,.982,()=>.161,t=>.427-.147*(2*t-1)**4,.012,satin,black,56)
  strip(1,-.978,.978,t=>.387-.147*(2*t-1)**4,t=>.397-.147*(2*t-1)**4,.025,chrome,alloy,56)
  for(const s of [-1,1]) {
    strip(1,s*.677,s*.97,t=>.423-.064*t,t=>.447-.039*t,.012,paint,0xa40f19)
    strip(1,s*.735,s*.958,t=>.429-.049*t,t=>.442-.038*t,.018,light,0xf33a2a)
    oval(V(.573*s,.263,2.066),.116,.054,.029,chrome,alloy)
    oval(V(.573*s,.263,2.077),.107,.044,.029,satin,0x080b0c)
    for(const x of [.124,.32]) box(V(s*x,.206,1.999),.024,.141,.197,satin,grey,.22)
  }

  // Front fascia and LED running lights.
  strip(-1,-.756,.756,()=>.184,t=>.601-.189*(2*t-1)**4,.012,satin,black,56)
  strip(-1,-.975,.975,()=>.649,t=>.738+.055*(2*t-1)**2,.009,paint,black,64)
  for(let i=0;i<8;i++) {
    const w=.714-.019*i
    strip(-1,-w,w,()=>.236+i*.042,()=>.241+i*.042,.019,paint,grey)
  }
  for(const s of [-1,1]) {
    strip(-1,.414*s,.992*s,t=>.633-.034*t,t=>.746+.065*t,.015,paint,black)
    strip(-1,.457*s,.968*s,t=>.713+.065*t,t=>.736+.061*t,.023,light,0xe1f5ff)
    strip(-1,.947*s,.968*s,()=>.647,()=>.794,.025,light,0xeefaff)
    for(const u of [.649,.821]) {
      for(const k of [1,.79]) {
        panel((t,v)=>bumper(-1,u*s+.071*k*cos(t*2*PI)*v,.689+.039*k*sin(t*2*PI)*v,.027-.006*k),
          k===1?chrome:light,k===1?alloy:0xc6e9ff,20,2)
      }
    }
    strip(-1,.784*s,.95*s,t=>.231+.061*t,t=>.501+.035*t,.017,satin,black)
    strip(-1,.8*s,.928*s,t=>.435+.026*t,t=>.466+.022*t,.026,light,0xf8fcff)
    edge(t=>bumper(-1,.986*s*t,.173+.009*t,.015),.024,satin,black,40)
    edge(t=>screen(-1,s*(.068+.72*t),.04+.026*t,.019),.009,satin,black)
  }
  // Raised silver chevron emblem on a dark enamel insert.
  for(const s of [-1,1]) {
    const h=s>0?.789:.702
    const p=bumper(s,0,h,.027)
    oval(p,.086,.043,.015,chrome,alloy)
    oval(p.clone().add(V(0,0,s*.009)),.078,.036,.013,paint,black)
    line([V(-.052,h+.014,p.z+s*.024),V(-.022,h-.011,p.z+s*.024),V(0,h+.012,p.z+s*.024),
      V(.022,h-.011,p.z+s*.024),V(.052,h+.014,p.z+s*.024)],.006,chrome,alloy)
  }

  const plate = document.createElement('canvas')
  plate.width=768
  plate.height=164
  const ctx=plate.getContext('2d')!
  ctx.fillStyle='#f5f6ee'
  ctx.fillRect(0,0,768,164)
  ctx.fillStyle='#1657a2'
  ctx.fillRect(0,0,127,164)
  ctx.fillStyle='white'
  ctx.textAlign='center'
  ctx.font='bold 41px Arial'
  ctx.fillText('SRM',63,112)
  ctx.font='bold 44px Arial'
  ctx.fillText('✦',63,63)
  ctx.fillStyle='#111820'
  ctx.font='bold 126px Arial'
  ctx.fillText('CAMPUS',441,127)
  for(const x of [156,738]) {
    ctx.beginPath()
    ctx.arc(x,82,7,0,2*PI)
    ctx.fill()
  }
  const map = new THREE.CanvasTexture(plate)
  map.colorSpace=THREE.SRGBColorSpace
  map.anisotropy=4
  const plateMat = new THREE.MeshStandardMaterial({map,roughness:.4})
  for(const s of [-1,1]) {
    const z=s>0?2.082:-2.117, y=s>0?.636:.428
    box(V(0,y,z-s*.023),.558,.133,.045,satin,black)
    const face = new THREE.Mesh(new THREE.PlaneGeometry(.54,.115),plateMat)
    face.position.set(0,y,z+s*.001)
    if(s<0) face.rotation.y=PI
    shell.add(face)
  }

  // Right-hand-drive cabin. The camera marker is ahead of the driver's face.
  const cockpit = new THREE.Object3D()
  cockpit.name='cockpit'
  cockpit.position.set(.365,1.225,-.112)
  root.add(cockpit)
  const occupant = pivot(shell), seat = pivot(shell), sleeves = pivot(shell)
  // The free-look camera can turn through 360 degrees. Line the cabin all
  // around, with a glazed inset below the panoramic roof.
  const lining=0x3b4149
  panel((u,v)=>roof(2*u-1,.075*v,-.01),satin,lining,16,2)
  panel((u,v)=>roof(2*u-1,.775+.225*v,-.01),satin,lining,16,4)
  panel((u,v)=>roof(1.65*u-.825,.075+.7*v,-.01),glass,0x7ca7bd,16,10)
  panel((u,v)=>screen(-1,2*u-1,.92+.08*v),satin,lining,16,2)
  panel((u,v)=>screen(1,2*u-1,.91+.09*v),satin,lining,16,2,true)
  panel((u,v)=>screen(1,2*u-1,.11*v),satin,black,16,2,true)
  box(V(0,.886,1.463),1.545,.288,.71,satin,black)
  box(V(0,.716,.864),1.588,.168,.506,satin,0x202936)
  box(V(0,.914,1.047),1.432,.292,.117,satin,0x212935,.17)
  box(V(-.365,.681,-.016),.495,.122,.417,satin,0x1d2734)
  for(const s of [-1,1]) {
    box(V(s*.391,.927,.994),.498,.301,.11,satin,0x313d4c,.17)
    for(let i=-2;i<=2;i++) box(V(s*.391+i*.068,.93,.939),.004,.271,.011,satin,0x19232d,.17)
    box(V(s*.201,.825,.871),.062,.067,.047,satin,black)
    box(V(s*.201,.861,.871),.051,.014,.032,satin,0xb52b20)
    for(const z of [.25,1.16]) {
      parent=s>0 && z===.25 ? seat : shell
      oval(V(.365*s,.816,z),.264,.331,.096,satin,0x202835)
      oval(V(.365*s,1.153,z+.014),.137,.117,.089,satin,black)
    }
    parent=occupant
    oval(V(.365+s*.183,1.049,-.009),.076,.096,.112,satin,0x24405b)
    parent=shell
    panel((u,v)=>roof(s*(.825+.175*u),.075+.7*v,-.01),satin,lining,4,10,s<0)
    panel((u,v)=>windowSide(s,u,.94+.06*v),satin,lining,18,2,s<0)
    panel((u,v)=>windowSide(s,.379+.06*u,v),satin,black,4,8,s<0)
    panel((u,v)=>windowSide(s,.855+.145*u,v),satin,lining,4,8,s<0)
    panel((u,v)=>screen(1,s*(.91+.09*u),v),satin,lining,4,8,s>0)
    box(V(.789*s,.781,.156),.127,.245,1.879,satin,black)
    box(V(.782*s,.853,-.304),.113,.019,.154,chrome,alloy)
    box(V(.77*s,.732,-.086),.161,.058,.527,satin,grey)
    panel((u,v)=>side(s,mix(front,end,u),mix(.36,belt(mix(front,end,u)),v),-.019),satin,black,28,7,s<0)
    panel((u,v)=>windowSide(s,u,.012+.048*v),satin,black,12,2,s<0)
    panel((u,v)=>windowSide(s,u*.05,v),satin,black,3,8,s<0)
    panel((u,v)=>screen(-1,s*(.918+.082*u),v),satin,black,4,8,s<0)
    edge(t=>side(s,mix(-.94,.322,t),.925,-.07),.026,satin,black)
  }
  const skin=0x995f40
  parent=occupant
  oval(V(.365,.944,.066),.209,.248,.145,satin,0x284d67)
  oval(V(.365,1.233,.071),.097,.126,.104,satin,skin)
  oval(V(.365,1.302,.093),.107,.086,.107,satin,black)
  oval(V(.365,1.236,-.026),.019,.023,.017,satin,skin)
  for(const s of [-1,1]) {
    oval(V(.365+s*.04,1.252,-.024),.012,.006,.005,satin,black)
  }
  parent=shell
  box(V(0,.584,-.853),1.618,.305,.144,satin,black)
  box(V(0,.795,-.917),1.565,.228,.408,satin,0x222932)
  box(V(0,.875,-.709),1.501,.012,.011,chrome,alloy)
  panel((u,v)=>screen(-1,2*u-1,v*.075),satin,black,24,3)
  panel((u,v)=>screen(-1,2*u-1,0).lerp(V((2*u-1)*.807,.925,-.706),v),satin,grey,24,6,true)
  oval(V(.365,.898,-.801),.239,.112,.158,satin,black)
  const dials:THREE.Group[]=[]
  for(const s of [-1,1]) {
    const x=.365+s*.091
    put(new THREE.TorusGeometry(.071,.004,5,24).translate(x,.911,-.624),chrome,alloy)
    oval(V(x,.911,-.636),.072,.072,.012,satin,black)
    for(let j=0;j<=12;j++) {
      const a=j*PI/8-.784
      line([V(x+.054*cos(a),.911+.054*sin(a),-.618),V(x+.063*cos(a),.911+.063*sin(a),-.618)],.0016,light,0xe8f6ff)
    }
    oval(V(x,.911,-.61),.007,.007,.004,satin,alloy)
    const pointer = new THREE.Group()
    pointer.position.set(x,.911,-.613)
    shell.add(pointer)
    dials.push(pointer)
    parent=pointer
    line([V(0,0,0),V(-.044,-.036,0)],.0025,light,0xff2f32)
    parent=shell
  }
  // Recessed vents and the central infotainment screen.
  for(const x of [.669,-.669]) {
    box(V(x,.83,-.7),.154,.071,.042,satin,black)
    for(let j=0;j<4;j++) box(V(x,.809+j*.015,-.677),.138,.004,.01,satin,grey)
    box(V(x,.825,-.666),.028,.01,.016,chrome,alloy)
  }
  box(V(-.049,.838,-.692),.271,.154,.044,satin,black)
  box(V(-.049,.838,-.667),.241,.124,.014,paint,0x1c2a39)
  // One backlit atlas for the two analogue dial faces and centre display.
  const instruments=document.createElement('canvas')
  instruments.width=1024
  instruments.height=256
  const screenCtx=instruments.getContext('2d')!
  screenCtx.fillStyle='#0c141e'
  screenCtx.fillRect(0,0,1024,256)
  screenCtx.textAlign='center'
  for(let k=0;k<2;k++){
    const x=k*256+128
    for(let j=0;j<=12;j+=2){
      const a=PI+.687-j*PI/8
      screenCtx.fillStyle=k&&j>=10?'#ff7863':'#d8effb'
      screenCtx.font='bold 22px Arial'
      screenCtx.fillText(String(k?j/2:j*12),x+78*cos(a),135-78*sin(a))
    }
    screenCtx.font='bold 16px Arial'
    screenCtx.fillStyle='#71cae7'
    screenCtx.fillText(k?'×1000':'km/h',x,183)
  }
  screenCtx.textAlign='left'
  screenCtx.fillStyle='#182838'
  screenCtx.fillRect(522,10,492,236)
  screenCtx.fillStyle='#86dfed'
  screenCtx.font='700 29px Arial'
  screenCtx.fillText('SRM   /   KTR',550,58)
  screenCtx.fillStyle='#ffffff'
  screenCtx.font='700 52px Arial'
  screenCtx.fillText('Campus Ride',550,139)
  screenCtx.fillStyle='#8bafbf'
  screenCtx.font='28px Arial'
  screenCtx.fillText('Kattankulathur',550,194)
  const dialMap=new THREE.CanvasTexture(instruments)
  dialMap.colorSpace=THREE.SRGBColorSpace
  dialMap.anisotropy=4
  const dialFaces=[0,1,2].map(i=>{
    const geo=i===2?new THREE.PlaneGeometry(.232,.117):new THREE.CircleGeometry(.067,32)
    const uv=geo.getAttribute('uv')
    for(let j=0;j<uv.count;j++)uv.setX(j,(i+uv.getX(j)*(i===2?2:1))*.25)
    if(!geo.index)geo.setIndex([0,1,2,0,2,3])
    return i===2 ? geo.translate(-.049,.838,-.658) : geo.translate(.274+i*.182,.911,-.621)
  })
  const displays=new THREE.Mesh(mergeGeometries(dialFaces),new THREE.MeshBasicMaterial({map:dialMap}))
  shell.add(displays)
  for(const g of dialFaces)g.dispose()
  const steering = new THREE.Group()
  steering.position.set(.365,.892,-.561)
  shell.add(steering)
  parent=steering
  put(new THREE.TorusGeometry(.169,.015,8,40),satin,black)
  oval(V(0,0,0),.067,.051,.031,satin,grey)
  box(V(0,0,0),.326,.036,.018,satin,black)
  box(V(0,-.087,0),.031,.151,.02,satin,black)
  line([V(-.021,.008,.032),V(-.009,-.005,.032),V(0,.005,.032),V(.009,-.005,.032),V(.021,.008,.032)],.003,chrome,alloy)
  for(const s of [-1,1]) {
    line([V(s*.144,-.018,.011),V(s*.06,-.022,.011),V(s*.026,-.06,.011),V(s*.014,-.143,.011)],.005,chrome,alloy,8)
    box(V(s*.097,0,.012),.06,.024,.009,satin,grey)
    for(let k=0;k<3;k++) box(V(s*(.078+k*.018),.002,.017),.009,.003,.002,light,0xa5bfcd)
  }

  // Grip points rotate with the rim. Elbow flex keeps both shoulders anchored.
  const fingers = pivot(steering)
  parent=fingers
  const driverArms = sides.map(s => {
    oval(V(s*.152,.07,-.004),.041,.055,.044,satin,skin)
    oval(V(s*.129,.083,.016),.018,.038,.017,satin,skin)
    for(let j=0;j<4;j++) {
      const a=.212+j*.118
      oval(V(s*.153*cos(a),.153*sin(a),-.016),.024,.012,.014,satin,skin)
    }
    const tee = 0x284d67
    const pose = limb(sleeves,[
      [-.12,.012,.012,tee],[0,.066,.066,tee],[.37,.064,.068,tee],
      [.55,.064,.064,tee],[.56,.048,.049,skin],[.75,.048,.049,skin],
      [1,.039,.039,skin],[1.28,.044,.042,skin],[1.72,.032,.032,skin],
      [1.94,.027,.025,skin],[2.1,.029,.028,skin]
    ],s,false)
    const shoulder = V(.365+s*.19,1.047,-.01)
    const wrist = new THREE.Vector3()
    return () => {
      wrist.set(s*.152,.07,.031).applyQuaternion(steering.quaternion).add(steering.position)
      pose(shoulder,wrist)
    }
  })

  // One shared wheel mesh for all four corners, around a local X axle.
  const wheel = new THREE.Group()
  parent=wheel
  const radial = (x:number,r:number,a:number)=>V(x,r*cos(a),r*sin(a))
  function ring(x:number,r:number,b:number,c:number,tint:number) {
    panel((u,v)=>radial(mix(x,b,v),mix(r,c,v),u*2*PI),satin,tint,48,1)
  }
  const profile = [[-.106,.224],[-.109,.296],[-.101,.321],[-.078,.337],[.078,.337],[.101,.321],[.109,.296],[.108,.235],[.09,.222]]
  for(let i=1;i<profile.length;i++) {
    const a=profile[i-1], b=profile[i]
    ring(a[0],a[1],b[0],b[1],i===4?0x232628:0x181b1e)
  }
  for(const x of [-.063,-.021,.021,.063]) ring(x-.003,.338,x+.003,.338,0x080a0c)
  for(let j=0;j<36;j++) for(const s of [-1,1]) {
    panel((u,v)=>radial(s*(.041+.055*v),.338-.012*v*v,(j+.077*u)*PI/18+s*.042*v),satin,0x090a0b,1,3,s<0)
  }
  ring(.11,.309,.11,.304,0x3a3a3a)
  ring(.105,.245,.112,.232,alloy)
  ring(.112,.232,.085,.223,0x949ea8)
  ring(.085,.223,-.096,.223,0x242831)
  ring(.042,.199,.042,0,0x30373e)
  ring(.056,.18,.056,.089,0x646b72)
  ring(.112,.061,.112,0,0x484e55)
  ring(.115,.031,.115,0,alloy)
  for(let j=0;j<5;j++) {
    const phase=2*PI*j/5
    for(const s of [-1,1]) {
      const spoke=(u:number,v:number)=>radial(.109+.005*sin(PI*v),mix(.034,.231,v),phase+s*(.021+.196*v)+u*(.41-.328*v))
      panel((u,v)=>spoke(u-.5,v),satin,0x474d53,2,4,true)
      panel((u,v)=>spoke(.6*u-.3,v).add(V(.002,0,0)),satin,alloy,1,4,true)
    }
    oval(radial(.115,.044,phase+.5),.006,.007,.007,satin,black)
  }

  for(const [node,materials] of parts) {
    for(const [mat,geos] of materials) {
      const mesh = new THREE.Mesh(mergeGeometries(geos),mat)
      mesh.castShadow = mat!==glass && mat!==tail && mat!==light && mat!==stop
      mesh.receiveShadow = mat!==glass
      node.add(mesh)
      for(const geo of geos) geo.dispose()
    }
  }
  parts.clear()
  const wheels:{hub:THREE.Group,disc:THREE.Group,side:number,front:boolean}[]=[]
  for(const z of [-axle,axle]) for(const s of [-1,1]) {
    const hub = new THREE.Group()
    const disc = wheel.clone()
    hub.position.set(.784*s,.337,z)
    disc.rotation.order='YXZ'
    disc.rotation.y=s<0?PI:0
    hub.add(disc)
    root.add(hub)
    wheels.push({hub,disc,side:s,front:z<0})
  }
  let lastSpeed=0, rack=0, load=0, pedal=0
  function update(dt:number,speed:number,steer:number,braking:boolean,firstPerson=false,parked=false) {
    displays.visible=firstPerson&&!parked
    seat.visible=parked||!firstPerson
    occupant.visible=!parked&&!firstPerson
    fingers.visible=sleeves.visible=!parked
    const target=parked ? 0 : steer*.55/(1+.007*speed*speed)
    rack=THREE.MathUtils.damp(rack,target,23,dt)
    // Ackermann steering: the inside wheel follows a tighter circle.
    const curve=Math.tan(rack)/(2*axle)
    for(const w of wheels) {
      const ratio=1-w.side*.784*curve
      const turn=w.front ? Math.atan(2*axle*curve/ratio) : 0
      w.disc.rotation.x=(w.disc.rotation.x-dt*speed*w.side*ratio/(.337*cos(turn)))%tau
      w.hub.rotation.y=-turn
    }
    const angle = -rack*2.0
    if (steering.rotation.z !== angle || !dt) {
      steering.rotation.z = angle
      for (const pose of driverArms) pose()
    }
    // Load transfer follows acceleration, so releasing the throttle or braking
    // in reverse pitches the body in the appropriate direction.
    const acceleration=dt>0 ? THREE.MathUtils.clamp((speed-lastSpeed)/dt,-11,11) : 0
    lastSpeed=speed
    load=THREE.MathUtils.damp(load,parked?0:acceleration,10,dt)
    shell.rotation.z=THREE.MathUtils.damp(shell.rotation.z,.038*Math.tanh(curve*speed*speed/9),8,dt)
    shell.rotation.x=THREE.MathUtils.damp(shell.rotation.x,.0024*load,11,dt)
    pedal=THREE.MathUtils.damp(pedal,braking&&!parked?1:0,26,dt)
    tail.color.setScalar(parked?.24:1.09+2.79*pedal)
    stop.color.setScalar(.11+2.9*pedal)
    halo.visible=!parked&&!firstPerson
    haloMat.opacity=.39+.56*pedal
    dials[0].rotation.z=-Math.min(4.58,abs(speed)*.12)
    dials[1].rotation.z=-.44-Math.min(3.85,abs(speed)*.169)
  }
  update(0,0,0,false)
  return {root,update}
}
