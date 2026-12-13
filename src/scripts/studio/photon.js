import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const {PI,sin,cos,abs}=Math, TAU=2*PI
const V=(...v)=>new T.Vector3(...v)
function flowMaterial(time,halo){
 return new T.ShaderMaterial({
 uniforms:{t:time},transparent:halo,depthWrite:!halo,
 blending:halo?T.AdditiveBlending:T.NormalBlending,
 vertexShader:`
 attribute vec3 pigment;
 attribute float velocity;
 varying vec3 c;
 varying float u,nv,v;
 void main(){
   c=pigment;
   v=velocity;
   u=uv.x;
   vec4 p=modelViewMatrix*vec4(position,1.);
   nv=abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)));
   gl_Position=projectionMatrix*p;
 }`,
 fragmentShader:`
 varying vec3 c;
 varying float u,nv,v;
 uniform float t;
 void main(){
  float w=fract(u*abs(v)-sign(v)*t*1.16+c.x*.61);
  float beam=pow(w,5.)+.24*sin(u*6.283-t*2.1)*sin(u*6.283-t*2.1);
  vec3 light=mix(c,vec3(1.),min(1.,.09+beam*.61));
  ${halo?'gl_FragColor=vec4(c,(.075+beam*.30)*pow(nv,2.3));':'gl_FragColor=vec4(light*(.54+.4*nv+.75*beam),1.);'}
 }`
 })
}
export function photon(){
 const group=new T.Group(),carrier=new T.Group(),base=new T.Group(),die=new T.Group(),lid=new T.Group()
 group.add(carrier);carrier.add(base,die,lid)
 carrier.rotation.set(.51,-.625,.07,'ZXY')
 const time={value:0}
 const material=(color,metalness=.85,roughness=.29,props={})=>new T.MeshStandardMaterial({color,metalness,roughness,...props})
 const gold=material(0xfab16c,.91,.22),copper=material(0xa55435,.86,.26), gun=material(0x526579,.87,.32), silver=material(0xbfddec,.93,.21),obsidian=material(0x0a1423,.53,.31),turq=material(0x005477,.75,.25),dark=material(0x112f46,.71,.26),glass=material(0x3daddb,.25,.13,{transparent:true,opacity:.17,depthWrite:false,side:T.DoubleSide})
 const clock=flowMaterial(time,false),glow=flowMaterial(time,true)
 const meshes=new Map(),block=new T.BoxGeometry(),cache=new Map()
 const S=new T.Vector3(),q=new T.Quaternion()
 const put=(host,geo,mat,x,y,z,w=1,h=1,d=1,rot=null)=>{
   if(!meshes.has(host))meshes.set(host,new Map())
   const lib=meshes.get(host)
   if(!lib.has(mat))lib.set(mat,new Map())
   const map=lib.get(mat)
   if(!map.has(geo))map.set(geo,[])
   map.get(geo).push(new T.Matrix4().compose(V(x,y,z),rot||q,S.set(w,h,d)))
 }
 const box=(host,mat,x,y,z,w,h,d,r=0)=>{
   if(!r)return put(host,block,mat,x,y,z,w,h,d)
   const key=[w,h,d,r].join()
   if(!cache.has(key))cache.set(key,new RoundedBoxGeometry(w,h,d,2,r))
   put(host,cache.get(key),mat,x,y,z)
 }
 const barrel=new T.CylinderGeometry(1,1,1,16,1),orb=new T.SphereGeometry(1,9,6)
 const disk=(host,mat,x,y,z,r,h,side=false)=>put(host,barrel,mat,x,y,z,r,h,r,side?new T.Quaternion().setFromAxisAngle(V(0,0,1),PI/2):null)
 const tubes=new Map()
 function wire(host,mat,path,r,n=44,tint=null,rate=1,edges=6){
   const g=new T.TubeGeometry(path,n,r,edges,false)
   if(tint){
     const ct=g.attributes.position.count,a=new Float32Array(ct*3)
     for(let i=0;i<ct;i++){a[3*i]=tint[0];a[3*i+1]=tint[1];a[3*i+2]=tint[2]}
     g.setAttribute('pigment',new T.BufferAttribute(a,3));g.setAttribute('velocity',new T.BufferAttribute(new Float32Array(ct).fill(rate),1))
   }
   if(!tubes.has(host))tubes.set(host,new Map())
   let lib=tubes.get(host)
   if(!lib.has(mat))lib.set(mat,[])
   lib.get(mat).push(g)
 }
 function ribbon(path,r,c,v){
    wire(die,clock,path,r,78,c,v,8)
    wire(die,glow,path,r*3.5,66,c,v,6)
 }
 let seed=858353
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 // A dark interposer with rows of copper vias, a ball grid and etched traces.
 for(const [y,h,mat,w,d,r] of [[-.182,.036,gun,1.972,1.628,.012],[-.15,.024,gold,1.99,1.65,.007],[-.085,.105,dark,2.015,1.67,.018],[-.029,.015,copper,2.013,1.666,.007],[-.006,.039,obsidian,2.043,1.69,.012],[.015,.007,gun,1.99,1.64,0]])box(base,mat,0,y,0,w,h,d,r)
 for(let i=-10;i<=10;i++)for(let j=-8;j<=8;j++){
   if(Math.abs(i)<4&&Math.abs(j)<3)continue
   const x=i*.091,z=j*.091
   disk(base,gold,x,-.207,z,.034,.018)
   put(base,orb,silver,x,-.22,z,.027,.027,.027)
   if(i%2===0&&j%2===0)disk(base,copper,x,.018,z,.022,.01)
 }
 for(let k of [-1,1]){
   for(let i=-24;i<=24;i++){
     const x=i*.039
     box(base,i%6===0?gold:copper,x,-.08,k*.835,.014,.093,.006)
     const z=k*(.61+rand()*.16)
     box(base,i%5?gold:silver,x,.022,z,.018,.009,.063)
     const z0=k*(.3+.21*rand())
     box(base,gold,x,.025,(z+z0)/2,.005,.004,abs(z-z0))
   }
   for(let i=-18;i<=18;i++)box(base,silver,k*1.006,-.081,i*.042,.008,.09,.011)
 }
 for(let i=0;i<72;i++){
   const x=rand()*1.61-.8,z=rand()*1.07-.535
   box(base,obsidian,x,.024,z,.045,.012,.029)
   box(base,copper,x+.028,.027,z,.012,.014,.026)
 }
 // Edge couplers and paired waveguides. The rings and the signal paths
 // are independent spatial curves. The bright pulses advance in arc length.
 box(die,silver,0,-.064,0,1.82,.041,1.419,.012)
 box(die,obsidian,0,-.03,0,1.85,.061,1.438,.014)
 box(die,turq,0,.002,0,1.803,.008,1.40)
 box(die,obsidian,0,.007,0,1.748,.009,1.35)
 const colors=[[1,.262,.053],[1,.584,.085],[.016,.853,1],[.224,.375,1]]
 for(let i=0;i<4;i++){
   const mid=(i-1.5)*.308, col=colors[i]
   const x0=(i%2===0?1:-1)*.218
   const z0=mid
   for(let j of [-1,1]){
     const z=mid+j*.122,edge=(i-1.5)*.183+j*.046
     const pts=[[-1.244,edge],[-.847,edge],[-.716,edge],[-.58,(edge+z)*.5],[-.47,z],[.47,z],[.595,(edge+z)*.5],[.73,edge],[1.145,edge]]
     const path=new T.CatmullRomCurve3(pts.map(([a,c])=>V(a,.052,c)))
     wire(die,silver,path,.014,76)
     const core=path.clone();core.points.forEach(p=>p.y+=.011)
     ribbon(core,.0098,col,3.8)
     for(let k of [-1,1]){
       disk(die,gun,.907*k,.059,edge,.046,.154,true)
       disk(die,gold,.88*k,.059,edge,.047,.06,true)
       disk(die,silver,.979*k,.059,edge,.04,.025,true)
       disk(die,glass,1.099*k,.06,edge,.031,.21,true)
       disk(die,turq,1.154*k,.06,edge,.032,.023,true)
     }
   }
   for(let side of [-1,1]){
      const a=x0*side
      const ring=r=>new T.CatmullRomCurve3(Array.from({length:48},(_,k)=>V(a+r*cos(k*TAU/48),.062,z0+r*sin(k*TAU/48))),true)
      wire(die,gold,ring(.084),.013,56)
      wire(die,silver,ring(.111),.005,64)
      ribbon(ring(.099),.0094,col,side*2)
      disk(die,gun,a,.028,z0,.074,.044)
      disk(die,obsidian,a,.047,z0,.064,.021)
      disk(die,copper,a,.056,z0,.043,.011)
      disk(die,gold,a,.064,z0,.028,.009)
      for(let m=0;m<15;m++){
         const v=m*TAU/15
         put(die,orb,silver,a+.069*cos(v),.065,z0+.069*sin(v),.0058,.0058,.0058)
      }
      for(let m=-4;m<=4;m++){
         box(die,m%2?gold:gun,side*(.41+.018*m),.024,z0,.009,.025,.093)
      }
   }
   const bridge=new T.CatmullRomCurve3([V(-.102,.055,z0),V(0,.055,z0),V(.102,.055,z0)])
   ribbon(bridge,.008,col,1)
 }
 for(let k of [-1,1]){
   for(let i=-15;i<=15;i++){
     const x=i*.054
     box(die,gold,x,.014,k*.658,.032,.018,.072)
     const p=new T.CubicBezierCurve3(V(x,.022,k*.656),V(x,.204,k*.637),V(x*.93,.197,k*.552),V(x*.93,.036,k*.573))
     wire(die,gold,p,.0062,11)
     box(die,i%4?silver:copper,x*.93,.02,k*.574,.029,.022,.023)
   }
 }
 // Transparent upper cladding, perimeter bus and microcontacts.
 box(lid,glass,0,0,0,1.67,.054,1.289,.021)
 for(const k of [-1,1]){
    box(lid,silver,0,-.02,k*.644,1.66,.02,.013)
    box(lid,gold,k*.828,-.02,0,.014,.02,1.295)
    box(lid,gun,0,.031,k*.593,1.597,.012,.055)
    for(let i=-14;i<=14;i++){
       const x=.054*i
       box(lid,i%3===0?gold:silver,x,.043,k*.594,.031,.012,.069)
       const z=.527-rand()*.105
       box(lid,copper,x,.029,k*(.564+z)/2,.005,.005,.564-z)
       disk(lid,gold,x,.032,k*z,.011,.008)
    }
    for(let i=0;i<16;i++){
       const z=(i-7.5)*.062
       box(lid,gun,k*.76,.028,z,.09,.012,.042)
       box(lid,gold,k*.76,.038,z,.054,.012,.03)
       box(lid,gold,k*.688,.03,z,.116,.004,.003)
       disk(lid,silver,k*.631,.035,z,.013,.015)
    }
 }
 for(const lib of meshes.values())for(const [mat,map] of lib)for(const [geo,arr] of map){
    const inst=new T.InstancedMesh(geo,mat,arr.length)
    arr.forEach((x,i)=>inst.setMatrixAt(i,x))
    const host=Array.from(meshes.entries()).find(a=>a[1]===lib)[0]
    host.add(inst)
 }
 for(const [host,lib] of tubes)for(const [mat,parts] of lib){
   host.add(new T.Mesh(mergeGeometries(parts),mat))
   parts.forEach(g=>g.dispose())
 }
 const light=new T.PointLight(0x03cfff,1.18,1.74,2),pink=new T.PointLight(0xff4009,.88,1.4,2)
 carrier.add(light,pink)
 function update(t,u){
   time.value=t
   base.position.y=-.117-.46*u
   die.position.y=.026+.012*u
   lid.position.y=.232+.59*u
   carrier.scale.setScalar(1.027-.069*u)
   light.position.set(.36*sin(1.6*t),.26,.34)
   pink.position.set(.4*cos(1.8*t),.23,-.409)
   pink.intensity=.61+.13*sin(3*t)
   light.intensity=.67+.155*cos(2.4*t)
 }
 update(0,.62)
 return {group,update}
}
