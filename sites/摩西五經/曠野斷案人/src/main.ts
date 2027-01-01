import { enterFinale,move } from './engine/finale'
import { elder,finaleCast,showFinale } from './ui/finale'
import { music, updateMusic, listenForSound } from './music'
import './skin.css'
import './styles.css'
import plans from './data/journey.json'
import { fresh, restore, jump, type Case, type State } from './engine/game'
import { advance, beginCase, loadRun, position, preview, start, today, length, type Run, type Mode } from './engine/journey'
import type { CastMember, CreateStage, Stage, Light } from './scene/contract'
import { createStage as fallback } from './ui/fallbackStage'
import { mount } from './ui/play'
import { createBackMenu } from '@shared/backMenu'
import { collectTitle } from './engine/collection'
import { account,button } from './ui/pages'
import { openPaper,closePaper,scroll } from './ui/paper'
import { tellStory } from './ui/story'
import { home,historyPage,information,interlude,summary,lab,labPage,labRows,entries,label,type LabData } from './ui/lobby'
import { startSound,toggleSound } from './sound'

import { createStore, unfinished, caseRoute, recover, menuNote, changedMessage, saveCase, shouldNotify } from './engine/save'

listenForSound(document)
const store=createStore(()=>localStorage)
const {read,write,clear}=store
const note=()=>menuNote(testing,store.failed)
const main=document.querySelector('main')!
const header=document.querySelector('header')!
const names=document.querySelector<HTMLElement>('#names')!
const aside=document.querySelector('aside')!
const query=new URLSearchParams(location.search)
const check=query.has('check')
function getRun(mode:Mode) {
  return loadRun(read(mode),mode,entries)
}
const stamps=new Map<string,boolean[]>()
function marks(value:unknown):value is boolean[] {
  return Array.isArray(value) && value.length===3 && value.every(v=>typeof v==='boolean')
}
const savedRecord=read('record') as {unlocked?:boolean,played?:unknown[],started?:boolean}|null
let unlocked=savedRecord?.unlocked===true || getRun('days')?.phase==='total'
let started=savedRecord?.started===true || !!getRun('days')
for (const entry of entries) {
  const old=read('stamps:'+entry.id)
  if (marks(old)) stamps.set(entry.id,old)
}
if (Array.isArray(savedRecord?.played)) for (const row of savedRecord.played) {
  if (Array.isArray(row) && entries.some(c=>c.id===row[0]) && marks(row[1])) stamps.set(row[0],row[1])
}
function record() {
  write('record',{unlocked,started,played:[...stamps]})
}

type Loaded=Case & {version:string}
const files=new Map<string,Promise<Loaded>>()
function fetchCase(id:string) {
  const cached=files.get(id)
  if (cached) return cached
  const request=fetch(import.meta.env.BASE_URL+'case-files/'+id+'.json').then(async response=>{
    if (!response.ok) throw Error(id)
    const c=await response.json() as Loaded
    if (c.id!==id || !c.story || !c.cast || !c.account) throw Error(id)
    return c
  }).catch(error=>{files.delete(id);throw error})
  files.set(id,request)
  return request
}

let canvas=document.querySelector('canvas')!
const modules=import.meta.glob<{createStage:CreateStage}>('./scene/index.ts')
const options={base:import.meta.env.BASE_URL}
let stage:Stage|undefined
let list=false
try {
  const scene=query.has('plain')?undefined:await modules['./scene/index.ts']?.()
  if (scene) {
    stage=scene.createStage(canvas,options)
    await stage.setCast(plans.home as CastMember[])
    await stage.ready
  }
} catch {
  stage?.dispose()
  stage=undefined
  list=true
}
if (!stage) {
  const replacement=canvas.cloneNode() as HTMLCanvasElement
  canvas.replaceWith(replacement)
  canvas=replacement
  stage=fallback(canvas,options)
  await stage.setCast(plans.home as CastMember[])
}
const scene=stage as Stage
canvas.classList.add('ready')
if (scene.orbit) (await import('./ui/drag')).enableDrag(canvas,scene)

