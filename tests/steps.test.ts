import {test} from 'node:test'
import assert from 'node:assert/strict'
import {advance,approach,elevation,onFoot,nearbyDoor,doors} from '../src/foot.ts'

// Reference coordinates measured independently from the model's wall segments.
const ub={x:-211.965,z:-44.855,yaw:1.724875676}
const library={x:-144.325,z:-48.62,yaw:-1.656489038}
const tech={x:144.18,z:-193.78,yaw:-.077984883}
const tp2={x:204.34,z:-168.34,yaw:-.001171646}
const nalan={x:36.625,z:177.335,yaw:1.58986}
const hall={x:302.82,z:-177.86,yaw:-.000948316}
for(const [name,wall,side,top,run,rise,count] of [
  ['University Building',ub,0,6.82,4.5,1.63,10],
  ['Library',library,0,2.06,.94,.4,3],
  ['Tech Park 2',tp2,0,.16,4.16,1.94,12],
  ['Nalan Block',nalan,0,2.34,1.36,.68,4],
  ['Auditorium',hall,8,7.56,2.75,1.16,7]
] as const){
  test(name+' matches the centre of every tread and climbs smoothly',()=>{
    for(let i=0;i<count;i++){
      const p=approach(wall,top+run*(i+.5)/count,side)
      assert.ok(Math.abs(elevation(p)-rise*(count-i)/count)<.002)
    }
    const p=approach(wall,top+run+.7,side)
    let previous=elevation(p)
    for(let i=0;i<Math.ceil((run+.7)*25);i++){
      advance(p,.04,1,0,0,1,onFoot)
      const y=elevation(p)
      assert.ok(Math.abs(y-previous)<.05)
      previous=y
    }
    assert.ok(previous>rise-.14)
    advance(p,run+1,-1,0,0,1,onFoot)
    assert.ok(elevation(p)<.12)
  })
}

test('both Tech Park flights, midway landing, banks and rail shoes share a datum',()=>{
  for(const side of [-2.73,2.73]){
    for(let i=0;i<30;i++){
      const p=approach(tech,6+(i+.5)*.57+(i>=15?3.3:0),side)
      assert.ok(Math.abs(elevation(p)-5.2*(30-i)/30)<.002)
      assert.ok(onFoot(p.x,p.z))
    }
    for(const d of [14.6,16,17.82])assert.equal(elevation(approach(tech,d,side)),2.6)
    assert.equal(elevation(approach(tech,5.51,side)),5.2)
    for(const d of [7.3,12,16.5,23,25.6]){
      const p=approach(tech,d,Math.sign(side)*12.97)
      assert.ok(!onFoot(p.x,p.z))
    }
    for(const d of [10,19,26]){
      const p=approach(tech,d,Math.sign(side)*23)
      assert.ok(Math.abs(elevation(p)-(.2+5*(26.4-d)/17.4))<.002)
    }
  }
  const sign=approach(tech,27.03,4.27)
  assert.ok(!onFoot(sign.x,sign.z))
})

test('both dining hall ramps clear their railings and meet the top step',()=>{
  for(const sign of [-1,1])for(let i=0;i<=16;i++){
    const p=approach(nalan,1.38,sign*(6.5+i/2))
    assert.ok(onFoot(p.x,p.z))
    assert.ok(Math.abs(elevation(p)-(.68-.66*i/16))<.001)
  }
})

test('stair edges, columns, handrails and the globe cannot be walked through',()=>{
  for(const [wall,d,u] of [
    [ub,9,13],[ub,5.33,-6],[ub,3,18.34],[library,7.15,5.86],
    [library,3.55,-10.49],[library,5.41,-8.09],[library,4.09,-6.992],[tech,6,-12.97],[tp2,3,10.43],[tp2,1,-11.68],
    [nalan,3.1,3.2],[nalan,2.34,-10],[nalan,.42,8],
    [hall,9,15.13],[hall,5.62,0],[hall,5.62,3.48],[hall,7,-19.75]
  ] as const){
    const p=approach(wall,d,u)
    assert.ok(!onFoot(p.x,p.z))
  }
  assert.equal(elevation(approach(ub,3,0)),1.6)
  assert.equal(elevation(approach(ub,20,0)),.076)
  assert.equal(elevation(approach(library,7,0)),.11)
  assert.equal(elevation(approach(hall,2,17)),1.16)
})

test('the library terrace ends at the road bend to the south',()=>{
  const road=approach(library,9.64,-19)
  assert.equal(elevation(road),0)
  assert.ok(onFoot(road.x,road.z))
  for(const side of [-15.7,23.75]){
    const railing=approach(library,6.4,side)
    assert.ok(!onFoot(railing.x,railing.z))
    assert.ok(elevation(approach(library,6.4,side*.95))>.11)
  }
})

test('raised entries remain reachable on foot and stop at their doors',()=>{
  for(const i of [1,2,3]){
    const p=approach(doors[i],6.8)
    advance(p,4,1,0,0,2.68,onFoot)
    assert.equal(nearbyDoor(p),i)
    assert.ok(elevation(p)>(i===1?.25:3.49))
  }
})

test('the sloped C Block access ramp connects to its upper landing',()=>{
  const f={x:11.425,z:123.615,yaw:Math.atan2(83.13,-2.25)}
  const p=approach(f,3.08,9.39)
  for(let j=0;j<5;j++){
    assert.ok(Math.abs(elevation(p)-(.02+j*.08))<.003)
    advance(p,1,0,0,-1,1.01,onFoot)
  }
  assert.ok(Math.abs(elevation(p)-.42)<.003)
  const edge=approach(f,2.36,5)
  assert.ok(!onFoot(edge.x,edge.z))
})
