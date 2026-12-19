import {test} from 'node:test'
import assert from 'node:assert/strict'
import {advance,approach,dismount,doors,near,nearbyDoor,onFoot,elevation,walkThrough,entranceTarget,java,entrances} from '../src/foot.ts'
import {start} from '../src/motion.ts'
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
  if(door.stop===8)assert.equal(elevation(p),3.5)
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
test('Java is a continuous walk from the road through the gate',()=>{
  const p=approach(java,7)
  advance(p,4,1,0,0,4,onFoot)
  assert.ok(near(p,entranceTarget(java))<.01)
  assert.equal(nearbyDoor(p),-1)
})
test('entrance guidance points around the parked vehicle and switches from ride to walk',()=>{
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
      const drive=guidance(driver,target,[])
      assert.ok(drive.roadEnd<=drive.metres)
    }
  }
})
