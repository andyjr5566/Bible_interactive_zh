import * as T from 'three'
import type {Actor} from './actor'
import {joint,vector} from './models'
import {reach,grip} from './props'
import {grainBag} from './grainBag'
import type {Shot,ThingLook} from './contract'

const smooth=(p:number)=>T.MathUtils.smoothstep(p,0,1)
const gold='#ffcc78'
const red='#86283b'
const wood='#a26033'
const sides=[-1,1]
function group(parent:T.Object3D,name:string){
  const part=new T.Group()
  part.name=name
  parent.add(part)
  return part
}
function piece(parent:T.Object3D,geometry:T.BufferGeometry,color:string,x=0,y=0,z=0){
  const mesh=new T.Mesh(geometry,new T.MeshLambertMaterial({color,side:T.DoubleSide}))
  mesh.position.set(x,y,z)
  mesh.castShadow=true
  parent.add(mesh)
  return mesh
}
function box(parent:T.Object3D,color:string,x:number,y:number,z:number,w:number,h:number,d:number){
  return piece(parent,new T.BoxGeometry(w,h,d),color,x,y,z)
}
function oval(parent:T.Object3D,color:string,x:number,y:number,z:number,w:number,h:number,d:number){
  const mesh=piece(parent,new T.SphereGeometry(1,16,10),color,x,y,z)
  mesh.scale.set(w,h,d)
  return mesh
}

// The same diamond weave runs around the hem and the loose end of the sash.
function weave(parent:T.Object3D,columns:number,rows:number,point:(u:number,v:number)=>T.Vector3){
  const grid=new T.PlaneGeometry(1,1,columns,rows)
  const pos=grid.attributes.position
  const colors=[]
  for(let i=0;i<pos.count;i++){
    const column=i%(columns+1)
    const row=Math.floor(i/(columns+1))
    const p=point(column/columns,row/rows)
    pos.setXYZ(i,p.x,p.y,p.z)
    const diamond=Math.abs(column%16-8)+Math.abs(row%16-8)
    const edge=row===2||row===4||row===rows-2
    const color=new T.Color(edge||diamond===5?gold:diamond<3?'#ef9160':diamond===6?'#5e2134':red)
    colors.push(color.r,color.g,color.b)
  }
  grid.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  grid.computeVertexNormals()
  const cloth=piece(parent,grid,'white')
  cloth.material.vertexColors=true
}

function table(parent:T.Object3D,y:number,angle:number){
  const top=group(parent,'table')
  top.position.y=y
  top.rotation.y=angle
  for(const side of sides){
    for(const end of sides) box(top,'#67412d',side*.53,-.145,end*.29,.065,.29,.065)
    box(top,'#744026',0,-.05,side*.32,1.21,.08,.042)
  }
  for(let i=-2;i<=2;i++) box(top,i%2?wood:'#c38044',0,0,i*.14,1.25,.068,.137)
  return top
}
function pot(parent:T.Object3D,x:number,y:number,z:number){
  const base=group(parent,'pot')
  base.position.set(x,y,z)
  oval(base,'#b95732',0,.17,0,.23,.18,.23)
  piece(base,new T.CylinderGeometry(.165,.19,.12,20),'#a9472a',0,.31)
  piece(base,new T.CylinderGeometry(.17,.17,.012,20),'#422622',0,.37)
  for(const h of [.23,.35,.38]){
    piece(base,new T.TorusGeometry(h===.23?.218:.17,.014,8,24),h===.23?gold:'#713623',0,h).rotation.x=Math.PI/2
  }
  for(const side of sides) piece(base,new T.TorusGeometry(.08,.019,8,16),'#8b3825',side*.19,.26)
}
function furniture(parent:T.Object3D){
  const stack=group(parent,'stack')
  table(stack,.84,.04)
  pot(stack,-.31,.88,.04)
  const roll=group(stack,'tentRoll')
  roll.position.set(.31,1.06,.02)
  roll.rotation.x=Math.PI/2
  piece(roll,new T.CylinderGeometry(.19,.19,.83,24),'#487880')
  for(const side of sides){
    piece(roll,new T.CylinderGeometry(.192,.192,.04,24),gold,0,side*.29)
    for(const radius of [.05,.11,.16]){
      piece(roll,new T.TorusGeometry(radius,.01,6,20),'#d5be89',0,side*.418).rotation.x=Math.PI/2
    }
  }
  for(const side of sides) for(const arm of ['L','R']){
    const handle=piece(stack,new T.CylinderGeometry(.034,.034,1,8),'#653b25')
    handle.name='handle'+side+arm
    handle.visible=false
  }
  const upper=table(stack,1.52,-.19)
  upper.rotation.z=-.035
  return stack
}
function bread(parent:T.Object3D){
  const loaf=group(parent,'bread')
  loaf.position.set(.84,.018,.64)
  loaf.scale.setScalar(1.3)
  const shape=new T.Shape()
  shape.moveTo(-.185,0)
  shape.absarc(0,0,.185,Math.PI,0,true)
  shape.lineTo(.143,0)
  shape.quadraticCurveTo(.11,.065,.067,.017)
  shape.quadraticCurveTo(.023,.102,-.035,.045)
  shape.quadraticCurveTo(-.09,.079,-.119,.013)
  shape.lineTo(-.185,0)
  const crust=piece(loaf,new T.ExtrudeGeometry(shape,{depth:.029,bevelSize:.006,bevelThickness:.005,bevelSegments:2}),'#e7a355')
  crust.rotation.x=-Math.PI/2
  for(let i=0;i<16;i++){
    const angle=i*2.35
    oval(loaf,'#ad6134',.13*Math.cos(angle),.035,-.105-.037*Math.sin(angle),.009,.003,.006)
  }
  const crumbs=group(parent,'crumbs')
  for(let i=0;i<7;i++) oval(crumbs,'#ebaf64',.69+.043*i,.014,.71+.05*Math.cos(i*2.3),.012+.004*(i%3),.012,.014)
}

