import { endingFor, score, hasDifferentReading, type Case, type State } from '../engine/game'

const roles:Record<string,string> = {
  pick:'skin-main',chooseLeader:'skin-main',sendLeaders:'skin-main',drink:'skin-main',listen:'skin-main',removeLeader:'skin-tag',
  days:'skin-main', endless:'skin-quiet', advance:'skin-main',
  guide:'skin-verb folder-button', finishGuide:'skin-quiet',
  target:'skin-tag', verb:'skin-verb', item:'skin-verb', fact:'skin-shard', fill:'skin-shard',
  factSlot:'skin-question', useLaw:'skin-law', goFacts:'skin-main', slot:'skin-slot', folder:'skin-verb folder-button', sound:'skin-verb', wide:'skin-verb', tab:'skin-ribbon', follow:'follow',
  menu:'skin-verb', begin:'skin-main',  trial:'skin-main', file:'skin-main', judge:'skin-main', next:'skin-main', confirmJoke:'skin-main', cancelJoke:'skin-quiet'
}
export function button(action:string,label:string,id='',selected=false,disabled=false) {
  return `<button data-action="${action}" data-id="${id}" class="${roles[action]??'skin-quiet'} ${selected?'selected':''}" ${action==='swap'?`aria-pressed="${selected}"`:''} ${disabled?'disabled':''}>${label}</button>`
}
export function words(s:State,text:string) {
  return text.replace(/{([^|]+)\|([^}]+)}([，。！？、；：」』]*)/g,(_,label,id,punctuation)=>
    '<span class="joined">'+button('follow',label,id,s.asked.includes(id))+punctuation+'</span>')
}
export function actor(c:Case,who:string) {
  if (!who || who==='你') return
  return c.cast.find(m=>m.name===who) ?? c.cast.find(m=>c.targets[m.id]?.endsWith(who))
}

function ribbon(c:Case,who:string) {
  if (!who) return ''
  const look = who===c.crowdName ? undefined : actor(c,who)?.look
  const color = look?.kind==='person' ? look.robe : look?.kind==='animal' ? look.coat : '#e4b88a'
  const channels = color.slice(1).match(/../g)!.map(hex=>{
    const value = parseInt(hex,16)/255
    return value<=.04045 ? value/12.92 : ((value+.055)/1.055)**2.4
  })
  const luminance = channels[0]*.2126+channels[1]*.7152+channels[2]*.0722
  const ink = luminance>=.179 ? '#000' : '#fff'
  return `<strong class="skin-speaker" style="--robe:${color};color:${ink}">${who}</strong>`
}

export function lines(c:Case,s:State,dialogue:State['dialogue']) {
  return dialogue.map(([who,text])=>`<p>${ribbon(c,who)}${words(s,text)}</p>`).join('')
}
export function options(c:Case,s:State) {
  const [slot,choices]=c.slots[s.slotOn]
  const swap=s.original && c.swaps[s.swap]
  if(slot!=='who'||!swap||!swap.names&&!swap.omit) return choices
  return Object.fromEntries(Object.entries(choices).filter(([id])=>!swap.omit?.includes(id))
    .map(([id,label])=>[id,swap.names?.[id]??label]))
}
function sentence(template:string,values:string[],index:number,action:string,wrong:string[] = []) {
  return '<div class="sentence">'+template.replace(/([^{}，。！？、；：」』]*)\{(\d+)\}([，。！？、；：」』]*)/g,(_,before,id,after)=>
    '<span class="joined">'+before+button(action,values[id]?'<span class="skin-shard">'+values[id]+'</span>':'？',id,+id===index).replace('class="','class="'+(wrong.includes(String(id))?'wrong ':''))+after+'</span>')+'</div>'
}
function summary(c:Case,s:State) {
  const changed = s.filed.filter((id,i)=>id!==c.correct[i]).length
  const count = ['零','一','兩','三'][changed] ?? changed
  const happened=s.original && c.swaps[s.swap].happened
  const opening = (happened || c.happened+'。')+(s.original ? '這次換了'+count+'件事：' : '亞倫寫好了：')
  const facts = s.filed.map((id,i)=>{
    const text = c.readings[id].text
    return s.original && id!==c.correct[i] ? '<strong class="difference">'+text+'</strong>' : text
  })
  return opening+facts.join('，')+'。'
}

