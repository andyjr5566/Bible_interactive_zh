import * as T from 'three'
import {add} from './basinModels'
import {group,oval,wheatField,chaff} from './oxModels'
import {reach,grip} from './props'
import {joint,vector as v} from './models'
import {murmur} from '../sound'
import type {Actor} from './actor'
import type {Gesture,FocusPart,Shot} from './contract'

const smooth=T.MathUtils.smoothstep
const sides=['L','R']
function gaze(ox:Pick<Actor,'rig'|'head'>,point:T.Vector3,blink:number,lean=0){
  const head=ox.head
  head.position.z=.568+lean*.2
  const direction=ox.rig.worldToLocal(point.clone()).sub(head.position)
  const angle=Math.atan2(direction.x,direction.z)
  head.rotation.y=T.MathUtils.clamp(angle,-1.15,1.15)
  head.rotation.x=-.09-lean*.13
  const aim=head.worldToLocal(point.clone())
  for(const side of sides){
    const eye=joint(head,'eye_'+side)
    const pupil=joint(eye,'pupil_'+side)
    const delta=aim.clone().sub(eye.position).normalize()
    pupil.position.set(.077*delta.x,.051*delta.y,.09-.035*delta.x**2)
    pupil.visible=blink<.65
    joint(eye,'lid_'+side).position.y=.109-.14*blink
  }
}

export class OxStage {
  private owner:Actor
  private hand=new T.Group()
  private held=chaff()
  private hoof:T.Object3D
  private item=''
  private picking=false
  private pressing=false
  private walking=false
  private bags?:Actor
  constructor(private ox:Actor,private actors:Map<string,Actor>){
    const look=ox.member.look
    if(look.kind!=='animal')throw Error('ox')
    this.owner=actors.get(look.watch!)!
    this.bags=[...actors.values()].find(a=>a.member.look.kind==='thing'&&a.member.look.model==='wheatSacks')
    this.hoof=joint(ox.rig,'hoofChaff')
    ox.root.add(this.hand)
    this.hand.add(this.held)
    oval(this.hand,'#c99058',0,-.085,0,.125,.088,.12)
    for(let i=0;i<4;i++)oval(this.hand,'#c99058',.04*i-.06,-.035,.074,.026,.077,.032)
    add(this.hand,new T.CylinderGeometry(.09,.135,.65,12),'#d5c19b',0,-.41,0)
    this.hand.visible=false
  }
  truth(truth:string){
    this.walking=truth==='walking'
    if(this.bags)this.bags.root.visible=!this.walking
    if(this.walking)this.hoof.visible=false
    joint(this.ox.head,'muzzle').visible=truth!=='sabbath'
  }
  present(item:string){this.item=item}
  finish(){
    if(this.picking)this.hoof.visible=false
    this.picking=this.pressing=false
    this.ox.stop()
    this.hand.visible=false
  }
  act(actor:Actor,g:Gesture){
    if(actor!==this.ox)return
    this.picking=g==='pickChaff'
    this.pressing=g==='pressGaze'
  }
  anchor(actor:Actor,point:T.Vector3){
    if(actor===this.ox)point.y=2.46
    if(actor===this.bags)point.y=1.55
    if(actor===this.owner)point.y=2.57
  }
  view(selected:Actor|undefined,part:FocusPart,portrait:boolean){
    const visible=new Set<Actor>()
    const target=v(0,1.17,0)
    const direction=v(0,.15,1)
    let span=portrait?7.15:8.65,height=3.12
    if(selected===this.actors.get('judge'))return
    if(!selected){
      for(const a of this.actors.values())if(a.member.spot!=='offstage'&&a.member.id!=='judge')visible.add(a)
    }else{
      visible.add(selected)
      target.copy(selected.point())
      span=1.7
      height=1.45
      if(selected===this.ox){
        target.copy(this.ox.head.localToWorld(v(0,.06,.56)))
        span=2.15
        height=1.79
        direction.set(.32,.08,1)
        if(part==='feet'||this.picking){
          target.copy(this.hoof.getWorldPosition(v()))
          direction.set(-.1,.33,1)
          span=height=.84
        }
      }else if(selected===this.bags){
        target.y=.62
        span=1.94
        height=1.66
        direction.y=.48
      }else if(part==='whole'){
        target.y=1.04
        span=1.65
        height=2.4
      }
      if(this.item){
        target.copy(this.hand.getWorldPosition(v())).add(v(0,.07,0))
        span=1.42
        height=1.32
        direction.set(0,.08,1)
        if(selected===this.owner||this.pressing){
          visible.add(this.owner)
          visible.add(this.ox)
          target.set(.35,1.31,.61)
          span=3.8
          height=2.35
        }else if(selected===this.ox){
          target.x+=.32
          span=2.26
          height=1.85
        }
      }
    }
    return {visible,target,direction,span,height}
  }
  update(time:number,selected?:Actor){
    const {ox,owner,hand}=this
    const p=ox.progress(time)
    const blink=smooth(Math.sin(time*1.11),.94,1)
    const lean=this.pressing?smooth(p,0,.69):0
    gaze(ox,owner.point(),blink,lean)
    joint(ox.head,'jaw').rotation.x=.04
    const glance=smooth(Math.sin(time*.93),.45,.94)*(1-lean)
    owner.head.rotation.y=.67-1.14*glance
    owner.head.rotation.x=.1+.13*glance
    const pet=ox.gesture==='petOx'
    if(pet){
      ox.head.rotation.y*=1-Math.sin(p*Math.PI)
      ox.head.rotation.x+=.33*Math.sin(p*Math.PI)
    }
    const picking=this.picking&&ox.gesture==='pickChaff'
    this.hand.visible=picking||pet||!!this.item&&!!selected&&selected!==this.actors.get('judge')
    if(this.picking){
      this.hoof.visible=picking&&p<.46
      if(!picking)this.picking=false
    }
    if(this.pressing&&ox.gesture!=='pressGaze')this.pressing=false
    if(!hand.visible)return
    const point=selected?.point()??ox.point()
    hand.rotation.z=-.25
    this.held.visible=!pet&&(!picking||p>=.46)
    if(picking){
      point.copy(this.hoof.getWorldPosition(v()))
      point.add(v(.035,.052,.053))
      point.y+=.21*smooth(p,.46,.85)
      point.z+=.43*(1-smooth(p,0,.46))+.16*smooth(p,.72,1)
      hand.rotation.z=.85
    }else if(pet){
      point.copy(ox.head.localToWorld(v(-.32,.22,.58)))
      point.x-=.35*(1-Math.sin(p*Math.PI))
      hand.rotation.z=-.7
    }else if(selected===owner||this.pressing){
      point.set(.59,1.23,1.45)
    }else if(selected===ox){
      point.add(v(.53,-.19,.46))
    }else{
      point.add(v(-.46,-.3,.43))
    }
    hand.position.copy(ox.root.worldToLocal(point))
    hand.rotation.y=-ox.root.rotation.y
  }
}

