import * as T from 'three'
import type {Actor} from './actor'
import type {ThingLook,Shot} from './contract'
import {joint,vector} from './models'
import {grip,reach,prop} from './props'
import {carryStone} from './weights'

const gold='#edba75'
const wool='#923b53'
const mix=T.MathUtils.lerp
const smooth=(p:number)=>T.MathUtils.smoothstep(p,0,1)

function piece(parent:T.Object3D,geometry:T.BufferGeometry,color:string,x=0,y=0,z=0){
  const mesh=new T.Mesh(geometry,new T.MeshLambertMaterial({color,side:T.DoubleSide}))
  mesh.position.set(x,y,z)
  mesh.castShadow=true
  parent.add(mesh)
  return mesh
}

function peg(){
  const root=new T.Group()
  for(const sign of [-1,1]){
    const jaw=piece(root,new T.BoxGeometry(.045,.225,.032),'#bd7940',0,0,.021*sign)
    jaw.rotation.x=.12*sign
    piece(jaw,new T.BoxGeometry(.012,.15,.002),'#85502d',.009,0,.016*sign)
  }
  for(const y of [-.018,-.009,0,.009,.018]){
    piece(root,new T.TorusGeometry(.044,.006,5,12),'#f7d49b',0,y).rotation.x=Math.PI/2
  }
  root.rotation.z=Math.PI/2
  root.userData.groundHeight=-new T.Box3().setFromObject(root,true).min.y
  root.rotation.z=0
  return root
}

function yarn(color:string){
  const root=new T.Group()
  const path=new T.CatmullRomCurve3([
    vector(0,0,0),vector(.07,-.044,.029),vector(.04,-.094,.04),
    vector(-.045,-.075,.05),vector(-.054,-.14,.04),vector(.026,-.19,.06)
  ])
  piece(root,new T.TubeGeometry(path,32,.013,7,false),color)
  piece(root,new T.TubeGeometry(path,32,.014,6,false),gold).scale.set(.87,.97,.94)
  return root
}

// Each panel keeps its own grid so the cuffs can follow the hands after IK.
function panel(parent:T.Object3D,color:string,columns:number,rows:number){
  const geometry=new T.PlaneGeometry(1,1,columns,rows)
  const mesh=piece(parent,geometry,color)
  mesh.frustumCulled=false
  const points=geometry.attributes.position
  return (point:(u:number,v:number)=>T.Vector3)=>{
    for(let i=0;i<points.count;i++){
      const p=point(i%(columns+1)/columns,Math.floor(i/(columns+1))/rows)
      points.setXYZ(i,p.x,p.y,p.z)
    }
    points.needsUpdate=true
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
  }
}

function bite(v:number){
  const notch=Math.max(0,1-Math.abs(v-.65)/.19)*.085
  const teeth=v>.18&&v<.46?.025*Math.sin((v-.18)*Math.PI/.07)**2:0
  return notch+teeth
}

function cuffDetail(color:string){
  const detail=new T.Group()
  detail.visible=false
  const sleeve=(u:number,v:number)=>{
    const x=(v-.49)*(.32+.06*u)
    const y=(u-.02)*.58+bite(v)*(1-u)-.025+.026*(1-Math.sin(v*Math.PI))
    const fold=.018*Math.cos(v*5*Math.PI)*Math.min(1,u*5)
    return vector(x,y,.065*Math.sin(v*Math.PI)+fold)
  }
  panel(detail,color,24,96)(sleeve)
  panel(detail,'#ffe2ad',2,96)((u,v)=>sleeve(.002+.092*u,v).add(vector(0,0,.003)))
  // The inside of the opening curves back behind the torn edge.
  panel(detail,'#542637',8,96)((u,v)=>{
    const p=sleeve(0,v)
    const arc=Math.sin(Math.PI*v)
    p.y=T.MathUtils.lerp(p.y,-.037-.052*arc,u)
    p.z-=.14*u*arc
    return p
  })
  return detail
}

