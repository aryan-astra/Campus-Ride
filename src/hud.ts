import {
  createElement, Bike, CarFront, Pause, Map as MapIcon, MapPin, Camera, Volume2, VolumeX, RotateCcw, DoorOpen,
  ChevronUp, ChevronDown, ChevronLeft, ChevronRight, CirclePause, X, Footprints, LocateFixed, Play,
  CornerUpLeft, Rotate3D, Settings2, Maximize, CircleHelp, type IconNode
} from 'lucide'
import {destinations} from './data.ts'

export const byId=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id)! as T
export const icon=(glyph:IconNode)=>createElement(glyph,{'aria-hidden':'true'}).outerHTML
const action=(id:string,glyph:IconNode,description:string,label='')=>`<button id="${id}" type="button" title="${description}" aria-label="${description}">${icon(glyph)}${label}</button>`
const touch=(key:string,glyph:IconNode,label:string)=>`<button type="button" data-key="${key}" aria-label="${label}">${icon(glyph)}</button>`
const brand=`<div id="brand"><svg viewBox="0 0 51 36" aria-hidden="true"><path fill="currentColor" d="M4 3h47l-6 8H14zM13 15h29l-6 8H22zM21 27h12l-6 8z"/></svg><span>CAMPUS <b>RIDE</b></span></div>`

