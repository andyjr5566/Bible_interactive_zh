import * as T from 'three'
import type { PersonLook, ThingLook } from './contract'

import { grainBag } from './grainBag'
import { balance, weightStone } from './weights'

export const sizes:Partial<Record<ThingLook['model'],[number,number]>>={
  grainBag:[.33,.87],scale:[.86,1.65],weightStone:[.16,.32],
  sackHoles:[.57,.045],husks:[.3,.02],date:[.047,.031],
  pillow:[.4,.29],shovel:[.19,.14],pot:[.42,.95],ears:[.58,.37],mat:[.62,.07],folded:[.4,.26],prints:[.38,.04],
  well:[1.08,1.06],table:[1,.81],groove:[.13,.05],bell:[.12,.25],
  purse:[.15,.28],tornRope:[.78,.13],stake:[.23,.83]
}
export const tabletop=.59
export const lidHeight=.374
const earth='#543426',wood='#ae6740',cord='#b79463'
function group(parent:T.Object3D,name:string,visible=true){
  const part=new T.Group()
  part.name=name
  part.visible=visible
  parent.add(part)
  return part
}
function shape(parent:T.Object3D,geometry:T.BufferGeometry,color:string,x:number,y:number,z:number){
  const mesh=new T.Mesh(geometry,new T.MeshLambertMaterial({color}))
  mesh.position.set(x,y,z)
  mesh.castShadow=true
  parent.add(mesh)
  return mesh
}
function lump(parent:T.Object3D,color:string,x:number,y:number,z:number,w:number,h:number,d:number){
  const mesh=shape(parent,new T.DodecahedronGeometry(1),color,x,y,z)
  mesh.scale.set(w,h,d)
  return mesh
}
function tube(parent:T.Object3D,color:string,x:number,y:number,z:number,top:number,bottom:number,height:number,n=12){
  return shape(parent,new T.CylinderGeometry(top,bottom,height,n),color,x,y,z)
}
function ring(parent:T.Object3D,color:string,y:number,r:number,width:number){
  const mesh=shape(parent,new T.TorusGeometry(r,width,6,24),color,0,y,0)
  mesh.rotation.x=Math.PI/2
  return mesh
}
function board(parent:T.Object3D,height:number){
  const disk=group(parent,'roundBoard')
  disk.position.y=height
  tube(disk,wood,0,0,0,.9,.9,.14,40)
  const mud=group(disk,'mud')
  tube(mud,earth,0,-.077,0,.9,.9,.014,40)
  for(let i=-5;i<=5;i++){
    const z=i*.15
    const half=Math.sqrt(.81-z*z)
    const seam=i%3===0
    const line=shape(disk,new T.BoxGeometry(half*(seam?1.98:1.28),.004,seam?.012:.006),seam?'#633b26':'#cf8950',0,.071,z)
    if(!seam) line.position.x=half*.23*Math.sin(i*2)
  }
  for(let i=0;i<15;i++){
    const a=i*2.4
    lump(mud,earth,.86*Math.cos(a),-.05,.86*Math.sin(a),.12,.035+.013*Math.sin(i),.12)
  }
}
function well(root:T.Group,look:ThingLook){
  tube(root,'#271c19',0,.012,0,.81,.81,.012,32)
  for(let i=0;i<3;i++){
    const wall=shape(root,new T.CylinderGeometry(.78-i*.04,.74-i*.04,.09,32,1,true),
      ['#634533','#463026','#30211d'][i],0,.243-i*.09,0)
    wall.material.side=T.DoubleSide
  }
  for(let i=0;i<14;i++){
    const a=i*Math.PI/7
    const stone=lump(root,['#a88a6e','#c49d77','#94765d'][i%3],.88*Math.sin(a),.14,.88*Math.cos(a),.26,.19,.17)
    stone.rotation.y=a
  }
  const legs=group(root,'legs',!!look.legs&&!look.cover)
  for(const x of [-1,1]) for(const z of [-1,1]){
    const leg=group(legs,'leg')
    leg.position.set(x*.25,.08,z*.24)
    leg.rotation.set(z*.23,0,-x*.24)
    const h=x===z?.8:.66
    tube(leg,'#935638',0,h/2,0,.086,.15,h)
    lump(leg,'#bc865d',0,h-.22,0,.126,.16,.12)
    for(const side of [-1,1]) lump(leg,'#372722',side*.053,h,0,.064,.115,.112)
  }
  board(group(root,'cover',!!look.cover),lidHeight)
}
function table(root:T.Group,look:ThingLook){
  for(let i=0;i<3;i++){
    const a=i*2*Math.PI/3
    lump(root,'#92765d',.56*Math.sin(a),.25,.56*Math.cos(a),.3,.31,.32)
  }
  board(root,tabletop)
  const bread=group(root,'bread',look.bread!==false)
  for(let i=0;i<3;i++){
    const x=(i-1)*.36,z=i===1?-.23:.16
    lump(bread,'#e5ae61',x,.71,z,.22,.068,.18)
    for(let j=-1;j<=1;j++) lump(bread,'#ae6d38',x+j*.07,.766,z,.018,.006,.06).rotation.y=.4
  }
}
function rope(parent:T.Object3D,points:T.Vector3[],color:string,width:number){
  const path=new T.CatmullRomCurve3(points)
  shape(parent,new T.TubeGeometry(path,32,width,7),color,0,0,0)
}
const hemp='#a36738'
function torn(root:T.Group,knots=7){
  for(const side of [-1,1]){
    const arc=(t:number)=>new T.Vector3(side*(.15+.59*t),.03,.13*Math.sin(t*Math.PI)-.08*t)
    const points=Array.from({length:9},(_,i)=>arc(i/8))
    rope(root,points,hemp,.026)
    const count=side===1?Math.ceil(knots/2):Math.floor(knots/2)
    for(let i=0;i<count;i++){
      const t=(i+.55)/(count+.25)
      const knot=group(root,'knot')
      knot.position.copy(arc(t))
      knot.position.y=.047
      knot.rotation.y=-Math.atan2(.13*Math.PI*Math.cos(t*Math.PI)-.08,side*.59)
      for(const turn of [-1,1]){
        const loop=shape(knot,new T.TorusGeometry(.032,.014,6,16),turn<0?hemp:'#b98149',turn*.012,0,0)
        loop.rotation.y=Math.PI/2+turn*.62
      }
      lump(knot,'#90572f',0,.012,0,.038,.032,.034)
    }
    for(let i=-3;i<=3;i++){
      const start=points[0]
      const end=new T.Vector3(side*(.028+.015*Math.cos(i*3)),.039+.027*Math.cos(i*2),i*.033)
      const bend=start.clone().lerp(end,.55)
      bend.y+=.018+.01*Math.sin(i)
      bend.z+=.012*Math.cos(i*4)
      rope(root,[start,bend,end],i%2?hemp:'#d49a55',.008)
    }
  }
}

