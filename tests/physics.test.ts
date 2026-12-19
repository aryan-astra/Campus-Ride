import { test } from 'node:test'
import assert from 'node:assert/strict'
import { blocked, blockedForPlanting, canDrive, integrate, paved, solid, start, surfaceAt, type Mode } from '../src/motion.ts'

test('parking, vehicle aprons, shoulders and pedestrian approaches match the map',()=>{
  assert.ok(paved(-67,-147) && paved(-67,-115))
  assert.ok(paved(141,-155) && paved(368,9))
  assert.ok(canDrive(141,-155,0,'car'))
  assert.ok(!canDrive(141,-165,0,'car'))
  assert.equal(surfaceAt(393.8,219),'gravel')
  assert.equal(surfaceAt(-536,256),'footpath')
  assert.ok(!canDrive(-536,256,0,'bike'))
  assert.equal(surfaceAt(-182,-154.8),'shoulder')
  assert.ok(canDrive(-182,-154.8,0,'car'))
  assert.ok(!canDrive(-182,-158,0,'car'))
})

test('the Java courtyard is open on foot but closed to vehicles and generated props',()=>{
  for(let z=-13;z>=-28;z--) {
    assert.ok(!blocked(53,z,.24))
    assert.ok(!canDrive(53,z,0,'bike'))
  }
  assert.ok(blockedForPlanting(53,-22,.24))
  assert.ok(blocked(53,-30,.24))
  assert.ok(!blocked(48,-33.5,.24))
  // Low bar, cone, notice and tree planter at the MG Road opening.
  for(const [x,z] of [[47.4,-13.03],[48.85,-12.79],[50.715,-16.6],[56.69,-14.29]]){
    assert.ok(blocked(x,z,.08))
  }
  for(const x of [51.65,54.75]){
    for(let z=-12;z>=-19;z-=.25)assert.ok(!blocked(x,z,.24))
  }
})

function inLot(mode:Mode) {
  return {...start(),mode,x:-72,z:-121,yaw:Math.PI/2}
}

for(const mode of ['car','bike'] as const) {
  test(mode+' can enter the lot from the road, turn and reverse freely',()=>{
    const d={...start(),mode,x:-67,z:-161,yaw:Math.PI}
    assert.ok(integrate(d,mode==='car'?4:6,1,0,false))
    assert.equal(d.surface,'pavers')
    assert.ok(d.z> -130 && d.z< -110)
    assert.ok(integrate(d,3,0,0,true))
    assert.equal(d.speed,0)
    assert.ok(integrate(d,1,-1,-1,false))
    assert.ok(d.yaw>Math.PI && d.speed<0)
  })

  test(mode+' brakes farther and steers wider in the wet',()=>{
    const speed=mode==='car'?15:8
    function run(wet:boolean,brake:boolean){
      const d={...inLot(mode),speed}
      assert.ok(integrate(d,brake?4:.9,1,brake?0:1,brake,wet))
      if(brake)assert.equal(d.speed,0)
      return d
    }
    assert.ok(run(true,true).trip>run(false,true).trip*1.15)
    assert.ok(run(true,false).yaw<run(false,false).yaw)
    const d={...inLot(mode),speed}
    integrate(d,.12,-1,0,false)
    assert.ok(d.braking && d.speed>0 && d.speed<speed)
  })

  test(mode+' steering takes time to turn and to recenter',()=>{
    const d={...inLot(mode),speed:4}
    integrate(d,.016,1,1,false)
    assert.ok(d.steer>0&&d.steer<.1)
    const initial=d.yawRate
    integrate(d,.4,1,1,false)
    assert.ok(d.yawRate>initial && d.lateralSpeed>0)
    integrate(d,1,0,0,false)
    assert.ok(Math.abs(d.steer)<.001 && Math.abs(d.yawRate)<.01)
  })

  test(mode+' retains tangential momentum along a shallow angled parking edge',()=>{
    const d={...inLot(mode),x:-70,z:-140,yaw:Math.PI/2-.22,speed:8}
    assert.ok(integrate(d,2.35,1,0,false))
    assert.ok(d.x> -51 && d.speed>6)
    assert.equal(d.surface,'shoulder')
    assert.ok(canDrive(d.x,d.z,d.yaw,mode))
    assert.ok(integrate(d,.5,1,.9,false))
    assert.ok(d.yaw>1.45)
  })

  test(mode+' response is consistent across frame rates',()=>{
    function run(fps:number) {
      const d=inLot(mode)
      for(let i=0;i<fps*3;i++)assert.ok(integrate(d,1/fps,1,.42,false))
      return d
    }
    const a=run(30),b=run(144)
    assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<.1)
    assert.ok(Math.abs(a.yaw-b.yaw)<.01)
  })
}

test('a long frame cannot tunnel through a pole and reverse frees the vehicle',()=>{
  solid(-48,-112,.1)
  for(const mode of ['car','bike'] as const){
    const d={...inLot(mode),x:-58,z:-112,speed:mode==='car'?16.67:8.9}
    assert.ok(!integrate(d,1.5,1,0,false))
    assert.equal(d.speed,0)
    assert.ok(d.x< -48.95 && canDrive(d.x,d.z,d.yaw,mode))
    const stop=d.x
    assert.ok(integrate(d,1,-1,0,false))
    assert.ok(d.x<stop-.5)
  }
})

test('the shoulder and loose surface slow the bicycle and car more than asphalt',()=>{
  for(const mode of ['car','bike'] as const){
    function coast(x:number,z:number,yaw:number){
      const d={...start(),x,z,yaw,mode,speed:6}
      assert.ok(integrate(d,.35,0,0,false))
      return d.speed
    }
    const road=coast(-182,-150.3,-Math.PI/2)
    const shoulder=coast(-182,-154.8,-Math.PI/2)
    const gravel=coast(393.8,219,Math.PI)
    assert.ok(road>gravel&&gravel>shoulder)
  }
})
