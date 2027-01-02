import * as T from 'three'
import type {Actor} from './actor'
import type {Gesture, PersonLook} from './contract'
import {joint, vector} from './models'
import {grip, reach} from './props'

const clay='#d99b47', edge='#f8c875', dark='#753c22'
const tau=2*Math.PI
const smooth=(t:number)=>T.MathUtils.smoothstep(t,0,1)
function mesh(parent:T.Object3D,shape:T.BufferGeometry,color:string,x=0,y=0,z=0){
  const part=new T.Mesh(shape,new T.MeshLambertMaterial({color,side:T.DoubleSide}))
  part.position.set(x,y,z)
  part.castShadow=true
  parent.add(part)
  return part
}
function band(parent:T.Object3D,r:number,y:number,color:string,width=.015){
  mesh(parent,new T.TorusGeometry(r,width,6,48),color,0,y).rotation.x=Math.PI/2
}
function line(parent:T.Object3D,points:T.Vector3[],color:string,r=.008){
  return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(points),points.length*3,r,6,false),color)
}
function polar(angle:number,r:number,y:number){
  return vector(Math.sin(angle)*r,y,Math.cos(angle)*r)
}
function surface(parent:T.Object3D,rows:T.Vector3[][],color:string){
  const points=rows.flat()
  const columns=rows[0].length
  const indices:number[]=[]
  for(let i=columns;i<points.length;i++){
    if(i%columns) indices.push(i-columns-1,i-columns,i,i-columns-1,i,i-1)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(points.flatMap(p=>p.toArray()),3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  mesh(parent,geometry,color)
}

// The socket and the shard share the same perimeter, including the chipped edge.
const rim=Array.from({length:49},(_,i)=>polar(i*tau/48,.278+.025*Math.sin(i*1.7)+.018*Math.cos(i*.73),.666))
const socket=[.28,.428,.479,.492,.471,.399,.275].map((r,i)=>polar((i-3)*tau/48,r,.666))
for(const [i,r] of [[46,.25],[47,.222],[0,.213],[1,.233],[2,.255]]) rim[i]=polar(i*tau/48,r,.666)
rim[48]=rim[0]
socket[0]=rim[45]
socket[6]=rim[3]
const center=vector(0,.666,.367)
const outline=[...socket,...[2,1,0,47,46].map(i=>rim[i])].map(p=>p.clone().sub(center))
function fragment(parent:T.Group,color:string,depth:number){
  const shape=new T.Shape(outline.map(p=>new T.Vector2(p.x,-p.z)))
  const geometry=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false})
  geometry.rotateX(-Math.PI/2)
  geometry.translate(0,-depth,0)
  return mesh(parent,geometry,color)
}
function shard(){
  const piece=new T.Group()
  fragment(piece,'#c67b34',.044)
  surface(piece,[outline,outline.map(p=>p.clone().setY(-.044))].map(row=>[...row,row[0]]),edge)
  return piece
}
function vessel(parent:T.Group,broken:boolean,impact:boolean){
  const profile=[[.61,0],[.65,.05],[.62,.1],[.65,.27],[.63,.42],[.57,.55],[.49,.63],[.45,.666]]
  const rows=profile.map(([r,h])=>rim.map((_,i)=>polar(i*tau/48,r,h)))
  for(let i=1;i<rows.length;i++){
    if(impact&&i>=2&&i<=5){
      for(const [start,end] of [[0,28],[36,48]]) surface(parent,[rows[i-1],rows[i]].map(row=>row.slice(start,end+1)),clay)
    }else surface(parent,[rows[i-1],rows[i]],i===1?edge:clay)
  }
  if(!broken){
    parent.rotation.x=Math.PI
    parent.position.y=.666
  }
  const base=rows[7]
  if(impact){
    const boundary=[...rows[1].slice(28,37),...rows.slice(2,6).map(r=>r[36]),...rows[5].slice(28,36).reverse(),...rows.slice(1,5).reverse().map(r=>r[28])]
    const hole=boundary.map((point,i)=>{
      const angle=Math.atan2(point.x,point.z)
      const dx=angle+tau-32*tau/48
      const dy=(point.y-.3)/.46
      const radius=(.43+.09*Math.sin(2.7*i)+.055*Math.cos(i*1.3))/Math.hypot(dx,dy)
      const y=.3+dy*radius*.46
      return polar(32*tau/48+dx*radius,.644-.24*Math.max(0,y-.35),y)
    })
    surface(parent,[boundary,hole],clay)
    const inner=hole.map(p=>p.clone().multiply(vector(.91,1,.91)))
    surface(parent,[hole,inner],edge)
    surface(parent,[inner,hole.map(p=>p.clone().multiply(vector(.65,1,.65)))],dark)
    for(const i of [1,7,11,15,19,22]){
      const start=hole[i],end=boundary[i]
      const a=Math.atan2(end.x,end.z)
      const mid=start.clone().lerp(end,.55)
      mid.add(polar(a+.055,.019,0))
      line(parent,[start,mid,end],dark,.009)
    }
    for(const [x,z,angle,size] of [[-.25,.81,.35,.61],[.19,.9,-.42,.46],[.48,.74,1.2,.35]]){
      const chip=shard()
      chip.position.copy(polar(32*tau/48, z,.035))
      chip.position.add(polar(32*tau/48+Math.PI/2,x,0))
      chip.rotation.set(.13,angle,.06)
      chip.scale.setScalar(size)
      parent.add(chip)
    }
    mesh(parent,new T.CylinderGeometry(.42,.42,.56,32),'#39221a',0,.29)
  }
  if(!impact){
    band(parent,.642, .1,dark)
    band(parent,.65, .05,edge,.028)
    band(parent,.61, .456,edge,.012)
  }
  if(!broken){
    mesh(parent,new T.CylinderGeometry(.615,.615,.02,48),dark,0,.04)
    return
  }
  if(impact){
    mesh(parent,new T.CylinderGeometry(.451,.451,.035,48),clay,0,.65)
    return
  }
  const cut=[...socket.slice(3),...rim.slice(4,45),...socket.slice(0,4)]
  // Extend the bottom out to the shoulder, with a slightly raised foot ring.
  const outer=cut.map(p=>polar(Math.atan2(p.x,p.z),.52,.666))
  surface(parent,[base,outer],clay)
  surface(parent,[outer,cut],clay)
  band(parent,.516,.666,edge,.011)
  surface(parent,[cut,cut.map(p=>p.clone().setY(.615))],edge)
  surface(parent,[cut.map(p=>p.clone().setY(.615)),cut.map(p=>p.clone().multiply(vector(.81,.52,.81)))],dark)
  mesh(parent,new T.CylinderGeometry(.49,.49,.02,48),'#331d19',0,.33)
  for(const i of [0,9,17,26,39]){
    const angle=Math.atan2(cut[i].x,cut[i].z)
    line(parent,[cut[i].clone().setY(.67),polar(angle+(i===0?0:.08),.47,.67),polar(angle+.04,.535,.662),polar(angle+.11,.56,.627)],dark,.006)
  }
}
function veil(){
  const cloth=new T.Group()
  const rows=[.01,.35,.64,.71,.76].map((y,k)=>Array.from({length:49},(_,i)=>{
    const a=tau*i/48
    return polar(a,[.78,.73,.72,.63,0][k]+(k<4?.04*Math.cos(a*12):0),y+.018*Math.sin(a*12)*(k<4?1:0))
  }))
  surface(cloth,rows,'#994148')
  surface(cloth,rows.slice(0,2).map(row=>row.map(p=>p.clone().multiply(vector(1.006,1,1.006))).map(p=>p.setY(p.y*.12+.046))),edge)
  cloth.visible=false
  return cloth
}
export function pottery(broken:boolean){
  const root=new T.Group()
  const normal=new T.Group()
  root.add(normal)
  vessel(normal,broken,false)
  if(broken){
    const impact=new T.Group(),cloth=veil()
    vessel(impact,true,true)
    impact.rotation.y=-32*tau/48
    impact.visible=false
    root.add(impact,cloth)
    root.userData={normal,impact,cloth}
  }
  return root
}
function spoon(){
  const root=new T.Group()
  mesh(root,new T.CylinderGeometry(.023,.032,.45,10),'#ac6028',0,-.08)
  band(root,.03,.075,edge,.007)
  const bowl=mesh(root,new T.SphereGeometry(1,24,12,0,tau,0,Math.PI/2),'#e7ad59',0,-.39)
  bowl.scale.set(.132,.068,.165)
  bowl.rotation.x=-Math.PI/2
  const lip=mesh(root,new T.TorusGeometry(1,.075,6,32),dark,0,-.39)
  lip.scale.set(.128,.16,.11)
  return root
}
function jar(){
  const root=new T.Group()
  const profile=[[.12,-.68],[.21,-.59],[.25,-.42],[.24,-.31],[.17,-.22],[.16,-.18],[.19,-.159]]
  mesh(root,new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),32),'#b95c32')
  band(root,.192,-.16,edge,.017)
  band(root,.245,-.39,edge)
  mesh(root,new T.CylinderGeometry(.18,.18,.012,32),'#49b7d2',0,-.171)
  for(const s of [-1,1]){
    line(root,[vector(s*.2,-.26,0),vector(s*.238,-.1,0),vector(s*.12,0,0),vector(0,0,0)],dark,.022)
  }
  return root
}
export function potteryExtras(root:T.Group,look:PersonLook){
  const extras=look.extras
  if(extras?.includes('spoon')){
    const tool=spoon()
    tool.name='spoon'
    tool.position.set(0,.76,look.body==='round'?.396:.25)
    root.add(tool)
  }
  if(extras?.includes('waterJars')){
    for(const side of ['R','L']){
      const water=jar()
      water.name='jar'+side
      root.add(water)
    }
  }
  if(extras?.includes('clayMark')){
    const mark=new T.Group()
    mark.name='clayMark'
    mark.position.set(.12,.61,-.32)
    mark.rotation.x=-Math.PI/2
    root.add(mark)
    const piece=shard()
    piece.name='shard'
    mark.add(piece)
    const dust=fragment(mark,'#dbaa58',.003)
    dust.position.y=.012
    dust.material.transparent=true
    dust.material.opacity=.4
    dust.castShadow=false
    piece.position.y=.034
  }
}
export function potteryPose(actor:Actor,g:Gesture,p:number,t:number){
  const look=actor.member.look
  if(look.kind!=='person') return
  const pulse=smooth(p*4)*smooth((1-p)*4)
  const local=(x:number,y:number,z:number)=>actor.rig.localToWorld(vector(x,y,z))
  if(look.extras?.includes('waterJars')){
    for(const side of ['L','R']){
      const s=side==='L'?1:-1
      reach(actor,side,local(s*.455,.93,.13),1)
      const jar=joint(actor.rig,'jar'+side)
      jar.position.copy(actor.rig.worldToLocal(grip(actor,side)))
      jar.quaternion.copy(actor.rig.getWorldQuaternion(new T.Quaternion()).invert())
    }
  }
  if(g==='halfStep'||g==='guardSpoon'){
    actor.rig.position.z-=.25*pulse
    actor.walk=pulse*1.5
    if(!pulse) actor.walk=0
  }
  if(g==='guardBack'){
    actor.rig.rotation.x=.17*pulse
    actor.head.rotation.x+=.22*pulse
    actor.root.rotation.y+=1.15*pulse
    for(const side of ['L','R']){
      const s=side==='L'?1:-1
      reach(actor,side,local(s*.21,.72,-.29),pulse,vector(s,-1,0))
    }
  }
  if(!look.group) return
  const tool=joint(actor.rig,'spoon')
  if(!tool) return
  const depth=look.body==='round'?.396:.25
  tool.position.set(0,.76,depth)
  tool.rotation.set(0,0,0)
  if(g==='oath'){
    const raise=smooth(p*4)*smooth((1-p)*4)
    const side=actor.root.position.x>0?'L':'R'
    const s=side==='R'?-1:1
    for(const arm of ['L','R']){
      joint(actor.rig,'upperArm_'+arm).rotation.set(0,0,arm==='L'?.28:-.28)
      joint(actor.rig,'forearm_'+arm).rotation.set(0,0,0)
    }
    reach(actor,side,local(s*.415,1.54,.075),raise,vector(s,0,1))
    actor.head.rotation.set(0,0,0)
  }
  if(g==='cough'){
    const cough=Math.sin(Math.PI*smooth((p-.27)/.44))
    actor.head.rotation.x=.3*cough
    actor.rig.rotation.x=.16*cough
    joint(actor.head,'mouth_open').scale.y=.5+1.4*cough
  }
  if(g==='bowTogether'){
    actor.rig.rotation.x=.69*pulse
    actor.head.rotation.x=.46*pulse
  }
  if(g==='tremble'){
    actor.rig.rotation.z=.035*Math.sin(27*t)*pulse
    actor.rig.position.y+=.016*Math.sin(t*34)*pulse
  }
  if(g==='guardSpoon'||g==='hideSpoon'){
    const tuck=g==='hideSpoon'?pulse:0
    tool.position.x=.21*tuck
    tool.position.z-=.17*tuck
    tool.rotation.y=1.14*tuck
    const target=tool.localToWorld(vector(0,-.08,.05))
    reach(actor,'L',target,pulse)
    if(g==='guardSpoon') reach(actor,'R',tool.localToWorld(vector(-.07,-.12,.04)),pulse)
  }
  if(g==='hideSpoon'||g==='tremble'||g==='halfStep') actor.head.rotation.y=-.71*pulse
}