function cloth(root:T.Group,color:string){
  const body=panel(root,color,32,18)
  const hem=panel(root,gold,32,1)
  const collar=panel(root,gold,32,2)
  const sleeves=[-1,1].map(()=>({
    cloth:panel(root,color,36,48),band:panel(root,gold,2,48),fold:panel(root,color,8,4)
  }))
  const clips=[peg(),peg()]
  clips.forEach((clip,i)=>{
    clip.name='clip'+(i+1)
    clip.rotation.z=.18+i*.21
    root.add(clip)
  })
  const cuff=vector()
  function draw(left:T.Vector3,right:T.Vector3,level:number,onBack=false){
    const middle=left.clone().lerp(right,.5)
    const top=middle.y-.04-.119*level
    const bottom=mix(top-.59,.008,Math.min(1,level/3.1))
    const width=.29
    const skirt=(u:number,v:number)=>{
      const x=2*u-1
      const neck=Math.sqrt(Math.max(0,1-(x/.54)**2))
      const edge=top-.14*neck-.035*x*x
      if(onBack){
        const angle=x*1.47
        return vector(.51*Math.sin(angle),1.06+.25*Math.cos(angle)-.09*neck*(1-v),.32-1.1*v)
      }
      return vector(middle.x+x*(width+.096*v),mix(edge,bottom+.023*x*x,v),
        middle.z+.027*Math.cos(x*3*Math.PI)+.045*v)
    }
    body(skirt)
    hem((u,v)=>skirt(u,.93+.069*v).add(vector(0,0,.004)))
    collar((u,v)=>skirt(u,.005+.064*v).add(vector(0,0,.004)))
    for(const [i,hand] of [left,right].entries()){
      const sign=i?1:-1
      const start=skirt(i,0)
      const fold=sleeves[i].fold
      fold((u,v)=>{
        const p=hand.clone()
        if(onBack) return p
        p.x+=sign*(.057*(2*u-1)-.023*v)
        p.y+=.015-.067*v
        p.z+=.092*(1-2*u)+.01*Math.sin(u*Math.PI)
        return p
      })
      const sleeve=(u:number,v:number)=>{
        // The first centimetres hang below the grip, leaving the thumb exposed.
        const t=u
        const p=hand.clone().lerp(start,t)
        if(onBack){
          p.y-=.47*(1-t)+.19*v
          p.x+=sign*(.12+.03*v)*(1-t)
          p.z-=.2*v
          return p
        }
        const sag=Math.sin(Math.PI*t)
        p.x-=sign*((.025+(i===0?bite(v):0))*(1-t)+.11*sag)
        p.y+=.035*(1-t)-v*(.27+.04*t)
        p.y-=sag*(.045+.052*level)
        const floor=smooth(level-3)*smooth(t*3)
        p.y=mix(p.y,.013+(.29-.24*sag)*(1-v),floor)
        p.y=Math.max(.009,p.y)
        p.z+=.025*sag*Math.sin(v*3*Math.PI)+.035*v+.13*floor*v
        return p
      }
      sleeves[i].cloth(sleeve)
      sleeves[i].band((u,v)=>sleeve(.006+.055*u,v).add(vector(0,0,.004)))
      if(!i) cuff.copy(sleeve(.02,.49))
    }
    clips.forEach((clip,i)=>{
      clip.position.copy(skirt(.76+i*.19,0))
      clip.position.z+=.016
      clip.position.y+=.035
    })
  }
  const detail=cuffDetail(color)
  function inspect(active:boolean){
    if(detail.visible===active) return
    for(const child of root.children){
      if(child instanceof T.Mesh) child.visible=!active
    }
    if(active) root.parent!.add(detail)
    else detail.removeFromParent()
    detail.visible=active
    detail.position.copy(cuff)
  }
  return {draw,cuff,clips,inspect}
}

export function garment(look:ThingLook){
  if(look.model==='peg') return peg()
  if(look.model==='yarn') return yarn(look.color??wool)
  const root=new T.Group()
  root.userData.fabric=cloth(root,look.color??wool)
  return root
}

