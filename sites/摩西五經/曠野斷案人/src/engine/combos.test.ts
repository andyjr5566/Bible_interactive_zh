import { expect, test } from 'vitest'
import * as game from './game'
import { cases, fresh, checkFacts, judge, fill, decide, file, fillFact, retry, act, follow, startTrial, returnToReport, beats, active, type Case, type State } from './game'
import { advance, hintLevel, nextGuide, type Seen } from './guide'

// 驗收：每一案、每一種填法都試，指的地方一定真的錯；只照指示做的玩家一定走得到判對。不可以放寬。

const product = (rows:string[][]) => rows.reduce<string[][]>((all,row)=>all.flatMap(x=>row.map(y=>[...x,y])),[[]])
const same = (a:unknown,b:unknown) => JSON.stringify(a)===JSON.stringify(b)
const reading = (c:Case,id:string,slot:number) => c.cards[id]?.reads[String(slot)] ?? ''
const holding = (c:Case,truth:string) => Object.keys(c.cards).filter(id=>active(c.cards[id] as {when?:string},truth))
const goalOf = (c:Case,truth:string) => truth===c.truths[0] ? c.correct : c.swaps.find(s=>s.truth===truth)!.facts
const winsOf = (c:Case,truth:string) => truth===c.truths[0] ? c.solutions : [c.swaps.find(s=>s.truth===truth)!.solution!]
const rulings = (c:Case,law:string) => [...c.solutions,...c.swaps.flatMap(s=>s.solution?[s.solution]:[])].filter(v=>v[0]===law)
const asVerdict = (c:Case,choice:string[]) => Object.fromEntries(c.slots.map(([key],i)=>[key,choice[i]]))
const choicesOf = (c:Case) => product(c.slots.map(([,options])=>Object.keys(options)))
const cardFor = (c:Case,truth:string,read:string,slot:number) => holding(c,truth).find(id=>reading(c,id,slot)===read)!
function filedRows(c:Case,truth:string) {
  const options = c.questions.map((_,i)=>[...new Set(holding(c,truth).map(id=>reading(c,id,i)).filter(Boolean))])
  return product(options).map(reads=>({reads,row:reads.map((read,i)=>cardFor(c,truth,read,i))}))
    .filter(({row})=>!checkFacts(c,row,truth))
}

for (const c of cases) test(c.title+'：查明每一種排法，話和亮的格子都對得上', () => {
  const truth = c.truths[0]
  const ids = holding(c,truth)
  for (const row of product(c.questions.map(()=>ids))) {
    const result = checkFacts(c,row,truth)
    const missing = row.flatMap((id,i)=>reading(c,id,i)?[]:[i])
    if (!result) { expect(missing,row.join()).toEqual([]); continue }
    if (missing.length) {
      expect(result.slots,row.join()).toEqual(missing)
      const said = c.checks.some(rule => same(rule.again,result.again) && missing.some(slot=>[rule.match?.[slot]??[]].flat().includes(row[slot])))
      expect(said,row.join()+' 亞倫說的不是這張字卡：'+result.again[0]?.[1]).toBe(true)
    } else expect(result.slots.some(i=>reading(c,row[i],i)!==c.correct[i]),row.join()).toBe(true)
  }
  expect(filedRows(c,truth).some(({reads})=>same(reads,c.correct))).toBe(true)
})

for (const c of cases) for (const truth of c.truths) test(c.title+' '+truth+'：每一種判決，亮的地方真的錯', () => {
  const goal = goalOf(c,truth)
  const rows = truth===c.truths[0] ? filedRows(c,truth).map(r=>r.reads) : [goal]
  for (const reads of rows) for (const choice of choicesOf(c)) {
    const verdict = asVerdict(c,choice)
    const result = judge(c,verdict,reads,truth)
    const where = reads.join()+' / '+choice.join()
    const wrong = reads.flatMap((id,i)=>id===goal[i]?[]:[i])
    const right = winsOf(c,truth).some(v=>same(v,choice))
    if (right && !wrong.length) { if (!result.win) throw Error('該贏沒贏 '+where); continue }
    if (result.win) throw Error('不該贏 '+where)
    if (right && !result.factFlags?.length) throw Error('判決對、查明錯，沒有指回查明 '+where)
    if (result.next) {
      if (!c.next[result.next]) throw Error('沒有結局 '+where)
      const s = fresh(c,truth)
      s.phase='result'; s.next=result.next; s.filed=[...reads]; s.verdict=verdict
      s.facts=reads.map((read,i)=>cardFor(c,truth,read,i)); s.cards=holding(c,truth)
      retry(c,s)
      if (wrong.length) { if (s.tab!=='facts' || !same(s.factFlags,wrong)) throw Error('重審沒有指到寫錯的格子 '+where) }
      else {
        const bad = c.slots.flatMap(([key],i)=>c.solutions.some(v=>v[i]===choice[i])?[]:[key])
        if (s.tab!=='verdict' || !same(s.flags,bad[0]===c.slots[0][0]?[bad[0]]:bad)) throw Error('重審沒有指到判錯的格子 '+where+' '+s.flags)
        if (!s.verdictSaid?.length) throw Error('重審沒有說話 '+where)
      }
      continue
    }
    const text = result.again!.map(([,line])=>line).join('')
    if (!text || /[{}$]|undefined|這次是〈查明〉/.test(text)) throw Error('話不通 '+where+' '+text)
    if (!!result.flags.length===!!result.factFlags.length) throw Error('要剛好亮一邊 '+where)
    if (result.factFlags.length) {
      if (!result.factFlags.every(i=>wrong.includes(i))) throw Error('亮了沒寫錯的格子 '+where)
      if (right && !same(result.factFlags,wrong)) throw Error('漏了寫錯的格子 '+where)
    } else for (const key of result.flags) {
      const i = c.slots.findIndex(([slot])=>slot===key)
      const legal = rulings(c,choice[0])
      if (i ? legal.some(v=>v[i]===choice[i]) : legal.length && same(goal,reads) && winsOf(c,truth).some(v=>v[0]===choice[0]))
        throw Error('亮了本來就對的格子 '+key+' '+where)
    }
  }
})

