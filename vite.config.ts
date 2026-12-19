import { existsSync,readFileSync } from 'node:fs'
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
export default defineConfig({
  plugins:[viteSingleFile()],
  define:{
    __ARCHITECTURE_PHOTOS__:localMap('facades/architecture.webp'),
    __JAVA_PHOTOS__:localMap('java/details.jpg'),
    __GATE_PHOTOS__:localMap('arch/arch.webp'),
    __FORECOURT_PHOTOS__:localMap('arch/stone.webp'),
    __LIBRARY_TILE__:localMap('arch/terrace.webp'),
    __WEST_COURT__:localMap('arch/court.webp'),
    __CAMPUS_SKY__:localMap('arch/light.webp')
  },
  build:{target:'es2022'}
})
