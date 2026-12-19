import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { hedgeTexture, randomSource } from './flora/atlas'

const { sin, cos, PI } = Math
const tau = PI * 2
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
const ivory = 0xfff6df, limestone = 0xe2c492, cream = 0xe6ded0, tan = 0xb18c61
const granite = 0x727a85, bronze = 0xaf671d, brass = 0xe8a936, gilt = 0xffce5b
const soil = 0x4e422d
type Point = THREE.Vector3

// All local coordinates are in metres with +Z facing the incoming road.
// Bake each finish separately so the two islands can be culled independently.
class Finish {
  private parts: THREE.BufferGeometry[] = []

  add(g: THREE.BufferGeometry, hex: number, x = 0, y = 0, z = 0) {
    if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i))
    const color = new THREE.Color(hex)
    const rgb = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < rgb.length; i += 3) color.toArray(rgb, i)
    const shade = g.getAttribute('shade')
    if (shade) {
      for (let i = 0; i < rgb.length; i++) rgb[i] *= shade.getX(Math.floor(i / 3))
      g.deleteAttribute('shade')
    }
    g.setAttribute('color', new THREE.BufferAttribute(rgb, 3))
    this.parts.push(g.translate(x, y, z))
  }

  block(x: number, y: number, z: number, w: number, h: number, d: number, color: number, yaw = 0) {
    this.add(new THREE.BoxGeometry(w, h, d).rotateY(yaw), color, x, y, z)
  }

  round(x: number, y: number, z: number, base: number, top: number, height: number, color: number, n = 16) {
    this.add(new THREE.CylinderGeometry(top, base, height, n), color, x, y, z)
  }

  bulb(x: number, y: number, z: number, w: number, h: number, d: number, color: number, n = 9) {
    this.add(new THREE.SphereGeometry(1, n, Math.max(5, n >> 1)).scale(w, h, d), color, x, y, z)
  }

  bar(a: Point, b: Point, r: number, color: number, end = r, n = 8) {
    const axis = b.clone().sub(a)
    const g = new THREE.CylinderGeometry(end, r, axis.length(), n)
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v(0, 1, 0), axis.normalize()))
    const c = a.clone().lerp(b, .5)
    this.add(g, color, c.x, c.y, c.z)
  }

  line(p: Point[], r: number, color: number, n = 12) {
    this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), n, r, 5), color)
  }

  // Cross section ordered bottom outside -> top outside -> top inside.
  profile(section: number[][], color: number, n = 24, start = 0, sweep = tau, x = 0, z = 0) {
    const curve = section.map(([r, y]) => new THREE.Vector2(r, y))
    this.add(new THREE.LatheGeometry(curve, n, start, sweep), color, x, 0, z)
  }

  ring(r: number, y: number, w: number, h: number, color: number, opening = 0, n = 84) {
    const a = r - w / 2, b = r + w / 2
    this.profile([[a, y], [b, y], [b, y + h], [a, y + h], [a, y]], color, n, opening, tau - 2 * opening)
  }

  finish(group: THREE.Group, name: string, material: THREE.Material, cast = true) {
    if (!this.parts.length) return
    const mesh = new THREE.Mesh(mergeGeometries(this.parts), material)
    mesh.name = name
    mesh.castShadow = cast
    mesh.receiveShadow = true
    group.add(mesh)
    for (const g of this.parts) g.dispose()
    this.parts.length = 0
  }
}

