import {particles} from './particles.js'
import {materials} from './materials.js'
import {tissues} from './tissues.js'

const factories={A:particles,B:materials,C:tissues}

function transform(node){
  return {name:node.name,position:node.position.toArray(),rotation:node.quaternion.toArray(),
    order:node.rotation.order,scale:node.scale.toArray(),renderOrder:node.renderOrder}
}

function pack(group){
  const transfers=new Set(), geometries=new Map()
  function attribute(a){
    if(!a)return null
    transfers.add(a.array.buffer)
    return {array:a.array,itemSize:a.itemSize,normalized:a.normalized,divisor:a.meshPerAttribute}
  }
  function geometry(g){
    // The two hydrogel walls share one displaced mesh and the same buffers.
    if(geometries.has(g))return geometries.get(g)
    if(!g.boundingSphere)g.computeBoundingSphere()
    const attributes={}
    for(const [name,a] of Object.entries(g.attributes))attributes[name]=attribute(a)
    const data={attributes,index:attribute(g.index),groups:g.groups,instanceCount:g.instanceCount,
      boundingBox:g.boundingBox,boundingSphere:g.boundingSphere}
    geometries.set(g,data)
    return data
  }
  const children=group.children.map(mesh=>{
    const {vertexShader,fragmentShader,defines,uniforms,side,transparent,depthWrite}=mesh.material
    const shape=geometry(mesh.geometry)
    if(mesh.isInstancedMesh)mesh.computeBoundingSphere()
    return {...transform(mesh),shape,instanceMatrix:attribute(mesh.instanceMatrix),
      boundingSphere:mesh.boundingSphere,
      material:{vertexShader,fragmentShader,defines,uniforms,side,transparent,depthWrite}}
  })
  return {packet:{...transform(group),children},transfers:[...transfers]}
}

self.onmessage=({data:id})=>{
  try{
    const {packet,transfers}=pack(factories[id[0]](id))
    self.postMessage({id,packet},transfers)
  }catch(error){
    self.postMessage({id,error:String(error)})
  }
}
