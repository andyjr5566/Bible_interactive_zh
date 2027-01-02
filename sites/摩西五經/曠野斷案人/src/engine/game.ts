import type { CastMember, Crowd, Gesture, Mood, Step, Light } from '../scene/contract'
const data = import.meta.env.MODE==='test' ? (await import('../data/cases.json')).default : []

type MapOf<T> = Record<string, T>
export interface Cue {
  frame?: 'bread'|'cuff'|'feet'|'waist'|'whole'
  crowd?: Crowd
  on?: string | string[]
  mood?: Mood | Mood[]
  act?: Gesture | Gesture[]
  pause?: number
  review?: number
  judge?: Mood
  wet?: boolean
  offstage?: boolean
  hide?: string[]
  then?: Cue
}
type Line = [string, string, Cue?]
type Conditional = { when?: string }
type After = { after?: string | string[] }
type Beat = Conditional & After & {
  lines: Line[], cards?: string[], item?: string, confess?: boolean | string,
  once?: boolean, tips?: boolean, hide?: string | string[], leadIn?: {pause:number; crowd:Crowd}
}
type Rule = Conditional & {
  match?: MapOf<string | string[]>, needs?:MapOf<string>, again?: Line[], win?: boolean, next?: string
}
export interface Joke extends Conditional { match:MapOf<string | string[]>; show:Line[]; seat?:string }
export interface JokeCommon { ask:string[]; after:string[]; repeat:string[]; tired:string[]; same:string[] }
export interface Scene { lines?: Line[], steps: Step[], light?: Light }
type Ending = After & { news: string, scenes: Scene[], hint?:string }
export interface Case {
  tone?:string
  calm?:string
  leader?:{id:string, ok:boolean, quote:string, reply:string}[]
  final?:boolean
  guide?: MapOf<string>
  crowdName?: string
  confess: string[]
  id: string
  law: string
  title: string
  number: string
  truths: string[]
  opening: string
  openingVerse: { text:string, ref:string }
  story: string[]
  intro: Line[]
  book: string
  laws: MapOf<{book?:string, ref:string, text:string, marks:string[], use:string}>
  happened: string
  account: { events: [when: string, what: string][], point: string }
  lawAsk: string
  lawNote: string
  cast: (CastMember & { mood?: Mood, evidence?: boolean })[]
  targets: MapOf<string>
  items: MapOf<string | {name:string, show?:After & {except?:string, text:string}}>
  verbs: MapOf<string>
  readings: MapOf<{slot:number,text:string}>
  cards: MapOf<{when?:string,from:string,text:string,reads:MapOf<string>}>
  scene: MapOf<MapOf<Beat[] | MapOf<Beat | Beat[]>>>
  follow: MapOf<Beat | Beat[]>
  tips: [string,string,string,string][]
  hints: {initial:string,second:string,more:string}
  heard: string[]
  questions:string[]
  doubts:[string,string,string][]
  checks: Rule[]
  correct: string[]
  slots: [string, MapOf<string>][]
  verdictSentence: string
  rules: Rule[]
  solutions: string[][]
  next: MapOf<Ending | Ending[]>
  success: Ending & { slot:string, variants:MapOf<Scene[]> }
  swaps: {label:string, truth:string, facts:string[], law:string, link?:string, decision:string, solution?:string[], ending?:Ending, names?:MapOf<string>, omit?:string[], happened?:string}[]
  stamps: [string,string,string?][]
  titles: string[]
  best: [string,string,string][]
  counter: string
  counts: string[]
  jokes?: Joke[]
  jokeCommon?: JokeCommon
  /** 選的律法和〈查明〉對不上時亞倫說的話；每一種都要有，測試會查。when 沒寫就是原本的案情。 */
  replies?: (After & {law:string, facts:string[], when?:string, again:Line[]})[]
}
export const cases = data as unknown as Case[]
export const active = (entry: Conditional, truth:string) => !entry.when || entry.when === truth
export function beats(value:Beat | Beat[], truth:string) {
  return [value].flat().filter(entry => active(entry,truth))
}
function match(rule:Rule, values:MapOf<unknown>, truth:string) {
  return active(rule,truth) && Object.entries(rule.match ?? {}).every(([key,allowed]) =>
    [allowed].flat().includes(String(values[key])))
}
export function checkFacts(c:Case, facts:string[], truth=c.truths[0]) {
  const readings = facts.map((id,i)=>c.cards[id]?.reads[String(i)] ?? '')
  const missing = readings.flatMap((id,i)=>id?[]:[i])
  const rule = missing.length ? c.checks.find(r=>missing.some(slot=>[r.match?.[slot]??[]].flat().includes(facts[slot]))) :
    c.checks.find(r=>active(r,truth)&&Object.entries(r.match??{}).every(([key,allowed])=>{
      const slot=+key, card=facts[slot], reading=c.cards[card]?.reads[key]
      return [allowed].flat().some(value=>value===card||value===reading)
    }))
  if (!rule) return null
  return {again:rule.again ?? [],slots:missing.length?missing:Object.keys(rule.match??{}).map(Number)}
}
function calmResponse(c:Case):Line[]{
  return [['亞倫',c.calm??'這一案，請再想一想。']]
}
function lawConflict(c:Case, law:string, facts:string[], truth:string, state?:State) {
  const rule = c.rules.find(r => Object.keys(r.match ?? {}).length===1 && r.match?.law && match(r,{law},truth))
  if (rule?.again) return {again:c.tone==='莊重'?calmResponse(c):rule.again,flags:[c.slots[0][0]],factFlags:[]}
  if (!rule?.needs) return
  const needs = rule.needs
  const wrong = Object.keys(needs).map(Number).filter(i=>facts[i]!==needs[i])
  if (!wrong.length) return
  const goal = c.swaps.find(swap=>swap.truth===truth)?.facts ?? c.correct
  const factFlags = truth===c.truths[0] ? wrong.filter(i=>needs[i]===goal[i]) : []
  // 每一種對不上都由案子自己寫回話，不可以用條件拼句子：拼出來會變成「經文說的是繩子」這種沒有的事。
  const matches = (r:NonNullable<Case['replies']>[number]) =>
    r.law===law && (r.when??c.truths[0])===truth && r.facts.every((id,i)=>id===facts[i])
  // 舊案沿用第一則相符的回話。只有明確符合條件時才優先使用另一則。
  const conditional = state && c.replies?.find(r=>r.after && matches(r) && matchesAfter(state,r))
  const reply = conditional ?? c.replies?.find(r=>!r.after && matches(r))
  const again:Line[] = reply?.again ?? calmResponse(c)
  return {again,flags:factFlags.length?[]:[c.slots[0][0]],factFlags}
}

