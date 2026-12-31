import { expect,test,vi } from 'vitest'
import { act,beats,cases,confirmJoke,decide,endJoke,file,fill,fillFact,follow,fresh,jump,returnToReport,retry,scenesFor,type State } from './game'
import { caseRoute,createStore,menuNote,prefix,recover,unfinished,saveCase,shouldNotify } from './save'
import { beginCase,finish,loadRun,start,type Entry } from './journey'
import catalog from '../data/catalog.json'

const entries=catalog as Entry[]
const first={...cases.find(c=>c.id==='ox-gores-ox')!,version:'new'}
function mockStore() {
  const values=new Map<string,string>()
  const storage={
    getItem:(key:string)=>values.get(key)??null,
    setItem:(key:string,text:string)=>values.set(key,text)
  }
  return {values,storage,store:createStore(()=>storage as unknown as Storage)}
}

test('從頭、再審、接著審和跳到指定位置',()=>{
  const {values,store}=mockStore()
  for (const source of cases) {
    const c={...source,version:'new'}
    const stamps=new Map<string,boolean[]>()
    const route=caseRoute('jump',c.id+'/start')
    expect(route).toMatchObject({testing:false,fromLab:true,position:''})
    const s=jump(c,'win')
    returnToReport(s)
    const real=saveCase(c,s,null,entries,stamps,route.testing,false)
    expect(real.stamped).toBe(true)
    expect(stamps.get(c.id)).toHaveLength(3)
    store.write(c.id,real.progress,route.testing)
    expect(values.has(prefix+c.id)).toBe(true)
    const before=new Map(values)
    for(const pos of ['clues','verdict','win','wrong:x:0','trial:1']) {
      const testRoute=caseRoute('jump',c.id+'/'+pos)
      expect(testRoute.testing).toBe(true)
      const trial=saveCase(c,s,null,entries,new Map(),testRoute.testing,false)
      expect(trial.stamped).toBe(false)
      store.write(c.id,trial.progress,testRoute.testing)
    }
    expect(values).toEqual(before)
    expect(caseRoute('replay',c.id)).toMatchObject({testing:false,fromLab:false,resume:false})
    expect(caseRoute('resume',c.id).resume).toBe(true)
  }
})

test('只在首次開始和演出抵達結果頁時通知',()=>{
  expect(shouldNotify('story','play',false,false,false)).toBe(true)
  expect(shouldNotify('story','play',true,false,false)).toBe(false)
  expect(shouldNotify('acting','result',true,false,false)).toBe(true)
  for(const phase of ['story','play','acting','result']) {
    expect(shouldNotify(phase,phase,false,false,false)).toBe(false)
  }
  expect(shouldNotify('acting','result',true,true,false)).toBe(false)
  expect(shouldNotify('story','play',false,false,true)).toBe(false)
})

test('試玩離譜判決不寫入，演一半接回判決頁',()=>{
  const setItem=vi.fn()
  vi.stubGlobal('localStorage',{getItem:()=>null,setItem})
  try {
    const s=jump(first,'verdict')
    const joke=first.jokes![0]
    s.verdict=Object.fromEntries(first.slots.map(([key],i)=>[key,first.solutions[0][i]]))
    for(const [key,value] of Object.entries(joke.match)) s.verdict[key]=[value].flat()[0]
    s.jokePending=JSON.stringify(joke.match)
    confirmJoke(first,s)
    const restored=recover(first,s,'old')
    endJoke(first,s,false)
    expect(restored.state).toEqual(s)
    expect(setItem).not.toHaveBeenCalled()
    const real=structuredClone(s)
    real.jokeCurrent=JSON.stringify(joke.match)
    endJoke(first,real)
    expect(setItem).toHaveBeenCalledWith(prefix+'jokes:'+first.id,expect.any(String))
  } finally { vi.unstubAllGlobals() }
})

test('開場、開始審、演出、結果、重審',()=>{
  const s=fresh(first)
  s.storyLines=1
  expect(unfinished(s)).toBe(false)
  s.phase='play'
  expect(unfinished({state:s})).toBe(true)
  const acting=jump(first,'win')
  expect(unfinished(acting)).toBe(true)
  returnToReport(acting)
  expect(unfinished(acting)).toBe(false)
  retry(first,acting)
  expect(unfinished(acting)).toBe(true)
  expect(unfinished({state:{phase:'play'}})).toBe(false)
})

test('舊版能接著審，失效的字卡、填格、證人與畫面才重開',()=>{
  const s=jump(first,'verdict')
  expect(recover(first,s,'old')).toEqual({state:s,changed:false})
  const witness=Object.keys(first.targets)[0]
  const removed={...first,cast:first.cast.filter(member=>member.id!==witness)}
  expect(recover(removed,{...s,target:witness},'old').changed).toBe(true)
  for(const bad of [{cards:['missing']},{facts:['missing']},{target:'missing'},{tab:'missing'},
    {verdict:{law:'missing'}},{items:['missing']},{times:{'ask/missing':1}},{moods:{missing:'calm'}}]) {
    expect(recover(first,{...s,...bad},'old')).toEqual({state:fresh(first),changed:true})
    expect(recover(first,{...s,...bad},'new').changed).toBe(false)
  }
})

