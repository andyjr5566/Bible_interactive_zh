import * as T from 'three'

export function add(parent:T.Object3D,geometry:T.BufferGeometry,color:string,x=0,y=0,z=0,metal=false){
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color,side:T.DoubleSide,metalness:metal?.42:0,roughness:metal?.24:.86,emissive:metal?'#693809':'#000000'}))
  parent.add(mesh)
  mesh.position.set(x,y,z)
  return mesh
}
function handle(parent:T.Object3D,x:number,y:number,side=1){
  const arc=add(parent,new T.TorusGeometry(.112,.026,10,32,Math.PI),'#ffcf56',x,y,0,true)
  arc.rotation.z=-side*Math.PI/2
}
export function brassHandle(){
  const root=new T.Group()
  handle(root,0,0)
  return root
}
export function basin(old:boolean){
  const root=new T.Group()
  const color=old?'#d79532':'#ffe07b'
  add(root,new T.LatheGeometry([[0,.36],[.29,.36],[.36,.32],[.43,.2],[.46,.02],[.46,0],[.43,0],[.39,.21],[.3,.32],[0,.33]].map(([x,y])=>new T.Vector2(x,y)),48),color,0,0,0,true)
  for(const y of [.015,.06,.31]){
    const rim=add(root,new T.TorusGeometry(y>.2?.35:.455,.014,8,48),'#ffe791',0,y,0,true)
    rim.rotation.x=Math.PI/2
  }
  handle(root,-.434,.13,-1)
  if(!old) handle(root,.434,.13)
  else for(const y of [.02,.24])add(root,new T.BoxGeometry(.07,.05,.055),'#754424',.46,y,0,true)
  return root
}

// Half of the keeper's silhouette, from the outside of a sandal to the scarf.
const outline=[
  [-.28,.16],[-.32,.22],[-.34,.27],[-.39,.35],[-.49,.49],[-.56,.6],
  [-.61,.7],[-.63,.79],[-.56,.89],[-.46,.97],[-.36,1.07],
  [-.68,1.13],[-.73,1.16],[-.74,1.22],[-.7,1.28],[-.43,1.29],
  [-.34,1.29],[-.31,1.34],[-.31,1.59],[-.51,1.63],[-.58,1.68],
  [-.58,1.71],[-.53,1.83],[-.45,1.97],[-.34,2.1],[-.22,2.15],[0,2.18]
]
function sheet(plain=false,patch=false){
  const root=new T.Group()
  const shape=new T.Shape([[-1.34,-.12],[1.34,-.12],[1.34,2.55],[-1.34,2.55]].map(([x,y])=>new T.Vector2(x,y)))
  const edge=plain?[[-.19,.45],[.12,1.23],[-.13,1.92],[.18,1.36],[.24,.86]]:outline.concat(outline.slice(0,-1).reverse().map(([x,y])=>[-x,y]),[[.07,.16],[.05,.22],[0,.25],[-.05,.22],[-.07,.16]])
  const points=edge.flatMap(([x,y],i)=>{
    const [u,v]=edge[(i+1)%edge.length]
    return [new T.Vector2(x,y),new T.Vector2((x+u)/2+.009*Math.sin(i*8),(y+v)/2+.009*Math.cos(i*7))]
  })
  shape.holes.push(new T.Path(points))
  add(root,new T.ExtrudeGeometry(shape,{depth:.037,bevelEnabled:false}),'#493831')
  if(patch)add(root,new T.ShapeGeometry(new T.Shape(points)),'#c58049',0,0,.015)
  for(const [i,a] of points.entries()){
    const b=points[(i+1)%points.length]
    const strip=add(root,new T.BoxGeometry(a.distanceTo(b)+.012,.032,.075),i%2?'#a88b6a':'#c3a682',(a.x+b.x)/2,(a.y+b.y)/2,.06)
    strip.rotation.z=Math.atan2(b.y-a.y,b.x-a.x)
    strip.rotateX(.55*Math.sin(i*3))
  }
  return root
}
export function rolledTent(){
  const root=new T.Group()
  const roll=add(root,new T.CylinderGeometry(.19,.19,1.14,40),'#493831')
  roll.rotation.z=Math.PI/2
  for(const side of [-1,1]){
    for(const radius of [.17,.12,.07]){
      const fold=add(root,new T.TorusGeometry(radius,.012,8,36),'#977451',side*.57)
      fold.rotation.y=Math.PI/2
    }
    const tie=add(root,new T.TorusGeometry(.195,.024,8,40),'#d9ab72',side*.36)
    tie.rotation.y=Math.PI/2
  }
  const edge=[[-.5,.05],[.5,.05],[.52,-.43],[.4,-.55],[.31,-.48],[.21,-.57],
    [.12,-.48],[.04,-.33],[-.09,-.29],[-.18,-.35],[-.25,-.49],[-.4,-.54],[-.51,-.46]]
  const cloth=new T.Shape(edge.map(([x,y])=>new T.Vector2(x,y)))
  add(root,new T.ShapeGeometry(cloth),'#574035',0,0,.17)
  for(let i=2;i<edge.length;i++){
    const [x,y]=edge[i-1], [u,v]=edge[i]
    const fringe=add(root,new T.BoxGeometry(Math.hypot(u-x,v-y),.038,.036),
      i%2?'#a88b6a':'#c3a682',(x+u)/2,(y+v)/2,.18)
    fringe.rotation.z=Math.atan2(v-y,u-x)
  }
  return root
}

export function tornTent(){
  const root=new T.Group()
  const fabric=sheet()
  const split=sheet(true)
  const patch=sheet(false,true)
  root.add(fabric,split,patch)
  root.userData={fabric,split,patch}
  split.visible=patch.visible=false
  for(const x of [-1.34,1.34])add(root,new T.CylinderGeometry(.045,.057,2.72,10),'#85532d',x,1.36)
  for(const y of [.015,2.49])add(root,new T.BoxGeometry(2.6,.045,.015),'#a67b4c',0,y,.045)
  return root
}
