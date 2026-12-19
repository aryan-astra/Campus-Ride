import * as T from 'three'
import { campus, randomSequence, type Point } from './data.ts'
import type { Plant } from './vegetation.ts'

export const sundown={value:0}
export const lightDirection={value:new T.Vector3(-56,84,-37).normalize()}
export const wet={value:1}
const waterView={value:new T.Matrix4()}
const hasWaterView={value:0}
const worldMirror={value:null as T.Texture|null}
export const horizon={value:null as T.Texture|null}
export const realShadows={value:1}

// The same world-space atlas reaches all the paving, paths and grass. R holds
// baked contact shade, G and B are directional occlusion at two sun elevations.
function shadowAtlas(plants:Plant[]){
  const w=3072,h=2048
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  const g=c.getContext('2d',{alpha:false})!
  g.fillStyle='#fff';g.fillRect(0,0,w,h)
  g.translate(w/2,h/2);g.scale(2.25,2.25)
  const rnd=randomSequence(2295)
  const poly=(p:Point[],dx=0,dz=0)=>{
    g.beginPath()
    p.forEach(([x,z],i)=>i?g.lineTo(x+dx,z+dz):g.moveTo(x+dx,z+dz))
    g.closePath()
  }
  g.lineJoin='round'
  // Use multiply to let the colour channels accumulate independently.
  g.globalCompositeOperation='multiply'
  for(const b of campus.buildings){
    poly(b.points)
    for(const [line,a] of [[9,.09],[4,.18],[2,.24]]){
      g.strokeStyle='rgba(0,255,255,'+a+')';g.lineWidth=line;g.stroke()
    }
    const height=Math.min(50,b.height??(b.levels??5)*3.35)
    for(const evening of [false,true]){
      const u=height*(evening?1.95:.666),v=height*(evening?.62:.44)
      g.fillStyle=evening?'#ffff32':'#ff36ff'
      poly(b.points,u,v);g.fill()
      for(let i=0,j=b.points.length-1;i<b.points.length;j=i++){
        const a=b.points[i],d=b.points[j]
        poly([a,d,[d[0]+u,d[1]+v],[a[0]+u,a[1]+v]])
        g.fill()
      }
    }
  }
  // Arch Gate is a freestanding structure outside the footprint database.
  for(const evening of [false,true]){
    g.fillStyle=evening?'#ffff2c':'#ff31ff'
    const dx=evening?2.29:.667,dz=evening?.676:.44
    for(const [z,h,w] of [[-18.69,15.55,4.9],[-5.45,12.5,3.5],[7.79,15.55,4.9]]){
      poly([[-292,z-w/2],[-292+h*dx,z-w/2+h*dz],[-288.6+h*dx,z+w/2+h*dz],[-288.6,z+w/2]])
      g.fill()
    }
    poly([[-292+11*dx,-19+11*dz],[-288+14*dx,-19+14*dz],[-288+14*dx,8+14*dz],[-292+11*dx,8+11*dz]])
    g.fill()
    for(const side of [-1,1]){
      const z=-5.45+side*17
      g.fillRect(-309,z,20.1,1.32)
    }
  }
  g.fillStyle='rgba(0,255,255,.41)'
  for(const z of [-19,-5.45,7.8]){
    g.beginPath();g.ellipse(-290.3,z,2.4,2.47,0,0,Math.PI*2);g.fill()
  }
  for(const p of plants){
    if(!['tree','palm'].includes(p.kind))continue
    const palm=p.kind==='palm',height=p.height
    const r=height*(palm?.18:.375)
    if(Math.abs(p.x)>670||Math.abs(p.z)>445)continue
    for(const evening of [false,true]){
      const ds=height*(evening?1.8:.58),dt=height*(evening?.56:.37)
      const x=p.x+ds,z=p.z+dt,ink=evening?'255,255,5':'255,5,255'
      g.strokeStyle='rgba('+ink+',.73)';g.lineWidth=palm?.35:.55
      g.beginPath();g.moveTo(p.x,p.z);g.lineTo(x,z);g.stroke()
      g.fillStyle='rgba('+ink+',.33)'
      for(let j=0;j<(palm?15:36);j++){
        const angle=j*2.39996,f=Math.sqrt(rnd())*r
        g.beginPath()
        g.ellipse(x+Math.cos(angle)*f*(evening?1.4:1),z+Math.sin(angle)*f,r*(palm?.65:.14+rnd()*.38),r*(palm?.116:.14+rnd()*.22),angle,0,Math.PI*2)
        g.fill()
      }
    }
  }
  const t=new T.CanvasTexture(c)
  t.flipY=false;t.minFilter=T.LinearMipMapLinearFilter
  return t
}

