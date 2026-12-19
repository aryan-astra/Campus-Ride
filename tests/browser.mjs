import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {preview} from 'vite'

const url=process.env.RIDE_URL, folder=process.env.ARTIFACTS||'artifacts'
await mkdir(folder,{recursive:true})
const server=url?null:await preview({preview:{port:4173,host:'127.0.0.1'}})
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium',
  args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
const page=await browser.newPage({viewport:{width:1440,height:900}})
const failures=[]
page.on('pageerror',e=>failures.push(e.message))
page.on('console',msg=>{if(msg.type()==='error')failures.push(msg.text())})
page.setDefaultTimeout(300000)
const shot=async name=>{
  await page.screenshot({path:folder+'/'+name+'.jpg',quality:94})
  console.log(new Date().toISOString(),name)
}
// Watch the paving at the narrowest landscape size. A clipping error
// exposed the underlying green field without throwing any WebGL errors.
async function checkPaving(){
  const tile=await page.screenshot({clip:{x:125,y:196,width:94,height:46}})
  const green=await page.evaluate(async src=>{
    const image=new Image()
    image.src='data:image/png;base64,'+src
    await image.decode()
    const c=document.createElement('canvas').getContext('2d')
    c.drawImage(image,0,0)
    const {data}=c.getImageData(0,0,image.width,image.height)
    let count=0
    for(let i=0;i<data.length;i+=4)if(data[i+1]>data[i+2]*1.6+8)count++
    return count/(image.width*image.height)
  },tile.toString('base64'))
  assert.ok(green<.25,'Arch Gate soil visible through the paving at '+Math.round(green*100)+'%')
}
const click=selector=>page.locator(selector).click()
const show=selector=>page.locator(selector).waitFor({state:'visible'})
const tap=key=>page.keyboard.press(key)
const resize=async(width,height)=>{
  await page.setViewportSize({width,height})
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
}
try{
  await page.goto(url||server.resolvedUrls.local[0],{waitUntil:'domcontentloaded'})
  await page.waitForSelector('#loading[role="status"]',{state:'attached'})
  await page.locator('#loading').waitFor({state:'hidden'})
  await page.evaluate(()=>document.fonts.ready)
  await shot('desktop')
  await tap('f')
  assert.equal(await page.getAttribute('#sound','aria-pressed'),'true')
  await tap('h')
  await tap('f')
  assert.equal(await page.getAttribute('#sound','aria-pressed'),'false')
  assert.equal(await page.getAttribute('#rain','aria-pressed'),'false')
  assert.equal(await page.getAttribute('#daylight','aria-pressed'),'true')
  await click('#findDoors');await show('#interiors')
  await tap('i');await page.locator('#interiors').waitFor({state:'hidden'})
  await tap('m');await show('#large');await shot('map')
  assert.equal(await page.locator('[data-go]').count(),26)
  await click('[data-scene="0"]')
  await show('.tr-name')
  await page.waitForSelector('.tr-live')
  await shot('panorama')
  await click('.tr-browse')
  assert.equal(await page.locator('.tr-row').count(),290)
  await page.locator('.tr-find input').fill('No match for a scene')
  assert.equal(await page.locator('.tr-row').count(),0)
  await page.locator('.tr-find input').fill('Clock')
  await page.locator('.tr-row').first().click()
  await page.waitForSelector('.tr-live');await click('.tr-exit')
  await tap('Escape');await show('#settings')
  for(const level of [3,2,1,0,-1]){
    await click('[data-level="'+level+'"]')
    assert.equal(await page.getAttribute('[data-level="'+level+'"]','aria-pressed'),'true')
  }
  for(const id of ['golden','daylight','rain','rain'])await click('#'+id)
  assert.equal(await page.getAttribute('#rain','aria-pressed'),'false')
  assert.equal(await page.getAttribute('#daylight','aria-pressed'),'true')
  await shot('settings')
  await click('#showRoom');await show('#interiors');await shot('interiors')
  assert.equal(await page.locator('[data-room]').count(),12)
  assert.equal(await page.evaluate(async()=>{
    const pics=Array.from(document.querySelectorAll('[data-room]'),b=>{
      const img=new Image()
      img.src=b.style.backgroundImage.split('url("').at(-1).split('")')[0]
      return img
    })
    await Promise.all(pics.map(pic=>pic.decode()))
    return pics.filter(pic=>pic.naturalWidth>0).length
  }),12)
  assert.equal(await page.textContent('[data-room="7"] strong'),'Java Food Court')
  assert.equal(await page.textContent('[data-room="8"] strong'),'University Building')
  assert.equal(await page.textContent('[data-room="9"] strong'),'T. P. Ganesan Auditorium')
  assert.equal(await page.textContent('[data-room="10"] strong'),'Vendhar Square')
  assert.equal(await page.textContent('[data-room="11"] strong'),'Nalan Block')
  await click('[data-room="9"]');await show('#guide')
  assert.equal(await page.textContent('#goal'),'T. P. Ganesan Auditorium')
  assert.equal(await page.textContent('#place'),'Arch Gate')
  await click('#findDoors');await show('#interiors')
  await click('[data-room="0"]');await show('#guide')
  assert.equal(await page.textContent('#goal'),'Adhiyaman')
  assert.equal(await page.textContent('#place'),'Arch Gate')
  await shot('route')
  await tap('e');await show('#hud.foot');await shot('walking')
  await tap('e');await show('#hud:not(.foot)')
  await click('#cancelGuide')
  await click('#car');assert.equal(await page.getAttribute('#car','aria-pressed'),'true')
  await shot('car')
  await tap('c');await shot('cockpit')
  await tap('m');await click('[data-go="8"]')
  await show('#guide')
  assert.equal(await page.textContent('#place'),'Arch Gate')
  assert.equal(await page.textContent('#goal'),'Computing lab')
  await tap('c');await tap('c');await tap('v')
  await click('#cancelGuide')
  await resize(620,370)
  await page.keyboard.down('w')
  await page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)>0)
  await page.keyboard.up('w')
  await page.keyboard.down('Space')
  await page.waitForFunction(()=>document.querySelector('#speed').textContent==='00')
  await page.keyboard.up('Space')
  await tap('r')
  const cdp=await page.context().newCDPSession(page)
  await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5})
  await resize(390,844)
  await shot('portrait')
  await page.locator('#map').click()
  await shot('phone-map')
  await page.locator('[data-go="12"]').click()
  await show('#guide')
  await click('#park');await show('#hud.foot');await shot('phone-walk')
  await click('#park');await show('#hud:not(.foot)')
  await click('#cancelGuide')
  await resize(844,390)
  await shot('landscape')
  await resize(560,340)
  await click('#pause');await click('#daylight')
  await click('#resume')
  await shot('dry');await checkPaving()
  await click('#pause');await click('#golden');await click('#rain');await click('[data-level="2"]')
  await click('#resume')
  await shot('reflections');await checkPaving()
  await click('#pause');await click('[data-level="-1"]');await click('#resume')
  assert.deepEqual(failures,[])
  console.log('Smoke test passed')
}finally{
  console.log(failures)
  await browser.close()
  await server?.close()
}
