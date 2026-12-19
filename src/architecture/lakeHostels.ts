import type { Building } from '../data'
import { solid } from '../motion'
import { Face, type Batch } from './geometry'
import { hostelDoors } from './hostelFronts'
import { Finish as F } from './material'

const white=0xf6f4ed, plaster=0xece9db, shade=0xd2cebd, charcoal=0x393c3a, steel=0x949b98
const sides=[-1,1]

// The building polygon stops at the outer piers. Only block the aprons
// projecting beyond it. Rows are inset so the corners stay on the apron.
function apron(f:Face,x:number,w:number,length:number,start=0){
  const r=Math.min(.465,length*.445),n=Math.ceil((w-r*2)/.556),rows=Math.ceil((length-r*2)/.556)
  for(let i=0;i<=n;i++)for(let j=0;j<=rows;j++){
    const [u,,v]=f.pt(x+(i/n-.5)*(w-r*2),0,start+r+j/rows*(length-r*2))
    solid(u,v,r)
  }
}

// A continuous coursed pier and the shadowed jambs of its adjoining bays.
function pier(f:Face,x:number,w:number,h:number){
  f.box(x,h/2,-.375,w,h,.75,plaster)
  f.panel(x,0,.012,w,h,white,F.stone,w/3.7,h/2.28)
}

// The slab ends are buried in the piers. Draw just the three exposed faces.
function slab(f:Face,x:number,w:number,y:number,lip:number){
  const a=x-w/2,b=x+w/2
  const A=f.pt(a,y-.12,lip),B=f.pt(b,y-.12,lip),C=f.pt(b,y,lip),D=f.pt(a,y,lip)
  f.geo.quad(A,B,C,D,f.outward,white)
  f.geo.quad(D,C,f.pt(b,y,-.65),f.pt(a,y,-.65),[0,1,0],shade)
  f.geo.quad(f.pt(a,y-.12,-.65),f.pt(b,y-.12,-.65),B,A,[0,-1,0],shade)
}

function grille(f:Face,x:number,y:number,z:number,w:number,h:number){
  const n=Math.max(4,Math.round(w/.154))
  for(let i=0;i<=n;i++)f.panel(x+w*(i/n-.5),y,z,.018,h,0x544e42)
  for(let i=0;i<=6;i++)f.panel(x,y+i*h/6,z+.009,w,.017,0x686151)
}

// Crop the glass from the procedural atlas with a different integer UV
// origin per room. The shared shader uses it to vary blinds and lights.
function windowPane(f:Face,x:number,y:number,d:number,w:number,h:number,seed:number){
  const a=x-w*.5,b=x+w*.5
  f.panel(x,y-.06,d-.016,w+.12,h+.12,0x514336)
  f.geo.quad(f.pt(a,y,d),f.pt(b,y,d),f.pt(b,y+h,d),f.pt(a,y+h,d),
    f.outward,0xeee6d5,F.window,seed+.798,.782,seed+.202,.349)
}

function bay(f:Face,g:Face,x:number,w:number,h:number,levels:number,start=0,duct=false,seed=0){
  const step=h/levels,y0=step*start
  f.panel(x,y0,-.65,w,h-y0,plaster,F.stone,w/3,(h-y0)/2.28)
  for(let i=start;i<levels;i++){
    const y=step*i,ww=Math.min(2.73,w-.29),wh=step*.391
    const sill=y+step*.317
    windowPane(f,x,sill,-.614,ww,wh,i+seed*levels)
    slab(f,x,w,y+step*.788,.025)
    if(i>0)slab(g,x,w,y+.032,.06)
    if(duct){
      const size=step*.181
      f.panel(x,y+step*.799,-.62,size,size,0xf0efe8,F.fan)
      if(i<3)g.panel(x,y+step*.792,-.642,size+.1,size+.05,steel)
    }
    if(i<3){
      g.box(x,sill-.057,-.542,ww+.157,.081,.244,shade)
      g.panel(x,sill+wh*.78,-.585,ww,.055,0x504535)
      for(const s of sides)g.panel(x+s*ww/6,sill,-.578,.052,wh,0x5a463a)
      if(i===0||i===1&&!duct)grille(g,x,sill,-.544,ww,wh)
    }
  }
  if(!start)f.box(x,.115,-.31,w,.23,.68,0xb8af97)
}

