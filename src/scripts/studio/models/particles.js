import * as T from 'three'

const {PI,sin,cos,sqrt,max,min,abs}=Math
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const cross=(a,b)=>V().crossVectors(a,b)
const add=(p,d,f)=>p.clone().addScaledVector(d,f)
const tau=PI*2
const clamp=v=>Math.max(0,Math.min(1,v))
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const spiral=(i,count)=>{
  const y=1-2*(i+.5)/count,t=i*2.39996323,r=sqrt(1-y*y)
  return V(r*cos(t),y,r*sin(t))
}
function tangent(d,a=0){
  const v=cross(d,abs(d.z)>.95?V(1):V(0,0,1)).normalize()
  return a?v.applyAxisAngle(d,a):v
}

// Whole collections of sheets, crystal facets and grains occupy one batch
// per optical material. param stores local coordinates and baked occlusion.
function surface(){
  const vertices=[],normals=[],params=[],indices=[]
  function point(p,n,a,b,c){
    params.push(a,b,c)
    normals.push(n.x,n.y,n.z)
    return vertices.push(p.x,p.y,p.z)/3-1
  }
  function triangle(i,j,k){indices.push(i,j,k)}
  function quad(i,j,k,l){indices.push(i,j,k,k,l,i)}
  function mesh(parent,name,mat){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
    geo.setAttribute('param',new T.Float32BufferAttribute(params,3))
    geo.setIndex(indices)
    const node=new T.Mesh(geo,mat)
    node.name=name
    parent.add(node)
  }
  return {point,triangle,quad,mesh}
}
const vertex=`
  attribute vec3 param;
  varying vec3 coord, p, objN, eye, nEye, localEye;
  void main() {
    coord=param; p=position; objN=normal;
    vec4 mv=modelViewMatrix*vec4(position,1.);
    eye=-mv.xyz;
    localEye=transpose(mat3(modelViewMatrix))*eye;
    nEye=normalMatrix*normal;
    gl_Position=projectionMatrix*mv;
  }
`
const studio=`
  varying vec3 coord, p, objN, eye, nEye, localEye;
  float sat(float x){return clamp(x,0.,1.);}
  float hash(vec3 q){
    q=fract(q*.1031);
    q+=dot(q,q.zyx+31.37);
    return fract((q.x+q.y)*q.z);
  }
  float field3(vec3 q){
    vec3 i=floor(q),f=fract(q);
    f=f*f*(3.-2.*f);
    return mix(
      mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),
          mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
      mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),
          mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
  }
  vec3 grit(vec3 q){
    return vec3(hash(q),hash(q+vec3(47.4,6.,-.5)),hash(q.zyx-1.3))-.5;
  }
  float spot(vec3 r,vec3 l,float focus){
    return exp2((min(dot(r,normalize(l)),1.)-1.)*focus);
  }
  vec3 key=normalize(vec3(-.68,.81,.58));
  vec3 kick=normalize(vec3(.92,.37,-.52));
  vec3 foot=normalize(vec3(-.23,-.96,-.18));
  float softbox(vec3 r){
    float a=spot(r,key,16.)+1.16*spot(r,kick,25.)+.58*spot(r,foot,21.);
    return a+.52*spot(r,vec3(.1,.81,-.98),4.);
  }
`
function shader(body,side=T.FrontSide){
  return new T.ShaderMaterial({vertexShader:vertex,fragmentShader:studio+body+`
    #include <colorspace_fragment>
  }`,side})
}

