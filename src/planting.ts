import { campus, destinations, hostelLaneZ, hostelWells, distanceSq, mainRoads, randomSequence, walkOnly, within, type Point } from './data.ts'
import { blockedForPlanting as blocked, roadClearance, solid } from './motion.ts'
import type { Plant } from './vegetation.ts'

// Follow the two surveyed carriageways rather than projecting a straight
// divider across their bends. The three runs end short of the traffic islands.
const avenues = [
  [-280, -154, 188574985, 188574997],
  [-112, 68, 188574989, 188574994],
  [110, 349, 188574981, 188574979],
]
function lane(id: number) {
  const points = campus.roads.find(r => r.id === id)!.points.slice().sort((a, b) => a[0] - b[0])
  return (x: number) => {
    let i = 1
    while (i < points.length - 1 && points[i][0] < x) i++
    const [x0, z0] = points[i - 1], [x1, z1] = points[i]
    return z0 + (x - x0) * (z1 - z0) / (x1 - x0)
  }
}

// Masonry planters on the Vendhar and hostel frontages. Keep these
// locations shared with the planter bodies in landscape.ts.
export const beds = [
  [168.9,-52], [168.7,-72], [168.5,-101], [168.4,-120], [168.1,-142],
  [-72.4,121.5], [-71.6,141], [-70.6,163.6], [-70.3,184], [-69.4,206.5],
  [-69.3,231],
] as const

export const fanPalms = [[114,-36,1.1],[119,-54,.78],[121,-101,1.17],[144,-119,.92]] as const
export const limestone = [[110,-29],[113,-44],[112,-83],[133,-116]] as const

const entries = [
  [99, 155, -148, -15], // landscaped lawn facing the School of Architecture
  [164, 171, -149, -17], // Vendhar shopfronts
  [-93,-72,21,33], [-78,-68,38,113], // gates and Paari / Kaari canopies
  [-77,-62,115,151], [-76,-65,155,236], [-80,-68,251,266], // hostel doors
  [28.4,37.5,162.4,234], // Nalan west approach and ramp ends
  [-14,121,232,258], [242,256,248,273], [2,12,112,134], // Malligai, N and Sannasi
  [216,228,180,219], [-265,-231,-52,-28], [-215,-175,-26,-14],
  [-312,-263,-52,-21],
  [-322, -282, -24, 13.3], // Arch Gate forecourt
  [102, 182, -205, -162], [124, 161, -165, -142], [177, 217, -176, -148], // Tech Park entrances
  [-149, -130, -68, -38], [-235, -208, -64, -30], // Library and University Building
  [271, 318, -179, -143], // Auditorium steps
  [30, 73, -19, -9], [-120, -90, -21, -6], // Java and temple
]
const areas = campus.areas.map(a => {
  const x = a.points.map(p => p[0]), z = a.points.map(p => p[1])
  return { ...a, l: Math.min(...x), r: Math.max(...x), t: Math.min(...z), b: Math.max(...z) }
})
const clearings = areas.filter(a => ['pitch', 'playground', 'parking'].includes(a.kind))
function reserved(x: number, z: number) {
  if (destinations.some(p => (p.x-x)**2 + (p.z-z)**2 < 3.3**2)) return true
  if ((x + 133.4) ** 2 + (z - 3.54) ** 2 < 19 ** 2 || (x - 89.3) ** 2 + (z - 6.36) ** 2 < 19 ** 2) return true
  for (const [l, r, t, b] of entries) if (x >= l && x <= r && z >= t && z <= b) return true
  for (const a of clearings) {
    if (x >= a.l - 1 && x <= a.r + 1 && z >= a.t - 1 && z <= a.b + 1) return true
  }
  for (const rail of campus.railways) {
    if (x > -200) break
    for (let i = 1; i < rail.points.length; i++) {
      if (distanceSq(x, z, rail.points[i - 1], rail.points[i]) < 16) return true
    }
  }
  return false
}

let layout: Plant[] | undefined

