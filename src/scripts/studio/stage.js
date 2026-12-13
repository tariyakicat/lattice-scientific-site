import './cover.js'
import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {diatom} from './diatom'
import {photon} from './photon'
import {crystal} from './crystal'
import {chromatin} from './chromatin'
import {sparks} from './nanomaterials'
import {isTouchDevice,isScrolling} from './touch-motion.js'
const touch=isTouchDevice()
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>Array.from(r.querySelectorAll(s))
const all=window.SCI_WORKS,by=id=>all.find(w=>w.id===id),ic=k=>window.IC[k]
const {sin,min,max,round,abs,PI}=Math,clamp=T.MathUtils.clamp
const still=()=>document.documentElement.classList.contains('still')||matchMedia('(prefers-reduced-motion: reduce)').matches
const pad=x=>String(x).padStart(2,'0')
const box=$('#work'),wall=$('#printGrid'),more=$('#printsMore'),floor=$('.showFloor'),panel=$('.exhibition'),mat=$('#sculptures'),canvas=$('#objects'),dialog=$('#studyDialog')
const stageTitle=$('#exTitle'),prev=$('#exPrev'),next=$('#exNext'),play=$('#exPlay')
const tabs=$$('[data-collection]')
const series={
 highlights:['janus-nanoparticles','phototherapy-and-pyroptosis','composite-fibre-interface','acoustic-metasurface','tumour-immune-signalling','wound-iron-homeostasis','magnetic-hydrogel-repair','regenerative-skin-system','gingival-hydrogel','nanozyme-signalling','bioinspired-dressing','biomaterials-mechanism','hydrogel-bone-interface','algal-recovery','field-responsive-dressing','bone-repair-microspheres'],
 diagrams:['tumour-immune-signalling','wound-iron-homeostasis','janus-nanoparticles','phototherapy-and-pyroptosis','bioinspired-dressing','biomaterials-mechanism','regenerative-skin-system','algal-recovery','nanozyme-signalling','skin-sensory-pathway','hydrogel-bone-interface','bladder-tumour-site'],
 materials:['composite-fibre-interface','acoustic-metasurface','bone-repair-microspheres','magnetic-hydrogel-repair','zinc-membrane','epoxy-foam-process','nanozyme-signalling','hydrogel-bone-interface','field-responsive-dressing','janus-nanoparticles','biomaterials-mechanism','bioinspired-dressing'],
 panels:['hydrogel-microstructure','nanoparticle-characterisation','algal-physiology','reactor-performance','alginate-bead-surfaces','community-expression-atlas','hydrogel-catalysis','wound-oxidative-response','extracellular-matrix-signals','water-treatment-cycles','fluorescence-and-algal-growth','ciprofloxacin-breakdown']
}
const papers={
 'janus-nanoparticles':['linear-gradient(90deg,#fffcfb,#c0e6ff)','0%'],
 'skin-sensory-pathway':['linear-gradient(#ddf4ff 2%,#fff 91%)','0%'],
 'acoustic-metasurface':['#a1c4fd','0%']
}
let selected,plates,limit
function grid(howMany){
 const start=limit||0
 limit=min(howMany,plates.length)
 const fragment=document.createDocumentFragment()
 const size=selected==='panels'?4:2
 for(let k=start;k<limit;k+=size){
  const row=document.createElement('div'),pair=plates.slice(k,k+size)
  row.className='printPair'+(size===4?' panelRow':'')
  const aspects=pair.map(w=>clamp(w.width/w.height,.55,1.91))
  const sum=aspects.reduce((a,b)=>a+b)
  row.style.setProperty('--cols',aspects.map(a=>a+'fr').join(' '))
  row.style.setProperty('--paperSize','min('+(size===4?83:86.4)/sum+'vw,'+(size===4?1540:1600)/sum+'px)')
  for(const work of pair){
    const [tint,pad]=papers[work.id]||['#fff','2.5%']
    const button=document.createElement('button'),pic=document.createElement('span'),im=new Image()
    button.className='print'
    button.setAttribute('aria-label','Enlarge '+work.title)
    pic.className='printMat';pic.style.setProperty('--ar',work.width/work.height)
    pic.style.setProperty('--paper',tint);pic.style.setProperty('--pad',pad)
    im.alt='';im.loading='lazy';im.decoding='async';im.width=work.width;im.height=work.height
    im.src=work.thumb;im.srcset=work.thumb+' 1x, '+work.full+' 2x'
    pic.append(im);button.append(pic)
    const label=document.createElement('span')
    label.className='printLabel'
    label.innerHTML='<span class="mono"></span><strong></strong>'+ic('ArrowUpRight')
    $('strong',label).textContent=work.title
    $('.mono',label).textContent=work.field
    button.append(label)
    button.onclick=()=>window.openWork(work.id,plates)
    row.append(button)
  }
  fragment.append(row)
 }
 wall.append(fragment)
 $('#printCount').textContent=pad(limit)+' / '+pad(plates.length)
 more.innerHTML=limit===plates.length?'Show less '+ic('ArrowUp'):'More artwork '+ic('ArrowDown')
 more.hidden=plates.length<=6
}
function collect(key){
 if(key===selected)return
 selected=key;limit=0;plates=series[key].map(by)
 tabs.forEach(b=>b.setAttribute('aria-pressed',b.dataset.collection===key))
 wall.replaceChildren();grid(selected==='panels'?8:6)
 if(!still())wall.animate([{opacity:.12,transform:'translateY(15px)'},{opacity:1,transform:'none'}],{duration:450,easing:'ease-out'})
}
more.onclick=()=>{
 if(limit===plates.length){
  wall.replaceChildren();limit=0;grid(selected==='panels'?8:6)
  box.scrollIntoView()
 }else{
   const before=wall.children.length;grid(limit+(plates.length-limit<=8?8:6))
   wall.children[before].scrollIntoView({block:'start'})
 }
}
tabs.forEach(b=>b.onclick=()=>collect(b.dataset.collection))

