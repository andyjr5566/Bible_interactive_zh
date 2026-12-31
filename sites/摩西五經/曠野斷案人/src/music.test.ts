import { expect, test, vi } from 'vitest'
import { levels } from './music'

const normal = {enabled:true, started:true, speaking:false, folder:false, hush:false,
  acting:false, result:false, sting:null}
const silent = {solemn:0,beat:0,tune:0,sting:0}
test('開場、對話、案卷、停頓與宣判的音量',()=>{
  expect(levels({...normal,started:false})).toEqual(silent)
  expect(levels(normal)).toEqual({solemn:0,beat:.20,tune:.14,sting:0})
  expect(levels({...normal,speaking:true})).toEqual({solemn:0,beat:.20*.45,tune:.14*.45,sting:0})
  expect(levels({...normal,folder:true})).toEqual({solemn:0,beat:.20,tune:0,sting:0})
  expect(levels({...normal,folder:true,speaking:true})).toEqual({solemn:0,beat:.20*.45,tune:0,sting:0})
  expect(levels({...normal,speaking:true,hush:true})).toEqual(silent)
  expect(levels({...normal,acting:true,speaking:true})).toEqual(silent)
  expect(levels({...normal,acting:true})).toEqual(silent)
})
test('結果、重審、關聲音',()=>{
  const result = {...normal,result:true}
  for (const sting of ['win','lose'] as const) {
    expect(levels({...result,sting})).toEqual({...silent,sting:.22})
    expect(levels({...result,sting,enabled:false})).toEqual(silent)
  }
  expect(levels(result)).toEqual({solemn:0,beat:.20*.7,tune:.14*.7,sting:0})
  expect(levels({...result,result:false})).toEqual(levels(normal))
  expect(levels({...normal,enabled:false})).toEqual(silent)
  expect(levels({...normal,paused:true})).toEqual(silent)
  expect(levels({...result,paused:true,sting:'win'})).toEqual(silent)
})

test('主畫面與莊重案的音量',()=>{
  expect(levels({...normal,result:true})).toEqual({beat:.20*.7,tune:.14*.7,sting:0,solemn:0})
  const solemn={...normal,solemn:true}
  expect(levels(solemn)).toEqual({...silent,solemn:.12})
  expect(levels({...solemn,speaking:true,folder:true,hush:true}).solemn).toBe(.12*.45)
  expect(levels({...solemn,acting:true}).solemn).toBe(.12*.5)
  expect(levels({...solemn,acting:true,speaking:true}).solemn).toBe(.12*.45*.5)
  expect(levels({...solemn,result:true,sting:'win'})).toEqual({...silent,solemn:.12})
  expect(levels({...solemn,enabled:false})).toEqual(silent)
  expect(levels({...solemn,paused:true})).toEqual(silent)
})

test.each(['click','touchend','keydown'])('第一次 %s 就建立並喚醒聲音，關聲音時等到開啟',async event=>{
  vi.resetModules()
  const target=new EventTarget()
  const resume=vi.fn()
  const suspend=vi.fn()
  const create=vi.fn()
  class Audio {
    currentTime=0
    state='suspended'
    createGain=()=>({gain:{setTargetAtTime:vi.fn()},connect:vi.fn()})
    resume=resume
    suspend=suspend
    constructor(){create()}
  }
  vi.stubGlobal('window',{AudioContext:Audio})
  vi.stubGlobal('document',target)
  vi.stubGlobal('fetch',async()=>{throw Error('offline')})
  vi.stubGlobal('localStorage',{getItem:()=>'off'})
  try {
    const {listenForSound,updateMusic}=await import('./music')
    const {toggleSound}=await import('./sound')
    listenForSound(target)
    const {enabled,sting,...home}=normal
    updateMusic({...home,result:true})
    target.dispatchEvent(new Event(event))
    expect(create).not.toHaveBeenCalled()
    toggleSound(false,true)
    updateMusic({...home,result:true})
    target.dispatchEvent(new Event(event))
    expect(create).toHaveBeenCalledOnce()
    expect(resume).toHaveBeenCalledOnce()
    Object.assign(target,{hidden:true})
    target.dispatchEvent(new Event('visibilitychange'))
    expect(suspend).toHaveBeenCalledOnce()
    Object.assign(target,{hidden:false})
    target.dispatchEvent(new Event('visibilitychange'))
    expect(resume).toHaveBeenCalledTimes(2)
  } finally {
    vi.unstubAllGlobals()
  }
})

