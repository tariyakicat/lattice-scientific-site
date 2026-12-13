import * as T from 'three'

const {sin,cos,PI,sqrt,max,min,round,abs}=Math
const tau=2*PI, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const Y=V(0,1,0), X=V(1,0,0), C=x=>new T.Color(x)
const scale=(p,s)=>p.clone().multiplyScalar(s)
const clamp=x=>min(1,max(0,x))
const mix=(a,b,t)=>C(a).lerp(C(b),t)
const steps=1456,length=11.3
const at=(u,side,r=.143)=>{
  // A purely illustrative twist and stagger, with no sequence data.
  const a=u*tau*14+side*2.54+.45
  return V(r*cos(a),r*sin(a),u*length)
}

// The wrapped path is defined by a moving orthonormal frame. Each vertex of
// the duplex has a fixed frame index, so the slider updates a small texture
// rather than rebuilding the thousands of bonds, bases and phosphate groups.
function pathTexture() {
  const data=new Float32Array((steps+1)*12)
  const tex=new T.DataTexture(data,3,steps+1,T.RGBAFormat,T.FloatType)
  tex.minFilter=tex.magFilter=T.NearestFilter
  tex.generateMipmaps=false
  const n=V(),b=V(),t=V(),p=V(),q=V()
  let last=-1
  function update(w){
    if(w===last)return
    last=w
    const open=1-w
    function centre(j,out) {
      const k=(j*2/steps-1)*1.075
      const edge=clamp((abs(k)-1)/.075),f=min(1,abs(k))
      const a=.737+PI*1.65*k/1.075-open*1.39*k*(.16+.84*abs(k))
      const r=1.063+.048*edge*edge+.010*sin(4*a)+open*(.028+.026*f)*(1-edge*edge)
      const h=k*(.469+.126*edge*edge+open*(.185-.137*edge*edge))
      return out.set(r*cos(a),h,r*sin(a))
    }
    for(let i=0;i<=steps;i++){
      centre(i,p)
      t.subVectors(centre(min(i+1,steps),q),centre(max(i-1,0),n)).normalize()
      n.set(p.x,0,p.z)
      n.addScaledVector(t,-t.dot(n)).normalize()
      b.crossVectors(t,n)
      const k=i*12
      data[k]=n.x;data[k+1]=n.y;data[k+2]=n.z;data[k+3]=p.x
      data[k+4]=b.x;data[k+5]=b.y;data[k+6]=b.z;data[k+7]=p.y
      data[k+8]=t.x;data[k+9]=t.y;data[k+10]=t.z;data[k+11]=p.z
    }
    tex.needsUpdate=true
  }
  return {tex,update}
}

const vertex=/* glsl */`
  uniform sampler2D frames;
  attribute vec3 pigment, style;
  varying vec3 vCol,vEye,vN,vSurface,vCode;
  #ifdef SHELL
    attribute vec4 site;
    varying vec3 vCenter;
    varying float vRadius;
    varying vec2 vProj;
  #endif
  void main(){
    #ifdef SHELL
      vec3 p=site.xyz;
    #else
      vec3 p=position;
    #endif
    vec3 axis=normalize(p+vec3(0.,.0001,0.));
    vec3 n=normal;
    if(style.x>=0.){
      int j=int(style.x+.5);
      vec4 a=texelFetch(frames,ivec2(0,j),0);
      vec4 b=texelFetch(frames,ivec2(1,j),0);
      vec4 c=texelFetch(frames,ivec2(2,j),0);
      mat3 basis=mat3(a.xyz,b.xyz,c.xyz);
      p=vec3(a.w,b.w,c.w)+basis*p;
      axis=a.xyz;
      n=basis*n;
    }
    vN=normalMatrix*n;
    vSurface=normalize(normalMatrix*axis);
    vCol=pigment;
    vCode=style;
    vec4 eye=modelViewMatrix*vec4(p,1.);
    #ifdef SHELL
      vRadius=site.w*length(modelViewMatrix[0].xyz);
      vCenter=eye.xyz/vRadius;
      vProj=vec2(projectionMatrix[2].z,projectionMatrix[3].z);
      eye.xy+=position.xy*vRadius*1.04*length(eye.xyz)/max(-eye.z,.01);
    #endif
    vEye=-eye.xyz;
    gl_Position=projectionMatrix*eye;
  }`
