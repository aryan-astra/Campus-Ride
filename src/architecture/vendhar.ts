import {solid} from '../motion'
import {Batch,Face} from './geometry'
import {Finish as F} from './material'

const chalk=0xfaf8f0, ivory=0xf1ede2, trim=0xd5cfc1, reveal=0x988e82
const metal=0xc1c9c9, frame=0x575c60, granite=0x643e34, brass=0xb28545

function post(f:Face,u:number,d:number,r:number){
  const [x,,z]=f.pt(u,0,d)
  solid(x,z,r)
}

// Both videos show a pink tile strip adjoining the scalloped plaza. Keep the
// walking surface below the first tread and the road free of podium geometry.
function pavement(f:Face,depth:number){
  const w=f.width
  f.geo.quad(f.pt(0,.026,depth),f.pt(w,.026,depth),f.pt(w,.026,0),f.pt(0,.026,0),
    [0,1,0],0xd69f84,F.panel,w/1.08,depth/1.95)
  for(const d of [.28,depth-.16])f.box(w*.5,.023,d,w,.016,.12,0x874d43)
}

function cornice(f:Face,n:Face,base:number,teeth=false){
  const w=f.width,m=w*.5
  f.box(m,base,.15,w+.96,.24,.69,ivory)
  f.box(m,base+.19,.17,w+1.24,.15,.91,chalk)
  n.box(m,base-.154,.13,w+.72,.067,.55,trim)
  n.box(m,base+.06,.23,w+1.06,.072,.67,reveal)
  if(teeth){
    const count=Math.round(w/.42)
    for(let i=0;i<count;i++)n.box((i+.5)*w/count,base-.225,.29,.24,.21,.3,chalk)
  }
}

function glass(f:Face,u:number,bottom:number,d:number,w:number,h:number,tint:number){
  // Sample one pane per opening, independent of the decorative stone surround.
  f.panel(u,bottom,d,w,h,tint,F.glass,.2,.2)
}

function light(f:Face,u:number,y:number){
  f.box(u,y,.37,.094,.145,.43,frame)
  f.box(u,y-.042,.56,.265,.2,.145,0x292f36)
  f.panel(u,y-.121,.64,.207,.131,0xe4dfc7)
}

// View into the open stair door. The landing, dark granite and red bins
// carry through to the indoor gallery (Student Life 06:51–06:55).
function galleryDoor(f:Face,n:Face,u:number,w:number){
  const half=w*.5
  const first=.42
  f.stairs(u,first,w+.26,.32,.84,granite,3,0x9f7161)
  f.box(u,.16,-2.35,w,.32,5.54,0xc0a387)
  f.box(u,.332,-.03,w-.24,.024,.78,0xd3b472)
  f.box(u,1.9,-5.19,w,3.8,.16,0x4e4137)
  f.box(u,3.38,-2.58,w,.21,5.65,0x5b4830)
  f.box(u-half+.97,2.05,-4.8,1.89,3.3,.17,0x604532)
  f.stairs(u-half+1.01,-4.84,1.94,2.18,3.43,0x68493f,12,0x906551)
  for(const s of [-1,1]){
    f.box(u+s*(half-.1),1.85,-2.39,.24,3.45,5.39,0xdbd2be)
    f.box(u+s*(half-.17),1.67,.23,.17,2.7,.43,chalk)
    n.box(u+s*(half-.305),1.66,.147,.078,2.68,.25,metal)
    const x=u+s*(half-.469)
    glass(f,x,.34,.14,.344,2.64,0xb9aea0)
    n.box(x,2.953,.163,.368,.07,.08,metal)
    n.box(x,.412,.163,.368,.125,.08,frame)
    n.box(x-s*.172,1.67,.19,.042,2.7,.05,metal)
    const handle=x-s*.086
    n.drum(handle,1.25,.285,.026,.72,.026,metal,8)
    for(const y of [1.33,1.89])n.box(handle,y,.224,.04,.045,.135,metal)
  }
  for(const x of [u-half+.29,u-.452]){
    for(const j of [0,4,8,11]){
      const z=-1.53-j*3.43/12,y=.32+j*1.86/12
      n.drum(x,y,z,.027,1.01,.027,metal,7)
    }
    const rail=(a:number,b:number)=>n.pt(x+a,1.3+b,-1.44-b*3.43/1.86)
    n.geo.quad(rail(-.035,0),rail(.035,0),rail(.035,1.84),rail(-.035,1.84),f.outward,metal)
  }
  for(const x of [u+.025,u+1.38]){
    n.box(x,1.32,-1.69,.06,1.96,.08,metal)
    n.box(x,1.63,-2.54,.07,.077,1.75,metal)
    n.box(x,2.65,-2.64,.34,1.01,2.77,0xc2821b)
    n.box(x,1.251,-3.45,.252,1.894,1.023,0xe5a62a)
  }
  n.box(u+.702,3.098,-2.64,1.02,.182,2.74,0xd89721)
  n.box(u+.702,2.983,-2.376,1.011,.033,.202,0xffeac5)
  for(const y of [.365,.735,1.105])n.box(u+.715,y,-4.667,2.204,.046,.792,0x706253)
  for(let i=0;i<3;i++){
    const x=u+.45+i*.425
    n.drum(x,.32,-1.92,.155,.62,.194,0xb6222b,10)
    n.drum(x,.94,-1.92,.202,.08,.21,0x7b161d,10)
    n.drum(x,.367,-1.92,.165,.052,.168,0x732029,10)
    n.box(x,.756,-1.744,.114,.064,.036,0xc15a50)
    n.drum(x,1.02,-1.92,.176,.011,.176,0x2c2628,10)
  }
  // The face sits clear of the projecting ceiling and the marble lintel.
  f.box(u,3.489,.253,w-.71,.477,.408,0x645242)
  f.sign('VENDHAR SQUARE',u,3.489,.462,w-.77,.423,'#433933','#ffeec9')
}

