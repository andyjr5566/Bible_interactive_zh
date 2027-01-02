import { potteryPose } from './pottery'
import * as T from 'three'
import { bake, ball, joint, model, sides, vector, type Models } from './models'
import { secondCloak, seatedRobe, seatedShoulder, sizes, bucket, tether, bedding } from './handmade'
import { leanAngle, panSides, stoneRadius, waistBag } from './weights'
import { prop, grip, reach } from './props'
import type { CastMember, Gesture, Mood, Spot } from './contract'

const expressions = {
  calm:[.07,0,1.2,0,0,'flat',0],
  smug:[.45,.001,.31,.033,-.007,'smile',-.19],
  guilty:[-.59,.015,.89,-.048,-.012,'frown',.16],
  angry:[.66,-.014,.24,0,-.009,'open',-.06],
  cry:[-.64,.021,.32,0,-.025,'wail',-.15],
  shock:[0,.05,1.52,0,.005,'round',.065],
  tired:[-.14,-.02,-.025,.025,-.026,'flat',.22]
} as const

export const places:Record<Spot,[number,number,number]> = {
  judge:[-3.93,0,-1.45],left:[-.86,0,0],right:[.94,0,0],
  leftBack:[-2.16,0,-1.82],rightBack:[3.17,0,-.5],center:[0,0,-1.36],
  queue:[2.43,0,-2.12],offstage:[6,0,-1]
}
const retreatDuration=2.65
const duration:Partial<Record<Gesture,number>>={nap:2.4,flip:2.7,liftPad:2.6,raiseCloth:1.2,fakeSleep:2.5,peek:1.9,pullRibbon:1.8,takeShoe:3.3,callDad:1.8,avoidEyes:2.7,raiseShoe:3,tugHem:2.4,dropBow:1.95,pickChaff:2.7,pressGaze:2.8,rumble:1.6,petOx:2.5,fitTent:4.4,clang:1.3,pickHandle:1.7,guardBasin:1.2,revealBasin:3.3,veil:1.55,answer:.84,unveil:1.4,fitShard:2.7,tapPot:1.4,guardBack:1.65,guardSpoon:1.62,hideSpoon:1.65,tremble:3,bowTogether:1.75,halfStep:1.6,sneeze:1.22,pinEars:1.65,chase:3.6,sitUp:2.3,yawn:1.6,doze:2,drink:2.15,worn:1.65,drape:2.4,wobble:1.2,oath:3.5,stepBack:retreatDuration,turnBack:2.2,lick:1.45,lookAway:1.65,sweat:1.15}
const {sin,PI}=Math
export const clamp=(x:number)=>Math.min(1,Math.max(0,x))
export const ease=(x:number)=>1-(1-clamp(x))**3
const mix=T.MathUtils.lerp
const water=new T.MeshPhongMaterial({color:0x89eaff,specular:0xffffff,shininess:60})
const gold=new T.MeshBasicMaterial({color:0xffd170,transparent:true,opacity:1,side:T.DoubleSide})
const ring=new T.RingGeometry(.78,1,48)
const shell=new T.SphereGeometry(1,10,8)
const invisible=new T.MeshBasicMaterial({visible:false})

export class Actor {
  enabled=true
  removed=false
  root=new T.Group()
  spacing=vector()
  rig:T.Object3D
  head:T.Object3D
  hit=new T.Mesh(shell,invisible)
  halo=new T.Mesh(ring,gold)
  mood:Mood='calm'
  private previous=expressions.calm as readonly (number|string)[]
  private changed=-1
  gesture:Gesture='idle'
  private start=0
  readonly props=new Map<string,T.Group>()
  private wornCloak=false
  handSide(){
    const look=this.member.look
    return look.kind==='person'&&look.extras?.some(item=>['staff','board','grass'].includes(item))?'L':'R'
  }
  prop(name:'cup'|'cloak'|'pen'){
    let item=this.props.get(name)
    if(!item){
      item=prop(name)
      this.rig.add(item)
      this.props.set(name,item)
    }
    return item
  }
  progress(time:number){return clamp((time-this.start)/(duration[this.gesture]??.84))}
  private warmth=0
  private toward=0
  warm(amount:number,toward:number){
    this.warmth=amount
    this.toward=toward
    this.huddle()
  }
  wear(){this.wornCloak=true}

