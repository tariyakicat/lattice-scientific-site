import * as THREE from 'three'

const {sin,cos,PI,max,min,pow,sqrt}=Math
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),TAU=2*PI
function unit(v){return v.clone().normalize()}
function tangent(v){return V().crossVectors(Math.abs(v.y)<.8?V(0,1,0):V(1,0,0),v).normalize()}
function fan(d,a){
  const x=tangent(d),y=V().crossVectors(d,x)
  return x.multiplyScalar(cos(a)).addScaledVector(y,sin(a))
}
function deterministic(){
  let seq=218571
  return ()=>{seq=(Math.imul(seq,1664525)+1013904223)>>>0;return seq/4294967296}
}
const vs=`
attribute vec4 prop;
uniform float seconds;
varying vec4 info;
varying vec3 L,E,N,central;
void main(){
  vec3 p=position;
  if(prop.z<.5){
   float distal=smoothstep(.82,2.55,length(p));
   p+=distal*.018*sin(p.yzx*4.3+p.zxy+seconds*.78);
  }
  N=normalize(normalMatrix*normal);
  L=p;
  vec4 q=modelViewMatrix*vec4(p,1.);
  E=-q.xyz;
  info=prop;
  central=-(modelViewMatrix*vec4(0.,0.,0.,1.)).xyz;
  gl_Position=projectionMatrix*q;
}`
const common=`
uniform float seconds;
varying vec3 L,E,N,central;
varying vec4 info;
float powLobe(vec3 x,vec3 d,float p){return pow(max(0.,dot(x,normalize(d))),p);}
float sq(float x){return x*x;}
float hash(vec3 p){
  p=fract(p*.1031);
  p+=dot(p,p.zyx+33.33);
  return fract((p.x+p.y)*p.z);
}
float n3(vec3 v){
 vec3 p=floor(v),f=fract(v);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(p),hash(p+vec3(1.,0.,0.)),f.x),
                mix(hash(p+vec3(0.,1.,0.)),hash(p+vec3(1.,1.,0.)),f.x),f.y),
            mix(mix(hash(p+vec3(0.,0.,1.)),hash(p+vec3(1.,0.,1.)),f.x),
                mix(hash(p+vec3(0.,1.,1.)),hash(p+1.),f.x),f.y),f.z);
}
vec3 jewels(vec3 n,vec3 v){
 vec3 r=reflect(-v,n);
 float l=powLobe(r,vec3(.59,.68,.1),25.)*.95+powLobe(r,vec3(-.84,.24,.39),15.)*.64;
 float strip=pow(max(0.,1.-abs(.56*r.x+.87*r.y-.3)),49.)*smoothstep(-.42,.17,r.z);
 float key=powLobe(r,vec3(.33,.64,.62),72.);
 float aqua=powLobe(r,vec3(.78,-.41,-.43),19.)+powLobe(r,vec3(-.52,.77,-.42),9.);
 float soft=powLobe(r,vec3(-.23,-.9,-.46),54.);
 return vec3(.9,1.,1.)*(l+strip*.58+1.67*key)+vec3(.51,.9,1.)*aqua+vec3(1.,.87,.61)*soft;
}
`
const arbors=common+`
void main(){
 vec3 n=normalize(N),v=normalize(E);
 float side=clamp(dot(n,v),.0,1.);
 float ridge=pow(1.-side,2.8);
 float u=info.x*6.2831853;
 float s=info.y;
 float phi=info.w;
 float m=u+.29*sin(4.8*s+phi)+.16*sin(3.*u+11.*s+phi)+.04*cos(17.*s+phi+8.*u);
 float bundle=cos(17.*m+sin(9.*m+21.*s+phi)+.5*cos(16.*s+3.*u));
 float filament=pow(.5+.5*bundle,9.);
 float goss=.5+.5*sin(u*34.+sin(12.*m+5.*s)*2.+sin(s*25.+phi)*.7);
 float pulse=fract(seconds*.28+.22*phi-.29*s);
 float hot=exp(-sq((pulse-.49)*22.));
 float off=exp(-sq((pulse-.43)*11.));
 float rear=clamp(length(central)-length(E),-1.,1.);
 float reach=smoothstep(.75,2.25,length(L));
 float diffuse=powLobe(n,vec3(.43,.77,.66),1.2);
 float rim=powLobe(n,vec3(-.85,.75,-.14),2.3);
 float bounce=powLobe(n,vec3(.24,-.78,.34),4.);
 vec3 sheen=jewels(n,v);
 float glass=.45+.12*sin(u*6.+s*11.)+.26*filament+.16*goss;
 vec3 color=mix(vec3(.022,.155,.161),vec3(.28,.77,.79),diffuse*.75+.29*rim);
 color+=vec3(.51,.83,.85)*(.74*ridge+.31*rim+.28*bounce);
 color+=vec3(.18,.27,.25)*(filament+.51*goss)*(.18+glass+.24*reach);
 color+=sheen*glass;
 float cable=pow(.5+.5*cos(u*5.+.58*sin(8.*s)+phi),7.);
 float vein=pow(.5+.5*cos(11.*m+.42*sin(12.*s+phi)),19.);
 float stem=1.-smoothstep(.51,1.21,length(L));
 float fire=stem*(cable*.24+vein*.39+.21)+(.04+.16*off)*vein;
 fire+=hot*(.42+filament*.55+vein*.72)+off*(.13+cable*.23);
 color=mix(color,color*vec3(1.,.73,.55)+vec3(1.,.46,.05)*fire,clamp(fire*5.,0.,1.));
 color+=vec3(1.,.72,.27)*(.27*cable+.13*vein)*(.67+.33*cos(s*10.+phi));
 color*=.48+.57*smoothstep(-.92,.39,rear);
 color*=1.-.18*smoothstep(1.77,2.44,length(L));
 float miss=length(cross(v,central));
 color+=vec3(.39,.13,.011)*(1.-smoothstep(.2,.65,miss));
 float fade=mix(1.,smoothstep(.055,.315,miss),smoothstep(.01,.53,rear));
 float blend=smoothstep(.50,.73,length(L));
 if(blend<.06)discard;
 gl_FragColor=vec4(color,fade*blend);
}`
const organelle=common+`
void main(){
 vec3 n=normalize(N),v=normalize(E);
 float diffuse=.49+.49*dot(n,normalize(vec3(.43,.72,.54)));
 float grazing=pow(1.-abs(dot(v,n)),2.);
 float typ=info.z;
 float strip=.5+.5*sin(info.x*37.6991+info.w+sin(info.y*16.)*.9);
 vec3 color;
 if(typ<1.5){
    color=vec3(.028,.115,.083)+vec3(.22,.48,.41)*diffuse*diffuse;
    color+=vec3(.74,.85,.65)*grazing;
 }else if(typ<2.5){
    color=mix(vec3(.49,.13,.04),vec3(1.,.83,.36),diffuse);
 }else{
   color=mix(vec3(.056,.19,.155),vec3(.71,.81,.60),diffuse*diffuse);
   color+=vec3(.3,.26,.11)*grazing;
 }
 color+=jewels(n,v)*(.22+.25*strip);
 float warmth=1.-smoothstep(.12,.62,length(cross(v,central)));
 color+=vec3(.23,.051,.008)*warmth;
 color*=mix(.38,1.,smoothstep(-.53,.41,length(central)-length(E)));
 float alpha=smoothstep(.068,.26,length(cross(v,central)));
 gl_FragColor=vec4(color,alpha);
}`
const corona=common+`
void main(){
 vec3 n=normalize(N),v=normalize(E);
 vec3 p=L*12.;
 float d=n3(p*2.9)*.51+n3(p*6.7)*.27+n3(p*13.6)*.15+n3(p*24.4)*.07;
 float diffuse=dot(n,normalize(vec3(.42,.8,.11)));
 float vein=pow(max(0.,1.-abs(d-.54)*6.4),4.);
 float edge=pow(1.-max(.0,dot(n,v)),2.4);
 float sunset=clamp(.33+diffuse*.57+.17*sin(seconds*1.55)*.24,0.,1.);
 vec3 color=mix(vec3(.47,.034,.007),vec3(1.14,.42,.08),sunset);
 color*=.47+1.16*d;
 color+=vec3(.53,.21,.055)*vein+vec3(.65,.42,.09)*edge+vec3(.62,.27,.072)*pow(d,5.);
 color+=vec3(.82,.47,.15)*powLobe(n,vec3(.18,.89,.28),10.)*(.41+.63*d);
 color+=jewels(n,v)*.11;
 gl_FragColor=vec4(color,1.);
}`
const membrane=common+`
void main(){
 vec3 n=normalize(N),v=normalize(E);
 float front=dot(n,v);
 float thickness=pow(1.-abs(front),1.8);
 vec3 q=L*11.;
 float film=n3(q)*.63+n3(q*3.7)*.27+n3(q*13.)*.10;
 float crack=pow(max(0.,1.-abs(.54-film)*6.),5.);
 float key=powLobe(n,vec3(.4,.65,.43),1.8);
 float edge=powLobe(n,vec3(-.6,.98,-.3),2.);
 vec3 color=mix(vec3(.007,.111,.118),vec3(.19,.68,.7),.16+.35*film+.35*key);
 color+=vec3(.58,.77,.72)*(.79*thickness+.24*edge+.36*crack);
 vec3 shine=jewels(n,v)*(.47+.34*film);
 color+=shine;
 float nearCore=1.-smoothstep(.1,.58,length(cross(v,central)));
 color+=vec3(.87,.32,.058)*nearCore;
 float opacity=.13+.13*film+thickness*.86+shine.y*.47+crack*.19;
 if(!gl_FrontFacing){opacity=.91;color*=.34;}
 else opacity*=1.-nearCore*.78;
 gl_FragColor=vec4(color,clamp(opacity,.04,1.));
}`
const sparkleVertex=`
attribute vec4 spec;
uniform float seconds,px;
varying vec4 data;
varying float depth;
void main(){
 vec3 p=position;
 float distal=smoothstep(.82,2.55,length(p));
 p+=distal*.018*sin(p.yzx*4.3+p.zxy+seconds*.78);
 vec4 q=modelViewMatrix*vec4(p,1.);
 data=spec;
 float dist=length(q.xyz);
 depth=length((modelViewMatrix*vec4(0.,0.,0.,1.)).xyz)-dist;
 float wave=fract(seconds*.28+.22*spec.w-.29*spec.z);
 float bright=exp(-pow(abs(wave-.49)*23.,2.));
 data.z=bright;
 if(data.y>1.5)data.z=.68+.32*sin(1.7*seconds+spec.w*11.);
 gl_PointSize=clamp(spec.x*px*projectionMatrix[1][1]/max(1.,-q.z)*(.5+.34*bright),1.3,55.);
 gl_Position=projectionMatrix*q;
}`
const sparkleFrag=`
varying vec4 data;varying float depth;
void main(){
 vec2 xy=2.*gl_PointCoord-1.;
 float r=length(xy);if(r>1.)discard;
 vec3 n=vec3(xy,sqrt(max(0.,1.-r*r)));
 float spec=pow(max(0.,dot(n,normalize(vec3(.31,-.61,.64)))),16.);
 float l=.41+.36*dot(n,normalize(vec3(.15,-.83,.39)));
 vec3 tint=(data.y<.5?vec3(.66,.94,.91):vec3(.98,.82,.5));
 vec3 color=tint*(l+.21*r*r)+vec3(.92,.99,1.)*(spec+.22*pow(r,4.));
 color=mix(color,vec3(1.,.46,.11)+vec3(.76,.61,.14)*(1.-r),data.z);
 float alpha=1.-smoothstep(.76,1.,r);
 if(data.y>1.5){color=vec3(1.,.44,.044); alpha=pow(1.-r,1.75)*data.z;}
 gl_FragColor=vec4(color*(.58+.52*smoothstep(-.76,.25,depth)),alpha);
}`


