import * as T from 'three'

const { PI, sin, cos, abs, ceil, min, max } = Math
const V = (x=0,y=0,z=0) => new T.Vector3(x,y,z)
const axes = [V(1),V(0,1),V(0,0,1)]
const signs = [-1,1]
const pitch = .784, radius = .222, truncation = .678
const frame = new T.Matrix4(), q = new T.Quaternion(), origin = V(), size = V()
const move = (p,d,s) => p.clone().addScaledVector(d,s)
const clamp = x => min(1,max(0,x))
const ease = x => { x=clamp(x); return x*x*(3-2*x) }

// Cut the six tips off an octahedron. The square faces register with the six
// link directions. Each window has a polished table and two bevels.
function cutStone() {
  const corners=[],planes=[]
  for(const a of axes) {
    for(const sa of signs)planes.push([a.clone().multiplyScalar(sa),truncation])
    for(const b of axes)if(a!==b)for(const sa of signs)for(const sb of signs){
      corners.push(a.clone().multiplyScalar(sa*truncation).addScaledVector(b,sb*(1-truncation)))
    }
  }
  for(const x of signs)for(const y of signs)for(const z of signs)planes.push([V(x,y,z).normalize(),1/Math.sqrt(3)])
  const positions=[],edges=[]
  function tri(a,b,c,edgeA,edgeB,edgeC) {
    positions.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z)
    edges.push(edgeA,edgeB,edgeC)
  }
  for(const [normal,distance] of planes){
    const points=corners.filter(p=>abs(normal.dot(p)-distance)<.0001)
    const center=normal.clone().multiplyScalar(distance)
    const tangent=points[0].clone().sub(center).normalize()
    const across=V().crossVectors(normal,tangent)
    const angle=p=>Math.atan2(p.dot(across),p.dot(tangent))
    points.sort((a,b)=>angle(a)-angle(b))
    const profile=[[1,0,.48],[.954,.016,1],[.742,.048,0]]
    let last
    for(let k=0;k<profile.length;k++){
      const [scale,height,edge]=profile[k]
      const ring=points.map(p=>center.clone().lerp(p,scale).addScaledVector(normal,height))
      if(last){
        const old=profile[k-1][2]
        for(let i=0;i<ring.length;i++){
          const j=(i+1)%ring.length
          tri(last[i],last[j],ring[i],old,old,edge)
          tri(ring[i],last[j],ring[j],edge,old,edge)
        }
      }
      last=ring
    }
    for(let k=1;k<last.length-1;k++)tri(last[0],last[k],last[k+1],0,0,0)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('rim',new T.Float32BufferAttribute(edges,1))
  geo.computeVertexNormals()
  return geo
}

