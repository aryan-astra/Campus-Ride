import { Batch, Face } from './geometry'
import { Finish as F } from './material'

type V=[number,number,number]
type Pair=[number,number]
const ivory=0xf5f1df, white=0xf6f7ef, brass=0xbf9239, antique=0x856628, light=0xf7d878
const stone=0x4b4845, dark=0x302932, terracotta=0xc96547

// Raised plaster scrolls modelled as two facets meeting at a gold ridge.
// The face is lit from above and the curled leaves taper towards their tips.
function relief(f:Face,u:number,y:number,d:number,scale:number){
  const {x,z}=f
  const line=(s:number,points:Pair[],r:number)=>{
    let a:V|undefined,b:V|undefined,c:V|undefined
    points.forEach(([i,j],k)=>{
      const prev=points[Math.max(0,k-1)],next=points[Math.min(k+1,points.length-1)]
      const dx=s*(next[0]-prev[0]),dy=next[1]-prev[1],len=Math.hypot(dx,dy)
      const nx=-dy/len,ny=dx/len
      const width=r*(.16+.84*Math.sin(Math.PI*k/(points.length-1))**.62)*scale
      const X=u+i*s*scale,Y=y+j*scale
      const p=f.pt(X+nx*width,Y+ny*width,d)
      const q=f.pt(X,Y,d+.67*width)
      const t=f.pt(X-nx*width,Y-ny*width,d)
      const normal=(v:number):V=>[v*nx*x*.6-z*.8,v*ny*.6,v*nx*z*.6+x*.8]
      if(a&&b&&c){
        f.geo.quad(b,q,p,a,normal(1),ny>0?light:brass)
        f.geo.quad(c,t,q,b,normal(-1),ny<0?light:brass)
      }
      a=p;b=q;c=t
    })
  }
  for(const s of [-1,1]){
    line(s,[[0,-.31],[.23,-.28],[.45,-.2],[.64,.05],[.74,.24],[.83,.29],[.95,.24],[.98,.08],[.9,-.03],[.8,0],[.82,.09],[.88,.11]],.059)
    line(s,[[.16,-.31],[.41,-.28],[.57,-.21],[.71,-.08],[.73,.01]],.049)
    line(s,[[.21,-.25],[.37,-.09],[.45,.12],[.52,.24],[.61,.26],[.65,.18],[.59,.12]],.043)
    for(const t of [-1,1]){
      line(s,[[0,0],[.145,t*.17],[.19,t*.09],[.145,t*.04],[.03,0]],.039)
      line(s,[[0,t*.294],[.155,t*.257],[.24,t*.172],[.276,t*.082],[.284,0]],.029)
    }
  }
  f.box(u,y,d+.027,.066*scale,.066*scale,.052,light)
}

// A brass rail between arbitrary points in facade coordinates.
function rail(f:Face,a:V,b:V,r=.024) {
  const [ax,ay,az]=a,[bx,by,bz]=b
  const dx=bx-ax,dy=by-ay,dz=bz-az
  const len=Math.hypot(dx,dy,dz),h=Math.hypot(dx,dz)
  function normal(t:number):V {
    const c=Math.cos(t),s=Math.sin(t)
    const i=(-dz*c-dx*dy*s/len)/h,j=(dx*c-dz*dy*s/len)/h
    return [i*f.x-j*f.z,h*s/len,i*f.z+j*f.x]
  }
  const at=(p:V,n:V):V=>{
    const q=f.pt(...p)
    return [q[0]+r*n[0],q[1]+r*n[1],q[2]+r*n[2]]
  }
  for(let i=0;i<7;i++){
    const p=normal(i*Math.PI*2/7),q=normal((i+1)*Math.PI*2/7)
    f.geo.quad(at(a,p),at(b,p),at(b,q),at(a,q),normal((i+.5)*Math.PI*2/7),i===1?light:brass)
  }
}