// A01. Each lamella has its own fan, twist, tip undulation and fluted
// cross-section. A rounded rail gives the exposed lip physical thickness.
function nanoflower(){
  const group=new T.Group(),g=surface(),random=rng(0x9417)
  // Recessed seed beneath the lamellae, visible only through the deepest gaps.
  grain(g,V(),.716,8,.42,.92,.018,()=>.58)
  const count=302,cols=22,rows=12,rail=5
  for(let i=0;i<count;i++){
    const d=spiral(i,count)
    const a=tangent(d,tau*random()),b=cross(d,a)
    const h=1.16+.225*random()
    const width=.149+.103*random()
    const wave=tau*random(),angle=random()*tau
    const arch=(random()-.5)*.29
    const turn=(random()-.5)*.31
    const bend=.06+.092*random()
    const tint=.82+.22*random()
    const sharpness=1.08+.77*random()
    const line=[]
    for(let v=0;v<=rows;v++){
      const t=v/rows,points=[]
      for(let u=0;u<=cols;u++){
        const s=u/cols*2-1,l=abs(s)
        const edge=h-.225*l**sharpness+(.038*sin(6*s+angle)+.018*sin(14*s+wave)+.008*sin(22*s+wave))*t
        const z=.52+t*(edge-.52)
        const x=width*s*(.35+.76*t)+.042*sin(t*2+angle)*t
        const ridge=.039*sin(5*s+t*1.4+wave)+.015*sin(10*s-t*.97+angle)+.005*sin(19*s+angle)
        const y=t*(arch*s*s+turn*s*t+ridge)+bend*(t*t-.31*t)
        points.push(add(add(d.clone().multiplyScalar(z),a,x),b,y))
      }
      line.push(points)
    }
    for(let v=0;v<=rows;v++) for(let u=0;u<=cols;u++){
      const p=line[v][u],s=u/cols*2-1
      const x=line[v][min(u+1,cols)].clone().sub(line[v][max(0,u-1)])
      const y=line[min(v+1,rows)][u].clone().sub(line[max(v-1,0)][u])
      const n=cross(x,y).normalize()
      const k=g.point(p,n,(s+1)/2,v/rows,tint)
      if(u&&v)g.quad(k-cols-2,k-cols-1,k,k-1)
    }
    const rim=line[rows]
    for(let u=0;u<=cols;u++){
      const dir=rim[min(cols,u+1)].clone().sub(rim[max(0,u-1)]).normalize()
      const r=.0055+random()*.0026
      const up=cross(dir,b).normalize(),across=cross(dir,up)
      for(let j=0;j<=rail;j++){
        const n=up.clone().multiplyScalar(cos(tau*j/rail)).addScaledVector(across,sin(tau*j/rail))
        const k=g.point(add(rim[u],n,r),n,u/cols,1.05,tint)
        if(u&&j)g.quad(k-rail-2,k-rail-1,k,k-1)
      }
    }
  }
  const mat=shader(`
    void main(){
      vec3 V=normalize(eye),N=normalize(nEye);
      if(dot(V,N)<0.)N=-N;
      vec3 dust=grit(floor(p*245.));
      float vein=sin(coord.x*76.+coord.y*3.+coord.z*8.);
      vec3 normal=normalize(N+.19*dust+.031*vein*vec3(.1,.83,.38));
      vec3 R=reflect(-V,normal);
      float height=smoothstep(.76,1.37,length(p));
      float lip=smoothstep(.91,1.014,coord.y);
      float folds=smoothstep(.29,.995,coord.y)*coord.z;
      float occlusion=.043+.88*folds*mix(.36,1.,height);
      float illumination=.23+.70*sat(dot(normal,key)*.63+.39)+.33*sat(dot(normal,kick));
      float global=.55+.60*sat(dot(normalize(p),normalize(localEye))*.72+.17);
      global*=.72+.33*sat(dot(key,normalize(mat3(viewMatrix)*vec3(-eye.x,-eye.y,.46)))*.58+.5);
      float grazing=pow(1.-sat(dot(V,N)),2.6);
      vec3 gold=mix(vec3(.56,.102,.003),vec3(1.36,.58,.049),.24+.76*height);
      gold=mix(gold,vec3(1.84,1.05,.28),lip*.9);
      float glint=.68*softbox(R)+.37*spot(R,key,68.)+.62*spot(R,kick,72.);
      float fleck=pow(max(.0,dust.x+.5),26.);
      vec3 rgb=gold*illumination*(.90+vein*.045+dust.y*.32);
      rgb+=vec3(1.,.74,.31)*(glint+.53*grazing+fleck*.91+.42*lip);
      rgb*=global*occlusion;
      rgb+=vec3(1.,.73,.36)*lip*(.22+.35*glint)*folds;
      gl_FragColor=vec4(rgb,1.);
  `,T.DoubleSide)
  g.mesh(group,'Rolled gold lamellae',mat)
  group.rotation.set(.12,.1,-.1,'YXZ')
  return group
}

