import * as T from 'three'

function restore(node,data){
  node.name=data.name
  node.position.fromArray(data.position)
  node.rotation.order=data.order
  node.quaternion.fromArray(data.rotation)
  node.scale.fromArray(data.scale)
  node.renderOrder=data.renderOrder
  return node
}

function attribute({array,itemSize,normalized,divisor}){
  return divisor===undefined ? new T.BufferAttribute(array,itemSize,normalized)
    : new T.InstancedBufferAttribute(array,itemSize,normalized,divisor)
}

// Use transferred arrays directly. Rebuilding parametric primitives would lose
// the sculpted gel surface and the per-instance colour of the fibre junctions.
export function unpackModel(packet){
  const group=restore(new T.Group(),packet)
  const geometries=new Map()
  function geometry(data){
    if(geometries.has(data))return geometries.get(data)
    const instanced=data.instanceCount!==undefined
    const g=instanced ? new T.InstancedBufferGeometry() : new T.BufferGeometry()
    if(instanced)g.instanceCount=data.instanceCount
    for(const [key,a] of Object.entries(data.attributes))g.setAttribute(key,attribute(a))
    if(data.index)g.setIndex(attribute(data.index))
    g.groups=data.groups
    if(data.boundingBox)g.boundingBox=new T.Box3().copy(data.boundingBox)
    g.boundingSphere=new T.Sphere().copy(data.boundingSphere)
    geometries.set(data,g)
    return g
  }
  for(const data of packet.children){
    const g=geometry(data.shape),m=new T.ShaderMaterial(data.material)
    let mesh
    if(data.instanceMatrix){
      mesh=new T.InstancedMesh(g,m,0)
      mesh.instanceMatrix=attribute(data.instanceMatrix)
      mesh.count=mesh.instanceMatrix.count
      mesh.boundingSphere=new T.Sphere().copy(data.boundingSphere)
    }else mesh=new T.Mesh(g,m)
    group.add(restore(mesh,data))
  }
  return group
}
