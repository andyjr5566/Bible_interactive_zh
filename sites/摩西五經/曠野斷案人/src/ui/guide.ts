import { advance, tick, hintLevel, nextGuide, type Seen } from '../engine/guide'
import type { Case, State } from '../engine/game'
import type { Stage } from '../scene/contract'
import { murmur } from '../sound'
import { button } from './pages'

const key = 'wilderness-judge:guide'
const regions:Record<string,string> = {
  choices: 'aside .tray', sentence: 'aside .sentence',
  alternatives: '.result-content .tray'
}

function locate(point:string) {
  const [action,id] = point.split('/')
  const selector = regions[point] ?? ('[data-action="'+action+'"]'+(id?'[data-id="'+id+'"]':''))
  const targets = document.querySelectorAll<HTMLElement>(selector)
  if (point==='follow') {
    for (const word of targets) {
      const clip = word.closest('.dialogue')!.getBoundingClientRect()
      const box = word.getBoundingClientRect()
      if (box.top<clip.bottom && box.bottom>clip.top) return word
    }
  }
  return targets[0] ?? null
}

function obstacles(target:HTMLElement) {
  const boxes:DOMRect[] = []
  const selector = 'button, a, .skin-plaque, .skin-speaker, .skin-banner, #guide .aaron'
  for (const element of document.querySelectorAll<HTMLElement>(selector)) {
    if (element===target || !element.getClientRects().length) continue
    const box = element.getBoundingClientRect()
    // 捲到看不見的不算擋路
    const clip = element.closest('.dialogue, aside section, .result-content')?.getBoundingClientRect() ?? box
    const top = Math.max(clip.top,box.top)
    const bottom = Math.min(clip.bottom,box.bottom)
    if (top<bottom) boxes.push(new DOMRect(box.left,top,box.width,bottom-top))
  }
  const range = document.createRange()
  for (const area of document.querySelectorAll('.dialogue, aside section, .result-content')) {
    const clip = area.getBoundingClientRect()
    const walker = document.createTreeWalker(area,NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      const node = walker.currentNode
      if (!node.textContent?.trim() || node.parentElement?.closest(selector)) continue
      range.selectNodeContents(node)
      for (const line of range.getClientRects()) {
        const top = Math.max(clip.top,line.top)
        const bottom = Math.min(clip.bottom,line.bottom)
        if (top<bottom) boxes.push(new DOMRect(line.left,top,line.width,bottom-top))
      }
    }
  }
  // 浮動名牌下方是人物頭部。
  if (target.matches('#names .floating')) {
    const name = target.getBoundingClientRect()
    boxes.push(new DOMRect(name.left,name.bottom,name.width,100))
  }
  return boxes
}

function handBox(box:DOMRect,size:number,angle:number) {
  const x = (box.left+box.right-size)/2
  const y = (box.top+box.bottom-size)/2
  const left = angle===90 ? box.left-size : angle===-90 ? box.right : x
  const top = angle===180 ? box.top-size : angle===0 ? box.bottom : y
  return new DOMRect(left,top,size,size)
}

function directionFor(target:HTMLElement,size:number) {
  const box = target.getBoundingClientRect()
  const obstaclesList = obstacles(target)
  let best = 180
  let least = Infinity
  for (const angle of [180,0,90,-90]) {
    const hand = handBox(box,size,angle)
    if (hand.left<0 || hand.right>innerWidth || hand.top<0 || hand.bottom>innerHeight) continue
    let overlap = 0
    for (const other of obstaclesList) {
      const width = Math.min(hand.right,other.right)-Math.max(hand.left,other.left)
      const height = Math.min(hand.bottom,other.bottom)-Math.max(hand.top,other.top)
      if (width>0 && height>0) overlap += width*height
    }
    if (overlap<least) {
      best = angle
      least = overlap
    }
  }
  return best
}

