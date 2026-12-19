import {Parts,paint} from './geometry.ts'
import {mainRoads,campus} from './data.ts'
import {roadClearance,blockedForPlanting as blocked,solid} from './motion.ts'
const steel='#535d60',aluminum='#bdc6c7'

export function createAvenue(){
  const p=new Parts(170)
  function sign(x:number,z:number,yaw:number,upper:string,lower:string,w=3.15) {
    const tx=paint(768,240,c=>{
      c.fillStyle='#104381';c.fillRect(0,0,768,240)
      c.strokeStyle='#efefdd';c.lineWidth=6;c.strokeRect(9,9,750,222)
      c.textAlign='center';c.fillStyle='#ffcd36';c.font='bold 76px sans-serif'
      c.fillText(upper,384,101,694)
      c.fillStyle='#fff';c.font='bold 64px sans-serif';c.fillText(lower,384,189,689)
    })
    p.box(steel,x,2.28,z,w+.06,w*.313+.06,.12,yaw)
    p.panel(tx,x+.063*Math.sin(yaw),2.28,z+.063*Math.cos(yaw),w,w*.313,yaw)
    for(const i of [-1,1]){
      const a=x+Math.cos(yaw)*i*w*.37,b=z-Math.sin(yaw)*i*w*.37
      p.cyl(aluminum,a,1.1,b,.054,2.2);p.cyl(steel,a,.26,b,.095,.52)
    }
  }
  const west=-Math.PI/2
  sign(-249,-16.46,west+.19,'UNIVERSITY BUILDING','LIBRARY    ↑')
  sign(-159,-11.86,west+.16,'←   LIBRARY','TECH PARK   ↑')
  sign(-100,17.04,west-.35,'HOSTELS   →','JAVA   ↑')
  sign(-44,-10.2,west+.3,'JAVA','FOOD COURT   ↑')
  sign(64.8,-10.96,west+.16,'←   TECH PARK','HOSPITAL   ↑')
  sign(97,-67,.16,'TECH PARK   ↑','AUDITORIUM   →')
  sign(-88,40,Math.PI+.11,'HOSTELS','PAARI    →')
  sign(208,-148,Math.PI-.15,'TECH PARK   ↑','AUDITORIUM   ←')
  sign(133,17,-west,'M.G. ROAD','ARCH GATE   ↑')

  function lamp(x:number,z:number,angle:number){
    const dx=Math.cos(angle),dz=Math.sin(angle)
    p.cyl('#3e4243',x,.26,z,.201,.52,1,8)
    p.cyl(steel,x,3.7,z,.103,7.35,.62,8)
    p.cyl(aluminum,x,1.12,z,.121,1.21,1,8)
    p.cyl('#d4a132',x,1.76,z,.124,.13,1,8)
    p.box(steel,x+.86*dx,7.61,z+.86*dz,1.97,.085,.088,-angle,.29)
    p.box('#485055',x+1.93*dx,7.91,z+1.93*dz,.995,.149,.39,-angle)
    p.box('#fbf2cc',x+1.93*dx,7.835,z+1.93*dz,.953,.061,.36,-angle)
    solid(x,z,.14)
  }
  for(const r of campus.roads){
    if(r.width<4||r.kind==='motorway'||r.points.length>16)continue
    const main=mainRoads.has(r.id)
    for(let i=1;i<r.points.length;i++){
      const [x,z]=r.points[i-1],[xx,zz]=r.points[i]
      const dx=xx-x,dz=zz-z,l=Math.hypot(dx,dz),a=Math.atan2(dz,dx)
      if(l<12)continue
      const tx=dx/l,tz=dz/l
      for(let u=11;u<l-3;u+=main?25:41){
        const side=r.id===188574979?1:-1
        const d=(r.width/2+.83)*side
        const ax=x+tx*u-d*tz,az=z+tz*u+d*tx
        if((ax<-280&&ax>-330&&Math.abs(az)<30)||Math.abs(ax)>615||Math.abs(az)>320||blocked(ax,az,.53)||roadClearance(ax,az)<.31)continue
        if(ax>239&&ax<255&&az>249&&az<271)continue
        if(ax>47&&ax<59&&az> -17&&az< -6)continue // approach to Java
        if(ax>126&&ax<161&&az>-176&&az< -162)continue
        lamp(ax,az,a-side*Math.PI/2)
      }
      // The two lanes through the arch have no painted centre dashes
      // in the MG Road panoramas.
      if(main&&r.id!==188574985&&r.id!==188574997)for(let u=2;u<l-2;u+=5.8){
        const ax=x+tx*u,az=z+tz*u
        if(ax<-279||roadClearance(ax,az,r.id)<.36)continue
        p.box('#ede6ce',ax,.007,az,2.21,.009,.093,-a)
      }
    }
  }
  for(const [x,z] of [[-164,-5.85],[-165,8.92],[55,-3.07],[55,10.98],[119,-2.62],[119,11.75]]){
    for(let k=0;k<14;k++){
      const dz=z+(k-6.5)*.51
      p.box(k%2?'#2e3031':'#efba27',x,.025,dz,.39,.054,.515)
      if(k%2)p.box('#e6e6db',x-3,.009,dz,2.61,.011,.46)
    }
  }
  return p.finish()
}