// The fifth bay along the western wall lines up with the walking trigger at
// (171.51, -127.606). Keep its middle open through both the wall and doors.
function shops(f:Face,n:Face){
  const w=f.width,m=w/2,count=28,pitch=w/count
  const door=4
  pavement(f,3.31)
  f.panel(m,3.01,0,w,5.99,chalk,F.stucco,count,2)
  f.box(m,4.52,.051,w,.72,.19,ivory)
  n.box(m,4.85,.2,w,.089,.215,chalk)
  for(let i=0;i<count;i++){
    const u=(i+.5)*pitch
    const pane=pitch-.78
    if(i===door)galleryDoor(f,n,u,pitch)
    else{
      f.panel(u,0,0,pitch,3.01,chalk,F.stucco)
      f.box(u,.22,.085,pitch,.44,.28,ivory)
      glass(f,u,.85,.064,pane,2.16,i%4===2?0x706357:0x898178)
      f.box(u,.815,.155,pane+.17,.13,.29,chalk)
      n.box(u,.7,.097,pane-.046,.088,.22,trim)
      n.box(u,2.97,.107,pane,.095,.146,frame)
      n.box(u,.933,.117,pane,.078,.097,frame)
      if(i%4===2){
        n.box(u,2.957,.131,pane-.045,.051,.054,brass)
        for(let j=-1;j<=1;j++)n.box(u+j*1.23,2.932,.171,.064,.072,.065,0xe2bea2)
      }
      if(i===6)f.sign("Domino's",u,2.716,.13,2.72,.479,'#213343')
    }
    for(const s of [-1,1]){
      const x=u+s*pane*.5
      if(i!==door)n.box(x,1.913,.104,.079,2.083,.15,frame)
      n.box(x,3.54,.115,.091,.52,.136,trim)
    }
    if(i!==door){
      f.panel(u,3.247,.076,pane,.51,0x7c8185,F.mesh,1,.31)
      n.box(u,3.506,.094,pane,.054,.06,metal)
    }
    f.box(u,3.102,.15,pitch,.19,.33,chalk)
    n.box(u,3.234,.147,pane+.12,.08,.235,ivory)
    for(let j=-3;j<=3;j++)n.box(u+j*.5,3.097,.293,.136,.147,.14,ivory)
    // Upstairs dining room has continuous glazing with slender, pale frames.
    glass(f,u,5.19,.054,pane+.06,2.36,0xada69b)
    for(const x of [u-1.34,u+1.34])n.box(x,6.37,.104,.071,2.36,.101,metal)
    for(const y of [5.176,7.58])n.box(u,y,.11,pane+.27,.092,.22,ivory)
    if(i%3===2)light(n,u,4.152)
  }
  for(let i=0;i<=count;i++){
    const x=i*pitch
    f.box(x,2,.17,.64,4,.39,chalk)
    f.box(x,5.99,.127,.52,3.73,.33,chalk)
    n.box(x,2.013,.383,.434,3.55,.051,ivory)
    n.box(x,.276,.24,.713,.47,.444,ivory)
    n.box(x,.514,.233,.764,.084,.482,chalk)
    n.box(x,3.49,.36,.607,.582,.131,trim)
    n.panel(x,3.215,.43,.55,.55,chalk,F.rosette)
    n.box(x,7.458,.185,.649,.241,.459,ivory)
    post(f,x,.154,.349)
  }
  n.box(m,7.83,.201,w,.203,.181,trim)
}

