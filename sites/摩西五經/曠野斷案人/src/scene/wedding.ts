import * as T from 'three'
import {Actor} from './actor'
import {joint,vector} from './models'
import {reach,grip} from './props'
import {sash,wornRobe,tornShoe,foldedRibbon,bag,chores} from './weddingProps'
import type {Gesture,FocusPart,Shot} from './contract'

const smooth=(p:number,a:number,b:number)=>T.MathUtils.smoothstep(p,a,b)
const wave=(p:number)=>Math.sin(Math.PI*p)

function hold(actor:Actor,object:T.Object3D,y:number,z:number,weight=1){
  const point=actor.rig.localToWorld(vector(0,y,z))
  for(const side of ['L','R']){
    const target=point.clone().add(vector(side==='L'?.17:-.17,0,0).applyQuaternion(actor.root.quaternion))
    reach(actor,side,target,weight)
  }
  object.position.copy(actor.rig.worldToLocal(grip(actor,'L').lerp(grip(actor,'R'),.5)))
  object.position.z+=.045
}

function backpack(actor:Actor){
  const pack=bag()
  pack.position.set(0,.84,-.31)
  if(actor.member.look.kind==='person'&&actor.member.look.hair==='veil') pack.position.z=-.48
  actor.rig.add(pack)
  return pack
}

export class Wedding {
  private groom:Actor
  private wife:Actor
  private child:Actor
  private shoe:Actor
  private ribbon
  private wifeRibbon
  private folded=foldedRibbon()
  private shoes=[tornShoe(),tornShoe()]
  private truth='married'
  private confessed=false
  private item=false
  private pose:Gesture='idle'
  private actor?:Actor
  private start=0
  private dad=false
  private target?:Actor
  private shoeStart=0
  private tugged=false
  private loose=false
  private report=false
  constructor(private actors:Map<string,Actor>){
    this.groom=actors.get('groom')!
    this.wife=actors.get('wife')!
    this.child=actors.get('child')!
    this.shoe=actors.get('kidShoe')!
    this.ribbon=sash(this.groom.rig,'round')
    this.wifeRibbon=sash(this.wife.rig,'slim')
    wornRobe(this.groom.rig)
    this.groom.rig.add(this.folded)
    for(const [id,actor] of actors){
      if(id.startsWith('elder')) sash(actor.rig,'old')
    }
    const feet=joint(this.child.root,'feet')
    const skin=this.child.member.look.kind==='person'?this.child.member.look.skin:'#b87d52'
    for(const [i,shoe] of this.shoes.entries()){
      const foot=joint(feet,i?'shodLeft':'foot_R')
      for(const part of foot.children) part.visible=false
      const ankle=new T.Mesh(new T.CylinderGeometry(.049,.043,.22,12),new T.MeshLambertMaterial({color:skin}))
      ankle.position.set(0,.16,-.04)
      foot.add(ankle)
      foot.add(shoe)
      shoe.rotation.x=-Math.PI/2
      shoe.position.set(0,.006,-.07)
      shoe.scale.setScalar(1.65)
    }
    const bare=joint(feet,'foot_L')
    const bareLeg=new T.Mesh(new T.CylinderGeometry(.047,.043,.23,12),new T.MeshLambertMaterial({color:skin}))
    bareLeg.position.set(.06,.08,-.07)
    bare.add(bareLeg)
    this.reset()
  }

  reset(){
    this.report=this.item=this.dad=this.tugged=this.loose=false
    this.pose='idle'
    this.child.showExtra('bareFoot',true)
    this.child.root.visible=this.truth==='married'
    this.shoe.root.visible=false
    this.shoe.rig.rotation.set(0,0,0)
    for(const side of ['R','L']){
      const arm=joint(this.groom.rig,'upperArm_'+side)
      arm.scale.y=joint(this.groom.rig,'forearm_'+side).scale.y=1
      arm.position.x=side==='R'?-.235:.235
    }
    this.ribbon.group.visible=this.truth!=='engaged'
    this.ribbon.strip.scale.x=1
    this.ribbon.strip.position.z=0
    this.wifeRibbon.group.visible=this.truth==='newlywed'
    this.folded.visible=this.truth==='engaged'
    for(const shoe of this.shoes) joint(shoe,'lace').visible=false
  }

  setTruth(truth:string,confessed:boolean){
    if(this.truth!==truth){
      this.truth=truth
      this.reset()
    }
    this.confessed=confessed
  }

  present(item:string){
    this.item=item==='kidShoe'
    if(!item) this.finish()
  }

