import { Photo as P, photograph } from './photographs'
import { hostelDoors, residenceElevation } from './hostelFronts'
import { entryCourt, libraryTerrace, bankGallery } from './approaches'
import { Batch, Face } from './geometry'
import { Finish as F } from './material'

const chalk=0xfaf8f0, white=0xffffff, shell=0xf6e0d5, cream=0xfff6dd, teal=0x286687
const shadow=0x706961, gold=0xe0af58, silver=0xb6c1c6, brass=0xb78340
const glass=0x36586b


// A small terracotta planter with bent, radial leaves. The leaf strips share
// the facade buffers and only appear in the near batch.
function planter(f:Face,u:number,y:number,depth:number,scale:number){
  const g=f.geo
  f.drum(u,y,depth,.24*scale,.44*scale,.35*scale,0xb0603a,8)
  f.drum(u,y+.41*scale,depth,.37*scale,.085*scale,.37*scale,0xd17b4e,8)
  f.drum(u,y+.49*scale,depth,.315*scale,.021*scale,.315*scale,0x553e2c,8)
  for(let i=0;i<20;i++){
    const a=i*2.4
    const x=Math.cos(a),z=Math.sin(a)
    const length=.28+.28*Math.sin(i*.66)**2
    const rise=1.32-length*.7+Math.cos(i*.87)*.08
    const stem=f.pt(u,y+.45*scale,depth)
    const left=f.pt(u+scale*(x*length*.51-z*.082),y+scale*rise,depth+scale*(z*length*.51+x*.082))
    const right=f.pt(u+scale*(x*length*.51+z*.082),y+scale*rise,depth+scale*(z*length*.51-x*.082))
    const end=f.pt(u+scale*x*length,y+scale*(rise+.3-length*.62),depth+scale*z*length)
    const c=[0x82ab52,0x4b7e37,0x749943,0x9cb944][i%4]
    g.quad(stem,left,end,right,[0,1,0],c)
    g.quad(stem,right,end,left,[0,1,0],c)
  }
}

export function portico(f:Face,u:number,w:number,depth:number,name:string,h=4,c=chalk,bg='#164e78'){
  f.box(u,.21,depth*.5,w,.42,depth,0xc6b09c)
  f.stairs(u,depth,w,.42,1.02,0xddd3c2,3,0xac9f8f)
  f.box(u,h,depth*.5,w+.7,.44,depth+.5,c)
  f.box(u,h+.21,depth*.5,w+1,.1,depth+.7,silver)
  f.box(u,h-.27,depth*.5,w+.45,.13,depth+.36,0x927f6c)
  const panes=Math.max(1,Math.round(w*.73/4.81))
  const outset=name==='SANNASI C BLOCK'?.7:0
  f.box(u,h*.5,.22+outset/2,w*.73,h-.68,.35+outset,glass)
  f.panel(u,.42,.412+outset,w*.73,h-.74,white,F.door,panes)
  for(const s of [-1,1]){
    const x=u+s*(w*.5-.56)
    f.box(x,h*.5,depth-.44,.55,h,.55,c)
    f.box(x,.67,depth-.44,.74,.58,.74,0x93887f)
    f.box(x,h-.44,depth-.44,.8,.3,.8,c)
  }
  if(name)f.sign(name,u,h,depth+.39,Math.min(w-.42,name.length*.43+2),.91,bg)
}

