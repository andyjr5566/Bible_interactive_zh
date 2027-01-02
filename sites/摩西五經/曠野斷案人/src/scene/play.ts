import * as T from 'three'
import { lidHeight, tabletop } from './handmade'
import type {Wedding} from './wedding'
import {oxScene} from './oxStage'
import {basinScene} from './basin'
import {potteryScene} from './pottery'
import {moundScene} from './mound'
import {coatScene,clearCoats,exchange} from './garment'
import { Actor, clamp, ease } from './actor'
import { joint, vector } from './models'
import { drape, reach } from './props'
import { grainBag } from './grainBag'
import { carryStone, sitScale, stoneRadius, weightStone, panTop } from './weights'
import { pour } from './pour'
import { timeline } from './timing'
import type { Shot, ShotOptions, Probe } from './contract'

const mix=T.MathUtils.lerp
const pi=Math.PI
export function performanceFor(actors:Map<string,Actor>,rope:T.Mesh,shot:Shot,options:ShotOptions,now:()=>number,tall=false,wedding?:Wedding|import('./wolf').Wolf){
  const subjects:Actor[]=[]
  const covered=shot.do==='sit'?[...actors.values()].find(actor=>
    actor.root.visible&&actor.member.look.kind==='thing'&&actor.member.look.model==='well'&&
    actor.rig.getObjectByName('cover')?.visible):undefined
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
    clearCoats(actor)
    actor.clearEndingProps()
    actor.rig.getObjectByName('endingBag')?.removeFromParent()
    actor.rig.getObjectByName('endingBread')?.removeFromParent()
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
  let aisle=0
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
  const item='what' in shot?get(shot.what).member.look:undefined
  const basin=actors.has('tent')?basinScene(shot,actors,stand,rope):undefined
  const ox=oxScene(shot,actors,stand,rope,tall)
  const weddingFrame=wedding?.ending(shot,stand)
  if(weddingFrame){
    ;({span,height,level,center,tilt}=weddingFrame)
    if(shot.do==='carryChild') linked.push(['groom','child'])
    let progress=0
    move=p=>{progress=p}
    contact=()=>weddingFrame.contact(progress)
  }else if(ox){
    ;({span,height,level,center,tilt}=ox)
    let progress=0
    move=p=>{progress=p}
    contact=()=>ox.contact(progress)
  }else if(basin){
    ;({span,height,level,center,tilt}=basin)
    let progress=0
    move=p=>{progress=p}
    contact=()=>basin.contact(progress)
  }else if(shot.do==='carryPot'||shot.do==='serveSoup'||shot.do==='waitSoup'||shot.do==='inspectBreak'||shot.do==='cloudClaims'||shot.do==='rehearse'||shot.do==='checkMarks'){
    const frame=potteryScene(shot,stand,tall)
    span=frame.span
    height=frame.height
    level=frame.level
    tilt=frame.tilt
    center=frame.center
    let progress=0
    move=p=>{progress=p}
    contact=()=>frame.contact(progress)
  }else if(shot.do==='liftTogether'||shot.do==='liftAlone'||shot.do==='wipeFaces'||shot.do==='detour'||shot.do==='doorPile'||shot.do==='relay'||shot.do==='handReins'){
    const scene=moundScene(shot,actors,stand)
    center=scene.center
    span=scene.span
    height=scene.height
    level=scene.level
    tilt=scene.tilt
    let progress=0
    move=p=>{progress=p}
    contact=()=>scene.contact(progress)
  }else if(shot.do==='passCoat'||shot.do==='pickPen'||shot.do==='offerBread'){
    const from=stand(shot.from,-.56,0,.69)
    const to=stand(shot.to,.56,0,-.69)
    const animate=exchange(shot.do,from,to)
    let progress=0
    move=p=>{progress=p}
    contact=()=>animate(progress)
    span=2.45
    height=shot.do==='pickPen'?2.95:2.42
    level=shot.do==='pickPen'?1.18:1.03
  }else if(shot.do==='release'||shot.do==='trail'||shot.do==='chase'||shot.do==='halfCoat'||shot.do==='laundry'){
    const scene=coatScene(shot,actors,stand,tall)
    span=scene.span
    height=shot.do==='release'?2.65:shot.do==='laundry'?3.18:2.55
    if(shot.do==='trail'||shot.do==='chase') center=shot.do==='trail'?-.46:-.25
    if(shot.do==='release') center=.18
    level=height/2-.19
    let progress=0
    move=p=>{progress=p}
    contact=()=>scene.contact(progress)
  }else if(shot.do==='sitScale'){
    const seated=stand(shot.who,0)
    const animate=sitScale(seated)
    let progress=0
    move=p=>{progress=p}
    contact=()=>animate(progress)
    span=4.25
    height=2.85
    level=1.12
    tilt=.14
  }else if(shot.do==='weighBeans'){
    stand(shot.who[0],-1.12,-.34,.32)
    stand(shot.who[1],1.12,-.34,-.32)
    const scale=stand(shot.what,0,.36)
    const beam=joint(scale.rig,'beam')
    scale.showExtra('tiltRight',true,now()-2)
    const beans=grainBag(true,true)
    beans.name='endingBeans'
    beans.scale.setScalar(.64)
    beans.position.y=panTop
    const stone=weightStone('large')
    stone.name='endingWeight'
    stone.position.y=panTop
    joint(beam,'left').add(beans)
    joint(beam,'right').add(stone)
    span=3.32
    height=2.6
    tilt=.13
  }else if(shot.do==='pour'){
    const worker=stand(shot.who,shot.watch?.length?-.45:0,0,-.16)
    const gap=shot.fabric?1.16:.88
    const watchers=(shot.watch??[]).map((id,i)=>{
      const witness=shot.fabric&&shot.cups===5&&id==='witness'
      return stand(id,.62+i*gap,witness?-.76:-.58,witness?-.22:-.52)
    })
    span=watchers.length?1.95+gap*watchers.length:1.68
    center=watchers.length?(watchers.length-1)*gap/2:0
    height=2.35
    level=.98
    tilt=.16
    const animate=pour(worker,shot,watchers)
    let progress=0
    move=p=>{progress=p}
    contact=()=>animate(progress)
  }else if(shot.do==='give'&&item?.kind==='thing'&&(item.model==='purse'||item.model==='weightStone')){
    const start=tall?-1.05:-1.58
    const from=stand(shot.from,start,0,.65)
    const to=stand(shot.to,.57,0,-.65)
    const object=stand(shot.what,0)
    span=tall?3.65:4.8
    height=2.5
    linked.push([shot.from,shot.what],[shot.to,shot.what])
    let passed=0
    move=p=>{
      const walk=clamp(p/.64)
      passed=ease((p-.72)/.19)
      from.root.position.x=mix(start,-.57,walk)
      from.walk=stride(walk,3)
      from.arm='L'
      to.arm='R'
      from.reach=ease(p/.45)*(1-passed)
      to.reach=ease((p-.49)/.3)
    }
    contact=()=>{
      const left=joint(from.rig,'hand_L').getWorldPosition(vector())
      const right=joint(to.rig,'hand_R').getWorldPosition(vector())
      const meeting=left.clone().lerp(right,.5)
      const hold=ease((passed-.5)*2)
      if(passed>0&&passed<1){
        reach(from,'L',meeting,Math.sin(passed*pi))
        reach(to,'R',meeting,Math.sin(passed*pi))
      }
      object.root.position.lerpVectors(left,meeting,Math.min(1,passed*2)).lerp(right,hold)
      if(item.model==='weightStone'){
        object.root.position.y-=stoneRadius(item.size)
        object.root.position.z+=.06
      }else object.root.position.y-=.18
    }
  }else if(shot.do==='roll'){
    const start=tall?-1.15:-1.65
    const end=tall?.83:1.34
    const who=stand(shot.who,start-.69,0,.94)
    const table=stand(shot.what,start)
    const well=stand(shot.to,end)
    const board=joint(table.rig,'roundBoard')
    const stones=table.rig.children.filter(part=>part!==board&&part.name!=='bread')
    table.showExtra('bread',false)
    well.showExtra('cover',false)
    well.showExtra('legs',false) // 蓋井以前，牛已經拉上來了
    span=tall?5.2:6.7
    height=2.95
    center=-.25
    tilt=.34
    move=p=>{
      const lift=ease(p/.24)
      const travel=ease((p-.24)/.52)
      const lay=ease((p-.76)/.24)
      const x=mix(start,end,travel)
      board.position.x=x-start
      board.position.y=mix(mix(tabletop,.98,lift),lidHeight,lay)
      board.rotation.order='ZXY'
      board.rotation.x=(lift-lay)*pi/2
      const spin=-(x-start)/.9
      board.rotation.z=spin*(1-lay)
      board.rotation.y=-spin*lay
      who.root.position.x=x-.69-.37*lay
      who.walk=stride(travel,4)
      who.arm='L'
      who.reach=lift*(1-lay)
      for(const stone of stones) stone.visible=lift<1
      table.root.visible=p<1
      well.showExtra('cover',p>=1)
      joint(well.rig,'mud').visible=joint(table.rig,'mud').visible
      joint(well.rig,'roundBoard').rotation.y=board.rotation.y
    }
    contact=()=>{
      const edge=board.getWorldPosition(vector())
      edge.x-=.78
      edge.y+=.27
      reach(who,'L',edge,who.reach)
    }
  }else if(shot.do==='sit'){
    const gap=tall?.66:.84
    const people=shot.who.map((id,i)=>stand(id,i?gap:-gap,tall&&i?-.32:0,i?-.19:.19))
    span=tall?3.25:4.25
    height=2.55
    level=.88
    tilt=.21
    if(covered){
      stand(covered.member.id,0,.68)
      people.forEach(actor=>actor.root.position.z=-1.03)
      const bread=[...actors.values()].find(actor=>actor.member.look.kind==='thing'&&actor.member.look.model==='table')?.rig.getObjectByName('bread')
      if(bread){
        const plate=bread.clone()
        plate.name='endingBread'
        plate.visible=true
        plate.position.y=lidHeight-tabletop
        covered.rig.add(plate)
      }
      tilt=.43
      span=tall?3.85:4.65
      height=4.3
      level=.78
    }
    move=p=>{
      for(const actor of people) actor.sit(ease(p/.28))
    }
  }else if(shot.do==='give'||shot.do==='offer'){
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
    if(!drag){
      span=tall?4.6:6.4
      height=5.8
      tilt=.46
    }
    move=p=>{
      if(!drag){
        aisle=ease(p/.35)
        const travel=ease((p-.16)/.84)
        who.root.position.set(.27,0,-.58-3.55*travel)
        animal.root.position.set(-.19,0,1.12-3.55*travel)
        who.yaw=animal.yaw=pi-.12
        who.walk=animal.walk=stride(travel,5)
        who.arm='R'
        who.reach=.38
        return
      }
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
    }else if(shot.do==='solo') stand(shot.who,0)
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
      actor.yaw=.8+.06*p
    })
  }else if(shot.do==='wide'){
    const people=[...actors.values()].filter(a=>a.member.look.kind==='person'&&(a.member.spot!=='offstage'||shot.who?.includes(a.member.id))&&a.member.id!=='judge')
    const offstage=options.lines.filter(l=>l[2]?.offstage).map(l=>l[0])
    const lying=(shot.show??[]).filter(id=>{const {look}=get(id).member;return look.kind==='person'&&look.pose==='lie'})
    // 前面躺著一排人的時候，只有要說話的人站在後面，不然看不出誰躺著
    const front=people.filter(a=>shot.who?shot.who.includes(a.member.id):lying.length?options.lines.some(l=>l[0]===a.member.name||(l[2] as {on?:string}|undefined)?.on===a.member.id):!offstage.includes(a.member.name)&&(!offstage.length||options.lines.some(l=>l[0]===a.member.name)))
    if(shot.stones&&shot.who){
      const order=shot.who
      front.sort((a,b)=>order.indexOf(a.member.id)-order.indexOf(b.member.id))
    }
    const gap=tall?1.04:1.5
    // 站著的人放在兩張草蓆中間的後面，頭才不會和躺著的人疊在一起
    if(lying.length) front.forEach((actor,i)=>stand(actor.member.id,(i-(front.length-1)/2+(front.length%2===lying.length%2?.5:0))*gap,-1.1))
    else front.forEach((actor,i)=>stand(actor.member.id,(i-(front.length-1)/2)*(tall?.84:1.36),tall&&i%2?-1:0,.14*(1-i)))
    if(shot.leave){
      const leaving=get(shot.leave)
      const others=front.filter(actor=>actor!==leaving)
      others.forEach((actor,i)=>{
        actor.root.position.set((i-2)*(tall?1.13:1.48),0,-1.4)
        actor.yaw=0
      })
      if(shot.leave) move=p=>{
        leaving.root.position.set(0,0,.4+1.6*p)
        leaving.yaw=0
        leaving.walk=stride(p,3)
        leaving.head.rotation.x=.32
      }
      span=tall?6.6:9.2
      height=5
      tilt=.38
    }else span=tall?Math.max(2.4,front.length*.84+.5,lying.length*gap+.2):6.7
    if(!shot.leave){height=3.1;tilt=.24}
    if(shot.stones){
      const spacing=tall?.99:1.16
      front.forEach((actor,i)=>{
        actor.root.position.set((i-(front.length-1)/2)*spacing,0,i%2?-.35:0)
        actor.yaw=0
      })
      span=front.length*spacing+.42
      height=2.55
      if(shot.bread){
        const baker=get(shot.bread)
        baker.prop('pen').visible=false
        for(const name of ['board','reed']){
          const prop=baker.rig.getObjectByName(name)
          if(prop) prop.visible=false
        }
      }
      contact=()=>front.forEach((actor,i)=>carryStone(actor,i,actor.member.id===shot.bread))
    }
    const row=(i:number)=>(i-(lying.length-1)/2)*gap
    lying.forEach((id,i)=>stand(id,row(i),.9).sit())
    const mats=(shot.show??[]).filter(id=>lying.length&&get(id).member.look.kind==='thing'&&(get(id).member.look as {model:string}).model==='mat')
    mats.forEach((id,i)=>stand(id,row(i),.9))
    if(lying.length) tilt=.5
    for(const id of (shot.show??[]).filter(id=>!lying.includes(id)&&!mats.includes(id))){ // 全景裡要看見的東西，放在最前面
      stand(id,0,front.length?1.5:.3).showExtra('legs',false)
      tilt=.34
    }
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
  return {...play,stones:shot.do==='wide'&&shot.stones,get status(){return play.status},get aisle(){return aisle},subjects,linked,contact(){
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