function holders(actors:Map<string,Actor>,coat:Actor){
  const look=coat.member.look as ThingLook
  return {
    left:actors.get(look.left!)!,right:actors.get(look.right!)!,
    donkey:actors.get(look.donkey!),fabric:coat.rig.userData.fabric as ReturnType<typeof cloth>
  }
}

function hold(person:Actor,side:number,pull:number){
  person.root.rotation.y=person.yaw
  person.rig.position.x=person.rig.position.z=0
  person.rig.rotation.set(0,0,side*.09*pull)
  person.head.rotation.y-=side*.26
  const shoulder=joint(person.rig,'upperArm_L').position
  const hands=['L','R'].map((arm,i)=>{
    const x=(i?1:-1)*side*.105
    const point=person.rig.localToWorld(vector(x,shoulder.y-.135,.318))
    reach(person,arm,point,1,vector(0,-1,0))
    return grip(person,arm)
  })
  return hands[0].lerp(hands[1],.5)
}

function mouth(donkey:Actor){
  return donkey.head.localToWorld(vector(0,-.19,.58))
}

export class Tug {
  readonly coat:Actor
  readonly left:Actor
  readonly right:Actor
  readonly donkey?:Actor
  readonly fabric:ReturnType<typeof cloth>
  level:number
  private from:number
  private start=-2
  private chaseStart=-10
  private removed=new Set<string>()

  constructor(private actors:Map<string,Actor>,coat:Actor){
    this.coat=coat
    const {left,right,donkey,fabric}=holders(actors,coat)
    this.left=left
    this.right=right
    this.donkey=donkey
    this.fabric=fabric
    this.from=this.level=(coat.member.look as ThingLook).level??0
  }
  hide(name:string,time:number){
    if(name.startsWith('pull')){
      const level=Number(name.slice(4))
      if(Number.isInteger(level)&&level>this.level&&level<=4){
        this.from=this.level
        this.level=level
        this.start=time
      }
    }else{
      this.removed.add(name)
      const clip=this.fabric.clips.find(c=>c.name===name)
      if(clip) clip.visible=false
    }
  }
  arrange(){
    this.left.root.position.set(-1.13,0,0)
    this.right.root.position.set(1.13,0,0)
    this.left.yaw=1.04
    this.right.yaw=-1.04
    this.coat.root.position.set(0,0,0)
    this.coat.root.rotation.set(0,0,0)
    if(this.donkey){
      this.donkey.root.position.set(-1.27,0,-1.83)
      this.donkey.yaw=.72
    }
  }
  chase(time:number){this.chaseStart=time}
  update(time:number,focus:string|null){
    const {coat,left,right,donkey,fabric}=this
    if(!coat.root.visible) return
    if(donkey){
      donkey.head.position.z=.61
      donkey.root.rotation.y=donkey.yaw
    }
    if(donkey&&donkey.gesture==='chase'){
      for(const actor of this.actors.values()){
        if(actor.member.look.kind==='thing'&&actor!==coat) actor.root.visible=false
      }
      chase(coat,left,right,donkey,(time-this.chaseStart)/3.6)
      return
    }
    coat.rig.rotation.set(0,0,0)
    coat.rig.position.set(0,0,0)
    left.walk=right.walk=0
    if(donkey) donkey.walk=0
    fabric.clips.forEach((clip,i)=>{
      clip.rotation.set(0,0,.18+i*.21)
      clip.visible=!this.removed.has(clip.name)
    })
    this.arrange()
    if(donkey) donkey.root.rotation.y=donkey.yaw
    const p=smooth((time-this.start)/.68)
    const pull=Math.sin(Math.PI*p)
    const a=hold(left,-1,pull),b=hold(right,1,pull)
    fabric.draw(a,b,mix(this.from,this.level,p))
    coat.hit.position.copy(a).lerp(b,.5)
    coat.hit.position.y-=.45
    coat.hit.scale.set(.65,.53,.1)
    if(donkey&&donkey.root.visible){
      const phase=time%6
      const stretch=smooth(phase/.85)*smooth((2.5-phase)/.9)
      donkey.head.position.z=.61+.27*stretch
      donkey.head.rotation.y=.24*stretch
      joint(donkey.rig,'jaw').rotation.x+=stretch*(.22+.16*Math.sin(time*10))
    }
    for(const actor of this.actors.values()){
      const look=actor.member.look
      if(look.kind!=='thing') continue
      if(look.model==='peg'&&look.heldBy){
        actor.root.visible=actor.enabled&&actor.member.id===focus
        if(!actor.root.visible) continue
        const person=this.actors.get(look.heldBy)!
        const shoulder=joint(person.rig,'upperArm_R').position
        const point=person.rig.localToWorld(vector(shoulder.x,shoulder.y-.12,.35))
        reach(person,'R',point,1)
        actor.root.position.copy(grip(person,'R')).add(vector(0,.085,.025))
        actor.root.rotation.set(0,.2,-.35)
        actor.root.visible=actor.enabled
      }
      if(look.model==='yarn'&&donkey&&look.under===donkey.member.id){
        actor.root.visible=actor.enabled&&donkey.root.visible
        actor.root.position.copy(mouth(donkey))
        actor.rig.rotation.y=donkey.yaw
      }
    }
  }
}