export function lawSolutions(c:Case,law:string,truth:string){
  const rows=[...c.solutions,...c.swaps.flatMap(s=>s.solution?[s.solution]:[])].filter(row=>row[0]===law)
  if(!c.rules.some(rule=>rule.match?.law===law && rule.needs && rule.when)) return rows
  const solution=c.swaps.find(s=>s.truth===truth)?.solution
  return truth===c.truths[0]?c.solutions.filter(row=>row[0]===law):solution?.[0]===law?[solution]:rows
}

export function judge(c:Case, verdict:MapOf<string>, facts:string[], truth=c.truths[0], state?:State):{again?:Line[],flags:string[],factFlags:number[],win?:boolean,next?:string} {
  const conflict = lawConflict(c,verdict.law,facts,truth,state)
  if (conflict) return conflict
  const values:MapOf<unknown>={...facts,...verdict}
  const rule = c.rules.find(r => !r.needs && match(r, values, truth))
  if (!rule&&c.tone!=='莊重') throw Error('判決缺少規則')
  if (!rule||rule.again) {
    const solutions=lawSolutions(c,verdict.law,truth)
    const index=solutions.length?c.slots.findIndex(([key],i)=>!solutions.some(row=>row[i]===verdict[key])):0
    const flags=index>=0?[c.slots[index][0]]:[c.slots[0][0]]
    if(!rule) return {again:calmResponse(c),flags,factFlags:[]}
    return {again:rule.again!.map(([speaker,text,cue]):Line => {
    const key = speaker.slice(1)
    const names = c.slots.find(([slot]) => slot === key)?.[1]
    return [speaker.startsWith('$') ? names![verdict[key]] : speaker,text,cue]
    }),flags,factFlags:[]}
  }
  return rule.win ? {win:true,flags:[],factFlags:[]} : {next:rule.next,flags:[],factFlags:[]}
}
export function jokeFor(c:Case, verdict:MapOf<string>, facts:string[], truth=c.truths[0]) {
  if(c.tone==='莊重') return undefined
  const result=judge(c,verdict,facts,truth)
  if (!result.again || result.factFlags.length) return undefined
  const wrongLaw = result.flags.includes(c.slots[0][0])
  // A joke written for a particular law can answer that choice at sentencing.
  if (wrongLaw && lawConflict(c,verdict.law,facts,truth)) return undefined
  return c.jokes?.find(joke=>(!wrongLaw || joke.match.law) && match(joke,verdict,truth))
}

