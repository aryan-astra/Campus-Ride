import { solid } from '../motion'
import { Face, type Batch } from './geometry'
import { Finish as F } from './material'
import { Photo as P } from './photographs'

const limestone=0xf3ebd9, ivory=0xfffff1, rose=0xddb29c, bronze=0xaa8054
function post(f:Face,x:number,y:number,z:number,r=.16){
  f.box(x,y+.1,z,r*3,.2,r*3,limestone)
  f.box(x,y+.62,z,r*2.48,1.02,r*2.48,ivory)
  f.box(x,y+1.12,z,r*3,.09,r*3,limestone)
  f.drum(x,y+1.17,z,r*.93,.18,r*.81,bronze,8)
  f.drum(x,y+1.35,z,r*.81,.14,r*.15,ivory,8)
}

function balustrade(f:Face,d:Face,base:number){
  const w=f.width
  for(const [h,t] of [[.12,.22],[.22,.094],[.9,.14],[1,.074]]){
    f.box(w/2,base+h,0,w,t,.32,limestone)
  }
  const n=Math.round(w/3.8)
  for(let k=0;k<=n;k++)post(f,w*k/n,base,0)
  for(let i=0;i<n;i++)for(let j=1;j<8;j++){
    const x=w*(i+j/8)/n
    d.drum(x,base+.25,0,.09,.32,.139,ivory,5)
    d.drum(x,base+.57,0,.139,.32,.067,ivory,5)
  }
}

// Pano 199 looks east into the ceremonial forecourt. Carry the raised
// perimeter planters to the outer flight without closing the paths either side.
export function entryCourt(f:Face,near:Batch){
  const m=f.width/2,d=f.in(near)
  const row=(s:number)=>{const a=f.pt(m+s*12.3,0,11.3);return [a[0],a[2]] as [number,number]}
  const a=row(-1),b=row(1)
  const x=-263,z=-41.6
  const p:[number,number,number]=[x,.076,z-8.65]
  const q:[number,number,number]=[x,.076,z+8.65]
  const start:[number,number,number]=[a[0],.076,a[1]],end:[number,number,number]=[b[0],.076,b[1]]
  f.geo.quad(start,p,q,end,[0,1,0],0xd5bfae,F.stone,6,5)
  for(const sign of [-1,1]){
    const edge=new Face(f.geo,sign<0?a:b,[x,z+sign*8.65])
    const detail=edge.in(near),w=edge.width
    edge.box(w*.5,.24,0,w,.49,.62,0xc9ad9b)
    edge.box(w*.5,.51,0,w,.12,.79,ivory)
    const n=Math.ceil(w/.71)
    for(let j=0;j<=n;j++){
      const pt=edge.pt(w*j/n,0,0)
      solid(pt[0],pt[2],.363)
    }
    for(let j=0;j<=10;j++){
      const u=w*j/10
      if(j%2===0)post(edge,u,.56,0,.17)
      if(j===10)continue
      detail.drum(u+w*.047,.54,0,.25,.46,.38,0xba6041,7)
      detail.drum(u+w*.047,.98,0,.39,.28,.47,0x4d732c,7)
      detail.drum(u+w*.047,1.26,0,.47,.23,.24,0x799343,7)
    }
    detail.box(w/2,1.45,0,w,.093,.11,ivory)
    for(let j=0;j<32;j++)detail.box(w*(j+.5)/32,1,0,.071,.92,.08,limestone)
  }
  // Real coffered plaster ceiling beneath the entry pediments.
  const n=f.width*.48
  const a0=d.pt(m-n,6.96,.48),a1=d.pt(m+n,6.96,.48)
  const b0=d.pt(m-n,6.96,5.83),b1=d.pt(m+n,6.96,5.83)
  if(d.geo.surfaces.photos)d.geo.quad(a0,a1,b1,b0,[0,-1,0],ivory,P.ceiling,7,1)
}