test('存取被拒或空間不足時保留本頁進度，試玩優先顯示試玩提示',()=>{
  const {store,storage}=mockStore()
  expect(menuNote(false,store.failed)).toBe('進度會自動存在這台裝置。')
  vi.spyOn(storage,'setItem').mockImplementation(()=>{throw Error('quota')})
  expect(store.write('days',{day:1})).toBe(false)
  expect(store.read('days')).toEqual({day:1})
  expect(menuNote(false,store.failed)).toBe('這個瀏覽器不讓網頁存檔，關掉就會不見。')
  expect(menuNote(true,store.failed)).toBe('這是試玩，不會存。')
  const blocked=createStore(()=>{throw Error('blocked')})
  expect(blocked.read('days')).toBeNull()
  expect(blocked.write('days',{})).toBe(false)
})

test('半截資料和另一分頁更新',()=>{
  const {store,values}=mockStore()
  store.write('days',start('days'))
  values.set(prefix+'days','{"day":')
  expect(store.read('days')).toBeNull()
  for(const raw of [null,[],{},false,{phase:'play'},{...fresh(first),dialogue:null},{...fresh(first),times:[]}]) {
    expect(recover(first,raw).state).toEqual(fresh(first))
  }
  expect(loadRun({...start('days'),lastCase:'yes'},'days',entries)).toBeNull()
})

for(const mode of ['days','endless'] as const) test(mode+'換版保留已審紀錄',()=>{
  const run=start(mode,true)
  beginCase(run,entries)
  finish(run,{marks:[true,false,true],rank:0,testimony:''},entries)
  beginCase(run,entries)
  const c={...cases.find(c=>c.id===run.id)!,version:'new'}
  run.version='old'
  run.state={...fresh(c),phase:'play',target:'removed'}
  const loaded=loadRun(structuredClone(run),mode,entries)!
  const restored=recover(c,loaded.state,loaded.version)
  expect(restored.changed).toBe(true)
  expect(loaded).toEqual(run)
  const before=structuredClone(loaded)
  saveCase(c,restored.state,loaded,entries,new Map(),false,restored.changed)
  expect(loaded).toEqual({...before,version:c.version,state:fresh(c),changed:true})
  expect(loadRun(structuredClone(loaded),mode,entries)).toEqual(loaded)
})

test('跳到某一天只在試玩中計分，真正的行程和章都保留',()=>{
  const {store,values}=mockStore()
  const run=start('days',true)
  beginCase(run,entries)
  store.write('days',run)
  const saved=new Map(values)
  const preview=structuredClone(run)
  const stamps=new Map<string,boolean[]>()
  const s=jump(first,'win')
  returnToReport(s)
  const result=saveCase(first,s,preview,entries,stamps,true,false)
  store.write('days',preview,true)
  expect(preview.count).toBe(1)
  expect(result.stamped).toBe(false)
  expect(stamps.size).toBe(0)
  expect(values).toEqual(saved)
  expect(loadRun(store.read('days'),'days',entries)).toEqual(run)
})

for(const source of cases) test(source.title+'逐步存讀',()=>{
  const c={...source,version:'new'}
  const {store}=mockStore()
  function roundTrip(s:State) {
    store.write(c.id,{version:c.version,state:s})
    const saved=store.read(c.id)
    expect(recover(c,saved.state,saved.version).state).toEqual(s)
  }
  const s=fresh(c)
  roundTrip(s)
  for(let i=1;i<=c.story.length;i++) {
    s.storyLines=i
    roundTrip(s)
  }
  s.phase='play'
  roundTrip(s)
  for(const verb of Object.keys(c.verbs).filter(v=>v!=='show')) {
    for(const target of Object.keys(c.targets)) {
      s.target=target
      roundTrip(s)
      const options=beats(c.scene[verb][target] as Parameters<typeof beats>[0],s.truth)
      for(const _ of options) {
        act(c,s,verb,target)
        roundTrip(s)
      }
    }
  }
  for(const id of Object.keys(c.follow)) {
    follow(c,s,id)
    roundTrip(s)
  }
  for(const item of s.items) {
    s.verb='show'
    s.choosing=true
    roundTrip(s)
    s.choosing=false
    s.item=item
    act(c,s,'show',s.target,item)
    roundTrip(s)
  }
  s.tab='facts'
  for(const [i,reading] of c.correct.entries()) {
    fillFact(s,s.cards.find(id=>c.cards[id].reads[i]===reading)!)
    roundTrip(s)
  }
  file(c,s)
  roundTrip(s)
  for(const choice of c.solutions[0]) {
    fill(c,s,choice)
    roundTrip(s)
  }
  decide(c,s,true)
  roundTrip(s)
  if(s.jokePending) Object.assign(s,jump(c,'win'))
  expect(s.phase).toBe('acting')
  expect(scenesFor(c,s).length).toBeGreaterThan(0)
  roundTrip(s)
  returnToReport(s)
  roundTrip(s)
  for(const position of ['clues','verdict','win',...Object.keys(c.next).map(key=>'wrong:'+key+':0'),
    ...c.swaps.flatMap((swap,i)=>swap.ending?['trial:'+i]:[])]) roundTrip(jump(c,position))
})
