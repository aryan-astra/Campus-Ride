import * as T from 'three'
import {createWorld} from './world.ts'
import {start} from './motion.ts'
const canvas=document.querySelector('canvas')!
const renderer=new T.WebGLRenderer({canvas,antialias:true})
const d=start()
console.log("START")
const world=await createWorld(renderer,d)
console.log("Built")
world.setQuality(2)
world.resize(innerWidth,innerHeight,1)
console.log("render")
world.render(0,0,false,false,0,0)
document.querySelector('#loading')!.remove()
console.log(renderer.info.render)

