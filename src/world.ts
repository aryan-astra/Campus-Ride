import * as T from 'three'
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
import { createComputing } from './computing.ts'
import { createLibrary } from './library.ts'
import { createTheatre } from './theatre.ts'
import { campus } from './data.ts'
import { blocked, clamp, damp, type Driver } from './motion.ts'
import skyUrl from './art/sky.jpg'

export async function createWorld(renderer:T.WebGLRenderer, d:Driver, software=false) {
  const camera=new T.PerspectiveCamera(57,1,.075,830)
  const scene=new T.Scene(),loader=new T.TextureLoader()
  scene.fog=new T.FogExp2(0xc8e1ec,.00355)
  scene.background=new T.Color('#93c4ee')
  const assets=new Promise<void>(resolve=>{T.DefaultLoadingManager.onLoad=()=>resolve()})
  const sky=loader.loadAsync(skyUrl)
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
  const landscape=createLandscape()
  scene.add(landscape)
  const flora=createVegetation(plantCampus())
  const vehicles={bike:createVehicle('bike'),car:createVehicle('car')}
  scene.add(flora.root,vehicles.bike.root,vehicles.car.root)
  type Interior={scene:T.Scene,spawn:number[],yaw:number,exit?:number[],
    canMove:(x:number,z:number)=>boolean,update:(dt:number,x:number,z:number)=>void,eyeHeight?:(x:number,z:number)=>number}
  const buildRoom:(()=>Interior)[]=[createAdhiyaman,createLibrary,createComputing,createTheatre,createOori,createFirstYear,createNelson]
  const rooms:Interior[]=[]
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
  indexTiles(street,94)
  indexTiles(landscape,118)
  indexTiles(avenue,149)
  for(const g of ground.children)if(g instanceof T.Group)indexTiles(g,159)
  const tex=await sky
  await assets
  tex.colorSpace=T.SRGBColorSpace;
  const skyGeometry=new T.SphereGeometry(715,48,24)
  skyGeometry.scale(-1,1,1)
  const skydome=new T.Mesh(skyGeometry,new T.MeshBasicMaterial({map:tex,fog:false}))
  if(software){
    scene.traverse(item=>{
      if(item instanceof T.Mesh&&item.material.map)item.material.map.anisotropy=2
    })
  }
  skydome.material.color.setRGB(1.08,1.38,1.82)
  skydome.rotation.y=1.55;scene.add(skydome)
  // Smaller source for filtered reflections on paint, metal, glazing and vehicles.
  const reflection=document.createElement('canvas')
  reflection.width=512;reflection.height=256
  reflection.getContext('2d')!.drawImage(tex.image,0,0,512,256)
  const env=new T.CanvasTexture(reflection);env.mapping=T.EquirectangularReflectionMapping;env.colorSpace=T.SRGBColorSpace
  scene.environmentIntensity=.64
  const aim=(x:number,y:number,z:number,yaw:number,pitch:number,fov:number)=>{
    camera.position.set(x,y,z)
    camera.rotation.set(pitch,-yaw,0,'YXZ')
    if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
  }
  function reset(){
    lookX=0;lookY=0;follow=d.yaw
  }
  function setRoom(index:number){
    reset();room=undefined
    if(index>=0){
      if(!rooms[index]){
        rooms[index]=buildRoom[index]()
        if(software)rooms[index].scene.traverse(obj=>{
          if(obj instanceof T.Mesh&&obj.material.map)obj.material.map.anisotropy=1
        })
      }
      room=rooms[index]
      ;[local.x,local.z]=room.spawn
      exit=room.exit??doors[index].exit!
      local.yaw=room.yaw;lookY=-.086
    }
  }
  function exitGuide(){
    const dx=exit[0]-local.x,dz=exit[1]-local.z
    return {distance:Math.hypot(dx,dz),angle:Math.atan2(dx,-dz)-local.yaw}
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
    scene.environment=detail>0?env:null
    const size=[512,1024,2048,3072][detail]
    sun.shadow.mapSize.set(size,size)
    sun.shadow.dispose()
    sun.shadow.map=null
    renderer.shadowMap.enabled=detail>0
  }
  const eye=new T.Vector3()
  function render(dt:number,t:number,brake:boolean,dragging:boolean,move:number,turn:number,strafe:number,walker?:Pose,step=0){
    const narrow=Math.max(0,1-camera.aspect)
    if(room){
      phase+=advance(local,dt,move,turn,strafe,2.36,room.canMove)*4.7
      const {x,z,yaw}=local
      room.update(dt,x,z)
      aim(x,(room.eyeHeight?.(x,z)??1.625)+.016*Math.sin(phase),z,yaw,lookY,73+narrow*21)
      renderer.render(room.scene,camera);return
    }
    const v=vehicles[d.mode],car=d.mode==='car'
    vehicles.bike.root.visible=!car;vehicles.car.root.visible=car
    v.root.position.set(d.x,.013,d.z)
    v.root.rotation.y=-d.yaw
    v.update(dt,d.speed,d.steer,brake,cam===1,!!walker)
    follow=damp(follow,d.yaw,cam===1?22:8,dt)
    if(!dragging&&Math.abs(d.speed)>.08){
      lookX=damp(lookX,0,3.9,dt)
      lookY=damp(lookY,0,3.9,dt)
    }
    const heading=(cam===1?d.yaw:follow)+lookX,tx=Math.sin(heading),tz=-Math.cos(heading)
    if(walker){
      phase+=step*4.28
      aim(walker.x,1.642+elevation(walker)+.026*Math.sin(phase),walker.z,walker.yaw,lookY-.061,72+narrow*24)
    }else if(cam===1){
      v.root.getObjectByName('cockpit')!.getWorldPosition(eye)
      aim(eye.x,eye.y,eye.z,heading,lookY-.122,73+narrow*24)
    }else{
      const overhead=cam===2,angle=overhead?.82:car?.177:.162
      const pitch=clamp(angle-lookY,.022,1.46)
      let dist=(overhead?20:car?7.63:5.84)*(1+(car?.04:-.18)*narrow)
      const near=car?2.51:1.47
      if(!overhead)for(let a=near;a<dist;a+=.33){
        if(blocked(d.x-tx*a,d.z-tz*a,.095)){
          dist=Math.max(a-.23,near);break
        }
      }
      const back=dist*Math.cos(pitch)
      const y=(car?1.11:1.05)+narrow*.45+dist*Math.sin(pitch)
      aim(d.x-back*tx,y,d.z-back*tz,heading,overhead?-pitch:-pitch+(car?.144:.128),overhead?57:(car?65:66)+Math.abs(d.speed)*.37+narrow*27)
    }
    const view=walker??d
    const x=Math.round(view.x/4)*4,z=Math.round(view.z/4)*4
    if(shadowRide!==d.mode||Math.abs(view.x-shadowX)+Math.abs(view.z-shadowZ)>.012||x!==sun.target.position.x||z!==sun.target.position.z){
      renderer.shadowMap.needsUpdate=true
      shadowX=view.x;shadowZ=view.z;shadowRide=d.mode
    }
    sun.position.set(x-56,84,z-37)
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
    renderer.render(scene,camera)
  }
  return {resize,rotate,exitGuide,render,reset,setRoom,setQuality,
    cycle:()=>{reset();cam=(cam+1)%3;return ['Chase camera','First person','Aerial camera'][cam]}}
}
