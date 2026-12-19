import * as T from 'three'
import type {Face} from './geometry'

// The indices match the source perspective quadrilaterals in tools/facades.
// Finish styles 32 and higher address the photographic sheet. Alphabetic
// names here avoid leaking atlas positions throughout the building models.
export const Photo = {
  university:32, tech:34, mural:36,
  west:44, arch:45, oculus:46, institute:47, passage:48, hotel:49,
  lab:50, residence:51, vents:52, room:53, ochre:54, timber:55,
  siding:56, offices:57, blue:58, stairs:59, foyer:60, ceremonial:61,
  ceiling:62, library:63, libraryDoors:64, lobbyGlass:65, wingLeft:66, wingRight:67
} as const

declare const __ARCHITECTURE_PHOTOS__:string
const source=typeof __ARCHITECTURE_PHOTOS__==='string'?__ARCHITECTURE_PHOTOS__:''

// Procedural elevations stay behind the photo panels. A clean checkout
// doesn't request missing files and a decoding error cannot hide a wall.
export const hasFacades=!!source
export function loadFacades(){
  const ready={value:0}
  const sheet=new T.Texture()
  if(source){
    const manager=T.DefaultLoadingManager
    const name='campus-facades'
    const img=new Image()
    manager.itemStart(name)
    img.onload=()=>{
      if(img.width===3072&&img.height===3072){
        sheet.image=img
        sheet.colorSpace=T.SRGBColorSpace
        sheet.flipY=false
        sheet.anisotropy=4
        sheet.needsUpdate=true
        ready.value=1
      }
      manager.itemEnd(name)
    }
    img.onerror=()=>manager.itemEnd(name)
    img.src=source
  }
  return {sheet,ready}
}

export function photograph(f:Face,p:number,u:number,y:number,d:number,w:number,h:number,cols=1,rows=1){
  if(source) f.panel(u,y,d,w,h,0xffffff,p,cols,rows)
}
