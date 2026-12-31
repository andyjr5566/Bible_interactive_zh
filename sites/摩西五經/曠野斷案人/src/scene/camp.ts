import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { createCrowd } from './crowd'
import { paint } from './models'

const skies = {
  dawn:{horizon:'#f8c99b',zenith:'#c3a6c1',sun:'#ffd199',power:2.15,at:[-9,6],fog:'#ffdfbf',
    fill:2.45,above:'#fff5ff',below:'#ffd9bd',ridges:['#bb8290','#ce9fa6','#e6bcb5']},
  noon:{horizon:'#e4eee6',zenith:'#5fadd8',sun:'#fff3dc',power:2.7,at:[-4,14],fog:'#f3e6cf',
    fill:2.5,above:'#f6fbff',below:'#ffdfc0',ridges:['#b98a72','#cfa98f','#e2c9b2']},
  sunset:{horizon:'#ff8f4a',zenith:'#6b4c8e',sun:'#ff9a52',power:2.2,at:[10,4],fog:'#ee9a70',
    fill:1.65,above:'#f3c3e0',below:'#f7ab86',ridges:['#6d3f62','#965478','#c96f70']},
  night:{horizon:'#4b5590',zenith:'#12173a',sun:'#a9bcff',power:1.15,at:[-7,9],fog:'#39427a',
    fill:1.15,above:'#8f9ff5',below:'#5a5c9c',ridges:['#232a56','#2f386c','#3d4882']}
} as const

