import * as T from 'three'
import { randomSequence, type Point } from './data.ts'
import { paint } from './geometry.ts'

// Each continuous straight run has two faces, two chamfers and a crown.
// The two rows of the atlas carry the five-block avenue paint cycle and
// five repetitions of the two-block paint cycle used on side streets.
function surface(){
  const rng=randomSequence(18857)
  const map=paint(2048,512,c=>{
    for(const main of [true,false]){
      const y=main?0:256,count=main?5:10
      for(let i=0;i<count;i++){
        const x=Math.round(i*2048/count),w=Math.round((i+1)*2048/count)-x
        c.fillStyle=i%(main?5:2)?'#e7e5dc':'#272729'
        c.fillRect(x,y,w,256)
        if(i===0&&main){
          c.fillStyle='#dfa528'
          c.fillRect(0,y,12,256);c.fillRect(w-12,y,24,256);c.fillRect(2036,y,12,256)
        }
        c.fillStyle='rgba(18,16,12,.45)';c.fillRect(x,y,2,256)
        c.fillStyle='rgba(255,251,221,.41)';c.fillRect(x+2,y,1,256)
      }
      const gradient=c.createLinearGradient(0,y,0,y+256)
      for(const [t,a] of [[0,.76],[.18,.12],[.28,.025],[.72,.025],[.82,.12],[1,.76]]){
        gradient.addColorStop(t,'rgba(47,36,26,'+a+')')
      }
      c.fillStyle=gradient;c.fillRect(0,y,2048,256)
    }
    // Pigment loss along expansion joints and aggregate in the top coat.
    for(let i=0;i<47000;i++){
      c.fillStyle=i%3?'#68523942':'#d8d2c92c'
      c.fillRect(rng()*2048,rng()*512,.4+2.8*rng(),.3+1.7*rng())
    }
  })
  map.wrapS=T.RepeatWrapping
  return new T.MeshLambertMaterial({map})
}

function open(x:number,z:number){
  return (x>-77.76&&x< -75&&z>75&&z<111) || // Kaari
    (x>-138&&x< -128&&z> -56&&z< -41) || // Central Library
    (x>104&&x<182&&z> -169&&z< -161.8) || // Tech Park
    (x>154&&x<166&&z> -149&&z< -18) || // continuous Vendhar plaza
    (x>=-9&&x<118&&z>229.7&&z<245)|| // hostel lane and shop fronts
    (x>47&&x<59&&z> -17&&z< -6) // Java
}
type Tile={positions:number[],uv:number[],indices:number[]}

export function createKerbs(rings:Point[][]){
  const root=new T.Group(),tiles=new Map<string,Tile>(),material=surface()
  let n=0
  for(const ring of rings)for(let i=1;i<ring.length;i++){
    const [x,z]=ring[i-1],dx=ring[i][0]-x,dz=ring[i][1]-z
    const l=Math.hypot(dx,dz)
    if(!l)continue
    const tx=dx/l,tz=dz/l,blocks=Math.ceil(l/1.6)
    const kind=(j:number)=>{
      const k=(j+.5)/blocks,px=x+dx*k,pz=z+dz*k
      if(open(px,pz))return 0
      return px<365&&px>-299&&Math.abs(pz)<20?5:10
    }
    for(let j=0;j<blocks;){
      const cycle=kind(j)
      if(!cycle){j++;continue}
      let end=j+1
      while(end<blocks&&end-j<48&&kind(end)===cycle)end++
      const mid=(j+end)/2/blocks
      const key=Math.floor((x+dx*mid)/145)+'/'+Math.floor((z+dz*mid)/145)
      if(!tiles.has(key))tiles.set(key,{positions:[],uv:[],indices:[]})
      const {positions,uv,indices}=tiles.get(key)!
      const v0=cycle===5?1:.5
      const edge=(k:number,offset:number,y:number,s:number)=>{
        const t=k*l/blocks+(k===j?-.004:.004)
        positions.push(x+tx*t-tz*offset,y,z+tz*t+tx*offset)
        uv.push((n%cycle+k-j)/cycle,v0-.006-s*.488)
      }
      const profile=[[-.15,-.065,0],[-.15,.18,.27],[-.128,.202,.306],
        [.128,.202,.694],[.15,.18,.73],[.15,-.065,1]]
      for(let f=0;f<profile.length-1;f++){
        const a=positions.length/3
        const [r,h,s]=profile[f],[r1,h1,s1]=profile[f+1]
        edge(j,r,h,s);edge(j,r1,h1,s1);edge(end,r1,h1,s1);edge(end,r,h,s)
        indices.push(a,a+1,a+2,a,a+2,a+3)
      }
      // End faces only at breaks, including the pedestrian landings.
      for(const k of [j,end]){
        if(k===j?(k>0&&kind(k-1))||(!k&&i>1):(k<blocks&&kind(k))||(k===blocks&&i<ring.length-1))continue
        const a=positions.length/3
        for(const [r,h,s] of profile)edge(k,r,h,s)
        for(let t=1;t<5;t++)if(k===j)indices.push(a,a+t+1,a+t)
        else indices.push(a,a+t,a+t+1)
      }
      n+=end-j;j=end
    }
  }
  for(const {positions,uv,indices} of tiles.values()){
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geometry.setIndex(indices);geometry.computeVertexNormals()
    const mesh=new T.Mesh(geometry,material)
    mesh.name='Painted kerbs';mesh.receiveShadow=true
    root.add(mesh)
  }
  return root
}
