import * as T from 'three'
import type { PersonLook, ThingLook } from './contract'
import type { Actor } from './actor'
import { grip, reach } from './props'
import { joint, vector } from './models'
import { grainBag } from './grainBag'

export const leanAngle = .24
export const stoneRadius=(size:ThingLook['size'])=>size==='large'?.171:.108
export const panTop=-.482
export const panSides = ['left','right'] as const
const wood = '#81472b'
const cord = '#c79453'
const gray = '#898783'

function piece(parent:T.Object3D, geometry:T.BufferGeometry, color:string, x=0,y=0,z=0){
  const mesh = new T.Mesh(geometry,new T.MeshLambertMaterial({color}))
  mesh.position.set(x,y,z)
  mesh.castShadow=true
  parent.add(mesh)
  return mesh
}

export function weightStone(size:ThingLook['size']='small'){
  const stone=new T.Group()
  stone.name='weightStone'
  const radius=stoneRadius(size)
  stone.scale.setScalar(radius)
  piece(stone,new T.SphereGeometry(1,16,12),gray,0,1).scale.z=.82
  for(const offset of [-.36,0,.36]){
    const points=[]
    const length=Math.sqrt(.81-offset**2)
    for(let i=0;i<=12;i++){
      const t=length*(i/6-1)
      const x=(t-offset)*Math.SQRT1_2
      const y=(t+offset)*Math.SQRT1_2
      points.push(new T.Vector3(x,1+y,.82*Math.sqrt(1-x*x-y*y)))
    }
    piece(stone,new T.TubeGeometry(new T.CatmullRomCurve3(points),12,.044,5),'#413e3d')
  }
  return stone
}

export function balance(root:T.Group){
  const pivot=1.57
  piece(root,new T.BoxGeometry(.54,.065,.42),wood,0,.692)
  piece(root,new T.BoxGeometry(.092,.87,.09),wood,0,1.15)
  for(const sign of [-1,1]){
    piece(root,new T.BoxGeometry(.065,.39,.065),wood,sign*.12,.87).rotation.z=sign*.68
  }
  const beam=new T.Group()
  beam.name='beam'
  beam.position.y=pivot
  root.add(beam)
  piece(beam,new T.BoxGeometry(1.15,.066,.066),'#b4723e')
  piece(beam,new T.CylinderGeometry(.052,.052,.145,12),cord).rotation.x=Math.PI/2
  for(const side of panSides){
    const pan=new T.Group()
    pan.name=side
    pan.position.x=side==='left'?-.52:.52
    beam.add(pan)
    piece(pan,new T.CylinderGeometry(.254,.23,.038,24),'#ae6a35',0,panTop-.019)
    piece(pan,new T.TorusGeometry(.244,.017,6,24),cord,0,panTop+.008).rotation.x=Math.PI/2
    for(let i=0;i<3;i++){
      const angle=i*Math.PI*2/3
      const end=new T.Vector3(.244*Math.cos(angle),panTop+.008,.244*Math.sin(angle))
      const rope=piece(pan,new T.CylinderGeometry(.008,.008,end.length(),6),cord)
      rope.position.copy(end).multiplyScalar(.5)
      rope.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),end.normalize())
    }
  }
}

export function waistBag(look:PersonLook){
  const bag=new T.Group()
  bag.name='waistBag'
  const round=look.body==='round'
  bag.position.set(round?.32:look.body==='old'?.24:.19,.61,round?.23:.16)
  bag.rotation.y=.63
  piece(bag,new T.SphereGeometry(1,12,9),'#b67544').scale.set(.162,.19,.139)
  piece(bag,new T.CylinderGeometry(.11,.06,.09,10),'#d49c64',0,.18)
  piece(bag,new T.TorusGeometry(.08,.013,6,14),cord,0,.145).rotation.x=Math.PI/2
  piece(bag,new T.CylinderGeometry(.013,.013,.14,6),cord,0,.093,.08).rotation.z=.32
  return bag
}

export function holdWeight(holder:Actor,stone:Actor){
  if(stone.member.look.kind==='thing'&&stone.member.look.size==='large'){
    const target=holder.rig.localToWorld(vector(.53,.68,.25))
    reach(holder,'L',target,1,vector(1,-1,0))
    const palm=joint(holder.rig,'hand_L')
    palm.userData.holding=true
    palm.quaternion.copy(palm.parent!.getWorldQuaternion(new T.Quaternion()).invert())
    palm.quaternion.multiply(holder.root.quaternion)
    palm.rotateX(-Math.PI/2)
    stone.root.position.copy(grip(holder,'L')).add(vector(.09,.02,.09).applyQuaternion(holder.root.quaternion))
    stone.root.rotation.y=holder.root.rotation.y
    return
  }
  const shoulder=joint(holder.rig,'upperArm_R')
  const point=holder.rig.localToWorld(vector(-.21,shoulder.position.y-.17,.34))
  reach(holder,'R',point,1,vector(-1,-1,0))
  const palm=joint(holder.rig,'hand_R')
  palm.userData.holding=true
  palm.quaternion.copy(palm.parent!.getWorldQuaternion(new T.Quaternion()).invert())
  palm.quaternion.multiply(holder.root.quaternion)
  palm.rotateX(-Math.PI/2)
  stone.root.position.copy(grip(holder,'R')).add(vector(0,.035,.08).applyQuaternion(holder.root.quaternion))
  stone.root.rotation.y=holder.root.rotation.y
}

