import * as T from 'three'

// An illustrative view of the endomembrane system. The moving section
// intersects the plasma membrane only, leaving the nucleus in section.
const {sin,cos,PI,abs,min,max,acos}=Math
const tau=PI*2
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const mix=(a,b,t)=>new T.Color(a).lerp(new T.Color(b),t)
const polar=(a,b)=>V(cos(a)*sin(b),sin(a)*sin(b),cos(b))
const axis=V(.35,.414,.877).normalize()
const nucleus=V(-.113,.135,.137)
const facing=V(.415,.245,.875).normalize()
const align=n=>new T.Quaternion().setFromUnitVectors(V(0,0,1),n)
const tilt=align(axis),tip=align(facing)
const outer=(d,r=1)=>{
  const {x,y,z}=d
  const f=1+.043*sin(4*x+2*z)*cos(4*y)+.021*cos(7*z-2*y)*sin(5*x)+.009*sin(13*y+3*z)*cos(16*x+5*z)
  return V(1.34*x+.11*y,1.146*y+.064*x,1.058*z).multiplyScalar(r*f)
}
function envelope(d,r=1){
  const k=1+.027*sin(7*d.y+2*d.z)*cos(5*d.x)+.012*cos(13*d.x+9*d.z)*sin(14*d.y)
  return V(.508*d.x+.045*d.y,.462*d.y,.478*d.z).multiplyScalar(k*r).add(nucleus)
}

const vertex=/* glsl */`
attribute vec3 colorant;
attribute vec3 section;
varying vec3 pigment,viewPos,N,P,detail;
varying float distanceBias;
#ifdef PARTICLE
  attribute vec4 sphere;
  varying vec3 centre;
  varying float radius;
  varying vec2 depth;
#endif
void main(){
  #ifdef PARTICLE
    P=sphere.xyz;
  #else
    P=position;
  #endif
  vec4 eye=modelViewMatrix*vec4(P,1.);
  #ifdef PARTICLE
    radius=sphere.w*length(modelViewMatrix[0].xyz);
    centre=eye.xyz/radius;
    depth=vec2(projectionMatrix[2].z,projectionMatrix[3].z);
    eye.xy+=position.xy*radius*1.04*length(eye.xyz)/max(.001,-eye.z);
  #endif
  viewPos=-eye.xyz;
  distanceBias=modelViewMatrix[3].z-eye.z;
  N=normalMatrix*normal;
  pigment=colorant;
  detail=section;
  gl_Position=projectionMatrix*eye;
}`
const fragment=/* glsl */`
varying vec3 pigment,viewPos,N,P,detail;
varying float distanceBias;
uniform float cut,clockTime;
#ifdef PARTICLE
  varying vec3 centre;
  varying float radius;
  varying vec2 depth;
#endif
float hash(vec3 p){
  p=fract(p*.1031);
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
float sat(float x){return clamp(x,0.,1.);}
float beam(vec3 v,vec3 l,float power){return exp2(power*(min(1.,dot(v,l))-1.));}
void main(){
  if(detail.x>cut)discard;
  vec3 v=normalize(viewPos);
  #ifdef PARTICLE
    vec3 h=v*dot(v,centre)-centre;
    float d=1.-dot(h,h);
    if(d<0.)discard;
    vec3 n=h+v*sqrt(d);
    float z=(centre.z+n.z)*radius;
    gl_FragDepth=.5-.5*(depth.x+depth.y/z);
    vec3 q=P+.062*n;
  #else
    vec3 n=normalize(N);
    if(dot(v,n)<0.)n=-n;
    vec3 q=P;
  #endif
  float grain=hash(floor(q*236.))-.5;
  float veins=sin(q.x*61.+5.*cos(15.*q.y+7.*q.z))*sin(53.*q.z-31.*q.y+2.*cos(q.x*26.));
  vec3 b=normalize(n+vec3(grain*.097,veins*.043,grain*.12));
  vec3 key=normalize(vec3(-.58,.73,.46));
  vec3 rim=normalize(vec3(.86,.63,-.58));
  vec3 lower=normalize(vec3(-.57,-.85,-.41));
  vec3 r=reflect(-v,b);
  float edge=pow(1.-sat(dot(v,n)),2.2);
  float soft=sat(.54*dot(b,key)+.46);
  float kick=sat(dot(b,rim));
  float sheen=beam(r,key,62.)+.56*beam(r,rim,43.)+.67*beam(r,lower,65.);
  float glint=.93*sheen+.16*beam(r,key,9.);
  float back=beam(n,lower,4.);
  float glow=detail.z;
  float pulse=1.+.1*sin(clockTime*1.17+3.*P.x+6.*P.y);
  vec3 color=pigment*(.22+soft*soft*1.06+.52*kick+.64*edge+.32*back+pulse*glow);
  color+=vec3(.18,.60,1.)*(.39*kick*kick*edge+.17*back);
  color+=vec3(.88,.96,1.)*(.071*edge+.39*glint);
  color*=detail.y*(1.+.29*grain+.064*veins);
  color*=mix(1.06,.32,smoothstep(-.32,1.14,distanceBias));
  gl_FragColor=vec4(color,1.);
  #include <colorspace_fragment>
}`