// One dial shared by all four elevations. The chapter ring, Roman numerals
// and small minute ticks are painted onto the dial behind the brass bezel.
function clockDial() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const c = canvas.getContext('2d')!
  c.translate(256, 256)
  c.fillStyle = '#efe9d3'
  c.fillRect(-256, -256, 512, 512)
  for (const radius of [245, 228, 157, 151, 43]) {
    c.beginPath()
    c.arc(0, 0, radius, 0, tau)
    c.strokeStyle = radius === 151 ? '#b28541' : '#293245'
    c.lineWidth = radius === 245 ? 8 : 3
    c.stroke()
  }
  const numerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
  c.font = 'bold 50px Georgia, serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  for (let i = 0; i < 60; i++) {
    c.fillStyle = '#192337'
    c.fillRect(-1.8, -243, 3.6, 13)
    if (i % 5 === 0) {
      c.fillRect(-4, -242, 8, 15)
      c.fillText(numerals[i / 5], 0, -192, 87)
    }
    c.rotate(tau / 60)
  }
  c.font = 'bold 29px Georgia, serif'
  c.fillText('SRM', 0, 94)
  for (const [a, length, w] of [[-1.02, 125, 12], [1.07, 179, 8]]) {
    c.save()
    c.rotate(a)
    c.beginPath()
    c.moveTo(0, -length)
    c.lineTo(w * 1.7, -length * .6)
    c.lineTo(w, -length * .36)
    c.lineTo(w, 30)
    c.lineTo(0, 50)
    c.lineTo(-w, 30)
    c.lineTo(-w, -length * .36)
    c.lineTo(-w * 1.7, -length * .6)
    c.closePath()
    c.fill()
    c.restore()
  }
  c.fillStyle = '#be8a32'
  c.beginPath()
  c.arc(0, 0, 14, 0, tau)
  c.fill()
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  return new THREE.MeshStandardMaterial({ map, roughness: .78 })
}

function lantern(stone: Finish, trim: Finish, x: number, y: number, z: number) {
  stone.round(x, y + .072, z, .117, .059, .145, 0x655d51, 8)
  stone.round(x, y + .233, z, .095, .127, .213, 0xffedb7, 8)
  trim.round(x, y + .392, z, .156, .031, .122, brass, 8)
  trim.bulb(x, y + .476, z, .043, .051, .043, gilt, 7)
  for (const s of [-1, 1]) {
    stone.block(x + s * .098, y + .233, z, .021, .212, .021, 0x584432)
    stone.block(x, y + .233, z + s * .098, .021, .212, .021, 0x584432)
  }
}

