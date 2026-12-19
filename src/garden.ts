import * as T from 'three'
import { randomSequence } from './data.ts'
import { hedgeTexture } from './flora/atlas.ts'
import { Parts, paint } from './geometry.ts'
import { fanPalms, limestone } from './planting.ts'

// The School of Architecture walk has interlocked hexagonal blocks,
// with a band of weathered red pavers running through the pale grey field.
export function gardenWalk() {
  const rand=randomSequence(63742)
  return paint(512,512,c=>{
    c.fillStyle='#766f65'
    c.fillRect(0,0,512,512)
    const dx=512/18,dy=512/20,r=dx*.55
    for(let j=-1;j<=20;j++)for(let i=-1;i<=18;i++){
      const x=(i+(j&1)*.5)*dx, y=j*dy
      const v=145+rand()*47
      const red=Math.abs(i-7-Math.round(1.8*Math.cos(j*Math.PI/10)))<2
      c.fillStyle=red?'rgb('+v+','+(v-62)+','+(v-74)+')':
        'rgb('+(v+2)+','+v+','+(v-7)+')'
      c.beginPath()
      c.moveTo(x,y-r)
      c.lineTo(x+dx*.48,y-dy*.345)
      c.lineTo(x+dx*.48,y+dy*.345)
      c.lineTo(x,y+r)
      c.lineTo(x-dx*.48,y+dy*.345)
      c.lineTo(x-dx*.48,y-dy*.345)
      c.fill()
      c.strokeStyle='#4c433b44'
      c.stroke()
    }
    for(let i=0;i<20000;i++){
      c.fillStyle=i%2?'#20140724':'#fffae924'
      c.fillRect(rand()*512,rand()*512,1+rand(),1+rand())
    }
  })
}

// Mottling on two scales. Only the fine texture repeats, so successive
// patches of straw, shade and freshly cut grass vary across the whole lawn.
function lawn(p: Parts, rand: () => number) {
  const map=paint(512,512,c=>{
    const pixels=c.createImageData(512,512)
    for(let i=0;i<pixels.data.length;i+=4){
      const x=(i>>2)%512, y=i>>11
      const v=(rand()+rand()-1)*51+7*Math.sin(x*.0491+Math.sin(y*.06136))+4*Math.sin(y*.0368)
      pixels.data.set([99+v,122+v,61+v*.83,255],i)
    }
    c.putImageData(pixels,0,0)
    const blades=randomSequence(518)
    for(const tint of ['#35472182','#9da95e75','#d9bb765a']){
      c.strokeStyle=tint
      c.lineWidth=.76
      c.beginPath()
      for(let i=0;i<4800;i++){
        const x=blades()*512,y=blades()*512
        c.moveTo(x,y)
        c.lineTo(x+blades()*4-2,y+1+blades()*3)
      }
      c.stroke()
    }
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  const sheet=new T.PlaneGeometry(49,131,46,122).rotateX(-Math.PI/2)
  sheet.rotateY(-.01).translate(130,-.013,-81.5)
  const {position,uv}=sheet.attributes
  const colors=[]
  const shade=[
    ...fanPalms.map(([x,z,s])=>[x,z,s*2.4,s*1.96,.89]),
    ...limestone.map(([x,z])=>[x+.9,z+1,2.1,2.25,.62]),
    [132,-80,5.2,4,.88],
    [138.5,-128.5,2.6,2.5,.56],
  ]
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),z=position.getZ(i)
    const patch=Math.sin(.49*x+Math.cos(z*.57))*Math.sin(.37*z+.07*x)
    const hay=Math.max(0,patch)*.49
    const mow=Math.sin(.29*x+.93*z)
    const border=Math.min(x-106+(z+81)*.01,154-x,-z-16,z+147)
    let light=(1+patch*.11+.048*mow+.07*Math.sin(z*.81-x*.66))*
      T.MathUtils.clamp(.5+border*.22,.38,1)
    // Filtered shade under the line of trees beside the Vendhar walk.
    const distance=((x-141)*.22)**2+((z+24-Math.round((z+24)/9.4)*9.4)*.18)**2
    light*=1-.64*Math.max(0,1-distance)
    for(const [cx,cz,rx,rz,opacity] of shade){
      const d=((x-cx)/rx)**2+((z-cz)/rz)**2
      if(d<1)light*=1-opacity*(1-d)**1.4
    }
    colors.push(light*(1+hay),light,light*(1-hay*.23))
    uv.setXY(i,x/6,z/6)
  }
  sheet.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const surface=new T.Mesh(sheet,new T.MeshLambertMaterial({map,vertexColors:true}))
  surface.receiveShadow=true
  p.root.add(surface)
}

