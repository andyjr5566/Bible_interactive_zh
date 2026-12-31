import * as T from 'three'
import { Actor, clamp, ease } from './actor'
import { joint, vector } from './models'
import { drape } from './props'
import { timeline } from './timing'
import type { Shot, ShotOptions, Probe } from './contract'

const mix=T.MathUtils.lerp
const pi=Math.PI
export function performanceFor(actors:Map<string,Actor>,rope:T.Mesh,shot:Shot,options:ShotOptions,now:()=>number,tall=false){
  const subjects:Actor[]=[]
  const linked:string[][]=[]
  const get=(id:string)=>actors.get(id)!
  function stand(id:string,x:number,z=0,yaw=0){
    const actor=get(id)
    actor.root.visible=actor.rig.visible=true
    actor.root.position.set(x,0,z)
    actor.stand(1)
    actor.yaw=yaw
    subjects.push(actor)
    return actor
  }
  for(const actor of actors.values()){
    actor.settle()
    actor.root.visible=false
    actor.rig.visible=true
    actor.halo.visible=false
    actor.root.position.set(10+Array.from(actors.values()).indexOf(actor)*3,0,-2)
    actor.rig.getObjectByName('endingBag')?.removeFromParent()
    actor.walk=actor.pull=actor.feed=actor.pant=actor.glance=actor.reach=actor.carrying=0
    actor.loads.clear()
    actor.halfOath=false
    const grass=actor.rig.getObjectByName('grass')
    if(grass) grass.visible=shot.do==='feed'
  }
  rope.visible=false
  const moods=(faces:Shot['moods'])=>{
    for(const [id,mood] of Object.entries(faces??{})) get(id).setMood(mood,now())
  }
  moods(shot.moods)
  let span=4.8, height=2.65, level=1.06, center=0, tilt=.12
  let move=(_p:number)=>{}
  let contact=()=>{}
  let transfer:{from:Actor;to:Actor}|undefined
  const lead=(who:Actor,animal:Actor,side='R')=>{
    const hand=joint(who.rig,'hand_'+side).getWorldPosition(vector())
    const nose=animal.point()
    rope.visible=true
    rope.position.lerpVectors(hand,nose,.5)
    rope.scale.y=hand.distanceTo(nose)
    rope.quaternion.setFromUnitVectors(vector(0,1,0),nose.sub(hand).normalize())
  }
  const stride=(p:number,count:number)=>p===1?0:p*count
  if(shot.do==='give'||shot.do==='offer'){
    // 直拿時畫面窄：人站近一點，牲口的臉要露在旁邊
    const [near,start,end,tail,rest,back,step]=tall?[1,-1.1,-.2,-2.05,-1.2,-1.15,.2]:[.68,-1.86,-.62,-2.52,-1.47,-1.62,.65]
    const from=stand(shot.from,start,0,.55)
    const to=stand(shot.to,near,0,-.54)
    const animal=stand(shot.what,tail,back,.14)
    linked.push([shot.from,shot.what],[shot.to,shot.what])
    span=tall?3.6:5.7
    height=3.05
    center=tall?-.06:-.65
    const offer=shot.do==='offer'
    let passed=false
    move=p=>{
      const walk=clamp(p/.65)
      const extend=ease((p-.55)/.35)
      const away=offer?ease((p-.7)/.3):0
      from.root.position.x=mix(start,end,walk)
      animal.root.position.x=mix(tail,rest,walk)
      from.walk=animal.walk=stride(walk,3)
      to.root.position.x=near+away*step
      to.walk=stride(away,1)
      passed=!offer&&p>=1
      from.reach=passed?0:extend
      to.reach=offer?0:extend
      from.arm='L'
      to.arm='R'
      if(offer&&away>0) to.setMood('shock',now())
    }
    contact=()=>lead(passed?to:from,animal,passed?'R':'L')
  }else if(shot.do==='take'){
    const [start,tail,back,path]=tall?[.05,-1.35,-1,.85]:[.25,-2.06,-.6,1.32]
    const who=stand(shot.who,start,0,1.06)
    const animal=stand(shot.what,tail,back,tall?-.75:-pi/2)
    linked.push([shot.who,shot.what])
    span=tall?3.4:5.55
    center=tall?.05:.08
    const drag=animal.member.look.kind==='animal'&&animal.member.look.dead
    move=p=>{
      const walk=clamp(p/.76)
      const steps=walk*3
      const travel=(Math.floor(steps)+ease(steps%1))/3
      who.root.position.x=start+travel*path
      animal.root.position.x=tail+travel*path
      who.walk=stride(walk,3)
      who.yaw=mix(1.06,0,ease((p-.76)/.24))
      who.pull=drag&&walk<1?.65+.25*Math.sin(steps*2*pi):0
      animal.walk=drag?0:who.walk
    }
    contact=()=>lead(who,animal)
  }else if(shot.do==='feed'){
    const turn=tall?.62:1.32
    const who=stand(shot.who,tall?.8:.87,0,-.62)
    const animal=stand(shot.what,-1.85,-.3,turn)
    linked.push([shot.who,shot.what])
    span=tall?3.5:4.95
    center=tall?-.05:0
    level=1.15
    const grass=joint(who.rig,'grass')
    move=p=>{
      const extend=ease(p*3)
      who.reach=extend
      who.arm='R'
      animal.feed=.32*extend
      animal.yaw=turn+.23*extend
      grass.scale.y=1-.8*clamp((p-.55)/.45)
    }
    contact=()=>{
      const hand=joint(who.rig,'hand_R').getWorldPosition(vector())
      const nose=animal.point()
      const reach=who.reach
      animal.root.position.x+=hand.x-nose.x-.22-.36*(1-reach)
      animal.root.position.z+=hand.z-nose.z
      animal.head.position.y+=hand.y-nose.y-.06
    }
  }else if(shot.do==='split'){
    const side=tall?1.08:1.98
    const depth=tall?-.5:0
    stand(shot.who[0],-side,depth,tall?.3:.46)
    stand(shot.who[1],side,depth,tall?-.3:-.46)
    stand(shot.what,0,tall?.85:.24,-pi/2)
    const aaron=stand('aaron',0,-1.65)
    span=tall?3.5:5.5
    height=3.1
    tilt=.3
    move=p=>{
      aaron.root.position.z=-1.65+.32*ease(p*2)
      aaron.walk=stride(clamp(p*2),2)
      aaron.reach=Math.sin(pi*p)
      aaron.arm='R'
      aaron.glance=.45*Math.sin(2*pi*p)
    }
  }else if(shot.do==='pair'||shot.do==='solo'){
    if(shot.do==='pair'){
      stand(shot.who[0],-.68,0,.34)
      stand(shot.who[1],.68,0,-.34)
    }else stand(shot.who,0)
    const action=options.lines.flatMap(line=>[line[2]?.act].flat())
    if(action.includes('drape')&&shot.do==='pair'){
      const [left,right]=subjects
      right.root.position.x=.39
      left.root.position.set(-.38,0,-.82)
      left.yaw=.42
      right.yaw=0
      for(const actor of subjects){
        if(actor.member.look.kind==='person'&&actor.member.look.pose==='huddle') actor.sit()
      }
      height=2.5
      level=.96
    }
    span=action.includes('drape')?2.95:shot.do==='pair'?2.66:1.45
    if(!action.includes('drape')){
      level=1.44
      height=1.5
    }
    tilt=.025
  }else if(shot.do==='walk'){
    const [gap,depth,start,path]=tall?[.95,.62,-.7,1.3]:[1.32,.48,-.86,2.35]
    const group=shot.who.map((id,i)=>stand(id,(i-(shot.who.length-1)/2)*gap+start,-i*depth,.93))
    span=group.length===1?(tall?2.7:3.6):tall?3.5:5.6
    center=tall?.2:.25
    if(shot.carry){
      const item=get(shot.carry)
      for(const [i,bag] of [...item.bags.values()].entries()){
        const actor=group[i]
        const side=i?'L':'R'
        actor.loads.add(side)
        actor.carrying=1
        const clone=bag.clone()
        actor.rig.add(clone)
        clone.position.copy(joint(actor.rig,'upperArm_'+side).position)
        clone.position.add(vector(i?.14:-.14,.06,-.12))
        clone.rotation.z=i?-.33:.33
        clone.name='endingBag'
      }
    }
    move=p=>group.forEach((actor,i)=>{
      actor.root.position.x=(i-(group.length-1)/2)*gap+start+p*path
      actor.walk=stride(p,tall?4:6)
      actor.yaw=.85+.07*p
    })
  }else if(shot.do==='wide'){
    const people=[...actors.values()].filter(a=>a.member.look.kind==='person'&&a.member.spot!=='offstage'&&a.member.id!=='judge')
    const offstage=options.lines.filter(l=>l[2]?.offstage).map(l=>l[0])
    const front=people.filter(a=>!offstage.includes(a.member.name)&&(!offstage.length||options.lines.some(l=>l[0]===a.member.name)))
    front.forEach((actor,i)=>stand(actor.member.id,(i-(front.length-1)/2)*(tall?.84:1.36),tall&&i%2?-1:0,.14*(1-i)))
    span=tall?Math.max(2.4,front.length*.84+.5):6.7
    height=3.1
    tilt=.24
  }
  for(const actor of subjects){
    if(actor.member.look.kind==='animal'&&actor.member.look.dead){
      actor.root.rotation.y=actor.yaw
      actor.root.position.y-=new T.Box3().setFromObject(actor.rig,true).min.y
    }
  }
  const speaker=(name:string)=>subjects.find(a=>a.member.name===name)
  const play=timeline(shot,options,{
    move,
    speak([name,,cue]){
      const actor=speaker(name)
      if(!actor||cue?.offstage) return
      const mood=[cue?.mood].flat()[0]
      if(mood) actor.setMood(mood,now())
      const gesture=[cue?.act].flat()[0]
      actor.halfOath=gesture==='oath'&&options.lines.some(l=>l[0]!==name&&l[2]?.act==='shake')
      if(gesture==='drape'){
        const to=subjects.find(a=>a!==actor&&a.member.look.kind==='person')
        if(to) transfer={from:actor,to}
      }
      void actor.act(gesture??'nod',now())
      void actor.act('talk',now())
    },
    finish([name]){speaker(name)?.endTalk()},
    turns(){moods(shot.turns)}
  })
  play.advance(0)
  return {...play,get status(){return play.status},subjects,linked,contact(){
    contact()
    if(transfer){
      const progress=transfer.from.gesture==='drape'?transfer.from.progress(now()):1
      drape(transfer.from,transfer.to,progress)
      if(progress===1) transfer=undefined
    }
  },frame:{span,height,level,center,tilt}}
}

