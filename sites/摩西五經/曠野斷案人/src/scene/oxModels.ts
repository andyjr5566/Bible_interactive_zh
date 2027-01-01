import * as T from 'three'
import {add} from './basinModels'

export function group(parent:T.Object3D,name:string,x=0,y=0,z=0){
  const part=new T.Group()
  part.name=name
  part.position.set(x,y,z)
  parent.add(part)
  return part
}

export function oval(parent:T.Object3D,color:string,x:number,y:number,z:number,w:number,h:number,d:number){
  const mesh=add(parent,new T.SphereGeometry(1,16,10),color,x,y,z)
  mesh.scale.set(w,h,d)
  return mesh
}

export function cord(parent:T.Object3D,points:T.Vector3[],radius=.018,color='#e4ba72'){
  const curve=new T.CatmullRomCurve3(points)
  return add(parent,new T.TubeGeometry(curve,16,radius,8),color)
}

export function chaff(){
  const tuft=new T.Group()
  for(let i=0;i<9;i++){
    const husk=group(tuft,'husk',.085*Math.sin(i*2.4),.02*Math.cos(i*2),.055*Math.cos(i*2.4))
    husk.rotation.z=(i-4)*.22
    husk.rotation.x=.42*Math.sin(i)
    for(const side of [-1,1]){
      oval(husk,i%2?'#ffdb58':'#f2aa24',side*.012,.044,0,.014,.051,.016).rotation.z=-side*.28
      add(husk,new T.ConeGeometry(.006,.115,5),'#ffe589',side*.03,.127,0).rotation.z=-side*.34
    }
  }
  return tuft
}

export function maskOx(root:T.Object3D){
  const head=root.getObjectByName('head')!
  const mask=group(head,'muzzle',0,-.18,.73)
  const colors=['#234655','#518688','#326875']
  for(let i=0;i<3;i++){
    const layer=group(mask,'fold',0,0,i*.105)
    oval(layer,colors[i],0,0,0,.455-i*.016,.275-i*.017,.235)
    const seam=add(layer,new T.TorusGeometry(1,.035,8,40),'#d6d4af',0,0,.055)
    seam.scale.set(.45-i*.016,.27-i*.017,.4)
  }
  const tie=group(mask,'tie',0,-.02,.425)
  for(const side of [-1,1]){
    const strand=add(mask,new T.TorusGeometry(1,.065,8,48),'#e8ae53',0,0,.19)
    strand.scale.set(.45,.26,.4)
    strand.rotation.z=side*.08
    const crossing=add(tie,new T.CylinderGeometry(.025,.025,.28,9),'#ffcb70',0,0,.025)
    crossing.rotation.z=side*.85
    const loop=add(tie,new T.TorusGeometry(.09,.033,9,24),'#f4c780',side*.105,.02,0)
    loop.scale.y=.63
    loop.rotation.z=side*.35
    cord(tie,[new T.Vector3(0,0,0),new T.Vector3(side*.075,-.115,.03),new T.Vector3(side*.09,-.23,.045)],.027)
  }
  oval(tie,'#be7a2d',0,0,0,.095,.083,.08)
  oval(tie,'#ffdf94',0,.005,.045,.068,.073,.065)
  for(const side of ['L','R']){
    const eye=head.getObjectByName('eye_'+side)!
    eye.scale.set(1.33,1.38,1.15)
    const pupil=eye.getObjectByName('pupil_'+side)!
    pupil.scale.set(1.22,1.22,1)
    oval(pupil,'#ffffff',-.019,.033,.034,.013,.014,.012)
  }
  const hoof=group(root,'hoofChaff',-.331,.088,.524)
  const pieces=chaff()
  pieces.scale.setScalar(.53)
  pieces.rotation.x=.85
  hoof.add(pieces)
}

