import './game.css'
import * as T from 'three'
import { createWorld } from './world.ts'
import { createTour } from './tour.ts'
import { canDrive, clamp, integrate, start, travel, type Mode } from './motion.ts'
import { closestPlace, destinations, type Place } from './data.ts'
import { plotMap, hitTest } from './navigation.ts'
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
  const tour=createTour(byId('tour'),renderer,leavePhotos)
  const names=['Low','Medium','High','Ultra']
  let mode:'ride'|'walk'|'tour'='ride',nearRoom=-1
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
    if(atlas.open)plotMap(large,driver,false)
    if(mode==='ride')plotMap(mini,driver,true)
    ignore=5;dirty=true
  }
  function meter(dt:number){
    if(ignore>0){ignore--;return}
    elapsed+=dt;frames++
    if(elapsed<1.7)return
    fps=Math.round(frames/elapsed);elapsed=0;frames=0
    if(quality!==-1)return
    slow=fps<33?slow+1:0;fast=fps>53?fast+1:0
    if(slow>=2){
      if(adaptive>0)adaptive--
      else if(resolution>.72)resolution-=.12
      else return
    }else if(fast>=4){
      if(resolution<.99)resolution=Math.min(1,resolution+.12)
      else if(adaptive<2)adaptive++
      else return
    }else return
    slow=fast=0;resize()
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
    audio.update(false,0,true);dirty=true
  }
  function closeMenus(){
    settings.close();atlas.close();rooms.close();clear();ignore=4
  }
  function openMenu(menu:HTMLDialogElement){
    closeMenus();menu.showModal()
    if(menu===atlas)plotMap(large,driver,false)
    else if(menu===rooms){
      for(const b of document.querySelectorAll<HTMLElement>('[data-room]')){
        b.style.backgroundImage='linear-gradient(transparent 3%,#09121e50 40%,#09121ef7 95%),url("./tour/cubes/'+interiors[Number(b.dataset.room)][2]+'.jpg")'
      }
    }else showQuality()
  }
  function jump(place:Place){
    closeMenus();travel(driver,place);world.reset()
    hud.toast(place.name)
  }
  function photo(n=lastStop.pano){
    closeMenus();mode='tour'
    byId('hud').hidden=true;byId('tour').hidden=false
    tour.open(n)
  }
  function leavePhotos(){
    tour.close();byId('tour').hidden=true;byId('hud').hidden=false
    mode='ride';clear();resize()
  }
  function room(index:number){
    const on=index>=0
    closeMenus();mode=on?'walk':'ride'
    if(on){
      byId('roomName').textContent=interiors[index][0]
      byId('roomType').textContent=index?'Modeled interior':'Illustrative interior'
    }
    byId('hud').classList.toggle('inside',on)
    byId('walk').hidden=!on;byId('outdoor').hidden=on;byId('toast').hidden=true
    world.setRoom(index);resize()
  }
  function choose(vehicle:Mode){
    if(!canDrive(driver.x,driver.z,driver.yaw,vehicle)){
      travel(driver,lastStop);hud.toast('Moved to '+lastStop.name+' for clearance')
    }
    if(driver.mode!==vehicle){driver.mode=vehicle;driver.speed=driver.steer=0;world.reset()}
    for(const b of ['bike','car'])byId(b).setAttribute('aria-pressed',String(b===vehicle))
    dirty=true
  }
  function click(id:string,fn:()=>void){byId(id).onclick=()=>{fn();byId(id).blur()}}
  click('bike',()=>choose('bike'));click('car',()=>choose('car'))
  click('camera',()=>{hud.toast(world.cycle());dirty=true})
  click('sound',()=>{const on=audio.toggle();hud.mute(!on);hud.toast(on?'Sound on':'Sound off');dirty=true})
  click('reset',()=>jump(lastStop))
  click('pause',()=>openMenu(settings))
  for(const name of ['map','location','browse','goMap'])click(name,()=>openMenu(atlas))
  for(const name of ['dismiss','resume','closemap','closeRooms'])click(name,closeMenus)
  for(const name of ['photos','gallery'])click(name,()=>photo())
  for(const name of ['hostel','showRoom'])click(name,()=>openMenu(rooms))
  for(const b of document.querySelectorAll<HTMLElement>('[data-room]'))b.onclick=()=>room(Number(b.dataset.room))
  function enter(){if(nearRoom===2)openMenu(rooms);else if(nearRoom!==-1)room(nearRoom)}
  click('enter',enter)
  click('leave',()=>room(-1))
  click('fullscreen',()=>{
    const req=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
    void req.catch(()=>{byId('fullscreen').textContent='Unavailable'})
  })
  if(!document.fullscreenEnabled)byId('fullscreen').hidden=true
  for(const menu of [settings,atlas,rooms]){
    menu.oncancel=e=>{e.preventDefault();closeMenus()}
    menu.onclick=e=>{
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
    if(b.dataset.go!==undefined)jump(destinations[+b.dataset.go])
    else if(b.dataset.scene!==undefined)photo(destinations[+b.dataset.scene].pano)
  }
  large.onclick=e=>{
    const dest=hitTest(large,e.clientX,e.clientY)
    if(dest)jump(dest)
  }
  const hotkeys:Record<string,()=>void>={
    KeyV:()=>choose(driver.mode==='bike'?'car':'bike'),KeyM:()=>openMenu(atlas),KeyP:()=>photo(),
    KeyC:()=>byId('camera').click(),KeyR:()=>jump(lastStop),KeyF:()=>byId('sound').click(),
    KeyE:()=>{if(!byId('enter').hidden)enter()},
    KeyH:()=>{audio.signal(driver.mode==='car');hud.mute(!audio.enabled());dirty=true}
  }
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return
    if(settings.open||atlas.open||rooms.open){
      if(atlas.open&&e.code==='KeyM'){e.preventDefault();closeMenus()}
      return
    }
    if(e.code==='Escape'&&!e.repeat){
      e.preventDefault()
      if(mode==='tour')leavePhotos()
      else if(mode==='walk')room(-1)
      else openMenu(settings)
      return
    }
    if(mode==='tour'||(e.code==='Space'&&e.target instanceof HTMLButtonElement))return
    if(mode==='ride'&&Object.hasOwn(hotkeys,e.code)){
      e.preventDefault();if(!e.repeat)hotkeys[e.code]();return
    }
    if(/^(Key[WASD]|Arrow(Up|Down|Right|Left)|Space)$/.test(e.code)){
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
    world.rotate(e.clientX-lastX,e.clientY-lastY)
    lastX=e.clientX;lastY=e.clientY;dirty=true
  }
  canvas.onlostpointercapture=e=>{if(drag===e.pointerId)drag=null}
  canvas.ondblclick=()=>{if(mode==='ride'){world.reset();dirty=true}}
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
    const moving=!!(pedal||turn||brake||driver.speed||Math.abs(driver.steer)>.005||drag!==null)
    if(moving)settle=now+670
    if(!dirty&&!moving&&now>settle){
      if(software)return
      if(mode==='ride'&&(Math.abs(driver.x+290)>90||now-previousRender<80))return
      if(mode==='walk'&&now-previousRender<32)return
    }
    if(moving&&raw>0)meter(raw)
    previousRender=now;dirty=false
    if(mode==='ride'){
      const n=Math.ceil(dt*90)
      for(let i=0;i<n;i++)if(!integrate(driver,dt/n,pedal,turn,brake))break
      const {best,dist}=closestPlace(driver.x,driver.z)
      if(lastStop!==best){
        lastStop=best;byId('place').textContent=best.name
      }
      const available=dist<37&&Math.abs(driver.speed)<1
      const index=!available?-1:/Hostel/.test(best.name)?0:best.name==='Central Library'?1:best.name==='Tech Park'?2:-1
      if(nearRoom!==index){
        nearRoom=index;byId('enter').hidden=index<0
        if(index>=0)byId('enter').lastChild!.textContent=['Enter hostel','Enter library','Walk inside'][index]
      }
      hud.speed(driver.speed,driver.trip,driver.mode==='car')
      plotMap(mini,driver,true)
    }
    audio.update(driver.mode==='car',driver.speed,mode!=='ride')
    world.render(dt,now*.001,brake,drag!==null,pedal,turn)
    if(!byId('loading').hidden)byId('loading').hidden=true
  }
  requestAnimationFrame(loop)
}
void run().catch(error=>{console.error(error);fail('Campus loading failed. Reload the page to try again.')})
