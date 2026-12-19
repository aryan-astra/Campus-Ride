import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {preview} from 'vite'

const url=process.env.RIDE_URL, folder=process.env.ARTIFACTS||'artifacts'
await mkdir(folder,{recursive:true})
const server=url?null:await preview({preview:{port:4174,host:'127.0.0.1'}})
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium',args:['--disable-webgl']})
try{
  const page=await browser.newPage({viewport:{width:390,height:844}})
  page.setDefaultTimeout(90000)
  await page.goto(url||server.resolvedUrls.local[0],{waitUntil:'domcontentloaded'})
  const status=page.getByRole('status')
  await status.getByText(/WebGL 2 is unavailable/).waitFor()
  assert.match(await status.innerText(),/hardware acceleration/)
  await page.screenshot({path:folder+'/unavailable.png'})
  console.log('WebGL fallback passed')
}finally{
  await browser.close();await server?.close()
}