// Unit grid templates are reused for each grain. Indexing is shared across
// the triangular faces so the metal highlights stay continuous at the seams.
const grids=new Map()
function grid(detail) {
  if(grids.has(detail))return grids.get(detail)
  const geo=new T.IcosahedronGeometry(1,detail),attr=geo.attributes.position
  const keys=new Map(),directions=[],index=[]
  for(let i=0;i<attr.count;i++){
    const d=V().fromBufferAttribute(attr,i)
    const key=d.toArray().map(x=>Math.round(x*100000)).join(',')
    if(!keys.has(key)) {
      keys.set(key,directions.length)
      directions.push(d)
    }
    index.push(keys.get(key))
  }
  geo.dispose()
  const shape={directions,index}
  grids.set(detail,shape)
  return shape
}
function grain(g,p,r,detail,finish,tint,wrinkle,occlusion){
  const {directions,index}=grid(detail)
  const phase=p.x*29+p.y*61+p.z*7
  let base
  for(const d of directions){
    const s=sin(d.y*6+phase)*cos(d.z*7-3*d.x+phase)+.46*cos(d.x*12+4*d.z+d.y*7)
    const n=wrinkle?d.clone().add(V(sin(d.y*6+phase),cos(d.z*10+phase),s).multiplyScalar(.046)).normalize():d
    const point=add(p,d,r*(1+wrinkle*s))
    const k=g.point(point,n,occlusion?occlusion(d):1,finish,tint)
    if(base===undefined)base=k
  }
  for(let i=0;i<index.length;i+=3)g.triangle(base+index[i],base+index[i+1],base+index[i+2])
}
function grainShader(){
  return shader(`
    void main(){
      vec3 V=normalize(eye),N=normalize(nEye);
      vec3 dust=grit(floor(p*278.));
      float skin=field3(p*83.);
      float grain=field3(p*31.);
      bool carbon=coord.y<.5;
      bool silver=coord.y>=.5 && coord.y<1.5;
      bool copper=coord.y>=1.5 && coord.y<2.5;
      vec3 normal=normalize(N+(carbon?.24:.092)*dust+.22*(grain-.5)*N.zxy);
      vec3 R=reflect(-V,normal);
      float rim=pow(1.-sat(dot(V,N)),2.35);
      float light=.08+.86*sat(.72*dot(normal,key)+.38)+.21*sat(dot(normal,kick));
      float box=softbox(R);
      float strip=spot(R,vec3(-.6,.64,.4),69.)+.69*spot(R,vec3(.81,.17,-.61),84.);
      vec3 base=carbon?vec3(.069,.084,.111):silver?vec3(.51,.76,.96):
        copper?vec3(1.25,.44,.076):vec3(.53,.246,.93);
      vec3 sheen=carbon?vec3(.81,.91,1.):silver?vec3(.67,.84,1.):
        copper?vec3(1.,.74,.42):vec3(.99,.83,1.);
      float textureLevel=carbon?.53+.54*skin+.34*grain+.32*dust.y:.91+.16*skin;
      vec3 rgb=base*(light+rim*.51)*coord.z;
      rgb+=sheen*(rim*.43+.31*box+.44*strip)*(carbon?.65:1.05);
      rgb+=vec3(.49,.73,1.)*spot(normal,kick,5.)*(rim+.25)*.72;
      rgb+=vec3(1.,.94,.74)*pow(sat(dust.x+.5),63.)*.38*sat(dot(key,normal));
      rgb*=textureLevel*coord.x;
      gl_FragColor=vec4(rgb,1.);
  `)
}