  private huddle(){
    const relaxed=this.warmth
    this.head.position.set(0,1.145+.045*relaxed,.225-.035*relaxed)
    this.head.rotation.set(.26-.56*relaxed,this.toward*relaxed,0)
    for(const side of sides){
      const sign=side==='L'?1:-1
      const upper=joint(this.rig,'upperArm_'+side)
      upper.position.set(sign*(.205+.02*relaxed),1.035-.045*relaxed,.082)
      const hand=vector(sign*.098,.765+.018*relaxed,.377)
      reach(this,side,this.rig.localToWorld(hand),1,vector(sign,-.7,0))
    }
  }
  private retreat=vector()
  turn=0
  private finish?:()=>void
  private talking=false
  private talkDone?:()=>void
  private resting=new Map<T.Object3D,T.Euler>()
  private rightShoulder=0
  private phase:number
  yaw=0
  private baseY=0
  private sweatAt=-5
  walk=0
  pull=0
  feed=0
  reach=0
  arm='R'
  halfOath=false
  pant=0
  glance=0
  wet=false
  private splash=new T.Group()
  private sitting=0
  private bed?:ReturnType<typeof bedding>
  get lying(){return !!this.bed&&this.sitting>0}
  private seat?:T.Group
  private standingHeight=0
  private shoulderHeight=0
  private bucket?:T.Group
  private updateTether?:()=>void
  private bare=false
  private outerFit?:ReturnType<typeof secondCloak>
  get secondCloak(){return this.outerFit?.cloak}
  private body?:T.Object3D
  private hem?:T.Object3D
  private feet?:T.Object3D
  private wobbleLeg?:T.Mesh
  private legs?:T.Object3D
  private stones?:T.Object3D
  private lean=0
  private readonly standingScale:number
  private straightenAt?:number
  private tilt=0
  private tiltFrom=0
  private tiltAt=-2
  comparing=false
  readonly panOverrides=new Map<string,boolean>()
  carrying=0
  readonly loads=new Set<string>()
  readonly bags=new Map<string,T.Object3D>()
  constructor(models:Models,readonly member:CastMember,index:number){
    this.phase=index*1.71
    const {id,look,spot}=member
    this.rig=model(models,look)
    this.standingScale=this.rig.scale.y
    this.root.add(this.rig,this.hit,this.halo)
    this.head=joint(this.rig,'head')??this.rig
    this.halo.rotation.x=-PI/2
    this.halo.position.y=.014
    this.halo.scale.setScalar(.76)
    this.halo.visible=false
    this.root.visible=spot!=='offstage'
    this.root.position.fromArray(places[spot])
    if(look.kind==='person'){
      this.yaw=spot==='judge'?1.26:spot==='right'?-.39:spot==='left'?.42:-.51
      this.hit.scale.set(.59,1.04,.5)
      this.hit.position.y=.96
      if(look.body==='child'){
        this.hit.scale.set(.37,.67,.36)
        this.hit.position.y=.64
        this.halo.scale.setScalar(.54)
      }
      if(look.extras?.includes('secondCloak')){
        this.outerFit=secondCloak(this.rig,look)
      }
      this.rightShoulder=joint(this.rig,'upperArm_R').position.x
      this.body=joint(this.rig,'body_'+(look.body==='child'?'slim':look.body))
      this.hem=joint(this.rig,'raised')
      this.feet=joint(this.rig,'feet')
      this.legs=joint(this.rig,'crossed')
      this.stones=joint(this.rig,'stones')
      for(const part of [this.feet,this.legs,this.stones]){
        if(!part) continue
        this.root.add(part)
        part.scale.copy(this.rig.scale)
      }
      this.bare=!!this.feet
      if(this.feet){
        const leg=new T.Mesh(new T.CylinderGeometry(.065,.075,.5,10),new T.MeshLambertMaterial({color:look.skin}))
        leg.position.set(0,.2,0)
        leg.visible=false
        joint(this.feet,'foot_R').add(leg)
        this.wobbleLeg=leg
      }
      if(look.extras?.includes('waistBag')) this.rig.add(waistBag(look))
      if(look.pose==='lean'){
        this.lean=1
        for(const shoe of [...this.rig.children]){
          if(!shoe.name.startsWith('planted')) continue
          this.root.add(shoe)
          shoe.position.multiply(this.rig.scale)
          shoe.scale.multiply(this.rig.scale)
        }
      }
      this.sitting=look.pose&&look.pose!=='lean'?1:0
      if(look.pose==='lie'){
        this.bed=bedding(look,this.rig)
        this.root.add(this.bed.legs)
        this.bed.legs.scale.copy(this.rig.scale)
        this.yaw=0
      }
      for(const name of ['cup','pen','cloak'] as const){
        if(look.extras?.includes(name)) this.prop(name)
      }
      if(look.pose==='huddle'&&this.legs){
        this.legs.clear()
        const robe=new T.MeshLambertMaterial({color:look.robe})
        const skin=new T.MeshLambertMaterial({color:look.skin})
        for(const sign of [-1,1]){
          const leg=new T.Mesh(ball,robe)
          leg.name=sign<0?'shin_R':'shin_L'
          leg.scale.set(.138,.286,.138)
          leg.position.set(sign*.124,.31,.275)
          leg.rotation.x=-.14
          const foot=new T.Mesh(ball,skin)
          foot.scale.set(.092,.065,.157)
          foot.position.set(sign*.126,.071,.38)
          const thigh=new T.Mesh(ball,robe)
          thigh.scale.set(.145,.135,.29)
          thigh.position.set(sign*.124,.22,.09)
          thigh.rotation.x=-.61
          this.legs.add(thigh,leg,foot)
        }
      }
      if(look.extras?.includes('bucket')){
        this.bucket=bucket()
        this.rig.add(this.bucket)
      }
      this.posture()
      if(id==='judge'){
        this.root.position.set(-2.23,.43,2.15)
        this.yaw=2.05
        this.rig.scale.y=.82
        const legs=new T.Group()
        this.rig.add(legs)
        const robe=new T.MeshLambertMaterial({color:look.robe})

        const skin=new T.MeshLambertMaterial({color:look.skin})
        const fold=(material:T.Material,x:number,y:number,z:number,w:number,h:number,d:number)=>{
          const mesh=new T.Mesh(ball,material)
          mesh.position.set(x,y,z)
          mesh.scale.set(w,h,d)
          legs.add(mesh)
          return mesh
        }
        for(const s of [-1,1]){
          const x=s*.145
          fold(robe,x,.155,.27,.19,.17,.38).rotation.x=.22
          fold(robe,x,.13,.55,.177,.21,.18)
          fold(robe,x,-.12,.565,.155,.26,.154)
          fold(skin,x,-.422,.68,.092,.055,.161)

        }
        bake(legs)
        for(const s of [-1,1]){
          const sandal=joint(models.details,'shoe').clone()
          sandal.position.set(s*.145,-.506,.68)
          bake(sandal)
          legs.add(sandal)
        }
        this.head.add(this.splash)
        for(const x of [-.19,-.06,.12,.21]){
          const drop=new T.Mesh(ball,water)
          drop.position.set(x,.23+x*.58,.245-Math.abs(x)*.23)
          drop.scale.set(.022,.085,.02)
          this.splash.add(drop)
        }
        const tuft=new T.Mesh(ball,new T.MeshLambertMaterial({color:look.hairColor}))
        tuft.position.set(.09,.64,.08)
        tuft.rotation.z=-.55
        tuft.scale.set(.048,.14,.052)
        this.splash.add(tuft)
        this.splash.visible=false
      }
      for(const side of sides){
        const tear=joint(this.rig,'tear_'+side)
        const stream=new T.Mesh(ball,water)
        stream.position.set(0,-.09,-.014)
        stream.scale.set(.017,.12,.016)
        tear.add(stream)
        for(const name of ['upperArm_','forearm_']){
          const arm=joint(this.rig,name+side)
          if(look.extras?.includes('patches')){
            arm.rotation.x=name==='upperArm_'?-.51:-.85
            arm.rotation.z=0
          }
          this.resting.set(arm,arm.rotation.clone())
        }
      }
    } else if(look.kind==='animal'){
      if(look.model==='ox'&&look.tethered) this.updateTether=tether(this.head,this.root)
      this.yaw=look.dead?-.91:.16
      if(look.model==='donkey'){
        this.yaw=look.dead?PI/2:.32
      }else if(look.dead) this.rig.scale.setScalar(.76)
      this.hit.scale.set(look.dead?1.24:.88,look.dead?.56:.96,look.dead?.8:1.32)
      this.hit.position.y=look.dead?.52:.93
      this.halo.scale.set(1.04,1.53,1)
      if(look.model==='donkey'&&!look.dead){
        this.hit.scale.set(.55,.84,.9)
        this.hit.position.y=.81
        this.halo.scale.set(.66,1,1)
      }
      if(look.fakeEars&&!look.dead){
        this.hit.scale.y=1.28
        this.hit.position.y=1.24
      }
      if(look.dead){
        this.rig.updateWorldMatrix(true,true)
        const worldBox=new T.Box3().setFromObject(this.rig)
        const inverseRoot=this.root.matrixWorld.clone().invert()
        const box=new T.Box3()
        for(let x=0;x<2;x++) for(let y=0;y<2;y++) for(let z=0;z<2;z++){
          box.expandByPoint(vector(
            x?worldBox.max.x:worldBox.min.x,
            y?worldBox.max.y:worldBox.min.y,
            z?worldBox.max.z:worldBox.min.z
          ).applyMatrix4(inverseRoot))
        }
        const center=box.getCenter(vector())
        const half=box.getSize(vector()).multiplyScalar(.5)
        this.hit.position.x=center.x
        this.hit.position.z=center.z
        this.hit.scale.x=half.x
        this.hit.scale.z=half.z
        this.hit.position.y=center.y
        this.hit.scale.y=half.y
        this.halo.position.x=center.x
        this.halo.position.z=center.z
        this.halo.scale.set(half.x+.18,half.z+.18,1)
      }
    } else {
      this.hit.scale.set(.37,.24,.26)
      this.halo.scale.setScalar(.36)
      const size=sizes[look.model]
      if(size){
        const [radius,height]=size
        this.hit.scale.set(radius,height/2,radius)
        this.hit.position.y=height/2
        this.halo.scale.setScalar(radius+.06)
      }
      if(look.model==='tornTent'){
        this.hit.scale.set(1.34,1.28,.12)
        this.hit.position.y=1.28
        this.halo.scale.set(1.34,.28,1)
      }
      if(look.model==='brokenPot'||look.model==='cookingPot'){
        this.hit.scale.set(.68,.39,.68)
        this.hit.position.y=.39
        this.halo.scale.setScalar(.78)
      }
      if(look.model==='mound'){
        this.hit.scale.set(1.04,.93,.86)
        this.hit.position.y=.93
        this.halo.scale.set(1.15,1.05,1)
      }
      if(look.model==='tugCoat'){
        this.hit.position.y=.76
        this.hit.scale.set(.62,.64,.12)
      }
      if(look.model==='peg'||look.model==='yarn'){
        this.hit.scale.set(.14,.14,.1)
        this.hit.position.y=0
      }
      if(look.model==='weightStone'){
        const r=stoneRadius(look.size)
        this.hit.scale.setScalar(r)
        this.hit.position.y=r
        this.halo.scale.setScalar(r+.04)
      }
      if(look.model==='scale'){
        this.tilt=this.tiltFrom=look.tilt==='left'?1:look.tilt==='right'?-1:0
        this.hit.scale.set(.91,.86,.59)
        this.hit.position.y=.86
        this.halo.scale.setScalar(.97)
      }
      if(look.model==='mat'||look.model==='prints'||look.model==='shovel'||look.model==='ears'){
        const depth=look.model==='mat'?1.27:look.model==='shovel'?.79:.55
        this.hit.scale.z=depth
        this.halo.scale.y=depth+.08
        if(look.model==='shovel'&&look.heldBy){
          this.hit.scale.set(.2,.8,.18)
          this.hit.position.y=0
        }
      }
      if(look.model==='sackHoles'||look.model==='date'){
        this.hit.scale.z=look.model==='sackHoles'?.69:.028
        this.halo.scale.y=this.hit.scale.z+.06
        if(look.model==='date') this.halo.position.y=.004
      }
      if(look.model==='shoe'){
        this.hit.scale.set(.24,.12,.24)
        this.hit.position.y=.07
        this.halo.scale.setScalar(.22)
      }
      if(look.model==='wheatSacks'){
        this.hit.scale.set(.77,.52,.52)
        this.hit.position.y=.48
        this.halo.scale.set(.82,.59,1)
      }
      if(look.model==='sacks'){
        for(const side of sides) this.bags.set(side,joint(this.rig,'bag_'+side))
        this.hit.scale.set(.68,.49,.34)
        this.hit.position.y=.48
        this.halo.scale.set(.77,.48,1)
      }
    }
    this.baseY=this.rig.position.y
    this.root.rotation.y=this.yaw
  }

