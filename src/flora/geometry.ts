import * as THREE from 'three'
import { randomSource, tiles, type Tile } from './atlas'

const { cos, sin, PI } = Math
const up = new THREE.Vector3(0, 1, 0)
const white = new THREE.Color(0xffffff)
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
const radial = (angle: number, radius = 1, height = 0) => v(cos(angle) * radius, height, sin(angle) * radius)

// Build each model once at unit height. A shared atlas lets the bark, foliage,
// blossoms and fine branches of an entire species use a single draw call.
class Model {
  positions: number[] = []
  colors: number[] = []
  uv: number[] = []
  normals: number[] = []
  transmission: number[] = []
  indices: number[] = []

  point(p: THREE.Vector3, n: THREE.Vector3, tile: Tile, s: number, t: number, shade = 1, tint = white) {
    this.positions.push(p.x, p.y, p.z)
    this.normals.push(n.x, n.y, n.z)
    const u = tile[0] + 11 + s * (tile[2] - 22)
    const v = tile[1] + 8 + t * (tile[3] - 16)
    this.uv.push(u / 2048, v / 1024)
    // The centre of a crown receives less sky light than its perimeter.
    // Bake into every LOD so the silhouette also has depth beyond shadow range.
    const canopy = tile === tiles.canopy[0] || tile === tiles.canopy[1] || tile === tiles.canopy[2]
    const woody = tile === tiles.bark || tile === tiles.palmBark || tile === tiles.white
    let exposure = 1
    if (canopy) {
      const edge = Math.hypot(p.x, p.z)
      exposure = THREE.MathUtils.smoothstep(edge + .79 * (p.y - .55), .28, .68)
      shade *= .41 + .72 * exposure
    } else if (woody) {
      const ground = THREE.MathUtils.smoothstep(p.y, -.014, .085)
      shade *= .39 + .61 * ground
    }
    this.transmission.push(woody ? 0 : (canopy ? .27 + .73 * exposure : 1))
    this.colors.push(tint.r * shade, tint.g * shade, tint.b * shade)
    return this.positions.length / 3 - 1
  }

  quad(a: number, b: number, c: number, d: number) {
    this.indices.push(a, b, c, c, d, a)
  }

  // The normals describe the rounded volume of the spray instead of the
  // flat card. Shading stays continuous where sprays cross each other.
  spray(p: THREE.Vector3, side: THREE.Vector3, rise: THREE.Vector3, n: THREE.Vector3,
        tile: Tile, shade: number, tint = white, base = 0.38) {
    const start = this.positions.length / 3
    for (let i = 0; i < 4; i++) {
      const s = i % 2, t = i >> 1
      const d = side.clone().multiplyScalar(s - 0.5).addScaledVector(rise, t - 0.5)
      const norm = d.clone().normalize().multiplyScalar(0.75).add(n).normalize()
      this.point(d.add(p), norm, tile, s, 1 - t, shade * (t ? 1 : base), tint)
    }
    this.quad(start, start + 1, start + 3, start + 2)
  }

  tube(path: THREE.Vector3[], radii: number[], sides: number, tile: Tile, shade = 1, tint = white) {
    const axis = path[path.length - 1].clone().sub(path[0]).normalize()
    const u = v(1, 0, 0).cross(axis).normalize(), w = axis.clone().cross(u)
    for (let j = 0; j < path.length; j++) {
      for (let i = 0; i <= sides; i++) {
        const a = 2 * PI * i / sides
        const n = u.clone().multiplyScalar(cos(a)).addScaledVector(w, sin(a))
        const pos = path[j].clone().addScaledVector(n, radii[j])
        const k = this.point(pos, n, tile, i / sides, 1 - j / (path.length - 1), shade, tint)
        if (i && j) this.quad(k - sides - 2, k - sides - 1, k, k - 1)
      }
    }
  }

  geometry() {
    const g = new THREE.BufferGeometry()
    for (const [key, array, stride] of [
      ['position', this.positions, 3], ['normal', this.normals, 3],
      ['color', this.colors, 3], ['uv', this.uv, 2], ['leafExposure', this.transmission, 1],
    ] as const) {
      g.setAttribute(key, new THREE.Float32BufferAttribute(array, stride))
    }
    g.setIndex(this.indices)
    return g
  }
}