  finish(){
    this.pose='idle'
    this.dad=this.tugged=false
    this.loose=this.confessed
  }

  act(actor:Actor,gesture:Gesture,time:number){
    this.actor=actor
    this.pose=gesture
    this.start=time
    if(gesture==='raiseShoe') this.shoeStart=time
    if(gesture==='callDad') this.dad=true
    if(gesture==='tugHem') this.tugged=true
    if(gesture==='dropBow') this.loose=true
    if(actor.member.id==='aaron') this.dad=false
  }

  private knot(drop:number){
    const {flower}=this.ribbon
    flower.rotation.z=-drop*.82
    flower.position.y=.99-drop*.16
    flower.scale.set(1-.32*drop,1-.23*drop,1)
  }

  update(time:number){
    const {groom,child,shoe,wife}=this
    const p=this.actor?.progress(time)??0
    const pose=this.pose
    const active=this.actor?.gesture===pose
    const pull=pose==='pullRibbon'&&active?wave(p):0
    const drop=pose==='dropBow'&&active?smooth(p,.1,.8):Number(this.confessed||this.loose)
    this.knot(drop)
    this.ribbon.flower.position.z=.315+.084*pull
    if(this.folded.visible) hold(groom,this.folded,.85,.35)
    if(this.report) return
    if(this.truth!=='married'){
      child.root.visible=shoe.root.visible=false
      const gap=this.truth==='newlywed'?.55:.82
      groom.root.position.x=gap
      wife.root.position.x=-gap
      return
    }
    child.root.visible=true
    const peek=pose==='callDad'&&active?smooth(p,0,.22)*(1-smooth(p,.75,1)):0
    const tug=this.tugged?(pose==='tugHem'?smooth((time-this.start)/2.4,0,.67):1):0
    child.root.position.set(-.45+.46*peek+.73*tug,0,-.57+.6*peek+.83*tug)
    child.root.rotation.y=.04+.55*tug
    child.head.rotation.y=.18+.28*peek+.52*tug
    child.head.rotation.x=-.22-.3*tug
    if(peek>.1){
      for(const part of child.head.children){
        if(part.name.startsWith('mouth_')) part.visible=part.name==='mouth_open'
      }
      joint(child.head,'mouth_open').visible=true
      joint(child.head,'mouth_open').scale.y=.8+.3*Math.sin(time*12)
    }
    if(tug){
      child.walk=tug===1?0:tug*4
      const hem=groom.rig.localToWorld(vector(-.32,.48,.16))
      reach(child,'L',hem,tug)
      if(pose==='tugHem'){
        child.head.rotation.x=-.54
        reach(child,'R',child.root.localToWorld(vector(-.09,.23,.12)),tug)
      }
    }else child.walk=0
    if(pull){
      const flower=this.ribbon.flower
      reach(groom,'R',flower.localToWorld(vector(-.12,0,0)),smooth(pull,0,.6))
    }
    if(pose==='avoidEyes'){
      groom.head.rotation.y=.94*smooth((time-this.start)/2.7,.05,.8)
      groom.head.rotation.x=.13
    }
    const take=pose==='takeShoe'&&active
    const lift=pose==='raiseShoe'&&active
    if(take) groom.root.rotation.y=-.12-1.19*wave(p)
    const showing=this.item&&!this.tugged&&pose!=='dropBow'&&pose!=='sweat'
    shoe.root.visible=take||showing||!shoe.removed
    joint(shoe.rig,'holder').visible=take||showing
    shoe.rig.scale.setScalar(1)
    shoe.root.rotation.set(0,0,0)
    if(take||showing){
      const back=groom.rig.localToWorld(vector(.08,.735,-.37))
      const front=vector(groom.root.position.x-.38,1.12,.71)
      const point=take?back.lerp(front,smooth(p,.22,.62)):vector(this.target?.root.position.x??groom.root.position.x,1.05,.74)
      if(lift) point.y+=.12*smooth(p,0,.25)
      shoe.root.position.copy(point)
      shoe.root.rotation.set(.03,Math.PI,0)
      shoe.rig.rotation.y=showing?Math.PI*smooth(time-this.shoeStart,.7,1.5):0
      if(take) shoe.rig.rotation.y=Math.PI*smooth(p,.55,.88)
      if(showing&&!lift) shoe.rig.rotation.y=Math.PI*(.5+.5*Math.cos(time*2))
      if(showing) shoe.rig.scale.setScalar(1.25)
      if(take) joint(shoe.rig,'holder').visible=p>.24
    }else{
      shoe.root.position.copy(groom.rig.localToWorld(vector(.08,.735,-.368)))
      shoe.root.rotation.copy(groom.root.rotation)
      shoe.rig.rotation.set(0,0,-.18)
    }
  }