// Tower facing the arch gate. The narrow west elevation has five windows and
// twin pediments. The longer sides break for an ornamental central panel.
export function university(fs:Face[],near:Batch,h:number) {
  // Trim elevations from the six-view fit. The uppermost section
  // includes the frieze, dentils and top coping above the windows.
  const bands=[0,15.3,31.6,48.1,h]
  const base=bands[1]
  fs.forEach((f,i)=>{
    const w=f.width,m=w*.5
    const d=f.in(near)
    const bays=i===0?5:i===1||i===2?9:5
    const pitch=(w-5)/(bays+(bays>=9?1.59:.44))
    f.panel(m,-.08,0,w,h+.08,shell,F.stone,w/10,h/8)
    for(let tier=0;tier<4;tier++){
      const level=bands[tier],height=bands[tier+1]-level
      const count=tier===0&&i===1?12:bays
      for(let j=0;j<count;j++){
        const gap=bays>=9? (j<5?-.75:.75)*pitch:0
        const x=tier===0&&i===1?3+(w-6)*(j+.5)/count:m+(j-(bays-1)*.5)*pitch+gap
        if(i===0&&tier===0)continue
        if(i===2&&tier===0&&Math.abs(x-m)<8)continue
        const bay=tier===0&&i===1?(w-6)/count:pitch
        f.panel(x,level+.52,.09,bay*.83,height-1.06,0xfff2e1,F.arch)
        if(!tier)photograph(f,i===2?P.lobbyGlass:P.arch,x,level+.52,.112,bay*.83,height-1.06)
        for(const s of [-1,1])d.box(x+s*bay*.305,level+height*.465,.12,.14,height*.84,.2,cream)
        d.box(x,level+.48,.19,bay*.78,.16,.42,cream)
        d.box(x,level+height-.62,.17,.31,.38,.31,cream)
      }
      f.box(m,level+.14,.1,w+.34,.33,.48,0xe6d4c2)
      d.box(m,level+.27,.23,w+.32,.11,.49,chalk)
      d.box(m,level-.08,.14,w+.22,.1,.36,0xb6a797)
      if(tier>=2&&bays>=9){
        const mid=m+(bays===9?.5*pitch:0)
        f.panel(mid,level+height*.5-4,.145,8,8,0xffe1cf,tier===2?F.crest:F.rosette)
      }
    }
    const broad=i===1||i===2
    photograph(f,broad?P.university:P.west,m,base,.26,w,h-base-.24)
    // Deep returns on the arched side jambs interrupt the flat relief.
    const centers=broad?[.122,.196,.270,.345,.419,.646,.743,.838,.927]:[.229,.366,.5,.633,.77]
    const radius=broad?.022:.029
    for(let j=0;j<3;j++)for(const center of centers){
      const y=bands[j+1],upper=bands[j+2]-y
      for(const s of [-1,1])
        d.box(w*(center+s*radius),y+upper*.487,.29,.13,upper*.755,.15,0xe9e0d9)
      d.box(w*center,y+upper*.071,.31,w*radius*2.37,.24,.31,0xf4ebe0)
    }
    if(i===1)bankGallery(f,near)
    if(i===0||i===3||i===4)photograph(f,P.oculus,m,h-1.8,.32,w,1.48,Math.round(w/3.39))
    for(const side of [-1,1]){
      const x=m+side*(m-1.4)
      f.box(x,h*.5,.06,1.65,h,.19,0xf5dbcc)
      d.box(x+side*.82,h*.5,.15,.16,h,.24,cream)
      d.box(x-side*.82,h*.5,.15,.16,h,.24,cream)
      d.panel(x,h*.59,.22,1.84,2.55,0xffe1d4,F.rosette)
    }
    f.box(m,h-.38,.05,w+.55,.64,.77,cream)
    f.box(m,h+.18,.18,w+1,.26,1.01,0xdfd2be)
    f.box(m,h+.39,.18,w+1,.17,1.06,0x908c89)
    d.box(m,h-.87,.1,w+.24,.25,.5,0xd5bfaa)
    for(let u=.45;u<w-.2;u+=1.55)d.box(u,h-.56,.51,.32,.58,.31,cream)
    d.box(m,.59,.12,w,.93,.34,0xc2ad99)
  })

  const front=fs[0],m=front.width*.5
  const d=front.in(near)
  // Terraced ceremonial approach, twin marble pediments, brass doors.
  front.box(m,.8,3.4,front.width+.2,1.6,6.8,0xd0b199)
  front.stairs(m,6.8,25,1.6,4.5,0xc07d59,10,0xe7cca4)
  d.stairs(m,6.82,4.8,1.63,4.5,0xe8d7b9,10)
  front.box(m,7.61,2.88,front.width+.5,.93,6.39,cream)
  front.box(m,7.97,2.88,front.width+.85,.24,6.67,0xddba86)
  front.box(m,7.08,2.88,front.width+.24,.18,6.28,shadow)
  for(const s of [-1,1]){
    const x=m+s*8.46
    front.gable(x,8.09,6.23,17,2.85,cream)
    d.gable(x,8.21,6.25,14,2.31,0xd6ab7d)
    d.gable(x,8.27,6.27,13.3,2.05,0xf1d7ad)
    d.panel(x,8.6,6.29,1.45,1.45,0xfde7cd,F.rosette)
    d.box(m+s*13,.99,9.16,1,2.16,5.35,cream)
    d.box(m+s*13,2.07,9.16,1.13,.12,5.4,chalk)
    for(const x of [2,6,12,16])planter(d,m+s*x,1.6,6.17,.86)
    for(const z of [7.2,9.2,11.2])planter(d,m+s*13,2.13,z,.82)
    for(const off of [2,6,12,16]){
      const p=m+s*off
      front.box(p,4.31,5.33,.84,5.58,.84,cream)
      d.box(p,1.98,5.33,1.2,.78,1.2,0xd6bf9f)
      d.box(p,6.71,5.33,1.26,.52,1.26,chalk)
      d.box(p,6.36,5.33,1.04,.12,1.04,gold)
    }
  }
  for(let j=-2;j<=2;j++){
    d.box(m+j*6.74,3.91,.46,5.8,4.63,.29,gold)
    d.panel(m+j*6.74,1.6,.64,5.45,4.42,white,F.door)
    if(j===0)photograph(front,P.ceremonial,m,1.6,.67,6.53,4.85)
  }
  entryCourt(front,near)
  d.box(m,-.013,16.86,27.11,.144,11.7,0xc48b6a)
  for(let i=-5;i<=5;i++){
    d.box(m+i*2.42,.063,16.86,.08,.012,11.65,0xdcb58f)
    d.box(m,.063,16.86+i*1.12,26.94,.011,.075,0xdcb58f)
  }
  front.sign('SRM INSTITUTE OF SCIENCE AND TECHNOLOGY',m,7.58,6.29,24,1.05,'#f5dfba','#5b4335')

  const lib=fs[2],x=lib.width*.5
  lib.box(x,4.7,.94,17.6,9.4,2.3,0x8c9dae)
  lib.panel(x,.3,2.12,15.87,8.33,white,F.glass,2,1)
  lib.panel(x,.37,2.19,12.1,3.44,white,F.door,2,1)
  lib.sign('SRM Central Library',x,4.46,2.28,13.55,1.24,'#b9cdd2','#0b3152')
  lib.stairs(x,2.06,15.22,.4,.94,0x343a46,3,0x68697b)
  lib.box(x,.055,5.85,26.8,.11,7.5,0xae7059)
  photograph(lib,P.libraryDoors,x,.403,2.243,12.15,3.41)
  photograph(lib,P.library,x,3.82,2.32,13.68,1.39)
  libraryTerrace(lib,near)
  const ld=lib.in(near)
  // Scene 220b. A wide box surround frames two sets of glass doors below
  // a clerestory. The returns are deep enough to shade the glass in profile.
  lib.box(x,9.04,2.58,17.97,.9,1.27,0xa2b8ca)
  lib.box(x,5.95,2.16,.98,6.03,.14,0xa6bac6)
  ld.box(x,5.18,2.37,14.11,.092,.41,0x7c99af)
  ld.box(x,3.79,2.34,14.09,.062,.36,0x334e6b)
  for(let j=-6;j<=6;j++)ld.drum(x+j*.959,3.723,2.47,.06,.06,.07,0xfff4d8,8)
  for(let i=-5;i<=5;i++)ld.box(x+i*1.494,9.03,3.221,.016,.875,.019,0x465866)
  for(const s of [-1,1]){
    lib.box(x+s*8.21,4.37,2.56,1.52,8.74,1.27,0x91a9bb)
    ld.box(x+s*7.51,4.37,2.54,.14,8.7,1.32,0x506073)
    for(let j=1;j<=6;j++)ld.box(x+s*8.21,.44+j*1.264,3.198,1.5,.02,.012,0x50667b)
    for(let j=1;j<=3;j++)ld.box(x+s*(.52+j*1.72),6.92,2.162,.048,3.25,.065,0x374858)
    // Slender solid steel pull bars in front of the actual door photograph.
    for(const j of [-1,1]){
      const h=x+s*3.07+j*.105
      ld.drum(h,1.23,2.417,.021,.85,.021,0xe2e7ef,8)
      for(const y of [1.31,2.00])ld.box(h,y,2.32,.037,.031,.18,0x768494)
    }
    ld.box(x+s*10.49,.21,3.55,4.25,.54,1.32,0x9b7c61)
    ld.box(x+s*10.49,.47,3.55,4.36,.12,1.46,0xcab6a0)
    for(let j=-2;j<=2;j++)planter(ld,x+s*10.49+j*.78,.53,3.55,.85)
    // A ball-finial guard borders the stone beds, below knee height.
    for(const rim of [5.86,6.95]){
      for(let j=0;j<5;j++){
        const z=4.98+j*1.085
        ld.drum(x+s*rim,.132,z,.033,.28,.033,silver,8)
        ld.drum(x+s*rim,.409,z,.046,.058,.028,0xe4e6e2,8)
      }
      for(const h of [.21,.348])ld.box(x+s*rim,h,7.15,.041,.04,4.34,0x90999c)
    }
    for(const z of [4.98,9.32])for(const h of [.21,.348])ld.box(x+s*6.41,h,z,1.09,.04,.041,0x929ca3)
  }
  for(let j=0;j<3;j++){
    const x=14+j*5
    front.drum(x,h,-16,1.84,1.85,1.68,0x828f95)
    d.drum(x,h+1.85,-16,1.71,.21,1.48,0xabb5bd)
  }
  front.box(m,h+1.16,-27,10,2.32,6.8,0xb4b8b8)
}

