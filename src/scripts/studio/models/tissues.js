import * as T from 'three'
import { edgeTable, triTable } from 'three/addons/objects/MarchingCubes.js'

const { sin, cos, PI, min, max, abs, floor, exp, sqrt } = Math
const tau = 2 * PI
const V = (x=0,y=0,z=0) => new T.Vector3(x,y,z)
const tint = c => c?.isColor ? c : new T.Color(c)
const mix = (a,b,t) => tint(a).clone().lerp(tint(b),t)
const lerp = (a,b,t) => a+(b-a)*t
const spherePoint = (a,z) => {const r=sqrt(max(0,1-z*z)); return V(r*cos(a),r*sin(a),z)}
const frame = n => new T.Quaternion().setFromUnitVectors(V(0,0,1),n.clone().normalize())
const path = (n,fn) => Array.from({length:n+1},(_,i)=>fn(i/n))
const pass = (x,a,b) => {const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
const gaussian = t => exp(-t*t)
const attr = (a,n=3) => new T.Float32BufferAttribute(a,n)

// Studio lighting in view space, with material-specific grain and edge sheen.
// Tiny spherical structures use depth-correct ray/sphere intersections.
const vertexShader = /* glsl */ `
attribute vec3 dye;
attribute float gloss;
varying vec3 albedo,localP,norm,eye;
varying float shine;
#ifdef SPHERES
  attribute vec4 centre;
  varying vec3 sphere;
  varying vec3 project;
#endif
void main(){
  #ifdef SPHERES
    localP=centre.xyz;
  #else
    localP=position;
  #endif
  vec4 p=modelViewMatrix*vec4(localP,1.);
  #ifdef SPHERES
    float r=centre.w*length(modelViewMatrix[0].xyz);
    sphere=p.xyz/r;
    project=vec3(r,projectionMatrix[2].z,projectionMatrix[3].z);
    p.xy+=position.xy*r*1.1*length(p.xyz)/max(.01,-p.z);
  #endif
  albedo=dye;
  shine=gloss;
  norm=normalMatrix*normal;
  eye=-p.xyz;
  gl_Position=projectionMatrix*p;
}`

const fragmentShader = /* glsl */ `
varying vec3 albedo,localP,norm,eye;
varying float shine;
#ifdef SPHERES
  varying vec3 sphere;
  varying vec3 project;
#endif
float hash(vec3 p){
  p=fract(p*vec3(.1031,.1030,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
float sat(float t){return clamp(t,0.,1.);}
void main(){
  vec3 v=normalize(eye);
  #ifdef SPHERES
    vec3 h=v*dot(v,sphere)-sphere;
    float f=1.-dot(h,h);
    if(f<0.)discard;
    vec3 n=h+v*sqrt(f);
    float z=(sphere.z+n.z)*project.x;
    gl_FragDepth=.5-.5*(project.y+project.z/z);
    vec3 q=localP+n*project.x;
  #else
    vec3 n=normalize(norm);
    if(dot(v,n)<0.)n=-n;
    vec3 q=localP;
  #endif
  float grain=hash(floor(q*275.))-.5;
  float rough=1.-min(1.,shine);
  float brush=sin(dot(q,vec3(72.,86.,73.))+sin(34.*q.y))*sin(dot(q,vec3(-55.,50.,131.)));
  vec3 b=normalize(n+(.028+.086*rough)*vec3(grain,brush*.65,-grain));
  vec3 k=normalize(vec3(-.55,.78,.63));
  vec3 r=normalize(vec3(.86,.54,-.66));
  vec3 l=normalize(vec3(-.62,-.93,-.14));
  vec3 key=vec3(1.06,1.,.95);
  vec3 fill=vec3(.36,.61,1.);
  float wrap=sat(.40+.60*dot(k,b));
  float side=sat(dot(r,b));
  float bounce=sat(dot(l,b));
  float edge=pow(1.-sat(dot(n,v)),2.4);
  vec3 refl=reflect(-v,b);
  float spec=pow(sat(dot(refl,k)),19.+36.*shine)+.8*pow(sat(dot(refl,r)),23.)+.35*pow(sat(dot(refl,l)),33.);
  vec3 light=vec3(.186,.20,.236)+key*wrap*wrap*1.1+fill*(side*.88+bounce*.53)+edge*.34;
  vec3 col=albedo*(light+max(0.,shine-1.)*.63);
  float occ=sat(.29+dot(albedo,vec3(.51,.95,.43)));
  col+=occ*(vec3(1.,.96,.95)*spec*(.1+.46*shine)+fill*edge*(.07+.48*side+.09*shine));
  col*=1.+grain*(.106+rough*.19)+brush*rough*.056;
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
}`

function scene(seed) {
  const group = new T.Group()
  const rng = () => ((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const delta = s => (rng()*2-1)*s
  const jitter = s => V(delta(s),delta(s),delta(s))
  const pos=[],rgb=[],sh=[],ind=[],centres=[],tones=[],reflect=[]
  function bead(p,r,c,ao=1,s=.6) {
    const col=tint(c)
    centres.push(p.x,p.y,p.z,r)
    tones.push(col.r*ao,col.g*ao,col.b*ao)
    reflect.push(s)
  }
  function surface(m,n,fn) {
    const start=pos.length/3
    for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){
      const [p,c,ao=1,s=.5]=fn(i/m,j/n,i,j)
      const col=tint(c)
      pos.push(p.x,p.y,p.z)
      rgb.push(col.r*ao,col.g*ao,col.b*ao)
      sh.push(s)
      if(i<m&&j<n){
        const a=start+i*(n+1)+j,b=a+n+1
        ind.push(a,b,a+1,b,b+1,a+1)
      }
    }
  }
  // Parallel-transport frames keep helices and tapered fibres smooth through inflections.
  function cord(points,radius,color,ao=1,finish=.6,sides=6,aspect=1) {
    let lateral,normal,centre,c,r
    surface(points.length-1,sides,(t,s,i,j)=>{
      if(j===0){
        centre=points[i]
        const dir=points[min(i+1,points.length-1)].clone().sub(points[max(0,i-1)]).normalize()
        if(!lateral) lateral=abs(dir.x)>.9?V(0,1,0):V(1,0,0)
        normal=V().crossVectors(dir,lateral).normalize()
        lateral=V().crossVectors(normal,dir)
        r=typeof radius==='function'?radius(t):radius
        c=typeof color==='function'?color(t):color
      }
      return [centre.clone().addScaledVector(lateral,cos(tau*s)*r).addScaledVector(normal,sin(tau*s)*r*aspect),c,ao,finish]
    })
  }
  function mesh(geometry,name,dots=false) {
    const shader=new T.ShaderMaterial({
      vertexShader,fragmentShader,side:dots?T.FrontSide:T.DoubleSide,
      defines:dots?{SPHERES:1}:{}
    })
    const shape=new T.Mesh(geometry,shader)
    shape.name=name
    group.add(shape)
  }
  function finish() {
    if(pos.length){
      const geometry=new T.BufferGeometry()
      geometry.setAttribute('position',attr(pos))
      geometry.setAttribute('dye',attr(rgb))
      geometry.setAttribute('gloss',attr(sh,1))
      geometry.setIndex(ind)
      geometry.computeVertexNormals()
      mesh(geometry,'Continuous surfaces')
    }
    if(centres.length){
      const geometry=new T.InstancedBufferGeometry()
      geometry.setAttribute('position',attr([-1,-1,0,1,-1,0,1,1,0,-1,1,0]))
      geometry.setAttribute('normal',attr([0,0,1,0,0,1,0,0,1,0,0,1]))
      geometry.setIndex([0,1,2,0,2,3])
      geometry.instanceCount=centres.length/4
      geometry.boundingBox=new T.Box3()
      for(let i=0;i<centres.length;i+=4){
        const p=V().fromArray(centres,i),r=centres[i+3]
        geometry.boundingBox.expandByPoint(p.clone().addScalar(r)).expandByPoint(p.addScalar(-r))
      }
      geometry.boundingSphere=geometry.boundingBox.getBoundingSphere(new T.Sphere())
      for(const [key,array,width] of [['centre',centres,4],['dye',tones,3],['gloss',reflect,1]])
        geometry.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(array),width))
      mesh(geometry,'Molecular and cellular detail',true)
    }
    return group
  }
  return {group,rng,delta,jitter,bead,surface,cord,mesh,finish}
}