export function camp(scene:T.Scene) {
  const sun = new T.DirectionalLight()
  sun.castShadow=true
  const shadow = sun.shadow
  const size=matchMedia('(pointer:coarse)').matches||innerWidth<700?1024:2048
  shadow.mapSize.set(size,size)
  Object.assign(shadow.camera,{left:-10,right:10,top:9,bottom:-9,near:.1,far:38})
  shadow.camera.updateProjectionMatrix()
  shadow.normalBias=.019
  shadow.bias=-.00025
  sun.position.set(-9,6,-5)
  const fill = new T.HemisphereLight(0xfff5ff,0xffd9bd,2.45)
  scene.add(sun,fill)
  scene.fog=new T.Fog(0xffdfbf,5,34)
  const sky = new T.Mesh(new T.SphereGeometry(83,32,20),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{horizon:{value:new T.Color()},zenith:{value:new T.Color()}},
    vertexShader:'varying float h; void main(){h=position.y/83.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying float h;
      uniform vec3 horizon,zenith;
      void main(){
        gl_FragColor=vec4(mix(horizon,zenith,smoothstep(.01,.43,h)),1.);
        #include <colorspace_fragment>
      }`
  }))
  scene.add(sky)
  const ground=new T.Mesh(new T.PlaneGeometry(100,100),new T.MeshLambertMaterial({color:0xeac192}))
  ground.rotation.x=-Math.PI/2
  ground.receiveShadow=true
  scene.add(ground)
  let seed=17
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  const pieces:T.BufferGeometry[]=[]
  function part(geometry:T.BufferGeometry,color:number,x:number,y:number,z:number) {
    const rgb=new T.Color(color)
    const data=new Float32Array(geometry.attributes.position.count*3)
    for(let i=0;i<data.length;i+=3) rgb.toArray(data,i)
    geometry.setAttribute('color',new T.BufferAttribute(data,3))
    geometry.deleteAttribute('uv')
    pieces.push((geometry.index?geometry.toNonIndexed():geometry).translate(x,y,z))
  }
  const stone=new T.IcosahedronGeometry(1)
  const rock=(x:number,y:number,z:number,s:number,h:number,d:number,color:number)=>
    part(stone.clone().scale(s,h,d).rotateY(random()*3),color,x,y,z)
  const seat=new T.Group()
  scene.add(seat)
  for(const [y,w,h,color] of [[.18,.84,.34,0xb08369],[.39,.71,.17,0xd69f77]]){
    const slab=new T.Mesh(stone,new T.MeshLambertMaterial({color}))
    slab.position.y=y
    slab.scale.set(w,h,.65)
    slab.castShadow=slab.receiveShadow=true
    seat.add(slab)
  }
  function scatter(x:number,z:number){
    if(Math.abs(x)<4 && Math.abs(z)<4) return
    const s=random()*.32+.06
    rock(x,.015,z,s,s*.64,s*.79,0xc59674)
    for(let j=0;j<7;j++){
      const h=random()*.27+.1
      part(new T.ConeGeometry(.035,h,4).rotateZ(random()-.5),0xc99b52,x+.25+random()*.16,h*.45,z+random()*.16)
    }
  }
  for(let i=0;i<58;i++) scatter(random()*22-11,random()*12-8)
  const ridgeSeed=seed
  for(let i=0;i<90;i++){
    const angle=random()*Math.PI*2
    const radius=4.8+random()*12
    scatter(Math.sin(angle)*radius,Math.cos(angle)*radius)
  }
  const terrain=new T.Mesh(mergeGeometries(pieces)!,paint)
  terrain.castShadow=terrain.receiveShadow=true
  scene.add(terrain)
  pieces.length=0
  const sites=[
    [-12,-7],[-7,-9],[-2,-11],[4,-10],[10,-8],[14,-4],
    [15,2],[12,8],[7,12],[1,13],[-5,12],[-10,9],[-14,4],[-15,-2]
  ]
  const tent=new T.CylinderGeometry(.54,2.5,2.6,4).rotateY(Math.PI/4).scale(1.55,1,1)
  part(tent,0x563945,0,1.28,0)
  part(new T.ConeGeometry(.98,1.88,4).rotateY(Math.PI/4),0x321f2d,0,.92,1.45)
  for(const side of [-1,1]){
    part(new T.CylinderGeometry(.033,.04,2.4,5).rotateZ(side*.44),0x9f6844,side*1.86,1,1.18)
  }
  part(new T.BoxGeometry(1.28,.1,1.02),0xb77953,0,2.58,0)
  const tents=new T.InstancedMesh(mergeGeometries(pieces)!,paint,sites.length)
  tents.castShadow=tents.receiveShadow=true
  tents.frustumCulled=false
  scene.add(tents)
  const shelters=sites.map(([x,z],i)=>{
    const pose=new T.Object3D()
    pose.position.set(x,0,z)
    pose.rotation.y=Math.atan2(-x,-z)
    pose.updateMatrix()
    tents.setMatrixAt(i,pose.matrix)
    return {pose,inverse:pose.matrix.clone().invert(),sink:0}
  })
  const bounds=new T.Box3(new T.Vector3(-2.85,-.1,-1.9),new T.Vector3(2.85,2.85,2.35))
  const eye=new T.Vector3()
  const ridges:T.MeshBasicMaterial[]=[]
  seed=ridgeSeed
  for(let layer=0;layer<3;layer++){
    const ridge=[]
    const depth=15+layer*7
    const edge=Math.ceil(depth/1.2)
    for(let i=-50;i<=50;i++){
      const x=i*1.2
      const y=2+layer*2+Math.sin(i*.32+layer)*1.25+random()*1.9
      if(Math.abs(i)<=edge) ridge.push(x,-2,-depth,x,y,-depth)
    }
    const nextSeed=seed
    const radius=Math.hypot(edge*1.2,depth)
    const start=Math.atan2(edge*1.2,depth)
    for(let step=1;step<96;step++){
      const angle=start+(Math.PI*2-2*start)*step/96
      const x=Math.sin(angle)*radius,z=-Math.cos(angle)*radius
      const y=2+layer*2+Math.sin((edge+step)*.32+layer)*1.25+random()*1.9
      ridge.push(x,-2,z,x,y,z)
    }
    ridge.push(...ridge.slice(0,6))
    seed=nextSeed
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(ridge,3))
    const indices=[]
    for(let i=0;i<ridge.length/3-2;i+=2) indices.push(i,i+2,i+1,i+1,i+2,i+3)
    geometry.setIndex(indices)
    const mountain=new T.Mesh(geometry,new T.MeshBasicMaterial({fog:false,side:T.DoubleSide}))
    ridges.push(mountain.material)
    scene.add(mountain)
  }
  const points=[]
  for(let i=0;i<900;i++){
    const angle=random()*Math.PI*2,y=.12+random()*.85,r=Math.sqrt(1-y*y)*78
    points.push(Math.sin(angle)*r,y*78,Math.cos(angle)*r)
  }
  const stars=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(points,3)),
    new T.PointsMaterial({color:0xfff3d0,size:2.4,sizeAttenuation:false,fog:false}))
  scene.add(stars)
  const crowd=createCrowd(scene)
  // Keep the outer rows in the gaps between shelters when the square fills up.
  const outerSites=[[-13,-8],[-8,-11.6],[-3,-12.8],[4,-12.6],[11.7,-9.4]]
  let open=false
  return {
    clearSight(camera:T.Vector3,target:T.Vector3,dt:number){
      const length=camera.distanceTo(target)
      const expanded=crowd.configured&&crowd.size>11
      if(open!==expanded){
        open=expanded
        outerSites.forEach((site,i)=>{
          const [x,z]=open?site:sites[i]
          const {pose,inverse}=shelters[i]
          pose.position.set(x,0,z)
          pose.updateMatrix()
          inverse.copy(pose.matrix).invert()
          pose.position.y=-3*shelters[i].sink
          pose.updateMatrix()
          tents.setMatrixAt(i,pose.matrix)
        })
        tents.instanceMatrix.needsUpdate=true
      }
      shelters.forEach(({pose,inverse,sink},i)=>{
        // Keep testing the original footprint while the tent sinks.
        eye.copy(camera).applyMatrix4(inverse)
        const blocked=bounds.distanceToPoint(eye)<length
        const next=T.MathUtils.clamp(sink+(blocked?1:-1)*dt/.17,0,1)
        if(next===sink) return
        shelters[i].sink=next
        pose.position.y=-3*next
        pose.updateMatrix()
        tents.setMatrixAt(i,pose.matrix)
        tents.instanceMatrix.needsUpdate=true
      })
    },
    seat,
    sky,
    light(name:keyof typeof skies){
      const look=skies[name]
      sky.material.uniforms.horizon.value.set(look.horizon)
      sky.material.uniforms.zenith.value.set(look.zenith)
      scene.background=new T.Color(look.horizon)
      scene.fog!.color.set(look.fog)
      sun.color.set(look.sun)
      sun.intensity=look.power
      sun.position.set(look.at[0],look.at[1],-5)
      fill.intensity=look.fill
      fill.color.set(look.above)
      fill.groundColor.set(look.below)
      ridges.forEach((ridge,i)=>ridge.color.set(look.ridges[i]))
      stars.visible=name==='night'
    },
    crowd,
    dispose(){shadow.dispose();crowd.dispose();tents.dispose();stars.geometry.dispose()}
  }
}