// The optical paths inside a node are evaluated against the actual seven
// pairs of clipping planes. No framebuffer copy or per-node render passes.
function sapphire() {
  const mat=new T.MeshStandardMaterial({
    color:0x498bdb,metalness:.40,roughness:.115,envMapIntensity:.91
  })
  mat.customProgramCacheKey=()=> 'lv-mof-optics-2'
  mat.onBeforeCompile=shader=>{
    shader.vertexShader=`
      attribute float rim;
      varying vec3 vGemP, vGemN, vGemEye;
      varying float vGemRim, vGemDepth;
    `+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vGemP=position;
      vGemN=normal;
      vGemRim=rim;
      vGemDepth=mvPosition.z-modelViewMatrix[3].z;
      vGemEye=normalize(transpose(mat3(modelViewMatrix))*(-mvPosition.xyz));
    `)
    shader.fragmentShader=`
      varying vec3 vGemP, vGemN, vGemEye;
      varying float vGemRim, vGemDepth;
      void crystalPlane(vec3 n,float h,vec3 p,vec3 ray,inout float dst,inout vec3 face) {
        float cosine=dot(n,ray);
        float t=(h-sign(cosine)*dot(n,p))/max(abs(cosine),.0001);
        if(t>0. && t<dst){dst=t;face=n*sign(cosine);}
      }
      vec3 crystalHit(vec3 p,vec3 ray,out float dst) {
        dst=8.;
        vec3 face=vec3(0.,1.,0.);
        crystalPlane(vec3(1.,0.,0.),.678,p,ray,dst,face);
        crystalPlane(vec3(0.,1.,0.),.678,p,ray,dst,face);
        crystalPlane(vec3(0.,0.,1.),.678,p,ray,dst,face);
        crystalPlane(vec3(1.,1.,1.),1.,p,ray,dst,face);
        crystalPlane(vec3(1.,1.,-1.),1.,p,ray,dst,face);
        crystalPlane(vec3(1.,-1.,1.),1.,p,ray,dst,face);
        crystalPlane(vec3(1.,-1.,-1.),1.,p,ray,dst,face);
        return normalize(face);
      }
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 incoming=-normalize(vGemEye);
      vec3 ray=refract(incoming,normalize(vGemN),.615);
      vec3 start=vGemP*.914;
      float pathOne, pathTwo;
      vec3 n1=crystalHit(start,ray,pathOne);
      vec3 hit=(start+ray*pathOne)*.998;
      vec3 bounce=reflect(ray,n1);
      vec3 n2=crystalHit(hit,bounce,pathTwo);
      vec3 R=reflect(bounce,n2);
      vec3 lightAxis=normalize(vec3(-.49,.77,.43));
      float window=abs(dot(R,lightAxis));
      float streak=pow(max(0.,1.-abs(dot(bounce,normalize(vec3(.65,.48,-.4))))),9.);
      float core=length(start+ray*clamp(-dot(start,ray),0.,pathOne));
      float fire=exp(-46.*core*core);
      float sheen=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
      vec3 azure=mix(vec3(.004,.020,.136),vec3(.014,.56,1.),pow(window,3.));
      azure+=vec3(.10,.42,.75)*streak+vec3(.19,.86,1.16)*fire;
      azure*=.47+.65*exp(-.54*pathTwo);
      vec3 rimLight=vec3(.13,.78,1.)*(.54+.55*window)*vGemRim;
      vec3 body=azure+rimLight+vec3(.14,.53,.76)*sheen+min(vec3(2.1),outgoingLight)*.47;
      outgoingLight=body*mix(.30,1.13,smoothstep(-1.38,.8,vGemDepth));
      #include <opaque_fragment>
    `)
  }
  return mat
}

function frameworkMetal(roughness,metalness) {
  const m=new T.MeshStandardMaterial({roughness,metalness,envMapIntensity:1.12})
  m.customProgramCacheKey=()=> 'lv-mof-metal-1'
  m.onBeforeCompile=shader=>{
    shader.vertexShader='varying float vRelativeZ;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vRelativeZ=mvPosition.z-modelViewMatrix[3].z;
    `)
    shader.fragmentShader='varying float vRelativeZ;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float foreground=smoothstep(-1.20,.84,vRelativeZ);
      outgoingLight=min(outgoingLight,vec3(2.1))*mix(vec3(.13,.23,.38),vec3(1.10,1.13,1.18),foreground);
      #include <opaque_fragment>
    `)
  }
  return m
}

function batch(group,name,geo,mat,number,dynamic=false) {
  const mesh=new T.InstancedMesh(geo,mat,number)
  mesh.name=name
  if(dynamic) {
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.boundingSphere=new T.Sphere(V(),1.55)
  }
  group.add(mesh)
  return mesh
}

function bead(mesh,id,p,r,color) {
  mesh.setMatrixAt(id,frame.makeScale(r,r,r).setPosition(p))
  if(color)mesh.setColorAt(id,color)
}

function framework(group) {
  const stone=batch(group,'Metal coordination polyhedra',cutStone(),sapphire(),27)
  const silver=frameworkMetal(.21,.67), porcelain=frameworkMetal(.23,.41)
  const atoms=batch(group,'Linker atoms',new T.SphereGeometry(1,12,8),porcelain,54*13)
  const tips=batch(group,'Peripheral atoms',new T.SphereGeometry(1,8,6),porcelain,54*4)
  const bonds=batch(group,'Conjugated bridges',new T.CylinderGeometry(1,1,1,10,1,true),silver,54*16)
  const cycles=batch(group,'Aromatic rings',new T.TorusGeometry(.071,.0054,6,36),silver,54)
  const c=new T.Color(0xaed6ec),o=new T.Color(0x16bff6),h=new T.Color(0xe9faff)
  const chamber=new T.Color(0x63e6ff),metal=new T.Color(0xb9ddf3),inner=new T.Color(0x429acc)
  let site=0,atom=0,tip=0,bond=0,ring=0
  const d=V()
  function join(a,b,r,colour=metal) {
    d.subVectors(b,a)
    size.set(r,d.length(),r)
    q.setFromUnitVectors(axes[1],d.normalize())
    origin.addVectors(a,b).multiplyScalar(.5)
    bonds.setMatrixAt(bond,frame.compose(origin,q,size))
    bonds.setColorAt(bond++,colour)
  }
  function linker(p,k,parity) {
    const axis=axes[k]
    // Adjacent rings alternate their tilt about the connector's long axis.
    const transverse=axes[(k+1)%3].clone().applyAxisAngle(axis,[.20,1.15,-.51][k]+parity*.47)
    const normal=V().crossVectors(axis,transverse)
    const center=move(p,axis,pitch*.5)
    cycles.setMatrixAt(ring,frame.makeBasis(axis,transverse,normal).setPosition(center))
    cycles.setColorAt(ring++,inner)
    const vertices=[]
    for(let j=0;j<6;j++){
      const u=j*PI/3
      const spoke=axis.clone().multiplyScalar(cos(u)).addScaledVector(transverse,sin(u))
      const pos=move(center,spoke,.115)
      vertices.push(pos)
      bead(atoms,atom++,pos,.024,c)
      if(j%3!==0){
        const H=move(pos,spoke,.048)
        bead(tips,tip++,H,.013,h)
        join(pos,H,.0058)
      }
    }
    for(let j=0;j<6;j++)join(vertices[j],vertices[(j+1)%6],.0118)
    for(const s of signs) {
      const collar=move(center,axis,s*.171)
      bead(atoms,atom++,collar,.0215,c)
      join(vertices[s===1?0:3],collar,.012)
      for(const branch of signs) {
        const socket=move(center,axis,s*.223).addScaledVector(transverse,.038*branch)
        bead(atoms,atom++,socket,.026,o)
        join(collar,socket,.0105)
      }
    }
  }
  for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++){
    const coords=[x,y,z],p=V(x,y,z).multiplyScalar(pitch)
    bead(stone,site++,p,radius)
    for(let k=0;k<3;k++){
      if(coords[k]<1)linker(p,k,(x+y+z)&1?1:-1)
      if(coords[k]!==0){
        const cap=move(p,axes[k],coords[k]*.164)
        bead(atoms,atom++,cap,.035,chamber)
      }
    }
  }
  atoms.count=atom
  bonds.count=bond
  tips.count=tip
  cycles.count=ring
}

function guestMaterial(primary) {
  const m=new T.MeshStandardMaterial({
    color:primary?0xffac21:0xff5a0b,
    emissive:primary?0xff6b02:0xff3700,emissiveIntensity:primary?.67:.37,
    metalness:.54,roughness:.175,envMapIntensity:1.12
  })
  m.customProgramCacheKey=()=> 'lv-guest-sheen-1'
  m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 eyeDir=normalize(vViewPosition);
      float soft=max(0.,dot(normal,normalize(eyeDir+vec3(-.65,.75,.48))));
      float rimGlow=pow(1.-clamp(dot(normal,eyeDir),0.,1.),2.);
      outgoingLight+=vec3(1.0,.79,.40)*pow(soft,26.)+vec3(.95,.5,.075)*rimGlow;
      #include <opaque_fragment>
    `)
  }
  return m
}