function tent(parent:T.Object3D,shade:boolean){
  const canvas=group(parent,'canvas',0,0,-1.5)
  for(const side of [-1,1]){
    add(canvas,new T.CylinderGeometry(.045,.055,2.55,9),'#734929',side*2.25,1.25,0)
    const cloth=add(canvas,new T.BoxGeometry(2.6,.06,3.8),'#c99d6c',side*1.14,2.36,0)
    cloth.rotation.z=-side*.44
  }
  if(shade){
    const shadow=add(parent,new T.CircleGeometry(2.6,40),'#815c3b',0,.015,0)
    shadow.rotation.x=-Math.PI/2
    shadow.material.transparent=true
    shadow.material.opacity=.46
  }else{
    add(canvas,new T.BoxGeometry(4.5,1.95,.07),'#a84e3a',0,.98,0)
    for(let i=0;i<4;i++)add(canvas,new T.BoxGeometry(4.5,.085,.09),i%2?'#ddbd84':'#77362e',0,.38+i*.37,0)
    for(const x of [-1.8,1.7]){
      const mat=add(canvas,new T.CylinderGeometry(.23,.23,1.05,20),'#56817c',x,.24,.59)
      mat.rotation.z=Math.PI/2
      oval(canvas,'#b04e31',x,.42,.27,.34,.45,.32)
    }
  }
}

function sled(parent:T.Object3D){
  const board=group(parent,'sled')
  for(let i=0;i<5;i++)add(board,new T.BoxGeometry(.87,.085,.21),i%2?'#9f6333':'#b47a43',0,.13,i*.22-.44)
  for(const side of [-1,1]){
    add(board,new T.BoxGeometry(.12,.11,1.16),'#74452b',side*.32,.06,0)
    const rope=add(board,new T.CylinderGeometry(.016,.016,1.03,7),'#dab476',side*.32,.32,.93)
    rope.rotation.x=-1.18
  }
  return board
}