export function libraryTerrace(f:Face,near:Batch){
  const m=f.width/2,d=f.in(near)
  for(const s of [-1,1]){
    // The rail sits in the margin between the palm beds and the library.
    // The road curves in toward the south end of the terrace.
    const reach=s<0?15.7:23.75
    const l=f.pt(m+s*7,0,9.64),r=f.pt(m+s*reach,0,9.64)
    const side=new Face(f.geo,[l[0],l[2]],[r[0],r[2]])
    side.box(side.width*.5,.054,-s*3.2,side.width,.12,6.49,0xbb7158)
    side.box(side.width*.5,.22,0,side.width,.43,.84,0xa75034)
    const shrubs=Math.round(side.width/.93)
    for(let j=0;j<shrubs;j++){
      const u=(j+.5)*side.width/shrubs
      side.in(near).drum(u,.41,0,.55,.31,.41,j%2?0x778e36:0x748a2e,7)
      const p=side.pt(u,0,0)
      solid(p[0],p[2],.5)
    }
    const end=new Face(f.geo,[r[0],r[2]],[r[0]-6.45,r[2]+.55])
    balustrade(end,end.in(near),0)
    for(let j=1;j<=9;j++){
      const p=end.pt(end.width*j/9,0,0)
      solid(p[0],p[2],.29)
    }
    const spans=Math.round(side.width/1.58)
    for(let j=0;j<=spans;j++)d.drum(m+s*(7+j*side.width/spans),.45,9.65,.039,.72,.039,0x969595,6)
    d.box(m+s*(7+side.width*.5),1.16,9.65,side.width,.054,.061,0xe2e0cd)
    // Small threshold ramp with a stainless handrail at the two ends.
    for(let j=0;j<4;j++)d.box(m+s*6.86,.047-j*.01,9.6+j*.27,1.5,.09-j*.02,.28,0xa97864)
    for(const k of [0,1])d.box(m+s*6.13,.49,9.18+k*1.24,.046,.92,.048,0xa8b8b8)
    d.box(m+s*6.13,.94,9.81,.063,.054,1.39,0xcbd0cc)
    for(let j=0;j<(s<0?4:8);j++){
      const x=m+s*(7.73+j*1.89)
      d.box(x,.12,6.15,1.89,.022,3.51,j%2?0x555453:0xe6ddd0)
      d.box(x,.12,8.49,1.89,.022,1.17,j%2?0xe6ddd0:0x555453)
    }
  }
}

// The bank and print counters face MG Road below a shaded gallery. Their
// spacing is inferred from the walkthrough rather than a surveyed footprint.
export function bankGallery(f:Face,near:Batch){
  const m=18.6,w=35.7,depth=4.08
  const d=f.in(near)
  f.box(m,3.71,depth*.48,w,7.42,depth,limestone)
  f.box(m,.105,depth+1,w+.33,.21,2.48,0xbeb0a3)
  for(const h of [3.87,7.62]){
    f.box(m,h,depth+1,w+.62,.32,2.63,limestone)
    d.box(m,h+.15,depth+2.35,w+.74,.1,.22,ivory)
    d.box(m,h-.24,depth+2.25,w+.55,.14,.24,0xbbae9b)
  }
  const vendors=[['STAR XEROXS','#b6271f'],['Indian Bank','#126fa5'],['AXIS BANK','#9a2552'],
    ['CITY UNION BANK','#1b4684'],['HDFC BANK ATM','#13508b']]
  for(let j=0;j<vendors.length;j++){
    const x=m+w*(j-2)/5
    const [label,col]=vendors[j]
    f.panel(x,.22,4.09,6.83,2.64,0xdadade,j?F.door:F.office,2)
    f.sign(label,x,3.26,4.17,6.76,.68,col)
    d.box(x,2.94,4.14,6.81,.064,.36,0xba9d85)
    d.box(x,.29,4.23,6.89,.19,.35,0x8a7257)
    d.box(x,2.37,4.23,6.86,.085,.21,bronze)
    f.panel(x,4,4.12,6.85,2.87,j===1?0xdd5243:0xdfddce,j===1?F.mesh:F.window,2)
    d.box(x,7.08,4.22,6.85,.56,.22,j===1?0xb53027:0xd0c0aa)
    if(j===1)f.sign('Madras Coffee House',x,7.08,4.39,6.71,.51,'#912d24')
    for(let i=0;i<3;i++){
      const p=x+(i-1)*2.14
      d.box(p,3.68,5.34,1.46,.06,.11,0xffffe6)
      d.box(p,7.41,5.34,1.46,.06,.11,0xfffaed)
    }
  }
  for(let i=0;i<=10;i++){
    const u=m+w*(i/10-.5)
    f.box(u,3.9,6.13,.43,7.35,.47,ivory)
    d.box(u,.58,6.13,.59,.96,.59,0xc3b6a7)
    for(const y of [3.51,7.26])d.box(u,y,6.13,.61,.36,.62,limestone)
    const p=f.pt(u,0,6.13)
    solid(p[0],p[2],.29)
  }
  for(let j=0;j<32;j++){
    const p=f.pt(m+w*((j+.5)/32-.5),0,2.06)
    solid(p[0],p[2],2.05)
  }
  const a=f.pt(m-w/2,0,6.18),b=f.pt(m+w/2,0,6.18)
  const edge=new Face(f.geo,[a[0],a[2]],[b[0],b[2]])
  balustrade(edge,edge.in(near),4.04)
  // Bank directory beside the first bay.
  const x=m-w*.5+.6
  d.box(x,1.9,6.84,.119,3.86,.12,0x76746c)
  for(let i=1;i<=4;i++){
    const [label,col]=vendors[i]
    d.box(x,4.06-i*.41,6.9,2.61,.407,.109,0xa8a7a3)
    d.sign(label,x,4.06-i*.41,6.966,2.55,.369,col)
  }
}