function base(c:Case, truth:string) {
  return {
    truth, phase:'story', moods:{} as MapOf<Mood>, choosing:false, storyLines:0, tab:'', target:'', item:'', verb:'',
    testimony:[] as string[], cards:[] as string[], items:[] as string[], times:{} as MapOf<number>,
    asked:[] as string[], shown:false, confess:[] as string[], hidden:[] as string[],
    facts:c.correct.map(() => ''), factOn:0, filed:[] as string[],
    factSaid:null as Line[] | null, verdict:{} as MapOf<string>, slotOn:0,
    verdictSaid:null as Line[] | null, stuck:0, retrials:0, next:'', swap:0,
    completed:[] as string[], factFlags:[] as number[], flags:[] as string[],
    used:[] as string[], dialogue:c.intro, got:[] as string[], words:[] as string[], leads:{} as MapOf<string[]>, jokePending:'', jokeSeen:[] as string[],
    jokeShow:[] as Line[], jokeAfter:'', jokeCurrent:'', jokeAskIndex:0, jokeAfterIndex:0, lastWrong:'', wrongRun:0, sameIndex:0
  }
}
export function fresh(c:Case, truth=c.truths[0]) {
  return {...base(c,truth), original:null as ReturnType<typeof base>|null}
}
export type State = ReturnType<typeof fresh>
export function restore(c:Case,saved:string|null):State
export function restore(c:Case,saved:string|null,strict:true):State|null
export function restore(c:Case,saved:string|null,strict=false):State|null {
  const state=readState(c,saved,strict)
  return state??(strict?null:fresh(c))
}

function readState(c:Case,saved:string|null,strict:boolean):State|null {
  const initial = fresh(c)
  if (!saved) return null
  try {
    const raw = JSON.parse(saved)
    if (!raw || typeof raw!=='object' || Array.isArray(raw)) return null
    if (typeof raw.confess==='boolean') raw.confess=raw.confess?[...c.confess]:[]
    delete raw.home
    if (raw.phase==='open') raw.phase='story'
    if (strict && (!raw.phase || !raw.truth || !raw.cards || !raw.facts || !raw.verdict || !raw.dialogue)) return null
    const s:State = {...initial,...raw}
    for (const key of Object.keys(initial) as (keyof State)[]) {
      const value = s[key]
      if (initial[key] === null) continue
      if (typeof value !== typeof initial[key] || value===null ||
          Array.isArray(value)!==Array.isArray(initial[key])) return null
    }
    if (s.original) {
      const original = readState(c,JSON.stringify({...s.original,original:null}),strict)
      const swap = c.swaps[s.swap]
      if (!original || original.phase!=='result' || original.next || original.truth!==c.truths[0] ||
          !swap?.ending || swap.truth!==s.truth || !['acting','play'].includes(s.phase)) return null
      const {original:_,...report} = original
      s.original = report
      if (strict && (s.facts.length!==swap.facts.length || s.filed.length!==swap.facts.length ||
          swap.facts.some((id,i)=>s.facts[i]!==id || s.filed[i]!==id) ||
          s.cards.some(id=>!Object.hasOwn(c.cards,id)) ||
          s.phase==='play' && !['law','verdict'].includes(s.tab))) return null
      s.facts = [...swap.facts]
      s.filed = [...swap.facts]
      s.cards = trialCards(c)
      if (s.phase==='play' && !['law','verdict'].includes(s.tab)) s.tab='law'
    }

    const strings = (value:unknown) => Array.isArray(value) && value.every(v=>typeof v==='string')
    if (!strings(s.used) || !strings(s.confess) || !strings(s.testimony)) return null
    if (!c.truths.includes(s.truth) || !['story','play','acting','result'].includes(s.phase) ||
        !['','facts','law','verdict'].includes(s.tab) || (s.tab && !['play','story'].includes(s.phase)) ||
        (s.target && !Object.hasOwn(c.targets,s.target)) || (s.next && !Object.hasOwn(c.next,s.next)) ||
        !c.slots[s.slotOn] || !c.correct[s.factOn] || (!c.swaps[s.swap] && !(c.tone==='莊重'&&s.swap===0&&!c.swaps.length))) return null
    if (Array.isArray(s.leads) || !Object.entries(s.leads).every(([id,words])=>Object.hasOwn(c.targets,id) &&
        strings(words) && words.every(word=>Object.hasOwn(c.follow,wordId(word))))) return null
    if (s.cards.some(id=>!Object.hasOwn(c.cards,id)) || new Set(s.cards).size!==s.cards.length || !strings(s.items) || !strings(s.asked) || !strings(s.hidden) || !strings(s.words) || !strings(s.got) || !strings(s.facts) || !strings(s.filed) || !strings(s.completed) || !Array.isArray(s.factFlags) || !s.factFlags.every(slot=>Number.isInteger(slot)&&slot>=0&&slot<c.questions.length) || !strings(s.flags) || s.flags.some(key=>!c.slots.some(([slot])=>slot===key))) return null
    for (const rows of [s.dialogue,s.factSaid,s.verdictSaid]) {
      if (rows===null && rows!==s.dialogue) continue
      if (!Array.isArray(rows) || !rows.every(row=>Array.isArray(row) && typeof row[0]==='string' &&
          typeof row[1]==='string' && (!row[2] || typeof row[2]==='object'))) return null
    }
    if (!Number.isInteger(s.storyLines) || s.storyLines<0 || s.storyLines>c.story.length ||
        Object.entries(s.moods).some(([id,mood])=>!c.cast.some(m=>m.id===id) ||
          !['calm','smug','guilty','angry','cry','shock','tired'].includes(mood))) return null
    if (s.original && s.next) return null
    if (strict && !validReferences(c,s)) return null
    s.cards = s.cards.filter(id=>Object.hasOwn(c.cards,id))
    s.items = s.items.filter(id=>Object.hasOwn(c.items,id))
    if (!s.original) s.facts = initial.facts.map((_,i)=>s.cards.includes(s.facts[i])?s.facts[i]:'')
    if (s.filed.length && (s.filed.length!==s.facts.length ||
        s.filed.some((id,i)=>c.readings[id]?.slot!==i))) return null
    for (const [key,options] of c.slots) {
      if (!Object.hasOwn(options,s.verdict[key])) delete s.verdict[key]
    }
    if (s.phase==='acting' && s.jokeAfter) {
      if (!s.filed.length || c.slots.some(([key])=>!s.verdict[key])) return null
      endJoke(c,s,false)
    }
    if (['acting','result'].includes(s.phase) && (!s.filed.length ||
        c.slots.some(([key])=>!s.verdict[key]) || (!s.original && !s.next && !c.success.variants[s.verdict[c.success.slot]]))) return null
    if (s.tab==='verdict' && s.filed.length && !s.verdict[c.slots[0][0]]) return null
    if (s.original && s.phase==='acting' && !judge(c,s.verdict,s.filed,s.truth,s).win) return null
    s.completed = s.completed.filter(truth=>c.swaps.some(swap=>swap.truth===truth && swap.ending))
    return s
  } catch { return null }
}