function groove(root:T.Group){
  root.name='groove'
  // 貼平在沙上，靠深淺畫出凹下去的樣子；一做高就會像一條繩子擺在地上
  const vertices:number[]=[], colors:number[]=[], indices:number[]=[]
  const palette=['#eac192','#f6d3a4','#a8744c','#bf8a5e','#c59064','#d6a273','#f6d3a4','#eac192']
  for(let i=0;i<=48;i++){
    const z=i/48-.5
    const stamp=i%8===4
    const left=.1+.003*Math.sin(i*1.8)
    const right=.1+.003*Math.cos(i*2.3)
    const xs=[-.13+.007*Math.sin(i*2.4),-left,-left*.73,-.035,.035,
      right*.73,right,.13-.006*Math.cos(i*1.9)]
    const heights=[.006,.009,.007,.006,.006,.007,.009,.006]
    xs.forEach((x,j)=>{
      const pressed=stamp&&j>=2&&j<=5
      vertices.push(x,heights[j],z)
      new T.Color(pressed?'#a06c46':palette[j]).toArray(colors,colors.length)
      const n=i*8+j
      if(i&&j) indices.push(n-9,n-1,n,n-9,n,n-8)
    })
  }
  const surface=new T.BufferGeometry()
  surface.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  surface.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  surface.setIndex(indices)
  surface.computeVertexNormals()
  root.add(new T.Mesh(surface,new T.MeshLambertMaterial({vertexColors:true})))
}
function block(parent:T.Object3D,color:string,x:number,y:number,z:number,w:number,h:number,d:number){
  return shape(parent,new T.BoxGeometry(w,h,d),color,x,y,z)
}

function pillow(root:T.Group,look:ThingLook){
  if(look.purse){
    const bag=handmade({kind:'thing',model:'purse'})!
    bag.name='purse'
    bag.scale.setScalar(.72)
    bag.rotation.x=PI/2
    bag.position.set(.18,.105,.13)
    root.add(bag)
  }
  const cushion=new T.SphereGeometry(1,20,12)
  const points=cushion.attributes.position
  for(let i=0;i<points.count;i++){
    const x=points.getX(i),y=points.getY(i),z=points.getZ(i)
    const dent=Math.exp(-4*(x*x+z*z))
    points.setXYZ(i,.36*x,.132*y-.075*dent*Math.max(0,y),.244*z)
  }
  cushion.computeVertexNormals()
  shape(root,cushion,'#d6a569',0,.13,0)
  const seam=ring(root,'#946340',.13,.36,.008)
  seam.scale.y=.678
  for(let i=0;i<7;i++){
    const straw=tube(root,i%2?'#f8d578':'#d6a33e',-.31,.13+.009*i,.125,.003,.007,.18,5)
    straw.rotation.set(.6,0,1.18+.14*i)
  }
}

const PI=Math.PI
function shovel(root:T.Group,held:boolean){
  const tool=group(root,'shaft')
  tube(tool,'#94522c',0,.16,0,.031,.033,1.16)
  for(const y of [0,.39]){
    tube(tool,'#e4b474',0,y,0,.036,.037,.14)
    for(let i=0;i<4;i++){
      const mark=ring(tool,'#f6d19a',y-.048+i*.029,.036,.0025)
      mark.rotation.z=.12
    }
  }
  tube(tool,'#563d33',0,-.415,0,.045,.065,.14)
  const blade=new T.Shape()
  blade.moveTo(-.13,0)
  blade.lineTo(.13,0)
  blade.lineTo(.14,-.24)
  blade.lineTo(0,-.35)
  blade.lineTo(-.14,-.24)
  blade.closePath()
  shape(tool,new T.ExtrudeGeometry(blade,{depth:.025,bevelEnabled:false}),'#76625a',0,-.46,-.012)
  for(const s of [-1,1]) block(tool,'#a99984',s*.12,-.58,.018,.027,.237,.032)
  if(!held){
    tool.rotation.x=-PI/2
    tool.position.set(0,.046,-.035)
  }
}

