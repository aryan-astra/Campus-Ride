import raw from './map.json' with { type:'json' }
export type Point = [number, number]
export interface Building {
  id: number
  kind: string
  name?: string
  levels?: number
  height?: number
  points: Point[]
  holes?: Point[][]
}
export interface Road {
  id:number
  kind:string
  name?:string
  points:Point[]
  width:number
  oneway?:boolean
}
export const campus = raw as unknown as {
  buildings:Building[], areas:(Building & {sport?:string})[], roads:Road[], railways:Road[],
  bounds:[number,number,number,number], pois:{x:number,z:number,kind:string,name?:string}[]
}
// The mapped south edge reaches the roadway. Preserve the measured
// road alignment and restore the forecourt between the road and wings.
// Keep the source map intact for provenance and the surrounding lane.
const originalTech=campus.buildings.find(b=>b.id===188582618)!
originalTech.points=originalTech.points.map(([x,z],i)=>[x,(i===7?-166.5:z)-20])
export const techApproach={
  x:144.18,z:-193.78,yaw:-.077984883,rise:5.2,count:30,top:6,
  run:20.4,land:3.3,left:-37,right:33.6,sign:4.27
} as const
export function techPosition(u:number,d:number){
  const {x,z,yaw}=techApproach,c=Math.cos(yaw),s=Math.sin(yaw)
  return {x:x+c*u-s*d,z:z+s*u+c*d,yaw}
}
const path=campus.roads.find(r=>r.id===188582613)!
path.points=[path.points[0],...[26.4,6,2.48].map(d=>{
  const {x,z}=techPosition(-2.73,d)
  return [x,z] as Point
})]
// Tour 268 → 283 → 271 → 270 → 273 → 279 follows the avenue of
// tree wells along the northern ends of four residential wings. Keep
// Manoranjitham's mapped frontage and the Vanga Laundry clearance.
const dining=campus.buildings.find(b=>b.id===241765446)!
Object.assign(dining,{name:'Avvaiyar Block and D Mess',levels:4,height:19})
campus.buildings.push(
  {id:-283,name:'Mullai Hostel',kind:'hostel',levels:7,
    points:[[18,255],[18,326],[44,326],[44,255]]},
  {id:-273,name:'Thamarai Hostel',kind:'hostel',levels:7,
    points:[[52,255],[52,326],[78,326],[78,255]]},
  {id:-279,name:'Malligai Hostel',kind:'hostel',levels:7,
    points:[[91,255],[91,330],[114.1,330],[114.1,312],[117.6,312],[117.6,255]]},
  {id:-3279,name:'Hostel gym',kind:'sports_centre',levels:1,height:3.2,
    points:[[96,234],[105,234],[105,216],[96,216]]}
)
export const malligai={x:104.3,z:255} as const
export const hostelWells=[5,13,21,26,36,45,53,61,69,77,85,93,99,111] as const
export const hostelLaneZ=244.8
// The west wing of Vendhar Square appears opposite the mapped food gallery
// in Main Campus 09:28. Fit its estimated outline to the edge of the garden,
// leaving the crosswalks to Tech Park and the main avenue open at both ends.
campus.buildings.push({id:-1447,name:'Museum',kind:'museum',levels:2,height:9,
  points:[[154.6,-139],[155.62,-21],[147.02,-21],[146,-139]]})
// Short estimated link from the road to the otherwise isolated parking polygon.
campus.roads.push({id:-67,kind:'service',width:7.2,points:[[-67,-161],[-67,-139]]})
export const mainRoads = new Set([188574985,188574997,188574989,188574994,188574981,188574979,188574980,188574978])
export const walkOnly = new Set(['steps','path','footway'])
export const east = Math.PI/2
export const destinations = [
  ['Arch Gate', -317.3,-11.6,east+.032,79],
  ['University Building',-221,-8.6,east+.05,217],
  ['Chola Statue',-151.7,-5.11,east+.05,251],
  ['Central Library', -125,-57,0.06,175],
  ['Sports Arena',-182,-154,-east,230],
  ['Ganesh Temple',-113,-2,east,183],
  ['Java Food Court',38,-2.5,east,248],
  ['Clock Tower',60,-3,east,237],
  ['Tech Park',142,-155,0,10],
  ['Tech Park 2',199,-158,0,289],
  ['TP Ganesan Auditorium',291,-154,0,9],
  ['SRM Hospital',338,-6.55,east,239],
  ['Paari Hostel',-80.8,51,Math.PI,278],
  ['Kaari Hostel',-80.4,94,Math.PI,269],
  ['Oori Hostel',-80,129,Math.PI,277],
  ['Adhiyaman Hostel',-79,166,Math.PI,266],
  ['Nelson Mandela Hostel',-78,209,Math.PI,272],
  ['Sannasi Hostel',-2,111,0,285],
  ["Women's Hostel",224,177,east,60],
  ['C. V. Raman Block',39,-239,-east,5],
  ['Main Block',-536,256,Math.PI,231],
  ['SRM Hotel',-312,-83,0,234],
  ['Malligai F Block',malligai.x,malligai.z-3.2,Math.PI,279],
  ['N Block',252,260.5,1.607,0],
  ['Vendhar Square',159.65,-127.60,0,0],
  ['Nalan Block',88.85,175,-east,196],
].map(([name,x,z,yaw,pano])=>({name:String(name),x:+x,z:+z,yaw:+yaw,pano:+pano}))
export type Place = typeof destinations[number]
export function closestPlace(x:number,z:number) {
  let best=destinations[0], dist=Infinity
  for(const p of destinations){
    const d=Math.hypot(x-p.x,z-p.z)
    if(d<dist){best=p;dist=d}
  }
  return {best,dist}
}
export function within(x:number,z:number,p:Point[]) {
  let ok=false
  for(let i=0,j=p.length-1;i<p.length;j=i++){
    const [a,b]=p[i], [c,d]=p[j]
    if((b>z)!==(d>z) && x<(c-a)*(z-b)/(d-b)+a) ok=!ok
  }
  return ok
}
export function distanceSq(x:number,z:number,a:Point,b:Point){
  const dx=b[0]-a[0],dz=b[1]-a[1]
  const t=Math.min(1,Math.max(0,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)))
  return (a[0]+t*dx-x)**2+(a[1]+t*dz-z)**2
}
export function randomSequence(seed:number){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
}
