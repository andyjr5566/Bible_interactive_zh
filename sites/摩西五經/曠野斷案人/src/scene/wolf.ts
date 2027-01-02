import * as T from 'three'
import type {Actor} from './actor'
import {joint,vector} from './models'
import {playerHand} from './pottery'
import {reach} from './props'
import type {Shot,Gesture,FocusPart} from './contract'
import {snore,murmur} from '../sound'

const clamp=(x:number)=>Math.min(1,Math.max(0,x))

function add(parent:T.Object3D,geometry:T.BufferGeometry,color:number,x=0,y=0,z=0){
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color,side:T.DoubleSide}))
  mesh.position.set(x,y,z)
  parent.add(mesh)
  return mesh
}
function box(parent:T.Object3D,color:number,x:number,y:number,z:number,w:number,h:number,d:number){
  return add(parent,new T.BoxGeometry(w,h,d),color,x,y,z)
}

const grey=0xaab0b8, thread=0xffefd2, wood=0x69452b
const edge=[[-.25,-.17],[.15,-.17],[.25,-.06],[.21,.17],[-.16,.17],[-.25,.055]]
const outline=()=>new T.Path(edge.map(([x,y])=>new T.Vector2(x,y)))

// 每一列沿著裁口取點，皺褶只改變布的深度。
function fabric(parent:T.Object3D,color=grey,rag=false,draped=false){
  const geometry=new T.PlaneGeometry(1,1,24,24)
  const points=geometry.attributes.position
  for(let i=0;i<points.count;i++){
    const u=points.getX(i)+.5,v=points.getY(i)+.5
    const y=.34*(v-.5)
    const left=-.25+.09*clamp((y-.055)/.115)
    const right=.25-.1*clamp((-.06-y)/.11)-.04*clamp((y+.06)/.23)
    const x=T.MathUtils.lerp(left,right,u)
    const fold=rag?.034*Math.sin(u*15+v*2)*(1-v):.018*Math.sin(x*29+y*6)*Math.sin(v*Math.PI)
    if(draped){
      const length=(v-.55)*.34
      const angle=clamp(length/.12)*Math.PI
      const sag=.026*u*u*clamp(-length/.13)
      const hanging=clamp(-length/.16)
      const radius=.036+.004*Math.sin(x*26)
      points.setXYZ(i,x,.423+radius*Math.sin(angle)+Math.min(0,length)-Math.max(0,length-.12)-sag,
        radius*Math.cos(angle)+hanging*(fold+.041))
    }else{
      points.setXYZ(i,x,y+(rag?-.075*(1-v)*Math.abs(Math.sin(u*9)):-.024*u*u),fold)
    }
  }
  geometry.computeVertexNormals()
  const cloth=add(parent,geometry,color)
  cloth.material.roughness=1
  return cloth
}
function seam(parent:T.Object3D,y:number,z:number,rough=false){
  const group=new T.Group()
  parent.add(group)
  for(let i=0;i<7;i++){
    const stitch=box(group,thread,(i-3)*.054,y+(rough?Math.sin(i*5)*.046:0),z,.041,.013,.014)
    stitch.rotation.z=rough?Math.sin(i*3.9)*1.3:.38
  }
  return group
}