function wear(person:Actor,color:string,half:boolean){
  const root=new T.Group()
  root.name='endingCoat'
  person.rig.add(root)
  const h=joint(person.rig,'upperArm_L').position.y
  const radius=person.member.look.kind==='person'&&person.member.look.body==='slim'?.222:.307
  const wrap=(u:number,v:number)=>{
    const angle=(half?u:2*u-1)*Math.PI
    const r=radius+.19*(1-v)+.018*Math.sin(angle*8)
    return vector(r*Math.sin(angle),.08+(h-.052)*v,(r-.025)*Math.cos(angle))
  }
  panel(root,color,32,14)(wrap)
  panel(root,gold,32,1)((u,v)=>wrap(u,.015+.042*v).multiply(vector(1.016,1,1.016)))
  panel(root,gold,32,1)((u,v)=>wrap(u,.94+.06*v).multiply(vector(1.016,1,1.016)))
  const shoulder=panel(root,color,32,6)
  shoulder((u,v)=>{
    const p=wrap(u,1)
    p.y+=.032*Math.sin(v*Math.PI)
    return p.multiply(vector(1-.51*v,1,1-.51*v))
  })
  if(half){
    panel(root,gold,1,14)((u,v)=>wrap(.018*u,v).multiply(vector(1.014,1,1.014)))
    const arm=joint(person.rig,'upperArm_L')
    const sleeve=piece(arm,new T.CylinderGeometry(.092,.105,.21,12,1,true),color,0,-.095)
    sleeve.name='endingCoatSleeve'
    piece(sleeve,new T.CylinderGeometry(.107,.107,.025,12,1,true),gold,0,-.101)
    return
  }
  const sleeves=[-1,1].map(()=>panel(root,color,22,8))
  return (target:T.Vector3)=>{
    for(const [i,side] of [-1,1].entries()){
      const from=vector(side*radius,h,.09)
      const to=i?vector(.38,.012,.31):person.rig.worldToLocal(target.clone())
      sleeves[i]((u,v)=>{
        const p=from.clone().lerp(to,u)
        p.y=Math.max(.008-person.rig.position.y,p.y-.45*Math.sin(Math.PI*u))
        p.z+=.11*Math.sin(Math.PI*u)+.075*Math.sin(v*Math.PI*2)
        p.x+=.094*Math.cos(v*Math.PI*2)
        return p
      })
    }
  }
}