function parapet(f:Face,g:Face,h:number){
  const m=f.width/2
  f.box(m,h+.287,-.126,f.width,.62,.27,plaster)
  f.box(m,h+.623,-.122,f.width+.04,.105,.336,white)
  // Rectangular ventilation slots along the roof line opposite Malligai.
  const n=Math.max(1,Math.round(f.width/4.58))
  for(let i=0;i<n;i++){
    const x=(i+.5)*f.width/n
    for(let k=-3;k<=3;k++){
      g.panel(x+.322*k,h+.168,.026,.146,.317,0x777670)
      g.panel(x+.322*k,h+.217,.039,.102,.267,0x565a59)
    }
  }
}

function flank(f:Face,g:Face,h:number,levels:number,east:boolean,long:boolean){
  const n=Math.max(2,Math.round(f.width/4.32)),pitch=f.width/n,w=pitch*.692
  for(let i=0;i<=n;i++){
    const edge=i===0||i===n
    const pw=(pitch-w)*(edge?.5:1)
    pier(f,pitch*i+(i===0?1:i===n?-1:0)*pw*.5,pw,h)
    if(i===n)break
    const x=pitch*(i+.5)
    bay(f,g,x,w,h,levels,0,long&&(east?i%3===1:i%4===1),i)
    if(long&&i%5===2){
      // Twin service pipes and retaining clips.
      for(const s of sides)g.drum(x+pitch*.5+s*.12,.04,.08,.061,h,.061,shade,6)
      for(let k=1;k<levels;k++)g.box(x+pitch*.5,h*k/levels,.089,.418,.052,.138,steel)
    }
  }
}

function nameBoard(f:Face,x:number,label:string,w:number,y:number,z:number){
  for(const s of sides)f.box(x+s*w*.371,y-.357,z-.101,.054,.347,.049,steel)
  f.box(x,y,z-.08,w+.081,.868,.135,0x92b8bf)
  f.sign(label,x,y,z,w,.797,'#214e70')
}

function floodlight(g:Face,x:number,z:number){
  for(const y of [3.42,4.72])g.box(x,y,z-.04,.117,.061,.152,steel)
  g.box(x,4.114,z,.041,1.68,.043,steel)
  g.box(x,4.929,z+.134,.044,.062,.286,steel)
  g.box(x,5.057,z+.29,.316,.441,.094,charcoal)
  g.panel(x,4.906,z+.341,.247,.344,0xd0ccb7)
  g.box(x,5.282,z+.339,.335,.026,.162,charcoal)
}

function notice(g:Face,x:number,y:number,z:number,code:string){
  if(code){
    for(let i=0;i<20;i++){
      const p=(n:number)=>g.pt(x+.195*Math.cos(n*Math.PI/10),y+.195*Math.sin(n*Math.PI/10),z)
      const c=g.pt(x,y,z)
      g.geo.quad(c,p(i),p(i+1),c,g.outward,0x174478)
    }
    g.sign(code,x,y,z+.01,.252,.27,'#174478')
  }
  g.box(x,y-.392,z,.774,.321,.045,code==='E'?0x7e6793:0x345485)
  for(let i=0;i<3;i++)g.panel(x,y-.333-i*.069,z+.027,[.286,.63,.481][i],.021,white)
}

