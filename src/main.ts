import './game.css'
import * as T from 'three'
import { createWorld } from './world.ts'
import { createTour } from './tour.ts'
import { canDrive, clamp, integrate, start, surfaceAt, type Mode } from './motion.ts'
import { closestPlace, destinations, type Place } from './data.ts'
import { approach, doors, entrances, java, entranceTarget, walkThrough, near, advance, nearbyDoor, dismount, onFoot, doorFor, type Pose } from './foot.ts'
import { entranceMarkers } from './markers.ts'
import { guidance } from './route.ts'
import { plotMap, hitTest, type Trail } from './navigation.ts'
import { setupHud, byId, interiors } from './hud.ts'
import { makeSound } from './sound.ts'

const canvas=byId<HTMLCanvasElement>('road')
function fail(text:string){
  byId('loading').hidden=false
  byId('loading').querySelector('span')!.textContent=text
}
async function run(){
  const gl=document.createElement('canvas').getContext('webgl2',{powerPreference:'high-performance'})
  if(!gl){fail('WebGL 2 is unavailable. Enable hardware acceleration and reload the page.');return}
  const debug=gl.getExtension('WEBGL_debug_renderer_info')
  const software=!!debug&&/swiftshader|llvmpipe|software rasterizer/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  const renderer=new T.WebGLRenderer({canvas,antialias:!software,powerPreference:'high-performance'})
  const driver=start(),world=await createWorld(renderer,driver,software),hud=setupHud(),audio=makeSound()
  const mini=byId<HTMLCanvasElement>('mini'),large=byId<HTMLCanvasElement>('large')
  const atlas=byId<HTMLDialogElement>('atlas'),settings=byId<HTMLDialogElement>('settings')
  const rooms=byId<HTMLDialogElement>('interiors')
  const markers=entranceMarkers(byId('markers'),world.camera)
  const tour=createTour(byId('tour'),renderer,leavePhotos)
  const names=['Low','Medium','High','Ultra']
  let mode:'out'|'inside'|'tour'='out',roomIndex=-1
  let walker:Pose|undefined,goal:(Pose&{name:string})|undefined
  const position=()=>walker??driver
  const trail:Trail={line:[]}
  let entry=-1,parkNow=false
  const touchUI=()=>matchMedia('(pointer: coarse), (max-width:700px), (max-height:500px)').matches
  const canBoard=()=>!!walker&&near(walker,driver)<(driver.mode==='bike'?2.5:3.25)
  const walkable=(x:number,z:number)=>onFoot(x,z,driver)
  let lastStop=destinations[0],drag:number|null=null,lastX=0,lastY=0
  let quality=-1,adaptive=software?0:matchMedia('(pointer: coarse)').matches?1:2
  let elapsed=0,frames=0,fps=0,ignore=5,dirty=true
  let slow=0,fast=0,resolution=1
  const keys=new Set<string>(),touch=new Map<number,string>()
  const active=(code:string)=>keys.has(code)||[...touch.values()].includes(code)
  const pressed=(code:string,arrow:string)=>Number(active(code)||active(arrow))
  const level=()=>quality===-1?adaptive:quality
  function resize(){
    const w=innerWidth,h=innerHeight,q=level()
    const pixels=quality===-1&&software?930000:[750000,1320000,2280000,4670000][q]
    const ratio=Math.min(devicePixelRatio,[1,1.25,1.75,2][q],Math.sqrt(pixels/(w*h)))
    world.setQuality(q);world.resize(w,h,ratio*(quality===-1?resolution:1))
    if(atlas.open)plotMap(large,position(),false,trail)
    if(mode==='out')plotMap(mini,position(),true,trail)
    ignore=5;dirty=true
  }
  function meter(dt:number){
    if(ignore>0){ignore--;return}
    elapsed+=dt;frames++
    if(elapsed<1.15)return
    fps=Math.round(frames/elapsed);elapsed=0;frames=0
    if(quality!==-1)return
    slow=fps<42?slow+1:0;fast=fps>56?fast+1:0
    if(slow>=2||fps<24){
      if(resolution>.88&&fps>28)resolution=.86
      else if(adaptive>0){adaptive--;resolution=1}
      else if(resolution>.7)resolution=Math.max(.67,resolution-.13)
      else return
    }else if(fast>=6){
      if(resolution<.99)resolution=Math.min(1,resolution+.12)
      else if(adaptive<2)adaptive++
      else return
    }else return
    slow=fast=0;resize()
  }
  function daylight(golden:boolean){
    world.light(golden)
    byId('daylight').setAttribute('aria-pressed',String(!golden))
    byId('golden').setAttribute('aria-pressed',String(golden))
    dirty=true
  }
  function showQuality(){
    const label=quality===-1?'Adaptive · '+names[level()]:names[level()]
    byId('performance').textContent=label+' · '+canvas.width+' × '+canvas.height+(fps?' · '+fps+' FPS':'')
    for(const b of document.querySelectorAll<HTMLElement>('[data-level]'))
      b.setAttribute('aria-pressed',String(Number(b.dataset.level)===quality))
  }
  function clear(){
    keys.clear();touch.clear();drag=null
    for(const b of document.querySelectorAll('#pedals .down'))b.classList.remove('down')
    audio.quiet();dirty=true
  }
  function closeMenus(){
    settings.close();atlas.close();rooms.close();clear();ignore=4
  }
  function openMenu(menu:HTMLDialogElement){
    closeMenus();menu.showModal()
    if(menu===atlas)plotMap(large,position(),false,trail)
    else if(menu===rooms){
      for(const b of document.querySelectorAll<HTMLElement>('[data-room]')){
        const target=entranceTarget(entrances[Number(b.dataset.room)])
        b.querySelector('.room-distance')!.textContent=Math.ceil(near(position(),target))+' m away'
        const preview=interiors[Number(b.dataset.room)][2]
        if(preview)b.style.backgroundImage='linear-gradient(transparent 3%,#09121e50 40%,#09121ef7 95%),url("'+preview+'")'
      }
    }else{
      if(roomIndex>=0)byId('indoorPhotos').lastChild!.textContent=localScene()?'360° photos':'Tour directory'
      showQuality()
    }
  }
  function navigate(place?:Place,index=place?doorFor(place):-1){
    closeMenus()
    const door=entrances[index]
    entry=index
    // Retire the old distance and pointer immediately. The next frame
    // publishes the new name, trail, distance and bearing together.
    byId('guide').hidden=true
    goal=door?{...entranceTarget(door),name:door.name}:place
    trail.line=[];dirty=true
  }
  function directions(){
    const p=position()
    const to=goal??(walker&&!canBoard()?{...driver,name:'Parked '+(driver.mode==='bike'?'bicycle':'car')}:undefined)
    trail.parked=walker?driver:undefined
    byId('guide').hidden=!to
    parkNow=false
    if(!to){trail.line=[];return}
    const g=guidance(p,to,trail.line,walker?driver:undefined)
    trail.line=g.points
    byId('pointer').style.transform='rotate('+(g.bearing-p.yaw)+'rad)'
    byId('goal').textContent=to.name
    byId('metres').textContent=Math.ceil(g.metres)+' m'
    byId('cancelGuide').hidden=!goal
    const door=entrances[entry]
    parkNow=!!door&&!walker&&(g.roadEnd<12+Math.abs(driver.speed)*.95||g.metres<17)
    byId('instruction').textContent=door?
      walker?door===java?'Walk through the gate':'Follow the mint arrows to the door':
      parkNow?'Stop here and walk to the entrance':'Follow gold to the walking route':
      goal?'Follow the route':'Return to your vehicle'
    if(goal&&(!door?near(p,goal)<6:walker&&(door===java?near(p,goal)<2.5:doors[nearbyDoor(walker)]===door))){
      if(!door||door===java)hud.toast('Reached '+goal.name)
      goal=undefined;entry=-1;trail.line=[];dirty=true
      byId('guide').hidden=true
    }
  }
  // In connected buildings the room underfoot can have a different
  // reference from the entrance used. Preserve the live indoor scene
  // while comparing the original photos, including view and exit route.
  const indoorScenes:Record<string,number>={
    'Central Library lobby':7,'Central Library':156,'University Building':217,
    'Admissions':219,'UB canteen':160,'Tech Park lobby':10,
    'Computing lab':13,'Lecture hall':39,'T. P. Ganesan Auditorium':222
  }
  function localScene(){
    if(roomIndex<0)return lastStop.pano
    const d=doors[roomIndex]
    return indoorScenes[world.zone()??d.name]??destinations[d.stop].pano
  }
  function photo(n=localScene()){
    closeMenus();mode='tour'
    byId('hud').hidden=true;byId('tour').hidden=false
    tour.open(n,roomIndex>=0)
  }
  function leavePhotos(){
    tour.close();byId('tour').hidden=true;byId('hud').hidden=false
    mode=roomIndex>=0?'inside':'out';clear();resize()
  }
  function room(index:number){
    if(!walker)return
    const inside=index>=0
    if(inside){
      if(nearbyDoor(walker)!==index)return
      byId('roomName').textContent=doors[index].name
      byId('roomType').textContent=doors[index].description
      byId('leave').hidden=true
      if(goal&&near(walker,goal)<4)navigate()
    }else{
      const exit=world.exitGuide()
      if(roomIndex<0||exit.distance>1.28)return
      const door=doors[exit.door??roomIndex]
      // On a shared floor the closest exit can be a different door.
      if(exit.door!==undefined&&exit.door!==roomIndex)walker=approach(door,.77)
      walker.yaw=door.yaw+Math.PI
    }
    closeMenus();mode=inside?'inside':'out';roomIndex=index
    byId('hud').classList.toggle('inside',inside)
    byId('walk').hidden=!inside;byId('outdoor').hidden=inside;byId('toast').hidden=true
    world.setRoom(index)
    if(inside)updateZone()
    resize()
  }
  function updateZone(){
    const zone=world.zone()
    if(!zone||byId('roomName').textContent===zone)return
    byId('roomName').textContent=zone
    byId('roomType').textContent=zone==='Tech Park lobby'?'Lab on the left · Lecture hall on the right':
      roomIndex===2||roomIndex===3?'Tech Park':
      roomIndex===1||roomIndex===7?'University Building · Central Library':doors[roomIndex].name
  }
  function board(){
    if(walker){
      if(!canBoard()){navigate();hud.toast('Walk back to your vehicle');return}
      walker=undefined
    }else{
      walker=dismount(driver)
      if(!walker){hud.toast(Math.abs(driver.speed)>.65?'Brake to a stop first':'Move to a wider spot');return}
      driver.speed=driver.steer=driver.yawRate=driver.lateralSpeed=0
      driver.braking=false
      if(goal&&entry>=0){
        const heading=guidance(walker,goal,[],driver)
        walker.yaw=heading.bearing
      }
    }
    byId('hud').classList.toggle('foot',!!walker)
    trail.line=[];world.reset();clear()
  }
  function interact(){
    if(mode==='inside'){
      if(world.exitGuide().distance<=1.28)room(-1)
      else hud.toast('Follow the arrow to the exit')
      return
    }
    const i=walker?nearbyDoor(walker):-1
    if(i>=0)room(i)
    else board()
  }
  function choose(vehicle:Mode){
    if(walker)return
    if(Math.abs(driver.speed)>.65){hud.toast('Stop before changing vehicles');return}
    if(!canDrive(driver.x,driver.z,driver.yaw,vehicle)){
      hud.toast('Find a wider spot on the road');return
    }
    if(driver.mode!==vehicle){
      driver.mode=vehicle
      driver.speed=driver.steer=driver.yawRate=driver.lateralSpeed=0
      driver.braking=false
      world.reset()
    }
    for(const b of ['bike','car'])byId(b).setAttribute('aria-pressed',String(b===vehicle))
    dirty=true
  }
  function click(id:string,fn:()=>void){byId(id).onclick=()=>{fn();byId(id).blur()}}
  click('daylight',()=>daylight(false));click('golden',()=>daylight(true))
  daylight(false)
  let rain=false
  world.rain(rain)
  byId('rain').setAttribute('aria-pressed','false')
  click('rain',()=>{rain=!rain;world.rain(rain);dirty=true;byId('rain').setAttribute('aria-pressed',String(rain))})
  click('bike',()=>choose('bike'));click('car',()=>choose('car'))
  click('camera',()=>{hud.toast(world.cycle());dirty=true})
  function toggleSound(){const on=audio.toggle();hud.mute(!on);hud.toast(on?'Sound on':'Sound off');dirty=true}
  click('sound',toggleSound);click('indoorSound',toggleSound)
  function recenter(){world.reset();dirty=true}
  click('reset',()=>{closeMenus();recenter()})
  click('insidePause',()=>openMenu(settings))
  click('park',board)
  click('cancelGuide',()=>navigate())
  click('pause',()=>openMenu(settings))
  for(const name of ['map','location','browse','goMap'])click(name,()=>openMenu(atlas))
  for(const name of ['dismiss','resume','closemap','closeRooms'])click(name,closeMenus)
  for(const name of ['photos','gallery','indoorPhotos'])click(name,()=>photo())
  for(const name of ['hostel','showRoom','findDoors'])click(name,()=>openMenu(rooms))
  for(const b of document.querySelectorAll<HTMLElement>('[data-room]'))b.onclick=()=>navigate(undefined,Number(b.dataset.room))
  click('enter',interact)
  click('leave',interact)
  click('fullscreen',()=>{
    const req=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
    void req.catch(()=>{byId('fullscreen').textContent='Unavailable'})
  })
  if(!document.fullscreenEnabled)byId('fullscreen').hidden=true
  for(const menu of [settings,atlas,rooms]){
    menu.oncancel=e=>{e.preventDefault();closeMenus()}
    menu.onclick=e=>{
      if(!menu.open||e.target!==menu)return
      const box=menu.getBoundingClientRect()
      if(e.detail>0&&(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom))closeMenus()
    }
  }
  byId('levels').onclick=e=>{
    const b=(e.target as Element).closest<HTMLElement>('[data-level]')
    if(!b)return
    quality=Number(b.dataset.level);resolution=1;slow=fast=0
    resize();showQuality()
  }
  byId('stops').onclick=e=>{
    const b=(e.target as Element).closest('button')
    if(!b)return
    if(b.dataset.go!==undefined)navigate(destinations[+b.dataset.go])
    else if(b.dataset.scene!==undefined)photo(destinations[+b.dataset.scene].pano)
  }
  large.onclick=e=>{
    const dest=hitTest(large,e.clientX,e.clientY)
    if(dest)navigate(dest)
  }
  function adjustDistance(delta:number){
    if(walker||mode!=='out')return
    if(world.zoom(delta)){
      settle=performance.now()+700
      dirty=true
    }
  }
  canvas.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey||mode!=='out'||walker)return
    e.preventDefault()
    const amount=e.deltaY*(e.deltaMode===0?1:e.deltaMode===1?18:480)
    adjustDistance(clamp(amount,-180,180)*.0015)
  },{passive:false})
  const hotkeys:Record<string,()=>void>={
    KeyV:()=>choose(driver.mode==='bike'?'car':'bike'),KeyM:()=>openMenu(atlas),KeyP:()=>photo(),
    KeyC:()=>byId('camera').click(),KeyR:recenter,KeyF:()=>byId('sound').click(),
    KeyE:interact,KeyI:()=>openMenu(rooms),
    Equal:()=>adjustDistance(-.14),Minus:()=>adjustDistance(.14),
    KeyH:()=>{audio.signal(driver.mode==='car');hud.mute(!audio.enabled());dirty=true}
  }
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return
    if(settings.open||atlas.open||rooms.open){
      if((atlas.open&&e.code==='KeyM')||(rooms.open&&e.code==='KeyI')){e.preventDefault();closeMenus()}
      return
    }
    if(e.code==='Escape'&&!e.repeat){
      e.preventDefault()
      if(mode==='tour')leavePhotos()
      else openMenu(settings)
      return
    }
    if(mode==='tour'||(e.code==='Space'&&e.target instanceof HTMLButtonElement))return
    if(mode==='inside'&&e.code==='KeyF'){e.preventDefault();if(!e.repeat)toggleSound();return}
    if(mode==='inside'&&e.code==='KeyP'){e.preventDefault();if(!e.repeat)photo();return}
    if(mode==='inside'&&e.code==='KeyE'){e.preventDefault();if(!e.repeat)interact();return}
    if(mode==='out'&&Object.hasOwn(hotkeys,e.code)){
      if(walker&&['KeyV','KeyH','KeyC'].includes(e.code))return
      e.preventDefault();if(!e.repeat)hotkeys[e.code]();return
    }
    if(/^(ShiftLeft|ShiftRight|Key[WASDQX]|Arrow(Up|Down|Right|Left)|Space)$/.test(e.code)){
      e.preventDefault();keys.add(e.code)
    }
  })
  window.addEventListener('keyup',e=>keys.delete(e.code))
  window.addEventListener('blur',clear)
  window.addEventListener('resize',resize)
  document.addEventListener('visibilitychange',clear)
  canvas.onpointerdown=e=>{
    if(drag!==null||e.button!==0)return
    canvas.setPointerCapture(e.pointerId);drag=e.pointerId;lastX=e.clientX;lastY=e.clientY
  }
  canvas.onpointermove=e=>{
    if(e.pointerId!==drag)return
    world.rotate(e.clientX-lastX,e.clientY-lastY,walker)
    lastX=e.clientX;lastY=e.clientY;dirty=true
  }
  canvas.onlostpointercapture=e=>{if(drag===e.pointerId)drag=null}
  canvas.ondblclick=()=>{if(mode==='out'){world.reset();dirty=true}}
  for(const b of document.querySelectorAll<HTMLElement>('[data-key]')){
    b.onpointerdown=e=>{
      e.preventDefault()
      b.setPointerCapture(e.pointerId)
      touch.set(e.pointerId,b.dataset.key!);b.classList.add('down')
    }
    b.onlostpointercapture=e=>{touch.delete(e.pointerId);b.classList.remove('down')}
    b.oncontextmenu=e=>e.preventDefault()
  }
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail('The graphics device disconnected. Reload to restart the ride.')})
  canvas.addEventListener('webglcontextrestored',()=>location.reload())
  resize();choose('bike')
  let last=0,previousRender=-1000,settle=0
  function loop(now:number){
    requestAnimationFrame(loop)
    const raw=(now-last)/1000;last=now
    const dt=clamp(raw,0,.115)
    if(document.hidden)return
    if(mode==='tour'){tour.frame(dt);return}
    if(settings.open||atlas.open||rooms.open)return
    const pedal=pressed('KeyW','ArrowUp')-pressed('KeyS','ArrowDown')
    const turn=pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft'),brake=active('Space')
    const strafe=walker?+active('KeyX')-+active('KeyQ'):0
    const moving=!!(pedal||turn||strafe||brake||driver.speed||Math.abs(driver.steer)>.005||drag!==null)
    if(moving)settle=now+670
    if(!dirty&&!moving&&now>settle){
      if(software)return
      if(mode==='out'&&(Math.abs(driver.x+290)>90||now-previousRender<80))return
      if(mode==='inside'&&now-previousRender<32)return
    }
    if(moving&&raw>0)meter(raw)
    previousRender=now;dirty=false
    let step=0
    if(mode==='out'){
      if(walker){
        const pace=active('ShiftLeft')||active('ShiftRight')?5.85:matchMedia('(pointer: coarse)').matches?3.85:2.68
        step=advance(walker,dt,pedal,turn,strafe,pace,walkable)
        const pass=walkThrough(walker,pedal)
        if(pass>=0){room(pass);return}
      }else{
        integrate(driver,dt,pedal,turn,brake,rain)
      }
      const p=position(),{best}=closestPlace(p.x,p.z)
      if(lastStop!==best){
        lastStop=best;byId('place').textContent=best.name
        byId('photos').title=best.pano?'View campus photos (P)':'No local photo · Open tour directory (P)'
      }
      directions()
      const index=walker?nearbyDoor(walker):-1
      const park=byId('park'),enter=byId('enter')
      const label=walker?(canBoard()?'Board':'Find vehicle'):'Walk'
      if(park.lastChild!.textContent!==label){
        park.lastChild!.textContent=label
        park.title=label+' (E)';park.setAttribute('aria-label',park.title)
      }
      const nearEntry=!walker&&(parkNow||entrances.some(d=>near(d,driver)<18))
      const prompt=index>=0?'Enter '+doors[index].name:nearEntry&&Math.abs(driver.speed)<.65?'Park and walk':''
      enter.hidden=!prompt
      if(prompt){
        enter.lastChild!.textContent=prompt+(touchUI()?'':'  ·  E')
        enter.title=prompt+' (E)';enter.setAttribute('aria-label',enter.title)
        if(index>=0)byId('guide').hidden=true
      }
      const tip=walker?'Walk through marked doors':nearEntry?'Stop and choose Walk':'Park, then walk inside'
      if(byId('entryTip').textContent!==tip)byId('entryTip').textContent=tip
      hud.speed(driver.speed,driver.trip,driver.mode==='car')
      plotMap(mini,p,true,trail)
    }
    world.render(dt,now*.001,brake,drag!==null,pedal,turn,strafe,walker,step)
    if(audio.enabled()){
      const inside=mode==='inside',travel=inside?world.stride():walker?step:undefined
      audio.update(driver,pedal,rain,travel,inside,!!(walker&&!inside&&surfaceAt(walker.x,walker.z)==='ground'))
    }
    if(mode==='out')markers(position(),!!walker,entry,trail.line)
    if(mode==='inside'){
      updateZone()
      const {distance,angle}=world.exitGuide()
      byId('exitLabel').hidden=distance<=1.28
      byId('leave').hidden=distance>1.28
      byId('exitArrow').style.transform='rotate('+(angle)+'rad)'
      byId('exitDist').textContent='Exit · '+Math.ceil(distance)+' m'
    }
    if(!byId('loading').hidden)byId('loading').hidden=true
  }
  requestAnimationFrame(loop)
}
void run().catch(error=>{console.error(error);fail('Campus loading failed. Reload the page to try again.')})
