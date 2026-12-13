import * as THREE from 'three'

// Crystal shading in eye space, with inclusions locked to the rotating molecule.
// The deep interior, internal caustic and two softbox reflections share one pass.
const crystalVertex = /* glsl */ `
attribute vec3 facet;
varying vec3 vN, vEye, vLocal, vFacet;
void main() {
  mat3 m = mat3(instanceMatrix);
  vec3 d = vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));
  vN = normalMatrix * normalize(m * (normal/d));
  vec4 p = instanceMatrix * vec4(position,1.);
  vLocal = p.xyz;
  vFacet = facet;
  vec4 view = modelViewMatrix * p;
  vEye = -view.xyz;
  gl_Position = projectionMatrix * view;
}`

const crystalFragment = /* glsl */ `
uniform float clockTime;
varying vec3 vN, vEye, vLocal, vFacet;
float hash3(vec3 p) {
  p = fract(p*vec3(.1031,.1030,.0973));
  p += dot(p,p.yzx + 33.33);
  return fract((p.x + p.y)*p.z);
}
float grain(vec3 p) {
  vec3 a = floor(p);
  vec3 b = fract(p);
  b = b*b*(3.-2.*b);
  vec2 t = mix(
    vec2(hash3(a), hash3(a+vec3(0,0,1))),
    vec2(hash3(a+vec3(1,0,0)), hash3(a+vec3(1,0,1))), b.x);
  vec2 s = mix(
    vec2(hash3(a+vec3(0,1,0)), hash3(a+vec3(0,1,1))),
    vec2(hash3(a+vec3(1,1,0)), hash3(a+vec3(1))), b.x);
  vec2 v = mix(t,s,b.y);
  return mix(v.x,v.y,b.z);
}
float lobe(float x,float k){ return exp2(-k*abs(x)); }
void main(){
  vec3 n = normalize(vN);
  vec3 eye = normalize(vEye);
  float seed = vFacet.z;
  float face = clamp(dot(n,eye),0.,1.);
  float fog = smoothstep(5.45,7.45,vEye.z);
  float wave = sin(vLocal.y * 3.6 - clockTime * 1.5 + .45*seed);
  vec3 p = vLocal * 23. + seed;
  float cloud = grain(p);
  float fleck = grain(p*3.21 + cloud);
  float dust = hash3(floor(p*13.3));
  float rough = fleck - .5;
  float hue = clamp(vFacet.x + .33*(cloud-.5) + .08*rough, 0., 1.);
  vec3 pigment = mix(
    mix(vec3(.09,.66,1.),vec3(.032,.095,.96),smoothstep(0.,.52,hue)),
    vec3(.60,.092,1.), smoothstep(.44,1.,hue));
  vec3 lightColor = mix(pigment,vec3(1.),.40);
  vec3 r = reflect(-eye,normalize(n + vec3(rough,cloud-.5,0.)*.115));
  vec3 key = normalize(vec3(-.53,.78,-.36));
  float rim = pow(1.-face,2.6);
  float refraction = face + rough*.19 + .1*(cloud-.5);
  float caustic = lobe(refraction-.43,32.) + .32*lobe(refraction-.62,23.);
  float ref = dot(r,key);
  float soft = smoothstep(.48,1.,ref);
  float keySpot = lobe(1.-ref,38.) + .30*lobe(1.-ref,9.);
  float kicker = lobe(1.-dot(r,normalize(vec3(.7,-.72,.17))),55.);
  float strip = lobe(dot(r,normalize(vec3(.75,.5,.05)))+.40,37.)*smoothstep(.08,.64,r.x);
  float scatter = max(0.,dot(n,vec3(.18,-.83,-.43)));
  float sparkle = smoothstep(.93,.996,dust)*smoothstep(.47,.75,fleck)*(.38+.32*wave);
  float prism = smoothstep(.38,.93,cloud*.67+fleck*.33);
  float pulse = .48 + .52*smoothstep(.5,.998,wave);
  vec3 body = pigment * (.026 + .24*prism*prism + .092*soft + .21*scatter + .35*caustic);
  body += mix(pigment, vec3(.025,.44,1.),.46) * prism * (.08+.12*pulse);
  body += lightColor*(.2*soft*soft + rim*(.87+.84*fleck) + .11*caustic + sparkle);
  vec3 highlight = vec3(.84,.91,1.)*(keySpot*2.25 + .9*kicker + .58*strip);
  highlight += vec3(1.,.54,.29)*lobe(1.-dot(r,normalize(vec3(.68,.13,-.72))),75.)*.65;
  vec3 color = (body*vFacet.y + highlight*(.68+.5*cloud)) * mix(1.28,.33,fog);
  gl_FragColor = vec4(color,1.);
  #include <colorspace_fragment>
}`

