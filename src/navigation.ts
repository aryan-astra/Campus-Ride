import { campus, destinations, mainRoads, walkOnly, type Place, type Point } from './data.ts'
import {doorFor, entrances, type Pose as Driver} from './foot.ts'
import { walkingLeg } from './route.ts'

type Context = CanvasRenderingContext2D
type Rect = {left:number,right:number,top:number,bottom:number}
type Marker = {place:Place,x:number,y:number,label?:Rect,text?:string}
type Plot = {width:number,height:number,key:string,markers:Marker[]}
const plots=new WeakMap<HTMLCanvasElement,Plot>()
const gold='#ffca36', ink='#10212a', base='#20383b'
const fonts='"Mulish Variable",Arial,sans-serif'

function path(c:Context,points:Point[],closed=false) {
  c.moveTo(points[0][0],points[0][1])
  for(let i=1;i<points.length;i++)c.lineTo(points[i][0],points[i][1])
  if(closed)c.closePath()
}

const layers=campus.areas.slice().sort((a,b)=>{
  const level=(kind:string)=>kind==='education'?0:kind==='water'?2:1
  return level(a.kind)-level(b.kind)
})

function cartography(c:Context) {
  const colors:Record<string,string>={
    education:'#294745',park:'#326455',water:'#245371',playground:'#54635a',
    pitch:'#537262',residential:'#34444a',parking:'#3a5052',school:'#344a4c',
    commercial:'#3a4a4d'
  }
  for(const a of layers){
    c.beginPath()
    path(c,a.points,true)
    c.fillStyle=colors[a.kind]||base
    c.fill()
    if(a.kind==='water'||a.kind==='park'||a.kind==='pitch'){
      c.strokeStyle=a.kind==='water'?'#38718a':'#42705c'
      c.lineWidth=1.6
      c.stroke()
    }
  }
  c.lineJoin='round'
  c.setLineDash([7,6])
  for(const a of campus.areas)if(a.kind==='education'){
    c.beginPath()
    path(c,a.points,true)
    c.strokeStyle='#537571'
    c.lineWidth=1.36
    c.stroke()
  }
  c.setLineDash([])
  for(const rail of campus.railways){
    c.beginPath()
    path(c,rail.points)
    c.strokeStyle='#728081'
    c.lineWidth=1.4
    c.stroke()
  }
  for(const b of campus.buildings){
    c.beginPath()
    path(c,b.points,true)
    for(const h of b.holes||[])path(c,h,true)
    c.fillStyle=b.levels&&b.levels>8?'#809197':'#62757b'
    c.fill('evenodd')
    c.strokeStyle='#35494f'
    c.lineWidth=1.5
    c.stroke()
  }
  c.lineCap='round'
  for(const casing of [true,false])for(const road of campus.roads){
    const walk=walkOnly.has(road.kind),main=mainRoads.has(road.id)
    if(walk&&casing)continue
    c.beginPath()
    path(c,road.points)
    c.lineWidth=road.width+(casing?3:0)+(main ? .5 : 0)
    c.strokeStyle=casing?'#1d3036':walk?'#7a9491':main?'#fff4db':'#cfd8d0'
    c.stroke()
  }
}

// Only the rotating viewport changes each frame. Cache the geographic drawing.
let atlas:HTMLCanvasElement|undefined
const density=1.35
function miniAtlas(){
  if(!atlas){
    atlas=document.createElement('canvas')
    const [l,t,r,b]=campus.bounds
    atlas.width=Math.ceil((r-l)*density)
    atlas.height=Math.ceil((b-t)*density)
    const c=atlas.getContext('2d')!
    c.scale(density,density)
    c.translate(-l,-t)
    cartography(c)
  }
  return atlas
}

function dot(c:Context,x:number,y:number,r:number,color:string) {
  c.beginPath()
  c.arc(x,y,r,0,Math.PI*2)
  c.fillStyle=color
  c.fill()
}
function arrow(c:Context,x:number,y:number,yaw:number,size:number) {
  c.save()
  c.translate(x,y)
  c.rotate(yaw)
  c.scale(size,size)
  c.lineJoin='round'
  c.beginPath()
  path(c,[[0,-1],[-.76,.75],[0,.46],[.76,.75]],true)
  c.strokeStyle=ink
  c.lineWidth=.4
  c.stroke()
  c.strokeStyle='#fff5ce'
  c.lineWidth=.14
  c.stroke()
  c.fillStyle=gold
  c.fill()
  c.restore()
}
function north(c:Context,x:number,y:number) {
  dot(c,x,y,9.5,ink)
  c.fillStyle='#fff'
  c.textAlign='center'
  c.textBaseline='middle'
  c.font='900 11px '+fonts
  c.fillText('N',x,y+.6)
}

