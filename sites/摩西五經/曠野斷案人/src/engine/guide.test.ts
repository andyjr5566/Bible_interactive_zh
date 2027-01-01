import { expect, test } from 'vitest'
import { act, tip, endingFor, cases, fresh, fill, file, decide, ready, retry } from './game'
import { nextGuide, type Seen } from './guide'
import { folder } from '../ui/pages'

const c=cases.find(c=>c.id==='ox-gores-ox')!
const evidence=(reading:string,slot:number)=>Object.keys(c.cards).find(id=>c.cards[id].reads[String(slot)]===reading)!

test('查明亮格先提示換卡，沒有可換讀法時提示收起去找',()=>{
  const s=fresh(c);s.phase='play';s.cards=['claimUnaware'];s.facts=['claimUnaware','',''];s.factFlags=[0];s.tab='facts'
  const seen:Seen={released:true}
  expect(nextGuide(c,s,seen)?.id).toBe('needClue')
  s.cards.push('uncle');s.facts[0]='claimGentle'
  expect(nextGuide(c,s,seen)?.id).toBe('reviseFacts')
})

test('判決全對但查明不對，回嘴亮查明並保留判決',()=>{
  const s=fresh(c);s.phase='play';s.cards=Object.keys(c.cards);s.facts=[evidence('gores',0),evidence('unaware',1),evidence('loose',2)];s.filed=['gores','unaware','loose']
  s.tab='verdict';for(let i=0;i<c.solutions[0].length;i++){s.slotOn=i;fill(c,s,c.solutions[0][i])}
  decide(c,s)
  expect(s.factFlags).toEqual([1]);expect(s.flags).toEqual([])
  expect(nextGuide(c,s,{released:true})?.id).toBe('conflict')
  expect(folder(c,s)).toContain('回去改〈查明〉')
  s.tab='facts';expect(nextGuide(c,s,{released:true})?.id).toBe('reviseFacts')
})

test('修正查明後寫下來直接回判決；ready 要求聽過且各格有足夠讀法',()=>{
  const s=fresh(c);s.phase='play';s.cards=Object.keys(c.cards);s.facts=[evidence('gores',0),evidence('knew',1),evidence('loose',2)];s.times=Object.fromEntries(c.heard.map(key=>[key,1]))
  expect(ready(c,s)).toBe(true)
  s.times={};expect(ready(c,s)).toBe(false)
  s.tab='facts';file(c,s);expect(s.tab).toBe('law')
  for(let i=0;i<c.solutions[0].length;i++){s.slotOn=i;fill(c,s,c.solutions[0][i])}
  s.tab='verdict';expect(nextGuide(c,s,{released:true})?.id).toBe('judge')
})

test('重審錯在查明時清空判決，錯在判決時亮出錯格與隔天提示',()=>{
  const s=fresh(c);s.phase='play';s.cards=Object.keys(c.cards);s.facts=[evidence('gores',0),evidence('knew',1),evidence('loose',2)];file(c,s)
  s.tab='verdict';for(let i=0;i<c.solutions[0].length;i++){s.slotOn=i;fill(c,s,c.solutions[0][i])}
  s.phase='result';s.next='sold';s.filed=[...c.correct]
  s.verdict.what='neighbor';retry(c,s);expect(s.flags.length).toBeGreaterThan(0);expect(s.verdictSaid?.[0][1]).toBe(endingFor(c,{...s,next:'sold'}).hint)
})

test('heavy-stone: one question per target, before touching anything',()=>{
  const c=cases.find(c=>c.id==='heavy-stone')!
  const s=fresh(c)
  s.phase='play'
  for(const id of Object.keys(c.targets)) act(c,s,'ask',id)
  expect(s.items).toEqual([])
  expect(ready(c,s)).toBe(false)
  expect(tip(c,s).slice(2)).toEqual(['摸摸秤。','desk'])
  s.tab='facts'
  const page=folder(c,s)
  for(const id of s.cards) expect(page).toContain(c.cards[id].text)
  expect(page).toContain('disabled')
  expect(c.verdictSentence).toContain('{0}')
})