const moteVertex = /* glsl */ `
uniform float clockTime;
uniform float viewHeight;
attribute vec4 detail;
attribute vec3 tint;
varying vec3 vTint;
varying float vHalo;
void main() {
  vec3 p = position;
  float t = clockTime * detail.w + detail.y;
  p += detail.z * vec3(.7*sin(t),cos(t*.8),sin(t*1.3));
  vec4 eye = modelViewMatrix * vec4(p,1.);
  gl_Position = projectionMatrix * eye;
  float pixel = .5*viewHeight*projectionMatrix[1][1]/max(-eye.z,.1);
  vHalo = smoothstep(.032,.16,detail.x);
  gl_PointSize = clamp(pixel * detail.x,1.,100.);
  float glint = .68+.32*sin(1.5*t);
  float pulse = .44+.56*smoothstep(.50,1.,cos(p.y*3.6 - clockTime*1.5));
  vTint = tint*glint*mix(1.,pulse,vHalo)*mix(1.,.29,smoothstep(5.8,7.2,-eye.z));
}`
const moteFragment = /* glsl */ `
varying vec3 vTint;
varying float vHalo;
void main() {
  vec2 q = gl_PointCoord*2.-1.;
  float d = dot(q,q);
  if (d>1.) discard;
  float glow = exp2(-d*6.)*(1.-d);
  float heart = exp2(-d*98.);
  gl_FragColor = vec4(vTint, glow*mix(1.,.17,vHalo) + heart*vHalo*.72);
  #include <colorspace_fragment>
}`

