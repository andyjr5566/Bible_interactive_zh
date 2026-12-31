import plans from '../data/journey.json'
import { beats,candidates,last,needed,type Leader } from '../engine/finale'
import type { Entry,Run } from '../engine/journey'
import type { CastMember,Stage,PersonLook,Step,EndingLine } from '../scene/contract'
import { updateMusic } from '../music'
import { murmur,soundOn,startSound,toggleSound } from '../sound'
import { reading } from '../scene/timing'
import { playShot } from './ending'
import { button } from './pages'
import { openPaper } from './paper'

const home=plans.home as CastMember[]
const member=(id:string)=>home.find(m=>m.id===id)!
const judge={...member('judge'),name:'摩西'}
const aaron=member('aaron')
const jethro:CastMember={id:'jethro',name:'葉忒羅',spot:'rightBack',
  look:{...member('elder').look as PersonLook,robe:'#89573d',sash:'#e7c276',hair:'wrap'}}
// 外衣被債主拿走的老人。第三天的早上、日落、夜裡就坐在外面，第 8 拍有人把外衣披回他身上。
export const elder:CastMember={id:'waitingElder',name:'老人',spot:'right',
  look:{...member('elder').look as PersonLook,pose:'huddle',robe:'#8d9179',sash:'#6d6a55',hair:'short',hairColor:'#ece7da',
    beard:'short',extras:[]}}

export function finaleCast(run:Run,entries:Entry[]):CastMember[] {
  const f=run.finale!
  const people=candidates(run,entries)
  const leaders=f.chosen.map(id=>people.find(p=>p.id===id)!)
  if (f.beat===6||f.beat===7) {
    const row=f.beat===6?people:leaders
    return [judge,aaron,...row.map((person,i):CastMember=>{
      const x=(i-(row.length-1)/2)*1.32
      return {id:person.id,name:person.name,look:person.look,spot:'center',
        place:{wide:[x,0,0],tall:[x,0,-1]}}
    })]
  }
  if (f.beat===8 && leaders.length) return [judge,elder,{...leaders[0],spot:'left'}]
  if (f.beat===10 && last(entries) && leaders.length) return [judge,aaron,{...leaders[0],spot:'right'}]
  if (f.beat>=8) return [judge,aaron]
  if (f.beat===4) return [judge,aaron,{...jethro,place:{wide:[-2.6,0,-4.2],tall:[-.9,0,-3.6]}}]
  return [judge,aaron,f.beat===1?jethro:{...jethro,spot:'center'}]
}

function choices(run:Run,people:Leader[]) {
  const f=run.finale!
  const beat=beats[f.beat-1]
  if (f.beat===2) return '<nav>'+beat.choices!.map((text,i)=>
    button('answer',text,String(i),false,f.tried.includes(i))).join('')+'</nav>'
  if (f.beat!==6) return button(({5:'pick',9:'drink',10:'listen'} as Record<number,string>)[f.beat],beat.button!)
  const person=people[f.index]
  const count=needed(people)
  const selected=f.chosen.map(id=>button('removeLeader',people.find(p=>p.id===id)!.name+'　×',id)).join('')
  const select=f.chosen.length===count?button('sendLeaders','派他們去'):
    button('chooseLeader','就是他','',false,f.refused.includes(person.id)||f.chosen.includes(person.id))
  return (selected?'<nav class="picked"><span>選了</span>'+selected+'</nav>':'')+
    '<section class="skin-scroll"><b>選'+['零','一','兩','三','四'][count]+'位首領：'+beat.conditions+'</b><p>'+person.name+
    (people.length>1?'<small>'+(f.index+1)+'／'+people.length+'</small>':'')+'</p><p>他說過：「'+person.quote+'」</p><nav>'+select+(people.length>1?button('nextLeader','下一位'):'')+'</nav></section>'
}

