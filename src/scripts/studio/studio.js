(() => {
'use strict'
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)], ic=key=>window.IC[key]
const pad=n=>String(n).padStart(2,'0')
const root=document.documentElement, query=matchMedia('(prefers-reduced-motion:reduce)'), reduced=()=>root.classList.contains('still')||query.matches
const works=window.SCI_WORKS, by=id=>works.find(x=>x.id===id)
$$('[data-i]').forEach(el=>el.outerHTML=ic(el.dataset.i))
const nav=$('.header'),burger=$('.burger'),anchors=$$('#navigation a[href^="#"]')
const behindMenu=[$('main'),$('footer')]
function menu(on){
 // A covered model must not receive a tap or focus through the menu.
 for(const section of behindMenu)section.inert=on
 nav.classList.toggle('open',on);burger.setAttribute('aria-expanded',on)
 burger.setAttribute('aria-label',on?'Close menu':'Open menu');burger.innerHTML=ic(on?'X':'Menu')
}
burger.onclick=()=>menu(!nav.classList.contains('open'))
matchMedia('(max-width:880px)').addEventListener('change',()=>menu(false))
// A mobile menu link may disappear before Safari follows its default action.
function goToSection(link){
 const target=document.getElementById(link.hash.slice(1))
 if(!target)return
 requestAnimationFrame(()=>target.scrollIntoView({block:'start',behavior:'instant'}))
}
// The open header covers the viewport. A mirrored iPhone tap may send an
// extra click on <html> before Safari clicks the link under the finger.
nav.addEventListener('click',e=>{
 if(!nav.classList.contains('open')||e.composedPath().includes(burger))return
 const link=e.target.closest('#navigation a')
 if(!link){menu(false);return}
 // Keep the actual link in place for Safari's native fragment navigation.
 const section=anchors.includes(link)&&!e.defaultPrevented&&e.button===0&&
   !e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey
 requestAnimationFrame(()=>{
   menu(false)
   if(section&&location.hash===link.hash)goToSection(link)
 })
})
// Mobile address bars sometimes capitalise part of a section name.
const initialLink=anchors.find(a=>a.hash===location.hash.toLowerCase())
if(initialLink&&initialLink.hash!==location.hash){
 history.replaceState(history.state,'',initialLink.hash)
 goToSection(initialLink)
}
addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)})
function mark(){
 nav.style.setProperty('--portion',String(scrollY / Math.max(1,root.scrollHeight-innerHeight)))
 nav.classList.toggle('solid',scrollY>28)
 for(const a of anchors){
  const b=$(a.hash).getBoundingClientRect()
  if(b.top<114&&b.bottom>=114)a.setAttribute('aria-current','location')
  else a.removeAttribute('aria-current')
 }
}
addEventListener('scroll',mark,{passive:true});mark()
$$('[data-brief]').forEach(b=>b.onclick=()=>window.startBrief())
$$('[data-archive]').forEach(b=>b.onclick=()=>window.openArchive())
function appear(el){
 if(!reduced()&&el.animate)el.animate([{opacity:.25,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{duration:430,easing:'cubic-bezier(.22,.72,.17,1)'})
}
const featured=['composite-fibre-interface','bone-repair-microspheres','hydrogel-bone-interface','biomaterials-mechanism'].map(by)
const services=[
 ['Graphical abstracts','Connect your research question, approach and main finding in one composition that works at journal thumbnail size.','phototherapy-and-pyroptosis','Graphical Abstracts','Graphical abstract'],
 ['Mechanism diagrams','Map the sequence of events, from a molecular interaction to its effects across a tissue or system.','bioinspired-dressing','Mechanism Diagrams','Mechanism diagram'],
 ['Materials visualisation','Show how a material is made and how its structure affects performance. Combine fabrication steps, microscopy and test results in one figure.','acoustic-metasurface','Materials','Materials visualisation'],
 ['Scientific illustration','Reveal anatomy or cellular structures with a cutaway, a change of scale or a carefully chosen viewpoint.','wound-iron-homeostasis','Illustrations','Scientific illustration'],
 ['Multi-panel figures','Bring micrographs, plots and schematics into a clear reading order with consistent labels, scales and spacing.','hydrogel-microstructure','Multi-panel figures','Multi-panel figure'],
 ['Posters & slides','Build a clear argument for a conference wall or a lecture hall, with a visual hierarchy that reads at a distance.','antimicrobial-peptide-poster','Posters','Poster or slides']
]
const svcWorks=services.map(e=>by(e[2])),svcBox=$('#serviceList')
const proof=$('#services .proof'), small=matchMedia('(max-width: 760px)')
let active=0
const panels=services.map(([,desc,,cat],i)=>{
 const row=document.createElement('div');row.className='serviceRow'
 row.innerHTML='<button aria-controls="detail'+i+'"></button><div class="serviceInfo" id="detail'+i+'"><p>'+desc+'</p><button class="textAction">View examples '+ic('ArrowUpRight')+'</button></div>'
 const plate=document.createElement('button');plate.className='samplePlate';plate.setAttribute('aria-label','Enlarge '+svcWorks[i].title)
 plate.innerHTML='<img loading="lazy" alt="" src="'+svcWorks[i].thumb+'" srcset="'+svcWorks[i].thumb+' 1x, '+svcWorks[i].full+' 2x">'
 plate.onclick=()=>active===i?window.openWork(svcWorks[i].id,svcWorks):service(i)
 $('#samples').appendChild(plate);svcBox.appendChild(row)
 $('button',row).onclick=()=>service(i,active===i&&$('button',row).getAttribute('aria-expanded')==='true')
 $('.textAction',row).onclick=()=>window.openArchive(cat)
 return {row,plate}
})
function service(i,close=false){
 active=i
 panels.forEach(({row,plate},j)=>{
  const on=i===j&&!close
  const b=$('button',row);b.setAttribute('aria-expanded',on)
  b.innerHTML='<span class="mono">'+pad(j+1)+'</span>'+services[j][0]+ic(on?'Minus':'Plus')
  $('.serviceInfo',row).hidden=!on;if(on)appear($('.serviceInfo',row))
  plate.className='samplePlate'+(i===j?' front':'')
  plate.hidden=i!==j
  plate.tabIndex=i===j?0:-1;plate.setAttribute('aria-hidden',i!==j)
 })
 $('#samples').classList.toggle('portrait',svcWorks[i].height>svcWorks[i].width)
 $('#proofLabel').textContent=svcWorks[i].title
 if(small.matches){
   const detail=$('.serviceInfo',panels[i].row)
   detail.insertBefore(proof,$('.textAction',detail))
 }else $('.offer').append(proof)
}
small.addEventListener('change',()=>service(active))
$('#proofZoom').onclick=()=>window.openWork(svcWorks[active].id,svcWorks);service(0)
const motion=$('.motion')
function motionMode(s){
 root.classList.toggle('still',s);motion.setAttribute('aria-pressed',s)
 motion.textContent=s?'Enable motion':'Reduce motion'
 document.dispatchEvent(new Event('motionmode'))
}
motionMode(query.matches);motion.onclick=()=>motionMode(!root.classList.contains('still'))
query.addEventListener('change',e=>motionMode(e.matches))
// Process
const steps=[
 ['Brief','Share your research','Send your manuscript, sketch or notes. Here the brief is to show how a fibre scaffold brings vesicles to the bone surface.'],
 ['Composition','Map the story','We place the scaffold between the vesicle and the bone. You review the sequence before we add detail.'],
 ['Refinement','Review the details','We bring the fibre texture and vesicle into focus. You check their structure, scale and labels against your research.'],
 ['Delivery','Prepare for publication','We check the labels at publication size and prepare the agreed files. Open the full figure to see how the individual elements fit together.']
]
const stepBox=$('#steps'),stepTxt=$('.stepText'),next=$('#stepNext')
let phase=0
stepBox.innerHTML=steps.map(([a],i)=>'<button aria-pressed="false"><span class="mono">'+pad(i+1)+'</span>'+a+'</button>').join('')
function go(i){
 phase=i;$('.stepContent').dataset.step=i
 $$('button',stepBox).forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
 $('.mono',stepTxt).textContent='Stage '+pad(i+1)+' / 04';$('h3',stepTxt).textContent=steps[i][1];$('p',stepTxt).textContent=steps[i][2]
 next.innerHTML=i===3?'See the illustration'+ic('Expand'):'Next stage'+ic('ArrowRight');appear(stepTxt)
}
next.onclick=()=>phase===3?window.openWork('composite-fibre-interface',featured):go(phase+1)
$$('button',stepBox).forEach((b,i)=>b.onclick=()=>go(i));go(0)
// Section entrances and tactile controls. Content is never gated by motion.
const once=new IntersectionObserver(items=>items.forEach(e=>{
 if(!e.isIntersecting)return
 once.unobserve(e.target)
 if(!reduced())e.target.animate([{opacity:.04,transform:'translateY(28px)'},{opacity:1,transform:'none'}],{duration:800,easing:'cubic-bezier(.2,.7,.2,1)'})
}),{threshold:.05})
$$('.chapter h2, .labActions, .finale, .workCaption, .stepContent').forEach(el=>once.observe(el))
$$('.pill, .playReel .playIcon, .flips button, .labActions .circ').forEach(b=>{
 b.addEventListener('pointermove',e=>{
  if(reduced()||e.pointerType!=='mouse')return
  const r=b.getBoundingClientRect();b.style.transform='translate('+(e.clientX-r.x-r.width/2)*.09+'px,'+(e.clientY-r.y-r.height/2)*.16+'px)'
 })
 b.addEventListener('pointerleave',()=>b.style.removeProperty('transform'))
})
})()