// A02. Equalising the spacing on a sphere avoids a polar singularity.
// Occlusion in each interstice is based on the actual neighbours there.
function aggregate(){
  const group=new T.Group(),g=surface(),random=rng(134)
  const count=106,dirs=Array.from({length:count},(_,i)=>spiral(i,count))
  for(let step=0;step<32;step++){
    const corrections=dirs.map(()=>V())
    for(let i=0;i<count;i++)for(let j=i+1;j<count;j++){
      const delta=dirs[i].clone().sub(dirs[j])
      const len=delta.length()
      if(len>.384)continue
      delta.multiplyScalar((.384-len)*.18/len)
      corrections[i].add(delta)
      corrections[j].sub(delta)
    }
    dirs.forEach((dir,i)=>dir.add(corrections[i]).normalize())
  }
  const centres=dirs.map(d=>d.clone().multiplyScalar(1.077+.06*random()))
  const radii=centres.map(()=>.193+.025*random())
  // The next shell is visible behind the points where three grains touch.
  for(let i=0;i<61;i++){
    const n=spiral(i,61)
    grain(g,n.multiplyScalar(.778),.229,2,0,.72,.012,()=>.154)
  }
  for(let i=0;i<count;i++){
    const p=centres[i],normal=dirs[i],r=radii[i]
    const neighbours=[]
    centres.forEach((q,j)=>{
      if(i===j||q.distanceTo(p)>.57)return
      const diff=q.clone().sub(p),distance=diff.length()
      neighbours.push({v:diff.normalize(),f:clamp((.55-distance)/.135)})
    })
    grain(g,p,r,6,0,.86+.44*random(),.016,d=>{
      let light=.39+.65*clamp(.3+d.dot(normal))
      for(const {v,f} of neighbours){
        light*=1-.92*f*clamp((v.dot(d)-.39)/.61)**2.28
      }
      return max(.055,light)
    })
    const u=tangent(normal,tau*random()),v=cross(normal,u)
    const angle=random()*tau
    // Glints of an interstitial second phase, concentrated at grain boundaries.
    for(let k=0;k<3+Math.floor(8*random());k++){
      const phi=angle+random()*.81
      const mu=.68+random()*.79
      const d=normal.clone().multiplyScalar(cos(mu)).addScaledVector(u,sin(mu)*cos(phi)).addScaledVector(v,sin(mu)*sin(phi))
      const radius=.003+.011*random()**3
      const pos=add(p,d,r+radius*.12)
      grain(g,pos,radius,radius>.008?1:0,random()>.27?1:2,.83,.0)
    }
  }
  g.mesh(group,'Close-packed graphite grains',grainShader())
  return group
}

// Intersect the support planes once to obtain consistently wound facets.
// Extra clipping planes polish the tips and edges without a normal map.
function facets(planes){
  const out=[]
  for(let i=0;i<planes.length;i++){
    const [n,h]=planes[i],points=[]
    for(let j=0;j<planes.length;j++) for(let k=j+1;k<planes.length;k++){
      if(i===j||i===k)continue
      const [a,d]=planes[j],[b,f]=planes[k],ab=cross(a,b)
      const det=n.dot(ab)
      if(abs(det)<1e-7)continue
      const p=ab.multiplyScalar(h).addScaledVector(cross(b,n),d).addScaledVector(cross(n,a),f).multiplyScalar(1/det)
      if(planes.some(([u,w])=>u.dot(p)>w+.00002))continue
      if(!points.some(q=>p.distanceToSquared(q)<1e-9))points.push(p)
    }
    if(points.length<3)continue
    const ctr=points.reduce((sum,p)=>sum.add(p),V()).multiplyScalar(1/points.length)
    const u=tangent(n),v=cross(n,u)
    const angle=p=>{const q=p.clone().sub(ctr);return Math.atan2(v.dot(q),u.dot(q))}
    points.sort((a,b)=>angle(a)-angle(b))
    out.push({n,ctr,points,idx:i})
  }
  return out
}
function cut(group,planes,material,principal,title) {
  const g=surface()
  for(const {n,ctr,points,idx} of facets(planes))for(let i=0;i<points.length;i++){
    const p=points[i],q=points[(i+1)%points.length]
    const edge=q.clone().sub(p).normalize()
    const dist=cross(edge,p.clone().sub(ctr)).length()
    const s=idx<principal?0:1
    const a=g.point(ctr,n,dist,s,idx)
    g.point(p,n,0,s,idx)
    g.point(q,n,0,s,idx)
    g.triangle(a,a+1,a+2)
  }
  g.mesh(group,title,material)
}