function validReferences(c:Case,s:State) {
  const integer=(n:number)=>Number.isSafeInteger(n) && n>=0
  const has=(map:object,id:string)=>Object.hasOwn(map,id)
  const target=(id:string)=>has(c.targets,id) && c.cast.some(member=>member.id===id)
  if (s.target && !target(s.target) || s.phase==='story' && s.tab ||
      s.choosing && !s.items.length || s.next && !['acting','result'].includes(s.phase)) return false
  for(const lines of [s.dialogue,s.factSaid,s.verdictSaid]) {
    if (lines?.some(([speaker,text])=>/[<>]/.test(speaker+text) ||
        speaker && speaker!=='你' && speaker!==c.crowdName && !c.cast.some(m=>
          m.name===speaker || c.targets[m.id]?.endsWith(speaker)))) return false
  }
  if (![s.factOn,s.slotOn,s.swap,s.stuck,s.retrials,s.jokeAskIndex,s.jokeAfterIndex,s.wrongRun,s.sameIndex].every(integer) ||
      ![s.times,s.moods,s.verdict].every(value=>!Array.isArray(value)) ||
      s.items.some(id=>!has(c.items,id)) || (s.item && !has(c.items,s.item)) ||
      (s.verb && !has(c.verbs,s.verb)) || (s.choosing && (s.verb!=='show'||!s.target||s.tab)) ||
      s.asked.some(id=>!has(c.follow,id)) || s.confess.some(id=>!target(id)) ||
      s.hidden.some(id=>!c.cast.some(m=>m.id===id.split('.')[0]) && !has(c.items,id)) ||
      s.words.some(word=>!has(c.follow,wordId(word))) ||
      s.completed.some(truth=>!c.swaps.some(swap=>swap.truth===truth && swap.ending))) return false
  if (!s.original && (s.facts.length!==c.correct.length || s.facts.some(id=>id && !s.cards.includes(id)) ||
      s.filed.some((id,i)=>c.cards[s.facts[i]]?.reads[i]!==id))) return false
  if (Object.entries(s.verdict).some(([key,id])=>typeof id!=='string' ||
      !c.slots.some(([slot,options])=>slot===key && has(options,id)))) return false
  if (s.jokePending && (s.phase!=='play' || !s.filed.length ||
      (s.jokePending==='confirm'?c.tone!=='莊重':!c.jokes?.some(j=>JSON.stringify(j.match)===s.jokePending)))) return false
  if (s.jokeAfter && (!s.jokeShow.length || !c.jokes?.some(j=>JSON.stringify(j.match)===s.jokeCurrent))) return false
  return Object.entries(s.times).every(([key,n])=>{
    const [verb,id,item]=key.split('/')
    if (!integer(n)) return false
    if (verb==='follow') return has(c.follow,id)
    return has(c.verbs,verb) && target(id) && (!item || has(c.items,item))
  })
}

