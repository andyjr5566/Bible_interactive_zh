import * as T from 'three'
import {wolfProp} from './wolf'
import {tornShoe} from './weddingProps'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { brassHandle,tornTent } from './basinModels'
import { wheatSacks,chaff,maskOx } from './oxModels'
import { mound } from './mound'
import { garment } from './garment'
import { pottery, potteryExtras } from './pottery'
import { handmade, dress, spots, wornNeck, wraps, disguise } from './handmade'
import type { Look, PersonLook } from './contract'

export const sides = ['L','R'] as const
export const vector = (x=0,y=0,z=0) => new T.Vector3(x,y,z)
export const joint = (root:T.Object3D,name:string) => root.getObjectByName(name)!
export const paint = new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
export const ball = new T.IcosahedronGeometry(1,1)

// Bake the material colours into the mesh so each moving joint takes one draw.
export function bake(root:T.Object3D, colors:Record<string,string>={}, keep:(name:string)=>boolean=()=>false) {
  const parts = new Map<T.Object3D,T.BufferGeometry[]>()
  root.updateWorldMatrix(true,true)
  root.traverseVisible(object=>{
    if (!(object instanceof T.Mesh)) return
    let parent = object.parent!
    while (parent!==root && !keep(parent.name)) parent = parent.parent!
    const geometry = object.geometry.clone()
    // Vertex colours replace texture coordinates on all baked parts.
    geometry.deleteAttribute('uv')
    const material = object.material as T.MeshStandardMaterial
    const color = material.color.clone()
    if (colors[material.name]) color.set(colors[material.name])
    if (parent.name.startsWith('lid_') && material.name==='skin') color.multiplyScalar(.82)
    if (!geometry.attributes.color) {
      const array = new Float32Array(geometry.attributes.position.count*3)
      for (let i=0;i<array.length;i+=3) color.toArray(array,i)
      geometry.setAttribute('color',new T.BufferAttribute(array,3))
    }
    geometry.applyMatrix4(parent.matrixWorld.clone().invert().multiply(object.matrixWorld))
    if (!parts.has(parent)) parts.set(parent,[])
    parts.get(parent)!.push(geometry)
  })
  const remove:T.Object3D[] = []
  root.traverse(object=>{if (object instanceof T.Mesh) remove.push(object)})
  remove.forEach(object=>object.removeFromParent())
  for (const [parent,geometries] of parts) {
    const mesh = new T.Mesh(mergeGeometries(geometries)!,paint)
    mesh.castShadow = parent===root || parent.name==='head'
    parent.add(mesh)
  }
}

export async function load(base:string) {
  const loader = new GLTFLoader()
  const [people,ox,props,details] = await Promise.all(['people','ox','props','case2'].map(async name=>{
    const url = new URL('models/'+name+'.glb',new URL(base,document.baseURI))
    // 手機網路常斷一下：模型沒抓到先再試兩次，還不行才讓主程式換成簡易畫面
    const get = (tries:number):ReturnType<typeof loader.loadAsync> => loader.loadAsync(url.href).catch(async error=>{
      if (!tries) throw error
      await new Promise(done=>setTimeout(done,800))
      return get(tries-1)
    })
    const gltf = await get(2)
    gltf.scene.traverse(o=>{o.name=o.name.replace(/_?\d{3}$/,'')})
    return gltf.scene
  }))
  return {people,ox,props,details}
}
export type Models = Awaited<ReturnType<typeof load>>

// Keep the evidence sandal separate from the crowd's everyday footwear.
function sandal(){
  const root=new T.Group()
  const sole=new T.Shape()
  const outline=[[0,-.16],[.06,-.14],[.067,-.07],[.072,.01],[.1,.088],[.092,.139],[.054,.166],[0,.174]]
  for(const [x,z] of outline) sole.lineTo(x,-z)
  for(const [x,z] of outline.slice().reverse()) sole.lineTo(-x,-z)
  sole.closePath()
  for(const [height,depth,color] of [[0,.027,0x321910],[.027,.009,0xa65a2e]]){
    const geometry=new T.ExtrudeGeometry(sole,{depth,bevelEnabled:false})
    geometry.rotateX(-Math.PI/2)
    geometry.setIndex(Array.from({length:geometry.attributes.position.count},(_,i)=>i))
    const layer=new T.Mesh(geometry,new T.MeshLambertMaterial({color}))
    layer.position.y=height
    root.add(layer)
  }
  for(const sign of [-1,1]){
    const strap=new T.Mesh(new T.SphereGeometry(1,12,8),new T.MeshLambertMaterial({color:0x321910}))
    strap.position.set(0,.043,.075)
    strap.scale.set(.104,.009,.021)
    strap.rotation.y=sign*.55
    root.add(strap)
  }
  const heel=new T.Mesh(new T.TorusGeometry(1,.095,8,24,Math.PI),new T.MeshLambertMaterial({color:0x321910}))
  heel.rotation.x=-Math.PI/2
  heel.scale.set(.063,.094,.085)
  heel.position.set(0,.072,-.048)
  root.add(heel)
  return root
}

