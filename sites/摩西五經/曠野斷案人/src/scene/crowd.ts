import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { clamp, ease } from './actor'
import { ball, paint } from './models'
import type { Crowd, Probe } from './contract'
import { aisleX, lanes, radius, route, rows, separate, smooth, waitingSize, type Lane } from './waiting'

const durations:Record<Crowd,number>={stepBack:3,hush:1.6,laugh:1.8,whisper:2,cheer:1.6,leave:2.5}
const {sin,PI}=Math
const places=[
  ...[-64,-43,-21,0,21,43,64].map((degrees,i)=>{
    const angle=degrees*PI/180
    return [5.9*sin(angle)+.12*sin((i+1)*12.73),-4.7*Math.cos(angle)-.3+.12*sin((i+1)*7.31)] as [number,number]
  }),
  ...[-32,-11,11,32].map((degrees,j)=>{
    const i=j+7,angle=degrees*PI/180
    return [7*sin(angle)+.12*sin((i+1)*12.73),-5.9*Math.cos(angle)-.3+.12*sin((i+1)*7.31)] as [number,number]
  })
]
const portraitPlaces:[number,number][]=[
  [-2.2,-5.56],[-1.42,-5.56],[-.56,-5.56],[.32,-5.56],[1.28,-5.56],[2.2,-5.56],
  [-2.68,-6.32],[-1.02,-6.46],[-.15,-6.46],[.72,-6.46],[2.86,-6.32]
]
const wide=rows(places), tall=rows(portraitPlaces,true)
const scarves=[1,4,7,10]
const child=2
const robes=[0xb75737,0x43888b,0xd79945,0x885778,0x7d914c,0xc46b55]
const scarfColors=[0xefa95c,0x70aaa7,0xb25840,0xe7ba76]
const hair=[0x432e29,0x543628,0x633b2c,0x31302e,0x492d21]