export function folder(c:Case,s:State) {
  const tabs = [['facts','查明'],['law','律法卷'],['verdict','判決']]
  const nav = '<nav>'+tabs.map(([id,label])=>button('tab',label,id,id===s.tab)).join('')+button('close',s.original?'不審了':'收起')+'</nav>'
  let content = '', footer = '', reply = ''
  const review = s.verdictSaid?.find(line=>line[2]?.review!==undefined)?.[2]?.review
  const back = s.factFlags.length ? button('goFacts','回去改〈查明〉','facts',true) :
    review===undefined ? '' : button('goFacts','回去看〈查明〉',String(review),true)
  // 同一個人接連說話，只在第一句掛名牌
  const say = (rows:State['dialogue']) => rows.reduce((html,[who,text],i)=>html+lines(c,s,[[i && rows[i-1][0]===who?'':who,text]]),'')
  const answer = (text:string) => text ? '<div class="reply" role="alert">'+text+'</div>' : ''
  if (s.tab==='facts' && !s.original) {
    const wrong=new Set(s.factFlags)
    const grouped=Object.entries(s.cards.reduce((groups,id)=>{(groups[c.cards[id].from]??=[]).push(id);return groups},{} as Record<string,string[]>))
    content = '<div class="fact-layout"><div class="fact-rows">'+c.questions.map((question,i)=>
      button('factSlot',`<span>${question}</span><span class="skin-slot ${i===s.factOn?'selected':''}">${s.facts[i]?c.cards[s.facts[i]].text:'選一張字卡'}</span>`,String(i))
        .replace('class="','class="fact-row '+(wrong.has(i)?'wrong ':''))+
      (wrong.has(i)&&!s.factSaid?`<p class="doubt">${c.doubts[i][0]}${hasDifferentReading(c,s,i)?'':' '+c.doubts[i][1]}</p>`:'')).join('')+'</div>'+ 
      '<div class="tray">'+grouped.map(([from,ids])=>`<div class="card-group"><b>${from==='你'?'你看到、摸到的':from+'說'}</b>${ids.map(id=>button('fact',c.cards[id].text,id,s.facts[s.factOn]===id)).join('')}</div>`).join('')+'</div>'
    content += '</div>'
    footer = button('file','就這樣寫下來','',true,!s.facts.every(Boolean))
    reply = say(s.factSaid??[])
  } else if (s.tab==='facts') {
    content=''
  } else if (s.tab==='law') {
    content = '<div class="laws"><p>'+(s.filed.length?summary(c,s)+'<br>哪一條說的是這件事？'+c.lawAsk:c.lawNote)+'</p>'+
      Object.entries(c.laws).filter(([id])=>Object.hasOwn(c.slots[0][1],id)).map(([id,law])=>{
        const text = law.marks.reduce((t,k)=>t.replace(k,'<mark>'+k+'</mark>'),law.text)
        const fullRef = `${law.book ?? c.book} ${law.ref.replace(/^[^ ]+ /, '')}`
        const card = `<small>${fullRef}</small><b>${law.use}</b><span>${text}</span>`
        if (!s.filed.length) return `<article>${card}</article>`
        const selected = s.verdict[c.slots[0][0]]===id
        const wrong = selected && !!s.verdictSaid && (s.factFlags.length || s.flags.includes(c.slots[0][0]))
        const choice = button('useLaw',card,id,selected)
        return wrong ? (s.factFlags.length?choice:choice.replace('class="','class="wrong '))+answer(say(s.verdictSaid!)+back) : choice
      }).join('')+'</div>'
  } else if (!s.filed.length) {
    content = '<p>先寫下事情經過，才能判。</p>'+button('goFacts','去查明','facts')
  } else {
    const law = c.laws[s.verdict[c.slots[0][0]]]
    content = sentence(c.verdictSentence,c.slots.map(([key,names])=>key==='who' && s.original && c.swaps[s.swap].names?.[s.verdict[key]] || names[s.verdict[key]]),s.slotOn,'slot',s.flags.map(key=>String(c.slots.findIndex(([slot])=>slot===key))))+
      '<div class="tray">'+Object.entries(options(c,s)).map(([id,label])=>
        button('fill',label+(s.slotOn===0?'<small>'+c.laws[id].use+'</small>':''),id,s.verdict[c.slots[s.slotOn][0]]===id)).join('')+'</div>' 
    footer = s.jokePending ? '<div class="joke-choice">'+button('confirmJoke','就這樣判！','',true)+button('cancelJoke','我再想想')+'</div>' : button('judge','宣判','',true,c.slots.some(([key])=>!s.verdict[key]))
    reply = s.jokePending ? say([['亞倫','「'+c.verdictSentence.replace(/{(\d+)}/g,(_,i)=>c.slots[+i][1][s.verdict[c.slots[+i][0]]])+'」'],['亞倫',c.jokeCommon?.ask[s.jokeAskIndex%c.jokeCommon.ask.length]??'']]) : say(s.verdictSaid??[])
    if(s.jokePending&&c.tone==='莊重') reply=say([['亞倫','這樣判，你確定嗎？']])
    if (law) content += '<p>'+law.text+'</p>'
    if (reply && !s.jokePending) reply += back
  }
  if (s.tab==='facts') {
    content = s.original ? '<p>'+summary(c,s)+'</p>' :
      (answer(reply)||'<p>每一題，挑一張你信的字卡。</p>')+content
    if (s.original) footer = ''
  } else if (s.tab==='verdict' && s.filed.length) {
    content = (s.original?'<p>'+summary(c,s)+'</p>':'')+
      (answer(reply)||'<p>你要怎麼判？點一格，再選要填的。</p>')+content
  }
  return nav+'<section>'+content+'</section>'+footer
}
function factsText(c:Case,facts:string[]) {
  return facts.map(id=>'<b>'+c.readings[id].text+'</b>').join('，')
}
export function about() {
  return `<h2 class="skin-banner about-banner">關於這個遊戲</h2>
    <p>人物、對話、案情和排隊人數是編的。經文照《和合本》，判法照經文。</p>
    <p>出埃及記第 18 章寫摩西從早到晚替百姓審案，第 21、22 章寫到牲畜的律法。遊戲把這幾段放在一起。</p>
    <a class="skin-quiet" href="../律法地圖/" target="_blank" rel="noopener">想讀完整的律法：摩西五經的律法 ↗</a>`
}
export function account(c:Case) {
  return `<h2 class="skin-banner about-banner">案件始末</h2>
    <ol class="account">${c.account.events.map(([when,what])=>`<li><b>${when}</b><span>${what}</span></li>`).join('')}</ol>
    <p class="account-point">${c.account.point}</p>`
}
export function total(stamps:Map<string,boolean[]>) {
  const n = [...stamps.values()].flat().filter(Boolean).length
  const title = n<3?'剛坐下來的人':n<6?'聽得出謊話的人':'百姓願意排隊等的人'
  return `<p class="total-stamps"><b>${title}</b></p>`
}
export function lawLink(id:string) {
  return '<a class="skin-quiet" target="_blank" rel="noopener" aria-label="讀這一條律法，另開網頁" href="../律法地圖/#/law/'+id+'">讀這一條律法 ↗</a>'
}
export function result(c:Case,s:State,stopped=0,newTitle=false) {
  const actions = button('about','關於這個遊戲')+'<nav>'+button('home','回主畫面')+'</nav>'
  const solemn=c.tone==='莊重'
  const streak=stopped&&!solemn?'<p>連對停在 '+stopped+' 件。</p>':''
  const wrong = endingFor(c,s)
  if (wrong) {
    const written = s.filed.some((id,i)=>id!==c.correct[i]) ? '<p>你寫的：'+factsText(c,s.filed)+'</p>' : ''
    const verdict = c.verdictSentence.replace(/{(\d+)}/g,(_,i)=>{
      const [key,names] = c.slots[i]
      return names[s.verdict[key]]
    })
    return `${solemn?'':'<div class="newsline"><h2 class="skin-banner">營地快報</h2><p>'+wrong.news+'</p></div>'}${streak}
      <h3>這一案沒判對</h3>${written}<p>你判的：${verdict}</p>
      <h3>隔天早上</h3>${lines(c,s,wrong.scenes.at(-1)?.lines??[])}
      ${actions}`
  }
  const report = score(c,s)
  const seals=c.stamps.map(([title],i)=>`<div class="skin-seal ${report.marks[i]?'earned '+['eye','law','squint'][i]:''}">${title}<small>${report.marks[i]?c.stamps[i][1]:report.missing[i]}</small></div>`).join('')
  const selected=c.swaps[s.swap]
  const link=lawLink(selected?.link??c.law)
  if(solemn){
    const law=selected&&c.laws[selected.law]
    const choice=selected&&law?`<h3>如果當時……</h3>
      <div class="tray">${c.swaps.map(({label},i)=>button('swap',label,String(i),s.swap===i)).join('')}</div>
      <div class="ruling"><p>${selected.decision}</p><p>${law.text}（${law.ref}）</p></div>
      ${selected.ending?button('trial','用這個情況再審一次'):''}
      ${selected.ending&&s.completed.includes(selected.truth)?'<b>審過了</b>':''}`:''
    return `<div class="stamps">${seals}</div>${choice}${report.title?'<p>'+report.title+'</p>':''}${link}${actions}`
  }
  let jokes:{key:string,text:string}[]=[]
  try {
    const saved=JSON.parse(localStorage.getItem('wilderness-judge:jokes:'+c.id)??'[]')
    if(Array.isArray(saved)) jokes=saved.filter(item=>item&&typeof item.key==='string'&&typeof item.text==='string')
  } catch { jokes=[] }
  const recent=jokes.at(-1)?.text
  const jokeLine=`離譜判決：${jokes.length} 種（這一案藏了 ${c.jokes?.length??0} 種${jokes.length?'':'，亂拼看看'}）`
  const {facts,law:id,decision,ending,truth} = selected
  const law = c.laws[id]
  const changed = factsText(c,facts)
  return `<div class="newsline"><h2 class="skin-banner">營地快報</h2><p>${c.success.news}</p></div>${streak}
    <div class="stamps">${seals}</div>

    <h3>如果當時……</h3>
    <div class="tray">${c.swaps.map(({label},i)=>button('swap',label,String(i),s.swap===i)).join('')}</div>
    <p>${changed}</p><div class="ruling"><p>${decision}</p><p>${law.text}（${law.ref}）</p></div>
    ${ending?button('trial','用這個情況再審一次'):''}
    ${ending && s.completed.includes(truth)?'<b>審過了</b><p>'+ending.news+'</p>':''}
    <h3>今天的成績單</h3>
    <p>稱號：<b>${report.title}</b>${newTitle?' <small>收進審案簿</small>':''}<br>${report.text?'最離譜的證詞：'+report.speaker+'「'+report.text.replace(/「/g,'『').replace(/」/g,'』')+'」<br>':''}
    ${c.counts[0]}：${report.count} 次<br>${c.counts[1]}：${s.stuck} 次<br>${jokeLine}${recent?'<small>最近一句：'+recent+'</small>':''}</p>
    ${link} ${actions}`
}
