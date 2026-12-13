// Share the native scroll signal across the hero, 3D Lab and library.
const coarse=matchMedia('(pointer: coarse)')
export const isTouchDevice=()=>coarse.matches||navigator.maxTouchPoints>0
let lastScroll=-Infinity
export function isScrolling(){return performance.now()-lastScroll<150}
window.addEventListener('scroll',()=>{
  if(isTouchDevice())lastScroll=performance.now()
},{passive:true})
