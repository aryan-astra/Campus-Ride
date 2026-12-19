// Inject a nearby pedestrian into the dev server response for this test page ONLY.
// Production contains no jump, URL shortcut or automation hooks.
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'

// INPUT_ONLY=1 keeps the controller, DOM, models, photo viewer and real
// collision maps, skipping only GPU submission and image capture.
const inputOnly=process.env.INPUT_ONLY==='1'
await mkdir('artifacts',{recursive:true})
const server=await createServer({server:{host:'127.0.0.1',port:5188,hmr:false,watch:null}})
await server.listen()
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium',
  args:inputOnly?['--disable-gpu','--disable-webgl']:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:720,height:440}})
  page.setDefaultTimeout(360000)
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)})
  await page.route('**/src/main.ts*',async req=>{
    const res=await req.fetch()
    let code=await res.text()
    if(inputOnly){
      const head=code.indexOf('const gl = document.createElement(')
      const tail=code.indexOf('const driver = start()', head)
      assert.ok(head>0&&tail>head,'Renderer setup moved')
      code=code.slice(0,head)+`
        const software=true,renderer={
          domElement:canvas, shadowMap:{}, extensions:{has:()=>false},
          getContext:()=>({getInternalformatParameter:()=>null}),
          getDrawingBufferSize:v=>v.set(innerWidth,innerHeight),
          setRenderTarget(){},getRenderTarget:()=>null,render(){},
          setPixelRatio(){},setSize(){}
        }
      `+code.slice(tail)
    }
    const body=code.replace('function loop(now)',`
      window.fixture=(i)=>{
        if(roomIndex>=0)throw Error("Still inside")
        if (!walker) board()
        const d=doors[i]
        const target=entranceTarget(d)
        walker={...target,x:target.x-1.8*Math.sin(d.yaw),z:target.z+1.8*Math.cos(d.yaw)}
        advance(walker,.8,1,0,0,2.25,walkable)
        if(near(walker,target)>.15||nearbyDoor(walker)!==i)throw Error("Entrance blocked "+i+" "+JSON.stringify(walker))
        dirty=true
        return d.name
      }
      window.exitFixture=()=>{
        for(let j=0;j<50;j++){
          const {distance,angle}=world.exitGuide()
          if(distance<=1)break
          world.rotate(-angle*720/2.65,0,walker)
          world.render(.1,0,false,false,1,0,0,walker)
        }
        return world.exitGuide()
      }
      window.fullFrame=()=>{dirty=true}
      function loop(now)`)
    await req.fulfill({response:res,body})
  })
  await page.goto(server.resolvedUrls.local[0],{waitUntil:'domcontentloaded'})
  await page.waitForSelector('#loading',{state:'hidden'})
  if(inputOnly){
    for(const index of [9,0,9,0]){
      await page.keyboard.press('i')
      const option=page.locator('[data-room="'+index+'"]')
      const name=await option.locator('strong').textContent()
      await option.click()
      await page.waitForSelector('#guide:visible')
      assert.equal(await page.textContent('#goal'),name)
      assert.equal(await page.textContent('#place'),'Arch Gate')
    }
    await page.locator('#cancelGuide').click()
  }
  const count=await page.locator('[data-room]').count()-1 // Java remains outdoors
  assert.equal(count,11)
  for(let i=Number(process.env.FIRST_DOOR||0);i<count;i++){
    const name=await page.evaluate(i=>window.fixture(i),i)
    await page.waitForSelector('#enter:visible')
    if(i===0)await page.keyboard.press('e')
    else await page.keyboard.down('w')
    await page.waitForSelector('#walk:visible')
    await page.keyboard.up('w')
    const expected=i===2||i===3?'Tech Park lobby':i===1?'Central Library lobby':name
    assert.equal(await page.textContent('#roomName'),expected)
    if(!inputOnly)await page.screenshot({path:'artifacts/door-'+i+'.jpg',quality:90})
    if(i===1||i===6||i===7){
      // Keep the current room, even at N Block where no source panorama exists.
      await page.keyboard.press('p')
      await page.waitForSelector('#tour:visible')
      if(i===6)assert.equal(await page.locator('.tr-row').count(),290)
      else assert.equal((await page.textContent('.tr-meta span')).slice(-3),i===1?'007':'217')
      await page.keyboard.press('Escape')
      await page.waitForSelector('#walk:visible')
      assert.equal(await page.textContent('#roomName'),expected)
    }
    const {distance}=await page.evaluate(()=>window.exitFixture())
    console.log(i,name,'exit',distance)
    assert.ok(distance<=1.28)
    await page.keyboard.press('e')
    await page.waitForSelector('#hud.foot:not(.inside)')
  }
  assert.deepEqual(errors,[])
}finally{await browser.close();await server.close()}
