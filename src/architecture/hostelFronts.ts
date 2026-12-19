import type { Batch, Face } from './geometry'
import { Finish as F } from './material'
import { Photo as P, photograph } from './photographs'

const white=0xf5f3e9, bone=0xdfdccb, steel=0xbab6a5, graphite=0x474948
const passes=[-1,1]

// Slot 23 contains four independent rectifications. Only the unobstructed
// door leaf is used, mirrored to create its companion. Trim the perimeter
// so the mip filter doesn't cross the inner seams of the sheet.
function patch(f:Face,id:number,x:number,y:number,z:number,w:number,h:number,flip=false){
  if(!f.geo.surfaces.photos)return
  const a=x-w*.5,b=x+w*.5,top=y+h
  const u=(id%2)*.5,v=id<2?.5:0
  f.geo.quad(f.pt(a,y,z),f.pt(b,y,z),f.pt(b,top,z),f.pt(a,top,z),f.outward,
    white,P.timber,u+(flip?.012:.488),v+.488,u+(flip?.488:.012),v+.012)
}

// A wooden diagonal lies on the plane of the glass. The shorter highlight
// along the upper edge lets the lattice read beneath the canopy.
function diagonal(f:Face,x:number,y:number,dx:number,dy:number,z:number,width:number,color:number){
  const scale=width*.5/Math.hypot(dx,dy),u=dy*scale,v=-dx*scale
  const a=f.pt(x+u,y+v,z), b=f.pt(x+dx+u,y+dy+v,z)
  const c=f.pt(x+dx-u,y+dy-v,z),d=f.pt(x-u,y-v,z)
  f.geo.quad(a,b,c,d,f.outward,color)
  const topC=f.pt(x+dx-u,y+dy-v+.012,z-.018),topD=f.pt(x-u,y-v+.012,z-.018)
  if(dx<0)f.geo.quad(c,d,topD,topC,[0,1,0],0xe0a362)
  else f.geo.quad(d,c,topC,topD,[0,1,0],0xe0a362)
}

// Deep stiles, the two diagonal crossings in each leaf and the slide bolt
// match both the recorded entrance and the inner face of the Malligai lobby.
export function hostelDoors(f:Face,near:Batch,width:number,malligai=false){
  const g=f.in(near),m=f.width*.5
  const wood=malligai?0xb36b24:0x623729,edge=malligai?0xdd9341:0x976650
  const leaf=Math.min(width*.309,malligai?1.45:1.31),height=2.46
  f.box(m,1.69,.98,width+.24,2.82,.39,0x3b2e24)
  f.panel(m,.32,1.185,width,2.7,0xb7b9af,F.door)
  for(const s of passes){
    const x=m+s*leaf*.5
    patch(f,malligai?0:1,x,.32,1.205,leaf,height,s===1)
    // Recessed panes share one continuous UV space and parallax view of
    // the lobby. Only the timber edges retain fixed-camera reflections.
    function pane(a:number,b:number,low:number,high:number){
      const point=(u:number,y:number)=>g.pt(u,y,1.217)
      const u0=.5+(a-m)/width,u1=.5+(b-m)/width
      g.geo.quad(point(a,low),point(b,low),point(b,high),point(a,high),g.outward,
        0xf2e5d7,F.door,u1,(high-.32)/2.7,u0,(low-.32)/2.7)
    }
    for(let j=-1;j<=1;j++){
      const a=x+leaf*(j*.327-.133),b=x+leaf*(j*.327+.133)
      for(const [low,high] of [[.488,.832],[1.146,1.71],[2.029,2.611]]){
        pane(a,b,low,high)
        g.box((a+b)*.5,low,1.247,b-a,.026,.048,edge)
      }
    }
    for(const q of [-.49,-.161,.161,.49]){
      const p=x+q*leaf
      if(Math.abs(q)>.4)f.box(p,1.55,1.226,.089,height,.063,wood)
      else for(const [a,b] of [[.34,.87],[1.12,1.74],[1.99,2.78]])
        g.box(p,(a+b)*.5,1.228,.065,b-a,.061,wood)
    }
    for(const y of [.39,2.72]){
      f.box(x,y,1.23,leaf,.14,.076,wood)
      g.box(x,y+.056,1.271,leaf,.012,.019,edge)
    }
    for(const y of [.99,1.87]){
      pane(x-leaf*.442,x+leaf*.442,y-.096,y+.096)
      for(const q of passes){
        for(const k of passes)g.box(x+q*leaf*.326,y+k*.128,1.23,leaf*.329,.06,.05,wood)
        diagonal(g,x-q*leaf*.17,y-.135,q*leaf*.34,.27,1.265,.073,wood)
      }
    }
    for(const y of [.61,1.41,2.5])g.box(m+s*leaf,y,1.27,.062,.143,.05,steel)
    for(const y of [1.21,1.58])g.box(m+s*.14,y,1.289,.048,.048,.151,steel)
    g.drum(m+s*.14,1.18,1.36,.024,.43,.024,0xd6bc7a,8)
    const side=width*.5-leaf
    const p=m+s*(width*.5-side*.5)
    g.box(m+s*width*.5,1.6,1.233,.094,2.68,.12,wood)
    g.box(p,1.36,1.229,side,.085,.09,wood)
    g.box(p,.41,1.227,side,.16,.083,wood)
    if(malligai&&s===1){
      // The green paper visible on the right side of the entrance in 279l.
      g.box(p,2.033,1.206,.491,.286,.016,0x2d8e7e)
      for(let i=0;i<4;i++)g.box(p,2.11-.052*i,1.22,.391-i*.032,.014,.009,0xf1f1e8)
    }
    if(malligai&&s<0){
      for(let j=0;j<3;j++){
        const t=p+(j-1)*.275,y=j===2?1.76:2.07
        g.box(t,y,1.206,.247,.245,.014,0xe7e2d2)
        for(let k=0;k<5;k++)g.box(t,y+.063-k*.033,1.217,.186-k*.017,.01,.008,k===0?0x576979:0x989895)
      }
    }
  }
  f.box(m,2.79,1.218,width+.05,.082,.099,wood)
  f.box(m,2.93,1.207,width,.18,.042,0x3b3431)
  for(let j=0;j<=8;j++)g.box(m+width*(j/8-.5),2.93,1.245,.038,.213,.05,wood)
  g.box(m,1.049,1.293,.37,.046,.046,steel)
  for(const s of passes)g.box(m+s*.106,1.049,1.31,.044,.085,.041,0xa39770)
}

