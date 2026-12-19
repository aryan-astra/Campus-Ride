import { Vector3, type Camera } from 'three'
import { doorway, elevation, entrances, near, type Pose } from './foot.ts'
import type { Point } from './data.ts'
import { walkingLeg } from './route.ts'

// Render in screen pixels after the 3D camera has moved. Project each door
// independently, including the two different destinations on the TP landing.
export function entranceMarkers(canvas:HTMLCanvasElement,camera:Camera){
  const c=canvas.getContext('2d')!
  const pos=new Vector3(),gold='#ffca36',mint='#9cffd7',navy='#0b1825'
  let painted=false
  function draw(p:Pose,walking:boolean,selected:number,points:Point[]){
    const w=innerWidth,h=innerHeight
    const dpr=Math.min(2,devicePixelRatio)
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
      c.setTransform(dpr,0,0,dpr,0,0)
    }
    if(painted)c.clearRect(0,0,w,h)
    painted=false
    const small=w<=720||h<=520
    const project=(x:number,y:number,z:number)=>{
      pos.set(x,y,z).project(camera)
      if(pos.z<0||pos.z>=1||Math.abs(pos.x)>1.03||Math.abs(pos.y)>1)return false
      pos.x=(1+pos.x)*w*.5;pos.y=(1-pos.y)*h*.5
      return true
    }
    // Angled chevrons follow turns at street level. Suppress points under
    // the vehicle and inside the HUD so the rider remains visible.
    c.lineJoin='round';c.lineCap='round'
    if(selected>=0){
      let prevX=Infinity,prevY=Infinity
      for(let i=1;i<Math.min(points.length-1,walking?10:20);i++){
        const [x,z]=points[i],distance=Math.hypot(x-p.x,z-p.z)
        if(distance<(walking?1.55:4.7)||distance>(walking?17:36))continue
        if(!project(x,.13+elevation({x,z,yaw:0}),z))continue
        const cx=pos.x,cy=pos.y
        if(cy<h*.3||cy>h*.76||Math.hypot(cx-prevX,cy-prevY)<12)continue
        if(!walking&&Math.abs(cx-w/2)<h*.19&&cy>h*.47)continue
        const [tx,tz]=points[i+1]
        if(!project(tx,.13+elevation({x:tx,z:tz,yaw:0}),tz))continue
        const angle=Math.atan2(pos.x-cx,cy-pos.y)
        const size=Math.max(5,Math.min(14,(walking?56:133)/distance))
        c.save();c.translate(cx,cy);c.rotate(angle);c.beginPath()
        c.moveTo(-size,size*.33);c.lineTo(0,-size*.42);c.lineTo(size,size*.33)
        c.strokeStyle=navy;c.lineWidth=5;c.stroke()
        c.strokeStyle=walking||walkingLeg(x,z)?mint:gold;c.lineWidth=3;c.stroke();c.restore()
        prevX=cx;prevY=cy;painted=true;painted=true
      }
    }
    const occupied:{x:number,y:number,w:number}[]=[]
    const entries=entrances.map((door,i)=>({door,i,distance:near(p,door)}))
      .filter(({i,distance,door})=>distance<(i===selected?114:54)&&distance>2.4&&doorway(p,door).front>-.5)
      .sort((a,b)=>a.i===selected?-1:b.i===selected?1:a.distance-b.distance)
    c.font='900 '+(small?11:13)+'px "Mulish Variable",sans-serif'
    c.textBaseline='middle';c.textAlign='center'
    for(const {door,i,distance} of entries){
      if(!project(door.x,1.58+elevation(door),door.z))continue
      const x=pos.x,y=pos.y
      const label=door.name+' · '+Math.ceil(distance)+' m'
      const width=Math.ceil(c.measureText(label).width)+22
      const cx=Math.min(w-width/2-6,Math.max(x,width/2+6))
      const upper=small?116:w<=1110?157:121
      // Short wide displays can project a raised doorway under the route
      // panel. In that case point upward from below the projected threshold.
      const above=y-(small?35:44)>=upper
      const sign=above?1:-1
      let cy=above?y-(small?35:44):Math.max(upper,y+37)
      if(occupied.some(a=>Math.abs(a.x-cx)<(width+a.w)/2+6&&Math.abs(cy-a.y)<34))cy+=cy<upper+36?35:-35
      if(cy<upper||cy>h*.68||x<6||x>w-6||y<upper-58)continue
      if(cx-width/2<(small?170:205)&&cy<(small?126:172))continue
      if(occupied.some(a=>Math.abs(a.x-cx)<(width+a.w)/2+4&&Math.abs(cy-a.y)<32))continue
      const color=i===selected||selected<0?gold:mint
      const tip=above?y:Math.max(y,upper-18)
      c.beginPath();c.moveTo(x,tip-8*sign);c.lineTo(cx,cy)
      c.lineWidth=4;c.strokeStyle=navy;c.stroke()
      c.lineWidth=2;c.strokeStyle=color;c.stroke()
      c.beginPath();c.moveTo(x-8,tip-9*sign);c.lineTo(x+8,tip-9*sign);c.lineTo(x,tip+2*sign);c.closePath()
      c.strokeStyle=navy;c.lineWidth=3;c.stroke();c.fillStyle=color;c.fill()
      c.beginPath();c.roundRect(cx-width/2,cy-14,width,28,11)
      c.fillStyle=navy;c.fill();c.strokeStyle=color;c.lineWidth=1.5;c.stroke()
      c.fillStyle=color;c.fillText(label,cx,cy+.5)
      occupied.push({x:cx,y:cy,w:width})
      painted=true
    }
  }
  return draw
}