function palmStem(y: number) {
  return v(0.031 * sin(y * 3.6), y, -0.038 * y * y)
}

export function palm(detail: number, vines: boolean) {
  const m = new Model(), rand = randomSource(3206)
  const sides = [5, 8, 12][detail]
  const segments = [1, 2, 3][detail]
  for (let i = 0; i < segments; i++) {
    const y = (t: number) => 0.76 * (i + t) / segments - 0.005
    m.tube([palmStem(y(0)), palmStem(y(0.34)), palmStem(y(0.67)), palmStem(y(1))],
      [0, 0.34, 0.67, 1].map(t => 0.019 - 0.006 * y(t) + 0.003 * Math.sin(8 * y(t))),
      sides, tiles.palmBark)
  }
  if (detail) {
    m.tube([palmStem(-0.01), palmStem(0.032), palmStem(0.082)],
      [0.041, 0.027, 0.019], sides, tiles.bark, 0.85)
  }
  const crown = palmStem(0.754)
  const n = [4, 6, 10][detail]
  for (let i = 0; i < 23; i++) {
    const rank = i / 22
    const a = i * 2.39996 + (rand() - 0.5) * 0.3
    const rise = -0.19 + rank * 1.92 + rand() * 0.26
    const bend = 1.62 + rand() * 0.5 - rank ** 5 * 0.78
    const length = 0.305 + 0.089 * sin(rank * PI) + rand() * 0.033 - rank ** 4 * 0.075
    const width = (0.043 + 0.015 * rand()) * (1 - rank ** 7 * 0.46)
    const twist = (rand() - 0.5) * 0.85
    const light = 0.66 + rank * 0.33 + 0.19 * rand()
    if (detail === 0 && i % 4 === 1) continue
    const tint = new THREE.Color(i <= 1 ? 0xc98c42 : i <= 5 ? 0xb9d0c8 : 0xbaddff)
    const path: THREE.Vector3[] = []
    for (let j = 0; j <= n; j++) {
      // Circular arch, slightly twisted along the midrib. Each side hangs
      // below the spine and turns progressively downward near the tip.
      const t = j / n, b = rise - bend * t
      const r = 0.006 + (sin(rise) - sin(b)) * length / bend
      const h = (cos(b) - cos(rise)) * length / bend + (rank - 0.5) * 0.03
      const angle = a + twist * t * 0.45
      const p = radial(angle, r, h).add(crown)
      path.push(p)
      const normal = radial(angle, -sin(b), cos(b))
      const side = radial(angle + PI / 2)
      for (let k = 0; k < 2; k++) {
        const dir = k ? 1 : -1
        const fold = 0.52 + rank * 0.11 + twist * t * dir
        const n2 = normal.clone().addScaledVector(side, fold * dir).normalize()
        const edge = p.clone().addScaledVector(side, width * dir)
          .addScaledVector(normal, -width * fold).addScaledVector(up, -width * 0.22)
        const tile = tiles.frond[(i + k) % 2]
        const brightness = light * (0.58 + Math.min(t * 1.6, 0.66))
        const q = m.point(p, normal, tile, t, 0.008, brightness, tint)
        m.point(edge, n2, tile, t, 1, brightness * 1.15, tint)
        if (j) m.quad(q - 4, q - 3, q + 1, q)
      }
    }
    if (detail === 2) {
      m.tube(path.slice(0, 7), [0.0047, 0.004, 0.0032, 0.0024, 0.0017, 0.0012, 0.0008],
        3, tiles.white, light, new THREE.Color(i < 5 ? 0x89653b : 0x9b9b45))
    }
  }
  if (detail > 0) {
    for (let i = 0; i < 10; i++) {
      const p = radial(i * 2.4, 0.018, -rand() * 0.022).add(crown)
      m.tube([p, p.clone().addScaledVector(up, -0.009), p.clone().addScaledVector(up, -0.024)],
        [0.002, 0.011, 0.003], 5, tiles.white, 0.85 + rand() * 0.3, new THREE.Color(0x949234))
    }
  }
  if (vines) {
    // The median palms on Mahatma Gandhi Road carry climbing pothos.
    const count = [16, 66, 136][detail]
    for (let i = 0; i < count; i++) {
      const a = i * 2.4 + rand() * 0.45
      const y = (i + rand()) / count * 0.41 + 0.046
      const p = palmStem(y).add(radial(a, 0.032 + rand() * 0.022))
      const w = (0.03 + rand() * 0.023) * (detail === 0 ? 2 : detail === 1 ? 1.4 : 1)
      const d = radial(a + rand() - 0.5, -w * (0.3 + rand() * 0.48), w * (1.1 + rand() * 0.32))
      m.spray(p, radial(a + PI / 2, w, w * 0.84 * (rand() - 0.5)), d, radial(a, 1, 0.24),
        tiles.vine, 0.52 + rand() * 0.63, white, 0.72)
    }
  }
  return m.geometry()
}