export function showFinale(run:Run,entries:Entry[],stage:Stage,layout:()=>void,change:(action:string,id?:string)=>void,note:()=>string,testing=false) {
  const main=document.querySelector('main')!
  const header=document.querySelector('header')!
  const controller=new AbortController()
  const {signal}=controller
  const people=candidates(run,entries)
  const f=run.finale!
  const n=f.beat
  const beat=beats[n-1]
  const person=people[f.index]
  const leader=people.find(p=>p.id===f.chosen[0])
  const final=last(entries)
  const focus=n===6?person.id:n===9||n===11?'alone':beat.focus??null
  const timers=new Set<number>()
  let paused=false
  const pending:(()=>void)[]=[]
  let speaking=''
  let hush=n===3
  const music=()=>updateMusic({started:true,speaking:!!speaking,folder:false,hush:hush||paused,acting:false,result:false})
  const sand=n===9?document.createElement('div'):null
  if (sand) {
    sand.className='sand'
    sand.setAttribute('aria-hidden','true')
    document.body.append(sand)
  }
  const after=(ms:number,fn:()=>void)=>{
    const id=window.setTimeout(()=>{
      timers.delete(id)
      if (signal.aborted) return
      if (paused) pending.push(fn)
      else fn()
    },ms)
    timers.add(id)
  }
  const complete=(action='done')=>{
    if (signal.aborted) return
    if (paused) pending.push(()=>change(action))
    else change(action)
  }
  const done=()=>complete()
  const show=(html:string)=>{
    main.innerHTML=html
    layout()
  }
  const say=(text:string,id='',name='')=>{
    speaking=id
    music()
    show('<p class="skin-hide">'+(name?name+'：「'+text+'」':text)+'</p>')
    if (id) {
      void stage.act(id,'talk')
      murmur(id==='aaron'?3:1,text,false)
    }
  }
  const shot=(step:Step,lines:EndingLine[],finish:()=>void=done)=>{
    const display=([who,text]:EndingLine)=>{
      const line=n===5?who+'：「'+text+'」':text
      show('<p class="skin-hide">'+line+'</p>')
    }
    if (lines.length && !lines[0][2]?.late) display(lines[0])
    const playback=playShot(stage,[step],n,lines,([who,text])=>{
      if (signal.aborted) return
      if (lines[0][2]?.late) display([who,text])
      if (n!==8) {
        speaking=who===aaron.name?'aaron':who
        music()
        murmur(speaking==='aaron'?3:1,text,false)
      }
    })
    void playback.done.then(()=>{
      if (signal.aborted) return
      if (n===5) after(1800,finish)
      else finish()
    })
  }
  const verse=()=>{
    const text=beat.speech![f.part]
    const speaker=n===4&&f.part===0?'judge':n===8||n===11?'':'jethro'
    say(text,speaker,speaker==='judge'?'摩西':speaker?'葉忒羅':'')
    after(Math.max(n===4&&f.part===1?4000:2300,reading(text)*1000),done)
  }
  const menu=()=>{
    paused=true
    music()
    const paper=openPaper('<h2>選單</h2><small>'+note()+'</small>'+button('home','回主畫面')+
      button('menuSound','聲音：'+(soundOn()?'開':'關')),signal,'繼續')
    paper.classList.add('trial-menu')
    paper.setAttribute('aria-label','選單')
    paper.addEventListener('close',()=>{
      paused=false
      music()
      for (const resume of pending.splice(0)) resume()
    },{once:true})
  }
  header.classList.add('finale-tools')
  header.insertAdjacentHTML('beforeend',button('menu','選單')+
    (f.waiting?'':button('skip','略過'))+button('home','回主畫面'))
  document.addEventListener('click',event=>{
    const b=(event.target as Element).closest<HTMLButtonElement>('button[data-action]')
    if (!b || b.disabled) return
    const {action,id}=b.dataset
    if (action==='menu') menu()
    else if (action==='menuSound') {
      toggleSound(true,testing)
      b.textContent='聲音：'+(soundOn()?'開':'關')
      music()
    } else if (action==='skip'||main.contains(b)) {
      startSound()
      change(action!,id)
    }
  },{signal})
  main.dataset.beat=String(n)
  stage.setAisle(n>=2&&n<=5)
  stage.focus(focus,'face')
  music()
  if (f.waiting) show(choices(run,people))
  else if (n===1||n===7) {
    const numbers=beat.count!
    const ms=beat.ms!
    show('<b class="skin-plaque">外面有 <span>'+numbers[0]+'</span> 個人</b>')
    const count=main.querySelector('span')!
    if (n===1) {
      const delta=numbers[1]-numbers[0]
      for (let i=1;i<=delta;i++) after(i*ms/(delta+2),()=>count.textContent=String(numbers[0]+i))
    } else {
      void stage.divide(f.chosen)
      updateMusic({started:true,speaking:true,folder:false,hush:false,acting:false,result:false})
      after(350,music)
      numbers.slice(1).forEach((value,i)=>after((i+1)*ms/4,()=>count.textContent=String(value)))
    }
    after(ms,done)
  } else if (n===3) {
    void stage.crowd('hush')
    void stage.act('jethro','stare')
    after(beat.ms!,()=>{
      hush=false
      say(beat.line!,'aaron')
      after(2400,done)
    })
  } else if (n===6) {
    if (person.reply.startsWith('亞倫')) {
      shot({do:'pair',who:[person.id,aaron.id]},[[aaron.name,person.reply]])
      void stage.act(person.id,person.ok?'nod':'lookAway')
    } else shot({do:'solo',who:person.id},[[person.name,person.reply,{act:'nod'}]])
  } else if (n===9) {
    say(beat.line!,'aaron')
    after(Math.max(2600,reading(beat.line!)*1000),done)
  } else if (n===10) {
    void stage.act('judge','drink')
    if (!final) after(2300,done)
    else after(1050,()=>{
      if (leader) {
        shot({do:'walk',who:[leader.id]},[[leader.name,beat.line!,{late:true}]])
      } else {
        say(beat.line!,'aaron')
        after(Math.max(2200,reading(beat.line!)*1000),done)
      }
    })
  } else {
    if (n===2&&!f.arrived) shot({do:'walk',who:['jethro']},[],()=>complete('arrive'))
    else if (n===5) shot({do:'solo',who:'jethro'},[[jethro.name,beat.speech![0],{act:'point'}]])
    else if (n===8&&leader) shot({do:'pair',who:[leader.id,elder.id]},[[leader.name,beat.speech![0],{act:'drape'}]])
    else {
      if (n===4&&f.part===1) { // 他先看著摩西說，亞倫再默默舉起寫禿的筆
        stage.focus('jethro','face')
        after(1500,()=>{stage.talkEnd('jethro');void stage.act('aaron','worn')})
      }
      if (n===4&&f.part===2) stage.focus('jethro','face')
      verse()
    }
  }
  layout()
  return ()=>{
    controller.abort()
    sand?.remove()
    timers.forEach(clearTimeout)
    if (speaking) stage.talkEnd(speaking)
    stage.skip()
    header.classList.remove('finale-tools')
    delete main.dataset.beat
  }
}