// Short folded alpha helices with rounded ribbon edges.
function helix(g,a,b,r,turns,phase,c,ao=1){
  const v=b.clone().sub(a),q=frame(v)
  const loc=(t,phi)=>{
    const u=phase+turns*tau*t
    const d=r*(.74+.15*cos(phi))
    return V(cos(u)*d,sin(u)*d,.33*r*sin(phi)).applyQuaternion(q).add(a).addScaledVector(v,t)
  }
  g.surface(Math.ceil(14*turns),6,(t,p)=>[loc(t,p*tau),mix(c,0xffffff,.12*(.5+.5*cos(p*tau))),ao,.44])
  g.cord(path(Math.ceil(12*turns),t=>loc(t,0)),r*.055,mix(c,0xffffff,.27),ao,.52,4)
  return [loc(0,0),loc(1,0)]
}

function vesicle(g){
  const {rng,bead,cord,delta,jitter}=g
  g.group.name='Extracellular vesicle in section'
  // Open a cap on the near hemisphere. Only the curved membrane is cut.
  const cut=.203
  const orient=frame(V(.353,.34,.9))
  const dir=(phi,h)=>spherePoint(phi,h).applyQuaternion(orient)
  const pos=(d,r)=>d.clone().multiplyScalar(r*(1+.015*sin(4*d.y+2*d.z)*cos(6*d.x)+.009*sin(8*d.x+7*d.z)))
  for(const inner of [false,true]){
    const r=inner?.972:1.12
    g.surface(144,64,(t,s)=>{
      const d=dir(t*tau,lerp(-1,cut,s))
      return [pos(d,r),inner?0x142364:0x55299d,inner?.50:.9,.3]
    })
    const total=inner?4140:5210
    for(let i=0;i<total;i++){
      const d=dir(i*2.3999632+delta(.003),lerp(-1,cut-.025,(i+.5)/total))
      const shade=.53+.45*(d.z+1)*.5
      const col=inner?mix(0x1750af,0x9d75ec,rng()):mix(0x592cb4,0xce8afa,rng()*.95)
      bead(pos(d,r+(inner?-.012:.01)),.022+.006*rng(),col,inner?.53*shade:shade,.7)
    }
  }
  // At the cut edge, individual lipid tails meet in the hydrophobic core.
  for(let j=0;j<116;j++){
    const a=tau*j/116
    const d=dir(a,cut)
    for(const s of [-1,1]){
      const head=pos(d,1.047+s*.087)
      bead(head,.03,s===1?0xe0a1ff:0x95ccff,1,.66)
      for(const t of [-1,1]){
        const end=pos(dir(a+t*.012,cut+.008),1.047+s*.005)
        cord([head,head.clone().lerp(end,.44).add(jitter(.005)),end],.0095,s===1?0x9954de:0x688ae1,.87,.4,5)
      }
    }
  }
  // Surface complexes are compact bundles, with irregular short, branched sugars.
  for(let i=0;i<60;i++){
    const n=dir(i*2.3999632,lerp(-.99,cut-.092,(i+.5)/60))
    const q=frame(n)
    const from=pos(n,1.129)
    const local=(x,y,z)=>V(x,y,z).applyQuaternion(q).add(from)
    const color=mix(0x1564ad,0x28e3df,rng())
    const radius=.033+rng()*.047
    for(let j=0;j<32;j++){
      const u=spherePoint(j*2.3999632,(j+.5)/16-1)
      bead(local(u.x*radius,u.y*radius*.72,u.z*radius*1.2+.012),.016+rng()*.017,mix(color,0xa7edff,rng()*.28),.93,.52)
    }
    if(rng()<.19)continue
    const height=.099+rng()*.125
    const bend=delta(.07)
    const leg=local(bend*.6,.012,height*.72)
    const fork=local(bend,delta(.024),height)
    cord([from,local(-.012,-.01,height*.38),leg,fork],.0125,0x58c6ef,1,.54)
    bead(leg,.021,0x7ab7e6)
    bead(fork,.022,0x79e4ef)
    for(const s of [-1,1]){
      const c=local(bend+s*.04,delta(.04),height+.033)
      const p=local(bend+s*(.044+rng()*.04),delta(.05),height+.060+rng()*.04)
      cord([fork,c,p],.011,0x63dfe4,1,.54)
      bead(c,.021,0x27bfeb)
      bead(p,.023+rng()*.008,i%3===0?0xff8860:0xfcbd53,1,1.01)
    }
  }
  // Distributed protein domains and their folded backbones occupy the inner lumen.
  const domains=[
    [-.45,.23,.03,.337,0x1686dd],[.025,.465,-.11,.307,0x566ad7],
    [.405,.24,.103,.275,0x16acae],[.34,-.36,-.10,.32,0x385bee],
    [-.19,-.46,.045,.266,0x1684db],[-.02,.01,-.48,.35,0x125796],
    [-.52,-.22,-.38,.22,0x1859a0],[.61,-.04,-.36,.19,0x1286a0]
  ]
  for(const [x,y,z,r,col] of domains){
    const core=V(x,y,z)
    const fold=frame(jitter(1))
    const knots=[]
    for(let k=0;k<5;k++){
      const a=tau*k/5
      const p=V(cos(a)*r*.56,sin(a)*r*.56,0)
      const end=s=>V(delta(.022),delta(.022),s*r*.61).add(p).applyQuaternion(fold).add(core)
      const [start,stop]=helix(g,end(k%2?1:-1),end(k%2?-1:1),r*.42,3.65,a,mix(col,0x83faff,k*.089),.9)
      knots.push(start,stop)
      if(k) cord([knots[2*k-1],knots[2*k-1].clone().lerp(start,.5).add(jitter(.036)),start],.016,col)
    }
    for(let k=0;k<123;k++){
      const d=spherePoint(k*2.3999632,2*(k+.5)/123-1)
      const s=.48+.4*rng()
      bead(d.clone().multiplyScalar(r*s).add(core),r*(.045+.12*rng()),mix(col,0x78dcff,rng()*.4),.6+s*.32,.46)
    }
  }
  // Single-stranded cargo shown as corrugated coral strands, each with short base branches.
  const strands=[
    [[-.59,-.30,.18],[-.40,-.14,.42],[-.46,.23,.41],[-.13,.21,.51],[.02,-.04,.42],[-.063,-.19,.425],[-.25,-.08,.43],[-.33,.036,.5]],
    [[.11,.60,.31],[.28,.44,.45],[.53,.39,.36],[.59,.092,.38],[.36,.016,.41],[.26,-.28,.35],[.39,-.43,.36],[.56,-.34,.24]],
    [[-.43,-.53,.245],[-.20,-.49,.39],[0,-.59,.24],[.09,-.3,.22],[.15,-.11,.09],[.01,.18,.07],[-.10,.31,-.08]]
  ]
  strands.forEach((control,index)=>{
    const curve=new T.CatmullRomCurve3(control.map(p=>V(...p)))
    const pts=path(170,t=>curve.getPointAt(t).add(V(.015*sin(78*t),.015*cos(78*t),.02*sin(102*t))))
    cord(pts,.021,index===1?0xff7533:0xff402b,1,.66)
    for(let i=0;i<pts.length;i+=3){
      const p=pts[i]
      const branch=p.clone().addScaledVector(spherePoint(i*.58,.35),.053)
      bead(p,.026,0xff563c,1,.87)
      cord([p,branch],.011,0xff943e,1,.5,5)
      bead(branch,.014,i%2===0?0xffbf67:0xff754a,1,1)
    }
  })
  for(let i=0;i<690;i++){
    const d=spherePoint(i*2.3999632,lerp(-1,.38,rng()))
    bead(pos(d,.65+rng()*.23),.005+rng()*.015,i%7===0?0xffba56:0x4ccced,.79,.82)
  }
}


