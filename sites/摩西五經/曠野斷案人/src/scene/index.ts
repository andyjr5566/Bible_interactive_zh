import * as T from 'three'
import type { CreateStage, Stage, CastMember, Spot, FocusPart } from './contract'
import {PotteryStage} from './pottery'
import {Wolf} from './wolf'
import {Wedding} from './wedding'
import {OxStage} from './oxStage'
import {BasinStage} from './basin'
import {Mound} from './mound'
import {Tug,clearCoats} from './garment'
import { Actor, ease } from './actor'
import { camp } from './camp'
import { load, joint, vector, type Models } from './models'
import { sizes, prints } from './handmade'
import { performanceFor, measure } from './play'
import { holdWeight, panSides, panTop } from './weights'
import { drape } from './props'
import { route, separate, smooth } from './waiting'

const portraitPlaces:Partial<Record<Spot,[number,number,number]>>={
  judge:[-1.5,0,-2.3],leftBack:[-.1,0,-2.6],queue:[1.5,0,-2.3],
  left:[-.8,0,-.6],right:[.85,0,-.6],rightBack:[.6,0,1.0]
}

import judgeData from './judge.json'
const judge=judgeData as CastMember

export const createStage:CreateStage=(canvas,{base})=>{
  const renderer=new T.WebGLRenderer({canvas,antialias:true})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.setPixelRatio(Math.min(2,devicePixelRatio))
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(40,1,.04,100)
  let wolf:Wolf|undefined
  let wedding:Wedding|undefined
  let oxStage:OxStage|undefined
  let basin:BasinStage|undefined
  let pottery:PotteryStage|undefined
  let mound:Mound|undefined
  let tug:Tug|undefined
  const actors=new Map<string,Actor>()
  const ground=new T.Group()
  scene.add(ground)
  const callbacks=new Set<()=>void>()
  const rope=new T.Mesh(new T.CylinderGeometry(.022,.022,1,8),new T.MeshLambertMaterial({color:0xa36738}))
  rope.visible=false
  scene.add(rope)
  let models:Models
  let landscape:ReturnType<typeof camp>
  let playback:ReturnType<typeof performanceFor>|undefined
  let shotInsets:typeof insets|undefined
  let report=false
  let division:{start:number;leaders:Actor[];origins:T.Vector3[];resolve:()=>void}|undefined
  let lift=0
  let transfer:{from:Actor;to:Actor}|undefined
  let night=false
  let sideElder:Actor|undefined
  let manual=false
  let disposed=false,frame=0,time=0,last=0
  let width=0,height=0
  let insets:Parameters<Stage['setInsets']>[0]={left:0,right:0,top:0,bottom:0}
  let part:FocusPart='face'
  let focus:string|null=null
  let highlighted=new Set<string>()
  let elapsed=1
  const start=vector()
  const rotation=new T.Quaternion()
  const offset=new T.Vector2()
  let initialZoom=1
  const initialOffset=new T.Vector2()
  const destination=new T.PerspectiveCamera()
  const arranged=new T.PerspectiveCamera()
  const pivot=vector()
  const initialPivot=vector()
  const clamp=T.MathUtils.clamp
  let yaw=0, pitch=0, scale=1
  let resetYaw=0, resetPitch=0, resetScale=1, resetTime=1
  const ray=new T.Raycaster()
  let resolveReady:()=>void,rejectReady:(error:unknown)=>void
  const ready=new Promise<void>((resolve,reject)=>{resolveReady=resolve;rejectReady=reject})
  const loaded=load(base).then(value=>{
    models=value
    if(disposed) return
    landscape=camp(scene)
    landscape.light('dawn')
  })
  function bagOwner(id:string|null){
    if(!id?.endsWith('.waistBag')) return
    const actor=actors.get(id.slice(0,-'.waistBag'.length))
    if(actor?.rig.getObjectByName('waistBag')) return actor
  }
  function cloakOwner(id:string|null){
    if(!id?.endsWith('.secondCloak')) return
    const actor=actors.get(id.slice(0,-'.secondCloak'.length))
    if(actor?.secondCloak) return actor
  }
  function move(id:string|null,reset=id!==focus){
    if(reset){
      resetYaw=yaw
      resetPitch=pitch
      resetScale=scale
      resetTime=0
    }
    focus=id
    if(!division) lift=0
    start.copy(arranged.position)
    rotation.copy(arranged.quaternion)
    initialPivot.copy(pivot)
    initialOffset.copy(offset)
    initialZoom=camera.zoom
    elapsed=0
  }
  const opening=new Map<Actor,T.Vector3>()
  const initialYaw=new Map<Actor,number>()
  function arrange(){
    sideElder=undefined
    for(const [actor,position] of opening){
      const {id,spot,place}=actor.member
      const portrait=width<height
      const custom=portrait?place?.tall:place?.wide
      const mobile=id==='judge'?[-1.15,.43,1]:portraitPlaces[spot]
      if(custom){
        actor.root.position.set(custom[0],custom[1],custom[2])
      }else if(portrait&&mobile) actor.root.position.fromArray(mobile).add(actor.spacing)
      else actor.root.position.copy(position)
      actor.yaw=custom?.[3]??initialYaw.get(actor)!
    }
    for(const actor of actors.values()){
      const look=actor.member.look
      if(look.kind!=='thing'||!['groove','prints'].includes(look.model)||!look.from||!look.to) continue
      const from=actors.get(look.from)?.root.position
      const to=actors.get(look.to)?.root.position
      if(!from||!to) continue
      const delta=vector().subVectors(to,from)
      const length=Math.hypot(delta.x,delta.z)
      if(!length) continue
      actor.root.position.lerpVectors(from,to,.5)
      actor.root.position.y=0
      actor.root.rotation.y=Math.atan2(delta.x,delta.z)
      if(look.model==='prints') prints(actor.rig,length)
      else actor.rig.scale.z=length
      actor.hit.scale.z=length/2
      actor.halo.scale.y=length/2
    }
  }
  function fixedFrame(){
    const {left,right,top,bottom}=shotInsets??insets
    const w=Math.max(1,width-left-right)
    const h=Math.max(1,height-top-bottom)
    const portrait=width<height
    const frame=playback?.frame??{span:portrait?5.75:7.7,height:3.3,level:1.16,center:0,tilt:.24}
    const distance=Math.max(frame.span*height/w,frame.height*height/h)/.728
    const lens=Math.min(1,10/distance)
    const aim=vector(frame.center,frame.level,0)
    camera.position.copy(aim).addScaledVector(vector(0,frame.tilt,1).normalize(),distance*lens)
    camera.lookAt(aim)
    camera.zoom=lens
    camera.setViewOffset(width,height,(right-left)/2,(bottom-top)/2,width,height)
    camera.updateMatrixWorld()
    landscape.clearSight(camera.position,aim,1)
    landscape.crowd.frame(camera,[],!!basin&&playback?.status.shot==='moreHoles',1)
    landscape.seat.visible=false
    const fog=scene.fog as T.Fog
    fog.near=distance*lens+4
    fog.far=fog.near+29
  }
  function compose(dt:number){
    const {left,right,top,bottom}=insets
    const w=Math.max(1,width-left-right)
    const h=Math.max(1,height-top-bottom)
    const turning=[...actors.values()].find(a=>a.gesture==='turnBack')
    const portrait=width<height
    const shortView=!portrait&&height<=500&&h<=240
    const narrow=!portrait&&w<h*1.1
    const compactViewport=narrow&&!insets.whole
    const crowdClose=focus==='crowd'
    const over=focus?.startsWith('over:')?actors.get(focus.slice(5)):undefined
    const bag=bagOwner(focus)
    const wearer=cloakOwner(focus)??bag
    const selected=wearer??(focus?actors.get(focus):undefined)
    const selectedLook=selected?.member.look
    const clue=!!wearer||selectedLook?.kind==='thing'&&(['shoe','sacks'].includes(selectedLook.model)||!!sizes[selectedLook.model])||
      selectedLook?.kind==='animal'&&selectedLook.model==='donkey'
    const placed=[...actors.values()].some(a=>a.member.place?.[portrait?'tall':'wide'])
    const actor=crowdClose||compactViewport&&!placed&&!clue&&!selected?.lying&&part==='face'
      ?undefined:turning??selected
    const close=crowdClose?undefined:actor
    const holder=actor?.member.look.kind==='thing'?actors.get(actor.member.look.heldBy??''):undefined
    const openingPortrait=portrait&&opening.size>0
    const target=vector(0,openingPortrait?.92:portrait?.8:.96,openingPortrait?-.46:portrait?.35:0)
    const direction=vector(0,portrait?.68:.19,1)
    let distance=Math.max((portrait?4.36:9.25)*height/w,(portrait?openingPortrait?4.7:5.65:3.9)*height/h)/.728
    if(portrait&&!openingPortrait&&!actor) distance*=1.12
    let center=.51
    let framingTurn=0
    if(compactViewport){
      target.set(0,1,-.35)
      direction.y=.18
      distance=Math.max(2.3*height/w,1.72*height/h)/.728
    }
    if(narrow&&insets.whole){
      target.set(.1,1.1,0)
      center=.6
      framingTurn=1
      distance=7.2*height/w/.728
    }
    if(placed&&!actor){
      target.set(portrait?-.32:0,.86,portrait?-.14:0)
      direction.set(0,portrait?.69:.31,1)
      distance=Math.max((portrait?5.85:9.6)*height/w,(portrait?5.7:3.65)*height/h)/.728
    }
    const crowd=landscape.crowd
    const population=clamp((crowd.size-11)/61,0,1)
    const expanded=crowd.configured&&population>0
    const alone=focus==='alone'
    const panorama=expanded&&insets.whole&&!actor&&!over&&!crowdClose
    if(panorama){
      const factor=Math.min(1,population*1.8)
      target.set(0,.85,-1.75-1.8*factor)
      direction.set(0,portrait?1.13:.466,1)
      distance=Math.max((portrait?6.15+3.5*factor:12.7+5.5*factor)*height/w,
        (portrait?7.6+3*factor:6.2+3.7*factor)*height/h)/.728
      if(!portrait&&height<=500) distance/=1.2
      center=portrait?.5:height<=500?.37:.41
      framingTurn=1
    }
    if(crowd.configured&&insets.whole&&!actor&&!over&&!crowdClose&&!expanded&&narrow){
      target.set(0,.8,-1.7)
      direction.set(0,.73,1)
      distance=Math.max(12.6*height/w,7.2*height/h)/.728
      center=.5
      framingTurn=1
    }
    if(crowdClose){
      target.set(portrait?-.97:0,.72,portrait?-5.56:-5.0)
      direction.set(portrait?0:0,.16,1)
      center=portrait?.42:.44
      const standing=landscape.crowd.standing
      if(standing){
        target.y=1
        center=.55
      }
      distance=Math.max((portrait?3.42:3.95)*height/w,(standing?2.62:1.62)*height/h)/.728
      if(expanded){
        target.set(0,.77+population*.35,-5.55-population*.9)
        direction.y=.37+population*.54
        center=.51
        distance=Math.max((portrait?4.1+population*3.9:6+population*8.4)*height/w,
          (3.5+population*3.5)*height/h)/.728
        framingTurn=1
      }
    } else if(actor){
      const look=actor.member.look
      const animal=look.kind==='animal'
      const turn=Math.max(actor.turn,T.MathUtils.smoothstep(Math.abs(yaw),1.3,2.4))
      target.copy(actor.point())
      direction.set(0,animal?.09:.06,1)
      let size=animal?2.38:look.kind==='thing'?(portrait?1.18:1.12):1.52
      if(holder){
        target.lerp(holder.point(),.42)
        target.y-=.13
        direction.set(0,.04,1)
        size=portrait?1.6:1.12
      }else if(look.kind==='thing'){
        direction.y=.23
        target.y-=.07
      }else if(animal&&look.dead){
        direction.y=.64
        size=2.05
      }else if(!animal){
        target.y=T.MathUtils.lerp(target.y-.08,actor.root.position.y+1.04,turn)
        target.x=T.MathUtils.lerp(target.x,actor.root.position.x,turn)
        target.z=T.MathUtils.lerp(target.z,actor.root.position.z,turn)
        size=T.MathUtils.lerp(size,actor.member.id==='judge'?1.28:2.48,turn)
        center=T.MathUtils.lerp(.47,.52,turn)
        direction.y+=turn*.16
        if(actor.member.id==='judge'){
          target.y+=.19
          direction.y=.16
        }
      }
      const ownerView=placed&&!portrait&&actor.member.id==='owner'&&actors.has('donkey')
      const angle=crowd.configured&&actor.member.id==='judge'?actor.yaw:ownerView?actor.yaw-.08:actor.member.id==='judge'?(portrait?-.21:1.18):actor.member.spot==='queue'?-.35:holder?.yaw??(actor.yaw+(animal?-.18:.35))
      direction.applyAxisAngle(vector(0,1,0),angle)
      if(actor.member.spot==='queue') size=1.86
      if(actor.member.id==='judge') size=1.28
      if(shortView){
        if(holder){
          target.copy(actor.point())
          size=.66
          center=.42
        }else if(animal){
          size=look.dead?1.35:1.48
          center=look.dead?.68:.54
        }else if(look.kind==='person'){
          framingTurn=Math.max(actor.turn,T.MathUtils.smoothstep(Math.abs(yaw),0,.55))
          size=T.MathUtils.lerp(actor.member.spot==='queue'?.91:1.02,2.32,framingTurn)
          center=T.MathUtils.lerp(.59,.5,framingTurn)
          target.lerp(actor.hit.getWorldPosition(vector()),framingTurn)
          target.y-=.08*(1-framingTurn)
        }
      }
      let clueWidth=0
      if(look.kind==='person'&&look.body==='child'&&part==='face'&&!turn){
        size=shortView?.69:.8
        target.y+=.07
        framingTurn=1
      }
      if(look.kind==='person'&&(part!=='face'||actor.gesture==='oath'||actor.carrying)){
        const child=look.body==='child'
        const full=actor.gesture==='oath'||actor.carrying||part==='whole'
        const level=full?(child?.54:1.04):part==='feet'?(child?.14:.32):(child?.36:portrait?.62:.7)
        target.copy(actor.root.position)
        target.y+=level
        direction.set(0,full?.12:.31,1).applyAxisAngle(vector(0,1,0),actor.yaw+(part==='feet'?-.32:.12))
        size=full?(child?1.34:actor.carrying?2.65:actor.gesture==='oath'?2.35:shortView?2.1:2.35):part==='feet'?.82:.88
        clueWidth=full?(child?.92:1.45):portrait?.68:1.04
        if(full&&look.extras?.includes('waistBag')){
          size=2.55
          clueWidth=1.85
          target.y=1.03
          target.z-=.25
        }
        center=.5
        framingTurn=1
      }else if(clue){
        center=.5
        framingTurn=1
        if(look.kind==='thing'){
          target.copy(actor.point())
          direction.set(0,.18,1)
          size=look.model==='shoe'?.85:1.34
          const dimensions=sizes[look.model]
          if(dimensions){
            size=dimensions[1]*1.75+.14
            clueWidth=dimensions[0]*2.5
            if(look.model==='sackHoles'||look.model==='date'){
              direction.set(0,look.model==='sackHoles'?2.6:1.15,1).applyAxisAngle(vector(0,1,0),actor.root.rotation.y)
              size=look.model==='sackHoles'?1.62:.098
              clueWidth=dimensions[0]*2.65
            }
            if(look.model==='well'||look.model==='groove') direction.y=.8
            if(look.model==='groove') size=actor.rig.scale.z*1.15
          }
          if(look.model==='grainBag'&&portrait){
            target.y=.38
            direction.set(0,Math.tan(T.MathUtils.degToRad(35)),1)
            size=1.12
            clueWidth=.94
          }
          if(look.model==='scale'){
            target.y=1.23
            size=1.22
            clueWidth=1.89
            direction.set(0,.24,1).applyAxisAngle(vector(0,1,0),actor.root.rotation.y)
          }
          if(look.model==='weightStone'){
            const large=look.size==='large'
            size=large?.57:.39
            clueWidth=large?.58:.4
            direction.set(0,.26,1).applyAxisAngle(vector(0,1,0),actor.root.rotation.y)
            if(large&&holder&&part==='whole'){
              target.copy(holder.root.position)
              target.y+=1.02
              target.add(vector(.44,0,.13).applyQuaternion(holder.root.quaternion))
              size=2.55
              clueWidth=1.9
              direction.set(.14,.09,1).applyAxisAngle(vector(0,1,0),holder.yaw)
            }
          }
          const animal=look.under&&actors.get(look.under)
          if(look.model==='shoe'&&animal){
            target.copy(actor.point())
            target.y=.14
            direction.set(0,.47,1)
            size=.88
            clueWidth=1.28
          }
        }else if(look.kind==='animal'&&look.dead){
          target.copy(actor.point())
          direction.set(0,.19,1)
          size=1.64
        }
      }
      if(height<=500&&clue&&look.kind==='animal'&&look.model==='donkey'){
        size=.96
        clueWidth=2.5
        center=.5
      }
      if(height<=500&&clue&&look.kind==='thing'&&look.model==='sacks'){
        size=1.04
        clueWidth=1.34
      }
      if(actor.lying){
        const full=part==='whole'
        target.copy(full?actor.hit.getWorldPosition(vector()):actor.point())
        if(part==='feet'||part==='waist'){
          target.copy(actor.root.localToWorld(vector(0,.25,part==='feet'?.88:.12).multiply(actor.rig.scale)))
        }
        const slope=T.MathUtils.lerp(.32,1.3,-actor.rig.rotation.x/1.49)
        direction.set(0,full?1.65:slope,1).applyAxisAngle(vector(0,1,0),actor.yaw)
        size=full?2.65:1.24
        clueWidth=full?1.55:.94
        framingTurn=1
        center=.5
      }
      if(look.kind==='thing'&&['mat','prints','shovel','pot','ears','pillow','folded'].includes(look.model)){
        target.copy(actor.point())
        const flat=look.model==='mat'||look.model==='prints'||look.model==='shovel'&&!holder
        direction.set(0,flat?2.1:look.model==='pot'?.96:.65,1).applyAxisAngle(vector(0,1,0),actor.root.rotation.y)
        size=flat?actor.hit.scale.z*2.4:look.model==='shovel'?1.95:1.25
        clueWidth=actor.hit.scale.x*2.5
        framingTurn=1
        center=.5
      }
      if(look.kind==='animal'&&look.fakeEars&&actor.rig.getObjectByName('fakeEars')?.visible){
        target.y+=.34
        size=3.1
        clueWidth=2.1
      }
      if(actor===bag){
        target.copy(joint(actor.rig,'waistBag').getWorldPosition(vector()))
        direction.set(.55,.22,1).applyAxisAngle(vector(0,1,0),actor.yaw)
        size=.75
        clueWidth=.76
        center=.5
        framingTurn=1
      }
      if(actor===wearer&&actor.secondCloak&&!bag){
        const box=new T.Box3().setFromObject(actor.secondCloak)
        box.getCenter(target)
        const extent=box.getSize(vector())
        size=extent.y*1.25
        clueWidth=extent.x*1.4
        direction.set(0,.12,1).applyAxisAngle(vector(0,1,0),actor.root.rotation.y)
        center=.5
        framingTurn=1
      }
      const aspect=clueWidth||(clue&&look.kind==='animal'&&look.dead?2.82:clue&&look.kind==='thing'&&look.model==='sacks'?1.54:size*.73)
      distance=Math.max(size*height/h,aspect*height/w)/.728
    }
    if(actor?.gesture==='drink'||actor?.gesture==='worn'){
      target.copy(actor.point())
      target.y-=.15
      direction.set(0,.1,1).applyAxisAngle(vector(0,1,0),actor.yaw+.12)
      distance=Math.max(1.45*height/w,1.72*height/h)/.728
      framingTurn=1
      center=.5
    }
    const pair=tug&&(tug.donkey?.gesture==='chase'||!focus||selected===tug.left||selected===tug.right||selected===tug.coat)
    const cuff=!!(pair&&tug?.coat.root.visible&&part==='cuff'&&tug.donkey?.gesture!=='chase')
    tug?.fabric.inspect(cuff)
    const detail=selectedLook?.kind==='thing'&&['peg','yarn'].includes(selectedLook.model)
    if(tug&&pair&&tug.coat.root.visible){
      const chasing=tug.donkey?.gesture==='chase'
      target.copy(cuff?tug.fabric.cuff:vector(0,.91,.15))
      direction.set(0,cuff?.02:.09,1)
      distance=Math.max((cuff?.43:chasing?8.6:3.41)*height/w,(cuff?.32:2.24)*height/h)/.728
      center=.5
      framingTurn=1
    }else if(detail&&selected){
      target.copy(selected.root.position)
      direction.set(0,.12,1)
      distance=Math.max(.55*height/w,.51*height/h)/.728
      center=.5
      framingTurn=1
    }
    const hillView=mound&&(!focus||selected===mound.hill||selected===mound.animal)
    if(hillView&&mound){
      const detail=part==='bread'
      const covered=mound.cover.visible
      target.set(0,covered?1.05:.89,0)
      direction.set(0,portrait?.42:.23,1)
      let span=focus?3.22:portrait?4.65:8.45
      let heightInView=focus?2.68:2.95
      if(detail){
        target.copy(mound.loaf.getWorldPosition(vector()))
        target.z-=.1
        direction.set(0,1.48,1)
        span=.84
        heightInView=.73
      }else if(selected===mound.animal&&!covered&&part==='whole'){
        target.y=.72
        direction.y=.45
        heightInView=2.95
      }else if(selected===mound.animal&&!covered&&part==='face'){
        target.copy(mound.animal.point())
        target.x+=.23
        target.y-=.09
        direction.y=.53
        span=2.32
        heightInView=2.08
      }
      distance=Math.max(span*height/w,heightInView*height/h)/.728
      center=.5
      framingTurn=1
    }
    if(mound&&crowdClose){
      target.set(3.65,1.1,-3.55)
      direction.set(.13,.17,1)
      distance=Math.max(3.4*height/w,2.65*height/h)/.728
      center=.5
      framingTurn=1
    }
    if(mound&&turning===mound.right){
      target.copy(turning.root.position)
      target.y=part==='waist'?.88:1.01
      direction.set(0,.12,1).applyAxisAngle(vector(0,1,0),turning.root.rotation.y+(part==='waist'?2.72:1.19))
      distance=Math.max(1.48*height/w,(part==='waist'?1.68:2.32)*height/h)/.728
      center=.5
      framingTurn=1
    }
    if(transfer){
      const {from,to}=transfer
      target.lerpVectors(from.point(),to.point(),.5)
      target.y-=.38
      direction.set(0,.12,1)
      distance=Math.max((portrait?2.2:2.76)*height/w,2.25*height/h)/.728
      center=.5
      framingTurn=1
    }
    if(lift>0){
      target.set(0,.75,-5.5)
      direction.set(0,.62+lift*1.24,1)
      distance=Math.max((portrait?7:13)*height/w,9*height/h)/.728*(1+lift*.34)
      center=.5
      framingTurn=1
    }
    const view=wolf?.view(selected,part,portrait)??wedding?.view(selected,part,portrait)??oxStage?.view(selected,part,portrait)??basin?.view(selected,part,portrait)??pottery?.view(selected,part,portrait)
    if(view&&!crowdClose&&!over){
      target.copy(view.target)
      direction.copy(view.direction)
      distance=Math.max(view.span*height/w,view.height*height/h)/.728
      center=.5
      framingTurn=1
    }
    // Keep the camera inside the hills even when the dialogue leaves a narrow strip.
    let lens=framingTurn?Math.min(1,10/distance):1
    if(panorama||lift||expanded&&crowdClose) lens=Math.min(1,18/distance)
    destination.position.copy(target).addScaledVector(direction.normalize(),distance*lens)
    if(alone){
      const short=height<=500
      const span=portrait?5.95:short?9.1:8.5
      target.set(0,.96,0)
      const depth=Math.max(span,2.62*height/w)/.728
      const tilt=portrait?.16:short?.19:.18
      destination.position.copy(target).add(vector(.11,tilt,1).normalize().multiplyScalar(depth))
      lens=1
      center=portrait?.56:.59
    }else if(over&&focus==='over:jethro'){
      const short=height<=500
      const depth=portrait?11.6:short?12.3:11.8
      const tilt=portrait?.2:short?.22:.21
      destination.position.set(0,2.36,depth)
      target.set(portrait?.32:short?1.35:1.05,2.36-tilt*depth,0)
      lens=portrait?.91:short?.9:.92
      center=.5
    }else if(over){
      const head=over.head.getWorldPosition(vector())
      const judge=actors.get('judge')!
      const centerPoint=vector(0,1,-5.8)
      const witness=actors.get('jethro')
      target.copy(over===judge&&witness?witness.point():centerPoint)
      if(over!==judge) target.copy(judge.point()).lerp(centerPoint,portrait?.28:.41)
      const forward=target.clone().sub(head).setY(0).normalize()
      const side=vector(-forward.z,0,forward.x)
      const facing=over===judge?1:Math.sign(judge.root.position.clone().sub(head).dot(side))||1
      const depth=portrait?1.55:height<=500?1.83:2.15
      const offset=clamp(.34*w/h,.31,.76)
      destination.position.copy(head).addScaledVector(forward,-depth).addScaledVector(side,facing*offset)
      destination.position.y+=portrait?.47:.62
      lens=portrait?.7:height<=500?.83:.85
      center=.5
    }
    destination.lookAt(target)
    elapsed+=dt
    const p=ease(elapsed/.61)
    arranged.position.lerpVectors(start,destination.position,p)
    arranged.quaternion.slerpQuaternions(rotation,destination.quaternion,p)
    pivot.lerpVectors(initialPivot,target,p)
    camera.position.copy(arranged.position)
    camera.quaternion.copy(arranged.quaternion)
    if(resetTime<1){
      resetTime=Math.min(1,resetTime+dt/.61)
      const remaining=1-ease(resetTime)
      yaw=resetYaw*remaining
      pitch=resetPitch*remaining
      scale=1+(resetScale-1)*remaining
    }
    const moved=yaw!==0||pitch!==0||scale!==1
    if(moved){
      const spherical=new T.Spherical().setFromVector3(camera.position.sub(pivot))
      spherical.theta+=yaw
      const sideView=Math.sin(yaw)
      const extra=close||crowdClose?0:(portrait?.42:.16)*sideView*sideView
      spherical.radius*=clamp(scale+extra*(1-Math.abs(scale-1)),.55,1.7)
      const basePitch=Math.PI/2-spherical.phi
      const minimum=Math.asin(clamp((.35-pivot.y)/spherical.radius,-1,1))
      const elevation=clamp(basePitch+pitch,minimum,Math.PI/3)
      pitch=elevation-basePitch
      spherical.phi=Math.PI/2-elevation
      const outward=vector().setFromSpherical(spherical).normalize()
      const path=new T.Ray(pivot,outward)
      for(const person of actors.values()){
        if(!person.root.visible||person.member.look.kind==='thing') continue
        const center=person.hit.getWorldPosition(vector())
        const half=person.hit.scale.clone().addScalar(.16)
        if(person.member.look.kind==='animal') half.x=half.z=Math.max(half.x,half.z)
        const box=new T.Box3(center.clone().sub(half),center.add(half))
        if(!box.containsPoint(path.at(spherical.radius,vector()))) continue
        const exit=new T.Ray(path.at(spherical.radius+5,vector()),outward.clone().negate()).intersectBox(box,vector())
        if(exit) spherical.radius=exit.distanceTo(pivot)
      }
      camera.position.copy(pivot).addScaledVector(outward,spherical.radius)
      camera.lookAt(pivot)
    }
    landscape.clearSight(camera.position,pivot,dt)
    const offsetX=width/2-left-w/2-(shortView&&actor?w*.14*(1-framingTurn):0)
    const offsetY=height/2-top-h*center
    offset.set(offsetX,offsetY).lerp(initialOffset,1-p)
    camera.zoom=T.MathUtils.lerp(initialZoom,lens,p)
    camera.setViewOffset(width,height,offset.x,offset.y,width,height)
    camera.updateMatrixWorld()
    const titlePage=opening.size>0&&highlighted.size===0
    const subjectsInView=transfer?[transfer.from,transfer.to]:holder?[holder,actor!]:actor?[actor]:[]
    const clearTent=!!basin&&!crowdClose&&(!selected||selected===actors.get('tent')||selected===actors.get('keeper'))
    landscape.crowd.frame(camera,subjectsInView.map(subject=>subject.point()),clearTent||cuff||alone||portrait&&titlePage&&!crowd.configured||!!mound&&turning===mound.right,cuff||alone?1:dt)
    const fog=scene.fog as T.Fog
    fog.near=camera.position.distanceTo(target)+4
    fog.far=fog.near+29
    const forward=camera.getWorldDirection(vector())
    const depth=target.clone().sub(camera.position).dot(forward)
    const sight=(holder??close)?.point()
    const closeDepth=close?.hit.getWorldPosition(vector()).sub(camera.position).dot(forward)
    for(const other of actors.values()){
      const subject=other===actor||other===holder||!!actor&&weightParents.get(actor)===other
      const relative=other.hit.getWorldPosition(vector()).sub(camera.position)
      const ahead=relative.dot(forward)
      const lateral=relative.addScaledVector(forward,-ahead).length()
      const radius=other.member.look.kind==='animal'?1.25:.62
      const compact=compactViewport&&!close&&!placed
      const foreground=!!actor&&!subject&&closeDepth!==undefined&&ahead<closeDepth-.5
      const visible=moved&&!close ? ahead>radius||lateral>radius :
        foreground?false:compact?['left','right','leftBack'].includes(other.member.spot):
        !close||subject||ahead>radius&&(ahead>=depth-.2||lateral>radius+ahead*.24)
      // 鏡頭飛過去的半路上會從人或牛旁邊擦過，太近的先收起來，畫面才不會突然塞滿一張臉
      const brushing=p<1&&!!actor&&!subject&&other.member.look.kind!=='thing'&&
        ahead<destination.position.distanceTo(target)*(other.member.look.kind==='animal'?.92:.72)
      other.rig.visible=visible&&!crowdClose&&!brushing
      if(portrait&&selectedLook?.kind==='thing'&&selectedLook.model==='grainBag'&&other.member.id==='buyer'){
        other.rig.visible=false
      }
      if(alone) other.rig.visible=other.member.id==='judge'||other.member.id==='aaron'
      if(transfer) other.rig.visible=other===transfer.from||other===transfer.to
      if(over){
        other.rig.visible=other===over||other.member.id==='judge'||over.member.id==='judge'&&other.member.id==='jethro'
        if(other===over){
          other.root.rotation.y=Math.atan2(target.x-other.root.position.x,target.z-other.root.position.z)
          other.head.rotation.y=0
        }
      }
      if(pair&&tug&&tug.coat.root.visible){
        other.rig.visible=part==='cuff'?other===tug.coat:
          [tug.left,tug.right,tug.coat,tug.donkey].includes(other)||
          other.member.look.kind==='thing'&&other.member.look.model==='yarn'
      }
      if(hillView&&mound&&(other===mound.hill||other===mound.animal)) other.rig.visible=true
      if(hillView&&focus&&mound&&other!==mound.hill&&other!==mound.animal) other.rig.visible=false
      if(hillView&&part==='bread'&&mound) other.rig.visible=other===mound.hill
      if(mound&&turning===mound.right) other.rig.visible=other===turning
      if(view&&!crowdClose&&!over) other.rig.visible=view.visible.has(other)
      if(wolf&&other.member.id==='keeper')other.root.children.forEach(o=>{if(o!==other.rig&&o!==other.hit&&o!==other.halo)o.traverse(part=>part.layers.set(other.rig.visible?0:1))})
      if(detail) other.rig.visible=other===selected||other===holder||other===tug?.donkey&&selectedLook?.kind==='thing'&&selectedLook.model==='yarn'
      if(sight&&!view&&!pair&&other!==close&&other!==holder&&other!==mound?.left&&other!==mound?.right) other.watch(sight)
      const cloakTarget=other.secondCloak?.visible&&highlighted.has(other.member.id+'.secondCloak')
      const bagTarget=highlighted.has(other.member.id+'.waistBag')&&!!other.rig.getObjectByName('waistBag')
      other.halo.visible=other.rig.visible&&!actor&&(highlighted.has(other.member.id)||!!cloakTarget||bagTarget)
    }
    for(const other of actors.values()){
      const look=other.member.look
      if(look.kind==='thing'&&look.model==='weightStone'){
        const parent=weightParents.get(other)
        if(parent) other.rig.visible=parent.rig.visible||other===actor
        if(other===actor&&parent) parent.rig.visible=true
      }else if(look.kind==='thing'&&look.heldBy&&look.model!=='tornShoe') other.rig.visible=!!actors.get(look.heldBy)?.rig.visible
      if(look.kind==='thing'&&look.under){
        const animal=actors.get(look.under)
        if(animal&&actor===other) animal.rig.visible=true
        if(animal) other.rig.visible=animal.rig.visible
      }
      if(look.kind==='thing'&&look.model==='tornShoe') other.rig.visible=!!view?.visible.has(other)||!!actors.get('groom')?.rig.visible
      if(look.kind==='person'){
        for(const part of other.root.children){
          if(part.name.startsWith('planted')||['feet','crossed','stones','restingLegs'].includes(part.name)) part.traverse(o=>o.traverse(part=>part.layers.set(other.rig.visible?0:1)))
        }
      }
    }
    landscape.seat.visible=actors.get('judge')!.rig.visible
  }
  const weightParents=new Map<Actor,Actor>()
  const panWeights=new Set<Actor>()
  const weights:Actor[]=[]
  const balances:Actor[]=[]
  function placeWeights(){
    weightParents.clear()
    panWeights.clear()
    for(const scale of balances){
      const look=scale.member.look
      if(look.kind!=='thing'||look.model!=='scale') continue
      for(const side of panSides){
        const stone=actors.get(look[side]??'')
        if(!stone) continue
        panWeights.add(stone)
        const loaded=scale.panOverrides.get(side)??(scale.comparing||stone.enabled&&stone.member.spot!=='offstage')
        if(!loaded){
          stone.root.visible=false
          continue
        }
        const pan=joint(scale.rig,side)
        stone.root.position.copy(pan.localToWorld(vector(0,panTop,0)))
        stone.root.rotation.y=scale.root.rotation.y
        stone.root.visible=scale.root.visible
        weightParents.set(stone,scale)
      }
    }
    for(const stone of weights){
      const look=stone.member.look
      if(look.kind!=='thing'||look.model!=='weightStone'||weightParents.has(stone)) continue
      const holder=actors.get(look.heldBy??'')
      if(!holder) continue
      const flat=holder.rig.getObjectByName('waistBag')?.scale.z===.22
      const present=focus===stone.member.id||focus===holder.member.id&&flat&&stone.member.spot==='offstage'&&highlighted.has(holder.member.id+'.waistBag')
      stone.root.visible=holder.root.visible&&(present||stone.enabled&&stone.member.spot!=='offstage'&&!panWeights.has(stone))
      if(!stone.root.visible) continue
      holdWeight(holder,stone)
      weightParents.set(stone,holder)
    }
  }
  function update(dt:number){
    time+=dt
    playback?.advance(dt)
    const judge=actors.get('judge')!
    const crowd=landscape.crowd
    const selected=cloakOwner(focus)??bagOwner(focus)??(focus?actors.get(focus):undefined)
    if(division){
      const seconds=Math.min(8,time-division.start)
      lift=smooth(seconds/8)
      crowd.divide(seconds)
      const {leaders,origins}=division
      leaders.forEach((actor,i)=>{
        const x=(i-(leaders.length-1)/2)*2.65
        const side=x<0?-1:1
        const origin=origins[i]
        const total=Math.ceil((crowd.size-3)/leaders.length)
        const destination=route({x,side,rank:0,origin,total},seconds)
        const change=destination.clone().sub(actor.root.position)
        if(change.lengthSq()>.0001) actor.yaw=Math.atan2(change.x,change.z)
        actor.root.position.copy(destination)
        actor.walk=seconds*3.5
        actor.root.visible=Math.abs(destination.x)<13&&destination.z> -15
      })
      const fixed=[...actors.values()].filter(a=>!leaders.includes(a)&&a.root.visible&&a.member.look.kind!=='thing')
        .map(a=>({position:a.root.position,radius:.59}))
      separate(leaders.map(a=>a.root.position),fixed,.59)
      if(seconds>=8){
        division.resolve()
        division=undefined
      }
    }
    const gaze=playback?.subjects[0]?.root.position??selected?.root.position??null
    if(crowd.configured&&width<height&&opening.size&&!playback&&!report){
      const aaron=actors.get('aaron')
      if(aaron&&!aaron.member.place?.tall&&actors.has('ox')){
        aaron.root.position.set(-2.27,0,-.15)
        const elder=actors.get('elder')
        if(elder&&!elder.member.place?.tall) elder.root.position.set(1.73,0,-2.5)
      }
    }
    const portrait=width<height
    const openingShot=focus==='over:jethro'&&!playback&&!report
    if(openingShot){
      const short=height<=500
      const witness=actors.get('jethro')
      witness?.root.position.set(portrait?.51:short?1.85:1.48,0,portrait?9.15:short?9.55:9.12)
      judge.root.position.set(0,.43,0)
      judge.yaw=-.62
    }else if(focus==='alone'&&!playback&&!report){
      const aaron=actors.get('aaron')
      const gap=portrait?.68:height<=500?.86:.8
      judge.root.position.set(-gap,.43,0)
      judge.yaw=.16
      aaron?.root.position.set(gap,0,0)
      if(aaron) aaron.yaw=.06
    }
    if(crowd.configured&&insets.whole&&!focus&&!playback&&!report&&!transfer){
      if(!portrait&&crowd.size>11) judge.yaw=.42
      sideElder=[...actors.values()].find(({member:{look,place}})=>look.kind==='person'&&look.pose==='huddle'&&!place)
      if(sideElder){
        sideElder.root.position.set(portrait?2.27:height<=500?4.48:4.35,0,portrait?-.92:-1.12)
        sideElder.yaw=-.22
        sideElder.glance=0
      }
    }else if(sideElder&&!playback&&!report&&!transfer){
      arrange()
    }
    const obstacles=crowd.configured?[...actors.values()].filter(a=>a.root.visible&&a.member.look.kind!=='thing')
      .map(a=>({position:a.root.position,radius:a.member.look.kind==='animal'?1.15:a.member.look.kind==='person'&&a.member.look.body==='child'?.38:.59})):[]
    if(tug&&!playback&&!report) obstacles.push({position:vector(0,0,-2.1),radius:1.8})
    crowd.update(time,judge.root.position,portrait,gaze,dt,!!playback||report,obstacles,openingShot,!portrait&&height<=500&&insets.whole&&!focus&&!playback&&!report,playback?.aisle??0,!!playback?.stones,mound?playback?.status.shot??'mound':pottery&&playback?playback.status.shot:undefined)
    landscape.seat.position.copy(judge.root.position)
    landscape.seat.position.y=0
    const progress=transfer?.from.progress(time)
    for(const actor of actors.values()) actor.update(time,night)
    if(sideElder&&!playback&&!report) sideElder.head.rotation.x-=portrait?.66:.36
    if(transfer&&progress!==undefined){
      drape(transfer.from,transfer.to,progress)
      if(progress===1) transfer=undefined
    }
    playback?.contact()
    if(!playback&&!report&&weights.length) placeWeights()
    if(!playback&&!report) for(const actor of actors.values()){
      const look=actor.member.look
      if(look.kind!=='thing'||look.model==='weightStone') continue
      if(look.model==='shoe'&&look.under){
        const animal=actors.get(look.under)
        if(animal){
          actor.root.position.copy(animal.root.position)
          actor.root.position.add(vector(-.06,0,-.48).applyAxisAngle(vector(0,1,0),animal.yaw-Math.PI/2))
          actor.root.rotation.y=animal.yaw-Math.PI/2
          actor.root.visible=actor.enabled&&animal.root.visible
        }
        continue
      }
      if(!look.heldBy||look.model==='peg'||look.model==='tornShoe') continue
      const holder=actors.get(look.heldBy)
      if(!holder) continue
      const hand=joint(holder.rig,'hand_R')
      const presenting=actor.member.id===focus&&look.model==='rope'
      if(look.model==='shovel'){
        actor.root.position.copy(hand.localToWorld(vector(0,-.067,0)))
        actor.root.rotation.set(.19,holder.yaw,.21,'YXZ')
        actor.rig.scale.setScalar(holder.rig.scale.y)
        actor.root.visible=holder.root.visible&&actor.enabled
        continue
      }
      if(presenting){
        holder.presentRope()
        const left=joint(holder.rig,'hand_L').getWorldPosition(vector())
        actor.root.position.copy(hand.getWorldPosition(vector())).lerp(left,.5)
        actor.root.position.y+=.035
        actor.root.rotation.y=holder.yaw
      }else{
        actor.root.position.copy(hand.localToWorld(vector(.045,-.065,.08)))
        if(look.model==='bell'||look.model==='purse') actor.root.position.y-=.12
        actor.root.rotation.y=holder.yaw*.45
      }
      actor.rig.rotation.x=presenting?0:.06
      actor.rig.scale.setScalar(.92)
      actor.root.visible=holder.root.visible&&actor.enabled
    }
    if(!playback&&!report){
      tug?.update(time,focus)
      mound?.update(time,actors.get('aaron')!,part==='bread',part==='waist')
    }
    if(playback||report) fixedFrame()
    else {
      wolf?.update(time,selected)
      wedding?.update(time)
      oxStage?.update(time,selected)
      basin?.update(time,selected)
      compose(dt)
      wolf?.sleeves(camera)
      pottery?.update(camera,time,report)
    }
    landscape.sky.position.copy(camera.position)
    renderer.render(scene,camera)
    callbacks.forEach(fn=>fn())
  }
  function tick(now:number){
    if(disposed||document.hidden) return
    frame=requestAnimationFrame(tick)
    if(!canvas.clientWidth||!canvas.clientHeight) return
    if(width!==canvas.clientWidth||height!==canvas.clientHeight){
      width=canvas.clientWidth
      height=canvas.clientHeight
      renderer.setSize(width,height,false)
      if(!playback&&!report) arrange()
    }
    if(!manual) update(Math.min(.1,(now-last)/1000))
    last=now
    resolveReady()
  }
  function resume(){
    cancelAnimationFrame(frame)
    if(!document.hidden) frame=requestAnimationFrame(tick)
  }
  function clear(){
    transfer=undefined
    sideElder=undefined
    division?.resolve()
    division=undefined
    lift=0
    landscape?.crowd.reset(true)
    playback?.skip()
    playback=undefined
    report=false
    shotInsets=undefined
    rope.visible=false
    for(const actor of actors.values()){
      actor.settle()
      clearCoats(actor)
      actor.clearEndingProps()
      actor.root.removeFromParent()
      for(const item of actor.props.values()) item.traverse(o=>{
        if(o instanceof T.Mesh) o.material.dispose()
      })
      actor.root.traverse(o=>{if(o instanceof T.Mesh && o.geometry!==actor.hit.geometry && o.geometry!==actor.halo.geometry) o.geometry.dispose()})
    }
    weightParents.clear()
    panWeights.clear()
    weights.length=balances.length=0
    wolf=undefined
    wedding=undefined
    oxStage=undefined
    basin=undefined
    pottery=undefined
    mound=undefined
    tug=undefined
    actors.clear()
    ground.traverse(part=>{if(part instanceof T.Mesh) part.geometry.dispose()})
    ground.clear()
    initialYaw.clear()
    opening.clear()
  }
  const stage:Stage={
    ready,
    async setCast(cast){
      try{
        await loaded
        if(disposed) return
        clear()
        const occupied=new Map<Spot,number>()
        const override=cast.find(member=>member.id==='judge')
        const members=cast.filter(member=>member.id!=='judge'&&
          !(member.look.kind==='thing'&&['secondCloak','waistBag'].includes(member.look.model)))
        for(const [i,entry] of [...members,{...judge,place:override?.place}].entries()){
          const member={...entry}
          if(member.id==='jethro'||member.name==='葉忒羅'){
            const look=member.look
            if(look.kind==='person') member.look={...look,body:'old',hair:'wrap',beard:'long',
              hairColor:'#ddd4bf',robe:'#1e5145',sash:'#d7aa59',extras:['staff']}
          }
          const actor=new Actor(models,member,i)
          if(member.id!=='judge'&&member.look.kind!=='thing'&&member.spot!=='offstage'){
            const radius=member.look.kind==='animal'?1.25:.675
            const edge=occupied.get(member.spot)
            actor.spacing.x=edge===undefined?0:edge+radius
            occupied.set(member.spot,actor.spacing.x+radius)
            actor.root.position.add(actor.spacing)
          }
          actors.set(member.id,actor)
          if(member.look.kind==='thing'){
            if(member.look.model==='weightStone') weights.push(actor)
            if(member.look.model==='scale') balances.push(actor)
          }
          initialYaw.set(actor,actor.yaw)
          opening.set(actor,actor.root.position.clone())
          scene.add(actor.root)
        }
        const pot=[...actors.values()].find(a=>a.member.look.kind==='thing'&&a.member.look.model==='brokenPot')
        const ox=[...actors.values()].find(a=>a.member.look.kind==='animal'&&a.member.look.muzzle)
        const padLook=actors.get('pad')?.member.look
        if(padLook?.kind==='thing'&&padLook.model==='wolfPad')wolf=new Wolf(actors)
        if([...actors.values()].some(a=>a.member.look.kind==='thing'&&a.member.look.model==='tornShoe')) wedding=new Wedding(actors)
        if(ox) oxStage=new OxStage(ox,actors)
        const tent=actors.get('tent')
        if(tent?.member.look.kind==='thing'&&tent.member.look.model==='tornTent')basin=new BasinStage(tent,actors)
        if(pot) pottery=new PotteryStage(pot,actors)
        const coat=[...actors.values()].find(a=>a.member.look.kind==='thing'&&a.member.look.model==='tugCoat')
        if(coat) tug=new Tug(actors,coat)
        const hill=[...actors.values()].find(a=>a.member.look.kind==='thing'&&a.member.look.model==='mound')
        if(hill) mound=new Mound(hill,actors)
        arrange()
        move(null,true)
        elapsed=1
        yaw=pitch=0 // 換了場景，上一案拖過的角度不留著
        scale=resetTime=1
        await renderer.compileAsync(scene,camera)
        if(!disposed) resume()
      }catch(error){rejectReady(error);throw error}
    },
    setLight(light){
      landscape.light(light)
      night=light==='night'
      landscape.crowd.setNight(night)
    },
    setWaiting(count){
      if(division) stage.skip()
      lift=0
      landscape.crowd.setWaiting(count,time)
      if(!disposed&&width) update(0)
    },
    setAisle(open){landscape.crowd.setAisle(open,time)},
    divide(ids){
      if(division) stage.skip()
      const leaders=[...new Set(ids)].map(id=>actors.get(id))
        .filter((actor):actor is Actor=>!!actor&&actor.member.look.kind==='person'&&actor.member.id!=='judge')
      if(!leaders.length) return Promise.resolve()
      playback?.skip()
      playback=undefined
      report=false
      landscape.crowd.beginDivision(leaders.length)
      for(const actor of leaders){
        actor.root.visible=true
        actor.stand(1)
      }
      move(null,true)
      return new Promise<void>(resolve=>{
        division={start:time,leaders,origins:leaders.map(actor=>actor.root.position.clone()),resolve}
      })
    },
    skip(){
      wolf?.finish()
      wedding?.finish()
      oxStage?.finish()
      basin?.finish()
      pottery?.finish()
      playback?.skip()
      if(division) division.start=time-8
      if(transfer){
        drape(transfer.from,transfer.to,1)
        transfer=undefined
      }
      actors.forEach(actor=>actor.settle())
      elapsed=1
      if(!disposed&&width) update(0)
    },
    setTruth(truth,confessed){
      wolf?.setTruth(truth,!!confessed)
      wedding?.setTruth(truth,!!confessed)
      oxStage?.truth(truth)
      basin?.truth(truth,confessed)
      pottery?.truth(truth)
    },
    present(item){
      wolf?.present(item)
      wedding?.present(item)
      oxStage?.present(item)
      basin?.present(item)
      if(pottery) pottery.item=item
    },
    endGesture(){
      wolf?.finish()
      wedding?.finish()
      oxStage?.finish()
      basin?.finish()
      pottery?.finish()
    },
    focus(id,view='face'){
      if((sideElder||focus==='alone'||focus==='over:jethro')&&focus!==id&&!report&&!playback) arrange()
      if(report&&id==='jethro'){
        report=false
        playback=undefined
        arrange()
        const actor=actors.get(id)!
        actor.root.position.set(0,0,-1.36)
        actor.yaw=.15
      }
      part=view
      move(id)
    },
    orbit(dx,dy){
      resetTime=1
      const rate=2.8/Math.min(canvas.clientWidth||700,700)
      yaw=T.MathUtils.euclideanModulo(yaw-dx*rate+Math.PI,2*Math.PI)-Math.PI
      pitch+=dy*rate
    },
    zoom(factor){
      if(!(factor>0)) return
      resetTime=1
      scale=clamp(scale/factor,.55,1.7)
    },
    turned(){return Math.abs(yaw)},
    focusJudge(mood='shock',wet=false){
      const actor=actors.get('judge')!
      actor.wet=wet
      actor.setMood(mood,time)
      part='face'
      move('judge',true)
    },
    mood(id,mood){actors.get(id)?.setMood(mood,time)},
    act(id,gesture){
      const actor=actors.get(id)
      if(!actor) return Promise.resolve()
      wolf?.act(actor,gesture,time)
      wedding?.act(actor,gesture,time)
      oxStage?.act(actor,gesture)
      basin?.act(actor,gesture)
      pottery?.act(actor,gesture)
      if(gesture==='chase'&&actor===tug?.donkey) tug.chase(time)
      if(gesture==='drink'||gesture==='worn'){
        part='face'
        move(id)
      }
      if(gesture==='drape'){
        const others=[...actors.values()].filter(a=>a!==actor&&a.root.visible&&a.member.look.kind==='person')
        const to=others.find(a=>a.member.look.kind==='person'&&a.member.look.pose==='huddle')
          ??others.sort((a,b)=>actor.root.position.distanceTo(a.root.position)-actor.root.position.distanceTo(b.root.position))[0]
        if(to){
          transfer={from:actor,to}
          const center=to.root.position.clone()
          const side=actor.root.position.x<=center.x?-1:1
          actor.root.position.set(center.x+side*.77,0,center.z-.82)
          actor.yaw=-side*.42
          to.yaw=0
          move(null,true)
        }
      }
      return actor.act(gesture,time)
    },
    crowd(reaction){
      if(disposed||!landscape||!actors.size) return Promise.resolve()
      return landscape.crowd.react(reaction,time)
    },
    talkEnd(id){actors.get(id)?.endTalk()},
    show(id,visible){
      const actor=actors.get(id)
      if(mound&&!visible&&id.startsWith(mound.hill.member.id+'.')){
        mound.hide(id.split('.')[1])
        return
      }
      if(tug&&!visible&&id.startsWith(tug.coat.member.id+'.')){
        tug.hide(id.slice(tug.coat.member.id.length+1),time)
        return
      }
      if(!actor&&id.includes('.')){
        const split=id.lastIndexOf('.')
        actors.get(id.slice(0,split))?.showExtra(id.slice(split+1),visible,time)
        return
      }
      if(actor){
        actor.root.visible=actor.enabled=visible
        actor.removed=!visible
      }
      if(actor?.member.look.kind==='thing'&&actor.member.look.model==='weightStone'){
        for(const scale of balances){
          const look=scale.member.look
          if(look.kind!=='thing'||look.model!=='scale'||scale.comparing) continue
          for(const side of panSides) if(look[side]===id) scale.panOverrides.set(side,visible)
        }
        return
      }
      // A removable horn covering can be an inventory item without its own actor.
      if(actor&&!(actor.member.look.kind==='thing'&&actor.member.look.model==='cloth')) return
      for(const member of actors.values()){
        const look=member.member.look
        if(look.kind!=='animal'||!look.hornCloth) continue
        const cloth=member.rig.getObjectByName('hornCloth')
        if(cloth) cloth.visible=visible
      }
    },
    play([shot],options){
      playback?.skip()
      report=false
      const current=performanceFor(actors,rope,shot,{
        ...options,
        say(line,pause){
          for(const id of line[2]?.hide??[]) stage.show(id,false)
          options.say(line,pause)
        }
      },()=>time,width<height,wolf??wedding)
      shotInsets={...insets}
      playback=current
      if(!disposed&&width) update(0)
      return {done:current.done,skip(){
        current.skip()
        if(!disposed&&width) update(0)
      }}
    },
    report(){
      playback=undefined
      report=true
      shotInsets=undefined
      rope.visible=false
      landscape.crowd.reset()
      const people=[...actors.values()].filter(a=>a.member.look.kind==='person'&&a.member.spot!=='offstage'&&a.member.id!=='judge')
      for(const actor of actors.values()){
        actor.settle()
        actor.root.visible=people.includes(actor)
        actor.rig.visible=true
        actor.walk=actor.carrying=actor.pull=actor.glance=actor.reach=actor.pant=0
        clearCoats(actor)
        actor.clearEndingProps()
        actor.rig.getObjectByName('endingBag')?.removeFromParent()
        actor.halo.visible=false
      }
      people.forEach((actor,i)=>{
        actor.root.position.set((i-(people.length-1)/2)*1.36,0,0)
        actor.yaw=0
        actor.stand(1)
        actor.setMood(actor.member.id==='aaron'?'tired':'calm',time)
      })
      wedding?.showReport()
      if(!disposed&&width) update(0)
    },
    pick(x,y){
      ray.setFromCamera(new T.Vector2(x*2/width-1,1-y*2/height),camera)
      const hits=[...actors.values()].filter(actor=>actor.root.visible&&actor.rig.visible&&actor.member.id!=='judge')
      if(tug&&hits.includes(tug.coat)&&ray.intersectObject(tug.coat.rig,true).length) return tug.coat.member.id
      const intersections=ray.intersectObjects(hits.map(actor=>actor.hit),false)
      const hit=intersections.find(entry=>hits.some(actor=>actor.hit===entry.object&&
        actor.member.look.kind==='thing'&&actor.member.look.model==='shoe'))??intersections[0]
      const stoneHit=intersections.find(entry=>hits.some(a=>a.hit===entry.object&&
        a.member.look.kind==='thing'&&a.member.look.model==='weightStone'&&
        (!highlighted.size||highlighted.has(a.member.id)||focus===a.member.id)))
      const owner=hits.find(actor=>actor.hit===(stoneHit??hit)?.object)
      let selected=owner?.member.id??null
      let distance=(stoneHit??hit)?.distance??Infinity
      for(const actor of hits){
        const bag=actor.rig.getObjectByName('waistBag')
        const bagId=actor.member.id+'.waistBag'
        if(bag&&(highlighted.has(bagId)||focus===bagId)){
          const pocket=ray.intersectObject(bag,true)[0]
          if(pocket&&(actor===owner||pocket.distance<distance)){
            selected=bagId
            distance=pocket.distance
          }
        }
        if(!actor.secondCloak?.visible) continue
        const id=actor.member.id+'.secondCloak'
        if(highlighted.size&&!highlighted.has(id)&&focus!==id) continue
        const garment=ray.intersectObject(actor.secondCloak,true)[0]
        if(garment&&(actor===owner||garment.distance<distance)){
          selected=id
          distance=garment.distance
        }
      }
      if(wedding&&selected==='kidShoe') return 'groom'
      return pottery?.target(selected)??selected
    },
    anchor(id){
      const bag=bagOwner(id)
      const owner=cloakOwner(id)
      const actor=owner??bag??actors.get(id)
      if(owner&&!owner.secondCloak?.visible) return {x:0,y:0,visible:false}
      if(focus==='crowd'||!actor?.root.visible||!actor.rig.visible) return {x:0,y:0,visible:false}
      const point=bag?joint(actor.rig,'waistBag').getWorldPosition(vector()):owner?new T.Box3().setFromObject(owner.secondCloak!).getCenter(vector()):actor.anchor()
      if(actor===mound?.hill){
        point.y=mound.cover.visible?2.22:1.85
      }
      if(actor===mound?.animal){
        point.set(.6,.18,1.22)
      }
      if(actor===tug?.coat) point.copy(actor.hit.getWorldPosition(vector())).y+=.32
      if(pottery?.group.includes(actor)){
        point.copy(pottery.group[0].anchor())
        for(const member of pottery.group) point.y=Math.max(point.y,member.anchor().y)
      }
      if(oxStage) oxStage.anchor(actor,point)
      if(wolf&&id==='keeper')point.y+=.25
      if(wolf&&id==='pad')point.set(actor.root.position.x+.73,.28,.64)
      if(wolf&&id==='scrap')point.y=.13
      if(basin&&id==='keeper')point.y+=.32
      if(basin&&id==='tent')point.y=2.7
      if(actor===pottery?.pot) point.y=.83
      point.project(camera)
      const mobile=width<700&&!focus
      const drop=!wolf&&!oxStage&&!basin&&actor!==pottery?.pot&&actor!==mound?.hill&&actor!==tug?.coat&&actor.member.look.kind==='thing'&&!sizes[actor.member.look.model]?(mobile?82:124):0
      return {x:(point.x+1)*width/2,y:(1-point.y)*height/2+drop,
        visible:Math.abs(point.x)<1&&Math.abs(point.y)<1&&Math.abs(point.z)<1}
    },
    onFrame(fn){callbacks.add(fn);return ()=>callbacks.delete(fn)},
    setInsets(value){
      if(Object.keys(value).some(key=>value[key as keyof typeof value]!==insets[key as keyof typeof value])){
        insets=value
        move(focus,false)
      }
    },
    highlight(ids){highlighted=new Set(ids??[])},
    dispose(){
      disposed=true
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange',resume)
      clear()
      landscape?.dispose()
      scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();o.material.dispose()}})
      renderer.dispose()
      callbacks.clear()
    }
  }
  document.addEventListener('visibilitychange',resume)
  if(new URLSearchParams(location.search).has('check')){
    stage.probe=()=>{
      const bodies=measure(actors,camera,width,height)
      landscape.crowd.probe(camera,width,height,bodies)
      return {
        ...(playback?.status??{index:-1,shot:report?'report':null,time:0,duration:0,action:0,speaker:'',text:'',lineEnd:0,reactionAt:-1,reactionLineEnd:-1}),
        camera:[...camera.position.toArray(),...camera.quaternion.toArray(),camera.zoom],
        bodies,
        linked:playback?.linked??[]
      }
    }
    Object.assign(window,{__scene:{
      manual(value:boolean){manual=value},
      advance(seconds:number){update(seconds)},
      info:()=>({calls:renderer.info.render.calls,triangles:renderer.info.render.triangles}),
      settle(){
        stage.skip()
      }
    }})
  }
  return stage
}
