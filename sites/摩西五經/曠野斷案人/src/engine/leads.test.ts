import { expect, test } from 'vitest'
import { act, cases, clues, follow, fresh, openLeads, restore, type Case, type State } from './game'

const id = (word:string) => word.slice(1,-1).split('|')[1]
const everyone = (c:Case) => Object.keys(c.targets)
function askAll(c:Case,s:State,verbs:string[]) {
  for (const verb of verbs) for (const target of everyone(c)) for (let i=0;i<6;i++) act(c,s,verb,target)
}
function showAll(c:Case,s:State) {
  for (const item of [...s.items]) for (const target of everyone(c)) for (let i=0;i<4;i++) act(c,s,'show',target,item)
}

test('牛頂死了人：沒點亮字又再問一次，回頭仍然點得到，字卡也拿得到',()=>{
  const c = cases.find(entry=>entry.id==='ox-kills-man')!, s = fresh(c)
  act(c,s,'ask','messenger')
  act(c,s,'ask','messenger')
  expect(s.words).toEqual([])
  expect(openLeads(c,s).map(id)).toEqual(['told'])
  act(c,s,'ask','elder')
  expect(openLeads(c,s,'messenger').map(id)).toEqual(['told'])
  const saved = restore(c,JSON.stringify({...s,phase:'play'}))
  expect(openLeads(c,saved,'messenger').map(id)).toEqual(['told'])
  follow(c,s,'told')
  expect(s.target).toBe('messenger')
  expect(s.cards).toContain('rumor')
  expect(openLeads(c,s)).toEqual([])
})

for (const c of cases) test(c.title+'：一路都不點亮字，最後再點，線索仍然找得齊',()=>{
  for (const order of [['ask','look','touch'],['touch','look','ask']]) {
    const s = fresh(c)
    s.phase = 'play'
    askAll(c,s,order)
    showAll(c,s)
    askAll(c,s,order)
    for (const target of everyone(c)) for (const word of openLeads(c,s,target)) follow(c,s,id(word))
    showAll(c,s)
    const {found,total} = clues(c,s)
    expect(found,Object.keys(c.cards).filter(card=>!s.cards.includes(card)).join()).toBe(total)
  }
})