// Batched parametric surfaces plus depth-correct sphere impostors for
// ribosomes, transport vesicles and the granular surface of the nucleolus.
function parts(){
  const pos=[],dye=[],info=[],idx=[],balls=[],colors=[],meta=[]
  function bead(p,r,c,ao=1,emission=.05,clip=-2){
    const color=new T.Color(c)
    balls.push(p.x,p.y,p.z,r)
    colors.push(color.r,color.g,color.b)
    meta.push(clip,ao,emission)
  }
  function patch(m,n,fn){
    const base=pos.length/3
    for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){
      const [p,c,ao=1,light=.04,clip=-2]=fn(i/m,j/n)
      const color=new T.Color(c)
      pos.push(p.x,p.y,p.z)
      dye.push(color.r,color.g,color.b)
      info.push(clip,ao,light)
      if(i<m && j<n){
        const k=base+i*(n+1)+j
        idx.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2)
      }
    }
  }
  function tube(path,r,c,ao=1,light=.04,sides=5){
    const a=V(),b=V(),t=V(),m=path.length-1
    patch(m,sides,(u,v)=>{
      const i=Math.round(u*m)
      if(v===0){
        t.subVectors(path[min(i+1,m)],path[max(i-1,0)]).normalize()
        if(i===0)a.set(0,abs(t.y)<.88?1:0,abs(t.y)<.88?0:1)
        a.addScaledVector(t,-a.dot(t)).normalize()
        b.crossVectors(t,a)
      }
      return [path[i].clone().addScaledVector(a,r*cos(v*tau)).addScaledVector(b,r*sin(v*tau)),c,ao,light]
    })
  }
  function mesh(parent,uniforms){
    const g=new T.BufferGeometry()
    for(const [name,array] of [['position',pos],['colorant',dye],['section',info]])
      g.setAttribute(name,new T.Float32BufferAttribute(array,3))
    g.setIndex(idx)
    g.computeVertexNormals()
    const shader={uniforms,vertexShader:vertex,fragmentShader:fragment}
    const sheet=new T.Mesh(g,new T.ShaderMaterial({...shader,side:T.DoubleSide}))
    sheet.name='Endomembranes and cytoskeleton'
    parent.add(sheet)
    const s=new T.InstancedBufferGeometry()
    s.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
    s.setAttribute('normal',new T.Float32BufferAttribute([0,0,1,0,0,1,0,0,1,0,0,1],3))
    s.setIndex([0,1,2,0,2,3])
    for(const [name,array,size] of [['sphere',balls,4],['colorant',colors,3],['section',meta,3]])
      s.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(array),size))
    s.instanceCount=balls.length/4
    const dots=new T.Mesh(s,new T.ShaderMaterial({...shader,defines:{PARTICLE:1}}))
    dots.name='Vesicles and molecular detail'
    dots.frustumCulled=false
    parent.add(dots)
  }
  return {patch,tube,bead,mesh}
}
const path=(n,point)=>Array.from({length:n+1},(_,i)=>point(i/n))
const spiral=(i,total)=>polar(i*2.39996323,acos(1-2*(i+.5)/total))