const fragment=/* glsl */`
  uniform float time;
  varying vec3 vCol,vEye,vN,vSurface,vCode;
  #ifdef SHELL
    varying vec3 vCenter;
    varying float vRadius;
    varying vec2 vProj;
  #endif
  float lobe(vec3 a,vec3 b,float k){return exp2(k*(min(dot(a,b),1.)-1.));}
  void main(){
    vec3 eye=normalize(vEye);
    #ifdef SHELL
      vec3 d=eye*dot(eye,vCenter)-vCenter;
      float h=1.-dot(d,d);
      if(h<0.)discard;
      vec3 n=d+eye*sqrt(h);
      float z=(vCenter.z+n.z)*vRadius;
      gl_FragDepth=.5-.5*(vProj.x+vProj.y/z);
    #else
      vec3 n=normalize(vN);
      if(!gl_FrontFacing)n=-n;
    #endif
    vec3 surface=normalize(vSurface);
    vec3 key=normalize(vec3(-.58,.74,.42));
    vec3 side=normalize(vec3(.74,.51,-.72));
    vec3 lower=normalize(vec3(-.36,-.8,-.32));
    float dna=step(-.5,vCode.x);
    float pulse=dna*pow(.5+.5*cos(.0205*vCode.x-time*1.28),14.);
    float direct=clamp(dot(n,key)*.64+.36,0.,1.);
    float sun=smoothstep(-.62,.89,dot(surface,key));
    float rim=smoothstep(.02,.98,dot(n,side));
    float edge=pow(1.-clamp(dot(eye,n),0.,1.),2.25);
    vec3 r=reflect(-eye,n);
    float soft=lobe(r,key,8.);
    float spec=lobe(r,key,94.);
    float broad=lobe(r,side,34.);
    float streak=exp2(-44.*abs(dot(r,normalize(vec3(.72,.6,.13)))-.39))*smoothstep(.12,.75,r.x);
    float ambient=.41+.62*sun+.14*rim;
    float moisture=.13*soft+1.47*spec+.64*broad+.35*streak+.31*lobe(r,lower,57.);
    vec3 base=vCol;
    float ao=vCode.y;
    #ifdef SHELL
      ao*=mix(.34,1.,smoothstep(-.54,.85,dot(n,surface))*.75+.21*dna);
      ambient+=.08;
    #endif
    vec3 light=base*(.32+.89*direct*direct+.58*rim+.34*pulse);
    light+=mix(base,vec3(1.),.21)*(.46*edge+.19*soft);
    light+=mix(vec3(1.,.79,.51),vec3(.67,.93,1.),dna)*vCode.z*moisture;
    light+=vec3(.17,.39,.8)*rim*rim*(.12+.56*edge);
    light+=mix(vec3(.58,.071,.018),vec3(.065,.13,.26),dna)*lobe(n,lower,3.);
    light*=ao*ambient*mix(1.22,.51,smoothstep(5.35,7.53,vEye.z));
    light+=vec3(.12,.45,.72)*pulse*edge;
    gl_FragColor=vec4(light,1.);
    #include <colorspace_fragment>
  }`