export function enough(c:Case,s:State) {
  return c.questions.every((_,slot)=>{
    const all=Object.keys(c.readings).filter(id=>c.readings[id].slot===slot)
    const available=s.cards.map(id=>c.cards[id].reads[String(slot)]).filter(Boolean)
    return new Set(available).size>=Math.min(2,new Set(all).size)
  })
}
export function ready(c:Case,s:State) { return c.heard.every(key=>s.times[key])&&enough(c,s) }
export function hasDifferentReading(c:Case,s:State,slot:number) {
  const current=c.cards[s.facts[slot]]?.reads[String(slot)]
  return s.cards.some(id=>!!c.cards[id].reads[String(slot)]&&c.cards[id].reads[String(slot)]!==current)
}
export function tip(c:Case,s:State) {
  const has = {
    card:(key:string) => s.cards.includes(key),
    source:(key:string) => s.cards.includes(key),
    item:(key:string) => s.items.includes(key),
    confess:(key:string) => s.confess.includes(key)
  }
  return c.tips.find(([kind,key]) => !kind || !has[kind as keyof typeof has](key))!
}
export function itemName(c:Case,id:string) {
  const item = c.items[id]
  return typeof item==='string' ? item : item.name
}

function matchesAfter(s:State, entry:After) {
  return !!entry.after && [entry.after].flat().every(condition=>{
    const [kind,id] = condition.split('/')
    if (kind==='card') return s.cards.includes(id)
    if (kind==='follow') return s.asked.includes(id)
    if (kind==='item') return s.items.includes(id)
    if (kind==='confess') return s.confess.includes(id)
    return kind==='ask' && !!s.times[condition]
  })
}

function selectBeat(s:State,options:Beat[],key:string) {
  const trigger = options.find(entry=>entry.once && matchesAfter(s,entry) && !s.used.includes(key+'/'+options.indexOf(entry)))
  if (trigger) {
    s.used.push(key+'/'+options.indexOf(trigger))
    return trigger
  }
  const ordinary = options.filter(entry=>!entry.after)
  const index = Math.min(s.times[key] ?? 0,ordinary.length-1)
  s.times[key] = (s.times[key] ?? 0)+1
  const alternative = options.filter(entry=>!entry.once && matchesAfter(s,entry)).at(-1)
  const pending = ordinary.slice(index).some(entry=>
    entry.cards?.some(id=>!s.cards.includes(id) && !alternative?.cards?.includes(id)) ||
    (entry.item && !s.items.includes(entry.item)) ||
    (entry.confess && !s.confess.includes(s.target)))
  return pending ? ordinary[index] : alternative ?? ordinary[index]
}

export function recordTestimony(c:Case,s:State,who:string,text:string) {
  if (c.tone==='莊重'||!c.best.some(([,speaker,line])=>speaker===who && line===text)) return
  const key = JSON.stringify([who,text])
  if (!s.testimony.includes(key)) s.testimony.push(key)
}

