import * as T from 'three'
import type { PersonLook, ThingLook } from './contract'

export const sizes:Partial<Record<ThingLook['model'],[number,number]>>={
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
export function handmade(look:ThingLook){
  const root=new T.Group()
  switch(look.model){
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
  const belt=ring(seat,look.sash,.32,width*.99,.018)
  belt.scale.y=.83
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