export function playerHand(color:string){
  const hand=new T.Group()
  const palm=mesh(hand,new T.SphereGeometry(1,12,8),color,0,-.06)
  palm.scale.set(.099,.124,.067)
  for(let i=0;i<4;i++){
    const finger=mesh(hand,new T.CapsuleGeometry(.02,.075,4,8),color,-.052+i*.035,.005,.047)
    finger.rotation.x=.65
  }
  mesh(hand,new T.CapsuleGeometry(.03,.08,4,8),color,.072,.03,.042).rotation.z=.86
  const sleeve=mesh(hand,new T.CylinderGeometry(.091,.125,.85,12),'#7d4935',.18,-.48,.18)
  sleeve.rotation.z=.39
  sleeve.rotation.x=-.38
  return hand
}

export class PotteryStage {
  group:Actor[]
  item=''
  private action?:Actor
  private covered=false
  private impact?:boolean
  private hand:T.Group
  private piece=shard()
  private tool=spoon()
  private mark?:T.Object3D
  constructor(readonly pot:Actor,private actors:Map<string,Actor>){
    const people=[...actors.values()]
    this.group=people.filter(a=>a.member.look.kind==='person'&&a.member.look.group)
    this.mark=people.map(a=>a.rig.getObjectByName('clayMark')).find(Boolean)
    const look=actors.get('judge')!.member.look
    this.hand=playerHand(look.kind==='person'?look.skin:'#b47a53')
    this.hand.visible=false
    pot.root.add(this.hand,this.piece,this.tool)
    this.piece.visible=this.tool.visible=false
  }
  truth(truth:string){
    const look=this.pot.member.look
    const hit=look.kind==='thing'&&[look.impactTruth].flat().includes(truth)
    if(this.impact===hit) return
    this.impact=hit
    for(const person of this.group) person.showExtra('spoon',!hit)
    const {normal,impact}=this.pot.rig.userData
    normal.visible=!hit
    impact.visible=hit
    if(this.mark) this.mark.visible=!hit
  }
  target(id:string|null){
    const actor=this.group.find(a=>a.member.id===id)
    const look=actor?.member.look
    return look?.kind==='person'?look.group:id
  }
  finish(){
    this.covered=false
    this.action?.stop()
    this.action=undefined
    this.pot.rig.userData.cloth.visible=false
    this.hand.visible=this.piece.visible=this.tool.visible=false
    for(const actor of this.group) actor.root.rotation.y=actor.yaw
  }
  act(actor:Actor,g:Gesture){
    if(g==='answer'&&this.covered) return
    if(g==='unveil'&&this.covered){
      this.action=actor
      return
    }
    if(this.covered) this.finish()
    if(g==='veil'){
      this.covered=true
      this.action=actor
    }
    if(g==='fitShard'||g==='tapPot') this.action=actor
  }
  view(selected:Actor|undefined,part:string,portrait:boolean){
    const target=vector(0,1.02,-.24)
    const direction=vector(0,portrait?.37:.23,1)
    let span=portrait?6.95:8.2,height=3.15
    const visible=new Set<Actor>()
    if(this.covered&&this.action===this.pot&&selected!==this.pot) this.finish()
    if(!selected||this.covered){
      for(const actor of this.group) visible.add(actor)
      visible.add(this.pot)
      if(!this.covered){
        for(const actor of this.actors.values()) if(actor.member.id!=='judge') visible.add(actor)
        if(!portrait) visible.add(this.actors.get('judge')!)
        if(!portrait) target.x=-.34
      }else if(selected?.gesture==='veil'){
        visible.add(selected)
        target.x=portrait?-1.13:-1
        span=portrait?4.85:5.15
        if(portrait) target.y=1.38
      }else if(this.action===this.pot){
        visible.clear()
        visible.add(this.pot)
        target.set(-.54,.94,.22)
        span=2.94
        height=2.55
        direction.y=.54
      }else{
        target.set(0,portrait?1.32:1,-.55)
        span=3.62
        height=2.85
      }
    }else if(selected===this.pot){
      visible.add(selected)
      target.set(0,.48,.15)
      direction.y=this.impact?.42:1.22
      span=1.95
      height=1.6
      if(selected.gesture==='fitShard'){
        target.set(0,.666,.367)
        direction.y=1.85
        span=1.26
        height=1.12
      }
    }else if(this.group.includes(selected)){
      const group=selected===this.group[0]||part==='waist'||selected.gesture==='oath'||selected.gesture==='guardSpoon'
      for(const actor of this.group) if(group||actor===selected) visible.add(actor)
      target.copy(selected.root.position)
      target.y=part==='waist'?.83:1.05
      if(group) target.x=0
      span=group?3.54:1.42
      height=part==='waist'?2.35:2.4
      direction.y=part==='waist'?.18:.1
      if(this.item) {
        height=2.6
        target.y=1.05
      }
    }else{
      const look=selected.member.look
      if(look.kind!=='person') return
      visible.add(selected)
      target.copy(selected.root.position)
      target.y=1.02
      direction.y=.16
      span=look.extras?.includes('waterJars')?1.85:1.62
      height=2.48
      if(selected.gesture==='turnBack'||selected.gesture==='guardBack'){
        if(part==='waist'){
          target.y=.82
          height=2.3
          span=1.2
        }
        if(selected.gesture==='turnBack'&&part==='whole'&&!this.item){
          visible.add(this.pot)
          target.x+=.64
          span=3.2
        }
      }
      if(this.item) span=2.14
    }
    return {target,direction,span,height,visible}
  }
  update(camera:T.PerspectiveCamera,time:number,report:boolean){
    const {cloth}=this.pot.rig.userData
    const g=this.action?.gesture
    const p=this.action?.progress(time)??0

    if(this.covered){
      const turn=g==='veil'?smooth(p*2.2):g==='unveil'?1-smooth(p*1.8):1
      for(const person of this.group){
        person.root.rotation.y=person.yaw+Math.PI*turn
        person.head.rotation.y=0
      }
      const lift=this.action===this.pot&&g==='idle'?1:g==='veil'?1-smooth((p-.21)/.63):g==='unveil'?smooth(p*1.55):0
      cloth.visible=true
      cloth.position.set(-lift*1.43,lift*1.18,lift*.88)
      cloth.scale.setScalar(1-.45*lift)
    }
    const fit=g==='fitShard', tap=g==='tapPot'
    this.piece.visible=!report&&(fit||this.item==='shard')
    this.tool.visible=!report&&(tap||this.item==='spoon')
    this.hand.visible=this.piece.visible||this.tool.visible
    if(!this.hand.visible) return
    const object=this.piece.visible?this.piece:this.tool
    const position=vector(fit?.27:.45,fit?-.19:-.32,-1.85).applyQuaternion(camera.quaternion).add(camera.position)
    const scale=.76
    this.hand.scale.setScalar(scale)
    this.hand.quaternion.copy(camera.quaternion)
    object.scale.setScalar(scale)
    object.quaternion.copy(camera.quaternion)
    if(this.tool.visible){
      object.rotateZ(2.78)
      position.y+=.05
    }else object.rotateX(Math.PI/2)
    if(fit){
      const amount=smooth(p/.32)*smooth((1-p)/.28)
      const socket=center.clone()
      socket.y+=.32*Math.sin(Math.PI*amount)
      position.lerp(socket,amount)
      position.y+=.009*amount
      object.quaternion.slerp(new T.Quaternion(),amount)
      object.scale.setScalar(scale+(1-scale)*amount)
    }
    if(tap){
      const amount=Math.sin(Math.PI*smooth(p))
      position.lerp(vector(.43,1.15,.32),amount)
      object.rotation.set(0,0,2.78*(1-amount))
    }
    object.position.copy(position)
    this.hand.position.copy(position)
    if(this.piece.visible){
      this.hand.position.x+=.14
      this.hand.position.z+=.09
      if(fit) this.hand.position.y+=.08
    }
  }
}


