import * as THREE from 'three'

const { sin,cos,PI } = Math

// A closed Evans–Fung discocyte profile. A periodic meridian passes through
// the outermost rim, with one shared vertex at the centre of each face.
function discocyte(around, rings) {
  const pos = [0,0,.10358], index = []
  for(let j=1; j<rings; j++) {
    const phi = j*PI/rings
    const r = sin(phi), r2 = r*r
    const h = .5*cos(phi)*(.20716+2.00256*r2-1.12276*r2*r2)
    for(let i=0; i<around; i++) {
      const a = i*2*PI/around
      const radius = r*(1+r2*(.012*cos(3*a+.3)+.006*sin(5*a-.51)+.003*sin(9*a)))
      const x = radius*cos(a), y = radius*sin(a)
      const flex = .024*(x*x-y*y) + .033*x*y + .014*r2*r*sin(3*a-1.44)
      pos.push(x*1.012, y*.986, flex+h*(1+.038*x-.021*y+.013*sin(6*x+2*y)*sin(4*y)))
      const p = 1+(j-1)*around+i, q = 1+(j-1)*around+(i+1)%around
      if(j===1) index.push(0,p,q)
      if(j<rings-1) index.push(p,p+around,q, q,p+around,q+around)
      else index.push(p,1+(rings-1)*around,q)
    }
  }
  pos.push(0,0,-.10358)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

// Periodic height and pigment fields. Mipmaps keep the microrelief stable
// during camera movement, and no external texture or request is needed.
function membrane() {
  const size = 256
  const data = new Uint8Array(size*size*4)
  let state = 9745
  function rand(){
    state = (Math.imul(state,1664525)+1013904223)>>>0
    return state/4294967296
  }
  const tables = [5,13,32,69,122].map(n=>{
    const field = Float32Array.from({length:n*n},rand)
    return (u,v)=>{
      const x = u*n,y = v*n
      const x0 = x|0, y0 = y|0, x1 = (x0+1)%n
      const a = y0*n, b = ((y0+1)%n)*n
      let s = x-x0,t = y-y0
      s *= s*(3-2*s)
      t *= t*(3-2*t)
      return (field[a+x0]*(1-s)+field[a+x1]*s)*(1-t) +
             (field[b+x0]*(1-s)+field[b+x1]*s)*t
    }
  })
  const [large,mid,fine,grain,pores] = tables
  for(let i=0; i<size*size; i++) {
    const u = (i%size)/size, v = (i/size|0)/size
    const a = large(u,v), b = mid(u,v), c = fine(u,v)
    const d = grain(u,v), e = pores(u,v)
    data[4*i] = 255*(.13*a+.23*b+.24*c+.24*d+.16*e)
    data[4*i+1] = 255*(.46*a+.25*b+.12*c+.17*e)
    data[4*i+2] = 255*(.7*d+.3*e)
    data[4*i+3] = 255
  }
  const tex = new THREE.DataTexture(data,size,size)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.magFilter = THREE.LinearFilter
  tex.minFilter = THREE.LinearMipMapLinearFilter
  tex.generateMipmaps = tex.needsUpdate = true
  return tex
}

const vertexShader = /* glsl */ `
varying vec3 vP, vSurface, vEye, vN;
varying vec2 vCell;
void main() {
  vec4 p = modelViewMatrix*instanceMatrix*vec4(position,1.);
  float radius = length(instanceMatrix[0].xyz);
  vP = position;
  vSurface = normal;
  vEye = -p.xyz;
  vN = normalize(normalMatrix*mat3(instanceMatrix)*normal);
  vCell = vec2(radius,instanceColor.r);
  gl_Position = projectionMatrix*p;
}`

const fragmentShader = /* glsl */ `
uniform sampler2D skin;
varying vec3 vP, vSurface, vEye, vN;
varying vec2 vCell;
float lobe(vec3 a, vec3 b, float k){
  return exp2(k*(min(dot(a,b),1.)-1.));
}
void main() {
  vec3 N = normalize(vN);
  vec3 V = normalize(vEye);
  vec3 w = vSurface*vSurface;
  w *= w;
  w /= max(.001,w.x+w.y+w.z);
  vec3 uv = vP*1.42 + vCell.y;
  vec3 film = texture2D(skin,uv.xy).rgb*w.z +
              texture2D(skin,uv.yz).rgb*w.x +
              texture2D(skin,uv.zx).rgb*w.y;
  vec3 dx = dFdx(-vEye), dy = dFdy(-vEye);
  vec3 tx = cross(dy,N), ty = cross(N,dx);
  float jac = max(1.e-9,abs(dot(dx,tx)));
  vec3 slope = (tx*dFdx(film.x)+ty*dFdy(film.x))/jac;
  vec3 n = normalize(N-slope*.0042*vCell.x);
  vec3 r = reflect(-V,n);

  vec3 key = normalize(vec3(-.59,.69,.445));
  vec3 rim = normalize(vec3(.86,.45,-.54));
  vec3 fill = normalize(vec3(-.68,-.72,-.21));
  float facing = clamp(dot(N,V),0.,1.);
  float fresnel = pow(1.-facing,2.1);
  float edge = smoothstep(.54,.965,length(vP.xy));
  float dimple = smoothstep(.14,.71,length(vP.xy));
  float occlusion = mix(.32,1.,dimple);
  float incidence = clamp((dot(n,key)+.34)*.75,0.,1.);
  float transmitted = smoothstep(-.16,.97,dot(N,rim));
  float underside = smoothstep(.04,1.,dot(N,fill));

  // Broad ruby absorption, an orange transmitted edge, and a darker well.
  vec3 ruby = vec3(.080,.0015,.004) + vec3(.95,.015,.012)*incidence*incidence;
  ruby += vec3(.29,.003,.002)*underside;
  ruby += vec3(.72,.025,.007)*transmitted*transmitted;
  ruby += vec3(.19,.001,.003)*edge*(.3+.7*incidence);
  ruby *= occlusion*(.75+.50*film.y);
  vec3 light = vec3(1.4,.080,.016)*fresnel*(.12+transmitted+incidence+.24*underside);
  light += vec3(.93,.052,.016)*lobe(r,rim,13.)*edge;
  light += vec3(.41,.007,.002)*lobe(r,fill,10.);

  // Warm reflected panels over a thin clear aqueous film.
  float roughness = .80+.44*film.z;
  float pin = lobe(r,key,280.*roughness);
  float reflection = .053*lobe(r,key,8.) + .28*lobe(r,key,70.) + 1.68*pin;
  reflection += .31*lobe(r,normalize(vec3(-.77,.51,.37)),150.);
  reflection += .87*lobe(r,rim,108.) + .28*lobe(r,fill,135.);
  float strip = exp2(-68.*abs(dot(r,normalize(vec3(.62,.77,.17)))-.46));
  reflection += .24*strip*smoothstep(.51,.9,r.x);
  vec3 wet = vec3(1.,.75,.67)*reflection*(.26+.74*dimple);

  float distanceFade = smoothstep(5.8,8.7,vEye.z);
  float focal = smoothstep(.16,.95,vCell.x);
  float intensity = mix(.53,1.,focal)*mix(1.,.21,distanceFade);
  vec3 color = (ruby + light*occlusion + wet*mix(.69,1.,focal))*intensity;
  gl_FragColor = vec4(color,1.);
  #include <colorspace_fragment>
}`

export function blood() {
  const group = new THREE.Group()
  group.name = 'Erythrocytes'
  const skin = membrane()
  const material = new THREE.ShaderMaterial({
    uniforms:{skin:{value:skin}},vertexShader,fragmentShader
  })
  material.addEventListener('dispose',()=>skin.dispose())
  const hero = new THREE.InstancedMesh(discocyte(156,96),material,1)
  const drift = new THREE.InstancedMesh(discocyte(72,56),material,8)
  hero.name = 'Biconcave discocyte'
  drift.name = 'Flow'
  for(const mesh of [hero,drift]){
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    mesh.frustumCulled = false
    group.add(mesh)
  }
  // Centre, radius, local inclination and roll. Separate the depth planes so
  // the silhouettes do not stack into one another in the default portrait.
  const cells = [
    [ .00, .00, .10,1.055, .67, .04, .52],
    [-1.50, .88,-.46, .51,1.08, .20,-.72],
    [ 1.35,-.99, .34, .44, .59, .65,-.50],
    [ 1.24, .91,-.72, .38, .41,-.56, .12],
    [-1.28,-.94, .23, .29, .92, .19, .92],
    [ -.38,1.34,-1.42,.31, .80, .98,-.39],
    [ .18,-1.38,-1.11,.37,1.13,-.15, .36],
    [ 1.78, .11,-1.54,.24, .40, .31,-.22],
    [-1.84,-.26,-1.49,.20, .14,1.23, .83]
  ]
  const pose = new THREE.Object3D()
  cells.forEach((_,i)=>(i?drift:hero).setColorAt(Math.max(0,i-1),new THREE.Color(i*.168,0,0)))
  function update(t) {
    for(let i=0;i<cells.length;i++){
      const [x,y,z,r,ax,ay,az] = cells[i]
      const phase = i*2.39996
      const u = t*(.31+.026*i)
      const gain = i?1:.25
      pose.position.set(x+.092*gain*sin(u+phase),
                        y+.082*gain*sin(u*.79-phase),
                        z+.116*gain*sin(u*.91+phase))
      pose.rotation.set(ax+.24*gain*sin(u*1.15-phase),
                        ay+.34*gain*sin(u*.88+phase),
                        az+.32*gain*sin(u*.7+phase),'ZXY')
      pose.scale.setScalar(r)
      pose.updateMatrix()
      if(i) drift.setMatrixAt(i-1,pose.matrix)
      else hero.setMatrixAt(0,pose.matrix)
    }
    hero.instanceMatrix.needsUpdate = drift.instanceMatrix.needsUpdate = true
  }
  update(0)
  return {group,update}
}