function geometry(duplex) {
  const positions=[],normals=[],colors=[],codes=[],indices=[]
  const sites=[],dyes=[],traits=[]
  const station=p=>duplex?round(clamp(p.z/length)*steps):-1
  function bead(p,r,c,ao=1,wet=.84) {
    const j=station(p)
    sites.push(p.x,p.y,duplex?p.z-j*length/steps:p.z,r)
    dyes.push(c.r,c.g,c.b)
    traits.push(j,ao,wet)
  }
  function vertexAt(p,n,c,ao,wet) {
    const j=station(p)
    positions.push(p.x,p.y,duplex?p.z-j*length/steps:p.z)
    normals.push(n.x,n.y,n.z)
    colors.push(c.r,c.g,c.b)
    codes.push(j,ao,wet)
  }
  function join(start,rows,cols) {
    for(let i=0;i<rows-1;i++)for(let k=0;k<cols;k++){
      const a=start+i*cols+k,b=start+i*cols+(k+1)%cols
      indices.push(a,b,a+cols,b,b+cols,a+cols)
    }
  }
  // Swept curves double as satin ribbons when the cross-section is wide
  // and thin. In that case the width follows the supplied local sheet axis.
  function sweep(path,c,r,sides=6,ao=1,wet=.85,widthAxis=null,thickness=1){
    const start=positions.length/3
    const normal=V(),t=V(),a=V(),b=V(),point=V()
    for(let i=0;i<path.length;i++){
      const p=path[i]
      t.subVectors(path[min(i+1,path.length-1)],path[max(0,i-1)]).normalize()
      if(widthAxis)a.copy(widthAxis[i])
      else if(!i)a.copy(abs(t.y)>.92?X:Y)
      a.addScaledVector(t,-t.dot(a)).normalize()
      b.crossVectors(t,a)
      const radius=typeof r==='number'?r:r(i/(path.length-1))
      for(let k=0;k<sides;k++){
        const f=k*tau/sides,x=cos(f),y=sin(f)
        normal.copy(a).multiplyScalar(x).addScaledVector(b,y/thickness).normalize()
        point.copy(p).addScaledVector(a,radius*x).addScaledVector(b,radius*y*thickness)
        vertexAt(point,normal,c,ao,wet)
      }
    }
    join(start,path.length,sides)
  }
  function finish(parent,solid,atoms,name) {
    const g=new T.BufferGeometry()
    for(const [key,values] of [['position',positions],['normal',normals],['pigment',colors],['style',codes]])
      g.setAttribute(key,new T.Float32BufferAttribute(values,3))
    g.setIndex(indices)
    const mesh=new T.Mesh(g,solid)
    mesh.name=name
    mesh.frustumCulled=false
    parent.add(mesh)
    const s=new T.InstancedBufferGeometry()
    s.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
    s.setAttribute('normal',new T.Float32BufferAttribute([0,0,1,0,0,1,0,0,1,0,0,1],3))
    s.setIndex([0,1,2,0,2,3])
    for(const [key,values,size] of [['site',sites,4],['pigment',dyes,3],['style',traits,3]])
      s.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(values),size))
    s.instanceCount=sites.length/4
    const cloud=new T.Mesh(s,atoms)
    cloud.name=name+' · molecular surface'
    cloud.frustumCulled=false
    parent.add(cloud)
  }
  return {bead,sweep,finish}
}

