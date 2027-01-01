import * as T from 'three'
import type { Actor } from './actor'
import type { Shot } from './contract'
import { joint, vector } from './models'
import { prop, reach } from './props'
import { grainBag } from './grainBag'
import { cupSeconds, pourDuration } from './timing'

type Pour=Extract<Shot,{do:'pour'}>
const smooth=T.MathUtils.smoothstep
export function cupAt(shot:Pour,seconds:number){
  const pause=(shot.pauseAfter??0)*cupSeconds
  const wait=shot.pauseAfter?(shot.pauseSeconds??1.4):0
  const elapsed=seconds-Math.min(wait,Math.max(0,seconds-pause))
  const count=Math.min(shot.cups-1,Math.floor(elapsed/cupSeconds))
  const phase=Math.min(1,elapsed/cupSeconds-count)
  const fill=smooth(phase,.39,.79)
  return {phase,fill,total:(count+fill)/shot.cups,paused:seconds>pause&&seconds<pause+wait}
}

export function pour(actor:Actor,shot:Pour,watchers:Actor[]){
  const stage=new T.Group()
  stage.name='endingPour'
  actor.root.add(stage)
  const cup=prop('cup',true)
  cup.name='grainCup'
  stage.add(cup)
  const fabric=shot.fabric
  const sack=fabric?grainBag(true):new T.Group()
  sack.name='grainSack'
  stage.add(sack)
  const cloth=new T.MeshLambertMaterial({color:'#cc9659',side:T.DoubleSide})
  const grain=new T.MeshLambertMaterial({color:'#f6be48'})
  const belly=new T.Mesh(new T.SphereGeometry(1,16,12),cloth)
  const neck=new T.Mesh(new T.CylinderGeometry(.244,.174,.13,16,1,true),cloth)
  const rim=new T.Mesh(new T.TorusGeometry(.24,.018,6,16),cloth)
  rim.rotation.x=Math.PI/2
  const mouth=new T.Mesh(new T.CylinderGeometry(.229,.229,.02,16),grain)
  if(!fabric) sack.add(belly,neck,rim,mouth)
  const filling=fabric?sack.getObjectByName('fill')!:mouth
  const grains=new T.Group()
  grains.name='wheat'
  stage.add(grains)
  const kernel=new T.DodecahedronGeometry(.014)
  for(let i=0;i<48;i++){
    const seed=new T.Mesh(kernel,grain)
    seed.scale.y=1.48
    grains.add(seed)
  }
  const scale=actor.rig.scale.y
  cup.scale.setScalar(scale)
  sack.scale.setScalar(scale)
  sack.position.set(.08*scale,0,.5*scale)
  return (progress:number)=>{
    const {phase,total,fill,paused}=cupAt(shot,progress*pourDuration(shot))
    const tilt=smooth(phase,.12,.37)*(1-smooth(phase,.69,.97))
    const lift=smooth(phase,0,.28)*(1-smooth(phase,.77,1))
    const shoulder=joint(actor.rig,'upperArm_R')
    const target=actor.rig.localToWorld(vector(-.19+.11*lift,shoulder.position.y-.24+.16*lift,.26+.11*lift))
    reach(actor,'R',target,1,vector(-1,-1,0))
    const palm=joint(actor.rig,'hand_R')
    // Roll about the forearm, keeping the palm beside the cup instead of
    // bending the wrist through the full pouring angle.
    palm.userData.holding=true
    palm.rotation.set(0,-1.93*tilt,.15)
    const gripPoint=stage.worldToLocal(palm.localToWorld(vector(0,-.07,0)))
    cup.rotation.z=-1.93*tilt
    cup.position.copy(gripPoint).add(vector(.096,-.015,.025).multiplyScalar(scale).applyQuaternion(cup.quaternion))
    cup.children[1].position.y=.065-.14*fill
    cup.children[1].scale.x=cup.children[1].scale.z=1-.22*fill
    cup.children[1].visible=fill<.99
    const radius=.218+.098*total
    const top=.49+.145*total
    belly.scale.set(radius,(top-.06)/2,radius)
    belly.position.y=belly.scale.y
    neck.position.y=top-.065
    rim.position.y=top
    mouth.position.y=top-.11+.087*total
    if(fabric){
      sack.scale.set(scale*(.76+.24*total),scale*top/.73,scale*(.76+.24*total))
      filling.position.y=.58+.1*total
    }
    const lip=cup.localToWorld(vector(.119,.103,0))
    stage.worldToLocal(lip)
    const end=vector(sack.position.x,filling.position.y*sack.scale.y,sack.position.z)
    const duration=Math.sqrt(Math.max(0,2*(lip.y-end.y)/9.8))
    for(const [i,seed] of grains.children.entries()){
      const age=(phase-.35-i*.006)*cupSeconds
      seed.visible=age>=0&&age<duration
      if(!seed.visible) continue
      const f=age/duration
      seed.position.lerpVectors(lip,end,f)
      seed.position.y=lip.y-4.9*age*age
      seed.position.z+=.039*Math.sin(i*7)*scale
      seed.position.x+=.03*Math.sin(i*3)*scale
      seed.rotation.z=i+age*6
    }
    actor.head.rotation.x=paused?-.04:.31
    actor.head.rotation.y=paused?.48:-.2
    for(const watcher of watchers) watcher.watch(actor.point())
  }
}