function plasma(g,rand){
  for(const r of [1,.95]){
    g.patch(168,88,(u,v)=>{
      const d=polar(u*tau,v*PI)
      const marbling=.48+.22*sin(11*d.x+8*d.y)*cos(6*d.z)+.17*sin(24*d.z+11*d.x)*cos(d.y*14)+.11*rand()
      const color=r===1?mix(0x052045,0x00a8a4,marbling):mix(0x030b2f,0x123c70,marbling)
      return [outer(d,r),color,r===1 ? 1 : .46,.09,d.dot(axis)]
    })
  }
  for(let i=0;i<13300;i++){
    const d=spiral(i,13300)
    d.add(V(rand()-.5,rand()-.5,rand()-.5).multiplyScalar(.016)).normalize()
    const t=rand()
    g.bead(outer(d,1.002),.006+.011*rand(),mix(0x033958,0x63ffdc,t*t),.52+.45*rand(),.15,d.dot(axis))
    if(i%39===0){
      const p=outer(d,1.022)
      g.bead(p,.019,mix(0x4fd4c7,0x14538c,t),1,.18,d.dot(axis))
      g.bead(outer(d,1.043),.008,0x65f2ef,.92,.31,d.dot(axis))
    }
  }
}

// A movable band between the inner and outer leaflets seals the section.
function edge(parent,uniforms){
  const n=224,stops=[[.949,0x62e8e4],[.958,0xc6fff0],[.965,0x12acbe],[.983,0x045070],[.991,0x40f3dc],[1.006,0x71ffdf]]
  const m=stops.length,idx=[],tint=[],values=[]
  const p=new T.BufferAttribute(new Float32Array((n+1)*m*3),3)
  for(let i=0;i<=n;i++)for(let j=0;j<m;j++){
    const c=new T.Color(stops[j][1])
    tint.push(c.r,c.g,c.b)
    values.push(-2,.85+.14*cos(i*PI),.43)
    const k=i*m+j
    if(i<n && j<m-1)idx.push(k,k+m,k+1,k+1,k+m,k+m+1)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',p)
  geo.setAttribute('colorant',new T.Float32BufferAttribute(tint,3))
  geo.setAttribute('section',new T.Float32BufferAttribute(values,3))
  geo.setIndex(idx)
  const band=new T.Mesh(geo,new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide}))
  band.frustumCulled=false
  band.name='Plasma membrane · section'
  parent.add(band)
  let last=-1
  return angle=>{
    if(angle===last)return
    last=angle
    band.visible=angle>.004
    uniforms.cut.value=cos(angle)
    for(let i=0;i<=n;i++){
      const d=polar(i*tau/n,angle).applyQuaternion(tilt)
      const v=outer(d)
      stops.forEach(([r],j)=>p.setXYZ(i*m+j,v.x*r,v.y*r,v.z*r))
    }
    p.needsUpdate=true
    geo.computeVertexNormals()
  }
}