function geometryBank(){
 const xyz=[],normals=[],props=[],indices=[]
 function tube(nodes,r,segments,kind,phase,arc=0,squish=1,ref=null){
  const start=xyz.length/3
  let side=ref?ref.clone():tangent(unit(nodes[1].clone().sub(nodes[0])))
  for(let j=0;j<nodes.length;j++){
    const a=max(j-1,0),b=min(nodes.length-1,j+1)
    const dir=nodes[b].clone().sub(nodes[a])
    const slope=(r[a]-r[b])/max(.0001,dir.length())
    dir.normalize()
    if(j>0)arc+=nodes[j].distanceTo(nodes[j-1])
    side.addScaledVector(dir,-side.dot(dir)).normalize()
    const other=V().crossVectors(dir,side).normalize()
    for(let k=0;k<=segments;k++){
      const f=k/segments,t=f*TAU,ct=cos(t),st=sin(t)
      const perturb=1+.045*sin(3*t+phase+arc*10)+.027*cos(5*t+8*arc)
      const p=nodes[j].clone().addScaledVector(side,ct*perturb*r[j]).addScaledVector(other,st*squish*perturb*r[j])
      const n=side.clone().multiplyScalar(ct).addScaledVector(other,st/squish).addScaledVector(dir,slope).normalize()
      xyz.push(p.x,p.y,p.z);normals.push(n.x,n.y,n.z);props.push(f,arc,kind,phase)
      if(j&&k){let m=start+j*(segments+1)+k,q=m-segments-1;indices.push(q-1,q,m-1,q,m,m-1)}
    }
  }
 }
 function geometry(){
   const g=new THREE.BufferGeometry()
   g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3))
   g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3))
   g.setAttribute('prop',new THREE.Float32BufferAttribute(props,4))
   g.setIndex(indices)
   return g
 }
 return {tube,geometry}
}
function tissue(detail,displace){
 const g=new THREE.IcosahedronGeometry(1,detail)
 const a=g.attributes.position,n=g.attributes.normal
 const perturb=(p)=>p.clone().multiplyScalar(displace(p))
 for(let i=0;i<a.count;i++){
   const d=V().fromBufferAttribute(a,i),u=tangent(d),v=V().crossVectors(d,u)
   const p=perturb(d),dx=perturb(unit(d.clone().addScaledVector(u,.0035))).sub(p),dy=perturb(unit(d.clone().addScaledVector(v,.0035))).sub(p)
   const nn=dx.cross(dy).normalize()
   a.setXYZ(i,p.x,p.y,p.z);n.setXYZ(i,nn.x,nn.y,nn.z)
 }
 const kinds=new Float32Array(a.count*4)
 for(let j=2;j<kinds.length;j+=4)kinds[j]=5
 g.setAttribute('prop',new THREE.Float32BufferAttribute(kinds,4))
 return g
}
export function neuron(){
 const group=new THREE.Group(),rng=deterministic(),rand=(l,h)=>l+(h-l)*rng()
 const u={seconds:{value:0},px:{value:820}}
 const branches=geometryBank(),inside=geometryBank()
 const glimmer=[],pearls=[],fiberEnds=[],fiberColor=[]
 function sphereDir(){
   const y=rand(-1,1),a=rng()*TAU,r=sqrt(1-y*y)
   return V(r*cos(a),y,r*sin(a))
 }
 function pearl(p,size,kind,age=0,ph=0){glimmer.push(p.x,p.y,p.z);pearls.push(size,kind,age,ph)}
 function fibril(points,color){
   for(let j=0;j<points.length-1;j++){
     const a=points[j],b=points[j+1]
     fiberEnds.push(a.x,a.y,a.z,b.x,b.y,b.z)
     fiberColor.push(...color,...color)
   }
 }
 const dirs=[
  [-.86,-.5,.13],[.44,.81,.1],[-.57,.77,.13],[.94,.22,-.31],[.74,-.65,.22],
  [-.06,-.9,-.08],[-.88,.02,-.47],[-.73,.18,.69],[.41,-.16,-.9],[.51,.36,.73],
  [-.14,.58,-.8],[-.21,-.58,.83]
 ].map(x=>V(...x).normalize())
 function shape(d){
   let stretch=0
   for(const a of dirs){stretch+=.211*Math.exp((d.dot(a)-1)*32)}
   return .583+stretch+.014*sin(5*d.x+7*d.y)*sin(5*d.z-3*d.x)+.007*sin(d.x*17+d.z*11)*sin(d.y*14)+.004*cos(31*d.x+26*d.z-12*d.y)
 }
 function mesh(geo,frag,order,settings={}){
   const m=new THREE.ShaderMaterial({vertexShader:vs,fragmentShader:frag,uniforms:u,...settings})
   const obj=new THREE.Mesh(geo,m);obj.renderOrder=order;group.add(obj);return obj
 }
 const shell=tissue(29,shape)
 mesh(shell,membrane,3,{side:THREE.DoubleSide,transparent:true,depthWrite:false})
 const hot=tissue(17,p=>.182+.004*sin(12*p.y+3*p.z)*sin(p.x*13.)+.003*cos(p.z*28+p.x*17)*sin(21*p.y))
 const nucleus=mesh(hot,corona,0)
 nucleus.position.set(.014,.006,.023)
 // Axon and dendritic arborizations. All attachment sites are samples on the parent curve.
 function limb(p0,axis,len,rad,level,ph,origin,axon=false){
   const rows=[30,13,8,5][level],segments=[17,9,6,4][level],nodes=[],widths=[],run=[]
   const phase=rand(0,TAU)
   const u=fan(axis,phase),v=V().crossVectors(axis,u)
   let p=p0.clone(),dir=axis.clone(),s=origin
   for(let j=0;j<=rows;j++){
     const f=j/rows
     if(j){
       const f1=(j-.5)/rows,stiff=level===0?min(1,f1*3):1
       let bend=axon?.27:level===0?.34:.41
       dir=axis.clone().addScaledVector(u,bend*stiff*(sin(f1*9+ph)+.42*sin(19*f1+phase))).addScaledVector(v,.67*bend*stiff*cos(f1*11+phase))
       dir.addScaledVector(sphereDir(),stiff*(.04+.061*level)).normalize()
       p=p.clone().addScaledVector(dir,len/rows);s+=len/rows
     }
     const trunk=axon?.083:.056
     let r=level===0?(.179*Math.exp(-6.4*f*len)+trunk*(1-(axon?.33:.79)*f)):rad*(1-.9*f)
     r*=1+.065*sin(phase+f*21)+.035*sin(f*56+ph)
     if(level===3&&j===rows)r=.0006
     nodes.push(p);widths.push(r);run.push(s)
     const beadRate=level===0?1.4:level===1?.86:level===2?.42:.16
     for(let n=0;n<beadRate;n++)if(rng()<beadRate-n){
       const size=level===0?rand(.009,.041):level===1?rand(.006,.026):rand(.003,.015)
       pearl(p.clone().addScaledVector(fan(dir,rng()*TAU),r+size*.07),size,rng()<.75?0:1,s,ph)
     }
     if(level<2&&rng()<.11)pearl(p.clone().addScaledVector(fan(dir,phase),r),rand(.03,.075),2,s,ph)
   }
   branches.tube(nodes,widths,segments,0,ph,origin)
   if(level===3||level===2&&rng()<.42){
     pearl(nodes[rows],rand(.006,.014),rng()>.8?1:0,s,ph);return
   }
   const arms=level===0?(axon?2:4):level===1?(rng()<.51?3:2):2
   for(let j=0;j<arms;j++){
     let k=level===0?(axon?12+9*j:8+j*6+Math.floor(rand(-1,2))):level===1?Math.round((.31+.57*j/(arms-1))*rows):j?rows-1:4
     const forward=unit(nodes[k+1].clone().sub(nodes[k-1]))
     const normal=fan(forward,phase+2.55*j+rand(-.3,.3))
     const tilt=rand(.37,1.11),direction=forward.multiplyScalar(cos(tilt)).addScaledVector(normal,sin(tilt)).normalize()
     const nextLen=level===0?rand(.44,.72)*(1.04-k*.012):level===1?rand(.16,.37):rand(.078,.21)
     const nextRad=level===0?min(.045,widths[k]*.63):widths[k]*.61
     limb(nodes[k],direction,nextLen,nextRad,level+1,ph,run[k])
   }
   if(level<=1){
     for(let j=0;j<rows*.38;j++){
       const k=Math.floor(rand(rows*.24,rows-.1)),d=unit(nodes[k+1].clone().sub(nodes[k-1]))
       const q=fan(d,rng()*TAU),tip=nodes[k].clone().addScaledVector(q,widths[k]+rand(.019,.084)).addScaledVector(d,.019)
       const radius=level===0?.008:.004
       branches.tube([nodes[k],tip],[radius,.0016],5,0,ph,run[k])
       pearl(tip,rand(.004,.016),rng()>.8?1:0,run[k],ph)
     }
   }
 }
 dirs.forEach((d,i)=>{
   const l=i===0?2.14:i<=6?rand(1.29,1.65):rand(1.02,1.37)
   limb(d.clone().multiplyScalar(.503),d,l,.24,0,i*.685+.12,.503,i===0)
 })
 mesh(branches.geometry(),arbors,2,{transparent:true,depthWrite:true})
 // Bundles of axoplasmic filaments continue through the transparent soma.
 for(const [i,dir] of dirs.entries()){
   const ph=i*.68
   for(let j=0;j<27;j++){
     const start=sphereDir().multiplyScalar(rand(.191,.359))
     const c1=start.clone().addScaledVector(dir,.14).addScaledVector(sphereDir(),.22)
     const end=dir.clone().multiplyScalar(.687).addScaledVector(fan(dir,rng()*TAU),rand(.01,.14))
     const c2=end.clone().multiplyScalar(.69).addScaledVector(sphereDir(),.09)
     const chain=new THREE.CubicBezierCurve3(start,c1,c2,end).getPoints(15)
     for(let k=1;k<chain.length-1;k++)chain[k].addScaledVector(sphereDir(),rand(.003,.016))
     fibril(chain,rng()<.43?[1.,.44,.12]:[.09,.44,.39])
     if(j%3===0)pearl(chain[3],rand(.012,.036),1,.31,ph)
   }
 }
 for(let j=0;j<108;j++){
   const d=sphereDir(),u=tangent(d),v=V().crossVectors(d,u),pts=[]
   const angle=rand(0,TAU),len=rand(.33,1.82)
   for(let k=0;k<=15;k++){
     const a=angle+k*len/15
     const p=u.clone().multiplyScalar(cos(a)).addScaledVector(v,sin(a))
     pts.push(p.multiplyScalar(.226+.029*sin(j+4*a)+rand(-.01,.01)).addScaledVector(d,.04*sin(5*a)))
   }
   fibril(pts,[1.,rand(.19,.58),.017])
 }

 // Mitochondrial bodies and folded cristae.
 function mitochondrion(d,a,scale){
   const u=fan(d,a),v=V().crossVectors(d,u)
   const center=d.clone().multiplyScalar(.464)
   function place(t,theta,off=0){
     const q=center.clone().addScaledVector(u,t*.128*scale).addScaledVector(v,(t*t-.42)*.029*scale)
     const R=.056*scale*sqrt(max(.0001,1-t*t))+off
     return q.addScaledVector(d,R*cos(theta)).addScaledVector(v,R*sin(theta))
   }
   const axis=[],radius=[]
   for(let i=0;i<=18;i++){
     const t=i/9-1.
     axis.push(center.clone().addScaledVector(u,.128*t*scale).addScaledVector(v,(t*t-.42)*.029*scale))
     radius.push(.056*scale*sqrt(max(.0001,1-t*t)))
   }
   inside.tube(axis,radius,12,1,a)
   const rib=[],radii=[]
   for(let i=0;i<=74;i++){
     const t=(i/37-1)*.88
     const theta=sin(t*21)*.76
     rib.push(place(t,theta,.003));radii.push(.0024+.0009*cos(27*t))
   }
   inside.tube(rib,radii,4,2,a)
   for(const sign of [-1,1]){
     const side=[]
     for(let j=0;j<=20;j++)side.push(place((j/10-1)*.987,sign*1.28,.0015))
     inside.tube(side,side.map(()=>.003),4,3,a)
   }
 }
 function golgi(d,ang){
   const u=fan(d,ang),v=V().crossVectors(d,u)
   for(let j=0;j<6;j++){
     let q=[],r=[]
     for(let i=0;i<=19;i++){
       const f=i/19,t=(f-.5)*2
       const x=t*(.104+.007*j)
       const y=(j-2.5)*.024+.029*cos(4*t)+.011*sin(6*t+ang)
       const z=.472+.021*cos(3*t)+.006*sin(8*t+j*.55)
       q.push(d.clone().multiplyScalar(z).addScaledVector(u,x).addScaledVector(v,y))
       r.push((.031+.014*pow(t,6))*(i===0||i===19?.08:1.))
     }
     inside.tube(q,r,10,3,ang,0,.3,d)
     if(j%2===0)for(const k of [0,19]){
       pearl(q[k].clone().addScaledVector(v,.015),rand(.014,.041),0,0,ang)
     }
   }
 }
 const organs=[
   [-.58,.62,.69],[.56,-.54,.72],[.77,.47,.39],[-.6,-.69,.53],
   [-.83,.15,-.43],[.35,.92,-.36],[.37,-.52,-.7],[-.21,-.35,-.92],
   [-.11,-.91,.1],[.97,-.15,-.3]
 ]
 organs.forEach((p,i)=>mitochondrion(V(...p).normalize(),i*1.61+.66,rand(.75,1.14)))
 ;[[-.7,.04,.76],[.31,-.78,.55],[.04,.58,-.82],[.73,.22,-.7],[-.59,-.6,-.44]].forEach((p,i)=>golgi(V(...p).normalize(),i+1.1))
 mesh(inside.geometry(),organelle,1,{transparent:true,depthWrite:true})
 for(let i=0;i<610;i++){
   const v=sphereDir()
   const r=i<315?shape(v):rand(.245,.54),size=.005+pow(rng(),4)*.039
   pearl(v.multiplyScalar(r),size,rng()>.82?1:0,r,rand(0,TAU))
 }
 for(let i=0;i<230;i++){
   const v=sphereDir().multiplyScalar(rand(.193,.37))
   pearl(v,rand(.012,.068),2,.26,rng()*TAU)
 }
 const threads=new THREE.BufferGeometry()
 threads.setAttribute('position',new THREE.Float32BufferAttribute(fiberEnds,3))
 threads.setAttribute('color',new THREE.Float32BufferAttribute(fiberColor,3))
 const filaments=new THREE.LineSegments(threads,new THREE.ShaderMaterial({
    vertexShader:`attribute vec3 color;varying vec3 hue;uniform float seconds;void main(){
      hue=color*(.86+.14*sin(1.84*seconds+position.x*18.));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`varying vec3 hue;void main(){gl_FragColor=vec4(hue,.31);}`,
    uniforms:u,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false
 }))
 filaments.renderOrder=4
 group.add(filaments)
 const gc=new THREE.BufferGeometry()
 gc.setAttribute('position',new THREE.Float32BufferAttribute(glimmer,3))
 gc.setAttribute('spec',new THREE.Float32BufferAttribute(pearls,4))
 const beads=new THREE.Points(gc,new THREE.ShaderMaterial({
   uniforms:u,transparent:true,depthWrite:false,vertexShader:sparkleVertex,fragmentShader:sparkleFrag
 }))
 const vp=new THREE.Vector4()
 beads.onBeforeRender=renderer=>{u.px.value=renderer.getCurrentViewport(vp).w}
 beads.renderOrder=5
 group.add(beads)
 const glow=new THREE.Mesh(new THREE.SphereGeometry(.583,32,20),new THREE.ShaderMaterial({
   vertexShader:`varying vec3 N,V; void main(){
     N=normalMatrix*normal;
     vec4 q=modelViewMatrix*vec4(position,1.);
     V=-q.xyz;
     gl_Position=projectionMatrix*q;
   }`,
   fragmentShader:`varying vec3 N,V;uniform float seconds; void main(){
     float d=clamp(dot(normalize(N),normalize(V)),0.,1.);
     float ring=pow(d,11.)*(1.-pow(d,32.));
     float alpha=(.25*pow(d,6.)+.27*ring)*(.86+.14*sin(2.04*seconds));
     gl_FragColor=vec4(1.,.295,.019,alpha);
   }`,
   uniforms:u,transparent:true,depthTest:false,depthWrite:false,blending:THREE.AdditiveBlending
 }))
 glow.renderOrder=6;group.add(glow)
 return {group,update(t){
   u.seconds.value=t
   nucleus.scale.setScalar(1.+.016*sin(2.04*t-.37))
 }}
}
