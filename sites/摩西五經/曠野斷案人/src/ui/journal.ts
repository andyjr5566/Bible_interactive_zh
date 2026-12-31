import type catalog from '../data/catalog.json'
import { jokesOf,titlesOf } from '../engine/collection'
import { button,total,lawLink } from './pages'
import { scroll } from './paper'

type Cases=typeof catalog
function escape(text:string) {
  return text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
}

export function historyPage(stamps:Map<string,boolean[]>,partial:Cases,read:(key:string)=>unknown,cases:Cases) {
  const pending=partial.length?'<h3 class="pending-title">審到一半</h3>'+partial.map(c=>
    '<article><h3>'+c.title+'</h3><nav>'+button('resume','接著審',c.id)+'</nav></article>').join(''):''
  const index=new Map(cases.map(c=>[c.id,c]))
  const laws=new Set<string>()
  let titleCount=0,jokeCount=0,marksCount=0
  const rows=[...stamps].reverse().map(([id,marks])=>{
    const c=index.get(id)
    if (!c) return ''
    index.delete(id)
    laws.add(c.law)
    marksCount+=marks.filter(Boolean).length
    const seals=c.stamps.map(([title,description],i)=>'<div class="skin-seal '+(marks[i]?['eye','law','squint'][i]:'')+
      '">'+(marks[i]?title:'')+'<small>'+description+'</small></div>').join('')
    let collection=''
    if (c.tone!=='莊重') {
      const titles=titlesOf(read('titles:'+id),c.titles).slice(0,c.titleCount)
      const jokes=jokesOf(read('jokes:'+id)).slice(0,c.jokeCount)
      titleCount+=titles.length
      jokeCount+=jokes.length
      const lines=jokes.map(text=>'<p>'+escape(text)+'</p>')
      const more=lines.length>3?'<div hidden>'+lines.slice(3).join('')+'</div>'+button('moreJokes','全部打開',id):''
      collection=`<h4>稱號</h4><p class="titles">${titles.map(title=>'<span>'+title+'</span>').join('')+
          '<span class="blank" aria-label="還沒拿到">？</span>'.repeat(Math.max(0,c.titleCount-titles.length))}</p>
        <h4>離譜判決</h4>${lines.slice(0,3).join('')}${more}
        <small>這一案藏了 ${c.jokeCount} 種，你拼出 ${jokes.length} 種</small>`
    }
    return `<article><h3>${c.title}</h3><small>${c.ref}</small><div class="stamps">${seals}</div>
      ${collection}
      <nav>${button('replay','再審一次',id)}${button('journalAccount','案件始末',id)}${lawLink(c.law)}</nav>
      <section class="journal-account" hidden></section></article>`
  })
  for (const c of partial) index.delete(c.id)
  const remaining=index.size?'<p>還有 '+index.size+' 件沒遇到。</p>':''
  const counts=`<div class="journal-counts"><span>章 <b>${marksCount}／${cases.length*3}</b></span>
    <span>離譜判決 <b>${jokeCount} 種</b></span><span>稱號 <b>${titleCount} 個</b></span>
    <span>律法 <b>${laws.size} 條</b></span></div>`
  return scroll('<h2>審案簿</h2>'+counts+total(stamps)+pending+rows.join('')+remaining,button('home','回主畫面'))
}