function cushion(parent:T.Group){
  const geometry=new T.SphereGeometry(1,64,40)
  const points=geometry.attributes.position
  const round=(x:number)=>Math.sign(x)*Math.abs(x)**.36
  for(let i=0;i<points.count;i++){
    const x=points.getX(i),y=points.getY(i),z=points.getZ(i)
    const radius=Math.hypot(x,z)
    const height=y>0?.32-.09*Math.exp(-3*radius**4):.012
    points.setXYZ(i,.96*round(x),.16+(height-.16)*Math.abs(y)**.38,.78*round(z))
  }
  geometry.computeVertexNormals()
  add(parent,geometry,grey)
  const path=[]
  for(let i=0;i<80;i++){
    const a=Math.PI*i/40
    path.push(vector(.96*round(Math.cos(a)),.16,.78*round(Math.sin(a))))
  }
  add(parent,new T.TubeGeometry(new T.CatmullRomCurve3(path,true),100,.012,6,true),0x676c75)
  // 角落的布邊繞著後緣翻起，底下露出與證物同形的裁口。
  const flap=new T.Group()
  flap.name='flap'
  parent.add(flap)
  flap.position.set(-.635,.325,.235)
  const rim=new T.Shape([[-.292,-.21],[.292,-.21],[.292,.21],[-.292,.21]].map(([x,y])=>new T.Vector2(x,y)))
  rim.holes.push(outline())
  const cut=add(parent,new T.ExtrudeGeometry(rim,{depth:.1,bevelEnabled:false}),grey,-.635,.228,.445)
  cut.rotation.x=-Math.PI/2
  const hole=add(parent,new T.ShapeGeometry(new T.Shape(outline().getPoints())),0x474b54,-.635,.31,.445)
  hole.rotation.x=-Math.PI/2
  const neat=seam(parent,0,0)
  neat.rotation.x=-Math.PI/2
  neat.position.set(-.635,.334,.284)
  const corner=add(flap,new T.PlaneGeometry(.584,.42,12,12),grey,0,.003,.21)
  const surface=corner.geometry.attributes.position
  for(let i=0;i<surface.count;i++){
    const x=surface.getX(i),y=surface.getY(i)
    surface.setZ(i,.013*Math.sin(18*x+7*y)*Math.cos(y*7)+.015)
  }
  corner.geometry.computeVertexNormals()
  corner.rotation.x=-Math.PI/2
  const fingers=playerHand('#b9825a')
  fingers.name='fingers'
  fingers.scale.setScalar(.72)
  fingers.position.set(-.205,.014,.41)
  flap.add(fingers)
  const patch=add(parent,new T.ShapeGeometry(new T.Shape(outline().getPoints())),grey,-.635,.331,.445)
  patch.name='patch'
  patch.rotation.x=-Math.PI/2
  const rough=seam(patch,0,.013,true)
  rough.children.forEach((stitch,i)=>{stitch.scale.x=1.6;stitch.position.x+=.018*Math.sin(i*4)})
  rough.name='rough'
}

export function wolfProp(pad:boolean){
  const group=new T.Group()
  if(pad)cushion(group)
  else{
    for(const x of [-.142,.142]){
      box(group,wood,x,.21,0,.046,.42,.055)
      box(group,wood,x,.025,0,.06,.05,.24)
    }
    add(group,new T.CylinderGeometry(.03,.03,.385,12),wood,0,.423).rotation.z=Math.PI/2
    const rack=fabric(group,grey,false,true)
    rack.name='drape'
    const cloth=fabric(group)
    cloth.name='cloth'
    const back=seam(cloth,.055,-.021)
    back.name='back'
    back.children.forEach(stitch=>{
      const x=stitch.position.x
      stitch.position.z=.018*Math.sin(x*29+.33)*Math.sin(.66*Math.PI)-.009
      stitch.position.y-=.024*((x+.24)/.48)**2
      stitch.rotation.y=-.43*Math.cos(x*29+.33)
    })
    const grip=playerHand('#b9825a')
    grip.name='grip'
    grip.scale.setScalar(.77)
    grip.visible=false
    cloth.add(grip)
  }
  return group
}
export class Wolf {
  private keeper:Actor
  private pad:Actor
  private scrap:Actor
  private cloth:T.Object3D
  private flap:T.Object3D
  private truth='stolen'
  private pose:Gesture='idle'
  private start=0
  private presenting=false