function aura() {
  return new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      varying vec2 haloUv;
      void main() {
        haloUv=uv*2.-1.;
        vec4 centre=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
        centre.xy+=position.xy*instanceMatrix[0].x*length(modelViewMatrix[0].xyz);
        gl_Position=projectionMatrix*centre;
      }`,
    fragmentShader:`
      varying vec2 haloUv;
      void main() {
        float r2=dot(haloUv,haloUv);
        float haze=exp(-5.5*r2)*.53+exp(-16.*r2)*.67;
        float fade=1.-smoothstep(.27,1.,r2);
        gl_FragColor=vec4(1.,.18,.012,haze*fade);
        #include <colorspace_fragment>
      }`
  })
}

function guests(group) {
  // One guest is admitted to each of the eight pores before any pore takes
  // its second. The next molecule moves through an open face as u increases.
  const order=[[1,1,1],[-1,-1,-1],[-1,-1,1],[1,1,-1],[-1,1,1],[1,-1,-1],[1,-1,1],[-1,1,-1]]
  const sites=order.map(([x,y,z],i)=>{
    const center=V(x,y,z).multiplyScalar(.5*pitch)
    const entry=[z>0?2:0,1,2,1,0,2,0,1][i]
    const route=axes[entry].clone().multiplyScalar([x,y,z][entry])
    const u=axes[(entry+1)%3].clone().applyAxisAngle(route,i*2.39996)
    const v=V().crossVectors(route,u)
    return {center,route,u,v}
  })
  const host=batch(group,'Guest centres',new T.SphereGeometry(1,26,17),guestMaterial(true),16,true)
  const arms=batch(group,'Guest lobes',new T.SphereGeometry(1,18,12),guestMaterial(false),32,true)
  const glow=batch(group,'Warm pore light',new T.PlaneGeometry(8,8),aura(),16,true)
  glow.instanceMatrix=host.instanceMatrix
  const center=V(),end=V(),side=V(),tilt=V()
  return function update(t=0,u=.62) {
    const occupancy=clamp(u)*16
    host.count=glow.count=ceil(occupancy)
    arms.count=2*host.count
    for(let i=0;i<host.count;i++) {
      const k=i%8,{center:site,route,u:local,v}=sites[k]
      const second=i>=8,amount=clamp(occupancy-i)
      const appear=max(.001,ease(amount*2.1))
      const loaded=ease(occupancy-8-k)
      const phase=t*.88+k*1.79
      const theta=phase*.57+i*1.1
      const offset=second?-.181:.07+.111*loaded
      center.copy(site)
        .addScaledVector(local,offset+.018*cos(phase))
        .addScaledVector(v,.036*sin(phase))
        .addScaledVector(route,.042*cos(phase*.79)+.43*(1-ease(amount)))
      bead(host,i,center,.084*appear)
      side.copy(v).multiplyScalar(cos(theta)).addScaledVector(route,sin(theta))
      tilt.copy(local).multiplyScalar(second?-1:1)
      const bend=.58+.055*sin(phase)
      for(let j=0;j<2;j++) {
        end.copy(center)
          .addScaledVector(tilt,sin(bend)*.112*appear)
          .addScaledVector(side,cos(bend)*(j===0?1:-1)*.112*appear)
        bead(arms,i*2+j,end,.049*appear)
      }
    }
    host.instanceMatrix.needsUpdate=true
    arms.instanceMatrix.needsUpdate=true
  }
}

export function crystal() {
  const group=new T.Group(),lattice=new T.Group()
  group.name='Metal–organic framework'
  lattice.rotation.set(.303,-.537,.128)
  group.add(lattice)
  framework(lattice)
  const update=guests(lattice)
  update(0,.62)
  return {group,update}
}