function nuclearSection(g,rand){
  const cap=1.055
  const shell=(a,b,r)=>envelope(polar(a,b).applyQuaternion(tip),r)
  for(const r of [1,.939]){
    g.patch(128,58,(u,v)=>{
      const d=polar(u*tau,cap+v*(PI-cap)).applyQuaternion(tip)
      const texture=.48+.21*cos(8*d.x+13*d.z)*sin(19*d.y)+.18*rand()
      const tint=r===1?mix(0x391878,0xdb6eb5,texture):mix(0x261047,0x971249,texture)
      return [envelope(d,r),tint,r===1?1:.77,.11]
    })
    const rim=path(135,t=>shell(t*tau,cap,r))
    g.tube(rim,.008,r===1?0xffb29a:0xff846e,1,.3,7)
  }
  g.patch(136,3,(u,v)=>[shell(u*tau,cap,.938+.062*v),0xed5085,.92,.19])
  // Eightfold pore rosettes sit flush with the nuclear envelope.
  for(let i=0;i<190;i++){
    const d=spiral(i,190)
    if(d.dot(facing)>cos(cap+.083))continue
    const rot=align(d),p=envelope(d)
    g.bead(p,.029,0x38145a,.45)
    const ring=a=>p.clone().add(V(.032*cos(a),.032*sin(a),.009).applyQuaternion(rot))
    g.tube(path(16,t=>ring(t*tau)),.007,0xd8589c,.88,.08)
    for(let j=0;j<8;j++)g.bead(ring(tau*j/8),.011,0xffbcaf,.89,.11)
  }
  for(let i=0;i<1750;i++){
    const d=spiral(i,1750)
    if(d.dot(facing)<cos(cap))g.bead(envelope(d,1.001),.005+rand()*.004,0xff97cf,.5+rand()*.42)
  }
  // A tangle of chromatin inside the section, behind the nucleolus.
  for(let i=0;i<28;i++){
    const a=rand()*tau,s=rand()*tau
    const loop=path(66,t=>{
      const b=a+t*(.75+rand()*.017)+.17*sin(t*16+s)
      const r=.55+.122*sin(11*t+s)+.056*cos(27*t+s)
      const d=V(cos(b)*r,sin(b)*r,.04+.258*sin(a*4)+.083*sin(13*t+a))
      return envelope(d.applyQuaternion(tip))
    })
    const c=mix(0xbb224e,0xff8763,rand())
    g.tube(loop,.008,c,.86,.15)
    loop.forEach((p,j)=>{
      if(j%3===0)g.bead(p,.012+.006*rand(),c,.96,.12)
    })
  }
  const centre=nucleus.clone().add(V(.137,.064,.116))
  const nod=(d,f)=>{
    const r=.203*f*(1+.064*cos(5*d.x-3*d.y)*sin(7*d.z)+.037*cos(14*d.z+7*d.x)*sin(11*d.y))
    return centre.clone().addScaledVector(d,r)
  }
  g.patch(62,32,(u,v)=>[nod(polar(u*tau,v*PI),.965),0xe83212,1,.22])
  for(let i=0;i<2370;i++){
    const d=spiral(i,2370),f=.5+.31*cos(6*d.y+3*d.x)*sin(8*d.z)+.15*rand()
    g.bead(nod(d,1+.058*(rand()-.52)),.006+.011*rand(),mix(0xdf2405,0xff9c27,f),.76+.23*rand(),.27)
    if(i%4===0)g.bead(nod(d,1.092),.004+.005*rand(),0xffbc55,1,.43)
  }
}

// Cisternae use a lenticular cross section with an inflated lip, so they
// have volume from the back and from a grazing angle. Dense ribosomes are
// attached only to the cytosolic surfaces of the rough ER.
function reticulum(g,rand){
  const layers=[
    [.72,2.51,.568],[2.18,4.52,.568],[4.13,5.32,.56],
    [.94,3.78,.658],[3.54,5.37,.655],
    [.71,2.03,.751],[1.85,3.89,.754],[3.94,5.67,.748],
    [1.16,3.33,.847],[3.36,5.25,.843]
  ]
  layers.forEach(([from,to,r],k)=>{
    const phase=k*1.128
    const shape=(t,b)=>{
      const a=from+(to-from)*t
      const edge=sin(PI*t)**.35
      const h=sin(b),w=cos(b)
      const bulge=.88+.155*cos(6*a+phase)
      const depth=.185*edge*h*bulge
      const rim=.021*edge*w*(1+2*h**8)
      const radial=r+rim+.027*sin(6*a+.2*k)+.018*cos(13*a+k*.35)+.21*depth+.018*sin(9*a+6*depth)
      const z=.136+depth+.079*sin(3*a+.43*k)+.027*cos(11*a+phase)
      return V(nucleus.x+radial*cos(a),nucleus.y+.873*radial*sin(a),z)
    }
    const violet=k%3===0?0x6320c6:0x3823bf
    g.patch(58,22,(t,v)=>{
      const h=sin(v*tau)
      const c=mix(violet,0xb79aff,.04+.46*h**8)
      return [shape(t,v*tau),c,.56+.34*h+.10*h*h,.10]
    })
    const rim=path(61,t=>shape(t,PI*.5))
    g.tube(rim,.009,0xc4acff,.96,.30,7)
    for(let i=0;i<(to-from)*113;i++){
      const t=.012+.976*rand(),b=rand()*tau
      const p=shape(t,b)
      const tint=mix(0x9585fc,0xf3c7ff,rand())
      g.bead(p,.009+.005*rand(),tint,.56+.35*sin(b)+.12,.11)
    }
  })
}

