import { expect,test,vi } from 'vitest'
import catalog from '../data/catalog.json'
import { cases,jump,returnToReport,score } from '../engine/game'
import { collectTitle,jokesOf,titlesOf } from '../engine/collection'
import { createStore,prefix } from '../engine/save'
import { result } from './pages'
import { historyPage } from './journal'

const first=cases.find(c=>c.id==='ox-gores-ox')!
const solemn=cases.find(c=>c.tone==='莊重')!
const book=catalog
const marks=new Map([[first.id,[true,false,true]],[solemn.id,[false,true,false]]])

test('舊進度、試玩、首次收錄、重複取得與清除',()=>{
  const local:Record<string,string>={}
  const store=createStore(()=>({
    ...local,getItem:(key:string)=>local[key]??null,
    setItem:(key:string,value:string)=>{local[key]=value},
    removeItem:(key:string)=>{delete local[key]}
  }) as unknown as Storage)
  const s=jump(first,'win')
  returnToReport(s)
  const key='titles:'+first.id
  expect(store.read(key)).toBeNull()
  expect(historyPage(marks,[],store.read,book)).toContain('aria-label="還沒拿到">？</span>')
  expect(collectTitle(first,s,true,store)).toBe(false)
  expect(collectTitle(solemn,s,false,store)).toBe(false)
  expect(local).toEqual({})
  expect(collectTitle(first,s,false,store)).toBe(true)
  expect(store.read(key)).toEqual([score(first,s).title])
  expect(result(first,s,0,true)).toContain('收進審案簿')
  expect(result(first,s)).not.toContain('收進審案簿')
  expect(collectTitle(first,s,false,store)).toBe(false)
  s.times[first.counter]=3
  collectTitle(first,s,false,store)
  expect(store.read(key)).toHaveLength(2)
  local[prefix+'jokes:'+first.id]='[]'
  store.clear()
  expect(local).toEqual({})
})

test('壞資料、重複收藏與文字跳脫',()=>{
  expect(titlesOf([null,{},first.titles[0],first.titles[0],'亂填'],first.titles)).toEqual([first.titles[0]])
  expect(titlesOf('壞資料',first.titles)).toEqual([])
  expect(jokesOf([null,{}, {key:'a',text:'舊'}, {key:'a',text:'新'}, {key:'b',text:4}])).toEqual(['新'])
  const read=createStore(()=>({getItem:()=>'{'} as unknown as Storage)).read
  expect(read('titles:'+first.id)).toBeNull()
  const page=historyPage(marks,[],()=>[{key:'a',text:'<button>'}],book)
  expect(page).toContain('&lt;button&gt;')
})

test('總數、最近在前、莊重案、未遇過的案子與展開',()=>{
  const read=vi.fn((key:string)=>key.startsWith('titles:')?first.titles.slice(0,2):
    ['甲','乙','丙','丁'].map(text=>({key:text,text})))
  const page=historyPage(marks,[],read,book)
  expect(page).toContain('章 <b>3／'+book.length*3)
  expect(page).toContain('離譜判決 <b>4 種')
  expect(page).toContain('稱號 <b>2 個')
  expect(page).toContain('律法 <b>2 條')
  expect(page).toContain('還有 '+(book.length-2)+' 件沒遇到。')
  expect(page).toContain('<div hidden><p>丁</p></div>')
  expect(page).toContain('全部打開')
  expect(page).toContain('這一案藏了 '+first.jokes!.length+' 種，你拼出 4 種')
  expect(page).not.toContain('沒有')
  expect(page).toContain('href="../律法地圖/#/law/'+first.law+'"')
  expect(page).toContain('data-action="journalAccount"')
  expect(page).not.toContain('data-action="journalAccount" data-id="open-well"')
  const pending=book.filter(c=>c.id==='open-well')
  const partial=historyPage(marks,pending,read,book)
  expect(partial.indexOf('審到一半')).toBeLessThan(partial.indexOf(solemn.title))
  expect(partial).toContain('還有 '+(book.length-3)+' 件沒遇到。')
  expect(partial).toContain('接著審')
  const articles=page.split('<article>')
  expect(articles[1]).toContain(solemn.title)
  expect(articles[1]).not.toMatch(/稱號|離譜判決/)
  expect(articles[2]).toContain(first.title)
  expect(read).toHaveBeenCalledTimes(4)
  for(const c of book) {
    const data=cases.find(row=>row.id===c.id)!
    expect(c.titleCount).toBe(data.tone==='莊重'?0:data.titles.length)
    expect(c.jokeCount).toBe(data.tone==='莊重'?0:data.jokes?.length??0)
    if(!marks.has(c.id)) expect(page).not.toContain(c.title)
  }
  const all=new Map(book.map(c=>[c.id,[true,true,true]]))
  expect(historyPage(all,[],read,book)).not.toContain('沒遇到')
})
