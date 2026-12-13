import * as T from 'three'
// CPU renderer for browsers without WebGL. Geometry, camera and animations are
// shared with the hardware renderer. The drum of sprites is reused every frame.
const {sin,cos,sqrt,hypot,min,max,abs,PI}=Math
const tau=PI*2,lim=x=>min(1,max(0,x))
const colors=[
 ['#b6f7ff','#26728b','#06222f','#65edff'],
 ['#ffe69c','#fa6315','#731600','#ffad35'],
 ['#f1fcff','#8bc4df','#183f5f','#b5efff'],
 ['#fff6b6','#f9b139','#82400b','#ffd250'],
 ['#effaff','#1ce3ff','#125887','#49efff'],
 ['#c3eeff','#218fff','#06144f','#8fc6ff'],
 ['#cdbfff','#5241f5','#190664','#aaafff'],
 ['#fcd0ff','#8c35ef','#291161','#eb9aff'],
 ['#ffffe1','#7dbea7','#12332e','#82fddd'],
 ['#fff1c9','#ff5b00','#451101','#ff720b']
]
function square(n){
 const s=document.createElement('canvas')
 s.width=s.height=n
 return s
}
function stamp(i,type){
 const s=square(type===0?100:type===1?16:72),c=s.getContext('2d'),w=s.width,h=w*.5
 const [a,b,d,e]=colors[i]
 if(type===0){
  const g=c.createRadialGradient(w*.30,w*.21,0,h,h,h)
  for(const [offset,color] of [[0,'#ffffff'],[.095,a],[.29,b],[.49,d],[.68,d],[.8,b],[.88,e],[.93,d],[1,a]])g.addColorStop(offset,color)
  c.beginPath();c.arc(h,h,h-.2,0,tau);c.clip()
  c.fillStyle=g;c.fillRect(0,0,w,w)
  c.translate(h,h);c.rotate(-.54)
  c.fillStyle='#ffffffed';c.beginPath();c.ellipse(-5,-32,16,4,0,0,tau);c.fill()
  c.fillStyle=e+'aa';c.beginPath();c.ellipse(12,26,9,3,-.4,0,tau);c.fill()
  c.fillStyle='#ffffff';c.beginPath();c.arc(32,-6,4,0,tau);c.fill()
 }else if(type===1){
  const g=c.createLinearGradient(0,0,0,w)
  g.addColorStop(0,d);g.addColorStop(.13,b);g.addColorStop(.25,a);g.addColorStop(.47,b);g.addColorStop(.81,d);g.addColorStop(1,e)
  c.fillStyle=g;c.fillRect(0,0,w,w)
 }else{
  const g=c.createRadialGradient(h,h,0,h,h,h)
  g.addColorStop(0,a);g.addColorStop(.055,e+'ee');g.addColorStop(.25,b+'a8')
  g.addColorStop(.57,b+'39');g.addColorStop(1,b+'00')
  c.fillStyle=g;c.fillRect(0,0,w,w)
 }
 return s
}
function fromArbors(group){
 const paths=[],pts=[]
 for(const m of group.children){
   let geom=m.geometry
   if(!geom)continue
   const {position,prop,spec}=geom.attributes
   if(m.isPoints&&spec){
     for(let j=0;j<position.count;j++){
       if(spec.getX(j)<.014&&j%4!==0)continue
       pts.push({x:position.getX(j),y:position.getY(j),z:position.getZ(j),r:spec.getX(j),col:spec.getY(j)})
     }
   }
   if(!prop||prop.getZ(0)!==0)continue
   // A radial cross-section has u=0...1. Recover the swept centre and radius.
   let path
   const seams=new Uint8Array(position.count)
   const indices=geom.index.array
   for(let q=2;q<indices.length;q+=6)seams[indices[q]]=1
   for(let j=0;j<position.count;){
     const arc=prop.getY(j),ph=prop.getW(j)
     if(!seams[j]){path={nodes:[],phase:ph};paths.push(path)}
     let k=j,x=0,y=0,z=0
     while(k<position.count&&prop.getX(k)<.999){
       x+=position.getX(k);y+=position.getY(k);z+=position.getZ(k);k++
     }
     const n=max(1,k-j)
     x/=n;y/=n;z/=n
     const radius=hypot(x-position.getX(j),y-position.getY(j),z-position.getZ(j))
     path.nodes.push({x,y,z,r:radius,u:arc})
     j=k+1
   }
 }
 return {paths,pts}
}
export function flat(canvas){
 const c=canvas.getContext('2d')
 const mv=new T.Matrix4(),obj=new T.Matrix4(),world=new T.Matrix4()
 const sprites=colors.map((_,i)=>[stamp(i,0),stamp(i,1),stamp(i,2)])
 const cache=new WeakMap(),pool=[],order=[]
 let w,h,cx,cy,f,scale,t,n=0,eye,model
 function setup(m){
   mv.multiplyMatrices(eye,m.matrixWorld)
   scale=Math.sqrt(mv.elements[0]**2+mv.elements[1]**2+mv.elements[2]**2)
 }
 function project(x,y,z,out={}){
   const a=mv.elements
   out.z=-(a[2]*x+a[6]*y+a[10]*z+a[14])
   let k=f/max(.01,out.z)
   out.x=cx+k*(a[0]*x+a[4]*y+a[8]*z+a[12])
   out.y=cy-k*(a[1]*x+a[5]*y+a[9]*z+a[13])
   out.k=scale*k
   return out
 }
 function push(kind,col,p,r,alpha){
   if(p.z<=0||r<.2||p.x+r<0||p.x-r>w||p.y+r<0||p.y-r>h)return null
   const d=pool[n]||(pool[n]={})
   order[n++]=d
   d.x=p.x;d.y=p.y;d.z=p.z;d.r=r;d.kind=kind;d.col=col;d.alpha=lim(alpha)
   return d
 }
 function glow(x,y,r,col,intensity){
   if(r<.2)return
   c.globalAlpha=lim(intensity);c.drawImage(sprites[col][2],x-r,y-r,r*2,r*2)
 }
 function molecule(root,idx){
   const p={},a={},b={}
   root.traverse(m=>{
    if(!m.visible)return
    setup(m)
    if(m.isInstancedMesh){
      const rod=m.geometry.type==='CylinderGeometry'
      const attr=m.geometry.attributes
      const packed=m.instanceMatrix.array
      for(let j=0;j<m.count;j++){
        const k=j*16
        const x=packed[k+12],y=packed[k+13],z=packed[k+14]
        const r=sqrt(packed[k]**2+packed[k+1]**2+packed[k+2]**2)
        project(x,y,z,p)
        let depth=lim(.24+(7.6-p.z)*.45),col=0
        if(idx===2){
          col=m.name==='Nitrile termini'?4:m.name==='Ligand bonds'?2:m.name==='Thiolate ligands'?(j%4?2:3):3
          if(attr.auFacet){
            const u=attr.auFacet.getX(j),v=attr.auFacet.getY(j),e=attr.auFacet.getZ(j)
            const mat=mv.elements
            const fac=(-.46*(mat[0]*u+mat[4]*v+mat[8]*e)+.69*(mat[1]*u+mat[5]*v+mat[9]*e)+.48*(mat[2]*u+mat[6]*v+mat[10]*e))/scale
            depth*=m.name==='Au · interior'?.65:.48+.55*lim(fac+.18)
          }
        }else if(idx===3){
          const hue=attr.facet.getX(j)
          col=hue<.29?5:hue<.67?6:7
          depth*=.8+.24*attr.facet.getY(j)+.07*sin(t*1.6-y*3.7)
        }else{
          const kind=m.instanceColor.getX(j)
          col=kind>.5?1:kind<-.5?2:0
          if(kind>1.5)depth*=.71+.29*sin(y*4.1-t*2.6+2*Math.atan2(z,x))
        }
        if(rod){
           const u=packed[k+4]*.5,v=packed[k+5]*.5,e=packed[k+6]*.5
           project(x-u,y-v,z-e,a);project(x+u,y+v,z+e,b)
           const span=hypot(a.x-b.x,a.y-b.y)
           const d=push(1,col,p,span*.5+r*p.k,depth*.91)
           if(!d||span<.025){if(d)d.alpha=0;continue}
           d.x=a.x;d.y=a.y;d.sx=b.x-a.x;d.sy=b.y-a.y;d.width=max(.6,p.k*r)
           d.z+=.02
        }else push(0,col,p,r*p.k,depth)
      }
    }else if(m.isPoints){
      const {position,seed,detail,tint}=m.geometry.attributes
      const jump=idx===3?5:2
      for(let j=0;j<position.count;j+=jump){
        if(seed){
          const s=seed.getW(j),u=(seed.getX(j)+t*(.08+.13*seed.getZ(j)))%1
          const angle=seed.getY(j)*tau,y=4.8*u-3.62
          if(idx===0){
           const a=angle+y*3-1.83*t,rad=.38+.125*sin(y*3.8-t*1.1+angle)+.22*(seed.getZ(j)-.5)
           project(rad*cos(a),y,rad*sin(a),p)
          }else project((u-.5)*2.84,(seed.getZ(j)>.5?.25:-.25)+.035*sin(angle+t),(seed.getY(j)-.5)*2.45,p)
          push(2,1,p,max(.6,p.k*(s>.93?.11:.014+.028*s)),(.53+.41*sin(angle*4+t*1.7))*sin(PI*u))
        }else if(detail){
          const q=t*detail.getW(j)+detail.getY(j),factor=detail.getZ(j)
          project(position.getX(j)+factor*.7*sin(q),position.getY(j)+factor*cos(.8*q),position.getZ(j)+factor*sin(1.3*q),p)
          push(2,tint.getX(j)<.35?5:7,p,max(.7,p.k*detail.getX(j)*.79),.57+.22*sin(1.5*q))
        }
      }
    }else if(m.isLine){
      const pos=m.geometry.attributes.position
      for(let j=1;j<pos.count;j+=5){
        project(pos.getX(j-1),pos.getY(j-1),pos.getZ(j-1),a)
        const end=min(j+4,pos.count-1)
        project(pos.getX(end),pos.getY(end),pos.getZ(end),b)
        const length=hypot(a.x-b.x,a.y-b.y)
        const d=push(1,1,a,length,.64)
        if(d){d.sx=b.x-a.x;d.sy=b.y-a.y;d.width=max(.4,.004*a.k);d.z=(a.z+b.z)*.5}
      }
    }
   })
 }


 function nerves(root){
   let bank=cache.get(root)
   if(!bank){bank=fromArbors(root);cache.set(root,bank)}
   setup(root)
   const center=project(0,0,0)
   push(3,8,center,.603*center.k,1)
   for(const path of bank.paths){
     const mid=path.nodes[path.nodes.length>>1]
     const pin=project(mid.x,mid.y,mid.z)
     const limb=push(4,8,pin,pin.k*1.2,lim(.78+(center.z-pin.z)*.29))
     if(!limb)continue
     limb.path=path
     limb.center=center
   }
   const p={}
   for(const bead of bank.pts){
     project(bead.x,bead.y,bead.z,p)
     const s=max(.55,bead.r*p.k*.47)
     push(bead.col>1.5?2:0,bead.col>.5?1:8,p,s*(bead.col>1.5?1.9:1), .68+.3*(center.z-p.z))
   }
 }
 function segment(d){
   const path=d.path
   const nodes=path.nodes
   const alpha=d.alpha
   const root=nodes[0].u<.56
   let px,py,pr
   const p={}
   for(let i=0;i<nodes.length;i++){
     const v=nodes[i]
     project(v.x,v.y,v.z,p)
     const r=p.k*v.r
     if(i){
       const dx=p.x-px,dy=p.y-py,len=hypot(dx,dy)
       if(len>.01){
         const rad=max(.38,(pr+r)/2)
         const near=hypot(px-d.center.x,py-d.center.y)/d.center.k
         const fade=root?lim((near-.17)*3.8):1
         c.setTransform(dx/len,dy/len,-dy/len,dx/len,px,py)
         c.globalAlpha=lim(.91*alpha*fade)
         c.drawImage(sprites[8][1],-pr*.19,-rad,len+pr*.42,rad*2)
         const flame=Math.exp(-1*(((.28*t+.22*path.phase-.29*v.u+3)%1-.49)*20)**2)
         if(rad>1.9||flame>.1){
           c.globalAlpha=lim((.13+.85*flame)*alpha*fade)
           c.drawImage(sprites[1][1],-.45,-rad*.21,len+.95,max(.42,rad*.38))
         }
       }
     }
     px=p.x;py=p.y;pr=r
   }
   c.setTransform(1,0,0,1,0,0)
 }
 function soma(d){
   const {x,y,r}=d
   const grad=c.createRadialGradient(x,y,0,x,y,r)
   grad.addColorStop(0,'#f56534');grad.addColorStop(.3,'#793721')
   grad.addColorStop(.6,'#123435');grad.addColorStop(.85,'#246762')
   grad.addColorStop(.95,'#78c5ba');grad.addColorStop(1,'#86f2e831')
   c.fillStyle=grad;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
   const p={},q={}
   for(let j=0;j<125;j++){
     const a=2.39996*j,u=sin(j*17)
     project(.49*cos(a),.49*sin(a),u*.29,p)
     project(.20*cos(a+.34),.20*sin(a+.34),u*.17,q)
     c.strokeStyle=j%5===0?'#ffd58982':'#73f8e341';c.lineWidth=max(.5,.004*r)
     c.beginPath();c.moveTo(p.x,p.y)
     c.quadraticCurveTo(p.x*.41+q.x*.59+12*u,p.y*.37+q.y*.63+16*sin(a),q.x,q.y);c.stroke()
     if(j%6===0){
       let a=r*(.06+.045*sin(j))
       c.drawImage(sprites[8][0],p.x-a,p.y-a,a*2,a*2)
     }
   }
   glow(x,y,r*.91,1,.97)
   c.globalAlpha=1
   const rad=r*(.335+.006*sin(2*t))
   const g=c.createRadialGradient(x-rad*.28,y-rad*.62,0,x,y,rad)
   g.addColorStop(0,'#fff8a6');g.addColorStop(.19,'#ffc75c');g.addColorStop(.43,'#ff6010')
   g.addColorStop(.78,'#b51304');g.addColorStop(.92,'#872507');g.addColorStop(1,'#ffae42')
   c.fillStyle=g;c.beginPath();c.arc(x,y,rad,0,tau);c.fill()
   for(let j=0;j<125;j++){
     const a=j*2.4+.066*t,b=rad*sqrt(j/126)
     c.fillStyle=j%3===0?'#f6b15d78':'#96180144'
     c.beginPath();c.arc(x+b*cos(a),y+b*sin(a),rad*.038,0,tau);c.fill()
   }
 }
 function cells(root){
   const p={}
   root.traverse(m=>{
     if(!m.isInstancedMesh)return
     for(let j=0;j<m.count;j++){
       m.getMatrixAt(j,obj)
       world.multiplyMatrices(m.matrixWorld,obj)
       mv.multiplyMatrices(eye,world)
       const a=mv.elements
       scale=hypot(a[0],a[1],a[2])
       project(0,0,0,p)
       const rad=p.k
       const o=push(5,1,p,rad,lim(1.05-(p.z-6)*.33)*lim(.66+scale*.48))
       if(!o)continue
       o.yaw=Math.atan2(a[8],a[9])
       o.face=lim(abs(a[10]/scale))
     }
   })
 }
 function erythrocyte(d){
   const r=d.r,f=d.face
   const h=r*sqrt(.094+.906*f*f),q=d.yaw
   c.save();c.translate(d.x,d.y);c.rotate(q)
   c.scale(r,h)
   // Biconcave profile and the membrane's lit upper ridge in local disc coordinates.
   const g=c.createRadialGradient(-.14,-.26,.03,0,0,1)
   g.addColorStop(0,'#aa1111');g.addColorStop(.3,'#8c0808')
   g.addColorStop(.59,'#ed2814');g.addColorStop(.79,'#ff4225')
   g.addColorStop(.91,'#a10e08');g.addColorStop(.985,'#6a0c0a');g.addColorStop(1,'#ff5227')
   c.beginPath()
   for(let j=0;j<=96;j++){
     const a=tau*j/96
     const dx=cos(a),dy=sin(a)*(1-.57*(1-f)**3*Math.exp(-5*dx*dx))
     if(!j)c.moveTo(dx,dy);else c.lineTo(dx,dy)
   }
   c.closePath();c.fillStyle=g;c.fill();c.clip()
   const u=-cos(q+.77),v=sin(q+.77)
   const l=c.createLinearGradient(-u,-v,u,v)
   l.addColorStop(0,'#260000cc');l.addColorStop(.43,'#38040466')
   l.addColorStop(.73,'#ba0c0a17');l.addColorStop(.97,'#ffc2737a');l.addColorStop(1,'#fff1c463')
   c.fillStyle=l;c.fillRect(-1,-1,2,2)
   if(f>.17){
      const deep=c.createRadialGradient(-u*.091,-v*.12,0,0,0,.65)
      deep.addColorStop(0,'#580702f2');deep.addColorStop(.51,'#770302ad');deep.addColorStop(.90,'#ff603412');deep.addColorStop(1,'#ff601500')
      c.globalAlpha=lim(f*1.46)*d.alpha
      c.fillStyle=deep;c.fillRect(-1,-1,2,2)
   }
   c.globalAlpha=d.alpha
   const pos=Math.atan2(v,u)
   for(let j=0;j<4;j++){
     c.beginPath();c.arc(0,0,.83-j*.012,pos-.37+j*.104,pos+.34-j*.102)
     c.lineWidth=.032-j*.006;c.strokeStyle=['#ff764533','#ff9a6d44','#ffa47e88','#fff1c1cc'][j]
     c.stroke()
   }
   c.restore()
 }
 function backdrop(){
   c.fillStyle=model===5?'#ff7854':'#8ddce5'
   for(let j=0;j<92;j++){
     const x=w*(.5+.49*sin(10.26*j+.009*t)),y=h*((19.7*j+.009*t)%1)
     c.globalAlpha=.18+.14*sin(.83*t+1.09*j)
     c.beginPath();c.arc(x,y,max(.35,h*.0009)*(.54+j%8*.17),0,tau);c.fill()
   }
   c.globalAlpha=1
 }
 return {render(i,group,camera,seconds){
   if(!c||!canvas.width||!canvas.height)return
   w=canvas.width;h=canvas.height;cx=w*.5;cy=h*.5
   model=i;t=seconds;n=0
   camera.updateMatrixWorld();group.updateMatrixWorld(true)
   eye=camera.matrixWorldInverse;f=camera.projectionMatrix.elements[5]*cy
   c.save();c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h)
   backdrop()
   if(i===1)nerves(group)
   else if(i===5)cells(group)
   else molecule(group,i)
   order.length=n
   order.sort((a,b)=>b.z-a.z)
   for(const d of order){
     if(d.alpha<.01)continue
     c.globalAlpha=d.alpha
     if(d.kind===0){
       const r=d.r
       c.drawImage(sprites[d.col][0],d.x-r,d.y-r,r*2,r*2)
     }else if(d.kind===1){
       const len=hypot(d.sx,d.sy)
       if(len<.01)continue
       c.setTransform(d.sx/len,d.sy/len,-d.sy/len,d.sx/len,d.x,d.y)
       c.drawImage(sprites[d.col][1],0,-d.width,len,d.width*2)
       c.setTransform(1,0,0,1,0,0)
     }else if(d.kind===2)glow(d.x,d.y,d.r,d.col,d.alpha)
     else if(d.kind===3)soma(d)
     else if(d.kind===4)segment(d)
     else if(d.kind===5)erythrocyte(d)
   }
   c.restore()
 }}
}