function plaque(f:Face,n:Face){
  const w=f.width,m=w/2
  f.panel(m,0,0,w,9,chalk,F.stone,5,3)
  f.box(m,.368,.044,w,.738,.21,ivory)
  f.box(m,2.485,.085,w-1.79,2.12,.19,reveal)
  f.box(m,2.485,.17,w-1.88,2.028,.094,0xf6eedf)
  f.sign('VENDHAR SQUARE',m,2.858,.224,w-2.16,1.06,'#f6eedf','#986123')
  f.sign('A Place of Joyousness',m,1.977,.225,6.36,.72,'#f6eedf','#328476')
  for(const x of [.43,w-.43]){
    f.box(x,4.1,.13,.78,8.2,.34,chalk)
    n.box(x,2.23,.31,.476,3.46,.105,ivory)
    n.box(x,.23,.18,.89,.46,.453,trim)
    n.box(x,3.67,.17,.94,.34,.452,ivory)
    post(f,x,.085,.347)
  }
  n.box(m,4.867,.106,w,.191,.321,chalk)
  for(const x of [m-2.053,m+2.053]){
    f.panel(x,5.333,.079,3.5,2.14,ivory,F.stone,2,1)
    for(const y of [5.231,7.531])n.box(x,y,.13,3.82,.16,.243,chalk)
    for(const s of [-1,1])n.box(x+s*1.83,6.4,.13,.14,2.34,.21,chalk)
  }
}

export function vendhar(fs:Face[],near:Batch){
  for(const [i,f] of fs.entries()){
    const n=f.in(near),w=f.width,m=w/2
    if(i===2)shops(f,n)
    else if(i===1)plaque(f,n)
    else{
      f.panel(m,0,0,w,9,chalk,F.office,Math.round(w/4.59),2)
      f.box(m,.39,.02,w,.79,.26,ivory)
    }
    cornice(f,n,4.023,i===2)
    cornice(f,n,8.19,i!==0)
    f.box(m,8.79,0,w+.18,.79,.43,ivory)
    f.box(m,9.221,0,w+.76,.129,.76,chalk)
  }
}

