import * as T from 'three'
import { joint, vector } from './models'
import type { Actor } from './actor'
import { smooth } from './waiting'

export function prop(name:'cup'|'pen'|'cloak',grain=false){
  const group=new T.Group()
  group.name=name
  const piece=(geometry:T.BufferGeometry,color:number,y:number,z=0)=>{
    const mesh=new T.Mesh(geometry,new T.MeshLambertMaterial({color}))
    mesh.position.set(0,y,z)
    group.add(mesh)
    return mesh
  }
  if(name==='cup'){
    piece(new T.CylinderGeometry(.119,.084,.205,20,1,true),0xf3b780,0).material.side=T.DoubleSide
    piece(new T.CylinderGeometry(.107,.107,.008,20),grain?0xdba747:0x638996,.065)
    piece(new T.CylinderGeometry(.121,.115,.035,20,1,true),0x203d69,.083).material.side=T.DoubleSide
    piece(new T.TorusGeometry(.119,.009,6,20),0xffdcad,.103).rotation.x=Math.PI/2
  }else if(name==='pen'){
    piece(new T.CylinderGeometry(.021,.016,.34,8),0xe0b862,.09)
    for(const sign of [-1,1]){
      const nib=piece(new T.BoxGeometry(.021,.069,.026),0x38252b,.29)
      nib.position.x=sign*.021
      nib.rotation.z=-sign*.29
    }
  }else{
    const cloth=new T.BoxGeometry(2,1,.032,60,28,1)
    const points=cloth.attributes.position
    cloth.setAttribute('rest',points.clone())
    const colors=new Float32Array(points.count*3)
    for(let i=0;i<points.count;i++){
      new T.Color(points.getY(i)<-.43?0xe6b665:points.getZ(i)>0?0x74445b:0x583147).toArray(colors,i*3)
    }
    cloth.setAttribute('color',new T.BufferAttribute(colors,3))
    const mesh=piece(cloth,0xffffff,0)
    mesh.material.vertexColors=true
    mesh.frustumCulled=false
    mesh.castShadow=true
  }
  return group
}

export function grip(actor:Actor,side:string){
  return joint(actor.rig,'hand_'+side).getWorldPosition(vector())
}

// Aim the two arm joints at a shared grip, keeping the elbow below the hand.
export function reach(actor:Actor,side:string,point:T.Vector3,weight:number,bend=vector(0,-1,0)){
  const upper=joint(actor.rig,'upperArm_'+side)
  const fore=joint(actor.rig,'forearm_'+side)
  const base=upper.getWorldPosition(vector())
  const direction=point.clone().sub(base)
  const length=Math.min(.41,Math.max(.02,direction.length()))
  direction.normalize()
  const elbow=direction.clone().multiplyScalar(length/2)
  bend.projectOnPlane(direction).normalize()
  elbow.addScaledVector(bend,Math.sqrt(.206**2-length**2/4))
  const down=vector(0,-1,0)
  const inverse=upper.parent!.getWorldQuaternion(new T.Quaternion()).invert()
  const raised=new T.Quaternion().setFromUnitVectors(down,elbow.clone().applyQuaternion(inverse).normalize())
  const bent=new T.Quaternion().setFromUnitVectors(down,direction.multiplyScalar(length).sub(elbow).applyQuaternion(inverse).normalize())
  upper.quaternion.slerp(raised,weight)
  fore.quaternion.slerp(raised.invert().multiply(bent),weight)
}

// Coordinates relative to the seated figure's feet. The upper rows roll over
// the shoulders before the skirt widens around the knees.
function mantle(u:number,v:number,thickness:number,spread:number,wrap:number){
  const fold=Math.cos(2.5*Math.PI*u)
  const round=smooth(v/.32)
  const skirt=smooth((v-.3)/.7)
  const width=.45+.48*spread
  const depth=.54-.04*fold
  const angle=T.MathUtils.lerp(Math.atan2(u*width,depth),u*(2.72-.19*skirt),wrap)
  const radius=.31+.13*round+.135*skirt+(.008+.019*round)*fold
  const front=(.005+.075*round+.1*skirt)*wrap
  const height=.645-.07*round-.557*smooth((v-.23)/.77)
  const opening=.99-.13*(1-u*u)-v*(.82+.07*u*u)
  const distance=T.MathUtils.lerp(Math.hypot(u*width,depth),radius,wrap)
  const y=T.MathUtils.lerp(opening,height+.012*fold*Math.sin(Math.PI*v),wrap)
  const normal=vector(Math.sin(angle),wrap*(1-round),-Math.cos(angle)).normalize()
  const point=vector(distance*Math.sin(angle),y,front-distance*Math.cos(angle))
  return point.addScaledVector(normal,thickness)
}

export function drape(from:Actor,to:Actor,progress:number){
  const cloth=from.prop('cloak')
  const mesh=cloth.children[0] as T.Mesh<T.BoxGeometry>
  const points=mesh.geometry.attributes.position
  const source=mesh.geometry.attributes.rest
  const side=Math.sign(from.root.position.x-to.root.position.x)||-1
  const spread=smooth(progress*3)
  const wrap=smooth((progress-1/3)*2.4)
  const release=smooth((progress-.75)*4)
  const lean=(1-release)*smooth(progress*4)
  to.warm(smooth((progress-.65)/.35),side*.88)
  const shoulder=joint(from.rig,'upperArm_L')
  const other=joint(from.rig,'upperArm_R')
  const middle=shoulder.position.clone().lerp(other.position,.5)
  const center=vector(side*.08,1.1-.35*wrap,-.74+.49*wrap)
  const offset=from.root.worldToLocal(to.root.localToWorld(center))
  const tilt=new T.Quaternion().setFromUnitVectors(middle.normalize(),offset.normalize())
  from.rig.rotation.y=0
  from.rig.quaternion.slerp(tilt,lean)
  from.head.position.x=side*.33*lean
  const old=from.member.look.kind==='person'&&from.member.look.body==='old'
  from.head.position.z=(old?.21:0)-.22*lean
  from.head.rotation.x-=.68*lean
  from.head.rotation.y-=side*.35*lean
  const gripPoint=.57
  const offsets=['R','L'].map((hand,index)=>{
    const target=mantle(index===0?-gripPoint:gripPoint,0,0,spread,wrap)
    reach(from,hand,to.root.localToWorld(target),1-release)
    return to.root.worldToLocal(grip(from,hand)).sub(target)
  })
  if(cloth.parent!==to.rig) to.rig.add(cloth)
  cloth.position.set(0,0,0)
  cloth.rotation.set(0,0,0)
  cloth.scale.setScalar(1)
  const correction=vector()
  for(let i=0;i<points.count;i++){
    const u=source.getX(i)
    const v=.5-source.getY(i)
    const point=mantle(u,v,source.getZ(i),spread,wrap)
    correction.lerpVectors(offsets[0],offsets[1],T.MathUtils.clamp(.5+u/(2*gripPoint),0,1))
    point.addScaledVector(correction,(1-wrap)*(1-smooth(v/.35)))
    point.y-=to.rig.position.y
    points.setXYZ(i,point.x,point.y,point.z)
  }
  points.needsUpdate=true
  mesh.geometry.computeVertexNormals()
  if(progress===1){
    from.props.delete('cloak')
    to.props.set('cloak',cloth)
    to.wear()
  }
}
