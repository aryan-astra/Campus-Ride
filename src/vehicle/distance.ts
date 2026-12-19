import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import model from './carmine-distance.glb?url'

// Shadow-camera layers are supported by Three r187. Layer zero remains the
// ordinary campus and layer 30 contains only the simplified shadow casters.
const shadows=30
const depth=new T.MeshBasicMaterial({side:T.DoubleSide})

export function vehicleShadows(root:T.Group){
  root.addEventListener('added',()=>{
    root.parent?.traverse(o=>{
      if(o instanceof T.DirectionalLight)o.shadow.camera.layers.enable(shadows)
    })
  })
}

// A single position-only batch casts the shadow of each rigid assembly.
// Transforms include the decoding scale of Meshopt-quantized glTF nodes.
function caster(group:T.Group){
  const positions:number[]=[],indices:number[]=[],v=new T.Vector3()
  group.updateMatrixWorld()
  group.traverse(o=>{
    if(!(o instanceof T.Mesh)||!o.castShadow)return
    const pos=o.geometry.getAttribute('position'),off=positions.length/3
    for(let i=0;i<pos.count;i++){
      v.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld)
      positions.push(v.x,v.y,v.z)
    }
    const idx=o.geometry.index
    if(idx)for(let i=0;i<idx.count;i++)indices.push(off+idx.getX(i))
    else for(let i=0;i<pos.count;i++)indices.push(off+i)
    o.castShadow=false
  })
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setIndex(indices)
  const shadow=new T.Mesh(geo,depth)
  shadow.name='Vehicle shadow'
  shadow.layers.set(shadows)
  shadow.castShadow=true
  return shadow
}

// Keep both the legal chase boom and cockpit inside the detailed level.
// Hysteresis avoids repeated switching while walking near the threshold.
export function mountLevels(parent:T.Group,near:T.Object3D,far:T.Group,distance:number){
  near.traverse(o=>{o.castShadow=false})
  const lod=new T.LOD()
  lod.addLevel(near,0)
  lod.addLevel(far,distance,.1)
  far.visible=false
  parent.add(caster(far),lod)
}

type Wheel={wheel:T.Group,axle:T.Group,key:string,side:number}
type Lights={tail:T.Material,lamps:T.Material,signal:T.Material}

// Both files enter the same LoadingManager before play starts. The near
// level works independently if the optional distance model fails to load.
export function carDistance(loader:GLTFLoader,shell:T.Group,wheels:Wheel[],lights:Lights){
  let far:T.Group|undefined,near:Map<string,T.Object3D>|undefined
  function install(){
    if(!near||!far)return
    const paint=new T.MeshPhysicalMaterial({color:0xc51427,metalness:.62,roughness:.218,
      clearcoat:1,clearcoatRoughness:.119,side:T.DoubleSide})
    const finish:Record<string,T.Material>={
      Paint:paint,
      Accent:new T.MeshStandardMaterial({color:0x252d38,metalness:.55,roughness:.26,side:T.DoubleSide}),
      Glass:new T.MeshStandardMaterial({color:0x1a3646,metalness:.22,roughness:.098,
        transparent:true,opacity:.68,depthWrite:false}),
      Leather:new T.MeshStandardMaterial({color:0x88211c,roughness:.56,side:T.DoubleSide}),
      Graphite:new T.MeshStandardMaterial({color:0x1c2126,roughness:.49,side:T.DoubleSide}),
      Rim:new T.MeshStandardMaterial({color:0x9198a2,metalness:.68,roughness:.257,side:T.DoubleSide}),
      Tyre:new T.MeshStandardMaterial({color:0x212429,roughness:.67}),
      Headlight:lights.lamps,Brakelight:lights.tail,Signallight:lights.signal
    }
    const body=new T.Group(),wheel=new T.Group()
    for(const mesh of [...far.children]){
      if(!(mesh instanceof T.Mesh)||!finish[mesh.name])throw Error('Unknown distance mesh '+mesh.name)
      mesh.material=finish[mesh.name]
      mesh.castShadow=mesh.receiveShadow=!['Glass','Headlight','Brakelight'].includes(mesh.name)
      if(mesh.name==='Rim'||mesh.name==='Tyre')wheel.add(mesh)
      else body.add(mesh)
    }
    mountLevels(shell,near.get('body')!,body,13)
    for(const w of wheels){
      const detail=near.get(w.key+'Wheel')!,brake=near.get(w.key+'Caliper')!
      const model=wheel.clone()
      if(w.side>0)model.scale.x=-1
      mountLevels(w.wheel,detail,model,13)
      const brakeLod=new T.LOD()
      brake.traverse(o=>{o.castShadow=false})
      brakeLod.addLevel(brake,0)
      brakeLod.addLevel(new T.Group(),13,.1)
      w.axle.add(brakeLod)
    }
  }
  loader.load(model,gltf=>{far=gltf.scene;install()})
  return (parts:Map<string,T.Object3D>)=>{near=parts;install()}
}
