import * as T from 'three'
import type { Actor } from './actor'
import type { Shot, Gesture } from './contract'
import { reach, grip } from './props'
import {add,basin,brassHandle,rolledTent,tornTent} from './basinModels'
import { clang } from '../sound'

const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const smooth=T.MathUtils.smoothstep

function hold(person:Actor,item:T.Object3D,x=0,y=1.03,z=.56){
  item.position.copy(person.rig.localToWorld(v(x,y,z)))
  for(const side of [-1,1])reach(person,side===1?'L':'R',item.position.clone().add(v(side*.31,.04,-.15)),1)
}
export class BasinStage {
  private keeper:Actor
  private scarf=new T.Group()
  private pot=basin(true)
  private hand=new T.Group()
  private held=brassHandle()
  private hook=brassHandle()
  private guilty=true
  private revealed=false
  private guarding=false
  private item=''
  private origin=v()
  private tapping=false
  constructor(private tent:Actor,private actors:Map<string,Actor>){
    const k=this.keeper=actors.get('keeper')!
    // The baked robe is shared by other characters. Widen only this keeper's copy.
    const body=k.rig.children.find(part=>part instanceof T.Mesh) as T.Mesh
    body.geometry=body.geometry.clone()
    const vertices=body.geometry.attributes.position
    for(let i=0;i<vertices.count;i++){
      const y=vertices.getY(i)
      const fullness=smooth(y,.12,.62)*(1-smooth(y,.68,1.13))
      vertices.setX(i,vertices.getX(i)*(1+.48*fullness))
      vertices.setZ(i,vertices.getZ(i)*(1+.19*fullness))
    }
    body.geometry.computeVertexNormals()
    body.geometry.computeBoundingSphere()
    this.scarf.name='tallTurban'
    k.head.add(this.scarf)
    const cap=add(this.scarf,new T.SphereGeometry(1,32,20),'#677852',0,.61)
    cap.scale.set(.53,.32,.48)
    for(let i=0;i<5;i++){
      const band=add(this.scarf,new T.TorusGeometry(.53-i*i*.009,.045,8,36),i%2?'#b39860':'#84926b',0,.46+i*.084)
      band.rotation.x=Math.PI/2
      band.scale.y=.94
    }
    this.pot.name='basin'
    k.root.add(this.pot)
    this.hand.name='playerHand'
    this.hook.name='hook'
    tent.root.add(this.hook,this.hand)
    this.hook.position.set(.81,1.26,.11)
    this.hook.scale.setScalar(.64)
    this.hand.add(this.held)
    add(this.hand,new T.SphereGeometry(.09),'#b37b50',0,-.12,0)
    add(this.hand,new T.CylinderGeometry(.09,.14,.65),'#d5c39a',0,-.43,0)
    this.hand.visible=this.pot.visible=false
  }
  truth(truth:string,confessed=false){
    this.guilty=truth==='keeper'
    this.revealed=this.guilty&&confessed
    this.tent.rig.userData.fabric.visible=this.guilty
    this.tent.rig.userData.split.visible=!this.guilty
    this.tent.rig.userData.patch.visible=false
  }
  present(item:string){this.item=item}
  finish(){
    this.guarding=false
    this.tapping=false
    this.keeper.stop()
    this.tent.stop()
    this.keeper.rig.position.x=0
    this.keeper.rig.position.z=0
    this.keeper.walk=0
  }
  act(actor:Actor,g:Gesture){
    if(g==='clang'){
      this.tapping=true
      clang()
    }
    if(g==='guardBasin')this.guarding=true
    if(g==='fitTent')this.origin.copy(actor.root.position)
  }
  view(selected:Actor|undefined,_part:string,portrait:boolean){
    const k=this.keeper
    const fit=k.gesture==='fitTent'
    const evidence=selected===this.tent
    const visible=new Set<Actor>()
    const target=v(0,1.28,-.6)
    let span=portrait?6.9:7.7,height=3.15
    if(fit||evidence){
      visible.add(this.tent)
      if(fit)visible.add(k)
      span=fit?4.65:3.1
      target.z=-.65
      if(this.tent.gesture==='pickHandle'){
        target.set(.81,1.26,-.73)
        span=height=1.12
      }
    }else if(selected){
      visible.add(selected)
      target.copy(selected.point())
      if(selected===k){
        target.y=this.revealed?1.37:1.64
        span=2.1
        height=this.revealed?2.38:1.88
        if(this.item)target.x-=.32
      }else if(selected===this.actors.get('judge'))return
      else{span=1.65;height=1.28}
    }else for(const actor of this.actors.values())if(actor.member.spot!=='offstage'&&actor.member.id!=='judge')visible.add(actor)
    return {visible,target,direction:v(0,fit?0:.045,1),span,height}
  }
  update(time:number,selected?:Actor){
    const k=this.keeper
    const g=k.gesture,p=k.progress(time)
    const fit=g==='fitTent'?smooth(p,0,.26)*(1-smooth(p,.74,1)):0
    if(fit){
      k.rig.position.x=-this.origin.x*fit
      k.rig.position.z=-.66*fit
      k.rig.position.y+=.12*fit
      k.root.rotation.y*=1-fit
      k.rig.position.x+=.66*fit*Math.sin(k.root.rotation.y)
      k.head.rotation.set(0,0,0)
      k.walk=fit*4
      k.rig.rotation.z*=1-fit
      for(const side of ['L','R']){
        const arm=k.rig.getObjectByName('upperArm_'+side)!
        arm.rotation.z=T.MathUtils.lerp(arm.rotation.z,(side==='L'?1:-1)*Math.PI/2,fit)
        const elbow=k.rig.getObjectByName('forearm_'+side)!
        elbow.rotation.set(elbow.rotation.x*(1-fit),elbow.rotation.y*(1-fit),elbow.rotation.z*(1-fit))
      }
    }else k.walk=0
    if(this.guilty&&!this.revealed)k.head.rotation.z*=.22
    const reveal=g==='revealBasin'?p:this.revealed?1:0
    const slide=smooth(reveal,0,.43)
    const lower=smooth(reveal,.54,1)
    this.scarf.visible=this.guilty&&slide<1
    this.scarf.position.set(-slide*.6,-slide*1.85,slide*.36)
    this.scarf.rotation.z=slide*1.1+(g==='clang'?.19*Math.sin(p*31)*(1-p):g==='wobble'||g==='nod'?.23*Math.sin(p*6.28):0)
    this.pot.visible=reveal>0
    if(reveal>0){
      const top=k.head.localToWorld(v(0,.46,0))
      const chest=k.rig.localToWorld(v(0,.89,.55))
      this.pot.position.copy(k.root.worldToLocal(top.lerp(chest,lower)))
      this.pot.position.z+=.43*Math.sin(lower*Math.PI)
      this.pot.rotation.x=lower*Math.PI
      if(lower===1){this.revealed=true;this.guarding=false}
    }
    if(this.guarding||reveal>0){
      for(const side of [-1,1]){
        const point=k.head.localToWorld(v(side*.41,.26,.07))
        point.lerp(this.pot.localToWorld(v(side*.34,.02,-.23)),lower)
        reach(k,side===1?'L':'R',point,g==='guardBasin'?smooth(p,0,.5):1)
      }
    }
    const picking=this.tent.gesture==='pickHandle'
    this.hook.visible=(!selected||selected===this.tent||!!fit)&&this.guilty&&!this.actors.get('handle')!.removed
    this.hand.visible=picking||this.tapping&&g==='clang'||!!this.item&&!!selected&&selected!==this.actors.get('judge')
    if(this.hand.visible){
      const q=picking?this.tent.progress(time):0
      const point=picking?this.tent.root.localToWorld(v(.81,1.26,.14)):selected!.point().add(v(-.45,-.29,.44))
      this.hand.position.copy(this.tent.root.worldToLocal(point))
      this.hand.position.y-=picking?.6*(1-smooth(q,0,.4)+smooth(q,.64,1)):0
      this.held.visible=!picking&&g!=='clang'||q>.4
      this.hook.visible=picking&&q<=.4
      this.hand.rotation.z=-.3
      if(g==='clang'){
        this.hand.position.copy(this.tent.root.worldToLocal(k.head.localToWorld(v(-.49,.62,.16))))
        this.hand.position.x-=.35*(1-Math.sin(p*Math.PI))
        this.hand.rotation.z=-1.3
      }
    }
  }
}

