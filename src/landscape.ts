import * as T from 'three'
import { randomSequence, techPosition, techApproach as tp } from './data.ts'
import { Parts, paint } from './geometry.ts'
import { blockedForPlanting as blocked, roadClearance } from './motion.ts'
import { beds, fanPalms, limestone } from './planting.ts'
import { garden, gardenWalk, wallX } from './garden.ts'

const cream = '#efe9da', steel = '#505659', cap = '#b3afa4'

// The two photo spots have different finishes. Give each glyph a solid
// return and a bevel so the lettering also reads from a passing vehicle.
function lettering(p: Parts, x: number, z: number, yaw: number, stairs: boolean) {
  const h = stairs ? 1.75 : 1.64
  const ink = stairs ? '#163e70' : '#f4f4ef'
  const ox = Math.cos(yaw), oz = -Math.sin(yaw)
  const glyph = (u: number, s: T.Shape) => {
    const geo = new T.ExtrudeGeometry(s, { depth: 0.11, bevelSegments: 1, bevelSize: .01, bevelThickness: .013, curveSegments: 10 })
    p.add(geo, ink, x + u * ox, .3, z + u * oz, h, h, h, yaw)
  }
  const start = -h * .98
  const s = new T.Shape()
  s.moveTo(.72,.78).bezierCurveTo(.69,1.13,.04,1.12,.04,.73)
  s.bezierCurveTo(.04,.43,.62,.48,.62,.24).bezierCurveTo(.62,.06,.19,.04,.15,.27)
  s.lineTo(.01,.27).bezierCurveTo(.035,-.13,.77,-.11,.77,.25)
  s.bezierCurveTo(.77,.59,.19,.55,.19,.76).bezierCurveTo(.19,.92,.54,.93,.57,.78)
  glyph(start, s)
  const r = new T.Shape()
  r.moveTo(0,0).lineTo(0,1).lineTo(.43,1).bezierCurveTo(.82,1,.85,.5,.51,.42)
  r.lineTo(.82,0).lineTo(.62,0).lineTo(.34,.4).lineTo(.16,.4).lineTo(.16,0)
  const hole = new T.Path()
  hole.moveTo(.16,.54).lineTo(.44,.54).bezierCurveTo(.63,.54,.63,.86,.42,.86).lineTo(.16,.86)
  r.holes.push(hole)
  glyph(start + h * .9,r)
  const m = new T.Shape()
  m.moveTo(0,0).lineTo(0,1).lineTo(.19,1).lineTo(.52,.26).lineTo(.85,1).lineTo(1.04,1)
  m.lineTo(1.04,0).lineTo(.88,0).lineTo(.88,.71).lineTo(.57,0).lineTo(.47,0).lineTo(.16,.71).lineTo(.16,0)
  glyph(start + h * 1.84,m)
  for (const sign of [-1,1]) {
    const u = start - .53*h
    p.box(stairs ? cream : ink, x + u*ox, .3 + (.5 + .17*sign)*h, z + u*oz, .83*h, .13*h, .2, yaw)
    p.box(stairs ? cream : ink, x + (u+.17*h*sign)*ox, .3 + .5*h, z + (u+.17*h*sign)*oz, .13*h, h, .21, yaw, -.07)
  }
  p.box('#9b958c', x, .1, z, 4.25*h, .36, .74, yaw)
  p.box('#ccc7bb', x, .26, z, 4.29*h, .085, .79, yaw)
}

function paving() {
  const rand = randomSequence(777)
  return paint(512,512,c => {
    c.fillStyle = '#766f63'
    c.fillRect(0,0,512,512)
    for (let j = -1; j <= 32; j++) for (let i = -1; i <= 16; i++) {
      const x = 32*i + (j%2)*16, y = 16*j
      const t = 162 + rand()*34
      const red = Math.abs(x-240)/32 + Math.abs(y-248)/24 < 3
      c.fillStyle = red ? 'rgb('+t+',96,80)' : 'rgb('+t+','+t+','+(t-5)+')'
      c.fillRect(x+.6,y+.6,30.9,14.9)
      c.fillStyle = 'rgba(255,255,255,.27)'
      c.fillRect(x+1,y+1,30,1)
    }
  })
}

