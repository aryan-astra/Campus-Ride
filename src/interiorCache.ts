import * as T from 'three'

// Each loaded interior owns its textures and batches. A bedframe can share
// one material and one geometry with dozens of other meshes in that room.
function release(scene:T.Scene){
  const geometry=new Set<T.BufferGeometry>()
  const materials=new Set<T.Material>()
  const textures=new Set<T.Texture>()
  scene.traverse(obj=>{
    if(obj instanceof T.InstancedMesh)obj.dispose()
    if(obj instanceof T.PointLight||obj instanceof T.DirectionalLight||obj instanceof T.SpotLight)obj.shadow.dispose()
    if(!(obj instanceof T.Mesh||obj instanceof T.Line||obj instanceof T.Points||obj instanceof T.Sprite))return
    geometry.add(obj.geometry)
    for(const m of Array.isArray(obj.material)?obj.material:[obj.material])materials.add(m)
  })
  for(const m of materials){
    for(const t of Object.values(m))if(t instanceof T.Texture)textures.add(t)
    if(m instanceof T.ShaderMaterial)for(const u of Object.values(m.uniforms)){
      if(u.value instanceof T.Texture)textures.add(u.value)
    }
    m.dispose()
  }
  if(scene.background instanceof T.Texture)textures.add(scene.background)
  if(scene.environment)textures.add(scene.environment)
  for(const t of textures)t.dispose()
  for(const g of geometry)g.dispose()
}

// Retain the most recently visited interiors. Evict before construction to
// avoid temporarily allocating both sets of large canvas maps on phones.
export function interiorCache<Room extends {scene:T.Scene}>(build:(()=>Room)[],limit:number){
  if(!Number.isInteger(limit)||limit<1)throw new RangeError('Expected a positive room count')
  const rooms=new Map<number,Room>()
  return (key:number)=>{
    const factory=build[key]
    if(!factory)throw new RangeError('Unknown room '+key)
    let room=rooms.get(key)
    if(!room){
      if(rooms.size>=limit){
        const [first,expired]=rooms.entries().next().value!
        rooms.delete(first)
        release(expired.scene)
      }
      room=factory()
    }else rooms.delete(key)
    rooms.set(key,room)
    return room
  }
}