const studies=[
 [diatom,'Diatom shell','Microscopy','12,136,138','Separate the two patterned silica valves to see the golden chloroplasts between them.','Valve separation',.14,'Open shell','Close shell'],
 [chromatin,'Nucleosome','Molecular biology','109,49,146','Follow the DNA double helix around its protein core, then unwind the ends to see how the strands fit together.','DNA wrapping',1,'Unwrap DNA','Wrap DNA'],
 [crystal,'Porous crystal','Nanomaterials','27,102,176','Explore a metal–organic framework. Bring guest molecules into the open spaces between its metal nodes.','Pore filling',.62,'Fill pores','Empty pores'],
 [photon,'Photonic chip','Photonics','32,92,166','Trace the coloured pulses through the waveguides and ring resonators. Lift the cover to inspect the circuit beneath.','Layer separation',.54,'Separate layers','Stack layers']
]
const n=studies.length,wrap=i=>(i+n)%n
const fx=$('#split'),dial=$('#amount'),info=$('.currentStudy'),nameTag=$('#paramName'),percent=$('#percentage')
const marks=studies.map(([_,name,short,tint],i)=>{
 const b=document.createElement('button')
 b.title=name;b.setAttribute('aria-label','View '+name)
 b.style.setProperty('--glint',tint)
 b.innerHTML='<canvas width="168" height="146" aria-hidden="true"></canvas><span><em>'+pad(i+1)+'</em>'+short+'</span>'
 b.onclick=()=>moveTo(i)
 $('.indicators').append(b);return b
})
let index=0,visible=false,failed=false,paused=still(),elapsed=0,dirty=true,t=0,hold=0
const axis=new T.Vector3(),delta=new T.Quaternion(),hand=studies.map(()=>new T.Quaternion())
let gl,cam,world,dust,raf=0,dt=0,down=null,lastWheel=-Infinity,swipe=0,activeEnough=false
let last=0,sx=0,sy=0,rw=0,rh=0,debounce=false,hover=false,delayAfterEdit=0
const shots=[],delay=13
const values=studies.map(s=>s[6])
let u=values[0],target=u,mag=1,zoom=1,moving=false,manual=false
const zoomIn=$('#enlarge'),zoomOut=$('#reduce')
function updateDial(){
 const percentValue=round(u*100)
 const against=index===1
 const change=(moving?target:u)
 const opposite=against?change<=.52:change>=.86
 const labelValue=percentValue+'%'
 if(percent.textContent!==labelValue){
   dial.value=percentValue
   dial.style.setProperty('--fill',labelValue)
   dial.setAttribute('aria-valuetext',labelValue)
   percent.textContent=labelValue
 }
 const label=studies[index][opposite?8:7]
 if(fx.title!==label){
  fx.title=label;fx.innerHTML=ic(opposite?'RotateCcw':index===1?'Orbit':index===2?'Boxes':'Layers')+label
 }
}
function inspect(){
 delayAfterEdit=15;elapsed=0;manual=true;sync()
}
function setZoom(z){
 zoom=clamp(z,1,2.15)
 if(still())mag=zoom
 dirty=true
 zoomIn.disabled=zoom>=2.15;zoomOut.disabled=zoom<=1
 zoomIn.title=zoom>=2.15?'Maximum zoom':'Zoom in'
}
zoomIn.onclick=()=>{setZoom(zoom+.38);inspect()}
zoomOut.onclick=()=>{setZoom(zoom-.38);inspect()}
canvas.ondblclick=()=>{setZoom(zoom>1?1:1.76);inspect()}
fx.onclick=()=>{
 inspect()
 target=(index===1?(moving?target:u)>.52:(moving?target:u)>=.86)?0:1
 values[index]=target
 moving=!still()
 if(!moving)u=target
 updateDial();dirty=true;wake()
}
dial.oninput=()=>{
 moving=false;u=target=values[index]=Number(dial.value)/100
 updateDial();inspect();dirty=true;wake()
}
function refresh(){
 const [,name,,color,desc,key]=studies[index]
 stageTitle.textContent=name;stageTitle.append(Object.assign(document.createElement('span'),{textContent:'.'}))
 canvas.setAttribute('aria-label',name+' in 3D. Drag to rotate. Double-click to zoom. Arrow keys change views.')
 $('#exSeries').textContent=' / '+pad(index+1)+' of '+pad(n)
 panel.style.setProperty('--light',color)
 $('#modelDesc').textContent=desc;nameTag.textContent=key
 marks.forEach((m,i)=>m.setAttribute('aria-pressed',i===index))
 updateDial();sync()
}
function sync(){
 const label=(paused?'Play ':'Pause ')+(dialog.open?'animation':'model carousel')
 if(play.title!==label){
   play.innerHTML=ic(paused?'Play':'Pause');play.title=label;play.setAttribute('aria-label',label)
 }
 marks[index].style.setProperty('--tick',paused||dialog.open?1:max(.04,elapsed/delay))
}
function moveTo(i){
 if(failed)return
 if(index===wrap(i)){reset();return}
 const dir=i>index?1:-1
 index=wrap(i)
 manual=values[index]!==studies[index][6]
 t=sx=sy=elapsed=hold=delayAfterEdit=0;moving=false
 mag=1;setZoom(1);u=target=values[index]
 dirty=true;refresh();resize()
 if(!still()){
   const opts={duration:625,easing:'cubic-bezier(.17,.67,.2,1)'}
   for(const el of [canvas,info]){
      el.getAnimations().forEach(a=>a.cancel())
      el.animate([{opacity:0,transform:el===info?'translateY(12px)':'translateX('+(dir*28)+'px) scale(.94)'},{opacity:1,transform:'none'}],opts)
   }
 }
 wake()
}
function reset(){
 hand[index].identity()
 t=elapsed=sx=sy=0;hold=.72;dirty=true;manual=false;delayAfterEdit=0;moving=false
 u=target=values[index]=studies[index][6]
 setZoom(1);updateDial();sync();wake()
}
function toggle(){paused=!paused;elapsed=sx=sy=delayAfterEdit=0;sync();wake()}
prev.onclick=()=>moveTo(index-1)
next.onclick=()=>moveTo(index+1)
play.onclick=toggle;$('#poseReset').onclick=reset
$('#inspect3d').onclick=()=>{
 if(dialog.open)return
 floor.style.minHeight=floor.offsetHeight+'px'
 $('#studyMount').append(panel);dialog.showModal();hover=false;refresh();resize();wake()
}
$('#exClose').onclick=()=>dialog.close()
dialog.onclose=()=>{
 floor.append(panel);floor.style.minHeight=''
 elapsed=0;hover=false;refresh();resize();wake()
 $('#inspect3d').focus({preventScroll:true})
}