function lipidSlab(g){
  const {rng,delta,bead,cord}=g
  g.group.name='Lipid bilayer and transmembrane pore'
  // y is the membrane normal, with independent tail kinks for both leaflets.
  const wave=(x,z)=>.064*sin(4*x+1.3*z)+.039*sin(5*z-2*x)-.077*gaussian(2*x)
  const wall=(x,z,t)=>V(x,t+wave(x,z),z)
  const centerX=.106
  for(let j=0;j<19;j++)for(let i=0;i<29;i++){
    const x=(i-14)*.087+(j%2-.5)*.044
    const z=(j-9)*.077
    if((x-centerX)**2+z*z<.389**2)continue
    for(const s of [-1,1]){
      const a=x+delta(.005),b=z+delta(.005)
      const p=wall(a,b,s*(.212+delta(.007)))
      const edge=max(abs(x)/1.29,abs(z)/.692)
      const head=mix(s===1?0x156bea:0x224bc2,s===1?0x73f9fc:0x49b4ff,rng()*.82)
      bead(p,.041+rng()*.005,head,1,.95)
      bead(p.clone().add(V(0,-s*.042,0)),.024,0x2a79bf,.83,.42)
      const angle=delta(1.35)
      for(const k of [-1,1]){
        const dx=k*.018*cos(angle),dz=k*.018*sin(angle)
        const sway=delta(.011)
        const line=path(5,t=>wall(
          a+dx+sin(t*PI)*sway+.0055*sin(4.5*PI*t),
          b+dz-.006*sin(4.5*PI*t)+.022*max(0,t-.5),
          s*(.176-.16*t)
        ))
        const c=mix(0xf28532,0xffcb65,rng())
        cord(line,.0115,c,.55+.4*edge,.32,4)
        bead(line[5],.0125,c,.58+.36*edge,.38)
      }
    }
  }
  // Compact helical assembly surrounding an aqueous lumen.
  const strand=(t,r,y)=>wall(centerX+r*cos(t),r*sin(t),y)
  for(let j=0;j<11;j++){
    const a=tau*j/11
    const lower=strand(a-.13,.29,-.382+delta(.035))
    const upper=strand(a+.23,.32,.441+delta(.082))
    const col=mix(0x9525a0,0xff6165,rng())
    helix(g,lower,upper,.105,5.72,a,col)
    const innerBottom=strand(a,.187,-.389)
    const innerTop=strand(a+.32,.205,.399)
    helix(g,innerBottom,innerTop,.066,6.7,a,mix(0x5b238c,0xef447d,rng()),.82)
    const bridge=path(19,t=>upper.clone().lerp(innerTop,t).add(V(.015*cos(8*t),.049*sin(t*PI),.03*sin(t*tau))))
    cord(bridge,.026,0xff6778,1,.65)
    const loop=path(19,t=>lower.clone().lerp(innerBottom,t).add(V(.026*sin(t*tau),-.05*sin(t*PI),.022*cos(10*t))))
    cord(loop,.029,0x971b78,.8,.52)
    for(let i=0;i<83;i++){
      const y=delta(.415)
      const r=.28+.102*sin(i*1.241)+delta(.015)
      const p=strand(a+delta(.23)+y*.38,r,y)
      bead(p,.013+.029*rng(),mix(col,0xffac7e,rng()*.45),.92,.51)
    }
  }
  const trail=[[-.069,.923,.014],[.073,.738,.01],[-.015,.562,.01],[.007,.262,.005],[-.015,-.506,-.04],[.039,-.729,.09]]
  for(const [x,y,z] of trail){
    const p=V(centerX+x,y,z)
    bead(p,.055,0xffbb23,1,1.63)
    for(let i=0;i<6;i++) bead(p.clone().addScaledVector(spherePoint(i*tau/6,delta(.6)),.084),.012,0xffe77c,.8,1)
  }
  for(let i=0;i<11;i++){
    const x=(i%2?1:-1)*(.56+rng()*.59)
    const z=delta(.59),h=.385+delta(.05)
    const twig=[wall(x,z,.19),wall(x+.015,z+.044,.28),wall(x-.042,z+.032,h)]
    cord(twig,.015,0x76dcdf,1,.5)
    for(const s of [-1,1]){
      const arc=[twig[2],wall(x+s*.047,z+.052,h+.052),wall(x+s*.073,z+.011,h+.100)]
      cord(arc,.012,0x7ecad2,.88,.38)
      arc.forEach((p,k)=>bead(p,.027,k===2?0x77f7c8:0x41cabe,.95,.63))
    }
  }
  g.group.rotation.set(.558,.371,-.073)
}


