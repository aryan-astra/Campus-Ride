import {test} from 'node:test'
import assert from 'node:assert/strict'
import {start,integrate,travel,canDrive,blocked} from '../src/motion.ts'
import {destinations, campus} from '../src/data.ts'
test('every jump has enough room for a car',()=>{
  for(const p of destinations)assert.ok(canDrive(p.x,p.z,p.yaw,'car'),p.name)
})
test('courtyard, street and collision geometry',()=>{
  assert.equal(campus.buildings.length,87)
  assert.ok(blocked(-133,3,.5))
  assert.ok(blocked(-177,-52,.5))
  assert.ok(!blocked(-290,-12,.6))
  assert.ok(blocked(-400,0,.5))
})
for(const mode of ['bike','car'] as const){
  test(mode+' clears gate, stays speed limited and brakes',()=>{
    const d=start();d.mode=mode
    for(let i=0;i<410;i++)assert.ok(integrate(d,1/60,1,0,false))
    assert.ok(d.x>-276 && d.trip>40 && d.speed<17)
    for(let i=0;i<120;i++)integrate(d,1/60,1,0,true)
    assert.equal(d.speed,0)
    const old=d.x
    for(let i=0;i<60;i++)integrate(d,1/60,-1,1,false)
    assert.ok(d.x<old && d.yaw<destinations[0].yaw)
    travel(d,destinations[2])
    for(let i=0;i<540;i++)integrate(d,1/60,1,0,false)
    assert.equal(d.speed,0)
  })
}