export function sitScale(actor:Actor){
  const stage=new T.Group()
  stage.name='endingScale'
  actor.root.add(stage)
  const beam=new T.Group()
  stage.add(beam)
  beam.position.set(0,1.42,-.88)
  piece(stage,new T.BoxGeometry(.6,.08,.65),wood,0,.04,-.88)
  piece(stage,new T.BoxGeometry(.11,1.42,.11),wood,0,.71,-.88)
  piece(beam,new T.BoxGeometry(2.55,.09,.12),wood)
  const pans=[-1,1].map(side=>{
    const pan=new T.Group()
    beam.add(pan)
    pan.name=side<0?'grainPan':'seatPan'
    pan.position.x=side*1.16
    piece(pan,new T.CylinderGeometry(.75,.7,.08,40),'#b4723e',0,-.72,.88)
    piece(pan,new T.TorusGeometry(.74,.028,8,40),cord,0,-.68,.88).rotation.x=Math.PI/2
    piece(pan,new T.BoxGeometry(1.48,.065,.065),wood)
    for(const sign of [-1,1]){
      const end=vector(0,-.68,.88)
      const rope=piece(pan,new T.CylinderGeometry(.016,.016,end.length(),8),cord)
      rope.position.copy(end).multiplyScalar(.5)
      rope.position.x=sign*.72
      rope.quaternion.setFromUnitVectors(vector(0,1,0),end.normalize())
    }
    return pan
  })
  const sack=grainBag()
  sack.position.set(0,-.649,.88)
  pans[0].add(sack)
  actor.sit()
  actor.setMood('calm',0)
  const seat=joint(actor.root,'seatedRobe')
  const base=actor.rig.position.clone()
  return (p:number)=>{
    const drop=T.MathUtils.smoothstep(p,.08,.36)
    const bounce=Math.sin(Math.PI*T.MathUtils.smoothstep(p,.36,.52))
    const angle=-Math.asin((.66*drop-.08*bounce)/1.16)
    beam.rotation.z=angle
    for(const pan of pans) pan.rotation.z=-angle
    const place=pans[1].localToWorld(vector(0,-.68,.88))
    actor.root.worldToLocal(place)
    actor.rig.position.copy(base).add(place)
    seat.position.copy(place)
    actor.restHandsOnKnees()
    for(const side of ['L','R']){
      const foot=joint(seat,'foot_'+side)
      const swing=Math.sin(4*Math.PI*T.MathUtils.smoothstep(p,.5,.98))
      foot.position.y=.14+.04*swing
      foot.position.z=.49+.045*swing
      foot.rotation.x=.21*swing
    }
  }
}

export function carryStone(actor:Actor,index:number,bread=false){
  const existing=actor.rig.getObjectByName('endingStone')
  const rock=existing??new T.Group()
  rock.name='endingStone'
  const type=index%3
  const height=type===1?.09:.16
  if(!existing){
    if(bread){
      for(let i=0;i<2;i++){
        const loaf=piece(rock,new T.CylinderGeometry(.135,.135,.036,32),'#d6a15c')
        loaf.name='flatbread'
        for(const [x,z] of [[-.06,.02],[.04,-.06],[.07,.04],[-.02,-.01],[-.04,.08]]){
          const mark=piece(loaf,new T.SphereGeometry(1,8,6),'#99552e',x,.018,z)
          mark.scale.set(.022,.003,.012)
        }
      }
    }else{
      const shape=type===2?new T.BoxGeometry(.32,.32,.25):new T.DodecahedronGeometry(1)
      const mesh=piece(rock,shape,gray)
      if(type!==2) mesh.scale.set(.19,height,.14)
    }
    actor.rig.add(rock)
  }
  const shoulder=joint(actor.rig,'upperArm_R')
  if(bread){
    for(const [i,side] of ['R','L'].entries()){
      const sign=i?1:-1
      const target=actor.rig.localToWorld(vector(sign*.195,shoulder.position.y-.25,.31))
      reach(actor,side,target,1,vector(sign,-1,0))
      const palm=joint(actor.rig,'hand_'+side)
      palm.userData.holding=true
      palm.quaternion.copy(palm.parent!.getWorldQuaternion(new T.Quaternion()).invert())
      palm.quaternion.multiply(actor.root.quaternion)
      palm.rotateX(-Math.PI/2)
      const loaf=rock.children[i]
      loaf.position.copy(rock.worldToLocal(palm.localToWorld(vector(0,-.06,0))))
      loaf.position.y+=.065
      loaf.rotation.x=.25
    }
    return
  }
  rock.position.set(0,shoulder.position.y-.23,.37)
  for(const side of ['L','R']){
    const sign=side==='L'?1:-1
    const target=rock.localToWorld(vector(sign*.15,-height*.58,0))
    reach(actor,side,target,1,vector(sign,-1,0))
  }
  const left=joint(actor.rig,'hand_L').localToWorld(vector(0,-.064,0))
  const right=joint(actor.rig,'hand_R').localToWorld(vector(0,-.064,0))
  rock.position.copy(actor.rig.worldToLocal(left.lerp(right,.5)))
  rock.position.y+=height*.48
}
