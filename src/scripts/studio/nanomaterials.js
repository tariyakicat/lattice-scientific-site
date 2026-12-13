import * as T from 'three'
const v=(...args)=>new T.Vector3(...args),tau=Math.PI*2
const {sin,cos,sqrt}=Math
function rand(seed){return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
const up=v(0,1,0)
const vertexShader=[
 'varying vec3 N,V,P;varying float kind,shade;',
 'void main(){',
 ' vec4 p=instanceMatrix*vec4(position,1.);P=p.xyz;',
 ' vec4 pos=modelViewMatrix*p;V=-pos.xyz;',
 ' N=normalize(normalMatrix*(mat3(instanceMatrix)*normal));',
 ' kind=instanceColor.r;shade=instanceColor.g;',
 ' gl_Position=projectionMatrix*pos;',
 '}'
].join('\n')
const fragmentShader=`

varying vec3 N,V,P;
varying float kind,shade;
uniform float time;
uniform float sheets;
float spec(vec3 a,vec3 b,float power){return pow(clamp(dot(a,b),0.,1.),power);}
void main(){
 vec3 n=normalize(N),v=normalize(V),r=reflect(-v,n);
 float f=clamp(1.-dot(n,v),.0,1.);
 vec3 l=normalize(vec3(-.48,.84,.35));
 float key=max(0.,dot(n,l)),g=spec(r,l,18.);
 float streak=pow(max(0.,1.-abs(dot(r,normalize(vec3(1.,.42,.35)))+.07)),12.);
 float top=spec(r,normalize(vec3(.64,.18,-.78)),7.);
 float rail=spec(r,normalize(vec3(-.67,-.42,-.5)),12.);
 float floorLight=spec(r,normalize(vec3(.42,-.64,.65)),25.);
 float a=atan(P.z,P.x);
 float flow=sin(P.y*4.1-time*2.6+a*2.);
 float pulse=smoothstep(.7,1.,flow);
 vec3 inner=normalize(mix(vec3(-P.x,0.,-P.z),vec3(0.,-1.,0.),sheets));
 float heat=(.12+.88*max(0.,dot(n,normalMatrix*inner)))*(.27+.73*pulse);
 vec3 base=vec3(.051,.166,.206);
 vec3 cool=vec3(.42,.94,1.03), hot=vec3(1.,.24,.027);
 vec3 light=vec3(.73,.96,1.);
 if(kind>.5){
   base=vec3(.43,.115,.025);cool=vec3(1.34,.52,.14);light=vec3(1.,.88,.67);
   heat+=.18+(.25+.4*pulse)*step(1.5,kind);
 }else if(kind<-.5){
   base=vec3(.15,.35,.44);cool=vec3(.54,.81,1.);
 }
 float edge=pow(f,2.75);
 vec3 col=base*(.43+1.18*key)+cool*(.1*key+.75*top+.7*rail+.65*edge+.35*floorLight);
 col+=hot*(.48+key)*heat;
 col+=shade*light*(.92*g+.31*pow(key,8.)+.49*streak+1.2*spec(r,l,90.)+1.1*pow(top,4.));
 col+=.8*pow(edge,4.)*light;
 col*=shade*(1.-.81*smoothstep(5.98,8.29,length(V)));
 gl_FragColor=vec4(col,1.);
}`

function lattice(time,sheets,group){
 const rnd=rand(78493),atoms=[],bonds=[],obj=new T.Object3D()
 const metal=new T.ShaderMaterial({vertexShader,fragmentShader:'uniform mat3 normalMatrix;\n'+fragmentShader,uniforms:{time,sheets:{value:sheets}}})
 function add(kind,r,_j,x){
   atoms.push([x,kind,r])
 }
 function join(a,b,r,kind){
   bonds.push([a,kind,r,b])
 }
 function finish(){
   for(const arr of [atoms,bonds]){
     const geo=arr===atoms?new T.SphereGeometry(1,16,10):new T.CylinderGeometry(1,1,1,10,1,true)
     const batch=new T.InstancedMesh(geo,metal,arr.length)
     arr.forEach(([a,k,r,b],i)=>{
       obj.position.copy(a)
       if(!b){obj.quaternion.identity();obj.scale.setScalar(r)}
       else {
         obj.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize())
         obj.position.lerp(b,.5)
         obj.scale.set(r,a.distanceTo(b),r)
       }
       obj.updateMatrix()
       batch.setMatrixAt(i,obj.matrix)
       batch.setColorAt(i,new T.Color().setRGB(k,(b?.79:1)*(.82+.32*rnd()),.1))
     })
     group.add(batch)
   }
 }
 return {add,join,finish}
}
// Perspective-correct point lights and suspended grains.
export function sparks(count,mode){
 const data=new Float32Array(count*4)
 const rnd=rand(1098+mode)
 for(let i=0;i<4*count;i++)data[i]=rnd()
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(count*3),3))
 geometry.setAttribute('seed',new T.BufferAttribute(data,4))
 const uniforms={time:{value:0},dpr:{value:800}}
 const m=new T.ShaderMaterial({depthWrite:false,transparent:true,blending:T.AdditiveBlending,uniforms,defines:{MODE:mode},
 vertexShader:`
  attribute vec4 seed;
  uniform float time,dpr;
  varying vec3 tint; varying float intensity;
  void main(){
    float t=time, s=seed.w;
    float speed=.08+seed.z*.13;
    float u=fract(seed.x+t*speed);
    float a=seed.y*6.283;
    float size=.035+.08*s*s;
    intensity=.52+.48*sin(a*4.+t*1.7);
    tint=vec3(1.,.29,.036);
    vec3 p;
    #if MODE == 1
      float y=u*4.8-3.62;
      float w=a+y*3.-1.83*t;
      float radius=.38+.125*sin(y*3.8-t*1.1+a)+.22*(seed.z-.5);
      p=vec3(radius*cos(w),y,radius*sin(w));
      intensity=(.28+intensity)*smoothstep(0.,.1,u)*(1.-smoothstep(.92,1.,u));
      if(s>.952){size=.83;intensity*=.40;}
    #elif MODE == 2
      p=vec3((u-.5)*2.84,(seed.z>.5?.25:-.25)+.035*sin(a+t),2.45*(seed.y-.5));
      intensity*=sin(3.14159*u);
      if(s>.87)size=.31;
    #else
      p=vec3((seed.y-.5)*10.,(fract(seed.x+.009*t)-.5)*7.,seed.z*6.9-4.);
      p.x+=.12*sin(t*.32+a*2.);
      size=.012+.073*pow(s,4.);
      tint=seed.x>.69?vec3(1.,.36,.08):vec3(.38,.85,.99);
      if(s>.915){size*=2.25;intensity*=.65;}
      if(s>.975){size*=2.5;intensity*=.64;}
      intensity*=.89;
    #endif
    vec4 pt=modelViewMatrix*vec4(p,1.);
    gl_PointSize=clamp(size*dpr*.5*projectionMatrix[1][1]/(-pt.z),1.,180.);
    gl_Position=projectionMatrix*pt;
  }`,
 fragmentShader:`
 varying vec3 tint;varying float intensity;
 void main(){
  vec2 st=gl_PointCoord-.5;
  float d=dot(st,st)*4.;
  if(d>1.) discard;
  #if MODE == 0
  if(intensity<.16&&d>.01)discard;
  #endif
  vec3 col=tint*(.38*exp(-d*6.)+.86*exp(-d*43.))+vec3(1.,.85,.51)*exp(-d*170.);
  #if MODE == 0
  col+=tint*.37*exp(-d*4.);
  #endif
  gl_FragColor=vec4(col,intensity*(1.-d));
 }`})
 const points=new T.Points(geometry,m);points.frustumCulled=false
 points.onBeforeRender=(renderer)=>uniforms.dpr.value=renderer.domElement.height
 return {group:points,update(t){uniforms.time.value=t}}
}
export function tube(){
 const group=new T.Group(),time={value:0},rnd=rand(1029)
 // Roll the two triangular sublattices of a honeycomb onto a common cylinder.
 for(const [n,radius,rows,r,top] of [[15,.765,16,.054,.985],[10,.496,23,.032,.86]]){
   const b=tau*radius/(Math.sqrt(3)*n),inside=n===10
   const {add,join,finish}=lattice(time,0,group)
   const point=(i,j,k)=>{
     const a=tau/n*(i+.5*(j&1))
     return v(radius*sin(a),top-b*(1.5*(rows-1-j)+1-k),radius*cos(a))
   }
   for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
     const p=point(i,j,0),q=point(i,j,1)
     const kind=inside?(rnd()<.65?2:1):(rnd()<.05?1:0)
     add(kind,r,j,p)
     add(inside?2:j===rows-1?-1:0,r,j,q)
     join(p,q,r*.33,inside?1:-1)
     if(j)for(let h of [-1,0])join(p,point(i+(j&1)+h,j-1,1),r*.33,inside?1:-1)
   }
   finish()
 }
 const fire=sparks(1440,1)
 group.add(fire.group)
 const links=new T.Group()
 for(let i=0;i<11;i++){
   const m=new T.LineBasicMaterial({color:i%3===0?0xff8b32:0xff400e,opacity:i%3===0?.67:.36,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
   const path=[]
   for(let j=0;j<116;j++){
     const y=j/115*4.36-3.55,a=i/11*tau+y*3.2+sin(y*4+i)*.35,d=.297+.1*sin(3*y+i*8.)
     path.push(v(d*cos(a),y,d*sin(a)))
   }
   links.add(new T.Line(new T.BufferGeometry().setFromPoints(path),m))
 }
 group.add(links)
 // The inner lattice emits a warm fringe at the open end.
 const flare=new T.Points(new T.BufferGeometry().setFromPoints(Array.from({length:16},(_,i)=>v(0,.72-i*.195,0))),
   new T.ShaderMaterial({
    transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,
    uniforms:{height:{value:720},time},
    vertexShader:`
     uniform float height,time;
     varying float power;
     void main(){
       vec4 p=modelViewMatrix*vec4(position,1.);
       gl_Position=projectionMatrix*p;
       gl_PointSize=1.42*height*projectionMatrix[1][1]*.5/-p.z;
       power=.052+.12*pow(.5+.5*cos(position.y*4.3-time*2.6),3.);
     }`,
    fragmentShader:`
     varying float power;
     void main(){
       vec2 q=gl_PointCoord-.5; float d=4.*dot(q,q);
       gl_FragColor=vec4(1.,.256,.028,power*exp(-4.7*d)*max(0.,1.-d));
     }`
  }))
 flare.renderOrder=10
 flare.onBeforeRender=renderer=>{flare.material.uniforms.height.value=renderer.domElement.height}
 group.add(flare)
 return {group,update(t){time.value=t;fire.update(t);links.rotation.y=t*1.38}}
}
export function sheets(){
 const group=new T.Group(),time={value:0},sheets=[],rnd=rand(785)
 for(let h=-1;h<=1;h++){
   const plane=new T.Group()
   const {add,join,finish}=lattice(time,1,plane)
   const b=.172
   const point=(i,j,k)=>v(sqrt(3)*b*(i+.5*(j&1)-4.25),0,b*(j*1.5+k-6.5))
   for(let i=0;i<9;i++)for(let j=0;j<9;j++){
     const p=point(i,j,0),q=point(i,j,1)
     const k=h===0?1:h>0?-1:0
     add(!h&&rnd()>.66?2:k,.051,j,p);add(k,.048,j,q)
     join(p,q,.014,k)
     if(j)for(let o of [-1,0]){
       const ii=i+o+(j&1)
       if(ii>=0&&ii<9)join(p,point(ii,j-1,1),.014,k)
     }
   }
   finish();sheets.push(plane);group.add(plane)
 }
 const beam=sparks(640,2)
 group.add(beam.group)
 return {group,update(t){
   time.value=t;beam.update(t)
   sheets.forEach((sheet,i)=>{
     sheet.position.y=(i-1)*(.56+.128*sin(t*1.33))
     sheet.rotation.y=(i-1)*(.166+.14*sin(t*.7))
   })
 }}
}
