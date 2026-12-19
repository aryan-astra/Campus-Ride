import type {Scene,Vector2,WebGLRenderer} from 'three'
import {createWorld} from '../src/world.ts'
import {plantCampus} from '../src/planting.ts'
import {javaPlants} from '../src/java.ts'
import type {Point} from '../src/data.ts'
import {advance,dismount,doors,entrances,entranceTarget,java,near,nearbyDoor,onFoot,walkThrough,
  type Door,type Pose} from '../src/foot.ts'
import {blocked,canDrive,clamp,integrate,start,type Driver} from '../src/motion.ts'
import {guidance,route} from '../src/route.ts'

function check(ok:unknown,message:string):asserts ok{
  if(!ok)throw new Error(message)
}
const at=(p:Pose)=>'('+p.x.toFixed(2)+', '+p.z.toFixed(2)+')'

type World=Awaited<ReturnType<typeof createWorld>>

// Construct the game once, replacing only GPU submission. The actual builders
// register every solid before the route planner first caches terrain costs.
async function populate(){
  let hasTrees=false
  const renderer={
    shadowMap:{},extensions:{has:()=>false},
    getContext:()=>({getInternalformatParameter:()=>null}),
    getDrawingBufferSize:(v:Vector2)=>v.set(innerWidth,innerHeight),
    setRenderTarget(){},getRenderTarget:()=>null,
    render(scene:Scene){
      if(scene.isScene&&scene.getObjectByName('Campus vegetation'))hasTrees=true
    }
  }
  const world=await createWorld(renderer as unknown as WebGLRenderer,start())
  world.setQuality(0)
  world.render(0,0,false,false,0,0,0)
  check(hasTrees,'Missing outdoor vegetation')
  const trunks=[...plantCampus(),...javaPlants()].filter(p=>p.kind==='tree'||p.kind==='palm')
  check(trunks.length>0,'Missing campus trees')
  for(const {x,z} of trunks)check(blocked(x,z,.01),'Unregistered trunk at '+[x,z])
  console.log('Loaded '+trunks.length+' tree and palm colliders in the outdoor scene')
  return world
}

function face(p:Pose,yaw:number,driver:Driver){
  const delta=yaw-p.yaw
  const turn=Math.atan2(Math.sin(delta),Math.cos(delta))
  advance(p,Math.abs(turn)/1.91,0,Math.sign(turn),0,2.68,(x,z)=>onFoot(x,z,driver))
}

function walk(p:Pose,points:Point[],driver:Driver){
  const clear=(x:number,z:number)=>onFoot(x,z,driver)
  for(const [x,z] of points){
    if(near(p,{x,z})===0)continue
    face(p,Math.atan2(x-p.x,p.z-z),driver)
    const frames=Math.ceil(60*near(p,{x,z})/2.68)
    for(let n=0;n<frames;n++){
      advance(p,1/60,1,0,0,2.68,clear)
      const room=walkThrough(p,1)
      if(room>=0)return room
    }
    check(near(p,{x,z})<.045,'Walk blocked at '+at(p)+' toward '+[x,z])
  }
  return -1
}

function passArch(side:number){
  const x=-290.3,z=-5.45+side*13.24
  // Reach the walkway from spawn, then pass through the opening in both directions.
  const west:Point=[x-6,z],east:Point=[x+6,z]
  for(const mode of ['bike','car'] as const){
    const driver={...start(),mode},p=dismount(driver)
    check(p,'Cannot dismount at Arch Gate')
    check(walk(p,[[-314,p.z],[-314,z],west,east,west],driver)===-1,'Unexpected room under gate')
    check(!canDrive(x,z,Math.PI/2,mode),'Vehicle fits in pedestrian arch')
  }
  for(const s of [-1,1])check(!onFoot(x,z+s*1.5),'Missing arch pier')
  console.log('Passed pedestrian arch at z = '+z.toFixed(2))
}