  clearEndingProps(){
    const props=['endingWedding','endingOx','endingBasin','endingPottery','endingStone','endingScale','endingBeans','endingWeight','endingPour']
    for(const name of props){
      const items=name==='endingWedding'?this.root.getObjectsByProperty('name',name):[this.root.getObjectByName(name)]
      for(const item of items){
        if(!item) continue
        const geometries=new Set<T.BufferGeometry>()
        const materials=new Set<T.Material>()
        item.traverse(part=>{
          if(part instanceof T.Mesh){
            geometries.add(part.geometry)
            if(name!=='endingOx'||!part.material.vertexColors) materials.add(part.material)
          }
        })
        for(const geometry of geometries) geometry.dispose()
        for(const material of materials) material.dispose()
        item.removeFromParent()
      }
    }
  }

  showExtra(name:string,visible:boolean,time=0){
    const look=this.member.look
    if(look.kind==='animal'&&look.muzzle&&name==='chaff'){
      joint(this.rig,'hoofChaff').visible=visible
      return
    }
    if(look.kind==='thing'&&look.model==='scale'){
      if(name==='left'||name==='right') this.panOverrides.set(name,visible)
      if(name==='compare'){
        this.comparing=!visible
        this.panOverrides.clear()
        if(visible) this.setTilt(look.tilt,time)
      }
      if(name==='tiltLeft'||name==='tiltRight'){
        this.setTilt(visible?'level':name==='tiltLeft'?'left':'right',time)
      }
    }
    if(look.kind==='person'){
      if(name==='waistBag'){
        const bag=this.rig.getObjectByName(name)
        if(bag){
          bag.scale.set(visible?1:.76,visible?1:.65,visible?1:.22)
          bag.position.z=visible?(look.body==='round'?.23:.16):.16
        }
      }
      if(name==='lean'&&look.pose==='lean'){
        if(visible){
          this.lean=1
          this.straightenAt=undefined
        }else if(this.lean&&this.straightenAt===undefined) this.straightenAt=time
      }
    }
    if(name==='strap'&&this.member.look.kind==='thing'&&this.member.look.model==='sacks'){
      const bag=this.bags.get('L')!
      joint(bag,'strap').visible=visible
      joint(bag,'openBag').visible=!visible
      for(const part of bag.children) if(part instanceof T.Mesh) part.visible=visible
    }
    if(name==='shard'||name==='spoon'){
      const extra=this.rig.getObjectByName(name)
      if(extra) extra.visible=visible
    }
    if(name==='mud') this.rig.traverse(part=>{if(part.name==='mud') part.visible=visible})
    if(['legs','cover','bread','purse','fakeEars','sandal'].includes(name)){
      const extra=this.rig.getObjectByName(name)
      if(extra) extra.visible=visible
    }
    if(name==='secondCloak'&&this.secondCloak) this.secondCloak.visible=visible
    if(name==='handWraps') this.rig.traverse(part=>{if(part.name===name) part.visible=visible})
    if(this.member.look.kind!=='person') return
    if(name==='bareFoot'&&this.feet){
      this.bare=visible
      this.posture()
    }
    if(name==='cup'||name==='pen'||name==='cloak') this.prop(name).visible=visible
    if(name==='stones'&&this.stones) this.stones.visible=visible
    if(name==='knot'){
      const knot=joint(this.rig,'knot')
      if(knot) knot.visible=visible
    }
  }