function pot(root:T.Group){
  for(let i=0;i<3;i++){
    const a=i*2*PI/3
    lump(root,'#917663',.24*Math.sin(a),.118,.24*Math.cos(a),.19,.14,.17)
  }
  tube(root,'#5e4031',0,.385,0,.38,.27,.32,24)
  tube(root,'#734835',0,.542,0,.387,.379,.035,24)
  tube(root,'#c78b54',0,.561,0,.355,.355,.008,24)
  ring(root,'#422d24',.563,.375,.023)
  for(let i=0;i<39;i++){
    const r=.31*Math.sqrt(i/39),a=i*2.4
    const bean=lump(root,['#8b4224','#a5532e','#edbc79'][i%3],r*Math.sin(a),.568,r*Math.cos(a),.032,.014,.019)
    bean.rotation.y=a
  }
  for(let i=0;i<3;i++){
    const vapor=group(root,'steam')
    vapor.position.set((i-1)*.15,.59,.06*Math.sin(i))
    const path=new T.CatmullRomCurve3([0,1,2,3,4].map(j=>new T.Vector3(.043*Math.sin(j*1.7+i),j*.087,0)))
    const mesh=new T.Mesh(new T.TubeGeometry(path,16,.017,6),new T.MeshBasicMaterial({
      color:'#fff7e8',transparent:true,opacity:.16,depthWrite:false
    }))
    vapor.add(mesh)
  }
}

function clothEar(parent:T.Object3D,side:number){
  const ear=group(parent,'clothEar')
  const fabric='#d7aa77'
  tube(ear,fabric,0,.22,0,.193,.154,.44,12)
  const lining=shape(ear,new T.SphereGeometry(1,12,10),fabric,0,.61,0)
  lining.scale.set(.19,.52,.16)
  lump(ear,'#ae6851',0,.69,.105,.114,.36,.062)
  ring(ear,'#704333',.087,.164,.021)
  for(let i=0;i<10;i++){
    const y=.32+i*.073
    const radius=Math.sqrt(1-((y-.61)/.52)**2)
    for(const s of [-1,1]){
      const stitch=block(ear,'#573d32',s*.143*radius,y,.098*radius,.051,.018,.028)
      stitch.rotation.set(0,-s*.68,s*.44)
    }
  }
  ear.rotation.z=-side*.06
  return ear
}

function mat(root:T.Group){
  block(root,'#bf8b46',0,.017,0,1.16,.034,2.44)
  for(let i=-11;i<=11;i++){
    block(root,i%3?'#e2ba72':'#d2a25d',i*.05,.034,0,.048,.007,2.44)
  }
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      block(root,i%2?'#764626':'#f6d58d',s*(.46+i*.031),.04,0,.026,.009,2.44)
    }
    for(let i=-11;i<=11;i++){
      block(root,'#ddaa61',i*.05,.021,s*1.25,.031,.014,.09)
    }
    for(let i=-19;i<=19;i++){
      block(root,'#80512e',s*.51,.046,i*.062,.072,.006,.029).rotation.y=s*.34
    }
  }
}

function folded(root:T.Group,color:string){
  const hem='#56342c'
  for(let i=0;i<3;i++){
    const y=.045+i*.076
    const cloth=shape(root,new T.SphereGeometry(1,16,8),color,0,y,0)
    const points=cloth.geometry.attributes.position
    for(let j=0;j<points.count;j++){
      const squash=(v:number)=>Math.sign(v)*Math.abs(v)**.42
      points.setXYZ(j,.38*squash(points.getX(j)),.054*squash(points.getY(j)),.24*squash(points.getZ(j)))
    }
    cloth.geometry.computeVertexNormals()
    block(root,hem,0,y,.239,.63,.025,.009)
  }
  block(root,hem,0,.238,.18,.69,.012,.063)
  block(root,'#dcad6a',0,.245,.18,.68,.004,.012)
}

