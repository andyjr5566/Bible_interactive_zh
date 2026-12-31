import { fresh, restore, score, type Case, type State } from './game'
import { finish, type Entry, type Run } from './journey'

export const prefix='wilderness-judge:'
export const changedMessage='這一案改過了，要從頭審。'

export function menuNote(testing:boolean,failed:boolean) {
  if (testing) return '這是試玩，不會存。'
  return failed?'這個瀏覽器不讓網頁存檔，關掉就會不見。':'進度會自動存在這台裝置。'
}

export function caseRoute(action:string,id:string) {
  const [caseId,position='start']=id.split('/')
  const testing=action==='jump' && position!=='start'
  return {caseId,testing,position:testing?position:'',fromLab:action==='jump',resume:action==='resume'}
}

export function unfinished(value:unknown) {
  const raw=value as {state?:State,phase?:string}|null
  const s=raw?.state??raw as State|null
  return !!s && ['play','acting'].includes(s.phase) && !s.original &&
    Array.isArray(s.cards) && Array.isArray(s.facts) && Array.isArray(s.dialogue) &&
    typeof s.truth==='string' && typeof s.target==='string' && ['','facts','law','verdict'].includes(s.tab) &&
    !!s.verdict && !Array.isArray(s.verdict) && typeof s.verdict==='object'
}

export function shouldNotify(previous:string,phase:string,began:boolean,testing:boolean,failed:boolean) {
  return !testing && !failed && (previous==='acting' && phase==='result' ||
    !began && previous==='story' && phase==='play')
}

export function saveCase(c:Case & {version:string},s:State,run:Run|null,entries:Entry[],
    stamps:Map<string,boolean[]>,testing:boolean,changed:boolean) {
  let stamped=false
  if ((s.phase==='result' && !s.next || s.original) && (run || !testing)) {
    const report=score(c,s)
    if (run && !run.counted) {
      finish(run,{marks:report.marks,testimony:report.text?report.speaker+'「'+report.text+'」':'',
        rank:Math.max(0,c.best.findIndex(([,who,text])=>who===report.speaker && text===report.text))},entries)
    }
    if (!testing) {
      const old=stamps.get(c.id)
      const best=report.marks.map((mark,i)=>mark || !!old?.[i])
      stamped=!old || old.some((mark,i)=>mark!==best[i]) || [...stamps.keys()].at(-1)!==c.id
      if (stamped) {
        stamps.delete(c.id)
        stamps.set(c.id,best)
      }
    }
  }
  const progress={version:c.version,state:s,changed:changed && s.phase==='story'}
  if (run) Object.assign(run,progress)
  return {progress,stamped}
}

export function recover(c:Case & {version:string},saved:unknown,version?:string) {
  const state=restore(c,JSON.stringify(saved),true)
  return {state:state??fresh(c),changed:!state && typeof version==='string' && !!version && version!==c.version}
}

export function createStore(storage:()=>Storage) {
  const memory=new Map<string,unknown>()
  let failed=false
  function read(key:string) {
    if (memory.has(key)) return structuredClone(memory.get(key))
    try { return JSON.parse(storage().getItem(prefix+key)??'null') }
    catch { return null }
  }
  function write(key:string,value:unknown,testing=false) {
    if (testing) return false
    const json=JSON.stringify(value)
    try {
      storage().setItem(prefix+key,json)
      memory.delete(key)
      return !failed
    } catch {
      failed=true
      memory.set(key,JSON.parse(json))
      return false
    }
  }
  function clear() {
    memory.clear()
    try {
      const local=storage()
      for (const key of Object.keys(local)) if (key.startsWith(prefix)) local.removeItem(key)
    } catch { failed=true }
  }
  return {read,write,clear,get failed(){return failed}}
}