export function basinScene(shot:Shot,actors:Map<string,Actor>,stand:(id:string,x:number,z?:number,yaw?:number)=>Actor,rope:T.Mesh){
  const frame={span:4.6,height:2.9,level:1.14,center:0,tilt:.06,contact:(_p:number)=>{}}
  const tent=actors.get('tent')!
  if(tent.member.look.kind!=='thing'||tent.member.look.model!=='tornTent')return
  for(const id of ['keeper','tent']){
    const root=actors.get(id)!.root
    for(const name of ['basin','playerHand','hook','tallTurban']){
      const item=root.getObjectByName(name)
      if(item)item.visible=false
    }
  }
  const k=actors.get('keeper')!
  if(shot.do==='passBasins'||shot.do==='catchThief'){
    const giver=stand(shot.do==='catchThief'?shot.who:shot.who[0],-.76,0,.18)
    const receiver=shot.do==='passBasins'?stand(shot.who[1],.76,0,-.18):undefined
    if(shot.do==='passBasins'&&shot.who[2])stand(shot.who[2],-2.15,-.4)
    const pair=new T.Group()
    pair.name='endingBasin'
    giver.root.add(pair)
    const old=basin(!!receiver&&giver===k)
    pair.add(old)
    if(receiver){
      const fresh=basin(false)
      pair.add(fresh)
      old.position.x=-.385
      fresh.position.x=.385
      if(giver!==k)frame.span=5.6
    }
    pair.scale.setScalar(.72)
    pair.rotation.x=Math.PI
    frame.contact=p=>{
      const q=smooth(p,.18,.85)
      if(receiver){
        giver.root.position.x=-.76+.23*Math.sin(q*Math.PI)
        receiver.root.position.x=.76-.23*Math.sin(q*Math.PI)
      }
      if(!receiver){
        giver.root.position.x=-1.3+q*1.3
        giver.walk=q*4
      }
      const point=giver.rig.localToWorld(v(0,.89,.45))
      if(receiver)point.lerp(receiver.rig.localToWorld(v(0,.89,.45)),q)
      pair.position.copy(giver.root.worldToLocal(point.clone()))
      pair.rotation.y=-giver.yaw
      for(const person of [giver,receiver])if(person){
        const weight=person===giver?1-smooth(q,.54,.83):smooth(q,.1,.46)
        for(const side of [-1,1])reach(person,side===1?'L':'R',point.clone().add(v(side*(receiver?.385:.29),0,-.17)),weight)
      }
    }
  }else if(shot.do==='carryTent'){
    const person=stand(shot.who,0)
    const bundle=rolledTent()
    bundle.name='endingBasin'
    person.root.add(bundle)
    bundle.position.set(0,1.02,.41)
    bundle.rotation.z=.12
    frame.contact=p=>{
      person.root.position.x=.95-1.9*p
      person.walk=p*5
      for(const side of [-1,1]){
        reach(person,side===1?'L':'R',bundle.localToWorld(v(side*.48,-.06,-.14)),1)
      }
    }
  }else if(shot.do==='patchTent'||shot.do==='moreHoles'){
    stand(shot.who,1.83,.25,-.34)
    stand('tent',-.35,-.45)
    tent.rig.scale.setScalar(1)
    const parts=tent.rig.userData
    parts.fabric.visible=shot.do==='moreHoles'
    parts.patch.visible=!parts.fabric.visible
    parts.split.visible=false
    if(shot.do==='moreHoles'){
      frame.span=7.8
      actors.get(shot.who)!.root.position.set(1.52,0,1.1)
      for(const x of [-3,2.8]){
        const other=tornTent()
        other.name='endingBasin'
        other.position.set(x,0,-2.1)
        tent.root.add(other)
      }
    }
  }else if(shot.do==='borrowedGoods'){
    frame.span=5.2
    const people=shot.who.map((id,i)=>stand(id,(i-1)*1.48))
    const goods=people.map((_,i)=>stand('loot'+i,0))
    frame.contact=()=>people.forEach((person,i)=>{
      const item=goods[i]
      item.rig.scale.setScalar(.56)
      hold(person,item.root,0,.83,.57)
    })
  }else if(shot.do==='payDonkey'){
    const giver=stand(shot.who[0],-1.28,0,.24)
    const owner=stand(shot.who[1],1.28,0,-.24)
    stand(shot.who[2],2.48,-.42,-.3)
    const animal=stand('donkey',0,-.6,.13)
    frame.span=6.3
    frame.contact=p=>{
      const q=smooth(p,.1,.9)
      const hand=grip(giver,'L').lerp(grip(owner,'R'),q)
      reach(giver,'L',hand,1-q)
      reach(owner,'R',hand,q)
      const nose=animal.point()
      rope.visible=true
      rope.position.lerpVectors(hand,nose,.5)
      rope.scale.y=hand.distanceTo(nose)
      rope.quaternion.setFromUnitVectors(v(0,1),nose.sub(hand).normalize())
    }
  }else return
  return frame
}