function wrap(head:T.Object3D){
  const fabric=joint(head,'hair_wrap')
  const robe=fabric.children.find(o=>o instanceof T.Mesh&&o.material.name==='robe') as T.Mesh
  const sash=fabric.children.find(o=>o instanceof T.Mesh&&o.material.name==='sash') as T.Mesh
  for(const child of [...fabric.children]) child.removeFromParent()
  const crown=new T.Mesh(new T.SphereGeometry(1,24,12),robe.material)
  crown.scale.set(.34,.235,.34)
  crown.position.y=.35
  fabric.add(crown)
  for(const [y,r,t] of [[.29,.337,.024],[.35,.341,.016],[.425,.316,.025]]){
    const band=new T.Mesh(new T.TorusGeometry(r,t,8,32),sash.material)
    band.rotation.x=Math.PI/2
    band.position.y=y
    fabric.add(band)
  }
  const curtain=new T.PlaneGeometry(1,1,36,10)
  const points=curtain.attributes.position
  for(let i=0;i<points.count;i++){
    const angle=(points.getX(i)*2)*1.77
    const drop=.5-points.getY(i)
    const fold=Math.cos(angle*6)
    const radius=.345-drop*(.055+.028*fold)
    const hem=.07*Math.cos(angle*2)+.026*fold
    points.setXYZ(i,radius*Math.sin(angle),.31-drop*(.55+hem),-radius*Math.cos(angle)-drop*.055)
  }
  curtain.computeVertexNormals()
  fabric.add(new T.Mesh(curtain,robe.material))
}