export function mound(){
  const root=new T.Group()
  const cover=group(root,'cover')
  weave(cover,128,64,(u,v)=>{
    const angle=u*Math.PI*2
    const fold=.04*Math.sin(17*angle+v*4)+.03*Math.sin(9*angle)
    const radius=1.05-.19*v-.86*v**5+fold*(1-v)
    return vector(Math.sin(angle)*radius,.025+1.67*v+.04*(1-v)*Math.cos(angle*9),
      Math.cos(angle)*radius*1.05+.12)
  })
  for(const side of sides){
    const ear=group(cover,'ear'+side)
    ear.position.set(side*.16,1.59,.16)
    oval(ear,'#917557',0,.22,0,.089,.249,.068)
    oval(ear,'#e5af88',0,.23,.046,.061,.185,.035)
  }
  furniture(root)
  bread(root)
  const trail=group(root,'trail')
  for(let i=0;i<37;i++){
    const a=i*.169
    const print=group(trail,'footprint')
    print.position.set(2.42*Math.sin(a),.012,2.36*Math.cos(a)-.35)
    print.rotation.y=Math.PI/2+a
    for(const side of sides){
      oval(print,'#a6774d',side*.105,0,side*.12,.044,.006,.087)
      oval(print,'#a6774d',side*.105,0,side*.12+.097,.054,.006,.055)
    }
  }
  return root
}

function pose(animal:Actor,rise:number){
  animal.rig.position.y=-.38*(1-rise)
  animal.head.position.y-=.14*(1-rise)
  animal.head.rotation.x+=.16*(1-rise)
  for(const side of ['L','R']){
    joint(animal.rig,'front_'+side).rotation.x=-1.42*(1-rise)
    joint(animal.rig,'back_'+side).rotation.x=1.42*(1-rise)
  }
}

