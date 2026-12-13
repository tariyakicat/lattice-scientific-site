import {createStudy,makeRenderer} from './scene.js'

// The three panels share one WebGL context. Only displayed studies remain
// on the GPU. The large viewer reuses the same scene and drawing surface.
export function createRenderer(onLost){
  const canvas=document.createElement('canvas')
  canvas.className='atlasSurface'
  canvas.setAttribute('aria-hidden','true')
  const gl=makeRenderer(canvas)
  gl.autoClear=false
  const loaded=new Map()
  let frame=0, mount, slots=[],rects=[],last=0, width=0,height=0,visible=false,detail=false
  let destroyed=false
  function release(){
    for(const study of loaded.values()) study.dispose()
    loaded.clear()
    gl.renderLists.dispose()
  }
  function lose(){
    if(destroyed)return
    destroyed=true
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
    const dt=Math.min(.06,Math.max(0,(now-last)*.001))
    if(last && dt < (detail?.014:.032) && !slots.some(s=>s.drag)){
      request(); return
    }
    last=now
    let moving=false,needsBuild=false
    try {
      const missing=slots.find(s=>!loaded.has(s.id))
      if(missing) loaded.set(missing.id,createStudy(missing.id))
      gl.setScissorTest(false)
      gl.clear(true,true,true)
      gl.setScissorTest(true)
      for(const [i,slot] of slots.entries()){
        const scene=loaded.get(slot.id)
        const r=rects[i]
        if(!scene){needsBuild=true;continue}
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
      if(moving||needsBuild)request()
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
    const ratio=Math.min(2,Math.sqrt((detail?2180000:1550000)/(w*h)),window.devicePixelRatio||1)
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
  function show(parent,list,large){
    if(destroyed)return
    observer.disconnect()
    canvas.style.visibility='hidden'
    for (const s of slots) s.el.classList.remove('hasModel')
    for(const [id,study] of loaded){
      if(!list.some(s=>s.id===id)){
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