function give(c:Case,s:State,beat:Beat) {
  s.got = []
  for (const id of beat.cards ?? []) {
    if (!c.cards[id] || s.cards.includes(id)) continue
    s.cards.push(id)
    s.got.push(c.cards[id].text)
  }
  if (beat.item && !s.items.includes(beat.item)) {
    s.items.push(beat.item)
    s.got.push(itemName(c,beat.item))
  }
  for (const id of [beat.hide,...beat.lines.flatMap(([, ,cue])=>cue?.hide??[])].flat()) if (id && !s.hidden.includes(id)) s.hidden.push(id)
  const confession = beat.confess===true ? s.target : beat.confess
  if (confession && !s.confess.includes(confession)) s.confess.push(confession)
  s.dialogue = [...beat.lines]
  if (beat.tips) s.dialogue.push([c.targets[s.target],tip(c,s)[2]])
  return beat
}
export function act(c:Case,s:State,verb:string,target:string,item='') {
  const key = verb+'/'+target
  const group = c.scene[verb]
  const options = beats((item ? (group[item] as MapOf<Beat>)[target] : group[target]) as Beat[],s.truth)
  const countKey = item ? key+'/'+item : key
  s.target = target
  s.verb = verb
  if (item) s.shown = true
  const beat = selectBeat(s,options,countKey)
  s.words = beat.lines.flatMap(([,text]) => text.match(/{[^}]+}/g) ?? [])
  s.leads[target] = [...new Set([...s.leads[target] ?? [],...s.words])]
  give(c,s,beat)
  const detail = c.items[item]
  const prefix = typeof detail==='object' && detail.show
  if (prefix && prefix.except!==target && matchesAfter(s,prefix)) s.dialogue.unshift(['',prefix.text])
  return beat
}
const wordId = (word:string) => word.slice(1,-1).split('|').at(-1)!
// 聽過、還沒追問的亮字。台詞換掉以後仍留著，不然字卡會永遠拿不到。
// 招認以後，舊話只留還有新回答或還有線索沒拿的。
export function openLeads(c:Case,s:State,target=s.target) {
  return (s.leads[target] ?? []).filter(word=>{
    const id = wordId(word)
    if (s.asked.includes(id)) return false
    return !s.confess.includes(target) || beats(c.follow[id],s.truth).some(entry=>matchesAfter(s,entry) ||
      entry.cards?.some(card=>!s.cards.includes(card)) || (!!entry.item && !s.items.includes(entry.item)))
  })
}
export function follow(c:Case,s:State,id:string) {
  const owner = Object.keys(s.leads).find(target=>s.leads[target].some(word=>wordId(word)===id))
  if (owner) s.target = owner
  if (!s.asked.includes(id)) s.asked.push(id)
  return give(c,s,selectBeat(s,beats(c.follow[id],s.truth),'follow/'+id))
}
export function fillFact(s:State,id:string) {
  if (s.original) return
  const previous=s.facts[s.factOn]
  s.facts[s.factOn] = id
  if(previous!==id) s.factFlags=s.factFlags.filter(slot=>slot!==s.factOn)
  s.filed = []
  s.factSaid = s.verdictSaid = null
  s.jokePending=''
  const empty = s.facts.indexOf('')
  if (empty >= 0) s.factOn = empty
}
export function file(c:Case,s:State) {
  if (s.original) return
  const check = checkFacts(c,s.facts,s.truth)
  s.factSaid = check?.again ?? null
  if (check) {
    s.factSaid=check.again
    if (c.tone!=='莊重'&&s.facts.length && s.facts.every(id=>id===s.facts[0]) && c.jokeCommon?.same.length) {
      s.factSaid=[['亞倫',c.jokeCommon.same[s.sameIndex%c.jokeCommon.same.length]],...check.again]
      s.sameIndex++
    }
    s.factFlags=check.slots; s.factOn=check.slots[0]??0; s.stuck++
  }
  else {
    s.factFlags=[]
    s.filed = s.facts.map((id,i)=>c.cards[id].reads[String(i)])
    const law = s.verdict[c.slots[0][0]]
    s.tab = 'law'
    if (law) chooseLaw(c,s,law)
  }
}
export function chooseLaw(c:Case,s:State,id:string) {
  if (!s.filed.length || !Object.hasOwn(c.laws,id)) return
  const key = c.slots[0][0]
  if (s.verdict[key]!==id) s.flags = []
  s.verdict[key] = id
  s.jokePending=''
  const conflict = lawConflict(c,id,s.filed,s.truth,s)
  s.verdictSaid = conflict?.again ?? null
  s.factFlags = conflict?.factFlags ?? []
  s.flags = conflict?.flags ?? s.flags.filter(flag=>flag!==key)
  if (conflict) {
    s.slotOn = 0
    if (s.factFlags.length) s.factOn = s.factFlags[0]
    s.stuck++
    return
  }
  s.tab = 'verdict'
  const empty = c.slots.findIndex(([slot])=>!s.verdict[slot])
  s.slotOn = empty<0?0:empty
}
export function fill(c:Case,s:State,id:string) {
  if (s.slotOn===0) return chooseLaw(c,s,id)
  if (s.factFlags.length || s.flags.includes(c.slots[0][0])) return
  const slot = c.slots[s.slotOn][0]
  if (s.verdict[slot]!==id) s.flags = s.flags.filter(key=>key!==slot)
  s.verdict[slot] = id
  s.jokePending=''
  s.verdictSaid = null
  s.factFlags = []
  const empty = c.slots.findIndex(([key]) => !s.verdict[key])
  if (empty >= 0) s.slotOn = empty
}
const wrongKey=(c:Case,s:State) => JSON.stringify([s.truth,c.slots.map(([key])=>s.verdict[key])])
export function decide(c:Case,s:State,allowJoke=false) {
  const result = judge(c,s.verdict,s.filed,s.truth,s)
  if(c.tone==='莊重'&&allowJoke&&!result.factFlags.length){
    s.jokePending='confirm'
    s.verdictSaid=null
    return
  }
  if (result.again) {
    const joke=allowJoke?jokeFor(c,s.verdict,s.filed,s.truth):undefined
    const jokeKey=joke?JSON.stringify(joke.match):''
    if (joke && !s.jokeSeen.includes(jokeKey)) {
      s.jokePending=jokeKey; s.flags=[]; s.factFlags=[]; return
    }
    const verdictKey=wrongKey(c,s)
    const common=c.tone==='莊重'?undefined:c.jokeCommon
    const again=[...result.again]
    if(common && verdictKey===s.lastWrong && common.repeat.length)
      again.unshift(['亞倫',common.repeat[Math.max(0,s.wrongRun-1)%common.repeat.length]])
    s.wrongRun++
    if(common && s.wrongRun%5===0 && common.tired.length)
      again.push(['排隊的人',common.tired[(Math.floor(s.wrongRun/5)-1)%common.tired.length]])
    s.lastWrong=verdictKey
    s.verdictSaid = again
    s.flags=result.flags
    s.factFlags=result.factFlags
    if(result.factFlags.length) s.factOn=result.factFlags[0]
    else if(result.flags.length) s.slotOn=c.slots.findIndex(([key])=>key===result.flags[0])
    s.stuck++
  } else {
    s.flags=[]; s.factFlags=[]
    s.next = result.next ?? ''
    s.phase = 'acting'
    s.tab = ''
  }
}
export function confirmJoke(c:Case,s:State) {
  if(c.tone==='莊重'&&s.jokePending==='confirm'){
    s.jokePending=''
    decide(c,s)
    return
  }
  const joke=c.jokes?.find(entry=>JSON.stringify(entry.match)===s.jokePending)
  if (!joke || !c.jokeCommon) { s.jokePending=''; return }
  s.jokeSeen.push(s.jokePending)
  s.jokeCurrent=s.jokePending
  s.dialogue=[['亞倫','「'+verdictText(c,s)+'」'],['亞倫',c.jokeCommon.ask[s.jokeAskIndex%c.jokeCommon.ask.length]]]
  s.jokeAskIndex++
  s.jokeShow=joke.show
  s.jokeAfter=c.jokeCommon.after[s.jokeAfterIndex%c.jokeCommon.after.length]
  s.jokeAfterIndex++
  s.phase='acting'; s.tab=''; s.jokePending=''
}
export function cancelJoke(s:State) { s.jokePending='' }
export function verdictText(c:Case,s:State) {
  return c.verdictSentence.replace(/{(\d+)}/g,(_,n)=>c.slots[+n][1][s.verdict[c.slots[+n][0]]])
}
export function endJoke(c:Case,s:State,store=true) {
  const after=s.jokeAfter??''
  if (store) try {
    const key='wilderness-judge:jokes:'+c.id
    const old=JSON.parse(localStorage.getItem(key)??'[]')
    const records=Array.isArray(old)?old.filter(item=>item&&typeof item.key==='string'&&typeof item.text==='string'):[]
    const text=verdictText(c,s)
    const index=records.findIndex(item=>item.key===s.jokeCurrent)
    const record={key:s.jokeCurrent,text}
    if(index<0) records.push(record); else records[index]=record
    localStorage.setItem(key,JSON.stringify(records))
  } catch { /* local storage may be unavailable */ }
  s.phase='play'; s.tab='verdict'; s.jokeAfter=''; s.jokeShow=[]; s.jokeCurrent=''
  const result=judge(c,s.verdict,s.filed,s.truth,s)
  s.verdictSaid=[['亞倫',after],...(result.again??[])]
  s.dialogue=[...s.verdictSaid]
  s.lastWrong=wrongKey(c,s)
  s.flags=result.flags; s.factFlags=result.factFlags
  if(result.factFlags.length) s.factOn=result.factFlags[0]
  else if(result.flags.length) s.slotOn=c.slots.findIndex(([key])=>key===result.flags[0])
}
export function retry(c:Case,s:State) {
  s.retrials++
  s.phase = 'play'
  s.verdictSaid = null
  s.tab = 'verdict'
  if (s.filed.some((id,i) => id !== c.correct[i])) {
    s.factFlags=s.filed.flatMap((id,i)=>id===c.correct[i]?[]:[i])
    s.tab = 'facts'
    s.filed = []
    s.verdict = {}
    s.flags=[]
    s.slotOn = 0
  } else {
    const wrong=c.slots.filter(([key],i)=>!c.solutions.some(row=>row[i]===s.verdict[key])).map(([key])=>key)
    s.flags=wrong[0]===c.slots[0][0]?[wrong[0]]:wrong
    s.slotOn=Math.max(0,c.slots.findIndex(([key])=>key===s.flags[0]))
    const retryHint=endingFor(c,s)?.hint??''
    s.verdictSaid=[['亞倫',retryHint]]
  }
  s.next = ''
}
function trialCards(c:Case) {
  return Object.keys(c.cards)
}
export function startTrial(c:Case,s:State) {
  const swap = c.swaps[s.swap]
  if (!swap?.ending || s.phase!=='result' || s.next) return
  const {original, ...report} = s
  if (original) return
  Object.assign(s, fresh(c,swap.truth), {
    phase:'play', tab:'law', original:report, swap:s.swap,
    cards:trialCards(c), facts:[...swap.facts], filed:[...swap.facts]
  })
}
export function returnToReport(s:State, won=false) {
  if (s.original) {
    const truth = s.truth
    Object.assign(s,s.original,{original:null})
    if (won && !s.completed.includes(truth)) s.completed.push(truth)
  } else s.phase='result'
}
export function endingFor(c:Case,s:State) {
  const endings = c.next[s.next]
  if (!Array.isArray(endings)) return endings
  return endings.filter(entry=>matchesAfter(s,entry)).at(-1) ?? endings.find(entry=>!entry.after)!
}
export function scenesFor(c:Case,s:State) {
  if (s.jokeShow.length) {
    const seat=c.jokes?.find(joke=>JSON.stringify(joke.match)===s.jokeCurrent)?.seat
    const chase=s.jokeShow[0]?.[2]?.then
    const coat=chase?.act==='chase' && c.cast.find(m=>m.look.kind==='thing' && m.look.model==='tugCoat' && m.look.donkey===chase.on)
    const steps:Step[]=coat?[{do:'chase',what:coat.id}]:seat?[{do:'sitScale',who:seat}]:[]
    return [{steps,lines:s.jokeShow}]
  }
  if (s.next) return endingFor(c,s).scenes
  if (s.original) return c.swaps[s.swap].ending!.scenes
  return [...c.success.variants[s.verdict[c.success.slot]],...c.success.scenes]
}
export function clues(c:Case,s:State) {
  const report = s.original??s
  const cards = Object.keys(c.cards).filter(id=>active(c.cards[id],report.truth))
  const found = cards.filter(id=>report.cards.includes(id)).length + report.items.length
  const total = cards.length + Object.keys(c.items).length
  return {found,total}
}
export function score(c:Case,s:State) {
  const report = s.original??s
  const count = report.times[c.counter] ?? 0
  const {found,total} = clues(c,s)
  const marks = [found===total, !report.retrials, c.confess.every(id=>report.confess.includes(id))]
  const number = (n:number) => ['','一','兩','三','四','五','六','七','八','九','十'][n] ?? String(n)
  const missing = [
    marks[0] ? c.stamps[0][1] : (() => {
      const amount = total - found
      return `還差${number(amount)}條線索`
    })(),
    marks[1] ? c.stamps[1][1] : `重審了${number(report.retrials)}次`,
    marks[2] ? c.stamps[2][1] : c.stamps[2][2] ?? c.stamps[2][1]
  ]
  const title = c.titles?.[count >= 3 ? 0 : marks.every(Boolean) ? 1 : report.stuck >= 2 ? 2 : report.retrials ? 3 : 4]
  const [,speaker,text] = (c.tone==='莊重'?[]:c.best).find(([,who,line])=>
    report.testimony.includes(JSON.stringify([who,line]))) ?? ['', '', '']
  return {count,marks,missing,title,speaker,text}
}