export class Mound {
  readonly animal:Actor
  readonly left:Actor
  readonly right:Actor
  readonly cover:T.Object3D
  readonly loaf:T.Object3D
  constructor(readonly hill:Actor,actors:Map<string,Actor>){
    const look=hill.member.look as ThingLook
    this.animal=actors.get(look.donkey!)!
    this.left=actors.get(look.left!)!
    this.right=actors.get(look.right!)!
    this.cover=joint(hill.rig,'cover')
    this.loaf=joint(hill.rig,'bread')
    this.animal.rig.userData.loaded=true
    const sash=group(this.right.rig,'wovenSash')
    weave(sash,32,16,(u,v)=>vector((u-.5)*.36,.89-v*.18,-.24+.17*(2*u-1)**2-.03*v))
    weave(sash,16,32,(u,v)=>vector(.08+.13*u+.065*v,.83-.38*v,-.232-.055*v+.012*Math.sin(9*u)))
  }
  private inspectSince?:number
  update(time:number,aaron:Actor,inspect:boolean,hideSash=false){
    const {hill,animal,cover,loaf}=this
    const covered=cover.visible
    animal.root.visible=!covered
    hill.root.position.set(0,0,0)
    animal.root.position.set(0,0,-.19)
    animal.yaw=animal.root.rotation.y=.19
    pose(animal,0)
    const stack=joint(hill.rig,'stack')
    stack.visible=!covered
    stack.position.set(0,-.1,-.19)
    stack.rotation.y=.19
    joint(hill.rig,'crumbs').visible=!covered
    if(inspect&&loaf.userData.taken) this.inspectSince??=time
    const pickingUp=inspect&&this.inspectSince!==undefined&&time-this.inspectSince<1
    loaf.visible=!covered&&(!loaf.userData.taken||pickingUp)
    const p=animal.progress(time)
    const sneeze=animal.gesture==='sneeze'?Math.sin(p*Math.PI)*Math.sin(25*p):0
    cover.position.y=.06*Math.abs(sneeze)
    cover.rotation.z=.072*sneeze
    for(const side of sides){
      const ear=joint(cover,'ear'+side)
      ear.rotation.z=-side*(.17+.14*Math.max(0,Math.sin(time*2.8+side))**9)
      ear.rotation.x=animal.gesture==='pinEars'?-1.2*Math.sin(p*Math.PI):-.61*Math.abs(sneeze)
    }
    for(const person of [this.left,this.right]){
      const delta=aaron.root.position.clone().sub(person.root.position)
      if(hideSash&&person===this.right&&person.gesture==='turnBack'){
        const weight=smooth(person.progress(time)*5)
        reach(person,'L',person.rig.localToWorld(vector(.08,.82,-.27)),weight,vector(.5,-1,-.5))
      }
      person.head.rotation.y=person.gesture==='turnBack'?.48:
        T.MathUtils.clamp(Math.atan2(delta.x,delta.z)-person.yaw,-.62,.52)
    }
  }
  hide(part:string){
    if(part==='cover') this.cover.visible=false
    if(part==='bread') this.loaf.userData.taken=true
  }
}