  private setTilt(side:'left'|'right'|'level'|undefined,time:number){
    const next=side==='left'?1:side==='right'?-1:0
    if(this.tilt===next) return
    this.tiltFrom=joint(this.rig,'beam').rotation.z/leanAngle
    this.tilt=next
    this.tiltAt=time
  }

  sit(amount=1){
    const {look}=this.member
    if(look.kind!=='person') return
    if((!look.pose||look.pose==='lean')&&!this.seat){
      this.seat=seatedRobe(look)
      this.seat.scale.copy(this.rig.scale)
      this.root.add(this.seat)
      this.standingHeight=this.head.position.y
      this.shoulderHeight=joint(this.rig,'upperArm_R').position.y
    }
    this.sitting=amount
    this.posture()
  }
  stand(progress:number){
    if(!this.sitting) return
    this.sitting=1-progress
    this.posture()
  }

  restHandsOnKnees(){
    if(this.seat&&this.sitting){
      for(const side of sides){
        const knee=joint(this.seat,'knee_'+side)
        const target=knee.localToWorld(vector(0,.95,0))
        reach(this,side,target,this.sitting)
      }
    }
  }

  private posture(){
    const {look}=this.member
    if(this.seat&&look.kind==='person'){
      const amount=this.sitting
      const seated=amount>0
      const scale=this.rig.scale.y
      const headHeight=look.body==='old'?.51:look.body==='slim'?.66:.6
      const shoulder=seatedShoulder(look)
      this.baseY=(headHeight-this.standingHeight)*amount*scale
      this.rig.position.y=this.baseY
      this.seat.visible=seated
      if(!seated) this.seat.position.set(0,0,0)
      this.seat.scale.y=scale*mix(this.shoulderHeight/shoulder,1,amount)
      this.seat.scale.z=this.rig.scale.z*mix(.55,1,amount)
      if(this.body) this.body.visible=!seated&&!this.hem
      if(this.hem) this.hem.visible=!seated
      if(look.pose==='lean'){
        for(const shoe of this.root.children) if(shoe.name.startsWith('planted')) shoe.visible=!seated
        if(this.hem){
          this.hem.visible=true
          this.hem.scale.y=seated?.58:.85
          this.hem.position.y=seated?this.standingHeight*.42:.2
          if(this.body) this.body.visible=false
        }
      }
      if(this.feet) this.feet.visible=!seated
      // The standing robe is baked into the rig mesh for people without a separate hem.
      if(!this.hem){
        const robe=this.rig.children.find(child=>child instanceof T.Mesh)
        if(robe) robe.visible=!seated
      }
      for(const side of sides){
        const upper=joint(this.rig,'upperArm_'+side)
        upper.position.y=mix(this.shoulderHeight,shoulder,amount)-this.baseY/scale
      }
      this.hit.position.y=mix(.96,.55,amount)*scale
      this.hit.scale.y=mix(1.04,.58,amount)*scale
      return
    }
    if(!this.hem||!this.body) return
    const seated=this.sitting>0
    this.body.visible=!this.feet&&!seated
    this.hem.visible=!this.body.visible
    const shod=this.feet&&!this.bare
    this.hem.scale.y=(shod?.93:.85)-.18*this.sitting
    this.hem.position.y=(this.bare?.29:shod?.14:.2)+.24*this.sitting
    if(this.member.look.kind==='person'&&this.member.look.hair==='scarf'&&!this.feet){
      this.hem.visible=true
      this.body.visible=false
      this.hem.scale.y=1-.33*this.sitting
      this.hem.position.y=.43*this.sitting
    }
    if(this.feet){
      this.feet.visible=!seated
      joint(this.feet,'foot_L').visible=this.bare
      joint(this.feet,'shodLeft').visible=!this.bare
      joint(this.feet,'foot_R').position.z=this.bare?.065:.215
      joint(this.feet,'foot_R').position.x=this.bare?-.106:-.19
      joint(this.feet,'shodLeft').position.set(.19,0,.215)
    }
    if(this.bed){
      this.bed.legs.visible=this.bed.torso.visible=seated
      this.hem.visible=!seated&&!this.body.visible
      if(this.legs) this.legs.visible=false
      this.rig.rotation.x=0
      this.head.position.z=look.kind==='person'&&look.body==='old'?.21:0
      this.rig.position.z=0
      this.hit.scale.z=.5*this.rig.scale.z
      this.hit.position.z=0
      this.hit.position.y=.96*this.rig.scale.y
      this.hit.scale.y=1.04*this.rig.scale.y
      this.halo.scale.y=this.halo.scale.x
      this.baseY=0
      this.rig.position.y=0
      return
    }
    if(this.legs){
      this.legs.visible=seated
      this.legs.scale.z=this.rig.scale.z*this.sitting
      this.hit.position.y=(1.04-.23*this.sitting)*this.rig.scale.y
      this.hit.scale.y=(1.04-.25*this.sitting)*this.rig.scale.y
    }
    this.baseY=-.43*this.sitting*this.rig.scale.y
    this.rig.position.y=this.baseY
  }

