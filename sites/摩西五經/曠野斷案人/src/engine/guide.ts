import { tip, enough, hasDifferentReading, type Case, type State } from './game'

const corrections = {
  reviseFacts: '看亮起來的地方，換一張字卡。',
  needClue: '手上的字卡還不夠。先收起來，再去找。',
  conflict: '錯在〈查明〉。按這裡回去改。',
  lawWrong: '這一條對不上。換一條看看。',
  reviseVerdict: '亮起來的這一格不對，換一個。',
  retry: '隔天出事了。重新審一次。',
}

export interface Seen {
  orbit?: boolean
  turned?: boolean
  swapped?: boolean
  restart?: boolean
  released?: boolean
  free?: boolean
  showAge?: number
  opened?: boolean
  idle?: number
  actions?: number
  level?: number
  prompt?: Case["tips"][number]
  progress?: number
}

export function hintLevel(seen:Seen) {
  seen.level = Math.min(2,(seen.level??0)+1)
  seen.actions = seen.idle = 0
}

export function advance(c:Case,s:State,seen:Seen,action:string) {
  seen.free = false
  if (action==='swap') seen.swapped = true
  if (action==='orbit') seen.turned = true
  if (s.tab) seen.opened = true
  if (seen.showAge!==undefined) seen.showAge++
  else if (s.items.length) seen.showAge = 0
  const found = s.cards.length+s.items.length
  const progress = found>(seen.progress??0)
  seen.progress = found
  seen.idle = 0
  if (progress || s.tab || s.phase!=='play') {
    seen.level = seen.actions = 0
    seen.prompt = undefined
  } else if (seen.released) {
    seen.actions = (seen.actions??0)+1
    if (seen.actions>=(seen.level?3:4)) hintLevel(seen)
  }
  if (seen.released || !c.guide || s.phase!=='play') return
  const question = 'ask/'+c.guide.first
  const first = s.times[question]
  const followed = s.asked.length || !s.words.length
  const early = s.tab || s.items.length || s.filed.length ||
    Object.keys(s.times).some(key=>key.startsWith('ask/') && key!==question)
  if (early || (first && followed && (!seen.orbit || seen.turned))) {
    seen.released = true
    seen.free = !early && action!=='start'
  }
}

export function tick(s:State,seen:Seen,ms:number,busy:boolean) {
  if (busy || !seen.released || s.phase!=='play' || s.tab || seen.level===2) return false
  seen.idle = (seen.idle??0)+ms
  if (seen.idle<(seen.level?30000:40000)) return false
  hintLevel(seen)
  return true
}

export function nextGuide(c:Case,s:State,seen:Seen,teaching=true) {
  if (s.phase==='acting') return null
  const correct = (id:keyof typeof corrections,point:string)=>({id,say:corrections[id],point})
  if (s.phase==='result' && s.next) return correct('retry','retry')
  if (s.factFlags.length) {
    const slot = s.factFlags[0]
    const canChange = hasDifferentReading(c,s,slot)
    if (s.tab==='facts') return canChange ? correct('reviseFacts','choices') : correct('needClue','close')
    if (s.tab) return correct('conflict',s.verdictSaid || !s.filed.length ? 'goFacts' : 'tab/facts')
    if (!canChange) return {id:'needClue',say:c.doubts[slot][1],point:'target/'+c.doubts[slot][2]}
    return correct('conflict','folder')
  }
  if (s.flags.length) {
    const law = s.flags.includes(c.slots[0][0])
    const tab = law ? 'law' : 'verdict'
    const point = !s.tab ? 'folder' : s.tab!==tab ? 'tab/'+tab : law ? '' : 'choices'
    return correct(law?'lawWrong':'reviseVerdict',point)
  }
  if (!teaching) return null
  const lines = c.guide ?? {}
  const step = (id:string,point=id)=>({id,say:lines[id],point})
  if (s.phase==='result') {
    if (!c.guide) return null
    if (seen.restart) return step('restart','menu')
    return seen.swapped || s.swap ? step('done','finishGuide') : step('swap','alternatives')
  }
  if (seen.level && !s.original) {
    const [, ,say,id] = seen.prompt ??= tip(c,s)
    const point = id==='folder'?id:'target/'+id
    return {id:'tip',say,point:seen.level===1?'':point}
  }
  if (!c.guide) return null
  const page = (tab:string,id:string,point:string) =>
    !s.tab ? step('folder') : step(id,s.tab===tab?point:'tab/'+tab)
  if (!s.filed.length) {
    if (s.tab) {
      if (!s.facts.every(Boolean)) return page('facts','facts','choices')
      return page('facts','file','file')
    }
    if (!seen.released) {
      if (!s.times['ask/'+lines.first]) return s.target===lines.first?step('ask','verb/ask'):step('target','target/'+lines.first)
      if (!s.asked.length && s.words.length) return step('follow')
      if (seen.orbit && !seen.turned) return step('orbit')
    }
    if (seen.free) return step('free','')
    if (s.items.length && !s.shown && (seen.showAge??0)<3) {
      const person = c.cast.find(member=>member.id===s.target && member.look.kind==='person')
      return step('show',person?'verb/show':'')
    }
    if (!seen.opened && enough(c,s)) return step('folder')
    return null
  }
  if (s.tab==='law') return step('law','')
  if (!s.verdict[c.slots[0][0]]) return page('law','law','')
  if (c.slots.some(([key])=>!s.verdict[key])) return page('verdict','verdict','choices')
  return page('verdict','judge','judge')
}