function tower(group: THREE.Group, stone: Finish, trim: Finish, garden: Garden) {
  // The exposed risers lead to the raised central pavilion. The parapet
  // stops just short of both stair jambs on the west side.
  const gap = .143
  for (let i = 0; i < 6; i++) {
    const r = 8.768 - .88 * i
    const h = .456 * i
    stone.round(0, h + .212, 0, r, r, .437, i % 2 ? granite : 0x68717d, 96)
    stone.round(0, h + .422, 0, r + .026, r + .026, .068, 0x9ca4ad, 96)
    stone.ring(r + .003, h + .038, .008, .052, 0x444d58)
  }
  for (const [r, y, w, h, tone] of [
    [8.605, .015, .502, .571, 0x967459], [8.616, .58, .508, .134, 0xcfb795],
    [8.582, .706, .433, .222, 0x99785a], [8.583, .921, .46, .106, cream],
    [8.585, 1.02, .39, .137, tan], [8.598, 1.63, .435, .121, 0xb1906d],
    [8.6, 1.75, .491, .085, ivory],
  ]) stone.ring(r, y, w, h, tone, gap)
  for (let i = 0; i <= 144; i++) {
    const a = gap + (tau - gap * 2) * i / 144
    const x = 8.598 * sin(a), z = 8.598 * cos(a)
    if (i % 12 !== 0) {
      stone.block(x, 1.39, z, .183, .512, .26, i % 2 ? cream : ivory, a)
      continue
    }
    stone.block(x, 1.37, z, .456, .945, .463, tan, a)
    stone.block(x + .221 * sin(a), 1.384, z + .221 * cos(a), .286, .504, .04, ivory, a)
    stone.block(x, 1.836, z, .54, .137, .546, ivory, a)
    stone.block(x, 1.939, z, .42, .08, .395, 0xbaa183, a)
    lantern(stone, trim, x, 1.978, z)
  }
  for (const s of [-1, 1]) {
    stone.block(1.257 * s, .53, 8.49, .423, 1.05, .63, 0xa88966)
    garden.pot(stone, s * .804, .456, 8.49, .89)
    garden.pot(stone, s * 1.892, 2.74, 3.499, 1.22)
  }
  for (let i = 1; i < 8; i++) {
    const a = i * tau / 8
    garden.pot(stone, sin(a) * 6.785, 1.368, cos(a) * 6.785, .947)
  }
  const tier = (width: number, y: number, h: number, color: number) =>
    stone.block(0, y + h / 2, 0, width, h, width, color)
  tier(4.665, 2.731, .152, cream)
  tier(4.482, 2.883, .226, 0xb29269)
  tier(4.342, 3.109, .86, limestone)
  tier(4.525, 3.969, .159, ivory)
  tier(4.394, 4.128, .089, tan)

  // Paired inner and outer pilasters leave a clear view through the tower.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * 1.541, z = sz * 1.541
    stone.block(x, 6.774, z, 1.123, 5.12, 1.123, limestone)
    for (let j = 1; j < 14; j++) stone.block(x, 4.195 + .367 * j, z, 1.133, .018, 1.133, 0xccad7b)
    for (const [a, b] of [[x, sz * 2.08], [sx * 2.08, z], [sx * 1.012, z], [x, sz * 1.012]]) {
      const front = a === x
      stone.block(a, 6.763, b, front ? .514 : .199, 5.005, front ? .199 : .514, ivory)
      for (const t of [-1, 0, 1]) {
        stone.block(a + (front ? t * .11 : .098 * sx), 6.764, b + (front ? .098 * sz : t * .11),
          front ? .033 : .014, 4.667, front ? .014 : .033, 0xd1c9ad)
      }
    }
    for (const [w, y, h, color] of [[1.407, 4.275, .166, ivory], [1.31, 4.417, .125, cream],
      [1.307, 9.146, .126, ivory], [1.384, 9.272, .15, tan], [1.527, 9.408, .18, ivory]]) {
      stone.block(x, y, z, w, h, w, color)
    }
    const X = sx * 2.065, Z = sz * 2.065
    stone.round(X, 10.608, Z, .163, .08, .32, tan, 8)
    trim.bulb(X, 10.791, Z, .114, .152, .114, gilt)
    trim.round(X, 10.976, Z, .067, .004, .182, brass, 8)
  }

  for (const [w, y, h, tone] of [
    [4.554, 9.47, .329, limestone], [4.774, 9.793, .113, ivory], [4.884, 9.905, .308, tan],
    [5.036, 10.208, .118, cream], [5.168, 10.321, .156, ivory], [4.014, 10.47, .129, tan],
    [3.865, 10.59, .246, ivory], [3.562, 10.833, 3.042, limestone],
    [3.788, 13.865, .141, tan], [3.956, 14, .188, ivory],
    [4.091, 14.18, .105, cream], [3.688, 14.28, .188, tan],
  ]) tier(w, y, h, tone)

  const dials = new Finish()
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 2
    function face(x: number, y: number, z: number, w: number, h: number, d: number, color: number) {
      stone.block(z * sin(a) + x * cos(a), y, z * cos(a) - x * sin(a), w, h, d, color, a)
    }
    face(0, 12.32, 1.797, 2.85, 2.85, .091, ivory)
    face(0, 12.32, 1.866, 2.525, 2.525, .071, 0x967348)
    face(0, 12.32, 1.917, 2.392, 2.392, .041, 0x253f59)
    for (const s of [-1, 1]) {
      face(s * 1.57, 12.33, 1.796, .182, 2.996, .221, ivory)
      face(s * 1.579, 3.53, 2.209, .786, .79, .085, ivory)
      face(s * 1.579, 3.53, 2.264, .56, .565, .043, 0xc2a374)
      for (const t of [-1, 1]) {
        const x = 1.949 * sin(a) + s * 1.024 * cos(a)
        const z = 1.949 * cos(a) - s * 1.024 * sin(a)
        trim.bulb(x, 12.32 + t * 1.023, z, .092, .092, .092, brass, 7)
      }
    }
    trim.add(new THREE.TorusGeometry(1.09, .074, 7, 52).rotateY(a), gilt, 1.961 * sin(a), 12.32, 1.961 * cos(a))
    dials.add(new THREE.CircleGeometry(1.056, 56).rotateY(a), ivory, 1.982 * sin(a), 12.32, 1.982 * cos(a))
    for (let j = -7; j <= 7; j++) {
      face(j * .323, 10.017, 2.427, .171, .334, .179, ivory)
      face(j * .232, 13.824, 1.869, .103, .219, .117, cream)
    }
    for (let j = -3; j <= 3; j++) face(j * .628, 9.651, 2.304, .177, .345, .206, ivory)
  }
  dials.finish(group, 'Clock faces', clockDial(), false)

  // Ribbed gold cap and finial.
  trim.profile([[1.652, 14.464], [1.636, 14.812], [1.488, 15.233], [1.055, 15.691],
    [.47, 15.976], [.195, 16.168], [0, 16.218]], brass, 32)
  for (let j = 0; j < 16; j++) {
    const a = j * tau / 16
    const rib = (r: number, y: number) => v(r * sin(a), y, r * cos(a))
    trim.line([rib(1.648, 14.464), rib(1.642, 14.807), rib(1.491, 15.229),
      rib(1.058, 15.697), rib(.479, 15.992), rib(.198, 16.179)], .046, gilt, 9)
  }
  trim.round(0, 16.179, 0, .292, .185, .186, bronze)
  trim.bulb(0, 16.36, 0, .203, .216, .203, gilt, 12)
  trim.round(0, 16.638, 0, .117, .002, .405, brass)
}

