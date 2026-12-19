import {test} from 'node:test'
import assert from 'node:assert/strict'
import {advance,approach,dismount,doors,near,nearbyDoor,onFoot,elevation,walkThrough,entranceTarget,java,entrances,doorFor} from '../src/foot.ts'
import {canDrive,start} from '../src/motion.ts'
import {destinations} from '../src/data.ts'
import {route,guidance} from '../src/route.ts'

for(const mode of ['bike','car'] as const)test(mode+' must stop before parking, and remains a solid object',()=>{
  const d=start()
  d.mode=mode
  d.speed=3
  assert.equal(dismount(d),undefined)
  d.speed=0
  const p=dismount(d)!
  assert.ok(near(p,d)<2)
  advance(p,1,0,0,-1,5,(x,z)=>onFoot(x,z,d))
  assert.ok(near(p,d)>(mode==='car'?1:.46))
  assert.ok(near(d,start())===0)
})
for(const [i,door] of doors.entries())test(door.name+' requires approaching its own physical door',()=>{
  const d=start(),p=approach(door,3)
  assert.equal(nearbyDoor(p),-1)
  const target=approach(door)
  const path=route(d,target)
  assert.ok(path.length>10)
  for(let j=1;j<path.length;j++)assert.ok(Math.hypot(path[j][0]-path[j-1][0],path[j][1]-path[j-1][1])<4)
  assert.ok(guidance(d,target,path).metres>=near(d,target)-.01)
  advance(p,1,1,0,0,4,(x,z)=>onFoot(x,z,d))
  assert.equal(nearbyDoor(p),i)
  assert.ok(near(p,door)>.22)
  if(door.stop===8)assert.equal(elevation(p),5.2)
})
test('manual movement is independent of frame duration',()=>{
  const p=start(),q=start()
  advance(p,1,1,0,0,5,()=>true)
  for(let n=0;n<90;n++)advance(q,1/90,1,0,0,5,()=>true)
  assert.ok(near(p,q)<.00001)
})


test('forward movement enters each doorway without reopening it on exit',()=>{
  for(const [index,door] of doors.entries()){
    const p=approach(door)
    assert.equal(nearbyDoor(p),index)
    assert.equal(walkThrough(p,1),-1)
    advance(p,.35,1,0,0,2.68,onFoot)
    assert.equal(walkThrough(p,1),index)
    assert.equal(walkThrough(p,0),-1)
    assert.equal(walkThrough(p,-1),-1)
    p.yaw+=Math.PI
    assert.equal(walkThrough(p,1),-1)
  }
})
test('University Building routes through the west entrance and Java stays outdoors',()=>{
  assert.equal(entrances.length,12)
  assert.equal(doors.length,11)
  assert.equal(entrances[7],java)
  assert.equal(doorFor(destinations[6]),7)
  assert.equal(doorFor(destinations[1]),8)
  assert.equal(doors[7],entrances[8])
  const door=doors[7]
  const p=approach(door,13)
  advance(p,5,1,0,0,3,onFoot)
  assert.equal(elevation(p),1.6)
  assert.equal(walkThrough(p,1),7)
})

test('the library entrance aligns with the south double doors',()=>{
  const door=doors[doorFor(destinations[3])]
  const glass=approach({x:-144.325,z:-48.62,yaw:-1.656489038},2.19,-2.96)
  assert.ok(near(door,glass)<.01)
})

test('the auditorium entrance lines up with a door to the right of the globe',()=>{
  assert.equal(doorFor(destinations[10]),9)
  const door=doors[8]
  assert.equal(entrances[9],door)
  const wall={x:302.82,z:-177.86,yaw:-.000948316}
  // 11 equal bays on the 42.18 m facade. A column would be half a bay off.
  assert.ok(near(door,approach(wall,.415,42.18*3/11))<.01)
  const p=approach(door,14)
  assert.equal(elevation(p),0)
  advance(p,5,1,0,0,3,onFoot)
  assert.equal(elevation(p),1.16)
  assert.equal(walkThrough(p,1),8)
  p.yaw+=Math.PI
  advance(p,5,1,0,0,3,onFoot)
  assert.equal(elevation(p),0)
  assert.equal(nearbyDoor(p),-1)
})

test('Java is a continuous walk from the road through the gate',()=>{
  const p=approach(java,7)
  advance(p,4,1,0,0,4,onFoot)
  assert.ok(near(p,entranceTarget(java))<.01)
  assert.equal(nearbyDoor(p),-1)
})
test('all twelve routes lead from the gate around the parked vehicle to the entrance',()=>{
  for(const mode of ['bike','car'] as const){
    const driver=start()
    driver.mode=mode
    const p=dismount(driver)!
    for(const door of entrances){
      const target=entranceTarget(door)
      const g=guidance(p,target,[],driver)
      const q={...p,yaw:g.bearing}
      const [x,z]=g.points[1],distance=Math.hypot(x-q.x,z-q.z)
      advance(q,distance,1,0,0,1,(x,z)=>onFoot(x,z,driver))
      assert.ok(near(q,{x,z})<.01,mode+' / '+door.name)
      for(const [x,z] of g.points.slice(2)){
        q.yaw=Math.atan2(x-q.x,q.z-z)
        advance(q,near(q,{x,z}),1,0,0,1,(x,z)=>onFoot(x,z,driver))
        assert.ok(near(q,{x,z})<.01,mode+' / '+door.name+' at '+[x,z])
      }
      assert.ok(near(q,target)<.01)
      if(door!==java)assert.equal(doors[nearbyDoor(q)],door)
      const drive=guidance(driver,target,[])
      assert.ok(drive.roadEnd<=drive.metres)
    }
  }
})

test('both Arch Gate side passages are clear on foot, bounded by stone and closed to vehicles',()=>{
  for(const s of [-1,1]){
    const z=-5.45+s*13.24
    for(let i=0;i<=80;i++)assert.ok(onFoot(-294+i*.1,z),`blocked at ${-294+i*.1}, ${z}`)
    for(const dz of [-1.22,1.22])assert.equal(onFoot(-290.3,z+dz),false)
    for(const mode of ['car','bike'] as const)assert.equal(canDrive(-290.3,z,Math.PI/2,mode),false)
  }
  assert.equal(onFoot(-289.4,-3.1),false)
  for(const z of [-11.73,.83]) assert.equal(canDrive(-290.3,z,Math.PI/2,'car'),true)
})