export function shadeGround(ground:T.Group,plants:Plant[],detail:T.Texture){
  const shade=shadowAtlas(plants)
  detail.wrapS=detail.wrapT=T.RepeatWrapping;detail.colorSpace=T.SRGBColorSpace
  detail.anisotropy=2
  for(const mesh of ground.children){
    if(!(mesh instanceof T.Mesh)||!mesh.material.map)continue
    const material=mesh.material as T.MeshLambertMaterial
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{uWet:wet,uWaterView:waterView,uActive:hasWaterView,uMirror:worldMirror,uSkyline:horizon,uShadowData:{value:shade},uDetail:{value:detail},uDusk:sundown,uSun:lightDirection,uRealtime:realShadows})
      shader.vertexShader='varying vec3 vGround;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n vGround=position;')
      shader.fragmentShader=`
        varying vec3 vGround;
        uniform sampler2D uShadowData;
        uniform sampler2D uDetail, uMirror, uSkyline;
        uniform mat4 uWaterView;
        uniform float uActive, uWet;
        uniform float uDusk, uRealtime;
        uniform vec3 uSun;
      `+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec2 q=vGround.xz;
        vec2 proj=vec2(0.5)+q*vec2(2.25/3072.,2.25/2048.);
        vec3 bake=texture2D(uShadowData,proj).rgb;
        float inner=1.-smoothstep(.44,.49,max(abs(proj.x-.5),abs(proj.y-.5)));
        float range=length(vViewPosition);
        float remote=mix(1.,smoothstep(20.,40.,range),uRealtime);
        float canopy=(1.-mix(bake.g,bake.b,uDusk))*inner;
        float occlusion=(1.-bake.r)*inner;
        vec3 dirt=texture2D(uDetail,mat2(.86,.5,-.5,.86)*q*.038).rgb;
        float lumin=dot(dirt,vec3(.25,.65,.1));
        float granules=texture2D(uDetail,q*.54).r;
        float surface=clamp(.67+1.45*lumin+.49*granules,.68,1.33);
        vec3 v=inverseTransformDirection(vViewPosition,viewMatrix);
        vec3 halfway=normalize(v+uSun);
        float incidence=clamp(1.-v.y,0.,1.);
        float spec=pow(max(0.,halfway.y),22.)*.25+.043*incidence*incidence;
        float paving=step(-.008,vGround.y);
        float glints=(.5+granules*2.3)*(.29+1.8*lumin);
        outgoingLight=outgoingLight*surface*(1.-occlusion*.75);
        outgoingLight+=paving*spec*glints*mix(vec3(.8,.89,.96),vec3(1.,.42,.16),uDusk)*(1.-.88*canopy);
        outgoingLight*=1.-canopy*mix(.13,.61,remote)*vec3(1.,.88,.72);
        if(uWet>.5 && paving>.5){
          vec2 pool=mat2(.23,.41,-.41,.23)*q;
          float level=texture2D(uDetail,pool*.103).r*.63+texture2D(uDetail,q*.147).g*.37;
          float wetness=smoothstep(.135,.30,level);
          float scatter=(granules-.24)*(.014-.012*wetness);
          vec3 ray=reflect(-v,vec3(0.,1.,0.));
          vec2 dome=vec2(atan(ray.z,ray.x)*.159155+.5,asin(clamp(ray.y,0.,1.))*.31831+.5);
          vec3 bounce=texture2D(uSkyline,dome+vec2(scatter,scatter*1.4)).rgb;
          if(uActive>.5){
            vec4 mirror=uWaterView*vec4(q.x,.012,q.y,1.);
            vec2 sampleUV=mirror.xy/mirror.w*.5+.5+vec2(scatter,scatter*1.4);
            vec2 edge=abs(sampleUV-.5);
            float border=1.-smoothstep(.44,.498,max(edge.x,edge.y));
            if(mirror.w>0.)bounce=mix(bounce,texture2D(uMirror,sampleUV).rgb,border);
          }
          float fresnel=.028+.78*pow(incidence,3.);
          float poolLight=.036+.87*wetness;
          float lamp=pow(max(halfway.y,0.),105.)*(.1+.42*wetness);
          vec3 bronze=mix(vec3(.8,.86,.95),vec3(1.,.49,.23),uDusk);
          outgoingLight*=.74-.29*wetness;
          outgoingLight=mix(outgoingLight,bounce*vec3(.91,.93,.98),poolLight*fresnel);
          outgoingLight+=bronze*lamp*(1.-canopy);
        }
        #include <opaque_fragment>
      `)
    }
  }
}

export function environment(sky:T.Texture,sunset:boolean){
  const c=document.createElement('canvas')
  c.width=768;c.height=384
  const g=c.getContext('2d')!
  g.drawImage(sky.image as CanvasImageSource,0,0,768,384)
  // Reflective paint and glass need a darker horizon than a pure sky dome.
  const r=randomSequence(972)
  const grd=g.createLinearGradient(0,181,0,384)
  grd.addColorStop(0,'#1d2825');grd.addColorStop(.44,sunset?'#67514b':'#717173');grd.addColorStop(1,'#292c2f')
  g.fillStyle=grd;g.fillRect(0,190,768,194)
  for(let i=0;i<120;i++){
    const x=i*6.4,y=186-26*r(),w=5+r()*19
    if(i%7===1){
      g.fillStyle=sunset?'#a57657':'#bcbbaf'
      g.fillRect(x,y-14,w,207-y)
      g.fillStyle='#2d3d4c'
      for(let j=y-11;j<190;j+=5)g.fillRect(x+1,j,w-2,3)
    }else{
      g.fillStyle=r()>.5?'#303b22':'#1e2b25'
      for(let j=0;j<13;j++){
        g.beginPath();g.arc(x+r()*12,y+r()*16,r()*7,0,Math.PI*2);g.fill()
      }
    }
  }
  const tex=new T.CanvasTexture(c)
  tex.mapping=T.EquirectangularReflectionMapping;tex.colorSpace=T.SRGBColorSpace
  return tex
}

// Share a single mirrored view across every puddle. Project with its saved
// matrix between captures so the reflection stays fixed to the world.
export function roadMirror(){
  const mirror=new T.PerspectiveCamera()
  const target=new T.WebGLRenderTarget(512,320,{depthBuffer:true})
  const direction=new T.Vector3(),last=new T.Vector3(Infinity,0,0)
  const rotation=new T.Quaternion()
  const hidden:T.Object3D[]=[]
  let previous=-Infinity,previousLight=-1
  function render(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.PerspectiveCamera,
      ground:T.Object3D,sky:T.Object3D,time:number,quality:number){
    if(quality<2||wet.value===0||camera.position.y>9){
      hasWaterView.value=0
      return
    }
    if(hasWaterView.value&&previousLight===sundown.value){
      if(time-previous<(quality===3?.055:.11))return
      if(last.distanceToSquared(camera.position)<.005&&rotation.angleTo(camera.quaternion)<.008)return
    }
    previous=time;previousLight=sundown.value;last.copy(camera.position);rotation.copy(camera.quaternion)
    mirror.copy(camera,false)
    mirror.position.y=.024-camera.position.y
    camera.getWorldDirection(direction);direction.y*=-1
    mirror.up.set(0,1,0)
    mirror.lookAt(direction.add(mirror.position))
    mirror.updateMatrixWorld(true)
    waterView.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
    const base=renderer.getRenderTarget(),needs=renderer.shadowMap.needsUpdate
    ground.visible=false
    renderer.shadowMap.needsUpdate=false
    sky.position.copy(mirror.position)
    // Skip distant tiles and anything below the paving datum.
    for(const g of scene.children)if(g.visible&&g instanceof T.Group){
      for(const child of g.children)if(child.visible&&child instanceof T.InstancedMesh&&child.count>10000){
        child.visible=false;hidden.push(child)
      }
    }
    renderer.setRenderTarget(target)
    renderer.render(scene,mirror)
    renderer.setRenderTarget(base)
    for(const mesh of hidden)mesh.visible=true
    hidden.length=0
    renderer.shadowMap.needsUpdate=needs
    ground.visible=true;sky.position.copy(camera.position)
    worldMirror.value=target.texture
    hasWaterView.value=1
  }
  return render
}