let dispose=()=>{}
let lifetime=new AbortController()
let run:Run|null=null
let state:State|undefined
let loaded:Loaded|undefined
let direct=''
let expanded=false
let jumpTo=''
let teaching=false
let testing=false
let fromLab=false
let resume=false
let changed=false
let pendingRoute:ReturnType<typeof caseRoute>|undefined
const savedNotice=document.createElement('div')
savedNotice.className='saved-notice'
savedNotice.setAttribute('aria-live','polite')
document.body.append(savedNotice)
let noticeTimer=0
function notifySaved() {
  clearTimeout(noticeTimer)
  savedNotice.textContent='存好了'
  noticeTimer=window.setTimeout(()=>{savedNotice.textContent=''},1500)
}
let previewRun:Run|null=null
let cast='home'
let waiting=0
let pending=Promise.resolve()
function setCast(id:string,members:CastMember[]) {
  pending=pending.then(async()=>{
    if (id && cast===id) return // 空的名字是案子：每一案都要重新擺，不可以跳過
    await scene.setCast(members)
    cast=id
    waiting=-1
  })
  return pending
}
function light(value:Light,n:number) {
  scene.setLight(value)
  if (waiting!==n) scene.setWaiting(n)
  waiting=n
}
function daylight() {
  const p=run && position(run)
  light((p?.light??'dawn') as Light,p?.waiting??12)
}
function saveRun() {
  if (run && !testing) write(run.mode,run)
  if (run && testing) rememberPreview({preview:run})
}
function rememberPreview(value:object) {
  // 頻繁的試玩操作可能遇到瀏覽器限制，仍讓玩家留在當前一拍。
  try { history.replaceState(value,'') } catch {}
}
function save() {
  const c=loaded!
  const s=state!
  const counted=run?.counted
  const {progress,stamped}=saveCase(c,s,run,entries,stamps,testing,changed)
  if (stamped) record()
  if (run && !counted && run.counted) {
    daylight()
    if (run.next) void fetchCase(run.next).catch(()=>{})
  }
  if (run) saveRun()
  else if (testing) rememberPreview({...history.state,trial:s})
  else write(c.id,progress)
  if (store.failed) savedNotice.textContent=''
}
function resetCurrent(r:Run) {
  if (!r.counted) return
  if (r.lastCase) {r.counted=false;return}
  r.count--
  r.reports.pop()
  r.counted=false
  r.next=''
  r.streak=r.stopped || Math.max(0,r.streak-1)
  r.stopped=0
  r.used=r.used.filter(id=>id!==r.id)
  r.previous=r.used.at(-1)??''
}
function next() {
  if (run) {
    advance(run,entries)
    saveRun()
    void render()
  } else go(fromLab?'lab':'cases')
}
function showCase(c:Loaded,s:State) {
  state=s
  loaded=c
  if (direct && !testing) history.replaceState({caseId:c.id,fromLab,resume:true},'')
  let previous=s.phase
  let began=s.phase!=='story'
  let newTitle=false
  function saveStep() {
    save()
    if (previous!=='result' && s.phase==='result') newTitle=collectTitle(c,s,testing,store)
    if (shouldNotify(previous,s.phase,began,testing,store.failed)) notifySaved()
    if (s.phase==='play') began=true
    previous=s.phase
    return newTitle
  }
  const p=run && position(run)
  const teach=teaching || (!testing && (run?run.first && !run.count:!read('guide')))
  teaching=false
  if (check) Object.assign(window,{__game:{stage:scene,state:s,run,music,load,jumpFinale}})
  header.replaceChildren()
  dispose=mount(c,s,scene,list,saveStep,{
    note,testing,notice:changed?changedMessage:'',
    home:()=>go(''),label:run?label(run):'',waiting:run?.mode==='days'?p?.waiting:undefined,
    next:run?.lastCase?'繼續':run?today(run).length===length(run)?'太陽下山了':'下一件':fromLab?'回試玩間':'審案簿',
    advance:next,tutorial,restart:()=>{if(run)resetCurrent(run)},stopped:()=>run?.mode==='endless'?run.stopped:0,teach,light:daylight
  })
}
async function load(saved:string|null) {
  if (!loaded) return
  dispose()
  const c=loaded
  await scene.setCast(c.cast)
  daylight()
  showCase(c,restore(c,saved))
}
function page(content:string,style='result lobby') {
  if (!header.firstChild) header.append(createBackMenu())
  main.className=style
  main.innerHTML=content
  main.hidden=false
  layout()
}
function layout() {
  if (!main.classList.contains('lobby')) return
  if (main.classList.contains('finale')) {
    scene.setInsets({top:header.offsetHeight,left:0,right:0,
      bottom:innerHeight-main.getBoundingClientRect().top,whole:true})
    return
  }
  if (main.classList.contains('lab')) { // 試玩間的紙蓋住整個畫面，後面照平常擺，回去時鏡頭才不會從很遠的地方飛回來
    scene.setInsets({top:header.offsetHeight,left:0,right:0,bottom:0,whole:true})
    return
  }
  const portrait=matchMedia('(max-aspect-ratio:11/10)').matches // 和 styles.css 的直排一致
  const opening=main.classList.contains('open')
  const title=main.querySelector('h1')
  const top=header.offsetHeight
  main.style.setProperty('--top',top+'px')
  scene.setInsets({top:portrait && title?title.getBoundingClientRect().bottom:top,
    left:opening && !portrait?main.offsetWidth:0,
    right:!opening && !portrait && !main.classList.contains('story')?main.offsetWidth:0,
    bottom:portrait || main.classList.contains('story')?innerHeight-main.getBoundingClientRect().top:0,whole:true})
}
window.addEventListener('resize',layout)
function partialCases() {
  return entries.filter(c=>unfinished(read(c.id)??read(c.law)))
}
function showHome() {
  page(home(getRun('days'),getRun('endless'),unlocked,stamps.size>0 || partialCases().length>0,expanded),'open lobby')
}
function showInterlude(r:Run,signal:AbortSignal) {
  if (r.phase==='total') {
    if (!testing) { unlocked=true;record();history.replaceState({summary:true},'') }
    page(summary(r),'result lobby total')
    header.insertAdjacentHTML('beforeend',button('home','回主畫面'))
    return
  }
  const {lines,html}=interlude(r)
  page(html,'story lobby '+r.phase)
  header.insertAdjacentHTML('beforeend',button('home','回主畫面'))
  const paper=main.querySelector<HTMLElement>('.story-paper')!
  const reveal=(n:number)=>{
    r.lines=n
    paper.querySelectorAll('p').forEach((line,i)=>{if(i<n)line.classList.remove('waiting')})
    saveRun()
  }
  paper.onclick=()=>reveal(lines.length)
  void tellStory(r.lines,lines.length,reveal,ms=>new Promise(resolve=>setTimeout(resolve,ms)),
    ()=>!signal.aborted && r.lines<lines.length)
  if (r.phase==='sunset') {
    const {waiting}=position(r)
    light('sunset',waiting)
    const timers=[setTimeout(()=>canvas.classList.add('dim'),2600),setTimeout(()=>{
      light('night',waiting)
      canvas.classList.remove('dim')
    },3200)]
    signal.addEventListener('abort',()=>{
      timers.forEach(clearTimeout)
      canvas.classList.remove('dim')
    })
  }
}
async function render() {
  savedNotice.textContent=''
  lifetime.abort()
  lifetime=new AbortController()
  const {signal}=lifetime
  dispose()
  dispose=()=>{}
  state=undefined
  loaded=undefined
  main.hidden=false
  names.hidden=aside.hidden=true
  header.replaceChildren()
  canvas.style.filter=''
  canvas.style.transition=''
  const staying=run?.phase==='finale' && location.hash==='#days' // 葉忒羅那一段換拍：鏡頭和讓開的路都不收回
  if (!staying) {
    scene.focus(null)
    scene.setAisle(false)
  }
  canvas.dataset.camera=''
  const hash=location.hash.slice(1)
  const entry=hash.startsWith('case-')?entries.find(c=>[c.id,c.law].includes(hash.slice(5))):undefined
  direct=entry?.id??''
  if (!direct && !run && !['','cases',...(lab?['lab']:[])].includes(hash)) {
    history.replaceState(null,'',location.pathname+location.search)
  }
  if (check) Object.assign(window,{__game:{stage:scene,run,music,load,jumpFinale}})
  const id=direct || (run?.phase==='case'?run.id:'')
  const playing=entry??(id?entries.find(c=>c.id===id):undefined)
  updateMusic({started:hash!=='lab'||!lab,speaking:false,folder:false,hush:false,acting:false,
    result:!id,solemn:playing?.tone==='莊重'})
  if (!id) {
    if (run?.phase==='finale') {
      const r=run
      const members=finaleCast(r,entries)
      const f=r.finale!
      const key='finale:'+f.beat+':'+members.map(m=>m.id).join(',')
      await setCast(key+':'+f.arrived+':'+f.waiting,members)
      if (signal.aborted) return
      daylight()
      page('','lobby finale')
      dispose=showFinale(r,entries,scene,layout,(action,id)=>{
        if (signal.aborted) return
        move(r,entries,action,id)
        saveRun()
        void render()
      },note,testing)
      return
    }
    if (run?.phase==='total') {
      await setCast('total',finaleCast(run,entries))
      if (signal.aborted) return
      scene.setAisle(false)
      scene.focus('alone')
    } else if (run?.mode==='days' && run.day===2) await setCast('third',[...plans.home as CastMember[],elder])
    else await setCast('home',plans.home as CastMember[])
    if (signal.aborted) return
    daylight()
    if (run) showInterlude(run,signal)
    else if (hash==='cases') page(historyPage(stamps,partialCases(),read,entries),'result lobby journal')
    else if (hash==='lab' && lab) {
      labData=(await import('./data/lab.json')).default
      if (signal.aborted) return
      page(labPage(),'result lobby lab')
      filter('')
      main.querySelector('input')!.oninput=()=>filter(main.querySelector<HTMLElement>('[data-action=filter].selected')!.dataset.id!)
    } else showHome()
    return
  }
  page(scroll('<p>稍等一下……</p>',button('home','回主畫面')))
  try {
    const c=await fetchCase(id)
    if (signal.aborted) return
    await setCast('',c.cast)
    if (signal.aborted) return
    daylight()
    const old=testing?history.state?.trial:read(id)??read(c.law)
    const saved=run?run.state:old?.state??old
    const version=run?run.version:old?.version
    const restored=recover(c,saved,version)
    changed=!freshStart && (restored.changed || (run?run.changed:old?.changed)===true && restored.state.phase==='story')
    const s=jumpTo?jump(c,jumpTo):freshStart?fresh(c):restored.state
    jumpTo=''
    if (teaching) s.phase='play'
    if (direct && saved && !testing && !teaching && !freshStart && !resume && (s.phase!=='story'||s.storyLines)) {
      page(scroll('<h2>'+c.title+'</h2>',button('continueCase','接著審')+button('startCase','從頭審')+button('home','回主畫面')))
      loaded=c
      state=s
    } else showCase(c,s)
    freshStart=false
  } catch (error) {
    if (signal.aborted) return
    console.error(error)
    page(scroll('<p>這一案沒有送到，再試一次</p>',button('reload','再試一次')+button('home','回主畫面')))
  }
}
let labData:LabData
function filter(status:string) {
  for (const b of main.querySelectorAll<HTMLElement>('[data-action=filter]')) b.classList.toggle('selected',b.dataset.id===status)
  main.querySelector('.rows')!.innerHTML=labRows(main.querySelector('input')!.value,status,labData)
}
let freshStart=false
function go(hash:string) {
  if (location.hash.slice(1)===hash) {
    history.replaceState(null,'')
    route()
  } else location.hash=hash
}
function jumpFinale(beat:number,part=0,waiting=false) {
  const r=preview(2,true,entries)
  enterFinale(r,entries,beat)
  r.finale!.part=part
  r.finale!.waiting=waiting||beat===6
  r.finale!.arrived=beat===2
  previewRun=r
  go('days')
}
function tutorial() {
  teaching=true
  freshStart=true
  jumpTo='start'
  go('case-'+plans.first)
}
function route() {
  const hash=location.hash.slice(1)
  expanded=false
  run=null
  const selected=pendingRoute??history.state
  // 試玩間的〈從頭〉就是從頭，不再問要不要接著審。
  freshStart=teaching || !!pendingRoute?.fromLab && !pendingRoute.testing
  pendingRoute=undefined
  if (!teaching) jumpTo=''
  const directRoute=selected?.caseId && hash==='case-'+selected.caseId
  fromLab=lab && !!directRoute && selected.fromLab===true
  resume=!!directRoute && selected.resume===true
  if (fromLab) rememberPreview(selected)
  if (fromLab && selected.testing && !selected.trial) jumpTo=selected.position
  const previewPage=lab && history.state?.preview && (hash==='days'||hash==='endless')
  if (!previewRun && previewPage) {
    previewRun=loadRun(history.state.preview,hash,entries)
    if (!previewRun) {
      go('lab')
      return
    }
  }
  testing=!!previewRun || fromLab && selected.testing===true
  if (previewRun) rememberPreview({preview:previewRun})
  if (previewRun) {
    run=previewRun
    previewRun=null
  } else if (hash==='days' || hash==='endless' && unlocked) {
    run=getRun(hash)
    if (!run || run.phase==='total' && !history.state?.summary) {
      run=start(hash,hash==='days' && !started)
      if (hash==='days') { started=true;record() }
      else beginCase(run,entries)
      saveRun()
    }
  }
  void render()
}
window.addEventListener('hashchange',route)
window.addEventListener('pageshow',event=>{if (event.persisted) route()})
document.addEventListener('click',event=>{
  const b=(event.target as Element).closest<HTMLButtonElement>('button[data-action]')
  if (!b || !main.classList.contains('lobby')) return
  const {action,id=''}=b.dataset
  if (action==='moreJokes') {
    b.previousElementSibling!.removeAttribute('hidden')
    b.remove()
  }
  if (action==='journalAccount') {
    const sheet=b.closest('article')!.querySelector<HTMLElement>('.journal-account')!
    if (sheet.innerHTML) {
      sheet.hidden=!sheet.hidden
      b.setAttribute('aria-expanded',String(!sheet.hidden))
    } else {
      b.disabled=true
      void fetchCase(id).then(c=>{
        if (!b.isConnected) return
        sheet.innerHTML=account(c)
        sheet.hidden=false
        b.setAttribute('aria-expanded','true')
      }).catch(()=>{b.textContent='再試一次'}).finally(()=>{b.disabled=false})
    }
  }
  if (action==='home') go('')
  if (action==='closePaper') closePaper()
  if (action==='back') showHome()
  if (action==='about') page(information())
  if (action==='sound') {
    toggleSound(true)
    updateMusic({started:true,speaking:false,folder:false,hush:false,acting:false,result:true})
    showHome()
  }
  if (action==='days' || action==='endless') {
    if (action==='endless' && testing && run?.phase==='total') {
      previewRun=start('endless')
      beginCase(previewRun,entries)
      go('endless')
      return
    }
    if (action==='endless' && !unlocked) {expanded=!expanded;showHome();return}
    startSound()
    go(action)
  }
  if (action==='unlock') {unlocked=true;record();go('endless')}
  if (action==='resetDays' || action==='clear') {
    openPaper(action==='clear'?'<p>所有進度、章和紀錄都會清掉。</p>'+button('clearAll','清掉全部進度'):
      '<p>從第一天重來，這一輪的進度會清掉。</p>'+button('restartDays','從第一天重來'),lifetime.signal,'取消')
  }
  if (action==='restartDays') {write('days',null);go('days')}
  if (action==='clearAll') {
    clear()
    unlocked=started=false
    stamps.clear()
    closePaper()
    page(scroll('<p>全部進度已清掉。</p>',button('lab','回試玩間')+button('home','回主畫面')))
  }
  if (action==='cases' || action==='lab') go(action)
  if (action==='filter') {
    filter(id)
    b.animate([{filter:'brightness(1.4)'},{filter:'none'}],350)
  }
  if (action==='tutorial') tutorial()
  if (action==='replay' || action==='jump' || action==='resume') {
    pendingRoute=caseRoute(action,id)
    go('case-'+pendingRoute.caseId)
  }
  if (action==='visit') {
    const [day,phase,beat]=id.split(':')
    const mode=phase==='endless'?'endless':'days'
    previewRun=preview(+day,phase!=='morning',entries,mode)
    if (phase==='finale') enterFinale(previewRun,entries,Number(beat)||1)
    go(mode)
  }
  if (action==='advance') next()
  if (action==='reload') void render()
  if (action==='continueCase' || action==='startCase') {
    if (action==='startCase') changed=false
    showCase(loaded!,action==='startCase'?fresh(loaded!):state!)
  }
})
route()