// Turn and walk through the real indoor collision map. The first step
// updates the camera from the normal spawn, with no special room fixtures.
function indoorWalk(world:World,waypoints:Point[]){
  world.render(0,0,false,false,0,0,0)
  const camera=world.camera
  for(const [x,z] of waypoints){
    const dx=x-camera.position.x,dz=z-camera.position.z
    const turn=Math.atan2(dx,-dz)+camera.rotation.y
    world.rotate(-turn*innerWidth/2.65,0)
    let seconds=Math.hypot(dx,dz)/2.36
    while(seconds>0){
      const dt=Math.min(.05,seconds)
      world.render(dt,0,false,false,1,0,0)
      seconds-=dt
    }
    check(near(camera.position,{x,z})<.02,'Indoor path blocked toward '+[x,z])
  }
}

function auditoriumWalk(world:World){
  const aisle:Point[]=[[8.46,19.6],[8.46,-13.25],[10.61,-13.25],[10.61,-18]]
  indoorWalk(world,aisle)
  check(Math.abs(world.camera.position.y-3.005)<.02,'Stage missing its 1.38 m rise')
  indoorWalk(world,[...aisle.slice(0,-1).reverse(),[0,19.6]])
  check(Math.abs(world.camera.position.y-5.691)<.02,'Rear platform elevation mismatch')
}

function techParkWalk(world:World,index:number){
  const side=index===2?-1:1
  const wing=8.4*side,other=-wing
  check(world.zone()==='Tech Park lobby','Tech Park arrival must be in the lobby')
  check(world.exitGuide().door===index,'Lobby spawn is at the wrong door')
  // Holding forward from the entrance clears both columns and the open door.
  for(let i=0;i<86;i++)world.render(.1,0,false,false,1,0,0)
  check(world.zone()===doors[index].name,'Cannot walk directly to '+doors[index].name)
  indoorWalk(world,[[wing,-15],[wing,0],[other,0],[other,-9.5],[other,-15]])
  check(world.zone()===doors[5-index].name,'Could not cross to the other wing')
  // Staying in the lecture aisle, walk down to the flat landing in front of the stage.
  if(other>0){
    indoorWalk(world,[[other,-24.6]])
    check(Math.abs(world.camera.position.y-.215)<.02,'Incorrect tiered lecture floor')
  }
}

function vendharWalk(world:World,index:number){
  // Ascend the far stairs. The exit guide must cross the upper gallery,
  // descend the stair by the entrance and return to the original door.
  indoorWalk(world,[[0,-3.55],[-6.6,-3.55]])
  check(Math.abs(world.camera.position.y-3.665)<.02,'Missing Vendhar half landing')
  indoorWalk(world,[[-6.6,-5.45],[0,-5.45]])
  check(Math.abs(world.camera.position.y-5.705)<.02,'Could not reach the upstairs dining area')
  check(world.exitGuide().door===index,'Wrong Vendhar exit')
}

function enter(world:World,driver:Driver,door:Door){
  const p=dismount(driver)
  check(p,'Cannot dismount at '+at(driver))
  const target=entranceTarget(door)
  // A grid point may already be on the threshold, before the route's
  // final approach point. Respect that immediate crossing as the game does.
  let room=walk(p,route(p,target,driver),driver)
  if(room<0)check(near(p,target)<.045,'Missed entrance at '+at(p))
  else check(doors[room]===door,'Unexpected entry into '+doors[room].name+' at '+at(p))
  if(door===java){
    check(nearbyDoor(p)===-1&&p.z<door.z-8,'Expected the open Java courtyard')
    return
  }
  check(doors[nearbyDoor(p)]===door,'Missing manual entry at '+at(p))
  if(room<0)face(p,door.yaw,driver)
  for(let frame=0;frame<24&&room<0;frame++){
    advance(p,1/60,1,0,0,2.68,(x,z)=>onFoot(x,z,driver))
    room=walkThrough(p,1)
  }
  check(doors[room]===door,'No automatic entry at '+at(p))
  // The world builds rooms lazily. Turn toward each exit from the normal
  // indoor spawn and let the interior movement and collision checks run.
  world.setRoom(room)
  try{
    if(door.stop===10)auditoriumWalk(world)
    if(door.stop===8)techParkWalk(world,room)
    if(door.stop===24)vendharWalk(world,room)
    // Cross the central aisle to the washbasins and turn back to the exit.
    if(door.stop===25)indoorWalk(world,[[0,0],[23,0],[0,0]])
    for(let step=0;step<275;step++){
      const {angle,distance}=world.exitGuide()
      if(distance<=1)break
      world.rotate(-angle*innerWidth/2.65,0,p)
      world.render(.1,step*.1,false,false,1,0,0,p)
    }
    check(world.exitGuide().distance<=1.28,'Cannot walk to room exit from '+
      [world.camera.position.x.toFixed(2),world.camera.position.z.toFixed(2)])
    if(door.stop===24){
      const pos=world.camera.position
      check(near(pos,{x:0,z:22})<=1.28&&Math.abs(pos.y-1.625)<.02,'Vendhar guide missed the ground floor exit')
    }
    if(door.stop===8)check(world.exitGuide().door===5-room,'Wrong exterior door after crossing Tech Park')
  }finally{
    world.setRoom(-1)
  }
}

