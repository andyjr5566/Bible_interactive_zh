import {it,expect,vi} from 'vitest'
import { readFileSync } from 'node:fs'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import * as T from 'three'
import { createStage } from './index'
import { waitingSize } from './waiting'
import type { CastMember,Probe } from './contract'
import home from '../data/journey.json'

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