function chase(coat:Actor,left:Actor,right:Actor,donkey:Actor,p:number){
  const fabric=coat.rig.userData.fabric as ReturnType<typeof cloth>
  const x=.45+1.25*p
  donkey.root.position.set(x,0,.28)
  donkey.yaw=donkey.root.rotation.y=1.25
  donkey.walk=8*p
  for(const [i,actor] of [left,right].entries()){
    actor.root.position.set(x-1.68-1.02*i,0,-.74-i*.58)
    actor.yaw=actor.root.rotation.y=1.06
    actor.walk=10*p
    actor.rig.rotation.x=.17
  }
  coat.root.position.copy(donkey.root.position)
  coat.root.rotation.set(0,donkey.yaw,0)
  coat.rig.position.set(0,donkey.rig.position.y,0)
  coat.rig.rotation.copy(donkey.rig.rotation)
  fabric.draw(vector(-.43,1.26,-.23),vector(.43,1.26,-.23),.7,true)
  const [first,second]=fabric.clips
  first.visible=false
  if(second.visible){
    second.position.copy(coat.rig.worldToLocal(joint(donkey.rig,'ear_L').localToWorld(vector(0,.17,0))))
    second.rotation.set(.45,0,.3)
  }
}

export function clearCoats(actor:Actor){
  for(const name of ['endingCoat','endingCoatSleeve']){
    const extra=actor.root.getObjectByName(name)
    if(!extra) continue
    extra.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();o.material.dispose()}})
    extra.removeFromParent()
  }
  if(actor.member.look.kind==='thing'&&actor.member.look.model==='tugCoat'){
    actor.rig.userData.fabric.inspect(false)
    actor.rig.rotation.set(0,0,0)
    actor.rig.position.set(0,0,0)
  }
}

type CoatShot=Extract<Shot,{do:'release'|'chase'|'trail'|'halfCoat'|'laundry'}>
export function coatScene(shot:CoatShot,actors:Map<string,Actor>,stand:(id:string,x:number,z?:number,yaw?:number)=>Actor,tall:boolean){
  const gap=tall?1.08:1.12
  if(!('what' in shot)){
    const people=shot.who.map((id,i)=>stand(id,(i-(shot.who.length-1)/2)*gap,0))
    const span=people.length*gap+1
    if(shot.do==='halfCoat'){
      people.forEach((person,i)=>wear(person,[wool,'#23666c','#bc6a31'][i%3],true))
      return {span,contact:()=>{}}
    }
    const line=new T.Group()
    line.name='endingCoat'
    people[0].root.add(line)
    line.position.x=-people[0].root.position.x
    line.position.z=-.85
    piece(line,new T.BoxGeometry(span,.024,.024),'#6f472e',0,2.83)
    for(const s of [-1,1]) piece(line,new T.BoxGeometry(.06,2.9,.06),'#88522d',s*span/2,1.45)
    people.forEach((person,i)=>{
      const hanging=new T.Group()
      line.add(hanging)
      hanging.position.x=person.root.position.x
      const laundry=cloth(hanging,[wool,'#23666c','#bc6a31'][i%3])
      laundry.draw(vector(-.39,2.82,0),vector(.39,2.82,0),0)
      laundry.clips.forEach(clip=>clip.visible=false)
    })
    return {span:span+.18,contact:(p:number)=>{
      people.forEach((person,i)=>{
        const next=p>.54?(i+1)%people.length:i
        const target=vector(people[next].root.position.x,2.48,-.85)
        const arm=target.x<person.root.position.x?'R':'L'
        person.yaw=target.x<person.root.position.x?-.65:.65
        person.root.rotation.y=person.yaw
        const weight=1-smooth(1-Math.abs(p-.54)*9)
        reach(person,arm,target,weight)
        person.head.rotation.y=person.yaw*-.4
        person.head.rotation.x=-.24
      })
    }}
  }
  const coat=actors.get(shot.what)!
  const {left,right,donkey,fabric}=holders(actors,coat)
  const color=(coat.member.look as ThingLook).color??wool
  if(shot.do==='trail'){
    const person=stand(shot.who,.52,0,.85)
    stand(donkey!.member.id,-1.48,-.42,1.34)
    const sleeve=wear(person,color,false)!
    return {span:tall?3.85:4.9,contact:(p:number)=>{
      person.root.position.x=.37+(tall?.42:1.32)*p
      donkey!.root.position.x=person.root.position.x-2.06
      person.walk=donkey!.walk=8*p
      donkey!.head.rotation.x=.51
      donkey!.head.position.z=.61
      joint(donkey!.rig,'jaw').rotation.x=.1
      sleeve(mouth(donkey!))
    }}
  }
  stand(left.member.id,-1.13,0,1.04)
  stand(right.member.id,1.13,0,-1.04)
  if(!coat.removed) stand(shot.what,0)
  if(shot.do==='chase'){
    stand(donkey!.member.id,0)
    return {span:5.6,contact:(p:number)=>chase(coat,left,right,donkey!,p)}
  }
  return {span:tall?3.47:4.15,contact:(p:number)=>{
    const fall=smooth((p-.12)/.38)
    if(right.secondCloak) right.secondCloak.visible=true
    if(fall>0) right.sit(fall)
    right.root.position.x=1.13+.26*fall
    right.yaw=-1.04+.86*fall
    const b=hold(right,1,0)
    right.rig.rotation.x=-.15*fall
    const a=p<.12?hold(left,-1,0):b.clone().add(vector(-1.15+.22*fall,-.28*fall,0))
    if(p>=.12) left.rig.rotation.z=-.08*(1-fall)
    fabric.draw(a,b,Math.max(0,2-fall*2))
    const clip=fabric.clips[1]
    clip.visible=true
    const t=Math.min(1,Math.max(0,(p-.12)/.72))
    if(t>0){
      clip.position.lerp(vector(.45,clip.userData.groundHeight,.54),t)
      clip.position.y+=6.5*t*(1-t)
      clip.rotation.z=t*Math.PI*8+Math.PI/2*t
    }
  }}
}