// Compute the near and far polished surfaces of the polyhedron in local
// space. Secondary internal reflections change as the specimen is rotated.
function glass(planes,jade){
  const f=x=>x.toFixed(7)
  const tests=planes.map(([n,h])=>'  hitPlane(vec3('+n.toArray().map(f).join(',')+'),'+f(h)+',src,dir,s,face);').join('\n')
  const mat=shader(`
    uniform mat4 modelViewMatrix;
    void hitPlane(vec3 normal,float dist,vec3 src,vec3 dir,inout float s,inout vec3 face){
      float travel=(dist-dot(src,normal))/max(.00001,dot(dir,normal));
      if(travel>.0001 && travel<s){ face=normal;s=travel; }
    }
    vec3 farSide(vec3 src,vec3 dir,out float s){
      s=8.;
      vec3 face=vec3(0,0,1);
      ${tests}
      return face;
    }
    float panels(vec3 r){
      float band=abs(.91*r.y-.21*r.x+.15*r.z);
      float soft=1.-smoothstep(.16,.29,band);
      return .62*softbox(r)+.57*soft+spot(r,vec3(-.65,.7,-.01),36.);
    }
    void main(){
      vec3 I=-normalize(localEye),N=normalize(objN);
      vec3 T1=refract(I,N,${jade?'.698':'.665'});
      float d1,d2;
      vec3 n1=farSide(p,T1,d1),back=p+T1*d1;
      vec3 bounce=reflect(T1,n1);
      vec3 n2=farSide(back,bounce,d2);
      vec3 second=reflect(bounce,n2);
      vec3 edgeLight=normalize(mat3(modelViewMatrix)*n1);
      vec3 ray=normalize(mat3(modelViewMatrix)*bounce);
      vec3 aux=normalize(mat3(modelViewMatrix)*second);
      float inner=panels(ray)+.58*panels(aux)+.37*sat(dot(edgeLight,foot));
      float grain=hash(floor(p*405.));
      vec3 v=normalize(eye),n=normalize(nEye);
      vec3 r=reflect(-v,n);
      float rim=pow(1.-sat(dot(v,n)),2.2);
      float highlight=panels(r);
      float edge=1.-smoothstep(.002,.016,coord.x);
      float bevel=coord.y;
      float reflected=.26*highlight+.36*rim;
      float volume=field3(p*4.7)+.49*field3(p*12.+2.);
      float fine=field3(p*31.);
      float vein=sat(1.-abs(volume-.81)*82.);
      float intensity=sat(.44+.63*dot(key,n));
      float sparkle=pow(grain,44.);
      vec3 rgb;
      float alpha;
      ${jade?`
        float layer=min(abs(p.x),min(abs(p.y),abs(p.z)));
        float growth=pow(.5+.5*sin(138.*layer+.12*volume+.68*fine),23.);
        float silk=pow(.5+.5*sin(85.*layer+.82*volume),4.);
        float absorb=exp(-1.42*d1);
        vec3 tint=mix(vec3(.028,.39,.275),vec3(.61,.98,.59),absorb);
        rgb=tint*(.63+.73*intensity+.15*inner);
        rgb+=vec3(.61,.95,.81)*(.12*volume+.29*growth+.041*silk+.32*vein*.24);
        rgb+=vec3(.79,1.,.86)*(edge*.67+reflected*.47+bevel*.26+sparkle*.09);
        // Peg the contact shadows to the same barycentric lattice as the beads.
        vec3 uvw=abs(p)*(4.71/1.47)-.57;
        vec3 cell=floor(uvw+.5);
        float gap=length((uvw-cell)*(1.47/4.71));
        rgb*=.57+.43*smoothstep(.067,.135,gap);
        alpha=.91;
      `:`
        float axial=abs(p.x);
        float radial=max(abs(p.y),max(abs(.5*p.y+.866025*p.z),abs(.5*p.y-.866025*p.z)));
        float depth=radial+.89*max(0.,axial-.792);
        float layer=abs(back.x)+.63*abs(1.-depth);
        float ring=pow(.5+.5*sin(114.*layer+1.1*fine),16.);
        float seam=pow(.5+.5*cos(axial*156.+.54*volume),13.);
        float stria=pow(.5+.5*cos(axial*50.+.13*fine),6.);
        float ice=sat(.1+.41*inner+.21*intensity+.35*exp(-1.6*d1));
        rgb=mix(vec3(.018,.08,.24),vec3(.48,.91,1.),ice*ice);
        rgb+=vec3(.28,.64,1.)*(.42*ring+.23*seam+.09*stria+.16*vein)*(.26+.69*volume);
        rgb+=vec3(.73,.93,1.)*(edge*.8+reflected*.61+bevel*.41+sparkle*.29);
        rgb+=vec3(.41,.19,.57)*sat(.68*panels(aux)-.2)*.38;
        alpha=sat(.61+.28*bevel+.16*edge+.10*reflected+.19*rim);
      `}
      gl_FragColor=vec4(rgb*(.96+.08*grain),alpha);
  `)
  mat.transparent=true
  mat.depthWrite=false
  return mat
}

