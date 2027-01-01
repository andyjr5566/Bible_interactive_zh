import {act, fresh, restore, cases as games, decide, confirmJoke, endJoke, scenesFor} from '../engine/game'
import type {Shot} from './contract'

import {it,expect,vi} from 'vitest'
import { readFileSync } from 'node:fs'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import * as T from 'three'
import { Actor } from './actor'
import { load, joint } from './models'
import { handmade } from './handmade'
import { createStage } from './index'
import { waitingSize } from './waiting'
import type { CastMember,Probe } from './contract'
import home from '../data/journey.json'
import cases from '../data/cases.json'

vi.mock('three',async importOriginal=>({
  ...await importOriginal<typeof T>(),
  WebGLRenderer:class{
    shadowMap={}
    setPixelRatio(){}
    setSize(){}
    render(scene:T.Scene,view:T.PerspectiveCamera){camera=view;world=scene;scene.updateMatrixWorld()}
    compileAsync(){}
    dispose(){}
  }
}))
let camera:T.PerspectiveCamera
let world:T.Scene
let tick:(n:number)=>void
const windowMock={__scene:{advance:(_n:number)=>{},manual:(_n:boolean)=>{}}}
Object.assign(globalThis,{window:windowMock,document:{hidden:false,baseURI:'http://local/',addEventListener(){},removeEventListener(){}},
  location:{search:'?check'},devicePixelRatio:1,innerWidth:1280,matchMedia:()=>({matches:false}),
  requestAnimationFrame:(fn:typeof tick)=>{tick=fn;return 1},cancelAnimationFrame(){}})