function barred(f:Face,x:number,y:number,z:number,w:number,h:number){
  const divisions=Math.max(3,Math.round(w/.138))
  for(let i=0;i<=divisions;i++)f.box(x+w*(i/divisions-.5),y+h*.5,z,.015,h,.016,graphite)
  for(let i=0;i<=6;i++)f.box(x,y+h*i/6,z+.013,w,.018,.021,0x74736d)
}

// On the tower in 266r/b, the central stair wall has continuous white
// horizontal courses. Glazed bays appear in pairs between broad ochre piers.
function adhiyaman(f:Face,d:Face,h:number,levels:number){
  const w=f.width,m=w*.5,story=h/levels
  const center=3.12,pier=1.63,bay=(m-center-2*pier)/4
  f.box(m,h*.5,.17,w,h,.52,0xefece2)
  f.panel(m,0,.452,w,h,white,F.stone,w/6,levels)
  f.box(m,1.77,.58,w,3.54,.56,0xb69764)
  f.panel(m,0,.873,w,3.5,0xc7aa74,F.stone,w/8,1)
  f.box(m,(h+3.5)*.5,.75,center*2,h-3.5,.77,white)
  f.panel(m,3.5,1.15,center*2,h-3.5,white,F.stone,1,levels-1)
  for(const s of passes){
    const bounds=[center,center+bay,center+bay+pier,center+2*bay+pier,center+3*bay+pier,center+3*bay+2*pier,m]
    for(let j=0;j<6;j++){
      const span=bounds[j+1]-bounds[j],x=m+s*(bounds[j]+span*.5)
      if(j===1||j===4){
        f.box(x,(h+3.48)*.5,.841,span,h-3.48,.759,0xe0c489)
        f.panel(x,3.48,1.229,span,h-3.48,0xebd6a7,F.stone,1,levels-1)
        photograph(f,P.ochre,x,3.48,1.247,span,h-3.48,1,(levels-1)*.4)
        continue
      }
      f.box(x+s*span*.49,h*.5,.79,.168,h,.81,white)
      for(let i=1;i<levels;i++){
        const y=i*story
        const ww=span*.736
        f.box(x,y+.12,.814,span,.22,.81,bone)
        f.panel(x,y+.81,.468,ww,1.47,0x9d9994,F.door)
        patch(f,3,x,y+.81,.508,ww,1.47)
        d.box(x,y+2.275,.564,ww+.16,.104,.215,0x7b796f)
        d.box(x,y+.79,.593,ww+.21,.095,.319,white)
        for(const p of passes)d.box(x+p*ww*.162,y+1.545,.555,.039,1.43,.069,0x493c39)
        if(i<4)barred(d,x,y+.84,.594,ww*.322,1.21)
        if((i+j+(s>0?5:0))%6===0){
          const u=x+s*span*.226
          d.box(u,y+.49,.92,.81,.51,.49,0xc4c7c0)
          d.panel(u-.063,y+.299,1.173,.41,.41,0xc8cbc9,F.fan)
          d.box(u,y+.236,.932,.93,.072,.55,0x777d7a)
        }
      }
      if(j>0){
        f.panel(x,1.04,.899,span*.67,1.42,0x917763,F.door)
        patch(f,3,x,1.04,.924,span*.67,1.42)
        barred(d,x,1.07,.955,span*.67,1.39)
        d.box(x,1,.937,span*.72,.107,.176,0xe3c393)
      }
    }
  }
}