// Pano 079 looks through both arches into overlapping crowns. Spread
// them across MG Road from the verges, clear of the two pedestrian arches,
// the driving apron and the central row of vine palms.
function westPlanting(plants: Plant[]) {
  const rand=randomSequence(790199)
  const canopy=(x:number,z:number,height:number,width:number,depth:number)=>{
    if(blocked(x,z,.86)||roadClearance(x,z)<1.6)return
    plants.push({kind:'tree',x,z,height,width,depth,rotation:(rand()-.5)*.31})
  }
  for(const [x,z,h,w,d] of [
    [-280,-19.86,15.6,13.4,21],[-279.86,10.88,16.9,13.4,20.2],
    [-272.9,-17.99,9.74,9.68,14.2],[-272.1,9.17,10.8,11.9,15.4],
    [-260.6,-18.29,13.8,15.5,20.1],[-260.8,10.31,14.1,13.8,20.2],
    [-240.6,-16.67,11.23,11.6,17.5],[-239.3,11.57,11.8,13.7,17.9],
    [-218.1,-16.38,14.7,14.2,19.7],[-218.9,12.64,13.9,14.7,19.4],
  ])canopy(x,z,h,w,d)

  // Shorter, irregular growth behind the south balustrade, below the MBA
  // windows. The hard edge of the cobbled apron is at z = 13.3.
  canopy(-298.95,14.19,6.1,7.51,5.42)
  canopy(-305.37,14.66,5.25,6.67,5.72)
  for(let i=0;i<19;i++){
    const x=-310+i*1.07, narrow=x> -299
    const z=(narrow?13.97:14.65)+.13*rand()
    plants.push({kind:'bush',x,z,height:2.3+rand()*1.52,width:2.36,depth:narrow ? .99 : 1.87,rotation:0})
  }

  // The lower canopy in 199/b extends down to the level of the pots.
  // Follow the hotel garden outside the north parapet of the UB walk.
  canopy(-273.18,-53.35,7.78,9.4,6.6)
  canopy(-268.44,-55.13,10.3,11.8,8.38)
  canopy(-260.13,-54.56,6.37,8.7,6.75)
  canopy(-254.11,-55.95,8.86,10.5,6.9)
  for(let i=0;i<28;i++){
    const x=-278.44+1.12*i,z=-51.95-i*.148-rand()*.43
    plants.push({kind:'bush',x,z,height:2.15+rand()*1.62,width:2.6,depth:1.91,rotation:0})
  }
  for(const [id,side] of [[188574985,-1],[188574997,1]]){
    const center=lane(id)
    for(const [a,b] of [[-280,-274],[-271,-264],[-263,-257],[-244,-238],[-237,-230]]){
      for(let x=a;x<b;x+=1.22){
        // Keep the guided dismount and the turn into the west walk open.
        if(side<0 && (Math.abs(x+272)<2 || Math.abs(x+264)<2))continue
        const z=center(x)+side*(6.87+rand()*.65)
        if(!blocked(x,z,.92))plants.push({kind:'bush',x,z,height:1.12+rand()*.91,width:1.73,depth:1.54})
      }
    }
  }
}

/** Generate the campus planting once and register solid trunks and dividers
 * with the same collision map as the buildings. Shrubs and grass are soft. */
