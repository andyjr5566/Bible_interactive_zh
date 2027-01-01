import { expect, test } from 'vitest'
import { act, cases, chooseLaw, endingFor, follow, fresh, recordTestimony, score, startTrial } from './game'
import { nextGuide } from './guide'

const ox = cases.find(c=>c.id==='ox-gores-ox')!, donkey = cases.find(c=>c.id==='borrowed-donkey')!

test('先拿證據，問過才招認，招認後再問仍會給字卡',()=>{
  const s = fresh(donkey)
  act(donkey,s,'touch','donkey')
  act(donkey,s,'show','owner','shoe')
  expect(s.confess).toEqual([])
  act(donkey,s,'ask','owner')
  act(donkey,s,'show','owner','shoe')
  expect(s.confess).toEqual(['owner'])
  act(donkey,s,'look','owner')
  expect(s.dialogue[0][1]).toContain('穿好了')
  act(donkey,s,'ask','owner')
  expect(s.got).toEqual([donkey.cards.steps.text])
  follow(donkey,s,'steps')
  expect(s.dialogue[0][1]).toBe('我數的。四十六、四十七，碰。')
  act(donkey,s,'ask','owner')
  expect(s.dialogue[0][1]).toContain('該說的都說了')
  act(donkey,s,'show','owner','shoe')
  expect(s.dialogue[0][1]).toBe('我已經穿好了，不要再看了。')
  act(donkey,s,'show','child','shoe')
  expect(s.dialogue[0][1]).toBe('你指著驢主人左腳上的那隻鞋。')
  s.next='paid'
  expect(endingFor(donkey,s).news).toContain('他就在旁邊')
})

test('牛主人先看繩子，問過再拿布，招認後改口',()=>{
  const s = fresh(ox)
  act(ox,s,'touch','rope')
  act(ox,s,'show','owner','rope')
  expect(s.confess).toEqual([])
  act(ox,s,'ask','owner')
  act(ox,s,'touch','ox')
  act(ox,s,'show','owner','cloth')
  expect(s.confess).toEqual(['owner'])
  act(ox,s,'ask','owner')
  expect(s.dialogue[0][1]).toContain('該說的都說了')
})

test('招認後仍能問出小孩的兩張字卡，成績單只引用看過的話',()=>{
  const s = fresh(donkey)
  s.confess.push('owner')
  for (let i=0;i<3;i++) act(donkey,s,'ask','child')
  expect(s.cards).toEqual(['feet','grain'])
  expect(s.dialogue[1][1]).toBe('那是我。')
  expect(score(donkey,s).text).toBe('')
  recordTestimony(donkey,s,'驢主人','我……我是用猜的。')
  expect(score(donkey,s).text).toBe('我……我是用猜的。')
})

test('第二案、跳過教學和假設重審都能指回錯誤的律法',()=>{
  for (const c of cases) {
    const s = fresh(c)
    s.phase='result'
    if(c.tone==='莊重'&&!c.swaps[1]?.ending) continue
    s.swap=1
    startTrial(c,s)
    const wrong = Object.keys(c.laws).find(id=>id!==c.swaps[1].law)!
    chooseLaw(c,s,wrong)
    expect(nextGuide(c,s,{},false)?.id).toBe('lawWrong')
    chooseLaw(c,s,c.swaps[1].law)
    expect(nextGuide(c,s,{},false)).toBeNull()
    s.phase='result'
    if(c.tone==='莊重'&&!Object.keys(c.next).length) continue
    s.next=Object.keys(c.next)[0]
    expect(nextGuide(c,s,{},false)?.point).toBe('retry')
  }
})

test('B41 only admits the switch during the comparison, with either stone',()=>{
  const c=cases.find(c=>c.id==='heavy-stone')!
  for(const stone of ['pebble','rock']){
    const s=fresh(c)
    act(c,s,'touch','sack')
    expect(s.cards).toEqual([])
    expect(s.dialogue.at(-1)?.[2]?.on).toBe('sack')
    act(c,s,'ask','trader')
    expect(s.cards).toContain('shrinkCard')
    act(c,s,'touch','trader')
    act(c,s,'touch','desk')
    act(c,s,'ask','trader')
    expect(s.got).toEqual([])
    expect(s.dialogue.map(line=>line[1])).toEqual(['兩顆都在你手上了……','拜託，不要放上秤。'])
    act(c,s,'look','desk')
    act(c,s,'touch','desk')
    expect(s.hidden).not.toContain('desk.tiltRight')
    expect(s.confess).toEqual([])
    const beat=act(c,s,'show','desk',stone)
    expect(s.confess).toEqual(['trader'])
    expect(s.cards).toContain('admission')
    expect(s.hidden).toContain('desk.tiltRight')
    expect(beat.leadIn).toEqual({pause:1600,crowd:'laugh'})
  }
})
