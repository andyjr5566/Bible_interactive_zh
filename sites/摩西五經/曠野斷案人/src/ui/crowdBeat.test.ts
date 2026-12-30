import { expect, test } from 'vitest'
import { crowdBeat, crowdSpeakerBeat, settleDestination, shouldDelayCrowd } from './crowdBeat'

test('settles the first and second ox touches back to the selected ox',()=>{
  expect(settleDestination({phase:'play',hasOpenCase:false,target:'ox',camera:'judge',current:true})).toBe('ox')
  expect(settleDestination({phase:'play',hasOpenCase:false,target:'ox',camera:'ox',current:true})).toBeUndefined()
})

test('settles after another speaker and after skipping a line',()=>{
  expect(settleDestination({phase:'play',hasOpenCase:false,target:'ox',camera:'neighbor',current:true})).toBe('ox')
  expect(settleDestination({phase:'play',hasOpenCase:false,target:'ox',camera:'judge',current:true})).toBe('ox')
})

test('panorama and closing the case file settle to the selected object',()=>{
  expect(settleDestination({phase:'play',hasOpenCase:false,target:'ox',camera:'',current:true})).toBe('ox')
  expect(settleDestination({phase:'play',hasOpenCase:true,target:'ox',camera:'judge',current:true})).toBeUndefined()
  expect(settleDestination({phase:'play',hasOpenCase:false,target:'ox',camera:'judge',current:true})).toBe('ox')
  expect(settleDestination({phase:'play',hasOpenCase:false,target:'ox',camera:'judge',current:false})).toBeUndefined()
})

test('delayed crowd conditions',()=>{
  expect(shouldDelayCrowd('laugh',false,false,true,false)).toBe(true)
  expect(shouldDelayCrowd('cheer',false,false,false,true)).toBe(true)
  expect(shouldDelayCrowd('laugh',true,false,true,false)).toBe(false)
  expect(shouldDelayCrowd('laugh',false,true,true,false)).toBe(false)
  expect(shouldDelayCrowd('leave',false,false,true,false)).toBe(false)
  expect(shouldDelayCrowd('stepBack',false,false,false,true)).toBe(false)
})

test('crowd reaction follows the line and returns to the close-up',async()=>{
  const order:string[]=[]
  await crowdBeat({acting:false,returnCamera:'elder',isCurrent:()=>true,
    focus:id=>order.push('focus:'+id),react:()=>{order.push('crowd')},sound:()=>order.push('sound'),
    wait:async()=>{order.push('wait:1300')}})
  expect(order).toEqual(['focus:crowd','crowd','sound','wait:1300','focus:elder'])
})

test('reaction during a performance returns to panorama',async()=>{
  const order:string[]=[]
  await crowdBeat({acting:true,returnCamera:'elder',isCurrent:()=>true,
    focus:id=>order.push('focus:'+id),react:()=>{},sound:()=>{},wait:async()=>{}})
  expect(order).toEqual(['focus:crowd','focus:'])
})

test('interrupting the wait prevents later camera actions',async()=>{
  const order:string[]=[]
  let resume!:()=>void
  let current=true
  const beat=crowdBeat({acting:false,returnCamera:'elder',isCurrent:()=>current,
    focus:id=>order.push('focus:'+id),react:()=>order.push('crowd'),sound:()=>order.push('sound'),
    wait:()=>new Promise<void>(resolve=>{resume=resolve})})
  await Promise.resolve()
  current=false
  resume()
  await beat
  expect(order).toEqual(['focus:crowd','crowd','sound'])
})

test('a crowd speaker returns to the camera that was active before the line',async()=>{
  const order:string[]=[]
  await crowdSpeakerBeat({returnCamera:'elder',isCurrent:()=>true,
    focus:id=>order.push('focus:'+id),wait:async()=>{order.push('wait:1300')}})
  expect(order).toEqual(['wait:1300','focus:elder'])
})

test('interrupting a crowd speaker wait prevents its camera return',async()=>{
  const order:string[]=[]
  let resume!:()=>void
  let current=true
  const beat=crowdSpeakerBeat({returnCamera:'elder',isCurrent:()=>current,
    focus:id=>order.push('focus:'+id),wait:()=>new Promise<void>(resolve=>{resume=resolve})})
  await Promise.resolve()
  current=false
  resume()
  await beat
  expect(order).toEqual([])
})