export function exchange(kind:'passCoat'|'offerBread'|'pickPen',from:Actor,to:Actor){
  if(kind==='offerBread') return ()=>carryStone(from,0,true)
  const propRoot=new T.Group()
  propRoot.name='endingCoat'
  from.root.add(propRoot)
  if(kind==='pickPen'){
    const reed=from.rig.getObjectByName('reed')
    if(reed) reed.visible=false
    from.prop('pen').visible=false
    const pen=prop('pen')
    propRoot.add(pen)
    return (p:number)=>{
      const rise=smooth((p-.32)/.58)
      const bend=smooth(p/.32)*(1-rise)
      to.rig.rotation.x=.94*bend
      to.head.rotation.x=-.48*bend-.32*rise
      const center=vector(.3, .028,.47).lerp(vector(.56,2.05,.32),rise)
      if(p>=.24){
        const hands=['R','L'].map((side,i)=>{
          reach(to,side,center.clone().add(vector(i?.13:-.13,0,0)),smooth((p-.24)/.1))
          return grip(to,side)
        })
        center.lerp(hands[0].lerp(hands[1],.5),smooth((p-.24)/.12))
      }
      pen.position.copy(propRoot.worldToLocal(center))
      pen.rotation.z=Math.PI/2
      pen.position.x+=.09
    }
  }
  const color=from.member.look.kind==='person'?from.member.look.cloak2??'#91432c':'#91432c'
  if(from.secondCloak) from.secondCloak.visible=false
  const spare=cloth(propRoot,color)
  spare.clips.forEach(clip=>clip.visible=false)
  return (p:number)=>{
    const handoff=smooth((p-.19)/.58)
    const center=vector(mix(-.39,.39,handoff),1.11+.12*Math.sin(Math.PI*handoff),.37)
    const left=center.clone().add(vector(-.27,0,0))
    const right=center.clone().add(vector(.27,0,0))
    for(const [actor,weight] of [[from,1-smooth((p-.53)/.22)],[to,smooth((p-.26)/.22)]] as const){
      reach(actor,'R',left,weight)
      reach(actor,'L',right,weight)
    }
    const holder=p<.5?from:to
    const a=grip(holder,'R'),b=grip(holder,'L')
    spare.draw(propRoot.worldToLocal(a),propRoot.worldToLocal(b),0)
  }
}