  watch(point:T.Vector3){
    const look=this.member.look
    if(look.kind==='thing'||look.kind==='animal'&&look.dead) return
    const direction=this.rig.worldToLocal(point.clone()).sub(this.head.position)
    const angle=Math.atan2(direction.x,direction.z)
    this.head.rotation.y+=T.MathUtils.clamp(angle,-.76,.76)
    for(const side of sides){
      const pupil=joint(this.head,'pupil_'+side)
      pupil.position.x=T.MathUtils.clamp(angle*.048,-.042,.042)
      if(look.kind==='person') pupil.position.z=.054-3*pupil.position.x**2
    }
  }

  presentRope(){
    for(const side of sides){
      const upper=joint(this.rig,'upperArm_'+side)
      upper.rotation.set(-.65,side==='L'?-.25:.25,0)
      joint(this.rig,'forearm_'+side).rotation.x=-1.02
    }
    this.head.rotation.x=.09
    for(const child of this.head.children){
      if(child.name.startsWith('mouth_')) child.visible=child.name==='mouth_frown'
    }
  }

  setMood(mood:Mood,t:number){
    if(this.mood===mood) return
    this.previous=expressions[this.mood]
    this.mood=mood
    this.changed=t
    if(mood==='guilty') this.sweatAt=t
  }
  act(gesture:Gesture,t:number){
    if(gesture==='talk'){
      this.endTalk()
      this.talking=true
      return new Promise<void>(resolve=>this.talkDone=resolve)
    }
    this.stop()
    this.gesture=gesture
    if(this.member.look.kind==='person'){
      if(gesture==='drink') this.prop('cup').visible=true
      if(gesture==='worn'){
        this.setMood('tired',t)
        this.prop('pen').visible=true
        const reed=joint(this.rig,'reed')
        if(reed) reed.visible=false
      }
      if(gesture==='drape'){
        this.prop('cloak').visible=true
        const staff=this.rig.getObjectByName('staff')
        if(staff) staff.visible=false
      }
    }
    if(gesture==='stepBack'){
      const {x,z}=this.root.position
      const side=x<0?-1:1
      const animal=this.member.look.kind==='animal'
      this.retreat.set(side*(animal?.3:.46),0,animal?-.55:z>1?.32:-.38)
      if(this.member.spot==='left'||this.member.spot==='right') this.retreat.z=.32
      if(this.member.spot==='queue') this.retreat.set(.58,0,.22)
      if(this.member.spot==='judge') this.retreat.set(-.45,0,.42)
      this.retreat.applyAxisAngle(vector(0,1,0),-this.yaw)
    }
    this.start=t
    if(gesture==='sweat'||gesture==='avoidEyes') this.sweatAt=t+(gesture==='avoidEyes'?1.1:0)
    if(gesture==='idle') return Promise.resolve()
    return new Promise<void>(resolve=>this.finish=resolve)
  }
  stop(){
    this.finish?.()
    this.finish=undefined
    if(this.gesture==='stepBack'){
      this.rig.position.set(0,this.baseY,0)
      this.rig.rotation.z=0
    }
    if(this.gesture==='halfStep'||this.gesture==='guardSpoon') this.walk=0
    this.gesture='idle'
  }
  endTalk(){
    this.talking=false
    this.talkDone?.()
    this.talkDone=undefined
  }
  settle(){
    this.stop()
    this.endTalk()
    this.changed=-1
    this.sweatAt=-5
  }