// A low-speed pure pursuit controller follows the driving portion of the
// suggested route, braking in the game's 12 m parking prompt zone.
function ride(driver:Driver,door:Door){
  const g=guidance(driver,entranceTarget(door),[])
  const line=g.points
  const stop=g.roadEnd-11
  check(Number.isFinite(stop)&&stop>0,'Missing driving leg')
  const lengths=[0]
  for(let i=1;i<line.length;i++){
    const [x,z]=line[i], [a,b]=line[i-1]
    lengths.push(lengths[i-1]+Math.hypot(x-a,z-b))
  }
  const car=driver.mode==='car',look=car?5:3
  let index=0,turnBalance=0
  for(let frame=0;frame<24000;frame++){
    const dist=(j:number)=>Math.hypot(driver.x-line[j][0],driver.z-line[j][1])
    while(index+1<line.length&&dist(index+1)<dist(index))index++
    let j=index
    while(j+1<line.length&&dist(j)<look)j++
    const [x,z]=line[j]
    const theta=Math.atan2(x-driver.x,driver.z-z)-driver.yaw
    const curvature=2*Math.sin(theta)/Math.max(.001,dist(j))
    const wheelbase=car?2.67:1.08
    const lock=(car?.55:.48)/(1+driver.speed**2*(car?.007:.02))
    const steer=Math.atan(wheelbase*curvature)/lock
    const brake=lengths[index]>=stop
    // The rack recentres faster than it turns. Correct the fraction of
    // frames with a steering key held, keeping the real three key states.
    const duty=steer*11/(7.8+3.2*Math.abs(steer))
    turnBalance+=clamp(duty,-1,1)
    const turn=Math.round(turnBalance)
    turnBalance-=turn
    const pedal=driver.speed<3.4&&!brake?1:0
    check(integrate(driver,1/60,pedal,turn,brake),'Vehicle blocked at '+at(driver)+' toward '+[x,z])
    if(brake&&driver.speed===0){
      check(canDrive(driver.x,driver.z,driver.yaw,driver.mode),'Illegal parking at '+at(driver))
      return
    }
  }
  throw new Error('Did not reach the parking prompt at '+at(driver))
}

export async function checkRoutes(){
  const world=await populate()
  check(entrances.length===12&&doors.length===11,'Expected eleven rooms and the Java courtyard')
  const failures:string[]=[]
  function test(label:string,run:()=>void){
    try{run()}catch(e){
      const message=label+' '+String(e)
      failures.push(message)
      console.log(message)
    }
  }
  for(const side of [-1,1])test('Pedestrian arch '+side,()=>passArch(side))
  for(const mode of ['bike','car'] as const)for(const door of entrances){
    const label=mode+' / '+door.name
    test(label+' from gate',()=>enter(world,{...start(),mode},door))
    test(label+' via parking',()=>{
      const driver={...start(),mode}
      ride(driver,door)
      enter(world,driver,door)
      console.log(label+' rode '+Math.round(driver.trip)+' m, parked at '+at(driver)+' and entered')
    })
  }
  if(!failures.length)console.log('Passed 24 full walks, 24 rides with parking and dismount, and all eleven room exits')
  return failures
}