export function tree(detail: number, seed: number, treeWell = false) {
  const m = new Model(), rand = randomSource(seed)
  const sides = [4, 7, 11][detail]
  const fork = v(0.012, 0.324, 0.021)
  m.tube([v(0, -0.015, 0), v(0, 0.068, 0.006), v(0.017, 0.183, 0.015), fork],
    treeWell ? [0.031, 0.023, 0.022, 0.026] : [0.064, 0.039, 0.032, 0.035], sides, tiles.bark, 0.78)
  if (detail === 2 && !treeWell) {
    for (let i = 0; i < 6; i++) {
      m.tube([radial(i, 0.02, 0.135), radial(i, 0.051, 0.023), radial(i, 0.135, -0.009)],
        [0.010, 0.021, 0.006], 5, tiles.bark, 0.78)
    }
  }
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4 + rand() * 0.4
    const central = i === 6
    const r = central ? 0.061 : 0.222 + rand() * 0.12
    const y = central ? 0.642 : 0.41 + rand() * 0.193
    const p = radial(a, 0.007, 0.259 + rand() * 0.065).add(v(0.012, 0, 0.021))
    const q = radial(a + rand() * 0.6 - 0.3, r * 0.43, (p.y + y) * 0.5 + rand() * 0.08 - 0.02)
    const end = radial(a, r, y)
    if (detail) {
      const branch = new THREE.CatmullRomCurve3([p, q, end]).getPoints(4)
      m.tube(branch, [0.024, 0.02, 0.015, 0.011, 0.008], detail * 2 + 2, tiles.bark, 0.55)
    } else m.tube([p, end], [0.024, 0.0095], 3, tiles.bark, 0.59)
    for (let j = -1; j <= 1; j++) {
      const t = a + j * 0.58 + rand() * 0.28 - 0.14
      const extent = central ? 0.09 : j === 0 ? 0.51 : 0.215 + rand() * 0.22
      const h = central ? 0.831 : y + 0.10 + rand() * 0.125
      const tip = radial(t, extent, h)
      const mid = end.clone().lerp(tip, 0.59).add(radial(t + PI / 2, rand() * 0.08 - 0.04))
      if (detail === 2) {
        m.tube([end, mid, tip], [0.012, 0.007, 0.002], 4, tiles.bark, 0.65)
        const twig = mid.clone().add(radial(a + j, 0.091, 0.069))
        m.tube([mid, twig], [0.006, 0.001], 3, tiles.bark, 0.58)
      } else if (detail === 1) m.tube([end, tip], [0.011, 0.002], 3, tiles.bark, 0.67)

      const leafRand = randomSource(seed + (i * 3 + j + 2) * 289)
      // Small hue changes between shoots survive the lower resolution
      // atlas mipmaps and break up the uniform green across a crown.
      const warmth = .5 + .5 * Math.cos(t * 7 + i)
      const leafTint = new THREE.Color().setRGB(.84 + warmth * .37, .99, 1.14 - warmth * .35)
      const sprays = [2, 5, 9][detail]
      for (let k = 0; k < sprays; k++) {
        const dir = t + k * 2.4 + leafRand() * 0.37
        const outer = k > 2
        const radius = outer ? 0.139 : 0.043
        const pos = tip.clone().add(radial(dir, radius, (leafRand() - 0.5) * radius))
        const size = (outer ? 0.24 : 0.405) * (0.88 + leafRand() * 0.32) * (detail === 0 ? 1.21 : 1)
        const width = radial(dir + PI / 2, size, size * (leafRand() - 0.5) * 0.53)
        const reach = outer ? .43 + .12 * Math.sin(dir * 3) : .26
        const rise = radial(dir, size * reach, size * (.48 + leafRand() * .35))
        const norm = radial(dir, 0.54, 0.39 + 0.43 * leafRand())
        const light = (0.75 + leafRand() * 0.81) * (h + 0.37) * (outer ? 1.13 : 0.86)
        m.spray(pos, width, rise, norm, tiles.canopy[(i + k) % 3], light, leafTint, 0.25)
      }
    }
  }
  return m.geometry()
}