// Paired stepped pavilions and the gilded standing figure visible above
// the south end in Student Life 01:28–01:35. Its folds and pose are an
// approximation of the silhouette in the wide shots.
function monument(f:Face,n:Face){
  const m=f.width/2,gold=0xdeaa50,dark=0x4e4641,d=-1.75
  for(const x of [1.25,f.width-1.25]){
    f.box(x,9.446,d,2.52,.908,2.52,ivory)
    f.box(x,9.97,d,2.83,.24,2.83,chalk)
    for(const s of [-1,1])for(const t of [-1,1]){
      f.box(x+s*.89,10.66,d+t*.89,.26,1.39,.26,ivory)
      n.box(x+s*.89,11.18,d+t*.89,.42,.26,.42,chalk)
    }
    for(let j=0;j<4;j++){
      const w=2.87-j*.623
      f.box(x,11.413+j*.245,d,w,.237,w,chalk)
      n.box(x,11.31+j*.245,d,w+.178,.065,w+.178,trim)
    }
    n.drum(x,12.27,d,.22,.34,.05,brass,8)
  }
  f.box(m,9.376,d,2.794,.776,2.691,trim)
  f.box(m,10.362,d,2.58,1.307,2.47,ivory)
  f.box(m,10.5,d,2.23,.95,2.49,trim)
  f.box(m,10.989,d,2.74,.214,2.58,chalk)
  f.drum(m,11.09,d,1.351,.27,1.12,dark)
  f.drum(m,11.36,d,1.072,.235,.976,0x332e2c)
  // Tapered, faceted sections allow the arms, hems and head to lean
  // independently without placing animated or photoreal people on site.
  type Section=[x:number,y:number,depth:number,radius:number,thickness:number]
  function bronze(sections:Section[],color:number){
    for(let i=1;i<sections.length;i++){
      const a=sections[i-1],b=sections[i]
      const point=(p:Section,t:number)=>f.pt(m+p[0]+p[3]*Math.cos(t),11.59+p[1],d+p[2]+p[4]*Math.sin(t))
      for(let j=0;j<10;j++){
        const t=j*Math.PI/5,v=(j+1)*Math.PI/5
        const A=point(a,t),B=point(a,v),C=point(b,t)
        const X=C[0]-A[0],Y=C[1]-A[1],Z=C[2]-A[2]
        const dx=B[0]-A[0],dz=B[2]-A[2]
        const nx=Y*dz,ny=Z*dx-X*dz,nz=-Y*dx,L=Math.hypot(nx,ny,nz)
        f.geo.quad(B,A,C,point(b,v),[nx/L,ny/L,nz/L],color)
      }
    }
  }
  for(const s of [-1,1]){
    bronze([[s*.271,0,.092,.162,.337],[s*.27,.166,.09,.17,.33],
      [s*.268,.26,-.031,.149,.205],[s*.222,1.91,-.016,.22,.257]],brass)
    bronze([[s*.125,1.976,.383,.142,.071],[s*.529,2.218,.314,.158,.153],
      [s*.583,2.393,.13,.164,.182],[s*.538,2.911,-.022,.166,.206],
      [s*.46,3.06,-.042,.094,.165],[s*.33,3.14,-.06,.053,.12]],gold)
  }
  bronze([[0,.34,0,.531,.316],[0,1.57,0,.47,.316],[0,1.912,0,.46,.347],
    [0,2.666,0,.578,.36],[0,3.028,0,.566,.296],[0,3.176,0,.218,.218],
    [0,3.26,.062,.178,.194],[0,3.31,.107,.197,.217],[0,3.56,.104,.259,.261],
    [0,3.786,.061,.227,.234],[0,3.893,.033,.143,.153],[0,3.932,.01,0,0]],gold)
  for(const s of [-1,1])for(let i=1;i<4;i++){
    const x=s*i*.118
    n.drum(m+x,.346+11.59,d+.303-i*.022,.036,1.618,.009,brass,5)
  }
}

// Low white railing along the outer edge of the garden-side tiled walk.
// Leave a five metre gap on axis with the centre doors.
function balustrade(f:Face,n:Face,u:number){
  const d=3.34
  for(const h of [.17,.913])f.box(u,h,d,8.1,.16,.284,ivory)
  for(let j=-1;j<=1;j++){
    const x=u+j*4
    f.box(x,.58,d,.436,1.124,.436,chalk)
    n.box(x,1.16,d,.53,.102,.53,ivory)
    n.drum(x,1.21,d,.157,.249,.033,ivory,6)
  }
  for(let j=0;j<16;j++){
    const x=u+(j-7.5)*.5
    n.drum(x,.237,d,.076,.254,.141,chalk,6)
    n.drum(x,.491,d,.141,.345,.056,ivory,6)
    post(f,x,d,.167)
  }
}

function porch(f:Face,n:Face,u:number){
  for(const s of [-1,1])balustrade(f,n,u+s*6.64)
  const walnut=0x623c2b
  f.box(u,4.107,1.213,16.18,.39,2.71,chalk)
  f.box(u,4.389,1.28,16.42,.175,2.9,ivory)
  n.box(u,4.514,1.27,16.67,.110,3.1,chalk)
  for(let i=-19;i<=19;i++)n.box(u+i*.412,3.91,2.25,.223,.21,.537,ivory)
  for(const dx of [-5.1,0,5.1]){
    const x=u+dx
    f.box(x,1.648,.193,2.652,3.296,.345,trim)
    f.box(x,1.564,.272,2.08,3.124,.207,walnut)
    n.box(x,1.54,.402,.056,3.054,.049,0x42251f)
    for(const s of [-1,1]){
      for(const y of [.684,2.147]){
        n.box(x+s*.52,y,.39,.798,1.063,.05,0x8c593a)
        n.box(x+s*.52,y,.407,.668,.936,.045,walnut)
      }
      n.drum(x+s*.164,1.267,.471,.035,.47,.035,brass,6)
    }
  }
  for(const dx of [-7.53,-2.55,2.55,7.53]){
    const x=u+dx
    f.box(x,.19,2,.748,.38,.748,ivory)
    f.box(x,1.993,2,.511,3.198,.511,chalk)
    for(const s of [-1,1]){
      n.box(x+s*.205,1.85,2.24,.073,2.919,.133,ivory)
      n.box(x,1.85,2+s*.236,.312,2.84,.052,0xece6d9)
    }
    for(let i=0;i<4;i++)n.box(x,3.41+i*.139,2,.659+i*.128,.132,.659+i*.128,ivory)
    post(f,x,2,.402)
  }
}