// Soft clipped shrubs use a repeated leaf texture. Small flower sprays on
// the outer branches break up their silhouettes without costly petal meshes.
function flowerMap() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 192
  const c = canvas.getContext('2d')!
  const rand = randomSource(1731)
  for (let i = 0; i < 18; i++) {
    const a = i * 2.4, r = 68 * Math.sqrt(rand())
    const x = 96 + r * sin(a), y = 96 + r * cos(a)
    for (let j = 0; j < 5; j++) {
      const b = a + j * tau / 5
      c.fillStyle = ['#ffe8ee', '#ffffff', '#e7c4ba', '#fcf5fc'][Math.floor(rand() * 4)]
      c.beginPath()
      c.ellipse(x + 7 * cos(b), y + 7 * sin(b), 10, 6 + rand() * 3, b, 0, tau)
      c.fill()
    }
    c.fillStyle = '#ffe36a'
    c.fillRect(x - 2.5, y - 2.5, 5, 5)
  }
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  return map
}

class Garden {
  private bushes = new Finish()
  private flowers = new Finish()
  private rand = randomSource(571)
  private card = new THREE.PlaneGeometry(1, 1)
  private bush = new THREE.SphereGeometry(1, 10, 7)

  shrub(x: number, y: number, z: number, r: number, h: number, tone: number, flower: number, blooms: number) {
    const rand = this.rand
    const g = this.bush.clone()
    const {position, uv} = g.attributes
    const phase = rand() * tau
    const shade = new Float32Array(position.count)
    for (let i = 0; i < position.count; i++) {
      const X = position.getX(i), Y = position.getY(i), Z = position.getZ(i)
      shade[i] = .36 + .68 * Math.max(0, Y + .37)
      const k = 1 + .115 * sin(8 * X + phase) * sin(7 * Y + 4 * Z)
      position.setXYZ(i, X * r * k, h * (.49 + .51 * Y * k), Z * r * k)
      uv.setXY(i, uv.getX(i) * 4 + phase, uv.getY(i) * 2)
    }
    g.computeVertexNormals()
    g.setAttribute('shade', new THREE.BufferAttribute(shade, 1))
    this.bushes.add(g, tone, x, y, z)
    for (let j = 0; j < blooms; j++) {
      const a = j * 2.4 + phase, b = rand() * 1.63
      const size = (.295 + .238 * rand()) * r
      const card = this.card.clone().scale(size, size, size)
        .rotateZ(phase).rotateX(b - PI / 2).rotateY(a)
      this.flowers.add(card, flower, x + 1.036 * r * sin(a) * sin(b),
        y + h * (.49 + .514 * cos(b)), z + 1.036 * r * cos(a) * sin(b))
    }
  }

  pot(stone: Finish, x: number, y: number, z: number, s: number) {
    stone.round(x, y + s * .214, z, .173 * s, .273 * s, .428 * s, 0xae5236)
    stone.round(x, y + s * .395, z, .295 * s, .304 * s, .106 * s, 0xd17d52)
    stone.round(x, y + s * .45, z, .261 * s, .261 * s, .022 * s, soil)
    this.shrub(x, y + s * .44, z, s * .378, .83 * s, 0xe3efbd, 0xff6686, 13)
  }