export function wheatSacks(){
  const root=new T.Group()
  for(const [i,x] of [-.46,.46,0].entries()){
    const z=i===2?-.34:.18
    const bag=group(root,'grain',x,0,z)
    const color=['#cdb083','#d9c096','#c2a273'][i]
    // 麻布袋：底下攤開、布面有直摺、袋口往外捲，才不會像陶甕。
    const profile=[[0,0],[.3,0],[.375,.07],[.385,.2],[.36,.38],[.315,.56],[.285,.7],[.28,.8]].map(([r,y])=>new T.Vector2(r,y))
    const cloth=add(bag,new T.LatheGeometry(profile,40),color)
    const at=cloth.geometry.attributes.position
    for(let n=0;n<at.count;n++){
      const px=at.getX(n),y=at.getY(n),pz=at.getZ(n),a=Math.atan2(pz,px)
      const fold=1+.045*Math.sin(a*9+i)*(1-y*.5)+.035*Math.sin(a*2+i*2)
      at.setXYZ(n,px*fold,y,pz*fold)
    }
    cloth.geometry.computeVertexNormals()
    const cuff=add(bag,new T.TorusGeometry(.285,.052,8,40),['#e3cfa8','#ead9b6','#d9c194'][i],0,.79)
    cuff.rotation.x=Math.PI/2
    const lip=cuff.geometry.attributes.position
    for(let n=0;n<lip.count;n++){
      const a=Math.atan2(lip.getY(n),lip.getX(n))
      lip.setZ(n,lip.getZ(n)*1.25+.02*Math.sin(a*5+i))
    }
    cuff.geometry.computeVertexNormals()
    for(const turn of [-.5,.1,.62]) cord(bag,[
      new T.Vector3(.31*Math.sin(turn),.68,.31*Math.cos(turn)),
      new T.Vector3(.385*Math.sin(turn*1.1),.4,.385*Math.cos(turn*1.1)),
      new T.Vector3(.405*Math.sin(turn*1.2),.16,.405*Math.cos(turn*1.2)),
    ],.008,'#a88656')
    oval(bag,'#e99c30',0,.795,0,.26,.106,.26)
    for(let j=0;j<60;j++){
      const angle=j*2.4,r=Math.sqrt(j/60)*.24
      const seed=oval(bag,j%3?'#ffe08a':'#ffbd46',r*Math.cos(angle),.9-.085*(r/.24)**2,r*Math.sin(angle),.041,.023,.018)
      seed.rotation.y=angle
    }
    const steam=cord(root,[new T.Vector3(x,0,z),new T.Vector3(x+.05,.13,z),new T.Vector3(x-.045,.24,z),new T.Vector3(x+.01,.38,z)],.019,'#fff8d6')
    steam.name='steam'
    steam.material.transparent=true
    steam.material.opacity=.55
  }
  return root
}

export function wheatField(parent:T.Object3D,wide:boolean){
  const field=group(parent,'wheat')
  const ears=wide?180:68
  const radius=wide?2.65:1.04
  const color=new T.Color()
  const stems=new T.InstancedMesh(new T.CylinderGeometry(.012,.015,.54,5),new T.MeshLambertMaterial(),ears)
  const grain=new T.InstancedMesh(new T.SphereGeometry(1,7,5),new T.MeshLambertMaterial(),ears*8)
  field.add(stems,grain)
  const item=new T.Object3D()
  for(let i=0;i<ears;i++){
    const a=i*2.39996,r=radius*Math.sqrt(i/ears)
    const height=wide?.045:.055+.38*(1-r/radius)
    const x=r*Math.cos(a),z=r*Math.sin(a)
    const angle=a*1.7
    item.position.set(x,height,z)
    item.rotation.set(Math.PI/2,angle,0,'YXZ')
    item.updateMatrix()
    stems.setMatrixAt(i,item.matrix)
    stems.setColorAt(i,color.set(i%2?'#ca7d23':'#e6ad3c'))
    for(let j=0;j<8;j++){
      const side=j%2?.035:-.035
      item.position.set(x+.06*Math.sin(angle)*j+side*Math.cos(angle),height+.027,z+.06*Math.cos(angle)*j-side*Math.sin(angle))
      item.rotation.set(0,angle+(j%2?.48:-.48),0)
      item.scale.set(.037,.032,.086)
      item.updateMatrix()
      grain.setMatrixAt(i*8+j,item.matrix)
      grain.setColorAt(i*8+j,color.set(j%3?'#ffcb43':'#f3a02c'))
    }
    item.scale.setScalar(1)
  }
  return field
}