export function jump(c:Case,position:string):State {
  const s=fresh(c)
  if (position==='start') return s
  s.phase='play'
  s.cards=Object.keys(c.cards)
  s.items=Object.keys(c.items)
  s.times=Object.fromEntries(c.heard.map(k=>[k,1]))
  s.tab='facts'
  if (position==='clues') return s
  const [kind,key,index]=position.split(':')
  const swap=kind==='trial'?c.swaps[+key]:undefined
  const rule=kind==='wrong'?c.rules.find(r=>r.next===key):undefined
  const law=rule?.match?.law
  const alternate=law && law!==c.solutions[0][0] && rule?.when!==s.truth
    ? c.swaps.find(t=>t.solution?.[0]===law):undefined
  const facts=alternate?.facts??c.correct
  s.facts=facts.map((value,i)=>s.cards.find(id=>c.cards[id].reads[i]===value)!)
  file(c,s)
  const solution=alternate?.solution??c.solutions[0]
  const verdict=Object.fromEntries(c.slots.map(([slot],i)=>[slot,solution[i]]))
  if (kind==='wrong') {
    const find=(i:number):boolean=>{
      if (i===c.slots.length) return judge(c,verdict,s.filed).next===key
      const [slot,options]=c.slots[i]
      const values=rule?.match?.[slot]??[verdict[slot],...Object.keys(options)]
      return [values].flat().some(value=>{verdict[slot]=value;return find(i+1)})
    }
    if (!find(0)) throw Error(key)
    const ending=[c.next[key]].flat()[+index]
    for (const condition of [ending.after??[]].flat()) {
      const [type,id]=condition.split('/')
      if (type==='confess') s.confess.push(id)
      if (type==='ask') s.times[condition]=1
    }
  }
  chooseLaw(c,s,verdict.law)
  if (position==='verdict') return s
  s.verdict=verdict
  decide(c,s)
  if (swap) {
    returnToReport(s)
    s.swap=+key
    startTrial(c,s)
    s.verdict=Object.fromEntries(c.slots.map(([slot],i)=>[slot,swap.solution![i]]))
    decide(c,s)
  }
  return s
}