let near=false,retryInit=0,resumeThumb=null
function init(){
 if(gl||failed)return
 if(!dialog.open&&isScrolling()){
   if(!retryInit)retryInit=setTimeout(()=>{
     retryInit=0
     if(visible||dialog.open)wake()
     else if(near)init()
   },150)
   return
 }
 const ctx=canvas.getContext('webgl2',{antialias:true,alpha:true,powerPreference:'high-performance'})
 if(!ctx){
   failed=true;panel.classList.add('noRenderer','ready')
   const hint=document.createElement('p')
   hint.className='webglAlternative';hint.textContent='Interactive models need WebGL 2. You can still explore the artwork below.'
   mat.append(hint);return
 }
 gl=new T.WebGLRenderer({canvas,context:ctx,antialias:true,alpha:true})
 gl.autoClear=false;gl.setClearColor(0,0)
 world=new T.Scene()
 world.add(new T.HemisphereLight(0xd3edff,0x392715,1.2))
 for(const [color,power,x,y,z] of [[0xfffbec,2.15,-4,5,4],[0x95e6ff,3.9,2,3,-4],[0xff8938,1.8,-4,-2,-1]]){
  const l=new T.DirectionalLight(color,power);l.position.set(x,y,z);world.add(l)
 }
 cam=new T.PerspectiveCamera(31,1,.05,80);cam.position.set(0,0,6.4)
 const room=new RoomEnvironment(),pm=new T.PMREMGenerator(gl)
 world.environment=pm.fromScene(room,.04).texture;room.dispose();pm.dispose()
 dust=sparks(950,0);world.add(dust.group)
 resize()
 let pending=0
 function thumbnail(){
   if(document.hidden){document.addEventListener('visibilitychange',thumbnail,{once:true});return}
   if(touch&&!near&&!visible&&!dialog.open){resumeThumb=()=>idle(thumbnail);return}
   if(touch&&(isScrolling()||down||pendingTouch||moving||document.querySelector('dialog[open]'))){
     setTimeout(()=>idle(thumbnail),150);return
   }
   const i=pending++,thumb=$('canvas',marks[i]),obj=get(i),g=obj.group
   const target=new T.WebGLRenderTarget(thumb.width,thumb.height,{samples:2,colorSpace:T.SRGBColorSpace})
   const pixels=new Uint8Array(thumb.width*thumb.height*4)
   cam.aspect=thumb.width/thumb.height;cam.position.z=6.4;cam.updateProjectionMatrix()
   gl.setRenderTarget(target);gl.clear()
   g.visible=true;g.rotation.set(0,0,0);g.position.set(0,0,0);g.scale.setScalar(1)
   obj.update(0,studies[i][6]);dust.group.visible=false;gl.render(world,cam)
   gl.readRenderTargetPixels(target,0,0,thumb.width,thumb.height,pixels)
   gl.setRenderTarget(null);g.visible=false;dust.group.visible=true
   target.dispose()
   const c=thumb.getContext('2d'),pic=c.createImageData(thumb.width,thumb.height),stride=4*thumb.width
   for(let j=0;j<thumb.height;j++){
     const k=(thumb.height-j-1)*stride
     pic.data.set(pixels.subarray(k,k+stride),j*stride)
   }
   c.putImageData(pic,0,0);dirty=true
   if(pending<studies.length)idle(thumbnail)
 }
 const idle=callback=>window.requestIdleCallback?window.requestIdleCallback(callback,{timeout:490}):requestAnimationFrame(callback)
 idle(thumbnail)
}