// Broad banana leaves grow from the raised bed on the viewer's right in
// 279l. The overlapping rolled stems and gently drooping leaves are kept
// inside the bed and away from both the handrail and F plaque.
function banana(f:Face,u:number,z:number,scale:number,phase:number){
  const base=.394,top=base+1.91*scale
  f.drum(u,base,z,.099*scale,1.91*scale,.057*scale,0x96a745,7)
  f.drum(u,base,z,.107*scale,.48*scale,.084*scale,0x9c8849,7)
  for(let i=0;i<9;i++){
    const angle=phase+i*2.4,x=Math.cos(angle),d=Math.sin(angle)
    const lift=.86+i*.149,length=1.19-i*.074
    const color=[0x477d25,0x649432,0x588526,0x729f26][i%4]
    const edge=(j:number,s:number)=>{
      const t=j/6,span=scale*length*t
      const breadth=s*.184*scale*Math.sin(Math.PI*t)*(j===3&&i%3===1?.81:1)
      const y=top+scale*(lift*t-1.193*length*t*t-.085*(1-t)-.047*Math.abs(breadth)*5)
      return f.pt(u+x*span-d*breadth,y,z+d*span+x*breadth)
    }
    for(let j=0;j<6;j++)for(const s of passes){
      const a=edge(j,0),b=edge(j+1,0),c=edge(j+1,s),e=edge(j,s)
      const upper=s>0?color:0x7fa138
      const normal:[number,number,number]=[0,.918,.397*s]
      f.geo.quad(a,b,c,e,normal,upper)
      f.geo.quad(a,e,c,b,normal,upper)
    }
  }
}

// Malligai faces the shops across a lane. White recessed window galleries
// are separated by broad, flush wall piers with no ochre ribs or canopy.
function malligai(f:Face,d:Face,h:number,levels:number){
  const w=f.width,m=w*.5,floor=h/levels
  const count=5,pitch=w/count,span=pitch*.748
  // The base mesh has compressor details. Set the reveal behind the new
  // fascia and ahead of the old details to maintain clean layered surfaces.
  f.box(m,h*.5,.32,w,h,.73,bone)
  f.panel(m,0,.699,w,h,0xe9e7d6,F.stone,count,levels)
  for(let j=0;j<=count;j++){
    const edge=j===0||j===count
    const x=pitch*j+(j===0?1:j===count?-1:0)*(pitch-span)*.25
    const pier=(pitch-span)*(edge?.5:1)
    f.box(x,h*.5,.969,pier,h,.727,white)
    f.panel(x,0,1.35,pier,h,0xfffef7,F.stone,.83,levels*1.33)
    if(j===count)continue
    const u=(j+.5)*pitch
    for(let i=0;i<levels;i++){
      if(i===0&&j===2)continue
      const y=floor*i
      // Each photo is aligned to one inset panel. Twin slab projections
      // cast the strong horizontal shadows visible over the white windows.
      const ww=span*.555
      f.panel(u,y+.245,.716,span,floor-.245,white,F.stone,1,1)
      f.panel(u,y+.881,.725,ww,1.49,0xdad8cf,F.door)
      patch(f,2,u,y+.245,.759,span,floor-.245,j%3===1)
      f.box(u,y+.131,1.02,span,.245,.712,white)
      d.box(u,y+.779,1.048,span,.112,.721,white)
      d.box(u,y+.695,1.019,span,.054,.65,0xb3aa97)
      // Thin head vents, mullions and iron guards stand proud of the panes.
      d.box(u,y+2.147,.79,ww,.049,.077,0x584938)
      for(const t of [-2,-1,0,1,2])
        d.box(u+t*ww/5.06,y+1.527,.801,.031,1.19,.06,0x4f4136)
      if(i<2&&j!==2)barred(d,u,y+.948,.874,ww,1.19)
    }
  }
  f.box(m,h+.163,.893,w+.42,.525,1.16,white)
  f.box(m,h-.071,.99,w+.37,.094,1.16,0xb8b49f)
  f.box(m,.19,.973,w,.38,.39,0x918577)
  // The approach includes the red apron, charcoal mat and planted edges
  // seen in the first-year video. The path and rails stay at their anchors.
  d.box(m,.045,4.71,6.56,.09,5.56,0xae6046)
  for(let i=0;i<13;i++)d.box(m,.091,2.11+i*.423,6.43,.003,.013,0x94563e)
  for(let j=0;j<8;j++)d.box(m+(j-3.5)*.773,.091,4.71,.015,.003,5.53,0x98543e)
  d.box(m,.098,2.682,2.72,.025,1.044,0x333734)
  banana(d,m+4.46,3.044,1.24,.36)
  banana(d,m+4.69,3.804,.917,1.36)
  banana(d,m+4.073,3.727,.66,2.97)
  for(let i=-9;i<=9;i++)d.box(m+i*.131,.113,2.682,.027,.004,1.011,0x444643)
  for(const s of passes){
    const x=m+s*4.468
    d.box(x,.127,3.351,1.899,.271,2.668,white)
    d.box(x,.267,3.351,1.64,.071,2.457,0x514a30)
    for(let j=0;j<5;j++)for(let k=0;k<4;k++){
      const t=x+(k-1.5)*.42,p=2.41+j*.459
      d.drum(t,.29,p,.215,.213,.29,(j+k)%2?0x527822:0x486634,5)
      d.drum(t,.498,p,.29,.214+(j*k%3)*.073,.105,j%2?0x67842e:0x73923b,5)
    }
  }
}