// Indexed isosurface, one vertex per crossed edge. The scalar field blends
// a directional trabecular network with the dense caps on a cut section.
function trabeculae(g){
  const nx=93,ny=59,nz=49,sz=nx*ny,vol=sz*nz,unit=.026
  const field=new Float32Array(vol).fill(-.1)
  const {rng,delta}=g
  g.group.name='Trabecular bone with cortical margins'
  const waves=[]
  for(let i=0;i<18;i++){
    const dir=spherePoint(i*2.3999632,(i+.3)/9-1).multiplyScalar(15+rng()*17)
    dir.y*=.818
    waves.push([dir.x,dir.y,dir.z,rng()*tau])
  }
  const top=(x,z)=>.564+.041*sin(4*x+z)+.015*sin(13*x-4*z)+.011*cos(11*z)
  const low=(x,z)=>-.569+.014*cos(7*x-z)+.011*sin(16*z)
  const smax=(a,b,h)=>max(a,b)+max(0,h-abs(a-b))**2/(4*h)
  const tunnels=[]
  for(let i=0;i<25;i++)tunnels.push([delta(1.07),delta(.481),.017+rng()*.037])
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){
    const x=(i-46)*unit,y=(j-29)*unit,z=(k-24)*unit
    const u=top(x,z)-y, l=y-low(x,z)
    const edge=min(1.126-abs(x),.533-abs(z),u,l)
    if(edge<-.046)continue
    const a=x+.028*sin(8*y-6*z)+.018*cos(13*x+15*y)
    const b=y+.029*cos(7*x+5*z)+.014*sin(20*z-10*y)
    const c=z+.034*cos(10*x-9*y)+.016*sin(11*x+11*y)
    let network=0
    for(let w=0;w<waves.length;w++){
      const v=waves[w]
      network+=sin(a*v[0]+b*v[1]+c*v[2]+v[3])
    }
    const pores=network*.013-.016+.007*sin(8*x+y)+.004*sin(53*x+15*y)*cos(37*y+66*z)
    let cap=.083+.016*sin(12*x+6*z)-u
    if(u<.17){
      for(const [cx,cz,r] of tunnels){
        const dx=x-cx+.19*u,dz=z-cz-.085*u
        if(abs(dx)<.121&&abs(dz)<.121)cap=min(cap,sqrt(dx*dx+dz*dz)-r)
      }
    }
    const bone=smax(max(cap,.054-l),pores,.027)
    field[i+j*nx+k*sz]=min(edge,bone)
  }
  // Retain the connected specimen, dropping isolated enclosed islands.
  const seen=new Uint8Array(vol),queue=new Int32Array(vol)
  const around=[1,-1,nx,-nx,sz,-sz]
  let biggest=[]
  for(let a=0;a<vol;a++)if(field[a]>0&&!seen[a]){
    queue[0]=a
    seen[a]=1
    let end=1
    for(let head=0;head<end;head++){
      const v=queue[head]
      for(const offset of around){
        const b=v+offset
        if(field[b]>0&&!seen[b]){queue[end++]=b;seen[b]=1}
      }
    }
    if(end>biggest.length)biggest=queue.slice(0,end)
  }
  seen.fill(0)
  for(let i=0;i<biggest.length;i++)seen[biggest[i]]=1
  for(let i=0;i<vol;i++)if(!seen[i]&&field[i]>0)field[i]=-.02

  // Integral of the solid volume for multi-scale cavity contrast.
  const solid=new Int32Array(vol)
  for(let k=1;k<nz;k++)for(let j=1;j<ny;j++){
    let sum=0
    for(let i=1;i<nx;i++){
      const q=i+j*nx+k*sz
      sum+=seen[q]
      solid[q]=sum+solid[q-nx]+solid[q-sz]-solid[q-nx-sz]
    }
  }
  function occupied(i,j,k,r){
    const a=max(0,i-r-1), b=min(nx-1,i+r)
    const c=max(0,j-r-1)*nx, d=min(ny-1,j+r)*nx
    const e=max(0,k-r-1)*sz, f=min(nz-1,k+r)*sz
    return (solid[b+d+f]-solid[a+d+f]-solid[b+c+f]-solid[b+d+e]+
      solid[a+c+f]+solid[b+c+e]+solid[a+d+e]-solid[a+c+e])/((2*r+1)**3)
  }

  const slots=new Int32Array(vol*3).fill(-1), edgeIndex=new Int32Array(12)
  const offsets=[0,1,1+nx,nx,sz,sz+1,sz+nx+1,sz+nx]
  const edgeStart=[0,1,3,0,4,5,7,4,0,1,2,3]
  const edgeAxis=[0,1,0,1,0,1,0,1,2,2,2,2]
  const steps=[1,nx,sz]
  const pos=[],rgb=[],gloss=[],idx=[]
  const ivory=tint(0xffda99),ochre=tint(0xba7040)
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
    const a=i+j*nx+k*sz
    let mask=0
    for(let v=0;v<8;v++)if(field[a+offsets[v]]>0)mask|=1<<v
    const edges=edgeTable[mask]
    if(!edges)continue
    for(let v=0;v<12;v++)if(edges&(1<<v)){
      const axis=edgeAxis[v],point=a+offsets[edgeStart[v]],address=3*point+axis
      if(slots[address]<0) {
        slots[address]=pos.length/3
        const t=field[point]/(field[point]-field[point+steps[axis]])
        const px=point%nx+(axis===0?t:0),py=floor(point/nx)%ny+(axis===1?t:0),pz=floor(point/sz)+(axis===2?t:0)
        const x=(px-46)*unit,y=(py-29)*unit,z=(pz-24)*unit
        pos.push(x,y,z)
        const near=occupied(floor(px+.5),floor(py+.5),floor(pz+.5),3)
        const far=occupied(floor(px+.5),floor(py+.5),floor(pz+.5),8)
        const depth=min(.533-abs(z),1.126-abs(x),top(x,z)-y,y-low(x,z))
        const w=pass(depth,.015,.29)
        const exposure=pass(.54-near*.5-far*.5,0,.32)
        const shade=(.11+.83*exposure+.22*(1-w))*(1-.73*w)
        const f=pass(1.-w*.60-near*.6+delta(.068),.15,.96)
        rgb.push(lerp(ochre.r,ivory.r,f)*shade,lerp(ochre.g,ivory.g,f)*shade,lerp(ochre.b,ivory.b,f)*shade)
        gloss.push(.13)
      }
      edgeIndex[v]=slots[address]
    }
    const base=mask*16
    for(let s=0;triTable[base+s]!==-1;s++)idx.push(edgeIndex[triTable[base+s]])
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',attr(pos))
  geometry.setAttribute('dye',attr(rgb))
  geometry.setAttribute('gloss',attr(gloss,1))
  geometry.setIndex(idx)
  geometry.computeVertexNormals()
  g.mesh(geometry,'Interconnected trabeculae')
  g.group.rotation.set(.25,-.39,.036)
}


