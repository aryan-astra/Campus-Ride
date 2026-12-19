// node tools/draw-costs.mjs [--car] [--json] [--quality=0,1,2,3] [--view=chase,cockpit,aerial]
// The JSON includes individual mesh totals per stop for baseline comparisons.
import {chromium} from 'playwright-core'
import {createServer} from 'vite'

const args=process.argv.slice(2)
const levels=(args.find(a=>a.startsWith('--quality='))?.slice(10)??'0,1,2,3').split(',').map(Number)
if(!levels.every(v=>[0,1,2,3].includes(v)))throw Error('Expected quality levels 0 to 3')
const mode=args.includes('--car')?'car':'bike'
const cameras=(args.find(a=>a.startsWith('--view='))?.slice(7)??'chase').split(',')
if(!cameras.every(v=>['chase','cockpit','aerial'].includes(v)))throw Error('Unknown camera')
const server=await createServer({server:{host:'127.0.0.1',port:5198,hmr:false,watch:null}})
let browser
try{
  await server.listen()
  browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium',
    args:['--disable-webgl','--disable-gpu']})
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/costs.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Geometry costs</title>'}))
  await page.goto(new URL('/costs.html',server.resolvedUrls.local[0]).href)
  const data=await page.evaluate(async ([levels,mode,cameras])=>
    (await import('/tools/draw-costs.ts')).sample(levels,mode,cameras),[levels,mode,cameras])
  if(errors.length)throw Error(errors.join('\n'))
  if(args.includes('--json'))console.log(JSON.stringify(data))
  else for(const view of cameras)for(const quality of levels){
    const views=data.filter(v=>v.quality===quality&&v.view===view)
    const names=new Set(views.flatMap(v=>Object.keys(v.groups)))
    const report=[]
    for(const group of [...names,'Total']){
      const counts=views.map(v=>group==='Total'?Object.values(v.groups):[v.groups[group]])
      const totals=k=>counts.map(c=>c.reduce((a,b)=>a+(b?.[k]??0),0))
      const mean=k=>Math.round(totals(k).reduce((a,b)=>a+b,0)/views.length)
      const peak=Math.max(...totals('triangles'))
      report.push({group,draws:mean('draws'),triangles:mean('triangles'),shadowDraws:mean('shadowDraws'),
        shadowTriangles:mean('shadowTriangles'),peak,at:views[totals('triangles').indexOf(peak)].name})
    }
    console.log(mode,view,'quality',quality,'averaged across',views.length,'destinations')
    console.table(report.sort((a,b)=>b.triangles-a.triangles))
  }
}finally{
  await browser?.close()
  await server.close()
}
