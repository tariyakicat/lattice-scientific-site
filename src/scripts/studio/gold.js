import * as THREE from 'three'

const point = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const pitch = .154
const atomRadius = pitch / Math.SQRT2
const axial = point(0, 1, 0)

// The six {100} and eight {111} planes enclose an FCC truncated octahedron.
const occupied = (x, y, z) => Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) <= 6 &&
  Math.abs(x) + Math.abs(y) + Math.abs(z) <= 9 && (x + y + z) % 2 !== 0

// Four neighbours in each coordinate plane. Retain their individual contact
// directions so that convex corners reflect much more light than the joints.
const neighbours = []
for (let i = 0; i < 3; i++) {
  for (const a of [1, -1]) for (const b of [1, -1]) {
    neighbours.push(i === 0 ? point(a, b, 0) : i === 1 ? point(0, a, b) : point(b, 0, a))
  }
}

function makeGold() {
  const gold = new THREE.MeshStandardMaterial({
    color: 0xffaf36, metalness: .995, roughness: .192, envMapIntensity: .75
  })
  // Local occlusion from the actual 12 contact sites, evaluated at vertices.
  // Macro illumination follows the crystal's facets as the viewer rotates it.
  gold.onBeforeCompile = shader => {
    shader.vertexShader = `
      attribute vec4 auXY;
      attribute vec4 auYZ;
      attribute vec4 auZX;
      attribute vec3 auFacet;
      varying vec3 vAu;
      float auContact(vec2 n, vec4 sites) {
        vec4 d = max((n.x * vec4(1., 1., -1., -1.) + n.y * vec4(1., -1., 1., -1.)) * .70710678, 0.);
        vec4 d2 = d * d;
        return dot(d2 * d2 * d, sites);
      }
    ` + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      float auCover = auContact(normal.xy, auXY) + auContact(normal.yz, auYZ) + auContact(normal.zx, auZX);
      vec3 auFace = normalize(normalMatrix * auFacet);
      vec3 auRadial = normalize(normalMatrix * instanceMatrix[3].xyz);
      vec3 auKey = normalize(vec3(-.52, .67, .53));
      float auLight = dot(mix(auRadial, auFace, .65), auKey);
      float auEdge = dot(auRadial, normalize(vec3(.94, .29, -.12)));
      vAu = vec3(exp2(-4.65 * auCover), smoothstep(-.45, .92, auLight), smoothstep(.53, .98, auEdge));
    `)
    shader.fragmentShader = 'varying vec3 vAu;\n' +
      shader.fragmentShader.replace('#include <opaque_fragment>', `
        vec3 auEye = normalize(vViewPosition);
        vec3 auMirror = reflect(-auEye, normal);
        float auSoftbox = max(0., dot(auMirror, normalize(vec3(-.55, .70, .46))));
        float auStrip = max(0., dot(auMirror, normalize(vec3(.85, .32, -.36))));
        vec3 auStudio = vec3(1., .52, .105) * (.042 + .64 * pow(auSoftbox, 3.));
        auStudio += vec3(1., .86, .58) * 1.85 * pow(auSoftbox, 38.);
        auStudio += vec3(.50, .84, 1.) * pow(auStrip, 13.) * (.24 + vAu.z);
        vec3 auLight = min(outgoingLight, vec3(3.1, 2.65, 2.1)) + auStudio;
        auLight *= .30 + .96 * vAu.y + .36 * vAu.z;
        vec3 auBounce = vec3(.068, .020, .0022) * (.5 + .5 * vAu.y);
        outgoingLight = mix(auBounce, auLight, vAu.x);
        #include <opaque_fragment>
      `)
  }
  gold.customProgramCacheKey = () => 'lv-gold-fcc-v1'
  return gold
}

export function gold() {
  const group = new THREE.Group()
  const lattice = new THREE.Group()
  group.name = 'Gold nanocrystal'
  lattice.rotation.set(.295, -.46, .14)
  lattice.scale.setScalar(.965)
  group.add(lattice)

  const skin = [], interior = [], anchors = []
  for (let x = -6; x <= 6; x++) for (let y = -6; y <= 6; y++) for (let z = -6; z <= 6; z++) {
    if (!occupied(x, y, z)) continue
    const pos = point(x, y, z).multiplyScalar(pitch)
    const facet = point()
    const mask = neighbours.map(delta => {
      if (occupied(x + delta.x, y + delta.y, z + delta.z)) return 1
      facet.add(delta)
      return 0
    })
    if (facet.lengthSq() === 0) {
      interior.push({ pos, mask, facet: pos.clone().normalize() })
    } else {
      skin.push({ pos, mask, facet: facet.normalize() })
    }
    const signature = [Math.abs(x), Math.abs(y), Math.abs(z)].sort().join('')
    if (signature === '036' || signature === '333') {
      const axis = pos.clone().normalize()
      anchors.push({ axis, root: pos.clone().addScaledVector(axis, .161) })
    }
  }

  const frame = new THREE.Matrix4()
  function ball(batch, index, position, radius) {
    frame.makeScale(radius, radius, radius).setPosition(position)
    batch.setMatrixAt(index, frame)
  }

  const bulk = makeGold()
  function atoms(sites, width, height, name) {
    const geometry = new THREE.SphereGeometry(1, width, height)
    const batch = new THREE.InstancedMesh(geometry, bulk, sites.length)
    batch.name = name
    const contacts = [[], [], []], facets = []
    sites.forEach(({ pos, mask, facet }, i) => {
      ball(batch, i, pos, atomRadius)
      for (let k = 0; k < 3; k++) contacts[k].push(...mask.slice(4 * k, 4 * k + 4))
      facets.push(facet.x, facet.y, facet.z)
    })
    ;['auXY', 'auYZ', 'auZX'].forEach((attribute, i) => {
      geometry.setAttribute(attribute, new THREE.InstancedBufferAttribute(new Float32Array(contacts[i]), 4))
    })
    geometry.setAttribute('auFacet', new THREE.InstancedBufferAttribute(new Float32Array(facets), 3))
    lattice.add(batch)
  }
  atoms(skin, 20, 13, 'Au · surface')
  atoms(interior, 8, 6, 'Au · interior')

  // The other six ligands occupy the hollow sites at the square facet centres.
  for (let i = 0; i < 3; i++) for (const sign of [-1, 1]) {
    const axis = point().setComponent(i, sign)
    anchors.push({ axis, root: axis.clone().multiplyScalar(6 * pitch + .048) })
  }

  function dynamic(name, geometry, count, properties) {
    const batch = new THREE.InstancedMesh(geometry, new THREE.MeshStandardMaterial(properties), count)
    batch.name = name
    batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    batch.boundingSphere = new THREE.Sphere(point(), 1.62)
    lattice.add(batch)
    return batch
  }
  const stem = dynamic('Thiolate ligands', new THREE.SphereGeometry(1, 12, 8),
    anchors.length * 4, { roughness: .23, metalness: .48, envMapIntensity: 1.28 })
  const ends = dynamic('Nitrile termini', new THREE.SphereGeometry(1, 16, 11),
    anchors.length, { color: 0x26d9ff, metalness: .34, roughness: .17, emissive: 0x007ebf, emissiveIntensity: .57 })
  const bonds = dynamic('Ligand bonds', new THREE.CylinderGeometry(1, 1, 1, 10, 1, true),
    anchors.length * 6, { roughness: .27, metalness: .59, envMapIntensity: 1.52 })

  const atomColours = [0xffda46, 0xc6d5e6, 0x96b9d7, 0x84d3f4].map(c => new THREE.Color(c))
  const bondColours = [0xffc962, 0xa3b9d0, 0x85bee1, 0x71deff].map(c => new THREE.Color(c))
  anchors.forEach((entry, i) => {
    const {axis, root} = entry
    entry.u = point().crossVectors(axis, Math.abs(axis.y) < .92 ? axial : point(1, 0, 0)).normalize()
    entry.v = point().crossVectors(axis, entry.u)
    entry.offset = 2.39996323 * i
    entry.phase = 3.2 * axis.y - 1.9 * axis.x + .6 * axis.z
    ball(stem, i * 4, root, .054)
    atomColours.forEach((colour, n) => stem.setColorAt(i * 4 + n, colour))
    for (let n = 0; n < 6; n++) bonds.setColorAt(i * 6 + n, bondColours[Math.min(n, 3)])
  })

  const rotation = new THREE.Quaternion()
  const scale = point(), centre = point(), line = point()
  function connect(index, a, b, radius, offset) {
    line.subVectors(b, a)
    scale.set(radius, line.length(), radius)
    rotation.setFromUnitVectors(axial, line.normalize())
    centre.addVectors(a, b).multiplyScalar(.5)
    if (offset) centre.add(offset)
    bonds.setMatrixAt(index, frame.compose(centre, rotation, scale))
  }

  const tangent = point(), side = point(), tilt = point(), shift = point()
  const c1 = point(), c2 = point(), c3 = point(), nitrogen = point()
  const { cos, sin } = Math

  // Rock the chains about their fixed S sites. Individual bond lengths are
  // constant; the three fine cylinders at the tip remain parallel.
  function update(t) {
    for (let i = 0; i < anchors.length; i++) {
      const {axis, root, u, v, phase, offset} = anchors[i]
      const twist = offset + .39 * sin(1.04 * t + phase) + .13 * cos(1.72 * t + offset)
      const lean = .145 * sin(1.33 * t + phase) + .055 * sin(1.94 * t + offset)
      tangent.copy(u).multiplyScalar(cos(twist)).addScaledVector(v, sin(twist))
      side.crossVectors(axis, tangent)
      const alpha = .57 + lean, beta = lean - .60
      tilt.copy(axis).multiplyScalar(cos(alpha)).addScaledVector(tangent, sin(alpha))
      c1.copy(root).addScaledVector(tilt, .115)
      c2.copy(c1).addScaledVector(axis, .098 * cos(beta)).addScaledVector(tangent, .098 * sin(beta))
      c3.copy(c2).addScaledVector(tilt, .096)
      nitrogen.copy(c3).addScaledVector(tilt, .093)
      ball(stem, i * 4 + 1, c1, .034)
      ball(stem, i * 4 + 2, c2, .032)
      ball(stem, i * 4 + 3, c3, .028)
      ball(ends, i, nitrogen, .046)
      connect(6 * i, root, c1, .014)
      connect(6 * i + 1, c1, c2, .012)
      connect(6 * i + 2, c2, c3, .012)
      for (let k = -1; k <= 1; k++) {
        shift.copy(side).multiplyScalar(.0105 * k)
        connect(6 * i + 4 + k, c3, nitrogen, .0045, shift)
      }
    }
    stem.instanceMatrix.needsUpdate = true
    ends.instanceMatrix.needsUpdate = true
    bonds.instanceMatrix.needsUpdate = true
  }
  update(0)
  return { group, update }
}
