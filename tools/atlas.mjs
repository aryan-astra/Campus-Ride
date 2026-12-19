// Bake a world-space shadow lookup with the same procedural plant layout as the game.
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import {writeFile} from 'node:fs/promises'
const server=await createServer({server:{host:'127.0.0.1',port:5199,hmr:false,watch:null}})
await server.listen()
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium',
  args:['--disable-gpu']})
try{
  const p=await browser.newPage()
  await p.route('**/index.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Atlas bake</title>'}))
  await p.goto(new URL('/index.html',server.resolvedUrls.local[0]).href,{timeout:120000})
  const url=await p.evaluate(async()=> (await import('/tools/atlas.ts')).bake())
  if(!url.startsWith('data:image/webp;base64,'))throw Error('WebP canvas output required')
  const bytes=Buffer.from(url.split(',')[1],'base64')
  await writeFile('src/art/shade.webp',bytes)
  console.log(bytes.length,'bytes of directional and contact shade')
}finally{await browser.close();await server.close()}
