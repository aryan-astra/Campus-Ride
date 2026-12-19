import {test} from 'node:test'
import assert from 'node:assert/strict'
import {advance,approach,doors,near,onFoot,nearbyDoor} from '../src/foot.ts'
import {solid} from '../src/motion.ts'
import {route} from '../src/route.ts'

test('the first walking route to Malligai goes around the entrance handrail',()=>{
  // Match the two rail sections registered by residences.ts on the north
  // side of the approach. Both lie between clear 2 m grid points.
  for(let i=0;i<=15;i++)solid(101.884-i*.35,296.71,.048)
  for(let i=0;i<=3;i++)solid(102.61-i*.25,297.03,.048)
  const p={x:102,z:294,yaw:0}
  for(const [x,z] of route(p,approach(doors[5]))){
    p.yaw=Math.atan2(x-p.x,p.z-z)
    advance(p,near(p,{x,z}),1,0,0,1,onFoot)
    assert.ok(near(p,{x,z})<.01)
  }
  assert.equal(nearbyDoor(p),5)
})