/** 只會照指示做的玩家。沒有指示就等，等到提示出來。回傳用了幾步。 */
function obey(c:Case,s:State,seen:Seen,limit=400) {
  const tried = new Map<string,Set<string>>()
  const triedFacts = new Set<string>()
  const pick = (key:string,options:string[],now:string) => {
    const used = tried.get(key) ?? new Set<string>()
    let choice = options.find(id=>id!==now && !used.has(id))
    if (!choice) { used.clear(); choice = options.find(id=>id!==now) ?? options[0] }
    used.add(choice); tried.set(key,used)
    return choice
  }
  const chooseLaw = (game as unknown as {chooseLaw?:(c:Case,s:State,id:string)=>void}).chooseLaw ??
    ((c:Case,s:State,id:string)=>{ s.slotOn=0; fill(c,s,id); s.tab='verdict' })
  const trail:string[] = []
  const trial = s.original
  for (let count=0;count<limit;count++) {
    if (s.phase==='acting') {
      const won = !s.next
      if (won) return count
      returnToReport(s); continue
    }
    const step = nextGuide(c,s,seen)
    trail.push((s.tab||s.phase)+':'+(step?step.id+'→'+step.point:'安靜'))
    if (!step || (!step.point && step.id==='tip')) { hintLevel(seen); continue }
    const [action,id=''] = step.point.split('/')
    let done = action
    const tray = () => {
      if (s.tab==='facts') {
        const slot = s.factFlags[0] ?? s.factOn
        s.factOn = slot
        // Changing two flagged slots in lockstep can cycle through the same pairs.
        const choices = s.cards.filter(id=>{
          const row = [...s.facts]
          row[slot] = id
          return !triedFacts.has(JSON.stringify(row))
        })
        fillFact(s,pick('fact'+slot,choices.length?choices:s.cards,s.facts[slot])); done='fact'
      } else {
        const key = s.flags[0] ?? c.slots.find(([key])=>!s.verdict[key])?.[0] ?? c.slots[s.slotOn][0]
        s.slotOn = c.slots.findIndex(([slot])=>slot===key)
        const option = pick(key,Object.keys(c.slots[s.slotOn][1]),s.verdict[key])
        fill(c,s,option); done='fill'
      }
    }
    if (action==='target') {
      if (s.target!==id) { s.target=id; s.verb='' }
      else {
        const verbs = Object.keys(c.verbs).filter(v=>v!=='show').map(v=>v+'/'+id)
        const shows = s.items.map(item=>'show/'+id+'/'+item)
        const words = s.words.map(w=>'follow/'+w.split('|')[1].slice(0,-1)).filter(w=>!s.asked.includes(w.slice(7)))
        const [verb,,item] = pick('do/'+id,[...words,...verbs,...shows],'').split('/')
        if (verb==='follow') { follow(c,s,words[0].slice(7)); done='follow' }
        else { act(c,s,verb,id,item); done=item?'item':'verb' }
      }
    } else if (action==='verb' && id!=='show') act(c,s,id,s.target)
    else if (action==='verb') { act(c,s,'show',s.target,pick('show/'+s.target,s.items,'')); done='item' }
    else if (action==='follow') follow(c,s,s.words.map(w=>w.split('|')[1].slice(0,-1)).find(w=>!s.asked.includes(w))!)
    else if (action==='folder') s.tab = s.tab?'':'facts'
    else if (action==='close') s.tab = ''
    else if (action==='tab') s.tab = id
    else if (action==='goFacts') { s.tab='facts'; s.factOn=s.factFlags[0]??s.factOn }
    else if (action==='file') {
      triedFacts.add(JSON.stringify(s.facts))
      file(c,s)
    }
    else if (action==='laws' || step.id==='law' || step.id==='lawWrong') { chooseLaw(c,s,pick('law',Object.keys(c.laws),s.verdict[c.slots[0][0]])); done='useLaw' }
    else if (action==='judge') decide(c,s)
    else if (action==='retry') retry(c,s)
    else if (action==='choices' || action==='sentence') tray()
    else if (action==='orbit' || !action) done = action || 'wide'
    else throw Error('不知道怎麼照做：'+step.point)
    advance(c,s,seen,done)
  }
  throw Error((trial?'假設重審 ':'')+'照著做走不到判對：'+trail.slice(-14).join(' | '))
}
const ready = (c:Case,truth=c.truths[0]) => {
  const s = fresh(c,truth)
  s.phase='play'; s.cards=holding(c,truth); s.items=Object.keys(c.items)
  return s
}
const guided = (c:Case) => c.guide ? c : {
  ...c,guide:{...cases.find(x=>x.guide)!.guide,first:c.heard[0].split('/')[1]}
}

