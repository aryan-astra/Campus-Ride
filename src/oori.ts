import { curtainMaterial, cushion, hangCurtain } from './roomTextiles.ts'
import { Reflector } from 'three/addons/objects/Reflector.js'
import * as T from 'three'
import { paint, Parts } from './geometry.ts'
import { randomSequence } from './data.ts'

const pi=Math.PI, half=pi/2
type Rect=[number,number,number,number]
export function createOori() {
  const scene=new T.Scene(), p=new Parts()
  const random=randomSequence(418)
  const sun=new T.DirectionalLight(0xfff1db,1.02)
  sun.position.set(-2,5,2)
  scene.add(sun,new T.HemisphereLight(0xfffaf0,0xe3d7d3,1.94))
  const obstacles:Rect[]=[]
  function block(x:number,z:number,w:number,d:number){
    obstacles.push([x-w/2,z-d/2,x+w/2,z+d/2])
  }

  // Combine repeated floor, wall and light panels into one draw per finish.
  const panels=new Map<T.Material,T.Matrix4[]>()
  function face(mat:T.Material,x:number,y:number,z:number,w:number,h:number,yaw=0,pitch=0) {
    const q=new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,0,'YXZ'))
    const matrix=new T.Matrix4().compose(new T.Vector3(x,y,z),q,new T.Vector3(w,h,1))
    if(!panels.has(mat)) panels.set(mat,[])
    panels.get(mat)!.push(matrix)
  }
  function painted(w:number,h:number,paintPanel:(c:CanvasRenderingContext2D)=>void,lit=false) {
    const map=paint(w,h,paintPanel)
    return lit?new T.MeshBasicMaterial({map}):new T.MeshLambertMaterial({map})
  }
  function soft(color:string,alpha:number) {
    const map=paint(64,64,c=>{
      const g=c.createRadialGradient(32,32,0,32,32,32)
      g.addColorStop(0,'#ffffff')
      g.addColorStop(.58,'#ffffff75')
      g.addColorStop(1,'#ffffff00')
      c.fillStyle=g;c.fillRect(0,0,64,64)
    })
    return new T.MeshBasicMaterial({map,color,opacity:alpha,transparent:true,depthWrite:false})
  }
  const shadow=soft('#28181b',.52), bloom=soft('#ffffef',.6)
  const glow=new T.MeshBasicMaterial({color:0xfaffff})
  function shade(x:number,y:number,z:number,w:number,d:number){
    face(shadow,x,y+.006,z,w,d,0,-half)
  }

  const cream='#f3e9cd',brown='#744028',red='#7d3123',metal='#abb6b5',ink='#273236',green='#125135',oak='#a9703d'
  for(const [x,z] of [[0,4],[-5.8,-5],[5.6,-7],[0,-9.7]]){
    const light=new T.PointLight(x<0?0xfff9e1:0xeaffff,15,7)
    light.position.set(x,2.87,z)
    scene.add(light)
  }
  function label(line:string,width:number,height:number,x:number,y:number,z:number,ry=0,bg='#19497b'){
    const map=paint(512,128,c=>{
      c.fillStyle=bg;c.fillRect(0,0,512,128)
      c.strokeStyle='#ffffed';c.lineWidth=4;c.strokeRect(7,7,498,114)
      c.textAlign='center';c.fillStyle='white';c.font='700 68px sans-serif'
      c.fillText(line,256,88,461)
    })
    p.panel(map,x,y,z,width,height,ry)
  }
  // Veins, grout joints and grain remain continuous along the main sightline.
  function surface(mode:'marble'|'tile'|'wood'|'stone'){
    return painted(768,768,c=>{
      const wood=mode==='wood'
      const dark=mode==='marble'
      c.fillStyle=wood?oak:dark?'#40534c':mode==='tile'?'#d9a065':'#ded8c4'
      c.fillRect(0,0,768,768)
      for(let i=0;i<18000;i++){
        c.fillStyle=random()<.5?'rgba(255,252,221,.08)':'rgba(52,33,11,.065)'
        const a=random()*768,b=random()*768
        c.fillRect(a,b,1+random()*3,wood?random()*170:3)
      }
      if(wood)return
      const n=mode==='tile'?12:8,u=768/n
      for(let i=0;i<n;i++)for(let j=0;j<n;j++){
        c.fillStyle='rgba(255,255,245,'+random()*.1+')'
        c.fillRect(i*u,j*u,u,u)
        c.strokeStyle=dark?'#667670':mode==='tile'?'#624537':'#b6ac96'
        c.lineWidth=mode==='tile'?3:1
        c.strokeRect(i*u,j*u,u,u)
      }
      if(mode==='tile')return
      for(let i=0;i<360;i++){
        let x=random()*800,y=random()*800
        c.beginPath();c.moveTo(x,y)
        for(let j=0;j<18;j++){
          x+=random()*12-4;y-=random()*11-4;c.lineTo(x,y)
        }
        c.strokeStyle=i%3?'rgba(255,255,231,.17)':'rgba(36,41,28,.1)'
        c.stroke()
      }
    })
  }
  const gleam=soft('#f7fbff',.173)
  for(const [x,z,w,d] of [[0,-8.96,1.65,3.85],[-3.615,3.41,2.408,3.4],[3.815,3.41,2.01,3.4],[0,6.514,1.4,2.01]]){
    face(gleam,x,.004,z,w,d,0,-half)
  }
  const marble=surface('marble'),wood=surface('wood')
  for(const [x,z,w,d,mat] of [[0,3.75,10,7.5,marble],[0,-5.5,3.2,11,marble],[-5.1,-5.15,7,4.3,surface('stone')],[5.1,-7.15,7,4.3,surface('tile')]] as const){
    face(mat,x,0,z,w,d,0,-half)
    p.box('#f5efdf',x,3.25,z,w,.12,d)
    for(const delta of [-.235,.235]){
      p.box('#dddbce',x+w*delta,3.096,z,1.25,.076,.138)
      face(glow,x+w*delta,3.053,z,1.2,.1,0,-half)
      face(bloom,x+w*delta,3.18,z,3.2,1.6,0,half)
    }
  }
  for(const s of [-1,1])p.box('#d0cdc0',s*1.21,.001,-5.5,.121,.002,11)
  function solid(c:string,x:number,y:number,z:number,w:number,h:number,d:number){
    p.box(c,x,y,z,w,h,d);block(x,z,w,d)
    shade(x,0,z,w+.45,d+.45)
  }
  function wall(x:number,z:number,w:number,d:number,plain=false){
    solid(cream,x,1.60,z,w,3.2,d)
    p.box(ink,x,.068,z,w+.02,.136,d+.02)
    if(plain)return
    const h=x<1.7?1.6:2.7
    for(let y=.15;y<h;y+=.301)p.box('#efe2c9',x,y+.147,z,w+.009,.294,d+.009)
    p.box(red,x,1.38,z,w+.013,.096,d+.013)
    for(let t=.38;t<Math.max(w,d);t+=.38)
      p.box('#d7c9b3',x+(w>d?t-w/2:0),.706,z+(w>d?0:t-d/2),w>d?.005:w+.011,1.2,w>d?d+.011:.005)
  }
  const glass=painted(256,256,c=>{
    const g=c.createLinearGradient(0,0,0,256)
    g.addColorStop(0,'#add8ef');g.addColorStop(.6,'#fffef3');g.addColorStop(1,'#a4cd94')
    c.fillStyle=g;c.fillRect(0,0,256,256)
    for(let i=0;i<390;i++){
      c.fillStyle=i%3?'#87b07f50':'#658c6940'
      c.beginPath();c.arc(random()*256,200+random()*112,random()*23,0,pi*2);c.fill()
    }
  },true)
  function grille(x:number,z:number,w:number,ry:number){
    face(glass,x,1.94,z,w,1.98,ry)
    const across=Math.abs(Math.sin(ry))>.5
    for(let i=0;i<=18;i++){
      const t=(i/18-.5)*w
      p.box(ink,x+t*Math.cos(ry),1.94,z-t*Math.sin(ry),i%9?.014:.052,2,.056,ry)
    }
    for(let i=0;i<=9;i++)p.box(ink,x,.95+i*.22,z,w,.029,.052,ry)
    p.box('#666459',x,.92,z,w,.08,.205,ry)
    face(bloom,x,1.91,z,w+.8,2.7,ry)
    shade(x,0,z,across?.42:w,across?w:.42)
  }
  wall(0,7.55,10,.11)
  wall(0,-11.05,3.2,.11)
  grille(0,-10.957,2.84,0)
  for(const s of [-1,1]){
    wall(s*5.05,3.75,.11,7.52)
    wall(s*3.3,-.05,3.4,.11)
    grille(s*4.935,3.15,3.67,-s*half)
    const z=s===-1?-5.15:-7.15
    wall(s*1.6,(z+.59)/2,.12,-z-.59)
    wall(s*1.6,(z-.59-11)/2,.12,11+z-.59)
    p.box(cream,s*1.6,2.76,z,.12,.92,1.2)
    p.box(brown,s*1.6,2.29,z,.158,.086,1.25)
    for(const side of [-1,1]){
      solid(brown,s*1.6,1.15,z+.58*side,.15,2.3,.083)
      wall(s*5.15,z+side*2.2,7,.11,s<0)
    }
    wall(s*8.65,z,.11,4.41,s<0)
    label(s<0?'OORI   •   4 BED':'WASHROOM',1.04,.253,s*1.529,2.555,z,-s*half)
    for(const y of [3.01,3.105])p.box(metal,s*1.44,y,-5.5,.046,.046,11)
  }
  // Through-bolts with a hanging hasp and keeper rings.
  function bolt(x:number,y:number,z:number){
    p.box(metal,x,y,z,.227,.021,.026)
    p.box('#635a47',x,y-.047,z,.059,.109,.01)
    for(const a of [-.085,0,.082])p.box('#75654b',x+a,y,z-.009,.018,.043,.034)
    p.ball(ink,x,y-.07,z-.01,.011,.016,.008)
  }
  for(const [s,z] of [[1,-1.49],[-1,-1.65],[1,-4.1],[-1,-8.85]]){
    const x=s*1.523
    p.box(brown,x,1.3,z,.076,2.6,1.09)
    face(wood,x-s*.041,1.051,z,.975,2.1,-s*half)
    p.box(ink,x-s*.045,2.349,z,.026,.388,.965)
    for(let j=-5;j<=5;j++)p.box(metal,x-s*.062,2.35,z+j*.083,.02,.388,.013)
    p.box(metal,x-s*.077,1.13,z+.304,.056,.026,.273)
    p.box(metal,x-s*.074,1.025,z+.304,.044,.177,.022)
  }
  solid(oak,-2.126,1.103,-4.592,1.045,2.206,.069)
  face(wood,-2.126,1.103,-4.629,1.045,2.206,pi);bolt(-2.49,1.18,-4.65)
  // The blue and ochre print at 02:23 and the grey bed across the
  // aisle at 02:25 are only partly visible. Repeat those two colourways.
  const covers=['#477bab','#808782'].map((color,index)=>paint(768,384,c=>{
    c.fillStyle=color;c.fillRect(0,0,768,384)
    for(let i=-4;i<13;i++){
      for(const side of [-1,1]){
        c.beginPath();c.moveTo(i*95,0)
        for(let j=1;j<=384;j+=3)c.lineTo(i*95+side*j+.85*Math.sin(j*.11),j)
        c.strokeStyle='#f1f0de98';c.lineWidth=index?3:1;c.stroke()
      }
      for(let j=-1;j<6;j++){
        const x=i*128+64*(j%2),y=j*92
        c.save();c.translate(x,y)
        if(index){
          for(const a of [-1,1]){
            c.rotate(Math.PI/2)
            c.beginPath(); c.ellipse(0,0,22,8,.785,0,2*pi);c.strokeStyle='#ffffff55'; c.stroke()
          }
        }else{
          for(let k=0;k<10;k++){
            c.rotate(Math.PI/5);c.beginPath();c.ellipse(0,24,8,19,.34,0,2*pi)
            c.fillStyle=k%2?'#b9532c':'#ebad59';c.fill()
            c.strokeStyle='#87371f';c.stroke()
          }
        }
        c.restore()
      }
    }
    for(let i=0;i<768;i+=3){
      c.fillStyle='#28263e15';c.fillRect(i,0,1,384)
      c.fillStyle='#fffdea19';c.fillRect(0,i,768,1)
    }
  }))
  // Four cots and study places in two pairs on each side of the centre aisle.
  for(const side of [-1,1])for(let j=0;j<2;j++){
    const z=-5.15+side*1.589,x=-3.01-j*2.98
    const dx=x-1.47
    solid(green,x,.372,z,1.972,.098,.946)
    cushion(scene,covers[side<0?1:0],x,.486,z,1.857,.134,.91)
    for(const a of [-1,1]){
      const b=x+a*.946
      const tall=a===(j?-1:1),h=tall?.813:.441
      for(const t of [-1,1]){
        p.box(green,b,h/2,z+t*.438,.046,h,.046)
        p.box(ink,b,.021,z+t*.438,.052,.042,.052)
        p.box('#175236',b,h+.003,z+t*.438,.05,.012,.05)
      }
      p.box(green,b,h-.026,z,.055,.055,.928)
      if(tall)for(let i=-2;i<=2;i++)p.box(green,b,.583,z+i*.146,.023,.343,.023)
    }
    solid(oak,dx,.78,z,.866,.049,.864)
    face(wood,dx,.806,z,.862,.857,0,-half)
    for(const t of [-1,1]){
      p.box(oak,dx+t*.401,.383,z,.046,.766,.834)
      face(wood,dx+t*.425,.385,z,.831,.744,t*half)
      const sx=dx+t*.517,sz=-5.15+side*2.126
      p.box('#f5edd7',sx,1.22,sz,.156,.106,.038)
      p.box('#c0b39e',sx-.039,1.225,sz-side*.022,.034,.054,.009)
      p.box('#e3d6c6',sx-.039,1.227,sz-side*.028,.03,.048,.01)
      for(const q of [0,-.017,.017])
        p.ball(ink,sx+.029+q,1.22+(q?-.012:.018),sz-side*.021,.006,.007,.004)
    }
    p.box('#72471e',dx,.59,z+side*.352,.813,.375,.05)
    const cz=z-side*.457
    solid(ink,dx,.439,cz,.389,.036,.392)
    for(const a of [-1,1])for(const t of [-1,1])p.box(ink,dx+a*.171,.221,cz+t*.175,.026,.44,.026)
    p.box(ink,dx,.703,cz-side*.18,.37,.487,.031)
  }
  grille(-8.535,-4.18,1.74,half)
  p.box(ink,-8.398,2.921,-4.18,.025,.025,2.053)
  hangCurtain(scene,curtainMaterial('coral'),-8.398,2.921,-4.18,half,1.884,2.014,8)
  // Wardrobe shown at 02:36–02:41. Full-depth shelves with a real
  // reveal and hinge plates. Keep the leaf clear of the study desk.
  for(let j=0;j<4;j++){
    const z=-5.48-j*.475
    if(j===0){
      block(-8.34,z,.51,.466)
      p.box('#94754c',-8.562,1.147,z,.044,2.294,.466)
      for(const t of [-1,1])p.box('#d0b992',-8.324,1.147,z+t*.223,.486,2.294,.022)
      for(const y of [.105,.826,1.541,2.249]){
        p.box('#d6c299',-8.309,y,z,.459,.034,.455)
        p.box('#f3e1bf',-8.075,y,z,.016,.038,.457)
        if(y<2)shade(-8.36,y+.012,z,.632,.565)
      }
      solid(oak,-7.849,1.15,z+.223,.468,2.25,.029)
      face(wood,-7.849,1.15,z+.24,.466,2.249)
      p.box('#efe1bf',-7.849,1.15,z+.205,.459,2.23,.013)
      for(const y of [.315,1.109,2.045]){
        p.box('#907e65',-8.084,y,z+.19,.105,.056,.023)
        p.box(metal,-8.081,y,z+.187,.042,.08,.031)
      }
      p.cyl(metal,-7.678,1.21,z+.281,.011,.187)
      for(const y of [1.118,1.302])p.box(metal,-7.678,y,z+.259,.019,.019,.053)
    }else{
      solid('#83512f',-8.34,1.147,z,.51,2.294,.466)
      face(wood,-8.082,1.148,z,.46,2.245,half)
      const pull=z+(j%2?.166:-.166)
      p.cyl(metal,-8.032,1.21,pull,.011,.187)
      for(const y of [1.118,1.302])p.box(metal,-8.057,y,pull,.053,.019,.019)
      p.box('#625849',-8.074,.978,pull,.016,.064,.104)
      p.box(ink,-8.057,.979,pull,.026,.017,.03)
      for(const dz of [-.037,.037])p.ball(metal,-8.063,.979,pull+dz,.004,.005,.005)
    }
  }
  // The camera pans from the open cupboard to the compact metal-framed
  // wall mirror and hanging hooks at 02:43–02:45.
  p.box(metal,-3.742,1.633,-3.045,.684,.836,.049)
  const glassPanel=new Reflector(new T.PlaneGeometry(.62,.769),{textureWidth:256,textureHeight:320,multisample:0,color:0x98938b})
  glassPanel.position.set(-3.742,1.633,-3.072);glassPanel.rotation.y=pi;scene.add(glassPanel)
  for(const s of [-1,1])for(const t of [-1,1])p.ball('#696e68',-3.742+s*.324,1.633+t*.394,-3.073,.008,.008,.005)
  for(const x of [-4.399,-4.589,-5.989,-6.205]){
    p.box(metal,x,1.946,-3.064,.022,.016,.092)
    p.cyl(metal,x,1.967,-3.107,.009,.055)
  }
  p.box('#fffae8',-5.3,2.721,-7.135,1.027,.343,.259)
  for(let i=0;i<4;i++)p.box(ink,-5.3,2.588+.014*i,-6.997,.945,.007,.024)
  p.box('#5bc49a',-4.916,2.713,-6.993,.04,.013,.02)
  // The full mirror shows the row of stall doors on the opposite wall.
  const reflection=painted(768,216,c=>{
    c.fillStyle='#dacfb3';c.fillRect(0,0,768,216)
    c.fillStyle='#7c3322';c.fillRect(0,151,768,14)
    for(let i=0;i<6;i++){
      c.fillStyle='#71432f';c.fillRect(i*141+14,5,105,211)
      c.fillStyle=i%2?'#a56a46':'#81786a';c.fillRect(i*141+23,15,88,201)
      c.fillStyle='#c8cfcd';c.fillRect(i*141+34,188,35,4)
    }
    const g=c.createLinearGradient(0,0,768,100)
    g.addColorStop(0,'#b6caca73');g.addColorStop(.4,'#deecec40');g.addColorStop(1,'#e7f2e688')
    c.fillStyle=g;c.fillRect(0,0,768,216)
  })
  p.box(ink,5.49,1.733,-9.239,4.72,1.034,.064)
  face(reflection,5.49,1.733,-9.202,4.636,.962)
  // Section through the ceramic foot, outer wall, rolled rim and inset bowl.
  const basin=new T.LatheGeometry([
    [.09,-.181],[.48,-.158],[.88,-.094],[1,-.019],[1,.022],[.93,.036],[.8,.023],[.724,-.022],[.55,-.069],[.12,-.103],[0,-.104]
  ].map(([r,y])=>new T.Vector2(r,y)),24)
  for(let i=0;i<5;i++){
    const x=3.61+i*.932
    solid('#f5f1e7',x,.795,-9.125,.645,.124,.175)
    p.add(basin,'#fbf8f2',x,.831,-8.908,.329,1,.215)
    block(x,-8.908,.646,.423)
    shade(x,0,-8.96,.91,.86)
    p.cyl(metal,x,.731,-8.908,.033,.01)
    p.cyl('#dad7cc',x,.343,-9.037,.041,.686)
    p.cyl(metal,x,.942,-9.123,.029,.176)
    p.box(metal,x,.983,-9.041,.046,.044,.189)
    p.box(metal,x,1.06,-9.093,.031,.023,.114)
    p.cyl(metal,x,.952,-8.957,.026,.054)
  }
  for(let j=0;j<3;j++)for(let i=0;i<27;i++)p.box('#817c68',3.044+i*.2,2.438+.169*j,-9.236,.128,.063,.029)
  for(let i=0;i<5;i++){
    const x=2.51+1.345*i
    wall(x,-5.862,.1,1.623)
    if(i===4)break
    const m=x+.677
    for(const a of [-1,1]){
      solid('#f3e7cf',m+a*.543,1.303,-6.654,.205,2.606,.116)
      p.box(red,m+a*.543,1.38,-6.654,.206,.105,.132)
      p.box(brown,m+a*.434,1.154,-6.654,.065,2.309,.14)
    }
    p.box(brown,m,2.287,-6.654,.912,.059,.129)
    if(i===1){
      p.box(metal,m+.33,1.136,-6.719,.027,.206,.025)
      bolt(m+.186,.905,-6.711)
    }else p.box(metal,m-.358,1.172,-5.897,.028,.198,.027)
    if(i===1)solid(oak,m,1.15,-6.656,.824,2.26,.056)
    else solid('#965329',m-.424,1.15,-6.199,.047,2.26,.843)
    if(i<2){
      solid('#fffbee',m,.19,-5.576,.421,.373,.644)
      p.ball('#fbfcf1',m,.348,-5.632,.241,.072,.344)
      p.ball('#b0b8b4',m,.414,-5.642,.167,.009,.229)
      p.box('#f5f0df',m,.598,-5.163,.423,.41,.19)
    }else{
      p.box('#f8f6ef',m-.391,1.438,-5.322,.261,.044,.423)
      p.box(metal,m-.504,1.408,-5.313,.055,.084,.357)
      p.cyl(metal,m,1.449,-5.141,.018,1.327)
      p.box(metal,m,2.111,-5.242,.041,.041,.22)
      p.cyl(metal,m,2.065,-5.344,.078,.045)
      p.box(metal,m,.882,-5.176,.186,.029,.11)
      p.box(metal,m+.575,1.661,-5.81,.047,.032,.656)
      p.box(ink,m,.005,-5.616,.12,.009,.12)
    }
  }
  grille(8.526,-7.877,1.98,-half)
  p.box(ink,8.429,2.301,-7.77,.078,.667,.667)
  p.ball('#d5dcd5',8.392,2.301,-7.77,.02,.291,.291)
  for(let i=0;i<4;i++)p.box(ink,8.364,2.301,-7.77,.038,.088,.574,0,0,i*pi/4)
  for(const z of [-2.103,-7.963]){
    p.box('#d4d1c5',0,3.073,z,1.303,.103,.128)
    face(glow,0,3.013,z,1.255,.099,0,-half)
  }
  // Return towards the staffed entrance through the green stone lobby.
  for(const s of [-1,1]){
    solid('#4b3a27',s*.898,1.39,7.36,.11,2.78,.155)
    solid(metal,s*.768,.518,6.77,.227,1.035,.799)
    p.box(ink,s*.768,1.047,6.77,.23,.057,.811)
    p.box('#62df9d',s*.768,1.082,6.977,.145,.017,.18)
    p.box(metal,s*.598,.832,6.71,.4,.042,.053)
    p.box(ink,s*.769,.79,6.36,.171,.323,.031)
    p.box('#40df94',s*.769,.85,6.34,.121,.061,.022)
    p.ball('#55ba78',s*.11,.009,6.173,.071,.008,.152)
  }
  grille(0,7.394,1.714,pi)
  label('EXIT',.678,.178,0,2.684,7.308,pi,'#117653')
  for(let i=0;i<4;i++){
    const x=i%2?2.526:-2.526,z=i>1?1.335:4.988
    const art=painted(192,768,c=>{
      const g=c.createLinearGradient(0,0,0,768)
      g.addColorStop(0,i%2?'#239399':'#254e80');g.addColorStop(.5,i%2?'#b4ebcc':'#ffb55a');g.addColorStop(1,'#20527a')
      c.fillStyle=g;c.fillRect(0,0,192,768)
      c.fillStyle='#fef2b5';c.beginPath();c.arc(66,256,47,0,2*pi);c.fill()
      for(let j=0;j<4;j++){
        c.fillStyle=['#7a7979','#447870','#285f69','#184658'][j]
        c.beginPath();c.moveTo(0,401+j*61);c.lineTo(random()*190,229+j*65);c.lineTo(192,367+j*58);c.lineTo(192,768);c.lineTo(0,768);c.fill()
      }
      for(let j=0;j<200;j++){
        c.fillStyle='#f1db9955';c.fillRect(random()*192,560+random()*204,random()*34,2)
      }
    })
    solid('#ecddc1',x,1.6,z,.507,3.2,.507)
    for(let a=0;a<4;a++)face(art,x+.257*Math.sin(a*half),1.549,z+.257*Math.cos(a*half),.50,2.734,a*half)
    p.box(ink,x,.097,z,.542,.194,.542)
  }
  for(let i=0;i<2;i++){
    const x=3.373+i*1.068
    solid(i?ink:'#dbded9',x,1.038,.56,.984,2.076,.914)
    p.box('#0e1b29',x-.081,1.181,1.028,.716,1.529,.042)
    for(const a of [-1,1])p.box('#49dafa',x-.081+a*.341,1.181,1.068,.022,1.522,.028)
    for(let j=0;j<5;j++){
      const y=.56+j*.29
      p.box('#89a3ba',x-.086,y,1.084,.662,.052,.061)
      for(let k=0;k<6;k++){
        const color=['#ffd459','#678ed6','#de4228','#83b77a','#df8127'][(k+j*2+i)%5]
        p.box(color,x-.35+.108*k,y+.114,1.064,.096,.166,.038)
        p.box('#f8f2cf',x-.35+.108*k,y+.116,1.085,.071,.043,.011)
      }
    }
    p.box(ink,x+.374,1.261,1.03,.149,.369,.038)
    p.box('#549acc',x+.374,1.296,1.053,.128,.258,.018)
    label('PUSH TO COLLECT',.626,.148,x-.083,.237,1.039,0,'#163325')
  }
  solid('#8a7969',-3.822,1.372,.117,2.099,2.744,.288)
  for(const a of [-1,1])p.box(metal,-3.89+a*.404,1.135,.269,.798,2.27,.041)
  label('↑   9',.39,.158,-3.89,2.51,.266,0,'#231414')
  p.box(ink,-2.914,1.35,.281,.098,.354,.042)
  p.ball('#f6a953',-2.914,1.37,.301,.026)
  solid(oak,-3.774,.465,5.631,2.024,.93,.839)
  p.box(brown,-3.774,.933,5.631,2.114,.052,.913)
  p.box(ink,-3.654,1.212,5.731,.615,.362,.055)
  p.box(ink,-3.654,1.05,5.73,.064,.174,.061)
  label('RECEPTION',.944,.207,-3.773,.659,6.062)
  for(let j=0;j<4;j++){
    const z=1.186+j*.659
    solid(ink,-4.51,.478,z,.456,.073,.553)
    p.ball(ink,-4.722,.797,z,.046,.293,.278)
    p.cyl(metal,-4.49,.225,z,.029,.449)
  }
  solid('#2367a1',4.593,1.148,3.183,.156,1.494,1.81)
  p.box('#f3efdc',4.504,1.144,3.183,.03,1.459,.025)
  for(const a of [-1,1])p.box(ink,4.477,.566,3.183+a*.714,.073,1.132,.067)
  solid(metal,-1.36,.824,-10.136,.365,1.648,.881)
  p.box(ink,-1.171,1.077,-10.136,.031,.49,.563)
  p.box(metal,-1.05,.822,-10.136,.268,.068,.575)
  for(const a of [-1,1])p.box(metal,-1.114,1.206,-10.136+a*.133,.136,.044,.069)
  for(let j=0;j<2;j++){
    const z=-2.344-.454*j
    p.cyl(j?'#289d97':'#246ccb',1.205,.318,z,.169,.632,1.14)
    p.ball(j?'#289d97':'#246ccb',1.205,.627,z,.202,.156,.202)
    block(1.205,z,.41,.41)
  }
  p.cyl('#c63024',-1.382,1.155,-2.71,.119,.564)
  p.box(ink,-1.382,1.452,-2.71,.096,.068,.226)
  p.cyl('#eed7ba',-1.382,1.162,-2.71,.121,.133)
  const fans:T.Group[]=[]
  for(const [x,z] of [[-5.3,-5.15],[0,3.632]]){
    const blades=new Parts()
    p.cyl(ink,x,2.933,z,.018,.502)
    blades.cyl(ink,0,0,0,.117,.104)
    for(let i=0;i<3;i++){
      const a=2*pi*i/3
      blades.box('#442c20',.355*Math.sin(a),0,.355*Math.cos(a),.132,.018,.501,a)
    }
    const fan=blades.finish(false);fan.position.set(x,2.68,z);fans.push(fan);scene.add(fan)
  }
  scene.add(p.finish(false))
  for(const [mat,poses] of panels){
    const batch=new T.InstancedMesh(new T.PlaneGeometry(),mat,poses.length)
    poses.forEach((matrix,i)=>batch.setMatrixAt(i,matrix))
    scene.add(batch)
  }
  function canMove(x:number,z:number){
    const inside=(z>=0&&z<7.5&&Math.abs(x)<5)||(z<=0&&z>-11&&Math.abs(x)<1.65)||
      (x>=1.6&&x<8.6&&Math.abs(z+7.15)<2.15)||(x<=-1.6&&x>-8.6&&Math.abs(z+5.15)<2.15)
    return inside&&!obstacles.some(([a,b,c,d])=>x>a-.158&&z>b-.158&&x<c+.158&&z<d+.158)
  }
  function update(dt:number,_x:number,_z:number){for(const fan of fans)fan.rotation.y-=dt*4.9}
  const spawn:[number,number]=[0,5.37],exit:[number,number]=[0,6.986]
  return {scene,spawn,exit,yaw:0,canMove,update}
}
