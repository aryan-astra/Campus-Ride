import type { Batch, Face } from './geometry'
import { Finish as F } from './material'

const ivory=0xf1ebd9, truss=0x51443a, wood=0xb36a26, gold=0xe29e50
const sides=[-1,1]

// The two corners of panorama 279r/b show both the curved profile above
// the sign and the bare ends of the purlins below the green sheet metal.
function barrel(front:Face,back:Face,near:Batch,h:number,length:number){
  const w=front.width,m=w/2,rise=w*.208,over=.54
  const y=(u:number)=>h+rise*(1-((u-m)/m)**2)
  const count=16,purlins=[front.in(near),back.in(near)]
  for(let i=0;i<count;i++){
    const a=w*i/count,b=w*(i+1)/count
    const x=i===0?-.19:a,z=i===count-1?w+.19:b
    // Extend the outer chords past the wall without separating the
    // underside of the roof from the corners of the curved gable.
    const slope=(y(b)-y(a))/(b-a)
    const l=y(a)+.16+(x-a)*slope,r=y(b)+.16+(z-b)*slope,s=Math.hypot(z-x,r-l)
    const dx=-(r-l)/s,dy=(z-x)/s
    const end=-length-over
    // The corrugations run down the pitch. Keep the texture continuous
    // across segments by mapping its U axis along the length of the hall.
    const p=front.pt(x,l,over),q=front.pt(z,r,over)
    const t=front.pt(z,r,end),u=front.pt(x,l,end)
    front.geo.quad(u,p,q,t,[front.x*dx,dy,front.z*dx],0x549c86,F.awning,length/2.85,1)
    front.geo.quad(t,q,p,u,[-front.x*dx,-dy,-front.z*dx],0xd4c8ab)
    for(const f of [front,back]){
      // Fill in below the arch right down to the eaves.
      f.geo.quad(f.pt(a,h,0),f.pt(b,h,0),f.pt(b,y(b)+.16,0),f.pt(a,y(a)+.16,0),f.outward,ivory)
      f.geo.quad(f.pt(x,l-.051,over),f.pt(z,r-.051,over),
        f.pt(z,r,over),f.pt(x,l,over),f.outward,0x608b74)
    }
    if(i>0)for(const f of purlins)f.box(a,y(a)+.098,.252,.053,.082,.501,truss)
  }
  for(const sign of sides){
    front.box(m+sign*(m+.182),h+.002,-length/2,.026,.063,length+2*over,0x53856e)
  }
}

// Flat diagonal on a vertical face, used in the eaves web and the crossed
// timber glazing bars. The endpoints are centreline positions.
function brace(f:Face,a:number,b:number,y:number,z:number,d:number,t:number,c:number){
  const k=t*.5/Math.hypot(b-a,z-y),dx=(z-y)*k,dy=(a-b)*k
  f.geo.quad(f.pt(a+dx,y+dy,d),f.pt(b+dx,z+dy,d),
    f.pt(b-dx,z-dy,d),f.pt(a-dx,y-dy,d),f.outward,c)
}

function flank(f:Face,near:Batch,h:number){
  const w=f.width,m=w/2,g=f.in(near)
  f.panel(m,-.04,0,w,h+.04,0xa2c1cb,F.stucco,w/3)
  f.panel(m,0,.01,w,.114,0x898877)
  for(let j=1;j<9;j++)g.panel(m,j*(h-.31)/9,.011,w,.018,0x567076)
  f.panel(m,h-.31,.014,w,.31,0x75665a)
  for(const y of [h-.32,h-.015])f.box(m,y,.082,w,.043,.136,truss)
  const cells=Math.round(w/.72)
  for(let i=0;i<cells;i++){
    for(const s of sides)brace(g,(i+.5+s*.5)*w/cells,(i+.5)*w/cells,h-.315,h-.017,.127,.04,0x382c25)
  }
  // Cream perforated block screens. The dark reveal and overlapping
  // strips produce hundreds of apertures without per-hole box geometry.
  const pitch=w/3,span=pitch*.76,low=h*.458,high=h-.56
  for(let j=0;j<3;j++){
    const u=pitch*(j+.5)
    f.panel(u,low-.046,.018,span+.136,high-low+.11,0xf1e4c2)
    f.panel(u,low,.026,span,high-low,0xdac7a7)
    g.panel(u,low,.032,span,high-low,0x82735e)
    const cols=Math.round(span/.127)
    for(let i=0;i<=cols;i++){
      const x=u+span*(i/cols-.5)
      g.panel(x,low,.036,.051,high-low,0xf7e6c4)
    }
    for(let i=0;i<=9;i++){
      const y=low+i*(high-low)/9
      g.panel(u,y-.028,.042,span,.055,0xf9ebcc)
      g.panel(u,y-.039,.044,span,.011,0xc4a983)
    }
    if(j===2)continue
    const x=u+pitch*.5
    g.box(x,high-.299,.043,.47,.53,.082,0x86a9b9)
    g.panel(x,high-.521,.091,.376,.45,0xa4b4b4,F.mesh)
  }
}

