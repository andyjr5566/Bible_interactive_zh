import * as T from 'three'

export function grainBag(open=false,beans=false){
  const bag=new T.Group()
  bag.name='grainSack'
  const cloth=new T.MeshLambertMaterial({color:'#c79861',side:T.DoubleSide,vertexColors:true})
  const profile=open
    ? [[0,0],[.23,0],[.29,.06],[.31,.29],[.28,.54],[.255,.69],[.27,.73]]
    : [[0,0],[.23,0],[.29,.06],[.31,.29],[.28,.54],[.2,.66],[.09,.72],[.14,.83]]
  const skin=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),64,0,Math.PI*2)
  const points=skin.attributes.position
  const colors=[]
  for(let i=0;i<points.count;i++){
    const x=points.getX(i),z=points.getZ(i),y=points.getY(i)
    const angle=Math.atan2(x,z)
    const fold=1+.035*Math.cos(angle*8)+.023*Math.sin(angle*13+y*4)
    points.setXYZ(i,x*fold,y+.019*Math.sin(angle*7)*Math.max(0,y-.55)*4,z*fold)
    const shade=1+.08*Math.cos(angle*19)+.04*Math.cos(angle*31)
    colors.push(shade,shade,shade)
  }
  skin.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  skin.computeVertexNormals()
  const body=new T.Mesh(skin,cloth)
  body.castShadow=true
  bag.add(body)
  const thread=new T.MeshLambertMaterial({color:'#90643c'})
  for(let i=0;i<36;i++){
    const ring=new T.Mesh(new T.TorusGeometry(.306,.002,4,64),thread)
    ring.rotation.x=Math.PI/2
    ring.position.y=.08+i*.013
    ring.scale.setScalar(1-.09*Math.abs(i-16)/20)
    body.add(ring)
  }
  if(open){
    const fill=new T.Mesh(new T.CylinderGeometry(.246,.246,.02,32),new T.MeshLambertMaterial({color:beans?'#88452e':'#e7b853'}))
    fill.name='fill'
    fill.position.y=.66
    bag.add(fill)
    if(beans){
      const bean=new T.SphereGeometry(.033,8,6)
      const red=new T.MeshLambertMaterial({color:'#733624'})
      for(let i=0;i<48;i++){
        const seed=new T.Mesh(bean,red)
        const radius=.21*Math.sqrt(i/48)
        seed.position.set(radius*Math.cos(i*2.4),.01+.02*Math.sin(i),radius*Math.sin(i*2.4))
        seed.scale.set(1,.66,1.35)
        seed.rotation.y=i*2.4
        fill.add(seed)
      }
    }
  }else{
    const hemp=new T.MeshLambertMaterial({color:'#80542f'})
    for(let i=0;i<3;i++){
      const tie=new T.Mesh(new T.TorusGeometry(.095,.011,8,32),hemp)
      tie.rotation.x=Math.PI/2
      tie.position.y=.705+.018*i
      bag.add(tie)
    }
    for(const side of [-1,1]){
      const knot=new T.Mesh(new T.TorusGeometry(.037,.014,8,16),hemp)
      knot.position.set(side*.018,.725,.103)
      knot.rotation.y=side*.55
      bag.add(knot)
      const tail=new T.Mesh(new T.CylinderGeometry(.011,.009,.13,8),hemp)
      tail.position.set(side*.038,.66,.128)
      tail.rotation.z=side*.39
      bag.add(tail)
    }
    bag.rotation.z=-.12
    bag.position.y=.031
  }
  return bag
}
