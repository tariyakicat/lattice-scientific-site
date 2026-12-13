(() => {
'use strict'
const $=(s,n=document)=>n.querySelector(s),ic=n=>window.IC[n]
const film=$('#cinema'),host=$('#sequence'),bar=$('#scrub'),toggle=$('#toggleFilm'),fill=$('#fill')
const cuts=[
 [0,0,'A single<br>cell','Neuroscience'],
 [3.6,'janus-nanoparticles','Janus nanoparticles and ferroptosis','Scientific illustration'],
 [6.7,'regenerative-skin-system','Liposomes for diabetic wound repair','Mechanism diagrams'],
 [9.9,1,'A system<br>in motion','Haematology'],
 [13,'composite-fibre-interface','Exosome-loaded fibres for bone repair','Graphical abstracts'],
 [16.25,'community-expression-atlas','Microbial communities and gene expression','Multi-panel figures'],
 [19.8,2,'A molecular<br>story','Genetics'],
 [23.1,'syngenome-landscape','Protein sequence and function landscape','Data visualisation'],
 [25.85,'acoustic-metasurface','From microstructure to sound waves','Materials visualisation'],
 [28.85,'phototherapy-and-pyroptosis','Phototherapy and tumour-cell pyroptosis','Nanomedicine'],
 [31.85,0,'Lattice<br>Visual','Scientific illustration studio']
]
let time=0,playing=false,index=-1,raf=0,last=0,visuals=[]
const duration=34,clamp=x=>Math.min(1,Math.max(0,x)),pad=x=>String(x).padStart(2,'0')
function announce(button,symbol,label){button.innerHTML=ic(symbol);button.setAttribute('aria-label',label);button.title=label}
function fillFrames(){
 if(visuals.length)return
 visuals=cuts.map(([start,id,title],n)=>{
  const plate=typeof id==='number',node=document.createElement('div')
  node.className='cut '+(plate?'full':'page')
  const source=plate?document.querySelectorAll('.plate')[id].src:window.SCI_WORKS.find(w=>w.id===id).full
  node.innerHTML='<img alt="" draggable="false" src="'+source+'"><strong>'+title+(plate?'<span>.</span>':'')+'</strong>'
  host.appendChild(node);node.hidden=true
  return {node,img:$('img',node),label:$('strong',node),plate,duration:(cuts[n+1]?.[0]||duration)-start}
 })
}
function draw(){
 let k=0;while(k<cuts.length-1&&time>=cuts[k+1][0])k++
 if(index!==k){
  index=k;visuals.forEach(({node},n)=>node.hidden=n!==k);$('#filmSection').textContent=cuts[k][3]
 }
 const {node,img,label,plate,duration:len}=visuals[index],p=(time-cuts[k][0])/len
 const still=document.documentElement.classList.contains('still'),a=1-Math.pow(1-clamp(p*3),4)
 node.style.opacity=still?1:Math.min(.32+.68*clamp(p*8),index===cuts.length-1?1:clamp((1-p)*8))
 if(!still){
  img.style.transform=plate?'scale('+(1.035+.095*p)+')':'rotateY('+((1-a)*18-4*p)+'deg) rotateX('+((1-a)*8)+'deg) translate3d(0,'+(1-a)*11+'%,0)'
  label.style.transform='translate3d(0,'+(1-a)*32+'px,0)';label.style.opacity=.2+a*.8
 }
 bar.value=time;bar.style.setProperty('--v',100*time/duration+'%');$('#time').textContent='00:'+pad(Math.floor(time))+' / 00:'+pad(duration)
}
function tick(t){
 if(!film.open||!playing)return
 time=Math.min(duration,time+Math.min(.12,(t-last)/1000));last=t;draw()
 if(time>=duration)play(false);else raf=requestAnimationFrame(tick)
}
function play(on){
 playing=on;cancelAnimationFrame(raf)
 if(on){if(time>=duration)time=0;last=performance.now();raf=requestAnimationFrame(tick)}
 announce(toggle,on?'Pause':time>=duration?'RotateCcw':'Play',on?'Pause showreel':'Play showreel')
}
$('.playReel').onclick=()=>{
 fillFrames();time=0;film.showModal();draw();play(true)
}
host.onclick=toggle.onclick=()=>play(!playing)
bar.oninput=()=>{time=Number(bar.value);draw()}
film.onkeydown=e=>{
 if(e.target===bar)return
 if(e.key===' '){e.preventDefault();play(!playing)}
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();time=Math.min(duration,Math.max(0,time+(e.key==='ArrowLeft'?-2:2)));draw()}
}
fill.hidden=!document.documentElement.requestFullscreen||!document.fullscreenEnabled
fill.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{fill.hidden=true}}
document.addEventListener('fullscreenchange',()=>announce(fill,document.fullscreenElement?'Minimize':'Maximize',document.fullscreenElement?'Exit fullscreen':'Fullscreen'))
$('#closeFilm').onclick=()=>film.close()
film.onclose=()=>{
 play(false);if(document.fullscreenElement===document.documentElement)document.exitFullscreen().catch(()=>{})
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&film.open)play(false)})
})()