test('兩軌同步、停頓和恢復的時間、結果重畫只響一次',async()=>{
  const sources: {loop:boolean, loopStart:number,loopEnd:number,start:ReturnType<typeof vi.fn>,onended?:()=>void}[] = []
  const targets = vi.fn()
  const audio = {
    currentTime:5, state:'running', destination:{},
    createGain:()=>({gain:{value:0,setTargetAtTime:targets,cancelScheduledValues:vi.fn()},connect:vi.fn()}),
    createBufferSource:()=>{
      const source = {loop:false,loopStart:0,loopEnd:0,start:vi.fn(),connect:(gain:unknown)=>gain}
      sources.push(source)
      return source
    },
    decodeAudioData:async()=>({})
  }
  vi.resetModules()
  vi.doMock('./sound',()=>({context:audio,soundOn:()=>true}))
  const fetchAudio=vi.fn(async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(0)}))
  fetchAudio.mockRejectedValueOnce(Error('offline'))
  vi.stubGlobal('fetch',fetchAudio)
  try {
    const {updateMusic,music,refreshMusic} = await import('./music')
    const {sting,enabled,...play} = normal
    updateMusic(play)
    await new Promise(resolve=>setTimeout(resolve,0))
    expect(fetchAudio).toHaveBeenCalledTimes(2)
    expect(music().playing).toBe(false)
    refreshMusic()
    await vi.waitFor(()=>expect(sources).toHaveLength(2))
    for (const source of sources) {
      expect(source.loop).toBe(true)
      expect(source.loopStart).toBe(.2)
      expect(source.loopEnd).toBe(.2+160*60/104)
      expect(source.start).toHaveBeenCalledWith(5.02,.3)
    }
    expect(targets).toHaveBeenLastCalledWith(.14,5,1.5/6)
    updateMusic({...play,speaking:true})
    expect(targets).toHaveBeenLastCalledWith(.14*.45,5,.15/6)
    updateMusic({...play,speaking:true,hush:true})
    expect(targets).toHaveBeenLastCalledWith(0,5,.03/6)
    updateMusic({...play,speaking:true})
    expect(targets).toHaveBeenLastCalledWith(.14*.45,5,.3/6)
    updateMusic(play)
    expect(targets).toHaveBeenLastCalledWith(.14,5,.8/6)
    updateMusic({...play,folder:true})
    expect(targets).toHaveBeenLastCalledWith(0,5,.6/6)
    audio.state='suspended'
    expect(music().playing).toBe(false)
    audio.state='running'
    updateMusic({...play,acting:true})
    const result = {...play,result:true}
    updateMusic(result,'win')
    updateMusic(result)
    await vi.waitFor(()=>expect(sources).toHaveLength(3))
    expect(music().sting).toBe('win')
    sources[2].onended!()
    updateMusic(result)
    expect(music()).toEqual({playing:true,solemn:0,beat:.20*.7,tune:.14*.7,sting:null})
    expect(sources).toHaveLength(3)
    updateMusic(play)
    expect(music().beat).toBe(.20)
    expect(fetchAudio).not.toHaveBeenCalledWith(expect.stringContaining('solemn'))
    const solemn={...play,solemn:true}
    fetchAudio.mockRejectedValueOnce(Error('offline'))
    updateMusic(solemn)
    expect(targets).toHaveBeenLastCalledWith(0,5,1.5/6)
    await new Promise(resolve=>setTimeout(resolve,0))
    expect(fetchAudio).toHaveBeenCalledTimes(6)
    updateMusic(solemn)
    await vi.waitFor(()=>expect(sources).toHaveLength(4))
    expect(sources[3].loopEnd).toBe(.2+64)
    expect(sources[3].loopStart).toBe(.2)
    expect(sources[3].start).toHaveBeenCalledWith(5.02,.3)
    updateMusic({...solemn,result:true},'win')
    expect(music()).toEqual({playing:true,solemn:.12,beat:0,tune:0,sting:null})
    updateMusic({...play,result:true})
    expect(targets).toHaveBeenLastCalledWith(0,5,1.5/6)
    expect(music().beat).toBe(.20*.7)
    expect(fetchAudio).toHaveBeenCalledTimes(7)
  } finally {
    vi.doUnmock('./sound')
    vi.unstubAllGlobals()
  }
})