export function createCrowd(scene:T.Scene){
  const count=places.length
  const meshes:T.InstancedMesh[]=[]
  const material=paint.clone()
  material.transparent=true
  const positions=wide.map(()=>new T.Vector3())
  const heads=wide.map(()=>new T.Vector3())
  const angles=wide.map(()=>0)
  const heights=wide.map(()=>1.65)
  const arrivals=wide.map(()=>0)
  let configured=false, night=false, wanted=count
  let pendingCast=false
  let aisle=0, aisleStart=0, aisleFrom=0, aisleGoal=0
  let paths:Lane[]=[]
  let division=0
  let lastTime=0
  type Obstacle={position:T.Vector3;radius:number}
  function setWaiting(value:number,time:number){
    stop()
    const next=waitingSize(value)
    pendingCast=false
    for(let i=0;i<Math.max(next,remaining);i++){
      if(!configured) arrivals[i]=1
      else if(i>=remaining) arrivals[i]=0
    }
    remaining=configured?Math.max(remaining,next):next
    wanted=next
    configured=true
    paths=[]
    division=0
    lastTime=time
  }
  function setAisle(open:boolean,time:number){
    if(pendingCast&&aisleGoal===Number(open)){
      configured=true
      remaining=wanted
      arrivals.fill(1)
      lastTime=time
      pendingCast=false
    }
    if(aisleGoal===Number(open)) return
    aisleFrom=aisle
    aisleStart=time
    aisleGoal=Number(open)
  }
  function part(geometry:T.BufferGeometry,amount=wide.length){
    const mesh=new T.InstancedMesh(geometry,material,amount)
    mesh.frustumCulled=false
    meshes.push(mesh)
    scene.add(mesh)
    return mesh
  }
  function shape(x:number,y:number,z:number,w:number,h:number,d:number,color=0xffffff){
    const geometry=ball.clone().scale(w,h,d).translate(x,y,z)
    const rgb=new T.Color(color)
    const colors=new Float32Array(geometry.attributes.position.count*3)
    for(let i=0;i<colors.length;i+=3) rgb.toArray(colors,i)
    geometry.setAttribute('color',new T.BufferAttribute(colors,3))
    return geometry
  }
  const bodies=part(mergeGeometries([
    shape(0,.48,0,.31,.56,.25),shape(0,.37,0,.32,.068,.26,0xffd69a)
  ])!)
  const knees=part(shape(0,0,0,1,1,1),wide.length*2)
  const feet=part(mergeGeometries([
    shape(0,0,0,.1,.075,.16,0x76412b),shape(0,.05,.025,.088,.054,.124,0xbd8357)
  ])!,wide.length*2)
  let rocks:T.InstancedMesh[]|undefined
  function queueStones(){
    const square=new T.BoxGeometry(.32,.29,.25)
    const colors=new Float32Array(square.attributes.position.count*3)
    colors.fill(1)
    square.setAttribute('color',new T.BufferAttribute(colors,3))
    const shapes=[shape(0,0,0,.18,.17,.155),shape(0,0,0,.21,.09,.14),square]
    return shapes.map(geometry=>{
      const mesh=part(geometry)
      mesh.name='queueStone'
      for(let i=0;i<wide.length;i++) mesh.setColorAt(i,new T.Color(0x898783))
      return mesh
    })
  }
  const arms=part(shape(0,-.18,0,.105,.27,.11),wide.length*2)
  const hands=part(shape(0,-.46,0,.082,.13,.09,0xbd8357),wide.length*2)
  const eyes=[]
  for(const side of [-1,1]){
    eyes.push(shape(side*.107,.25,.213,.087,.097,.059,0xfff8e5))
    eyes.push(shape(side*.104,.25,.265,.044,.058,.025,0x2a1822))
  }
  const faces=part(mergeGeometries([shape(0,.21,0,.29,.32,.26,0xbd8357),...eyes])!)
  const brows=part(mergeGeometries([-1,1].map(side=>
    shape(0,0,0,.074,.021,.025,0x402620).rotateZ(side*.19).translate(side*.115,.36,.222)
  ))!)
  const beards=part(mergeGeometries([
    shape(0,0,.095,.255,.155,.17),shape(0,-.09,.17,.175,.16,.104)
  ])!)
  const caps=part(mergeGeometries([
    shape(0,.415,-.018,.337,.195,.317),shape(0,.25,-.135,.325,.31,.19)
  ])!)
  const wraps=part(mergeGeometries([
    shape(0,.43,0,.356,.19,.33),shape(0,.23,-.145,.355,.36,.21),
    shape(0,.405,0,.37,.075,.345,0xffe6ac)
  ])!)
  const mouths=part(shape(0,0,0,1,1,1,0x48202a))
  const body=new T.Object3D(),head=new T.Object3D(),detail=new T.Object3D()
  let remaining=count
  let active:Crowd|undefined
  let start=0
  let finish:(()=>void)|undefined
  function stop(){
    if(active==='leave'){
      remaining=Math.min(remaining,Math.max(5,remaining-3))
      wanted=remaining
    }
    active=undefined
    finish?.()
    finish=undefined
  }
  function place(mesh:T.InstancedMesh,index:number,pose:T.Object3D,parent?:T.Object3D){
    pose.updateMatrix()
    if(parent) pose.matrix.premultiply(parent.matrix)
    mesh.setMatrixAt(index,pose.matrix)
  }
  for(let i=0;i<wide.length;i++){
    const robe=new T.Color(robes[i%robes.length])
    if(i>=count) robe.offsetHSL(.045*sin(i*13),-.12*(i%3),.085*sin(i*5))
    bodies.setColorAt(i,robe)
    for(const mesh of [arms,knees]){
      for(const side of [0,1]) mesh.setColorAt(i*2+side,robe)
    }
    caps.setColorAt(i,new T.Color(hair[i%hair.length]))
    beards.setColorAt(i,new T.Color(hair[i%hair.length]))
    wraps.setColorAt(i,new T.Color(scarfColors[i<count?scarves.indexOf(i):i%4]??0xefa95c))
  }
  function blocks(camera:T.Camera,point:T.Vector3,margin:number,skip=-1){
    const direction=point.clone().sub(camera.position)
    const distance=direction.length()
    const ray=new T.Ray(camera.position,direction.normalize())
    const nearest=new T.Vector3()
    let gap=Infinity
    for(let i=0;i<remaining;i++){
      if(i===skip) continue
      const position=positions[i]
      const top=position.clone()
      top.y+=heights[i]
      const squared=ray.distanceSqToSegment(position,top,nearest)
      if(nearest.distanceTo(camera.position)<distance) gap=Math.min(gap,Math.sqrt(squared))
    }
    return T.MathUtils.smoothstep(gap,margin,margin+.58)
  }
  return {
    get configured(){return configured},
    get size(){return wanted},
    get reaction(){return active},
    get standing(){return active==='cheer'||active==='leave'},
    react(reaction:Crowd,time:number){
      stop()
      active=reaction
      start=time
      return new Promise<void>(resolve=>finish=resolve)
    },
    setWaiting,setAisle,
    setNight(value:boolean){night=value},
    beginDivision(total:number){
      stop()
      paths=lanes(positions.slice(0,remaining),total)
      division=0
    },
    divide(seconds:number){
      division=seconds
      if(seconds>=8){
        remaining=wanted=Math.min(3,remaining)
        paths=[]
      }
    },
    reset(clear=false){
      stop()
      if(clear){
        pendingCast=configured
        configured=false
        // Keep the last destination across a cast change, even mid-stride.
        aisle=aisleFrom=aisleGoal
        paths=[]
        division=0
      }
      remaining=configured?wanted:count
    },
    probe(camera:T.Camera,width:number,height:number,bodies:Probe['bodies']){
      if(!configured||!material.opacity) return
      for(const actor of bodies){
        const point=new T.Vector3(actor.head[0]*2/width-1,1-actor.head[1]*2/height,0).unproject(camera)
        const direction=point.sub(camera.position).normalize()
        const distance=new T.Vector3().fromArray(actor.feet).distanceTo(camera.position)
        actor.blocked ||= blocks(camera,point.copy(camera.position).addScaledVector(direction,distance),.32)===0
      }
      for(let i=0;i<remaining;i++){
        if(paths[i]&&(Math.abs(positions[i].x)>13||positions[i].z< -15)) continue
        const projected=heads[i].clone().project(camera)
        const angle=new T.Vector3(sin(angles[i]),0,Math.cos(angles[i])).angleTo(camera.position.clone().sub(heads[i]))
        bodies.push({id:'waiting:'+i,feet:positions[i].toArray(),radius,angle:angle*180/PI,
          head:[(projected.x+1)*width/2,(1-projected.y)*height/2],
          visible:Math.abs(projected.x)<1&&Math.abs(projected.y)<1&&Math.abs(projected.z)<1,
          blocked:blocks(camera,heads[i],.3,i)===0})
      }
    },
    frame(camera:T.Camera,subjects:T.Vector3[],hide:boolean,dt:number){
      let opacity=hide?0:1
      if(configured) for(const point of subjects) opacity=Math.min(opacity,blocks(camera,point,.54))
      const up=new T.Vector3(0,1.65,0)
      if(!configured) for(const point of subjects){
        const direction=point.clone().sub(camera.position)
        const distance=direction.length()
        const ray=new T.Ray(camera.position,direction.normalize())
        const nearest=new T.Vector3()
        for(const position of positions.slice(0,remaining)){
          const gap=ray.distanceSqToSegment(position,position.clone().add(up),nearest)
          if(nearest.distanceTo(camera.position)<distance){
            opacity=Math.min(opacity,T.MathUtils.smoothstep(Math.sqrt(gap),.54,1.12))
          }
        }
      }
      material.opacity+=T.MathUtils.clamp(opacity-material.opacity,-dt*5,dt*5)
      for(const mesh of meshes) mesh.visible=material.opacity>0
    },
    update(time:number,judge:T.Vector3,portrait:boolean,gaze:T.Vector3|null,dt:number,ending=false,obstacles:Obstacle[]=[],opening=false,shortPanorama=false,passage=0,stones=false,routeKind?:string){
      pendingCast=false
      const expanded=configured&&!ending
      if(expanded){
        aisle=T.MathUtils.lerp(aisleFrom,aisleGoal,smooth((time-aisleStart)/1.35))
        const step=(time-lastTime)/1.35
        lastTime=time
        for(let i=0;i<remaining;i++) arrivals[i]=clamp(arrivals[i]+(i<wanted?step:-step))
        while(remaining>wanted&&arrivals[remaining-1]===0) remaining--
      }
      const elapsed=time-start
      if(active&&elapsed>=durations[active]) stop()
      if(stones&&!rocks) rocks=queueStones()
      for(const mesh of meshes) mesh.count=remaining
      if(rocks) for(const mesh of rocks) mesh.count=0
      arms.count=hands.count=knees.count=feet.count=remaining*2
      const seats=portrait?tall:wide
      const retreat=(i:number)=>{
        const t=Math.max(0,elapsed-i*.012)
        const hops=clamp(t/.84)*3
        const returning=clamp((t-1.84)/1.02)
        return (Math.floor(hops)+ease(hops%1))/3-ease(returning)
      }
      const targets=positions.slice(0,remaining).map((point,i)=>{
        if(routeKind==='cloudClaims'||routeKind==='rehearse'){
          const group=routeKind==='cloudClaims'?3:2
          const row=Math.floor(i/6)
          const gap=group===3?.85:.96
          const column=i%6
          const space=group===3?(column<3?-.28:.28):(Math.floor(column/2)-1)*.4
          return point.set((column-2.5)*gap+space,0,-1.4-row*1.48)
        }
        if(routeKind==='mound'||routeKind==='detour'){
          const z=-2.85-i*1.16
          const x=routeKind==='mound'?3.62+1.05*Math.sin(i*.8):1.83*Math.cos(z*.95)
          return point.set(x,0,z)
        }
        if(routeKind&&ending&&routeKind!=='doorPile'){
          return point.set((i%2?1:-1)*(2.82+Math.floor(i/2)*1.12),0,-3.3-i%3*.72)
        }
        if(routeKind==='doorPile') return point.set((i%2?1:-1)*(2.9+Math.floor(i/2)*1.23),0,-.8)
        if(paths[i]) return route(paths[i],division)
        if(!expanded&&ending&&i<count) {
          const x=(i%7)-3
          return point.set(x*1.12+Math.sign(x||1)*passage*1.5,0,i<7?-3.4:-4.6)
        }
        if(opening&&i>=36&&i<66){
          const row=Math.floor((i-36)%10/2)
          const column=Math.floor((i-36)/10)
          const side=i%2?1:-1
          return point.set(side*((portrait?1.15:2.3)+column*1.14+row*.16),0,3.6-row*1.18)
        }
        const [seatX,z]=seats[i]
        const x=shortPanorama&&wanted>=40?seatX*(wanted>=66?1.17:1.32):seatX
        const travel=expanded?1-smooth(arrivals[i]):0
        const step=expanded&&active==='stepBack'&&i<count?retreat(i):0
        const leave=expanded&&active==='leave'&&i>=Math.max(5,remaining-3)?clamp((elapsed-.5)/2):0
        return point.set(aisleX(x,expanded?aisle:0)+Math.sign(x||1)*(travel*.8+leave*2.1)+step*.18,
          0,z-travel*3.8-step*.59-leave*4.9)
      })
      if(configured||obstacles.length) separate(targets,obstacles)
      for(let i=0;i<remaining;i++){
        const {x,z}=targets[i]
        const rear=expanded&&i>=count
        const path=paths[i]
        const reaction=rear&&active!=='leave'?undefined:active
        const local=time+i*1.71
        const phase=elapsed+i*.27
        const motion=Math.max(0,sin(time*.55+i*1.7))**12
        const pair=i%2?1:-1
        const leaving=reaction==='leave'&&i>=Math.max(5,remaining-3)
        let rise=routeKind==='doorPile'?0:ending||routeKind==='mound'?1:0,jump=0,back=0,walk=0,turn=0,raise=0,open=0
        let lean=0,tilt=0,bob=0,nod=0
        const facing=opening||aisleGoal?judge:null
        let yaw=routeKind==='detour'?-.75*sin(z*.95):Math.atan2((facing?.x??0)-x,(facing?.z??.3)-z)+.1*sin(3*i)
        let glance=0
        if(reaction==='hush'){
          glance=Math.atan2(judge.x-x,judge.z-z)-yaw
        }else if(reaction==='stepBack'){
          const t=Math.max(0,elapsed-i*.012)
          const hops=clamp(t/.84)*3
          const returning=clamp((t-1.84)/1.02)
          back=retreat(i)
          jump=.085*Math.abs(sin(hops*PI))+.035*Math.abs(sin(returning*4*PI))
          raise=back*.8
          open=back
          lean=-.18*back
        }else if(reaction==='laugh'){
          const laugh=sin(phase*(9+i%4))
          const strength=sin(PI*elapsed/1.8)**.45
          lean=.34*laugh*strength
          bob=.036*sin(phase*22)*strength
          tilt=(i===1?.32:.09*laugh)*strength
          open=.8+.2*laugh
          raise=i===0?.78:.3
        }else if(reaction==='whisper'&&i-pair<remaining){
          const peek=Math.max(0,sin((elapsed+Math.floor(i/2)*.31)*5))**10
          const close=sin(PI*elapsed/2)**.45*(1-peek)
          tilt=pair*.15*close
          glance=-pair*.6*close
          raise=.5*close
        }else if(reaction==='cheer'){
          rise=ease(elapsed*5)*ease((1.6-elapsed)*5)
          jump=.22*Math.abs(sin(phase*8))*rise
          raise=2.65*rise
          open=rise
        }else if(leaving){
          rise=ease(elapsed*4)
          turn=ease((elapsed-.22)*3)
          walk=clamp((elapsed-.5)/2)
          bob=.055*sin(walk*PI*12)
        }else{
          bob=.012*sin(local*2)
          nod=i%3===0?-.35*motion:0
          tilt=i%3===1?.12*motion:0
          const idleGlance=!facing&&i%3===2?motion*.82:0
          const point=opening?judge:gaze??facing??new T.Vector3(0,0,.3)
          const desired=T.MathUtils.clamp(Math.atan2(point.x-x,point.z-z)-yaw+idleGlance,-.65,.65)
          glance+=facing?desired:(desired-glance)*(1-Math.exp(-dt*(1.25+.12*(i%4))))
        }
        if(routeKind==='cloudClaims'){
          yaw=0
          nod=-.55
          raise=2.5+.22*sin(time*3+i)
          open=.66
        }
        if(routeKind==='rehearse'){
          yaw=-pair*1.08
          const cough=Math.max(0,sin(time*3+Math.floor(i/2)))**8
          open=.55+.42*sin(time*8+i)
          nod=cough*.42
          lean=cough*.15
          raise=cough*1.2
        }
        if(routeKind==='detour') walk=time*.35
        const moving=expanded&&arrivals[i]<1
        const shifting=expanded&&aisle!==aisleGoal
        const sleeping=expanded&&night&&!path&&!moving&&!leaving
        if(rear&&!leaving){
          rise=i>=28?1:0
          nod-=rise*(.13+.08*sin(local))
          if(active&&!leaving) tilt+=.085*sin(phase*4)
        }
        if(sleeping){
          const wake=Math.max(0,sin(time*.43+i*2.39))**32
          rise=0
          lean=.16*(1-wake)
          nod=(.48+.16*sin(local*1.3))*(1-wake)
          tilt=-pair*.21*(1-wake)
          glance=0
        }
        if(moving||shifting||path){
          const progress=path?division/8:moving?arrivals[i]:clamp((time-aisleStart)/1.35)
          walk=progress
          rise=path?ease(division*2):moving?ease((1-progress)*5):sin(progress*PI)**.5
          bob=.044*sin(walk*PI*12)*rise
          if(path) turn=(Math.atan2(path.side*.72,-.69)-yaw)/PI*ease(division)
          else if(moving&&i>=wanted) turn=1
          else if(shifting) turn=Math.sign(x||1)*(aisleGoal-aisleFrom)*.42*rise
        }
        const shift=expanded?0:back
        const leavingWalk=leaving&&!expanded?walk:0
        body.position.set(x+shift*.18+leavingWalk*2.1*Math.sign(x||1),jump+bob,z-shift*.59-leavingWalk*4.9)
        positions[i].copy(body.position)
        body.rotation.set(lean,yaw+turn*PI,tilt,'YXZ')
        const size=i===child?.79:rear?.91+.08*sin(i*6.7):1
        const outside=path&&(Math.abs(x)>13||z< -15)
        body.scale.setScalar(outside?0:size)
        // The torso changes height independently of the head and limbs.
        body.updateMatrix()
        detail.position.set(0,.08+rise*.17,0)
        detail.rotation.set(0,0,0)
        detail.scale.set(.95,.57+rise*.35,.96)
        place(bodies,i,detail,body)
        if(stones&&rocks){
          const stone=rocks[i%3]
          detail.position.set(0,.78,.43)
          detail.rotation.set(0,0,0)
          detail.scale.setScalar(1)
          place(stone,stone.count++,detail,body)
        }
        for(const side of [-1,1]){
          const index=i*2+(side+1)/2
          const stride=side*sin(walk*PI*12)
          detail.position.set(side*(.235-.1*rise),.205+rise*.04,.25*(1-rise)+stride*.1)
          detail.rotation.set(-.65*(1-rise),0,side*.38*(1-rise))
          detail.scale.set(.165,.235+rise*.03,.235-rise*.11)
          place(knees,index,detail,body)
          detail.position.set(side*(.115+.02*rise),.075+Math.max(0,stride)*.08,.39*(1-rise)+stride*.15)
          detail.rotation.set(0,-side*(1-rise),0)
          detail.scale.setScalar(1)
          place(feet,index,detail,body)
          detail.position.set(side*.26,.58+rise*.3,0)
          const slap=reaction==='laugh'&&i===0&&side===1
          const swing=ending&&reaction==='laugh'?-.4+.38*sin(phase*16):slap?-.38-.46*sin(phase*15):-raise+stride*.42-.72*(1-rise)
          if(stones){
            detail.position.set(side*.26,.88,0)
            detail.rotation.set(-1.34,0,-side*.23)
          }else if(routeKind==='cloudClaims') detail.rotation.set(side===1?-2.6:0,0,side*.35)
          else detail.rotation.set(swing,0,side*(.08+raise*.23))
          detail.scale.set(1,1,1)
          place(arms,index,detail,body)
          hands.setMatrixAt(index,detail.matrix)
        }
        head.position.set(0,.51+rise*.48+(rear?rise*.12:0),0)
        head.rotation.set(nod,glance,0)
        head.scale.setScalar(1)
        place(faces,i,head,body)
        brows.setMatrixAt(i,head.matrix)
        heads[i].set(0,.24,.22).applyMatrix4(head.matrix)
        heights[i]=expanded?heads[i].y+.32:1.65
        angles[i]=yaw+turn*PI+glance
        const scarf=rear?i%5<2:scarves.includes(i)
        detail.position.set(0,0,0)
        detail.rotation.set(0,0,0)
        detail.scale.setScalar(scarf?0:1)
        place(caps,i,detail,head)
        detail.scale.setScalar(scarf?1:0)
        place(wraps,i,detail,head)
        const beardLength=rear?[0,.55,1,.73,0,1.22,0][i%7]:scarf||i===child||i===5?0:i%3===0?1:.56
        detail.scale.set(beardLength?1:0,beardLength,beardLength?1:0)
        place(beards,i,detail,head)
        detail.position.set(0,.105,.254)
        detail.rotation.set(0,0,0)
        detail.scale.set(.075,.012+open*(ending?.105:.064),.02)
        place(mouths,i,detail,head)
      }
      for(const mesh of meshes) mesh.instanceMatrix.needsUpdate=true
    },
    dispose(){stop();rocks?.forEach(mesh=>mesh.geometry.dispose());material.dispose();for(const mesh of meshes) mesh.dispose()}
  }
}
