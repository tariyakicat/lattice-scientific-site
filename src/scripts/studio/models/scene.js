import * as T from 'three'
import {particles} from './particles.js'
import {materials} from './materials.js'
import {tissues} from './tissues.js'

const factories = {A:particles,B:materials,C:tissues}

// Sample the actual silhouette, including instanced detail. Keep the apparent scale
// consistent as the camera turns from an oblique sheet to an edge-on view.
function boundary(group) {
  group.updateMatrixWorld(true)
  const points = [], v = new T.Vector3(), m = new T.Matrix4()
  function add(x,y,z,mat){
    v.set(x,y,z).applyMatrix4(mat)
    if(Number.isFinite(v.x+v.y+v.z)) points.push(v.x,v.y,v.z)
  }
  group.traverse(mesh=>{
    const geom=mesh.geometry
    if(!geom || !mesh.visible) return
    const pos=geom.getAttribute('position')
    if(!pos) return
    const c=geom.getAttribute('centre')
    if(geom.isInstancedBufferGeometry&&c){
      const stride=Math.max(1,Math.floor(c.count/3000))
      for(let j=0;j<c.count;j+=stride){
        const x=c.getX(j),y=c.getY(j),z=c.getZ(j),r=c.getW(j)
        for(const a of [-r,r]){
          add(x+a,y,z,mesh.matrixWorld)
          add(x,y+a,z,mesh.matrixWorld)
          add(x,y,z+a,mesh.matrixWorld)
        }
      }
      return
    }
    const instances=mesh.isInstancedMesh?mesh.count:1
    const stride=Math.max(1,Math.ceil(instances/2400))
    const skip=Math.max(1,Math.floor(pos.count*Math.min(instances,450)/5600))
    for(let i=0;i<instances;i+=stride){
      if(mesh.isInstancedMesh) {
        mesh.getMatrixAt(i,m)
        m.premultiply(mesh.matrixWorld)
      } else m.copy(mesh.matrixWorld)
      for(let j=0;j<pos.count;j+=skip) add(pos.getX(j),pos.getY(j),pos.getZ(j),m)
    }
  })
  if(points.length<3)throw new Error('No geometry to display')
  return new Float32Array(points)
}

export function createStudy(id,model=factories[id[0]](id)){
  const outline=boundary(model)
  const box=new T.Box3().setFromArray(outline)
  const centre=box.getCenter(new T.Vector3())
  const scale=2.8/Math.max(...box.getSize(new T.Vector3()).toArray())
  const body=new T.Group(),pose=new T.Group()
  body.add(model)
  body.scale.setScalar(scale)
  body.position.copy(centre).multiplyScalar(-scale)
  pose.add(body)
  for(let i=0;i<outline.length;i+=3){
    outline[i]=(outline[i]-centre.x)*scale
    outline[i+1]=(outline[i+1]-centre.y)*scale
    outline[i+2]=(outline[i+2]-centre.z)*scale
  }
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(31,1,.1,32)
  camera.position.z=6
  scene.add(pose,new T.HemisphereLight(0xfffaff,0x8ba6cc,1.35))
  function light(c,i,x,y,z){
    const l=new T.DirectionalLight(c,i)
    l.position.set(x,y,z)
    scene.add(l)
  }
  light(0xfffbf5,2.4,-4.4,5.2,4.5)
  light(0xd3cbff,.95,4.8,.7,3.6)
  light(0xc1f3ff,3.0,3.1,3.8,-4.1)
  const rest = new T.Vector3()
  function project(rotation) {
    const m=rotation.elements
    let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity
    for(let i=0;i<outline.length;i+=3){
      const x=outline[i],y=outline[i+1],z=outline[i+2]
      const k=6/(6-(x*m[2]+y*m[6]+z*m[10]))
      const px=(x*m[0]+y*m[4]+z*m[8])*k,py=(x*m[1]+y*m[5]+z*m[9])*k
      minX=Math.min(minX,px);maxX=Math.max(maxX,px)
      minY=Math.min(minY,py);maxY=Math.max(maxY,py)
    }
    return {x:(maxX-minX)/2,y:(maxY-minY)/2,dx:(minX+maxX)/2,dy:(minY+maxY)/2}
  }
  const home=project(new T.Matrix4())
  const half=6*Math.tan(31*Math.PI/360)
  function render(renderer,aspect,{pitch=0,yaw=0,zoom=1,fill=.86}={}){
    pose.rotation.set(pitch,yaw,0,'YXZ')
    pose.position.copy(rest)
    pose.updateMatrix()
    const b=project(pose.matrix)
    camera.aspect=aspect
    // Only pull the camera back when a wide object turns towards a short edge.
    const start=Math.max(home.x/aspect,home.y)
    const size=Math.max(start,b.x/aspect*.964,b.y*.964)
    camera.zoom=half*fill*zoom/size
    camera.updateProjectionMatrix()
    const e=camera.projectionMatrix.elements
    e[8]=b.dx/(size*aspect)*fill*zoom
    e[9]=b.dy/size*fill*zoom
    renderer.render(scene,camera)
  }
  function dispose(){
    const used=new Set()
    model.traverse(o=>{
      if(o.geometry)used.add(o.geometry)
      if(o.material)for(const mat of [].concat(o.material)){
        for(const x of Object.values(mat)) if(x?.isTexture)used.add(x)
        used.add(mat)
      }
    })
    for(const x of used)x.dispose()
    scene.clear()
  }
  function prepare(renderer){
    if(renderer.extensions.has('KHR_parallel_shader_compile'))return renderer.compileAsync(scene,camera)
  }
  return {render,dispose,model,prepare}
}
export function makeRenderer(canvas,options={}){
  const gl=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance',...options})
  gl.outputColorSpace=T.SRGBColorSpace
  gl.setClearColor(0x000000,0)
  return gl
}