// A03. The eight triangular faces share one barycentric deposition pattern.
function octahedron(){
  const group=new T.Group(),planes=[],g=surface(),random=rng(717)
  const signs=[1,-1],radius=1.47
  for(const x of signs)for(const y of signs)for(const z of signs){
    const d=V(x,y,z).normalize()
    planes.push([d,radius/sqrt(3)])
    for(let i=0;i<=3;i++)for(let j=0;j<=3-i;j++){
      const k=3-i-j
      const foot=V((i+.57)*x,(j+.57)*y,(k+.57)*z).multiplyScalar(radius/4.71)
      const size=.061+random()*.035
      grain(g,add(foot,d,.51*size),size,4,3,.96+.24*random(),.002,n=>.49+.56*clamp(n.dot(d)+.34))
      const a=tangent(d),b=cross(a,d)
      for(let n=0;n<13;n++){
        const t=tau*(n+.12*random())/13
        const s=size*(.97+.18*random())
        const p=add(foot,a,s*cos(t)).addScaledVector(b,s*sin(t))
        grain(g,add(p,d,.003),.005+.008*random(),1,n%4?3:1,.78,0)
      }
    }
  }
  const edges=planes.slice()
  for(let i=0;i<3;i++)for(const a of signs){
    edges.push([V().setComponent(i,a),radius*.966])
    for(const b of signs){
      const plane=V().setComponent(i,a).setComponent((i+1)%3,b).normalize()
      edges.push([plane,radius*.975/sqrt(2)])
    }
  }
  cut(group,edges,glass(planes,true),planes.length,'Polished jade octahedron')
  g.mesh(group,'Surface nanodots',grainShader())
  group.rotation.set(.192,-.365,-.079,'YXZ')
  return group
}

// A04. A six-sided habit with a pyramidal termination at each end.
// Minute bevels along all prism junctions catch the grazing light.
function prism(){
  const group=new T.Group(),planes=[],bevel=[]
  const a=.584,h=.795,b=.635,slope=a/b
  for(let j=0;j<6;j++){
    const theta=j*PI/3
    const n=V(0,cos(theta),sin(theta))
    const side=V(0,cos(theta+PI/6),sin(theta+PI/6))
    planes.push([n,a])
    const span=a/cos(PI/6)-.018
    bevel.push([side,span])
    for(const sign of [1,-1]){
      const m=V(sign*slope,n.y,n.z)
      const e=m.length()
      planes.push([m.normalize(),(a+slope*h)/e])
      const tip=V(sign*span/b,side.y,side.z)
      bevel.push([tip.clone().normalize(),span*(1+h/b)/tip.length()])
      const edge=V(sign*slope/2,n.y,n.z)
      bevel.push([edge.clone().normalize(),(a+.5*slope*h-.012)/edge.length()])
    }
  }
  for(const s of [1,-1])bevel.push([V(s),h+b-.032])
  cut(group,[...planes,...bevel],glass(planes,false),planes.length,'Double-terminated quartz')
  // A phantom growth zone inside the transparent shell. It has its own
  // physical facets, so the two sets of edges separate when viewed obliquely.
  const phantom=shader(`
    void main(){
      vec3 n=normalize(nEye),v=normalize(eye);
      float edge=1.-smoothstep(.0,.042,coord.x);
      float brightness=.14+.37*softbox(reflect(-v,n))+.14*dot(n,key);
      float cloud=field3(p*4.)*.82+field3(p*15.)*.51;
      float crack=pow(sat(1.-abs(.76-cloud)*5.),11.);
      vec3 rgb=vec3(.15,.6,1.)*brightness+vec3(.42,.87,1.)*(edge+.39*crack);
      gl_FragColor=vec4(rgb*.65,.8);
  `)
  cut(group,planes.map(([n,d])=>[n,d*.698]),phantom,planes.length,'Inner growth zone')
  const inclusions=surface(),random=rng(12881)
  // Planar constellations of pinprick inclusions distributed through the mantle.
  for(let i=0;i<8;i++){
    const x=(random()-.5)*1.52,t=tau*random()
    const radial=V(0,cos(t),sin(t)),across=V(0,-sin(t),cos(t))
    for(let j=0;j<128;j++){
      const q=random()-.5
      const p=radial.clone().multiplyScalar(.41+.099*random())
        .addScaledVector(across,.49*q).addScaledVector(V(1),x+.52*q+.13*(random()-.5))
      const r=.002+.016*random()**6
      grain(inclusions,p,r,r>.008?1:0,1,1.33,0)
    }
  }
  inclusions.mesh(group,'Mineral inclusions',grainShader())
  group.rotation.set(.216,-.276,-.38,'ZYX')
  return group
}

export function particles(id){
  switch(id){
    case 'A01':return nanoflower()
    case 'A02':return aggregate()
    case 'A03':return octahedron()
    case 'A04':return prism()
    default: throw new RangeError('Unknown particle study '+id)
  }
}
