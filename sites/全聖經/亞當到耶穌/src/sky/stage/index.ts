import * as T from 'three'
import type { Anchor,Film,FrameState,SkyMap,Stage } from '../types'
import { cameraAt } from '../film/director'
import { keys,release,uniforms } from './render'
import { sky } from './sky'
import { dust } from './dust'
import { words } from './words'
import { people } from './people'
import { ground } from './ground'
import { camp,loadCamp } from './camp'
import { land } from './land'
import { relate } from './relate'
import { mapToWorld } from '../world'

export async function createStage(host:HTMLElement,map:SkyMap):Promise<Stage>{
  const canvas=document.createElement('canvas')
  const context=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false})
  if(!context)throw new Error('WebGL2 unavailable')
  const renderer=new T.WebGLRenderer({canvas,context,alpha:false,antialias:false,depth:false})
  renderer.outputColorSpace=T.SRGBColorSpace
  renderer.sortObjects=true
  const textures=await loadCamp(renderer).catch(error=>{
    renderer.dispose()
    throw error
  })
  const camera=new T.PerspectiveCamera(45,1,.05,15000)
  const scene=new T.Scene(),u=uniforms()
  const nightView=new T.Matrix4()
  u.nightView={value:nightView}
  let film:Film|undefined
  function prepareNight(){
    const start=film?.levels.returning[0]
    if(!film||!start)return
    // 星星飛回家譜時，起點固定在帳棚最後一格的天空。
    const pose=cameraAt(film,start.at,u.size.value.x/u.size.value.y,map)
    nightView.compose(new T.Vector3(...pose.position),new T.Quaternion(...pose.quaternion),new T.Vector3(1,1,1)).invert()
  }
  const phone=host.clientWidth<700
  const background=sky(scene,u,renderer,camera)
  const chart=people(scene,u,map)
  const country=land(scene,u,map,textures[0])
  const relations=relate(scene,u,chart.positions)
  const desert=ground(scene,u)
  const shelter=camp(scene,u,textures)
  const sentence=words(scene,u,phone)
  const point=new T.Vector3()
  const east=mapToWorld(1728,800)
  function project(p:T.Vector3):Anchor{
    point.copy(p).applyMatrix4(camera.matrixWorldInverse)
    const depth=point.length(),front=point.z<0
    point.applyMatrix4(camera.projectionMatrix)
    const w=u.size.value.x,h=u.size.value.y
    const x=(1+point.x)*w*.5,y=(1-point.y)*h*.5
    return {x,y,depth,visible:front&&x>=-40&&y>=-40&&x<=w+40&&y<=h+40}
  }
  dust(scene,u,phone)
  let ratio=Math.min(window.devicePixelRatio||1,2)
  let last=0,slow=0,lost=false,disposed=false
  function resize(width:number,height:number){
    u.size.value.set(Math.max(1,width),Math.max(1,height))
    u.ratio.value=ratio
    renderer.setDrawingBufferSize(u.size.value.x,u.size.value.y,ratio)
    canvas.style.width=width+'px'
    canvas.style.height=height+'px'
    sentence.resize()
    prepareNight()
  }
  function draw(state:FrameState){
    if(lost||disposed)return
    const now=performance.now(),delta=now-last
    last=now
    slow=delta>21&&delta<250?slow+delta:Math.max(0,slow-delta*2)
    if(slow>=1000&&ratio>1){
      ratio=Math.max(1,ratio-.25)
      slow=0
      resize(u.size.value.x,u.size.value.y)
    }
    const pose=state.camera
    camera.position.fromArray(pose.position)
    camera.quaternion.fromArray(pose.quaternion)
    camera.fov=pose.fov
    camera.aspect=u.size.value.x/u.size.value.y
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const half=Math.tan(pose.fov*Math.PI/360)
    u.field.value.set(half*camera.aspect,half)
    if(state.levels.dawn>0){
      point.copy(east).applyMatrix4(camera.matrixWorldInverse)
      point.z=Math.min(-1,point.z)
      point.applyMatrix4(camera.projectionMatrix)
      u.east.value.set(point.x*u.size.value.x*.5,point.y*u.size.value.y*.5)
    }
    u.time.value=state.t
    u.tick.value=state.clock
    u.explore.value=state.explore
    country.show(state.explore>0)
    relations.show(state.explore>0)
    for(const key of keys)u[key].value=state.levels[key]??0
    const levels=state.levels
    background.plane.visible=levels.band>0
    const on=levels.ground>0
    desert.floor.visible=desert.sprites.visible=shelter.house.visible=on
    shelter.glow.visible=on&&levels.fire>0
    shelter.figure.visible=on&&levels.man>0
    if(on)desert.update()
    renderer.render(scene,camera)
  }
  function contextLost(event:Event){
    event.preventDefault()
    lost=true
  }
  function restored(){
    background.bake()
    lost=false
    slow=last=0
  }
  canvas.addEventListener('webglcontextlost',contextLost)
  canvas.addEventListener('webglcontextrestored',restored)
  canvas.style.display='block'
  host.appendChild(canvas)
  resize(host.clientWidth,host.clientHeight)
  const lampPoint=new T.Vector3()
  function missing():Anchor{return {x:0,y:0,depth:0,visible:false}}
  return {
    draw,resize,setFilm(value){film=value;chart.setFilm(value);prepareNight()},setWords:sentence.setWords,
    setFocus(focus){relations.setFocus(focus);chart.setFocus(focus)},setHover:relations.setHover,
   
    star(id){const p=chart.positions.get(id);return p?project(p):missing()},
    lamp(index){
      const p=desert.road[index]
      return p?project(lampPoint.set(p.x,.37,p.z)):missing()
    },
    dispose(){
      if(disposed)return
      disposed=true
      canvas.removeEventListener('webglcontextlost',contextLost)
      canvas.removeEventListener('webglcontextrestored',restored)
      sentence.dispose()
      release(scene)
      background.dispose()
      u.noiseMap.value.dispose()
      textures.forEach(t=>t.dispose())
      renderer.dispose()
      canvas.remove()
    }
  }
}
