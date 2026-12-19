import * as T from 'three'
import { interiorCache } from './interiorCache.ts'
import { createAuditorium } from './auditorium.ts'
import { roomLight } from './roomLight.ts'
import { createPromenade } from './promenade.ts'
import { createResidences } from './residences.ts'
import { createJava, javaPlants } from './java.ts'
import { createStreet } from './street.ts'
import { createGate } from './gate.ts'
import { createArchitecture } from './architecture.ts'
import { createGround } from './ground.ts'
import { createCircles } from './circles.ts'
import { createAvenue } from './avenue.ts'
import { plantCampus } from './planting.ts'
import { createVegetation } from './vegetation.ts'
import { createVehicle } from './vehicles.ts'
import { createAdhiyaman } from './adhiyaman.ts'
import { createOori } from './oori.ts'
import { createFirstYear } from './firstyear.ts'
import { createNelson } from './nelson.ts'
import { createLandscape } from './landscape.ts'
import { doors, advance, elevation, type Pose } from './foot.ts'
import { createTechLobby } from './techLobby.ts'
import { createUniversity } from './university.ts'
import { createVendhar } from './vendhar.ts'
import { createNalan } from './nalan.ts'
import { createLibrary } from './library.ts'
import { campus } from './data.ts'
import { blocked, clamp, damp, type Driver } from './motion.ts'
import { environment, lightDirection, shadeGround, sundown, realShadows, horizon, wet, roadMirror } from './daylight.ts'
import { architectureDusk } from './architecture/material.ts'
import sunsetUrl from './art/evening.jpg'
import asphaltUrl from './art/asphalt_04.jpg'
import mapShade from './art/shade.webp'
import skyUrl from './art/sky.jpg'