import type {Shot} from './contract'

type PotShot=Extract<Shot,{do:'carryPot'|'serveSoup'|'waitSoup'|'inspectBreak'|'cloudClaims'|'rehearse'|'checkMarks'}>
export function potteryScene(shot:PotShot,stand:(id:string,x:number,z?:number,yaw?:number)=>Actor,tall:boolean){
  const frame={span:3.8,height:2.72,level:1.02,tilt:.18,center:0,contact:(_p:number)=>{}}
  if(shot.do==='cloudClaims'||shot.do==='rehearse'){
    const person=stand(shot.who,0,0)
    person.root.visible=false
    frame.span=tall?4.85:7.6
    frame.level=tall?1.32:1.38
    frame.height=3.55
    if(shot.do==='cloudClaims'){
      const cloud=new T.Group()
      cloud.name='endingPottery'
      person.root.add(cloud)
      person.root.visible=true
      person.rig.visible=false
      person.root.position.set(0,0,0)
      for(let i=-3;i<=3;i++){
        const puff=mesh(cloud,new T.DodecahedronGeometry(.45,1),'#fff6e1',i*.36,3.12+.14*Math.cos(i*2),-2.6)
        puff.scale.set(1.36,.83,1)
      }
    }
    return frame
  }
  if(shot.do==='checkMarks'){
    const writer=stand(shot.who,0)
    const board=joint(writer.rig,'board')
    const pen=joint(writer.rig,'reed')
    const marks=new T.Group()
    marks.name='endingPottery'
    board.add(marks)
    mesh(marks,new T.BoxGeometry(.36,.274,.008),'#f7dca3',0,0,.046)
    const checks=[-1,0,1].map(i=>{
      const points=[vector(.11*i-.039,.003,.054),vector(.11*i-.014,-.036,.054),vector(.11*i+.04,.055,.054)]
      const strokes=points.slice(1).map(()=>mesh(marks,new T.CylinderGeometry(.006,.006,1,8),'#482a24'))
      return {points,strokes}
    })
    frame.span=1.45
    frame.height=1.65
    frame.level=1.28
    frame.contact=p=>{
      reach(writer,'L',vector(.2,1.01,.33),1)
      board.quaternion.copy(board.parent!.getWorldQuaternion(new T.Quaternion()).invert())
      board.position.copy(board.parent!.worldToLocal(vector(0,1.09,.32)))
      board.scale.setScalar(1.46)
      const x=Math.min(3,p*3.45)
      const index=Math.min(2,Math.floor(x))
      let tip=checks[index].points[0]
      checks.forEach(({points,strokes},i)=>{
        strokes.forEach((stroke,j)=>{
          const amount=T.MathUtils.clamp((x-i)*2-j,0,1)
          const start=points[j]
          const end=start.clone().lerp(points[j+1],amount)
          stroke.visible=amount>0
          stroke.position.lerpVectors(start,end,.5)
          stroke.scale.y=start.distanceTo(end)
          stroke.quaternion.setFromUnitVectors(vector(0,1,0),points[j+1].clone().sub(start).normalize())
          if(i===index&&amount>0) tip=end
        })
      })
      const point=board.localToWorld(tip.clone())
      const hand=point.clone().add(vector(-.085,.07,.11))
      reach(writer,'R',hand,1)
      const direction=grip(writer,'R').sub(point).normalize()
      pen.quaternion.copy(pen.parent!.getWorldQuaternion(new T.Quaternion()).invert())
      pen.quaternion.multiply(new T.Quaternion().setFromUnitVectors(vector(-.123,.13,-.06).normalize(),direction))
      pen.position.copy(pen.parent!.worldToLocal(point)).sub(vector(.123,-.13,.06).applyQuaternion(pen.quaternion))
    }
    return frame
  }
  if(!('what' in shot)) return frame
  const pot=stand(shot.what,0)
  if(shot.do==='inspectBreak'){
    frame.span=4.85
    frame.height=3.02
    frame.tilt=.32
    const single=shot.who.length===1
    if(single){
      frame.span=3.12
      frame.center=-.55
      frame.height=2.6
    }
    const people=shot.who.map((id,i)=>stand(id,single?-1.2:(i-1.5)*1.12,-.86))
    frame.contact=p=>{
      const {normal,impact}=pot.rig.userData
      normal.visible=false
      impact.visible=true
      people.forEach((actor,i)=>{
        const mark=actor.rig.getObjectByName('clayMark')
        if(mark) mark.visible=false
        if(single) return
        actor.head.rotation.y=.32*Math.sin(8*p+i)
        actor.head.rotation.x=.24
      })
    }
    return frame
  }
  if(shot.do==='carryPot'){
    const [owner,first,second,third,water]=shot.who
    const carrier=[stand(owner,-1.2),stand(first,-.42,-1.13),stand(second,.94,-.48),stand(third,.42,1.13)]
    const recipient=stand(water,2.42,0,-.56)
    frame.span=tall?5.65:7.4
    const handles=new T.Group()
    handles.name='endingPottery'
    pot.root.add(handles)
    const grips=carrier.map(()=>mesh(handles,new T.CylinderGeometry(.037,.037,1,10),dark))
    frame.center=tall?.21:-.06
    frame.height=3.45
    frame.level=tall?1.06:1.1
    frame.tilt=.21
    const offsets=[[-1.12,.32],[-.49,-1.1],[1.13,-.36],[.49,1.1]]
    frame.contact=p=>{
      const walk=smooth(p/.62)
      const lower=smooth((p-.64)/.22)
      const retreat=smooth((p-.86)/.14)
      const x=(tall?-.95:-1.54)*(1-walk)
      const z=(tall?-1.25:-1.65)*(1-walk)
      pot.root.position.set(x,.57*(1-lower),z)
      carrier.forEach((actor,i)=>{
        const [dx,dz]=offsets[i]
        actor.root.position.set(x+dx-(i===0?.3*retreat:0),0,z+dz)
        actor.walk=walk>0&&walk<1?walk*8:0
        actor.root.rotation.y=actor.yaw=[.88,.32,-.78,-1.24][i]
        actor.rig.position.set(0,0,0)
        actor.rig.rotation.set(.36*lower*(1-retreat),0,0)
        actor.head.rotation.set(.14,-actor.yaw*.64,0)
        if(i===0) actor.head.rotation.y=-.65
        const arm=i===0||i===1?'L':'R'
        const shoulder=joint(actor.rig,'upperArm_'+arm).getWorldPosition(vector())
        const target=vector(x+dx*.53,.62+pot.root.position.y,z+dz*.53)
        const delta=target.clone().sub(shoulder)
        if(delta.length()>.41) target.copy(shoulder).addScaledVector(delta.normalize(),.41)
        reach(actor,arm,target,1-retreat)
        const handle=grips[i]
        const start=vector(dx*.52,.62,dz*.52)
        const end=pot.root.worldToLocal(grip(actor,arm))
        if(retreat>0) end.lerp(start.clone().multiply(vector(1.24,1,1.24)),retreat)
        handle.position.lerpVectors(start,end,.5)
        handle.scale.y=start.distanceTo(end)
        handle.quaternion.setFromUnitVectors(vector(0,1,0),end.sub(start).normalize())
      })
      recipient.head.rotation.y=-.35
    }
    return frame
  }
  const fire=new T.Group()
  fire.name='endingPottery'
  pot.root.add(fire)
  pot.root.position.set(0,.25,.44)
  for(let i=0;i<8;i++){
    const a=i*tau/8
    const rock=mesh(fire,new T.DodecahedronGeometry(.19),'#745748',.49*Math.sin(a),-.09,.49*Math.cos(a))
    rock.scale.y=.9
    const flame=mesh(fire,new T.ConeGeometry(.12,.36,7),i%2?'#ffbb34':'#df4d25',.36*Math.sin(a),-.05,.36*Math.cos(a))
    flame.rotation.z=.28
    flame.position.x*=1.56
    flame.position.z*=1.56
  }
  const steam=[-.29,0,.26].map((x,i)=>{
    const smoke=line(fire,[vector(x,.66,0),vector(x+.09,.85,0),vector(x-.05,1.08,0),vector(x+.09,1.12,0)],'#fff5dc',.031)
    smoke.material.transparent=true
    smoke.material.opacity=.59
    smoke.position.y=i*.09
    return smoke
  })
  const people=shot.who.map((id,i)=>stand(id,shot.do==='serveSoup'?-1.14:(i-1)*1.12,-.86))
  frame.span=shot.do==='serveSoup'?3.65:3.92
  frame.height=3.1
  frame.tilt=.31
  frame.contact=p=>{
    steam.forEach((smoke,i)=>smoke.position.y=-.12+.075*Math.sin(p*12+i*2))
    if(shot.do==='serveSoup'){
      const host=people[0]
      for(const side of ['L','R']){
        const water=joint(host.rig,'jar'+side)
        water.position.copy(host.rig.worldToLocal(vector(side==='L'?.93:-.92,.68,.57)))
        water.quaternion.copy(host.rig.getWorldQuaternion(new T.Quaternion()).invert())
      }
      reach(host,'L',host.rig.localToWorld(vector(.44,1.2,.31)),1)
      reach(host,'R',host.rig.localToWorld(vector(-.27,.99,.12)),1)
    }
    if(shot.do==='waitSoup'){
      people.forEach((actor,i)=>{
        const tool=joint(actor.rig,'spoon')
        if(!tool) return
        tool.visible=true
        const lift=smooth((p-.32)/.6)
        reach(actor,'R',actor.rig.localToWorld(vector(-.43,i===1?1.3:1.14,.34)),lift)
        tool.position.lerp(actor.rig.worldToLocal(grip(actor,'R')),lift)
        tool.rotation.x=-.32*lift
        tool.rotation.z=-2.72*lift // 勺子朝外舉在臉旁邊，不插進頭裡
        actor.head.rotation.x=.14
      })
    }
  }
  return frame
}