// A clipped core with a broken outline of small sprays. Vary the profile,
// canopy depth and colour per plant, including the low burgundy borders.
function topiary(p: Parts) {
  const rand=randomSequence(357321)
  const g=new T.SphereGeometry(1,8,5)
  const {position,uv}=g.attributes
  const colors=[]
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
    const scale=1+.071*Math.sin(x*31+z*17+y*9)
    position.setXYZ(i,x*scale,y*scale*(1.15-.15*y*y),z*scale)
    uv.setXY(i,uv.getX(i)*3,uv.getY(i)*1.7)
    const light=(.55+.46*y)*(.88+.31*rand())
    colors.push(light,light,light)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const positions=[],normals=[],tints=[],coords=[]
  for(let i=0;i<34;i++){
    const a=i*2.4,y=rand()*1.54-.54,r=Math.sqrt(1-y*y)
    const normal=new T.Vector3(r*Math.cos(a),y,r*Math.sin(a))
    const base=normal.clone().multiplyScalar(.93)
    const tip=normal.clone().multiplyScalar(1.09+rand()*.136)
    tip.y+=.056
    const cross=new T.Vector3(-Math.sin(a),0,Math.cos(a)).multiplyScalar(.097)
    for(const pt of [base.clone().sub(cross),tip,base.add(cross)]){
      const light=(pt===tip?1.21:.73)*(.83+.45*y)
      positions.push(pt.x,pt.y,pt.z)
      normals.push(normal.x,normal.y,normal.z)
      tints.push(light,light,light)
      coords.push(pt.x*.47,pt.z*.47)
    }
  }
  const leaves=new T.BufferGeometry()
  leaves.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  leaves.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  leaves.setAttribute('color',new T.Float32BufferAttribute(tints,3))
  leaves.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
  const map=hedgeTexture()
  const shrubs=[g,leaves].map((geo,i)=>{
    const material=new T.MeshLambertMaterial({map,vertexColors:true,side:i?T.DoubleSide:T.FrontSide})
    const m=new T.InstancedMesh(geo,material,512)
    m.name=i?'Topiary shoots':'Topiary'
    m.count=0
    m.receiveShadow=true
    m.castShadow=!i
    p.root.add(m)
    return m
  })
  const tintsByType={
    wine:new T.Color(.47,.074,1.34),
    yellow:new T.Color(1.83,1.51,.78),
    green:new T.Color(.39,.67,.81),
  }
  return (type:keyof typeof tintsByType,x:number,y:number,z:number,w:number,h:number,d:number)=>{
    const tint=tintsByType[type].clone().multiplyScalar(.82+rand()*.41)
    const mat=new T.Matrix4().makeRotationY((rand()-.5)*.74)
    mat.scale(new T.Vector3(w,h,d)).setPosition(x,y,z)
    for(const m of shrubs){
      m.setColorAt(m.count,tint)
      m.setMatrixAt(m.count++,mat)
    }
  }
}

// Same heading as the paver strip and its low coping.
export const wallX=(z:number)=>105.73-.01*(z+81)

export function garden(p: Parts,rand: () => number) {
  lawn(p,rand)
  const bush=topiary(p), jitter=randomSequence(781)
  // Architecture promenade, tour 263/l. Break the planting at the
  // gateposts, the freestanding letters and the ends of the promenade.
  for(const [a,b] of [[-144,-83],[-73,-70],[-63,-42],[-33,-18]]){
    for(let z=a;z<b;z+=.58){
      const x=wallX(z)+.66+(jitter()-.5)*.16
      bush('wine',x,.26,z,.39,.24+jitter()*.15,.5)
    }
    for(let z=a+1;z<b;z+=4.8){
      const x=wallX(z)+1.62
      bush('green',x,.51,z,.78,.59+jitter()*.42,.81)
      bush('yellow',x-.04,.32,z+1,.57,.43,.53)
    }
  }
  // Follow the outer edge of the museum walk. The break keeps the
  // balustrade and the three doors under the portico clear.
  for(let z=-138;z< -21;z+=1.16){
    if(Math.abs(z+80)<9.2)continue
    const x=146+(z+139)*1.02/118
    bush('green',x-3.91,.39,z,.57,.44+jitter()*.38,.86)
  }

  // The low turquoise and white planter across the apron (006/f, 006/r).
  // Preserve the open approach on axis with the flight and both side walks.
  const rosette=new T.SphereGeometry(1,7,4)
  for(const [a,b] of [[107,130],[149.5,153.5]]){
    const x=(a+b)/2, z=-146.45
    p.box('#397f88',x,.265,z,b-a,.58,1.22)
    p.box('#dfddcc',x,.09,z,b-a+.055,.081,1.28)
    p.box('#5e9da9',x,.54,z,b-a+.08,.088,1.3)
    p.box('#493d30',x,.59,z,b-a-.13,.024,1.09)
    const n=Math.round((b-a)/1.86), w=(b-a)/n
    for(let i=0;i<n;i++){
      const u=a+(i+.5)*w
      for(const s of [-1,1]){
        for(let j=-2;j<=2;j++){
          p.box('#ebe8dd',u+j*w/5,.363+.025*j*j,z+s*.62,w*.208,.078,.055,0,j*.13)
        }
        p.add(rosette,'#f5f1e2',u-w*.5,.361,z+s*.62,.092,.092,.048)
        p.add(rosette,'#b2ac9a',u-w*.5,.361,z+s*.663,.039,.039,.017)
      }
      bush('yellow',u,1.06,z+.21,.46,.34,.39)
      for(const s of [-1,1])bush('wine',u+s*w/4,.807,z-.16,.63,.3+jitter()*.14,.45)
    }
  }
}