  view(selected:Actor|undefined,part:FocusPart,portrait:boolean){
    const {groom,child,wife,shoe}=this
    if(selected===this.actors.get('judge')) return
    this.target=selected
    const visible=new Set<Actor>()
    const target=vector(0,1.1,0)
    const direction=vector(0,.14,1)
    let span=portrait?3.85:5.7,height=2.55
    if(!selected){
      for(const a of this.actors.values()) if(a.member.spot!=='offstage'&&a.member.id!=='judge') visible.add(a)
      target.x=-.48
      if(this.truth!=='married') visible.delete(child)
      if(portrait) span=4.26
    }else{
      visible.add(selected)
      target.copy(selected.root.position)
      target.y=part==='whole'?1.03:1.48
      span=1.55
      height=part==='whole'?2.4:1.28
      if(selected===child){
        target.y=.78
        target.x=-.61
        target.z=-.24
        visible.add(wife)
        direction.x=.32
        span=1.45
        height=1.76
      }
      if(selected===groom&&part==='whole'){
        target.y=1.15
        height=2.17
      }
      if(this.dad||this.tugged){
        visible.delete(wife)
        visible.add(child)
        visible.add(groom)
        target.set(this.tugged?.66:.35,1.04,0)
        span=this.tugged?1.86:2.52
        height=2.41
        direction.x=.12
      }
      if(this.pose==='takeShoe'){
        target.set(.83,1.04,0)
        direction.x=.23
        span=1.86
        height=2.37
      }
      if(this.item&&!this.tugged&&this.pose!=='dropBow'&&this.pose!=='sweat'){
        target.copy(shoe.root.position)
        target.z=.74
        target.y=1.15
        span=.49
        height=.55
        visible.clear()
        visible.add(shoe)
        direction.y=.05
      }
    }
    return {visible,target,direction,span,height}
  }

  showReport(){
    this.reset()
    this.report=true
    this.child.showExtra('bareFoot',false)
    for(const shoe of this.shoes) joint(shoe,'lace').visible=true
    this.ribbon.group.visible=false
    this.groom.root.position.x=1.52
    this.wife.root.position.x=.43
    this.child.root.position.x=-.48
    this.actors.get('aaron')!.root.position.x=-1.57
  }

