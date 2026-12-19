import * as T from 'three'

function canvas(w:number,h:number){
  const surface=document.createElement('canvas')
  surface.width=w;surface.height=h
  const c=surface.getContext('2d')!
  const map=new T.CanvasTexture(surface)
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=4
  return {c,map}
}

// A single repeating weave shared by the pack, jersey and trouser panels.
// The animated limbs carry the same UVs throughout a pedal stroke.
let weave:T.CanvasTexture|undefined
export function textile(mesh:T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>){
  if(!weave){
    const {c,map}=canvas(256,256)
    let seed=371
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
    const data=c.createImageData(256,256)
    for(let y=0;y<256;y++)for(let x=0;x<256;x++){
      const i=4*(y*256+x)
      const warp=Math.cos((x+y)*Math.PI*.5)*11+Math.cos(y*Math.PI*.5)*9
      const slub=3*Math.cos(Math.PI*(x-y)*.125)
      const value=239+warp+slub+30*(random()-.5)
      data.data.set([value,value,value,255],i)
    }
    c.putImageData(data,0,0)
    weave=map
  }
  mesh.material.map=weave
  const pos=mesh.geometry.getAttribute('position')
  if(!mesh.geometry.hasAttribute('uv')){
    const uv=new T.BufferAttribute(new Float32Array(pos.count*2),2)
    for(let i=0;i<pos.count;i++)uv.setXY(i,(pos.getX(i)+.72*pos.getZ(i))*5.8,(pos.getY(i)-.44*pos.getZ(i))*5.8)
    mesh.geometry.setAttribute('uv',uv)
  }
}

// A continuous profile for race rim, tan sidewall, shoulders and round tyre.
// The tread grooves and the printed sidewall rotate with the wheel.
let tyre:T.MeshStandardMaterial|undefined
export function roadTyre(parent:T.Group){
  if(!tyre){
    const {map,c}=canvas(1024,256)
    c.fillStyle='#fff';c.fillRect(0,0,1024,256)
    c.lineWidth=4;c.strokeStyle='#7e848b'
    for(let i=-1;i<=32;i++)for(const s of [-1,1]){
      c.beginPath();c.moveTo(i*32,128+s*11);c.lineTo(i*32+9,128+s*14)
      c.lineTo(i*32+19,128+s*40);c.stroke()
    }
    for(const s of [-1,1]){
      c.save();c.translate(512,128+s*59);c.rotate(s<0?0:Math.PI)
      c.fillStyle='#302e2a';c.font='900 italic 13px Arial';c.textAlign='center'
      c.fillText('700 × 38 C       •       ALL ROAD',0,4)
      c.fillStyle='#4d463c';c.fillRect(-154,-2,50,3);c.fillRect(104,-2,50,3)
      c.restore()
    }
    tyre=new T.MeshStandardMaterial({map,vertexColors:true,roughness:.67,metalness:.09})
  }
  const rubber=0x22252a,rim=0x292f35
  const profile=[
    [0,.284,0,rim],[.009,.286,5,rim],[.013,.296,14,0x454c54],[.014,.307,30,rim],
    [.015,.308,32,0xbcc6cf],[.015,.310,35,0xbcc6cf],[.014,.311,37,0x1b2125],
    [.016,.313,43,0xa27445],[.019,.319,60,0xdba368],[.0195,.326,76,0xbf884a],
    [.020,.328,78,rubber],[.019,.334,84,0x33363a],[.015,.341,96,rubber],
    [.009,.346,111,0x2c3033],[0,.348,128,0x35383b]
  ]
  const rows=[...profile,...profile.slice(0,-1).reverse().map(([x,r,u,c])=>[-x,r,256-u,c])]
  const pos:number[]=[],uv:number[]=[],indices:number[]=[],colors:number[]=[]
  const segments=64,n=segments+1
  for(const [j,[x,r,u,c]] of rows.entries()){
    const col=new T.Color(c)
    for(let i=0;i<=segments;i++){
      const t=i*2*Math.PI/segments
      pos.push(x,r*Math.cos(t),r*Math.sin(t))
      uv.push(i/segments*4,1-u/256)
      colors.push(col.r,col.g,col.b)
      const a=j*n+i
      if(i&&j)indices.push(a-n-1,a-1,a-n,a-n,a-1,a)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices);geo.computeVertexNormals()
  const wheel=new T.Mesh(geo,tyre)
  wheel.castShadow=wheel.receiveShadow=true
  parent.add(wheel)
}

// Handlebar-mounted cycle computer. All screen artwork is drawn locally,
// and the GPU texture is only refreshed when the displayed reading changes.
export function bikeComputer(fork:T.Group) {
  const {c,map}=canvas(256,192)
  const display=new T.Mesh(new T.PlaneGeometry(.082,.0615),new T.MeshBasicMaterial({map}))
  display.position.set(0,1.06,-.525)
  display.rotation.x=-.91
  fork.add(display)
  let last=-1
  return (speed:number,brake:boolean,parked:boolean)=>{
    const value=Math.round(Math.abs(speed)*3.6)
    const key=parked?-2:value+(brake?100:0)
    if(key===last)return
    last=key
    const fill=c.createLinearGradient(0,0,124,192)
    fill.addColorStop(0,'#284455');fill.addColorStop(.55,'#102533');fill.addColorStop(1,'#101e29')
    c.fillStyle=fill;c.fillRect(0,0,256,192)
    if(!parked){
      c.textAlign='center'
      c.font='bold 118px Arial'
      c.fillStyle='#edf9fa';c.fillText(String(value),128,124)
      c.fillStyle=brake?'#ff7752':'#57d9bd'
      c.font='bold 25px Arial';c.fillText(brake?'BRAKE':'km/h',128,157)
      for(let i=0;i<18;i++){
        c.fillStyle=i*2<value+1?(brake?'#ff7752':'#57d9bd'):'#475f6b'
        c.fillRect(12+i*13,12,10,8)
      }
      c.fillStyle='#91b0b7';c.fillRect(91,175,74,3)
    }
    map.needsUpdate=true
  }
}