for (const base of cases) {
  const c = guided(base)
  test(c.title+'：從查明每一種排法照指示做，都走得到判對', () => {
    let most = 0
    for (const row of product(c.questions.map(()=>holding(c,c.truths[0])))) {
      const s = ready(c); s.tab='facts'; s.facts=[...row]
      most = Math.max(most,obey(c,s,{released:true,opened:true}))
    }
    console.log(c.title,'查明排法最多',most,'步')
  })
  test(c.title+'：從每一種判決照指示做，都走得到判對', () => {
    let most = 0, total = 0
    for (const {reads,row} of filedRows(c,c.truths[0])) for (const choice of choicesOf(c)) {
      const s = ready(c); s.tab='verdict'; s.facts=[...row]; s.filed=[...reads]; s.verdict=asVerdict(c,choice)
      decide(c,s); total++
      most = Math.max(most,obey(c,s,{released:true,opened:true}))
    }
    console.log(c.title,'判決',total,'種，最多',most,'步')
  })
  test(c.title+'：假設重審每一種判決照指示做，都走得到判對', () => {
    for (const [index,swap] of c.swaps.entries()) if (swap.ending) for (const choice of choicesOf(c)) {
      const s = ready(c)
      s.facts=c.correct.map((read,i)=>cardFor(c,c.truths[0],read,i)); s.filed=[...c.correct]
      s.verdict=asVerdict(c,c.solutions[0]); s.phase='result'; s.swap=index
      startTrial(c,s)
      s.tab='verdict'; s.verdict=asVerdict(c,choice); decide(c,s)
      obey(c,s,{released:true,opened:true,swapped:true})
    }
  })
  test(c.title+'：不管先查了什麼，照指示做都走得到判對', () => {
    type Move = (s:State)=>void
    const moves:Move[] = []
    const gives = (beat:{cards?:unknown[],item?:string,confess?:boolean|string}) => !!(beat.cards?.length || beat.item || beat.confess)
    const later = (beat:object) => 'after' in beat
    const again:Move[] = [], asks:Move[] = []
    const source = new Map<string,Move>()
    for (const verb of Object.keys(c.verbs).filter(v=>v!=='show')) for (const id of Object.keys(c.targets)) {
      const all = beats(c.scene[verb][id] as Parameters<typeof beats>[0],c.truths[0])
      if (all.some(later)) again.push(s=>act(c,s,verb,id))
      all.filter(beat=>!later(beat)).forEach((beat,i)=>{
        const move:Move = s=>{ while ((s.times[verb+'/'+id]??0)<=i) act(c,s,verb,id) }
        for (const [,text] of beat.lines) for (const word of text.matchAll(/{[^}]+\|([^}]+)}/g)) source.set(word[1],move)
        if (gives(beat)) { moves.push(move); if (verb==='ask') asks.push(move) }
      })
    }
    for (const [word,move] of source) if (beats(c.follow[word],c.truths[0]).some(gives)) moves.push(s=>{ move(s); follow(c,s,word) })
    for (const item of Object.keys(c.items)) for (const id of Object.keys(c.targets)) {
      const all = beats((c.scene.show[item] as Record<string,Parameters<typeof beats>[0]>)[id],c.truths[0])
      if (all.some(gives)) moves.push(s=>{ if (s.items.includes(item)) act(c,s,'show',id,item) })
    }
    let most = 0
    if (again.length) moves.push(s=>again.forEach(move=>move(s)))
    // 兩種順序：先問再查；先摸、先拿給人看，最後才問
    for (const order of [moves,[...moves.filter(move=>!asks.includes(move)),...asks]]) for (let mask=0;mask<2**moves.length;mask++) {
      const s = fresh(c); s.phase='play'
      order.forEach((move,i)=>{ if (mask&(1<<i)) move(s) })
      most = Math.max(most,obey(c,s,{released:true}))
    }
    const s = fresh(c); s.phase='play'
    most = Math.max(most,obey(c,s,{orbit:true}))
    console.log(c.title,2*2**moves.length,'種搜查順序，最多',most,'步')
  })
}
