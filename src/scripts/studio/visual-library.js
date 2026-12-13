import {isScrolling} from './touch-motion.js'
const root = document.getElementById('library')
const $ = selector => root.querySelector(selector)
const grid = $('#atlasGrid'), items = JSON.parse(grid.dataset.items)
const toggle = $('#atlasSwitch'), groups = [...grid.querySelectorAll('.atlasGroup')]
const dialog = $('#modelRoom'), stage = $('.modelWindow'), poster = $('#modelPoster')
const buttons = [...root.querySelectorAll('.modelBackground button')]
const viewerInstructions=stage.getAttribute('aria-label')
const motion = $('#atlasMotion'), play = $('#modelPlay'), hint = $('#atlasHint')
const reduced = () => document.documentElement.classList.contains('still')
const pad = value => String(value).padStart(2,'0')
const item = id => items.find(x=>x.id===id)
const slot = (el,id) => ({el,id,pitch:0,yaw:0,time:0,playing:!reduced(),zoom:1,drag:null})
const study = slot(stage,'A01')
let player,all=false,inView=false,requested=false,manualMotion=!reduced()
let list=items,position=0,origin
function mark(button,running,subject){
  button.title=(running?'Pause ':'Animate ')+subject
  button.setAttribute('aria-label',button.title)
  button.innerHTML=window.IC[running?'Pause':'Play']
}
function refresh(){
  const on=!!player && !all
  motion.hidden=!on
  hint.textContent=on?'Drag to rotate. Select a model for a closer look.':'Select a model for a closer look.'
  mark(motion,manualMotion,'previews')
  mark(play,study.playing,'model')
  play.hidden=!player
  if(!player)return
  player.visible(inView||dialog.open)
  if(dialog.open)player.show(stage,[study],true)
  else if(all)player.show(null,[],false)
  else player.show(grid,previews,false)
}
function unavailable(){
  player=null
  requested=false
  root.classList.add('previewOnly')
  stage.setAttribute('aria-label','Static model preview. Use the zoom controls for a closer look.')
  for(const panel of [...previews,study]){
    panel.drag=null
    panel.el.classList.remove('holding')
  }
  root.querySelectorAll('.hasModel').forEach(el=>el.classList.remove('hasModel'))
  refresh()
}
async function activate(){
  if(requested)return
  requested=true
  try{
    const module=await import('./models/renderer.js')
    player=module.createRenderer(unavailable)
    root.classList.remove('previewOnly')
    stage.setAttribute('aria-label',viewerInstructions)
    refresh()
  }catch(error){
    console.warn('Using rendered 3D previews.',error)
    unavailable()
  }
}
function zoom(z){
  study.zoom=Math.max(.65,Math.min(2.4,z))
  $('#modelScale').textContent=Math.round(study.zoom*100)+'%'
  $('#modelOut').disabled=study.zoom<=.65
  $('#modelIn').disabled=study.zoom>=2.4
  poster.style.transform='scale('+study.zoom+')'
  player?.request()
}
function reset(s){
  s.pitch=s.yaw=s.time=0
  if(s===study)zoom(1)
  player?.request()
}
function run(playing){
  study.playing=playing
  mark(play,playing,'model')
  player?.request()
}
function playAll(playing){
  manualMotion=playing
  for(const panel of previews)panel.playing=playing
  mark(motion,playing,'previews')
  player?.request()
}
function rotate(s){
  const el=s.el
  let ignore=false,pending=null
  function begin(event){
    s.drag=pending
    pending=null
    el.setPointerCapture(event.pointerId)
  }
  el.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary||!player)return
    ignore=false
    pending={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:s.yaw,pitch:s.pitch,
      scale:5.7/Math.max(120,Math.min(el.clientWidth,el.clientHeight))}
    // The page owns vertical movement. In the full viewer both axes rotate.
    if(e.pointerType!=='touch'||s===study)begin(e)
  }
  function update(e){
    if(pending?.id===e.pointerId){
      const dx=Math.abs(e.clientX-pending.x),dy=Math.abs(e.clientY-pending.y)
      if(Math.max(dx,dy)<8)return
      if(dx<=dy*1.2){
        pending=null
        ignore=true
        return
      }
      if(e.type==='pointerup'){s.drag=pending;pending=null}
      else begin(e)
    }
    if(s.drag?.id!==e.pointerId)return
    const x=e.clientX-s.drag.x,y=e.clientY-s.drag.y
    if(Math.abs(x)+Math.abs(y)<5&&!ignore)return
    if(!ignore)el.classList.add('holding')
    ignore=true
    s.yaw=s.drag.yaw+x*s.drag.scale
    s.pitch=s.drag.pitch+y*s.drag.scale
    if(s===study&&study.playing)run(false)
    player?.request()
  }
  el.onpointermove=update
  function finish(e){
    // Fast swipes may be coalesced to down/up without an intermediate move.
    if(e.type==='pointerup'&&e.pointerType==='touch'&&!ignore)update(e)
    if(pending?.id===e.pointerId)pending=null
    if(s.drag?.id!==e.pointerId)return
    s.drag=null
    el.classList.remove('holding')
    player?.request()
  }
  el.onpointerup=el.onpointercancel=el.onlostpointercapture=finish
  el.addEventListener('click',e=>{
    if(ignore && e.detail){
      ignore=false
      e.preventDefault()
      e.stopPropagation()
    }
  },true)
}
function show(index){
  position=(index+list.length)%list.length
  const model=list[position]
  study.id=model.id
  study.nextId=list[(position+1)%list.length].id
  study.drag=null
  reset(study)
  poster.src=model.thumb
  poster.alt=model.title
  dialog.style.setProperty('--glow',model.glow)
  $('#modelCategory').textContent=model.category+'  /  '+model.id
  $('#modelName').textContent=model.title
  $('#modelSummary').textContent=model.summary
  $('#modelCount').textContent=pad(position+1)+'  /  '+pad(list.length)
  $('.modelMain').scrollTop=0
  $('.modelCaption').scrollTop=0
  $('.modelCaption [aria-live]').scrollTop=0
  refresh()
}
function inspect(model,collection,target,from){
  list=collection
  origin=target
  if(!dialog.open)dialog.showModal()
  run(manualMotion)
  show(list.indexOf(model))
  if(from){
    study.yaw=from.yaw
    study.pitch=from.pitch
    study.time=from.time
  }
  $('#modelClose').focus({preventScroll:true})
  activate()
}
const previews=groups.map(group=>{
  const picks=[...group.querySelectorAll('.atlasPicks button')]
  const entries=picks.map(b=>item(b.dataset.code))
  const art=group.querySelector('.atlasArt')
  const open=group.querySelector('.atlasOpen')
  const state=slot(art,entries[0].id)
  rotate(state)
  function select(n){
    const entry=entries[n]
    state.id=entry.id
    group.style.setProperty('--glow',entry.glow)
    art.querySelector('img').src=entry.thumb
    open.title='Inspect '+entry.title
    open.setAttribute('aria-label','Explore '+entry.title)
    picks.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)))
    reset(state)
    refresh()
  }
  picks.forEach((b,n)=>{
    b.onclick=()=>select(n)
    b.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight'].includes(e.key))return
      e.preventDefault()
      const index=(n+(e.key==='ArrowLeft'?-1:1)+entries.length)%entries.length
      select(index)
      picks[index].focus({preventScroll:true})
    }
  })
  open.title='Inspect '+entries[0].title
  open.setAttribute('aria-label','Explore '+entries[0].title)
  open.onclick=()=>inspect(item(state.id),entries,open,state)
  group.querySelectorAll('.atlasTile').forEach((button,n)=>{
    button.onclick=()=>inspect(entries[n],items,button)
  })
  return state
})
toggle.onclick=()=>{
  all=!all
  grid.classList.toggle('expanded',all)
  toggle.setAttribute('aria-pressed',String(all))
  toggle.querySelector('span').textContent=all?'Collections':'View all '+items.length
  for(const group of groups){
    group.querySelector('.atlasOpen').hidden=group.querySelector('.atlasPicks').hidden=all
    group.querySelector('.atlasAll').hidden=!all
  }
  refresh()
}
rotate(study)
motion.onclick=()=>playAll(!manualMotion)
play.onclick=()=>run(!study.playing)
$('#modelPrev').onclick=()=>show(position-1)
$('#modelNext').onclick=()=>show(position+1)
$('#modelIn').onclick=()=>zoom(study.zoom+.2)
$('#modelOut').onclick=()=>zoom(study.zoom-.2)
$('#modelReset').onclick=()=>reset(study)
$('#modelClose').onclick=$('.modelBack').onclick=()=>dialog.close()
$('#modelBrief').onclick=()=>{
  dialog.close()
  window.startBrief(item(study.id).title)
}
dialog.onclose=()=>{
  refresh()
  if(!document.querySelector('dialog[open]')) origin?.focus({preventScroll:true})
}
buttons.forEach((b,n)=>b.onclick=()=>{
  dialog.classList.toggle('lightPaper',n===1)
  buttons.forEach((el,i)=>el.setAttribute('aria-pressed',String(n===i)))
})
dialog.onkeydown=e=>{
  if (player && e.target===stage && e.key.startsWith('Arrow')){
    e.preventDefault()
    if(e.key==='ArrowLeft')study.yaw-=.2
    if(e.key==='ArrowRight')study.yaw+=.2
    if(e.key==='ArrowDown')study.pitch+=.2
    if(e.key==='ArrowUp')study.pitch-=.2
    run(false)
  }else if(player&&e.target===stage&&e.key===' '){e.preventDefault();run(!study.playing)}
  else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();show(position+(e.key==='ArrowLeft'?-1:1))}
  else if(e.key==='+'||e.key==='=')zoom(study.zoom+.2)
  else if(e.key==='-')zoom(study.zoom-.2)
  else if(e.key==='Home')reset(study)
}
document.addEventListener('motionmode',()=>{playAll(!reduced());run(!reduced())})
function loadWhenSettled(){
  if(!inView||requested)return
  if(isScrolling()){setTimeout(loadWhenSettled,160);return}
  activate()
}
new IntersectionObserver(([entry])=>{
  inView=entry.isIntersecting
  if(inView)loadWhenSettled()
  player?.visible(inView||dialog.open)
},{rootMargin:'125px'}).observe(grid)
