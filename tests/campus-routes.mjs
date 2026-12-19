// Run with node tests/campus-routes.mjs. Use Vite's actual module graph so the
// model builders, route planner and controller all share one collision grid.
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import assert from 'node:assert/strict'

const server=await createServer({server:{host:'127.0.0.1',port:5197,hmr:false,watch:null}})
let browser
try{
  await server.listen()
  browser=await chromium.launch({
    executablePath:process.env.CHROME_BIN||'/usr/bin/chromium',
    args:['--disable-gpu','--disable-webgl']
  })
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='log'||m.type()==='error')console.log(m.text())})
  page.on('response',r=>{if(!r.ok())console.error(r.status(),r.url())})
  await page.route('**/routes.html',r=>r.fulfill({
    contentType:'text/html',body:'<!doctype html><title>Campus route tests</title>'
  }))
  await page.goto(new URL('/routes.html',server.resolvedUrls.local[0]).href,{timeout:120000})
  // A late label used to overwrite the room graphic seen through glass
  // doors on unrelated buildings. Exercise every cell in a separate atlas.
  const signs=await page.evaluate(async()=>{
    const {Surfaces}=await import('/src/architecture/material.ts')
    const surface=new Surfaces()
    const ctx=surface.signs
    const rooms=()=>ctx.getImageData(0,ctx.canvas.height-512,ctx.canvas.width,512).data
    const before=rooms()
    if(ctx.canvas.width!==2048||ctx.canvas.height<2560)throw Error('Insufficient room below the 128 signs')
    for(let j=0;j<128;j++){
      const style=surface.label('Sign '+j,'#18437b','#eeeeee',5)
      if(style!==-j-1)throw Error('Missing sign '+j)
    }
    const after=rooms()
    if(!before.every((v,i)=>v===after[i]))throw Error('A label overwrote a room')
    if(surface.label('Gym overflow','#18437b','#eeeeee',5)!==0)throw Error('Atlas overflow')
    return surface.label('Sign 127','#18437b','#eeeeee',5)
  })
  assert.equal(signs,-128)
  console.log('128 signs kept all four window interiors intact')
  const failures=await page.evaluate(async()=> (await import('/tests/campus-routes.ts')).checkRoutes())
  assert.deepEqual([...errors,...failures],[])
}finally{
  await browser?.close()
  await server.close()
}
