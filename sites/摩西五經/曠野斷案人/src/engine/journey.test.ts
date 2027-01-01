import {expect,test} from 'vitest'
import {advance,beginCase,draw,finish,loadRun,position,start,type Entry} from './journey'
import plans from '../data/journey.json'
import {cases,jump,restore,endingFor,ready,scenesFor} from './game'

const pool:Entry[]=Array.from({length:120},(_,i)=>({id:'c'+i,status:i===119?'draft':'ready',
  level:i===2?2:1,size:i===3?'short':'normal',follows:i===1?'c0':undefined}))
const report={marks:[true,true,false],testimony:'',rank:0}
const random=()=>0
test('續集優先，第二天找難案，第三天找短案，沒得選就放寬',()=>{
  const r=start('days')
  r.day=1
  expect(draw(r,pool,random)).toBe('c2')
  r.previous='c0'
  r.used=['c0']
  expect(draw(r,pool,random)).toBe('c1')
  r.used.push('c1','c2')
  r.day=2
  expect(draw(r,pool,random)).toBe('c3')
  r.used.push('c3')
  expect(draw(r,pool,random)).toBe('c4')
})
test('無盡 130 件，抽完才重洗，跳過草稿，日落和連對能還原',()=>{
  let r=start('endless')
  beginCase(r,pool,random)
  const ids=[]
  for(let n=1;n<=130;n++){
    ids.push(r.id)
    finish(r,n===7?{...report,marks:[true,false,false]}:report,pool,random)
    finish(r,report,pool,random)
    expect(r.count).toBe(n)
    if(n===7) expect(r.stopped).toBe(6)
    advance(r,pool,random)
    if(n%3===0){
      expect(r.phase).toBe('sunset')
      expect(r.minor).toBe(30)
      r=loadRun(JSON.parse(JSON.stringify(r)),'endless',pool)!
      advance(r,pool,random)
    }
    expect(position(r).waiting).toBe(12)
    expect(r.id).not.toBe(ids.at(-1))
    const copy=loadRun(JSON.parse(JSON.stringify(r)),'endless',pool)
    expect(copy).toEqual(r)
  }
  expect(new Set(ids.slice(0,119)).size).toBe(119)
  expect(ids).not.toContain('c119')
  expect(r.peak).toBe(123)
})
test('兩案走完三天，第一件固定，隔天早上接總成績',()=>{
  const entries=cases.filter(c=>!c.final).map(c=>({id:c.id,status:'ready',level:1,size:'normal'} as Entry))
  const r=start('days',true)
  const waiting=[]
  let last=''
  for(let step=0;step<20 && r.phase!=='total';step++){
    if(r.phase==='morning') waiting.push(position(r).waiting)
    if(r.phase==='case'){
      if(!r.count) expect(r.id).toBe('ox-gores-ox')
      expect(r.id).not.toBe(last)
      last=r.id
      finish(r,report,entries)
      waiting.push(position(r).waiting)
    }
    advance(r,entries)
    expect(loadRun(JSON.parse(JSON.stringify(r)),'days',entries)).toEqual(r)
  }
  expect(waiting).toEqual([12,15,19,47,63,86,156,201,254,312])
  expect(r.phase).toBe('total')
  expect(r.count).toBe(7)
})
const old=plans.cases.map(id=>({id,status:'ready',level:1,size:'normal'} as Entry))
const extra:Entry[]=[{...old[0],id:'draft',status:'draft'},{...old[0],id:'last',final:true}]
const fresh:Entry[]=Array.from({length:60},(_,i)=>({...old[0],id:'new'+i}))

test('三天只抽固定的幾案，新案只進無盡模式',()=>{
  const entries=[...old,...extra,...fresh]
  const r=start('days',true)
  for(let i=0;i<old.length;i++){
    advance(r,entries)
    if(r.phase==='sunset'){
      advance(r,entries)
      advance(r,entries)
    }
    finish(r,report,entries)
  }
  expect(r.used.slice().sort()).toEqual([...plans.cases].sort())
})

for(const size of [0,1,2,60]) test('無盡輪抽，新增 '+size+' 案',()=>{
  const expected=size?fresh.slice(0,size):old
  const entries=[...old,...extra,...fresh.slice(0,size)]
  const r=start('endless')
  beginCase(r,entries)
  for(let round=0;round<3;round++){
    const ids:string[]=[]
    for(let i=0;i<expected.length;i++){
      ids.push(r.id)
      finish(r,report,entries)
      advance(r,entries)
      if(r.phase==='sunset') advance(r,entries)
      if(size!==1) expect(r.id).not.toBe(r.previous)
    }
    expect(ids.sort()).toEqual(expected.map(c=>c.id).sort())
  }
})

test('無盡只接同一池的續集',()=>{
  const r=start('endless')
  const entries=[...old,fresh[0],{...fresh[1],follows:old[0].id},{...fresh[2],follows:fresh[0].id}]
  r.previous=old[0].id
  r.used=[r.previous]
  expect(draw(r,entries,random)).toBe(fresh[0].id)
  r.previous=fresh[0].id
  r.used.push(r.previous)
  expect(draw(r,entries,random)).toBe(fresh[2].id)
})

test('無盡舊存檔審完舊案，改抽新案並保留連對和件數',()=>{
  const entries=[...old,...extra,fresh[0]]
  const r=start('endless')
  beginCase(r,old,random)
  finish(r,report,old,random)
  advance(r,old,random)
  const current=loadRun(structuredClone(r),'endless',entries)!
  expect(current).toEqual(r)
  finish(current,report,entries)
  expect(current.next).toBe(fresh[0].id)
  finish(r,report,old,random)
  expect(r.next).toBe(old[2].id)
  const saved=loadRun(structuredClone(r),'endless',entries)!
  advance(saved,entries)
  expect(saved).toMatchObject({id:fresh[0].id,count:2,streak:2,peak:2,used:r.used,previous:r.previous})
})
test('壞檔不會進入遊戲',()=>{
  for(const raw of [null,{},[],{...start('days'),day:5},{...start('days'),reports:[null]},
    {...start('days'),phase:'case',id:'c119'}]) expect(loadRun(raw,'days',pool)).toBeNull()
})
for(const c of cases) test(c.title+'每一個試玩位置都能還原',()=>{
  const positions=['start','clues','verdict','win',
    ...Object.entries(c.next).flatMap(([key,endings])=>[endings].flat().map((_,i)=>'wrong:'+key+':'+i)),
    ...c.swaps.flatMap((swap,i)=>swap.ending?['trial:'+i]:[])]
  for(const at of positions){
    const s=jump(c,at)
    expect(restore(c,JSON.stringify(s)),at).toEqual(s)
    if(at==='clues') expect(ready(c,s)).toBe(true)
    if(s.phase==='acting') expect(scenesFor(c,s).length).toBeGreaterThan(0)
    if(s.next) expect(endingFor(c,s)).toBe([c.next[s.next]].flat()[+at.split(':')[2]])
  }
})