function basin(g:Face,x:number,z:number){
  // Stainless steel wash station with a drain, pedal and small sign (273l).
  for(const a of sides)for(const b of sides)g.box(x+a*.497,.441,z+b*.28,.04,.88,.04,steel)
  g.box(x,.863,z,1.12,.065,.668,0xb2b6b1)
  g.box(x+.207,.771,z,.532,.242,.474,steel)
  g.box(x+.207,.898,z,.472,.017,.423,charcoal)
  for(const s of sides)g.box(x,.914,z+s*.317,1.14,.048,.038,0xbdc4c1)
  g.drum(x+.204,.126,z,.034,.555,.034,0xd1d0c3,8)
  g.box(x+.207,.133,z+.175,.07,.061,.37,steel)
  g.box(x+.207,.076,z+.358,.162,.045,.189,charcoal)
  g.drum(x+.227,.848,z-.262,.021,.814,.021,steel,8)
  g.box(x+.227,1.116,z-.157,.041,.041,.227,steel)
  g.box(x+.227,1.072,z-.048,.041,.092,.045,steel)
  g.box(x+.227,1.613,z-.262,.714,.343,.04,0x24528c)
  for(const [j,line] of ['Hands Free','Soap Dispenser','and Wash Basin'].entries())
    g.sign(line,x+.227,1.714-.098*j,z-.229,.66,.108,'#f3f2e9','#18447d')
  apron(g,x,1.14,.684,z-.342)
}

function ramp(f:Face,g:Face,x:number,steps:boolean){
  const start=1.464,end=2.74,w=steps?2.84:5.16
  f.box(x,.16,.414,5.16,.32,2.1,0x804b3c)
  if(steps)for(const s of sides)f.stairs(x+s*(w*.5+.811),start,1.622,.318,.882,0x724941,3,0x926861)
  const slope=.3/(end-start),n=Math.hypot(1,slope)
  function strip(face:Face,u:number,width:number,a:number,b:number,lift:number,col:number){
    const p=(x:number,z:number)=>f.pt(x,.32+lift-(z-start)*slope,z)
    face.geo.quad(p(u-width/2,a),p(u-width/2,b),p(u+width/2,b),p(u+width/2,a),
      [f.outward[0]*slope/n,1/n,f.outward[2]*slope/n],col)
  }
  strip(f,x,w,start,end,0,0xaf5e48)
  for(const s of sides){
    const a=x+s*w*.5,left=s<0?start:end,right=s<0?end:start
    f.geo.quad(f.pt(a,0,left),f.pt(a,0,right),f.pt(a,s<0?.02:.32,right),
      f.pt(a,s<0?.32:.02,left),[s*f.x,0,s*f.z],0x804739)
  }
  for(let i=1;i<9;i++)strip(g,x,w,start+i*.14,start+i*.14+.008,.004,0x834735)
  for(let j=-5;j<=5;j++)strip(g,x+j*w/11,.011,start,end,.004,0x9b5441)
  const z=steps?end-.623:start+.083
  strip(g,x,2.25,z,z+.59,.012,0x292928)
  for(let i=-9;i<=9;i++)strip(g,x+i*.113,.012,z,z+.59,.016,0x383838)
  apron(f,x,steps?6.09:w,(steps?2.34:end)-1.36,1.36)
  if(steps)apron(f,x,w,end-2.04,2.04)
}