function speedometer(){
  let ticks=''
  for(let i=0;i<=48;i++){
    const major=i%6===0
    ticks+=`<path transform="rotate(${-126+i*5.25} 100 100)" d="M100 15v${major?10:5}" stroke-width="${major?2.5:1.5}" stroke="${major?'#fff':'#99aaa9'}"/>`
  }
  return `<div class="instrument">
    <svg viewBox="0 0 200 200" aria-hidden="true">
      <g fill="none" transform="rotate(144 100 100)">
        <circle cx="100" cy="100" r="93" stroke="#f3f7ff42" stroke-width="5.5" stroke-dasharray="409 800"/>
        <circle id="velocity" cx="100" cy="100" r="93" stroke="#ffca36" stroke-width="6" stroke-dasharray="12 800"/>
      </g>${ticks}
      <path id="needle" fill="#ffca36" d="M95 13h10l-5 14z"/>
    </svg>
    <div id="gear"></div><strong id="speed">00</strong><small>KM/H</small>
    <div class="trip"><span id="trip">0.00</span> km</div></div>`
}
export const interiors=[
  ['Hostel room','Twin room and lobby','118/b'],
  ['Central Library','Reading hall and stacks','154/f'],
  ['Computing lab','Tech Park workstations','013/f'],
  ['Lecture hall','Tiered seating and stage','039/f']
]
export function setupHud(){
  byId('hud').innerHTML=`
    <div class="shade"></div>
    <div id="outdoor">
      <div class="identity">${brand}<div class="campus">SRM KATTANKULATHUR</div></div>
      <div class="toolbar">
        ${action('photos',Rotate3D,'Explore 360° photos (P)','360°')}
        ${action('sound',VolumeX,'Sound (F)')}
        ${action('camera',Camera,'Change camera (C)')}
        ${action('pause',Pause,'Pause and settings (Esc)')}
      </div>
      <div class="gps">
        <button id="map" title="Campus map and destinations (M)" aria-label="Campus map and destinations (M)">
          <canvas id="mini"></canvas><span class="mapGlyph">${icon(MapIcon)}</span>
        </button>
        <button id="location" aria-label="Show destinations">${icon(MapPin)}<span id="place">Arch Gate</span></button>
      </div>
      ${speedometer()}
      <div class="driving">
        <div id="switch">${action('bike',Bike,'Ride bicycle (V)','Bicycle')}${action('car',CarFront,'Drive car (V)','Car')}</div>
        <div id="keys"><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> Ride</span><span><kbd>Space</kbd> Brake</span><span><kbd>M</kbd> Map</span></div>
      </div>
      ${action('enter',DoorOpen,'Walk inside hostel (E)','Enter hostel')}
    </div>
    <div id="walk" hidden>
      ${action('leave',CornerUpLeft,'Back to ride (Esc)','Back to ride')}
      <div class="walklabel"><strong id="roomName">Hostel room</strong><span id="roomType">Illustrative interior</span></div>
      <div class="walkhint">W S to walk · A D to turn · Drag to look around</div>
    </div>
    <div id="pedals">
      <div>${touch('KeyA',ChevronLeft,'Steer left')}${touch('KeyD',ChevronRight,'Steer right')}</div>
      <div>${touch('Space',CirclePause,'Brake')}${touch('KeyS',ChevronDown,'Reverse')}${touch('KeyW',ChevronUp,'Accelerate')}</div>
    </div>
    <output id="toast" hidden></output>
    <dialog id="settings">
      <header><h1>${icon(Settings2)} Ride paused</h1>${action('dismiss',X,'Close settings')}</header>
      <label id="quality">Graphics quality</label>
      <div id="levels" role="group" aria-labelledby="quality">${['Auto','Low','Medium','High','Ultra'].map((label,i)=>`<button data-level="${i-1}">${label}</button>`).join('')}</div>
      <div id="performance"></div>
      <div class="options">
        ${action('reset',RotateCcw,'Reset at nearest stop (R)','Reset position')}
        ${action('fullscreen',Maximize,'Toggle full screen','Full screen')}
        ${action('browse',MapIcon,'Map and destinations','Campus map')}
        ${action('showRoom',Footprints,'Explore interiors','Walk inside')}
      </div>
      <h2>${icon(CircleHelp)} Controls</h2>
      <div class="bindings">
        <span>Ride or reverse <b>W S / ↑ ↓</b></span><span>Steer <b>A D / ← →</b></span>
        <span>Brake <b>Space</b></span><span>Change vehicle <b>V</b></span>
        <span>Camera <b>C</b></span><span>Look around <b>Drag</b></span>
        <span>Bell or horn <b>H</b></span><span>Sound <b>F</b></span>
        <span>Campus map <b>M</b></span><span>360° photos <b>P</b></span>
      </div>
      <p class="notes">This model uses approximate dimensions. Explore the university's photos in the 360° viewer.</p>
      ${action('resume',Play,'Resume ride','Resume ride')}
    </dialog>
    <dialog id="atlas">
      <header><h1>${icon(MapIcon)} Campus map</h1>${action('closemap',X,'Close map')}</header>
      <div class="mapbody"><div class="mapleft">
        <canvas id="large" aria-label="Select a destination on the campus map"></canvas>
        <div class="mapextras">${action('hostel',Footprints,'Explore interiors','Walk inside')}${action('gallery',Rotate3D,'View campus photos','360° photos')}</div>
      </div>
      <section class="places"><h2>${icon(LocateFixed)} Travel to</h2>
        <div id="stops">${destinations.map((p,i)=>`<div><button data-go="${i}">${p.name}</button><button data-scene="${i}" aria-label="${p.name} panorama" title="${p.name} panorama">360°</button></div>`).join('')}</div>
      </section></div>
    </dialog>
    <dialog id="interiors">
      <header><h1>${icon(Footprints)} Walk inside</h1>${action('closeRooms',X,'Close interiors')}</header>
      <div id="roomOptions">${interiors.map(([name,detail],i)=>`<button data-room="${i}"><strong>${name}</strong><span>${detail}</span></button>`).join('')}</div>
      <p class="notes">Explore four furnished 3D interiors. The photos show the university’s original tour. The modeled rooms use estimated layouts, including an illustrative twin bedroom.</p>
      ${action('goMap',MapIcon,'Return to the map','Campus map')}
    </dialog>
    <a id="attribution"  target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>`
  byId('enter').hidden=true
  const gear=byId('gear')
  let last=-1,lastCar=false
  function speed(velocity:number,trip:number,car:boolean){
    const n=Math.round(velocity*3.6)
    if(n!==last||lastCar!==car){
      last=n;lastCar=car
      const f=Math.min(1,Math.abs(n)/(car?60:32))
      byId('speed').textContent=String(Math.abs(n)).padStart(2,'0')
      byId('velocity').setAttribute('stroke-dasharray',(13+f*396)+' 800')
      byId('needle').setAttribute('transform','rotate('+(-119+245*f)+' 100 100)')
      gear.innerHTML=n<0?'R':icon(car?CarFront:Bike)
    }
    const km=(trip/1000).toFixed(2)
    if(byId('trip').textContent!==km)byId('trip').textContent=km
  }
  let timer=0
  function toast(message:string){
    const el=byId('toast');el.hidden=false;el.textContent=message
    clearTimeout(timer);timer=window.setTimeout(()=>el.hidden=true,1750)
  }
  function mute(muted:boolean){
    byId('sound').innerHTML=icon(muted?VolumeX:Volume2)
    byId('sound').setAttribute('aria-pressed',String(!muted))
  }
  return {toast,speed,mute}
}
