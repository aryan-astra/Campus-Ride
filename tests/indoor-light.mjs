// Exercise the full indoor shader independently of the outdoor world.
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'

await mkdir('artifacts',{recursive:true})
const server=await createServer({server:{host:'127.0.0.1',port:5191,hmr:false,watch:null}})
await server.listen()
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium',
  args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:824,height:504}})
  page.setDefaultTimeout(150000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,700))}})
  await page.route('**/src/main.ts*',async req=>{
    const source=await (await req.fetch()).text()
    const three=source.match(/from "([^"]*\/three\.js[^"]*)"/)[1]
    await req.fulfill({contentType:'text/javascript',body:`
    import {roomLight} from '/src/roomLight.ts'
    import {createAdhiyaman} from '/src/adhiyaman.ts'
    import {createLibrary} from '/src/library.ts'
    import {createNelson} from '/src/nelson.ts'
    import {WebGLRenderer,PerspectiveCamera} from '${three}'
    document.body.replaceChildren()
    const renderer=new WebGLRenderer({preserveDrawingBuffer:true})
    renderer.setSize(innerWidth,innerHeight)
    document.body.appendChild(renderer.domElement)
    const render=roomLight(renderer)
    const camera=new PerspectiveCamera(73,innerWidth/innerHeight,.075,830)
    let room
    window.draw=(id,q)=>{
      if(id>=0)room=[createAdhiyaman,createLibrary,createNelson][id]()
      camera.position.set(room.spawn[0],1.625,room.spawn[1])
      camera.rotation.set(-.086,-room.yaw,0,'YXZ')
      if(q<0)renderer.render(room.scene,camera)
      else render(room.scene,camera,q)
      const c=document.createElement('canvas')
      c.width=64;c.height=32
      const ctx=c.getContext('2d')
      ctx.drawImage(renderer.domElement,0,0,c.width,c.height)
      const image=ctx.getImageData(0,0,c.width,c.height).data
      const colors=image.filter((_,i)=>i%4===1)
      return [Math.min(...colors),Math.max(...colors)]
    }
  `})
  })
  await page.goto(server.resolvedUrls.local[0],{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>typeof window.draw==='function')
  for(const [i,level,name] of [[0,-1,'before'],[-1,2,'high'],[-1,0,'low'],[1,3,'library'],[2,1,'residence']]){
    const [low,high]=await page.evaluate(([i,q])=>window.draw(i,q),[i,level])
    console.log(name,low,high)
    await page.screenshot({path:'artifacts/lighting-'+name+'.jpg',quality:95})
    assert.ok(high-low>70)
  }
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
  await server.close()
}