const blueWhite=0xf1f6ff, yellow=0xffc516, red=0xe43550, navy=0xd0eaff
export function techPark(fs:Face[],near:Batch,h:number) {
  // The podium steps are set back between the projecting stair wings.
  const c=fs[4],m=c.width*.5, d=c.in(near)
  // Match the upper glazing and mullions to the rectified 289f panel.
  // The ground-floor canopy and playable entrance stay at fixed elevations.
  const canopy=14.55, elevation=(row:number)=>h-(h-canopy)*row/512
  const top=elevation(17), bottom=elevation(469)
  const glassMid=(top+bottom)/2, glassHeight=top-bottom
  c.panel(m,0,.12,c.width,h,blueWhite,F.panel,5,7)
  c.box(m,h/2,1,25.7,h,2.5,yellow)
  c.panel(m,bottom,2.27,16.16,glassHeight,navy,F.glass,3,7)
  for(const s of [-1,1]){
    c.box(m+s*4.08,glassMid,2.34,.22,glassHeight,.19,yellow)
    c.panel(m+s*10.92,.55,2.28,4.02,h-2.3,0xffca18,F.window,1,15)
  }
  for(const row of [98,182,267,351,436])c.box(m,elevation(row),2.33,16.16,.24,.23,yellow)
  c.box(m,h+.24,-.3,30.88,.55,8.8,red)
  c.box(m,h+.55,-.3,31.2,.24,9.18,yellow)
  c.box(m,14.08,4.12,18.34,.56,4.98,red)
  c.box(m,14.45,4.13,18.77,.24,5.2,yellow)
  c.panel(m,3.52,2.39,15.68,10.1,0xf3d596,F.glass,2,1)
  c.panel(m,3.54,2.48,10.92,3.38,white,F.door,2,1)
  c.sign('Computing Lab',m-2.73,7.37,2.65,4.65,.65)
  c.sign('Lecture Hall',m+2.73,7.37,2.65,4.65,.65)
  c.sign('S R M',m,elevation(410),2.51,4.88,1.49,'#124f74')
  c.sign('Tech Park',m,elevation(425),2.52,7.78,1.34,'#124f74')
  photograph(c,P.tech,m,canopy,2.74,25.73,h-canopy)
  photograph(c,P.foyer,m,3.55,2.43,15.61,10.08)
  photograph(c,P.blue,m,9.34,2.46,15.61,4.29)
  for(const side of [-1,1]){
    const u=m+side*14.91
    photograph(c,P.stairs,u,3.47,.17,4.15,h-3.47,side===1?-1:1)
    for(let i=0;i<3;i++){
      c.box(m+side*(12.89+i*.093),h*.5,2.49,.067,h,.54,yellow)
    }
    d.box(m+side*4.08,glassMid,2.79,.19,glassHeight,.18,yellow)
  }
  for(const u of [-8.08,8.08])d.box(m+u,glassMid,2.84,.089,glassHeight,.14,0xe7aa18)
  for(const off of [-7.75,-2.58,2.58,7.75]){
    const left=d.pt(m+off-.043,0,2.38),right=d.pt(m+off+.043,0,2.38)
    const anchor=new Face(near,[left[0],left[2]],[right[0],right[2]])
    const a=anchor.pt(0,17.48,0),b=anchor.pt(.086,17.48,0),p=anchor.pt(0,14.48,4.08),q=anchor.pt(.086,14.48,4.08)
    near.quad(p,q,b,a,[0,.81,.58],0x4a3031)
    near.quad(a,b,q,p,[0,-.81,-.58],0x4a3031)
  }
  for(let i=-3;i<=3;i++)d.box(m+i*2.52,8.81,2.53,.15,10.51,.13,gold)
  c.box(m,1.71,1.72,31,3.58,3.44,0xb2aaa3)
  c.stairs(m,3.43,28,3.5,6.52,0xb4b8b9,20,0xe3e4e1)
  for(const s of [-1,1]) {
    d.box(m+s*14.48,1.85,3.68,1.28,3.7,1.5,silver)
    for(let j=0;j<10;j++) {
      const y=3.5-.35*j
      planter(d,m+s*13.56,y,3.56+.652*j,.81)
    }
  }
  // Inset dark-blue curtain walls on the flanking towers.
  for(const [i,dir] of [[2,1],[8,-1]]){
    const f=i===8?new Face(fs[8].geo,fs[7].a,fs[8].b):fs[i]
    const s=f.in(near)
    const w=f.width
    const mid=w*.5
    const width=w*.76
    const u=mid-dir*w*.1
    f.panel(mid,0,.07,w,h,white,F.panel,3,6)
    f.panel(u,0,.12,width,h-8.25,navy,F.glass,2,6)
    f.box(mid+dir*w*.392,h/2,.16,w*.146,h,.44,red)
    f.panel(mid+dir*w*.392,0,.42,w*.148,h,red,F.window,1,15)
    f.panel(u,h-8.12,.12,width,7.9,white,F.window,i===2?3:2,2)
    photograph(f,i===2?P.wingLeft:P.wingRight,mid,0,.45,w,h-.08)
    for(let j=-2;j<=2;j++)s.box(u+j*width*.176,h*.19,.34,.24,h*.38,.46,white)
    for(const a of [-1,1]) f.box(u+a*width*.5,h/2,.22,.4,h,.48,blueWhite)
    f.box(mid,h+.04,0,w+.51,.19,1.21,0x98a4af)
  }
}

