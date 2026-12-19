import * as THREE from 'three'
import { CSS3DObject, CSS3DRenderer } from 'three/addons/renderers/CSS3DRenderer.js'
import {
  ArrowLeft, ArrowUpRight, ChevronRight, Compass, createElement, GalleryHorizontalEnd,
  Headphones, Minus, Move, Pause, Plus, Search, Undo2, X, type IconNode,
} from 'lucide'
import atlas from './atlas.json'
import './tour.css'

const pad = (n: number) => String(n).padStart(3, '0')
const icon = (glyph: IconNode) => createElement(glyph, { 'aria-hidden': 'true' }).outerHTML
const folder = (n: number) => './tour/cubes/' + pad(n) + '/'
const rad = THREE.MathUtils.degToRad
const clamp = THREE.MathUtils.clamp
const faces = ['f', 'r', 'b', 'l', 'u', 'd']
declare const __TOUR_HD__: Record<string, string>
const availableHD = typeof __TOUR_HD__ === 'undefined' ? {} : __TOUR_HD__
const thumb = (n: number) => folder(n) + faces[(Math.round(atlas[n - 1].yaw / 90) + 4) % 4] + '.jpg'
const searchable = (s: string) => s.toLowerCase().replace(/[.’'•]/g, '').trim()
const index = atlas.map(({name, audio}, i) => searchable(pad(i + 1) + ' ' + name + (audio ? ' audio narration' : '')))

// Each cube face and the viewport form a pyramid with its apex at the
// camera. Test both sets of side planes so a narrow zoom, a corner or a
// view straddling a seam requests just the faces it actually intersects.
function pyramid(rotation: THREE.Quaternion, w = 1, h = 1) {
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x,y,z).applyQuaternion(rotation)
  return {
    axis: v(0,0,-1),
    corners: [v(-w,-h,-1), v(-w,h,-1), v(w,-h,-1), v(w,h,-1)],
    sides: [v(1,0,-w), v(-1,0,-w), v(0,1,-h), v(0,-1,-h)]
  }
}
type Pyramid = ReturnType<typeof pyramid>
function outside(a: Pyramid, b: Pyramid) {
  return a.sides.some(side => b.corners.every(ray => side.dot(ray) <= 1e-8))
}

type Tile = {
  plane: CSS3DObject | THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>
  preview: HTMLImageElement
  bounds: Pyramid
  url: string
  pending?: HTMLImageElement
  ready?: HTMLImageElement
  sharp: boolean
  failed: boolean
}

export function createTour(container: HTMLElement, renderer: THREE.WebGLRenderer, onExit: () => void) {
  // A browser can display local images from file:// but may reject them as WebGL textures.
  const local = location.protocol === 'file:' ? new CSS3DRenderer() : null
  const planeGeometry = new THREE.PlaneGeometry(512, 512)
  const camera = new THREE.PerspectiveCamera(70, 1, 1, 1500)
  const scene = new THREE.Scene()
  const player = new Audio()
  container.classList.add('cr-tour')
  container.innerHTML = `
    <div class="tr-view" tabindex="0" role="region" aria-label="360 degree view. Drag or use arrow keys to look around."></div>
    <div class="tr-shade"></div>
    <header class="tr-top">
      <button class="tr-btn tr-exit">${icon(ArrowLeft)} Back to ride</button>
      <button class="tr-btn tr-browse" aria-expanded="false">${icon(GalleryHorizontalEnd)} All scenes <span>${atlas.length}</span></button>
    </header>
    <div class="tr-tools">
      <button title="Zoom in" aria-label="Zoom in">${icon(Plus)}</button>
      <button title="Recenter view" aria-label="Recenter view">${icon(Compass)}</button>
      <button title="Zoom out" aria-label="Zoom out">${icon(Minus)}</button>
    </div>
    <footer class="tr-info">
      <div class="tr-meta"><span></span><button class="tr-sound"></button></div>
      <div class="tr-name" role="heading" aria-level="2" aria-live="polite"></div>
      <div class="tr-tip">${icon(Move)} Drag to look around</div>
      <div class="tr-nearby" aria-label="Connected scenes"></div>
    </footer>
    <div class="tr-status" role="status" hidden></div>
    <div class="tr-overlay" hidden>
      <aside class="tr-drawer" role="dialog" aria-label="All scenes" aria-modal="true">
        <div class="tr-heading">All scenes <button aria-label="Close directory">${icon(X)}</button></div>
        <label class="tr-find">${icon(Search)}<input type="search" placeholder="Search by name or number" aria-label="Search scenes" autocomplete="off"></label>
        <div class="tr-count" aria-live="polite"></div>
        <div class="tr-list"></div>
      </aside>
    </div>`
  const find = <T extends HTMLElement = HTMLElement>(selector: string) => container.querySelector<T>(selector)!
  const view = find('.tr-view'), status = find('.tr-status'), links = find('.tr-nearby')
  const browse = find('.tr-browse'), drawer = find('.tr-overlay'), search = find<HTMLInputElement>('.tr-find input')
  const list = find('.tr-list'), sound = find<HTMLButtonElement>('.tr-sound')
  if (local) view.append(local.domElement)
  const tiles: Tile[] = []
  const loading = new Set<HTMLImageElement>()
  function clearScene() {
    container.classList.remove('tr-live')
    for (const img of loading) img.removeAttribute('src')
    loading.clear()
    tiles.length = 0
    for (const obj of scene.children) {
      if (obj instanceof THREE.Mesh) {
        obj.material.map.dispose()
        obj.material.dispose()
      }
    }
    scene.clear()
  }
  async function decode(img: HTMLImageElement, url: string) {
    loading.add(img)
    img.alt = ''
    img.draggable = false
    img.src = url
    try {
      await img.decode()
      return img
    } finally {
      loading.delete(img)
    }
  }
  function texture(img: HTMLImageElement) {
    const map = new THREE.Texture(img)
    map.colorSpace = THREE.SRGBColorSpace
    map.needsUpdate = true
    return map
  }
  function localPhoto(plane: CSS3DObject, img: HTMLImageElement) {
    // Rasterize at native resolution before transforming. Overlapping
    // adjacent faces can make the browser clip an entire CSS plane.
    const pixels = img.naturalWidth
    plane.element.style.width = plane.element.style.height = pixels + 'px'
    img.style.width = img.style.height = '100%'
    img.style.display = 'block'
    plane.scale.setScalar(512 / pixels)
    plane.element.replaceChildren(img)
  }
  function photoPlane(img: HTMLImageElement) {
    if (local) {
      const plane = new CSS3DObject(document.createElement('div'))
      plane.element.style.backfaceVisibility = 'hidden'
      localPhoto(plane, img)
      return plane
    }
    return new THREE.Mesh(planeGeometry, new THREE.MeshBasicMaterial({map:texture(img), toneMapped:false}))
  }
  function replacePhoto(tile: Tile, img: HTMLImageElement) {
    const plane = tile.plane
    if (plane instanceof CSS3DObject) localPhoto(plane, img)
    else {
      plane.material.map?.dispose()
      plane.material.map = texture(img)
    }
    tile.sharp = img !== tile.preview
  }
  async function sharpen(tile: Tile, ticket: number) {
    const img = tile.pending = new Image(512, 512)
    try {
      await decode(img, tile.url)
      if (ticket !== generation || img !== tile.pending) return
      if (img.naturalWidth === img.naturalHeight && img.naturalWidth > 512) tile.ready = img
      else tile.failed = true
    } catch {
      // A missing or corrupt optional face must leave its preview intact.
      if (ticket !== generation || img !== tile.pending) return
      tile.failed = true
    }
    tile.pending = undefined
    dirty = true
  }
  function refineView() {
    if (!tiles.length) return
    const h = Math.tan(rad(camera.fov / 2))
    const view = pyramid(camera.quaternion, h * camera.aspect, h)
    const visible: Tile[] = [], hidden: Tile[] = []
    let slots = 2
    for (const tile of tiles) {
      if (outside(view, tile.bounds) || outside(tile.bounds, view)) {
        tile.pending?.removeAttribute('src')
        tile.pending = tile.ready = undefined
        hidden.push(tile)
        continue
      }
      visible.push(tile)
      if (tile.pending) slots--
      if (tile.ready) {
        replacePhoto(tile, tile.ready)
        tile.ready = undefined
      }
    }
    // Keep recently seen sides for a quick pan back. Limit hidden HD
    // textures to spare slots, retaining the small previews for instant use.
    let count = tiles.filter(t => t.sharp).length
    for (const tile of hidden) {
      if (count <= 3) break
      if (tile.sharp) {
        replacePhoto(tile, tile.preview)
        count--
      }
    }
    visible.sort((a,b) => view.axis.dot(b.bounds.axis) - view.axis.dot(a.bounds.axis))
    for (const tile of visible) {
      if (slots <= 0) break
      if (tile.sharp || tile.failed || tile.pending) continue
      void sharpen(tile, generation)
      slots--
    }
  }
  let active = false, current = 1, generation = 0, yaw = 0, pitch = 0, zoom = 1
  let dirty = true, width = 0, height = 0
  const history: number[] = []
  const pointers = new Map<number, THREE.Vector2>()
  const zoomTo = (value: number) => { zoom = clamp(value, 0.74, 2.4); dirty = true }
  function reset() {
    yaw = atlas[current - 1].yaw
    pitch = 0
    zoomTo(1)
  }
  function sceneButton(n: number, row: boolean) {
    const item = atlas[n - 1]
    const btn = document.createElement('button')
    btn.className = row ? 'tr-row' : 'tr-next'
    btn.innerHTML = `<img src="${thumb(n)}" loading="lazy" alt=""><span>${row ? '<small>' + pad(n) + '</small>' : ''}${item.name}</span>${row && item.audio ? icon(Headphones) : ''}${icon(ChevronRight)}`
    const preview = btn.querySelector('img')!
    preview.onerror = () => { preview.hidden = true }
    if (n === current) btn.setAttribute('aria-current', 'true')
    btn.onclick = () => visit(n)
    return btn
  }
  function filter() {
    const query = searchable(search.value)
      .replace(/\bub\b/g, 'university building').replace(/\btp\b/g, 'tech park')
      .replace(/\bcv\b/g, 'c v').replace(/\bmg\b/g, 'mahatma gandhi')
    const terms = query.split(/\s+/)
    const rows = index.flatMap((text, i) => terms.every(t => text.includes(t)) ? [sceneButton(i + 1, true)] : [])
    find('.tr-count').textContent = rows.length ? rows.length + (rows.length === 1 ? ' scene' : ' scenes') : 'No matching scenes. Try another name or number.'
    list.replaceChildren(...rows)
    list.scrollTop = 0
  }
  function toggleDrawer(open: boolean) {
    drawer.hidden = !open
    browse.setAttribute('aria-expanded', String(open))
    for (const el of container.children) if (el !== drawer) (el as HTMLElement).inert = open
    if (open) {
      pointers.clear()
      search.value = ''
      filter()
      search.focus()
    } else if (active) view.focus({preventScroll:true})
  }
  browse.onclick = () => toggleDrawer(true)
  find('.tr-heading button').onclick = () => toggleDrawer(false)
  drawer.onclick = e => { if (e.target === drawer) toggleDrawer(false) }
  search.oninput = filter
  search.onkeydown = e => { if (e.key === 'Enter') list.querySelector('button')?.click() }
  links.addEventListener('wheel', e => {
    if (links.scrollWidth <= links.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
    e.preventDefault()
    links.scrollLeft += e.deltaY
  }, {passive: false})
  find('.tr-exit').onclick = onExit
  function audioLabel() {
    sound.innerHTML = player.paused ? icon(Headphones) + ' Listen' : icon(Pause) + ' Pause'
  }
  player.onplay = player.onpause = player.onended = audioLabel
  sound.onclick = () => {
    if (!player.paused) return player.pause()
    const ticket = generation
    player.play().catch(() => {
      if (ticket === generation) sound.innerHTML = icon(Headphones) + ' Retry audio'
    })
  }
  function visit(n: number, goingBack = false) {
    if (!atlas[n - 1]) return
    if (!goingBack && current !== n) history.push(current)
    const item = atlas[n - 1], ticket = ++generation
    current = n
    player.pause()
    sound.hidden = !item.audio
    if (item.audio) {
      player.src = './tour/MediaAudio/' + pad(item.audio) + '.mp3'
      audioLabel()
    }
    pointers.clear()
    clearScene()
    reset()
    toggleDrawer(false)
    find('.tr-meta span').textContent = '360°  /  ' + pad(n)
    find('.tr-name').textContent = item.name
    const neighbors = item.links.map(no => sceneButton(no, false))
    if (history.length) {
      const back = document.createElement('button')
      back.className = 'tr-next tr-undo'
      back.innerHTML = icon(Undo2)
      back.title = 'Previous scene'
      back.setAttribute('aria-label', back.title)
      back.onclick = () => visit(history.pop()!, true)
      neighbors.unshift(back)
    }
    links.replaceChildren(...neighbors)
    links.scrollLeft = 0
    status.hidden = false
    status.textContent = 'Loading panorama…'
    view.style.opacity = '0'
    Promise.all(faces.map(face => decode(new Image(512, 512), folder(n) + face + '.jpg'))).then(images => {
      if (ticket !== generation) return
      images.forEach((img, i) => {
        const plane = photoPlane(img)
        if (i < 4) plane.rotation.y = -Math.PI * i / 2
        else plane.rotation.x = i === 4 ? Math.PI / 2 : -Math.PI / 2
        plane.translateZ(-256)
        scene.add(plane)
        if (availableHD[pad(n)]?.includes(faces[i])) {
          tiles.push({
            plane, preview:img, bounds:pyramid(plane.quaternion),
            url:'./tour/hd/' + pad(n) + '/' + faces[i] + '.jpg',
            sharp:false, failed:false,
          })
        }
      })
      dirty = true
      frame(0)
      if (!local) container.classList.add('tr-live')
      view.style.opacity = '1'
      status.hidden = true
    }).catch(() => {
      if (ticket !== generation) return
      status.innerHTML = `This panorama is unavailable. <a href="https://webstor.srmist.edu.in/web_assets/srmist-virtual-tour-vo/index.htm" target="_blank" rel="noopener noreferrer">Open the SRMIST tour ${icon(ArrowUpRight)}</a>`
    })
  }
  const [plus, center, minus] = find('.tr-tools').querySelectorAll('button')
  plus.onclick = () => zoomTo(zoom * 1.2)
  minus.onclick = () => zoomTo(zoom / 1.2)
  center.onclick = reset
  view.onpointerdown = e => {
    if (e.button !== 0) return
    view.focus({preventScroll:true})
    view.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, new THREE.Vector2(e.clientX, e.clientY))
    view.classList.add('tr-drag')
  }
  view.onpointermove = e => {
    const pt = pointers.get(e.pointerId)
    if (!pt) return
    const pos = new THREE.Vector2(e.clientX, e.clientY)
    if (pointers.size === 1) {
      const deg = camera.fov / Math.max(height, 1)
      yaw -= (pos.x - pt.x) * deg
      pitch = clamp(pitch + (pos.y - pt.y) * deg, -89, 89)
      dirty = true
    } else if (pointers.size === 2) {
      const other = [...pointers.values()].find(v => v !== pt)!
      zoomTo(zoom * pos.distanceTo(other) / Math.max(1, pt.distanceTo(other)))
    }
    pt.copy(pos)
  }
  view.onlostpointercapture = e => {
    pointers.delete(e.pointerId)
    if (!pointers.size) view.classList.remove('tr-drag')
  }
  view.onwheel = e => {
    e.preventDefault()
    zoomTo(zoom * Math.exp(-e.deltaY * 0.0014))
  }
  view.onkeydown = e => {
    switch (e.key) {
      case 'ArrowLeft': yaw -= 5 / zoom; break
      case 'ArrowRight': yaw += 5 / zoom; break
      case 'ArrowUp': pitch = Math.min(89, pitch + 5 / zoom); break
      case 'ArrowDown': pitch = Math.max(-89, pitch - 5 / zoom); break
      case '+': case '=': plus.click(); break
      case '-': minus.click(); break
      case 'Home': reset(); break
      default: return
    }
    dirty = true
    e.preventDefault()
  }
  function frame(_dt: number) {
    if (!active) return
    const w = renderer.domElement.clientWidth || container.clientWidth
    const h = renderer.domElement.clientHeight || container.clientHeight
    if (!w || !h) return
    if (width !== w || height !== h) {
      width = w
      height = h
      local?.setSize(w, h)
      camera.aspect = w / h
      dirty = true
    }
    if (!dirty) return
    camera.fov = clamp((camera.aspect < 1 ? 95 : 74) / zoom, 30, 112)
    camera.updateProjectionMatrix()
    camera.rotation.set(rad(pitch), -rad(yaw), 0, 'YXZ')
    refineView()
    if (scene.children.length) (local ?? renderer).render(scene, camera)
    dirty = false
  }
  function open(n: number, indoors = false) {
    history.length = 0
    active = true
    find('.tr-exit').lastChild!.textContent = indoors ? ' Back to room' : ' Back to ride'
    visit(atlas[n - 1] ? n : 79, true)
    if (!n) toggleDrawer(true)
  }
  function close() {
    active = false
    generation++
    player.pause()
    view.classList.remove('tr-drag')
    player.removeAttribute('src')
    player.load()
    pointers.clear()
    clearScene()
    list.replaceChildren()
    toggleDrawer(false)
  }
  return {open, close, frame}
}