vi.spyOn(GLTFLoader.prototype,'loadAsync').mockImplementation(async function(this:GLTFLoader,url){
  const data=readFileSync('public/models/'+url.split('/').pop())
  return this.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength) as ArrayBuffer,'')
})
const cast=home.home as CastMember[]
const jethro={...cast[3],id:'jethro',name:'葉忒羅',spot:'rightBack'} as CastMember
const dimensions=[[390,844],[844,390],[1440,900],[1024,768],[900,900],[768,1024]]
const counts=[12,19,47,86,156,312]
it('最後一案的站位與結局，兩種方向都看得見人物的臉',async()=>{
  const c=cases.find(c=>c.final)!
  const scenes=[...c.success.variants.stone!,...c.success.scenes]
  for(const [clientWidth,clientHeight] of [[390,844],[1440,900]]){
    const stage=createStage({clientWidth,clientHeight} as HTMLCanvasElement,{base:'/'})
    await stage.setCast(c.cast as CastMember[])
    tick(100)
    const {advance,manual}=windowMock.__scene
    manual(true)
    stage.setWaiting(12)
    advance(1)
    const check=()=>{
      const bodies=stage.probe!().bodies.filter(b=>!b.id.startsWith('waiting:'))
      for(const b of bodies.filter(b=>!['ox','other'].includes(b.id))){
        expect(b.visible && !b.blocked,clientWidth+' '+stage.probe!().shot+' '+b.id+' '+b.head).toBe(true)
      }
    }
    check()
    for(const [index,scene] of scenes.entries()){
      stage.play(scene.steps as import('./contract').Shot[],{index,lines:[],say(){},react(){}})
      for(let t=0;t<stage.probe!().duration;t+=.1){
        advance(.1)
        check()
      }
    }
    stage.dispose()
  }
})
function minGap(bodies:Probe['bodies']){
  let min=Infinity,ids=''
  for(const [i,a] of bodies.entries()) for(const b of bodies.slice(0,i)){
    const gap=Math.hypot(a.feet[0]-b.feet[0],a.feet[2]-b.feet[2])-a.radius-b.radius
    if(gap<min){min=gap;ids=a.id+'/'+b.id}
  }
  return [min.toFixed(3),ids]
}
it('waiting and camera geometry',async()=>{
  expect(counts.map(waitingSize)).toEqual([11,16,28,40,54,72])
  const canvas={clientWidth:390,clientHeight:844}
  const stage=createStage(canvas as HTMLCanvasElement,{base:'/'})
  await stage.setCast(cast)
  tick(100)
  const {advance,manual}=windowMock.__scene
  manual(true)
  const probe=()=>stage.probe!().bodies
  const crowd=()=>probe().filter(b=>b.id.startsWith('waiting:'))
  expect(crowd()).toHaveLength(0)
  const meshes=world.children.filter(o=>o instanceof T.InstancedMesh)
  expect(meshes).toHaveLength(12)
  stage.setWaiting(12)
  advance(.01)
  expect(crowd()).toHaveLength(11)
  const front=crowd().map(b=>b.feet)
  stage.setWaiting(312)
  advance(.2)
  const distance=crowd()[15].feet[2]
  advance(1.15)
  expect(crowd()[15].feet[2]).toBeGreaterThan(distance)
  expect(crowd().slice(0,11).map(b=>[b.feet[0],b.feet[2]])).toEqual(front.map(p=>[p[0],p[2]]))
  expect(world.children.filter(o=>o instanceof T.InstancedMesh)).toEqual(meshes)
  stage.setLight('night')
  advance(.1)
  const sleeping=crowd()[30].head[1]
  stage.setLight('noon')
  advance(.1)
  expect(crowd()[30].head[1]).toBeLessThan(sleeping)
  for(const reaction of ['stepBack','laugh','whisper','cheer'] as const){
    const done=stage.crowd(reaction)
    advance(.6)
    expect(Number(minGap(crowd())[0])).toBeGreaterThanOrEqual(0)
    advance(3)
    await done
  }
  const leave=stage.crowd('leave')
  advance(2.5)
  await leave
  expect(crowd()).toHaveLength(69)
  stage.setWaiting(312)
  advance(1.35)
  expect(crowd()).toHaveLength(72)
  stage.setWaiting(12)
  advance(1.5)
  expect(crowd()).toHaveLength(11)
  for(const [w,h] of dimensions){
    canvas.clientWidth=w
    canvas.clientHeight=h
    tick(110)
    const inset={left:0,right:w>h*1.1?Math.round(w*.3):0,top:50,bottom:w<=h*1.1?Math.round(h*.35):0,whole:true}
    stage.setInsets(inset)
    const visible=[]
    for(const n of counts){
      stage.setWaiting(n)
      advance(1.5)
      const bodies=probe()
      expect(bodies.filter(b=>b.id.startsWith('waiting:')).length).toBe(waitingSize(n))
      visible.push(bodies.filter(b=>b.visible&&b.id.startsWith('waiting:')&&b.head[0]<w-inset.right&&b.head[1]>50&&b.head[1]<h-inset.bottom).length)
    }
    const homeBodies=probe()
    expect(Number(minGap(homeBodies)[0])).toBeGreaterThanOrEqual(0)
    expect(homeBodies.filter(b=>!b.id.startsWith('waiting:')&&b.blocked)).toHaveLength(0)
    expect(visible[5]).toBeGreaterThan(visible[0]*4)
    console.log(w,visible,minGap(homeBodies))
    stage.focus('crowd')
    advance(1)
    expect(crowd().filter(b=>b.visible).length).toBeGreaterThan(20)
    stage.focus(null)
    stage.setWaiting(12)
    advance(1.5)
  }
  for(const [w,h] of dimensions){
    canvas.clientWidth=w
    canvas.clientHeight=h
    tick(120)
    await stage.setCast([jethro,cast[4]])
    stage.setWaiting(312)
    advance(1)
    stage.setInsets({top:50,bottom:h*.25,left:0,right:0})
    for(const id of ['over:jethro','over:judge','jethro','judge']){
      if(id==='over:judge'){
        await stage.setCast([{...jethro,place:{wide:[-2.6,0,-4.2],tall:[-.9,0,-3.6]}},cast[4]])
        stage.setWaiting(312)
        advance(1)
      }
      stage.focus(id)
      advance(1)
      const bodies=probe()
      const speaker=bodies.find(b=>b.id===(id==='over:jethro'?'judge':id==='over:judge'?'jethro':id))!
      expect(speaker.visible&& !speaker.blocked &&speaker.angle<65).toBe(true)
      expect(speaker.head[1]).toBeGreaterThan(50)
      expect(speaker.head[1]).toBeLessThan(h*.75)
      if(id==='over:jethro'){
        const feet=new T.Vector3().fromArray(speaker.feet).setY(0)
        const height=(feet.clone().setY(1.86).project(camera).y-feet.project(camera).y)/2
        const witness=bodies.find(b=>b.id==='jethro')!
        expect(height).toBeGreaterThan(.15)
        expect(height).toBeLessThan(.2)
        expect(speaker.head[0]).toBeLessThan(w/2)
        expect(witness.head[0]).toBeGreaterThan(w*.65)
        expect(witness.visible).toBe(true)
      }
      if(id.startsWith('over:')) console.log(w,id,crowd().filter(b=>b.visible).length,Math.round(speaker.angle))
    }
  }
  stage.setAisle(true)
  advance(1.5)
  const gap=()=>Math.min(...crowd().map(b=>Math.abs(b.feet[0])))
  expect(gap()).toBeGreaterThan(1)
  const seats=()=>crowd().map(b=>[b.feet[0],b.feet[2]])
  const settled=seats()
  for(const refresh of [false,true]){
    await stage.setCast([jethro,cast[4]])
    if(refresh) stage.setWaiting(312)
    stage.setAisle(true)
    for(const dt of [0,.15,.5,1]){
      advance(dt)
      expect(seats()).toEqual(settled)
    }
  }
  stage.setAisle(false)
  advance(1.35)
  expect(gap()).toBeLessThan(.3)
  await stage.setCast(cast.slice(1,5).map((a,i)=>({...a,place:{wide:[(i-1.5)*1.32,0,0],tall:[(i-1.5)*1.32,0,-1]}})))
  stage.setWaiting(312)
  advance(1)
  const done=stage.divide(cast.slice(1,5).map(m=>m.id))
  for(let i=0;i<8;i++){
    advance(1)
    expect(Number(minGap(probe())[0])).toBeGreaterThanOrEqual(0)
  }
  await done
  expect(probe().filter(b=>b.id.startsWith('waiting:')).length).toBe(3)
  stage.setWaiting(312)
  advance(1.5)
  const early=stage.divide(['owner','neighbor'])
  stage.skip()
  await early
  expect(probe().filter(b=>b.id.startsWith('waiting:')).length).toBe(3)
  for(const amount of [1,2,3,4]){
    await stage.setCast(cast.slice(1,5))
    stage.setWaiting(312)
    advance(1)
    const division=stage.divide(cast.slice(1,1+amount).map(m=>m.id))
    let minimum=Infinity
    for(let j=0;j<32;j++){
      advance(.25)
      minimum=Math.min(minimum,Number(minGap(crowd())[0]))
    }
    await division
    expect(minimum).toBeGreaterThanOrEqual(0)
    expect(crowd()).toHaveLength(3)
  }
  for(const [w,h] of [...dimensions.slice(0,3),[740,360],[915,412]]){
    canvas.clientWidth=w
    canvas.clientHeight=h
    tick(150)
    const huddle={...cast[3],id:'waitingElder',spot:'right',look:{...cast[3].look,pose:'huddle',extras:[]}} as CastMember
    stage.focus(null)
    stage.setInsets({top:50,bottom:h*.25,left:0,right:0,whole:true})
    await stage.setCast([cast[4]])
    stage.setWaiting(0)
    stage.focus('alone')
    advance(1)
    const pair=probe()
    const size=(id:string,top:number)=>{
      const feet=new T.Vector3().fromArray(pair.find(b=>b.id===id)!.feet).setY(0)
      const upper=feet.clone().setY(top)
      return (upper.project(camera).y-feet.project(camera).y)/2
    }
    if(w<h){
      expect(size('judge',1.86)).toBeGreaterThan(.25)
      expect(size('aaron',1.94)).toBeGreaterThan(.25)
    }
    expect(pair.map(b=>b.id)).toEqual(['aaron','judge'])
    for(const actor of pair){
      expect(actor.visible&&!actor.blocked&&actor.angle<35).toBe(true)
      expect(actor.head[1]).toBeGreaterThan(50)
      expect(actor.head[1]).toBeLessThan(h*.75)
    }
    expect(Number(minGap(pair)[0])).toBeGreaterThan(0)
    expect(pair[0].head[0]-pair[1].head[0]).toBeGreaterThan(h*.13)
    stage.focus(null)
    await stage.setCast([...cast,huddle])
    for(const [light,count] of [['dawn',156],['sunset',312],['night',312]] as const){
      stage.setInsets({top:50,bottom:h*(w<h?.46:.34),left:0,right:0,whole:true})
      stage.setLight(light)
      stage.setWaiting(count)
      advance(1.5)
      const elder=probe().find(b=>b.id==='waitingElder')!
      expect(elder.visible&&!elder.blocked&&elder.angle<65).toBe(true)
      expect(elder.head[1]).toBeGreaterThan(50)
      if(h<=500){
        const xs=crowd().map(b=>b.head[0])
        expect((Math.max(...xs)-Math.min(...xs))/w).toBeGreaterThan(.6)
        const judge=probe().find(b=>b.id==='judge')!
        expect(judge.visible&&!judge.blocked).toBe(true)
        expect(judge.head[1]).toBeLessThan(h*.66)
      }
      const feet=new T.Vector3().fromArray(elder.feet).setY(0).project(camera)
      expect((1-feet.y)/2).toBeLessThan(w<h?.54:.66)
      expect(Math.abs(feet.x)).toBeLessThan(.9)
      expect(Number(minGap(probe())[0])).toBeGreaterThan(0)
    }
    const leader=cast[w===390||w===1440?3:2]
    await stage.setCast([huddle,leader])
    stage.setInsets({top:50,bottom:h*.25,left:0,right:0,whole:true})
    stage.setLight('noon')
    stage.setWaiting(0)
    advance(1)
    advance(.5)
    stage.play([{do:'pair',who:[leader.id,'waitingElder']}],{
      index:0,lines:[[leader.name,'',{act:'drape'}]],say(){},react(){}
    })
    const get=(name:string)=>world.getObjectByName(name)!
    const position=(name:string)=>get(name).getWorldPosition(new T.Vector3())
    for(let frame=0;frame<=48;frame++){
      advance(frame?.05:0)
      const cloth=get('cloak')
      const mesh=cloth.children[0] as T.Mesh
      const positions=mesh.geometry.attributes.position
      const rig=cloth.parent!
      const root=rig.parent!
      const head=rig.getObjectByName('head')!
      const localHead=new T.Matrix4().copy(head.matrix).invert().multiply(rig.matrix.clone().invert())
      let gap=9,ground=9
      for(let i=0;i<positions.count;i++){
        const point=new T.Vector3().fromBufferAttribute(positions,i)
        mesh.localToWorld(point)
        root.worldToLocal(point)
        ground=Math.min(ground,point.y)
        const torso=Math.hypot(point.x/.24,(point.y-.33)/.31,point.z/.2)-1
        const face=point.clone().applyMatrix4(localHead)
        const skull=Math.hypot(face.x/.3,(face.y-.235)/.28,face.z/.25)-1
        const lap=Math.hypot((Math.abs(point.x)-.124)/.138,(point.y-.31)/.286,(point.z-.275)/.15)-1
        gap=Math.min(gap,torso,skull,lap)
      }
      expect(ground).toBeGreaterThan(0)
      for(const side of ['L','R']){
        const hand=rig.getObjectByName('hand_'+side)!.getWorldPosition(new T.Vector3())
        const shin=root.getObjectByName('shin_'+side)!.getWorldPosition(new T.Vector3())
        expect(hand.distanceTo(shin)).toBeLessThan(.12)
      }
      expect(gap).toBeGreaterThan(0)
      if(frame===36){
        const giver=world.getObjectsByProperty('name','head').find(o=>o!==head&&o.parent!.parent!.visible&&o.parent!.getObjectByName('upperArm_R'))!.parent!
        for(const side of ['L','R']){
          const contact=giver.getObjectByName('hand_'+side)!.getWorldPosition(new T.Vector3())
          const shoulder=rig.getObjectByName('upperArm_'+side)!.getWorldPosition(new T.Vector3())
          expect(contact.distanceTo(shoulder)).toBeLessThan(.2)
        }
      }
      if(frame===48){
        const covers=(name:string)=>{
          const target=rig.getObjectByName(name)!.getWorldPosition(new T.Vector3())
          const ray=new T.Raycaster(camera.position,target.clone().sub(camera.position).normalize(),0,target.distanceTo(camera.position))
          return ray.intersectObject(mesh).length>0
        }
        for(const side of ['L','R']){
          expect(covers('upperArm_'+side)).toBe(true)
          expect(covers('eye_'+side)).toBe(false)
        }
        expect(covers('mouth_flat')).toBe(false)
        expect(covers('mouth_smile')).toBe(false)
        expect(covers('mouth_open')).toBe(false)
        expect(head.rotation.y).toBeLessThan(-.7)
      }
    }
    expect(probe().every(b=>b.visible&&!b.blocked)).toBe(true)
    expect(get('cloak').parent?.getObjectByName('head')).toBeDefined()
    await stage.setCast([cast[4]])
    stage.setWaiting(0)
    for(const [id,act] of [['judge','drink'],['aaron','worn']] as const){
      void stage.act(id,act)
      if(act==='drink'){
        advance(.46)
        const raised=position('cup').project(camera)
        expect(Math.abs(raised.x)).toBeLessThan(.95)
        expect(Math.abs(raised.y)).toBeLessThan(.95)
        advance(.35)
      }else advance(.81)
      const b=probe().find(p=>p.id===id)!
      if(act==='drink'){
        const mouth=world.getObjectsByProperty('name','head').map(o=>o.localToWorld(new T.Vector3(0,.12,.24)))
        const cup=get('cup')
        const center=position('cup').project(camera)
        const hand=cup.parent!.getObjectByName('hand_R')!.getWorldPosition(new T.Vector3()).project(camera)
        expect(Math.abs(center.x)).toBeLessThan(.75)
        expect(Math.abs(center.y)).toBeLessThan(.75)
        expect(center.z).toBeLessThan(hand.z)
        expect(cup.localToWorld(new T.Vector3(0,.1,0)).project(camera).y).toBeLessThan(1-b.head[1]*2/h+.18)
        expect(Math.min(...mouth.map(p=>p.distanceTo(position('cup'))))).toBeLessThan(.23)
      }
      const prop=get(act==='worn'?'pen':'cup')
      if(act==='worn'){
        const pen=position('pen').project(camera)
        expect(pen.x).toBeLessThan(b.head[0]*2/w-1-h*.25/w)
        expect(pen.x).toBeGreaterThan(-.95)
      }
      if(act==='drink'){
        const raised=position('cup').y
        advance(1.4)
        expect(position('cup').y).toBeLessThan(raised-.16)
      }
      if(act==='worn'){
        stage.focus('alone')
        advance(1)
        expect(prop.parent!.visible).toBe(true)
        stage.focus('crowd')
        advance(1)
        expect(prop.parent!.visible).toBe(false)
      }
      stage.show(id,false)
      advance(.01)
      expect(prop.parent!.parent!.visible).toBe(false)
      stage.show(id,true)
      expect(b.visible&&!b.blocked&&b.angle<65).toBe(true)
    }
  }
  stage.dispose()
})