  private confessed=false
  private endingShot=''
  private extras=new T.Group()
  private cover=new T.Group()
  private wrap:T.Object3D
  private get=(id:string)=>this.actors.get(id)!
  constructor(private actors:Map<string,Actor>){
    this.keeper=this.get('keeper')
    this.pad=this.get('pad')
    this.scrap=this.get('scrap')
    this.cloth=joint(this.scrap.rig,'cloth')
    this.flap=joint(this.pad.rig,'flap')
    this.pad.root.add(this.extras)
    this.keeper.root.add(this.cover)
    const blanket=add(this.cover,new T.DodecahedronGeometry(1,1),0x6b7f93,-.8,.2,1.05)
    blanket.scale.set(.86,.38,.5)
    box(this.cover,0x6b7f93,-.8,.05,1.05,1.56,.1,.92)
    for(const x of [-.42,.42])add(this.cover,new T.TorusGeometry(.4,.022,6,24,Math.PI),0xe3d3a8,-.8+x,.1,1.05).rotation.y=Math.PI/2
    this.wrap=add(joint(this.keeper.rig,'upperArm_R'),new T.CylinderGeometry(.14,.14,.3,12),0xffedce,0,-.24,0)
    this.wrap.visible=this.cover.visible=false
    this.pad.hit.scale.set(.96,.18,.78)
    this.pad.hit.position.y=.16
    this.scrap.hit.scale.set(.29,.27,.16)
    this.scrap.hit.position.y=.34
    this.keeper.sit()
    this.keeper.root.position.y=.23
    this.get('owner').rig.add(add(new T.Group(),new T.TorusGeometry(.16,.019,8,24),wood))
    this.get('owner').rig.children.at(-1)!.name='loop'
  }
  finish(){
    this.pose='idle'
    this.endingShot=''
    this.extras.traverse(part=>{
      if(part instanceof T.Mesh){
        part.geometry.dispose()
        part.material.dispose()
      }
    })
    this.extras.clear()
    this.presenting=false
  }
  setTruth(truth:string,confessed:boolean){
    this.truth=truth
    this.confessed=confessed
    this.pose='idle'
    this.pad.rig.visible=true
    const main=truth==='stolen'
    this.pad.root.visible=main
    this.scrap.root.visible=main
    this.cover.visible=this.wrap.visible=truth==='torn'
    this.keeper.sit(main?1:0)
    if(!main)for(const side of ['L','R'])joint(this.keeper.head,'pupil_'+side).visible=true
    this.keeper.root.position.y=main?.23:0
    const body=this.get('body')
    body.root.visible=truth==='dead'
    body.root.position.set(-.2,0,1.3)
    body.yaw=.25
    if(!main||confessed)this.keeper.setMood(main?'cry':'calm',0)
  }
  present(item:string){this.presenting=item==='scrap';if(!item)this.pose='idle'}
  act(_actor:Actor,gesture:Gesture,time:number){
    if(this.pose==='peek'&&gesture==='flinch')this.pose='idle'
    if(['flip','liftPad','raiseCloth','nap','fakeSleep','peek'].includes(gesture)){
      this.pose=gesture
      this.start=time
    }
  }
  update(time:number,selected?:Actor){
    if(this.endingShot)return
    if(this.pose==='flip'&&time-this.start>3.5)this.pose='idle'
    const k=this.keeper
    const loop=joint(this.get('owner').rig,'loop')
    loop.position.copy(this.get('owner').rig.worldToLocal(joint(this.get('owner').rig,'hand_L').getWorldPosition(vector())))
    loop.position.y-=.14
    if(this.truth!=='stolen')return
    k.root.position.y=.23
    const t=time-this.start
    const flip=this.pose==='flip'
    const lift=this.pose==='liftPad'
    const show=this.presenting||['raiseCloth','fakeSleep','peek'].includes(this.pose)
    // 拿走以後木架留著；再點灰布，就看手上那一塊。
    const held=this.scrap.removed&&selected===this.scrap&&!flip&&!show
    this.scrap.root.visible=true
    const compare=show&&selected===this.pad
    this.scrap.root.position.set(-.54,0,1.32)
    for(const part of this.scrap.rig.children)if(part!==this.cloth)part.visible=!show&&!flip&&!held&&!(part.name==='drape'&&this.scrap.removed)
    this.cloth.visible=show||flip||held
    joint(this.cloth,'back').visible=!compare
    const grip=joint(this.cloth,'grip')
    grip.visible=show||flip||held
    if(show||flip||held){
      this.cloth.rotation.set(0,flip?Math.PI*clamp(t/.9):Math.PI,0)
      this.cloth.position.set(0,.68,0)
      grip.position.set(.18,-.13,-.03)
      grip.rotation.set(0,Math.PI,0)
    }
    if(show){
      this.scrap.root.position.copy(k.root.position).add(vector(-.82,.03,.94))
      this.cloth.position.y=this.pose==='raiseCloth'?.38+.49*clamp(t/.65):.87
    }
    if(show&&!compare&&selected&&selected!==k){
      this.scrap.root.position.copy(selected.root.position).add(vector(-.55,0,.53))
      this.cloth.position.y=selected===this.get('boy')?.75:1.27
    }
    if(compare){
      this.scrap.root.position.copy(this.pad.root.position)
      this.cloth.position.set(-.635,.37,.445)
      this.cloth.rotation.set(-Math.PI/2,0,0)
      grip.position.set(-.17,-.135,.018)
      grip.rotation.set(.42,0,0)
    }
    const open=lift||compare
    this.flap.visible=true
    this.flap.rotation.x=open?-1.84*(compare?1:clamp(t/.7)):0
    joint(this.pad.rig,'patch').visible=false
    joint(this.pad.rig,'rough').visible=false
    joint(this.flap,'fingers').visible=lift
    if(lift){
      const fingers=joint(this.flap,'fingers')
      fingers.rotation.set(-1.18,-.66,0,'YXZ')
      fingers.quaternion.premultiply(this.flap.quaternion.clone().invert())
    }
    if(this.pose==='peek'&&t>1.94)this.pose='idle'
    const nap=this.pose==='nap',fake=this.pose==='fakeSleep',peek=this.pose==='peek'
    const sleep=nap?clamp((t-.4)/.35)*clamp((1.98-t)/.23):fake?clamp((t-.55)/.45):peek?1:!this.confessed&&!lift&&!show?Math.pow(Math.max(0,Math.sin(time*1.4)),16)*.65:0
    k.head.rotation.x=.015+.34*sleep
    if((fake||nap)&&t<.77){
      for(const child of k.head.children)if(child.name.startsWith('mouth_'))child.visible=child.name==='mouth_open'
      joint(k.head,'mouth_open').scale.y=1.8
    }
    for(const side of ['L','R']){
      const open=peek&&side==='L'?clamp((t-.85)/.28):0
      const closed=sleep*(1-open)
      joint(k.head,'lid_'+side).rotation.x=-.12+1.6*closed-.95*open
      joint(k.head,'pupil_'+side).visible=closed<.8
    }
    if(peek){
      k.head.rotation.y=-.28*clamp(t-.8)
      k.head.rotation.x=.1
    }
    if(k.gesture==='idle')k.restHandsOnKnees()
  }
  // 手指固定在布邊，袖口延伸到鏡頭下方。
  sleeves(camera:T.Camera){
    for(const hand of [joint(this.cloth,'grip'),joint(this.flap,'fingers')]){
      if(!hand.visible||!hand.parent?.visible)continue
      const sleeve=hand.children.at(-1)!
      const start=vector(0,-.09,0)
      const end=vector(-.16,-.65,0).applyQuaternion(camera.quaternion).add(camera.position)
      if(hand.name==='fingers'){
        const limit=this.keeper.root.position.x-.85
        if(end.x>limit){
          end.y+=end.x-limit
          end.x=limit
        }
      }
      hand.worldToLocal(end)
      sleeve.position.lerpVectors(start,end,.5)
      sleeve.scale.y=start.distanceTo(end)/.85
      sleeve.quaternion.setFromUnitVectors(vector(0,1,0),start.sub(end).normalize())
    }
  }
  view(selected:Actor|undefined,part:FocusPart,portrait:boolean){
    if(this.endingShot||selected===this.get('judge'))return
    const visible=new Set<Actor>()
    const target=vector(0,.94,0)
    const direction=vector(0,.16,1)
    let span=5.8,height=2.6
    if(!selected){
      for(const a of this.actors.values())if(a.root.visible)visible.add(a)
      if(portrait)span=6.3
    }else{
      visible.add(selected)
      target.copy(selected.root.position)
      target.y=part==='whole'?1.02:1.45
      span=1.65
      height=part==='whole'?2.4:1.34
      if(selected===this.keeper||selected===this.pad){
        if(this.truth==='stolen'){
          visible.add(this.keeper)
          visible.add(this.pad)
          target.y=1.03
          span=2.36
          height=2.13
          if(selected===this.pad&&(this.pose==='liftPad'||this.presenting)){
            target.set(this.pad.root.position.x-.635,.49,.45)
            direction.y=1.22
            span=1.17
            height=1.14
          }
        }else{
          visible.add(this.get('body'))
          span=3.4
          height=2.7
          target.x-=.7
        }
      }
      if(selected===this.scrap){
        target.y=this.pose==='flip'||this.scrap.removed?.66:.32
        height=.83
        span=.89
      }
      if(this.presenting){
        visible.add(this.scrap)
        if(selected!==this.keeper&&selected!==this.pad){
          target.x-=.22
          span=2.05
          height=2.15
          target.y=selected===this.get('boy')?.78:1.11
        }
        if(selected===this.keeper){
          target.x-=.3
          span=2.48
          height=1.9
        }
      }
    }
    return {visible,target,direction,span,height}
  }
  ending(shot:Shot,stand:(id:string,x:number,z?:number,yaw?:number)=>Actor){
    const kind=shot.do
    if(!kind.startsWith('wolf'))return
    this.finish()
    this.endingShot=kind
    joint(this.keeper.root,'seatedRobe').traverse(part=>part.layers.set(0))
    for(const side of ['L','R'])joint(this.keeper.head,'pupil_'+side).visible=true
    const frame={span:3.8,height:2.65,level:1.05,center:0,tilt:.2,contact:(_p:number)=>{}}
    const k=this.keeper
    const pad=this.pad
    const extras=this.extras
    pad.root.position.set(0,0,0)
    pad.root.visible=true
    pad.rig.visible=false
    this.cover.visible=this.wrap.visible=false
    if(kind==='wolfProof'){
      stand('keeper',.62,-.35)
      stand('owner',-.95,-.35)
      stand('aaron',2.1,-.35,-.28)
      frame.span=4.9
      frame.center=.45
      this.cover.visible=this.wrap.visible=this.truth==='torn'
      if(this.truth==='dead')stand('body',-.1,.75)
      frame.tilt=.38
    }else if(kind==='wolfLead'){
      const donkey=stand('other',0,-.56,.06)
      const owner=stand('owner',-1.32,0,.35)
      stand('keeper',1.32,0,-.4)
      const rope=box(extras,wood,0,0,0,.035,1,.035)
      frame.contact=p=>{
        k.root.position.x=1.65-.37*p
        donkey.root.position.z=-1.5+1.1*p
        k.walk=donkey.walk=Math.sin(p*Math.PI)*4*p
        const nose=donkey.head.localToWorld(vector(0,-.1,.38))
        const hand=nose.clone().add(vector(.52,-.24,.1))
        reach(k,'R',hand,1)
        const end=nose.clone().add(vector(-.52,-.24,.1))
        reach(owner,'L',end,clamp(p*2))
        const point=joint((p<.55?k:owner).rig,p<.55?'hand_R':'hand_L').getWorldPosition(vector())
        rope.position.lerpVectors(nose,point,.5)
        rope.scale.y=nose.distanceTo(point)
        rope.quaternion.setFromUnitVectors(vector(0,1,0),point.sub(nose).normalize())
      }
    }else if(kind==='wolfSew'||kind==='wolfWake'||kind==='wolfEnd'){
      stand('keeper',.55)
      k.sit()
      pad.root.position.x=.55
      pad.rig.visible=true
      this.flap.visible=false
      joint(pad.rig,'patch').visible=true
      const rough=joint(pad.rig,'rough')
      rough.visible=true
      if(kind==='wolfSew'){
        frame.span=2.19
        frame.height=2.02
        frame.tilt=.38
        frame.level=.97
        frame.center=.27
        const needle=box(extras,0xe9dfcd,0,0,0,.018,.17,.018)
        frame.contact=p=>{
          k.root.position.y=.23
          k.head.rotation.x=.035
          const point=pad.root.localToWorld(vector(-.72+p*.26,.42+.044*Math.sin(p*44),.44))
          reach(k,'R',point,1)
          const hand=joint(k.rig,'hand_R').getWorldPosition(vector())
          const tip=point.clone()
          tip.y=.345
          needle.position.copy(extras.worldToLocal(hand.clone().lerp(tip,.5)))
          needle.scale.y=hand.distanceTo(tip)/.17
          needle.quaternion.setFromUnitVectors(vector(0,1,0),hand.sub(tip).normalize())
          reach(k,'L',k.root.localToWorld(vector(.22,.42,.31)),1)
          rough.children.forEach((stitch,i)=>stitch.visible=i<=p*7)
        }
      }else{
        const donkey=stand('other',-1.06,-.55,.52)
        if(kind==='wolfEnd')stand('aaron',2.12,0,-.28)
        frame.span=kind==='wolfEnd'?5.1:3.48
        frame.center=kind==='wolfEnd'?.36:0
        let called=false
        frame.contact=p=>{
          const wake=kind==='wolfWake'
          const jump=wake?Math.sin(Math.PI*clamp((p-.55)*4))*.38:0
          k.root.position.y=.23+jump
          k.head.rotation.x=wake?clamp(p*2)*.36*clamp((.62-p)*18):.04
          if(wake&&p>.54){
            k.head.rotation.x=-.14
            k.head.rotation.y=-.26
            for(const side of ['L','R']){
              joint(k.head,'lid_'+side).rotation.x=-1.55
              joint(k.head,'pupil_'+side).scale.set(.74,.74,1)
            }
          }
          donkey.head.rotation.y=.54
          donkey.head.position.z=.62+(wake?clamp(p*2):1)*.25
          if(wake&&p>.54&&!called){called=true;murmur(0,'啊',true)}
          if(wake&&p>.54&&p<.78){
            donkey.head.rotation.x=-.27
            joint(donkey.head,'jaw').rotation.x=.87
          }
          k.restHandsOnKnees()
        }
      }
    }else{
      const sleep=kind==='wolfSleep'
      frame.span=8
      frame.center=-.22
      frame.height=3.1
      frame.tilt=sleep?.68:.24
      const people=Array.from({length:5},(_,i)=>stand('queue'+i,(i-2)*1.12))
      for(const a of people)for(const side of ['L','R'])joint(a.head,'pupil_'+side).visible=true
      const speaker=stand(('who' in shot&&typeof shot.who==='string'?shot.who:'')||(sleep?'boy':'owner'),-3.62,.18)
      speaker.yaw=.24
      if(sleep){
        box(extras,wood,0,1.35,-1.48,.42,2.7,.45)
        for(let i=-2;i<=2;i++){
          const foliage=add(extras,new T.DodecahedronGeometry(1.2),0x63723c,i*1.05,2.65,-1.5)
          foliage.scale.y=.55
          const rope=add(extras,new T.TorusGeometry(.29,.025,8,28),wood,i*1.1,.035,-.83)
          rope.rotation.x=Math.PI/2
        }
        snore()
        frame.contact=p=>people.forEach((a,i)=>{
          a.rig.rotation.x=-Math.PI/2
          a.rig.position.y=.33+.025*Math.sin(p*12+i)
          a.root.position.z=1
          a.head.rotation.x=.18
          for(const side of ['L','R']){
            joint(a.head,'lid_'+side).rotation.x=1.48
            joint(a.head,'pupil_'+side).visible=false
          }
        })
      }else{
        const rags=people.map((_,i)=>fabric(extras,[0x994a38,0xc5a54b,0x727ba0,0x548177,0xaa6b84][i],true))
        for(const x of [2.36,3.22])for(const z of [.44,1.14])box(extras,wood,x,.36,z,.066,.72,.066)
        const ring=add(extras,new T.TorusGeometry(.41,.036,8,40),0x403735,2.79,.72,.79)
        ring.rotation.x=Math.PI/2
        for(const z of [.44,1.14])box(extras,wood,2.79,.67,z,.92,.06,.065)
        frame.contact=p=>people.forEach((a,i)=>{
          const cloth=rags[i]
          cloth.position.set(a.root.position.x-.17,.79+.1*Math.sin(p*5+i),.48)
          reach(a,'R',cloth.localToWorld(vector(-.16,.15,0)),1)
          const hand=joint(a.rig,'hand_R').getWorldPosition(vector())
          cloth.position.copy(extras.worldToLocal(hand)).add(vector(.16,-.15,.035))
          if(i===4)reach(a,'L',vector(2.62,.76,.58),1)
        })
      }
    }
    return frame
  }
}
