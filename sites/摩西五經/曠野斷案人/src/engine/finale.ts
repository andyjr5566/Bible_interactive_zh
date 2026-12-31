import plans from '../data/journey.json'
import type { PersonLook } from '../scene/contract'
import { beginCase, type Entry, type Run } from './journey'

export type Leader = {id:string, name:string, look:PersonLook, ok:boolean, quote:string, reply:string}
export type Finale = {
  beat:number, part:number, arrived:boolean, waiting:boolean, tried:number[], index:number,
  chosen:string[], refused:string[], reply:boolean
}
export const beats=plans.finale
export function candidates(run:Run,entries:Entry[]) {
  const people=new Map<string,Leader>()
  for (const id of run.heard??run.used) {
    const entry=entries.find(e=>e.id===id && e.status==='ready')
    for (const person of entry?.leader??[]) {
      if (person.id==='aaron'||person.id==='judge'||people.has(person.name)) continue
      people.set(person.name,{...person,id:id+'-'+person.id})
    }
  }
  // 案子多了也只排八位：合適和不合適的各四位（不夠就用另一種補），先從每一案各拿一位。
  const all=[...people.values()]
  const turn=new Map<Leader,number>(), count:Record<string,number>={}
  for (const p of all) {
    const key=p.id.slice(0,p.id.lastIndexOf('-'))+p.ok
    turn.set(p,count[key]=(count[key]??0)+1)
  }
  const order=[...all].sort((a,b)=>turn.get(a)!-turn.get(b)!)
  const four=[true,false].flatMap(ok=>order.filter(p=>p.ok===ok).slice(0,4))
  const kept=[...four,...order.filter(p=>!four.includes(p))].slice(0,8)
  return all.filter(p=>kept.includes(p))
}
export const needed=(people:Leader[])=>Math.min(4,people.filter(p=>p.ok).length)
export const last=(entries:Entry[])=>entries.find(e=>e.final && e.status==='ready')

export function enterFinale(run:Run,entries:Entry[],beat:number) {
  run.phase='finale'
  const people=candidates(run,entries)
  const chosen=beat>6?(run.finale?.chosen??people.filter(p=>p.ok).slice(0,4).map(p=>p.id)):[]
  run.state=null
  run.finale={beat,part:0,arrived:false,waiting:beat===6,tried:[],index:0,chosen,refused:[],reply:false}
  if (beat===6&&!needed(people)) enterFinale(run,entries,7)
}
export function validFinale(run:Run,entries:Entry[]) {
  const f=run.finale!
  const people=candidates(run,entries)
  const valid=(ids:string[],ok:boolean)=>Array.isArray(ids)&&new Set(ids).size===ids.length&&
    ids.every(id=>people.some(p=>p.id===id&&p.ok===ok))
  return !!f && Number.isInteger(f.beat)&&f.beat>=1&&f.beat<=11 &&
    Number.isInteger(f.part)&&f.part>=0&&f.part<(beats[f.beat-1].speech?.length??1) &&
    Number.isInteger(f.index)&&f.index>=0&&f.index<Math.max(1,people.length) &&
    typeof f.arrived==='boolean'&&typeof f.waiting==='boolean'&&typeof f.reply==='boolean'&&
    Array.isArray(f.tried)&&f.tried.every(n=>n===1||n===2) &&
    valid(f.chosen,true)&&f.chosen.length<=needed(people)&&valid(f.refused,false)&&
    (f.beat!==6||needed(people)>0)&&(!run.lastCase||f.beat===10) &&
    (!f.waiting||[2,5,6,9,10].includes(f.beat)) &&
    (!f.reply||f.beat===6&&!f.waiting) &&
    (f.beat!==6||f.waiting||f.reply) && (f.beat<7||f.chosen.length===needed(people))
}

// 每次換拍先存檔。玩家停下來的地方與正在演出的地方分開記。
export function move(run:Run,entries:Entry[],action='done',id='') {
  const f=run.finale!
  const people=candidates(run,entries)
  const target=needed(people)
  const go=(beat:number)=>{
    f.beat=beat
    f.part=0
    f.arrived=false
    f.waiting=beat===6
    f.reply=false
    if (beat===6&&!target) go(7)
  }
  const end=()=>{
    if (f.beat===11) run.phase='total'
    else if (f.beat===3) {go(2);f.waiting=true}
    else if (f.beat===6) {f.reply=false;f.waiting=true}
    else if ([2,5,9].includes(f.beat)||f.beat===10&&last(entries)) f.waiting=true
    else go(f.beat+1)
  }
  if (action==='arrive' && f.beat===2 && !f.waiting) {
    f.arrived=true
    return
  }
  if (action==='skip') {
    if (f.waiting) return
    if (f.beat===10&&!last(entries)) {go(11);return}
    while (!f.waiting && run.phase==='finale') end()
    return
  }
  if (!f.waiting) {
    if (action!=='done') return
    if (f.part+1<(beats[f.beat-1].speech?.length??1)) f.part++
    else end()
    return
  }
  if (f.beat===2 && action==='answer') {
    if (id==='0') go(4)
    else if (['1','2'].includes(id)&&!f.tried.includes(+id)) {
      f.tried.push(+id)
      go(3)
    }
  } else if (f.beat===5 && action==='pick') go(6)
  else if (f.beat===6) {
    const person=people[f.index]
    if (action==='nextLeader') f.index=(f.index+1)%people.length
    if (action==='removeLeader') f.chosen=f.chosen.filter(key=>key!==id)
    if (action==='chooseLeader' && f.chosen.length<target && !f.chosen.includes(person.id)&&!f.refused.includes(person.id)) {
      if (person.ok) f.chosen.push(person.id)
      else f.refused.push(person.id)
      f.reply=true
      f.waiting=false
    }
    if (action==='sendLeaders' && f.chosen.length===target) go(7)
  } else if (f.beat===9 && action==='drink') go(10)
  else if (f.beat===10 && action==='listen' && last(entries)) {
    run.lastCase=true
    run.next=last(entries)!.id
    beginCase(run,entries)
  }
}
