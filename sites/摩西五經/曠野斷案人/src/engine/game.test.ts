import { execFileSync } from 'node:child_process'
import { expect, test } from 'vitest'
import { folder, result } from '../ui/pages'
import { confirmJoke, restore, decide, fill, startTrial, clues, cases, fresh, act, file, fillFact, checkFacts, judge, beats, type Case } from './game'

test('畫面用字都有字形', () => execFileSync(process.platform==='win32'?'python':'python3', ['scripts/build-fonts.py', '--check']))
// 下面幾項用第一案的內容測；不看檔名排序，加新案子不會影響。
const ox=cases.find(c=>c.id==='ox-gores-ox')!
function cardsFor(c:Case,readings:string[],owned=Object.keys(c.cards)) { return readings.map((reading,slot)=>owned.find(id=>c.cards[id].reads[String(slot)]===reading)!) }

for (const c of cases) for (const truth of c.truths) {
  test(c.title+' '+truth+' 搜查字卡與重審',()=>{
    const s=fresh(c,truth); s.phase='play'
    const words=new Set<string>()
    const inspect=(value:Parameters<typeof beats>[0])=>{
      const list=beats(value,truth); expect(list.length).toBeGreaterThan(0)
      for(const beat of list){for(const id of beat.cards??[])expect(c.cards[id]).toBeDefined();if(beat.item)expect(c.items[beat.item]).toBeDefined();for(const [,line] of beat.lines)for(const word of line.matchAll(/{[^}]+\|([^}]+)}/g))words.add(word[1])}
      return list.length
    }
    for(const verb of Object.keys(c.verbs))if(verb!=='show')for(const id of Object.keys(c.targets)){const times=inspect(c.scene[verb][id] as Parameters<typeof beats>[0]);for(let i=0;i<times;i++)act(c,s,verb,id)}
    for(const item of Object.keys(c.items))for(const id of Object.keys(c.targets))inspect((c.scene.show[item] as Record<string,Parameters<typeof beats>[0]>)[id])
    for(const word of words)inspect(c.follow[word])
    expect(new Set(s.cards).size).toBe(s.cards.length)
    const correctCards=cardsFor(c,c.correct,s.cards)
    for(let i=0;i<c.correct.length;i++){const id=correctCards[i];expect(id).toBeTruthy();s.factOn=i;fillFact(s,id)}
    file(c,s);expect(s.filed).toEqual(c.correct)
    const restored=restore(c,JSON.stringify(s));expect(restored).toEqual(s)
    s.items=Object.keys(c.items);expect(clues(c,s).found).toBeGreaterThan(0)
    for(const swap of c.swaps){expect(c.laws[swap.law]).toBeDefined()}
    if(c.swaps[1]?.ending){const trial=fresh(c);trial.phase='result';trial.swap=1;startTrial(c,trial);expect(trial.filed).toEqual(c.swaps[1].facts);expect(trial.cards.length).toBe(Object.keys(c.cards).length)}
  })
}

test('舊的物件式字卡存檔會重設',()=>{const c=ox;const s=fresh(c);expect(restore(c,JSON.stringify({...s,cards:{gores:[]}}))).toEqual(fresh(c))})
test('合用字卡寫出正確三格',()=>{expect(checkFacts(ox,['sign','sign','decor'])).toBeNull()})
test('錯把死牛判給鄰居走隔天結局',()=>{expect(judge(ox,{law:'36',who:'owner',act:'pay',what:'ox',keep:'neighbor'},ox.correct)).toEqual({next:'tookBoth',flags:[],factFlags:[]})})

test('查明判決回傳正確錯格',()=>{
  const c=ox, good=cardsFor(c,c.correct)
  const missing=[good[0],'claimGentle',good[2]]
  const result=checkFacts(c,missing)
  expect(result?.slots).toContain(1)
  const s=fresh(c);s.phase='play';s.cards=Object.keys(c.cards);s.facts=[...good];file(c,s)
  for(const choice of c.solutions[0])fill(c,s,choice)
  s.filed=['gores','unaware','loose'];decide(c,s)
  expect(s.factFlags).toEqual([1]);expect(s.flags).toEqual([])
})

test('莊重模式省略選填資料，確認、重填、存檔和只讀經文',()=>{
  const c:Case={...ox,tone:'莊重',swaps:[],next:{},titles:[],best:[],counts:[],counter:''}
  const s=fresh(c)
  s.phase='play'
  s.tab='verdict'
  s.cards=Object.keys(c.cards)
  s.facts=cardsFor(c,c.correct)
  s.filed=[...c.correct]
  s.verdict=Object.fromEntries(c.slots.map(([key],i)=>[key,c.solutions[0][i]]))
  const wrong=Object.keys(c.slots[1][1]).find(id=>!c.solutions.some(row=>row[1]===id))!
  s.verdict[c.slots[1][0]]=wrong
  c.rules=c.rules.filter(rule=>rule.needs||rule.again&&Object.keys(rule.match??{}).length===1)
  c.rules.push({match:Object.fromEntries(c.slots.map(([key],i)=>[key,c.solutions[0][i]])),win:true})
  decide(c,s,true)
  expect(folder(c,s)).toContain('這樣判，你確定嗎？')
  confirmJoke(c,s)
  expect(s.verdictSaid).toEqual([['亞倫','這一案，請再想一想。']])
  expect(s.tab).toBe('verdict')
  c.calm=ox.opening
  decide(c,s)
  expect(s.verdictSaid).toEqual([['亞倫',ox.opening]])
  expect(restore(c,JSON.stringify(s))).toEqual(s)
  s.phase='result'
  expect(result(c,s,2)).not.toMatch(/營地快報|如果當時|稱號|統計|離譜|連對/)
  const {label,law,decision}=ox.swaps[1]
  c.swaps=[{label,law,decision,truth:c.truths[0],facts:[]}]
  const page=result(c,s)
  expect(page).toContain(decision)
  expect(page).toContain(c.laws[law].text)
  expect(page).not.toContain('用這個情況再審一次')
})