// Globe and stepped base on the raised forecourt by the auditorium.
function globe(f:Face,u:number,y:number,z:number){
  f.drum(u,y,z,1.36,.28,1.35,0x7a7f7d,18)
  f.drum(u,y+.28,z,1.22,.85,.8,chalk,18)
  f.drum(u,y+1.13,z,.8,.12,.88,teal,18)
  f.drum(u,y+1.25,z,.65,.54,.24,gold,12)
  const lat=16,lon=32
  // Longitude zero is centred on India. Abstract ochre enamel land masses.
  const patches=[
    [-58,48,29,19],[-58,8,23,34],[-71,16,23,14],[-37,23,11,10],
    [-12,45,52,19],[21,40,43,28],[5,22,24,12],[-1,15,8,13],
    [26,13,9,13],[36,-3,17,6],[57,-24,16,14],[106,-16,14,26],
    [132,48,34,24],[152,29,18,12],[-146,-12,17,31],[-114,53,14,16]
  ]
  const point=(i:number,j:number)=>{
    const a=(i/lon-.5)*Math.PI*2,b=(j/lat-.5)*Math.PI
    const r=1.36*Math.cos(b)
    return f.pt(u+r*Math.sin(a),y+3.03+1.36*Math.sin(b),z+r*Math.cos(a))
  }
  const [cx,cy,cz]=f.pt(u,y+3.03,z)
  for(let j=0;j<lat;j++)for(let i=0;i<lon;i++){
    const a=((i+.5)/lon-.5)*360,b=((j+.5)/lat-.5)*180
    const land=patches.some(([x,t,w,h])=>((x-a)/w)**2+((t-b)/h)**2<1)
    const [x,e,v]=point(i+.5,j+.5)
    f.geo.quad(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),
      [(x-cx)/1.36,(e-cy)/1.36,(v-cz)/1.36],land?0xeab958:0x1986bf)
  }
}

