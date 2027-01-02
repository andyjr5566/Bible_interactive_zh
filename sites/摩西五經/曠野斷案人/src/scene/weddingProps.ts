import * as T from 'three'

const red='#f30b36'
const edge='#ff7158'
function mesh(parent:T.Object3D,geometry:T.BufferGeometry,color:string,x=0,y=0,z=0){
  const part=new T.Mesh(geometry,new T.MeshLambertMaterial({color,side:T.DoubleSide}))
  part.position.set(x,y,z)
  part.castShadow=true
  parent.add(part)
  return part
}
function cloth(parent:T.Object3D,x:number,y:number,z:number,w:number,h:number,d:number,color=red){
  return mesh(parent,new T.BoxGeometry(w,h,d),color,x,y,z)
}
function tube(parent:T.Object3D,points:number[][],thickness:number,color:string){
  const line=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)))
  return mesh(parent,new T.TubeGeometry(line,16,thickness,6),color)
}

export function bow(){
  const knot=new T.Group()
  for(const side of [-1,1]){
    const loop=mesh(knot,new T.SphereGeometry(1,16,10),red,side*.105,.042,0)
    loop.scale.set(.127,.086,.045)
    loop.rotation.z=side*.39
    const pleat=mesh(knot,new T.SphereGeometry(1,12,6),'#b60828',side*.074,.03,.032)
    pleat.scale.set(.069,.023,.018)
    pleat.rotation.z=side*.39
    const tail=cloth(knot,side*.068,-.12,-.01,.092,.23,.032)
    tail.rotation.z=side*.42
    cloth(tail,0,-.098,.017,.09,.009,.002,edge)
  }
  const center=mesh(knot,new T.SphereGeometry(1,12,8),edge,0,0,.036)
  center.scale.set(.057,.058,.055)
  return knot
}

// 布帶沿肩、胸、腰的弧度排成一條，兩側留亮色滾邊。
export function sash(parent:T.Object3D,style:'round'|'slim'|'old'){
  const group=new T.Group()
  parent.add(group)
  const round=style==='round'
  const old=style==='old'
  const top=round?1.18:old?1.04:1.32
  const strip=new T.Group()
  group.add(strip)
  for(const side of [-1,1]){
    const vertices:number[]=[]
    const indices:number[]=[]
    for(let i=0;i<=32;i++){
      const t=i/32
      const angle=1.3-2.6*t
      for(const j of [-1,0,1]){
        const y=top-(top-.77)*t+j*(round?.085:.062)
        const width=round?.32+.36*(1-y):old?.29:.21
        const depth=round?.264+.29*(1-y):old?.26:.18
        const offset=old?.12*(1-t):0
        vertices.push(width*Math.sin(angle),y,offset+side*depth*Math.cos(angle))
        const k=vertices.length/3-1
        if(i&&j!==-1) indices.push(k-4,k-3,k,k-4,k,k-1)
      }
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    mesh(strip,geo,red)
  }
  const flower=bow()
  flower.position.set(0,old?.76:(top+.78)/2,round?.315:old?.34:.214)
  flower.scale.setScalar(round?1:old?.82:.65)
  group.add(flower)
  return {group,strip,flower}
}

export function wornRobe(parent:T.Object3D){
  const patch=cloth(parent,.12,.46,.325,.23,.17,.017,'#ae9274')
  patch.rotation.set(-.08,-.31,.19)
  for(const side of [-1,1]){
    for(let i=-2;i<=2;i++){
      cloth(patch,i*.041,side*.076,.01,.025,.008,.004,'#f0d3ac')
    }
  }
  const second=cloth(parent,-.135,.28,.281,.16,.13,.016,'#837156')
  second.rotation.set(-.13,.36,-.24)
  for(let i=0;i<6;i++){
    const y=.35+i*.065
    const z=.3+.08*(y-.4)-Math.max(0,y-.65)*.35
    tube(parent,[[-.29,y,z-.094],[-.21,y-.037,z-.032],[-.13,y-.023,z-.012],[-.07,y-.04,z]],.006,'#43536a')
  }
}

// 鞋底中間留空，鞋尖的兩片皮革分開。
export function tornShoe(){
  const shoe=new T.Group()
  const sole=new T.Shape()
  sole.moveTo(-.043,-.094)
  sole.quadraticCurveTo(-.055,-.025,-.063,.064)
  sole.quadraticCurveTo(-.058,.119,.018,.117)
  sole.quadraticCurveTo(.079,.111,.058,.037)
  sole.lineTo(.046,-.089)
  sole.quadraticCurveTo(.006,-.127,-.043,-.094)
  const hole=new T.Path()
  hole.absellipse(-.01,.032,.027,.034,0,Math.PI*2,true,0)
  sole.holes.push(hole)
  mesh(shoe,new T.ExtrudeGeometry(sole,{depth:.014,bevelEnabled:false}),'#704229')
  for(const side of [-1,1]){
    const strap=cloth(shoe,side*.034,.056,.037,.047,.086,.032,'#b77a43')
    strap.rotation.z=side*.28
    cloth(strap,0,.033,.017,.042,.004,.002,'#f0c682')
    tube(shoe,[[side*.043,-.066,.012],[side*.041,-.036,.046],[0,-.036,.054]],.009,'#a76c39')
  }
  cloth(shoe,0,-.077,.028,.084,.035,.032,'#97603c')
  const lace=bow()
  lace.scale.setScalar(.34)
  lace.position.set(0,.025,.065)
  lace.visible=false
  lace.name='lace'
  shoe.add(lace)
  const hand=new T.Group()
  hand.name='holder'
  shoe.add(hand)
  hand.visible=false
  const skin='#c78c5f'
  mesh(hand,new T.CylinderGeometry(.06,.083,.45,12),'#e7c186',0,-.33,.02)
  const palm=mesh(hand,new T.SphereGeometry(1,12,8),skin,0,-.115,.032)
  palm.scale.set(.077,.085,.059)
  for(let i=0;i<4;i++){
    const finger=mesh(hand,new T.SphereGeometry(1,12,8),skin,(i-1.5)*.029,-.091,-.025)
    finger.scale.set(.019,.042,.023)
  }
  return shoe
}

export function foldedRibbon(){
  const group=new T.Group()
  for(let i=0;i<3;i++) cloth(group,0,.025*i,0,.44,.023,.17,i===1?edge:red)
  return group
}
export function bag(){
  const group=new T.Group()
  const sack=mesh(group,new T.SphereGeometry(1,12,10),'#8e5b34')
  sack.scale.set(.34,.4,.22)
  cloth(group,0,.19,.15,.53,.135,.135,'#d1a068')
  for(const sign of [-1,1]) cloth(group,sign*.19,0,.16,.045,.55,.09,'#5d3620')
  return group
}
export function chores(){
  const group=new T.Group()
  cloth(group,.435,0,0,.22,.53,.08,'#f2e1bd')
  cloth(group,.435,-.2,.047,.22,.032,.01,'#45847e')
  const pot=mesh(group,new T.SphereGeometry(1,12,10),'#bd6846',-.47,-.14,0)
  pot.scale.set(.17,.18,.16)
  mesh(group,new T.CylinderGeometry(.124,.091,.095,16),'#7d3b24',-.47,.005)
  tube(group,[[-.57,.025,0],[-.47,.32,0],[-.37,.025,0]],.016,'#70391f')
  return group
}
