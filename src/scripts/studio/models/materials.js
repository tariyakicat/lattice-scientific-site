import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

// All dimensions are illustrative. The paired spheres use the same seed,
// orientation and winding paths so that surface and section can be compared.
const {PI,sin,cos,sqrt,abs,min,max} = Math
const tau = 2*PI
const v = (x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const colour = hex=>new T.Color(hex)
const unit = n=>max(0,min(1,n))
const xyz = (x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z))
function rng(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
function direction(rand){
  const a=rand()*tau,h=rand()*2-1,s=sqrt(1-h*h)
  return v(s*cos(a),s*sin(a),h)
}

// Fine fibres need very broad highlights, especially at mobile resolution.
// The fourth colour component carries occlusion from the packed interior.
const surfaceVertex = /* glsl */`
attribute vec4 fibreColour;
varying vec3 normalView, eye, surfacePosition;
varying vec4 pigment;
varying float depthFade;
void main(){
  vec4 p=vec4(position,1.);
  #ifdef USE_INSTANCING
    p=instanceMatrix*p;
  #endif
  vec4 cameraP=modelViewMatrix*p;
  eye=-cameraP.xyz;
  normalView=normalMatrix*normal;
  pigment=fibreColour;
  surfacePosition=p.xyz;
  float depth=(modelViewMatrix[3].z-cameraP.z)/length(modelViewMatrix[0].xyz);
  depthFade=1.09-.74*smoothstep(-.16,1.1,depth);
  gl_Position=projectionMatrix*cameraP;
}`
const surfaceFragment = /* glsl */`
varying vec3 normalView,eye,surfacePosition;
varying vec4 pigment;
varying float depthFade;
uniform float polish;
float positive(float x){return clamp(x,0.,1.);}
float grain(vec3 p){
  p=fract(p*vec3(.0913,.1177,.1349));
  p+=dot(p,p.zxy+19.7);
  return fract(p.x*(p.y+p.z));
}
void main(){
  vec3 V=normalize(eye), N=normalize(normalView);
  vec3 R=reflect(-V,N);
  float facing=positive(dot(N,V));
  float key=positive(.46+.54*dot(N,vec3(-.44,.76,.47)));
  float bounce=positive(dot(N,vec3(.84,.19,-.51)));
  float edge=pow(1.-facing,2.6);
  float band=pow(positive(dot(R,vec3(-.36,.82,.44))),16.);
  float flash=pow(positive(dot(R,vec3(.78,.54,-.31))),27.);
  float sheen=pow(positive(dot(R,vec3(-.72,-.51,.47))),24.);
  float grit=grain(floor(surfacePosition*285.))-.5;
  float caustic=.5+.5*sin(17.*surfacePosition.x-23.*surfacePosition.y+21.*surfacePosition.z);
  vec3 dye=pigment.rgb;
  vec3 base=dye*(.16+1.13*key*key+.37*bounce+.29*edge+.055*caustic);
  vec3 pearl=mix(vec3(.47,.81,1.),vec3(1.),polish);
  base+=pearl*(.16*band+.23*flash+.075*sheen+.032*edge+.05*bounce*bounce);
  if(polish>.5){
    base+=mix(dye,vec3(1.),.66)*(1.5*band*band+.91*flash+.54*sheen);
    base+=dye*(.35*edge+.17);
  }
  base*=pigment.w*depthFade*(1.+.13*grit);
  gl_FragColor=vec4(base,1.);
  #include <colorspace_fragment>
}`

function builder(turn){
  const group=new T.Group()
  const positions=[],normals=[],tints=[],indices=[],beads=[],beadColours=[]
  const material=polish=>new T.ShaderMaterial({
    uniforms:{polish:{value:polish}},
    vertexShader:surfaceVertex,fragmentShader:surfaceFragment
  })
  function bead(p,r,c,shade=1){
    const centre=p.clone().applyQuaternion(turn)
    beads.push(centre.x,centre.y,centre.z,r)
    beadColours.push(c.r,c.g,c.b,shade)
  }
  // Parallel-transport each ring along its centreline. All the strands share
  // one indexed mesh, including the short loose ends along the cut surface.
  function fibre(path,radius,c,lighting=1,sides=5){
    if(path.length<2)return
    const tangent=v(),axis=v(),second=v(),dir=v()
    const offset=positions.length/3
    for(let i=0;i<path.length;i++){
      const p=path[i]
      tangent.subVectors(path[min(i+1,path.length-1)],path[max(i-1,0)]).normalize()
      if(i===0)axis.copy(abs(tangent.z)<.84?v(0,0,1):v(1,0,0))
      axis.addScaledVector(tangent,-axis.dot(tangent)).normalize()
      second.crossVectors(tangent,axis)
      const f=i/(path.length-1)
      const occ=typeof lighting==='function'?lighting(p,f):lighting
      const r=radius*(1+.055*sin(21*f+offset))
      const centre=p.clone().applyQuaternion(turn)
      for(let j=0;j<sides;j++){
        const a=j*tau/sides
        dir.copy(axis).multiplyScalar(cos(a)).addScaledVector(second,sin(a)).applyQuaternion(turn)
        positions.push(centre.x+r*dir.x,centre.y+r*dir.y,centre.z+r*dir.z)
        normals.push(dir.x,dir.y,dir.z)
        tints.push(c.r,c.g,c.b,occ)
        if(i){
          const b=offset+i*sides+j,d=offset+i*sides+(j+1)%sides
          indices.push(b-sides,d-sides,b,b,d-sides,d)
        }
      }
    }
  }
  function finish(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
    g.setAttribute('fibreColour',new T.Float32BufferAttribute(tints,4))
    g.setIndex(indices)
    const mesh=new T.Mesh(g,material(0))
    mesh.name='Continuous filaments'
    group.add(mesh)
    if(beads.length){
      const sphere=new T.SphereGeometry(1,10,7)
      sphere.setAttribute('fibreColour',new T.InstancedBufferAttribute(new Float32Array(beadColours),4))
      const dots=new T.InstancedMesh(sphere,material(1),beads.length/4)
      const matrix=new T.Matrix4()
      for(let i=0;i<beads.length;i+=4){
        const r=beads[i+3]
        matrix.makeScale(r,r,r).setPosition(beads[i],beads[i+1],beads[i+2])
        dots.setMatrixAt(i/4,matrix)
      }
      dots.name='Junctions and particles'
      group.add(dots)
    }
    return group
  }
  return {group,fibre,bead,finish}
}

function scaffold(){
  const rand=rng(68281)
  const b=builder(new T.Quaternion().setFromAxisAngle(v(0,0,1),.36).multiply(xyz(.88,-.1,0)))
  const pigment=()=>colour(0x1276f6).lerp(colour(0x56e4ff),rand()**1.55)
  const width=1.115,height=.72
  function point(x,y,z){
    // The overall undulation is shared by all fibres, but each path lifts
    // independently as it crosses neighbouring strands.
    const wave=.115*sin(4.8*x+1.7*y+.5)+.068*cos(4.6*y-1.5*x)+.021*sin(11*x-5*y)
    return v(x+.023*sin(6*y+x),y+.034*sin(5*x+y),z+wave)
  }
  for(let i=0;i<305;i++){
    const a=i%3===0?rand()*PI:rand()*1.75-.875
    const dx=cos(a),dy=sin(a)
    const x=(rand()*2-1)*width,y=(rand()*2-1)*height
    const X=[(-width-x)/dx,(width-x)/dx],Y=[(-height-y)/dy,(height-y)/dy]
    const lo=max(min(...X),min(...Y)),hi=min(max(...X),max(...Y))
    if(hi-lo<.08) continue
    const z=(rand()-.5)*.227
    const p=tau*rand(),q=tau*rand(),k=4+6*rand()
    const strand=[],steps=max(6,Math.ceil((hi-lo)*14))
    const radius=.0043+.0068*rand()**2
    for(let j=0;j<=steps;j++){
      const t=lo+(hi-lo)*j/steps
      const fade=.16+.84*unit(min(t-lo,hi-t)*4)
      const lateral=fade*(.067*sin(k*t+p)+.028*cos(t*15+q)+.012*sin(t*22+p))
      const along=t+.033*sin(11*t-q)*fade
      strand.push(point(x+dx*along-dy*lateral,y+dy*along+dx*lateral,z+.015*sin(t*14+p)+.016*cos(6*t+q)))
    }
    const exposed=.27+.8*(abs(z)/.113)**1.8
    b.fibre(strand,radius,pigment(),(p,t)=>{
      const side=max(abs(p.x)/width,abs(p.y)/height)
      return (.96+.12*sin(k*t+q))*max(exposed,.77*unit((side-.84)*6))
    })
  }
  // Loose coils on both outer faces and alternating returns along the edges.
  for(let i=0;i<44;i++){
    const x=(rand()-.5)*1.64,y=(rand()-.5)*.95,z=(i%3?-1:1)*.119
    const angle=rand()*tau,r=.095+rand()*.17,spin=rand()*tau
    const strand=[]
    for(let j=0;j<=30;j++){
      const t=j*tau/30
      const a=t+spin,u=r*cos(a)+.102*(j/30-.5),w=.48*r*sin(a)+.05*sin(2*a+.7)
      strand.push(point(x+u*cos(angle)-w*sin(angle),y+u*sin(angle)+w*cos(angle),z+.025*sin(t+angle)))
    }
    b.fibre(strand,.004+rand()*.0038,pigment(),1.06)
  }
  for(let i=0;i<74;i++){
    const side=i%2===0?1:-1,along=i<50,s=rand()*tau
    const strand=[]
    for(let j=0;j<=32;j++){
      const t=j/32
      const u=(2*t-1)*(along?width:height)
      const edge=(along?height:width)*side*(.96+.021*sin(16*t+s)+.017*cos(21*t-s))
      const z=.113*sin(t*13+s)+.013*cos(t*25+s)
      strand.push(along?point(u,edge,z):point(edge,u,z))
    }
    b.fibre(strand,.0045+.004*rand(),pigment(),.63+.19*rand())
  }
  return b.finish()
}

function sphere(section){
  const rand=rng(86032),particles=rng(1553),b=builder(xyz(0,0,0))
  const opening=v(.60,.34,.75).normalize()
  const tint=()=>colour(0x0b948f).lerp(colour(0x9dffcf),rand()**1.1)
  const gold=colour(0xffae22)
  const distance=p=>opening.dot(p)-.46*p.length()
  // Sub-surface tethers with a compact, disordered network of attachment sites.
  const nodes=[]
  for(let i=0;i<82;i++)nodes.push(direction(rand).multiplyScalar(.93*rand()**.32))
  for(let i=0;i<nodes.length;i++){
    const x=nodes[i]
    const links=nodes.map((p,id)=>({p,id,d:p.distanceToSquared(x)})).sort((a,b)=>a.d-b.d)
    b.bead(x,.015+.024*rand(),colour(0x28c9ba),.39)
    for(const item of links.slice(1,7)){
      if(item.id<i)continue
      const mid=direction(rand).multiplyScalar(.055+.06*rand())
      const path=[]
      for(let j=0;j<=6;j++)path.push(x.clone().lerp(item.p,j/6).addScaledVector(mid,sin(j*PI/6)))
      b.fibre(path,.007+.01*rand(),tint(),.24+.17*rand())
    }
  }
  for(let i=0;i<130;i++){
    const pole=direction(rand)
    const u=v().crossVectors(pole,abs(pole.z)<.85?v(0,0,1):v(1,0,0)).normalize()
    const w=v().crossVectors(pole,u)
    const r=1.00+.275*rand(),seed=rand()*tau,phase=rand()*tau
    const k=3+Math.floor(rand()*6),count=68
    const c=tint(),radius=.007+.008*rand()
    const occlusion=p=>.22+.84*unit((p.length()-.952)*2.98)**1.4
    const strand=[]
    for(let j=0;j<=count;j++){
      const a=j*tau/count
      const theta=a+.065*sin(5*a+seed)+.048*cos(8*a+phase)
      const lift=.145*sin(k*a+seed)+.089*sin(4*a+phase)+.02*cos(11*a+seed)
      const p=u.clone().multiplyScalar(cos(theta)).addScaledVector(w,sin(theta)).addScaledVector(pole,lift)
      p.setLength(r+.042*sin(6*a+phase)+.026*cos(9*a+seed))
      strand.push(p)
    }
    if(!section){
      b.fibre(strand,radius,c,occlusion)
      if(r>1.205)for(let j=0;j<11;j++){
        const p=strand[Math.floor(count*(j+particles())/11)].clone()
        const size=.019+particles()**1.65*.043
        p.setLength(p.length()+.58*size)
        b.bead(p,size,gold.clone().lerp(colour(0xffec8c),particles()*.88),1)
      }
      continue
    }
    // Cut every strand at the same physical boundary. Cap the individual
    // ends, retaining the back and the full depth of the porous wall.
    let piece=distance(strand[0])<=0?[strand[0]]:[]
    for(let j=1;j<strand.length;j++){
      const prev=strand[j-1],p=strand[j],a=distance(prev),d=distance(p)
      if((a>0)!==(d>0)){
        const end=prev.clone().lerp(p,a/(a-d))
        piece.push(end)
        b.bead(end,radius*1.02,colour(0xc4ffee),.9)
        if(d>0){b.fibre(piece,radius,c,occlusion);piece=[]}
      }
      if(d<=0)piece.push(p)
    }
    b.fibre(piece,radius,c,occlusion)
  }
  return b.finish()
}

const waterVertex=/* glsl */`
varying vec3 viewN,eye,local;
void main(){
  vec4 cameraP=modelViewMatrix*vec4(position,1.);
  eye=-cameraP.xyz;
  viewN=normalMatrix*normal;
  local=position;
  gl_Position=projectionMatrix*cameraP;
}`
const waterFragment=/* glsl */`
varying vec3 viewN,eye,local;
float positive(float x){return clamp(x,0.,1.);}
void main(){
  vec3 V=normalize(eye);
  vec3 N=normalize(viewN);
  #ifdef BACK_WALL
    N=-N;
  #endif
  vec3 p=local;
  // Slightly rippled, hydrated interface with a broad sky reflection and
  // narrower grazing-angle reflections along the rounded edges.
  vec3 perturb=sin(16.*p.yzx+2.*sin(11.*p.zxy))*.028+cos(42.*p.zxy+3.*p.yzx)*.012;
  vec3 r=reflect(-V,normalize(N+perturb));
  float facing=positive(dot(N,V));
  float rim=pow(1.-facing,2.5);
  float tangential=min(max(abs(p.x),abs(p.y)),min(max(abs(p.x),abs(p.z)),max(abs(p.y),abs(p.z))));
  float crease=smoothstep(.655,.81,tangential);
  float band=pow(positive(dot(r,vec3(-.38,.81,.442))),18.);
  float side=pow(positive(dot(r,vec3(.66,.36,-.659))),56.);
  float strip=exp(-45.*abs(.35*r.x+r.y-.14));
  float sky=positive(.42+.58*r.y);
  float soft=sky*sky;
  float sheen=band+side+strip*.46;
  float face=positive(.45+.52*dot(N,vec3(-.56,.738,.38)));
  vec3 milk=mix(vec3(.04,.39,.63),vec3(.36,.87,.97),soft);
  vec3 colour=milk*(.32+.63*face)+vec3(.61,.94,1.)*(.89*rim+sheen+.28*crease);
  float alpha=.075+.09*face+.11*soft+.63*rim+.27*crease+.73*sheen;
  #ifdef BACK_WALL
    alpha=.46+.31*rim+.13*soft+.20*crease;
    colour=mix(vec3(.015,.073,.16),colour,.33+.14*crease);
  #endif
  gl_FragColor=vec4(colour,min(.96,alpha));
  #include <colorspace_fragment>
}`

function hydrogel(){
  const rand=rng(78412)
  const orient=xyz(.327,-.55,-.033)
  const b=builder(orient)
  const pigments=[0x19d7b0,0xec9a31,0x2885ed].map(colour)
  const key=v(-.3,.56,.69).normalize()
  const light=p=>.47+.49*unit(.48+.62*key.dot(p))
  const nodes=[],N=5
  const steps=[1,N,N*N]
  const perturb=x=>x*.335-.67+(rand()-.5)*.12
  for(let i=0;i<N**3;i++){
    const p=v(perturb(i%N),perturb(Math.floor(i/N)%N),perturb(Math.floor(i/N/N)))
    nodes.push(p)
  }
  const links=new Array(nodes.length).fill(0)
  for(const [i,p] of nodes.entries()){
    for(const [axis,step] of steps.entries()){
      if(Math.floor(i/step)%N===N-1 || rand()>.64)continue
      const j=i+step,end=nodes[j]
      const wiggle=direction(rand).multiplyScalar(.095+.06*rand())
      const bend=direction(rand).multiplyScalar(.048+.074*rand())
      const phase=rand()*tau,strand=[]
      const pigment=pigments[axis].clone().lerp(colour(0x91ffff),rand()*.09)
      for(let k=0;k<=16;k++){
        const t=k/16
        const offset=p.clone().lerp(end,t)
        offset.addScaledVector(wiggle,sin(t*PI)).addScaledVector(bend,sin(t*tau))
        offset.addScaledVector(wiggle,.14*sin(3*t*tau+phase)*sin(PI*t))
        offset.clampScalar(-.756,.756)
        strand.push(offset)
      }
      b.fibre(strand,.011+.006*rand(),pigment,light,7)
      if(rand()<.33)b.bead(strand[8],.025,pigment,.94)
      links[i]++
      links[j]++
    }
  }
  // Junctions, free chain ends and small, unbound solvent inclusions.
  for(const [i,p] of nodes.entries())if(links[i]){
    const junction=links[i]>2
    b.bead(p,junction ? .039+.024*rand():.022,colour(junction?0xffb655:0x98f1ed),light(p))
  }
  for(let i=0;i<490;i++){
    const p=v(rand()-.5,rand()-.5,rand()-.5).multiplyScalar(1.53)
    const r=.003+rand()**6*.018
    b.bead(p,r,colour(0x72dfff),.58+.4*rand())
  }
  const geometry=new RoundedBoxGeometry(1.68,1.68,1.68,6,.126)
  const positions=geometry.getAttribute('position'),normals=geometry.getAttribute('normal')
  for(let i=0;i<positions.count;i++){
    const p=v().fromBufferAttribute(positions,i)
    const n=v().fromBufferAttribute(normals,i)
    const displacement=.014*sin(6*p.x-2*p.y)*cos(5*p.z+2*p.y)+.009*sin(6*p.y-4*p.z)
    p.addScaledVector(n,displacement)
    positions.setXYZ(i,p.x,p.y,p.z)
  }
  for(const back of [true,false]){
    const material=new T.ShaderMaterial({
      vertexShader:waterVertex,fragmentShader:waterFragment,
      transparent:true,side:back?T.BackSide:T.FrontSide,depthWrite:false,
      defines:back?{BACK_WALL:1}:{}
    })
    const wall=new T.Mesh(geometry,material)
    wall.quaternion.copy(orient)
    wall.name=back?'Gel boundary – far surface':'Gel boundary – near surface'
    wall.renderOrder=back?1:2
    b.group.add(wall)
  }
  return b.finish()
}

export function materials(id){
  switch(id){
    case 'B01':return scaffold()
    case 'B02':return sphere(false)
    case 'B03':return sphere(true)
    case 'B04':return hydrogel()
    default:throw new RangeError('Unknown biomaterial '+id)
  }
}
