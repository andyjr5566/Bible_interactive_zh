import { expect, test } from 'vitest'
import { active, cases, checkFacts, chooseLaw, file, fresh, fill } from './game'

for (const c of cases) for (const truth of c.truths) {
  test(c.title+' '+truth+' 每種可寫下的結論選法與改法',()=>{
    const swap = c.swaps.find(s=>s.truth===truth)!
    const cards = Object.keys(c.cards).filter(id=>active(c.cards[id] as {when?:string},truth))
    const rows = c.questions.reduce<string[][]>((rows,_,slot)=>{
      const choices = cards.filter(id=>c.cards[id].reads[slot])
      return rows.flatMap(row=>choices.map(id=>[...row,id]))
    },[[]])
    const seen = new Set<string>()
    for (const row of rows) {
      if (checkFacts(c,row,truth)) continue
      const facts = row.map((id,i)=>c.cards[id].reads[i])
      if (seen.has(facts.join())) continue
      seen.add(facts.join())
      for (const id of Object.keys(c.laws)) {
        const s = fresh(c,truth)
        Object.assign(s,{phase:'play',tab:'law',filed:facts,cards,facts:row})
        chooseLaw(c,s,id)
        const revised = fresh(c,truth)
        Object.assign(revised,{phase:'play',tab:'verdict',filed:facts,cards,facts:row,slotOn:0})
        fill(c,revised,id)
        expect(revised.verdictSaid).toEqual(s.verdictSaid)
        expect(revised.flags).toEqual(s.flags)
        expect(revised.factFlags).toEqual(s.factFlags)
        const needs = c.rules.find(r=>r.match?.law===id && r.needs)?.needs
        const mismatch = needs && Object.keys(needs).some(i=>facts[+i]!==needs[i])
        const blocked = mismatch || c.rules.some(r=>r.match?.law===id && Object.keys(r.match).length===1 && r.again)
        if (!blocked) {
          expect(s.tab).toBe('verdict')
          expect(s.verdictSaid).toBeNull()
          continue
        }
        expect(s.tab).toBe('law')
        expect(s.stuck).toBe(1)
        expect(s.verdictSaid?.length).toBeGreaterThan(0)
        expect(Boolean(s.flags.length)).not.toBe(Boolean(s.factFlags.length))
        if (s.flags.length) {
          expect(s.flags).toEqual([c.slots[0][0]])
          if (id===swap.law) {
            expect(truth).not.toBe(c.truths[0])
            expect(facts).not.toEqual(swap.facts)
            expect(mismatch).toBe(true)
          }
        } else {
          expect(s.factFlags.every(i=>facts[i]!==swap.facts[i] && needs?.[i]!==facts[i])).toBe(true)
          expect(s.verdictSaid?.at(-1)?.[1]).toBe('先回〈查明〉再看一次。')
          s.tab='facts'
          s.facts=swap.facts.map((reading,i)=>cards.find(card=>c.cards[card].reads[i]===reading)!)
          file(c,s)
          if (needs && Object.keys(needs).some(i=>swap.facts[+i]!==needs[i])) {
            expect(s.tab).toBe('law')
            expect(s.flags).toEqual([c.slots[0][0]])
            expect(s.verdictSaid?.length).toBeGreaterThan(0)
            chooseLaw(c,s,swap.law)
          }
          expect(s.tab).toBe('verdict')
          expect(s.verdictSaid).toBeNull()
        }
      }
    }
    expect(seen.size).toBeGreaterThan(0)
  })
}
