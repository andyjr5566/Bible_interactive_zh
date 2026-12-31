import {expect,test,vi} from 'vitest'
import {readFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import catalog from '../data/catalog.json'
import {confirmJoke,decide,jump,restore as restoreCase,returnToReport,cases} from './game'
import {start as startRun,beginCase,advance,finish,loadRun,position,preview,type Entry,type Run} from './journey'
import {beats,candidates,enterFinale,move,needed} from './finale'

const ready=catalog.filter(c=>c.status==='ready') as Entry[]
const sample=ready.find(c=>c.leader)!.leader![0]
const entries:Entry[]=['ox-gores-ox','second'].map((id,index)=>({
  id,status:'ready',level:1,size:'normal',
  leader:[0,1,2].map(i=>({...sample,id:'p'+i,name:id+i,ok:index===0&&i>0}))
}))
const report={marks:[true,true,true],rank:0,testimony:''}
const restore=(run:Run,list=entries)=>{
  const saved=JSON.parse(JSON.stringify(run))
  expect(loadRun(saved,'days',list)).toEqual(run)
  return saved as Run
}
const start=(beat:number,list=entries)=>{
  const r=preview(2,true,list)
  enterFinale(r,list,beat)
  return restore(r,list)
}
test('從知識庫逐節核對，對話從說話處起算，沒有刪字',async()=>{
  const path=existsSync('../../../tools/vault.mjs')?'../../../tools/vault.mjs':'../../../../../tools/vault.mjs'
  const {IN_VAULT,VAULT_ROOT}=await import(/* @vite-ignore */path)
  if (!IN_VAULT) return
  for (const beat of beats) {
    if (!beat.verse) continue
    const lines=readFileSync(join(VAULT_ROOT,'raw_scripture','出埃及記','第'+(beat.chapter??18)+'章.txt'),'utf8').split(/\r?\n/)
    expect(beat.text).toEqual([beat.verse].flat().map(n=>lines[n-1]))
    beat.speech!.forEach((text,i)=>{
      const actual=beat.text![i].split('：').at(-1)!
      if (beat.beat===5) expect(actual.startsWith(text+'，')).toBe(true)
      else expect(text).toBe(actual)
    })
  }
  expect(beats[3].speech![0].endsWith(beats[1].choices![0])).toBe(true)
})
test('每拍、每句與每個等待位置都能讀回，日落才結算',()=>{
  for (let beat=1;beat<=11;beat++) {
    const run=start(beat)
    expect(position(run).light).toBe(beat===11?'sunset':beat>=8?'noon':'dawn')
    if (beat===2) move(run,entries,'arrive')
    if (beat===6) move(run,entries,'chooseLeader')
    for (let i=0;i<(beats[beat-1].speech?.length??1);i++) {
      restore(run)
      move(run,entries)
    }
    restore(run)
    if (beat===11) expect(run.phase).toBe('total')
  }
})
test('兩個錯答都可略過並重選，選對後略過到挑人，喝水後直接看日落',()=>{
  const r=start(1)
  const step=(action='skip',id='')=>{
    move(r,entries,action,id)
    restore(r)
  }
  step()
  expect(r.finale).toMatchObject({beat:2,waiting:true})
  for (const id of ['2','1']) {
    step('answer',id)
    expect(r.finale!.beat).toBe(3)
    step()
    expect(r.finale).toMatchObject({beat:2,waiting:true})
  }
  expect(r.finale!.tried).toEqual([2,1])
  step('answer','0')
  step()
  expect(r.finale).toMatchObject({beat:5,waiting:true})
  step('pick')
  expect(r.finale!.beat).toBe(6)
  const people=candidates(r,entries)
  expect(people).toHaveLength(6)
  expect(needed(people)).toBe(2)
  for (const p of people) {
    if (r.finale!.chosen.length===needed(people)) break
    step('chooseLeader')
    step()
    expect(r.finale!.chosen.includes(p.id)).toBe(p.ok)
    step('nextLeader')
  }
  step('sendLeaders')
  step()
  expect(r.finale).toMatchObject({beat:9,waiting:true})
  step('drink')
  step()
  expect(r.finale!.beat).toBe(11)
  step()
  expect(r.phase).toBe('total')
})
test.each([1,2,4,8])('%i 位候選人，所有選取次序、取消、重選與拒絕',size=>{
  const sample=entries[0].leader![0]
  const list:Entry[]=[{...entries[0],leader:Array.from({length:size},(_,i)=>({
    ...sample,id:'person'+i,name:'人'+i,ok:true
  }))}]
  const r=start(6,list)
  const people=candidates(r,list)
  const target=Math.min(4,size)
  function search(run:Run) {
    const f=run.finale!
    if (f.chosen.length===target) {
      move(run,list,'sendLeaders')
      expect(f.beat).toBe(7)
      return
    }
    for (let index=0;index<size;index++) {
      const id=people[index].id
      if (f.chosen.includes(id)) continue
      const next=structuredClone(run)
      while (next.finale!.index!==index) move(next,list,'nextLeader')
      move(next,list,'chooseLeader')
      move(next,list)
      expect(next.finale!.chosen).toContain(id)
      move(next,list,'removeLeader',id)
      expect(next.finale!.chosen).toEqual(f.chosen)
      move(next,list,'chooseLeader')
      move(next,list,'skip')
      search(next)
    }
  }
  search(r)
  list[0].leader![0].ok=false
  const refused=start(6,list)
  if (size===1) expect(refused.finale!.beat).toBe(7)
  else {
    move(refused,list,'chooseLeader')
    move(refused,list)
    expect(refused.finale!.refused).toHaveLength(1)
    expect(refused.finale!.chosen).toEqual([])
    expect(refused.reports).toEqual(r.reports)
  }
})
test('草稿不參與，最後一案判完回第十一拍，重複結算不增加三天成績',()=>{
  const extra:Entry={...entries[0],id:'last',final:true}
  const list=[...entries,extra,{...extra,id:'draft',status:'draft' as const,leader:undefined}]
  const r=start(10,list)
  move(r,list,'skip')
  expect(r.finale!.waiting).toBe(true)
  move(r,list,'listen')
  expect(r.id).toBe('last')
  expect(r.phase).toBe('case')
  restore(r,list)
  finish(r,report,list)
  finish(r,report,list)
  restore(r,list)
  advance(r,list)
  expect(r.finale!.beat).toBe(11)
  expect(r.count).toBe(7)
  expect(r.reports).toHaveLength(7)
  restore(r,list)
})
test('舊存檔可接到第一拍，已結算的存檔仍能顯示日落',()=>{
  const r=start(1)
  delete r.finale
  delete r.heard
  const restored=loadRun(structuredClone(r),'days',entries)!
  expect(restored.finale?.beat).toBe(1)
  r.phase='total'
  const total=loadRun(r,'days',entries)!
  expect(total.phase).toBe('total')
  expect(total.finale?.beat).toBe(11)
  expect(position(total).light).toBe('sunset')
})
test('案子很多時，候選人最多八位，合適的四位，盡量來自不同的案子',()=>{
  const sample=catalog.find(c=>c.leader)!.leader![0]
  const many=Array.from({length:7},(_,i)=>({id:'case-'+i,status:'ready',level:1,size:'normal',
    leader:['a','b','c','d'].map((id,k)=>({...sample,id,name:'人'+i+id,ok:k<2}))})) as unknown as Entry[]
  const r=start(1)
  r.heard=many.map(e=>e.id)
  const people=candidates(r,many)
  expect(people).toHaveLength(8)
  expect(needed(people)).toBe(4)
  for (const ok of [true,false]) expect(new Set(people.filter(p=>p.ok===ok).map(p=>p.id.slice(0,6))).size).toBe(4)
})

test.each(['直接判對','重整後回主畫面再接著審','判錯重審'])('真目錄三天走到日落和總成績，%s',async mode=>{
  vi.stubGlobal('location',{hostname:'localhost'})
  const {home,summary}=await import('../ui/lobby').finally(()=>vi.unstubAllGlobals())
  let run=startRun('days',true)
  const resume=()=>{
    run=restore(JSON.parse(JSON.stringify(run)),ready)
    if(run.state){
      const restored=restoreCase(cases.find(c=>c.id===run.id)!,JSON.stringify(run.state))
      expect(restored).toEqual(run.state)
      run.state=restored
    }
  }
  const step=(action:string,id='')=>{
    move(run,ready,action,id)
    resume()
  }
  for(let day=0;day<3;day++){
    beginCase(run,ready,()=>0)
    while(run.phase==='case'){
      expect(run.id).not.toBe('ox-kills-man')
      finish(run,report,ready,()=>0)
      advance(run,ready)
      resume()
    }
    expect(run.phase).toBe('sunset')
    advance(run,ready)
    resume()
  }
  expect(run.phase).toBe('finale')
  const scores=structuredClone(run.reports)
  expect(scores).toHaveLength(7)
  step('skip')
  step('answer','0')
  step('skip')
  step('pick')
  const people=candidates(run,ready)
  for(let i=0;i<people.length&&run.finale!.chosen.length<needed(people);i++){
    step('chooseLeader')
    step('skip')
    step('nextLeader')
  }
  step('sendLeaders')
  step('skip')
  step('drink')
  step('skip')
  expect(run.finale).toMatchObject({beat:10,waiting:true})
  step('listen')
  expect(run).toMatchObject({lastCase:true,id:'ox-kills-man',phase:'case',counted:false})
  const c=cases.find(c=>c.id===run.id)!
  expect(c.title).toBe('牛頂死了人')
  run.state=jump(c,'verdict')
  const verdict=Object.fromEntries(c.slots.map(([key],i)=>[key,c.solutions[0][i]]))
  if(mode==='判錯重審'){
    run.state.verdict={...verdict,ox:'free'}
    decide(c,run.state,true)
    confirmJoke(c,run.state)
    expect(run.state.verdictSaid).toBeTruthy()
    expect(run.state.phase).toBe('play')
    resume()
  }
  run.state!.verdict=verdict
  decide(c,run.state!,true)
  expect(run.state!.jokePending).toBe('confirm')
  if(mode==='重整後回主畫面再接著審'){
    resume()
    const saved=JSON.stringify(run)
    const fromHome=loadRun(JSON.parse(saved),'days',ready)!
    expect(home(fromHome,null,false,true,false)).toContain('接著審・最後一案')
    run=fromHome
    resume()
    expect(run.state!.jokePending).toBe('confirm')
  }
  confirmJoke(c,run.state!)
  expect(run.state!.phase).toBe('acting')
  resume()
  returnToReport(run.state!)
  finish(run,report,ready)
  resume()
  finish(run,report,ready)
  advance(run,ready)
  resume()
  expect(run.finale!.beat).toBe(11)
  expect(position(run).light).toBe('sunset')
  step('skip')
  expect(run.phase).toBe('total')
  expect(run.reports).toEqual(scores)
  expect(run.count).toBe(7)
  expect(summary(run)).toContain('三天審完了')
  expect(summary(run)).toContain('7 件拿到 7 枚')
})