  update(t:number,night=false){
    const {look}=this.member
    const g=this.gesture
    if(this.shoulderRest){
      joint(this.rig,'upperArm_R').position.copy(this.shoulderRest)
      this.shoulderRest=undefined
    }
    const p=clamp((t-this.start)/(duration[g]??.84))
    const pulse=sin(p*PI)
    const local=t+this.phase
    if(p>=1) this.stop()
    this.halo.material.opacity=.82+.18*sin(t*3)
    if(look.kind==='thing'){
      if(look.model==='scale'){
        const p=clamp((t-this.tiltAt)/1.2)
        const angle=leanAngle*mix(this.tilt,this.tiltFrom,(1-p)**2*Math.cos(4*PI*p))
        joint(this.rig,'beam').rotation.z=angle
        for(const side of panSides) joint(this.rig,side).rotation.z=-angle
      }
      if(look.model==='wheatSacks') this.rig.children.forEach((part,i)=>{
        if(part.name==='steam') part.position.y=.92+.055*Math.sin(t*1.8+i)
      })
      if(look.model==='pot') this.rig.children.forEach((part,i)=>{
        if(part.name==='steam') part.rotation.z=.12*sin(t*1.6+i)
      })
      return
    }
    if(look.kind==='animal'&&look.dead) return
    const turn=g==='turnBack'?ease(p*4.4)*ease((1-p)*4.4):0
    this.turn=turn
    this.root.rotation.y=this.yaw+(g==='turnBack'&&this.rig.getObjectByName('wovenSash')?-.9:PI+.35)*turn
    const retreat=g==='stepBack'
    const hops=clamp(p*retreatDuration/.84)*3
    const returnWalk=clamp((p*retreatDuration-1.84)/.81)
    const back=retreat?(Math.floor(hops)+ease(hops%1))/3-ease(returnWalk):0
    const step=retreat?sin((hops+returnWalk*4)*PI):sin(this.walk*PI)
    this.rig.position.copy(this.retreat).multiplyScalar(back)
    this.rig.position.y=this.baseY+Math.abs(step)*(retreat&&hops<3?.17:.075)
    this.rig.rotation.z=step*.075
    const nod=g==='nod'?sin(p*PI*4)*.21*pulse:0
    const shake=g==='shake'?sin(p*PI*5)*.39*pulse:0
    if(look.kind==='animal'){
      const lick=g==='lick'?pulse:0
      const away=g==='lookAway'?ease(p*2.4)*ease((1-p)*4):0
      this.head.rotation.set(.05*sin(local*1.7)+nod+.56*this.feed-.24*lick-back*.42,
        shake+away*1.12-lick*.45,lick*.26*sin(p*PI*3))
      this.head.position.y=(look.model==='donkey'?1.19:1.03)-.23*this.feed
      joint(this.rig,'tail').rotation.z=sin(local*3.1)*.56
      const jaw=joint(this.rig,'jaw')
      jaw.rotation.x=.07+.06*sin(local*4)+(g==='moo'||g==='bite'?pulse*.5:0)+lick*.33
      const tongue=joint(this.rig,'tongue')
      tongue.visible=lick>.04
      tongue.scale.set(1,1,1+lick*2.9)
      tongue.rotation.x=-lick*.71
      tongue.rotation.y=lick*.55*sin(p*PI*3)
      for(const side of sides){
        const s=side==='L'?1:-1
        joint(this.rig,'ear_'+side).rotation.z=s*.3*Math.max(0,sin(local*3+s))**9
        joint(this.rig,'pupil_'+side).position.x=-s*.018-away*.052
        joint(this.rig,'lid_'+side).position.y=.109-.15*Math.max(0,sin(local*1.57))**80
        joint(this.rig,'front_'+side).rotation.x=step*.34*s
        joint(this.rig,'back_'+side).rotation.x=-step*.34*s
      }
      if(g==='sneeze'||g==='pinEars'){
        const windup=ease(p/.44)*(1-ease((p-.44)/.12))
        const snap=ease((p-.44)/.12)*(1-ease((p-.56)/.41))
        if(g==='sneeze'){
          this.head.rotation.x+=snap*.79-windup*.54
          jaw.rotation.x+=windup*.33+snap*.25
          this.head.position.z=.61+snap*.14
        }
        for(const side of sides){
          joint(this.rig,'ear_'+side).rotation.x=-(g==='pinEars'?pulse:windup+snap)*1.24
          joint(this.rig,'lid_'+side).position.y-=snap*.15
        }
      }else if(look.model==='donkey'&&this.rig.userData.loaded){
        this.head.position.z=.61
        for(const side of sides) joint(this.rig,'ear_'+side).rotation.x=0
      }
      this.updateTether?.()
      return
    }
    const expression=expressions[this.mood]
    const blend=clamp((t-this.changed)/.15)
    const weight=1+(blend-1)**2*(2.7*blend-1)
    const value=(i:number)=>mix(Number(this.previous[i]),Number(expression[i]),weight)
    const breath=sin(local*2.14)
    const speech=this.talking?(.5+.5*sin(local*16+sin(local*7))):0
    const flinch=g==='flinch'?pulse:0
    const cough=g==='cough'?pulse*Math.abs(sin(p*PI*3)):0
    this.rig.position.y+=.009*breath+.026*speech+.035*flinch
    this.rig.rotation.x=-this.pull*.28+.14*this.feed+.12*this.pant*breath
    this.head.rotation.set((look.body==='old'?.18:0)+nod-.2*flinch+.21*cough-back*.16,
      shake+.04*breath+value(6)*.48+this.glance,-value(6))
    const blink=g==='stare'?0:Math.max(0,sin(local*1.35))**110
    const yawn=g==='yawn'?T.MathUtils.smoothstep(p,0,.33)*(1-T.MathUtils.smoothstep(p,.65,1)):0
    const doze=g==='doze'?T.MathUtils.smoothstep(p,0,.76)*(1-T.MathUtils.smoothstep(p,.76,.87)):0
    this.head.rotation.x+=.66*doze-.31*yawn
    const mouth=this.talking||cough||this.pant||yawn?'open':expression[5]
    for(const child of this.head.children) {
      if(child.name.startsWith('mouth_')) child.visible=child.name==='mouth_'+mouth
    }
    joint(this.head,'mouth_open').scale.y=.42+speech*.86+cough+1.15*yawn+this.pant*(.6+.35*breath)
    for(const side of sides){
      const s=side==='L'?1:-1
      const brow=joint(this.head,'brows_'+look.brows+'_'+side)
      const ask=this.mood==='smug'&&s===1
      brow.rotation.z=ask?-.17:s*value(0)
      brow.position.y=.373+value(1)+(ask?.058:0)
      if(look.body==='child'){
        brow.position.z=.193-.32*(brow.position.y-.373)
      }
      joint(this.head,'lid_'+side).rotation.x=-value(2)-(ask?.51:0)+blink*1.9+1.65*(doze+yawn)
      const pupil=joint(this.head,'pupil_'+side)
      const gaze=value(3)+.019*Math.max(0,sin(local*.78))**7
      pupil.position.set(gaze,value(4),.054-3*gaze*gaze)
      pupil.scale.set(this.mood==='shock'?.69:1,this.mood==='shock'?.73:1,1)
      const tear=joint(this.head,'tear_'+side)
      tear.visible=this.mood==='cry'
      tear.scale.y=1+.22*sin(local*5+s)
      joint(this.head,'rim_'+side).visible=tear.visible||!!look.extras?.includes('grass')
      const upper=joint(this.rig,'upperArm_'+side)
      const fore=joint(this.rig,'forearm_'+side)
      upper.rotation.copy(this.resting.get(upper)!)
      fore.rotation.copy(this.resting.get(fore)!)
      upper.rotation.z+=s*(g==='shrug'?pulse*.73:0)
      upper.rotation.x+=s*step*.29-this.pull*.69-back*.55
      if(side==='R'){
        upper.rotation.x-=this.feed*.96+(g==='point'?pulse*1.24:0)
        fore.rotation.x-=cough*1.1
      }
    }
    const wobble=g==='wobble'?pulse:0
    const oath=(this.halfOath?.53:1)*(g==='oath'?T.MathUtils.smoothstep(p,0,1/3.5)*(1-T.MathUtils.smoothstep(p,2.5/3.5,1)):0)
    if(this.reach){
      const upper=joint(this.rig,'upperArm_'+this.arm)
      const fore=joint(this.rig,'forearm_'+this.arm)
      upper.rotation.x=mix(upper.rotation.x,-1.42,this.reach)
      upper.rotation.z=mix(upper.rotation.z,0,this.reach)
      fore.rotation.x=mix(fore.rotation.x,-.15,this.reach)
    }
    const leftHand=joint(this.rig,'hand_L')
    if(leftHand.userData.holding){
      leftHand.rotation.set(0,0,0)
      leftHand.userData.holding=false
    }
    const hand=joint(this.rig,'hand_R')
    if(hand.userData.holding){
      hand.rotation.set(0,0,0)
      hand.userData.holding=false
    }
    joint(hand,'palm').visible=oath>.35
    for(const part of hand.children) if(part instanceof T.Mesh) part.visible=oath<=.35
    if(g==='oath'){
      this.head.rotation.x+=.32*T.MathUtils.smoothstep(p,.71,.94)
      this.head.rotation.z=0
      this.head.rotation.y*=.3
      this.head.rotation.x-=.03*oath
    }
    if(this.sitting){
      this.rig.position.y=this.baseY
      this.head.position.y=(look.body==='child'||look.body==='slim'?1.34:look.body==='old'?1.09:1.19)+.018*speech
    }
    if(this.bare&&!this.sitting){
      this.rig.rotation.z+=.066
      this.rig.position.x-=.055*this.rig.scale.x
    }
    if(wobble){
      this.rig.rotation.z+=wobble*.18*sin(p*PI*5)
      this.rig.position.x-=.08*wobble*this.rig.scale.x
      this.rig.position.y+=.042*wobble
    }
    if(this.feet){
      const right=joint(this.feet,'foot_R')
      right.position.y=.25*wobble
      if(this.wobbleLeg) this.wobbleLeg.visible=wobble>.05
    }
    if(this.carrying) this.rig.position.y-=this.carrying*(.075+.047*Math.abs(step))
    if(this.feet){
      const left=joint(this.feet,'foot_L')
      left.position.y=.142+.085*wobble
      left.position.x=-.067+.15*wobble
      left.rotation.z=-.22*wobble
    }
    for(const side of sides){
      const s=side==='L'?1:-1
      const upper=joint(this.rig,'upperArm_'+side)
      const fore=joint(this.rig,'forearm_'+side)
      if(wobble){
        upper.rotation.z+=s*wobble*(1.04+.16*sin(p*PI*4+s))
        upper.rotation.x-=.24*wobble
      }
      if(side==='R') upper.position.x=this.rightShoulder-.038*oath
      if(oath&&side==='R'){
        upper.rotation.x=mix(upper.rotation.x,0,oath)
        upper.rotation.z=mix(upper.rotation.z,-PI/2,oath)
        fore.rotation.x=mix(fore.rotation.x,0,oath)
        fore.rotation.z=-PI/2*oath
      }
      if(this.carrying&&this.loads.has(side)){
        const elbow=vector(s*.17,-.035,.12)
        const grip=vector(s*.115,.185,.09)
        const down=vector(0,-1,0)
        const raised=new T.Quaternion().setFromUnitVectors(down,elbow.normalize())
        const bent=new T.Quaternion().setFromUnitVectors(down,grip.normalize())
        upper.quaternion.slerp(raised,this.carrying)
        fore.quaternion.slerp(raised.invert().multiply(bent),this.carrying)
      }
    }
    this.restHandsOnKnees()
    if(look.pose==='huddle'&&this.sitting){
      const tremble=night?.034*sin(local*23)*(.35+.65*Math.max(0,sin(local*1.4))**6):0
      this.rig.rotation.z+=tremble
      this.huddle()
      this.head.rotation.x+=.035*breath
    }
    const lift=ease(p*3.6)*ease((1-p)*3.6)
    const side=g==='worn'?'R':this.handSide()
    const sip=g==='drink'?ease((p-.22)*7)*ease((.78-p)*7):0
    if(g==='drink'||g==='worn'){
      if(g==='worn'){
        const raised=this.head.localToWorld(vector(-.54,.22,.2))
        reach(this,side,raised,lift)
        this.head.rotation.z+=.12*lift
      }else{
        this.head.rotation.x-=.22*sip
        const mouth=this.head.localToWorld(vector(0,.045,.31))
        const held=this.rig.localToWorld(vector(-.29,.92,.32))
        const contact=mouth.sub(vector(.02,.015,.035).applyQuaternion(this.root.quaternion))
        reach(this,side,held.lerp(contact,sip),lift)
      }
    }
    for(const [name,item] of this.props){
      if(name==='cloak'&&this.wornCloak) continue
      const hand=name==='pen'?'R':this.handSide()
      item.position.copy(this.rig.worldToLocal(grip(this,hand)))
      if(name==='cup'){
        item.position.z+=.16
        item.rotation.x=-.63*sip
      }else if(name==='pen') item.rotation.z=-.05
      if(name==='cloak') item.scale.setScalar(.62)
    }
    if(look.pose==='lean'&&!this.sitting){
      const p=this.straightenAt===undefined?0:clamp((t-this.straightenAt)/.66)
      this.lean=1-ease(p)
      const bounce=sin(PI*p)*p
      const angle=leanAngle*(this.lean-.22*bounce)
      this.rig.rotation.z-=angle
      this.rig.position.x-=.18*Math.sin(angle)*this.rig.scale.x
      this.rig.scale.y=this.standingScale*(1+.019*bounce)
      this.rig.position.y+=(-.036*this.lean+.058*bounce)*this.rig.scale.y
    }
    if(this.lying){
      const up=g==='sitUp'?ease(p*5)*(1-T.MathUtils.smoothstep(p,.51,1)):0
      this.recline(up,flinch,cough)
    }
    if(yawn) this.coverMouth(yawn)
    if(this.bucket) this.holdBucket()
    if(this.outerFit){
      const {cloak,sleeves,shoulder}=this.outerFit
      cloak.scale.y=joint(this.rig,'upperArm_L').position.y/shoulder
      if(this.seat){
        // Keep the outer hem at ground level as the shoulders descend.
        cloak.position.y=-this.baseY/this.rig.scale.y
        cloak.scale.y-=cloak.position.y/shoulder
        cloak.scale.z=1+.42*this.sitting
      }
      for(const sleeve of sleeves) sleeve.visible=cloak.visible
    }
    potteryPose(this,g,p,t)
    const sweat=joint(this.head,'sweat')
    const drop=clamp((t-this.sweatAt)/1.13)
    sweat.visible=drop<1
    sweat.position.y=.313-drop*drop*.76
    sweat.position.x=.235+drop*.09
    this.splash.visible=this.wet
  }
  private recline(up:number,flinch:number,cough:number){
    const {hip,legs,cushion}=this.bed!
    const scale=this.rig.scale.y
    const tilt=(1-up)*(1.49-.09*flinch-.06*cough)
    this.rig.rotation.x=-tilt
    this.rig.position.y=scale*(.29+.02*(1-up)-hip*Math.cos(tilt))
    this.rig.position.z=scale*hip*Math.sin(tilt)
    if(this.member.look.kind==='person'&&this.member.look.body==='old'){
      this.head.position.z=.065+.145*up
      this.head.rotation.x-=.18*(1-up)
    }
    this.head.rotation.x+=.55*(1-up)
    cushion.position.z=-this.head.position.y+hip
    cushion.position.y=this.head.scale.y>1?.09:.15
    legs.position.y=.045
    this.hit.scale.set(.57*scale,(.53+.24*up)*scale,(1.28-.49*up)*scale)
    this.hit.position.set(0,(.43+.29*up)*scale,.26*up*scale)
    this.halo.scale.y=this.hit.scale.z+.12
  }