it('B25 geometry, handoff, lid, seating and passage in both orientations',async()=>{
  const canvas={clientWidth:390,clientHeight:844}
  const stage=createStage(canvas as HTMLCanvasElement,{base:'/'})
  const people=['slim','round','old'].map((body,i)=>({
    id:'person'+i,name:body,spot:'left',
    look:{kind:'person',body,robe:'#94633b',sash:'#e8ab4b',skin:'#ba8457',hair:'scarf',
      hairColor:'#386567',beard:'none',brows:'thin',extras:['mud']}
  })) as CastMember[]
  const things=['well','table','groove','bell','purse','tornRope','stake'].map((model,i)=>({
    id:model,name:model,spot:'center',place:{wide:[i-3,0,0],tall:[(i-3)*.54,0,0]},
    look:{kind:'thing',model,...(model==='well'?{legs:true}:model==='groove'?{from:'well',to:'table'}:{})}
  })) as CastMember[]
  const ox:CastMember={id:'ox',name:'ox',spot:'rightBack',look:{kind:'animal',model:'ox',patch:true,coat:'#623c25'}}
  const {advance,manual}=windowMock.__scene
  for(const [width,height] of [[390,844],[1440,900]]){
    canvas.clientWidth=width
    canvas.clientHeight=height
    await stage.setCast([...people,...things,ox])
    tick(100)
    manual(true)
    stage.setWaiting(12)
    advance(1)
    const parts=(name:string)=>{
      const found:T.Object3D[]=[]
      world.traverse(o=>{if(o.name===name) found.push(o)})
      return found
    }
    const bounds=(root:T.Object3D)=>{
      const box=new T.Box3()
      root.traverseVisible(part=>{
        if(!(part instanceof T.Mesh)||!part.material.visible) return
        const vertices=part.geometry.attributes.position
        for(let i=0;i<vertices.count;i++){
          const point=new T.Vector3().fromBufferAttribute(vertices,i).applyMatrix4(part.matrixWorld)
          box.expandByPoint(point)
        }
      })
      return box
    }
    const groove=parts('groove')[0]
    expect(groove.scale.z).toBeCloseTo(width===390?.54:1,4)
    expect(Math.abs(bounds(groove).getSize(new T.Vector3()).z-.26)).toBeLessThan(.02)
    expect(parts('scarf')).toHaveLength(3)
    const coat=world.children.flatMap(o=>o.children).find(o=>o.getObjectByName('hornCloth'))!
    const body=coat.children.find(o=>o instanceof T.Mesh) as T.Mesh
    const colors=body.geometry.getAttribute('color')
    const white=new T.Color('#fff2d9')
    expect(Array.from({length:colors.count},(_,i)=>Math.abs(colors.getY(i)-white.g)<.0001).some(Boolean)).toBe(true)
    expect(parts('leg')).toHaveLength(4)
    expect(parts('mud').length).toBeGreaterThanOrEqual(15)
    const [lid,table]=parts('roundBoard')
    const size=(part:T.Object3D)=>new T.Box3().setFromObject(part,true).getSize(new T.Vector3())
    expect(size(lid).x).toBeCloseTo(size(table).x,5)
    expect(size(lid).x).toBeGreaterThan(1.7)
    expect(size(lid).x).toBeLessThan(2.1)
    stage.show('table.mud',false)
    expect(table.getObjectByName('mud')?.visible).toBe(false)
    stage.show('table.bread',false)
    expect(parts('bread')[0].visible).toBe(false)
    stage.show('well.cover',true)
    expect(parts('cover')[0].visible).toBe(true)
    stage.show('well.cover',false)
    stage.show('person0.mud',false)
    expect(parts('mud').some(m=>!m.visible)).toBe(true)
    for(const thing of things){
      stage.focus(thing.id)
      advance(1)
      const anchor=stage.anchor(thing.id)
      expect(anchor.visible,thing.id).toBe(true)
      const root=handmade(thing.look as import('./contract').ThingLook)!
      root.updateMatrixWorld()
      const box=bounds(root)
      expect([...box.min.toArray(),...box.max.toArray()].every(Number.isFinite),thing.id).toBe(true)
      const [w,h,d]=box.getSize(new T.Vector3()).toArray()
      expect(w,thing.id).toBeGreaterThan(.05)
      expect(h,thing.id).toBeGreaterThan(thing.id==='groove'?.001:.005) // 溝要貼平
      expect(Math.max(w,h,d),thing.id).toBeLessThan(2.5)
      if(thing.id==='groove'){
        expect(d).toBeCloseTo(1)
        expect(Math.abs(w-.26)).toBeLessThan(.02)
        expect(box.min.y).toBeGreaterThan(0)
      }
      if(thing.id==='tornRope') expect(root.children.filter(part=>part.name==='knot')).toHaveLength(7)
    }
    const actors=world.children.filter(o=>o.children.length>=3&&o.children[1] instanceof T.Mesh&&!o.children[1].material.visible)
    const play=(shot:import('./contract').Shot)=>{
      stage.play([shot],{index:0,lines:[],say(){},react(){}})
      const seconds=stage.probe!().duration
      for(let t=0;t<seconds;t+=.1){
        advance(.1)
        const probe=stage.probe!()
        expect(probe.camera.every(Number.isFinite)).toBe(true)
        for(const actor of actors.filter(a=>a.visible)){
          const box=bounds(actor)
          for(const x of [box.min.x,box.max.x]) for(const y of [box.min.y,box.max.y]) for(const z of [box.min.z,box.max.z]){
            const point=new T.Vector3(x,y,z).project(camera)
            expect(Math.max(Math.abs(point.x),Math.abs(point.y)),shot.do+' '+actor.position.toArray()).toBeLessThan(1)
          }
        }
        for(const body of probe.bodies.filter(b=>!b.id.startsWith('waiting:'))){
          expect(body.feet.every(Number.isFinite),body.id).toBe(true)
          expect(body.visible,shot.do+' '+body.id+' '+body.head).toBe(true)
        }
      }
      return seconds
    }
    play({do:'give',from:'person0',to:'person1',what:'purse'})
    expect(play({do:'roll',who:'person0',what:'table',to:'well'})).toBeLessThanOrEqual(5.5)
    expect(parts('cover')[0].visible).toBe(true)
    expect(parts('legs')[0].visible).toBe(false)
    expect(table.parent!.parent!.visible).toBe(false)
    const heads=parts('scarf').map(scarf=>scarf.parent!)
    const standing=heads.map(head=>bounds(head).max.y)
    expect(play({do:'sit',who:['person1','person2']})).toBeCloseTo(3.8)
    for(const i of [1,2]){
      expect(bounds(heads[i]).max.y).toBeLessThan(standing[i]*.7)
      const seat=actors.find(actor=>actor.getObjectById(heads[i].id))!.getObjectByName('seatedRobe')!
      expect(bounds(seat).min.y).toBeGreaterThanOrEqual(0)
    }
    expect(parts('endingBread')).toHaveLength(1)
    play({do:'take',who:'person0',what:'ox'})
    const front=stage.probe!().bodies.filter(b=>b.id.startsWith('waiting:')&&b.feet[2]>-4)
    expect(Math.min(...front.map(b=>Math.abs(b.feet[0])))).toBeGreaterThan(1)
  }
  stage.dispose()
})