export type Trail={line:Point[],parked?:Driver}
function trace(c:Context,trail:Trail,scale:number){
  const {line,parked}=trail
  if(line.length>1){
    c.lineCap='round';c.lineJoin='round'
    c.beginPath();path(c,line);c.strokeStyle='#493613';c.lineWidth=6/scale;c.stroke()
    c.beginPath();path(c,line);c.strokeStyle=parked?'#b3ffe6':gold;c.lineWidth=3.5/scale;c.stroke()
    c.beginPath()
    for(let i=1;i<line.length;i++){
      if(walkingLeg(...line[i])){c.moveTo(...line[i-1]);c.lineTo(...line[i])}
    }
    c.strokeStyle='#b3ffe6';c.stroke()
    const end=line[line.length-1]
    dot(c,...end,8/scale,ink);dot(c,...end,6/scale,gold)
  }
  if(parked){
    dot(c,parked.x,parked.z,10/scale,ink);dot(c,parked.x,parked.z,8.5/scale,'#65f3cc')
    c.save();c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle'
    c.font='900 '+11/scale+'px '+fonts;c.fillText('P',parked.x,parked.z);c.restore()
  }
}
function compass(c:Context,d:Driver,w:number,h:number,trail:Trail) {
  const r=Math.min(w,h)/2, x=w/2, y=h/2, scale=r/(trail.parked?56:125)
  c.save()
  c.translate(x,y)
  c.rotate(-d.yaw)
  c.scale(scale,scale)
  c.translate(-d.x,-d.z)
  const image=miniAtlas()
  const radius=Math.ceil(Math.hypot(w,h)/2/scale)
  const u=(d.x-radius-campus.bounds[0])*density,v=(d.z-radius-campus.bounds[1])*density
  c.drawImage(image,u,v,2*radius*density,2*radius*density,d.x-radius,d.z-radius,2*radius,2*radius)
  trace(c,trail,scale)
  for(const door of entrances){
    if(Math.hypot(door.x-d.x,door.z-d.z)>r/scale-5)continue
    dot(c,door.x,door.z,4.6/scale,ink)
    dot(c,door.x,door.z,3.1/scale,gold)
  }
  c.restore()
  const shade=c.createRadialGradient(x,y,r*.55,x,y,r)
  shade.addColorStop(0,'rgba(8,21,28,0)')
  shade.addColorStop(1,'rgba(8,21,28,.42)')
  c.fillStyle=shade
  c.fillRect(0,0,w,h)
  north(c,x-Math.sin(d.yaw)*(r-14),y-Math.cos(d.yaw)*(r-14))
  arrow(c,x,y,0,Math.min(12,Math.max(8,r*.143)))
}

function rect(x:number,y:number,w:number,h:number):Rect {
  return {left:x-w/2,right:x+w/2,top:y-h/2,bottom:y+h/2}
}
function overlaps(a:Rect,b:Rect) {
  return a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom
}

function labelFor(p:Place,compact:boolean) {
  const full=p.name
  if(full==='TP Ganesan Auditorium')return compact?'Auditorium':'TP Auditorium'
  if(full==='C. V. Raman Block')return 'C. V. Raman'
  if(!compact)return full
  return full.replace('University Building','UB').replace('Central Library','Library')
    .replace('Java Food Court','Java').replace('Nelson Mandela Hostel','Mandela')
    .replace('Ganesh Temple','Temple').replace('Clock Tower','Clock')
    .replace('SRM Hospital','Hospital').replace(/ Hostel$/,'')
}