export function auditorium(fs:Face[],near:Batch,h:number) {
  // The two projecting blue entrance towers, pediment and gilt upper windows.
  for(const i of [1,3,5,7,9]){
    const f=fs[i], d=f.in(near)
    const w=f.width,m=w*.5
    if(i===3||i===7){
      f.box(m,h*.58,.21,w+.3,h*1.16,.83,teal)
      f.panel(m,2.56,.65,w*.74,h*.92,chalk,F.arch)
      for(const s of [-1,1]){
        f.box(m+s*(m-.22),h*.58,.53,.6,h*1.16,.72,chalk)
        d.box(m+s*(m-.22),h*1.16-.45,.68,.96,.8,.85,gold)
      }
      f.box(m,h*1.16,.44,w+1,.48,1.22,chalk)
      f.gable(m,h*1.16+.2,1.05,w+1,2.34,chalk)
      f.gable(m,h*1.16+.4,1.09,w-.28,1.7,teal)
      continue
    }
    const bays=Math.round(w/3.8)
    f.panel(m,.08,.051,w,h*.34,0x7babc3,F.stone,w/4,1)
    f.panel(m,h*.34,.07,w,h*.44,cream,F.auditorium,bays)
    f.panel(m,h*.8,.08,w,h*.19,cream,F.balcony,Math.round(w/4))
    for(let j=0;j<=bays;j++){
      const x=w*j/bays
      f.box(x,h*.4,.17,.42,h*.81,.49,chalk)
      d.box(x,h*.74,.22,.6,.34,.61,gold)
      if(j!==bays)d.panel(x+w/(2*bays),1.3,.12,w/bays*.82,3.11,white,i===5?F.door:F.arch)
    }
    for(const y of [.34,.77,1]) f.box(m,h*y,.21,w+.34,.3,.93,cream)
  }
  const f=fs[5],m=f.width*.5
  f.box(m,.58,3.83,51,1.16,7.61,0xd8c3a9)
  f.stairs(m,7.56,30,1.16,2.75,0xe1c497,7,cream)
  f.gable(m,h+.1,.68,11,2.54,chalk)
  f.gable(m,h+.2,.73,9.8,2.06,0xd8c7a2)
  globe(f,m,1.16,5.62)
  for(const s of [-1,1]){
    f.box(m+s*3.48,1.4,5.67,3.45,.49,2.04,0x8f796b)
    f.box(m+s*3.48,1.66,5.67,3.51,.12,2.12,0xd2c1a6)
    for(let j=0;j<4;j++)planter(f.in(near),m+s*(2.17+j*.87),1.72,5.67,.84)
  }
  f.sign('T. P. GANESAN AUDITORIUM',m,h*.91,.8,17.6,1.46,'#f9f2e2','#225779')
  for(const s of [-1,1]){
    const d=f.in(near)
    for(const x of [15.13,19.77,24.3]){
      d.box(m+s*x,1.78,7,.69,1.21,.72,cream)
      d.box(m+s*x,2.39,7,.84,.11,.87,chalk)
      d.drum(m+s*x,2.45,7,.18,.38,.31,white,8)
      d.drum(m+s*x,2.83,7,.31,.22,.09,white,8)
    }
    d.box(m+s*19.75,1.83,7,9.55,.19,.57,chalk)
    d.box(m+s*19.75,1.27,7,9.6,.24,.79,teal)
    for(let i=0;i<25;i++)d.box(m+s*(15.1+i*.38),1.53,7,.17,.57,.18,cream)
  }
}

export function school(f:Face,h:number,name:string,bio=false) {
  const w=f.width, m=w*.5
  const center=bio? w*.51:w*.44
  const side=(w-center)/2
  f.panel(m,0,.09,w,h,0xc2ccd2,F.panel,5,3)
  f.panel(m,0,.16,center,h-1,bio?0xbee3ec:0xb1eedb,F.glass,3,3)
  for(const s of [-1,1]){
    const x=m+s*(center/2+side/2)
    f.box(x,h*.5,.28,side,h,.64,0xbac7cf)
    f.panel(x,0,.62,side-.2,h,0xa8b4bd,F.panel,2,2)
    if(!bio){
      f.panel(x,h*.42,.69,side-1.5,h*.47,0xb9dcd7,F.glass,1.5,1)
      f.panel(x,.5,.71,side-1.52,2.74,glass,F.glass,1.5,.5)
      for(let i=0;i<9;i++)f.box(x,h*(.44+i*.052),.89,side-1.58,.31,.36,silver)
    }
    f.box(m+s*(m-.72),h*.5,.41,1.44,h+.34,1,bio?red:chalk)
    f.box(m+s*center*.5,h*.5,.55,.55,h,.51,0xd3e0e2)
  }
  f.box(m,h*.39,.47,center,.36,.51,bio?white:yellow)
  f.box(m,h,.24,w,.66,.79,0xd0dadd)
  f.sign('S R M',m,h*.705,.37,4.1,1.25,'#185364')
  f.sign(name,m,h*.64,.39,Math.min(center-.2,name.length*.76+2.21),1.3,'#185364')
  portico(f,m,Math.min(15,center),4.92,'',4.2,silver)
  if(name==='School of Management')f.sign('SRM  FACULTY OF MANAGEMENT',m,4.22,5.33,14.17,.92,'#414753')
  if(name==='School of Architecture'){
    f.sign('SRM  SCHOOL OF ARCHITECTURE AND INTERIOR DESIGN',m,4.22,5.33,14.3,.95,'#414753')
    for(const s of [-1,1]) {
      f.drum(m+s*6.94,3.06,4.48,.45,.88,.78,chalk)
      planter(f,m+s*5.8,.42,4.46,1.23)
    }
  }
}

export function medical(fs:Face[],near:Batch,h:number,clinic:boolean) {
  const wingIndices=clinic?[8,14,90]:[31,27,24]
  for(const i of wingIndices){
    const f=fs[i]
    if(!f)continue
    const w=f.width,m=w*.5
    const d=f.in(near)
    const n=Math.max(2,Math.round(w/4))
    for(let j=0;j<=n;j++){
      const x=w*j/n
      const halfDoor=i===8?7.6:i===27?10.25:4.1
      const base=Math.abs(x-m)<halfDoor?(i===8?5.6:i===27?7.7:4.28):0
      f.box(x,(h+base)*.5,.44,.65,h-base+.24,1.11,0xe1ded2)
      d.box(x,h+.55,.45,.94,1.17,1.35,0xd6d1bf)
    }
    f.box(m,h+.96,.41,w+.72,.47,1.32,0xdbd4be)
    f.box(m,h-.2,.44,w+.8,.31,1.3,cream)
  }
  if(clinic){
    const f=fs[8],m=f.width*.5
    portico(f,m,19.54,7.12,'SRM GENERAL HOSPITAL',5.6,chalk)
    f.box(m,14.74,1.64,19.44,1.92,.33,white)
    f.sign('SRM Medical College Hospital',m,14.75,1.84,19.08,1.67)
    f.box(m,19.2,.88,4.33,4.33,.37,white)
    f.box(m,19.2,1.12,1.04,3.63,.19,0xd5202a)
    f.box(m,19.2,1.13,3.63,1.04,.19,0xd5202a)
    for(const i of [14,90]){
      const f=fs[i]
      portico(f,f.width/2,10,3.33,i===14?'OUTPATIENTS':'EMERGENCY',4.28,chalk,i===14?'#155882':'#c92737')
    }
  } else {
    const f=fs[27],m=f.width*.5
    portico(f,m,27.38,8.77,'SRM MEDICAL COLLEGE AND RESEARCH CENTRE',7.7,chalk)
    f.box(m,11.2,2.4,27.55,7.28,6.7,0xc6c1b5)
    f.panel(m,8.21,5.81,26.84,6.32,navy,F.glass,4,1)
  }
}

