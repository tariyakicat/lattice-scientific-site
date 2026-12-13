import {createStudy,makeRenderer} from './scene.js'
import {unpackModel} from './transfer.js'
import {isScrolling,isTouchDevice} from '../touch-motion.js'

// Share a single WebGL context between the preview grid and detail viewer.
export function createRenderer(onLost){
  const canvas=document.createElement('canvas')
  canvas.className='atlasSurface'
  canvas.setAttribute('aria-hidden','true')
  const gl=makeRenderer(canvas)
  gl.autoClear=false
  const loaded=new Map()
  const touch=isTouchDevice()
  let warmTimer
  let frame=0, mount, slots=[],rects=[],last=0, width=0,height=0,visible=false,detail=false
  let destroyed=false, worker, building=null, fallback=false, timeout, idle, resume
  // Build one at a time. Always choose the current view when a job finishes.
  // Ignore stale results after a fast Next/Previous sequence.
  function stopWorker(){
    clearTimeout(timeout)
    clearTimeout(idle)
    clearTimeout(warmTimer)
    worker?.terminate()
    worker=null
    building=null
  }
  function useFallback(){
    stopWorker()
    fallback=true
    request()
  }
  // On phones, use a short idle period in the viewer to prepare just the
  // next model. A new selection or a return to the grid cancels this work.
  const wanted=id=>slots.some(s=>s.id===id)||(detail&&slots[0]?.nextId===id)
  function warmNext(){
    if(!touch||!detail||fallback||destroyed||!visible||document.hidden)return
    const current=slots[0]
    if(!current?.nextId||loaded.has(current.nextId))return
    if(building||current.drag||!loaded.has(current.id)){
      warmTimer=setTimeout(warmNext,400)
      return
    }
    prepare(current.nextId)
  }
  function prepare(id){
    if(fallback){
      loaded.set(id,createStudy(id))
      return
    }
    try{
      if(!worker){
        worker=new Worker(new URL('./build-worker.js', import.meta.url),{type:'module'})
        worker.onerror=worker.onmessageerror=useFallback
        worker.onmessage=async({data})=>{
          if(destroyed||building!==data.id)return
          clearTimeout(timeout)
          if(data.error){useFallback();return}
          if(wanted(data.id)){
            let scene
            try{
              scene=createStudy(data.id,unpackModel(data.packet))
              if(touch)await scene.prepare(gl)
            }catch{
              scene?.dispose()
              useFallback()
              return
            }
            if(!destroyed&&wanted(data.id))loaded.set(data.id,scene)
            else scene.dispose()
          }
          if(destroyed)return
          building=null
          idle=setTimeout(stopWorker,20000)
          request()
        }
      }
      clearTimeout(idle)
      building=id
      timeout=setTimeout(useFallback,10000)
      worker.postMessage(id)
    }catch{useFallback()}
  }
  function release(){
    for(const study of loaded.values()) study.dispose()
    loaded.clear()
    gl.renderLists.dispose()
  }
  function lose(){
    if(destroyed)return
    destroyed=true
    clearTimeout(resume)
    stopWorker()
    observer.disconnect()
    document.removeEventListener('visibilitychange',request)
    canvas.removeEventListener('webglcontextlost',lose)
    cancelAnimationFrame(frame)
    canvas.remove()
    release()
    gl.dispose()
    onLost()
  }
  canvas.addEventListener('webglcontextlost',lose,{once:true})
  function draw(now){
    frame=0
    if(!visible || destroyed || !mount || document.hidden || !width || !height) return
    if(!detail && isScrolling()){
      // Leave the last presented frame in place until scrolling settles.
      last=0
      clearTimeout(resume)
      resume=setTimeout(request,160)
      return
    }
    const dt=Math.min(.06,Math.max(0,(now-last)*.001))
    const dragging=slots.some(s=>s.drag)
    if(last && dt < (detail||dragging ? .014 : .032)){
      request(); return
    }
    last=now
    let moving=false
    try {
      if(!building){
        const missing=slots.find(s=>!loaded.has(s.id))
        if(missing)prepare(missing.id)
      }
      gl.setScissorTest(false)
      gl.clear(true,true,true)
      gl.setScissorTest(true)
      for(const [i,slot] of slots.entries()){
        const scene=loaded.get(slot.id)
        const r=rects[i]
        if(!scene)continue
        if(!r||r.w<1||r.h<1)continue
        if(slot.playing&&!slot.drag){
          slot.time+=dt
          moving=true
        }
        const t=slot.time
        const wide=['B01','C02','C03','C04'].includes(slot.id)
        const turn=Math.sin(t*.54)*(wide?.31:.42)
        const tip=Math.sin(t*.72)*(wide?.11:.078)
        const fill=detail?.855:wide?.902:.796
        gl.setViewport(r.x,r.y,r.w,r.h)
        gl.setScissor(r.x,r.y,r.w,r.h)
        scene.render(gl,r.w/r.h,{pitch:slot.pitch+tip,yaw:slot.yaw+turn,zoom:slot.zoom,fill})
        slot.el.classList.add('hasModel')
      }
      if(moving || (!building && slots.some(s=>!loaded.has(s.id))))request()
    }catch(error){
      console.warn('Using 3D study renders.',error)
      lose()
    }
  }
  function request(){
    if(!destroyed&&visible&&!frame&&mount&&!document.hidden)frame=requestAnimationFrame(draw)
  }
  function measure(){
    if(!mount||destroyed)return
    const w=mount.clientWidth,h=mount.clientHeight
    if(!w||!h)return
    const budget=touch?(detail?780000:640000):(detail?2180000:1550000)
    const ratio=Math.min(touch&&!detail?1.5:2,Math.sqrt(budget/(w*h)),window.devicePixelRatio||1)
    const newWidth=Math.round(w*ratio),newHeight=Math.round(h*ratio)
    if(newWidth!==width||newHeight!==height){
      width=newWidth;height=newHeight
      gl.setSize(width,height,false)
    }
    const box=canvas.getBoundingClientRect()
    if(!box.width||!box.height)return
    const sx=width/box.width,sy=height/box.height
    rects=slots.map(slot=>{
      const b=slot.el.getBoundingClientRect()
      return {x:Math.round((b.left-box.left)*sx),y:Math.round((box.bottom-b.bottom)*sy),
        w:Math.round(b.width*sx),h:Math.round(b.height*sy)}
    })
    last=0
    request()
  }
  const observer=new ResizeObserver(measure)
  let previewIds=[]
  function show(parent,list,large){
    if(destroyed)return
    observer.disconnect()
    canvas.style.visibility='hidden'
    for (const s of slots) s.el.classList.remove('hasModel')
    // Keep the three previews while inspecting one model. Returning to the
    // grid reuses those buffers without rebuilding or uploading them.
    clearTimeout(warmTimer)
    if(!large)previewIds=list.map(s=>s.id)
    else if(touch)warmTimer=setTimeout(warmNext,600)
    for(const [id,study] of loaded){
      if(!previewIds.includes(id)&&!list.some(s=>s.id===id)){
        study.dispose()
        loaded.delete(id)
      }
    }
    mount=parent; slots=list; detail=large
    if(!mount){canvas.remove();return}
    if(canvas.parentNode!==mount)mount.append(canvas)
    gl.setScissorTest(false)
    gl.clear(true,true,true)
    observer.observe(mount)
    slots.forEach(s=>observer.observe(s.el))
    measure()
    canvas.style.visibility=''
  }
  document.addEventListener('visibilitychange',request)
  return {
    show,request,
    visible(on){visible=on;if(on)measure()},
  }
}