export function oxScene(shot:Shot,actors:Map<string,Actor>,stand:(id:string,x:number,z?:number,yaw?:number)=>Actor,rope:T.Mesh,tall:boolean){
  const kind=shot.do
  if(!['untieOx','eatWheat','thresh','satisfied','oxLine','oxCoins','leadOx','passCamp','restOx','napOx'].includes(kind)||!('who' in shot)||!shot.who)return
  const animal=[...actors.values()].find(a=>a.member.look.kind==='animal'&&a.member.look.muzzle)!
  const ox=stand(animal.member.id!,-.78,-.65,.55)
  const look=ox.member.look
  if(look.kind!=='animal')return
  const mask=joint(ox.rig,'muzzle')
  const tie=joint(mask,'tie')
  const hoof=joint(ox.rig,'hoofChaff')
  hoof.visible=false
  for(const side of sides){
    joint(ox.rig,'eye_'+side).visible=true
    joint(ox.rig,'closed_'+side).visible=false
  }
  const props=group(ox.root,'endingOx')
  const frame={span:4.45,height:3.1,level:1.13,center:0,tilt:.13,contact:(_p:number)=>{}}
  const ids=[shot.who].flat()
  const people=ids.map((id,i)=>stand(id,1.48+i*1.17,.35,-.45))
  const person=people[0]
  const owner=actors.get(look.watch!)!
  const untie=kind==='untieOx'||kind==='restOx'
  mask.visible=untie||['leadOx','passCamp','oxLine','oxCoins'].includes(kind)
  mask.position.set(0,-.18,.73)
  mask.rotation.set(0,0,0)
  if(untie){
    frame.span=4.5
    person.root.position.set(1.42,0,.68)
    ox.root.position.set(-1.05,0,-.68)
    ox.yaw=.54
    const start=person.root.position.clone()
    const dropped=mask.clone()
    dropped.traverse(part=>{
      if(part instanceof T.Mesh){
        part.geometry=part.geometry.clone()
        part.material=part.material.clone()
      }
    })
    props.add(dropped)
    let called=false
    frame.contact=p=>{
      const pull=smooth(p,.1,.36)*(1-smooth(p,.55,.76))
      const drop=smooth(p,.53,.83)
      ox.head.rotation.set(-.08,.23,0)
      person.root.position.copy(start)
      person.head.rotation.set(.12,-.34,0)
      const knot=tie.getWorldPosition(v())
      const shoulder=joint(person.rig,'upperArm_R').getWorldPosition(v())
      const delta=knot.clone().sub(shoulder)
      person.root.position.add(delta.clone().multiplyScalar(pull*Math.max(0,1-.38/delta.length())))
      reach(person,'R',knot,pull)
      mask.visible=drop===0
      dropped.visible=drop>0
      const startPoint=mask.getWorldPosition(v())
      const floor=v(.08,.29,1.12)
      dropped.position.copy(ox.root.worldToLocal(startPoint.lerp(floor,drop)))
      dropped.quaternion.copy(mask.getWorldQuaternion(new T.Quaternion()))
      dropped.quaternion.premultiply(ox.root.quaternion.clone().invert())
      dropped.rotateX(drop*1.12)
      dropped.rotateZ(drop*.6)
      if(drop>=1&&!called){
        called=true
        if(kind==='untieOx')murmur(0,'哞',true)
      }
    }
  }else if(kind==='eatWheat'){
    frame.span=4.65
    frame.tilt=.29
    ox.root.position.set(-.9,0,-.88)
    ox.yaw=.46
    const pile=wheatField(props,false)
    const floor=oval(pile,'#c08532',0,.08,0,.92,.26,.92)
    frame.contact=p=>{
      const down=smooth(p,0,.32)
      ox.head.rotation.set(.97*down+.08*Math.sin(24*p)*down,.12,0)
      joint(ox.head,'jaw').rotation.x=.15+.1*Math.sin(24*p)
      ox.head.position.y=1.03-.28*down
      ox.head.position.z=.568+.12*down
      pile.position.set(.08,0,1.38)
      floor.scale.y=.26-.05*p
      person.head.rotation.x=.28
      for(const side of sides){
        const hand=person.head.localToWorld(v(side==='L'?.3:-.3,.28,.06))
        reach(person,side,hand,smooth(p,.22,.51))
      }
    }
  }else if(kind==='thresh'){
    frame.span=tall?7.1:7.7
    frame.height=3.9
    frame.tilt=.63
    frame.level=.72
    person.root.position.set(2.93,0,-.96)
    const field=wheatField(props,true)
    const board=sled(props)
    frame.contact=p=>{
      const angle=p*Math.PI*2-.85
      ox.root.position.set(1.24*Math.sin(angle),0,1.24*Math.cos(angle))
      ox.root.rotation.y=ox.yaw=angle+Math.PI/2
      ox.walk=14*p
      ox.head.rotation.y=-.16
      ox.rig.position.y=.05*Math.abs(Math.sin(ox.walk*Math.PI))
      field.position.copy(ox.root.worldToLocal(v()))
      field.rotation.y=-ox.yaw
      board.position.set(.15,0,-1.86)
      board.rotation.y=-.55
    }
  }else if(kind==='satisfied'){
    frame.span=4.4
    ox.root.position.set(-.93,0,-.64)
    ox.yaw=-.32
    frame.contact=p=>{
      ox.head.rotation.set(.1+.06*Math.sin(p*7),-.22,0)
      joint(ox.head,'jaw').rotation.x=.13+.1*Math.sin(p*23)
    }
  }else if(kind==='oxLine'){
    frame.span=tall?8.14:8.4
    frame.height=3.45
    frame.level=1.28
    frame.tilt=.21
    ox.root.position.set(-2.16,0,-.75)
    ox.yaw=.06
    owner.root.position.set(2.64,0,1.16)
    person.root.position.set(-3.03,0,1.04)
    const row:Pick<Actor,'rig'|'head'>[]=[ox]
    for(let i=1;i<3;i++){
      const copy=ox.rig.clone()
      copy.traverse(part=>{
        if(part instanceof T.Mesh){
          part.geometry=part.geometry.clone()
          part.material=part.material.clone()
        }
      })
      props.add(copy)
      copy.position.set(i*1.56,0,0)
      copy.rotation.y=-.06
      const actor={rig:copy,head:joint(copy,'head')}
      row.push(actor)
    }
    frame.contact=p=>{
      row.forEach((cow,i)=>gaze(cow,owner.point(),smooth(Math.sin(p*4+i),.97,1)))
      owner.head.rotation.y=.57
      person.head.rotation.y=.39
    }
  }else if(kind==='oxCoins'){
    frame.tilt=.31
    for(const x of [-.16,.16]){
      const coin=add(props,new T.CylinderGeometry(.12,.13,.045,16),'#d9e6ee',x,.035,.91)
      coin.rotation.z=.08
      oval(props,'#8599a8',x,.059,.91,.085,.006,.081)
    }
    frame.contact=p=>gaze(ox,owner.point(),smooth(Math.sin(p*4),.97,1))
  }else if(kind==='leadOx'||kind==='passCamp'){
    frame.span=7.65
    frame.tilt=.15
    const camp=group(props,'camp')
    tent(camp,false)
    ox.yaw=.73
    if(kind==='passCamp'){
      people.forEach((a,i)=>a.root.position.set(-2.87+i*1.08,0,.58))
      owner.root.visible=true
      owner.rig.visible=true
      owner.stand(1)
    }
    frame.contact=p=>{
      const x=kind==='passCamp'?.85+p*.55:(p-.5)*1.45
      ox.root.position.set(x-.6,0,-.15)
      ox.walk=p*5
      owner.root.position.set(x+1.46,0,.91)
      owner.yaw=.63
      owner.head.rotation.y=-.24
      owner.walk=p*5
      camp.position.copy(ox.root.worldToLocal(v()))
      camp.rotation.y=-ox.yaw
      const nose=tie.getWorldPosition(v())
      reach(owner,'R',nose,1)
      const hand=grip(owner,'R')
      rope.visible=true
      rope.position.lerpVectors(nose,hand,.5)
      rope.scale.y=hand.distanceTo(nose)
      rope.quaternion.setFromUnitVectors(v(0,1),nose.sub(hand).normalize())
    }
  }else{
    frame.span=6.55
    frame.height=3.75
    const shade=group(props,'shade')
    tent(shade,true)
    shade.position.copy(ox.root.worldToLocal(v()))
    shade.rotation.y=-ox.yaw
    owner.root.visible=owner.rig.visible=true
    owner.root.position.set(.92,0,.04)
    ox.yaw=.24
    owner.sit()
    people.forEach((a,i)=>a.root.position.set(-2.13+4.26*i,0,.58))
    for(const side of sides){
      const eye=joint(ox.rig,'eye_'+side)
      const lid=oval(props,'#945f3d',0,0,0,.18,.165,.118)
      const curve=add(lid,new T.TorusGeometry(.68,.062,8,24,Math.PI),'#482a1c',0,-.08,.86)
      curve.rotation.z=Math.PI
      lid.name='nap'+side
      lid.position.copy(ox.root.worldToLocal(eye.getWorldPosition(v())))
    }
    frame.contact=p=>{
      ox.rig.position.y=-.34
      owner.restHandsOnKnees()
      owner.head.rotation.x=.14
      ox.head.position.y=.83
      ox.head.rotation.set(.26+.035*Math.sin(p*6),-.26,0)
      for(const side of sides){
        joint(ox.rig,'front_'+side).rotation.x=-1.42
        joint(ox.rig,'back_'+side).rotation.x=1.42
        const eye=joint(ox.rig,'eye_'+side)
        const lid=joint(props,'nap'+side)
        lid.position.copy(ox.root.worldToLocal(eye.getWorldPosition(v())))
        lid.quaternion.copy(eye.getWorldQuaternion(new T.Quaternion()))
        lid.quaternion.premultiply(ox.root.quaternion.clone().invert())
        eye.visible=false
        joint(eye,'pupil_'+side).visible=false
        joint(eye,'lid_'+side).position.y=-.042
        joint(ox.rig,'closed_'+side).visible=false
      }
    }
  }
  return frame
}