function shelter(f:Face,near:Batch,w:number,c:number,depth=3.97){
  // The metal roof bends down at the road. Three strips form its profile.
  const m=f.width/2,d=f.in(near)
  const profile=[[0,3.48],[depth*.6045,3.48],[depth*.8715,3.27],[depth,2.94]]
  const a=m-w*.5, b=m+w*.5
  for(let j=1;j<profile.length;j++){
    const [z,y]=profile[j-1],[Z,Y]=profile[j]
    const l=Math.hypot(Z-z,y-Y)
    const slope=(y-Y)/l
    const p=f.pt(a,y,z),q=f.pt(b,y,z),r=f.pt(b,Y,Z),s=f.pt(a,Y,Z)
    const nx=f.outward[0]*slope,nz=f.outward[2]*slope
    f.geo.quad(s,r,q,p,[nx,(Z-z)/l,nz],c,F.awning,w/2.78)
    f.geo.quad(p,q,r,s,[-nx,-(Z-z)/l,-nz],0xa19784,F.awning,w/2.78)
  }
  f.box(m,2.92,depth,w,.095,.095,0x576c62)
  const n=Math.max(1,Math.round(w/3.84))|1
  for(let i=0;i<=n;i++) {
    const x=a+.27+(w-.54)*i/n
    d.box(x,1.47,depth-.08,.069,3.05,.069,0x808687)
    d.box(x,2.88,depth*.49,.057,.09,depth-.03,0x545c63)
    d.box(x,3.15,depth*.59,.062,.54,.063,0x545c63)
    d.box(x,3.12,.19,.12,.65,.12,0x545c63)
    d.box(x,.15,depth-.08,.13,.37,.13,0x5d5f62)
  }
}

export function hostel(f:Face,near:Batch,h:number,levels:number,name:string,mural?:Face){
  const w=f.width,m=w*.5
  const d=f.in(near)
  if(mural){
    const x=mural.width*.5
    mural.panel(x,.14,.19,mural.width,h-.14,0xeef2f1,F.mural)
    photograph(mural,P.mural,x,.14,.24,mural.width,h-.14)
    for(let j=0;j<6;j++){
      const u=3.83+j*(w-7.66)/5
      f.box(u,h*.5,.88,3.72,h,1.94,0x9aa7a6)
      f.panel(u,0,1.87,3.65,h,0xdce3e1,F.mesh,1,4)
      for(const s of [-1,1])d.box(u+s*1.86,h*.5,1.88,.23,h,.46,0xf1f1ea)
    }
    portico(f,m,8.7,2.34,'SANNASI C BLOCK',3.37,cream)
    return
  }
  const firstYear=name==='Malligai'
  if(firstYear||name==='Adhiyaman'){
    residenceElevation(f,near,h,levels,firstYear)
    if(firstYear)return
  }else{
    for(const s of [-1,1]){
      const x=m+s*w*.29
      const t=w*.205
      for(const p of [x-t*.5,x+t*.5]){
        f.box(p,h*.5,.47,1.41,h,1.07,0xd5bc93)
        d.panel(p,0,1.024,1.4,h,0xd5bc93,F.stone,1,levels)
        photograph(f,P.ochre,p,0,1.05,1.4,h,1,levels)
      }
      f.box(x,h-.23,.48,t+1.3,.88,1.1,0xd6b78f)
      for(let j=1;j<levels;j++) d.box(x,h*j/levels,.54,t,.19,1.1,chalk)
      f.box(m+s*w*.127,h*.5,.4,w*.08,h,.96,0xd8dedc)
      d.panel(m+s*w*.127,.32,.89,w*.08,h-.32,0xf2f6f5,F.stone,1,levels)
      photograph(f,P.siding,m+s*w*.127,.32,.91,w*.08,h-.32,1,levels)
      photograph(f,P.room,x,0,.46,t-1.42,h,2,levels)
    }
  }
  const depth=name==='Paari'?3.21:name==='Kaari'?2.17:3.97
  shelter(f,near,w,0x7aa47c,depth)
  const door=Math.min(w*.161,6.14)
  const title=name.toUpperCase()
  if(name!=='Adhiyaman'){
    hostelDoors(f,near,door)
    d.stairs(m,1.21,door+.58,.32,.84,0x736868,2,0xa98a6c)
    for(const a of [-1,1]){
      d.box(m+a*(door*.5+.23),1.52,.72,.23,3.16,1.48,0xb2986d)
      d.box(m+a*(door*.5+.35),1.47,.78,.14,.18,.07,0xdfb955)
      d.box(m+a*(door*.5+.74),2.4,.61,.47,.24,.39,0xfff1c3)
    }
    const nameWidth=Math.max(4.2,title.length*.44+.81)
    f.box(m,4.3,1.17,nameWidth+.14,1.07,.19,white)
    f.sign(title,m,4.3,1.29,nameWidth,.97,'#115b70')
  }
  // Centre the hanging sign between the two posts so the lettering is clear.
  const board=m+(name==='Adhiyaman'?0:door*.38)
  d.box(board,2.58,depth-.44,1.91,.35,.089,0x473927)
  d.sign(title,board,2.58,depth-.38,1.89,.33,'#493b30')
  for(const s of [-1,1])d.box(board+s*.85,2.84,depth-.44,.04,.21,.04,silver)
}