function entrance(f:Face,g:Face,h:number,levels:number,name:string){
  const m=f.width*.5,k=name==='MANORANJITHAM',e=name==='THAMARAI'
  const width=4.84,pw=1.427,outer=width*.5+pw,span=m-outer
  // Projecting centre with coursed jambs and a recessed vertical stack
  // immediately above the door. The adjoining wings stay at the footprint.
  const [ax,,az]=f.pt(m-width*.5,0,1.367),[bx,,bz]=f.pt(m+width*.5,0,1.367)
  const centre=new Face(f.geo,[ax,az],[bx,bz])
  bay(centre,centre.in(g.geo),width/2,width,h,levels,1,false,9)
  f.box(m,h-.075,.64,2*outer,.15,1.51,plaster)
  f.box(m,h+.262,1.276,2*outer,.605,.19,plaster)
  f.box(m,h+.592,1.276,2*outer+.09,.108,.271,white)
  for(const s of sides){
    const x=m+s*(outer-pw*.5)
    f.box(x,h*.5,.358,pw,h,2.02,plaster)
    f.panel(x,0,1.38,pw,h,white,F.stone,.55,h/2.28)
    g.box(x,.167,1.388,pw,.334,.042,shade)
    f.box(m+s*(outer-.083),h+.268,.591,.166,.6,1.23,plaster)
    const pitch=span*.5,w=pitch*.655
    const wing=s<0?0:m+outer
    for(let j=0;j<3;j++){
      const edge=j===0||j===2
      const p=(pitch-w)*(edge?.5:1)
      pier(f,wing+pitch*j+(j===0?1:j===2?-1:0)*p*.5,p,h)
    }
    for(let j=0;j<2;j++){
      const u=wing+(j+.5)*pitch
      if(s<0&&j===0){
        // Glazed corner stair tower visible from the east along the lane.
        const step=h/levels
        bay(f,g,u,w,step,1)
        for(let i=1;i<levels;i++){
          const y=step*i
          f.box(u,y+step*.5,-.052,w,step,1.24,plaster)
          f.panel(u,y+.85,.586,w,step-.911,0xe0ded1,F.door)
          for(const t of sides){
            const l=u+t*(w/2+.018),z0=t<0?.017:.593,z1=t<0?.593:.017
            f.geo.quad(f.pt(l,y+.85,z0),f.pt(l,y+.85,z1),f.pt(l,y+step-.061,z1),
              f.pt(l,y+step-.061,z0),[t*f.x,0,t*f.z],plaster,F.door)
            g.box(u+t*w*.48,y+(step+.85)/2,.609,.057,step-.815,.062,charcoal)
          }
          g.box(u,y+step-.425,.604,w,.048,.058,charcoal)
        }
      }else bay(f,g,u,w,h,levels,0,false,j+(s+1))
    }
  }
  hostelDoors(f,g.geo,width,true)
  f.box(m,3.126,.394,width,.204,2.139,white)
  f.box(m,3.173,1.466,width,.06,.018,shade)
  const sw=k?4.22:e?3.61:3.38
  nameBoard(f,m,name,sw,3.693,1.453)
  floodlight(g,m+(k?3.18:outer+span*.5),k?1.415:.085)
  g.box(m,3.159,1.508,2*outer,.024,.029,0x8e8779)
  for(const s of sides)g.box(m+s*(outer+span*.5),3.159,.059,span,.027,.039,0x8e8779)
  notice(g,m+(k?-3.131:3.131),2.799,1.417,k?'K':e?'E':'')
  if(k){
    const x=m-3.131
    g.box(x,1.537,1.413,1.3,1.108,.06,0x507443)
    g.panel(x,1.147,1.453,1.211,.838,0xe4e2d3)
    g.sign('ATTENTION STUDENTS',x,2.013,1.46,1.263,.133,'#a1251b')
    for(const s of sides)for(let i=0;i<11;i++)
      g.panel(x+s*.294,1.88-i*.058,1.468,.497-i%3*.042,.015,i%5?steel:charcoal)
    g.sign('♿',m+3.02,2.305,1.434,.384,.442,'#265593')
  }
  // The dark framed board below the first window is present in all three.
  const x=m+outer+span*.25
  g.box(x,.639,-.547,.911,.712,.059,0x286084)
  g.panel(x,.324,-.507,.827,.637,0x2c322d)
  for(let i=0;i<8;i++)g.panel(x-.06,.874-i*.069,-.497,[.667,.561,.458][i%3],.016,plaster)
  ramp(f,g,m,k)
  apron(f,m,outer*2,1.392)
  basin(g,m+(k?-4.677:3.331),2.145)
}

