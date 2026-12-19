// Run from draw-costs.mjs. Use the production world, including the real camera,
// tile ranges, plant placement, GLB load and vehicle pose. No WebGL is needed.
import * as T from 'three'
import { destinations } from '../src/data.ts'
import { start, type Mode } from '../src/motion.ts'
import { createWorld } from '../src/world.ts'

type Cost={draws:number,triangles:number,shadowDraws:number,shadowTriangles:number}
type Totals=Record<string,Cost>
type Sample={quality:number,mode:Mode,view:string,name:string,groups:Totals,meshes:Totals}
function entry(totals:Totals,key:string){
  return totals[key]??={draws:0,triangles:0,shadowDraws:0,shadowTriangles:0}
}

// Equivalent to Three's main projectObject pass, then the directional PCF
// shadow pass on a moving frame. This estimates submissions, not timings or
// visible pixels. No rain reflections, HUD or post-processing quad.
function measure(scene:T.Scene,camera:T.PerspectiveCamera,shadows:boolean){
  scene.updateMatrixWorld()
  camera.updateMatrixWorld()
  const view=new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  const sun=scene.children.find((n):n is T.DirectionalLight=>n instanceof T.DirectionalLight)!
  sun.shadow.updateMatrices(sun)
  const light=sun.shadow.getFrustum()
  // Three defaults to the view layers unless a dedicated shadow layer is enabled.
  const shadowLayers=sun.shadow.camera.layers.mask&~1?sun.shadow.camera.layers:camera.layers
  const groups:Totals={},meshes:Totals={}
  const unnamed=['Ground','Arch Gate','Avenue']
  for(const root of scene.children){
    if(root instanceof T.Light||root.type==='Object3D')continue
    const name=root.name||(root instanceof T.Mesh?'Sky':unnamed.shift()??root.type)
    root.traverseVisible(o=>{
      if(o instanceof T.LOD&&o.autoUpdate&&o.layers.test(camera.layers))o.update(camera)
      if(!(o instanceof T.Mesh))return
      const main=o.layers.test(camera.layers)&&(!o.frustumCulled||o.intersectsFrustum(view))
      const shadow=shadows&&o.castShadow&&o.layers.test(shadowLayers)&&(!o.frustumCulled||o.intersectsFrustum(light))
      if(!main&&!shadow)return
      const g=o.geometry, instances=o instanceof T.InstancedMesh?o.count:1
      const end=Math.min(g.index?.count??g.attributes.position.count,g.drawRange.start+g.drawRange.count)
      const part=o.name||g.type
      const costs=[entry(groups,name),entry(meshes,name+' / '+part)]
      function add(m:T.Material,first=0,count=Infinity){
        if(!m?.visible||!instances)return
        const vertices=Math.min(end,first+count)-Math.max(g.drawRange.start,first)
        if(vertices<=0)return
        const triangles=Math.floor(vertices/3)*instances
        const passes=m.transparent&&m.side===T.DoubleSide&&!m.forceSinglePass?2:1
        for(const c of costs){
          if(main){c.draws+=passes;c.triangles+=triangles*passes}
          if(shadow){c.shadowDraws++;c.shadowTriangles+=triangles}
        }
      }
      if(Array.isArray(o.material)){
        for(const group of g.groups)add(o.material[group.materialIndex??0],group.start,group.count)
      }else add(o.material)
    })
  }
  return {groups,meshes}
}

export async function sample(qualities:number[],mode:Mode,views:string[]){
  const d=start()
  d.mode=mode
  let frame:ReturnType<typeof measure>|undefined
  const renderer={
    shadowMap:{enabled:false},extensions:{has:()=>false},
    getContext:()=>({getInternalformatParameter:()=>null}),
    getDrawingBufferSize:(v:T.Vector2)=>v.set(1280,720),
    setSize(){},setPixelRatio(){},setRenderTarget(){},getRenderTarget:()=>null,
    render(scene:T.Scene,camera:T.PerspectiveCamera){
      if(scene.isScene)frame=measure(scene,camera,this.shadowMap.enabled)
    }
  }
  const world=await createWorld(renderer as unknown as T.WebGLRenderer,d)
  world.resize(1280,720,1)
  const samples:Sample[]=[]
  for(const view of ['chase','cockpit','aerial']){
    if(view!=='chase')world.cycle()
    if(!views.includes(view))continue
    for(const quality of qualities){
      world.setQuality(quality)
      for(const {name,x,z,yaw} of destinations){
        Object.assign(d,{x,z,yaw})
        world.reset()
        frame=undefined
        world.render(0,0,false,false,0,0,0)
        const result=frame as ReturnType<typeof measure>|undefined
        if(!result||!result.groups[mode]?.triangles)throw Error('Missing world or vehicle for '+name)
        samples.push({quality,mode,view,name,...result})
      }
    }
  }
  return samples
}
