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
  const failures=await page.evaluate(async()=> (await import('/tests/campus-routes.ts')).checkRoutes())
  assert.deepEqual([...errors,...failures],[])
}finally{
  await browser?.close()
  await server.close()
}