export function helix() {
  const group = new THREE.Group()
  group.name = 'Double helix'
  const clockTime = {value: 0}, viewHeight = {value: 900}
  const glass = new THREE.ShaderMaterial({
    uniforms: {clockTime}, vertexShader: crystalVertex, fragmentShader: crystalFragment
  })
  const atoms = [[], [], [], []]
  const motes = [], details = [], tints = []
  const V = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z)
  const {sin, cos, PI} = Math
  let state = 173
  function rand() {
    state = (Math.imul(1664525,state) + 1013904223) >>> 0
    return state / 4294967296
  }
  const signed = () => rand()*2-1
  function radial() {
    const a = rand()*PI*2, y = signed(), r = Math.sqrt(1-y*y)
    return V(cos(a)*r,y,sin(a)*r)
  }
  function mote(p, size, color, power, drift=0) {
    motes.push(p.x,p.y,p.z)
    details.push(size,rand()*PI*2,drift,.27+rand()*.82)
    tints.push(...color.map(c=>c*power))
  }
  const sky = [.20,.58,1], ice = [.68,.87,1], iris = [.63,.34,1], rose = [1,.47,.28]
  function atom(level,p,radius,tone,light=1) {
    const q = new THREE.Quaternion().setFromAxisAngle(radial(),rand()*PI*2)
    const scale = V(1+.08*signed(),1+.075*signed(),1+.09*signed()).multiplyScalar(radius)
    const m = new THREE.Matrix4().compose(p,q,scale)
    atoms[level].push({m,facet:[tone,light*(.82+.31*rand()),rand()*5]})
    if (level === 3) return
    const tint = tone>.66 ? iris : sky
    const count = [12,5,3][level]
    for(let j=0;j<count;j++){
      const pos = p.clone().addScaledVector(radial(),radius*(1.03+.12*rand()))
      mote(pos,.006+.017*rand(),rand()<.43?tint:ice,.36+rand()*.9)
    }
    if (level === 0 || (level === 1 && rand()<.16)) {
      const pos = p.clone().addScaledVector(radial(),radius*1.05)
      mote(pos,radius*(1.7+rand()*1.5),rand()<.82?tint:ice,.76+rand()*.62)
    }
  }

  // Positive rotation about +Y advances upwards. The unequal offsets
  // separate a broad and a narrow groove, with 10.5 base pairs per turn.
  const twist = 2*PI/10.5, rise = .185, scale = .496
  const angle = (s,k)=>k*twist + (s?1:-1)*1.25664 + PI/2
  function rail(s,k) {
    const a = angle(s,k)
    const r = scale + .006*sin(k*1.5+s)
    return V(cos(a)*r,k*rise,-sin(a)*r)
  }
  for(let s=0;s<2;s++) {
    for(let j=-31;j<=31;j++) {
      const k = j/3, a = angle(s,k), p = rail(s,k)
      const outward = V(cos(a),0,-sin(a))
      const edge = V(rise*-sin(a),-twist*scale,-rise*cos(a)).normalize()
      const shift = j*1.65 + s
      p.addScaledVector(outward,.012*sin(shift)).addScaledVector(edge,.011*cos(shift))
      const tone = .57+.27*sin(.91*k+3*s)+.12*signed()
      const radius = .108 + .008*signed() + (j%3===0?.006:0)
      atom(0,p,radius,tone)
      // Smaller lobes interrupt the specular edge and avoid a uniform cable.
      const side = j%2 ? 1 : -1
      const lobe = p.clone().addScaledVector(outward,.026*side).addScaledVector(edge,.074*side)
      atom(2,lobe,.049+.018*rand(),tone+.24*signed(),.88)
      for(let i=0;i<3;i++) {
        const q = p.clone().addScaledVector(radial(),radius*(.92+.15*rand()))
        atom(3,q,.011+rand()*.023,rand()<.62?tone:.14,1.24)
      }
    }
  }

  // Each rung contains complementary unequal halves, offset in colour
  // and staggered in depth. Their ends are nested inside the backbones.
  const pairPalette = [[.10,.85],[.96,.28],[.32,.70],[.73,.04]]
  for(let k=-10;k<=10;k++) {
    const a = rail(0,k), b = rail(1,k)
    const n = b.clone().sub(a).normalize()
    const axis = V(0,1,0), side = n.clone().cross(axis)
    const pair = pairPalette[Math.floor(rand()*4)]
    const split = pair[0]<.5 ? 7 : 6
    for(let j=0;j<13;j++) {
      const f = (j+1.5)/15, h = j<split ? 0:1
      const p = a.clone().lerp(b,f)
      const tone = pair[h]+signed()*.076
      const r = .047+.006*signed()+.003*sin(j*2.5)
      p.addScaledVector(side,.012*sin(j*1.63+k)).addScaledVector(axis,.006*signed())
      atom(1,p,r,tone,1.06)
      const bulge = p.clone().addScaledVector(side,(j%2?1:-1)*r*.82)
      bulge.addScaledVector(axis,.014*signed())
      atom(3,bulge,.021+.012*rand(),tone+.12*signed(),.94)
      if(j===2 || j===10) atom(2,p.clone().addScaledVector(side,-r*.88),.033,tone+.08)
    }
  }
  const quality = [[20,14],[14,10],[12,8],[8,5]]
  const labels = ['Backbones','Base pairs','Side groups','Microcrystals']
  for(let i=0;i<atoms.length;i++) {
    const geometry = new THREE.SphereGeometry(1,...quality[i])
    const mesh = new THREE.InstancedMesh(geometry,glass,atoms[i].length)
    const facets = new Float32Array(atoms[i].length*3)
    atoms[i].forEach(({m,facet},index)=>{
      mesh.setMatrixAt(index,m)
      facets.set(facet,index*3)
    })
    geometry.setAttribute('facet',new THREE.InstancedBufferAttribute(facets,3))
    mesh.name = labels[i]
    group.add(mesh)
  }

  // Near-field dust. A handful of pinpoints travel slowly in opposite
  // directions above the two phosphate tracks, with a tapering tail.
  for(let i=0;i<530;i++) {
    const k = signed()*10.5
    const q = rail(rand()<.5?0:1,k).addScaledVector(radial(),.12+.75*rand()**2.6)
    const tint = rand()<.08?rose:rand()<.3?iris:rand()<.58?sky:ice
    const size = .006+.030*rand()**4
    mote(q,size,tint,.13+.74*rand()**2,.04+.06*rand())
    if(size>.029) mote(q,size*3,tint,.22)
  }
  const fixed = motes.length/3, steps = 16
  for(let s=0;s<2;s++) for(let i=0;i<steps;i++){
    const u = 1-i/steps
    mote(V(),i===0?.19:.037*u,s?iris:ice,u*1.4)
  }
  const specks = new THREE.BufferGeometry()
  const pos = new THREE.Float32BufferAttribute(motes,3).setUsage(THREE.DynamicDrawUsage)
  specks.setAttribute('position',pos)
  specks.setAttribute('detail',new THREE.Float32BufferAttribute(details,4))
  specks.setAttribute('tint',new THREE.Float32BufferAttribute(tints,3))
  const glow = new THREE.ShaderMaterial({
    uniforms:{clockTime,viewHeight},vertexShader:moteVertex,fragmentShader:moteFragment,
    blending:THREE.AdditiveBlending,transparent:true,depthWrite:false
  })
  const dust = new THREE.Points(specks,glow)
  dust.name = 'Diffraction'
  const viewport = new THREE.Vector2()
  dust.onBeforeRender = renderer=>{viewHeight.value = renderer.getDrawingBufferSize(viewport).y}
  group.add(dust)
  function update(t) {
    clockTime.value = t
    for(let s=0;s<2;s++) for(let i=0;i<steps;i++){
      const k = ((t*1.35 + 4.5 + s*8.1 - i*.027)%21 - 10.5)*(s?-1:1)
      const a = angle(s,k), r = scale+.126+.012*sin(k*2.7)
      pos.setXYZ(fixed+s*steps+i,r*cos(a),k*rise,-r*sin(a))
    }
    pos.clearUpdateRanges()
    pos.addUpdateRange(fixed*3,steps*6)
    pos.needsUpdate = true
  }
  update(0)
  return {group,update}
}