// Pleated, silver-blue fan palms at the park entrance. Each fan has a
// shortened central web with long pointed splits at the outer edge.
function fans(p: Parts) {
  const rand = randomSequence(228)
  const xyz: number[] = [], colors: number[] = []
  const v = (a:number,b:number,c:number) => new T.Vector3(a,b,c)
  const tri = (a:T.Vector3,b:T.Vector3,c:T.Vector3,tint:T.Color) => {
    for (const pt of [a,b,c]) {
      xyz.push(pt.x,pt.y,pt.z)
      colors.push(tint.r,tint.g,tint.b)
    }
  }
  for (let i=0;i<25;i++) {
    const a=i*2.4, tilt=-.39+i*.078
    const out=v(Math.sin(a),0,Math.cos(a)), side=v(out.z,0,-out.x)
    const normal=out.clone().multiplyScalar(-Math.sin(tilt)).setY(Math.cos(tilt))
    const dir=out.clone().multiplyScalar(Math.cos(tilt)).setY(Math.sin(tilt))
    const root=v(0,1.58,0), base=root.clone().addScaledVector(dir,.88)
    const tint=new T.Color(i<6 ? '#4c695c' : '#8da99c').multiplyScalar(.71+.46*rand())
    tri(root,base.clone().addScaledVector(side,.065),base.clone().addScaledVector(side,-.065),tint)
    const ray=(angle:number,len:number,d:number)=>base.clone().addScaledVector(dir,len*Math.cos(angle))
      .addScaledVector(side,len*Math.sin(angle)).addScaledVector(normal,d)
    for (let j=0;j<22;j++) {
      const u=(j-11)*.117, t=(1.47-.38*Math.abs(u))*(.87+.19*rand())
      const tip=ray(u+.058,t,-.14-.10*Math.cos(j*3.3+i))
      const l=ray(u,t*.55,0), r=ray(u+.117,t*.55,0), mid=ray(u+.058,t*.66,.059)
      tri(base,l,mid,tint); tri(l,tip,mid,tint)
      const dark=tint.clone().multiplyScalar(.76)
      tri(base,mid,r,dark); tri(mid,tip,r,dark)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
  const mesh=new T.InstancedMesh(geo,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}),fanPalms.length)
  for(const [i,[x,z,h]] of fanPalms.entries()) {
    mesh.setMatrixAt(i,new T.Matrix4().makeRotationY(i).scale(v(h,h,h)).setPosition(x,0,z))
    p.cyl('#453527',x,.8*h,z,.236*h,1.72*h,.85,10)
    // Remnants of the cut, overlapping fan stems spiral up the trunk.
    for(let j=0;j<52;j++){
      const a=j*2.4, r=(.2-.029*Math.sin(j*.062))*h
      p.box(['#70543c','#80634a','#503e32'][j%3],x+r*Math.sin(a),(.057+j*.029)*h,
        z+r*Math.cos(a),.198*h,.232*h,.128*h,a,.55,.48)
    }
  }
  mesh.receiveShadow=mesh.castShadow=true
  p.root.add(mesh)
}