function duplex(g,rand) {
  const aqua=C(0x29edf4),blue=C(0x647eff),ice=C(0xaffbff)
  const pigments=[aqua,blue]
  for(let k=0;k<2;k++) {
    const path=[],rail=[]
    for(let j=0;j<=1008;j++) {
      path.push(at(j/1008,k))
      rail.push(at(j/1008,k,.17))
    }
    g.sweep(path,pigments[k],u=>.025+.0028*cos(u*tau*147),9,1.15)
    g.sweep(rail,k?C(0xadbfff):ice,.0043,4,1.18,.52)
    for(let j=0;j<=441;j++){
      const u=j/441,p=at(u,k),outer=at(u,k,.156)
      g.bead(p,j%3===0?.034:.024,mix(k?0x495beb:0x139abf,k?0x9eabff:0x65fafa,rand()),1.2)
      const a=tau*rand()
      const v=outer.clone().add(V(.024*sin(a),.024*cos(a),.009))
      g.bead(v,.011+.006*rand(),j%3===0?ice:pigments[k],1.16)
      if(j%3===0){
        g.sweep([p,v],ice,.007,4)
        g.bead(at(u,k,.18),.011,C(0xe4ffff),1.24)
      }
    }
  }
  // Staggered complementary ring motifs and small bridges, without encoding
  // a nucleotide sequence. The rails remain visibly separate at every angle.
  const tones=[0x82dbff,0x9b8aff,0x74fbdf,0xd4b8ff]
  for(let j=0;j<147;j++) {
    const u=(j+.51)/147,a=at(u,0),b=at(u,1),axis=b.clone().sub(a).normalize()
    const side=V(axis.y,-axis.x,0),accent=j%7===0
    const h=rand()<.5?.47:.54
    for(let k=0;k<2;k++){
      const color=C(tones[(k*2+(j%2))%4])
      const from=k?h+.025:.058,to=k?.942:h-.025
      const p=a.clone().lerp(b,from),q=a.clone().lerp(b,to)
      g.sweep([p,q],color,.0107,6,1.25,.66)
      const c=p.clone().lerp(q,.52),ring=[]
      for(let m=0;m<=6;m++){
        const t=tau*m/6
        const s=c.clone().addScaledVector(axis,.036*cos(t)).addScaledVector(side,.025*sin(t))
        ring.push(s)
        if(m%2===k)g.bead(s,.009,color,1.23)
      }
      g.sweep(ring,color,.0053,4,1.14,.46)
      g.bead(k?q:p,.017,accent?ice:color,1.27)
    }
    const mid=a.clone().lerp(b,h)
    for(let s=-1;s<=1;s+=2)g.bead(mid.clone().addScaledVector(side,.009*s),.0064,ice,1.3)
  }
}

