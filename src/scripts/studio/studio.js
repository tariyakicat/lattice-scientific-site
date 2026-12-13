(() => {
'use strict'
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)], ic=key=>window.IC[key]
const pad=n=>String(n).padStart(2,'0'), text=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const root=document.documentElement, query=matchMedia('(prefers-reduced-motion:reduce)'), reduced=()=>root.classList.contains('still')||query.matches
const works=window.SCI_WORKS, by=id=>works.find(x=>x.id===id), lib=window.SCI_LIBRARY
$$('[data-i]').forEach(el=>el.outerHTML=ic(el.dataset.i))
const nav=$('.header'),burger=$('.burger'),anchors=$$('#navigation a[href^="#"]')
function menu(on){
 nav.classList.toggle('open',on);burger.setAttribute('aria-expanded',on)
 burger.setAttribute('aria-label',on?'Close menu':'Open menu');burger.innerHTML=ic(on?'X':'Menu')
}
burger.onclick=()=>menu(!nav.classList.contains('open'))
document.addEventListener('click',e=>{if(nav.classList.contains('open')&&!e.composedPath().includes(burger))menu(false)})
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
let active=0
const panels=services.map(([,desc,,cat],i)=>{
 const row=document.createElement('div');row.className='serviceRow'
 row.innerHTML='<button aria-controls="detail'+i+'"></button><div class="serviceInfo" id="detail'+i+'"><p>'+desc+'</p><button class="textAction">View examples '+ic('ArrowUpRight')+'</button></div>'
 const plate=document.createElement('button');plate.className='proofSheet';plate.setAttribute('aria-label','Enlarge '+svcWorks[i].title)
 plate.innerHTML='<img loading="lazy" alt="" src="'+svcWorks[i].thumb+'">'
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
  plate.className='proofSheet '+(i===j?'front':j===(i+1)%panels.length?'behind':'gone')
  plate.tabIndex=i===j?0:-1;plate.setAttribute('aria-hidden',i!==j)
 })
 $('#proofLabel').textContent=svcWorks[i].title
}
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
 ['Brief','Share your research','Send the manuscript, a sketch or a few notes. We agree on your audience, the central finding and where the image will appear.'],
 ['Composition','Map the story','A first layout sets the viewpoint and reading order. Review the science while the composition is still easy to change.'],
 ['Refinement','Review the details','We refine texture, colour and depth. You check the structures, terminology and emphasis against the research.'],
 ['Delivery','Prepare for publication','We check the labels at final size, then prepare your artwork in the dimensions and formats agreed for your journal or conference.']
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
// Resources and applications link to the published SCI pages.
const posts=$('#posts'),more=$('#libMore')
function library(key,all=false){
 $$('.libTabs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.key===key))
 let items=lib[key]
 if(key==='resources'){
   const picks=['graphical-abstract-starter','research-poster-grid','mechanism-figure-kit']
   items=[...picks.map(id=>items.find(w=>w.id===id)),...items.filter(w=>!picks.includes(w.id))]
 }
 posts.replaceChildren()
 items.slice(0,all?items.length:3).forEach(w=>{
  const entry=document.createElement('a');entry.className='entry';entry.href=w.url;entry.target='_blank';entry.rel='noopener noreferrer'
  entry.innerHTML='<div class="entryArt"><div><img loading="lazy" src="'+w.image+'" alt=""></div></div><div class="mono">'+text((w.concept?'Concept / ':'')+w.category+(w.premium?' / Premium':''))+'</div><strong>'+text(w.shortTitle||w.title)+ic('ArrowUpRight')+'</strong>'
  if(w.example){
    const art=$('.entryArt',entry),image=$('img',art)
    art.classList.add('exampleSheet')
    art.style.setProperty('--sheet-ratio',w.width+' / '+w.height)
    image.width=w.width;image.height=w.height;image.alt=w.alt
  }
  posts.appendChild(entry)
 })
 more.hidden=items.length<=3;more.innerHTML=all?'Show less '+ic('ArrowUp'):'View all '+items.length+' '+(key==='blog'?'articles':'resources')+ic('ArrowDown')
 more.onclick=()=>{library(key,!all);if(all)$('#library').scrollIntoView();else posts.children[3].scrollIntoView({block:'center'})}
 appear(posts)
}
$$('.libTabs button').forEach(b=>b.onclick=()=>library(b.dataset.key));library('resources')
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
