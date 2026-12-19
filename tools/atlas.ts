import { campus, randomSequence, type Point } from '../src/data.ts'
import type { Plant } from '../src/vegetation.ts'
import { archGate } from '../src/motion.ts'
import { createGate } from '../src/gate.ts'
import { createStreet } from '../src/street.ts'
import { createAvenue } from '../src/avenue.ts'
import { javaPlants } from '../src/java.ts'
import { javaSolids } from '../src/javaLayout.ts'
import { createResidences } from '../src/residences.ts'
import { createArchitecture, dimensions } from '../src/architecture.ts'
import { plantCampus } from '../src/planting.ts'

// The same world-space atlas reaches all the paving, paths and grass. R holds
// baked contact shade, G and B are directional occlusion at two sun elevations.
function shadowAtlas(plants:Plant[]){
  const w=3072,h=2048
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  const g=c.getContext('2d',{alpha:false,willReadFrequently:true})!
  g.fillStyle='#fff';g.fillRect(0,0,w,h)
  g.translate(w/2,h/2);g.scale(2.25,2.25)
  const rnd=randomSequence(2295)
  const poly=(p:Point[],dx=0,dz=0)=>{
    g.beginPath()
    p.forEach(([x,z],i)=>i?g.lineTo(x+dx,z+dz):g.moveTo(x+dx,z+dz))
    g.closePath()
  }
  g.lineJoin='round'
  // Use multiply to let the colour channels accumulate independently.
  g.globalCompositeOperation='multiply'
  for(const b of campus.buildings){
    if(b.id===188582617)continue // Java is an open court with separate canopies
    poly(b.points)
    for(const [line,a] of [[9,.09],[4,.18],[2,.24]]){
      g.strokeStyle='rgba(0,255,255,'+a+')';g.lineWidth=line;g.stroke()
    }
    const height=dimensions(b).h
    for(const evening of [false,true]){
      const u=height*(evening?1.95:.666),v=height*(evening?.62:.44)
      g.fillStyle=evening?'#ffff32':'#ff36ff'
      poly(b.points,u,v);g.fill()
      for(let i=0,j=b.points.length-1;i<b.points.length;j=i++){
        const a=b.points[i],d=b.points[j]
        poly([a,d,[d[0]+u,d[1]+v],[a[0]+u,a[1]+v]])
        g.fill()
      }
    }
  }
  // Arch Gate is a freestanding structure outside the footprint database.
  const {z:gateZ,tower,halfWidth,road,radius}=archGate
  const jambs=[gateZ-tower,gateZ+tower]
  for(const evening of [false,true]){
    g.fillStyle=evening?'#ffff2c':'#ff31ff'
    const dx=evening?2.29:.667,dz=evening?.676:.44
    for(const [z,h,w] of [...jambs.map(z=>[z,17.5,2*halfWidth]),[gateZ,13.1,2*(road-radius)]]){
      poly([[-292,z-w/2],[-292+h*dx,z-w/2+h*dz],[-288.6+h*dx,z+w/2+h*dz],[-288.6,z+w/2]])
      g.fill()
    }
    poly([[-292+11*dx,jambs[0]+11*dz],[-288+15.4*dx,jambs[0]+15.4*dz],
      [-288+15.4*dx,jambs[1]+15.4*dz],[-292+11*dx,jambs[1]+11*dz]])
    g.fill()
    for(const side of [-1,1]){
      const z=-5.45+side*17
      g.fillRect(-309,z,20.1,1.32)
    }
  }
  g.fillStyle='rgba(0,255,255,.41)'
  for(const z of [gateZ,...jambs]){
    g.beginPath();g.ellipse(-290.3,z,2.4,2.47,0,0,Math.PI*2);g.fill()
  }
  for(const [x,z,r] of [[-301.8,-6.1,1.75],[-301.8,-6.1,1.2]]){
    g.beginPath();g.ellipse(x,z,r,r,0,0,Math.PI*2);g.fill()
  }
  for(const [x,z,w,d] of javaSolids){
    g.fillStyle='rgba(0,255,255,.27)'
    g.fillRect(x-w*.5-.22,z-d*.5-.22,w+.44,d+.44)
  }
  for(const [x,z,w,d] of [[48,-50,14,20],[32,-60,40,5],[32,-55,5,28],[67,-55,5,33]]){
    g.fillStyle='rgba(255,25,255,.64)';g.fillRect(x+1.76,z+1.22,w,d)
    g.fillStyle='rgba(255,255,24,.78)';g.fillRect(x+5.07,z+1.61,w,d)
  }
  for(const p of plants){
    if(!['tree','palm'].includes(p.kind))continue
    const palm=p.kind==='palm',height=p.height
    const r=height*(palm?.18:.375)
    if(Math.abs(p.x)>670||Math.abs(p.z)>445)continue
    for(const evening of [false,true]){
      const ds=height*(evening?1.8:.58),dt=height*(evening?.56:.37)
      const x=p.x+ds,z=p.z+dt,ink=evening?'255,255,5':'255,5,255'
      g.strokeStyle='rgba('+ink+',.73)';g.lineWidth=palm?.35:.55
      g.beginPath();g.moveTo(p.x,p.z);g.lineTo(x,z);g.stroke()
      g.fillStyle='rgba('+ink+',.33)'
      for(let j=0;j<(palm?15:36);j++){
        const angle=j*2.39996,f=Math.sqrt(rnd())*r
        g.beginPath()
        g.ellipse(x+Math.cos(angle)*f*(evening?1.4:1),z+Math.sin(angle)*f,r*(palm?.65:.14+rnd()*.38),r*(palm?.116:.14+rnd()*.22),angle,0,Math.PI*2)
        g.fill()
      }
    }
  }
  return c.toDataURL('image/webp',.89)
}

export function bake(){
  createGate()
  createArchitecture(campus.buildings)
  createStreet()
  createAvenue()
  createResidences()
  return shadowAtlas([...plantCampus(),...javaPlants()])
}
