import {snore} from '../sound'
import { play as playEnding } from './ending'
import { updateMusic } from '../music'
import { createBackMenu } from '@shared/backMenu'
import { tip, itemName, recordTestimony, startTrial, returnToReport, act, follow, fresh, chooseLaw, fill, file, fillFact, decide, confirmJoke, cancelJoke, endJoke, ready, retry, clues, openLeads, type Case, type State, type Cue } from '../engine/game'
import type { Mood, Stage } from '../scene/contract'
import { rumble, crowdSound, effect, murmur, startSound, toggleSound, soundOn } from '../sound'
import { about, account, actor, button, folder, lines, options, result, words } from './pages'
import { storyPaper, tellStory } from './story'
import { createGuide } from './guide'
import { closePaper, openPaper, scroll } from './paper'
import { reading } from '../scene/timing'
import { crowdBeat, crowdSpeakerBeat, settleDestination, shouldDelayCrowd } from './crowdBeat'

function icon(name:string) {
  return `<i aria-hidden="true" class="skin-icon ${name}"></i>`
}
export function mount(c:Case,s:State,stage:Stage,list:boolean,save:()=>boolean,flow:{
  home:()=>void,label:string,waiting?:number,next:string,advance:()=>void,stopped:()=>number,
  teach:boolean,light:()=>void,tutorial:()=>void,restart:()=>void,note:()=>string,testing:boolean,notice:string
}) {
  const lifetime = new AbortController()
  const {signal} = lifetime
  const header = document.querySelector('header')!
  const names = document.querySelector<HTMLElement>('#names')!
  const main = document.querySelector('main')!
  const aside = document.querySelector('aside')!
  const canvas = document.querySelector('canvas')!
  const menu = createBackMenu()
  header.append(menu)
  const tools = document.createElement('div')
  header.append(tools)
  aside.className = 'skin-scroll'
  let clueCount = clues(c,s).found
  let folderOpened = !!s.tab
  const targets = Object.keys(c.targets)
  const trial=()=>s.original && c.swaps[s.swap]
  const wolf=c.id==='sewing-wolf'
  const wedding=c.cast.some(m=>m.look?.kind==='thing'&&m.look.model==='tornShoe')
  const confessed=()=>s.confess.includes(wedding?'groom':'keeper')
  const hill=c.cast.find(m=>m.look?.kind==='thing'&&m.look.model==='mound')
  const covered=()=>hill&&!s.hidden.includes(hill.id+'.cover')
  const people = c.cast.filter(m=>m.name?.trim() && m.spot!=='offstage' &&
    m.look?.kind==='person' && Object.hasOwn(c.targets,m.id))
  let playback:ReturnType<Stage['play']> | undefined
  let speaker = ''
  let ending = new AbortController()
  let paused:Promise<void>|undefined
  let release:()=>void
  let generation = 0
  let wake: (()=>void) | undefined
  let visible = s.dialogue
  let skipped = false
  let finishLine: (()=>void)|undefined
  let camera = ''
  let crowdReturnCamera = ''
  let playingLines = false
  let hush = false
  const moods = new Map<string,Mood>()
  let moodsBefore = new Map<string,Mood>()
  function setMood(id:string,mood:Mood){
    moods.set(id,mood)
    s.moods[id]=mood
    stage.mood(id,mood)
  }
  function syncMusic(ending?:'win'|'lose') {
    const solemn=c.tone==='莊重'
    updateMusic({started:true,solemn,speaking:playingLines,folder:!!s.tab,hush,
      acting:s.phase==='acting',result:s.phase==='result'},solemn?undefined:ending)
  }
  const guide = createGuide(c,s,stage,tools,signal,flow.testing)
  if (flow.teach && s.phase!=='story' && c.guide) guide.start()
  let showingAbout = false
  let previousScroll = 0
  // 名牌放哪裡只看 camera：全景浮在各人頭上，拉近時都收到上面一排。
  function focus(id:string,frame?:Cue['frame']){
    camera = id
    canvas.dataset.camera = id
    stage.focus(id || null,frame)
    layout()
  }
  function settle(token=generation){
    const destination=settleDestination({phase:s.phase,hasOpenCase:!!s.tab,target:s.target,camera,current:token===generation})
    if(destination===undefined) return false
    focus(destination)
    return true
  }
  function stop(){
    stage.endGesture?.()
    if (c.id==='thief-looks-like-you'||wedding||wolf) stage.setTruth?.(s.truth,confessed())
    stage.present?.('')
    generation++
    finishLine?.()
    wake?.()
    if (camera==='crowd') focus(s.phase==='acting' ? '' : crowdReturnCamera)
    if (speaker) stage.talkEnd(speaker)
    speaker = ''
    playingLines = false
    delete canvas.dataset.speaking
    hush = false
    syncMusic()
  }
  function delay(ms:number){
    return new Promise<void>(resolve=>{
      const timer = window.setTimeout(resolve,ms)
      wake = ()=>{clearTimeout(timer); resolve()}
    }).then(()=>paused)
  }
  async function animate(cue:Cue, target:string, token:number){
    for (const id of cue.hide??[]) stage.show(id,false)
    if (cue.crowd) {
      if (!cue.frame && (cue.crowd==='leave' || cue.crowd==='stepBack')) focus('')
      void stage.crowd(cue.crowd)
      crowdSound(cue.crowd)
    }
    const ids = cue.on==='all' ? people.map(m=>m.id) :
      [cue.on??target].flat().filter(Boolean)
    if (cue.judge && (!s.tab || c.tone==='莊重')) {
      camera = 'judge'
      canvas.dataset.camera = 'judge'
      stage.focusJudge(cue.judge,cue.wet)
      layout()
    }
    for (const mood of [cue.mood].flat()) {
      if (mood) for (const id of ids) setMood(id,mood)
    }
    for (const gesture of [cue.act].flat()) {
      if (token!==generation || skipped) return
      if (!gesture) continue
      if (paused) await paused
      if (token!==generation || skipped) return
      if(gesture==='fakeSleep') snore()
      if (gesture==='rumble'||gesture==='pressGaze') rumble()
      if (gesture==='talk') {
        speaker = ids[0]
        if (speaker) void stage.act(speaker,gesture)
      } else await Promise.all(ids.map(id=>stage.act(id,gesture)))
    }
    if (cue.then && token===generation) await animate(cue.then,target,token)
  }
  async function speak(dialogue:State['dialogue']){
    const token = generation
    visible = []
    playingLines = true
    canvas.dataset.speaking = '1'
    try {
      for (const [index,[who,text,cue={}]] of dialogue.entries()) {
        if (token!==generation || skipped) return
        const lineReturnCamera = camera
        const member = actor(c,who)
        const id = who===c.crowdName ? 'crowd' : member?.id
        const speakerId=s.phase==='acting' && id==='crowd' && index<dialogue.length-1 ? '' : id
        const focusId = id || (!who && cue.on ? [cue.on].flat()[0] : '')
        const near = speakerId || (s.jokeAfter || cue.frame ? focusId || s.target : '')
        if (near && who!=='你' && !cue.offstage) focus(near,cue.frame)
        else if (camera && !who && !cue.offstage && !cue.frame) focus(camera)
        hush = text==='……' || cue.crowd==='hush'
        syncMusic()
        visible.push([who,text])
        renderDialogue()
        const plain = text.replace(/{([^|]+)\|[^}]+}/g,'$1')
        if (member && plain!=='……' && cue.crowd!=='hush') murmur(c.cast.indexOf(member),plain,cue.act==='moo')
        const duration = cue.pause ?? (plain==='……'?1600:reading(plain)*1000+(s.jokeAfter?500:0))
        const queuedSpeaker = who===c.crowdName
        const keepPair = (wedding||wolf) && cue.crowd==='hush'
        const delayedCrowd = !keepPair && shouldDelayCrowd(cue.crowd,queuedSpeaker,!!s.tab,camera!=='',s.phase==='acting') && (s.phase!=='acting' || index===dialogue.length-1)
        const reactionCamera = camera
        const lineCue = delayedCrowd ? {...cue,crowd:undefined} : cue
        const line = Promise.all([animate(lineCue,member?.id??s.target,token),delay(duration)])
        if (s.phase==='acting') {
          await Promise.race([line,new Promise<void>(resolve=>{finishLine=resolve})])
          finishLine=undefined
        } else await line
        if (paused) await paused
        if (token!==generation) return
        if (speaker) stage.talkEnd(speaker)
        speaker = ''
        if (delayedCrowd) {
          crowdReturnCamera = reactionCamera
          await crowdBeat({
            acting:s.phase==='acting', returnCamera:reactionCamera, isCurrent:()=>token===generation && !skipped,
            focus, react:()=>stage.crowd(cue.crowd!), sound:()=>crowdSound(cue.crowd!), wait:()=>delay(1300)
          })
          if (token!==generation || skipped) return
        } else if (queuedSpeaker && cue.crowd && s.phase==='play') {
          crowdReturnCamera = lineReturnCamera
          await crowdSpeakerBeat({
            returnCamera:lineReturnCamera, isCurrent:()=>token===generation && !skipped,
            focus, wait:()=>delay(1300)
          })
          if (token!==generation || skipped) return
        }
        if (cue.judge && s.phase==='play' && !s.tab) {
          await delay(900)
          if (token!==generation || skipped) return
          settle(token)
        }
      }
      if (s.phase==='play' && !s.tab && token===generation) {
        if (camera!==(s.target||'')) await delay(700)
        if (token===generation && !skipped) {
          if (s.verb==='show' && (watchingOx||wedding||wolf)) stage.present?.('')
          if(wedding||wolf) stage.setTruth?.(s.truth,confessed())
          settle(token)
        }
      }
    } finally {
      if (token===generation) {
        if (speaker) stage.talkEnd(speaker)
        speaker = ''
        playingLines = false
        delete canvas.dataset.speaking
        hush = false
        syncMusic()
      }
    }
    if (token!==generation) return
    if (dialogue===c.intro && !s.target) focus('')
    save()
    renderDialogue()
  }
  const watchingOx=c.cast.some(m=>m.look?.kind==='animal'&&m.look.muzzle)
  function hint(){
    if (!Object.keys(s.times).length) return c.hints.initial
    if (watchingOx && !s.filed.length && !s.original && !ready(c,s)) return tip(c,s)[2]
    if ((s.words.length || openLeads(c,s).length) && s.asked.length<2) return '金色的字可以點'
    if (s.items.length && !s.shown) return '可以把東西拿給他們看'
    if (ready(c,s) && !s.filed.length) return '字卡夠了，去〈查明〉'
    if (s.filed.length) return '想到什麼，隨時再問'
    const next = s.times[c.heard[0]] && !s.times[c.heard[1]] ? c.hints.second : c.hints.more
    return next
  }
  function renderDialogue(){
    const dialogue = main.querySelector('.dialogue')
    if (!dialogue) return
    if (s.phase==='play') {
      for (const [who,text] of visible) recordTestimony(c,s,who,text.replace(/{([^|]+)\|[^}]+}/g,'$1'))
    }
    const remaining = openLeads(c,s).filter(word=>!s.dialogue.some(([,text])=>text.includes(word)))
    dialogue.innerHTML = lines(c,s,visible)+(s.phase==='acting'?'':(
      (!playingLines && s.got.length?'<b class="got">'+icon('bag')+'<span>得到：'+s.got.join('、')+'</span></b>':'')+
      (remaining.length?'<p>還可以追問'+c.targets[s.target]+'：'+remaining.map(word=>words(s,word)).join('　')+'</p>':'')))
    dialogue.scrollTop = dialogue.scrollHeight // 最新的一行一定要整行看得到
    guide.update(playingLines)
  }
  function position(){
    const placed:{x:number;y:number;width:number;height:number}[] = [] // 排在前面的先放，後面的讓開，才不會跳來跳去
    for (const label of names.querySelectorAll('button')) {
      if (names.classList.contains('dock')) {
        label.classList.remove('floating')
        label.style.visibility = ''
        continue
      }
      const anchor = stage.anchor(label.dataset.id!)
      label.classList.toggle('floating',anchor.visible)
      label.style.visibility = anchor.visible ? '' : 'hidden'
      if (anchor.visible) {
        const width = label.offsetWidth
        const height = label.offsetHeight
        const x = Math.max(width/2+8,Math.min(innerWidth-width/2-8,anchor.x))
        const y = Math.max(header.offsetHeight+height+8,Math.min(innerHeight-8,anchor.y))
        const candidates = [[0,0],[-width*.2,0],[width*.2,0],[0,-height*.5],[width*.4,0],[-width*.4,0],[0,-height-4],[width*.7,0],[-width*.7,0],[width*.7,-height-4],[-width*.7,-height-4]]
        let point = candidates.map(([dx,dy])=>({x:Math.max(width/2+8,Math.min(innerWidth-width/2-8,x+dx)),y:Math.max(header.offsetHeight+height+8,Math.min(innerHeight-6,y+dy))}))
          .find(p=>placed.every(other=>Math.abs(other.x-p.x)>=(other.width+width)/2+2 || Math.abs(other.y-p.y)>=(other.height+height)/2+2))
        point ??= {x,y}
        label.style.left = point.x+'px'
        label.style.top = point.y+'px'
        const bounds=label.getBoundingClientRect()
        if(bounds.left<8) label.style.left=(parseFloat(label.style.left)+8-bounds.left)+'px'
        else if(bounds.right>innerWidth-8) label.style.left=(parseFloat(label.style.left)-(bounds.right-innerWidth+8))+'px'
        placed.push({...point,width,height})
      }
    }
  }
  function layout(){
    const portrait = matchMedia('(max-width:700px) and (orientation:portrait)').matches
    const portraitVerdict=portrait && main.className==='play' && s.tab==='verdict'
    const dock = main.className!=='story' && !portraitVerdict && (portrait || !!camera || list || !!s.tab || matchMedia('(max-height:500px)').matches)
    aside.style.setProperty('--top',header.offsetHeight+'px')
    names.classList.toggle('dock',dock)
    names.style.setProperty('--top',header.offsetHeight+'px')
    names.style.setProperty('--right',s.tab && !portrait ? aside.offsetWidth+24+'px' : 'var(--margin)')
    main.style.setProperty('--top',header.offsetHeight+'px')
    const page=main.className
    stage.setInsets({top:header.offsetHeight+(dock?names.offsetHeight:0),left:0,
      right:page==='play' && s.tab && !portrait?aside.offsetWidth:page==='result'&&!portrait?main.offsetWidth:0,
      bottom:page==='play' && s.tab?(portrait?aside.offsetHeight:0):page==='result'&&!portrait?0:main.offsetHeight})
    position()
    guide.reposition()
  }
  function render(){
    stage.setTruth?.(s.truth, !playingLines && confessed())
    syncMusic()
    const newTitle=save()
    const story = s.phase==='story'
    const playing = s.phase==='play'
    const portrait = matchMedia('(max-width:700px) and (orientation:portrait)').matches
    const {found,total} = clues(c,s)
    tools.innerHTML = `<div class="skin-plaque"><b>${s.original?'如果當時……':(flow.label?'<span>'+flow.label+'</span>　':'')+c.title}</b>
      ${story && flow.waiting?'<small>外面還有 '+flow.waiting+' 個人在等</small>':''}
      ${playing && !guide.active?'<small>'+hint()+'</small>':''}</div>
      ${c.guide && !showingAbout && !story && s.phase!=='acting'?button('guide',icon('guide')+'<span class="folder-label">教學</span>'):''}
      ${playing?`${button('folder',icon('file')+'<span class="folder-label">案卷</span>'+`<span class="folder-count ${found>clueCount?'new':''}">${found}/${total}</span>`,'',!!s.tab || (ready(c,s) && !folderOpened)).replace('<button','<button aria-label="案卷" title="案卷"')}`:''}${button('menu','<i aria-hidden="true"></i><span>選單</span>').replace('<button','<button aria-label="選單"')}`
    clueCount = found
    aside.hidden = !playing || !s.tab
    if (!aside.hidden) aside.innerHTML = folder(c,s)
    main.hidden = !aside.hidden
    main.className = showingAbout?'result':s.phase
    names.hidden = !playing && !story
    if (!playing) stage.highlight(null)
    if (playing) {
      const ids = s.tab==='verdict' && s.filed.length
        ? targets.filter(id=>options(c,s)[id] && c.cast.some(m=>m.id===id && m.look && m.look.kind!=='thing'))
        : []
      stage.highlight(s.tab?(ids.length?ids:null):s.target?[s.target]:targets)
      const portraitVerdict=portrait && main.className==='play' && s.tab==='verdict'
      names.hidden = !!s.tab && (!ids.length || portraitVerdict)
      if (portraitVerdict) names.classList.remove('dock')
      const swap=trial()
      names.innerHTML = targets.filter(id=>!swap||!swap.omit?.includes(id)).filter(id=>!s.tab || ids.includes(id))
        .filter(id=>!hill||id!==(hill.look.kind==='thing'?hill.look.donkey:undefined)||!covered())
        .map(id=>button('target',hill&&id===hill.id&&!covered()?'\u5bb6\u5177':(swap && swap.names?.[id])||c.targets[id],id,ids.includes(id)||s.target===id)).join('')
      const actions = s.target ? Object.entries(c.verbs).filter(([id])=>id!=='show'||s.items.length)
        .map(([id,label])=>button('verb',icon(id)+label,id,s.verb===id)).join('') : ''
      const wide = camera && s.target ? button('wide',icon('panorama'))
        .replace('<button','<button aria-label="看全景" title="看全景"') : ''
      main.innerHTML = (actions?'<nav>'+actions+'</nav>':'')+
        (s.choosing?'<nav>'+s.items.map(id=>button('item',itemName(c,id),id)).join('')+'</nav>':'')+
        '<div class="conversation skin-hide">'+wide+'<div class="dialogue" aria-live="polite" tabindex="0"></div></div>'
      renderDialogue()
    } else if (story) {
      names.innerHTML = people
        .map(m=>button('target',m.look.kind==='person'&&m.look.group?c.targets[m.id]:m.name,m.id,false,true)).join('')
      main.innerHTML = storyPaper(c.story,s.storyLines,'begin','開始審',flow.notice?'<small>'+flow.notice+'</small>':'')
    } else if (!showingAbout && s.phase==='acting') {
      main.innerHTML = '<div class="conversation skin-hide"><div class="dialogue" aria-live="polite"></div></div>'+button('skip','略過演出')
    } else {
      const actions=showingAbout ? button('back','回去','',true)
        : (s.next && c.next[s.next] ? button('retry','重新審這一案','',true) : button('next',flow.next))+button('account','案件始末')
      main.innerHTML = scroll(showingAbout?about()+button('tutorial','再看一次教學'):result(c,s,flow.stopped(),newTitle),actions)
      if (main.querySelector('.earned') && !s.completed.length) effect('stamp')
    }
    guide.update(playingLines,showingAbout || story)
    layout()
    const selected = names.querySelector<HTMLElement>('.selected')
    if (selected && names.classList.contains('dock') && !s.tab) {
      names.scrollLeft = selected.offsetLeft - (names.clientWidth-selected.offsetWidth)/2
    }
  }
  function play(){
    ending = new AbortController()
    return playEnding({c,s,stage,canvas,signal:ending.signal,focus,speak,moodsBefore,setMood,syncMusic,render,showTrial,testing:flow.testing,
      clearDialogue:()=>{visible=[]; renderDialogue()},
      setPlayback:value=>{playback=value}, skipped:()=>skipped})
  }
  function showTrial(){
    main.querySelector('[data-action=trial]')?.scrollIntoView({block:'center'})
  }
  // 話講到一半點一下，就把後面的一次講完；沒有人在講話時不動 camera。
  function finishTalking(){
    if (!playingLines) return
    stop()
    visible = s.dialogue
    settle()
    renderDialogue()
  }
  function select(id:string){
    if (s.tab) {
      if (s.tab==='verdict' && s.filed.length && options(c,s)[id]) fill(c,s,id)
    } else {
      s.target = id
      s.verb = ''
      s.choosing = false
      focus(id)
    }
  }
  function respond(id:string,item=''){
    const beat = act(c,s,id,s.target,item)
    stage.present?.(item)
    focus(s.target,id==='touch'&&c.id==='heavy-stone'?beat.lines[0]?.[2]?.frame:undefined)
    for (const hidden of [beat.hide].flat()) if (hidden) stage.show(hidden,false)
    s.choosing = false
    const leadIn=beat.leadIn
    if(leadIn){
      const token=generation
      playingLines=true
      visible=[]
      renderDialogue()
      void delay(leadIn.pause).then(async()=>{
        if(token!==generation) return
        focus('crowd')
        crowdSound(leadIn.crowd)
        await stage.crowd(leadIn.crowd)
        if(token===generation) void speak(s.dialogue)
      })
    }else void speak(s.dialogue)
  }
  function resetScene(){
    skipped = false
    moods.clear()
    flow.light()
    void stage.setCast(c.cast).then(()=>{
      if (signal.aborted) return
      stage.setTruth?.(s.truth, !playingLines && confessed())
      for (const id of s.hidden) stage.show(id,false)
      for (const member of people) {
        const mood = s.moods[member.id] ?? member.mood ?? c.intro.find(([who])=>who===member.name)?.[2]?.mood ?? 'calm'
        setMood(member.id,[mood].flat()[0])
      }
    })
  }
  function reveal(count:number){
    s.storyLines=count
    main.querySelectorAll('.story-paper p').forEach((line,i)=>{
      if (i<count) line.classList.remove('waiting')
    })
    save()
  }
  function narrate(){
    const token=generation
    if (!s.storyLines && c.tone!=='莊重') {
      void stage.crowd('whisper')
      crowdSound('whisper')
    }
    void tellStory(s.storyLines,c.story.length,reveal,delay,()=>token===generation && s.storyLines<c.story.length)
  }
  function menuContent(confirm=false){
    return confirm
      ? '<p>查到的東西會清掉，從頭審。拿過的章不會不見。</p>'+button('restart','重新審')
      : '<h2>選單</h2><small>'+flow.note()+'</small>'+button('confirmRestart','重新審這一案')+button('home','回主畫面')+
        button('menuSound','聲音：'+(soundOn()?'開':'關'))
  }
  function openMenu(){
    paused = new Promise<void>(resolve=>{release=resolve})
    const paper = openPaper(menuContent(),signal,'繼續審')
    paper.classList.add('trial-menu')
    paper.setAttribute('aria-label','選單')
    paper.addEventListener('close',()=>{
      paused=undefined
      release()
    },{once:true})
  }
  function handle(action:string,id:string){
    if (action==='menu') { openMenu(); return }
    if (action==='confirmRestart') {
      const paper=document.querySelector('.trial-menu')!
      paper.querySelector('.result-content')!.innerHTML=menuContent(true)
      paper.querySelector('.result-actions button')!.textContent='不要，繼續審'
      return
    }
    if (action==='menuSound') {
      toggleSound(true,flow.testing)
      syncMusic()
      document.querySelector('[data-action=menuSound]')!.textContent='聲音：'+(soundOn()?'開':'關')
      return
    }
    if (action==='home' || action==='restart') {
      release?.()
      paused=undefined
      closePaper()
      ending.abort()
      playback?.skip()
      playback=undefined
      showingAbout=false
    }
    if (action==='home') {
      if (s.jokeAfter) {
        endJoke(c,s,!flow.testing)
        for (const [id,mood] of moodsBefore) setMood(id,mood)
      }
      stop()
      save()
      flow.home()
      return
    }
    if (action==='next') { flow.advance(); return }
    if (action==='tutorial') { flow.tutorial(); return }
    if (action==='about' || action==='back') {
      showingAbout = action==='about'
      if (showingAbout) previousScroll = main.querySelector('.result-content')?.scrollTop??0
      render()
      if (!showingAbout && s.phase==='result') main.querySelector('.result-content')!.scrollTop=previousScroll
      return
    }
    if (action==='account') { openPaper(account(c),signal); effect('scroll'); return }
    if (action==='closePaper') { closePaper(); return }
    startSound()
    syncMusic()
    if (action==='hint') {
      if (s.phase==='play') finishTalking()
      guide.hint(playingLines)
      return
    }
    if (action==='cancelJoke') { cancelJoke(s); render(); return }
    if(action==='confirmJoke'&&c.tone==='莊重'){
      confirmJoke(c,s)
      render()
      if(s.verdictSaid) void reply(s.verdictSaid,generation)
      else void play()
      return
    }
    if (action==='confirmJoke') { stop(); skipped=false; moodsBefore=new Map(moods); confirmJoke(c,s); render(); void play(); return }
    if (action==='finishGuide' || (action==='guide' && guide.active && !guide.done)) {
      guide.finish()
      render()
      guide.flash()
      return
    }
    if (c.guide && (action==='guide' || (action==='begin' && flow.teach))) {
      guide.start()
      if (action==='guide') {
        render()
        return
      }
    }
    if (action==='swap' && s.swap===+id) { main.querySelector('.ruling')?.animate([{filter:'brightness(1.4)'},{filter:'none'}],400); return }
    if (s.original && (action==='folder' || action==='close')) {
      stop()
      returnToReport(s)
      guide.after(action)
      render()
      showTrial()
      return
    }
    const previousTab = s.tab
    stop()
    visible = s.dialogue
    switch(action) {
      case 'begin':
        flow.notice=''
        s.phase='play'
        if (!s.tab) void speak(s.dialogue)
        break
      case 'target': select(id); break
      case 'wide': focus(''); break
      case 'verb':
        s.verb=id
        s.choosing=id==='show'
        if (!s.choosing) respond(id)
        break
      case 'item': s.item=id; respond('show',id); break
      case 'follow': {
        follow(c,s,id)
        void speak(s.dialogue)
        break
      }
      case 'folder': folderOpened=true; s.tab=s.tab?'':'facts'; break
      case 'goFacts':
        if (id!=='facts') {
          s.factOn=Number(id)
          s.flags=[]
          s.verdictSaid=null
        }
        s.tab='facts'
        break
      case 'tab': s.tab=id; break
      case 'close': s.tab=''; break
      case 'factSlot': s.factOn=+id; break
      case 'fact': fillFact(s,id); break
      case 'file': file(c,s); break
      case 'useLaw': chooseLaw(c,s,id); break
      case 'slot': s.slotOn=+id; break
      case 'fill': fill(c,s,id); break
      case 'judge': decide(c,s,true); break
      case 'skip': stop(); skipped=true; playback?.skip(); return
      case 'trial': startTrial(c,s); resetScene(); break
      case 'swap': {
        guide.after(action)
        s.swap=+id
        const scroll = main.querySelector('.result-content')!.scrollTop
        render()
        main.querySelector('.result-content')!.scrollTop = scroll
        main.querySelector('.ruling')!.classList.add('changed')
        return
      }
      case 'retry': retry(c,s); resetScene(); break // 判錯再審：直接到錯的那一頁
      case 'restart': flow.restart(); Object.assign(s,fresh(c),{phase:'story'}); folderOpened=false; resetScene(); break
    }
    guide.after(action==='begin'?'start':action)
    if (s.tab || s.phase!=='play') {
      if (s.choosing) s.verb=''
      s.choosing=false
      focus('')
    }
    if (action==='close' && s.phase==='play') settle()
    render()
    if (s.phase==='story') narrate()
    if (!previousTab && s.tab) effect('scroll')
    if (['fill','fact','useLaw'].includes(action) || (action==='target' && s.tab)) effect('click')
    const section = aside.querySelector('section')
    const feedback = section?.querySelector<HTMLElement>('.reply')
    if (section && feedback) {
      section.scrollTop = 0
      if (s.tab==='law') {
        const card = feedback.previousElementSibling!
        const top = card.getBoundingClientRect().top-section.getBoundingClientRect().top
        const bottom = feedback.getBoundingClientRect().bottom-section.getBoundingClientRect().top
        section.scrollTop = Math.max(top-6,bottom-section.clientHeight+4)
      }
    }
    if (action==='judge' && s.verdictSaid) void reply(s.verdictSaid,generation)
    if (action==='judge' && s.phase==='acting') void play()
  }
  async function reply(dialogue:State['dialogue'],token:number) {
    for (const [who,,cue] of dialogue) {
      if (token!==generation) return
      if (!cue) continue
      await animate(cue,actor(c,who)?.id??s.target,token)
      if (token!==generation) return
      if (speaker) stage.talkEnd(speaker)
      speaker = ''
    }
  }
  canvas.addEventListener('orbit',()=>{
    if (s.phase==='play' && !s.tab) {
      guide.after('orbit')
      guide.update(playingLines)
    }
  },{signal})
  document.addEventListener('click',event=>{
    const target = event.target as HTMLElement
    const btn = target.closest('button')
    if (btn?.dataset.action) {
      const {action,id} = btn.dataset
      handle(action,id!)
      if (!event.detail) {
        const next = Array.from(document.querySelectorAll('button')).find(b=>b.dataset.action===action && b.dataset.id===id)
        next?.focus({preventScroll:true})
      }
    } else if (target.closest('.story-paper')) {
      reveal(c.story.length)
    } else if (s.phase==='acting' && target.closest('.dialogue')) {
      wake?.()
    } else if (s.phase==='play' && target.closest('.dialogue')) {
      finishTalking()
    } else if (target===canvas && s.phase==='play') {
      const id = stage.pick(event.clientX,event.clientY)
      const selectable = !s.tab || Array.from(names.querySelectorAll('button')).some(b=>b.dataset.id===id)
      if (id && targets.includes(id) && selectable) handle('target',id)
    }
  },{signal})
  document.addEventListener('keydown',event=>{
    if (document.querySelector('dialog[open]')) return
    if (event.key==='Escape' && s.tab && s.phase==='play') handle('close','')
    if (event.target===main.querySelector('.dialogue') && ['Enter',' '].includes(event.key) && s.phase==='acting') {
      event.preventDefault()
      wake?.()
    } else if (event.target===main.querySelector('.dialogue') && ['Enter',' '].includes(event.key)) {
      event.preventDefault()
      finishTalking()
    }
  },{signal})
  const unframe = stage.onFrame(()=>{
    position()
    guide.frame()
  })
  const observer = new ResizeObserver(layout)
  observer.observe(main)
  observer.observe(header)
  window.addEventListener('resize',layout,{signal})
  for (const id of s.hidden) stage.show(id,false)
  for (const member of people) {
        const mood = s.moods[member.id] ?? member.mood ?? c.intro.find(([who])=>who===member.name)?.[2]?.mood ?? 'calm'
        setMood(member.id,[mood].flat()[0])
      }
  render()
  if (s.phase==='acting') void play()
  if (s.phase==='story') narrate()
  if (s.phase==='play' && !s.tab && s.target) focus(s.target)
  return ()=>{
    ending.abort()
    release?.()
    lifetime.abort()
    skipped = true
    stop()
    playback?.skip()
    unframe()
    observer.disconnect()
    menu.remove()
    tools.remove()
    main.replaceChildren()
    names.replaceChildren()
    aside.replaceChildren()
    stage.highlight(null)
    stage.focus(null)
  }
}


