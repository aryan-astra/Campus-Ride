import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Parts, paint } from './geometry.ts'

// Inspired by the Tech Park lab panoramas (013, 015 and Computing Lab C, 023).
// Workstation spacing and the teaching area are approximations for free movement.
export function createComputing(openDoor=false) {
  const scene = new T.Scene()
  scene.background = new T.Color('#e4f7ff')
  const parts = new Parts()
  const half = Math.PI/2
  const box = parts.box.bind(parts)
  const cyl = parts.cyl.bind(parts)
  const charcoal='#222832', graphite='#353b42', metal='#7c8992', cobalt='#15538d'
  const cream='#f5dcaa', ivory='#fff7e2', wine='#b31f39', trim='#a67b4a'
  const blocks:number[][]=[]
  function obstacle(x:number,z:number,w:number,d:number) {
    blocks.push([x-w/2-.19,z-d/2-.19,x+w/2+.19,z+d/2+.19])
  }

  scene.add(new T.HemisphereLight(0xfaffff,0xdad4ca,2.46))
  const sun = new T.DirectionalLight(0xfff0d5,1.02)
  sun.position.set(-4,6,3)
  scene.add(sun)
  for(const x of [-4,4]){
    const fill=new T.PointLight(x<0?0xc5e9ff:0xfff1da,14,10)
    fill.position.set(x,2.8,0)
    scene.add(fill)
  }
  // Panels with the same texture share one draw call across all rows.
  const panels = new Map<T.Texture,T.Matrix4[]>()
  const transparent=new Set<T.Texture>()
  const pose=new T.Object3D()
  function panel(map:T.Texture,x:number,y:number,z:number,w:number,h:number,yaw=0,pitch=0) {
    pose.position.set(x,y,z)
    pose.rotation.set(pitch,yaw,0,'YXZ')
    pose.scale.set(w,h,1)
    pose.updateMatrix()
    if(!panels.has(map))panels.set(map,[])
    panels.get(map)!.push(pose.matrix.clone())
  }

  const shade=paint(96,96,c=>{
    const grad=c.createRadialGradient(48,48,4,48,48,48)
    grad.addColorStop(0,'rgba(21,23,28,.54)')
    grad.addColorStop(.55,'rgba(23,24,29,.3)')
    grad.addColorStop(1,'rgba(23,24,29,0)')
    c.fillStyle=grad;c.fillRect(0,0,96,96)
  })
  transparent.add(shade)
  function shadow(x:number,z:number,w:number,d:number,y=.005){
    panel(shade,x,y,z,w,d,0,-half)
  }
  function plaque(text:string){
    return paint(768,128,c=>{
      c.fillStyle='#154d99';c.fillRect(0,0,768,128)
      c.strokeStyle='#9ac5e9';c.lineWidth=3;c.strokeRect(5,5,758,118)
      c.font='bold 67px sans-serif';c.fillStyle='white'
      c.textBaseline='middle';c.textAlign='center';c.fillText(text,384,67,710)
    })
  }

  // White square-tiled floor with an amber checker motif along the central aisle.
  const floor=paint(1408,1280,c=>{
    c.fillStyle='#c0beb4';c.fillRect(0,0,1408,1280)
    for(let i=0;i<22;i++)for(let j=0;j<20;j++){
      const accent=(i===10||i===11)&&(i+j)%2===0&&j>2&&j<19
      c.fillStyle=accent?'#d98532':(i+2*j)%3?'#e9e8df':'#e6e5dc'
      c.fillRect(i*64+1,j*64+1,63,63)
    }
    for(const x of [12,256,602,783,1160,1390]){
      for(const y of [150,400,700,1000,1230]){
        const gradient=c.createRadialGradient(x,y,0,x,y,131)
        gradient.addColorStop(0,'#ffffff60');gradient.addColorStop(1,'#ffffff00')
        c.fillStyle=gradient;c.fillRect(x-132,y-132,264,264)
      }
    }
  })
  panel(floor,0,0,0,13.2,12,0,-half)
  const ceiling=paint(1408,1280,c=>{
    c.fillStyle='#a6aaa4';c.fillRect(0,0,1408,1280)
    for(let i=0;i<22;i++)for(let j=0;j<20;j++){
      const x=i*64,y=j*64
      c.fillStyle='#e7e7df';c.fillRect(x+1,y+1,62.5,62.5)
      if(i%5===3&&j%4===1){
        c.fillStyle='#9da9ac';c.fillRect(x+3,y+3,58,58)
        c.fillStyle='#edf9ff';c.fillRect(x+4,y+4,56,56)
        c.fillStyle='white';c.fillRect(x+9,y+7,46,50)
      }else if(i%6===1&&j%7===4){
        c.fillStyle='#b1b5b3';c.fillRect(x+7,y+8,50,48)
        c.fillStyle='#747c81'
        for(let k=0;k<11;k++)c.fillRect(x+9,y+10+4*k,46,2)
      }
    }
  })
  panel(ceiling,0,3.25,0,13.2,12,0,half)
  const light=paint(8,8,c=>{c.fillStyle='white';c.fillRect(0,0,8,8)})
  for(const s of [-1,1]){
    const doorway=openDoor&&s>0
    if(doorway)box(ivory,0,2.925,6.07,2.1,.65,.14)
    const across=(color:string,y:number,z:number,h:number,d:number)=>{
      if(!doorway)box(color,0,y,z,13.2,h,d)
      else for(const side of [-1,1])box(color,side*3.825,y,z,5.55,h,d)
    }
    across(ivory,1.625,s*6.07,3.25,.14)
    box(ivory,s*6.67,1.625,0,.14,3.25,12)
    across(graphite,.062,s*5.985,.124,.034)
    box(graphite,s*6.585,.062,0,.034,.124,12)
    box(cobalt,s*6.56,1.006,0,.061,.07,12)
    across(cobalt,1.006,s*5.96,.07,.06)
    box(cobalt,0,3.157,s*5.966,13.2,.143,.071)
    box(cobalt,s*6.567,3.157,0,.073,.143,12)
  }
  // Sunlit vertical blinds and the office observation glass across the room.
  const blinds=paint(640,384,c=>{
    const grad=c.createLinearGradient(0,0,0,384)
    grad.addColorStop(0,'#e6edec');grad.addColorStop(.71,'#f7ffff');grad.addColorStop(1,'#d1dfc9')
    c.fillStyle=grad;c.fillRect(0,0,640,384)
    for(let i=0;i<16;i++){
      const slat=c.createLinearGradient(i*40,0,(i+1)*40,0)
      slat.addColorStop(0,'#9ea7a84d');slat.addColorStop(.7,'#fffce874');slat.addColorStop(1,'#eafafd50')
      c.fillStyle=slat;c.fillRect(i*40,0,38,384)
    }
  })
  const glass=paint(512,256,c=>{
    const grad=c.createLinearGradient(0,0,0,256)
    grad.addColorStop(0,'#627f87');grad.addColorStop(.3,'#325365');grad.addColorStop(1,'#122c3d')
    c.fillStyle=grad;c.fillRect(0,0,512,256)
    c.fillStyle='#b4d6de75'
    for(let i=0;i<4;i++)c.fillRect(16+i*126,18,74,8)
    c.transform(1,0,-.47,1,100,0)
    c.fillStyle='#d4f4ff16'
    for(const i of [13,40,370])c.fillRect(i,0,i===40?62:15,256)
  })
  for(let i=0;i<3;i++) {
    const z=(i-1)*3.64
    for(const s of [-1,1]){
      box(trim,s*6.548,1.937,z,.102,1.83,3.011)
      panel(s<0?blinds:glass,s*6.489,1.936,z,2.906,1.705,-s*half)
      box(cream,s*6.426,1.074,z,.265,.085,3.09)
      box(cream,s*6.455,2.82,z,.149,.112,3.07)
      if(s>0)box(cream,6.468,1.94,z,.047,1.728,.044)
    }
  }

  // Small generated display textures keep the station details crisp up close.
  const keys=paint(512,192,c=>{
    c.fillStyle='#191f27';c.fillRect(0,0,512,192)
    c.font='10px sans-serif'
    const glyphs=['1234567890-+=','QWERTYUIOP[]','ASDFGHJKL:;','ZXCVBNM,.?']
    for(let i=0;i<18;i++)for(let j=0;j<6;j++) {
      if(j===5&&i>3&&i<9)continue
      const x=7+i*28,y=7+j*30
      c.fillStyle='#444a51';c.fillRect(x,y,j===5&&i===3?165:24,24)
      c.fillStyle='#c3ccd3'
      c.fillText(glyphs[j-1]?.[i]||'·',x+5,y+13)
    }
  })
  const screens=[0,1,2,3].map(index=>paint(512,288,c=>{
    const bg=c.createLinearGradient(0,0,512,288)
    bg.addColorStop(0,['#26323a','#172339','#086891','#112334'][index])
    bg.addColorStop(1,['#10151e','#0c1b28','#1c2b5f','#131f33'][index])
    c.fillStyle=bg;c.fillRect(0,0,512,288)
    c.fillStyle='#ffffff08';c.beginPath();c.moveTo(0,0);c.lineTo(340,0);c.lineTo(120,288);c.lineTo(0,288);c.fill()
    if(index===0)return
    if(index===2){
      c.fillStyle='#ffffff';c.font='bold 82px sans-serif';c.fillText('SRM',157,161)
      c.font='16px sans-serif';c.fillText('TECH PARK    /    COMPUTING LAB',127,198)
      return
    }
    c.fillStyle='#29425c';c.fillRect(0,0,512,24);c.fillRect(0,0,87,288)
    c.fillStyle='#e0ecff';c.font='12px monospace';c.fillText('FILE    EDIT   VIEW   RUN',12,16)
    c.fillText('PROJECT',11,51);c.fillText('graph.py',15,75)
    const code=['from collections import deque','','def explore(graph, root):','    visited = {root}','    queue = deque([root])','    while queue:','        node = queue.popleft()','        for v in graph[node]:','            if v not in visited:','                visited.add(v)','                queue.append(v)','    return visited']
    c.font='14px monospace'
    for(let i=0;i<code.length;i++) {
      c.fillStyle=['#47cde4','#ffd877','#e2e8f1'][i%3]
      c.fillText(code[i],105,46+i*19)
    }
  }))
  const seat=new RoundedBoxGeometry(.455,.082,.418,1,.04)
  const rest=new RoundedBoxGeometry(.437,.323,.079,1,.038)
  const roller=new T.CylinderGeometry(.034,.034,.033,7).rotateX(half)
  const mouse=new T.SphereGeometry(1,8,5)
  function chair(x:number,z:number,yaw:number) {
    const cos=Math.cos(yaw),sin=Math.sin(yaw)
    parts.add(seat,wine,x,.469,z,1,1,1,yaw)
    parts.add(rest,wine,x+sin*.206,.719,z+cos*.206,1,1,1,yaw,0,.137)
    box(charcoal,x+sin*.164,.502,z+cos*.164,.055,.306,.047,yaw,0,.24)
    cyl(charcoal,x,.24,z,.037,.354,1,10)
    cyl(metal,x,.349,z,.029,.142,1,10)
    for(let i=0;i<5;i++){
      const a=yaw+i*2*Math.PI/5
      const dx=Math.sin(a),dz=Math.cos(a)
      box(graphite,x+.125*dx,.104,z+.125*dz,.041,.034,.262,a,0,.18)
      parts.add(roller,charcoal,x+.246*dx,.041,z+.246*dz,1,1,1,a)
    }
    obstacle(x,z,.477,.467)
    shadow(x,z,.988,.972)
  }

  function station(x:number,z:number,index:number) {
    const sx=x-.082
    box(charcoal,sx,.805,z-.102,.219,.023,.166)
    box(graphite,sx,.904,z-.133,.062,.213,.052)
    box(charcoal,sx,1.094,z-.123,.525,.337,.056)
    panel(screens[index%4],sx,1.101,z-.093,.493,.286)
    box('#76daac',sx+.215,.941,z-.092,.015,.005,.003)
    box(charcoal,sx,.808,z+.199,.437,.024,.169,0,0,.037)
    panel(keys,sx,.822,z+.199,.434,.165,0,-half+.037)
    box(graphite,x+.227,.797,z+.191,.133,.007,.176)
    parts.add(mouse,charcoal,x+.227,.815,z+.195,.034,.026,.057)
    box(metal,x+.227,.841,z+.184,.008,.007,.023)
    // Small form factor PC with perforated front bezel and status light.
    box(graphite,x+.335,.346,z-.071,.172,.39,.39)
    box(metal,x+.335,.345,z+.126,.173,.385,.014)
    box(charcoal,x+.335,.344,z+.137,.143,.359,.012)
    for(let i=0;i<6;i++)box(graphite,x+.335,.21+i*.023,z+.145,.115,.009,.003)
    box('#90e6d5',x+.378,.44,z+.145,.012,.012,.004)
    box(trim,x+.37,.13,z-.06,.278,.037,.492)
    box(graphite,x+.372,.074,z-.176,.224,.099,.067)
    box(charcoal,x+.055,.893,z-.32,.056,.076,.022)
    const cable=[[.227,.807,.138],[.215,.808,.025],[.199,.825,-.064],[.055,.866,-.303]]
    for(let i=1;i<cable.length;i++){
      const p=cable[i-1],q=cable[i]
      const dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2]
      box(charcoal,x+(p[0]+q[0])/2,(p[1]+q[1])/2,z+(p[2]+q[2])/2,.005,.005,Math.hypot(dx,dy,dz),Math.atan2(dx,dz),0,-Math.atan2(dy,Math.hypot(dx,dz)))
    }
    shadow(sx,z-.067,.633,.314,.796)
    shadow(x,z,1.68,1.84)
    chair(x-.073,z+.756+.055*Math.sin(index*7),.195*Math.sin(index*.73))
  }
  // Low curved acrylic dividers fixed to the counter between workstations.
  const divider=paint(384,224,c=>{
    const glass=c.createLinearGradient(0,0,330,200)
    glass.addColorStop(0,'#76adb034')
    glass.addColorStop(.48,'#79c7cc2a')
    glass.addColorStop(.52,'#dff4f94a')
    glass.addColorStop(1,'#84bfc83a')
    c.fillStyle=glass;c.strokeStyle='#4f777d9c';c.lineWidth=3
    c.beginPath();c.moveTo(2,224)
    c.bezierCurveTo(4,59,120,3,309,3)
    c.lineTo(382,3);c.lineTo(382,224);c.closePath();c.fill();c.stroke()
  })
  transparent.add(divider)
  for(let i=0;i<3;i++)for(const s of [-1,1]){
    const x=s*3.296,z=-2.67+2.6*i
    box(cream,x,.768,z,4.264,.052,.749)
    box(trim,x,.746,z+.375,4.264,.013,.014)
    box('#47525b',x,.522,z-.364,4.231,.718,.041)
    box('#d2c6a9',x,.905,z-.346,4.243,.238,.045)
    obstacle(x,z,4.264,.763)
    for(let j=-2;j<=2;j++){
      const edge=x+j*1.047
      box('#646468',edge,.372,z,.032,.747,.69)
      if(Math.abs(j)<2) {
        panel(divider,edge,.993,z,.664,.398,half)
        for(const offset of [-.23,.23])box(metal,edge,.814,z+offset,.026,.04,.062)
      }
    }
    for(let j=0;j<4;j++)station(x+(j-1.5)*1.047,z,i*5+j+(s>0?1:0))
  }

  // Teaching wall, lectern and ceiling-mounted projector.
  const board=paint(1024,480,c=>{
    c.fillStyle='#f4fbfd';c.fillRect(0,0,1024,480)
    c.fillStyle='#124986';c.fillRect(0,0,1024,96)
    c.fillStyle='white';c.font='bold 48px sans-serif';c.fillText('Breadth-first search',44,65)
    const points=[[250,170],[145,274],[355,274],[87,388],[206,388],[363,388]]
    c.lineWidth=6;c.strokeStyle='#91a8bb'
    for(const [a,b] of [[0,1],[0,2],[1,3],[1,4],[2,5]]){
      c.beginPath();c.moveTo(points[a][0],points[a][1]);c.lineTo(points[b][0],points[b][1]);c.stroke()
    }
    c.textAlign='center';c.font='bold 32px sans-serif'
    for(let i=0;i<6;i++){
      const [x,y]=points[i]
      c.fillStyle=i===0?'#d97826':i<3?'#168c88':'#23649d'
      c.beginPath();c.arc(x,y,35,0,2*Math.PI);c.fill()
      c.fillStyle='white';c.fillText('ABCDEF'[i],x,y+11)
    }
    c.textAlign='left';c.fillStyle='#244666';c.font='bold 31px sans-serif'
    c.fillText('Visit each level in order',488,202)
    c.font='28px monospace'
    c.fillText('0     A',498,275);c.fillText('1     B   C',498,325);c.fillText('2     D   E   F',498,375)
  })
  box(cobalt,0,1.763,-5.94,4.142,1.967,.13)
  panel(board,0,1.77,-5.868,3.99,1.821)
  box(metal,0,.764,-5.804,4.186,.045,.145)
  for(let i=0;i<3;i++)box([wine,charcoal,cobalt][i],.26*i,.8,-5.79,.16,.021,.022)
  panel(plaque('COMPUTING LAB  (C)'),0,2.916,-5.94,1.98,.33)
  box(metal,0,3.086,-2.27,.049,.344,.049)
  box('#dfdfd9',0,2.848,-2.27,.44,.152,.317)
  cyl('#a5afbb',0,2.964,-2.27,.074,.097)
  box(graphite,.152,2.832,-2.435,.094,.083,.02)
  panel(light,.152,2.835,-2.449,.064,.05,Math.PI)
  for(let i=0;i<4;i++)box(graphite,-.08,2.804+i*.025,-2.108,.184,.009,.01)
  box(cream,2.957,.563,-4.853,.961,1.124,.627)
  box(trim,2.957,1.143,-4.853,1.06,.063,.714)
  box(cobalt,2.957,.58,-4.521,.772,.811,.038)
  panel(plaque('SRMIST'),2.957,.641,-4.497,.657,.149)
  box(graphite,2.957,1.198,-4.853,.42,.04,.302)
  box(charcoal,2.957,1.339,-4.696,.42,.266,.028,0,0,.147)
  obstacle(2.957,-4.853,1.06,.714)
  shadow(2.957,-4.853,1.89,1.497)
  const notices=['LAB GUIDELINES','CLASS SCHEDULE','COMPUTER SCIENCE','TECH PARK'].map((title,i)=>paint(352,480,c=>{
    c.fillStyle=i%2?'#f9f9ee':'#125292';c.fillRect(0,0,352,480)
    c.fillStyle=i%2?'#11477c':'#fff';c.font='bold 25px sans-serif'
    c.fillText(title,23,46,309);c.fillRect(22,69,308,3)
    c.font='16px sans-serif'
    if(i===0) {
      for(const [n,text] of ['Sign in at your workstation','Keep food and drinks outside','Use your assigned computer','Save your work frequently','Log out before leaving'].entries()){
        c.fillText((n+1)+'   '+text,26,118+n*72,303)
      }
    }else{
      for(let j=0;j<10;j++){
        c.fillRect(24,101+j*34,302,2)
        for(let k=0;k<4;k++){
          c.fillRect(23+k*76,101+j*34,2,34)
          c.fillRect(31+k*76,118+j*34,26+((k+j*3)%6)*5,4)
        }
      }
    }
  }))
  for(const s of [-1,1]){
    const x=4.38*s
    panel(notices[s<0?0:1],x,1.979,-5.967,1.014,1.383)
    panel(notices[s<0?2:3],x,2.013,5.976,1.036,1.412,Math.PI)
    box(cream,x,.458,5.69,2.41,.904,.571)
    box(trim,x,.93,5.676,2.449,.054,.648)
    for(let j=-1;j<=1;j++){
      box('#ecce97',x+j*.79,.467,5.38,.761,.786,.052)
      box(graphite,x+j*.79,.707,5.34,.155,.017,.04)
    }
    obstacle(x,5.676,2.449,.648)
    shadow(x,5.676,3.4,1.332)
    for(let i=0;i<6;i++){
      box([cobalt,cream,wine,'#275555'][i%4],x+i*.067-.81,1.141,5.646,.062,.37,.275)
      box(ivory,x+i*.067-.81,1.185,5.506,.038,.144,.011)
    }
  }
  // Office door and adjoining observation panes.
  for(const s of [-1,1]){
    box(trim,s*1.682,1.61,5.942,1.278,2.055,.105)
    panel(glass,s*1.682,1.834,5.884,1.168,1.46,Math.PI)
    box(cream,s*1.682,.865,5.884,1.157,.43,.034)
    if(openDoor){
      box(trim,s*1.035,1.3,5.99,.094,2.6,.238)
      box(cream,s*1.035,1.26,5.495,.085,2.51,.96)
      box(metal,s*.948,1.13,5.147,.078,.348,.064)
      continue
    }
    box('#b8bcbc',s*.498,1.283,5.892,.995,2.566,.167)
    box(cream,s*.498,1.27,5.796,.913,2.452,.063)
    panel(glass,s*.498,1.76,5.758,.792,1.325,Math.PI)
    box(metal,s*.143,1.15,5.719,.034,.426,.069)
  }
  panel(plaque('TECH PARK'),0,2.818,5.885,1.479,.247,Math.PI)
  if(!openDoor)panel(plaque('EXIT'),.497,2.264,5.752,.524,.1,Math.PI)
  // Freestanding fan like the one visible beside the lab window.
  const fx=-3.674,fz=-4.637
  cyl('#5d9659',fx,.044,fz,.246,.085,1,20)
  cyl('#47764c',fx,.623,fz,.031,1.18)
  box('#b8cd81',fx,.908,fz,.116,.173,.138)
  const ring=new T.TorusGeometry(.293,.006,5,32)
  for(const side of [-1,1]){
    parts.add(ring,metal,fx,1.447,fz+side*.039)
    for(let i=0;i<14;i++){
      const a=i*Math.PI/7
      box(metal,fx+.148*Math.sin(a),1.447+.148*Math.cos(a),fz+side*.058,.006,.288,.007,0,-a)
    }
  }
  box('#487e53',fx,1.447,fz,.112,.103,.244)
  const rotor=new T.Group()
  const blade=new T.BoxGeometry(.241,.085,.017)
  const fanPaint=new T.MeshLambertMaterial({color:'#446948'})
  for(let i=0;i<3;i++){
    const a=i*2*Math.PI/3
    const leaf=new T.Mesh(blade,fanPaint)
    leaf.position.set(.142*Math.cos(a),.142*Math.sin(a),0)
    leaf.rotation.z=a+.21
    rotor.add(leaf)
  }
  rotor.position.set(fx,1.447,fz)
  scene.add(rotor)
  shadow(fx,fz,.876,.851)
  obstacle(fx,fz,.625,.498)

  scene.add(parts.finish(false))
  const plane=new T.PlaneGeometry()
  for(const [map,matrices] of panels){
    const alpha=transparent.has(map)
    const material=new T.MeshBasicMaterial({map,transparent:alpha,depthWrite:!alpha,side:map===divider?T.DoubleSide:T.FrontSide})
    material.forceSinglePass=true
    const batch=new T.InstancedMesh(plane,material,matrices.length)
    matrices.forEach((matrix,i)=>batch.setMatrixAt(i,matrix))
    scene.add(batch)
  }
  panels.clear()
  function canMove(x:number,z:number){
    if(openDoor&&z>4.8&&Math.abs(Math.abs(x)-1.035)<.30)return false
    if(openDoor&&Math.abs(x)<.75&&z>5.5&&z<=6.02)return true
    if(x < -6.2 || x > 6.2 || z < -5.535 || z > 5.52)return false
    return !blocks.some(([x0,z0,x1,z1])=>x>x0&&x<x1&&z>z0&&z<z1)
  }
  function update(dt:number,_x:number,_z:number) {
    rotor.rotation.z+=dt*7
  }
  const spawn:[number,number]=[.06,4.777]
  return {scene,spawn,yaw:-.008,canMove,update}
}
