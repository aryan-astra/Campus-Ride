import { existsSync,readFileSync,readdirSync } from 'node:fs'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Keep the public source tree free of third-party university photographs.
// Private builds can use the derived materials without additional HTTP calls.
function localMap(path:string){
  const file='public/tour/'+path
  if(!existsSync(file))return '""'
  const mime=file.endsWith('webp')?'webp':'jpeg'
  return JSON.stringify('data:image/'+mime+';base64,'+readFileSync(file).toString('base64'))
}
// Only advertise faces installed before this build. Partial and preview-only
// caches work without probing for optional files or contacting the source.
function localTourHD(){
  const root='public/tour/hd'
  const available:Record<string,string>={}
  if(existsSync(root))for(const dir of readdirSync(root,{withFileTypes:true})){
    if(!dir.isDirectory()||!/^\d{3}$/.test(dir.name))continue
    const images=readdirSync(root+'/'+dir.name,{withFileTypes:true})
      .filter(f=>f.isFile()&&/^[frblud]\.jpg$/.test(f.name))
    if(images.length)available[dir.name]=images.map(f=>f.name[0]).join('')
  }
  return JSON.stringify(available)
}
export default defineConfig({
  plugins:[viteSingleFile()],
  define:{
    __TOUR_HD__:localTourHD(),
    __ARCHITECTURE_PHOTOS__:localMap('facades/architecture.webp'),
    __HOSTEL_SHOP__:localMap('facades/hostel-shop.webp'),
    __JAVA_PHOTOS__:localMap('java/details.jpg'),
    __GATE_PHOTOS__:localMap('arch/arch.webp'),
    __FORECOURT_PHOTOS__:localMap('arch/stone.webp'),
    __LIBRARY_BOARD__:localMap('arch/library-board.webp'),
    __LIBRARY_TILE__:localMap('arch/terrace.webp'),
    __LIBRARY_PAVERS__:localMap('arch/paving.webp'),
    __WEST_COURT__:localMap('arch/court.webp'),
    __CAMPUS_SKY__:localMap('arch/light.webp')
  },
  build:{target:'es2022'}
})
