import {test} from 'node:test'
import assert from 'node:assert/strict'
import {advance,approach,doors,near,onFoot,nearbyDoor} from '../src/foot.ts'
import {solid} from '../src/motion.ts'
import {route} from '../src/route.ts'

test('the first walking route to Malligai goes around the entrance handrail',()=>{
  // Approach the signed north entrance from outside each rail section.
  const door=doors[5]
  for(const side of [-1,1]){
    for(const [offset,start,run,n] of [[3.29,2.116,5.25,15],[2.97,1.39,.75,3]]){
      for(let i=0;i<=n;i++)solid(door.x+offset*side,255-start-run*i/n,.048)
    }
  }
  const p={x:door.x-5,z:251,yaw:Math.PI}
  for(const [x,z] of route(p,approach(doors[5]))){
    p.yaw=Math.atan2(x-p.x,p.z-z)
    advance(p,near(p,{x,z}),1,0,0,1,onFoot)
    assert.ok(near(p,{x,z})<.01)
  }
  assert.equal(nearbyDoor(p),5)
})
