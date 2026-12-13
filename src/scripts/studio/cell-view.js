import * as T from 'three'
import {cell} from './cell.js'

// One lazily constructed scene, shared by the section and its full-screen view.
export function createCellView(canvas, controls, fallback) {
  const context = canvas.getContext('webgl2',{alpha:true,antialias:true})
  if (!context) return null
  const renderer = new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(31, 1, .1, 40)
  const {group,update} = cell()
  scene.add(group)
  group.position.x = .045
  camera.position.z = 6.05
  const [slice,play,reset] = controls.querySelectorAll('button')
  const still = () => document.documentElement.classList.contains('still')
  let selected = false, onscreen = false, lost = false
  let frame, prev = 0, time = 0, playing = !still(), pointer
  let cut = 1, desired = 1, pitch = 0, yaw = 0, zoom = 1
  function draw(now) {
    frame = 0
    if(!selected || !onscreen || lost || document.hidden) return
    const dt = Math.min(.065, (now-prev)/1000)
    prev = now
    if(playing && !pointer) time += dt
    cut += Math.sign(desired-cut)*Math.min(Math.abs(desired-cut),dt*1.25)
    group.rotation.set(pitch+.085*Math.sin(time*.64),yaw+.24*Math.sin(time*.44),.04*Math.sin(time*.5),'YXZ')
    update(time,cut)
    renderer.render(scene,camera)
    if((playing && !pointer) || cut !== desired) invalidate()
  }
  function invalidate() {
    if(!frame && selected && onscreen && !document.hidden && !lost) frame = requestAnimationFrame(draw)
  }
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h || lost) return
    const dpr = Math.min(devicePixelRatio,2,Math.sqrt(2200000/(w*h)))
    if (renderer.getPixelRatio() !== dpr) renderer.setPixelRatio(dpr)
    if (canvas.width !== Math.floor(w*dpr) || canvas.height !== Math.floor(h*dpr)) renderer.setSize(w,h,false)
    camera.aspect = w/h
    camera.zoom = zoom * Math.min(1.1,camera.aspect * 1.02)
    camera.updateProjectionMatrix()
    invalidate()
  }
  function animate(run) {
    playing = run
    play.title = run ? 'Pause cell' : 'Animate cell'
    play.setAttribute('aria-label',play.title)
    play.innerHTML = window.IC[run?'Pause':'Play']
    invalidate()
  }
  function section(open) {
    desired = Number(open)
    if(still()) cut = desired
    slice.innerHTML = window.IC.Layers + (open?'Close cell':'Open cell')
    invalidate()
  }
  section(true)
  animate(playing)
  slice.onclick = () => section(!desired)
  play.onclick = () => animate(!playing)
  reset.onclick = () => {
    pitch = yaw = time = 0
    section(true)
    invalidate()
  }
  canvas.onpointerdown = e => {
    if(!e.isPrimary || e.button!==0) return
    canvas.setPointerCapture(e.pointerId)
    pointer = {x:e.clientX, y:e.clientY, pitch, yaw}
  }
  canvas.onpointermove = e => {
    if (!pointer || !canvas.hasPointerCapture(e.pointerId)) return
    const scale = 4 / Math.min(canvas.clientHeight,canvas.clientWidth)
    pitch = pointer.pitch + (e.clientY-pointer.y)*scale
    yaw = pointer.yaw + (e.clientX-pointer.x)*scale
    invalidate()
  }
  canvas.onlostpointercapture = () => { pointer = null; invalidate() }
  canvas.onkeydown = e => {
    if (e.key === ' ') animate(!playing)
    else if (e.key === 'ArrowLeft') yaw -= .18
    else if (e.key === 'ArrowRight') yaw += .18
    else if (e.key === 'ArrowUp') pitch -= .18
    else if (e.key === 'ArrowDown') pitch += .18
    else if (e.key === 'Home') reset.click()
    else return
    e.preventDefault()
    invalidate()
  }
  new ResizeObserver(resize).observe(canvas)
  new IntersectionObserver(([entry]) => {
    onscreen = entry.isIntersecting
    invalidate()
  }).observe(canvas)
  document.addEventListener('visibilitychange', invalidate)
  document.addEventListener('motionmode', () => animate(!still()))
  canvas.addEventListener('webglcontextlost', () => {
    lost = true
    fallback()
  })
  return {
    get available(){return !lost},
    visible(on) { selected = on; if (on) resize() },
    zoom(value) { zoom = value; resize() }
  }
}