export function prayerHalls(f:Face,near:Batch,h:number){
  const w=f.width
  f.box(w*.5,h*.5,.1,w,h,.32,0x8cb0be)
  f.panel(w*.5,.01,.27,w,h,0x8cb0be,F.panel,7,1)
  f.box(w*.5,h+.08,.12,w+.22,.24,.91,0x44677b)
  shelter(f,near,w,0x9aabb3)
  for(const s of [-1,1]) {
    const m=w*.5+s*w*.24
    f.box(m,h*.5+.45,.48,4.33,h+.96,.81,0xa6c2c9)
    f.box(m,h+.98,.42,4.64,.21,1.34,0x456379)
    f.panel(m,.05,.94,2.38,h-.43,s<0?cream:gold,F.door)
    f.sign('PRAYER HALL',m,h+.68,.99,4.06,.59,'#195888')
    f.sign(s>0?'✝':'☪',m,h+.13,.99,4.06,.59,'#195888')
    for(const a of [-1,1]){
      const x=m+a*6.4
      f.panel(x,.84,.31,4.22,1.68,0x92bfce,F.window)
      f.box(x,2.55,.56,4.5,.09,.74,0xd4d8d5)
      f.box(m+a*2,h*.5,.87,.31,h,.42,0xdbe4e7)
    }
  }
}

export function shops(f:Face,near:Batch,java:boolean) {
  const palette=['#b23e29','#317c65','#273645','#7a384a','#e28719','#257994']
  const labels=['TEA & COFFEE','FRESH JUICE','SANDWICH','Google Food Park','DOSAI','MEALS']
  const n=Math.max(1,Math.round(f.width/6.8)),w=f.width/n
  const d=f.in(near)
  for(let i=0;i<n;i++) {
    const x=w*(i+.5)
    const j=i%labels.length
    f.panel(x,.15,.1,w-.11,3.14,0xa5aeb9,F.door)
    f.sign(labels[j],x,3.65,1.99,w-.15,.73,palette[j])
    if(j===3){
      const cards=[0xb6462d,0x54824e,0x27364d,0xd9ac31,0xba7445,0xa44468]
      for(let k=0;k<6;k++){
        const u=x+w*(k-2.5)/6
        d.box(u,2.93,1.94,w*.162,.72,.05,cards[k])
        for(let l=0;l<7;l++)d.panel(u,2.62+.088*l,1.97,w*(.106+.021*((l+k)%3)),.018,cream)
      }
    }
    d.box(x,1.04,.52,w*.65,.91,.53,0xbf9772)
    d.box(x,1.5,.54,w*.68,.07,.67,silver)
    d.box(i*w+.12,1.68,1.82,.17,3.36,.17,0x6c6f69)
  }
  f.box(f.width/2,3.58,.94,f.width,.76,2,0x655045)
  f.box(f.width/2,4.06,1,f.width,.12,2.4,0x414f59)
  if(java)f.sign('JAVA FOOD COURT',f.width*.5,4.87,1.94,13.8,1.48,'#214734')

}

export function shrine(f:Face,name:string,h:number) {
  const w=f.width,m=w*.5, stone=0xaab7be
  f.panel(m,0,.08,w,h,stone,F.stone,3,.71)
  f.panel(m,.06,.19,w*.42,h-.31,0x8e7051,F.door)
  for(let j=0;j<=24;j++)f.box(m+w*.42*(j/24-.5),h*.5,.34,.091,h,.1,brass)
  for(const s of [-1,1]){
    f.box(m+s*w*.24,h/2,.18,.76,h+.72,.88,stone)
    f.drum(m+s*w*.24,h+.35,.18,.48,.64,.1,gold,8)
  }
  for(let j=0;j<5;j++){
    const y=h+j*.98,r=5.6-j*.78
    f.box(m,y+.38,-3.5,r,.89,r*.76,0xc6a681)
    f.box(m,y+.85,-3.5,r+.4,.14,r*.76+.28,0xb15f43)
    for(let i=0;i<4;i++)f.drum(m+(i-1.5)*r*.237,y+.17,-3.5+r*.39,.16,.62,.11,cream,6)
  }
  f.drum(m,h+4.85,-3.5,1.19,1.09,.24,gold)
  f.drum(m,h+5.94,-3.5,.26,.61,.03,brass)
  f.sign(name,m,h+.03,.49,Math.min(w-1,7.6),.88,'#833e35','#ffe8b9')
}

