import { expect, test, vi } from 'vitest'
import { levels } from './music'

const normal = {enabled:true, started:true, speaking:false, folder:false, hush:false,
  acting:false, result:false, sting:null}
const silent = {beat:0,tune:0,sting:0}
test('開場、對話、案卷、停頓與宣判的音量',()=>{
  expect(levels({...normal,started:false})).toEqual(silent)
  expect(levels(normal)).toEqual({beat:.20,tune:.14,sting:0})
  expect(levels({...normal,speaking:true})).toEqual({beat:.20*.45,tune:.14*.45,sting:0})
  expect(levels({...normal,folder:true})).toEqual({beat:.20,tune:0,sting:0})
  expect(levels({...normal,folder:true,speaking:true})).toEqual({beat:.20*.45,tune:0,sting:0})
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
  expect(levels(result)).toEqual({beat:.20*.7,tune:.14*.7,sting:0})
  expect(levels({...result,result:false})).toEqual(levels(normal))
  expect(levels({...normal,enabled:false})).toEqual(silent)
  expect(levels({...normal,paused:true})).toEqual(silent)
  expect(levels({...result,paused:true,sting:'win'})).toEqual(silent)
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
  vi.stubGlobal('fetch',async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(0)}))
  try {
    const {updateMusic,music} = await import('./music')
    const {sting,enabled,...play} = normal
    updateMusic(play)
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
    expect(music()).toEqual({playing:true,beat:.20*.7,tune:.14*.7,sting:null})
    expect(sources).toHaveLength(3)
    updateMusic(play)
    expect(music().beat).toBe(.20)
  } finally {
    vi.doUnmock('./sound')
    vi.unstubAllGlobals()
  }
})
