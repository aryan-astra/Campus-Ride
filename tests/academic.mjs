// Exercise the two exterior doors and their shared interior without WebGL.
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import assert from 'node:assert/strict'

const server=await createServer({server:{host:'127.0.0.1',port:5236,hmr:false,watch:null}})
let browser
try{
  await server.listen()
  browser=await chromium.launch({
    executablePath:process.env.CHROME_BIN||'/usr/bin/chromium',
    args:['--disable-gpu','--disable-webgl']
  })
  const page=await browser.newPage()
  const errors=[]
  page.setDefaultTimeout(120000)
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/academic.html',r=>r.fulfill({
    contentType:'text/html',body:'<!doctype html><title>Academic interior tests</title>'
  }))
  await page.goto(new URL('/academic.html',server.resolvedUrls.local[0]).href)
  const result=await page.evaluate(async()=>{
    const {createAcademic}=await import('/src/academic.ts')
    const {advance,doors}=await import('/src/foot.ts')
    const room=createAcademic()
    const check=(ok,message)=>{if(!ok)throw new Error(message)}
    const west=room.scene.getObjectByName('University Building')
    const east=room.scene.getObjectByName('Central Library')
    const p={x:0,z:0,yaw:0}
    function at(){return [p.x,p.z].map(n=>n.toFixed(3)).join(', ')}
    function enter(index){
      const arrival=room.arrive(index)
      ;[p.x,p.z]=arrival.spawn
      p.yaw=arrival.yaw
      room.update(0,p.x,p.z)
      check(room.canMove(p.x,p.z),'Blocked spawn at '+at())
      check(room.guide(p.x,p.z,p.yaw).door===index,'Wrong doorway at '+at())
    }
    function walk(u,v){
      const d=Math.hypot(u-p.x,v-p.z)
      p.yaw=Math.atan2(u-p.x,p.z-v)
      const step=Math.min(d/2.36,.1)
      advance(p,step,1,0,0,2.36,room.canMove)
      room.update(step,p.x,p.z)
    }
    function via(points){
      for(const [x,z] of points){
        for(let i=0;i<200&&Math.hypot(x-p.x,z-p.z)>.01;i++)walk(x,z)
        check(Math.hypot(x-p.x,z-p.z)<.01,'Blocked at '+at()+' toward '+[x,z])
      }
    }
    function follow(expected){
      for(let step=0;step<275;step++){
        const guide=room.guide(p.x,p.z,p.yaw)
        check(Number.isFinite(guide.angle+guide.distance),'Bad arrow at '+at())
        if(guide.distance<=1){
          check(guide.door===expected,'Wrong exit at '+at())
          return doors[guide.door].name
        }
        const a=guide.angle+p.yaw
        walk(p.x+Math.sin(a),p.z-Math.cos(a))
      }
      throw new Error('Exit arrow stalled at '+at())
    }
    const results=[]
    for(const i of [1,7]){enter(i);results.push(follow(i))}
    const link=[[0,2],[-6,2],[-6,-10.15],[-1.6,-10.15],[5.5,-10.15],[5.5,-12],[12,-12],[23,-12]]
    enter(7)
    check(!east.visible,'Library should be occluded at west door')
    via(link)
    via([[23,-20.8],[23,-28]])
    check(room.zone(p.x,p.z)==='Central Library'&&!west.visible&&east.visible,'Reading room visibility')
    results.push(follow(1))
    enter(1)
    via([[5.5,-11],[5.5,-21],[5.5,-29]])
    check(room.zone(p.x,p.z)==='UB canteen'&&west.visible&&!east.visible,'Canteen visibility')
    results.push(follow(1))
    enter(1)
    via([[5.5,-12],[23,-12],[23,-21],[23,-12]])
    via(link.slice().reverse())
    results.push(follow(7))
    check(!room.canMove(12,-9)&&!room.canMove(12.5,-14.4),'Solid walls beside library are open')
    check(!room.canMove(5.95,-6.08)&&!room.canMove(0,10.2),'Outside floor reachable')
    check(!room.canMove(24.223,-14.52),'Fixed glass barrier does not collide')
    return results
  })
  assert.deepEqual(errors,[])
  console.log('Shared academic interior passed. Exits in order:',result)
}finally{
  await browser?.close()
  await server.close()
}