  finish(group: THREE.Group, leaves: THREE.Material, blooms: THREE.Material) {
    this.bushes.finish(group, 'Island planting', leaves)
    this.flowers.finish(group, 'Bougainvillea', blooms, false)
  }
}

// The cast figure stands on a stepped marble plinth. Pleating follows the
// changing radius of the drapery from anklets up to the ornamental waist belt.
function king(m: Finish) {
  const base = 3.07
  const p = (x: number, y: number, z: number) => v(x, base + y, z)
  const bead = (x: number, y: number, z: number, w: number, h: number, d: number, tone = brass) =>
    m.bulb(x, base + y, z, w, h, d, tone, w > .12 ? 14 : 8)
  const band = (y: number, r: number, h: number, color: number, taper = r) =>
    m.round(0, base + y, 0, r, taper, h, color, 24)
  function garment(rows: number[][], pleats: number, wave: number, color: number) {
    const g = new THREE.LatheGeometry(rows.map(([y, r]) => new THREE.Vector2(r, y)), pleats * 5)
    const points = g.attributes.position
    for (let i = 0; i < points.count; i++) {
      const x = points.getX(i), y = points.getY(i), z = points.getZ(i)
      const f = 1 + wave * sin(Math.atan2(x, z) * pleats + y * 2)
      points.setXYZ(i, x * f, y, z * f * .713)
    }
    g.computeVertexNormals()
    m.add(g, color, 0, base, 0)
  }
  for (const s of [-1, 1]) {
    const foot = .222 * s, shift = s < 0 ? .105 : -.081
    bead(foot, .064, shift + .086, .127, .066, .24)
    m.bar(p(foot, .069, shift), p(s * .173, .997, .023), .081, brass, .156, 10)
    m.round(foot, base + .176, shift, .106, .116, .065, gilt)
    for (let i = 0; i < 5; i++) bead(foot - .079 + .039 * i, .066, shift + .294, .023, .032, .049)
  }
  garment([[.261, .407], [.392, .437], [.716, .357], [1.19, .413], [1.422, .402],
    [1.597, .329]], 16, .069, brass)
  garment([[.27, .413], [.309, .425], [.351, .439]], 16, .069, gilt)
  garment([[1.305, .423], [1.477, .381], [1.716, .301], [1.915, .316],
    [2.077, .424], [2.226, .438], [2.319, .279], [2.384, .163]], 8, .008, 0xe2a23a)
  garment([[1.333, .446], [1.399, .436], [1.45, .424]], 20, .035, gilt)
  for (let i = -3; i <= 3; i++) {
    m.line([p(.012 * i, 1.373, .316), p(.024 * i, .856, .267),
      p(.038 * i + .027, .331, .317)], .022, i % 2 ? gilt : brass, 8)
  }
  for (let j = 0; j < 3; j++) {
    m.line([p(-.358, 1.358 - .021 * j, .178), p(-.232, 1.155 - .05 * j, .272),
      p(.046, 1.083 - .059 * j, .328), p(.321, 1.288 - .05 * j, .191)], .024, j % 2 ? gilt : bronze)
  }
  for (const s of [-1, 1]) {
    bead(.218 * s, 2.152, .175, .211, .133, .142)
    bead(.416 * s, 2.174, .007, .161, .156, .162)
    const a = p(.454 * s, 2.188, .005)
    const b = s > 0 ? p(.538, 1.689, .026) : p(-.618, 1.723, -.056)
    const c = s > 0 ? p(.705, 1.799, .343) : p(-.356, 1.418, .206)
    m.bar(a, b, .142, brass, .096, 13)
    m.bar(a.clone().lerp(b, .362), a.clone().lerp(b, .481), .15, gilt, .14)
    m.bulb(b.x, b.y, b.z, .099, .103, .101, brass)
    m.bar(b, c, .104, brass, .065, 11)
    m.bar(b.clone().lerp(c, .68), b.clone().lerp(c, .805), .101, gilt, .095)
    m.bulb(c.x, c.y, c.z, .084, .101, .082, gilt)
    for (let i = 0; i < 4; i++) {
      m.bulb(c.x, c.y - .064 + i * .038, c.z + .04, .086, .021, .053, brass, 7)
    }
  }
  bead(0, 1.414, .331, .077, .081, .048, bronze)
  for (let j = 0; j < 3; j++) {
    m.line([p(-.204 - .042 * j, 2.346, .136), p(-.171, 2.242 - .078 * j, .303),
      p(0, 2.18 - .122 * j, .314), p(.171, 2.242 - .078 * j, .303),
      p(.204 + .042 * j, 2.346, .136)], .019, gilt, 18)
  }
  bead(0, 1.894, .309, .054, .077, .037, gilt)
  m.line([p(-.5, 2.053, -.025), p(-.353, 2.271, -.165), p(0, 2.352, -.207),
    p(.359, 2.271, -.165), p(.5, 2.053, -.025)], .058, gilt, 18)
  band(2.389, .132, .224, brass)
  bead(0, 2.685, -.066, .218, .261, .224, bronze)
  bead(0, 2.631, .034, .187, .244, .198, brass)
  bead(0, 2.586, .228, .034, .073, .046, gilt)
  bead(0, 2.462, .169, .091, .056, .053)
  for (const s of [-1, 1]) {
    bead(s * .186, 2.587, .05, .05, .089, .034, brass)
    bead(s * .205, 2.488, .05, .034, .06, .035, gilt)
    bead(s * .079, 2.666, .216, .055, .014, .018, bronze)
    bead(s * .078, 2.641, .216, .033, .01, .012, 0x794510)
    m.line([p(0, 2.534, .238), p(s * .076, 2.507, .219), p(s * .138, 2.545, .163)], .017, bronze, 8)
    for (let i = 0; i < 4; i++) bead(s * .192, 2.607 - .072 * i, -.097, .056, .082, .078, bronze)
  }
  band(2.815, .225, .111, gilt, .236)
  band(2.985, .212, .263, brass, .131)
  band(3.094, .152, .067, bronze)
  band(3.179, .154, .125, gilt, .052)
  bead(0, 3.257, 0, .052, .076, .052, gilt)
  for (let i = 0; i < 13; i++) {
    const a = i * tau / 13
    bead(.22 * sin(a), 2.858, .22 * cos(a), .027, .058, .027, gilt)
    m.bar(p(.211 * sin(a), 2.855, .211 * cos(a)), p(.135 * sin(a), 3.069, .135 * cos(a)), .013, gilt)
  }
  // Ceremonial spear and its leaf-shaped tip.
  m.bar(p(.705, 0, .343), p(.705, 2.961, .343), .027, gilt, .027, 10)
  m.round(.705, base + 2.927, .343, .064, .06, .098, bronze)
  m.round(.705, base + 3.066, .343, .026, .107, .177, brass, 6)
  m.round(.705, base + 3.295, .343, .107, .003, .281, gilt, 6)
}

