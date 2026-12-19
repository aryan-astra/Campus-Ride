import * as THREE from 'three'
import { hasFacades, loadFacades } from './photographs'

// Shared across the exterior tiles. 0 is midday and 1 is the warm evening preset.
export const architectureDusk = {value:0}

export const Finish = {
  paint: 0, stucco: 1, window: 2, mural: 3, glass: 4,
  arch: 5, stone: 6, office: 7, mesh: 8,
  balcony: 9, crest: 10, auditorium: 11, panel: 12,
  awning: 13, fan: 14, door: 15, rosette: 16, bronze: 17
} as const

type Context = CanvasRenderingContext2D
const size = 512
// One texture holds labels above a dedicated strip of four room elevations.
// Derive both shader coordinates from the same layout as the canvas painter.
const signColumns=4, signRows=32, signHeight=64
const interiorTop=signRows*signHeight
const atlasHeight=interiorTop+size
function surface(w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas.getContext('2d', {alpha:false})!
}

function texture(ctx: Context) {
  const map = new THREE.CanvasTexture(ctx.canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.flipY = false
  map.anisotropy = 4
  return map
}

// A tile is one structural bay, except for glass and masonry which are measured in metres.
// All artwork here is painted locally. No network or third-party photos are needed in play.
function drawTile(g: Context, style: number) {
  let seed = style * 512
  const random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296
  function rect(c: string, x: number, y: number, w: number, h: number) {
    g.fillStyle = c
    g.fillRect(x, y, w, h)
  }
  function fade(x:number, y:number, w:number, h:number, shade: number) {
    const gradient = g.createLinearGradient(x, y, x, y + h)
    gradient.addColorStop(0, 'rgba(21,34,42,'+shade+')')
    gradient.addColorStop(1, 'rgba(21,34,42,0)')
    g.fillStyle=gradient
    g.fillRect(x, y, w, h)
  }
  function ring(x:number,y:number,r:number,fill:string,line:string,w:number) {
    g.beginPath()
    g.arc(x, y, r, 0, 2*Math.PI)
    g.fillStyle=fill
    g.fill()
    g.lineWidth=w
    g.strokeStyle=line
    g.stroke()
  }
  function glazing(x:number,y:number,w:number,h:number,cols:number,rows:number,blue=false){
    const dx = w/cols, dy = h/rows
    const s = Math.max(1.4,dx*.038)
    rect('#163348',x,y,w,h)
    for(let c=0;c<cols;c++)for(let r=0;r<rows;r++) {
      const X=x+dx*c, Y=y+dy*r
      const light= Math.round(random() * (blue ? 15:22))
      const gradient = g.createLinearGradient(X,Y,X+dx*.23,Y+dy)
      gradient.addColorStop(0,blue?`rgb(22,${84+light},${132+light})`:`rgb(${16+light},${27+light},${39+light})`)
      gradient.addColorStop(1,blue?`rgb(11,${68+light},${106+light})`:`rgb(${25+light},${37+light},${43+light})`)
      g.fillStyle=gradient
      g.fillRect(X+s,Y+s,dx-s,dy-s)
      rect('#cdecf542',X+s,Y+s,s*.38,dy-s)
      rect('#fafbf839',X+s,Y+dy-s,dx-s,s)
      if(!blue && style!==15 && random()>.65) {
        const depth = dy*(.16 + random()*.65)
        rect('#d7c79b49',X+s,Y+s,dx-s,depth)
        for(let j=0;j<depth;j+=6)rect('#252f472b',X+s,Y+s+j,dx-s,1.7)
      }
    }
  }
  rect('#f6f6f5',0,0,size,size)
  if([1,2,7,9].includes(style)){
    for(let i=0;i<250;i++)fade(random()*512,0,1+random()*4,20+180*random(),random()*.028)
    if(style!==1) {
      rect('#cfcec9',0,1,512,4)
      fade(0,4,512,52,.22)
      const x = style===7?26:style===9?39:104
      const w=512-x*2
      rect('#a8b3b5',x-10,92,w+20,256)
      rect('#38414a',x-5,97,w+10,247)
      glazing(x,111,w,224,style===7?5:3,1)
      if(style===7||style===9) {
        rect('#abb6b7',x,166,w,4)
        rect('#d5d4cf',x,172,w,2)
      }
      fade(x,102,w,68,.56)
      rect('#818b8d',x-6,344,w+12,9)
      rect('#e5e3dc',x-13,352,w+26,9)
      fade(x-12,361,w+24,38,.32)
      if(style===9){
        rect('#243949',0,326,512,8)
        for(let i=0;i<17;i++) rect('#5b6a73',i*32,326,4,41)
        rect('#a4aaad',0,368,512,6)
        rect('#ffffff',0,374,512,14)
        fade(0,388,512,41,.4)
      }
    }
  } else if(style===3){
    // Original festival mural for the end wall of Sannasi C Block.
    for(let i=0;i<5;i++){
      const y=i*102.4
      glazing(220,y+28,72,49,2,1)
      rect('#c5c3be',214,y+77,84,4)
      fade(214,y+81,84,9,.38)
    }
    for(let i=0;i<260;i++){
      const x=76+random()*358
      const y=236+random()*129
      rect(['#bf4446','#1a567a','#db8c35','#20465a'][i%4],x,y,random()*7,random()*7)
    }
    g.save()
    g.translate(256,197)
    for(let i=0;i<12;i++){
      g.rotate(Math.PI/6)
      rect('#153d50',-12,57,24,24)
    }
    ring(0,0,61,'#268697','#1a384a',12)
    ring(0,0,49,'#2b6683','#cfe3df',4)
    ring(0,0,38,'#094975','#eec243',6)
    g.fillStyle='#c2e1e7'
    for(let i=0;i<6;i++){
      g.rotate(Math.PI/3);rect('#c2e1e7',-2,7,4,23)
    }
    g.rotate(-.08)
    g.textAlign='center'
    g.font='italic 900 90px "Liberation Sans",Arial,sans-serif'
    g.lineJoin='round'
    for(const [c,w] of [['#153b56',20],['#f7d460',13],['#b42f32',9]] as const){
      g.strokeStyle=c;g.lineWidth=w;g.strokeText('AARUUSH',0,134,384)
    }
    g.fillStyle='#ebbb34';g.fillText('AARUUSH',0,134,384)
    g.restore()
  } else if(style===6||style===12) {
    const h = style===6?64:128
    const w = 256
    for(let r=0;r<512/h;r++)for(let c=0;c<512/w;c++) {
      const v=238+Math.floor(random()*17)
      rect(`rgb(${v},${v},${v})`,c*w,r*h,w,h)
      rect(style===12?'#87929d':'#bdbfc0',c*w,r*h,w,2.4)
      if(style!==6)rect(style===12?'#9aa3ad':'#c9c9c7',c*w,r*h,2.4,h)
      rect('#ffffff',c*w,r*h+3,w,1.5)
    }
  } else if(style===4) glazing(0,0,512,512,5,5,true)
  else if(style===5) {
    // Narrow arched glazing in the upper tiers of the University Building.
    for(let y=0;y<512;y+=32)rect('#d3d0cc',0,y,512,1)
    g.save()
    g.translate(0,74)
    g.scale(1,.35)
    g.beginPath()
    g.moveTo(84,1225)
    g.lineTo(84,0)
    g.arc(256,0,172,Math.PI,2*Math.PI)
    g.lineTo(428,1225)
    g.closePath()
    for(const [c,w] of [['#b4aca1',43],['#faf8ee',33],['#827b70',11]] as const){
      g.strokeStyle=c;g.lineWidth=w;g.stroke()
    }
    g.clip()
    glazing(84,-172,344,1396,3,9,true)
    fade(84,-170,344,200,.37)
    g.restore()
    rect('#f2efde',223,4,66,21)
    rect('#e1dbd0',52,501,408,6)
    fade(48,507,416,5,.39)
  } else if(style===8||style===13) {
    for(let i=0;i<size;i+=24) {
      if(style===8){rect('#474d53',0,i,512,22);rect('#929ca4',0,i,512,6);rect('#dbe0df',0,i,512,3)}
      else{rect('#ababab',i,0,6,512);rect('#d6d6d6',i+6,0,4,512)}
    }
  } else if(style===10||style===16) {
    const center=style===10?'#507782':'#e6e2da'
    for(let y=0;y<512;y+=32)rect('#dad4ce',0,y,512,1)
    ring(256,256,195,'#d8c9ac','#aa9788',4)
    ring(256,256,182,'#fff9e9','#fefefe',10)
    ring(256,256,159,center,'#af976b',7)
    g.save();g.translate(256,256)
    for(let i=0;i<18;i++) {
      g.rotate(Math.PI/9)
      ring(0,173,5,'#c3ae89','#eae4c9',2)
      if(style===16){
        g.fillStyle='#f8f5ed'
        g.beginPath();g.ellipse(0,98,14,51,0,0,Math.PI*2);g.fill()
      }else rect('#f5d395',-2.5,121,5,26)
    }
    g.restore()
    g.textAlign='center'
    g.fillStyle='#fff6e2'
    g.font='bold 106px serif'
    if(style===10){g.fillText('SRM',256,294);rect('#d7b675',181,313,150,4)}
    else ring(256,256,46,'#fffdf2','#958975',5)
  } else if(style===11) {
    rect('#c89f56',108,111,296,308)
    rect('#fcf2cd',125,126,262,274)
    glazing(140,140,232,244,5,6)
    rect('#b19057',80,427,352,9)
    fade(76,436,360,48,.41)
    g.beginPath();g.moveTo(68,104);g.lineTo(256,24);g.lineTo(444,104)
    g.closePath();g.fillStyle='#ebc377';g.fill();g.lineWidth=9;g.strokeStyle='#b29559';g.stroke()
    fade(70,105,372,40,.3)
  } else if(style===14) {
    ring(256,256,196,'#364047','#a3a9aa',9)
    for(let r=22;r<201;r+=14)ring(256,256,r,'#00000000','#929fa4',3)
    ring(256,256,53,'#b8bdbe','#858f94',6)
    for(let j=26;j<488;j+=40)rect('#a8aeae',j,34,18,6)
  } else if(style===15) {
    glazing(0,0,512,512,4,1)
    rect('#8e9fa4',0,92,512,9)
    rect('#ecf1efa6',0,292,512,16)
    for(const x of [235,271])rect('#dccb9e',x,248,5,96)
    rect('#758086',0,486,512,26)
  }
}

// A procedural horizon reflected by the glass. It has a canopy, distant
// buildings and broken clouds. It is never drawn over the outdoor sky.
function reflection() {
  const sky=surface(1024,256)
  const grad=sky.createLinearGradient(0,0,0,256)
  grad.addColorStop(0,'#385f90')
  grad.addColorStop(.64,'#94b7d1')
  grad.addColorStop(.79,'#dbe8ed')
  grad.addColorStop(.82,'#4d6868')
  grad.addColorStop(1,'#576868')
  sky.fillStyle=grad
  sky.fillRect(0,0,1024,256)
  let seed=4321
  const rand=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
  for(let i=0;i<70;i++){
    const x=rand()*1024,y=rand()*170
    sky.fillStyle='#ffffff21'
    for(let j=0;j<7;j++){
      sky.beginPath()
      sky.ellipse(x+rand()*70,y+rand()*12,26+rand()*45,2+rand()*7,0,0,2*Math.PI)
      sky.fill()
    }
  }
  for(let k=0;k<23;k++){
    const x=k*45,w=13+rand()*24
    const ht=rand()*62
    sky.fillStyle=['#879195','#606974','#a4a29b','#536474'][k%4]
    sky.fillRect(x,205-ht,w,ht+12)
    for(let y=208-ht;y<212;y+=5){
      sky.fillStyle='#314351'
      sky.fillRect(x+1,y,w-2,2.6)
      for(let i=x+2;i<x+w-1;i+=4){
        sky.fillStyle=rand()>.87?'#dccfb4':'#616f73'
        sky.fillRect(i,y,2,2)
      }
    }
  }
  for(let k=0;k<96;k++){
    const x=k*11,y=164+rand()*43
    sky.fillStyle='#26493d'; sky.fillRect(x,y,2,225-y)
    for(let j=0;j<29;j++){
      sky.fillStyle=['#315544','#4b6950','#2d4c3d','#658054'][j%4]
      sky.beginPath()
      sky.arc(x+(rand()-.5)*20,y+rand()*18,1+rand()*6,0,Math.PI*2)
      sky.fill()
    }
  }
  const map=texture(sky)
  map.wrapS=THREE.RepeatWrapping
  return map
}

// Reuse a fine plaster grain instead of reading sixteen large canvases back
// from the graphics driver on startup.
function addGrain(ctx:Context){
  const grain=surface(256,256)
  const pixels=grain.createImageData(256,256)
  let seed=872
  for(let k=0;k<pixels.data.length;k+=4){
    seed=Math.imul(1664525,seed)+1013904223>>>0
    pixels.data[k]=pixels.data[k+1]=pixels.data[k+2]=seed>>>24
    pixels.data[k+3]=255
  }
  grain.putImageData(pixels,0,0)
  ctx.save()
  ctx.globalCompositeOperation='multiply'
  ctx.globalAlpha=.05
  ctx.fillStyle=ctx.createPattern(grain.canvas,'repeat')!
  ctx.fillRect(0,0,2048,2048)
  ctx.restore()
}

// The reserved bottom strip of the lettering atlas stores four interior elevations.
// Their depth is reconstructed in the fragment shader close to a window.
function interiors(g:Context){
  g.save()
  g.translate(0,interiorTop)
  const fill=(c:string,x:number,y:number,w:number,h:number)=>{
    g.fillStyle=c;g.fillRect(x,y,w,h)
  }
  for(let j=0;j<4;j++){
    fill(['#dccaa5','#d5d7ce','#d0d2c4','#eadbb9'][j],0,0,512,512)
    fill('#a69f85',0,481,512,31)
    fill('#ab9e83',0,0,512,11)
    const shade=g.createLinearGradient(0,0,0,512)
    shade.addColorStop(0,'#28252177')
    shade.addColorStop(.21,'#382e1e15')
    shade.addColorStop(1,'#170d1066')
    g.fillStyle=shade;g.fillRect(0,0,512,512)
    if(j===2){
      fill('#737d7e',86,145,246,200)
      fill('#2b4844',94,153,230,184)
      for(let i=0;i<7;i++)fill(i%3?'#ebe3e0':'#ecd996',104+i%4*55,161+Math.floor(i/4)*89,44,68)
      fill('#554632',124,365,389,148)
      fill('#c1935b',117,367,396,18)
    }else{
      if(j!==1){
        fill('#deb477',26,151,128,361)
        fill('#5d3726',33,156,114,356)
        fill('#8a694d',43,164,94,344)
        fill('#d3bd73',124,292,11,15)
      }else{
        fill('#594834',32,159,162,356)
        fill('#895939',42,167,66,332)
        fill('#9d7047',114,167,68,332)
      }
      fill('#705439',256,117,167,139)
      fill('#f7efe7',265,124,149,126)
      fill('#577b92',278,137,123,99)
      fill('#346d67',278,199,123,37)
      fill('#362719',208,337,284,16)
      for(let i=0;i<9;i++)fill(['#c76746','#377f6c','#5c5d8c'][i%3],239+10*i,281+i%4*5,9,56-i%4*5)
      fill('#3b3a38',370,284,91,55)
      fill('#738284',375,288,81,42)
      fill('#77583d',222,350,13,162)
      fill('#795738',474,350,11,162)
      fill('#2b343a',285,332,95,86)
      fill('#45434a',296,418,10,96)
      fill('#45434a',358,418,10,96)
    }
    fill('#ffefd1',162,69,136,10)
    fill('#fffde9',170,70,120,7)
    g.translate(512,0)
  }
  g.restore()
}

// Periodic, packed noise. One read supplies broad discolouration, vertical
// runoff and fine aggregate. Trilinear filtering avoids crawling grain in motion.
function weatherMap(){
  let seed=173
  const n=256, pixels=new Uint8Array(n*n*4)
  const grid=new Uint8Array(n*n)
  for(let i=0;i<grid.length;i++)grid[i]=(seed=Math.imul(seed,1664525)+1013904223>>>0)>>>24
  function noise(x:number,y:number,w:number,h:number){
    const u=x*w/n,v=y*h/n
    const i=u|0,j=v|0,ii=(i+1)%w,jj=(j+1)%h
    const a=(u-i)**2*(3-2*(u-i)),b=(v-j)**2*(3-2*(v-j))
    const top=grid[j*n+i]*(1-a)+grid[j*n+ii]*a
    return top*(1-b)+(grid[jj*n+i]*(1-a)+grid[jj*n+ii]*a)*b
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=y*n+x
    pixels[4*i]=.45*noise(x,y,5,6)+.33*noise(x,y,16,16)+.22*noise(x,y,42,42)
    pixels[4*i+1]=.6*noise(x,y,66,5)+.4*noise(x,y,143,14)
    pixels[4*i+2]=.5*noise(x,y,110,110)+.5*grid[i]
    pixels[4*i+3]=grid[i]
  }
  const tex=new THREE.DataTexture(pixels,n,n)
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping
  tex.minFilter=THREE.LinearMipmapLinearFilter
  tex.magFilter=THREE.LinearFilter
  tex.generateMipmaps=true
  tex.needsUpdate=true
  return tex
}

export class Surfaces {
  readonly photos=hasFacades
  readonly material: THREE.MeshLambertMaterial
  private signs=surface(signColumns*size,atlasHeight)
  private labels=new Map<string,number>()
  private signTexture=texture(this.signs)
  constructor() {
    const atlas = surface(2048,2048)
    const tile = surface(size,size)
    for(let j=0;j<16;j++){
      drawTile(tile,j+1)
      atlas.drawImage(tile.canvas,j%4*size, Math.floor(j/4)*size)
    }
    addGrain(atlas)
    interiors(this.signs)
    const map=texture(atlas), names=this.signTexture, horizon=reflection(), weather=weatherMap()
    const {sheet,ready}=loadFacades()
    this.material=new THREE.MeshLambertMaterial({vertexColors:true})
    this.material.onBeforeCompile=shader=>{
      shader.uniforms.uAtlas={value:map}
      shader.uniforms.uPhotos={value:sheet}
      shader.uniforms.uPhotosReady=ready
      shader.uniforms.uWeather={value:weather}
      shader.uniforms.uDusk=architectureDusk
      shader.uniforms.uHorizon={value:horizon}
      shader.uniforms.uSigns={value:names}
      shader.vertexShader = 'attribute vec3 finishUV; varying vec3 vFinish; varying vec3 vWall;\n'+shader.vertexShader
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFinish = finishUV; vWall = vec3(abs(normal.x)>abs(normal.z)?position.z:position.x,position.y,position.z); if(abs(normal.y)>.55)vWall.x=position.x;')
      shader.fragmentShader='uniform sampler2D uPhotos; uniform float uPhotosReady; uniform sampler2D uWeather; uniform float uDusk; uniform sampler2D uAtlas; uniform sampler2D uHorizon; uniform sampler2D uSigns; varying vec3 vFinish; varying vec3 vWall;\n'+shader.fragmentShader
        .replace('#include <color_fragment>',`
          #include <color_fragment>
          float style = floor(vFinish.z+0.5);
          bool bronzeGlass = style==17.;
          if(bronzeGlass)style=4.;
          vec3 texel = vec3(1.0);
          bool smallWindow = false;
          float baySeed=0.;
          float paneTransmittance=0.;
          float falloff=1.;
          vec2 local=fract(vec2(vFinish.x,-vFinish.y));
          bool photo=style>=32.;
          bool mirrorPane=false;
          if(photo){
            if(uPhotosReady<.5)discard;
            float index=style-32.;
            float scale=index<6.?2.:1.;
            vec2 tile=vec2(mod(index,6.),floor(index/6.));
            vec2 uv=vec2(vFinish.x,-vFinish.y);
            vec2 sx=dFdx(uv),sy=dFdy(uv);
            vec2 edge=clamp(.88*(abs(sx)+abs(sy)),vec2(.003),vec2(.082));
            vec2 st=clamp(fract(uv),edge,1.-edge);
            texel=textureGrad(uPhotos,(tile+st*scale)/6.,clamp(sx,-.083,.083)*scale/6.,
                              clamp(sy,-.083,.083)*scale/6.).rgb;
            // Preserve the photograph's penumbra, patina and reveal edges.
            // Only blue-tinted glazing receives the additional reflection.
            mirrorPane=texel.b>texel.r*1.64 && texel.b>.064 && texel.r<.25 &&
              (index==0. || index==2. || index==12. || index==13. ||
               index==26. || index==28. || index>=33.);
            bool room=(index==15. || index==17. || index==18. || index==19. ||
                       index==21. || index==25.);
            smallWindow=room && max(texel.r,max(texel.g,texel.b))<.176 && texel.b>texel.r*.92;
            if(smallWindow){
              baySeed=fract(dot(floor(uv),vec2(.317,.673))+.46*step(.5,st.x));
              paneTransmittance=smoothstep(.012,.103,texel.g);
            }
            // White balance the overcast aerial views for scene lighting.
            vec3 balance=index==0.?vec3(1.13,1.18,1.03):
                         index==12.?vec3(.91,.97,1.07):
                         index==13.||index==14.?vec3(1.32,1.14,1.02):
                         index==23.?vec3(2.5,2.1,1.85):
                         index==31.?vec3(2.04,1.99,1.92):
                         index==32.?vec3(1.38,1.37,1.28):vec3(1.07,1.05,1.);
            diffuseColor.rgb=texel*balance;
          }else if(style > 0.5) {
            vec2 offset = vec2(mod(style-1.,4.),floor((style-1.)/4.));
            vec2 pixel = vec2(vFinish.x,-vFinish.y);
            vec2 dx=dFdx(pixel)*.25, dy=dFdy(pixel)*.25;
            // Keep the mip footprint in one cell even at grazing angles.
            vec2 margin = clamp((abs(dx)+abs(dy))*1.45,vec2(.003),vec2(.115));
            vec2 t = clamp(fract(pixel), margin, 1.0-margin);
            texel = textureGrad(uAtlas,(offset+t)*.25,clamp(dx,-.035,.035),clamp(dy,-.035,.035)).rgb;
            smallWindow=(style==2. || style==7. || style==9. || style==15.) && texel.b<.23 && texel.b>texel.r*1.18;
            if(smallWindow) {
              // Tint, sun blinds and occasional warm interior light vary per bay.
              vec3 seedVector=fract(vec3(floor(pixel),floor(pixel.y))*.1031);
              seedVector+=dot(seedVector,seedVector.yzx+33.33);
              baySeed=fract((seedVector.x+seedVector.y)*seedVector.z);
              paneTransmittance=smoothstep(.011,.056,texel.b)*(1.-smoothstep(.08,.18,texel.b));
              float seed=baySeed;
              float shade=step(t.y,.26+.21*fract(4.3*seed))*step(.74,seed);
              texel *= .7 + .66*seed;
              texel += vec3(.11,.093,.061)*shade+vec3(.18,.103,.06)*step(.946,seed);
              diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),.8);
            }
            if(bronzeGlass)texel=texel.b*vec3(.52,.39,.3);
            diffuseColor.rgb*=texel;
            if(style==2. || style==7. || style==9.){
              // Broad cast shade below projecting balcony slabs and a
              // narrower contact gradient at the jambs and lintel.
              float jamb=style==2.?.203:(style==7.?.051:.076);
              vec2 reveal=abs(t-vec2(.5,.438))-vec2(.5-jamb,.226);
              float gap=max(reveal.x,reveal.y);
              float rim=max(0.,1.-abs(gap)*21.);
              falloff=(1.-.26*rim)*(1.-.27*max(0.,1.-t.y*5.4));
              if(style==9.)falloff*=.76+.24*smoothstep(.1,.62,t.y);
              diffuseColor.rgb*=falloff;
            }
          }
          if(style < -.5) {
            float slot = -style-1.0;
            vec2 offset = vec2(mod(slot,${signColumns}.0),floor(slot/${signColumns}.0));
            vec2 cell = vec2(${size}.0,${signHeight}.0);
            vec2 label = (offset+vec2(vFinish.x,1.-vFinish.y))*cell;
            texel=texture2D(uSigns,label/vec2(textureSize(uSigns,0))).rgb;
            diffuseColor.rgb *= texel;
          }
          bool glassPane=mirrorPane || style==4. || (style==5. && texel.b>texel.r*1.6) || smallWindow;
          vec3 worldN = inverseTransformDirection(vNormal,viewMatrix);
          if(!glassPane && style>=0.) {
            // Wall coordinates stay in metres across the merged buildings.
            float horizontal=step(.55,abs(worldN.y));
            vec2 coord=vec2(vWall.x,mix(vWall.y,vWall.z,horizontal));
            vec4 dirt=texture2D(uWeather,coord*.104);
            vec4 aggregate=texture2D(uWeather,coord*.91+vec2(.22,.37));
            float plaster=style==0. || style==1. || style==2. || style==7. || style==9.?1.:.57;
            float damp=1.-smoothstep(.03,.61+.88*dirt.r,vWall.y);
            float runoff=smoothstep(.55,.88,dirt.g)*(.36+1.17*dirt.r);
            float age=.23*(dirt.r-.46)+.13*(aggregate.r-.42)+.14*(aggregate.b-.5);
            age+=runoff*.18+damp*(.18+.26*dirt.g);
            diffuseColor.rgb*=max(vec3(.53),vec3(1.)-vec3(.85,1.,1.11)*age*plaster);
            diffuseColor.rgb*=.74+.26*smoothstep(-.08,1.87,vWall.y);
            diffuseColor.rgb*=1.-.34*max(-worldN.y,0.);
          }
          if(glassPane){
            // A neutral glass substrate retains the sky colour after sunset.
            float luma=dot(diffuseColor.rgb,vec3(.27,.60,.13));
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(luma)*vec3(.76,.71,.69),uDusk*.83);
          }
        `)
        .replace('#include <opaque_fragment>',`
          // The reflected sky brightens above the surrounding tree line. The
          // view vector is transformed back to world space as the camera turns.
          if(glassPane) {
            vec3 v=normalize(vViewPosition);
            vec3 r=inverseTransformDirection(reflect(-v,normal),viewMatrix);
            float f=1.-abs(dot(normal,v));
            float fresnel=f*f*f;
            // Slight pane-to-pane offsets break up reflections at the mullions.
            vec2 grid=style==4.?vec2(5.):(style==5.?vec2(4.45,9.4):vec2(4.,1.));
            vec2 pane=vFinish.xy*grid;
            float glint=fract(dot(floor(pane),vec2(.438,.317)));
            vec2 skew=(fract(pane)-.5)*.009+vec2(glint-.5,.5-glint)*.014;
            // The canopy sinks beneath the line of sight from upper windows.
            vec2 reflectedUV = vec2(.5+atan(r.z,r.x)*.159154943, .824-.796*r.y-.17*min(1.,vWall.y*.042))+skew;
            vec3 landscape=texture2D(uHorizon,reflectedUV).rgb;
            float brightness=dot(landscape,vec3(.27,.6,.13));
            float light=0.;
            #if NUM_DIR_LIGHTS > 0
              light=max(dot(r,inverseTransformDirection(directionalLights[0].direction,viewMatrix)),0.);
            #endif
            float corona=pow(light,14.);
            vec3 amber=mix(vec3(.72,.48,.41),vec3(1.53,.72,.31),corona);
            landscape=mix(landscape,amber*brightness,uDusk);
            landscape+=vec3(1.,.66,.31)*corona*pow(light,85.)*1.35*smoothstep(.1,.43,brightness);
            if((style==9.||style==15.)&&dot(vViewPosition,vViewPosition)<42.*42.){
              // Trace just the first hit on the room walls. The separate
              // outdoor glass reflection remains fixed to the pane.
              vec3 n=worldN;
              vec3 viewDir=inverseTransformDirection(-vViewPosition,viewMatrix);
              vec3 ray=vec3(dot(viewDir,vec3(n.z,0.,-n.x)),viewDir.y*1.24,-dot(viewDir,n));
              vec3 origin=vec3(fract(vFinish.xy),0.);
              vec3 bounds=step(vec3(0.),ray);
              vec3 hit=abs(bounds-origin)/max(abs(ray),vec3(.00001));
              float d=min(hit.x,min(hit.y,hit.z));
              vec3 p=origin+ray*d;
              vec2 uv=vec2(d==hit.x?p.z:p.x,1.-p.y);
              float variant=style==15.?2.:0.;
              if(fract(dot(floor(vFinish.xy),vec2(.382,.27)))>.43)uv.x=1.-uv.x;
              float tile=d==hit.x?1.+variant:variant;
              vec2 roomUV=vec2(tile*${size}.0,${interiorTop}.0)+clamp(uv,.01,.99)*${size}.0;
              vec3 inner=textureLod(uSigns,roomUV/vec2(textureSize(uSigns,0)),1.).rgb;
              if(d==hit.y)inner=p.y>.5?vec3(.52,.49,.42):vec3(.22,.18,.14);
              float show=1.-smoothstep(22.,41.,length(vViewPosition));
              outgoingLight+=inner*show*(style==15.?.145:.086)*(1.-fresnel);
            }
            vec3 tint=bronzeGlass?vec3(.83,.61,.44):vec3(.33,.57,.79);
            tint=mix(tint,vec3(.74,.68,.64),uDusk);
            if(smallWindow){
              float lit=style==15.?.54:smoothstep(.68,.98,baySeed);
              outgoingLight+=landscape*(.09+.39*fresnel)*falloff;
              outgoingLight+=vec3(.44,.22,.073)*lit*uDusk*falloff*(.53+.52*local.y)
                *(.15+.85*paneTransmittance)*(1.-fresnel);
            }else{
              outgoingLight*=photo?.87:.82;
              outgoingLight+=landscape*tint*(photo?.53:1.)*(.27+texel.g+.47*fresnel)*(.93+.15*glint);
            }
          }
          #include <opaque_fragment>
        `)
    }
    this.material.addEventListener('dispose',()=>{map.dispose();names.dispose();horizon.dispose();weather.dispose();sheet.dispose()})
  }

  label(name:string,bg:string,fg:string,aspect:number) {
    const key=name+bg+fg+aspect.toFixed(1)
    const found=this.labels.get(key)
    if(found!==undefined)return found
    const j=this.labels.size
    if(j>=signColumns*signRows)return 0
    const g=this.signs
    g.save();g.translate(j%signColumns*size,Math.floor(j/signColumns)*signHeight)
    g.fillStyle=bg;g.fillRect(0,0,size,signHeight)
    g.textAlign='center';g.textBaseline='middle'
    g.font=(name==='Tech Park'||name==='A Place of Joyousness'?'italic ':'')+'bold 42px "Liberation Sans",Arial,sans-serif'
    g.translate(256,34)
    g.scale(Math.min(488/g.measureText(name).width,8/aspect),1)
    g.fillStyle=fg;g.fillText(name,0,0)
    g.restore()
    const style=-1-j
    this.labels.set(key,style)
    this.signTexture.needsUpdate=true
    return style
  }
}