function skin(g){
  const {bead,surface,cord,delta,rng}=g
  const X=1.155,Z=.479
  g.group.name='Healing wound in section'
  // The front plane cuts through a shallow wound extending onto the upper surface.
  const distance=(x,z)=>Math.hypot((x+.058+.022*sin(z*13))/.47,(z-.33)/.61)+.023*sin(34*x+11*z)
  const top=(x,z)=>{
    const d=distance(x,z)
    return .527+.014*cos(13*x+4*z)+.007*sin(z*39+11*x)+.039*gaussian((d-1)*6)-
      .247*(1-pass(d,.26,1.05))+.006*sin(77*x-13*z)*sin(53*z)
  }
  function heights(x,z) {
    const y=top(x,z)
    const d=distance(x,z)
    const skin=pass(d,.55+.23*x,1)
    const ridges=.021*cos(34*x+12*z)+.016*sin(71*x-8*z)
    const base=y-(.131+ridges)*skin
    return [-.615,-.29+.033*sin(10*x+6*z),base-.021*skin,base,y-.039*skin,y-.015*skin,y]
  }
  const colors=[0xffaf32,0xf6a88a,0xce4150,0xf26b67,0xf79870,0xffbb84]
  const walls=[
    [t=>[X*(2*t-1),Z],138],[t=>[X*(2*t-1),-Z],138],
    [t=>[-X,Z*(2*t-1)],54],[t=>[X,Z*(2*t-1)],54]
  ]
  for(const [edge,n] of walls)for(let layer=0;layer<6;layer++){
    let x,z,b,d
    surface(n,layer===1?26:4,(t,u,i,j)=>{
      if(!j){[x,z]=edge(t);b=heights(x,z);d=distance(x,z)}
      const y=lerp(b[layer],b[layer+1],u)
      const wound=(1-pass(d,.44,1.075))*pass(y,.03,.34)
      const c=layer===1?mix(colors[layer],0xb6273f,wound):colors[layer]
      const ao=(layer===0?.68:layer===2?.81:1)+delta(.045)-.16*gaussian((u-1)*6)
      return [V(x,y,z),c,ao,.18]
    })
  }
  surface(148,69,(u,v)=>{
    const x=(2*u-1)*X,z=(2*v-1)*Z
    const d=distance(x,z)
    const crust=mix(0x9c2033,0xe54343,rng())
    const dermis=mix(0xf1885a,0xffc48c,.65+.24*sin(8*x+6*z))
    const c=mix(dermis,crust,1-pass(d,.77,1.09))
    return [V(x,top(x,z),z),c,.92+delta(.074),.25]
  })
  surface(8,3,(u,v)=>[V(X*(2*u-1),-.615,Z*(2*v-1)),0xe47a23,.74,.17])
  // Subcutaneous adipose lobules across the anterior, lateral and posterior faces.
  for(const s of [-1,1]) {
    for(let row=0;row<3;row++){
      for(let n=0;n<22;n++){
        const x=-1.084+n*.1035+(row%2*.043-.022)+delta(.013)
        const y=-.55+.104*row+delta(.022)+row*.014*sin(10*x+4*s)
        const c=mix(0xff8820,0xffdf54,.16+.77*rng())
        const p=V(x,y,s*(Z-.008))
        const radius=.052+rng()*.025
        bead(p,radius,c,.95,.32)
        for(let j=0;j<7;j++)bead(p.clone().addScaledVector(spherePoint(tau*j/7,.18*s),radius*.85),.018,c,.91,.32)
      }
      for(let n=0;n<9;n++){
        const z=-.41+n*.102+.014*(row%2)
        const y=-.557+.103*row+delta(.018)
        bead(V(X*s,y,z),.056+rng()*.018,mix(0xff9f27,0xffdd61,rng()),.89,.37)
      }
    }
  }
  // Fine collagen fibres in the stroma follow the surface of the section.
  for(let i=0;i<162;i++){
    const x=delta(1.042),y=-.245+rng()*.567
    const h=.036+rng()*.065
    const line=path(8,t=>V(x+(t*2-1)*h,y+sin(t*tau+i)*.007+.008*t,Z+.0002))
    if(line.some(p=>p.y>top(p.x,Z)-.133))continue
    cord(line,t=>.001+.002*sin(t*PI),i%2?0xffc4a1:0xe67865,.88,.08,4)
  }
  // Granulation in the wound bed, with shallow surface scalloping.
  for(let i=0;i<1810;i++){
    const x=delta(.455)-.053,z=delta(.366)+.098
    const d=distance(x,z)
    if(d>.87)continue
    const p=V(x,top(x,z),z)
    const radius=.006+.018*rng()
    bead(p,radius,mix(0x91202b,0xff7459,rng()),.93,.54)
    if(i%6===0)bead(V(x,top(x,Z)-.008-.081*rng(),Z),.005+.012*rng(),0xff846b,.76,.34)
  }
  for(let i=0;i<103;i++){
    const x=delta(X-.036),z=delta(Z-.04)
    if(distance(x,z)<1.08)continue
    bead(V(x,top(x,z)-.001,z),.005+.008*rng(),0xc76042,.86,.15)
  }
  // Arteriolar and venous branches rise from the deeper dermal plexus.
  for(const s of [-1,1]){
    const col=s===1?0xd61d32:0x3e63c9
    const base=x=>-.222+.03*s+.024*sin(9*x+.9*s)+.02*cos(7*x)
    const main=path(95,t=>V(2.26*t-1.13,base(2.26*t-1.13),Z+.025))
    cord(main,.019,col,1,.55,9)
    for(let i=0;i<6;i++){
      const x=-1.02+i*.378+.036*s
      const tip=x+delta(.09)
      const stop=min(.25,top(tip,Z)-.129)
      const trunk=path(21,t=>V(lerp(x,tip,t)+.023*sin(t*9+i)*sin(PI*t),lerp(base(x),stop-.094,t),Z+.018))
      cord(trunk,t=>lerp(.014,.0068,t),col,.95,.5)
      for(let j=0;j<4;j++){
        const p=trunk[8+j*4],x2=max(-1.117,min(1.117,p.x+(.06+delta(.045))*(j%2?1:-1)))
        const y2=min(p.y+.096+delta(.035),top(x2,Z)-.099)
        const branch=path(11,t=>V(lerp(p.x,x2,t)+.012*sin(10*t)*sin(PI*t),lerp(p.y,y2,t),Z+.018))
        cord(branch,t=>lerp(.007,.003,t),col,.96,.5,5)
        const a=branch.at(-1)
        for(const sign of [-1,1]){
          const end=path(6,t=>V(a.x+sign*t*.024+.007*sin(t*tau),a.y+t*.029,Z+.018))
          cord(end,t=>lerp(.0035,.001,t),col,.95,.42,4)
        }
      }
    }
  }
  // Two oblique hair shafts terminate in follicular bulbs above the fat layer.
  for(const s of [-1,1]){
    const x=s===1?.79:-.94
    const follicle=t=>V(x-s*.033+s*.146*t*t,-.09+t*(top(x+s*.113,Z)+.09),Z+.047)
    const line=path(22,follicle)
    cord(line,t=>.047+.032*gaussian(t*7),0x9f3542,.93,.36,10)
    bead(line[0],.077,0xba4b45,.93,.37)
    const inner=line.map(p=>p.clone().add(V(0,0,.03)))
    cord(inner,.031,0xffb579,.9,.28,8)
    const tip=inner.at(-1)
    const shaft=inner.map(p=>p.clone().add(V(0,0,.019)))
    for(let i=1;i<=11;i++){
      const t=i/11
      shaft.push(V(tip.x+s*.102*t,tip.y+.246*t,tip.z+.019-.12*t*t))
    }
    cord(shaft,t=>.013*(1-.97*t**6),0x432327,.96,.43,8)
    const gland=follicle(.636)
    for(let i=0;i<19;i++)bead(gland.clone().add(V(-s*.066+delta(.028),delta(.054),delta(.029))),.023+rng()*.016,0xffbd57,.91,.32)
  }
  const duct=path(121,t=>{
    const s=pass(t,.74,.47)
    return V(.622+sin(48*t)*(.008+.049*s),-.105+.632*t-.15*sin(PI*t),Z+.044+.033*s*cos(48*t))
  })
  cord(duct,.0115,0xf6c367,.98,.36,6)
  // Continue the branching plexus on the two lateral cuts and the intact rear cut.
  const cuts=[
    (t,y,d)=>V(X+d,y,Z*(1-2*t)),
    (t,y,d)=>V(X*(1-2*t),y,-Z-d),
    (t,y,d)=>V(-X-d,y,Z*(2*t-1))
  ]
  for(const [i,point] of cuts.entries()){
    const n=i===1?8:3
    for(const s of [-1,1]){
      const c=s===1?0xbf1530:0x364db0
      const curve=t=>-.21+.035*s+.016*sin(t*n*3+s)+.01*cos(t*19)
      const trunk=path(10*n,t=>point(t,curve(t),.008))
      cord(trunk,.016,c,.96,.45)
      for(let j=0;j<n;j++){
        const t=(j+.5+s*.082)/n
        const bend=delta(.24)
        const tip=.125+delta(.066)
        const stem=path(16,u=>point(t+(u*bend+.053*sin(10*u+j)*sin(PI*u))/n,lerp(curve(t),tip,u),.008))
        cord(stem,u=>lerp(.012,.005,u),c,.93,.43)
        for(let k=0;k<4;k++){
          const p=stem[k*3+7]
          const w=t+(bend*(.45+k*.16)+(.18+delta(.06))*(k%2?1:-1))/n
          const high=p.y+.079+rng()*.096
          const link=path(10,v=>{
            const q=p.clone().lerp(point(w,high,.008),v)
            q.y+=.013*sin(v*tau)
            return q
          })
          cord(link,v=>lerp(.006,.002,v),c,.86,.37,5)
        }
      }
    }
    for(let j=0;j<9*n;j++){
      const t=.09+.82*rng(),y=-.19+rng()*.498
      cord(path(8,u=>point(t+.09*u,y+.01*cos(7*u+j),.0001)),.002,j%2?0xf67562:0xffd1aa,.97,.18,4)
    }
  }
  g.group.rotation.set(.317,-.379,.031)
}

export function tissues(id){
  const build={C01:vesicle,C02:lipidSlab,C03:trabeculae,C04:skin}[id]
  if(!build)throw new RangeError('Unknown tissue model '+id)
  const g=scene(91751+Number(id.slice(1)))
  build(g)
  return g.finish()
}