export function plantCampus(): Plant[] {
  if (layout) return layout
  const rand = randomSequence(648322)
  const plants: Plant[] = []
  const occupied = new Map<number, Point[]>()
  function tree(x: number, z: number, height: number, palm = false, gap = 7, vines = false) {
    if (reserved(x, z) || roadClearance(x, z) < 1.03 || blocked(x, z, palm ? 1.1 : 1.9)) return false
    const cell = Math.floor(x / 12) * 1000 + Math.floor(z / 12)
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const near = occupied.get(cell + i * 1000 + j)
      if (near) for (const [a, b] of near) if ((x - a) ** 2 + (z - b) ** 2 < gap ** 2) return false
    }
    if (!occupied.has(cell)) occupied.set(cell, [])
    occupied.get(cell)!.push([x, z])
    plants.push({ x, z, height, kind: palm ? 'palm' : 'tree', vines })
    return true
  }

  function border(x: number, z: number, grass = false) {
    if (reserved(x, z) || blocked(x, z, 0.76) || roadClearance(x, z) < (grass ? 0.42 : 0.86)) return
    plants.push({ x, z, kind: grass ? 'grass' : 'bush', height: grass ? 0.32 + rand() * 0.37 : 0.74 + rand() * 0.55 })
  }

  // Frame the arch from outside its paved apron and the MBA wing.
  tree(-309.2, 16.4, 10.7)
  tree(-286.6, -25.5, 9.9)
  tree(-284.8, 13.7, 13.8)

  for (const [start, end, northId, southId] of avenues) {
    const north = lane(northId), south = lane(southId)
    const median = (x: number) => (north(x) + south(x)) / 2
    for (let x = start + 3; x < end - 1; x += 11) {
      tree(x, median(x), 10.7 + rand() * 2.45, true, 7, true)
    }
    // Short pieces allow the hedge to follow both the bends and the varying
    // width of the central reservation without extending onto the asphalt.
    const steps = Math.ceil((end - start) / 8)
    for (let k = 0; k < steps; k++) {
      const a = start + (end - start) * k / steps, b = a + (end - start) / steps
      const x = (a + b) / 2, z = median(x)
      const clearance = Math.min(roadClearance(a, median(a)), roadClearance(b, median(b)), roadClearance(x, z))
      if (clearance < 0.92 || blocked(x, z, 1)) continue
      const dz = median(b) - median(a)
      plants.push({
        kind: 'hedge', x, z, height: 0.93, depth: Math.min(3.4, 2 * clearance - 0.82),
        width: Math.hypot(b - a, dz) + 0.015, rotation: -Math.atan2(dz, b - a),
      })
    }
    for (const side of [-1, 1]) {
      const edge = side < 0 ? north : south
      for (let x = start + 2; x < end; x += 11) {
        const z = edge(x) + side * (5.8 + rand() * 0.65)
        tree(x, z, 12.2 + rand() * 3.8)
        if (rand() < 0.4) {
          for (let j = 1; j <= 4; j++) border(x + j * 1.32, edge(x + j * 1.32) + side * 5.2)
        }
      }
    }
    for (const x of [start, end]) for (const side of [-1, 1]) border(x, median(x) + side * 0.72)
  }

  for (let i=0;i<13;i++) tree(366.8-i*.145,-147+i*10.16,8.4+rand()*1.4,true)
  // Shaded campus lanes. Test the offset against every road so the planting
  // stops at junctions, steps and paths, including on the hostel loop.
  for (const road of campus.roads) {
    if (mainRoads.has(road.id) || walkOnly.has(road.kind)) continue
    const campusLane = road.kind === 'service'
    for (let i = 1; i < road.points.length; i++) {
      const [x, z] = road.points[i - 1]
      const dx = road.points[i][0] - x, dz = road.points[i][1] - z, length = Math.hypot(dx, dz)
      const step = campusLane ? 11.7 : 22
      for (let s = 4; s < length; s += step) for (const side of [-1, 1]) {
        if (rand() < (campusLane ? 0.16 : 0.49)) continue
        const offset = side * (road.width / 2 + 1.66 + rand() * 1.6)
        const tx = x + (s * dx - offset * dz) / length, tz = z + (s * dz + offset * dx) / length
        if (tx < -650 || tx > 554 || tz < -352 || tz > 365) continue
        const palm = rand() < 0.17
        if (!tree(tx, tz, 8.4 + rand() * 4.7, palm)) continue
        if (rand() < 0.27) {
          border(tx + 1.7 * dx / length, tz + 1.7 * dz / length)
          border(tx + 2.7 * dx / length, tz + 2.7 * dz / length, true)
        }
      }
    }
  }

  // Irregular groups of mature trees and understory in mapped parks.
  for (const park of areas.filter(a => a.kind === 'park')) {
    const w = park.r - park.l, d = park.b - park.t
    for (let i = 0; i < w * d / 172; i++) {
      const x = park.l + rand() * w, z = park.t + rand() * d
      if (!within(x, z, park.points) || !tree(x, z, 6.9 + rand() * 7.6, rand() < 0.19, 6.4)) continue
      border(x + rand() * 5 - 2.5, z + rand() * 5 - 2.5, rand() < 0.49)
    }
  }
  // Break up the skyline behind the buildings and give the open areas
  // distinct groves and clearings instead of distributing trees on a grid.
  for (let i = 0; i < 530; i++) {
    const x = -915 + rand() * 1850, z = -595 + rand() * 1124
    const palm = rand() < 0.16
    for (let j = 0; j < 4; j++) {
      const tx = x + (rand() - 0.5) * 38, tz = z + (rand() - 0.5) * 38
      if (roadClearance(tx, tz) < 4 || blocked(tx, tz, 3.3)) continue
      tree(tx, tz, 7.6 + rand() * 7.7, palm, 7.2)
    }
  }

  // Open, mown centre, bordered by mature trees. Keep the photo sightline
  // between the School of Architecture and the Tech Park towers open.
  const garden = randomSequence(13331)
  for (let i = 0; i < 13; i++) {
    const x = 139.6 + garden() * 2.8, z = -24 - 9.4*i
    if (!blocked(x,z,2) && roadClearance(x,z) > 2.2) {
      plants.push({x,z,kind:i%4===0?'palm':'tree',height:9.6+garden()*2.3})
    }
    if (i % 4 === 1) plants.push({x:125+garden()*8,z,kind:'tree',height:10.1+garden()*2})
  }
  // Based on the two lines of trees framing the ceremonial west walk
  // in scene 199. Leave the centre clear from the apron to the steps.
  for(const [x,z,h] of [[-302,14.18,9.7],[-286,12.58,13.34],[-294,-52.5,12.5],
    [-277,-51.7,14],[-262,-28.9,13.9],[-254,-27.86,15.1],[-236,-29.14,12.8],
    [-264,-53,13.7],[-244,-55.8,15.6],[-229,-58.2,13.7]]){
    if(!blocked(x,z,1.25)&&roadClearance(x,z)>1.15){
      plants.push({x,z,height:h,kind:'tree',width:h*1.04})
      for(let j=0;j<4;j++)plants.push({x:x+j*.65-1,z:z+.46,kind:'bush',height:1.06+j*.12})
    }
  }
  for(const [i,x] of hostelWells.entries()) {
    const height=3.72+(i*7%5)*.68
    plants.push({x,z:hostelLaneZ,kind:'tree',treeWell:true,height,width:height*.69})
    for(let j=0;j<5;j++){
      const angle=j*2.4
      plants.push({x:x+.49*Math.sin(angle),z:hostelLaneZ+.47*Math.cos(angle),height:.59,kind:'grass'})
    }
  }
  for (const [x,z] of beds) for (let i=-1;i<=1;i++) {
    plants.push({x,z:z+i*.79,kind:'bush',height:1.03+garden()*.16,width:.8,depth:.91})
  }
  // A low ribbon of flowering plants below the palms on the medical side.
  // This lane is undivided on the map, so use the verge for the flowers.
  for (let i=0;i<50;i++) {
    const x=364.7-i*.034,z=-147+i*2.54
    if (blocked(x,z,.88)||roadClearance(x,z)<1.8)continue
    plants.push({x,z,kind:'bush',height:.77+garden()*.27})
    if (i%4===0) for(let j=0;j<3;j++)plants.push({x:x-.85,z:z+j*.43,kind:'grass',height:.41+garden()*.12})
  }
  for (const [x,z] of [[109,-35],[112,-42],[113,-87],[114,-107],[114,-127],[137,-130],[140,-47]]) {
    for (let j=0;j<14;j++) plants.push({x:x+garden()*3,z:z+garden()*3,kind:'grass',height:.3+garden()*.42})
  }

  // Short ground cover under the silver palms and between the limestone.
  // Append new beds so existing trees retain their seeded variants.
  for (const [x,z,h] of fanPalms) {
    for (let i=0;i<15;i++) {
      const a=i*2.4, r=(.68+garden()*.94)*h
      plants.push({x:x+Math.cos(a)*r, z:z+Math.sin(a)*r*.8,
        height:h*(.24+garden()*.18), kind:i%3===0?'bush':'grass'})
    }
  }
  for (const [x,z] of limestone) {
    for (let i=0;i<7;i++) plants.push({x:x+garden()*2.2,z:z+garden()*2.4,
      kind:i%3===1?'bush':'grass',height:.28+garden()*.26})
  }

  westPlanting(plants)
  // Two rows of palms run behind the low red terrace planter in views
  // 220f, 220l and 220r. Keep the break at the library entrance.
  for (const [u,h] of [[-13.95,9.95],[-9.48,10.56],[8.71,10.03],[12.98,11.2],[17.19,10.28],[21.55,11.08]]) {
    const d=9.59
    const x=-144.325-.08559*u+.99633*d,z=-48.62-.99633*u-.08559*d
    plants.push({x,z,kind:'palm',height:h})
    for(const s of [-1,1])plants.push({x:x-.14-s*.061,z:z-s*.711,kind:'bush',height:.77+.22*garden()})
  }

  for (const p of plants) {
    if (p.kind === 'tree' || p.kind === 'palm') {
      solid(p.x, p.z, p.height * (p.kind === 'tree' ? 0.047 : 0.027))
    } else if (p.kind === 'hedge') {
      const r = p.depth! / 2, steps = Math.ceil(p.width! / r)
      for (let i = 0; i <= steps; i++) {
        const d = (i / steps - 0.5) * (p.width! - r)
        solid(p.x + d * Math.cos(p.rotation!), p.z - d * Math.sin(p.rotation!), r)
      }
    }
  }
  layout = plants
  return plants
}
