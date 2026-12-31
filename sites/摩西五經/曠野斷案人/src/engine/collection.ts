import { score,type Case,type State } from './game'
import type { createStore } from './save'

type Store=Pick<ReturnType<typeof createStore>,'read'|'write'>
export function titlesOf(value:unknown,allowed:string[]) {
  return Array.isArray(value)?[...new Set(value.filter(title=>allowed.includes(title)))]:[]
}

export function collectTitle(c:Case,s:State,testing:boolean,store:Store) {
  if (testing || c.tone==='莊重' || s.phase!=='result' || s.next || s.original) return false
  const title=score(c,s).title
  if (!title) return false
  const key='titles:'+c.id
  const titles=titlesOf(store.read(key),c.titles)
  if (titles.includes(title)) return false
  return store.write(key,[...titles,title])
}

export function jokesOf(value:unknown) {
  const jokes=new Map<string,string>()
  if (Array.isArray(value)) for (const item of value) {
    if (typeof item?.key==='string' && item.key && typeof item.text==='string' && item.text.trim()) {
      jokes.set(item.key,item.text)
    }
  }
  return [...jokes.values()]
}
