// Java Green. All rectangles in world metres, centred on x,z. The court is
// pedestrian space inside the OSM food court outline. Only the objects below
// obstruct walking. Keep the MG Road entrance clear through x=53.
export type JavaRect = [x: number, z: number, width: number, depth: number]

// Counter centres, widths and outward normals. v=0 is the serving edge.
// Compare the Amul–Latha–Evergreen sightline in Main Campus 2:25–3:18.
const half = Math.PI / 2
export const stalls: [name: string, x:number, z:number, width:number, facing:number, depth:number][] = [
  ['Sunny Days', 41, -23, 6, Math.PI, 5],
  ['Amul', 37.6, -32.5, 6.8, half, 5.6],
  ['Latha', 37.6, -39.1, 6.4, half, 5.6],
  ['Fresh', 37.6, -45.2, 5.8, half, 5.6],
  ['Dosa', 37.6, -51.5, 6.8, half, 5.6],
  ['Evergreen', 38, -56.6, 9, 0, 5.5],
  ['Desserts', 46, -56.6, 7, 0, 5.5],
  ['Zinger', 52, -56.6, 5, 0, 5.5],
  ['Subway', 64, -56.6, 7, 0, 5.5],
  ['Yuris', 62.1, -19, 8.4, 0, 5.5],
  ['Sharjah', 69.5, -49.5, 6, -half, 5.5],
  ['Biryani', 69.5, -43.8, 5.4, -half, 5.5],
  ['Chocomans', 69.5, -38, 6.2, -half, 5.5],
  ['Google', 69.5, -32.1, 5.6, -half, 5.5],
  ['Nutty', 69.5, -26.3, 6, -half, 5.5],
]
export const beds: JavaRect[] = [[40,-15.1,17.6,3.6],[66,-15.1,18,3.6]]
export const shadeTrees: [number,number,number][] = [
  [32.41,-19.49,10.1],[31.97,-25.63,11.8],[31.25,-35.8,10.6],[35.2,-20.6,8.9],
  [47.3,-17.8,11],[57.5,-17.7,12],[46.4,-25.3,10.8],[59.5,-26.5,11],
  [40,-32,10],[42,-39,12.4],[42.4,-47.7,11],[39,-54,9],
  [57.5,-54.3,12],[65.5,-53.6,9],[66.7,-42.3,10],[66.4,-29.5,11],
]
export const bins: [x:number,z:number,angle:number][] = [
  [42.1,-37.6,-.2],[46,-52.8,0],[64.1,-45.5,half],[65.7,-27.7,half],
]
export const benches: JavaRect[] = [[46.7,-42,.6,4],[51,-51.9,4,.6],[40,-26,4,.6],[63.3,-32,.6,4]]
// Open screened dining hall spans x 48–62, z -50 to -30. Doors face
// each side. The south-facing wall is the painted one visible from the street.
export const partitions: JavaRect[] = [
  [52.5,-30,9,.19],[61,-30,2,.19],[50,-50,4,.19],[58.5,-50,7,.19],
  [48,-31,.19,2],[48,-42.5,.19,15],[62,-37.5,.19,15],[62,-49,.19,2],
]
export const tables: JavaRect[] = []
for(const x of [50.5,55,59.5])for(const z of [-38,-42,-46])
  tables.push([x,z,2.6,2.25])
tables.push([50.5,-32,2.6,2.25],[55,-32,2.6,2.25])

export const javaSolids: JavaRect[] = [
  ...partitions, ...tables, ...beds, ...benches,
  [46.53,-13.03,5.44,.1],[48.85,-12.79,.4,.4],[50.715,-16.6,1.04,.13],
  [56.51,-15.08,1.52,3.16],[49.75,-15.3,1.4,1.45], [56.4,-15.6,.49,.49], [49.9,-16.6,.49,.49],
  [32.72,-29.03,.15,.15],[37.66,-24.88,.15,.15],
  [37.85,-29.59,.51,.87],[37.82,-35.16,.44,.87],
  [47.54,-30.9,.95,1.8],[47.6,-48,.8,2.85],
]
for(const [,x,z,w,a,d] of stalls){
  const u = Math.sin(a), v = Math.cos(a)
  javaSolids.push([x-u*d/2,z-v*d/2,Math.abs(u)>.5?d:w,Math.abs(u)>.5?w:d])
}
for(const [x,z] of shadeTrees)javaSolids.push([x,z,1.03,1.03])
for(const [x,z,a] of bins)javaSolids.push([x,z,Math.abs(a)>.8?.62:1.26,Math.abs(a)>.8?1.26:.62])
