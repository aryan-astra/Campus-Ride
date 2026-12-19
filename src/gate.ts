import * as T from 'three'
import { Parts, paint } from './geometry.ts'
import { sundown } from './daylight.ts'
import { solid } from './motion.ts'

const ivory='#f8f0dc', rose='#efcec0', ochre='#ac7963', peach='#e4b8a5', shade='#966555', brass='#cfa040'
const pi=Math.PI
declare const __GATE_PHOTOS__:string
const facade=typeof __GATE_PHOTOS__==='string'&&__GATE_PHOTOS__
function crest(){
  return paint(512,512,c=>{
    c.translate(256,256)
    const ring=(r:number,color:string,width:number)=>{
      c.beginPath();c.arc(0,0,r,0,pi*2);c.strokeStyle=color;c.lineWidth=width;c.stroke()
    }
    c.fillStyle='#f3e6ce';c.beginPath();c.arc(0,0,248,0,pi*2);c.fill()
    const blue='#142e60'
    ring(242,blue,6);ring(227,'#b08c50',4);ring(159,blue,5)
    c.textAlign='center';c.fillStyle=blue;c.font='bold 53px serif'
    const txt='SRM UNIVERSITY'
    for(let i=0;i<txt.length;i++){
      c.save();c.rotate((i-(txt.length-1)/2)*.237);c.fillText(txt[i],0,-173);c.restore()
    }
    c.font='bold 32px serif';c.fillText('CHENNAI',0,207)
    for(let j=0;j<24;j++){
      c.save();c.rotate(j*pi/12);c.fillRect(-3,-147,6,18);c.restore()
    }
    c.font='bold 96px serif';c.fillText('SRM',0,42)
    c.font='bold 24px serif';c.fillText('LEARN  •  LEAP',0,84)
    c.fillRect(-70,-52,140,6)
    for(let j=-4;j<=4;j++)c.fillRect(j*14,-113+Math.abs(j)*10,10,61-Math.abs(j)*10)
  })
}
function nameplate(){
  return paint(2048,160,c=>{
    c.textAlign='center';c.font='bold 144px sans-serif'
    c.fillStyle='#8f6152';c.fillText('SRM UNIVERSITY',1028,138,2010)
    c.fillStyle='#122e68';c.fillText('SRM UNIVERSITY',1024,132,2010)
  })
}
function balustrade(p:Parts,x:number,y:number,z:number,length:number,side=false){
  const count=Math.round(length/.47)
  for(const [offset,h,w,col] of [[0,.22,.52,rose],[.17,.1,.48,ivory],[.92,.12,.41,peach],[1.03,.12,.5,ivory]] as const){
    p.box(col,x,y+offset,z,side?w:length,h,side?length:w)
  }
  for(let i=0;i<count;i++){
    const t=(i+.5)*length/count-length/2,xx=side?x:x+t,zz=side?z+t:z
    p.cyl(ivory,xx,y+.525,zz,.082,.68,1,8)
    p.cyl(rose,xx,y+.49,zz,.15,.36,.5,8)
    p.cyl(ivory,xx,y+.28,zz,.152,.1,1,8)
    p.cyl(ivory,xx,y+.764,zz,.107,.08,1,8)
  }
}
// The arch and the two narrower foot passages have open soffits on both sides.
function arch(p:Parts,x:number,r:number,spring:number,top:number,d:number) {
  const s=new T.Shape()
  s.moveTo(-r,spring)
  s.absarc(0,spring,r,pi,0,true);s.lineTo(r,top);s.lineTo(-r,top);s.closePath()
  p.add(new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:16}),rose,x,0,-d/2)
  const scale=r/4.6
  for(const dir of [-1,1]){
    for(const [dr,thick,depth,tone] of [[0,.17,.36,ivory],[.17,.12,.23,peach],[.29,.17,.28,rose],[.46,.07,.38,ivory],[.53,.12,.28,ochre]] as const){
      const rad=r+dr*scale
      const trim=new T.RingGeometry(rad,rad+thick*scale,52,1,0,pi)
      p.add(trim,tone,x,spring,dir*(d/2+depth*scale),1,1,1,dir<0?pi:0)
    }
    for(let i=0;i<32;i++){
      const theta=(i+.5)*pi/32
      p.box(rose,x+Math.cos(theta)*r*1.061,spring+Math.sin(theta)*r*1.061,dir*(d/2+.057*scale),r*.12,r*.104,.27*scale,0,theta)
    }
    p.box(brass,x,spring+r+.22*scale,dir*(d/2+.4*scale),.46*scale,.78*scale,.15*scale)
    p.ball(ochre,x,spring+r+.65*scale,dir*(d/2+.35*scale),.29*scale)
  }
}
// Paired carved lions at the ends of the cream forecourt rails (scene 199).
function guardian(p:Parts,x:number,z:number,side:number){
  for(const [y,w,h,tone] of [[.12,1.57,.24,ivory],[.32,1.41,.17,'#b99b7c'],[.72,1.31,.74,'#ccb18a'],
    [1.13,1.37,.11,'#b69973'],[1.23,1.56,.16,ivory],[1.35,1.15,.17,'#ede5d4']] as const){
    p.box(tone,x,y,z,w,h,w*1.19)
  }
  const stone='#efe9d9',honey='#d5c8af'
  p.ball(stone,x,1.82,z-.27,.49,.48,.58)
  p.ball(stone,x,2.03,z+.18,.357,.71,.37)
  for(const d of [-1,1]){
    p.ball(honey,x+d*.38,1.67,z-.08,.19,.28,.38)
    p.ball(stone,x+d*.197,1.71,z+.382,.127,.37,.144,.026*d)
    p.ball(stone,x+d*.201,1.484,z+.51,.149,.123,.216)
    p.ball(stone,x+d*.205,2.746,z+.28,.097,.122,.09)
    p.ball(honey,x+d*.129,2.559,z+.555,.061,.043,.044)
  }
  for(let i=0;i<16;i++){
    const theta=i*pi/8
    p.ball(i%2?honey:stone,x+.334*Math.cos(theta),2.46+.364*Math.sin(theta),z+.202,.114,.208,.12,theta)
  }
  p.ball(stone,x,2.478,z+.374,.297,.324,.226)
  p.ball(stone,x,2.406,z+.556,.196,.152,.158)
  p.ball('#bcab91',x,2.472,z+.686,.105,.069,.047)
  p.ball(ivory,x-side*.413,1.588,z-.465,.153,.143,.41)
}
function gandhi(p:Parts){
  const z=11.5,x=-.24,metal='#eeb339',light='#ffcf56',dark='#b57020'
  for(const [y,r,h,c] of [[.1,1.52,.2,peach],[.37,1.25,.36,rose],[.58,1.38,.08,ivory],[.72,1.13,.2,'#75452d'],[.85,.78,.09,metal]] as const)p.cyl(c,x,y,z,r,h,1,40)
  p.box('#37292a',x,.4,z+1.24,.61,.17,.06)
  p.ball(metal,x,3.7,z,.217,.257,.216)
  p.ball(light,x,3.61,z+.165,.115,.14,.103)
  p.ball(dark,x,3.64,z+.263,.052,.05,.04)
  p.cyl(metal,x,3.4,z,.119,.22)
  p.ball(metal,x,2.9,z,.38,.66,.25,.12)
  p.cyl(metal,x,2.11,z,.433,1.02,.69)
  for(const i of [-1,1]){
    p.ball(light,x+i*.195,3.62,z,.064,.087,.052)
    p.ball(dark,x+i*.086,3.679,z+.2,.064,.045,.018)
    p.ball(metal,x+i*.19,1.35,z+i*.126,.109,.52,.115)
    p.ball(metal,x+i*.19,.955,z+.07+i*.126,.117,.089,.215)
    p.ball(metal,x+i*.393,3.02,z,.143,.4,.16,i*.28)
    p.ball(metal,x+i*.536,2.675,z+.166,.094,.129,.3)
    p.ball(light,x+i*.54,2.68,z+.434,.085,.108,.117)
    for(let j=0;j<5;j++){
      p.ball(j%2===0?light:metal,x+i*(.038+.069*j),2.115,z+.325-j*.042,.049,.508,.066,.07*i)
    }
  }
  // Sculpted folds across the fixed bronze shawl.
  const cloth=new T.PlaneGeometry(1,1,26,21)
  const v=cloth.attributes.position
  for(let i=0;i<v.count;i++){
    const u=v.getX(i),t=v.getY(i)+.5
    const fold=.022*Math.cos(10*pi*t+3*u*u)
    v.setXYZ(i,x+.88*u,2.64+.77*t-.66*u*(1.-t*.94)+.46*u*u,z+.359-.86*u*u+fold)
  }
  cloth.computeVertexNormals()
  const shawl=new T.Mesh(cloth,new T.MeshStandardMaterial({color:'#e8b754',metalness:.52,roughness:.39,side:T.DoubleSide}))
  shawl.castShadow=shawl.receiveShadow=true
  p.root.add(shawl)
  p.cyl(dark,x-.54,2.035,z+.46,.029,2.33)
  for(let j=0;j<4;j++){
    const a=.27+j*.88,xx=x+Math.cos(a)*1.07,zz=z-Math.sin(a)*1.07
    p.cyl('#994829',xx,.805,zz,.17,.29,1.29)
    p.cyl('#c77e55',xx,.967,zz,.246,.051)
    for(let k=0;k<11;k++){
      const h=.119+(k*37%17)*.011
      p.ball(j===3?'#6d4329':k%3?'#52712c':'#95a63a',xx+.16*Math.sin(k),1.03+h*.52,zz+.15*Math.cos(k),.059,h,.056,.74*Math.sin(k))
    }
  }
}
export function createGate(){
  const p=new Parts()
  for(const dir of [-1,1]){
    arch(p,6.28*dir,4.58,6.46,11.88,2.48)
    const x=dir*13.24
    arch(p,x,.93,2.02,15.15,3.53)
    for(const i of [-1,1]){
      p.box(rose,x+i*1.655,7.575,0,1.45,15.15,3.53)
      p.box(peach,x+i*1.887,7.56,0,.38,15.12,3.91)
      p.box(ivory,x+i*1.887,7.76,0,.146,14.67,3.97)
      p.box(rose,x+i*1.762,.62,0,.99,1.22,4.05)
      p.box(ivory,x+i*1.762,1.22,0,1.15,.135,4.23)
      p.box(ochre,x+i*1.762,13.75,0,.73,.125,4.17)
      for(const z of [-1,1]){
        p.box(ochre,x+i*1.48,8.45,z*1.78,.073,8.91,.08)
        for(let k=0;k<10;k++)p.box(peach,x+i*1.23,4.95+k*.87,z*1.79,.41,.049,.079)
      }
      for(const col of [dir*2.01,dir*10.55]) {
        p.cyl(ivory,col,3.43,i*1.18,.32,5.8,.87,18)
        for(const [y,h,w,c] of [[.36,.72,.88,peach],[.77,.12,1,ivory],[.96,.22,.74,rose],[5.99,.14,.72,peach],[6.17,.205,.89,rose],[6.34,.15,1.07,ivory]] as const){
          p.box(c,col,y,i*1.18,w,h,w)
        }
      }
      p.box('#9b6a44',x,7.94,i*1.779,1.56,6.69,.048)
      p.ball('#9b6a44',x,11.28,i*1.778,.78,.923,.04)
      for(let j=0;j<15;j++)p.box('#b7804b',x,4.83+.421*j,i*1.81,1.51,.027,.013)
      for(const sign of [-1,1]){
        p.box(ivory,x+sign*.855,8.08,i*1.84,.131,6.9,.22)
        p.box(rose,x+sign*.927,11.27,i*1.87,.26,.22,.24)
      }
      p.ball(brass,x,12.37,i*1.86,.21,.31,.12)
      balustrade(p,x,3.66,i*2.01,2.52)
      const wedge=new T.Shape()
      wedge.moveTo(-2.408,0);wedge.lineTo(0,1.24);wedge.lineTo(2.408,0);wedge.closePath()
      p.add(new T.ExtrudeGeometry(wedge,{depth:.32,bevelEnabled:false}),rose,x,15.25,i*1.79-.16)
      p.ball(ochre,x,15.69,i*1.97,.239,.181,.08)
      for(const a of [-1,1]){
        p.box(ivory,x+a*1.165,15.9,i*1.946,2.75,.23,.55,0,-a*.48)
        p.box(ochre,x+a*.866,15.78,i*1.95,1.971,.069,.206,0,-a*.475)
      }
    }
    for(const [y,h,w,d,col] of [[13.42,.12,4.92,4,peach],[13.69,.27,5.08,4.15,ivory],[14.9,.093,4.98,4.05,ochre],[15.05,.23,5.11,4.19,rose],[15.24,.135,5.29,4.3,ivory]] as const)p.box(col,x,y,0,w,h,d)
  }
  p.box(rose,0,5.94,0,3.4,11.88,2.48)
  p.box(rose,0,12.866,0,21.94,2.02,2.48)
  for(const [y,h,w,c] of [[.5,1,3.69,peach],[1.11,.15,3.57,ivory],[6.21,.22,3.97,rose],[6.404,.15,4.03,peach]] as const)p.box(c,0,y,0,w,h,2.95)
  for(const [y,h,d,c] of [[11.85,.15,2.98,peach],[12.21,.15,3.08,ivory],[12.36,.13,2.99,ochre],[13.85,.1,2.79,ochre],[14.02,.206,3.19,rose],[14.185,.122,3.35,ivory]] as const)p.box(c,0,y,0,22,h,d)
  balustrade(p,0,14.24,0,22)
  const seal=crest(),text=nameplate()
  // Both faces of the crest sit on their own proud stone discs. Isolate
  // the emblem so the cut-out behind the statue stays an open arch.
  const archMap=facade?new T.TextureLoader().load(facade,t=>{
    const ctx=seal.image.getContext('2d')!
    ctx.resetTransform();ctx.clearRect(0,0,512,512)
    ctx.save()
    ctx.beginPath();ctx.arc(256,256,255,0,Math.PI*2);ctx.clip()
    ctx.drawImage(t.image,658,352,135,135,0,0,512,512)
    // The real flagpole crosses the seal on the right of its axis.
    ctx.translate(512,0);ctx.scale(-1,1)
    ctx.drawImage(t.image,707,352,12,135,186,0,46,512)
    ctx.restore();seal.needsUpdate=true
  }):null
  if(archMap){archMap.colorSpace=T.SRGBColorSpace;archMap.anisotropy=8}
  const tamil=paint(2048,160,c=>{
    c.textAlign='center'
    c.font='bold 100px "Noto Sans Tamil", "Nirmala UI", sans-serif'
    const label='எஸ்.ஆர்.எம். பல்கலைக்கழகம்'
    c.fillStyle='#614a39';c.fillText(label,1028,117,2000)
    c.fillStyle='#fffefa';c.fillText(label,1024,111,2000)
  })
  const bronze=paint(384,768,c=>{
    const rand=(()=>{let i=3679;return ()=>((i=Math.imul(1103515245,i)+12345>>>0)/4294967296)})()
    const tone=c.createLinearGradient(4,0,384,700)
    tone.addColorStop(0,'#5f452f');tone.addColorStop(.39,'#a17c4d');tone.addColorStop(.9,'#73502b')
    c.fillStyle=tone;c.fillRect(0,0,384,768)
    for(let j=0;j<9000;j++){
      c.fillStyle=j%2?'#ffecc21a':'#30210126'
      c.fillRect(rand()*384,rand()*768,rand()*6,1)
    }
    c.strokeStyle='#d1b983'
    c.lineWidth=3;c.strokeRect(9,10,366,748);c.lineWidth=1;c.strokeRect(17,18,350,732)
    c.textAlign='center';c.fillStyle='#eed8a2';c.font='bold 29px serif'
    c.fillText('SRM UNIVERSITY',192,83,318)
    c.font='20px serif';c.fillText('KATTANKULATHUR',192,123,308)
    for(let k=0;k<3;k++){
      const y=159+k*178
      c.fillRect(134,y,116,3)
      for(let j=0;j<8;j++){
        const len=j===7?128:228+rand()*57
        for(let x=192-len*.5;x<192+len*.5;x+=6){
          c.fillStyle=rand()<.1?'#886636':'#dac18b';c.fillRect(x,y+20+j*16,4,4+rand()*4)
        }
      }
    }
    for(const x of [29,355])for(const y of [29,739]){
      c.fillStyle='#49311d';c.beginPath();c.arc(x,y,6,0,2*pi);c.fill()
      c.fillStyle='#d2a574';c.beginPath();c.arc(x-1,y-2,5,0,2*pi);c.fill()
    }
  })
  for(const dir of [-1,1]){
    for(let j=0;j<39;j++)p.box(rose,-10.57+j*.556,12.031,dir*1.409,.252,.266,.23)
    for(let j=0;j<(archMap?0:11);j++){
      const y=6.75+j*.48,w=4.58
      const dx=Math.sqrt(Math.max(0,w*w-(y-6.46)**2))
      for(const s of [-1,1]){
        p.box(peach,s*(6.28+dx/2+w/2),y,dir*1.255,w-dx,.055,.048)
        p.box(peach,s*(6.28-dx)/2,y,dir*1.255,6.28-dx,.055,.048)
      }
    }
    for(const s of [-1,1])for(let j=0;j<4;j++)p.box('#c1947e',s*(6.43+1.17*j),13.1,dir*1.276,.38,.38,.142,0,pi/4)
    if(!archMap)p.panel(text,0,13.084,dir*1.281,17.2,1.244,dir<0?pi:0,true)
    p.panel(tamil,0,15.79,dir*.31,17.24,1.23,dir<0?pi:0,true)
    p.box('#5c4036',0,3.54,dir*1.286,2.35,4.56,.088)
    p.box('#b49055',0,3.54,dir*1.337,2.14,4.36,.026)
    p.panel(bronze,0,3.54,dir*1.358,2.115,4.34,dir<0?pi:0)
    p.ball(ivory,0,8.888,dir*1.286,1.8,1.8,.21)
    p.panel(seal,0,8.888,dir*1.513,3.42,3.42,dir<0?pi:0,true)
    balustrade(p,dir*17.08,.19,10.06,20.26,true)
    for(let j=0;j<=5;j++){
      const z=j*4.03
      p.box(rose,dir*17.08,.783,z,.85,1.57,.85);p.box(ivory,dir*17.08,1.58,z,.94,.136,.94)
      p.ball(ivory,dir*17.08,1.877,z,.237,.282,.237)
    }
    for(let j=0;j<2;j++){
      const z=1.39+j*1.04,x=dir*16.07
      p.cyl('#9c462a',x,.23,z,.161,.42,1.45);p.cyl('#cf633a',x,.445,z,.251,.077)
      p.ball('#335725',x,.73,z,.302,.406,.321)
      for(let k=0;k<6;k++)p.ball(k%2?'#588036':'#70942f',x+.204*Math.cos(k),.89,z+.197*Math.sin(k),.127,.259,.137,.62*Math.sin(k))
    }
    guardian(p,dir*17.08,13.57,dir)
    for(let i=0;i<14;i++)solid(-290.3-i*1.52,-5.45+dir*17.08,.61)
    for(const z of [1.39,2.43])solid(-290.3-z,-5.45+dir*16.07,.25)
  }
  gandhi(p)
  p.cyl('#b9b09d',-.97,10.52,10.93,.056,19.88,.69,16)
  p.ball(brass,-.97,20.47,10.93,.098)
  const flagTex=paint(384,256,c=>{
    for(const [j,color] of ['#ff8a2c','#ffffff','#138342'].entries()){
      c.fillStyle=color;c.fillRect(0,j*85,384,86)
    }
    c.translate(192,128);c.strokeStyle='#132c7e';c.lineWidth=4;c.beginPath();c.arc(0,0,34,0,pi*2);c.stroke();c.lineWidth=1.5
    for(let i=0;i<24;i++){c.rotate(pi/12);c.beginPath();c.moveTo(0,0);c.lineTo(34,0);c.stroke()}
  })
  const flagGeo=new T.PlaneGeometry(2.56,1.71,24,4)
  flagGeo.translate(1.28,0,0)
  const flag=new T.Mesh(flagGeo,new T.MeshLambertMaterial({map:flagTex,side:T.DoubleSide}))
  flag.position.set(-.97,19.5,10.93);p.root.add(flag)
  const root=p.finish()
  // Local masonry grain, splash marks and darkening under the projecting trim.
  const limestone=new T.MeshLambertMaterial()
  const patina=paint(512,512,c=>{
    let seed=119875
    const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    c.fillStyle='#dddddd';c.fillRect(0,0,512,512)
    for(let j=0;j<26000;j++){
      c.fillStyle=j%2?'#ffffff4a':'#43382932'
      c.fillRect(r()*512,r()*512,.5+r()*2,.6+r()*1.8)
    }
    for(let j=0;j<330;j++){
      c.fillStyle='#514f4b10'
      c.fillRect(r()*512,r()*512,r()*7,r()*105)
    }
  })
  patina.wrapS=patina.wrapT=T.RepeatWrapping
  limestone.onBeforeCompile=shader=>{
    if(archMap){
      shader.defines={...shader.defines,HAS_ARCH:1}
      shader.uniforms.uGatePhoto={value:archMap}
      shader.fragmentShader='uniform sampler2D uGatePhoto;\n'+shader.fragmentShader
    }
    shader.uniforms.uPatina={value:patina};shader.uniforms.uDusk=sundown
    shader.vertexShader='varying vec3 vGate;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      vGate=(instanceMatrix*vec4(transformed,1.)).xyz;
      #include <project_vertex>
    `)
    shader.fragmentShader='varying vec3 vGate; uniform sampler2D uPatina; uniform float uDusk;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 q=vec2(vGate.x+.51*vGate.z,vGate.y+.17*vGate.z);
      float grain=texture2D(uPatina,q*vec2(.39,.23)).g;
      float wear=texture2D(uPatina,q*.092).g;
      float footing=1.-smoothstep(.05,2.65,vGate.y);
      float trim=1.-smoothstep(0.,.6,abs(vGate.y-6.04));
      float shade=1.-smoothstep(.0,.9,abs(vGate.y-11.57));
      float contact=1.-smoothstep(.01,.7,abs(abs(vGate.x)-2.32));
      float inner=1.-smoothstep(.75,1.35,abs(vGate.z));
      outgoingLight*=clamp(.13+grain*.58+wear*.39,.58,1.14);
      outgoingLight*=1.-.36*footing-.16*trim-.11*shade-.12*contact-.31*inner;
      #ifdef HAS_ARCH
        // Piecewise inverse projection from panorama 079, back cube face.
        // Each tower, curved bay, pier and lintel has an independent datum.
        float depth=abs(vGate.z), x=sign(vGate.z)*vGate.x, y=vGate.y;
        float ax=abs(x);
        if(depth>1.205 && depth<2.18 && ax<15.65){
          vec2 samplePx;
          float weight=0.;
          if(ax>10.88 && depth>1.73 && y<15.25) {
            samplePx=vec2((x<0.?181.:1265.)+(x-sign(x)*13.24)*43.2,789.-y*43.14);
            weight=(y>3.65 || abs(ax-13.24)>1.1)?.91:0.;
          }else if(ax<=10.88 && y>11.77 && y<13.91){
            samplePx=vec2(723.+x*39.8,316.-(y-11.77)*45.6);
            weight=y>12.36&&y<13.85?.99:.78;
          }else if(ax<=10.88 && y>6.45 && y<=11.77){
            float bay=sign(x)*(246.+(ax-6.28)*33.3);
            samplePx=vec2(724.+mix(x*42.,bay,smoothstep(1.5,2.68,ax)),523.-(y-6.46)*36.);
            weight=length(vec2(ax,y-8.93))<1.66?.07:.95;
          }
          if(weight>0.){
            // Remove a narrow strip where the foreground pole crosses the masonry.
            if(samplePx.x>728.&&samplePx.x<741.)samplePx.x=1451.-samplePx.x;
            vec3 albedo=texture2D(uGatePhoto,vec2(samplePx.x/1480.,1.-samplePx.y/890.)).rgb;
            vec3 lit=vec3(.52,.49,.49)+.82*outgoingLight;
            outgoingLight=mix(outgoingLight,albedo*lit*mix(vec3(1.),vec3(1.02,.71,.48),uDusk),weight);
          }
        }
      #endif
      outgoingLight+=max(0.,grain-.81)*vec3(.27,.19,.072)*uDusk;
      #include <opaque_fragment>
    `)
  }
  for(const mesh of root.children)if(mesh instanceof T.InstancedMesh)mesh.material=limestone
  root.position.set(-290.3,0,-5.45);root.rotation.y=-pi/2
  function wave(time:number){
    const v=flagGeo.attributes.position
    for(let i=0;i<v.count;i++)v.setZ(i,v.getX(i)*.097*Math.sin(v.getX(i)*4.8-time*3.89))
    v.needsUpdate=true;flagGeo.computeVertexNormals()
  }
  return {root,wave}
}