  private shoulderRest?:T.Vector3
  private coverMouth(weight:number){
    const upper=joint(this.rig,'upperArm_R')
    const fore=joint(this.rig,'forearm_R')
    const target=this.head.localToWorld(vector(-.035,.045,.405))
    const point=upper.parent!.worldToLocal(target).sub(upper.position)
    this.shoulderRest=upper.position.clone()
    const lean=Math.max(0,point.length()-.45)*weight
    const shift=point.clone().normalize().multiplyScalar(lean)
    upper.position.add(shift)
    point.sub(shift)
    const length=Math.min(.45,point.length())
    const direction=point.normalize()
    const bend=vector(-1,-.55,.3).projectOnPlane(direction).normalize()
    const elbow=direction.clone().multiplyScalar(length/2)
    elbow.addScaledVector(bend,Math.sqrt(.225**2-length**2/4))
    const down=vector(0,-1,0)
    const raise=new T.Quaternion().setFromUnitVectors(down,elbow.clone().normalize())
    const fold=new T.Quaternion().setFromUnitVectors(down,direction.multiplyScalar(length).sub(elbow).normalize())
    upper.quaternion.slerp(raise,weight)
    fore.quaternion.slerp(raise.invert().multiply(fold),weight)
  }

  private holdBucket(){
    const bucket=this.bucket!
    const sitting=this.sitting
    const shoulder=joint(this.rig,'upperArm_R').position
    // Move the pail out in front of the robe before bringing it to the lap.
    const forward=T.MathUtils.smoothstep(sitting,0,.55)
    const across=T.MathUtils.smoothstep(sitting,.45,1)
    bucket.position.set(mix(shoulder.x-.14,0,across),shoulder.y-.71+.25*sitting,mix(.14,.365,forward))
    const handle=joint(bucket,'bucketHandle')
    handle.visible=sitting<.5
    handle.rotation.y=Math.PI/2
    const right=handle.visible?vector(0,.37,0):vector(-.15,.15,0)
    reach(this,'R',bucket.localToWorld(right),1,vector(-1,-1,0))
    if(sitting) reach(this,'L',bucket.localToWorld(vector(.15,.15,0)),sitting,vector(1,-1,0))
  }
  point(){
    const {look}=this.member
    if(look.kind==='thing') return this.hit.getWorldPosition(vector())
    if(look.kind==='animal'&&look.model==='donkey'&&look.dead) return this.hit.getWorldPosition(vector())
    if(look.kind==='animal' && look.dead) return this.rig.localToWorld(vector(0,1.1,1.24))
    return this.head.localToWorld(look.kind==='person'?vector(0,.24,.14):vector(0,.12,.55))
  }
  anchor(){
    const point=this.point()
    const look=this.member.look
    if(this.lying){
      point.y+=.38*this.rig.scale.y
      return point
    }
    if(look.kind==='animal'&&look.fakeEars&&this.rig.getObjectByName('fakeEars')?.visible){
      point.y+=1.4
      return point
    }
    if(look.kind==='thing'&&sizes[look.model]){
      point.y+=this.hit.scale.y+(look.model==='date'?.006:.06)
      return point
    }
    point.y+=look.kind==='thing'?look.model==='shoe'?.08:look.model==='sacks'?.52:.28:
      look.kind==='person'?look.body==='child'?.32:.43:look.model==='donkey'&&look.dead?.4:.68
    return point
  }
}
