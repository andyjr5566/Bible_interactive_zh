import {build} from 'esbuild'
import {parse} from 'yaml'
import {readFileSync, writeFileSync} from 'node:fs'

const member = parse(readFileSync('cases/ex21-35.yaml','utf8')).cast.find(p=>p.id==='aaron')
const bundle = await build({
  stdin:{resolveDir:process.cwd(), contents:`
    import * as T from 'three'
    import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
    import {Actor} from './src/scene/actor'
    import {joint} from './src/scene/models'
    export async function pose(bytes,member){
      const people = (await new GLTFLoader().parseAsync(bytes,'')).scene
      people.traverse(o=>o.name=o.name.replace(/_?\\d{3}$/,''))
      const actor = new Actor({people},member,0)
      actor.update(0)
      actor.root.position.set(0,0,0)
      actor.root.rotation.set(0,.235,0)
      actor.head.rotation.set(0,.12,-.025)
      for(const side of ['L','R']){
        const brow = joint(actor.head,'brows_thick_'+side)
        brow.rotation.z = side==='L'?-.22:.22
        brow.position.y += side==='L'?.008:.017
        joint(actor.head,'pupil_'+side).position.set(-.024,-.006,.052)
        joint(actor.head,'lid_'+side).rotation.x=-1.2
        joint(actor.rig,'forearm_'+side).visible=false
      }
      actor.root.updateMatrixWorld(true)
      const triangles=[]
      const sun=new T.Vector3(-9,6,-5).normalize()
      const light=new T.Color('#ffd199')
      const sky=new T.Color(0xfff5ff)
      const ground=new T.Color(0xffd9bd)
      actor.rig.traverseVisible(o=>{
        if(!o.isMesh) return
        const g=(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrixWorld)
        const {position,normal,color}=g.attributes
        for(let i=0;i<position.count;i+=3){
          const p=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(position,i+j))
          if(p.every(v=>v.y<1.05)) continue
          const n=new T.Vector3().fromBufferAttribute(normal,i)
          const fill=ground.clone().lerp(sky,.5+.5*n.y).multiplyScalar(2.45)
          fill.add(light.clone().multiplyScalar(2.15*Math.max(0,n.dot(sun))))
          const paint=new T.Color().fromBufferAttribute(color,i).multiply(fill).multiplyScalar(1/Math.PI)
          triangles.push([...p.flatMap(v=>v.toArray()),...paint.convertLinearToSRGB().toArray()])
        }
      })
      return triangles
    }`},
  bundle:true,write:false,format:'esm',platform:'node'
})
const {pose}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const bytes=readFileSync('public/models/people.glb')
const triangles=await pose(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),member)
writeFileSync('art/guide-pose.bin',Buffer.from(new Float32Array(triangles.flat()).buffer))