function mast(f:Face,g:Face,u:number,z:number,h:number,height:number){
  f.box(u,h+.192,z,1.31,.385,1.06,0xb9b7af)
  f.drum(u,h+.37,z,.116,height,.058,0x838587,6)
  f.box(u,h+height-.836,z,1.012,.068,.084,steel)
  for(const s of sides){
    const v=h+height-.738+s*.13
    f.box(u+s*.457,v,z,.194,1.202,.159,0xbcbec1)
    g.box(u+s*.457,v,z+.077,.156,1.131,.051,0xeeeeeb)
    g.box(u+s*.438,h+height-1.563,z,.07,.32,.123,steel)
  }
  g.drum(u,h+.4,z+.179,.024,height-1.18,.024,0x535351,5)
  for(let i=0;i<6;i++)g.box(u,h+.782+i*.443,z,.268,.031,.28,0x727674)
}

// North refers to the surveyed short frontage, not the first OSM edge.
export function lakeHostel(fs:Face[],near:Batch,b:Building,h:number,frontIndex=0){
  const front=fs[frontIndex],m=front.width*.5,g=front.in(near)
  const name=b.id===-283?'MULLAI':b.id===-273?'THAMARAI':'MANORANJITHAM'
  const levels=Math.round(h/3.17)
  for(const f of fs){
    const d=f.in(near)
    if(f===front)entrance(f,d,h,levels,name)
    else flank(f,d,h,levels,f.outward[0]>.75,Math.abs(f.outward[0])>.75)
    parapet(f,d,h)
  }
  front.box(m,h+1.169,-4.65,6.13,2.34,4.24,plaster)
  front.box(m,h+2.383,-4.65,6.45,.179,4.53,white)
  front.panel(m,h+.769,-2.502,3.45,.684,white,F.mesh,2,.4)
  if(name==='THAMARAI'){
    for(const [u,z,rise] of [[3,-2.5,6.41],[9,-1.277,5.234],[m+4,-2.6,7.19],[3,-11,5.64],[3.4,-21,6.87]])
      mast(front,g,u,z,h,rise)
    front.drum(1.31,h,-4.17,.081,6.45,.049,0x717679,6)
    front.drum(1.31,h+6.45,-4.17,.033,1.53,.021,0x747776,6)
  }
}

function hall(f:Face,g:Face,x:number,w:number,stairs:boolean){
  const bottom=.58,top=3.36,depth=stairs?6.18:5.16
  // Model the open lobby beyond the top step, including the stairs and
  // railing glimpsed through the left doorway of 270r and 271r.
  f.box(x,bottom/2,-depth/2,w,bottom,depth,0x857c6b)
  f.box(x,top+.09,-depth/2,w,.18,depth,0x746b5e)
  f.panel(x,bottom,-depth,w,top-bottom,stairs?0x8e8275:0x483e39,F.stucco)
  for(const s of sides){
    const u=x+s*(w*.5-.012)
    f.box(u,1.95,-depth/2,.024,2.91,depth,stairs?0xb8afa1:0x716351)
    g.box(u-s*.014,.69,-depth/2,.026,.218,depth,0x544e43)
  }
  if(stairs){
    const stairX=x-.879
    for(let i=0;i<12;i++){
      const y=bottom+1.736-i*.144,z=-5.719+i*.27
      f.box(stairX,y*.5,z,2.336,y,.271,0xb6ac9b)
      g.box(stairX,y-.034,z+.131,2.354,.059,.068,0x958c7d)
    }
    g.box(stairX,.662,-2.429,2.36,.169,.236,0x9d9584)
    const rail=stairX+1.07
    for(let j=0;j<8;j++){
      const y=.673+j*.237,z=-2.67-j*.414
      g.box(rail,y+.397,z,.048,.943,.048,charcoal)
    }
    for(const y of [1.162,1.571]){
      const point=(a:number,t:number,r:number)=>f.pt(rail+a,y+t*1.659+r,-2.67-t*2.898)
      const n=Math.hypot(1,.573)
      g.geo.quad(point(-.046,0,0),point(.046,0,0),point(.046,1,0),point(-.046,1,0),
        [f.outward[0]*.573/n,1/n,f.outward[2]*.573/n],0x644630)
      for(const s of sides){
        const a=s*.046,start=s<0?1:0,end=1-start
        g.geo.quad(point(a,start,-.063),point(a,end,-.063),point(a,end,0),point(a,start,0),
          [s*f.x,0,s*f.z],0x51382a)
      }
    }
    const [x0,,z0]=f.pt(x-w*.5+.048,0,-.644),[x1,,z1]=f.pt(x-w*.5+.048,0,-3.971)
    const wall=new Face(g.geo,[x0,z0],[x1,z1])
    wall.panel(1.86,1.544,0,2.392,1.302,0x9f9479)
    wall.panel(1.86,1.603,.012,2.298,1.184,0xede5cb)
    grille(wall,1.86,1.603,.047,2.298,1.184)
    g.box(x+1.49,1.694,-4.699,1.433,2.23,.644,0x7e705e)
    g.box(x+1.49,2.852,-4.699,1.58,.101,.706,0x595345)
    for(let i=0;i<6;i++)g.box(x+.996,.635+i*.128,-3.781,.77,.123,.794,i%2?0x93836e:0xa2947e)
  }else{
    // Open timber returns and long tables in the dark dining room.
    for(const s of sides){
      f.box(x+s*(w*.5-.098),1.936,-.397,.136,2.732,.976,0xa46425)
      g.box(x+s*(w*.5-.167),1.978,-.493,.023,2.28,.655,0xc87d2d)
      g.box(x+s*.526,1.251,-3.676,.989,.054,2.534,0x9d9b8e)
      for(const t of sides)g.box(x+s*.758,.918,-3.719+t*1.041,.05,.667,.051,steel)
      g.box(x+s*.734,3.287,-2.581,.092,.065,1.41,0xf6f4de)
    }
    f.box(x,3.303,.001,w,.114,.162,0xbe7729)
    f.panel(x,1.275,-5.131,1.76,.804,0x877f70,F.door)
  }
}

