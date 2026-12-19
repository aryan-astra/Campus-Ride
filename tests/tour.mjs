// Run with node tests/tour.mjs. No GPU or private university media needed.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {createServer} from 'vite'

const server = await createServer({
  configFile:false,
  cacheDir:'node_modules/.vite-tour-test',
  define:{__TOUR_HD__:JSON.stringify({'001':'frblud','002':'b','003':'l'})},
  server:{host:'127.0.0.1', port:5198, hmr:false, watch:null}
})
let browser
try {
  await server.listen()
  browser = await chromium.launch({
    executablePath:process.env.CHROME_BIN || '/usr/bin/chromium',
    args:['--disable-gpu','--disable-webgl']
  })
  const page = await browser.newPage({viewport:{width:600,height:600}})
  page.setDefaultTimeout(90000)
  const errors = []
  page.on('pageerror',e => errors.push(e.message))
  await page.route('**/tour-test.html',r => r.fulfill({
    contentType:'text/html',body:'<!doctype html><main style="position:fixed;inset:0"></main>'
  }))
  await page.goto(new URL('/tour-test.html',server.resolvedUrls.local[0]).href)
  const [low,high] = await page.evaluate(() => [512,2048].map(size => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    return canvas.toDataURL('image/jpeg').split(',')[1]
  })).then(images => images.map(s => Buffer.from(s,'base64')))

  const requested = []
  await page.route('**/tour/**',async r => {
    const path = new URL(r.request().url()).pathname
    if (path.endsWith('.mp3')) return r.fulfill({status:204})
    if (path.startsWith('/tour/cubes/005/')) return r.fulfill({status:404})
    let body = low
    if (path.includes('/hd/')) {
      requested.push(path.split('/hd/')[1])
      body = path.includes('/003/') ? Buffer.from('damaged') : high
    }
    await r.fulfill({body,contentType:'image/jpeg'})
  })
  await page.evaluate(async () => {
    const {createTour} = await import('/src/tour.ts')
    const el = document.querySelector('main')
    // Hold the decoded front face to reproduce a late result after a new visit.
    const decode = Image.prototype.decode
    Image.prototype.decode = async function() {
      await decode.call(this)
      if (this.src.endsWith('/hd/001/f.jpg') && !window.release) {
        await new Promise(resolve => { window.release = resolve })
      }
    }
    window.renders = []
    window.disposed = new Set()
    const renderer = {
      domElement:el,
      render(scene) {
        const frame = scene.children.map(plane => {
          const map = plane.material.map
          map.addEventListener('dispose',() => window.disposed.add(map.uuid))
          return {id:map.uuid,path:new URL(map.image.src).pathname}
        })
        window.renders.push(frame)
      }
    }
    window.tour = createTour(el, renderer, () => {})
    function tick() {
      window.tour.frame(0)
      requestAnimationFrame(tick)
    }
    tick()
    window.tour.open(1)
  })
  const selected = async path => page.waitForFunction(
    path => window.renders.at(-1)?.some(t => t.path.endsWith(path)), path
  )
  await page.waitForFunction(() => !!window.release)
  assert.deepEqual(requested,['001/f.jpg'])
  assert.ok(await page.evaluate(() => window.renders.at(-1).every(t => t.path.includes('/cubes/'))))
  await page.evaluate(() => window.tour.open(2))
  await selected('/hd/002/b.jpg')
  await page.evaluate(async () => {
    window.release()
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  })
  assert.ok(await page.evaluate(() => window.renders.at(-1).every(t => t.path.includes('/002/'))))
  await page.evaluate(() => window.tour.open(3))
  await page.waitForFunction(() => window.renders.at(-1)?.[0].path.includes('/003/'))
  await page.waitForFunction(() => performance.getEntriesByType('resource').some(e => e.name.endsWith('/hd/003/l.jpg')))
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Home')
  assert.ok(await page.evaluate(() => window.renders.at(-1).every(t => t.path.includes('/cubes/'))))
  assert.deepEqual(requested,['001/f.jpg','002/b.jpg','003/l.jpg'])
  // A scene with no HD files must not probe any of their URLs.
  await page.evaluate(() => window.tour.open(4))
  await selected('/cubes/004/f.jpg')
  assert.equal(requested.length,3)
  await page.evaluate(() => window.tour.open(1))
  await selected('/hd/001/f.jpg')
  // 10 degrees right reveals the edge of the east face. Then zoom in
  // so no top/bottom faces should be requested while rotating horizontally.
  for(let i=0;i<2;i++) await page.keyboard.press('ArrowRight')
  await selected('/hd/001/r.jpg')
  await page.keyboard.press('+')
  await page.keyboard.press('+')
  await page.evaluate(() => {
    const el = document.querySelector('.tr-view')
    for (let i=0;i<50;i++) el.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}))
  })
  await selected('/hd/001/b.jpg')
  assert.deepEqual(requested.slice(-2),['001/r.jpg','001/b.jpg'])
  // The directory and source link remain usable if all six previews are absent.
  await page.evaluate(() => window.tour.open(5))
  await page.locator('.tr-status a').waitFor()
  assert.match(await page.locator('.tr-status a').getAttribute('href'),/^https:\/\/webstor\.srmist\.edu\.in\//)
  await page.evaluate(() => window.tour.open(7,true))
  assert.equal((await page.textContent('.tr-exit')).trim(),'Back to room')
  assert.equal((await page.textContent('.tr-meta span')).slice(-3),'007')
  await page.evaluate(() => window.tour.open(0,true))
  assert.equal(await page.locator('.tr-row').count(),290)
  await page.evaluate(() => window.tour.open(79))
  assert.equal((await page.textContent('.tr-exit')).trim(),'Back to ride')
  assert.equal(await page.getAttribute('.tr-browse','aria-expanded'),'false')
  const leaked = await page.evaluate(() => {
    window.tour.close()
    return window.renders.flat().filter(t => !window.disposed.has(t.id))
  })
  assert.deepEqual(leaked,[])
  assert.deepEqual(errors,[])
  console.log('Tour preview, visible faces, late and corrupt HD, cache fallback and texture disposal passed.')
} finally {
  await browser?.close()
  await server.close()
}
