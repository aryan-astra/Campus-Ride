import * as T from 'three'
import { paint } from './geometry.ts'
import { randomSequence, type Point } from './data.ts'

const pi=Math.PI,half=pi/2,storey=4.08
const stairs=[19.5,-4.5],lip=-1.9,landing=-5.62
const white='#fcfaf4',plaster='#f3eee2',metal='#b3bdc2',slate='#3d4145',dark='#191a1c'
const gold='#fcb627',stone='#915b49',green='#69ba4c',red='#ba1429',teal='#089c88'
type Canvas=CanvasRenderingContext2D
type Rect=[number,number,number,number]

// Vendhar Square, east wing. Local -Z looks south along the shopfronts.
// Both staircases have a common intermediate landing, so a visitor can walk
// between floors entirely under the same camera. See docs/vendhar.md.
export function createVendhar(){
  const scene=new T.Scene(),rng=randomSequence(3729)
  scene.background=new T.Color(0xd6ebf2)
  scene.fog=new T.FogExp2(0xe0e2db,.0105)
  scene.add(new T.HemisphereLight(0xfffdf5,0xefe6d6,1.88))
  const sun=new T.DirectionalLight(0xfff3dd,1.22)
  sun.position.set(6,7,-2);scene.add(sun)
  for(const z of [13,2,-9,-19]){
    const lamp=new T.PointLight(0xffefce,8,8)
    lamp.position.set(-1,2.7,z);scene.add(lamp)
  }

  // Batch by shape, finish and storey. Lower-level counters and upper
  // furniture disappear behind the concrete slabs from the other floor.
  const lower=new T.Group(),upper=new T.Group(),shared=new T.Group()
  scene.add(shared,lower,upper)
  let group=shared
  const matte=new T.MeshLambertMaterial(),lit=new T.MeshBasicMaterial()
  const steel=new T.MeshPhongMaterial({shininess:39,specular:0xc4d0ce})
  const glass=new T.MeshPhongMaterial({transparent:true,opacity:.12,depthWrite:false,shininess:34,specular:0xd6f6ff,side:T.DoubleSide})
  const cube=new T.BoxGeometry(),flat=new T.PlaneGeometry(),rod=new T.CylinderGeometry(1,1,1,9)
  const disk=new T.CylinderGeometry(1,1,1,24),ball=new T.SphereGeometry(1,10,6)
  const pose=new T.Object3D()
  const batches=new Map<string,{geo:T.BufferGeometry,mat:T.Material,root:T.Group,poses:T.Matrix4[],colors:T.Color[]}>()
  function put(geo:T.BufferGeometry,mat:T.Material,c:string,x:number,y:number,z:number,w:number,h:number,d:number,ry=0,rx=0,rz=0){
    const key=geo.id+'_'+mat.id+'_'+group.id
    let batch=batches.get(key)
    if(!batch){
      batch={geo,mat,root:group,poses:[],colors:[]}
      batches.set(key,batch)
    }
    pose.position.set(x,y,z);pose.scale.set(w,h,d)
    pose.rotation.set(rx,ry,rz,'YXZ');pose.updateMatrix()
    batch.poses.push(pose.matrix.clone());batch.colors.push(new T.Color(c))
  }
  function box(c:string,x:number,y:number,z:number,w:number,h:number,d:number,mat:T.Material=matte,ry=0,rz=0){
    put(cube,mat,c,x,y,z,w,h,d,ry,0,rz)
  }
  function bar(x:number,y:number,z:number,u:number,v:number,q:number,r=.014,c=metal,mat:T.Material=steel){
    const a=u-x,b=v-y,d=q-z
    put(rod,mat,c,(x+u)/2,(y+v)/2,(z+q)/2,r,Math.hypot(a,b,d),r,Math.atan2(a,d),Math.atan2(Math.hypot(a,d),b))
  }
  function face(mat:T.Material,x:number,y:number,z:number,w:number,h:number,ry=0,rx=0,color=white){
    put(flat,mat,color,x,y,z,w,h,1,ry,rx)
  }
  function panel(w:number,h:number,draw:(c:Canvas)=>void){
    return new T.MeshBasicMaterial({map:paint(w,h,draw)})
  }
  function print(c:Canvas,s:string,x:number,y:number,size:number,max:number,color=white,font='bold'){
    c.font=font+' '+size+'px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle=color
    c.fillText(s,x,y,max)
  }
  function label(s:string,bg:string,fg=white){
    return panel(512,128,c=>{
      c.fillStyle=bg;c.fillRect(0,0,512,128)
      c.strokeStyle=fg;c.lineWidth=2;c.strokeRect(6,6,500,116)
      print(c,s,256,66,76,468,fg)
    })
  }
  const lowerBlocks:Rect[]=[],upperBlocks:Rect[]=[]
  function block(x:number,z:number,w:number,d:number){
    const r:Rect=[x-w*.5-.2,x+w*.5+.2,z-d*.5-.2,z+d*.5+.2]
    if(group!==upper)lowerBlocks.push(r)
    if(group!==lower)upperBlocks.push(r)
  }
  // Stagger the darker stone at the tile joints. Window highlights follow
  // the view ray on the floor rather than travelling with the player.
  const tiles=paint(512,512,c=>{
    c.fillStyle='#908372';c.fillRect(0,0,512,512)
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      c.fillStyle=(i+j)%2?'#b9b4aa':'#dcc49b'
      c.fillRect(i*128+1,j*128+1,126,126)
      c.fillStyle='#ffffff5a';c.fillRect(i*128+1,j*128+1,126,1)
    }
    const im=c.getImageData(0,0,512,512)
    for(let i=0;i<im.data.length;i+=4){
      const n=(rng()-.5)*23
      for(let k=0;k<3;k++)im.data[i+k]+=n
    }
    c.putImageData(im,0,0)
  })
  tiles.wrapS=tiles.wrapT=T.RepeatWrapping
  const floor=new T.MeshPhongMaterial({map:tiles,specular:0x252220,shininess:34})
  floor.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 worldPt;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',
      '#include <worldpos_vertex>\nworldPt=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;')
    shader.fragmentShader='varying vec3 worldPt;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      diffuseColor*=texture2D(map,worldPt.xz/2.48);
      vec3 ray=reflect(normalize(worldPt-cameraPosition),vec3(0,1,0));
      vec3 wall=worldPt+ray*(1.73-worldPt.x)/max(ray.x,.0001);
      float windowLight=(1.-smoothstep(1.45,1.68,abs(mod(wall.z+2.,4.)-2.)))*
        smoothstep(.48,1.25,wall.y-worldPt.y)*(1.-smoothstep(2.61,3.74,wall.y-worldPt.y))*step(.01,ray.x);
      float daylight=exp(-.49*max(0.,1.74-worldPt.x));
      diffuseColor.rgb=mix(diffuseColor.rgb*.90,vec3(1.,.91,.77),daylight*.27+windowLight*.4);
    `)
  }
  function slab(x:number,z:number,w:number,d:number,y:number){
    box('#c6bbaa',x,y-.12,z,w,.24,d)
    face(floor,x,y+.002,z,w,d,0,-half)
  }
  slab(-2.85,0,9.3,45,0)
  slab(-.05,0,3.7,45,storey)
  for(const [a,b] of [[-22.5,-6.4],[-2.6,17.6],[21.4,22.5]])slab(-4.7,(a+b)/2,5.6,b-a,storey)
  box('#454648',-2.85,8.03,0,9.3,.24,45)
  box(plaster,-7.62,3.97,0,.24,7.98,45)
  box(plaster,-2.85,3.97,-22.62,9.3,7.98,.24)
  box(plaster,-4.7,3.97,22.62,5.6,7.98,.24)
  box(plaster,-.05,storey+1.92,22.62,3.7,3.84,.24)
  // Upper and lower plaza windows have deep white reveals and a fixed
  // transom. The opposite wing and planters sit in real depth behind them.
  for(const y of [0,storey]){
    group=y?upper:lower
    for(let i=-5;i<=5;i++){
      const z=i*4
      box(plaster,1.93,y+.41,z,.32,.82,4)
      box(plaster,1.93,y+3.51,z,.32,.7,4)
      box('#81756b',1.75,y+.066,z,.068,.13,4)
      box(white,1.86,y+.823,z,.39,.06,3.46)
      box(white,1.96,y+2.02,z,.045,2.26,3.43,glass)
      for(const yy of [.902,2.72,3.128])box(white,1.906,y+yy,z,.117,.068,3.46)
      for(const dz of [-1.67,0,1.67])box(white,1.912,y+1.997,z+dz,.095,2.23,.068)
      for(const s of [-1,1]){
        box(plaster,1.93,y+1.997,z+s*1.86,.32,2.34,.28)
        box(slate,1.844,y+1.58,z+s*.079,.026,.162,.032)
      }
      box(plaster,1.72,y+1.92,z+2,.45,3.84,.38)
      box(plaster,-2.83,y+3.631,z+2,9.1,.396,.38)
      for(const x of y?[.02,-3.7,-6.36]:[.12]){
        box(slate,x,y+3.49,z,.172,.132,1.47)
        box('#fffbee',x,y+3.404,z,.119,.045,1.36,lit)
      }
      for(const x of y?[-2.28,-5.12]:[-1.12]){
        box('#343538',x,y+3.576,z,.379,.34,4)
        for(const t of [-1.22,1.22])box('#646369',x,y+3.552,z+t,.41,.36,.047)
      }
    }
    for(const s of [-1,1])box(plaster,1.89,y+1.92,s*22.25,.52,3.84,.5)
    for(const x of [-.34,-.4])bar(x,y+3.315,-22.43,x,y+3.315,22.43,.019)
  }
  group=shared
  box('#d3c5b0',12.5,-.42,0,24,.26,90)
  for(let i=-30;i<=30;i++){
    box('#b18a74',3.73,-.267,i*1.5,4,.055,.14)
    box('#aea598',12,-.269,i*1.5,11,.064,.21)
  }
  for(let j=-11;j<=11;j++){
    const z=j*4
    box('#f5f4ed',21,4.8,z,2,10.2,4.03)
    for(const y of [1.7,5.6]){
      box('#758b92',19.94,y,z,.21,2.78,2.54)
      for(const h of [-1.4,.79,1.4])box(white,19.77,y+h,z,.28,.095,2.84)
      for(const d of [-1.3,0,1.3])box(white,19.77,y,z+d,.28,2.78,.081)
    }
    for(const x of [18.56,19.68])bar(x,-.24,z-2,x,7.67,z-2,.207,white,matte)
    for(const y of [3.38,3.75,7.44,7.89])box(white,19.18,y,z,2.64,.235,4)
    for(const x of [3.17,17.14]){
      box('#ded5c6',x,.032,z,.78,.591,2.1)
      box('#bdaf9f',x,.306,z,.87,.093,2.24)
      for(let i=0;i<7;i++)
        put(ball,matte,['#779347','#527335','#87a345'][i%3],x+.35*(rng()-.5),.53+.23*rng(),z+(i-3)*.289,.457,.386,.385)
    }
  }
  for(const [x,tint] of [[6,'#d37833'],[23,'#edb739']] as const){
    box('#dddfe6',x,25,33,16,50,4)
    for(const s of [-1,1]){
      box(tint,x+s*4.26,25,30.88,4.06,50,.3)
      box('#416b80',x+s*6.79,25,30.78,1.06,50,.42)
    }
    box('#38586d',x,25,30.91,4.5,50,.33)
    for(let i=0;i<15;i++)box('#e0e6e1',x,i*3.44,30.69,15,.39,.37)
  }
  const climb=label('DINING   ↑','#236547'),descend=label('↓   FOOD GALLERY','#236547')
  const granite=new T.MeshPhongMaterial({map:paint(512,128,c=>{
    c.fillStyle='#a36a5b';c.fillRect(0,0,512,128)
    for(let i=0;i<17000;i++){
      c.fillStyle=i%3?'#4a2a1f54':'#f3b99c7b'
      c.fillRect(rng()*512,rng()*128,rng()*2.8,rng()*1.9)
    }
    c.fillStyle='#e2ba93';c.fillRect(0,0,512,2)
  }),specular:0x585040,shininess:21})
  const run=(lip-landing)/12,rise=storey/24
  for(const z of stairs){
    box(white,-6.56,1.927,z,1.88,.222,3.8)
    face(granite,-6.56,2.04,z,1.88,3.8,0,-half)
    for(const s of [-1,1]){
      const center=z+s*.964
      box(plaster,-4.701,3.939,z+s*1.874,5.602,7.88,.148)
      box('#968e84',-4.703,2.082,z+s*1.795,5.601,.052,.047)
      for(let t=0;t<12;t++){
        const x=lip-run*(t+.5)
        const y=s===1?rise*(t+1):storey-rise*t
        box(stone,x,y-.131,center,run,.254,1.756)
        face(granite,x,y,center,1.763,run,half,-half)
        face(granite,x+s*run*.503,y-rise/2,center,1.761,rise,s*half)
        for(const inset of [.018,.045])
          box('#deb496',x+s*(run/2-inset),y+.003,center,.007,.004,1.76)
        box('#87513f',x,y+.044,z+s*1.756,run,.095,.06)
      }
      for(const side of [.117,1.69]){
        const dz=z+s*side
        const start=s===1?.95:storey+.95,end=storey/2+.95
        bar(lip,start,dz,landing,end,dz,.038)
        bar(landing,end,dz,landing-.29,end,dz,.038)
        bar(lip,start,dz,lip+.205,start,dz,.038)
        for(const q of [.035,.34,.64,.976]){
          const x=lip+(landing-lip)*q,y=start+(end-start)*q
          if(side>1){
            bar(x,y,dz,x,y-.11,dz,.018)
            bar(x,y-.11,dz,x,y-.11,z+s*1.806,.018)
          }else {
            bar(x,y,dz,x,y-.975,dz,.028)
            put(disk,steel,metal,x,s===1?rise*Math.ceil(q*12):storey-rise*Math.floor(q*12),dz,.061,.03,.061)
          }
        }
        if(side<1)for(const h of [.25,.49,.74])bar(lip,start-h,dz,landing,end-h,dz,.014)
      }
      // Painted yellow stairwell jambs at each floor frame the glass.
      for(const y of [0,storey]){
        box(gold,lip,y+1.495,z+s*1.823,.178,2.99,.123)
        box(gold,lip,y+1.495,z,.161,2.99,.116)
        box(gold,lip,y+2.969,center,.18,.133,1.83)
        if((y===0)!==(s===1)){
          box(y?gold:'#d7ccac',lip,y+.066,center,.131,.132,1.754)
          box('#b0ced7',lip,y+1.516,center,.033,2.819,1.74,glass)
          for(const h of [.428,.69,.955])bar(lip+.058,y+h,z+s*.052,lip+.058,y+h,z+s*1.79,h>.91?.038:.016)
          for(const v of [.138,.944,1.739])bar(lip+.05,y,z+s*v,lip+.05,y+.949,z+s*v,.024)
        }else{
          const m=y?descend:climb
          face(m,lip+.097,y+2.698,center,1.14,.267,half)
          box(dark,lip+.008,y+2.698,center,.172,.295,1.18)
          // Double-sided projecting wayfinding blade.
          box('#286649',lip+.484,y+2.927,z,.903,.24,.055)
          for(const f of [-1,1])face(m,lip+.484,y+2.927,z+f*.029,.887,.222,f===1?0:pi)
        }
      }
    }
    for(const h of [0,storey])box(plaster,lip-.04,h+3.431,z,.246,.82,3.8)
    // A lit half-landing and the straight handrail on its back wall.
    box(white,-7.442,4.233,z,.103,.173,1.285)
    box('#fffce6',-7.377,4.233,z,.044,.125,1.239,lit)
    bar(-7.375,2.981,z-1.673,-7.375,2.981,z+1.673,.036)
    for(const dz of [-1.44,0,1.44])bar(-7.391,2.973,z+dz,-7.505,2.917,z+dz,.019)
    for(const s of [-1,1])bar(-7.375,2.981,z+s*1.69,landing-.28,2.981,z+s*1.69,.036)
  }

  // The first door is the only gallery exit. The upper floor does not
  // offer the exit action even when standing directly above this doorway.
  group=lower
  const exitSign=label('←   EXIT   →','#117349')
  box(white,-.05,3.349,22.615,3.704,.998,.23)
  box('#292c2b',0,2.956,22.361,1.19,.32,.199)
  face(exitSign,0,2.956,22.255,1.15,.289,pi)
  for(const s of [-1,1]){
    box('#9bbdc2',s*.911,1.392,22.482,1.811,2.785,.048,glass)
    for(const dx of [.026,1.74])box(metal,s*dx,1.391,22.441,.06,2.783,.085,steel)
    for(const h of [.082,1.024,2.76])box(metal,s*.882,h,22.448,1.79,h===1.024?.063:.148,.071,steel)
    bar(s*.133,.837,22.321,s*.133,1.532,22.321,.024)
    for(const y of [.867,1.502])bar(s*.133,y,22.321,s*.133,y,22.44,.019)
  }
  const doormat=panel(512,192,c=>{
    c.fillStyle='#313235';c.fillRect(0,0,512,192)
    c.strokeStyle='#74756e'
    for(let y=0;y<192;y+=4){c.beginPath();c.moveTo(0,y);c.lineTo(512,y);c.stroke()}
    print(c,'VENDHAR SQUARE',256,92,45,454,'#d9c396')
  })
  face(doormat,0,.009,21.658,2.676,1.033,pi,-half)
  box(plaster,-1.782,1.92,21.949,.236,3.84,1.103)
  // Distinct counters and service areas. Brand names beyond the visible
  // Domino's are left generic. Food pictures are drawn directly onto the
  // signs to keep the lettering readable at walk-up distance.
  const menus=[
    ['COFFEE','#248164','#a57451','Latte','Cappuccino','Cold coffee','Mocha'],
    ['SANDWICHES','#262930','#efb13f','Cheese','Grilled veg','Corn','Paneer'],
    ['SNACKS','#513937','#f6c244','Fries','Samosa','Rolls','Toast'],
    ['PIZZA','#c92934','#efae2e','Garden veg','Classic','Sweet corn','Cheese'],
    ['FRESH JUICE','#c0182e','#ffa313','Orange','Pineapple','Lime','Mango'],
    ['SHAKES','#b3192a','#ebc480','Strawberry','Chocolate','Vanilla','Caramel'],
    ['BAKERY','#53565a','#be975c','Puffs','Buns','Muffins','Pastry'],
    ["Domino’s",'#0d5987','#de1f3d','Margherita','Farmhouse','Peppy Paneer','Garlic Bread']
  ]
  function sample(c:Canvas,id:number,x:number,y:number,r:number){
    c.save();c.translate(x,y);c.scale(r/70,r/70)
    c.shadowColor='#190d0477';c.shadowBlur=9;c.shadowOffsetY=6
    function circle(x:number,y:number,r:number,color:string){
      c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,pi*2);c.fill()
    }
    circle(0,0,68,'#ede3ce');c.shadowColor='transparent'
    if(id===0){
      circle(40,0,15,white);circle(0,0,48,white);circle(0,0,42,'#773e22');circle(0,0,34,'#be8558')
      for(let j=0;j<4;j++)for(const s of [-1,1]){
        c.beginPath();c.fillStyle='#fff4dc';c.ellipse(s*(11-j),-16+j*10,12-j*1.5,3,-s*.39,0,2*pi);c.fill()
      }
    }else if(id===4||id===5){
      for(const s of [-1,0,1]){
        c.fillStyle=['#fba311','#fbe68c','#d66058'][s+1];c.fillRect(s*34-14,-28,28,65)
        c.fillStyle='#fffbd980';c.fillRect(s*34-10,-22,4,51);c.fillRect(s*34-15,-27,30,4)
        c.fillStyle='#45965d';c.fillRect(s*34+5,-49,5,22)
      }
    }else if(id===7||id===3){
      circle(0,0,61,'#ad5424');circle(0,0,55,'#eec75c')
      for(let i=0;i<108;i++){
        const a=rng()*pi*2,r=Math.sqrt(rng())*49
        circle(Math.cos(a)*r,Math.sin(a)*r,1.3+rng()*4,['#cf3121','#358245','#fff4c4','#df7122'][i%4])
      }
      c.strokeStyle='#823f19af';c.lineWidth=2
      for(let i=0;i<4;i++){
        c.beginPath();c.moveTo(-61,0);c.lineTo(61,0);c.stroke();c.rotate(pi/4)
      }
    }else{
      c.rotate(-.25)
      for(const y of [-28,22]){
        for(const [dy,color] of [[9,'#85482b'],[3,'#56a336'],[0,'#ae3d2c'],[-4,'#ecb34e']] as const){
          c.fillStyle=color;c.beginPath();c.roundRect(-38,y+dy-14,76,32,9);c.fill()
        }
        for(let i=-3;i<=3;i++){c.fillStyle='#a16424';c.fillRect(i*9,y-14,3,24)}
      }
    }
    c.restore()
  }
  const pickup=label('PICK UP',slate),order=label('ORDER',slate)
  const kitchen=paint(128,128,c=>{
    c.fillStyle='#e9e7de';c.fillRect(0,0,128,128)
    c.strokeStyle='#9b9b90';c.lineWidth=1
    for(let i=0;i<4;i++)c.strokeRect(i%2*64,Math.floor(i/2)*64,64,64)
  })
  kitchen.wrapS=kitchen.wrapT=T.RepeatWrapping;kitchen.repeat.set(12,6)
  const kitchenWall=new T.MeshLambertMaterial({map:kitchen})
  const grille=panel(256,128,c=>{
    c.fillStyle='#6b7377';c.fillRect(0,0,256,128)
    for(let i=0;i<128;i+=8){
      c.fillStyle='#c7d0d3';c.fillRect(0,i,256,2)
      c.fillStyle='#3a4147';c.fillRect(0,i+6,256,1)
    }
  })
  const shade=new T.CylinderGeometry(.12,.265,.264,16)
  const tapered=new T.CylinderGeometry(.048,.033,.11,9)
  const fridgeLogo=label('COLD DRINKS','#c31f2d')
  const coffeeSeal=panel(256,256,c=>{
    c.fillStyle='#007a61';c.fillRect(0,0,256,256)
    c.strokeStyle=white;c.lineWidth=6;c.beginPath();c.arc(128,128,111,0,2*pi);c.stroke()
    print(c,'COFFEE',128,140,42,180);print(c,'☕',128,82,54,100)
    print(c,'•  •  •',128,183,22,164)
  })
  function serve(id:number,from:number,to:number){
    const z=(from+to)/2,w=from-to
    const [name,brand,accent,...items]=menus[id]
    const isCoffee=id===0,pizza=id===7
    const facade=isCoffee?'#f4eee0':id===4?'#e3aa29':id===6?'#77797a':brand
    const top=isCoffee?'#696965':'#2b2e30'
    const faceColor=isCoffee?'#84563d':pizza?'#323f4a':facade
    const nameplate=panel(1024,192,c=>{
      c.fillStyle=isCoffee?'#34363a':brand;c.fillRect(0,0,1024,192)
      if(pizza){
        c.save();c.translate(143,94);c.rotate(pi*.215)
        c.fillStyle=white;c.beginPath();c.roundRect(-44,-81,88,162,8);c.fill()
        for(const s of [-1,1]){
          c.fillStyle=s>0?'#126392':'#d61635';c.fillRect(-39,s*38-36,78,72)
        }
        for(const [x,y] of [[0,-38],[-16,23],[16,54]]){
          c.beginPath();c.fillStyle=white;c.arc(x,y,9,0,2*pi);c.fill()
        }
        c.restore()
      }else sample(c,id,116,96,76)
      print(c,name,585,107,pizza?168:119,738,id===2?accent:white)
    })
    const deals=panel(768,348,c=>{
      c.fillStyle=id===0?'#3a3733':brand;c.fillRect(0,0,768,348)
      c.fillStyle='#ffffff25';c.fillRect(0,0,768,55)
      print(c,name,384,29,36,714)
      for(let k=0;k<2;k++){
        sample(c,id,170+k*417,132,65)
        for(let j=0;j<2;j++){
          print(c,items[j+k*2],173+k*417,226+j*53,38,326,white,'600')
          c.fillStyle='#ffffff60';c.fillRect(18+k*417,250+j*53,315,1)
        }
      }
    })
    // Service cavity, fire shutter and ribbed front with polished trim.
    face(kitchenWall,-5.61,1.68,z,w,3.36,half)
    box(slate,-3.56,3.328,z,4.1,.14,w)
    box(plaster,-3.648,1.7,from-.08,4.2,3.4,.16)
    box(brand,-1.75,2.91,z,.362,.82,w-.02)
    face(nameplate,-1.56,2.944,z,Math.min(4.98,w-.12),.738,half)
    box('#343333',-1.9,2.466,z,.709,.129,w-.03)
    face(grille,-1.587,2.33,z,w-.25,.167,half)
    for(const s of [-1,1]){
      box(isCoffee?'#b2b3ab':brand,-1.786,1.265,z+s*(w/2-.121),.481,2.53,.228)
      box(steel.color.getStyle(),-1.555,1.327,z+s*(w/2-.227),.036,2.217,.044,steel)
      box('#fff4d6',-1.943,2.39,z+s*w*.277,.156,.046,.177,lit)
    }
    box(faceColor,-1.966,.505,z,.937,1.01,w-.16)
    for(let k=0;k<Math.floor((w-.246)/.091);k++)
      box(faceColor,-1.482,.506,to+.15+k*.091,.027,.861,.019)
    box(top,-1.956,1.017,z,.986,.077,w-.13)
    box('#3a3838',-1.91,.071,z,.856,.142,w-.208)
    box(isCoffee?'#bc9759':metal,-1.459,.953,z,.027,.059,w-.173,steel)
    face(order,-1.438,.825,z+w*.21,.457,.118,half)
    face(pickup,-1.438,.825,z-w*.21,.452,.118,half)
    const n=Math.max(1,Math.floor((w-.8)/1.91))
    for(let j=0;j<n;j++){
      const u=z+(j-(n-1)/2)*1.899
      box('#28282a',-3.441,2.022,u,.131,.846,1.815)
      face(deals,-3.37,2.022,u,1.755,.787,half)
      for(const dy of [-.69,.69])bar(-3.45,2.339,u+dy,-3.45,3.389,u+dy,.014,slate,matte)
    }
    // Back counter, open shelving, stocked coolers and cups.
    box('#9fa5a7',-4.95,.461,z,.964,.922,w-.23,steel)
    for(const h of [.941,1.823,2.512]){
      box(metal,-5.072,h,z,.779,.044,w-.24,steel)
      for(let j=0;j<9;j++)
        put(rod,matte,['#b4976e','#a0b8bf','#eeecda'][j%3],-4.944,h+.145,z+(j-4)*.208,.093,.235,.093)
    }
    const dz=to+.747
    box('#222729',-3.798,1.015,dz,.79,2.03,.934)
    box('#d2e4e6',-3.377,1.04,dz,.086,1.679,.85)
    for(let k=0;k<5;k++){
      const y=.252+.309*k
      box('#e9f2fa',-3.213,y,dz,.28,.024,.852,lit)
      for(let j=0;j<6;j++){
        const q=dz+(j-2.5)*.131
        put(rod,matte,['#604641','#b56d25','#3e8c6f','#58a2b7'][k%4],-3.194,y+.127,q,.05,.201,.05)
        put(rod,matte,[red,'#eeab3f',green,'#2f6b9a'][k%4],-3.194,y+.119,q,.053,.089,.053)
        put(rod,matte,red,-3.194,y+.24,q,.027,.029,.027)
      }
    }
    box('#9bd7ff',-3.065,1.054,dz,.015,1.612,.87,glass)
    face(fridgeLogo,-3.074,1.93,dz,.864,.212,half)
    const till=from-.676
    box(dark,-1.956,1.073,till,.29,.036,.339)
    box(dark,-1.953,1.17,till,.05,.178,.057)
    box('#27282e',-1.933,1.339,till,.052,.271,.415,matte,0,-.144)
    box('#37383c',-1.896,1.324,till,.025,.142,.168)
    for(let j=0;j<2;j++)for(let t=0;t<6;t++)
      put(tapered,matte,t===4?brand:white,-1.867,1.114+t*.022,till-.366-j*.131,1,1,1)
    if(id%2===0){
      const display=z-.282
      box('#b2ccd7',-1.55,1.346,display,.022,.537,1.497,glass)
      for(const dz of [-.756,.756])bar(-1.554,1.056,display+dz,-1.554,1.64,display+dz,.012)
      for(const k of [0,1]){
        box('#b6b9bd',-1.917,1.082+k*.266,display,.689,.023,1.46,steel)
        for(let j=0;j<6;j++)put(ball,matte,k?'#ad693b':'#e9b06b',-1.791,1.162+k*.266,display+(j-2.5)*.224,.108,.067,.091)
      }
      box('#b2ccd7',-1.871,1.628,display,.654,.021,1.492,glass)
      box(metal,-1.543,1.629,display,.05,.036,1.508,steel)
    }
    if(isCoffee){
      for(const s of [-1,1]){
        const u=z+s*2.062
        put(disk,matte,'#106f51',-1.274,2.275,u,.28,.068,.28,0,half)
        for(const d of [-1,1])face(coffeeSeal,-1.274,2.275,u+d*.037,.397,.397,d>0?0:pi)
        bar(-1.274,2.26,u,-1.274,3.526,u,.011)
      }
    }
  }
  for(const [id,a,b] of [[0,17.6,9.8],[1,9.8,5.55],[2,5.55,1.67],[3,1.67,-2.6],
    [4,-6.4,-10.17],[5,-10.17,-13.76],[6,-13.76,-17.44],[7,-17.44,-22.5]])serve(id,a,b)
  // Pendant cages, small hanging pots and trailing leaves over the café.
  for(let j=0;j<5;j++){
    const x=-.228,z=16.544-1.419*j
    bar(x,3.487,z,x,2.82,z,.009,dark,matte)
    const y=2.682
    if(j%2){
      put(disk,matte,'#d4b071',x,y+.081,z,.356,.096,.356)
      put(disk,matte,'#8c633e',x,y+.166,z,.129,.136,.129)
      for(let i=0;i<13;i++){
        const a=i*2.396,b=.183+.114*rng(),u=x+b*Math.cos(a),v=z+b*Math.sin(a)
        const h=.112+rng()*.312
        bar(u,y+.126,v,u,y-h,v,.006,'#5b772d',matte)
        for(let k=0;k<4;k++)put(ball,matte,k%2?'#5c9639':'#7db348',u+.023*(k%2),y-h*k*.307,v,.041,.075,.023,a,.141,1.09-k*.337)
      }
    }else{
      put(shade,matte,'#c48d55',x,y,z,1,1,1)
      put(disk,lit,'#fff3c6',x,y-.138,z,.241,.028,.241)
      put(ball,lit,'#ffefd5',x,y-.166,z,.071,.081,.071)
      for(let i=0;i<13;i++){
        const a=2*pi*i/13,c=Math.cos(a),s=Math.sin(a)
        bar(x+.12*c,y+.123,z+.12*s,x+.268*c,y-.133,z+.268*s,.01,'#915e2f',matte)
      }
    }
  }
  const trashBin=new T.CylinderGeometry(.239,.186,.589,14)
  const waste=label('WASTE','#26454c')
  function bin(x:number,z:number,c:string,y=0){
    put(trashBin,matte,c,x,y+.307,z,1,1,1)
    put(disk,matte,'#252829',x,y+.633,z,.25,.082,.25)
    put(disk,matte,c,x,y+.681,z,.232,.023,.232)
    put(disk,matte,'#11181b',x,y+.699,z,.158,.018,.158)
    face(waste,x-.222,y+.401,z,.175,.058,-half)
    block(x,z,.48,.48)
  }
  for(const [i,z] of [16.467,9.79,5.66,-1.675,-7.16,-13.424,-17.193,-21.548].entries())
    bin(1.241,z,[red,teal,'#214f9d'][i%3])
  // The dining floor opens to the windows on either side. No visible diners.
  group=upper
  const y=storey
  for(const z of [-20,-16,-12,-8,0,4,8,12,16]){
    box('#456475',-7.487,y+1.984,z,.041,2.127,3.047)
    for(const t of [-1,0,1])box(white,-7.432,y+2.032,z+1.52*t,.089,2.179,.081)
    for(const h of [.966,2.58,3.08])box(white,-7.433,y+h,z,.122,.07,3.106)
    box('#e8e0cd',-7.428,y+.884,z,.145,.123,3.214)
  }
  const tabletop=new T.MeshPhongMaterial({color:0xeee6dd,specular:0x6d7d85,shininess:29})
  const chairSeat=new T.CylinderGeometry(.233,.217,.058,14)
  const chairBack=new T.CylinderGeometry(.264,.246,.243,9,1,true,-1.06,2.12)
  const seatBackMat=new T.MeshPhongMaterial({side:T.DoubleSide,shininess:24,specular:0x687642})
  const shadeMat=new T.MeshBasicMaterial({map:paint(128,128,c=>{
    const glow=c.createRadialGradient(64,64,4,64,64,64)
    glow.addColorStop(0,'#301a13bd');glow.addColorStop(.48,'#301a137e');glow.addColorStop(1,'#34291a00')
    c.fillStyle=glow;c.fillRect(0,0,128,128)
  }),transparent:true,depthWrite:false})
  function chair(x:number,z:number,s:number){
    const a=s*half+(rng()-.5)*.127,c=rng()<.5?green:'#62b34b'
    const co=Math.cos(a),si=Math.sin(a)
    put(chairSeat,matte,c,x,y+.456,z,1,1,1,a)
    put(chairBack,seatBackMat,c,x,y+.747,z,1,1,1,a,-.128)
    for(const sign of [-1,1]){
      const u=sign*.192
      for(const dir of [-1,1]){
        const q=dir*.143
        const X=x+u*co+q*si,Z=z-u*si+q*co
        bar(X+q*.16*si,y+.02,Z+q*.16*co,X,y+.441,Z,.024,c,matte)
        put(rod,matte,'#393c32',X+q*.16*si,y+.012,Z+q*.16*co,.025,.02,.025)
      }
      bar(x+u*co+.14*si,y+.423,z-u*si+.14*co,x+u*co+.137*si,y+.825,z-u*si+.137*co,.019,c,matte)
    }
    face(shadeMat,x,y+.008,z,.801,.717,0,-half)
    block(x,z,.475,.498)
  }
  function table(x:number,z:number){
    box(white,x,y+.752,z,1.093,.045,3.05,tabletop)
    box('#4b4136',x,y+.716,z,1.105,.029,3.061)
    block(x,z,1.11,3.06)
    face(shadeMat,x,y+.006,z,2.16,4.079,0,-half)
    for(const s of [-1,1]){
      box('#3e4347',x+s*.446,y+.661,z,.044,.089,2.884)
      box('#363b3b',x,y+.661,z+s*1.376,.886,.08,.046)
      for(const t of [-1,1]){
        box('#323b38',x+s*.443,y+.356,z+t*1.383,.067,.714,.067)
        box('#222222',x+s*.443,y+.026,z+t*1.383,.073,.051,.073)
      }
      for(let j=0;j<4;j++)
        chair(x+s*(.839+rng()*.073),z+(j-1.5)*.726+(rng()-.5)*.096,s)
    }
  }
  for(const z of [15.36,11.34,7.32,3.3,-.72,-8.65,-12.54,-16.45,-20.36]){
    table(-1.967,z)
    if(z!==-8.65)table(-5.695,z)
  }
  for(const z of [17.086,-6.892])bin(1.18,z,teal,y)
  const wash=label('HAND WASH','#187661')
  // Paired oval basins, drain plugs, arched taps and wall dispensers.
  const rim=new T.TorusGeometry(1,.062,7,26)
  const bowl=new T.SphereGeometry(1,18,8,0,2*pi,half,half)
  const porcelain=new T.MeshPhongMaterial({side:T.DoubleSide,specular:0x929b98,shininess:33})
  const reflection=panel(768,256,c=>{
    c.fillStyle='#d7dcdb';c.fillRect(0,0,768,256)
    for(let j=0;j<5;j++){
      c.fillStyle='#a1bbbe';c.fillRect(j*159+4,31,142,143)
      c.fillStyle=white;c.fillRect(j*159+73,31,6,145);c.fillRect(j*159,56,146,6)
    }
    c.fillStyle='#948570';c.fillRect(0,181,768,75)
    for(let i=0;i<16;i++){
      c.fillStyle='#72a254';c.beginPath();c.roundRect(46*i+12,151,36,21,7);c.fill()
    }
    c.fillStyle='#f2ffff4d';c.beginPath();c.moveTo(100,0);c.lineTo(241,0);c.lineTo(181,256);c.lineTo(40,256);c.fill()
  })
  box('#eee7dd',-7.311,y+1.345,-8.62,.283,2.69,3.276)
  box(slate,-7.129,y+1.617,-8.62,.103,.904,2.338)
  face(reflection,-7.069,y+1.617,-8.62,2.262,.856,half)
  face(wash,-7.16,y+2.356,-8.62,1.328,.277,half)
  block(-6.845,-8.62,1.311,3.297)
  for(const s of [-1,1]){
    const z=-8.62+s*.564,x=-6.682
    put(rim,porcelain,white,x,y+.852,z,.315,.373,.372,0,-half)
    put(bowl,porcelain,'#f5f7fa',x,y+.849,z,.32,.184,.371)
    put(disk,steel,'#737c83',x,y+.672,z,.04,.015,.04)
    put(disk,matte,dark,x,y+.681,z,.022,.009,.022)
    box(white,-7.03,y+.805,z,.285,.104,.727)
    box(white,-6.911,y+.648,z,.332,.237,.559)
    bar(x,y+.723,z,x,y+.255,z,.043)
    bar(x,y+.255,z,-7.277,y+.255,z,.043)
    bar(x-.32,y+.849,z,x-.32,y+1.061,z,.024)
    bar(x-.32,y+1.061,z,x-.154,y+1.061,z,.022)
    bar(x-.154,y+1.061,z,x-.154,y+1.019,z,.022)
    bar(x-.335,y+1.12,z,x-.222,y+1.148,z,.018)
    bar(x-.32,y+1.061,z,x-.32,y+1.12,z,.025)
    box('#b6c4c6',-7.055,y+1.247,z+s*.713,.226,.299,.206)
    box('#46696d',-6.936,y+1.244,z+s*.713,.018,.137,.094)
    box('#e9eaeb',-6.926,y+1.089,z+s*.713,.052,.077,.151)
  }
  // A suspended strip and simple exposed fan motors, set against a dark slab.
  const fanHub=new T.Group(),rotors:T.Group[]=[]
  upper.add(fanHub)
  const blade=new T.BoxGeometry(.634,.023,.136),bladeMat=new T.MeshLambertMaterial({color:0x393c3e})
  for(const z of [-18,-10,-2,6,14]){
    const x=-3.86
    bar(x,y+2.887,z,x,y+3.678,z,.024,slate,matte)
    put(disk,matte,slate,x,y+2.947,z,.132,.147,.132)
    const rotor=new T.Group()
    rotor.position.set(x,y+2.859,z)
    for(let i=0;i<3;i++){
      const leaf=new T.Mesh(blade,bladeMat),a=i*pi*2/3
      leaf.position.set(.342*Math.cos(a),0,-.342*Math.sin(a))
      leaf.rotation.set(.128,a,0,'YXZ')
      rotor.add(leaf)
    }
    fanHub.add(rotor);rotors.push(rotor)
  }

  for(const {geo,mat,root,poses,colors} of batches.values()){
    const mesh=new T.InstancedMesh(geo,mat,poses.length)
    for(let i=0;i<poses.length;i++){
      mesh.setMatrixAt(i,poses[i]);mesh.setColorAt(i,colors[i])
    }
    root.add(mesh)
  }
  batches.clear()
  const exit:Point=[0,22],spawn:Point=[0,20.3]
  let upstairs=false,door=9
  function well(x:number,z:number){
    if(x>lip+.241)return
    return stairs.find(c=>Math.abs(z-c)<2.127)
  }
  function clear(x:number,z:number,high:boolean){
    if(x< -7.146||x>1.275||Math.abs(z)>22.16)return false
    const c=well(x,z)
    if(c!==undefined){
      const d=z-c
      if(Math.abs(d)>1.471)return false
      if(x<=landing-.323)return true
      if(Math.abs(d)<.332)return false
      if(high!==(d<0))return false
      return true
    }
    if(!high&&x< -1.22&&!stairs.some(u=>Math.abs(u-z+.95)<.52))return false
    for(const [a,b,l,r] of high?upperBlocks:lowerBlocks)
      if(x>a&&x<b&&z>l&&z<r)return false
    return true
  }
  function canMove(x:number,z:number){return clear(x,z,upstairs)}
  function eyeHeight(x:number,z:number){
    const c=well(x,z)
    if(c===undefined||x>lip)return 1.625+(upstairs?storey:0)
    if(x<=landing)return 1.625+storey/2
    const t=(lip-x)/run,step=Math.floor(t),k=t-step
    const eased=rise*(step+k-.085*Math.sin(2*pi*k))
    return 1.625+(z>c?eased:storey-eased)
  }
  function arrive(index:number){
    door=index;upstairs=false;update(0,...spawn)
    return {spawn,yaw:0}
  }
  function update(dt:number,x:number,z:number){
    const c=well(x,z)
    if(c!==undefined&&x<landing)upstairs=z<c
    const inWell=c!==undefined||x<lip+1.578&&stairs.some(u=>Math.abs(u-z)<2.88)
    lower.visible=!upstairs||inWell
    upper.visible=upstairs||inWell
    if(upper.visible)for(const fan of rotors)fan.rotation.y+=dt*4.86
  }

  // A reverse search through the aisles steers around chairs and groups of
  // tables on the upper level. The waypoints in the U-shaped stairs are
  // separate, as are the two reachable floors over the same (x,z) point.
  const scale=5,cols=46,rows=226,total=cols*rows
  const next=new Int32Array(total),cost=new Int16Array(total),queue=new Int32Array(total)
  const cell=(x:number,z:number)=>Math.round((22.4-z)*scale)*cols+Math.round((x+7.4)*scale)
  const X=(i:number)=>i%cols/scale-7.4,Z=(i:number)=>22.4-Math.floor(i/cols)/scale
  const target=cell(-1.4,18.6)
  let end=1
  queue[0]=target;next[target]=target;cost[target]=1
  for(let n=0;n<end;n++){
    const i=queue[n]
    for(const j of [i+cols,i+1,i-1,i-cols]){
      if(j<0||j>=total||cost[j])continue
      if(well(X(j),Z(j))!==undefined||!clear(X(j),Z(j),true)){cost[j]=-1;continue}
      cost[j]=cost[i]+1;next[j]=i;queue[end++]=j
    }
  }
  function guide(x:number,z:number,yaw:number){
    const head=(u:number,v:number,rest=0)=>({
      door,distance:Math.hypot(x-u,z-v)+rest,angle:Math.atan2(u-x,z-v)-yaw
    })
    const c=well(x,z)
    if(c!==undefined){
      const d=z-c
      if(d<.332||x<=landing-.323&&d<.644){
        if(x>landing-.48)return head(-6.63,c-.95,8.56+22-c)
        return head(-6.63,c+.95,6.63+22-c)
      }
      return head(0,c+.95,22-c-.95)
    }
    if(!upstairs){
      if(z>20.1||Math.abs(x)<.455)return head(...exit)
      return head(0,z+.83,22-z-.83)
    }
    if(Math.abs(z-18.55)<.49&&x<.45)return head(-6.63,18.55,10.93)
    let i=cell(x,z)
    if(cost[i]<=0){
      for(const k of [1,-1,cols,-cols,cols+1,cols-1,1-cols,-1-cols]){
        if(cost[i+k]>0){i+=k;break}
      }
      if(cost[i]<=0)return head(0,z,26-z)
    }
    for(let n=0;n<27;n++){
      const j=next[i]
      if(j===i)break
      let visible=true
      for(let k=1;k<=32;k++){
        const u=x+(X(j)-x)*k/32,v=z+(Z(j)-z)*k/32
        if(well(u,v)!==undefined||!clear(u,v,true)){visible=false;break}
      }
      if(!visible)break
      i=j
    }
    return head(X(i),Z(i),16.16+(cost[i]-1)/scale)
  }
  return {scene,spawn,exit,yaw:0,canMove,eyeHeight,arrive,guide,update}
}