function histones(g,rand) {
  // Two staggered groups of four folds. A warm, irregular solvent envelope
  // sits below the exposed ribbon and its fine contrasting selvedges.
  const families=[
    [0xb73313,0xff8f18,0xffbf45,0xffed97],
    [0x99104a,0xfe416d,0xff6f91,0xffc39b],
    [0xb4560f,0xffb21e,0xffda63,0xfff3bc],
    [0x751556,0xf42d8e,0xfe63b2,0xfab5db],
    [0xa82615,0xff5c21,0xff9a39,0xffde85],
    [0x831046,0xea306c,0xff5193,0xffbca8],
    [0xb54910,0xfa891b,0xffcd41,0xffed91],
    [0x862469,0xe7469c,0xff8dbc,0xffc7d6]
  ]
  for(let k=0;k<8;k++){
    const sign=k<4?1:-1
    const phi=k*PI/2+.24+(sign<0?.54:0)
    const radial=V(cos(phi),0,sin(phi)),lateral=V(-sin(phi),0,cos(phi))
    const local=(x,h,r)=>scale(lateral,x).addScaledVector(radial,r).addScaledVector(Y,h*sign)
    const [shade,tone,satin,trim]=families[k]
    const phase=rand()*tau
    for(let j=0;j<672;j++) {
      const inner=j>=454
      const u=(j%454+.5)/(inner?218:454),y=2*u-1
      const a=2.39996323*j+phase,f=sqrt(1-y*y)
      const x=f*cos(a),z=f*sin(a)
      const bumps=.057*sin(x*8+z*2+phase)*cos(y*7-x*4)+.036*sin(z*11+y*5)+.024*cos(x*18-y*13)
      const r=(inner?.77:1)+bumps+.044*(rand()-.5)
      const p=local(.34*x*r+.024*y,.196+.269*y*r,.377+.306*z*r+.018*sin(x*4))
      const t=clamp(.51+.21*cos(3*z-4*x+phase)+.34*rand())
      g.bead(p,inner?.072:.029+.024*rand(),mix(shade,tone,t),inner?.54:.94+.21*rand(),.53)
      if(!inner && j%3===0){
        const q=p.clone().add(local(.034*x,.043*y,.042*z))
        g.bead(q,.009+.016*rand(),mix(tone,satin,rand()),1.03,.69)
      }
    }
    const lanes=[
      [.193,.477,.339,3.13,.059],
      [.447,.493,.636,4.91,.077],
      [.702,.286,.568,4.07,.068]
    ]
    let end
    lanes.forEach(([r,h,len,cycles,size],j)=>{
      const points=[],axes=[],edge=[]
      const count=round(cycles*25),dir=j%2===0?1:-1
      const axis=lateral.clone().multiplyScalar(dir)
      for(let q=0;q<=count;q++) {
        const u=q/count,w=2*u-1,angle=(u*cycles*tau+phase+j*2.3)*sign
        const x=.5*len*w*dir
        const d=r+size*cos(angle)-(.032+.025*j)*w*w
        const y=h+size*sin(angle)+.024*sin((u-.4)*3.1+phase)-.029*w*w
        const p=local(x,y,d)
        axes.push(axis)
        points.push(p)
        edge.push(p.clone().addScaledVector(axis,.037+.005*(j===1)))
        if(q%3===1) {
          const lateralAtom=p.clone().add(local(.012,.029*sin(angle),.03*cos(angle)))
          g.bead(lateralAtom,.009+.007*rand(),mix(tone,trim,.34),1.07,.72)
        }
      }
      if(end) {
        const centre=end.clone().lerp(points[0],.50).addScaledVector(lateral,-dir*.081).addScaledVector(Y,.043*sign)
        const loop=new T.CatmullRomCurve3([end,centre,points[0]]).getPoints(24)
        g.sweep(loop,C(tone),.017,7,1.13)
        loop.forEach((p,i)=>{if(i%3===0)g.bead(p,.019,C(satin),1.04)})
      }
      const halfWidth=j===1?.046:.039
      g.sweep(points,mix(tone,satin,.8),halfWidth,10,1.30,1.05,axes,.22)
      g.sweep(edge,C(trim),.0046,4,1.19,.83)
      end=points.at(-1)
    })
    // Short flexible tails emerging from alternating lobes.
    if(k===0||k===1||k===5||k===7) {
      const tail=[]
      const a=k%2?1:-1
      for(let q=0;q<=57;q++){
        const u=q/57
        const pos=local(.135+.26*u*a+.086*sin(7*u+phase),.365+.45*u+.037*sin(9*u),.44+.16*cos(6*u+phase)+.059*sin(11*u))
        tail.push(pos)
        if(q%2===0)g.bead(pos,.024-.009*u,mix(tone,satin,rand()),1.1)
        if(q%4===0){
          const tip=pos.clone().add(local(.038*cos(13*u),.017,.039*sin(13*u)))
          g.sweep([pos,tip],C(satin),.007,5)
          g.bead(tip,.015,C(trim),1.16,.89)
        }
      }
      g.sweep(tail,C(satin),.012,6,1.1)
    }
  }
}

export function chromatin(){
  const group=new T.Group(), model=new T.Group()
  group.name='Chromatin'
  model.name='Nucleosome'
  model.rotation.set(.66,-.13,-.38,'ZXY')
  model.scale.setScalar(1.033)
  group.add(model)
  let seed=9123
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const frames=pathTexture()
  const time={value:0}
  const uniforms={frames:{value:frames.tex},time}
  const solid=new T.ShaderMaterial({
    vertexShader:vertex,fragmentShader:fragment,uniforms,side:T.DoubleSide
  })
  const atoms=new T.ShaderMaterial({
    vertexShader:vertex,fragmentShader:fragment,uniforms,defines:{SHELL:1}
  })
  solid.addEventListener('dispose',()=>frames.tex.dispose())
  const core=geometry(false),dna=geometry(true)
  histones(core,rand)
  core.finish(model,solid,atoms,'Histone folds')
  for(const fold of model.children)fold.scale.setScalar(1.06)
  duplex(dna,rand)
  dna.finish(model,solid,atoms,'DNA double helix')
  function update(t,u=1) {
    time.value=t
    frames.update(clamp(u))
  }
  update(0)
  return {group,update}
}