  ending(shot:Shot,stand:(id:string,x:number,z?:number,yaw?:number)=>Actor){
    const kind=shot.do
    if(!['untieRibbon','tieShoes','farewell','newLaces','ribbonLine','carryChild','weddingPair','betrothed'].includes(kind)) return
    const {groom,child,wife}=this
    const frame={span:3.3,height:2.6,level:1.06,center:0,tilt:.13,contact:(_p:number)=>{}}
    this.reset()
    this.knot(0)
    this.ribbon.group.visible=kind==='weddingPair'||kind==='untieRibbon'||kind==='carryChild'
    this.wifeRibbon.group.visible=kind==='weddingPair'
    this.folded.visible=kind==='betrothed'||kind==='untieRibbon'
    this.child.root.visible=false
    const laces=(value:boolean)=>{
      child.showExtra('bareFoot',!value)
      for(const shoe of this.shoes) joint(shoe,'lace').visible=value
    }
    if(kind==='untieRibbon'){
      stand('groom',0)
      frame.span=1.65
      frame.height=1.83
      frame.level=1.32
      frame.contact=p=>{
        const take=smooth(p,0,.45)
        this.knot(take)
        this.ribbon.group.visible=p<.55
        this.ribbon.strip.scale.x=1-.32*take
        this.ribbon.strip.position.z=.08*take
        this.ribbon.flower.position.z=.315+.075*take
        this.folded.visible=p>=.55
        hold(groom,this.folded,1.02-.2*smooth(p,.5,1),.35,take)
        groom.head.rotation.x=.32
      }
    }else if(kind==='tieShoes'){
      stand('groom',-.42,0,.46)
      stand('child',.3,.64,-.26)
      frame.span=2.45
      frame.height=2.42
      frame.level=.85
      frame.tilt=.2
      const bands=[foldedRibbon(),foldedRibbon()]
      for(const band of bands){
        band.name='endingWedding'
        band.scale.set(.55,.55,.48)
        groom.root.add(band)
      }
      frame.contact=p=>{
        const down=smooth(p,.12,.49)
        const release=smooth(p,.66,.86)
        groom.sit(down)
        groom.rig.rotation.x=.32*down
        groom.rig.position.y+=.035*down
        groom.rig.position.z=-.17*down
        groom.head.rotation.x=.21*down
        groom.head.position.y=1.19-.08*down
        child.head.rotation.x=.42
        child.head.rotation.y=-.35
        laces(p>.52)
        for(const [i,band] of bands.entries()){
          const side=i?'L':'R'
          const point=this.shoes[i].localToWorld(vector(0,.025,.05))
          const hand=groom.rig.localToWorld(vector(i?.105:-.105,.9,.36))
          hand.x+=(i?1:-1)*.14*smooth(p,.06,.24)
          const target=hand.lerp(point,down)
          target.lerp(groom.rig.localToWorld(vector(i?.29:-.29,1.02,.24)),release)
          const shoulder=joint(groom.rig,'upperArm_'+side)
          const offset=groom.rig.worldToLocal(target.clone()).sub(shoulder.position)
          const stretch=Math.max(1,offset.length()/.43)
          const fore=joint(groom.rig,'forearm_'+side)
          shoulder.scale.y=fore.scale.y=Math.sqrt(stretch)
          reach(groom,side,target,1)
          band.position.copy(groom.root.worldToLocal(grip(groom,side)))
          band.visible=p<.58
        }
      }
    }else if(kind==='farewell'||kind==='carryChild'){
      const leaving=kind==='farewell'?groom:wife
      const staying=kind==='farewell'?wife:groom
      const side=kind==='farewell'?1:-1
      stand(leaving.member.id,side*.91,0,side*1.17)
      stand(staying.member.id,-side*.91,0,side*.16)
      stand('child',0,.16)
      const pack=backpack(leaving)
      pack.name='endingWedding'
      frame.span=4.16
      frame.height=2.9
      if(kind==='farewell'){
        laces(true)
        frame.contact=p=>{
          leaving.root.position.set(.91+.73*p,0,-1.64*p)
          leaving.walk=p===1?0:6*p
          leaving.head.rotation.y=-.36
          for(const actor of [wife,child]){
            const arm=joint(actor.rig,'upperArm_L')
            arm.rotation.z=1.97+.24*Math.sin(p*22)
            arm.rotation.x=-.36
            actor.head.rotation.y=.47
          }
        }
      }else{
        const load=chores()
        load.name='endingWedding'
        load.position.set(0,.68,.21)
        groom.rig.add(load)
        child.setMood('cry',0)
        frame.contact=p=>{
          leaving.root.position.set(-.91-.73*p,0,-1.64*p)
          leaving.walk=p===1?0:p*6
          groom.rig.rotation.z=.13*Math.sin(p*22)
          groom.head.rotation.x=-.17
          groom.head.rotation.y=.38
          child.root.position.copy(groom.rig.localToWorld(vector(-.23,.42,.46)))
          child.root.rotation.y=-.22
          child.head.rotation.x=.12
          for(const side of ['R','L']){
            const point=child.root.localToWorld(vector(side==='L'?.12:-.12,.19,.02))
            reach(groom,side,point,1)
          }
        }
      }
    }else if(kind==='newLaces'){
      stand('aaron',-.61)
      stand('child',.5,.1)
      laces(true)
      frame.span=2.54
      frame.contact=()=>{child.head.rotation.x=.75}
    }else if(kind==='ribbonLine'){
      for(const [i,id] of shot.who.entries()){
        const elder=stand(id,(i-1)*1.07,i===1?.14:-.13)
        elder.setMood('smug',0)
      }
      frame.span=3.65
      frame.contact=p=>{
        for(const [i,id] of shot.who.entries()){
          const elder=this.actors.get(id)!
          joint(elder.rig,'upperArm_R').rotation.x=-.82*wave(p)
          elder.head.rotation.x=-.09+.08*Math.sin(p*10+i)
        }
      }
    }else if(kind==='weddingPair'||kind==='betrothed'){
      const gap=kind==='weddingPair'?.52:.77
      const center=shot.who.length===3?.53:0
      stand('groom',center+gap,0,-.14)
      stand('wife',center-gap,0,.18)
      if(shot.who.length===3) stand('aaron',-1.33)
      frame.span=shot.who.length===3?4.05:2.65
      frame.contact=()=>{
        if(kind==='betrothed') hold(groom,this.folded,.9,.36)
        else{
          groom.head.rotation.y=-.29
          wife.head.rotation.y=.28
        }
      }
    }
    return frame
  }
}
