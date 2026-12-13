import * as T from 'three'

// Centric diatom. Each rosette cell is an annulus with a rolled lip, a
// throat, and a back face. Both valves use the same watertight pore profile.
const {sin,cos,PI,abs,sqrt,max,min}=Math
const TAU=2*PI, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const clamp=v=>min(1,max(0,v))
function seeded(){
 let state=796431
 return ()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
}
const vertex=`
attribute vec4 tone;
varying vec4 part;
varying vec3 V,N,P;
void main(){
 vec4 p=modelViewMatrix*vec4(position,1.);
 V=-p.xyz;N=normalMatrix*normal;P=position;
 part=tone;
 gl_Position=projectionMatrix*p;
}`
const fragment=`
varying vec3 V,N,P;
varying vec4 part;
uniform float clockTime,opened;
float hash(vec3 p){
 p=fract(p*.1031);
 p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
float noise(vec3 q){
 vec3 p=floor(q),f=fract(q);f*=f*(3.-2.*f);
 vec2 l=mix(vec2(hash(p),hash(p+vec3(0,0,1))),vec2(hash(p+vec3(1,0,0)),hash(p+vec3(1,0,1))),f.x);
 vec2 u=mix(vec2(hash(p+vec3(0,1,0)),hash(p+vec3(0,1,1))),vec2(hash(p+vec3(1,1,0)),hash(p+vec3(1,1,1))),f.x);
 vec2 v=mix(l,u,f.y);
 return mix(v.x,v.y,f.z);
}
float sat(float x){return clamp(x,0.,1.);}
float lobe(vec3 a,vec3 b,float p){return pow(sat(dot(a,normalize(b))),p);}
void main(){
 vec3 n=normalize(N),v=normalize(V);
 n*=dot(n,v)<0.?-1.:1.;
 float radius=length(P.xz);
 float az=atan(P.z,P.x);
 float m=part.x;
 float sky=part.y;
 float offset=part.z;
 float coarse=noise(P*5.+.13*part.w);
 float small=noise(P*36.+coarse);
 float fleck=hash(floor(P*263.));
 vec3 b=normalize(n+.073*vec3(small-.5,fleck-.5,coarse-.5));
 vec3 r=reflect(-v,b);
 float nd=sat(dot(v,n));
 float edge=pow(1.-nd,2.6);
 vec3 key=normalize(vec3(-.46,.76,.53));
 float sun=sat(.5+.53*dot(b,key));
 float side=lobe(b,vec3(.64,.58,-.42),2.2);
 float fill=lobe(b,vec3(-.7,-.58,-.34),1.8);
 float fresh=lobe(r,key,16.);
 float flash=lobe(r,key,90.);
 float band=pow(1.-sat(abs(dot(r,vec3(.67,.42,-.36))+.025)),35.);
 float west=lobe(r,vec3(.65,.64,-.17),27.);
 float east=lobe(r,vec3(-.9,-.45,.05),19.);
 float caustic=lobe(r,vec3(.76,-.54,.22),37.);
 float beam=.5+.5*sin(1.3*clockTime+3.4*P.x+2.2*P.y-3.2*P.z);
 float lines=.5+.5*cos(az*16.+.16*sin(az*7.)-1.47*radius);
 float halo=.5+.5*cos(radius*20.+sin(az*16.)*.16);
 float dust=pow(sat(fleck),24.)*smoothstep(.58,.92,small);
 vec3 spec=vec3(.9,1.,1.1)*(.65*fresh+1.47*flash+.59*band)+
           vec3(.55,.91,1.)*(.96*west+.61*east)+vec3(1.,.79,.48)*caustic*.7;
 vec3 col;
 if(m<3.5){
   vec3 film=.5+.5*cos(vec3(1.9,4.3,5.1)+nd*7.3+2.2*coarse+radius*4.+offset*.4);
   float ink=sat(.25+coarse*.35+lines*.25+halo*.11);
   vec3 base=mix(vec3(.024,.067,.18),vec3(.014,.34,.39),ink);
   vec3 tide=mix(vec3(.09,.34,.76),vec3(.08,.88,.74),sat(.21+.48*coarse+.31*lines));
   float rimline=pow(lines,12.);
   col=base*(.51+sun*.9)+tide*(.097+.28*pow(sun,2.)+.26*side+.18*fill+.094*beam);
   col+=film*(.08+.18*edge);
   col+=vec3(.29,.74,.95)*(.12*rimline+.65*edge);
   if(m>.5&&m<1.5)col*=vec3(.74,.78,1.);
   if(m>1.5)col=mix(col,vec3(.22,.56,.6)+vec3(.33,.42,.31)*sun,offset*.58);
   col+=vec3(.61,.99,.91)*pow(edge,4.);
   col+=spec*(.61+.39*sky);
   col*=.82+.26*small+.11*fleck;
   col*=sky;
   col+=vec3(.87,.32,.076)*(.43*(1.-sat(sky))*(1.-opened)+.88*dust);
 }else{
   float rib=.5+.5*sin(44.*offset+4.*coarse+1.1*small);
   float stria=pow(rib,2.);
   float light=.31+.57*sun+.16*side+.08*stria;
   vec3 amb=m<4.5?vec3(.61,.089,.01):vec3(.57,.028,.015);
   vec3 hi=m<4.5?vec3(.98,.65,.06):vec3(1.,.31,.034);
   col=mix(amb,hi,sat(.13+.46*coarse+.26*beam+.18*stria))*light;
   col+=vec3(1.,.53,.06)*(.26*beam+.47*edge+.18*fill+.13*small);
   col+=vec3(1.,.75,.48)*spec*.54;
   col+=vec3(.99,.52,.1)*dust;
   col*=.82+.3*small+.09*fleck;
 }
 col*=1.-.49*smoothstep(6.26,7.89,length(V));
 gl_FragColor=vec4(col,1.);
}`
const grainVertex=`
attribute vec4 grain;
uniform float pixels,clockTime,opened;
varying vec4 info;
void main(){
 vec3 p=position;
 float t=clockTime*.59+grain.w*21.;
 p+=grain.z*vec3(sin(t),sin(1.4*t+.2),cos(t*.9));
 vec4 q=modelViewMatrix*vec4(p,1.);
 info=vec4(grain.y,grain.w,.5+.5*sin(t),-q.z);
 float s=length(modelViewMatrix[0].xyz);
 gl_PointSize=clamp(grain.x*s*pixels*.5*projectionMatrix[1][1]/max(.05,-q.z),1.1,98.);
 gl_Position=projectionMatrix*q;
}`
const grainFragment=`
varying vec4 info;
void main(){
 vec2 uv=gl_PointCoord*2.-1.;float r=dot(uv,uv);
 if(r>1.)discard;
 vec3 n=vec3(uv,sqrt(max(0.,1.-r)));
 float s=dot(n,normalize(vec3(-.49,-.77,.53)));
 float spec=pow(max(0.,dot(n,normalize(vec3(-.34,-.48,.81)))),15.);
 vec3 tint=mix(vec3(.24,.81,.93),vec3(.81,1.,.96),info.y);
 if(info.x>.5)tint=vec3(1.,.58,.044);
 vec3 col=tint*(.49+.39*s+.37*r*r)+vec3(1.)*spec;
 float a=1.-smoothstep(.69,1.,r);
 if(info.x>1.5){
   col=vec3(1.,.54,.11)+vec3(.76,.69,.17)*exp(-r*61.);
   a=(.43*exp(-r*7.)+.74*exp(-r*88.))*(.44+.56*info.z);
 }
 gl_FragColor=vec4(col*(1.-.45*smoothstep(6.2,7.72,info.w)),a);
}`
function geometry(){
 const pos=[],norm=[],tint=[],idx=[]
 const add=(x,y,z,a,b,c,m,light,shade,seed)=>{
   pos.push(x,y,z);norm.push(a,b,c);tint.push(m,light,shade,seed)
 }
 function weave(cols,rows,emit){
   const start=pos.length/3
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
     emit(i,j,i/cols,j/(rows-1))
     if(j===0)continue
     const a=start+cols*j+i,b=start+cols*j+(i+1)%cols
     idx.push(a-cols,b-cols,a,a,b-cols,b)
   }
 }
 function bake(){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   g.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
   g.setAttribute('tone',new T.Float32BufferAttribute(tint,4))
   g.setIndex(idx)
   return g
 }
 return {weave,add,bake}
}
const dome=r=>.231+.123*(1-(r/1.334)**2)+.009*cos(12*r)+.006*cos(21*r)
const domeSlope=r=>-.138*r-.108*sin(12*r)-.126*sin(21*r)
const polar=(r,y,a)=>V(r*cos(a),y,r*sin(a))
function valve(g,bead,rng){
 const {weave,add}=g
 // Sector area, angular pitch and aperture aspect change at every ring.
 // The central star has long lacrimal openings. More closely packed areolae
 // surround it in alternating radial and tangential bands.
 const rings=[
  [.024,.124,12,.63,.59,12],
  [.124,.212,16,.67,.69,12],
  [.212,.396,16,.66,.81,16],
  [.396,.516,32,.73,.72,12],
  [.516,.638,32,.65,.74,12],
  [.638,.746,48,.74,.76,12],
  [.746,.851,48,.68,.73,12],
  [.851,.949,64,.78,.69,12],
  [.949,1.065,64,.73,.77,12],
  [1.065,1.16,80,.63,.69,12],
  [1.16,1.241,96,.72,.66,8],
  [1.241,1.315,96,.64,.65,8]
 ]
 const blanks=new Map()
 function holes(lo,hi,count,aw,ah,sides,ring,side){
   if(!blanks.has(sides)){
     const arr=[]
     for(let k=0;k<sides;k++){
       const t=PI/4+TAU*k/sides,ca=cos(t),sa=sin(t),f=1/max(abs(ca),abs(sa))
       arr.push([ca,sa,f])
     }
     blanks.set(sides,arr)
   }
   const basis=blanks.get(sides)
   const reach=side?.038:.032
   const lip=.007
   const profile=[
     [0,0,.0,.84],[.19,lip,.45,1.13],[.04,.004,1.13,1.09],
     [0,-.39*reach,1.64,.47],[.095,-reach+.004,2.36,.51],[0,-reach,PI,.54]
   ]
   for(let k=0;k<count;k++){
     const mid=(hi+lo)*.5,half=(hi-lo)*.5
     const phase=.077*mid+.009*sin(mid*6.)
     const angle=TAU*(k+.5)/count+phase,da=PI/count
     const seed=rng(),s=.96+.067*seed
     weave(sides,profile.length,(i,j)=>{
       const [extra,z,tilt,light]=profile[j]
       const [cx,cy,hull]=basis[i]
       const border=j===0||j===profile.length-1
       const u=border?cx*hull:cx*((aw+extra)*s)*(ring===2?1+.19*cy:1)
       const v=border?cy*hull:cy*(ah+extra)*s
       const a=angle+da*u,r=side?1.31+z:mid+v*half
       const x=cos(a),y=sin(a),ca=cos(tilt),sa=sin(tilt)
       if(!side){
         const R=domeSlope(r)
         const d=-R*ca-cy*sa
         add(x*r,dome(r)+z,y*r,d*x+cx*sa*y,ca-R*cy*sa,d*y-cx*sa*x,0,light,ring*.07,seed)
       }else{
         add(x*r,mid+v*half,y*r,ca*x+cx*sa*y,-cy*sa,ca*y-cx*sa*x,1,light,.1,seed)
       }
     })
   }
 }
 rings.forEach(([l,h,n,w,d,q],i)=>holes(l,h,n,w,d,q,i,false))
 holes(.009,.103,96,.71,.69,8,0,true)
 holes(.103,.224,96,.61,.74,8,1,true)
 // A raised, fluted rim joins mantle and valve. A second narrow girdle
 // marks the overlap between the two halves.
 function toroid(r,y,w,h,brightness,segments=160,around=7,flute=0){
   weave(segments,around+1,(_i,_j,u,v)=>{
     const a=TAU*u,b=TAU*v,d=1+flute*cos(64*a)
     const R=r+cos(b)*w*d
     add(R*cos(a),y+sin(b)*h*d,R*sin(a),cos(a)*cos(b),sin(b),sin(a)*cos(b),2,brightness,.72,.3)
   })
 }
 toroid(1.302,.22,.032,.033,1.02,256,8,.063)
 toroid(1.31,.105,.012,.013,.95,192,6)
 toroid(1.30,.012,.023,.017,1.02,192,7)
 for(const [r,w] of [[.026,.021],[.122,.012],[.211,.015],[.397,.014],[.639,.009],[.852,.011],[1.066,.011],[1.159,.007],[1.242,.008]]){
   toroid(r,dome(r)+.004,w,w*.81,.93,r<.28?64:160,6)
 }
 // Fine raised radial ribs and the smaller interleaved costae.
 for(let k=0;k<32;k++){
   const main=k%2===0
   const start=main?.179:.384
   weave(6,19,(_i,_j,v,u)=>{
     const r=start+(1.306-start)*u,h=.077*r+.009*sin(6*r)
     const a=k*TAU/32+h,b=v*TAU,w=(main?.013:.007)*(.68+.61*sin(PI*u))
     const d=cos(b)*w,x=cos(a),z=sin(a)
     add(x*r-z*d,dome(r)+w*(.27+sin(b)),z*r+x*d,-z*cos(b),sin(b),x*cos(b),2,.98,main?.92:.43,k*.012)
   })
   for(let j=0;j<15;j++){
     const r=start+(1.3-start)*(j+.4)/15
     bead(polar(r,dome(r)+.013,k*TAU/32+.077*r+.009*sin(6*r)),.008+rng()*.009,0)
   }
 }


 // Alternating siliceous spines. Main spines splay slightly away from the
 // mantle and bear a terminal pearl. Their bases sit on the peripheral rim.
 for(let k=0;k<96;k++){
   const a=k*TAU/96+.033,x=cos(a),z=sin(a)
   const major=k%4===0
   const len=major?.155+.015*rng():.041+rng()*.042
   const lean=major?.093:.025
   const w=major?.029:.012
   const spread=major?.033:.01
   weave(major?8:5,5,(_i,_j,f,u)=>{
     const b=f*TAU+.51*u,h=cos(b),q=sin(b)
     const r=1.31+len*u
     const taper=w*(1-u*.95)**1.36
     const d=h*taper+spread*u*u
     add(x*r-z*d,.22+lean*(u*.54+u*u*.46)+q*taper,z*r+x*d,
       -z*h+x*.133,q,x*h+z*.133,2,.93,.92,k*.011)
   })
   if(major){
     const end=polar(1.31+len,.22+lean,a)
     end.x-=z*spread;end.z+=x*spread
     bead(end,.016,0)
   }
 }
 for(let i=0;i<288;i++){
   const a=i*TAU/288
   bead(polar(1.303,.249,a),.009+.01*(i%3===0),0)
   bead(polar(1.317,.102,a+.012),.008+.006*rng(),0)
 }
 // Tiny silica beads surround the large rosette apertures.
 for(let k=0;k<16;k++){
   const a=TAU*(k+.5)/16+.032
   for(let j=0;j<23;j++){
     const t=TAU*j/23,r=.302+.08*sin(t),az=a+.15*cos(t)
     bead(polar(r,dome(r)+.009,az),.009+.006*rng(),0)
   }
 }
}
function cytoplasm(g,bead,rng){
 const {weave,add}=g
 // Flattened ochre chromatophores at different heights within the cell.
 // Raised longitudinal corrugations catch the light as the valves separate.
 for(let ring=0;ring<2;ring++){
   const n=ring?9:17
   for(let k=0;k<n;k++){
     const theta=TAU*(k+.25*ring)/n+.035*(rng()-.5)
     const r=(ring?.538:.968)+rng()*.057
     const cx=cos(theta),cz=sin(theta)
     const angle=theta+(ring?.39:.13)+rng()*.26
     const a=cos(angle),b=sin(angle)
     const y0=.029*sin(theta*4.+ring*.78)
     const width=(ring?.124:.128)*(.88+.18*rng())
     const length=(ring?.202:.218)*(.89+.15*rng())
     const height=.092+.028*rng()
     const phase=rng()
     weave(14,16,(_i,_j,f,u)=>{
       const t=TAU*f,phi=PI*(u-.5)
       const l=sin(phi),d=cos(phi)
       const crest=1.+.049*sin(phi*19.+phase*3.)+.024*cos(t*5.+u*17.)
       const s=width*cos(t)*d*crest+.061*l*l
       const h=height*sin(t)*d*crest+.047*l
       const e=length*l
       const nx=cos(t)*d,ny=sin(t)*d*.93,nz=l*.7
       add(r*cx+a*e-b*s,y0+h,r*cz+b*e+a*s,a*nz-b*nx,ny,b*nz+a*nx,4,.85,u,phase)
     })
     for(let i=0;i<24;i++){
       const u=rng()-.5
       const p=V(r*cx+2*length*a*u,y0+.131*sin(i*1.34),r*cz+2*length*b*u)
       p.x-=b*.129*cos(i*1.34);p.z+=a*.129*cos(i*1.34)
       bead(p,.011+.023*rng(),1,.006)
     }
     bead(V(r*cx,y0+.045,r*cz),.29,2,.008)
   }
 }
 weave(36,22,(_i,_j,u,v)=>{
   const a=TAU*u,h=(v-.5)*PI
   const x=cos(h)*cos(a),y=sin(h),z=cos(h)*sin(a)
   const scale=1+.046*sin(a*7+3*h)*cos(h)
   add(x*.274*scale,y*.221*scale,z*.265*scale,x,y*1.29,z,5,.8,u,.37)
 })
 for(let j=0;j<480;j++){
   const a=TAU*rng(),r=.225+.928*rng()
   const p=polar(r,.21*(rng()-.5),a)
   bead(p,.011+.024*rng(),rng()>.28?1:0,.017)
   if(j%12===0)bead(p,.12+.12*rng(),2,.021)
 }
}
export function diatom(){
 const group=new T.Group(),pose=new T.Group(),upper=new T.Group(),lower=new T.Group(),heart=new T.Group()
 group.name='Centric diatom';upper.name='Epivalve';lower.name='Hypovalve';heart.name='Chromatophores'
 group.add(pose);pose.add(upper,lower,heart)
 const uniforms={clockTime:{value:0},opened:{value:0},pixels:{value:800}}
 const glass=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms,side:T.DoubleSide})
 const normal=new T.ShaderMaterial({vertexShader:grainVertex,fragmentShader:grainFragment,uniforms,transparent:true,depthWrite:false})
 const halo=normal.clone()
 halo.uniforms=uniforms;halo.blending=T.AdditiveBlending
 const viewport=new T.Vector4(),rng=seeded()
 function prepare(build){
   const g=geometry(),points=[[],[]],profile=[[],[]]
   function addParticle(p,size,kind,drift=0){
      const id=kind===2?1:0
      points[id].push(p.x,p.y,p.z);profile[id].push(size,kind,drift,rng())
   }
   build(g,addParticle,rng)
   const shape=g.bake(),dust=points.map((xyz,i)=>{
     if(!xyz.length)return null
     const geo=new T.BufferGeometry()
     geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
     geo.setAttribute('grain',new T.Float32BufferAttribute(profile[i],4))
     return geo
   })
   return host=>{
     host.add(new T.Mesh(shape,glass))
     dust.forEach((geo,i)=>{
       if(!geo)return
       const bits=new T.Points(geo,i?halo:normal)
       bits.onBeforeRender=r=>{uniforms.pixels.value=r.getCurrentViewport(viewport).w}
       bits.renderOrder=i?3:2
       host.add(bits)
     })
   }
 }
 const silica=prepare(valve)
 silica(upper);silica(lower)
 prepare(cytoplasm)(heart)
 lower.scale.setScalar(.978)
 const lines=[],tints=[]
 for(let j=0;j<52;j++){
   const a=TAU*j/52+.09*sin(j*.8),ph=TAU*rng()
   let previous
   for(let k=0;k<=22;k++){
      const t=k/22,d=.18+t*.98
      const p=polar(d,.089*sin(8.*t+ph),a+.21*sin(5*t+ph)+t*.29)
      if(previous){
        lines.push(previous.x,previous.y,previous.z,p.x,p.y,p.z)
        const b=.15+.63*(1.-t)
        tints.push(1,b,.086,1,b,.086)
      }
      previous=p
   }
 }
 const matrix=new T.BufferGeometry()
 matrix.setAttribute('position',new T.Float32BufferAttribute(lines,3))
 matrix.setAttribute('color',new T.Float32BufferAttribute(tints,3))
 const fibers=new T.LineSegments(matrix,new T.LineBasicMaterial({vertexColors:true,opacity:.53,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 heart.add(fibers)
 // A small change in the presentation angle reveals the space between the
 // two valves. The envelope remains within the camera's orbit throughout.
 function update(t=0,u=0){
    const q=clamp(u),s=q*q*(3.-2.*q)
    const open=.004+s*.956
    uniforms.clockTime.value=t;uniforms.opened.value=s
    pose.rotation.set(.752-.448*s+.033*sin(.59*t),.094*t,.315-.095*s,'ZXY')
    const size=1.521/sqrt(1.484**2+(open+.315)**2)
    pose.scale.setScalar(size)
    upper.position.y=open;lower.position.y=-open
    upper.rotation.y=.156*s
    lower.rotation.set(PI,-.17*s+.087,0,'YXZ')
    heart.scale.set(1.,1.+1.17*s,1.)
    heart.rotation.y=.16*sin(t*.31)-.065*t
    fibers.rotation.y=.084*t
 }
 update()
 return {group,update}
}