it('Ground seating lowers every head and keeps the hem and feet above the sand',async()=>{
  const models=await load('/')
  for(const body of ['slim','round','old'] as const){
    for(const hair of ['scarf','short'] as const){
      const actor=new Actor(models,{
        id:'seated',name:body,spot:'left',
        look:{kind:'person',body,hair,robe:'#94633b',sash:'#e8ab4b',skin:'#ba8457',
          hairColor:'#386567',beard:'none',brows:'thin'}
      },0)
      actor.update(0)
      const height=()=>{
        actor.root.updateMatrixWorld()
        return new T.Box3().setFromObject(actor.head,true).max.y
      }
      const standing=height()
      actor.sit()
      actor.update(1)
      expect(height(),body+' '+hair).toBeLessThan(standing*.7)
      const seat=joint(actor.root,'seatedRobe')
      expect(new T.Box3().setFromObject(seat,true).min.y).toBeGreaterThanOrEqual(0)
      for(const side of ['L','R']){
        const knee=joint(seat,'knee_'+side).localToWorld(new T.Vector3(0,.95,0))
        const hand=joint(actor.rig,'hand_'+side).getWorldPosition(new T.Vector3())
        expect(hand.distanceTo(knee),body+' '+hair).toBeLessThan(.08)
      }
      actor.stand(1)
      actor.update(0)
      expect(height()).toBeCloseTo(standing)
      expect(seat.visible).toBe(false)
    }
  }
})

it('B29 木桶在腿上及右手，手掌接觸桶身或提把',async()=>{
  const models=await load('/')
  const cast=cases.find(c=>c.final)!.cast as CastMember[]
  const actor=new Actor(models,cast.find(m=>m.id==='father')!,0)
  const bucket=joint(actor.rig,'bucket')
  const box=(part:T.Object3D)=>{
    const bounds=new T.Box3()
    part.traverseVisible(o=>{if(o instanceof T.Mesh) bounds.expandByObject(o,true)})
    return bounds
  }
  for(const sitting of [true,false,true]){
    if(sitting) actor.sit()
    else actor.stand(1)
    actor.update(0)
    actor.root.rotation.y=0
    actor.root.updateMatrixWorld()
    const bounds=box(bucket)
    const handle=joint(bucket,'bucketHandle')
    const body=box(joint(actor.rig,'raised'))
    const legs=box(joint(actor.root,'crossed'))
    if(sitting){
      expect(bounds.min.y).toBeGreaterThan(legs.max.y-.02)
      expect(bounds.min.y).toBeLessThan(legs.max.y+.02)
      expect(bounds.min.z).toBeGreaterThan(body.max.z-.02)
      expect(bounds.max.y).toBeLessThan(box(actor.head).min.y)
    }else expect(bounds.max.x).toBeLessThan(body.min.x+.02)
    expect(handle.visible).toBe(!sitting)
    for(const side of sitting?['L','R']:['R']){
      const hand=joint(actor.rig,'hand_'+side)
      const center=bucket.worldToLocal(hand.localToWorld(new T.Vector3(0,-.046,0)))
      const contact=sitting?new T.Vector3(side==='R'?-.12:.12,.15,0):new T.Vector3(0,.35,0)
      expect(center.distanceTo(contact)).toBeLessThan(.06)
    }
  }
})

it('B29 牛動頭時繩端跟著牛頸，另一端留在木樁',async()=>{
  const models=await load('/')
  const cast=cases.find(c=>c.final)!.cast as CastMember[]
  const actor=new Actor(models,cast.find(m=>m.id==='other')!,0)
  const line=joint(actor.root,'tetherLine').children[0] as T.Mesh
  const points=line.geometry.attributes.position
  const center=(row:number)=>{
    const average=new T.Vector3()
    for(let i=0;i<7;i++) average.add(new T.Vector3().fromBufferAttribute(points,row*8+i))
    return average.divideScalar(7)
  }
  const knot=(name:string)=>actor.root.worldToLocal(joint(actor.root,name).getWorldPosition(new T.Vector3()))
  actor.update(0)
  const start=center(20)
  const end=center(0)
  actor.feed=.7
  actor.update(1)
  expect(center(20).distanceTo(start)).toBeGreaterThan(.1)
  expect(center(0).distanceTo(end)).toBeLessThan(.001)
  expect(center(20).distanceTo(knot('neckKnot'))).toBeLessThan(.001)
  expect(center(0).distanceTo(knot('stakeKnot'))).toBeLessThan(.001)
  expect(center(10).y).toBeLessThan((center(0).y+center(20).y)/2-.1)
  const loop=joint(actor.head,'neckRope')
  const ray=new T.Raycaster()
  actor.root.updateMatrixWorld()
  const origin=loop.getWorldPosition(new T.Vector3())
  for(let i=0;i<12;i++){
    const angle=i*Math.PI/6
    const dir=new T.Vector3(Math.cos(angle),Math.sin(angle),0).transformDirection(loop.matrixWorld)
    ray.set(origin,dir)
    const hits=ray.intersectObjects([...actor.head.children,...actor.rig.children],false)
    expect(hits.some(h=>Math.abs(h.distance-.448)<.06)).toBe(true)
  }
})

it('B29 磨痕只改毛色，舊人物和牛維持原樣',async()=>{
  const models=await load('/')
  const cast=cases.find(c=>c.final)!.cast as CastMember[]
  const ox=cast.find(m=>m.id==='ox')!
  const father=cast.find(m=>m.id==='father')!
  const plain=structuredClone(ox)
  if(plain.look.kind!=='animal'||father.look.kind!=='person') throw Error('外觀')
  delete plain.look.wornNeck
  const original=new Actor(models,plain,0)
  const marked=new Actor(models,ox,0)
  const mesh=(part:T.Object3D)=>part.children.find(o=>o instanceof T.Mesh) as T.Mesh
  const before=mesh(original.head).geometry.attributes
  const after=mesh(marked.head).geometry.attributes
  expect(after.position.array).toEqual(before.position.array)
  const sides=new Set<number>()
  for(let i=0;i<after.color.count;i++){
    if(after.color.getX(i)>before.color.getX(i)){
      sides.add(Math.sign(after.position.getX(i)))
      expect(after.position.getZ(i)).toBeLessThan(.23)
    }
  }
  expect(sides.has(-1)&&sides.has(1)).toBe(true)
  const snapshot=(member:CastMember)=>{
    const actor=new Actor(models,member,0)
    actor.update(.2)
    const pieces:unknown[]=[]
    actor.root.traverseVisible(o=>{
      if(o instanceof T.Mesh) pieces.push([o.name,o.matrixWorld.toArray(),o.geometry.attributes.position.array,o.geometry.attributes.color?.array])
    })
    return pieces
  }
  expect(snapshot(plain)).toEqual(snapshot({...plain,look:{...plain.look,wornNeck:false,tethered:false}}))
  const {extras,...person}=father.look
  expect(extras).toContain('bucket')
  expect(snapshot({...father,look:person})).toEqual(snapshot({...father,look:{...person,extras:[]}}))
})