function place(hand:HTMLElement, target:HTMLElement|null, orbit:boolean, direction:number) {
  const bounds = target?.getBoundingClientRect()
  const scroll = target?.closest('section,.result-content,.dialogue,#names.dock')
  const clip = scroll?.getBoundingClientRect()
  const down = !!(clip && bounds && bounds.top>=clip.bottom)
  const up = !!(clip && bounds && bounds.bottom<=clip.top)
  const right = !!(clip && bounds && bounds.left>=clip.right)
  const left = !!(clip && bounds && bounds.right<=clip.left)
  const offscreen = down || up || right || left
  const box = offscreen ? clip : bounds
  const size = hand.offsetWidth
  const half = size/2
  const margin = half+6
  const clamp = (n:number,min:number,max:number)=>Math.max(min,Math.min(max,n))
  const center = box ? (box.left+box.right)/2 : innerWidth/2
  const x = clamp(center,margin,innerWidth-margin)
  const bottom = box?.bottom ?? document.querySelector('main')?.getBoundingClientRect().top ?? innerHeight
  let angle = direction
  let tipX = x
  let tipY = bottom

  if (orbit) {
    const names = document.querySelector('#names.dock')?.getBoundingClientRect()
    const ceiling = names?.bottom ?? document.querySelector('header')!.getBoundingClientRect().bottom
    tipY = Math.max(ceiling,(ceiling+bottom-size)/2)
    angle = 0
  } else if (offscreen && clip) {
    tipY = down ? clip.bottom : up ? clip.top : (clip.top+clip.bottom)/2
    tipX = left ? clip.left : right ? clip.right : x
    angle = down ? 180 : up ? 0 : right ? 90 : -90
  } else if (box) {
    const position = handBox(box,size,angle)
    tipX = position.left+half
    tipY = position.top+half
  }
  const centered = !!box && !offscreen && !orbit
  const cx = clamp(centered ? tipX : tipX-half*Math.sin(angle*Math.PI/180),half,innerWidth-half)
  const cy = clamp(centered ? tipY : tipY+half*Math.cos(angle*Math.PI/180),half,innerHeight-half)
  hand.style.left = cx-half+'px'
  hand.style.top = cy-half+'px'
  hand.style.setProperty('--angle',angle+'deg')
  hand.classList.toggle('orbit',orbit)
  hand.classList.toggle('edge',offscreen)
  hand.classList.toggle('right-edge',cx>innerWidth/2)
  hand.querySelector('span')!.textContent = down?'往下':up?'往上':right?'往右':left?'往左':''
}

