import { expect, test } from 'vitest'
import { act, cases, follow, fresh, judge, jokeFor, restore } from './game'

const c = cases.find(entry=>entry.id==='this-is-mine')!
const words = (s:ReturnType<typeof fresh>)=>s.dialogue.map(([,text])=>text).join('')

for(const first of [false,true]) for(const changed of [false,true]){
  test('擦鼻涕後只插播一次，保留字卡 '+first+' '+changed,()=>{
    let s=fresh(c)
    s.phase='play'
    if(first) act(c,s,'ask','b')
    if(changed){
      act(c,s,'touch','animal')
      act(c,s,'show','b','thread')
    }
    act(c,s,'ask','a')
    follow(c,s,'washed')
    follow(c,s,'nose')
    expect(s.dialogue.some(([who])=>who==='右邊的人')).toBe(false)
    act(c,s,'ask','b')
    expect(words(s)).toContain('等一下，你剛剛說什麼')
    s=restore(c,JSON.stringify(s),true)!
    act(c,s,'ask','b')
    expect(words(s)).not.toContain('等一下，你剛剛說什麼')
    expect(s.cards).toContain('years')
    expect(words(s)).toContain(changed?(first?'剛剛算我':'順口講的'):(first?'問幾遍':'穿很多年'))
  })
}

test('先用毛線拆穿，再給小孩看木夾，招認後仍可追問缺口',()=>{
  const s=fresh(c)
  act(c,s,'touch','animal')
  act(c,s,'show','b','thread')
  act(c,s,'touch','coat')
  act(c,s,'show','witness','pin')
  expect(s.confess).toContain('b')
  expect(s.cards).toContain('clip')
  act(c,s,'look','coat')
  follow(c,s,'bite')
  expect(words(s)).toContain('整件都要進驢肚子')
  expect(s.cards).toContain('teeth')
  act(c,s,'show','witness','pin')
  expect(words(s)).toContain('連繩子也帶走')
})

test('同一條律法依案情判給不同的人',()=>{
  const verdict={law:'claim',who:'right',pay:'one'}
  expect(judge(c,verdict,['right','line'],'reverse').win).toBe(true)
  expect(jokeFor(c,verdict,c.correct)).toBeDefined()
  expect(judge(c,verdict,['left','floor']).factFlags).toEqual([1])
  // 經文沒有提到繩子，亞倫不可以說經文講的是繩子
  const said=judge(c,verdict,['left','floor']).again!.map(line=>line[1]).join('')
  expect(said).toContain('撿的')
  expect(said).not.toContain('繩子')
})