// The staircase, twin ramps and side rails share dimensions with motion.ts.
function approach(f:Face,d:Face){
  const m=f.width*.5
  f.box(m,.334,1.17,13,.668,2.34,stone)
  f.box(m,.668,1.17,13,.024,2.34,terracotta)
  f.stairs(m,2.34,6.4,.68,1.36,0x555a58,4,0xb0b5ad)
  f.box(m,.042,4.07,6.46,.027,.8,dark)
  for(let j=0;j<=4;j++)d.box(m,.682,.51+j*.406,12.98,.006,.011,0x9c4934)
  for(let j=-16;j<=16;j++)d.box(m+j*.4,.683,1.31,.012,.006,2.03,0x9c4934)
  for(const s of [-1,1]){
    // Curbed ramp with terracotta treads and a continuous granite side.
    const u=(v:number)=>m+s*v
    const y=(v:number)=>.68-(v-6.5)*.66/8
    const slope=.66/8
    const n:V=[slope*s*f.x,.9966,slope*s*f.z]
    const edge=(w:number,v:number,t=0)=>f.pt(u(w),y(w)+t,v)
    const [a,b]=s===1?[6.5,14.5]:[14.5,6.5]
    f.geo.quad(edge(a,2.34),edge(b,2.34),edge(b,.42),edge(a,.42),n,terracotta,F.panel,6,2)
    f.geo.quad(f.pt(u(a),0,2.34),f.pt(u(b),0,2.34),edge(b,2.34),edge(a,2.34),f.outward,stone,F.stone,2)
    const rear:V=[-f.outward[0],0,-f.outward[2]]
    f.geo.quad(f.pt(u(b),0,.42),f.pt(u(a),0,.42),edge(a,.42),edge(b,.42),rear,stone)
    for(const v of [.42,2.34]){
      for(let k=0;k<=6;k++){
        const w=6.5+k*8/6
        d.drum(u(w),y(w)-.045,v,.034,1.044,.032,brass,8)
        d.drum(u(w),y(w),v,.056,.079,.045,antique,8)
      }
      for(const h of [.09,.398,.712,.988]){
        const r=h>.9?.033:.014
        rail(d,[u(6.5),.68+h,v],[u(14.5),.02+h,v],r)
        if(v>2)rail(d,[u(3.2),.68+h,v],[u(6.5),.68+h,v],r)
      }
    }
    for(const w of [3.2,4.85])d.drum(u(w),.07,2.34,.031,1.6,.029,brass,8)
    for(const v of [3.02,3.68])d.drum(u(3.2),.06,v,.032,1.62-(v-2.34)*.5,.032,brass,8)
    for(const h of [.42,.98])rail(d,[u(3.2),.68+h,2.34],[u(3.2),.11+h,3.68],h>.9?.034:.02)
  }
}

// In 284 the adjacent blocks have curved white louvres and exposed red pipes.
function shutters(f:Face,d:Face,u:number,h:number){
  const at=(i:number,y:number,lip=0)=>f.pt(u+i,y,.19+.31*Math.sqrt(Math.max(0,1-i*i))+lip)
  for(let k=-2;k<2;k++){
    const a=k*.5,b=a+.5,t=(a+b)*.5
    const normal:V=[f.outward[0]*.94+f.x*t*.4,0,f.outward[2]*.94+f.z*t*.4]
    f.geo.quad(at(a,.22),at(b,.22),at(b,h-.13),at(a,h-.13),normal,0xe5e7e3,F.mesh,1,3)
    for(let j=0;j<41;j++){
      const y=.44+j*.295
      d.geo.quad(at(a,y,.027),at(b,y,.027),at(b,y+.167,.052),at(a,y+.167,.052),normal,white)
    }
  }
  for(const s of [-1,1])f.box(u+s,h/2,.22,.13,h,.34,white)
  for(let j=0;j<3;j++)d.box(u,4.25+j*4.235,.365,2.13,.11,.35,white)
}

