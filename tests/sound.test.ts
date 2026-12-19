import { test } from 'node:test'
import assert from 'node:assert/strict'
import { makeSound, mixLevels } from '../src/sound.ts'
import { start } from '../src/motion.ts'

test('the sound mix follows coasting, surface, steering slip and motor load',()=>{
  const d=start()
  assert.equal(makeSound().enabled(),false)
  assert.equal(mixLevels(d,0,false).engine,0)
  assert.equal(mixLevels(d,0,false).tyre,0)
  d.speed=6;d.surface='asphalt'
  const coast=mixLevels(d,0,false)
  assert.ok(coast.freewheel>0)
  assert.equal(mixLevels(d,1,false).freewheel,0)
  d.mode='car'
  const dry=mixLevels(d,0,false)
  assert.ok(dry.engine>0)
  assert.ok(mixLevels(d,1,false).engine>dry.engine)
  assert.ok(mixLevels(d,0,true).tyre>dry.tyre)
  d.surface='gravel'
  assert.ok(mixLevels(d,0,false).tyre>dry.tyre)
  d.lateralSpeed=-1.6
  assert.ok(mixLevels(d,0,false).corner>dry.corner)
  d.speed=-6
  assert.ok(mixLevels(d,-1,false).hz>0)
})