it('B32 props and their switches',async()=>{
  const models=await load('/')
  for(const model of ['pillow','shovel','pot','ears','mat','folded','prints'] as const){
    const actor=new Actor(models,{id:model,name:model,spot:'center',look:{kind:'thing',model,purse:model==='pillow'}},0)
    actor.update(0)
    const box=new T.Box3().setFromObject(actor.rig,true)
    const size=box.getSize(new T.Vector3())
    expect(size.toArray().every(Number.isFinite),model).toBe(true)
    expect(size.x).toBeGreaterThan(.22)
    expect(size.y).toBeLessThan(1.1)
    expect(size.z).toBeLessThan(2.6)
    expect(box.min.y,model).toBeGreaterThan(-.025)
    if(model==='mat') expect(size.z).toBeGreaterThan(2)
    if(model==='prints') expect(box.max.y).toBeLessThan(.005)
    if(model==='pot'){
      const steam=joint(actor.rig,'steam')
      const before=steam.rotation.z
      actor.update(.75)
      expect(steam.rotation.z).not.toBe(before)
    }
    if(model==='pillow'){
      const bag=joint(actor.rig,'purse')
      expect(bag.visible).toBe(true)
      actor.showExtra('purse',false)
      expect(bag.visible).toBe(false)
    }
  }
  const cow=new Actor(models,{id:'cow',name:'cow',spot:'center',
    look:{kind:'animal',model:'ox',coat:'#875631',fakeEars:true,sandals:true}},0)
  const ears=joint(cow.rig,'fakeEars')
  expect(new T.Box3().setFromObject(ears,true).max.y).toBeGreaterThan(2.3)
  cow.showExtra('fakeEars',false)
  expect(ears.visible).toBe(false)
  for(const walk of [0,.5,1.5]){
    cow.walk=walk
    cow.update(walk)
    for(const name of ['front_L','front_R','back_L','back_R']){
      const leg=joint(cow.rig,name)
      const shoe=joint(leg,name==='front_L'?'sandal':'hoofSandal')
      expect(shoe.parent).toBe(leg)
      const box=new T.Box3().setFromObject(shoe,true)
      expect(box.min.y).toBeGreaterThan(-.03)
      expect(box.min.y).toBeLessThan(.15)
    }
  }
  cow.showExtra('sandal',false)
  expect(joint(cow.rig,'sandal').visible).toBe(false)
  expect(cow.rig.getObjectsByProperty('name','hoofSandal').filter(o=>o.visible)).toHaveLength(3)
})

it('B32 expressions, rest and waking up',async()=>{
  const models=await load('/')
  for(const body of ['slim','round','old','child'] as const){
    const look={kind:'person',body,hair:'short',robe:'#94633b',sash:'#e8ab4b',skin:'#ba8457',
      hairColor:'#386567',beard:'none',brows:'thin',extras:['handWraps']} as const
    const actor=new Actor(models,{id:'rest',name:body,spot:'left',look:{...look,extras:['handWraps'],pose:'lie'}},0)
    const face=()=>actor.head.localToWorld(new T.Vector3(0,.22,.23))
    actor.update(0)
    const rest=face()
    expect(rest.y).toBeLessThan(.86)
    expect(actor.anchor().y).toBeGreaterThan(rest.y)
    expect(actor.hit.worldToLocal(rest.clone()).length()).toBeLessThan(1)
    for(const gesture of ['talk','flinch','cough','shake','nod','sitUp','yawn','doze'] as const){
      void actor.act(gesture,0)
      for(let i=0;i<=24;i++){
        actor.update(i/10)
        actor.root.updateMatrixWorld()
        actor.root.traverseVisible(o=>expect(o.matrixWorld.elements.every(Number.isFinite)).toBe(true))
        if(gesture==='sitUp'&&i===9) expect(face().y).toBeGreaterThan(rest.y+.12)
      }
      actor.endTalk()
      expect(face().distanceTo(rest)).toBeLessThan(.04)
    }
    actor.stand(1)
    actor.update(0)
    expect(face().y).toBeGreaterThan(rest.y+.35)
    expect(joint(actor.root,'restingLegs').visible).toBe(false)
    for(const side of ['L','R']){
      const wraps=joint(joint(actor.rig,'hand_'+side),'handWraps')
      expect(new T.Box3().setFromObject(wraps,true).getSize(new T.Vector3()).length()).toBeGreaterThan(.13)
    }
    void actor.act('doze',0)
    actor.update(1.5)
    expect(actor.head.rotation.x).toBeGreaterThan(.6)
    actor.update(1.8)
    expect(actor.head.rotation.x).toBeLessThan(.3)
    void actor.act('yawn',0)
    actor.update(.8)
    const hand=joint(actor.rig,'hand_R')
    const palm=actor.head.worldToLocal(hand.localToWorld(new T.Vector3(0,-.066,0)))
    expect(palm.z).toBeGreaterThan(.39)
    expect(palm.distanceTo(new T.Vector3(0,.06,.3))).toBeLessThan(.25)
    for(let i=0;i<=32;i++){
      actor.update(i*.05)
      const center=actor.head.worldToLocal(hand.localToWorld(new T.Vector3(0,-.066,0)))
      if(Math.abs(center.x)<.2&&center.y>-.12) expect(center.z,body+' '+i).toBeGreaterThan(.34)
    }
    actor.update(1.6)
    expect(actor.gesture).toBe('idle')
  }
})

it('B32 framing, picking, linked prints, held shovel and ending',async()=>{
  const look={kind:'person',body:'slim',hair:'short',robe:'#94633b',sash:'#e8ab4b',skin:'#ba8457',
    hairColor:'#386567',beard:'none',brows:'thin'} as const
  const members:CastMember[]=[
    {id:'rest',name:'rest',spot:'left',look:{...look,pose:'lie'}},
    {id:'mat',name:'mat',spot:'left',look:{kind:'thing',model:'mat'}},
    {id:'worker',name:'worker',spot:'right',look:{...look,extras:['handWraps']}},
    {id:'tool',name:'tool',spot:'right',look:{kind:'thing',model:'shovel',heldBy:'worker'}},
    {id:'track',name:'track',spot:'center',look:{kind:'thing',model:'prints',from:'mat',to:'worker'}}
  ]
  for(const [clientWidth,clientHeight] of [[390,844],[1440,900]]){
    const stage=createStage({clientWidth,clientHeight} as HTMLCanvasElement,{base:'/'})
    await stage.setCast(members)
    tick(100)
    const {advance,manual}=windowMock.__scene
    manual(true)
    stage.focus('rest')
    advance(1)
    const body=()=>stage.probe!().bodies.find(b=>b.id==='rest')!
    expect(body().visible).toBe(true)
    expect(body().angle).toBeLessThan(35)
    expect(stage.anchor('rest').visible).toBe(true)
    expect(stage.pick(body().head[0],body().head[1])).toBe('rest')
    const before=body().head[1]
    void stage.act('rest','sitUp')
    advance(.8)
    expect(body().visible).toBe(true)
    expect(stage.anchor('rest').visible).toBe(true)
    advance(1.6)
    expect(body().head[1]).toBeCloseTo(before,0)
    stage.focus('tool')
    advance(1)
    const shaft=joint(world,'shaft')
    const hand=world.getObjectsByProperty('name','handWraps').find(o=>o.parent!.name==='hand_R')!.parent!
    expect(shaft.getWorldPosition(new T.Vector3()).distanceTo(hand.localToWorld(new T.Vector3(0,-.067,0)))).toBeLessThan(.001)
    expect(stage.anchor('tool').visible).toBe(true)
    stage.focus('track')
    advance(1)
    expect(stage.anchor('track').visible).toBe(true)
    stage.play([{do:'walk',who:['rest','worker']}],{index:0,lines:[],say(){},react(){}})
    advance(.3)
    expect(joint(world,'restingLegs').visible).toBe(false)
    expect(body().visible).toBe(true)
    stage.dispose()
  }
})