function overview(c:Context,d:Driver,w:number,h:number,trail:Trail):Marker[] {
  // Frame all stops, including the rider when roaming outside the campus.
  const l=Math.min(-622,d.x-42),r=Math.max(462,d.x+42)
  const t=Math.min(-337,d.z-42),b=Math.max(337,d.z+42)
  const scale=Math.min((w-15)/(r-l),(h-15)/(b-t))
  const ox=w/2-(r+l)*scale/2,oy=h/2-(b+t)*scale/2
  const px=ox+d.x*scale,py=oy+d.z*scale
  c.save()
  c.translate(ox,oy)
  c.scale(scale,scale)
  cartography(c)
  trace(c,trail,scale)
  c.restore()
  const compact=w<630||h<362
  const font=compact?(w<420?10:11):Math.min(14,Math.max(11,w*.014))
  const rad=compact?4.1:5.3
  const markers=destinations.map((place):Marker=>{
    // Route to the physical entrance, which can face a different street
    // than the nearest vehicle stop (notably the west lobby of UB).
    const point=entrances[doorFor(place)]??place
    return {place,x:ox+point.x*scale,y:oy+point.z*scale}
  })
  const separation=compact?12:15
  // Keep close pairs (Java and the Clock Tower) individually selectable on phones.
  for(let i=0;i<7;i++)for(const a of markers)for(const b of markers){
    if(a===b)continue
    const x=a.x-b.x,y=a.y-b.y,len=Math.hypot(x,y)
    if(len>0&&len<separation){
      const shift=.5*(separation-len)/len
      a.x+=x*shift;a.y+=y*shift
      b.x-=x*shift;b.y-=y*shift
    }
  }
  c.font='800 '+font+'px '+fonts
  c.textAlign='center'
  c.textBaseline='middle'
  c.lineJoin='round'
  const used=[rect(w-20,20,27,27),rect(px,py,23,23),...markers.map(m=>rect(m.x,m.y,2*rad+4,2*rad+4))]
  const directions=[[1,0],[-1,0],[0,-1],[0,1],[1,-1],[-1,-1],[-1,1],[1,1],
    [.55,-1],[-.55,-1],[.55,1],[-.55,1],[1,-.55],[1,.55],[-1,.55],[-1,-.55]]
  for(const m of markers){
    const text=labelFor(m.place,compact)
    const tw=c.measureText(text).width+5,th=font+4
    for(const gap of [rad+3,rad+9,rad+16,rad+25,rad+33]){
      for(const [dx,dy] of directions){
        const box=rect(m.x+dx*(tw/2+gap),m.y+dy*(th/2+gap),tw,th)
        if(box.left<4||box.top<4||box.right>w-4||box.bottom>h-4||used.some(u=>overlaps(u,box)))continue
        used.push(box)
        m.text=text
        m.label=box
        break
      }
      if(m.label)break
    }
  }
  for(const {x,y,label,text,place} of markers){
    if(!label||!text)continue
    const tx=(label.left+label.right)/2,ty=(label.top+label.bottom)/2
    const lx=Math.max(label.left,Math.min(label.right,x))
    const ly=Math.max(label.top,Math.min(label.bottom,y))
    if(Math.hypot(lx-x,ly-y)>rad+5) {
      c.beginPath()
      c.moveTo(x,y);c.lineTo(lx,ly)
      c.strokeStyle='#13282c'
      c.lineWidth=2.6
      c.stroke()
      c.strokeStyle='#c5dcd6'
      c.lineWidth=1.2
      c.stroke()
    }
    c.strokeStyle='#12262c'
    c.lineWidth=3.3
    c.strokeText(text,tx,ty)
    c.fillStyle=doorFor(place)>=0?'#ffe395':'#f9fbf9'
    c.fillText(text,tx,ty)
  }
  for(const m of markers){
    dot(c,m.x,m.y,rad+1.5,ink)
    dot(c,m.x,m.y,rad,doorFor(m.place)>=0?gold:'#f4fffc')
    dot(c,m.x,m.y,rad*.59,doorFor(m.place)>=0?'#734f13':'#158878')
  }
  north(c,w-20,20)
  arrow(c,px,py,d.yaw,compact?8.5:10.5)
  return markers
}

export function plotMap(canvas:HTMLCanvasElement,driver:Driver,mini:boolean,trail:Trail={line:[]}):void {
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  const dpr=Math.min(window.devicePixelRatio||1,2)
  const key=[w,h,dpr,mini,driver.x,driver.z,driver.yaw,trail.line.at(-1),trail.parked?.x].join('/')
  if(plots.get(canvas)?.key===key)return
  if(canvas.width!==Math.round(w*dpr))canvas.width=Math.round(w*dpr)
  if(canvas.height!==Math.round(h*dpr))canvas.height=Math.round(h*dpr)
  const c=canvas.getContext('2d')!
  c.setTransform(dpr,0,0,dpr,0,0)
  c.fillStyle=base
  c.fillRect(0,0,w,h)
  const markers=mini?[]:overview(c,driver,w,h,trail)
  if(mini)compass(c,driver,w,h,trail)
  plots.set(canvas,{key,width:w,height:h,markers})
}

export function hitTest(canvas:HTMLCanvasElement,clientX:number,clientY:number):Place|undefined {
  const plot=plots.get(canvas)
  if(!plot)return
  const bounds=canvas.getBoundingClientRect()
  const x=(clientX-bounds.left)*plot.width/bounds.width
  const y=(clientY-bounds.top)*plot.height/bounds.height
  let nearest:Place|undefined,distance=13
  for(const m of plot.markers) {
    const r=Math.hypot(x-m.x,y-m.y)
    if(r<distance){distance=r;nearest=m.place}
  }
  if(distance<7)return nearest
  for(const m of plot.markers){
    const a=m.label
    if(a&&a.left<=x&&x<=a.right&&a.top<=y&&y<=a.bottom)return m.place
  }
  return nearest
}