type MoundShot=Extract<Shot,{do:'liftTogether'|'liftAlone'|'wipeFaces'|'detour'|'doorPile'|'relay'|'handReins'}>
export function moundScene(shot:MoundShot,actors:Map<string,Actor>,stand:(id:string,x:number,z?:number,yaw?:number)=>Actor){
  const hill=[...actors.values()].find(a=>a.member.look.kind==='thing'&&a.member.look.model==='mound')!
  const look=hill.member.look as ThingLook
  const stack=joint(hill.rig,'stack')
  const trail=joint(hill.rig,'trail')
  joint(hill.rig,'cover').visible=false
  trail.visible=false
  joint(hill.rig,'bread').visible=joint(hill.rig,'crumbs').visible=false
  stack.visible=true
  for(const item of stack.children) if(item.name.startsWith('handle')) item.visible=false
  stack.position.set(0,0,0)
  stack.rotation.set(0,0,0)
  const animalId=look.donkey!
  const people=[shot.who].flat()
  let center=0, span=4.6, height=2.75, level=1.13, tilt=.18
  let contact=(_p:number)=>{}
  if(shot.do==='relay'){
    const left=stand(people[0],-1.1,0,.36)
    const right=stand(people[1],1.1,0,-.36)
    const judge=stand(people[2],0,.12)
    contact=()=>{
      left.head.rotation.y=.37
      right.head.rotation.y=-.37
      judge.head.rotation.y=left.gesture==='point'?-.55:.55
    }
  }else if(shot.do==='handReins'){
    const animal=stand(animalId,-1.35,-.48,.38)
    const from=stand(people[0],0,.66,.35)
    const to=stand(people[1],1.22,.66,-.56)
    const rope=piece(from.root,new T.CylinderGeometry(.018,.018,1,8),'#9c6c37')
    rope.name='endingCoat'
    contact=p=>{
      const walk=smooth(p/.5)
      const pass=smooth((p-.5)/.28)
      from.root.position.x=-.49+.49*walk
      animal.root.position.x=-1.84+.49*walk
      from.walk=animal.walk=walk*4
      from.head.rotation.y=.33
      const target=vector(.6,1.07,.91)
      const lead=vector(-.36,1.07,.92)
      lead.x+=from.root.position.x
      reach(from,'R',lead,1-smooth(p/.62))
      reach(from,'L',target,1-pass)
      reach(to,'R',target,pass)
      const hand=grip(from,'R').lerp(grip(from,'L'),smooth(p/.62)).lerp(grip(to,'R'),pass)
      const muzzle=animal.head.localToWorld(vector(0,-.14,.6))
      rope.position.copy(from.root.worldToLocal(hand.clone().lerp(muzzle,.5)))
      rope.scale.y=hand.distanceTo(muzzle)
      rope.quaternion.setFromUnitVectors(vector(0,1,0),muzzle.sub(hand).normalize())
      rope.quaternion.premultiply(from.root.quaternion.clone().invert())
    }
  }else if(shot.do==='detour'||shot.do==='doorPile'){
    stand(hill.member.id,0)
    stack.visible=false
    const scenery=group(hill.root,'endingCoat')
    if(shot.do==='doorPile'){
      span=5.7
      for(const side of sides){
        box(scenery,'#ad7151',side*1.48,1.17,-1.18,1.74,2.34,.1)
        table(scenery,.32,side*.4).position.x=side*.56
        pot(scenery,side*.56,.36,.05)
        pot(scenery,side*.42,.03,.59)
        const person=stand(people[side<0?0:1],side*1.64,.26,-side*.19)
        person.sit()
      }
      box(scenery,'#87503d',0,2.27,-1.16,2.2,.24,.1)
      level=.93
    }else{
      span=5.9
      tilt=.51
      const sack=grainBag()
      scenery.add(sack)
      sack.rotation.z=1.4
      sack.position.set(.34,.34,.18)
      for(const side of sides){
        const fallen=table(scenery,.4,.42)
        fallen.rotation.z=side*1.34
        fallen.position.set(side*.55,.58,-1.25)
      }
      const walkers=people.map((id,i)=>stand(id,1.52,-i*1.7))
      contact=p=>{
        walkers.forEach((a,i)=>{
          const z=p*1.04-i*1.34-1.24
          a.root.position.set(1.82+.12*Math.cos(z*2),0,z)
          a.yaw=a.root.rotation.y=-.32*Math.sin(z*2)
          a.walk=p*6
        })
      }
    }
  }else{
    const single=shot.do==='liftAlone'
    const wiping=shot.do==='wipeFaces'
    const animal=stand(animalId,0,-.13)
    stand(hill.member.id,0)
    const lifters=people.map((id,i)=>stand(id,single||i?1.36:-1.36,.12))
    center=-.9
    span=6.8
    height=3.65
    tilt=.29
    const together=!single&&!wiping
    contact=p=>{
      const up=smooth((p-.12)/.12)
      const rise=wiping?1:smooth((p-.47)/.13)
      const recoil=wiping?1:single?0:smooth((p-.69)/.1)
      pose(animal,rise)
      for(const item of stack.children) if(item.name.startsWith('handle')) item.visible=false
      // Carry the load out behind the donkey, across, then down beside it.
      const travel=wiping?1:T.MathUtils.clamp((p-.24)/.35,0,1)
      const settle=smooth((p-.58)/.09)
      const carryX=-1.65*smooth((travel-.34)/.42)
      const carryZ=-1.72*smooth(travel/.4)+1.2*smooth((travel-.68)/.32)
      animal.root.position.x=1.12*rise
      animal.root.position.z=-.13+.25*rise
      stack.position.set(carryX,wiping?-.55:-.1+.48*up-.93*settle,carryZ)
      for(const [i,person] of lifters.entries()){
        const side=single||i?1:-1
        const hold=1-smooth((p-.62)/.07)
        person.root.position.set(side*1.29+carryX+recoil*.12,0,.08+carryZ+1.12*recoil)
        person.walk=travel>0&&travel<1?travel*9:0
        person.root.rotation.y=person.yaw=-side*(.87-.6*recoil)
        person.rig.rotation.x=-.21*recoil+.32*(1-up)*(1-recoil)
        if(wiping||recoil>0){
          const face=person.head.localToWorld(vector(.09*Math.sin(p*10),.01,.25))
          reach(person,side===1?'R':'L',face,wiping?1:recoil)
        }else if(hold>0){
          for(const arm of ['R','L']){
            const target=stack.localToWorld(vector(side*.62,.84,(arm==='L'?1:-1)*side*.19))
            const shoulder=joint(person.rig,'upperArm_'+arm).getWorldPosition(vector())
            const delta=target.clone().sub(shoulder)
            if(delta.length()>.41){
              const handle=joint(stack,'handle'+side+arm)
              handle.visible=true
              const end=shoulder.addScaledVector(delta.normalize(),.405)
              const localEnd=stack.worldToLocal(end.clone())
              const localStart=stack.worldToLocal(target.clone())
              handle.position.lerpVectors(localStart,localEnd,.5)
              handle.scale.y=localStart.distanceTo(localEnd)
              handle.quaternion.setFromUnitVectors(vector(0,1,0),localEnd.sub(localStart).normalize())
              target.copy(end)
            }
            reach(person,arm,target,hold)
          }
        }
        if(together) person.head.rotation.y=-side*.27
      }
    }
  }
  return {center,span,height,level,tilt,contact}
}