function entrance(f:Face,near:Batch,h:number){
  const m=f.width/2,g=f.in(near),leaf=1.32,side=.86,half=leaf+side
  const sill=.48,top=h-.256,height=top-sill,center=(top+sill)/2
  f.panel(m,-.04,0,f.width,h+.04,0xd2be96,F.stucco,3)
  f.panel(m,0,.016,f.width,.126,0x8c7b59)
  f.stairs(m,.052,3.7,sill,1.05,0x898b86,3,0xb9b8a9)
  f.box(m,sill/2,.043,half*2,sill,.176,0xcfbe99)
  f.box(m,sill-.018,.226,leaf*2,.044,.362,ivory)
  for(const s of sides){
    // Three courses of buff stone facing with thin dark expansion joints.
    const band=(top-.126)/3,width=m-half,x=m+s*(m-width/2)
    const stone=[0xe4cca0,0xe9d5af,0xdac29a,0xeadabb,0xd4b483,0xe0c28c]
    for(let k=0;k<3;k++){
      const y=.126+k*band
      for(let j=0;j<5;j++)for(let i=0;i<3;i++){
        const u=x+(j-2)*width/5,r=(j*7+i*13+k*3+s+6)%stone.length
        g.panel(u,y+i*band/3,.022,width/5-.008,band/3-.008,stone[r],F.stucco)
      }
      if(k>0)f.panel(x,y-.015,.029,width,.023,0x695337)
    }
    const u=m+s*(leaf+side*.5)
    f.panel(u,sill,.042,side,height,0xb5b891,F.awning,.54)
    f.box(u,center,.069,side,.074,.064,0x835128)
    f.box(m+s*half,center,.067,.09,height,.102,0x88532b)
  }
  // Use the unframed glazing portion of a single pane so the atlas's
  // aluminium frame and handle don't show through the timber lattice.
  f.geo.quad(f.pt(m-leaf,sill,.041),f.pt(m+leaf,sill,.041),
    f.pt(m+leaf,top,.041),f.pt(m-leaf,top,.041),f.outward,
    0xd2b396,F.door,.235,.793,.018,.416)
  // Two glazed leaves with five rows of panes, brass hinges, long dark
  // pulls, and paired diagonal crossings matching the doors opposite.
  for(const s of sides){
    const u=m+s*leaf*.5
    for(const q of sides)f.box(u+q*leaf*.47,center,.083,.082,height,.078,wood)
    for(const q of sides){
      const y=center+q*(height*.5-.074)
      f.box(u,y,.085,leaf-.131,.144,.076,wood)
      g.box(u,y-q*.066,.13,leaf-.159,.018,.021,gold)
      const cross=center+q*height*.232
      for(const j of sides){
        const rail=u+j*leaf*.308
        for(const k of sides)g.box(rail,cross+k*.19,.093,leaf*.29,.065,.066,wood)
        brace(g,u-j*.218,u+j*.218,cross-.202,cross+.202,.133,.085,wood)
      }
      for(const t of [-1,0,1]){
        const y=center+t*height*.37,len=t===0?height*.464-.34:height*.26-.28
        g.box(u+q*leaf*.164,y,.092,.071,len,.067,wood)
      }
    }
    for(const t of [.15,.42,.72,.89])g.box(m+s*leaf,sill+height*t,.134,.042,.123,.025,0xcfb471)
    for(const offset of [-.59,.59])g.box(m+s*.095,center+offset,.162,.045,.067,.12,0x412f22)
    g.drum(m+s*.095,center-.61,.217,.022,1.22,.022,0x452f21,8)
  }
  // White hood and moulded fascia carry the blue name board.
  f.box(m,h-.122,.344,f.width+.33,.284,.756,ivory)
  f.box(m,h+.021,.355,f.width+.392,.069,.811,0xe8dbc7)
  g.box(m,h-.031,.732,f.width+.346,.023,.032,0xbfae96)
  g.box(m,h-.244,.723,f.width+.34,.036,.029,0xfff8e6)
  f.box(m,h+.607,.039,2.977,1.084,.112,0x85a6ae)
  // The plaque is almost 3:1 with unusually broad lettering.
  const name=f.geo.surfaces.label('GYM','#284469','#fffdf5',1.98)
  f.panel(m,h+.108,.108,2.89,.997,0xffffff,name)
  // Two small cameras fixed to the west corner of the hood in 279r.
  g.box(.108,h-.074,.81,.113,.087,.188,0xcaab82)
  for(const s of sides){
    g.box(.108+s*.128,h-.119,.901,.207,.082,.082,ivory)
    g.box(.108+s*.233,h-.119,.901,.018,.067,.067,0x414548)
  }
}

export function gym(fs:Face[],near:Batch,h:number){
  const [front,right,back,left]=fs
  barrel(front,back,near,h,right.width)
  for(const f of [right,left])flank(f,near,h)
  back.panel(back.width/2,-.04,0,back.width,h+.04,0x95b4c1,F.stucco,3)
  entrance(front,near,h)
}
