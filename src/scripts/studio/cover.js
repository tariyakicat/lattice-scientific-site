import * as T from 'three'

import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {tube, sheets, sparks} from './nanomaterials'
import {neuron} from './neuron'
import {gold} from './gold'
import {helix} from './helix'
import {blood} from './blood'
import {flat} from './portable'
import {isTouchDevice,isScrolling} from './touch-motion.js'

const touch=isTouchDevice()

const $=s=>document.querySelector(s), cover=$('#cover'), scope=$('#scope')
const canvas=$('#orbit'),copy=$('#backup'),title=$('#plateTitle')
const tabs=[...document.querySelectorAll('[data-frame]')],run=$('#run'),zoom=$('#closer'),home=$('#homePose')
const still=()=>document.documentElement.classList.contains('still')
const TAU=Math.PI*2,{sin,min,max,abs}=Math,pad=n=>String(n).padStart(2,'0')
const spec=[
 [tube,.94,-.921,.36,1.045,'42,145,164','252,75,17'],
 [neuron,.07,0,.17,1.16,'39,139,137','251,75,14'],
 [gold,.11,-.1,.33,.885,'44,97,125','246,140,24'],
 [helix,.22,-.72,.43,1.045,'81,72,174','47,127,252'],
 [sheets,.44,-.154,.29,.79,'32,128,174','252,84,13'],
 [blood,.05,.09,.18,1,'166,34,24','236,33,16']
]
const light=(color,strength,x,y,z)=>{const l=new T.DirectionalLight(color,strength);l.position.set(x,y,z);scene.add(l)}
const scene=new T.Scene(),camera=new T.PerspectiveCamera(31,1,.05,80)
camera.position.set(0,0,6.4)
camera.updateMatrixWorld()
scene.add(new T.HemisphereLight(0xd3edff,0x392715,1.2))
light(0xfffbec,2.15,-4,5,4)
light(0x95e6ff,3.9,2,3,-4)
light(0xff8938,1.8,-4,-2,-1)
const dust=sparks(1660,0)
scene.add(dust.group)
const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:false})
let renderer,soft
if(gl){
 renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true,powerPreference:'high-performance'})
 renderer.setClearColor(0x000000,0)
 const room=new RoomEnvironment(), pm=new T.PMREMGenerator(renderer)
 const map=pm.fromScene(room,.04)
 scene.environment=map.texture;room.dispose();pm.dispose()
}else soft=flat(canvas)
const models=[],oYaw=new T.Quaternion(),oPitch=new T.Quaternion(),base=new T.Euler(0,0,0,'ZXY'),hand=new T.Quaternion()
const turn=new T.Vector3(0,1,0),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1)
let active=-1,model=null,time=0,elapsed=0,transition=1,last=0,playing=!still(),on=true,dirty=true,heroW=0,heroH=0
let down=null,vx=0,vy=0,px=0,py=0,focus=0,focused=false,manual=0
const duration=8.5
function get(i){
 if(!models[i]){
   const item=spec[i][0]()
   item.group.visible=false
   scene.add(item.group);models[i]=item
 }
 return models[i]
}
function angle(x,y){
 const size=Math.hypot(x,y)
 if(size<.00001)return
 turn.set(y/size,x/size,0)
 hand.premultiply(oPitch.setFromAxisAngle(turn,size)).normalize()
}
function pose(i,t,thumb=false){
 const [_,a,b,speed,z]=spec[i],obj=get(i)
 const fly=thumb?0:Math.pow(1-transition,3)
 const motion=sin(.77*t),lean=sin(t*.51)
 let spin=t*speed
 let pitch=a+.13*motion,roll=b+.075*lean
 if(i===0){
  pitch=a+.31*sin(.754*t)+.075*sin(1.49*t);roll=b+.136*sin(.73*t+.1)
  spin=t*.405
 }
 if(i===1)spin=.67*sin(.63*t)
 if(i===3)roll=b+.15*lean
 if(i===4)pitch=a+.24*sin(.76*t)
 if(i===5)spin=.84*sin(.43*t)
 const group=obj.group
 group.quaternion.setFromEuler(base.set(pitch,spin-.72*fly,roll))
 if(!thumb){
   group.quaternion.premultiply(hand)
   group.quaternion.premultiply(oYaw.setFromAxisAngle(Y,px*.105))
   group.quaternion.premultiply(oPitch.setFromAxisAngle(Z,-py*.045))
 }
 const loose=i===0?.022:0
 group.position.set(.026*lean+.035*px-.11*fly+loose,.034*motion+.014*py-loose,0)
 let scale=z*(1-.27*fly)*(1+.035*sin(t*.95))
 if(thumb)scale*=i===0?1.22:1.13
 else {
   const shape=Math.min(1,heroW/heroH*1.12)
   scale*=shape*(1+focus*.46)
   if(cover.clientWidth<=720&&i!==1)scale*=.92
   if(cover.clientWidth>720&&i!==1){
     const aspect=cover.clientWidth/canvas.clientHeight
     scale*=Math.min(1,Math.max(.70,aspect/1.59))
   }
 }
 group.scale.setScalar(scale)
 obj.update(t)
}
function paint(i,t){
 dust.update(t)
 dust.group.rotation.set(t*.008+py*.013,px*.03+.064*sin(.29*t),.013*t)
 if(renderer)renderer.render(scene,camera)
 else soft.render(i,models[i].group,camera,t)
}
function size(w,h){
 if(renderer)renderer.setSize(w,h,false)
 else{canvas.width=w;canvas.height=h}
 camera.aspect=w/h;camera.updateProjectionMatrix()
}
function resize(){
 const w=canvas.clientWidth,h=canvas.clientHeight
 const ratio=min(touch?1.6:1.85,window.devicePixelRatio||1,Math.sqrt((renderer?1790000:780000)/(w*h)))
 heroW=Math.round(w*ratio);heroH=Math.round(h*ratio)
 if(!heroW||!heroH)return
 size(heroW,heroH)
 dirty=true
}
function thumb(i){
 const img=tabs[i].querySelector('canvas')
 const obj=get(i)
 if(model)model.group.visible=false
 obj.group.visible=true
 // On touch screens, render the small crop without reallocating the live canvas.
 const crop=touch&&renderer&&canvas.width>=img.width&&canvas.height>=img.height
 if(crop){
   renderer.setViewport(0,0,img.width,img.height)
   camera.aspect=img.width/img.height;camera.updateProjectionMatrix()
 }else size(img.width,img.height)
 const g=img.getContext('2d')
 const grad=g.createRadialGradient(96,65,0,96,70,106)
 grad.addColorStop(0,'rgba('+spec[i][5]+',.36)');grad.addColorStop(1,'#050708')
 g.fillStyle=grad;g.fillRect(0,0,img.width,img.height)
 pose(i,0,true)
 paint(i,0)
 g.drawImage(canvas,0,canvas.height-img.height,img.width,img.height,0,0,img.width,img.height)
 if(crop){
   renderer.setViewport(0,0,heroW,heroH)
   camera.aspect=heroW/heroH;camera.updateProjectionMatrix()
 }else if(model)size(heroW,heroH)
 obj.group.visible=false
 if(model)model.group.visible=true
}
function draw(){
 pose(active,time);paint(active,time);dirty=false
}
function reset(){
 hand.identity();time=0;vx=vy=0;manual=0;px=py=0
 focused=false;focus=0;elapsed=0;dirty=true
 sync()
}
function sync(){
 let label=playing?'Pause 3D studies':'Play 3D studies'
 run.title=label;run.setAttribute('aria-label',label)
 run.querySelector('span').innerHTML=window.IC[playing?'Pause':'Play']
 zoom.innerHTML=window.IC[focused?'Minus':'Plus']
 zoom.title=focused?'Zoom out':'Zoom in';zoom.setAttribute('aria-label',zoom.title);zoom.setAttribute('aria-pressed',focused)
 $('#elapsed').style.strokeDashoffset=1-elapsed/duration
}
function show(i){
 i=(i+spec.length)%spec.length
 if(i===active){reset();draw();return}
 const animate=active>=0&&!still()
 if(animate){
  copy.height=canvas.height;copy.width=canvas.width
  draw();copy.getContext('2d').drawImage(canvas,0,0)
  copy.hidden=false
  copy.getAnimations().forEach(a=>a.cancel())
  const fx=copy.animate([{opacity:1,transform:'translate(-50%,-50%) scale(1)'},{opacity:0,transform:'translate(-45%,-51%) scale(1.32)'}],{duration:665,easing:'cubic-bezier(.4,0,.22,1)',fill:'forwards'})
  fx.onfinish=()=>{copy.hidden=true;fx.cancel()}
 }
 if(model)model.group.visible=false
 active=i;model=get(i);model.group.visible=true
 transition=animate?0:1;reset()
 cover.style.setProperty('--rgb',spec[i][5])
 cover.style.setProperty('--accent',spec[i][6])
 tabs.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
 $('#plateNum').textContent='3D study '+pad(i+1)+' / '+pad(tabs.length)
 title.textContent=tabs[i].title
 canvas.setAttribute('aria-label',title.textContent+' · 3D study. Drag or use the arrow keys to turn. Space pauses the sequence.')
 if(animate){
  canvas.getAnimations().forEach(a=>a.cancel());title.getAnimations().forEach(a=>a.cancel())
  title.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:510,easing:'ease-out'})
  canvas.animate([{opacity:.05},{opacity:1}],{duration:540})
 }
 draw()
}
function hold(){
 playing=!playing;vx=vy=0;manual=0;sync()
}
const progress=$('#elapsed')
function tick(now){
 requestAnimationFrame(tick)
 if(!on||document.hidden||(!down&&isScrolling())||document.querySelector('dialog[open]')||(!dirty&&transition===1&&(!playing||down)&&abs(focus-Number(focused))<.001)){last=now;return}
 const dt=min(.16,(now-last)*.001)
 const idleAnimation=touch&&!manual&&transition===1&&!dirty&&abs(focus-Number(focused))<.001
 if(!down&&dt<(idleAnimation ? .031 : renderer ? .012 : .029))return
 last=now
 if(transition<1){transition=min(1,transition+dt*1.1);dirty=true}
 if(abs(focus-Number(focused))>.001){
   focus=still()?Number(focused):T.MathUtils.lerp(focus,Number(focused),1-Math.exp(-dt*9))
   dirty=true
 }
 if(!down&&playing){
   manual=max(0,manual-dt)
   if(manual>0){
      angle(vx*dt,vy*dt);vx*=Math.exp(-dt*5);vy*=Math.exp(-dt*5)
   }else{
      time+=dt
      if(!focused)elapsed+=dt
   }
   if(elapsed>=duration){show(active+1);return}
   progress.style.strokeDashoffset=1-elapsed/duration
   dirty=true
 }
 if(dirty)draw()
}
const strip=$('.strip')
let scrubbing=null,scrolled=false,debounce=0
strip.addEventListener('pointerdown',e=>{
 if(e.button!==0||scrubbing||!e.isPrimary)return
 scrolled=false;scrubbing={id:e.pointerId,x:e.clientX,y:e.clientY}
})
strip.addEventListener('pointermove',e=>{
 if(e.pointerId!==scrubbing?.id)return
 if(!scrolled){
   const x=abs(e.clientX-scrubbing.x),y=abs(e.clientY-scrubbing.y)
   if(e.pointerType==='touch'&&y>7&&y>=x){scrubbing=null;return}
   if(x<=7)return
   scrolled=true;strip.classList.add('scrub');strip.setPointerCapture(e.pointerId)
 }
 if(scrolled){
   const b=strip.getBoundingClientRect()
   const i=T.MathUtils.clamp(Math.floor((e.clientX-b.x)/b.width*tabs.length),0,tabs.length-1)
   if(i!==active)show(i)
 }
})
const stopStrip=e=>{
 if(e.type==='lostpointercapture'&&e.target!==strip)return
 if(e.pointerId===scrubbing?.id){scrubbing=null;strip.classList.remove('scrub')}
}
strip.onpointerup=strip.onpointercancel=strip.onlostpointercapture=stopStrip
strip.onpointerleave=e=>{if(!scrolled)stopStrip(e)}
strip.addEventListener('wheel',e=>{
 if(e.ctrlKey||abs(e.deltaX)<abs(e.deltaY)||abs(e.deltaX)<1)return
 e.preventDefault()
 const tm=e.timeStamp
 if(tm-debounce>340)show(active+Math.sign(e.deltaX))
 debounce=tm
},{passive:false})
tabs.forEach((el,i)=>{
 el.onclick=e=>{if(!scrolled||!e.detail)show(i)}
 el.onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();show(active+(e.key==='ArrowLeft'?-1:1));tabs[active].focus({preventScroll:true})}}
})
run.onclick=hold
zoom.onclick=()=>{focused=!focused;elapsed=0;manual=0;sync()}
home.onclick=()=>{reset();draw()}
canvas.onkeydown=e=>{
 if(e.key===' '){e.preventDefault();hold();return}
 const step={ArrowLeft:[-.23,0],ArrowRight:[.23,0],ArrowDown:[0,.23],ArrowUp:[0,-.23]}[e.key]
 if(step){e.preventDefault();angle(...step);vx=vy=0;manual=1;elapsed=0;dirty=true;sync()}
 if(e.key==='Home')home.click()
 if(e.key==='+'||e.key==='-'){if(focused===(e.key==='-'))zoom.click()}
}
let pendingTouch=null
function beginDrag(point){
 down=point
 canvas.setPointerCapture(point.id)
 scope.classList.add('grabbed')
 vx=vy=elapsed=0;sync()
}
canvas.addEventListener('pointerdown',e=>{
 if(down||pendingTouch||!e.isPrimary||e.button!==0)return
 const point={id:e.pointerId,x:e.clientX,y:e.clientY,t:e.timeStamp}
 if(e.pointerType==='touch')pendingTouch=point
 else beginDrag(point)
})
canvas.addEventListener('pointermove',e=>{
 if(pendingTouch?.id===e.pointerId){
   const point=pendingTouch,x=abs(e.clientX-point.x),y=abs(e.clientY-point.y)
   if(max(x,y)<8)return
   pendingTouch=null
   if(x<=y)return
   beginDrag(point)
 }
 if(!down){
   if(playing&&e.pointerType==='mouse'&&!still()){
     const {left,top,width,height}=canvas.getBoundingClientRect()
     px=(e.clientX-left)/width-.5;py=(e.clientY-top)/height-.5
   }
   return
 }
 if(e.pointerId!==down.id)return
 const sens=TAU/min(710,canvas.clientWidth*.91,canvas.clientHeight*.94)
 const dx=(e.clientX-down.x)*sens,dy=(e.clientY-down.y)*sens
 const secs=max(.012,(e.timeStamp-down.t)*.001)
 angle(dx,dy)
 vx=T.MathUtils.clamp(dx/secs,-3,3);vy=T.MathUtils.clamp(dy/secs,-3,3)
 down.x=e.clientX;down.y=e.clientY;down.t=e.timeStamp;dirty=true
})
function end(e){
 if(pendingTouch?.id===e.pointerId)pendingTouch=null
 if(down?.id!==e.pointerId)return
 const released=e.type==='pointerup'
 if(!released||e.timeStamp-down.t>100)vx=vy=0
 down=null;manual=released?1.15:0;scope.classList.remove('grabbed')
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=end
new IntersectionObserver(([e])=>{
 on=e.isIntersecting&&e.intersectionRatio>=.17;dirty=true;last=performance.now()
 if(on)scheduleThumb()
},{threshold:[0,.17]}).observe(scope)
document.addEventListener('motionmode',()=>{playing=!still();sync()})
new ResizeObserver(resize).observe(canvas)
canvas.addEventListener('webglcontextrestored',()=>{dirty=true})
// Generate the scene switcher directly from geometry, rather than stand-in artwork.
// Show the first frame before building the remaining five scenes on mobile.
let nextThumb=1,thumbPending=false
function scheduleThumb(){
 if(!touch||thumbPending||nextThumb>=tabs.length||!on||document.hidden)return
 thumbPending=true
 requestAnimationFrame(()=>{
   if(window.requestIdleCallback)window.requestIdleCallback(buildThumb,{timeout:500})
   else buildThumb()
 })
}
function buildThumb(){
 thumbPending=false
 if(!on||document.hidden)return
 if(isScrolling()||down||pendingTouch||scrubbing||transition<1||document.querySelector('dialog[open]')){
   setTimeout(scheduleThumb,150);return
 }
 thumb(nextThumb++)
 draw()
 scheduleThumb()
}
if(touch){
 thumb(0)
 document.addEventListener('visibilitychange',scheduleThumb)
}else tabs.forEach((_,i)=>thumb(i))
resize();show(0)
requestAnimationFrame(tick)
scheduleThumb()