function get(i){
 if(!shots[i]){
  const pack=studies[i][0]();pack.group.visible=false
  world.add(pack.group);shots[i]=pack
 }
 return shots[i]
}
function resize(){
 if(!gl)return
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(!w||!h)return
 const scale=min(devicePixelRatio||1,touch&&!dialog.open?1.6:1.85,Math.sqrt(1850000/(w*h)))
 const nextW=round(w*scale),nextH=round(h*scale)
 if(nextW===rw&&nextH===rh)return
 rw=nextW;rh=nextH
 gl.setSize(rw,rh,false);dirty=true
}
function turn(dx,dy){
 const rad=Math.hypot(dx,dy)
 if(rad<.00001)return
 axis.set(dy/rad,dx/rad,0)
 hand[index].premultiply(delta.setFromAxisAngle(axis,rad)).normalize();dirty=true
}
function render(){
 if(!gl||!rw||!rh)return
 gl.setViewport(0,0,rw,rh)
 gl.clear()
 const obj=get(index),g=obj.group
 g.visible=true
 cam.aspect=rw/rh
 cam.position.z=6.4/max(.25,min(1,cam.aspect))
 cam.updateProjectionMatrix()
 g.rotation.set(.094*sin(t*.56),.45*sin(t*.49),.045*sin(.71*t),'YXZ')
 g.quaternion.premultiply(hand[index])
 g.position.set(0,.012+.013*sin(t*.89),0)
 g.scale.setScalar(mag*1.017)
 obj.update(t,u)
 dust.update(t)
 gl.render(world,cam)
 g.visible=false
 dirty=false
 panel.classList.add('ready')
}
function tick(now){
 raf=0
 if(document.hidden||failed||(!dialog.open&&!visible))return
 raf=requestAnimationFrame(tick)
 if((!dialog.open&&!down&&isScrolling())||document.querySelector('dialog[open]:not(#studyDialog)')){last=now;return}
 dt=min(.1,(now-last)*.001)
 const idleAnimation=touch&&!dialog.open&&!dirty&&hold<=0&&!moving&&abs(mag-zoom)<=.0002
 if(!down&&dt<(idleAnimation ? .031 : .015))return
 last=now
 if(abs(mag-zoom)>.0002){mag+=(zoom-mag)*(1-Math.exp(-13*dt));dirty=true}
 if(moving){
   u+=(target-u)*(1-Math.exp(-dt*4.75))
   if(abs(target-u)<.002){u=target;moving=false}
   updateDial();dirty=true
 }
 if(!down&&!paused){
   if(hold>0){
     hold-=dt
     turn(sx*dt,sy*dt);sx*=Math.exp(-dt*6);sy*=Math.exp(-dt*6)
   }else{
     t+=dt
     if(!manual){
        // Short demonstration while the user is watching. Touching a control hands over the parameter.
        const k=clamp((t-1.25)/9.6,0,1),pulse=sin(k*PI)**4
        const def=studies[index][6]
        u=def+([.9,.22,.06,.995][index]-def)*pulse
        updateDial()
     }
     delayAfterEdit=max(0,delayAfterEdit-dt)
     if(activeEnough&&!hover&&!delayAfterEdit&&!dialog.open&&!panel.querySelector(':focus-visible'))elapsed+=dt
     if(elapsed>delay)moveTo(index+1)
     marks[index].style.setProperty('--tick',dialog.open?1:max(.045,elapsed/delay))
     dirty=true
   }
 }
 if(dirty)render()
}
function wake(){
 if(failed||document.hidden)return
 if(!gl)init()
 if(!raf&&gl){last=performance.now();dirty=true;raf=requestAnimationFrame(tick)}
}
let pendingTouch=null
function beginDrag(point){
 inspect()
 down=point
 canvas.setPointerCapture(point.id)
 canvas.classList.add('grab');elapsed=sx=sy=0
}
canvas.onpointerdown=e=>{
 if(e.button!==0||down||pendingTouch||!e.isPrimary)return
 const point={id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp}
 if(e.pointerType==='touch'&&!dialog.open)pendingTouch=point
 else beginDrag(point)
}
canvas.onpointermove=e=>{
 if(pendingTouch?.id===e.pointerId){
   const point=pendingTouch,x=abs(e.clientX-point.x),y=abs(e.clientY-point.y)
   if(max(x,y)<8)return
   pendingTouch=null
   if(x<=y)return
   beginDrag(point)
 }
 if(!down||down.id!==e.pointerId)return
 const sens=2*PI/min(720,canvas.clientHeight*1.14)
 const dx=(e.clientX-down.x)*sens,dy=(e.clientY-down.y)*sens,sec=max(.011,(e.timeStamp-down.time)/1000)
 turn(dx,dy)
 sx=clamp(dx/sec,-3,3);sy=clamp(dy/sec,-3,3)
 down.x=e.clientX;down.y=e.clientY;down.time=e.timeStamp
}
function release(e){
 if(pendingTouch?.id===e.pointerId)pendingTouch=null
 if(down?.id!==e.pointerId)return
 const released=e.type==='pointerup'
 if(!released||e.timeStamp-down.time>100)sx=sy=0
 hold=released?1.4:0
 down=null;canvas.classList.remove('grab')
}

canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=release
canvas.onkeydown=e=>{
 if(['ArrowLeft','ArrowRight',' ','Enter','Home','ArrowUp','ArrowDown'].includes(e.key))e.preventDefault()
 if(e.key==='Enter'&&!dialog.open)$('#inspect3d').click()
 if(e.key===' ')toggle()
 if(e.key==='Home')reset()
 if(e.key==='+'||e.key==='='){setZoom(zoom+.38);inspect()}
 if(e.key==='-'){setZoom(zoom-.38);inspect()}
 if(e.key==='ArrowRight'||e.key==='ArrowLeft')moveTo(index+(e.key==='ArrowLeft'?-1:1))
 if(e.key==='ArrowUp'||e.key==='ArrowDown')turn(0,e.key==='ArrowUp'?-.2:.2)
}
canvas.addEventListener('wheel',e=>{
 if(dialog.open&&abs(e.deltaY)>=abs(e.deltaX)){e.preventDefault();setZoom(zoom-e.deltaY*.002);inspect();return}
 if(e.ctrlKey||abs(e.deltaY)>abs(e.deltaX)||abs(e.deltaX)<1)return
 e.preventDefault()
 if(e.timeStamp-lastWheel>194){swipe=0;debounce=false}
 lastWheel=e.timeStamp;swipe+=e.deltaX
 if(!debounce&&abs(swipe)>38){debounce=true;moveTo(index+Math.sign(swipe))}
},{passive:false})
for(const node of [mat,$(".parameter")]){
 node.onpointerenter=e=>{if(e.pointerType==='mouse')hover=true}
 node.onpointerleave=()=>{hover=false}
}
document.addEventListener('motionmode',()=>{paused=still();sync();if(visible)wake()})
document.addEventListener('visibilitychange',()=>{if(visible||dialog.open)wake()})
canvas.addEventListener('webglcontextrestored',()=>{dirty=true;wake()})
new ResizeObserver(resize).observe(mat)
new IntersectionObserver(([entry])=>{
 near=entry.isIntersecting
 if(near){
   init()
   if(resumeThumb){resumeThumb();resumeThumb=null}
 }
},{rootMargin:touch?'160px':'450px'}).observe(floor)
new IntersectionObserver(([entry])=>{
 visible=entry.isIntersecting&&entry.intersectionRatio>=.04
 activeEnough=entry.isIntersecting&&entry.intersectionRatio>.66
 if(visible)wake()
},{threshold:[0,.04,.67]}).observe(mat)
collect('highlights');setZoom(1);refresh()