declare const __CAMPUS_SKY__:string
export async function createWorld(renderer:T.WebGLRenderer, d:Driver, software=false) {
  const camera=new T.PerspectiveCamera(57,1,.075,830)
  const scene=new T.Scene(),loader=new T.TextureLoader()
  scene.fog=new T.FogExp2(0xc8e1ec,.00355)
  scene.background=new T.Color('#93c4ee')
  const assets=new Promise<void>(resolve=>{T.DefaultLoadingManager.onLoad=()=>resolve()})
  const probe=typeof __CAMPUS_SKY__==='string'&&__CAMPUS_SKY__?loader.load(__CAMPUS_SKY__):null
  if(probe){
    probe.mapping=T.EquirectangularReflectionMapping
    probe.colorSpace=T.SRGBColorSpace
  }
  const sky=loader.loadAsync(skyUrl),lateSky=loader.loadAsync(sunsetUrl)
  const sun=new T.DirectionalLight(0xffefd7,2.19)
  const hemi=new T.HemisphereLight(0xe1f1ff,0xd2bfac,1.77)
  scene.add(sun,sun.target,hemi)
  sun.castShadow=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.shadowMap.enabled=true
  renderer.shadowMap.autoUpdate=false
  let shadowX=Infinity,shadowZ=Infinity,shadowRide=d.mode
  const sc=sun.shadow.camera
  sc.left=-37;sc.right=37;sc.top=37;sc.bottom=-37;sc.near=2;sc.far=180;sc.updateProjectionMatrix()
  sun.shadow.bias=-.00019;sun.shadow.normalBias=.034;sun.shadow.radius=1.35
  const gate=createGate(),architecture=createArchitecture(campus.buildings)
  const circles=createCircles(),street=createStreet(),avenue=createAvenue(),ground=createGround(loader)
  scene.add(ground,gate.root,architecture.root,circles,avenue,street)
  const landscape=createLandscape(),java=createJava()
  const residences=createResidences(),promenade=createPromenade()
  scene.add(landscape,java,residences,promenade)
  const plants=[...plantCampus(),...javaPlants()]
  shadeGround(ground,loader.load(mapShade),loader.load(asphaltUrl))
  const flora=createVegetation(plants)
  const vehicles={bike:createVehicle('bike'),car:createVehicle('car')}
  scene.add(flora.root,vehicles.bike.root,vehicles.car.root)
  type Interior={scene:T.Scene,spawn:number[],yaw:number,exit?:number[],
    canMove:(x:number,z:number)=>boolean,update:(dt:number,x:number,z:number)=>void,eyeHeight?:(x:number,z:number)=>number,
    arrive?:(index:number)=>{spawn:number[],yaw:number},
    guide?:(x:number,z:number,yaw:number)=>{distance:number,angle:number,door:number},
    zone?:(x:number,z:number)=>string}
  const buildRoom:(()=>Interior)[]=[createAdhiyaman,createLibrary,createTechLobby,createTechLobby,createOori,createFirstYear,createNelson,createUniversity,createAuditorium,createVendhar,createNalan]
  const getRoom=interiorCache(buildRoom,matchMedia('(pointer: coarse)').matches?1:2)
  const renderLit=roomLight(renderer)
  let room:Interior|undefined, exit:number[]=[]
  const local={x:0,z:0,yaw:0}
  let phase=0,lookX=0,lookY=0,follow=d.yaw,cam=0,detail=-1
  const tiles:{mesh:T.Mesh,box:T.Box3,range:number}[]=[]
  function indexTiles(group:T.Group,range:number){
    for(const item of group.children)if(item instanceof T.Mesh){
      const box=new T.Box3().setFromObject(item)
      tiles.push({mesh:item,box,range})
    }
  }
  indexTiles(street,154)
  indexTiles(java,195)
  indexTiles(residences,163)
  indexTiles(promenade,182)
  indexTiles(landscape,118)
  indexTiles(avenue,149)
  for(const g of ground.children)if(g instanceof T.Group)indexTiles(g,159)
  const [tex,dusk]=await Promise.all([sky,lateSky])
  await assets
  tex.colorSpace=dusk.colorSpace=T.SRGBColorSpace
  const skyGeometry=new T.SphereGeometry(715,48,24)
  skyGeometry.scale(-1,1,1)
  const skydome=new T.Mesh(skyGeometry,new T.MeshBasicMaterial({map:tex,fog:false}))
  if(software){
    scene.traverse(item=>{
      if(item instanceof T.Mesh&&item.material.map)item.material.map.anisotropy=2
    })
  }
  scene.add(skydome)
  const skies=[tex,dusk],env=[probe??environment(tex,false),environment(dusk,true)]
  // Keep a conventional sampler for the low-cost reflection fallback.
  const panorama=env.map(t=>{const s=t.clone();s.mapping=T.UVMapping;s.wrapS=T.RepeatWrapping;return s})
  const mirror=roadMirror()
  wet.value=0
  let evening=0
  function light(on:boolean){
    evening=Number(on);sundown.value=architectureDusk.value=evening
    shadowX=Infinity
    lightDirection.value.set(on?-85:-56,on?37:84,on?-25:-37).normalize()
    sun.color.set(on?0xffac6e:0xffedd3)
    sun.intensity=on?3.25:2.48
    hemi.color.set(on?0xc7cef8:0xddeaff)
    hemi.groundColor.set(on?0xdab59d:0xcfbaa1)
    hemi.intensity=on?1.17:1.51
    horizon.value=panorama[evening]
    skydome.material.map=skies[evening]
    skydome.material.color.setRGB(on?1.78:1.07,on?1.07:1.33,on?.81:1.68)
    skydome.rotation.y=on?3.65:1.55
    scene.environmentIntensity=on?.63:.82
    scene.environmentRotation.y=skydome.rotation.y
    scene.fog!.color.set(on?0xf6bd94:0xc8deec)
    ;(scene.fog as T.FogExp2).density=on?.0045:.00336
  }
  light(false)
  const aim=(x:number,y:number,z:number,yaw:number,pitch:number,fov:number)=>{
    camera.position.set(x,y,z)
    camera.rotation.set(pitch,-yaw,0,'YXZ')
    if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
  }
  let lensSpeed=0,boom=Infinity,bank=0,cameraScale=1
  function zoom(delta:number){
    if(cam===1||room)return false
    cameraScale=clamp(cameraScale*Math.exp(delta),.76,2.15)
    return true
  }
  function reset(){
    boom=Infinity;bank=0;cameraScale=1;lensSpeed=Math.abs(d.speed);shadowX=Infinity
    lookX=0;lookY=0;follow=d.yaw
  }
  function setRoom(index:number){
    reset();room=undefined
    if(index>=0){
      // Both Tech Park doorways open onto one connected floor.
      room=getRoom(index===3?2:index)
      if(software)room.scene.traverse(obj=>{
        if(obj instanceof T.Mesh&&obj.material.map)obj.material.map.anisotropy=1
      })
      const entry=room.arrive?.(index)??room
      ;[local.x,local.z]=entry.spawn
      exit=room.exit??doors[index].exit??[]
      local.yaw=entry.yaw;lookY=-.086
    }
  }
  function zone(){return room?.zone?.(local.x,local.z)}
  function exitGuide(){
    if(room?.guide)return room.guide(local.x,local.z,local.yaw)
    const dx=exit[0]-local.x,dz=exit[1]-local.z
    return {distance:Math.hypot(dx,dz),angle:Math.atan2(dx,-dz)-local.yaw,door:undefined}
  }
  function resize(width:number,height:number,pixelRatio:number){
    camera.aspect=width/height;camera.updateProjectionMatrix()
    renderer.setPixelRatio(pixelRatio)
    renderer.setSize(width,height,false)
  }
  function rotate(dx:number,dy:number,walker?:Pose){
    const rate=2.65/Math.max(470,innerWidth)
    if(room)local.yaw-=dx*rate
    else if(walker)walker.yaw-=dx*rate
    else lookX-=dx*rate
    lookY=clamp(lookY+dy*rate,room||walker?-1.44:cam===1?-1.17:-.92,room||walker?1.42:cam===1?1.16:.35)
  }
  function setQuality(level:number){
    if(detail===level)return
    detail=level
    shadowX=Infinity
    realShadows.value=detail>0?1:0
    const size=[512,1024,2048,3072][detail]
    sun.shadow.mapSize.set(size,size)
    sun.shadow.dispose()
    sun.shadow.map=null
    renderer.shadowMap.enabled=detail>0
  }
  const eye=new T.Vector3()
  let stride=0
  function render(dt:number,t:number,brake:boolean,dragging:boolean,move:number,turn:number,strafe:number,walker?:Pose,step=0){
    const narrow=Math.max(0,1-camera.aspect)
    if(room){
      stride=advance(local,dt,move,turn,strafe,2.36,room.canMove)
      phase+=stride*4.7
      const {x,z,yaw}=local
      room.update(dt,x,z)
      aim(x,(room.eyeHeight?.(x,z)??1.625)+.016*Math.sin(phase),z,yaw,lookY,73+narrow*21)
      renderLit(room.scene,camera,detail);return
    }
    const v=vehicles[d.mode],car=d.mode==='car'
    scene.environment=detail>0||car?env[evening]:null
    vehicles.bike.root.visible=!car;vehicles.car.root.visible=car
    v.root.position.set(d.x,.013,d.z)
    v.root.rotation.y=-d.yaw
    v.update(dt,d.speed,d.steer,brake||d.braking,cam===1,!!walker)
    lensSpeed=damp(lensSpeed,Math.abs(d.speed),4.4,dt)
    const speedRatio=lensSpeed/(car?16.67:8.9)
    bank=damp(bank,-d.steer*Math.min(speedRatio*1.6,1)*(car?.019:.042),4.2,dt)
    follow=damp(follow,d.yaw,cam===1?22:7.4+1.8*speedRatio,dt)
    if(!dragging&&Math.abs(d.speed)>.08){
      lookX=damp(lookX,0,3.9,dt)
      lookY=damp(lookY,0,3.9,dt)
    }
    // Frame the high lintel and both arches while parked on the west apron.
    const opening=cam===0&&!walker?clamp((-d.x-300)/16,0,1)*clamp(1-Math.abs(d.z+11.6)/9,0,1)*Math.max(0,Math.sin(follow+lookX))**8:0
    const heading=(cam===1?d.yaw:follow)+lookX+.152*opening,tx=Math.sin(heading),tz=-Math.cos(heading)
    if(walker){
      phase+=step*4.28
      aim(walker.x,1.642+elevation(walker)+.026*Math.sin(phase),walker.z,walker.yaw,lookY-.061,72+narrow*24)
    }else if(cam===1){
      v.root.getObjectByName('cockpit')!.getWorldPosition(eye)
      aim(eye.x,eye.y,eye.z,heading,lookY-.122,73+narrow*24)
    }else{
      // Tuck behind the tail at speed. At rest the view opens to show
      // the whole gateway. The controls stay out of the driving sightline.
      const chase=car?T.MathUtils.smoothstep(lensSpeed,.07,2.6):0
      const overhead=cam===2,angle=overhead?.82:car?.194-.015*chase:.175
      const pitch=clamp(angle-lookY,.022,1.46)
      const near=car?2.51:1.47
      let dist=(overhead?20:car?6.18-1.76*chase:5.65)*(1+(car?.14:-.08)*narrow)
      dist=Math.max(car?4.42:3.26,dist*cameraScale)+(overhead?0:.38*speedRatio)
      if(!overhead)for(let a=near;a<dist;a+=.33){
        if(blocked(d.x-tx*a,d.z-tz*a,.095)){
          dist=Math.max(a-.23,near);break
        }
      }
      // Pull the camera in immediately at an obstruction, ease back as the road opens.
      boom=dist<boom?dist:damp(boom,dist,5.8,dt)
      dist=boom
      const back=dist*Math.cos(pitch)
      const y=(car?1.075-.07*chase:1.05)+narrow*.45+dist*Math.sin(pitch)
      const lens=overhead?57:(car?68-7*chase:65)+(car?3:1.25)*opening+lensSpeed*.4+narrow*27
      aim(d.x-back*tx,y,d.z-back*tz,heading,overhead?-pitch:-pitch+(car?.037:.096)+opening*.047,lens)
      if(!overhead)camera.rotateZ(bank)
    }
    const view=walker??d
    const x=Math.round(view.x/4)*4,z=Math.round(view.z/4)*4
    if(shadowRide!==d.mode||Math.abs(view.x-shadowX)+Math.abs(view.z-shadowZ)>.012||x!==sun.target.position.x||z!==sun.target.position.z){
      renderer.shadowMap.needsUpdate=true
      shadowX=view.x;shadowZ=view.z;shadowRide=d.mode
    }
    sun.position.set(x,0,z).addScaledVector(lightDirection.value,107)
    sun.target.position.set(x,0,z)
    for(const {mesh,box,range} of tiles){
      const dx=Math.max(0,box.min.x-view.x,view.x-box.max.x)
      const dz=Math.max(0,box.min.z-view.z,view.z-box.max.z)
      mesh.visible=dx*dx+dz*dz<(range*(.85+detail*.36))**2
    }
    gate.root.visible=Math.hypot(view.x+290,view.z+5)<(detail===0?156:270)
    if(gate.root.visible)gate.wave(t)
    for(const child of circles.children)child.visible=Math.hypot(child.position.x-view.x,child.position.z-view.z)<(detail===0?120:221)
    architecture.update(view.x,view.z,detail)
    flora.update(view.x,view.z,detail,camera)
    skydome.position.copy(camera.position)
    mirror(renderer,scene,camera,ground,skydome,t,detail)
    if(detail>=2)renderLit(scene,camera,detail,true)
    else renderer.render(scene,camera)
  }
  return {camera,stride:()=>stride,rain:(on:boolean)=>{wet.value=Number(on)},light,resize,rotate,zoom,exitGuide,zone,render,reset,setRoom,setQuality,
    cycle:()=>{reset();cam=(cam+1)%3;return ['Chase camera','First person','Aerial camera'][cam]}}
}