// Circular block marker on the right of the Malligai entrance. The letter
// uses the circular blue badge seen in 279l, while the fine notices use unlabelled lines.
function blockBadge(f:Face,x:number){
  const r=.193,y=2.95
  for(let j=0;j<22;j++){
    const a=j*Math.PI/11,b=(j+1)*Math.PI/11,p=f.pt(x,y,1.411)
    const q=f.pt(x+Math.cos(a)*r,y+Math.sin(a)*r,1.411)
    const t=f.pt(x+Math.cos(b)*r,y+Math.sin(b)*r,1.411)
    f.geo.quad(p,q,t,p,f.outward,0x165689)
  }
  f.box(x-.041,y,1.425,.037,.219,.009,white)
  for(const h of [.092,.012])f.box(x+.014,y+h,1.424,.131,.032,.009,white)
  f.box(x,y-.387,1.389,.774,.33,.056,0x155583)
  for(let i=0;i<3;i++)f.box(x,y-.305-i*.072,1.423,[.205,.598,.473][i],.023,.009,0xe6e9db)
  f.box(x-.533,y-.401,1.397,.241,.344,.049,0x42729d)
  for(let i=0;i<3;i++)f.box(x-.533,y-.321-i*.077,1.431,.127,.026,.012,white)
}

export function residenceElevation(f:Face,near:Batch,h:number,levels:number,firstYear:boolean){
  const d=f.in(near),m=f.width*.5
  if(firstYear)malligai(f,d,h,levels)
  else adhiyaman(f,d,h,levels)
  // Preserve the walk-through anchor at 1.24 m and the threshold at 0.32 m.
  const width=firstYear?4.84:4.08
  const c=firstYear?white:0xc8aa75
  const y=firstYear?3.89:4.26
  const text=firstYear?'MALLIGAI':'ADHIYAMAN'
  const sw=firstYear?3.849:4.219
  f.box(m,3.209,.999,width+.54,.351,.879,c)
  f.box(m,3.019,1.113,width+.655,.108,.856,firstYear?0xc3bdae:0x847765)
  f.box(m,2.963,1.259,width+.387,.042,.359,0x625e52)
  f.box(m,y,1.401,sw+.146,1.015,.118,firstYear?0xf6f2e6:0xebe8d6)
  f.sign(text,m,y,1.479,sw,.928,firstYear?'#3e739b':'#175557')
  for(const s of passes){
    const x=m+s*(width*.5+.16)
    f.box(x,1.604,1.039,.326,3.144,.689,c)
    d.box(x,.267,1.048,.345,.405,.713,0x9e9079)
    d.box(x+s*.067,1.764,1.393,.153,2.577,.042,firstYear?bone:0xb38d5b)
    d.box(x-s*.164,1.744,1.272,.046,2.692,.258,0x655446)
  }
  if(firstYear)blockBadge(d,m+3.069)
  hostelDoors(f,near,width,firstYear)
  d.stairs(m,1.21,firstYear?6.14:5.97,.32,.84,firstYear?0xae644e:0x6c5d59,2,firstYear?0xda9872:0x938278)
}