export function nalan(fs:Face[],near:Batch,h:number){
  const f=fs[0],m=f.width*.5,d=f.in(near)
  for(const side of fs){
    const w=side.width,u=w/2
    const front=side===f
    const n=Math.round(w/3.52)
    side.panel(u,0,0,w,h,white,F.office,n,3)
    side.box(u,.173,.031,w,.35,.109,stone)
    side.box(u,h+.23,.038,w+.26,.55,.36,white)
    side.box(u,h+.486,.107,w+.42,.082,.54,brass)
    for(let j=1;j<=3;j++)side.box(u,j*h/3,.069,w,.129,.29,ivory)
    for(let j=0;j<=n;j++)side.box(j*w/n,h/2,.05,.21,h,.178,ivory)
    if(!front)continue
    // Recessed porch beneath the deep fascia and the upper bands of glazing.
    f.panel(m,.0,.157,30.24,h,ivory,F.stone)
    f.box(m,3.82,1.165,30.4,.923,2.422,ivory)
    f.box(m,5.998,1.054,30.24,3.519,2.14,white)
    f.panel(m,4.505,2.14,29.9,1.65,0xdfe5e5,F.office,8)
    f.panel(m,6.16,2.14,29.9,1.34,0xeff1ed,F.office,8)
    f.panel(m,7.74,.175,30.18,h-7.75,ivory,F.office,8)
    for(const y of [3.391,4.245,7.684]){
      f.box(m,y,2.29,30.544,.098,.37,antique)
      d.box(m,y+.048,2.471,30.573,.062,.06,light)
    }
    for(let i=-3;i<=3;i++){
      f.box(m+i*4.31,5.856,2.248,.307,3.692,.337,white)
      d.box(m+i*4.31,3.813,2.385,.346,.807,.121,ivory)
      d.box(m+i*4.31,3.45,2.445,.434,.082,.113,light)
      d.box(m+i*4.31,4.175,2.445,.434,.085,.113,light)
    }
    for(let i=-3;i<3;i++)for(const s of [-1,1]){
      relief(d,m+(i+.5)*4.31+s*1.019,3.82,2.388,.968)
    }
    for(const s of [-1,1]){
      f.gable(m+s*14.07,3.48,2.387,1.81,.599,brass)
      relief(d,m+s*14.07,3.655,2.405,.6)
      for(const x of [18.44,25.76,30.06])shutters(f,d,m+s*x,h)
      d.drum(m+s*16.68,.13,.22,.058,h-.26,.058,0xb61f26,9)
      // The red-bordered tiled wall beside the open shutter.
      f.panel(m+s*4.496,.69,.165,4.756,2.607,ivory,F.panel,1,1)
      for(const y of [.774,3.187])d.box(m+s*4.496,y,.172,4.38,.06,.01,0x813526)
      for(const u of [2.306,6.686])d.box(m+s*u,1.979,.172,.06,2.47,.011,0x813526)
      for(const y of [1.226,2.702])for(const x of [3.195,4.48,5.761]){
        const a=m+s*x
        d.geo.quad(f.pt(a-.079,y,.178),f.pt(a,y-.079,.178),f.pt(a+.079,y,.178),f.pt(a,y+.079,.178),f.outward,0x8a402c)
      }
      f.box(m+s*2.148,1.966,.166,.202,2.585,.139,dark)
      d.panel(m+s*2.148,.689,.243,.188,2.531,0xaba69f,F.mesh,1.37)
      f.box(m+s*15.05,1.659,.113,.421,3.344,.329,white)
    }
  }
  f.panel(m,.676,.18,4.15,2.546,0x756476,F.door)
  d.box(m,.713,.19,4.15,.066,.082,0x84817b)
  f.box(m,3.196,.205,4.469,.335,.305,dark)
  d.panel(m,3.039,.361,4.383,.298,0xb6aea6,F.mesh,.42)
  f.box(m,3.806,2.451,3.84,.648,.145,antique)
  f.sign('NALAN BLOCK',m,3.806,2.53,3.737,.568,'#1d4477')
  f.sign('DINING HALL',m+4.475,2.153,.181,1.85,.406,'#203e60')
  // Blue projecting name blade for pedestrians approaching along the lane.
  for(const s of [-1,1]){
    const u=m+s*14.915
    f.box(u,2.625,1.25,.111,.638,2.076,brass)
    for(const side of [-1,1]){
      const a=f.pt(u+.065*side,0,1.25+side),b=f.pt(u+.065*side,0,1.25-side)
      const sign=new Face(f.geo,[a[0],a[2]],[b[0],b[2]])
      sign.sign('NALAN',1,2.625,.004,1.998,.569,'#1e4575')
    }
  }
  approach(f,d)
}
