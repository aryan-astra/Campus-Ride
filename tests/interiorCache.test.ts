import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { interiorCache } from '../src/interiorCache.ts'

test('a revisit refreshes recency and eviction releases only the oldest interior',()=>{
  const disposed:string[]=[]
  const factory=(name:string)=>()=>{
    const scene=new T.Scene(),box=new T.BoxGeometry(),map=new T.Texture()
    const mat=new T.MeshStandardMaterial({map}),batch=new T.InstancedMesh(box,mat,2)
    scene.add(batch,new T.Mesh(box,[mat,mat]))
    for(const [tag,resource] of [['texture',map],['batch',batch],['mesh',box],['material',mat]] as const){
      resource.addEventListener('dispose',()=>disposed.push(name+'/'+tag))
    }
    return {scene}
  }
  const get=interiorCache(['a','b','c'].map(factory),2)
  const a=get(0),b=get(1)
  assert.equal(get(0),a)
  assert.throws(()=>get(4),RangeError)
  assert.deepEqual(disposed,[])
  get(2)
  assert.deepEqual(disposed.sort(),['b/batch','b/material','b/mesh','b/texture'])
  assert.notEqual(get(1),b)
  assert.ok(disposed.includes('a/texture'))
})