export function prints(root:T.Object3D,length:number){
  if(root.userData.length===length) return
  root.userData.length=length
  const materials=new Set<T.Material>()
  for(const child of [...root.children]){
    if(child instanceof T.Mesh){
      child.geometry.dispose()
      materials.add(child.material)
    }
    root.remove(child)
  }
  for(const material of materials) material.dispose()
  const material=new T.MeshBasicMaterial({color:'#ae774d',polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
  const hole=material.clone()
  hole.color.set('#845536')
  const count=Math.max(1,Math.round(length/.39))
  const scale=Math.min(1,length/count/.31)
  const mark=(x:number,z:number,w:number,d:number,angle=0)=>{
    const mesh=new T.Mesh(new T.CircleGeometry(1,12),w===d?hole:material)
    mesh.rotation.set(-PI/2,0,angle)
    mesh.position.set(x,.002,z)
    mesh.scale.set(w*scale,d*scale,1)
    root.add(mesh)
  }
  for(let i=0;i<count;i++){
    const s=i%2?1:-1
    const z=length*((i+.5)/count-.5)
    mark(s*.086,z-.065*scale,.048,.066,-s*.12)
    mark(s*.1,z+.035*scale,.061,.081,-s*.12)
    for(let j=0;j<5;j++) mark(s*(.063+j*.022),z+(.127-.006*j)*scale,.014-j*.001,.018)
    mark(.31,z,.04,.04)
  }
}

export function bedding(look:PersonLook,rig:T.Object3D){
  const legs=new T.Group()
  legs.name='restingLegs'
  const torso=group(rig,'restingTorso')
  const width=look.body==='round'?.38:look.body==='old'?.29:.24
  const hip=.66
  const shoulder=rig.getObjectByName('upperArm_R')!.position.y
  const body=tube(torso,look.robe,0,(hip+shoulder)/2,0,width*.9,width,shoulder-hip+.14,16)
  body.scale.z=.69
  const belt=ring(torso,look.sash,hip+.07,width*.99,.022)
  belt.scale.y=.69
  const skirt=tube(legs,look.robe,0,.2,.323,width*.86,width,.72,16)
  skirt.rotation.x=-PI/2
  skirt.scale.z=.51
  const border=ring(legs,look.sash,.2,width*.86,.016)
  border.rotation.x=0
  border.position.z=.674
  border.scale.y=.51
  for(const s of [-1,1]){
    lump(legs,look.robe,s*.12,.18,.58,.143,.142,.282)
    lump(legs,look.skin,s*.12,.152,.83,.084,.086,.145)
    const foot=lump(legs,look.skin,s*.12,.239,.92,.084,.168,.086)
    foot.rotation.x=.19
  }
  const cushion=lump(legs,'#d5a36c',0,.14,-.66,.39,.149,.32)
  cushion.name='headrest'
  return {torso,legs,hip,cushion}
}

export function wraps(hand:T.Object3D){
  const wrap=group(hand,'handWraps')
  for(let i=0;i<5;i++){
    const band=tube(wrap,i%2?'#e1c497':'#f3dfbb',0,-.008-i*.027,0,.09,.09,.034,12)
    band.rotation.z=.12*Math.sin(i)
  }
  lump(wrap,'#f0dcb7',0,-.06,0,.087,.095,.087)
}

export function disguise(root:T.Object3D,look:import('./contract').AnimalLook){
  const head=root.getObjectByName('head')!
  if(look.fakeEars){
    const ears=group(head,'fakeEars')
    for(const s of [-1,1]){
      const ear=clothEar(ears,s)
      ear.position.set(s*.36,.29,.344)
      ear.scale.x=1.17
    }
  }
  if(look.sandals){
    for(const leg of ['front_L','front_R','back_L','back_R']){
      const shoe=group(root.getObjectByName(leg)!,leg==='front_L'?'sandal':'hoofSandal')
      shoe.position.set(0,-.548,.024)
      for(const [y,color] of [[.009,'#573024'],[.023,'#c37a40']] as const){
        const sole=tube(shoe,color,0,y,0,.153,.153,.018,16)
        sole.scale.z=1.38
      }
      for(const s of [-1,1]){
        const strap=shape(shoe,new T.TorusGeometry(.128,.025,6,16,PI),'#864024',0,.045,s*.062)
        strap.rotation.y=s*.44
        strap.scale.y=.84
      }
      lump(shoe,'#e6a34f',0,.139,0,.045,.025,.04)
    }
  }
}

export function handmade(look:ThingLook){
  const root=new T.Group()
  switch(look.model){
    case 'grainBag': root.add(grainBag()); break
    case 'scale': table(root,{...look,bread:false}); balance(root); break
    case 'weightStone': root.add(weightStone(look.size)); break
    case 'sackHoles': sackHoles(root); break
    case 'husks': husks(root); break
    case 'date': dryDate(root); break
    case 'pillow': pillow(root,look); break
    case 'shovel': shovel(root,!!look.heldBy); break
    case 'pot': pot(root); break
    case 'ears':
      for(const side of [-1,1]){
        const ear=clothEar(root,side)
        ear.scale.setScalar(.65)
        ear.rotation.x=PI/2
        ear.position.set(side*.23,.129,-.33)
      }
      rope(root,[new T.Vector3(-.23,.07,-.31),new T.Vector3(0,.024,-.53),new T.Vector3(.23,.07,-.31)],cord,.017)
      break
    case 'mat': mat(root); break
    case 'folded': folded(root,look.color??'#ac5137'); break
    case 'prints': prints(root,1); break
    case 'well': well(root,look); break
    case 'table': table(root,look); break
    case 'groove': groove(root); break
    case 'bell':
      shape(root,new T.CylinderGeometry(.05,.098,.13,12,1,true),'#db963c',0,.09,0).material.side=T.DoubleSide
      tube(root,'#c18436',0,.155,0,.05,.05,.008)
      ring(root,'#894918',.034,.094,.009)
      ring(root,'#f0bd59',.07,.079,.006)
      lump(root,'#553120',0,.027,0,.029,.028,.029)
      shape(root,new T.TorusGeometry(.034,.009,6,14),'#734029',0,.188,0)
      break
    case 'purse':
      lump(root,'#b35634',0,.105,0,.145,.123,.11)
      tube(root,'#cc7348',0,.215,0,.081,.044,.08,9)
      ring(root,cord,.182,.059,.013)
      for(const side of [-1,1]) tube(root,cord,side*.038,.135,.074,.009,.009,.108).rotation.z=side*.52
      break
    case 'tornRope': torn(root,look.knots); break
    case 'stake':
      tube(root,wood,0,.37,0,.077,.096,.8,8).rotation.z=.06
      tube(root,'#d69455',-.022,.771,0,.072,.077,.023,8)
      for(let i=0;i<3;i++) ring(root,hemp,.53+i*.041,.087,.024)
      rope(root,[new T.Vector3(.07,.55,0),new T.Vector3(.16,.44,.07),new T.Vector3(.19,.23,.09)],hemp,.025)
      break
    default: return undefined
  }
  return root
}

// The worn fur shares the original coat vertices, including the underside.
export function wornNeck(root:T.Object3D,coat:string){
  const base=new T.Color(coat)
  const light=base.clone().lerp(new T.Color('#e9bd8e'),.92)
  for(const part of [root,root.getObjectByName('head')!]){
    const mesh=part.children.find(o=>o instanceof T.Mesh) as T.Mesh
    const {position,color}=mesh.geometry.attributes
    const offset=part===root?.568:0
    for(let i=0;i<position.count;i++){
      const z=position.getZ(i)-offset
      if(z<-.12||z>.22||Math.abs(position.getY(i)-(part===root?1.03:0))>.53) continue
      if(Math.abs(color.getX(i)-base.r)>.001||Math.abs(color.getY(i)-base.g)>.001) continue
      color.setXYZ(i,light.r,light.g,light.b)
    }
  }
}

const flax='#dfaa63'
export function tether(head:T.Object3D,root:T.Object3D){
  const loop=group(head,'neckRope')
  loop.position.set(0,.074,.16)
  const collar=ring(loop,flax,0,.448,.023)
  collar.rotation.x=0
  collar.scale.y=.441/.448
  const knot=lump(loop,flax,.448,0,0,.043,.044,.045)
  knot.name='neckKnot'
  const stake=group(root,'tetherStake')
  stake.position.set(1.13,0,.47)
  tube(stake,wood,0,.23,0,.058,.075,.5,8)
  ring(stake,flax,.39,.068,.023)
  const tie=lump(stake,flax,-.068,.39,0,.036,.036,.036)
  tie.name='stakeKnot'
  const cord=group(root,'tetherLine')
  const geometry=new T.CylinderGeometry(.021,.021,1,7,20,true)
  const mesh=shape(cord,geometry,flax,0,0,0)
  mesh.frustumCulled=false
  const points=geometry.attributes.position
  const rest=points.clone()
  const start=new T.Vector3(),end=new T.Vector3(),axis=new T.Vector3()
  const across=new T.Vector3(),up=new T.Vector3(),point=new T.Vector3()
  const update=()=>{
    root.worldToLocal(knot.getWorldPosition(start))
    root.worldToLocal(tie.getWorldPosition(end))
    axis.subVectors(end,start)
    across.set(-axis.z,0,axis.x).normalize()
    for(let i=0;i<points.count;i++){
      const t=rest.getY(i)+.5
      point.lerpVectors(start,end,t)
      point.y-=.68*t*(1-t)
      up.copy(axis)
      up.y+=.68*(2*t-1)
      up.cross(across).normalize()
      point.addScaledVector(across,rest.getX(i)).addScaledVector(up,rest.getZ(i))
      points.setXYZ(i,point.x,point.y,point.z)
    }
    points.needsUpdate=true
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
  }
  update()
  return update
}

export function bucket(){
  const woodwork=new T.Group()
  woodwork.name='bucket'
  const base=tube(woodwork,earth,0,.009,0,.109,.107,.018,10)
  base.name='bucketFloor'
  for(let i=0;i<10;i++){
    const angle=i*Math.PI/5
    const plank=shape(woodwork,new T.BoxGeometry(.073,.212,.013),i%2?'#b67843':'#cb9057',
      .112*Math.sin(angle),.105,.112*Math.cos(angle))
    plank.rotation.order='YXZ'
    plank.rotation.set(.095,angle,0)
  }
  for(const y of [.047,.164]) ring(woodwork,flax,y,.108+.095*y,.009)
  const handle=group(woodwork,'bucketHandle')
  rope(handle,[[-.125,.18,0],[-.115,.28,0],[-.055,.34,0],[0,.35,0],[.055,.34,0],[.115,.28,0],[.125,.18,0]]
    .map(p=>new T.Vector3(...p)),flax,.012)
  return woodwork
}

export function spots(root:T.Object3D){
  const mesh=root.children.find(o=>o instanceof T.Mesh) as T.Mesh
  const {position,color}=mesh.geometry.attributes
  const white=new T.Color('#fff2d9')
  for(let i=0;i<position.count;i++){
    const x=Math.abs(position.getX(i)),y=position.getY(i),z=position.getZ(i)
    if(x<.29||y<.63||y>1.42) continue
    if(((z+.32)/.39)**2+((y-1.09)/.34)**2<1||((z-.42)/.24)**2+((y-.94)/.28)**2<1)
      color.setXYZ(i,white.r,white.g,white.b)
  }
}

function stain(parent:T.Object3D,x:number,y:number,r:number){
  const ray=new T.Raycaster()
  parent.updateWorldMatrix(true,true)
  const origin=parent.localToWorld(new T.Vector3(x,y,1))
  const direction=new T.Vector3(0,0,-1).transformDirection(parent.matrixWorld)
  ray.set(origin,direction)
  const hit=ray.intersectObjects(parent.children.filter(o=>o instanceof T.Mesh),false)[0]
  if(!hit) return
  const mud=group(parent,'mud')
  const point=parent.worldToLocal(hit.point)
  lump(mud,earth,point.x,point.y,point.z,r,r*.74,r*.32).rotation.z=.42
  lump(mud,earth,point.x+r*.67,point.y+r*.65,point.z,r*.46,r*.37,r*.23)
}

function standingVeil(root:T.Group,head:T.Object3D,look:PersonLook){
  const veil=group(head,'veil')
  // Open the front below the crown. Each row follows the face or flares over the shoulders.
  const rows=[
    [.575,.01,.01,0,0],[.55,.17,.17,0,0],[.48,.266,.245,0,.48],
    [.39,.318,.295,0,.85],[.25,.36,.334,0,1.01],[.06,.374,.35,-.025,1.04],
    [-.12,.42,.38,-.05,1.15],[-.31,.49,.436,-.075,1.46],[-.48,.51,.44,-.09,1.68]
  ]
  const vertices:number[]=[]
  const indices:number[]=[]
  const steps=40
  for(const [y,width,depth,offset,opening] of rows){
    for(let i=0;i<=steps;i++){
      const a=opening+(2*Math.PI-2*opening)*i/steps
      const fold=1+.035*Math.cos(9*a)
      vertices.push(width*Math.sin(a)*fold,y,offset+depth*Math.cos(a)*fold)
      const k=vertices.length/3-1
      if(k>steps&&i) indices.push(k-steps-2,k-1,k,k-steps-2,k,k-steps-1)
    }
  }
  const cloth=new T.BufferGeometry()
  cloth.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  cloth.setIndex(indices)
  cloth.computeVertexNormals()
  const fabric=shape(veil,cloth,look.sash,0,0,0)
  fabric.material.side=T.DoubleSide
  const shawl=group(root,'shawl')
  const gold='#e6b971'
  for(const s of [-1,1]){
    const side=s===1?'L':'R'
    const path=(points:number[][],radius:number)=>rope(veil,
      points.map(([x,y,z])=>new T.Vector3(s*x,y,z)),look.hairColor,radius)
    path([[.008,.47,.181],[.104,.429,.204],[.198,.353,.19],[.246,.24,.145],
      [.256,.09,.134],[.231,-.066,.19],[.26,-.24,.28],[.235,-.36,.31]],.057)
    path([[.22,.29,.165],[.252,.15,.148],[.223,.015,.158],[.204,-.13,.195]],.034)
    const eye=head.getObjectByName('eye_'+side)!
    for(let i=0;i<3;i++){
      const lash=lump(eye,look.hairColor,s*(.061+i*.016),.073-i*.011,.049,.009,.031,.009)
      lash.rotation.z=-s*(.55+i*.3)
    }
    const fold=lump(shawl,gold,s*.164,1.21,0,.16,.106,.209)
    fold.rotation.z=-s*.32
    const tail=lump(shawl,gold,s*.134,1.03,.146,.078,.221,.045)
    tail.rotation.z=s*.15
  }
  lump(shawl,gold,0,1.235,-.12,.245,.098,.095)
}

export function dress(root:T.Group,look:PersonLook){
  const head=root.getObjectByName('head')!
  const style=look.body==='child'?'slim':look.body
  const width={round:.42,old:.29,slim:.23}[style]
  if(look.extras?.includes('mud')){
    stain(head,.18,.14,.065)
    for(const name of ['body_'+style,'raised']){
      const body=root.getObjectByName(name)
      if(body){
        stain(body,-width*.48,.48,.109)
        stain(body,width*.37,.74,.075)
      }
    }
    for(const side of ['L','R']) stain(root.getObjectByName('forearm_'+side)!,0,-.12,.061)
  }
  if(look.hair==='veil'&&style==='slim') standingVeil(root,head,look)
  if(look.hair!=='scarf') return
  const scarf=group(head,'scarf')
  const color=look.hairColor
  lump(scarf,color,0,.34,-.08,.354,.287,.29)
  lump(scarf,color,0,.12,-.208,.357,.435,.224)
  lump(scarf,look.sash,0,-.274,-.198,.326,.043,.195)
  lump(scarf,color,0,-.231,-.198,.334,.064,.2)
  lump(scarf,'#39251e',0,.42,.214,.227,.046,.067)
  const edge=(points:number[][])=>rope(scarf,points.map(p=>new T.Vector3(...p)),look.sash,.026)
  edge([[-.287,.345,.158],[-.19,.46,.236],[0,.491,.259],[.19,.46,.236],[.287,.345,.158]])
  for(const side of [-1,1]){
    lump(scarf,color,side*.282,.088,-.043,.121,.36,.205).rotation.z=side*.13
    lump(scarf,color,side*.263,-.16,.066,.13,.11,.161)
    edge([[side*.287,.345,.158],[side*.303,.22,.172],[side*.28,.065,.172],
      [side*.22,-.064,.157],[side*.253,-.158,.197],[side*.342,-.215,.096],[side*.31,-.255,-.12]])
  }
  const skirt=root.getObjectByName('raised')!
  const hem=tube(skirt,look.robe,0,.224,0,width*.92,width*1.12,.34,16)
  hem.scale.z=.85
  const border=ring(skirt,look.sash,.068,width*1.11,.016)
  border.scale.y=.85
}

export function seatedShoulder(look:PersonLook){
  return look.body==='old'?.51:.56
}

export function seatedRobe(look:PersonLook){
  const seat=new T.Group()
  seat.name='seatedRobe'
  const width=look.body==='round'?.41:look.body==='old'?.29:.24
  const shoulder=seatedShoulder(look)
  const robe=look.robe
  const skirt=tube(seat,robe,0,.116,.11,width*.94,width*1.28,.22,18)
  skirt.scale.z=.39/width
  const border=ring(seat,look.sash,.023,width*1.28,.016)
  border.position.z=.11
  border.scale.y=.39/width
  const torso=tube(seat,robe,0,(shoulder+.12)/2,0,width*.94,width,shoulder-.04,16)
  torso.scale.z=.83
  torso.visible=look.pose!=='lean'
  const belt=ring(seat,look.sash,.32,width*.99,.018)
  belt.scale.y=.83
  belt.visible=look.pose!=='lean'
  for(const side of [-1,1]){
    const x=side*width*.7
    lump(seat,robe,x,.19,.218,.17,.175,.29).rotation.x=-.36
    const knee=lump(seat,robe,x,.257,.315,.155,.155,.17)
    knee.name=side<0?'knee_R':'knee_L'
    const foot=lump(seat,look.extras?.includes('bareFoot')?look.skin:'#623824',x,.078,.53,.103,.072,.151)
    foot.name=side<0?'foot_R':'foot_L'
  }
  return seat
}

// 麥袋底下留下的麥殼：袋子還在的時候被蓋住，拿走才看得到。
function husks(root:T.Group){
  for(let i=0;i<22;i++){
    const angle=i*2.4,far=.05+.075*Math.sqrt(i)
    const husk=lump(root,['#8a5a2b','#b9823f','#6f4520'][i%3],far*Math.cos(angle),.007,far*Math.sin(angle)*1.15,.017,.006,.036)
    husk.rotation.y=i*1.9
  }
}

function sackHoles(root:T.Group){
  const outline=new T.Shape()
  const edge=[[-.51,-.66],[-.24,-.64],[.12,-.67],[.52,-.65],[.54,-.52],
    [.5,-.14],[.56,.14],[.53,.55],[.48,.66],[.21,.64],[-.17,.68],
    [-.49,.65],[-.55,.48],[-.52,.12],[-.56,-.21],[-.54,-.56]]
  outline.moveTo(edge[0][0],edge[0][1])
  for(const [x,y] of edge.slice(1)) outline.lineTo(x,y)
  outline.closePath()
  const cuts=[[-.39,.16,.092,.115],[0,.422,.178,.158],[.39,.16,.092,.115]]
  for(const [x,y,w,h] of cuts){
    const hole=new T.Path()
    for(let i=0;i<40;i++){
      const angle=i*PI/20
      const radius=1+.036*Math.sin(7*angle)+.025*Math.cos(13*angle)
      const u=x+w*radius*Math.cos(angle),v=y+h*radius*Math.sin(angle)
      if(i===0) hole.moveTo(u,v)
      else hole.lineTo(u,v)
    }
    hole.closePath()
    outline.holes.push(hole)
  }
  // The dark lower layer shows through the three openings in the upper cloth.
  const backing=shape(root,new T.ShapeGeometry(new T.Shape(outline.getPoints())),'#382316',0,.009,0)
  backing.rotation.x=-PI/2
  const cloth=shape(root,new T.ExtrudeGeometry(outline,{depth:.021,bevelEnabled:false}),'#d2a66a',0,.01,0)
  cloth.rotation.x=-PI/2
  const weave=new Uint8Array(64*64*4)
  for(let y=0;y<64;y++) for(let x=0;x<64;x++){
    const warp=(x>>2)%2===(y>>2)%2
    const thread=warp?x%4:y%4
    const shade=[148,235,255,202][thread]-14*Math.sin(x*7+y*13)
    weave.set([shade,shade,shade,255],(y*64+x)*4)
  }
  const map=new T.DataTexture(weave,64,64)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.repeat.set(6,6)
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=map.needsUpdate=true
  cloth.material.map=map
  cloth.geometry.addEventListener('dispose',()=>map.dispose())
  const seam=(path:T.Path,color:string,width:number)=>{
    const points=path.getPoints().map(p=>new T.Vector3(p.x,.032,-p.y))
    const line=new T.CatmullRomCurve3(points.slice(0,-1),true)
    shape(root,new T.TubeGeometry(line,128,width,6,true),color,0,0,0)
    return line
  }
  const border=seam(outline,'#89532d',.012)
  for(const hole of outline.holes) seam(hole,'#b17b48',.008)
  for(let i=0;i<104;i++){
    const point=border.getPointAt(i/104)
    const tangent=border.getTangentAt(i/104)
    const stitch=lump(root,'#f3d69b',point.x,.043,point.z,.017,.004,.004)
    stitch.rotation.y=-Math.atan2(tangent.z,tangent.x)+.36
  }
}

function dryDate(root:T.Group){
  const skin=new T.SphereGeometry(1,96,64)
  skin.rotateZ(PI/2)
  const points=skin.attributes.position
  const colors=[]
  for(let i=0;i<points.count;i++){
    const x=points.getX(i),y=points.getY(i),z=points.getZ(i)
    const angle=Math.atan2(y,z)
    const crease=angle*11+1.9*Math.sin(6*x+3*angle)+.8*Math.sin(13*x-5*angle)
    const dent=Math.pow(.5+.5*Math.cos(crease),5)
    const radius=1-.16*dent+.04*Math.sin(19*x+7*angle)-.14*x*x
    points.setXYZ(i,.046*x,.014*y*radius,.026*z*radius*(1-.12*x))
    colors.push(...new T.Color('#a44725').multiplyScalar(.56+.39*y-.39*dent+.16*Math.sin(crease)).toArray())
  }
  skin.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  skin.computeVertexNormals()
  const fruit=shape(root,skin,'#ffffff',0,.014,0)
  fruit.material.vertexColors=true
  lump(root,'#543121',-.044,.014,0,.005,.006,.007)
}

// 穿在自己衣服外面的一件外衣：照身體的外形量出一層，前面敞開，露出裡面那件；袖子跟著手臂動。
export function secondCloak(rig:T.Object3D,look:PersonLook){
  const cloak=group(rig,'secondCloak')
  const color=look.cloak2??'#91432c'
  const trim=new T.Color(color).lerp(new T.Color('#efb468'),.48).getStyle()
  rig.updateWorldMatrix(true,true)
  const body:T.Object3D[]=[]
  rig.traverse(part=>{
    if(!(part instanceof T.Mesh)) return
    for(let at:T.Object3D|null=part;at&&at!==rig;at=at.parent) if(/^(head|upperArm_|secondCloak)/.test(at.name)) return
    body.push(part)
  })
  const shoulder=rig.getObjectByName('upperArm_R')!.position.y
  const sash=new T.Color(look.sash)
  const hem=.05,top=shoulder+.1,rows=22,columns=44
  // 量身體：從外面往中軸看，碰到的地方就是衣服要包住的地方。
  const measured=Array.from({length:rows+1},(_,row)=>Array.from({length:columns},(_,col)=>{
    const angle=2*PI*col/columns,y=hem+(top-hem)*row/rows
    const from=new T.Vector3(2*Math.sin(angle),y,2*Math.cos(angle)),to=new T.Vector3(0,y,0)
    rig.localToWorld(from);rig.localToWorld(to)
    const hit=new T.Raycaster(from,to.sub(from).normalize()).intersectObjects(body,false).find(at=>{
      const paint=((at.object as T.Mesh).geometry.attributes.color) // 腰帶的結不算，免得外衣跟著鼓起來
      return !paint||Math.hypot(paint.getX(at.face!.a)-sash.r,paint.getY(at.face!.a)-sash.g,paint.getZ(at.face!.a)-sash.b)>.02
    })
    if(!hit) return 0
    const at=rig.worldToLocal(hit.point.clone())
    return Math.hypot(at.x,at.z)
  }))
  const radius=(angle:number,t:number)=>{
    const row=t*rows,col=((angle/(2*PI)*columns)%columns+columns)%columns
    let far=0
    for(const r of [Math.floor(row),Math.ceil(row)]) for(let c=-1;c<=2;c++){
      const value=measured[T.MathUtils.clamp(r,0,rows)][(Math.floor(col)+c+columns)%columns]
      far=Math.max(far,value)
    }
    return Math.max(far,.15)+.042+.012*Math.cos(9*angle)*(1-t)
  }
  // 敞開的寬度：下襬寬、腰部窄、領口再寬一點。
  const opening=(t:number)=>.44-.12*Math.sin(PI*Math.min(1,t*1.15))
  const point=(u:number,t:number,out=0)=>{
    const angle=T.MathUtils.lerp(opening(t),2*PI-opening(t),u)
    const r=radius(angle,t)+out
    return new T.Vector3(r*Math.sin(angle),hem+(top-hem)*t,r*Math.cos(angle))
  }
  const vertices:number[]=[],indices:number[]=[]
  for(let row=0;row<=rows;row++) for(let col=0;col<=columns;col++){
    vertices.push(...point(col/columns,row/rows).toArray())
    const i=row*(columns+1)+col
    if(row&&col) indices.push(i-columns-2,i,i-columns-1,i-columns-2,i-1,i)
  }
  const fabric=new T.BufferGeometry()
  fabric.setIndex(indices)
  fabric.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  fabric.computeVertexNormals()
  shape(cloak,fabric,color,0,0,0).material.side=T.DoubleSide
  const line=(from:number,to:number,at:(v:number)=>T.Vector3,size:number)=>
    rope(cloak,Array.from({length:89},(_,i)=>at(from+(to-from)*i/88)),trim,size)
  for(const u of [0,1]) line(0,1,t=>point(u,t,.004),.016)
  for(const t of [.012,.055]) line(0,1,u=>point(u,t,.004),.01)
  line(0,1,u=>point(u,1,.002),.014)
  // 袖子：照原來的袖子放大一點，換成外衣的顏色。
  const sleeves:T.Object3D[]=[]
  const robe=new T.Color(look.robe)
  for(const side of ['L','R']){
    const arm=rig.getObjectByName('upperArm_'+side)!
    const own=arm.children.find((part):part is T.Mesh=>part instanceof T.Mesh)
    if(!own) continue
    const flat=own.geometry.index?own.geometry.toNonIndexed():own.geometry.clone()
    const place=flat.attributes.position,normal=flat.attributes.normal,paint=flat.attributes.color
    // 同一點的幾個面用同一個方向放大，縫才不會裂開。
    const key=(i:number)=>[place.getX(i),place.getY(i),place.getZ(i)].map(v=>v.toFixed(3)).join()
    const outward=new Map<string,T.Vector3>()
    for(let i=0;i<place.count;i++){
      const sum=outward.get(key(i))??new T.Vector3()
      outward.set(key(i),sum.add(new T.Vector3().fromBufferAttribute(normal,i)))
    }
    const kept:number[]=[]
    for(let i=0;i<place.count;i+=3){
      if(Math.hypot(paint.getX(i)-robe.r,paint.getY(i)-robe.g,paint.getZ(i)-robe.b)>.02) continue
      for(let j=i;j<i+3;j++) kept.push(...new T.Vector3().fromBufferAttribute(place,j).addScaledVector(outward.get(key(j))!.clone().normalize(),.032).toArray())
    }
    const sleeve=new T.BufferGeometry()
    sleeve.setAttribute('position',new T.Float32BufferAttribute(kept,3))
    sleeve.computeVertexNormals()
    const mesh=shape(arm,sleeve,color,0,0,0)
    mesh.material.side=T.DoubleSide
    mesh.name='outerSleeve'
    sleeves.push(mesh)
  }
  const pocket=group(cloak,'pocket')
  const u=.9,low=.2
  pocket.position.copy(point(u,low,-.012))
  pocket.rotation.y=Math.atan2(pocket.position.x,pocket.position.z)
  const patch=new T.Shape()
  patch.moveTo(-.075,.08)
  patch.lineTo(-.075,-.045)
  patch.quadraticCurveTo(0,-.11,.075,-.045)
  patch.lineTo(.075,.08)
  patch.closePath()
  shape(pocket,new T.ExtrudeGeometry(patch,{depth:.035,bevelEnabled:false}),color,0,0,.007)
  const stitches=patch.getPoints().map(p=>new T.Vector3(p.x,p.y,.045))
  rope(pocket,stitches,trim,.007)
  lump(pocket,trim,0,.06,.046,.072,.013,.009)
  return {cloak,sleeves,shoulder}
}