export function measure(actors:Map<string,Actor>,camera:T.PerspectiveCamera,width:number,height:number):Probe['bodies']{
  const visible=[...actors.values()].filter(a=>a.root.visible&&a.rig.visible&&a.member.look.kind!=='thing')
  const shapes=visible.map(actor=>{
    const {look,id}=actor.member
    const person=look.kind==='person'
    const radius=person?look.body==='child'?.38:.59:look.kind==='animal'&&look.model==='donkey'?.85:1.15
    const face=person?actor.head.localToWorld(vector(0,.12,.24)):actor.point()
    const projected=face.clone().project(camera)
    const direction=vector(0,0,1).applyQuaternion(actor.head.getWorldQuaternion(new T.Quaternion()))
    const sight=camera.position.clone().sub(face)
    const angle=direction.angleTo(sight)*180/pi
    const ray=new T.Ray(camera.position,sight.clone().normalize())
    const blocked=visible.some(other=>{
      if(actor===other) return false
      const center=other.hit.getWorldPosition(vector())
      const distance=ray.closestPointToPoint(center,vector()).distanceTo(camera.position)
      if(distance>=sight.length()) return false
      const local=other.hit.worldToLocal(ray.closestPointToPoint(center,vector()))
      return local.length()<1
    })
    return {id,feet:actor.root.position.toArray(),radius,angle,blocked,
      head:[(projected.x+1)*width/2,(1-projected.y)*height/2],
      visible:Math.abs(projected.x)<1&&Math.abs(projected.y)<1&&Math.abs(projected.z)<1}
  })
  return shapes
}