it('B34 sack cuts expose the backing and the date has a ridged skin',()=>{
  const sack=handmade({kind:'thing',model:'sackHoles'})!
  sack.updateMatrixWorld()
  const top=(x:number,z:number)=>new T.Raycaster(new T.Vector3(x,1,z),new T.Vector3(0,-1,0))
    .intersectObject(sack,true)[0].point.y
  for(const [x,z] of [[0,-.42],[-.39,-.16],[.39,-.16]]) expect(top(x,z)).toBeCloseTo(.009,3)
  for(const x of [-.23,0,.23]) expect(top(x,-.16)).toBeGreaterThan(.03)
  const fruit=handmade({kind:'thing',model:'date'})!.children[0] as T.Mesh
  const skin=fruit.geometry.attributes.position
  const heights=Array.from({length:97},(_,i)=>skin.getY(32*97+i))
  expect(Math.max(...heights)-Math.min(...heights)).toBeGreaterThan(.02)
  expect(fruit.geometry.attributes.color.count).toBe(skin.count)
})

const b34Look={kind:'person',body:'slim',hair:'short',robe:'#94633b',sash:'#e8ab4b',skin:'#ba8457',
  hairColor:'#386567',beard:'none',brows:'thin',extras:['secondCloak']} as const

it('B34 outer garment covers the body and sleeves and can be removed on every body',async()=>{
  const models=await load('/')
  for(const body of ['slim','round','old','child'] as const){
    const actor=new Actor(models,{id:'man',name:'man',spot:'left',look:{...b34Look,body,extras:['secondCloak']}},0)
    actor.update(0)
    actor.root.updateMatrixWorld()
    const cloak=actor.secondCloak!
    expect(joint(cloak,'pocket').position.x).toBeLessThan(0)
    const bounds=new T.Box3().setFromObject(cloak)
    const skirt=cloak.children[0] as T.Mesh<T.BufferGeometry,T.MeshLambertMaterial>
    expect(skirt.material.color.getHexString()).toBe('91432c')
    const sleeves=()=>['L','R'].map(side=>joint(actor.rig,'upperArm_'+side).getObjectByName('outerSleeve')!)
    for(const sleeve of sleeves()) expect(((sleeve as T.Mesh).geometry.attributes.position.count)).toBeGreaterThan(30)
    for(const [x,z] of [[.8,.6],[1,0],[0,-1],[-1,0]]){
      const outside=actor.rig.localToWorld(new T.Vector3(x,.35,z))
      const center=actor.rig.localToWorld(new T.Vector3(0,.35,0))
      const ray=new T.Raycaster(outside,center.sub(outside).normalize())
      expect(ray.intersectObject(cloak,true).length).toBeGreaterThan(0)
    }
    expect(bounds.min.y).toBeGreaterThan(0)
    expect(bounds.max.y).toBeGreaterThan(1.05*actor.rig.scale.y)
    actor.showExtra('secondCloak',false)
    actor.update(1)
    expect(sleeves().some(sleeve=>sleeve.visible)).toBe(false)
    expect(cloak.visible).toBe(false)
    actor.showExtra('secondCloak',true)
    expect(cloak.visible).toBe(true)
  }
})

it('B34 focus and pick the cloak separately, then hide it',async()=>{
  for(const [clientWidth,clientHeight] of [[390,844],[1440,900]]){
    const stage=createStage({clientWidth,clientHeight} as HTMLCanvasElement,{base:'/'})
    await stage.setCast([{id:'man',name:'man',spot:'left',look:{...b34Look,extras:['secondCloak'],cloak2:'#315333'}},
      {id:'man.secondCloak',name:'cloak',spot:'offstage',look:{kind:'thing',model:'secondCloak'}},
      {id:'sack',name:'sack',spot:'right',look:{kind:'thing',model:'sackHoles'}},
      {id:'fruit',name:'fruit',spot:'center',look:{kind:'thing',model:'date'}}])
    tick(100)
    const {advance,manual}=windowMock.__scene
    manual(true)
    for(const id of ['fruit','sack','man.secondCloak']){
      stage.focus(id)
      advance(1)
      const anchor=stage.anchor(id)
      expect(anchor.visible,id).toBe(true)
      expect(stage.pick(clientWidth/2,clientHeight/2),id).toBe(id)
      if(id==='man.secondCloak'){
        const outer=joint(world,'secondCloak').children[0] as T.Mesh<T.BufferGeometry,T.MeshLambertMaterial>
        expect(outer.material.color.getHexString()).toBe('315333')
        const pocket=joint(world,'pocket').getWorldPosition(new T.Vector3()).project(camera)
        expect(stage.pick((1+pocket.x)*clientWidth/2,(1-pocket.y)*clientHeight/2)).toBe(id)
      }
    }
    stage.show('man.secondCloak',false)
    advance(.1)
    expect(stage.anchor('man.secondCloak').visible).toBe(false)
    expect(stage.pick(clientWidth/2,clientHeight/2)).toBe('man')
    stage.dispose()
  }
})

import { leanAngle, panTop } from './weights'
import { cupAt } from './pour'
import { cupSeconds, pourDuration } from './timing'
import { performanceFor } from './play'

const weighing:CastMember[]=[
  {id:'worker',name:'worker',spot:'left',look:{...b34Look,pose:'lean',extras:['waistBag']}},
  {id:'balance',name:'balance',spot:'center',look:{kind:'thing',model:'scale',left:'one',right:'two'}},
  {id:'one',name:'one',spot:'center',look:{kind:'thing',model:'weightStone',size:'small'}},
  {id:'two',name:'two',spot:'offstage',look:{kind:'thing',model:'weightStone',size:'large',heldBy:'worker'}}
]

it('B39 keeps the feet planted and the pans level during the two transitions',async()=>{
  const models=await load('/')
  const person=new Actor(models,weighing[0],0)
  const scale=new Actor(models,weighing[1],1)
  person.update(0)
  const foot=joint(person.root,'planted1')
  const start=foot.getWorldPosition(new T.Vector3())
  const heights:number[]=[]
  const angles:number[]=[]
  expect(person.rig.rotation.z).toBeCloseTo(-leanAngle)
  const bag=joint(person.rig,'waistBag')
  person.showExtra('waistBag',false)
  expect(bag.scale.z).toBeLessThan(.3)
  void person.act('talk',0)
  void person.act('nod',0)
  scale.showExtra('tiltRight',false)
  for(let i=0;i<=24;i++){
    const time=i/20
    if(i===8) person.showExtra('lean',false,time)
    person.update(time)
    scale.update(time)
    heights.push(person.point().y)
    angles.push(joint(scale.rig,'beam').rotation.z)
    expect(foot.getWorldPosition(new T.Vector3()).distanceTo(start)).toBeLessThan(.001)
    for(const name of ['left','right']){
      const up=joint(scale.rig,name).localToWorld(new T.Vector3(0,1,0))
      const base=joint(scale.rig,name).getWorldPosition(new T.Vector3())
      expect(up.sub(base).y).toBeCloseTo(1)
    }
  }
  expect(Math.max(...heights)).toBeGreaterThan(heights.at(-1)!)
  expect(angles[5]).toBeLessThan(-leanAngle)
  expect(angles[12]).toBeGreaterThan(-leanAngle)
  expect(angles[18]).toBeLessThan(-leanAngle)
  expect(joint(scale.rig,'beam').rotation.z).toBeCloseTo(-leanAngle)
  expect(person.rig.rotation.z).toBeCloseTo(0)
})

it('B39 picks the balance, bag and both stones, then restores a comparison',async()=>{
  for(const [clientWidth,clientHeight] of [[390,844],[1440,900]]){
    const stage=createStage({clientWidth,clientHeight} as HTMLCanvasElement,{base:'/'})
    await stage.setCast(weighing)
    tick(100)
    const {manual,advance}=windowMock.__scene
    manual(true)
    stage.highlight(['balance','worker.waistBag','one','two'])
    for(const id of ['balance','worker.waistBag','one']){
      stage.focus(id)
      advance(1)
      expect(stage.pick(clientWidth/2,clientHeight/2),id).toBe(id)
    }
    stage.show('one',false)
    stage.focus('balance')
    advance(.1)
    expect(stage.anchor('one').visible).toBe(false)
    stage.show('worker.waistBag',false)
    stage.show('worker.lean',false)
    stage.focus('two')
    advance(1)
    expect(stage.pick(clientWidth/2,clientHeight/2)).toBe('two')
    stage.show('balance.compare',false)
    stage.show('balance.tiltRight',false)
    stage.focus('balance')
    advance(2)
    const rocks:T.Object3D[]=[]
    world.traverseVisible(o=>{if(o.name==='weightStone') rocks.push(o)})
    expect(rocks).toHaveLength(2)
    expect(rocks[1].scale.x/rocks[0].scale.x).toBeGreaterThan(1.5)
    for(const [i,rock] of rocks.entries()){
      const pan=joint(world,i===0?'left':'right')
      const base=pan.localToWorld(new T.Vector3(0,panTop,0))
      expect(rock.getWorldPosition(new T.Vector3()).distanceTo(base)).toBeLessThan(.001)
      const point=rock.localToWorld(new T.Vector3(0,1,0)).project(camera)
      expect(Math.abs(point.x)).toBeLessThan(.8)
      expect(Math.abs(point.y)).toBeLessThan(.8)
    }
    stage.show('one',false)
    stage.show('balance.compare',false)
    advance(.1)
    expect(stage.anchor('one').visible).toBe(true)
    stage.play([{do:'wide',stones:true}],{index:0,lines:[],say:()=>{},react:()=>{}})
    advance(.1)
    const rows=world.children.filter(o=>o.name==='queueStone') as T.InstancedMesh[]
    expect(rows.reduce((sum,row)=>sum+row.count,0)).toBeGreaterThan(0)
    stage.report()
    expect(rows.every(row=>!row.count)).toBe(true)
    stage.dispose()
  }
})