export function shrub(detail: number, pink: boolean, variegated = false) {
  const m = new Model(), rand = randomSource(552)
  const petals = new THREE.Color(pink ? 0xff3a68 : 0xffae3b)
  if (detail) {
    for (let i = 0; i < 3; i++) {
      m.tube([v(0, -0.11, 0), radial(i * 2.1, 0.23, 0.44)], [0.044, 0.008], 3, tiles.bark, 0.65)
    }
  }
  for (let i = 0; i < (detail ? 22 : 9); i++) {
    const a = i * 2.4
    const r = 0.38 * rand()
    const h = 0.615 - 0.8 * r
    const p = radial(a, r, h)
    const size = (detail ? 0.92 : 1.04) - r * 0.29
    const rise = radial(a, 0.29, size * (0.85 + rand() * 0.38))
    const normal = radial(a, 0.67, 0.53)
    m.spray(p, radial(a + PI / 2, size, rand() * 0.23 - 0.115), rise, normal, tiles.shrub, 0.88 + rand() * 0.4)
    if (variegated) {
      // Young leaves spill over the low concrete rim at Java Green.
      const tip = p.clone().addScaledVector(rise, 0.26)
      const tint = new THREE.Color().setRGB(i % 2 ? 1.88 : 1.3, 1.34, 0.67)
      m.spray(tip, radial(a + PI / 2, 0.52), radial(a, 0.31, 0.43), normal, tiles.shrub, 1.55, tint, 0.48)
    } else if (i % 3 === 0) {
      const tip = p.clone().addScaledVector(rise, 0.284)
      m.spray(tip, radial(a + PI / 2, 0.25), radial(a, 0.13, 0.18), normal, tiles.flower, 1.25, petals, 0.8)
    }
  }
  return m.geometry()
}

export function tuft() {
  const m = new Model()
  for (let i = 0; i < 3; i++) {
    const a = i * PI * 2 / 3
    m.spray(radial(a, 0.11, 0.48), radial(a + PI / 2, 1.34), radial(a, 0.22, 1),
      radial(a, 0.38, 1), tiles.grass, 1.35, white, 0.29)
  }
  return m.geometry()
}

// A clipped hedge has a softly bevelled top and a much darker, recessed base.
// The shader adjusts UVs to the individual length of each run.
export function hedge() {
  const pos: number[] = [], uv: number[] = [], rgb: number[] = [], idx: number[] = []
  const section = [[0, -0.415], [0.28, -0.5], [0.86, -0.5], [0.98, -0.42],
    [1, -0.24], [1, 0.27], [0.98, 0.43], [0.88, 0.5], [0.32, 0.5], [0, 0.414]]
  function corner(x: number, [y, z]: number[], s: number, t: number) {
    pos.push(x, y, z)
    uv.push(s, t)
    const light = 0.19 + 0.94 * y
    rgb.push(light, light, light)
    return pos.length / 3 - 1
  }
  let distance = 0
  for (let i = 0; i < section.length; i++) {
    const [y, z] = section[i]
    if (i) distance += Math.hypot(y - section[i - 1][0], z - section[i - 1][1])
    const k = corner(-0.5, section[i], 0, distance)
    corner(0.5, section[i], 1, distance)
    if (i) idx.push(k - 2, k, k + 1, k - 2, k + 1, k - 1)
  }
  for (const x of [-0.5, 0.5]) {
    const center = corner(x, [0.5, 0], 0.5, 0.5)
    for (let i = 0; i < section.length; i++) {
      const [y, z] = section[i]
      const k = corner(x, section[i], z + 0.5, y)
      if (i) idx.push(...(x < 0 ? [center, k, k - 1] : [center, k - 1, k]))
      if (i === section.length - 1) idx.push(...(x < 0 ? [center, center + 1, k] : [center, k, center + 1]))
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