// Ground plus nineteen residential floors, with recessed peach bays and strips of
// timber screens interrupted by the white structural grid.
export function newHostel(fs:Face[],near:Batch,h:number){
  for(const f of fs){
    const d=f.in(near),m=f.width*.5,n=Math.round(f.width/4.03),step=f.width/n
    f.panel(m,-.05,0,f.width,h+.05,0xffdfcf,F.window,n,20)
    photograph(f,P.room,m,0,.075,f.width,h,n,20)
    f.box(m,h,.07,f.width+.68,.96,.72,chalk)
    f.box(m,.31,.08,f.width+.22,.62,.42,shadow)
    for(let i=0;i<=n;i++){
      const x=i*step
      if(i%2===0||i===n)f.box(x,h*.5,.19,.63,h,.51,chalk)
      if(i===n)break
      for(let j=2+(i*7)%6;j<19;j+=8){
        if((i+2)%5>1)continue
        const y=j*h/20
        f.panel(x+step*.5,y,.29,step-.45,h*.09,0xc0845c,F.mesh,1,2)
        for(let k=0;k<5;k++)d.box(x+step*(k+1)/6,y+h*.045,.38,.14,h*.09,.14,0x916143)
      }
    }
    for(let j=1;j<20;j++)d.box(m,j*h/20,.24,f.width,.24,.49,chalk)
  }
  const f=fs[0],d=f.in(near),m=f.width*.5
  f.box(m,2.36,.45,15,4.72,1.15,glass)
  f.panel(m,.30,1.04,10,3.05,white,F.door,2)
  f.sign('N BLOCK',m,4.11,1.06,5.28,.98)
  f.stairs(m,1.04,10,.30,.84,shadow,2,silver)
  f.box(m,6.43,3.14,20.3,.29,6.6,0xd8dad9)
  f.box(m,6.18,6.23,20,.23,.36,silver)
  for(let i=-6;i<=6;i++)d.box(m+i*1.58,6.21,3.1,.16,.24,6.58,white)
  for(const s of [-1,1])for(const i of [6.32,9.45]){
    f.drum(m+s*i,0,6,.13,6.29,.13,chalk)
    planter(d,m+s*i,0,5.15,.92)
  }
}

export function extension(f:Face,near:Batch,h:number){
  const w=f.width,m=w*.5,d=f.in(near),orange=0xe28245
  f.panel(m,0,0,w,h,0xf5cfb3,F.window,9,15)
  f.panel(m,2,.09,w*.78,h-2,0xfee7d7,F.bronze,4,7)
  for(const s of [-1,1]){
    const x=m+s*w*.429
    f.box(x,h*.5,.29,w*.144,h,.77,orange)
    f.panel(x,1,.7,w*.128,h-1,0xf59150,F.window,1,15)
    f.box(m+s*w*.354,h*.5,.41,.52,h,1.55,orange)
    for(let j=1;j<15;j++)d.box(x,h*j/15,.62,w*.143,.24,.58,0xcd6e38)
    f.box(m+s*11.68,2.5,1.04,1.96,5,2.34,orange)
  }
  f.panel(m,.12,.14,21.65,6.54,0x533f31,F.bronze,3,1)
  f.panel(m,1.94,.18,14.38,3.66,0xe8d5c1,F.door,3)
  for(let i=-4;i<=4;i++)d.box(m+i*2.61,(h+6)/2,.22,.083,h-6,.14,0x382c27)
  for(let i=0;i<36;i++){
    const a=i*Math.PI/36,b=(i+1)*Math.PI/36
    const p=(t:number,r:number,z:number)=>f.pt(m+r*Math.cos(t),5+(r-4.18)*Math.sin(t),z)
    const A=p(a,12.66,2.21),B=p(b,12.66,2.21),C=p(b,10.7,2.21),D=p(a,10.7,2.21)
    f.geo.quad(A,B,C,D,f.outward,orange)
    f.geo.quad(A,p(a,12.66,.24),p(b,12.66,.24),B,[0,1,0],orange)
    f.geo.quad(C,p(b,10.7,.24),p(a,10.7,.24),D,[0,-1,0],0xc46837)
  }
  f.stairs(m,.16,21.5,1.94,4.16,0x4a4540,12,0x95918a)
  f.box(m,h+.32,.64,w+2.16,.68,4.42,0x463d39)
  f.box(m,h+.66,.68,w+2.35,.11,4.49,cream)
}

export function vendhar(fs:Face[],near:Batch){
  for(const f of fs){
    const m=f.width*.5,d=f.in(near),w=f.width,n=Math.max(2,Math.round(w/5))
    f.panel(m,0,0,w,9,cream,F.office,n,2)
    f.box(m,.56,.17,w+.67,1.12,.57,0xe4d6bd)
    for(const y of [1.13,4.53,8.1,8.81,9.46]){
      f.box(m,y,.35,w+1.52,.22,.88,chalk)
      d.box(m,y-.16,.3,w+1.38,.11,.74,0xdfd3b8)
    }
    for(let i=0;i<=n;i++){
      const x=w*i/n
      f.drum(x,.6,.42,.38,7.45,.28,chalk,8)
      for(const y of [1.23,7.57,7.81])d.drum(x,y,.42,.45,.21,.43,cream,8)
      f.box(x,9.17,.37,.47,.76,.48,chalk)
      for(let j=1;j<9&&i<n;j++)d.box(x+j*w/(9*n),9.13,.4,.095,.64,.12,chalk)
    }
  }
  const f=fs[1],m=f.width*.5,d=f.in(near)
  f.box(m,3.27,.61,f.width,6.54,1.34,cream)
  f.sign('VENDHAR SQUARE',m,4.09,1.31,f.width*.87,1.06,'#fff6dd','#ad7927')
  f.sign('A Place of Joyousness',m,3.02,1.31,7.08,.68,'#fff6dd','#328476')
  for(const s of [-1,1]){
    d.box(m+s*(m-.37),3.19,1.34,.4,6.43,.44,chalk)
    const x=m+s*(m-1.04)
    for(let j=0;j<4;j++)f.box(x,9.77+j*.54,-.64,2.82-j*.56,.56,2.82-j*.56,chalk)
    f.drum(x,11.7,-.64,.33,.97,.04,gold)
  }
  f.box(m,9.98,-1,3.56,2.04,2.83,0x554638)
  f.box(m,11,-1,3.79,.28,3.08,cream)
  f.drum(m,11.1,-1,.81,1.78,.61,gold)
  f.drum(m,12.88,-1,.61,1.48,.78,gold)
  f.drum(m,14.36,-1,.76,.48,.28,gold)
  f.drum(m,14.84,-1,.3,.58,.36,gold)
  f.drum(m,15.42,-1,.36,.19,.1,gold)
}