it('B39 pauses after the requested cup and keeps the last cup and queue in contact',async()=>{
  const shot={do:'pour',who:'worker',cups:6,pauseAfter:5,pauseSeconds:2} as const
  expect(cupAt(shot,5*cupSeconds+1).total).toBeCloseTo(5/6)
  expect(cupAt(shot,pourDuration(shot)).total).toBe(1)
  const models=await load('/')
  const people=new Map<string,Actor>()
  for(const id of ['worker','a','b']) people.set(id,new Actor(models,{...weighing[0],id},0))
  const actor=people.get('worker')!
  const options={index:0,lines:[],say:()=>{},react:()=>{}}
  const play=performanceFor(people,new T.Mesh(),shot,options,()=>0,true)
  play.advance(.52*cupSeconds)
  actor.update(0)
  play.contact()
  const grains=joint(actor.root,'wheat')
  const cup=joint(actor.root,'grainCup')
  const sack=joint(actor.root,'grainSack')
  const palm=joint(actor.rig,'hand_R').localToWorld(new T.Vector3(0,-.07,0))
  expect(cup.getWorldPosition(new T.Vector3()).distanceTo(palm)).toBeLessThan(.12)
  const stream=grains.children.filter(o=>o.visible)
  expect(stream.length).toBeGreaterThan(5)
  const lip=cup.localToWorld(new T.Vector3(.119,.103,0))
  expect(stream.at(-1)!.getWorldPosition(new T.Vector3()).distanceTo(lip)).toBeLessThan(.07)
  const falling=stream[0].getWorldPosition(new T.Vector3())
  const opening=sack.getWorldPosition(new T.Vector3())
  expect(Math.hypot(falling.x-opening.x,falling.z-opening.z)).toBeLessThan(.24)
  const before=sack.children[0].scale.x
  play.skip()
  play.contact()
  expect(grains.children.some(o=>o.visible)).toBe(false)
  expect(sack.children[0].scale.x).toBeGreaterThan(before)
  const queue=performanceFor(people,new T.Mesh(),{do:'wide',stones:true},options,()=>0,true)
  people.forEach(a=>a.update(1))
  queue.contact()
  for(const a of people.values()){
    const rock=joint(a.rig,'endingStone')
    const bounds=new T.Box3().setFromObject(rock)
    for(const side of ['L','R']){
      const hand=joint(a.rig,'hand_'+side)
      const palm=hand.localToWorld(new T.Vector3(0,-.064,0))
      expect(bounds.distanceToPoint(palm),a.member.id+side).toBeLessThan(.035)
    }
  }
})

it('Heavy stone: framing, seated pose, spacing and the second scene cue across three sizes',async()=>{
  const c=cases.find(c=>c.id==='heavy-stone')!
  for(const [clientWidth,clientHeight] of [[390,844],[844,390],[1440,900]]){
    const stage=createStage({clientWidth,clientHeight} as HTMLCanvasElement,{base:'/'})
    await stage.setCast(c.cast as CastMember[])
    tick(100)
    const {advance,manual}=windowMock.__scene
    manual(true)
    stage.highlight(Object.keys(c.targets))
    stage.focus('desk')
    advance(1)
    const witness=stage.probe!().bodies.find(b=>b.id==='witness')
    if(witness?.visible) expect(witness.blocked).toBe(false)
    if(clientWidth===390){
      stage.setInsets({top:225,bottom:244,left:0,right:0})
      stage.focus('sack')
      advance(1)
      const buyer=stage.probe!().bodies.find(b=>b.id==='buyer')!
      if(buyer) expect(buyer.head[1]).toBeGreaterThan(285)
    }
    stage.show('trader.waistBag',false)
    stage.focus('rock','whole')
    advance(1)
    const bag=joint(world,'waistBag')
    const stone=world.getObjectsByProperty('name','weightStone').find(part=>part.scale.x>.16)!
    const face=joint(bag.parent!,'head')
    const screen=(part:T.Object3D)=>part.getWorldPosition(new T.Vector3()).project(camera)
    for(const part of [face,bag,stone]){
      const point=screen(part)
      expect(Math.max(Math.abs(point.x),Math.abs(point.y)),part.name).toBeLessThan(1)
    }
    expect(screen(stone).y).toBeLessThan(screen(face).y)
    expect(Math.abs(screen(stone).x)).toBeLessThan(.2)
    stage.setInsets({top:0,bottom:0,left:0,right:0})
    stage.focus('trader')
    advance(1)
    expect(stage.anchor('rock').visible).toBe(false)
    const options={index:0,lines:[],say(){},react(){}}
    stage.play([{do:'sitScale',who:'trader'}],options)
    advance(1.5)
    const seat=joint(world,'seatedRobe')
    const pan=joint(world,'seatPan')
    expect(joint(bag.parent!,'raised').visible).toBe(true)
    const headBounds=new T.Box3().setFromObject(face)
    for(const name of ['grainPan','seatPan']){
      const suspension=joint(world,name)
      const cords=suspension.children.filter(child=>child instanceof T.Mesh&&child.geometry.type==='CylinderGeometry')
      expect(cords).toHaveLength(3)
      for(const child of suspension.children){
        if(child instanceof T.Mesh) expect(new T.Box3().setFromObject(child,true).intersectsBox(headBounds)).toBe(false)
      }
    }
    for(const side of ['L','R']){
      const foot=joint(seat,'foot_'+side)
      expect(new T.Box3().setFromObject(foot).min.y).toBeGreaterThanOrEqual(seat.position.y)
      expect(joint(bag.parent!,'hand_'+side).getWorldPosition(new T.Vector3()).y).toBeGreaterThan(seat.position.y+.08)
    }
    expect(pan.getWorldPosition(new T.Vector3()).y).toBeLessThan(1.42)
    expect(joint(world,'grainPan').getWorldPosition(new T.Vector3()).y).toBeGreaterThan(1.42)
    expect(Math.abs(screen(face).x)).toBeLessThan(1)
    expect(Math.abs(screen(face).y)).toBeLessThan(1)
    for(const side of ['L','R']){
      const knee=joint(seat,'knee_'+side).localToWorld(new T.Vector3(0,.95,0))
      expect(joint(bag.parent!,'hand_'+side).getWorldPosition(new T.Vector3()).distanceTo(knee)).toBeLessThan(.08)
    }
    stage.show('trader.waistBag',true)
    const scenes=c.success.scenes
    stage.play(scenes[0].steps as import('./contract').Shot[],options)
    advance(1)
    const people=stage.probe!().bodies
    for(const [i,a] of people.entries()) for(const b of people.slice(i+1)){
      expect(Math.hypot(a.feet[0]-b.feet[0],a.feet[2]-b.feet[2])).toBeGreaterThan(.85*(a.radius+b.radius))
    }
    stage.play(scenes[1].steps as import('./contract').Shot[],{
      ...options,lines:scenes[1].lines as import('./contract').EndingLine[]
    })
    advance(2.7)
    expect(bag.scale.z).toBe(1)
    advance(.2)
    expect(bag.scale.z).toBeCloseTo(.22)
    advance(1)
    expect(bag.parent!.rotation.z).toBeCloseTo(0)
    stage.play(c.success.scenes[2].steps as import('./contract').Shot[],options)
    advance(1)
    expect(joint(world,'beam').rotation.z).toBeCloseTo(0)
    expect(bag.scale.z).toBeCloseTo(.22)
    expect(bag.parent!.rotation.z).toBeCloseTo(0)
    expect(joint(world,'endingBeans').parent?.name).toBe('left')
    expect(joint(world,'endingWeight').parent?.name).toBe('right')
    stage.play(c.success.scenes[3].steps as import('./contract').Shot[],options)
    advance(1)
    expect(bag.scale.z).toBeCloseTo(.22)
    expect(bag.parent!.rotation.z).toBeCloseTo(0)
    const loaves=world.getObjectsByProperty('name','flatbread')
    expect(loaves).toHaveLength(2)
    for(const [i,side] of ['R','L'].entries()){
      const palm=joint(loaves[i].parent!.parent!,'hand_'+side)
      expect(palm.getWorldPosition(new T.Vector3()).distanceTo(loaves[i].getWorldPosition(new T.Vector3()))).toBeLessThan(.12)
    }
    expect(loaves[0].parent!.parent!.getObjectByName('board')?.visible).toBeFalsy()
    stage.dispose()
    await stage.ready
  }
})