export function dMess(f:Face,near:Batch,h:number){
  const g=f.in(near)
  // South elevation, west end at u = 0. The two openings share a flight
  // of pale stone steps and have separate blue signs over the lintel.
  const a=.986,b=6.279,c=7.835,d=10.524,right=13.67
  pier(f,a*.5,a,h)
  pier(f,(b+c)*.5,c-b,h)
  pier(f,(d+right)*.5,right-d,h)
  for(const [left,end,stairs] of [[a,b,true],[c,d,false]] as const){
    const x=(left+end)*.5,w=end-left
    hall(f,g,x,w,stairs)
    bay(f,g,x,w,h,4,1,false,stairs?4:2)
    f.panel(x,3.36,-.65,w,h/4-3.36,plaster,F.stucco)
    slab(f,x,w,3.502,.287)
    nameBoard(f,x,stairs?'AVVAIYAR BLOCK':'D.MESS',stairs?3.57:2.396,stairs?4.036:3.958,.071)
  }
  f.stairs((a+d)*.5,-.034,d-a+.64,.58,1.414,0xbeb8a5,4,0xd1cabd)
  apron(f,(a+d)*.5,d-a+.64,1.38)
  const x=(b+c)*.5
  floodlight(g,x,.093)
  g.sign('KIND ATTENTION',x,2.672,.073,.793,.154,'#ad2414')
  g.panel(x,2.272,.077,.793,.326,0xbe2d14)
  for(let j=0;j<3;j++)g.panel(x,2.509-j*.081,.083,.648-j*.042,.022,white)
  g.sign('AVVAIYAR BLOCK',x-.379,1.996,.072,.651,.166,'#dec653','#302f24')
  g.sign('D.MESS',x+.379,1.996,.072,.651,.166,'#dec653','#302f24')
  const n=Math.round((f.width-right)/4.98),pitch=(f.width-right)/n,w=pitch*.681
  for(let j=0;j<n;j++){
    const left=right+pitch*j
    bay(f,g,left+w/2,w,h,4,0,j%3===1,j)
    pier(f,left+(w+pitch)*.5,pitch-w,h)
  }
  parapet(f,g,h)
  for(const [u,rise] of [[4,4.68],[13.43,6.841],[f.width*.674,5.34]])mast(f,g,u,-3.47,h,rise)
}