function golgi(g,rand){
  for(let i=0;i<6;i++){
    const s=i-2.5
    const shape=(t,a)=>{
      const y=(t*2-1)*(.362-.012*s+.026*sin(i*3.1+2))+.026*cos(i*3)
      const end=sin(t*PI)**.31
      const w=cos(a),h=sin(a)
      const z=h*end*(.146+.025*cos(7*t+i))+.027*sin(9*t+.32*i)
      const x=.77+.059*s-.59*y*y+.014*cos(12*t+.4*s)+.026*sin(5*t-.64)
      const thick=.0195*w*end*(1+2.25*h**8+.85*cos(t*PI)**8)
      return V(x+thick-.14*z-.064*y,-.143+y+.018*s+.008*cos(13*z+i),.232+z-.024*s-.16*y)
    }
    const base=mix(0xff6414,0xffb226,i/5)
    g.patch(50,22,(t,v)=>{
      const h=sin(v*tau)
      return [shape(t,v*tau),mix(base,0xffcf52,.25*h**8),.62+.41*h,.12]
    })
    g.tube(path(50,t=>shape(t,PI/2)),.0085,0xffb658,1,.34)
    for(let j=0;j<2;j++){
      const p=shape(j,0)
      g.bead(p,.033,base,1,.14)
      for(let a=0;a<6;a++){
        const offset=V((rand()-.5)*.16,(j?1:-1)*(.042+(j ? .194 : .117)*rand()),.116*(rand()-.5))
        g.bead(p.clone().add(offset),.011+.023*rand(),base,.91,.28)
      }
    }
  }
}

function cortex(g,rand){
  // A cortical network and longer fibre bundles receding into the section.
  for(let i=0;i<98;i++){
    const phi=rand()*tau,s=rand()*tau
    const arc=.33+rand()*1.03,depth=rand()*.32
    const r=.87+rand()*.06
    const line=path(27,t=>{
      const d=polar(phi+t*arc,1.559+depth+.121*sin(6*t+s)).applyQuaternion(tilt)
      return outer(d,r-.046*sin(PI*t))
    })
    g.tube(line,.003+.005*rand(),mix(0x204fc5,0x20cfc9,rand()),.51,.09,4)
  }
  for(let i=0;i<27;i++){
    const phi=rand()*tau
    const start=V(.29,-.32,-.156)
    const end=outer(polar(phi,1.49+.36*rand()).applyQuaternion(tilt),.92)
    const h=V((rand()-.5)*.62,(rand()-.5)*.48,-.4+rand()*.36)
    const line=path(26,t=>start.clone().lerp(end,t).addScaledVector(h,sin(PI*t)))
    g.tube(line,.005,0x2ca9d0,.61,.06)
  }
  const palette=[0x41dabc,0xf97845,0x508df5,0x05b1db]
  for(let i=0;i<160;i++){
    const d=polar(tau*rand(),1.42+.58*rand()).applyQuaternion(tilt)
    const p=outer(d,.73+.145*rand()),r=.014+.069*rand()**3
    const c=palette[i%4]
    g.bead(p,r,c,.95,.09)
    if(r>.048)for(let j=0;j<48;j++){
      g.bead(p.clone().addScaledVector(spiral(j,48),r),r*.085,mix(c,0xffffff,.27),.8,.17)
    }
  }
  for(let i=0;i<1990;i++){
    const d=spiral(i,1990),r=.812+.124*rand()
    if(d.dot(axis)<.203)
      g.bead(outer(d,r),.004+.011*rand(),i%7===0?0xf78834:0x2ce4ee,.58+.35*rand(),.25)
  }
}

export function cell(){
  const group=new T.Group()
  group.name='Cell · endomembrane system'
  let seed=34111
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const uniforms={clockTime:{value:0},cut:{value:1}}
  const g=parts()
  plasma(g,rand)
  cortex(g,rand)
  nuclearSection(g,rand)
  reticulum(g,rand)
  golgi(g,rand)
  g.mesh(group,uniforms)
  const section=edge(group,uniforms)
  function update(t,u=1){
    uniforms.clockTime.value=t
    section(1.356*max(0,min(1,u)))
  }
  update(0)
  return {group,update}
}