function museumBays(f:Face,n:Face,west:boolean){
  const count=23,pitch=f.width/count
  for(let i=0;i<count;i++){
    const u=(i+.5)*pitch
    const pane=(y:number)=>{
      f.box(u,y,.083,1.74,1.867,.193,ivory)
      glass(f,u,y-.801,.201,1.49,1.526,0x6a5747)
      n.box(u,y,.215,.103,1.59,.114,ivory)
      n.box(u,y,.224,1.49,.099,.099,chalk)
      for(const s of [-1,1])n.box(u+s*.835,y,.179,.147,1.72,.193,chalk)
      n.box(u,y+.915,.17,1.927,.152,.271,ivory)
      n.box(u,y-.899,.166,2.014,.154,.324,trim)
    }
    pane(6.468)
    if(!west||Math.abs(i-11)>1){
      if(i%3===1)pane(2.147)
      else{
        f.box(u,2.119,.094,2.362,2.507,.135,ivory)
        n.box(u,2.119,.134,2.054,2.186,.136,0xdec8a0)
        n.panel(u,1.183,.207,1.864,1.864,0xfff9ec,F.rosette)
        n.box(u,3.431,.143,2.572,.147,.247,chalk)
        n.box(u,.846,.154,2.622,.126,.325,ivory)
      }
    }
  }
  for(let i=0;i<=count;i++){
    const x=i*pitch
    f.box(x,4.271,.079,.648,8.541,.444,ivory)
    f.box(x,.355,.115,.804,.721,.534,chalk)
    n.box(x,6.316,.282,.406,3.083,.125,chalk)
    for(const y of [3.939,4.687,7.99,8.242])n.box(x,y,.12,.883,.21,.55,chalk)
    if(i%4===0||i===count){
      f.box(x,9.42,0,.799,1.1,.844,ivory)
      f.box(x,10.004,0,.994,.15,.994,chalk)
      n.drum(x,10.077,0,.189,.284,.055,ivory,6)
    }
    post(f,x,.105,.314)
  }
}

// Main Campus 09:05–09:45, pale reliefs and a portico on the garden side,
// small upper windows on the plaza elevation and a low perimeter parapet.
export function museum(fs:Face[],near:Batch){
  // Direction board at the turquoise planter on the north end of the lawn.
  const sign=new Face(fs[0].geo,[149.5,-146.45],[153.5,-146.45])
  sign.drum(2,0,0,.071,3.092,.054,metal,8)
  sign.box(2,2.685,0,3.371,.613,.119,metal)
  sign.sign('Dr T. P. Ganesan Auditorium   →',2,2.685,.064,3.298,.541,'#105085')
  post(sign,2,0,.112)
  for(const [i,f] of fs.entries()){
    const w=f.width,m=w/2,n=f.in(near)
    f.panel(m,0,0,w,9,chalk,F.stone,w/2.14,3.52)
    f.box(m,.29,.04,w,.59,.24,ivory)
    f.box(m,.617,.051,w+.14,.12,.32,chalk)
    cornice(f,n,4.302,i===0)
    cornice(f,n,8.68,i!==2)
    f.box(m,9.283,0,w+.13,.739,.382,ivory)
    f.box(m,9.681,0,w+.44,.115,.515,chalk)
    if(i===0||i===2){
      museumBays(f,n,i===2)
      pavement(f,i===0?1.26:3.47)
    }
    if(i===2)porch(f,n,m)
    if(i===1)monument(f,n)
    if(i===1||i===3){
      for(const x of [.63,m,w-.63]){
        f.box(x,4.198,.076,.86,8.397,.396,chalk)
        n.box(x,.39,.105,1.02,.78,.467,ivory)
        n.box(x,8.23,.111,1.152,.534,.486,ivory)
      }
      for(const x of [m*.574,w-m*.574])for(const y of [1.122,5.235]){
        f.panel(x,y,.04,2.248,2.248,chalk,F.rosette)
        n.box(x,y+2.27,.121,2.404,.157,.271,ivory)
        n.box(x,y-.016,.121,2.404,.164,.23,ivory)
      }
    }
  }
}