it('B44 coat interaction and saved evidence',async()=>{
  const person=cast.find(m=>m.look.kind==='person'&&m.look.body==='slim')!
  const other=cast.find(m=>m.look.kind==='person'&&m.look.body==='round')!
  const game=structuredClone(games[0])
  game.cast=[
    {...person,id:'a',spot:'left'},{...other,id:'b',spot:'right'},
    {id:'coat',name:'外衣',spot:'center',look:{kind:'thing',model:'tugCoat',left:'a',right:'b',donkey:'animal',level:0}},
    {id:'animal',name:'驢',spot:'leftBack',look:{kind:'animal',model:'donkey',coat:'#865032'}},
    {id:'thread',name:'毛線',spot:'leftBack',look:{kind:'thing',model:'yarn',under:'animal'}},
    {id:'pin',name:'木夾',spot:'offstage',look:{kind:'thing',model:'peg',heldBy:'a'}}
  ]
  game.targets={coat:'外衣',animal:'驢',a:'甲',b:'乙',pin:'木夾'}
  game.items={pin:'木夾',thread:'毛線'}
  game.scene={
    look:{coat:[{lines:[['','袖口']],hide:['coat.pull1']}]},
    ask:{coat:[{lines:[['','拉長了']],hide:['coat.pull4']}]},
    touch:{coat:[{lines:[['','木夾']],hide:['coat.clip1','coat.pull2'],item:'pin'}],
      animal:[{lines:[['','毛線']],hide:['thread'],item:'thread'}]}
  }
  for(const [clientWidth,clientHeight] of [[390,844],[1440,900]]){
    const stage=createStage({clientWidth,clientHeight} as HTMLCanvasElement,{base:'/'})
    await stage.setCast(game.cast)
    tick(100)
    const {advance,manual}=windowMock.__scene
    manual(true)
    stage.setInsets({top:50,left:0,right:0,bottom:clientWidth===390?400:150})
    advance(1)
    let state=fresh(game)
    state.phase='play'
    const play=(verb:string,target:string)=>{
      const beat=act(game,state,verb,target)
      for(const id of [beat.hide].flat()) if(id) stage.show(id,false)
      stage.focus(target)
      advance(1)
    }
    const garment=()=>world.children.flatMap(o=>o.children).find(o=>o.userData.fabric)!
    const floor=()=>new T.Box3().setFromObject(garment(),true).min.y
    const center=new T.Vector3(0,.8,.3).project(camera)
    expect(stage.pick((1+center.x)*clientWidth/2,(1-center.y)*clientHeight/2)).toBe('coat')
    const initial=floor()
    const gripPoints=()=>world.children.flatMap(o=>o.children)
      .filter(o=>o.getObjectByName('hand_L')&&o.visible)
      .flatMap(o=>['L','R'].map(side=>joint(o,'hand_'+side).getWorldPosition(new T.Vector3())))
    const hands=gripPoints()
    expect(hands).toHaveLength(4)
    for(const hand of hands){
      const p=hand.clone().project(camera)
      expect(Math.abs(p.x)).toBeLessThan(1)
      expect(Math.abs(p.y)).toBeLessThan(1)
    }
    stage.focus('coat','cuff')
    advance(1)
    const cuff=garment().userData.fabric.cuff.clone().project(camera)
    expect(cuff.x).toBeCloseTo(0,1)
    stage.focus('coat')
    play('look','coat')
    expect(floor()).toBeLessThan(initial)
    stage.focus('a')
    void stage.act('a','talk')
    void stage.act('a','shake')
    for(let i=0;i<6;i++){
      advance(.1)
      gripPoints().forEach((hand,j)=>expect(hand.distanceTo(hands[j])).toBeLessThan(.06))
    }
    stage.talkEnd('a')
    play('ask','coat')
    expect(floor()).toBeCloseTo(0,1)
    play('touch','coat')
    play('touch','animal')
    stage.focus('pin')
    advance(1)
    expect(stage.anchor('pin').visible).toBe(true)
    state=restore(game,JSON.stringify(state),true)!
    expect(state.items).toEqual(['pin','thread'])
    await stage.setCast(game.cast)
    for(const id of state.hidden) stage.show(id,false)
    stage.focus('a')
    void stage.act('a','shake')
    advance(1)
    expect(floor()).toBeCloseTo(0,1)
    expect(garment().getObjectByName('clip1')!.visible).toBe(false)
    expect(stage.anchor('thread').visible).toBe(false)
    for(const b of stage.probe!().bodies.filter(b=>['a','b'].includes(b.id))) expect(b.visible).toBe(true)
    void stage.act('animal','chase')
    advance(1)
    expect(garment().getObjectByName('clip1')!.visible).toBe(false)
    stage.skip()
    const shots:Shot[]=[{do:'release',what:'coat'},{do:'solo',who:'a'},{do:'trail',what:'coat',who:'a'},
      {do:'chase',what:'coat'},{do:'halfCoat',who:['a','b']},{do:'laundry',who:['a','b']}]
    for(const [index,shot] of shots.entries()){
      const current=stage.play([shot],{index,lines:[],say(){},react(){}})
      advance(.65)
      expect(garment().getObjectByName('clip1')!.visible).toBe(false)
      expect(stage.anchor('thread').visible).toBe(false)
      current.skip()
      advance(.1)
      if(shot.do==='release'){
        const peg=garment().getObjectByName('clip2')!
        expect(new T.Box3().setFromObject(peg,true).min.y).toBeCloseTo(0,4)
      }
    }
    stage.dispose()
  }
})

it('enemy-donkey keeps the cover and bread removed through jokes and endings',async()=>{
  const game=games.find(c=>c.id==='enemy-donkey')!
  const state=fresh(game)
  state.phase='play'
  act(game,state,'touch','load')
  act(game,state,'touch','donkey')
  expect(state.hidden).toEqual(['load.cover','load.bread'])
  const stage=createStage({clientWidth:390,clientHeight:844} as HTMLCanvasElement,{base:'/'})
  await stage.setCast(game.cast)
  tick(100)
  const {advance,manual}=windowMock.__scene
  manual(true)
  for(const id of state.hidden) stage.show(id,false)
  stage.focus('load','bread')
  advance(0)
  advance(.5)
  const hill=world.getObjectByName('stack')!.parent!
  const visible=(name:string)=>hill.getObjectByName(name)!.visible
  expect(visible('bread')).toBe(true)
  advance(.65)
  const check=()=>{
    expect(visible('cover')).toBe(false)
    expect(visible('bread')).toBe(false)
    expect(visible('stack')).toBe(true)
  }
  check()
  state.filed=game.correct
  state.verdict={law:'down',who:'donkey',act:'liftSolo',penalty:'none'}
  decide(game,state,true)
  confirmJoke(game,state)
  expect(state.jokeAfter).toBeTruthy()
  for(const [speaker,,cue] of scenesFor(game,state)[0].lines!){
    stage.focus(game.cast.find(m=>m.name===speaker)?.id??null,cue?.frame)
    advance(1)
    check()
  }
  endJoke(game,state)
  state.verdict={law:'down',who:'both',act:'lift',penalty:'none'}
  decide(game,state)
  for(const [index,scene] of scenesFor(game,state).entries()){
    stage.play(scene.steps,{index,lines:scene.lines??[],say(){},react(){}})
    advance(.9)
    expect(visible('cover')).toBe(false)
    expect(visible('bread')).toBe(false)
  }
  stage.dispose()
})
