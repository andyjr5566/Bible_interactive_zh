import { expect, test } from 'vitest'
import { cases, fresh, judge, jokeFor, decide, confirmJoke, cancelJoke, endJoke, scenesFor, restore, checkFacts, file, type Case } from './game'

const product=(rows:string[][])=>rows.reduce<string[][]>((all,row)=>all.flatMap(x=>row.map(y=>[...x,y])),[[]])
const verdicts=(c:Case)=>product(c.slots.map(([,options])=>Object.keys(options))).map(values=>Object.fromEntries(c.slots.map(([key],i)=>[key,values[i]])))
const factsFor=(c:Case)=>product(c.questions.map((_,slot)=>[...new Set(Object.entries(c.cards).map(([id,card])=>card.reads[String(slot)]?id:'').filter(Boolean))]))

for(const c of cases.filter(entry=>entry.tone!=='莊重'&&entry.jokes?.length)) test(c.title+'：每種離譜判決都可被問到並完整演完',()=>{
  const found=new Map<number,{facts:string[],verdict:Record<string,string>}>()
  for(const facts of factsFor(c)) {
    const filed=facts.map((id,i)=>c.cards[id].reads[String(i)])
    if(checkFacts(c,facts,c.truths[0])) continue
    for(const verdict of verdicts(c)) {
      const joke=jokeFor(c,verdict,filed,c.truths[0])
      if(!joke) continue
      const index=c.jokes!.indexOf(joke)
      if(!found.has(index)) found.set(index,{facts:filed,verdict})
    }
  }
  expect([...found.keys()].sort((a,b)=>a-b)).toEqual(c.jokes!.map((_,i)=>i))
  for(const [index,choice] of found) {
    const s=fresh(c);s.phase='play';s.tab='verdict';s.cards=Object.keys(c.cards);s.facts=choice.facts.map((read,i)=>Object.keys(c.cards).find(id=>c.cards[id].reads[String(i)]===read)!);s.filed=[...choice.facts];s.verdict=choice.verdict
    const before=s.stuck
    decide(c,s,true)
    expect(s.jokePending).not.toBe('')
    expect(s.stuck).toBe(before)
    expect(s.flags).toEqual([])
    const saved=JSON.stringify(s)
    const cancelled={...s};cancelJoke(cancelled)
    expect(cancelled).toEqual({...s,jokePending:''})
    expect(restore(c,saved).jokePending).toBe(s.jokePending)
    confirmJoke(c,s)
    expect(s.phase).toBe('acting')
    expect(s.jokeShow).toEqual(c.jokes![index].show)
    const interrupted=restore(c,JSON.stringify(s))
    expect(interrupted.phase).toBe('play');expect(interrupted.tab).toBe('verdict')
    expect(scenesFor(c,s)[0].lines).toEqual(c.jokes![index].show)
    endJoke(c,s)
    expect(s.phase).toBe('play');expect(s.tab).toBe('verdict')
    expect(s.stuck).toBe(before)
    expect(s.flags.length+s.factFlags.length).toBeGreaterThan(0)
    // 演完要說得出錯在哪，而且下面攤開的字卡就是亮起來的那一格
    expect(s.verdictSaid!.slice(1)).toEqual(judge(c,s.verdict,s.filed,s.truth).again)
    if(s.flags.length) expect(c.slots[s.slotOn][0]).toBe(s.flags[0])
    decide(c,s,true)
    expect(s.jokePending).toBe('')
    expect(c.jokeCommon!.repeat).toContain(s.verdictSaid![0][1])
  }
  expect(fresh(c).jokeSeen).toEqual([])
})

test('同一張錯卡與重複判決只加回話，不改查明結果',()=>{
  const c=cases.find(c=>c.id==='ox-gores-ox')!,s=fresh(c);s.phase='play';s.cards=Object.keys(c.cards);s.facts=[s.cards[0],s.cards[0],s.cards[0]]
  const checked=checkFacts(c,s.facts)
  expect(checked).not.toBeNull()
  file(c,s)
  expect(s.factSaid?.[0][1]).toBe(c.jokeCommon!.same[0])
  expect(checkFacts(c,s.facts)?.slots).toEqual(s.factFlags)
  const facts=c.correct
  const bad=verdicts(c).find(verdict=>judge(c,verdict,facts,c.truths[0]).again&&!jokeFor(c,verdict,facts,c.truths[0]))!
  s.filed=[...facts];s.verdict=bad;s.tab='verdict'
  for(let i=0;i<5;i++) decide(c,s)
  expect(c.jokeCommon!.repeat).toContain(s.verdictSaid?.[0][1])
  expect(s.verdictSaid?.some(([who,line])=>who==='排隊的人'&&c.jokeCommon!.tired.includes(line))).toBe(true)
})

for(const c of cases) test(c.title+'：正判與隔天結局不會被笑話攔住',()=>{
  for(const [index,swap] of c.swaps.entries()) {
    if(c.tone==='莊重' && !swap.ending) continue
    const solutions=index===0?c.solutions:[...(swap.solution?[swap.solution]:[])]
    for(const solution of solutions) {
      const verdict=Object.fromEntries(c.slots.map(([key],i)=>[key,solution[i]]))
      expect(jokeFor(c,verdict,swap.facts,swap.truth)).toBeUndefined()
      expect(judge(c,verdict,swap.facts,swap.truth).again).toBeUndefined()
    }
  }
})