export function createLandscape(): T.Group {
  const p=new Parts(100), rand=randomSequence(783252)
  garden(p,rand)
  const brick=paving()
  function plane(map:T.Texture,x:number,z:number,w:number,d:number,scale:number,y:number,angle=0){
    map.wrapS=map.wrapT=T.RepeatWrapping
    const geometry=new T.PlaneGeometry(w,d).rotateX(-Math.PI/2)
    const uv=geometry.getAttribute('uv')
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/scale,uv.getY(i)*d/scale)
    const mesh=new T.Mesh(geometry,new T.MeshLambertMaterial({map}))
    mesh.position.set(x,y,z);mesh.rotation.y=angle
    mesh.receiveShadow=true;p.root.add(mesh)
  }
  plane(brick,127.17,-152,55.5,11.0,4,-.018)
  plane(gardenWalk(),102.5,-81,6.4,132,6.4,.003,-.01)
  plane(brick,167.89,-84,7.18,128,4,.003,-.009)
  plane(brick,53,-11.69,44,8.86,4,.003,-.026)
  // Pavers are set just above the local ground so kerb edges stay visible.
  for(const [a,b] of [[-147,-69],[-64,-41],[-34,-16]]){
    const z=(a+b)/2,x=wallX(z)
    p.box(cream,x,.105,z,.29,.34,b-a,-.01)
    p.box('#8c8c83',x,.296,z,.34,.052,b-a,-.01)
    p.box('#b3a999',x,.012,z,.33,.084,b-a,-.01)
    for(let i=a;i<b;i+=2) p.box('#b9b4a9',wallX(i),.13,i,.297,.29,.018)
    for(let i=a+3;i<b;i+=7.5) p.box('#3b3935',wallX(i),.148,i,.343,.353,.139,-.01)
  }
  for(const z of [-41,-34,-69,-64]) {
    const x=wallX(z)
    p.box(cream,x,.875,z,.59,1.81,.59)
    for(const h of [.12,.73,1.25,1.65])p.box('#c0baae',x,h,z,.603,.034,.603)
    p.box(cream,x,1.78,z,.73,.144,.73)
    p.box(cream,x,1.9,z,.59,.136,.59)
  }
  fans(p)
  for(const [x,z] of limestone) for(let j=0;j<4;j++){
    const h=.23+rand()*.43
    p.ball(j%2?'#b7b5a8':'#dddacc',x+rand()*1.83,h*.17,z+rand()*2.1,h*1.6,h,h*1.38,.3)
  }
  // Asymmetrical upright sculpture in the middle of the park at 03:59.
  p.box('#a7a297',132,.16,-80,6.3,.39,3.8)
  for(const [i,x] of [130.25,132.08,133.64].entries()){
    const color=['#956752','#898580','#d3d0c9'][i], h=5.3+i*.56
    p.box(color,x,h*.5,-80-i*.4,.71,h,.91)
    p.box(color,x+.84,h,-80-i*.4,2.39,.73,.91)
  }
  lettering(p,107.3,-78,-Math.PI/2,false)
  const sign=techPosition(tp.sign,tp.top+tp.run+.63)
  lettering(p,sign.x,sign.z,-tp.yaw,true)
  function bins(x:number,z:number,yaw=0){
    if(blocked(x,z,1)||roadClearance(x,z)<1)return
    const box=(col:string,u:number,y:number,v:number,w:number,h:number,d:number)=>
      p.box(col,x+u*Math.cos(yaw)+v*Math.sin(yaw),y,z-u*Math.sin(yaw)+v*Math.cos(yaw),w,h,d,yaw)
    for(const s of [-1,1]){
      const col=s===1?'#008063':'#105ead',u=s*.35
      box(steel,s*.71,.29,0,.04,.69,.045)
      box(col,u,.51,0,.57,.69,.52)
      box(col,u,.89,0,.605,.128,.57)
      box(col,u,.99,-.025,.52,.114,.45)
      box('#192325',u,.863,.292,.44,.112,.01)
      box('#f3f0d7',u,.566,.262,.28,.157,.008)
      box(steel,0,.164,s*.19,1.45,.066,.049)
      box(steel,0,.358,s*.278,1.45,.057,.028)
    }
  }
  for(const x of [42,49,66,71]) {
    const z=-11.29+.027*(x-50)
    if(blocked(x,z,2))continue
    p.box('#ae9a88',x,.393,z,3.5,.157,.68,-.026)
    for(const s of [-1,1])p.box('#ded6c7',x+s*1.25,.158,z,.28,.412,.58,-.026)
  }
  bins(45.65,-11.14);bins(63.65,-11.04)
  bins(104.83,-42.7,-1.57);bins(104.59,-70.7,-1.57)
  bins(166.7,-81,-1.57);bins(168,-129,-1.57)
  bins(-72.05,119,-1.57);bins(-71,161,-1.57);bins(-69.1,204,-1.57)
  for(const [x,z] of beds){
    p.box('#87837c',x,.142,z,.83,.38,2.66)
    p.box('#a8a79c',x,.339,z,.87,.076,2.71)
    p.box('#5c4736',x,.379,z,.77,.018,2.57)
  }
  // Isolated leaf fall at the shaded path edges, kept below wheel height.
  const leaf=new T.CircleGeometry(1,6).rotateX(-Math.PI/2)
  for(const [x,z,dx,dz] of [[54,-9.2,39,4],[102,-85,5,124],[166,-88,4,120],[-85,126,4,176],[352,-82,5,130]]) {
    for(let i=0;i<174;i++){
      const a=x+(rand()-.5)*dx,b=z+(rand()-.5)*dz
      p.add(leaf,['#a28b50','#9c7040','#bea050','#78672d'][i%4],a,.015,b,.024+rand()*.014,1,.045+rand()*.048,rand()*Math.PI)
    }
  }
  const root=p.finish()
  root.name='Campus lawns and courtyards'
  return root
}
