import * as THREE from 'three'
import { foliageAtlas, hedgeTexture, randomSource } from './flora/atlas'
import { hedge, palm, shrub, tree, tuft } from './flora/geometry'

export type Plant = {
  x: number
  z: number
  height: number
  kind: 'palm' | 'tree' | 'bush' | 'grass' | 'hedge'
  width?: number
  depth?: number
  rotation?: number
  vines?: boolean
  treeWell?: boolean
  variegated?: boolean
}

type Batch = THREE.InstancedMesh<THREE.BufferGeometry, THREE.Material>
type Specimen = {
  x: number
  z: number
  radius: number
  bounds: THREE.Sphere
  pose: THREE.Matrix4
  shade?: THREE.Matrix4
  tint: THREE.Color
  levels: Batch[]
  kind: Plant['kind']
}

function leafMaterial() {
  const mat = new THREE.MeshLambertMaterial({
    map: foliageAtlas(), vertexColors: true, alphaTest: 0.43, side: THREE.DoubleSide,
  })
  // The leaf cards represent volumes. Keep their smooth normals on both
  // sides, so the backs of the cards don't jump into shadow as you pass.
  mat.onBeforeCompile = program => {
    program.vertexShader = `attribute float leafExposure;
      varying float vExposure;
    ` + program.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vExposure = leafExposure;
    `)
    // Direct sunlight passing through a thin leaf is concentrated in the
    // direction of the observer looking into the sun. Use the same shadow
    // sample as Lambert lighting, retaining some scattered light in the
    // outer canopy. The campus has one directional light, always evaluated last.
    program.fragmentShader = 'varying float vExposure;\n' + program.fragmentShader
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal *= faceDirection;')
      .replace('#include <lights_fragment_end>', `
        #include <lights_fragment_end>
        #if NUM_DIR_LIGHTS == 1
          vec3 sun = directionalLights[0].color;
          vec3 towardsSun = directionalLights[0].direction;
          float forward = saturate(-dot(geometryViewDir, towardsSun));
          float forward2 = forward * forward;
          float forward4 = forward2 * forward2;
          float wrap = saturate(0.46 - 0.54 * dot(geometryNormal, towardsSun));
          float edge = vExposure * (0.21 + 0.79 * vExposure);
          vec3 irradianceThroughLeaf = mix(directLight.color, sun, edge * 0.40);
          float transmission = edge * (0.12 + 1.17 * forward4 + 0.89 * forward4 * forward4) * (0.47 + wrap);
          reflectedLight.directDiffuse += RECIPROCAL_PI * irradianceThroughLeaf * transmission
            * diffuseColor.rgb * vec3(1.61, 1.05, .55);
        #endif
      `)
  }
  return mat
}

function hedgeMaterial() {
  const mat = new THREE.MeshLambertMaterial({ map: hedgeTexture(), vertexColors: true })
  mat.onBeforeCompile = program => {
    program.vertexShader = program.vertexShader.replace('#include <uv_vertex>', `
      #include <uv_vertex>
      vec3 scale = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
      float across = abs(normal.x) > 0.99 ? scale.z : scale.x;
      vMapUv = uv * vec2(across, scale.y) * 0.83;
    `)
  }
  return mat
}

function contactMaterial() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const c = canvas.getContext('2d')!
  const shade = c.createRadialGradient(32, 32, 0, 32, 32, 32)
  shade.addColorStop(0, 'rgba(0,0,0,0.56)')
  shade.addColorStop(0.23, 'rgba(0,0,0,0.34)')
  shade.addColorStop(0.55, 'rgba(0,0,0,0.12)')
  shade.addColorStop(1, 'rgba(0,0,0,0)')
  c.fillStyle = shade
  c.fillRect(0, 0, 64, 64)
  return new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false, color: 0x12200a,
  })
}

/** Grounded, instanced planting. Lengths are metres. The optional camera
 * enables per-plant frustum culling, retaining nearby offscreen casters. */
export function createVegetation(plants: Plant[]) {
  const root = new THREE.Group()
  root.name = 'Campus vegetation'
  const rand = randomSource(7064)
  const material = leafMaterial()
  const batches: Batch[] = []
  const counts = { tree: 0, palm: 0, vine: 0, grass: 0, hedge: 0, bush: 0 }
  for (const p of plants) counts[p.kind === 'palm' && p.vines ? 'vine' : p.kind]++

  function batch(name: string, count: number, geometry: THREE.BufferGeometry,
                 mat: THREE.Material, cast: boolean) {
    const mesh = new THREE.InstancedMesh(geometry, mat, Math.max(count, 1))
    mesh.name = name
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    mesh.count = 0
    mesh.frustumCulled = false
    mesh.castShadow = cast
    mesh.receiveShadow = !mat.transparent
    root.add(mesh)
    batches.push(mesh)
    return mesh
  }

  const trees = [198, 754].map(seed => [0, 1, 2].map(lod =>
    batch('Rain trees', counts.tree, tree(lod, seed), material, lod > 0)))
  // A single seed for trees set in square paving wells keeps their projected
  // crowns broad, while reusing the existing vegetation material and LODs.
  const wells = plants.filter(p => p.kind === 'tree' && p.treeWell).length
  const inWells = wells ? [0, 1, 2].map(lod =>
    batch('Paved tree wells', wells, tree(lod, 198, true), material, lod > 0)) : undefined
  const palms = [false, true].map(vines => [0, 1, 2].map(lod =>
    batch('Palms', vines ? counts.vine : counts.palm, palm(lod, vines), material, lod > 0)))
  const shrubs = [false, true].map(pink => [0, 1].map(lod =>
    batch('Flowering shrubs', counts.bush, shrub(lod, pink), material, lod > 0)))
  const leafyCount = plants.filter(p => p.kind === 'bush' && p.variegated).length
  const leafy = leafyCount ? [0, 1].map(lod =>
    batch('Java Green planters', leafyCount, shrub(lod, false, true), material, lod > 0)) : undefined
  const hedges = [batch('Clipped hedges', counts.hedge, hedge(), hedgeMaterial(), true)]
  const grass = [batch('Grass tufts', counts.grass, tuft(), material, false)]
  const contact = batch('Plant contact shadows', plants.length,
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), contactMaterial(), false)

  const specimens: Specimen[] = plants.map(p => {
    const { x, z, height: h, kind } = p
    const yaw = p.rotation ?? (kind === 'hedge' ? 0 : rand() * Math.PI * 2)
    const width = p.width ?? (kind === 'hedge' ? h : h * (0.86 + rand() * 0.26))
    const depth = p.depth ?? (kind === 'hedge' ? h : width * (0.9 + rand() * 0.2))
    // Unpaved soil sits 6 cm below the road datum. Sink the flat-bottomed
    // hedges and tufts into it, like the flared bases on the trunk models.
    const ground = kind === 'hedge' || kind === 'grass' ? -0.06 : 0
    const pose = new THREE.Matrix4().makeRotationY(yaw).scale(new THREE.Vector3(width, h, depth)).setPosition(x, ground, z)
    const radius = 0.76 * Math.hypot(width, depth, h)
    const bounds = new THREE.Sphere(new THREE.Vector3(x, h * 0.54, z), radius)
    const variant = rand() < 0.5 ? 0 : 1
    const levels = kind === 'tree' ? (p.treeWell && inWells ? inWells : trees[variant]) : kind === 'palm' ? palms[p.vines ? 1 : 0]
      : kind === 'bush' ? (p.variegated && leafy ? leafy : shrubs[variant]) : kind === 'hedge' ? hedges : grass
    const tint = new THREE.Color().setRGB(0.79 + rand() * 0.34, 0.89 + rand() * 0.18, 0.8 + rand() * 0.34)
    const spread = kind === 'tree' ? 0.66 : kind === 'palm' ? 0.31 : kind === 'bush' ? 1.8 : 0
    const shade = spread ? new THREE.Matrix4().makeScale(width * spread, 1, depth * spread).setPosition(x, 0.018, z) : undefined
    return { x, z, radius, bounds, pose, shade, tint, levels, kind }
  })

  const view = new THREE.Frustum()
  const projection = new THREE.Matrix4()
  function update(x: number, z: number, quality: number, camera?: THREE.Camera) {
    const q = Math.min(3, Math.max(quality | 0, 0))
    const near = [17, 30, 43, 62][q], mid = [56, 82, 110, 145][q], far = [160, 230, 305, 380][q]
    if (camera) {
      camera.updateMatrixWorld()
      view.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    }
    for (const b of batches) b.count = 0
    for (const p of specimens) {
      const dx = p.x - x, dz = p.z - z
      const dist2 = dx * dx + dz * dz
      const reach = p.kind === 'grass' ? near : p.kind === 'bush' ? mid : p.kind === 'hedge' ? mid * 1.5 : far
      if (dist2 > (reach + p.radius) ** 2) continue
      if (camera && dist2 > (25 + p.radius) ** 2 && !view.intersectsSphere(p.bounds)) continue
      const lod = dist2 < near ** 2 ? 2 : dist2 < mid ** 2 ? 1 : 0
      const b = p.levels.length === 3 ? p.levels[lod] : p.levels.length === 2 ? p.levels[lod === 2 ? 1 : 0] : p.levels[0]
      b.setMatrixAt(b.count, p.pose)
      b.setColorAt(b.count++, p.tint)
      if (p.shade && dist2 < mid ** 2) contact.setMatrixAt(contact.count++, p.shade)
    }
    for (const b of batches) {
      b.visible = b.count > 0
      if (!b.visible) continue
      b.instanceMatrix.clearUpdateRanges()
      b.instanceMatrix.addUpdateRange(0, b.count * 16)
      b.instanceMatrix.needsUpdate = true
      if (b.instanceColor) {
        b.instanceColor.clearUpdateRanges()
        b.instanceColor.addUpdateRange(0, b.count * 3)
        b.instanceColor.needsUpdate = true
      }
    }
  }
  return { root, update }
}
