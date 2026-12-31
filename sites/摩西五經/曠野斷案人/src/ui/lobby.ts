import catalog from '../data/catalog.json'
import plans from '../data/journey.json'
import { candidates,last } from '../engine/finale'
import { position,today,type Run,type Report,type Entry } from '../engine/journey'
import { button,total,about,lawLink } from './pages'
import { scroll } from './paper'
import { soundOn } from '../sound'
import { storyPaper } from './story'

export const lab=['localhost','127.0.0.1'].includes(location.hostname) ||
  !!document.querySelector('meta[name=lab][content=on]')
export const entries=catalog.filter(c=>lab || c.status==='ready') as (Entry & typeof catalog[number])[]
export const names=['第一天','第二天','第三天']
export const number=['零','一','二','三']
export function label(run:Run) {
  if (run.lastCase) return '最後一案'
  const {piece,within}=position(run)
  return run.mode==='days'?names[run.day]+'・第'+number[within]+'件':'第 '+piece+' 件'
}
export function home(days:Run|null,endless:Run|null,unlocked:boolean,played:boolean,expanded:boolean) {
  const verse=plans.openingVerse
  const active=days && days.phase!=='total'
  const caption=active?'接著審・'+(days.phase==='finale'?'隔天早上':label(days).replace('・','')):days?'再來三天，案子會不一樣':'三天，'+(last(entries)?'八':'七')+'個案子'
  const second=!unlocked?'審完三天才開放':endless?.count?
    '已經審了 '+endless.count+' 件・最多連對 '+endless.peak+' 件':'案子一直來，看你能連對幾件'
  return '<h1 class="skin-title" aria-label="曠野斷案人"></h1>'+
    '<div class="skin-hide"><p>'+verse.text+'<small>'+verse.ref+'</small></p></div>'+
    '<div class="modes"><div>'+button('days','一般模式')+'<small>'+caption+'</small></div>'+
    (active?button('resetDays','從第一天重來'):'')+
    '<div>'+button('endless','無盡模式')+'<small>'+second+'</small></div></div>'+
    (expanded?'<div class="locked">葉忒羅還沒來，案子會多到審不完。'+button('unlock','我玩過了，直接開')+'</div>':'')+
    '<nav>'+(played?button('cases','審過的案子'):'')+button('sound','聲音'+(soundOn()?'開':'關'))+
    button('about','關於這個遊戲')+(lab?button('lab','試玩間'):'')+'</nav>'
}
export function information() {
  return scroll(about()+button('tutorial','再看一次教學'),button('back','回去'))
}
export function historyPage(stamps:Map<string,boolean[]>,partial:typeof entries=[]) {
  const pending=partial.length?'<h3 class="pending-title">審到一半</h3>'+partial.map(c=>
    '<article><h3>'+c.title+'</h3><nav>'+button('resume','接著審',c.id)+'</nav></article>').join(''):''
  const rows=[...stamps].reverse().map(([id,marks])=>{
    const c=entries.find(c=>c.id===id)!
    const seals=c.stamps.map(([title,description],i)=>'<div class="skin-seal '+(marks[i]?['eye','law','squint'][i]:'')+
      '">'+title+'<small>'+description+'</small></div>').join('')
    return '<article><h3>'+c.title+'</h3><small>'+c.ref+'</small><div class="stamps">'+seals+'</div><nav>'+
      button('replay','再審一次',id)+lawLink(c.law)+'</nav></article>'
  })
  return scroll('<h2>審過的案子</h2>'+pending+total(stamps)+rows.join(''),button('home','回主畫面'))
}
export function labPage() {
  const jumps=names.flatMap((day,i)=>[button('visit',day+'早上',i+':morning'),button('visit',day+'日落',i+':sunset')])
  return scroll('<h2>試玩間</h2><div class="filters"><input aria-label="找案子" placeholder="找案子">'+
    ['全部','試做中','可以玩'].map((v,i)=>button('filter',v,['','draft','ready'][i],!i)).join('')+'</div>'+
    '<h3>跳到</h3><div class="tray">'+jumps.join('')+
    button('visit','無盡第 3 件日落','0:endless')+'</div><div class="tray">'+
    [1,2,6,7,9,11].map(n=>button('visit','葉忒羅第 '+n+' 拍','2:finale:'+n)).join('')+'</div><div class="rows"></div>',
    button('clear','清掉全部進度')+button('home','回主畫面'))
}
export type LabData=Record<string,{endings:{key:string,index:number,label:string}[],trials:number[]}>
export function labRows(query:string,status:string,data:LabData) {
  return entries.slice().reverse().filter(c=>(!status || c.status===status) &&
    [c.id,c.ref,c.law,c.number,c.title].some(t=>t.toLowerCase().includes(query.trim().toLowerCase()))).map(c=>{
    const {endings,trials}=data[c.id]
    const previous=entries.find(e=>e.id===c.follows)
    const go=(pos:string,title:string)=>button('jump',title,c.id+'/'+pos)
    return '<article><h3>'+c.number+'　'+c.title+'</h3><small>'+c.ref+'・'+(c.status==='draft'?'試做中':'可以玩')+
      '・'+(c.size==='short'?'短':'一般')+(previous?'・續'+previous.title:'')+'</small><div class="tray">'+
      go('start','從頭')+go('clues','線索都有了')+go('verdict','該判了')+go('win','判對的結局')+
      endings.map((e,i)=>{
        const same=endings.filter(other=>other.label===e.label)
        const suffix=same.length>1?' '+(same.indexOf(endings[i])+1):''
        return go('wrong:'+e.key+':'+e.index,e.label+suffix)
      }).join('')+
      trials.map(i=>go('trial:'+i,'如果當時 '+i)).join('')+'</div></article>'
  }).join('') || '<p>找不到這一案</p>'
}
function report(rows:Report[]) {
  const earned=rows.flatMap(r=>r.marks).filter(Boolean).length
  const best=rows.filter(r=>r.testimony).sort((a,b)=>a.rank-b.rank)[0]
  return '<div class="daily-score">拿到 '+earned+'／'+rows.length*3+' 枚章・一次判對 '+rows.filter(r=>r.marks[1]).length+
    ' 件'+(best?'<br>最離譜的證詞　'+best.testimony:'')+'</div>'
}
export function interlude(run:Run) {
  const day=plans.days[run.day]
  const endless=run.mode==='endless'
  const morning=run.phase==='morning'
  const lines=morning?day.morning:endless?
    ['今天審了 3 件。小事首領們辦掉了 '+run.minor+' 件。']:day.sunset
  const label=morning?'開始審':endless?'明天繼續':names[run.day+1]??'隔天早上'
  const extra=run.phase==='sunset'?report(today(run))+(endless?'<small>已審 '+run.count+' 件・連對 '+run.streak+' 件・最多連對 '+run.peak+' 件</small>':''):''
  return {lines,html:storyPaper(lines,run.lines,'advance',label,extra)}
}
export function summary(run:Run) {
  const all=run.reports.length
  const seals=entries[0].stamps.map(([title],i)=>{
    const n=run.reports.filter(r=>r.marks[i]).length
    return '<div class="skin-seal '+(n?'earned '+['eye','law','squint'][i]:'')+'">'+title+'<small>'+all+' 件拿到 '+n+' 枚</small></div>'
  }).join('')
  const sent=candidates(run,entries).filter(p=>run.finale?.chosen.includes(p.id)).map(p=>p.name)
  const said=[...new Set(run.reports.filter(r=>r.testimony).sort((a,b)=>a.rank-b.rank).map(r=>r.testimony))].slice(0,3)
  return scroll('<h2>三天審完了</h2><div class="stamps">'+seals+'</div>'+
    (sent.length?'<p>你派出去的人：<b>'+sent.join('、')+'</b></p>':'')+
    (said.length?'<p class="said">這三天最離譜的證詞</p><ul>'+said.map(t=>'<li>'+t+'</li>').join('')+'</ul>':'')+
    '<p>以後小事他們審，難的才送來給你。<br>無盡模式開放了。</p>',button('endless','無盡模式').replace('skin-quiet','skin-main'))
}