export function person(models:Models,look:PersonLook) {
  const root = models.people.clone()
  const style=look.body==='child'?'slim':look.body
  for (const part of [...joint(root,'person').children]) {
    if (/^(body|arms)_/.test(part.name) && !part.name.endsWith('_'+style)) part.removeFromParent()
  }
  const head = joint(root,'head')
  if(look.hair==='wrap') wrap(head)
  if (style!=='round') head.position.copy(joint(root,'head_'+style).position)
  if(look.body==='child'){
    root.scale.setScalar(.55)
    head.scale.setScalar(1.38)
    for(const side of sides){
      const sign=side==='L'?1:-1
      const eye=joint(head,'eye_'+side)
      eye.scale.set(1.05,1.04,.78)
      eye.position.set(sign*.108,.242,.221)
      const brow=joint(head,'brows_'+look.brows+'_'+side)
      brow.scale.set(.76,1,.53)
      brow.rotation.y=sign*.45
      const cheek=new T.Mesh(ball,new T.MeshLambertMaterial({color:'#e98674'}))
      cheek.geometry=ball.clone()
      cheek.geometry.deleteAttribute("uv")
      cheek.geometry.setIndex(Array.from({length:ball.attributes.position.count},(_,i)=>i))
      cheek.position.set(sign*.172,.136,.202)
      cheek.scale.set(.065,.036,.022)
      cheek.rotation.y=sign*.65
      head.add(cheek)
    }
  }
  root.traverse(o=>{
    const [category,style] = o.name.split('_')
    if (category==='hair'||category==='beard'||category==='brows') o.visible=style===look[category]
    if (['grass','staff','board','patches','reed'].includes(o.name)) {
      o.visible=!!look.extras?.includes(o.name==='reed'?'board':o.name as NonNullable<PersonLook['extras']>[number])
    }
    if (category==='mouth' && o.name.split('_').length===2 && look.beard==='none') {
      o.position.z=.223
      o.position.y+=.037
    }
  })
  for (const side of sides) {
    const spread=style==='round'?.64:.25
    joint(root,'upperArm_'+side).rotation.z=side==='L'?spread:-spread
    joint(root,'forearm_'+side).rotation.x=-.16
  }
  const upper=joint(root,'upperArm_R')
  const fore=joint(root,'forearm_R')
  if (look.extras?.some(x=>x==='grass'||x==='staff'||x==='board')) {
    upper.rotation.x=-.24
    fore.rotation.x=-.8
  }
  if (look.extras?.includes('staff')) {
    const staff=joint(root,'staff')
    staff.rotation.x=1.04
    staff.position.y-=.16
  }
  if (look.extras?.includes('grass')) joint(root,'grass').rotation.x=.67
  if (look.extras?.includes('board')) {
    joint(root,'upperArm_L').rotation.x=-.46
    joint(root,'forearm_L').rotation.set(-.81,0,.83)
    joint(root,'board').rotation.x=1.27
    joint(root,'board').position.set(-.085,-.019,.107)
    joint(root,'reed').rotation.x=.98
  }
  const extras=look.extras??[]
  const body=joint(root,'body_'+style)
  if(look.hair==='veil'&&style==='slim'){
    root.scale.setScalar(.85)
    head.scale.setScalar(.86)
    for(const side of sides){
      joint(head,'brows_'+look.brows+'_'+side).scale.set(.84,.8,.65)
    }
    // Shape only this actor's robe and trim. The other actors share the original mesh.
    body.traverse(part=>{
      if(!(part instanceof T.Mesh)||!['robe','sash','leather'].includes(part.material.name)) return
      part.geometry=part.geometry.clone()
      const pos=part.geometry.attributes.position
      for(let i=0;i<pos.count;i++){
        const y=pos.getY(i)
        const flare=1-T.MathUtils.smoothstep(y,.1,.81)
        const waist=1-T.MathUtils.smoothstep(Math.abs(y-.81),0,.28)
        pos.setX(i,pos.getX(i)*(1+.54*flare-.16*waist))
        pos.setZ(i,pos.getZ(i)*(1+.28*flare-.08*waist))
      }
      part.geometry.computeVertexNormals()
    })
  }
  const changeFeet=extras.includes('bareFoot')||!!look.pose||look.hair==='scarf'
  const detail=(name:string)=>joint(models.details,name).clone()
  // Replace the sculpted soles while preserving the skin and the leather belt.
  body.traverse(part=>{
      if(!(part instanceof T.Mesh)||!['skin','leather'].includes(part.material.name)) return
      if(part.material.name==='skin'&&!changeFeet) return
      const geometry=part.geometry.clone()
      const {position}=geometry.attributes
      const indices=geometry.index!
      const kept:number[]=[]
      for(let i=0;i<indices.count;i+=3){
        const triangle=[indices.getX(i),indices.getX(i+1),indices.getX(i+2)]
        if(triangle.some(index=>position.getY(index)>.21)) kept.push(...triangle)
      }
      geometry.setIndex(kept)
      part.geometry=geometry
  })
  if(changeFeet){
    const raised=body.clone()
    raised.name='raised'
    raised.scale.y=.85
    raised.position.y=.2
    root.add(raised)
    if(extras.includes('bareFoot')){
      const feet=detail('feet')
      const left=joint(feet,'foot_L')
      left.position.set(-.067,.142,.065)
      left.rotation.y=-.12
      left.scale.setScalar(1.15)
      for(const sign of [-1,1]){
        const mark=new T.Mesh(new T.SphereGeometry(1,12,8),new T.MeshLambertMaterial({color:'#ce665e'}))
        mark.position.set(0,.11,.066)
        mark.scale.set(.066,.007,.012)
        mark.rotation.y=sign*.55
        left.add(mark)
      }
      const right=joint(feet,'foot_R')
      right.position.set(.19,0,.245)
      const leftShoe=right.clone()
      leftShoe.name='shodLeft'
      leftShoe.position.x=-.19
      feet.add(leftShoe)
      for(const foot of [right,leftShoe]){
        const shoe=sandal()
        for(const strap of shoe.children.slice(2,4)){
          strap.position.y=.099
          strap.scale.y=.017
        }
        shoe.position.z=.008
        foot.add(shoe)
      }
      root.add(feet)
    }
    if(look.pose&&look.pose!=='lean'||look.hair==='scarf') root.add(detail('crossed'))
  }
  if(!extras.includes('bareFoot')&&(!look.pose||look.pose==='lie'||look.pose==='lean')){
    for(const sign of [-1,1]){
      const shoe=detail('shoe')
      shoe.position.set(sign*({round:.42,old:.26,slim:.185}[style])*.45,0,.066)
      if(look.pose==='lean'){
        shoe.name='planted'+sign
        root.add(shoe)
      }else if(look.hair==='scarf'||look.pose==='lie') joint(root,'raised').add(shoe)
      else body.add(shoe)
    }
  }
  const hand=joint(root,'hand_R')
  const palm=detail('palm')
  hand.add(palm)
  if(extras.includes('stones')) root.add(detail('stones'))
  if(extras.includes('knot')){
    const knot=detail('knot')
    knot.position.set(-.16,.59,style==='round'?.35:style==='old'?.27:.23)
    root.add(knot)
  }
  bake(root,{skin:look.skin,robe:look.robe,sash:look.sash,hair:look.hairColor,brow:look.hair==='scarf'?'#39251e':look.hairColor},
    name=>name.startsWith('planted')||name==='board'||name==='reed'||name==='foot_L'||name==='foot_R'||name==='shodLeft'||name==='palm'||name==='hand_R'||name==='knot'||name==='stones'||name==='crossed'||name==='feet'||name==='raised'||
      (changeFeet||extras.includes('mud'))&&name.startsWith('body_')||/^(head|upperArm_|forearm_|grass|brows_|lid_|pupil_|tear_|rim_|mouth_|sweat)/.test(name))
  if(extras.includes('handWraps')) for(const side of sides) wraps(joint(root,'hand_'+side))
  dress(root,look)
  potteryExtras(root,look)
  return root
}

