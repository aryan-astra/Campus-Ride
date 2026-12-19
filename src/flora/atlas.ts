import * as THREE from 'three'

import foliage from './foliage.webp'
import hedge from './hedge.webp'

// The two original procedural textures are baked to WebP so startup never
// needs to draw thousands of individual leaves. UV rectangles use pixels
// measured from the upper-left of the 2048 × 1024 foliage atlas.
export type Tile = readonly [number, number, number, number]
export const tiles = {
  canopy: [[0, 0, 448, 448], [448, 0, 448, 448], [896, 0, 448, 448]],
  shrub: [1344, 0, 448, 448],
  frond: [[0, 448, 1024, 288], [0, 736, 1024, 288]],
  palmBark: [1032, 456, 240, 560],
  bark: [1288, 456, 240, 560],
  grass: [1536, 448, 512, 576],
  flower: [1792, 0, 256, 208],
  vine: [1792, 208, 256, 208],
  white: [1856, 428, 96, 8],
} as const

export function randomSource(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export function foliageAtlas() {
  const map = new THREE.TextureLoader().load(foliage)
  map.flipY = false
  map.colorSpace = THREE.SRGBColorSpace
  return map
}

export function hedgeTexture() {
  const map = new THREE.TextureLoader().load(hedge)
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.anisotropy = 4
  map.colorSpace = THREE.SRGBColorSpace
  return map
}