function chola(stone: Finish, trim: Finish, garden: Garden) {
  const rand = randomSource(831)
  stone.round(0, .076, 0, 9.447, 9.254, .187, soil, 100)
  for (let i = 0; i < 128; i++) {
    stone.profile([[9.55, -.009], [9.353, .213], [9.162, .213], [9.15, .085]],
      i % 2 ? 0xffc42a : 0x252628, 2, i * tau / 128, tau / 128)
  }

  // Concentric bands of croton, lime foliage and flowering shrubs. Leave
  // the entrance corridor open even where the larger branches overhang.
  for (const [radius, count, size, height, tint, bloom, density] of [
    [8.46, 51, .738, 1.036, 0xffcf6c, 0xffb346, 6],
    [7.25, 39, .992, 1.534, 0xde46f3, 0xff6385, 13],
    [6.038, 32, 1.062, 1.986, 0xf5ff96, 0xfce995, 3],
    [4.707, 26, 1.212, 2.326, 0xc4d085, 0xff315e, 43],
    [3.178, 18, 1.079, 2.097, 0xfff581, 0xff4c86, 6],
    [1.999, 13, .798, 1.648, 0xdbeeaf, 0xff548a, 13],
  ]) {
    const gap = Math.asin(Math.min(.95, (size + 1.092) / radius))
    for (let i = 0; i < count; i++) {
      const a = gap + i / (count - 1) * (tau - gap * 2)
      const r = radius + (rand() - .5) * .194
      const tone = new THREE.Color(tint).multiplyScalar(.812 + .36 * rand()).getHex()
      garden.shrub(sin(a) * r, .136, cos(a) * r, size * (.927 + .174 * rand()),
        height * (.862 + rand() * .257), tone, bloom, density)
    }
  }

  stone.block(0, .187, 5.307, 2.374, .217, 8.247, 0xa74b3b)
  for (let i = 0; i < 19; i++) {
    stone.block(0, .295, 1.453 + i * .431, 2.358, .012, .424, i % 2 ? 0xcf7666 : 0xd5796b)
  }
  for (const s of [-1, 1]) {
    const x = 1.056 * s
    stone.block(x, .381, 5.127, .243, .186, 7.984, cream)
    stone.block(x, 1.102, 5.127, .181, .106, 7.984, ivory)
    stone.block(x, 1.169, 5.127, .216, .048, 7.984, cream)
    for (let j = 0; j < 25; j++) {
      const z = 1.306 + j * .323
      if (j % 12 === 0) {
        stone.block(x, .771, z, .327, 1.047, .343, cream)
        stone.block(x, .396, z, .414, .217, .425, ivory)
        stone.block(x, 1.288, z, .397, .142, .416, ivory)
        stone.round(x, 1.417, z, .225, .106, .14, cream, 8)
        lantern(stone, trim, x, 1.481, z)
      } else {
        stone.profile([[.071, .466], [.071, .543], [.049, .571], [.083, .633], [.04, .808],
          [.043, .954], [.064, 1.009], [.068, 1.057]], ivory, 7, 0, tau, x, z)
      }
    }
  }

  for (const [width, y, h, tone] of [
    [3.031, .166, .206, 0x9f8b78], [2.703, .367, .231, cream], [2.385, .598, .166, 0xc9ac91],
    [2.283, .764, .167, ivory], [2.016, .931, .143, limestone], [1.866, 1.074, 1.336, 0xefcfb0],
    [2.032, 2.409, .129, cream], [2.176, 2.538, .132, 0xc9a382], [2.29, 2.67, .117, ivory],
    [1.963, 2.787, .178, 0xd7b299], [1.842, 2.965, .105, granite],
  ]) stone.block(0, y + h / 2, 0, width, h, width, tone)
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 2
    trim.block(.94 * sin(a), 1.74, .94 * cos(a), 1.223, .84, .049, gilt, a)
    stone.block(.965 * sin(a), 1.74, .965 * cos(a), 1.157, .77, .038, 0x215291, a)
    for (const s of [-1, 1]) {
      stone.block(.962 * sin(a) + .799 * s * cos(a), 1.739, .962 * cos(a) - .799 * s * sin(a),
        .173, 1.35, .119, ivory, a)
    }
    for (let j = 0; j < 4; j++) {
      trim.block(.989 * sin(a), 1.501 + j * .102, .989 * cos(a), .724 - j * .063, .021, .013, gilt, a)
    }
    trim.bulb(.996 * sin(a), 1.968, .996 * cos(a), .071, .069, .071, gilt)
  }
  king(trim)
}

export function createCircles(): THREE.Group {
  const root = new THREE.Group()
  root.name = 'Mahatma Gandhi Road roundabouts'
  const stoneMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 })
  const goldMaterial = new THREE.MeshStandardMaterial({
    vertexColors: true, metalness: .56, roughness: .278, envMapIntensity: 1.32,
  })
  const leaves = new THREE.MeshLambertMaterial({ map: hedgeTexture(), vertexColors: true })
  const blooms = new THREE.MeshLambertMaterial({
    map: flowerMap(), vertexColors: true, side: THREE.DoubleSide, alphaTest: .41,
  })
  for (const clock of [false, true]) {
    const group = new THREE.Group()
    group.name = clock ? 'Clock Tower' : 'Chola Statue'
    group.position.set(clock ? 89.3 : -133.4, 0, clock ? 6.36 : 3.54)
    group.rotation.y = -PI / 2
    const stone = new Finish(), trim = new Finish(), garden = new Garden()
    if (clock) tower(group, stone, trim, garden)
    else chola(stone, trim, garden)
    stone.finish(group, 'Masonry and railings', stoneMaterial)
    trim.finish(group, 'Gilded ornament', goldMaterial)
    garden.finish(group, leaves, blooms)
    root.add(group)
  }
  return root
}