export function createGuide(c:Case,s:State,stage:Stage,tools:HTMLElement,signal:AbortSignal,testing=false) {
  const panel = document.createElement('div')
  panel.id = 'guide'
  panel.innerHTML = '<button class="aaron" aria-label="請亞倫提示" data-action="hint" data-id=""></button><div class="skin-plaque"><span aria-live="polite"></span></div>'
  const speech = panel.querySelector('span')!
  const hand = document.createElement('div')
  hand.id = 'guide-hand'
  hand.hidden = true
  hand.setAttribute('aria-hidden','true')
  hand.innerHTML = '<i></i><span></span>'
  document.body.append(hand)
  let active = !c.guide
  let done = false
  let direction = 0
  let seen:Seen = {released:!c.guide}
  let point = ''
  let correcting = false
  let target:HTMLElement|null = null

  function start() {
    active = true
    done = false
    seen = {orbit:!!stage.orbit, restart:s.phase==='result'}
    advance(c,s,seen,'start')
    speech.textContent = ''
  }
  function finish() {
    active = false
    done = false
    panel.remove()
    if (!testing) try { localStorage.setItem(key,'1') } catch {}
  }
  function after(action:string) {
    if (!active) return
    if (action==='restart' && !c.guide) seen={released:true}
    else if (action==='restart') start()
    else advance(c,s,seen,action)
  }
  function hint(playing:boolean) {
    const before = speech.textContent
    if (s.phase==='play' && !s.original) {
      hintLevel(seen)
      update(playing)
    }
    if (speech.textContent===before) repeat()
  }
  // 沒有新的提示可給時，把同一句再說一次；動畫關掉時也看得見。
  function repeat() {
    murmur(c.cast.findIndex(member=>member.id==='aaron'),speech.textContent!.slice(0,3),false)
    for (const element of panel.querySelectorAll('.aaron,.skin-plaque')) blink(element)
  }
  let last = performance.now()
  function clock() { last = performance.now() }
  document.addEventListener('visibilitychange',clock,{signal})
  const timer = window.setInterval(()=>{
    const elapsed = performance.now()-last
    clock()
    if (active && tick(s,seen,elapsed,document.hidden || busy || !!document.querySelector('dialog[open]'))) update(false)
  },250)
  signal.addEventListener('abort',()=>{
    clearInterval(timer)
    hand.remove()
    panel.remove()
  })
  let busy = false
  function update(playing:boolean,away=false) {
    if (busy!==playing) clock()
    busy = playing
    target?.classList.remove('guided')
    target = null
    hand.hidden = true
    point = ''
    const step = busy ? null : nextGuide(c,s,seen,active)
    done = step?.id==='done'
    const toggle = tools.querySelector('[data-action=guide]')
    const skipping = active && !done
    toggle?.setAttribute('aria-label',skipping?'跳過教學':'教學')
    if (toggle) toggle.querySelector('.folder-label')!.innerHTML = skipping ? '跳過<span>教學</span>' : '教學'
    if (away || s.phase==='story' || s.phase==='acting' || !step && (!active || (!c.guide && (s.phase!=='play' || s.tab || s.original)))) {
      panel.remove()
      return
    }
    if (!panel.isConnected) tools.querySelector('.skin-plaque')!.after(panel)
    panel.classList.toggle('silent',!step)
    panel.querySelector('[data-action=finishGuide]')?.remove()
    if (done) panel.insertAdjacentHTML('beforeend',button('finishGuide','好'))
    if (!step) { speech.textContent = ''; return }
    if (speech.textContent!==step.say) {
      speech.textContent = step.say
      const avatar = panel.querySelector('.aaron')!
      avatar.classList.remove('speaking')
      void avatar.clientWidth
      avatar.classList.add('speaking')
      murmur(c.cast.findIndex(member=>member.id==='aaron'),step.say.slice(0,3),false)
    }
    correcting = step.id==='reviseFacts' || step.id==='reviseVerdict'
    point = s.tab && step.id==='tip' && step.point ? 'close' : step.point
    if (!point) return
    target = point==='follow' ? null : locate(point)
    target?.classList.add('guided')
    reposition()
  }
  function reposition() {
    if (!point) return
    if (point==='follow') {
      target?.classList.remove('guided')
      target = locate(point)
      target?.classList.add('guided')
    }
    hand.hidden = point!=='orbit' && (!target || (!!regions[point] && !correcting))
    if (target && (!regions[point] || correcting)) direction = directionFor(target,hand.offsetWidth)
    move()
  }
  let settled = 0
  document.addEventListener('scroll',event=>{
    // 案卷捲動停下來以後，手要重新挑一邊指，才不會蓋在字上
    if (point && point!=='follow' && event.target instanceof Element && event.target.matches('aside section')) {
      clearTimeout(settled)
      settled = window.setTimeout(reposition,120)
    }
    if (point==='follow' && event.target instanceof Element && event.target.matches('.dialogue') && locate(point)!==target) {
      reposition()
    }
  },{capture:true,signal})
  function move() {
    if (!point) return
    if (!correcting && regions[point] && target) {
      const clip = target.closest('section,.result-content')?.getBoundingClientRect()
      const box = target.getBoundingClientRect()
      hand.hidden = !clip || (box.top<clip.bottom && box.bottom>clip.top)
    }
    if (target?.matches('#names button')) hand.hidden = target.style.visibility==='hidden'
    if (!hand.hidden) place(hand,target,point==='orbit',direction)
  }
  function flash() {
    const element = active ? panel.querySelector('.skin-plaque') : tools.querySelector('[data-action=guide]')
    if (element) blink(element)
  }
  function blink(element:Element) {
    element.animate([{filter:'brightness(1)'},{filter:'brightness(1.8)'},{filter:'brightness(1)'}],450)
  }
  return {
    get active(){return active},
    get done(){return done},
    reposition,
    start, finish, after, hint, update, frame:move, flash
  }
}
