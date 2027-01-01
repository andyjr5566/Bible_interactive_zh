import plans from '../data/journey.json'
import type { State } from './game'
import { enterFinale,validFinale,type Finale,type Leader } from './finale'

export type Mode = 'days'|'endless'
export type Entry = {
  id:string, status:'ready'|'draft', level:1|2, size:'normal'|'short', follows?:string, final?:boolean, leader?:Leader[]
}
export type Report = {marks:boolean[], testimony:string, rank:number}
export type Run = {
  mode:Mode, phase:'morning'|'case'|'sunset'|'finale'|'total',
  day:number, count:number, used:string[], id:string, previous:string, first:boolean,
  next:string, reports:Report[], state:State|null, version:string, lines:number,
  heard?:string[], finale?:Finale, lastCase?:boolean,
  minor:number, streak:number, peak:number, stopped:number, counted:boolean, changed?:boolean
}
export const days = plans.days
export function start(mode:Mode,first=false):Run {
  return {mode,phase:mode==='days'?'morning':'case',day:0,count:0,used:[],id:'',previous:'',
    first,heard:[],next:'',reports:[],state:null,version:'',lines:0,minor:0,streak:0,peak:0,stopped:0,counted:false}
}
export function length(run:Run) {
  return run.mode==='days'?days[run.day].waiting.length-1:3
}
export function today(run:Run) {
  return run.reports.slice(run.mode==='days'?days.slice(0,run.day).reduce((sum,d)=>sum+d.waiting.length-1,0):0)
}
function casePool(mode:Mode,entries:Entry[]) {
  const all = entries.filter(c=>c.status==='ready' && !c.final)
  const own = all.filter(c=>plans.cases.includes(c.id)===(mode==='days'))
  if (mode==='days') return own.length===plans.cases.length?own:all
  // 沒有新案時先用舊案，第一件新案改成 ready 後只抽新案。
  return own.length?own:all
}
export function draw(run:Run,entries:Entry[],random=Math.random) {
  const ready = casePool(run.mode,entries)
  if (run.mode==='days' && run.first && !run.count) return plans.first
  let pool = ready.filter(c=>!run.used.includes(c.id))
  if (!pool.length) pool = ready.filter(c=>c.id!==run.previous || ready.length===1)
  const sequel = ready.some(c=>c.id===run.previous)?pool.filter(c=>c.follows===run.previous && !run.used.includes(c.id)):[]
  const prefer = run.mode==='days'?days[run.day].prefer:''
  const preferred = pool.filter(c=>prefer==='short'?c.size==='short':prefer==='level'+c.level)
  if (sequel.length) pool=sequel
  else if (preferred.length) pool=preferred
  return pool[Math.floor(random()*pool.length)].id
}
export function beginCase(run:Run,entries:Entry[],random=Math.random) {
  if (run.mode==='endless' && run.next && !casePool(run.mode,entries).some(c=>c.id===run.next)) run.next=''
  run.id=run.next || draw(run,entries,random)
  run.phase='case'
  run.next=''
  run.state=null
  run.version=''
  delete run.changed
  run.counted=false
  run.stopped=0
  run.lines=0
}
export function finish(run:Run,report:Report,entries:Entry[],random=Math.random) {
  if (run.counted) return
  run.counted=true
  if (run.lastCase) return
  if (run.mode==='days') run.heard=[...new Set([...(run.heard??run.used),run.id])]
  run.count++
  run.reports.push(report)
  run.previous=run.id
  if (run.used.includes(run.id)) run.used=[]
  run.used.push(run.id)
  run.stopped=report.marks[1]?0:run.streak
  run.streak=report.marks[1]?run.streak+1:0
  run.peak=Math.max(run.peak,run.streak)
  if (today(run).length===length(run)) {
    if (run.mode==='endless') run.minor=30+Math.floor(random()*31)
  } else run.next=draw(run,entries,random)
}
export function advance(run:Run,entries:Entry[],random=Math.random) {
  run.lines=0
  if (run.lastCase) {
    run.lastCase=false
    run.state=null
    enterFinale(run,entries,11)
  } else if (run.phase==='finale') run.phase='total'
  else if (run.phase==='sunset') {
    if (run.mode==='endless') {
      run.day++
      run.reports=[]
      beginCase(run,entries,random)
    } else if (run.day===2) enterFinale(run,entries,1)
    else {
      run.day++
      run.phase='morning'
    }
  } else if (run.counted && today(run).length===length(run)) run.phase='sunset'
  else beginCase(run,entries,random)
}
export function position(run:Run) {
  const n=today(run).length
  const day=run.mode==='days'?days[run.day]:undefined
  const index=n
  const beat=run.finale?.beat??1
  const ending=run.phase==='finale'||run.phase==='total'||run.lastCase
  const light=run.phase==='total'||beat===11?'sunset':beat>=8?'noon':'dawn'
  return {waiting:ending?(beat<8?327:0):day?.waiting[index]??12,light:ending?light:day?.lights[index]??'dawn',
    piece:run.count+(run.counted?0:1),within:n+(run.counted?0:1)}
}
export function loadRun(raw:unknown,mode:Mode,entries:Entry[]) {
  const r=raw as Run
  const valid=(id:string)=>typeof id==='string' && (!id || entries.some(e=>e.id===id && e.status==='ready'))
  const integer=(n:number)=>Number.isSafeInteger(n)&&n>=0
  if (!r || r.mode!==mode || !['morning','case','sunset','finale','total'].includes(r.phase) ||
      ![r.day,r.count,r.lines,r.peak,r.streak,r.stopped,r.minor].every(integer) ||
      typeof r.first!=='boolean' || typeof r.counted!=='boolean' || typeof r.version!=='string' ||
      ![r.id,r.next,r.previous].every(valid) || !Array.isArray(r.used) || !r.used.every(valid) ||
      !Array.isArray(r.reports) || !r.reports.every(x=>x && typeof x.testimony==='string' && !/[<>]/.test(x.testimony) && integer(x.rank) &&
        Array.isArray(x.marks) && x.marks.length===3 && x.marks.every(m=>typeof m==='boolean'))) return null
  if (mode==='days' && (r.day>2 || r.count!==r.reports.length || r.count>7)) return null
  if (r.lastCase!==undefined && typeof r.lastCase!=='boolean' ||
      r.changed!==undefined && typeof r.changed!=='boolean' ||
      r.state!==null && (!r.state || typeof r.state!=='object' || Array.isArray(r.state)) ||
      r.phase==='case' && r.counted && !r.lastCase && !r.reports.length ||
      r.phase==='case' && !r.lastCase && entries.some(e=>e.id===r.id && e.final)) return null
  if (mode==='endless' && (r.count!==r.day*3+r.reports.length || !['case','sunset'].includes(r.phase))) return null
  const n=today(r).length
  if (mode==='days' && r.count<days.slice(0,r.day).reduce((sum,d)=>sum+d.waiting.length-1,0)) return null
  if (n>length(r) || (r.phase==='morning' && n) || (r.phase==='case' && (!r.id || (!r.counted && n===length(r) && !r.lastCase))) ||
      (['sunset','finale','total'].includes(r.phase) && n!==length(r)) ||
      (['finale','total'].includes(r.phase) && r.day!==2)) return null
  if (r.heard!==undefined && (!Array.isArray(r.heard)||!r.heard.every(valid))) return null
  if (r.lastCase && (mode!=='days'||r.phase!=='case'||r.count!==7||!entries.some(e=>e.id===r.id&&e.final))) return null
  if (r.mode==='days' && !r.heard) r.heard=[...new Set([...r.used,r.previous,r.counted?r.id:''].filter(Boolean))]
  if (r.phase==='total' && !r.finale) {
    enterFinale(r,entries,11)
    r.phase='total'
  }
  if (r.phase==='finale'||r.lastCase||r.phase==='total') {
    if (!r.finale) enterFinale(r,entries,1)
    if (!validFinale(r,entries)) return null
  }
  return r
}
export function preview(day:number,evening:boolean,entries:Entry[],mode:Mode='days') {
  const run=start(mode,mode==='days')
  while (run.day<day || (evening && run.phase!=='sunset')) {
    if (run.phase==='case' && !run.counted) finish(run,{marks:[true,true,true],testimony:'',rank:0},entries)
    advance(run,entries)
  }
  return run
}