export function model(models:Models,look:Look) {
  if (look.kind==='person') return person(models,look)
  if (look.kind==='thing') {
    if(['tugCoat','peg','yarn'].includes(look.model)) return garment(look)
    if(look.model==='brokenPot'||look.model==='cookingPot') return pottery(look.model==='brokenPot')
    if(look.model==='tornTent')return tornTent()
    if(look.model==='brassHandle')return brassHandle()
    if(look.model==='wheatSacks') return wheatSacks()
    if(look.model==='chaff') return chaff()
    if(look.model==='wolfPad'||look.model==='wolfCloth')return wolfProp(look.model==='wolfPad')
    if(look.model==='tornShoe') return tornShoe()
    if(look.model==='mound') return mound()
    const built=handmade(look)
    if(built) return built
    const root=look.model==='shoe'?sandal():joint(look.model==='sacks'?models.details:models.props,look.model).clone()
    if(look.model==='shoe'){
      root.scale.setScalar(1.75)
      root.rotation.order='YXZ'
      root.rotation.y=-.35
    }
    if(look.model==='sacks'){
      for(const side of sides){
        const knot=joint(models.details,'knot').clone()
        knot.position.set(0,.55,.26)
        const bag=joint(root,'bag_'+side)
        bag.add(knot)
        if(side==='L'){
          const strap=new T.Group()
          strap.name='strap'
          bag.add(strap)
          strap.add(joint(bag,'bag_L_sash'),knot)
          const paper=joint(bag,'bag_L_paper') as T.Mesh
          const open=paper.clone()
          const loose=new T.Group()
          loose.name='openBag'
          open.geometry=paper.geometry.clone()
          const points=open.geometry.attributes.position
          for(let i=0;i<points.count;i++){
            const spread=1+1.55*T.MathUtils.smoothstep(points.getY(i),.65,.8)
            points.setX(i,points.getX(i)*spread)
            points.setZ(i,points.getZ(i)*spread)
          }
          open.geometry.computeVertexNormals()
          loose.add(open)
          bag.add(loose)
        }
      }
      bake(root,{sash:look.strap??'#256e78'},name=>name.startsWith('bag_')||name==='strap'||name==='openBag'||name==='grains')
      joint(root,'openBag').visible=false
    }else bake(root)
    return root
  }
  const donkey=look.model==='donkey'
  const root=donkey?joint(models.details,'donkey').clone():models.ox.clone()
  if(!donkey) joint(root,'hornCloth').visible=!!look.hornCloth
  for (const side of sides) {
    joint(root,'eye_'+side).visible=!look.dead
    joint(root,'closed_'+side).visible=!!look.dead
  }
  if (look.dead) {
    joint(root,'tongue').visible=false
    // Tuck the lower hooves in so the flank rests on the sand.
    for(const leg of ['front_L','back_L']) joint(root,leg).position.x-=donkey?.1:.18
    if(donkey){
      joint(root,'jaw').position.y+=.048
      joint(root,'ear_L').rotation.z=1.52
      const head=joint(root,'head')
      head.position.x=.086
      head.rotation.set(0,-.24,1.09)
      for(const side of sides){
        joint(root,'front_'+side).rotation.x=.32
        joint(root,'back_'+side).rotation.x=-.29
      }
    }
    root.rotation.set(donkey?0:.025,0,-Math.PI/2)
  }
  bake(root,{coat:look.coat},name=>!look.dead && /^(head|ear_|tail|jaw|tongue|lid_|pupil_|hornCloth|front_|back_)/.test(name))
  if(!donkey&&look.muzzle) maskOx(root)
  if(!donkey&&look.wornNeck) wornNeck(root,look.coat)
  if(!donkey&&look.patch) spots(root)
  if(!donkey&&(look.fakeEars||look.sandals)) disguise(root,look)
  if (look.dead) root.position.y=donkey?.326:-new T.Box3().setFromObject(root,true).min.y-.045
  return root
}
