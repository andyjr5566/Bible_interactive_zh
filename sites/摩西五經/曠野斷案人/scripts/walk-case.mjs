import { mkdirSync, readFileSync, writeFileSync, createReadStream } from 'node:fs'
import { createServer } from 'node:http'
import { stripTypeScriptTypes } from 'node:module'
import { extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const args = process.argv.slice(2)
const [id, out, sizes = '1440x900,390x844,844x390,360x740', address] = args.filter(a => a !== '--plan')
if (!id || (!out && !args.includes('--plan')) || !/^\d+x\d+(,\d+x\d+)*$/.test(sizes))
  throw Error('node scripts/walk-case.mjs <案子 id> <輸出資料夾> [尺寸,…] [網址] [--plan]')

const root = fileURLToPath(new URL('../', import.meta.url))
const data = readFileSync(join(root, 'src/data/cases.json'), 'utf8')
const source = readFileSync(join(root, 'src/engine/game.ts'), 'utf8')
  .replace(/^const data = .+$/m, () => 'const data = ' + data)
const game = await import('data:text/javascript;base64,' + Buffer.from(stripTypeScriptTypes(source)).toString('base64'))
const c = game.cases.find(entry => entry.id === id)
if (!c) throw Error('找不到案件 ' + id)

function* combinations(options, values = [], unique = false) {
  if (values.length === options.length) yield values
  else for (const value of options[values.length]) {
    if (!unique || !values.includes(value)) yield* combinations(options, [...values, value], unique)
  }
}

// 用原引擎選出第一條命中的規則。替台詞加序號，區分內容相同的規則。
function tagged(key) {
  return { ...c, [key]: c[key].map((rule, i) =>
    rule.again ? { ...rule, again: [['', String(i)]] } : rule) }
}

function plan() {
  const steps = [], s = game.fresh(c), seen = new Set()
  const add = (label, clicks, shot = '', reply) => steps.push({ label, clicks, shot, reply })
  const talk = (label, clicks) => {
    const lines = s.dialogue.map(row => row[1])
    const key = JSON.stringify([lines, s.got])
    add(label, [...clicks, ['dialogue']], seen.has(key) ? '' : label)
    seen.add(key)
    for (const line of lines) for (const [, word] of line.matchAll(/\{[^|}]+\|([^}]+)\}/g)) {
      if (s.asked.includes(word)) continue
      game.follow(c, s, word)
      talk('追問-' + word, [['follow', word]])
    }
  }
  add('開場', [], '開場')
  add('故事',[['story']], '故事')
  talk('進場', [['begin']])
  if (c.guide) add('請亞倫提示', [['hint'],['hint']], '提示')
  add('先開案卷', [['folder']], '字卡不足')
  add('收起案卷', [['close']])
  const investigation = steps.length
  const targets = Object.keys(c.targets)
  const hill=c.cast.find(m=>m.look?.model==='mound')
  if(hill){
    const donkey=hill.look.donkey
    targets.splice(targets.indexOf(donkey),1)
    targets.splice(targets.indexOf(hill.id)+1,0,donkey)
  }
  for (const target of targets) {
    add('選-' + target, [['target', target]], '選-' + target)
    for (const verb of Object.keys(c.verbs).filter(v => v !== 'show')) {
      const count = game.beats(c.scene[verb][target], s.truth).length
      for (let i = 0; i < count; i++) {
        game.act(c, s, verb, target)
        talk([target, verb, i+1].join('-'), [['verb', verb]])
      }
    }
  }
  for (const item of s.items) for (const target of targets) {
    const count = game.beats(c.scene.show[item][target], s.truth).length
    for (let i = 0; i < count; i++) {
      game.act(c, s, 'show', target, item)
      talk([target, item, i+1].join('-'), [['target', target], ['verb', 'show'], ['item', item]])
    }
  }
  add('案卷', [['folder']], '案卷')
  const checks = tagged('checks'), errors = new Map()
  const cards = [...s.cards]
  for (const facts of combinations(c.questions.map(() => cards))) {
    const reply = game.checkFacts(checks, facts)
    if (reply && !errors.has(reply.again[0]?.[1])) errors.set(reply.again[0]?.[1], facts)
  }
  const fill = (values, slot, option) => values.flatMap((value, i) => [[slot, String(i)], [option, value]])
  for (const [index, facts] of errors)
    add('錯填 ' + index, [...fill(facts, 'factSlot', 'fact'), ['file']], '', game.checkFacts(c, facts)?.again)
  const correctCards=c.correct.map((reading,slot)=>cards.find(id=>c.cards[id].reads[String(slot)]===reading))
  if (correctCards.some(value => !value) || game.checkFacts(c, correctCards))
    throw Error('無法寫下正確案情')
  add('律法卷', [...fill(correctCards, 'factSlot', 'fact'), ['file']], '律法卷')

  const rules = tagged('rules'), again = new Map(), next = new Map()
  const verdict = values => Object.fromEntries(c.slots.map(([key], i) => [key, values[i]]))
  for (const values of combinations(c.slots.map(([, options]) => Object.keys(options)))) {
    const result = game.judge(rules, verdict(values), c.correct)
    if (result.again && !again.has(result.again[0][1])) again.set(result.again[0][1], values)
    if (result.next && !next.has(result.next)) next.set(result.next, values)
  }
  const wrongLaw = c.rules.find(r=>r.again && r.match?.law && Object.keys(r.match).length===1)
  if (wrongLaw) add('選錯律法', [['useLaw',[wrongLaw.match.law].flat()[0]]], '選錯律法', wrongLaw.again)
  const originalLaw = c.solutions[0][0]
  add('判決', [['useLaw',originalLaw]])
  const replay = steps.slice(investigation).filter(step => !step.reply).flatMap(step => step.clicks)
  const judge = values => [...fill(values, 'slot', 'fill'), ['judge'], ...(c.tone==='莊重'?[['confirmJoke']]:[])] // 莊重的案子宣判前一定再問一次
  for (const [index, values] of again)
    if (values[0]===c.solutions[0][0]) {
      // 離譜判決先問「真的要這樣判？」，按〈我再想想〉回來；演出來的樣子由 joke.mjs 看。
      if (game.jokeFor(c,verdict(values),c.correct)) {
        add('問一次 ' + index,judge(values),'',[['亞倫',game.verdictText(c,{verdict:verdict(values)})]])
        add('再想想 ' + index,[['cancelJoke']])
      } else add('重填 ' + index,judge(values),'',game.judge(c,verdict(values),c.correct).again)
    }
  const ending = (label, values, win) => {
    const result = game.judge(c, verdict(values), c.correct)
    if (win ? !result.win : result.next !== label) throw Error('判決不符 ' + label)
    add(label, judge(values), label + '-演出')
    add('略過演出', [['skip']], label + (win ? '-結果頂' : '-隔天'))
    if (win) for (const [index,swap] of c.swaps.entries()) {
      add('假設 ' + index, [['swap', String(index)]])
      if (!swap.ending) continue
      const values = swap.solution
      if (!values) throw Error('假設缺少正解 '+index)
      add('假設律法 '+index, [['trial']], '假設律法'+index)
      if (swap.law !== originalLaw) {
        const conflict = game.judge(c,{law:originalLaw},swap.facts,swap.truth)
        add('選錯律法 '+index, [['useLaw',originalLaw]], '選錯律法-'+index, conflict.again)
      }
      add('取消假設 '+index, [['close']])
      add('再審 '+index, [['trial'],['useLaw',swap.law],...judge(values)], '假設演出'+index)
      add('審過了 '+index, [['skip']], '審過了'+index)
    }
    add('捲到底', [['bottom']], label + '-結果底')
    add('結果關於', [['about']], label+'-關於')
    add('回到結果', [['back']])
    if (!win) add('重審', [['retry']])
  }
  const alternative = c.swaps.find(swap=>swap.ending)
  // 假設裡的事實不一定有字卡可以填（例如第三案的「牛先被頂死」），填了也可能當場被擋回（第四、五案），這兩種都不試
  const wrongCards = alternative?.facts.map((reading,slot)=>cards.find(id=>c.cards[id].reads[String(slot)]===reading)) ?? []
  const fillable = !!alternative && wrongCards.every(Boolean) && !game.checkFacts(c,wrongCards)
  const wrong = fillable && [alternative.solution,...next.values()].find(choice=>game.judge(c,verdict(choice),alternative.facts).next)
  if (fillable && wrong) {
    add('判決全對查明錯', [['tab','facts'],...fill(wrongCards,'factSlot','fact'),['file'],['tab','verdict']])
    add('錯判演出', judge(wrong))
    add('錯寫結果', [['skip']], '錯寫結果')
    add('重查事情經過', [['retry']], '重查事情經過')
    add('更正事情經過', [...fill(correctCards,'factSlot','fact'),['file'],['tab','verdict']])
  }
  if(fillable){
    const law = c.solutions[0][0]
    add('查明對不上', [['tab','facts'],...fill(wrongCards,'factSlot','fact'),['file'],['tab','law'],['useLaw',law]], '查明對不上', game.judge(c,{law},alternative.facts).again)
    add('回去改查明', [['goFacts','facts']], '回去改查明')
    add('改好回判決', [...fill(correctCards,'factSlot','fact'),['file']])
  }
  for (const key of Object.keys(c.next)) {
    if (!next.has(key)) {
      const swap = c.swaps.find(item=>item.solution && game.judge(c,verdict(item.solution),item.facts).next===key)
      if (!swap) throw Error('無法觸發 '+key)
      const cardsForSwap = swap.facts.map((reading,slot)=>cards.find(id=>c.cards[id].reads[slot]===reading))
      add('錯寫案情 '+key,[['tab','facts'],...fill(cardsForSwap,'factSlot','fact'),['file'],['useLaw',swap.law]])
      add(key,judge(swap.solution),key+'-演出')
      add('略過演出',[['skip']],key+'-隔天')
      add('重審',[['retry'],...fill(correctCards,'factSlot','fact'),['file'],['useLaw',originalLaw]])
      continue
    }
    ending(key, next.get(key), false)
  }
  c.solutions.forEach((values, i) => {
    if (i) add('重新蒐證', [['menu'],['confirmRestart'],['restart'], ['begin'], ['dialogue'], ...replay])
    ending('正解' + (i+1), values, true)
  })
  return steps
}

const steps = plan()
if (args.includes('--plan')) {
  for (const { label, clicks, shot } of steps)
    console.log(label, clicks.map(pair => pair.join('/')).join(' '), shot ? '📷' : '')
  console.log(steps.length, '步', steps.filter(step => step.shot).length, '張')
} else await run()

function serve() {
  const dist = join(root, 'dist')
  const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json',
    woff2: 'font/woff2', png: 'image/png', webp: 'image/webp', svg: 'image/svg+xml', glb: 'model/gltf-binary', wasm: 'application/wasm' }
  return createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
    const file = resolve(dist, '.' + (path === '/' ? '/index.html' : path))
    if (!file.startsWith(dist + (process.platform === 'win32' ? '\\' : '/'))) return res.end()
    res.setHeader('Content-Type', types[extname(file).slice(1)] ?? 'application/octet-stream')
    createReadStream(file).on('error', () => res.writeHead(404).end()).pipe(res)
  })
}

// 在頁面內檢查實際可見範圍，捲動區內可捲到的內容另計。
function measure() {
  const issues = new Set()
  if (document.documentElement.scrollWidth > innerWidth) issues.add('橫向溢出')
  for (const node of document.querySelectorAll('button,summary,main p,aside p,h1,h2,h3,.got,.ruling,small')) {
    const r = node.getBoundingClientRect()
    if (!r.width || !r.height || getComputedStyle(node).visibility !== 'visible') continue
    const label = node.innerText.trim().replace(/\s+/g, ' ').slice(0, 12) || node.dataset.action || node.tagName
    const button = node.matches('button,summary')
    if (button && !node.matches('[data-action="follow"]') && r.height < 40) issues.add('高度不足 40 ' + label)
    let clipped = false, hasScroller = false, top = 0, bottom = innerHeight, left = 0, right = innerWidth
    let hitLeft = 0, hitTop = 0, hitRight = innerWidth, hitBottom = innerHeight
    for (let parent = node.parentElement; parent; parent = parent.parentElement) {
      const box = parent.getBoundingClientRect(), style = getComputedStyle(parent)
      const scrollY = ['auto','scroll'].includes(style.overflowY) && parent.scrollHeight > parent.clientHeight
      const scrollX = ['auto','scroll'].includes(style.overflowX) && parent.scrollWidth > parent.clientWidth
      hasScroller ||= scrollY || scrollX
      if (scrollY) {
        top = Math.max(top, box.top + parent.clientTop)
        bottom = Math.min(bottom, box.top + parent.clientTop + parent.clientHeight)
        if (r.bottom <= box.top || r.top >= box.bottom) clipped = true
      }
      if (scrollX) {
        left = Math.max(left, box.left + parent.clientLeft)
        right = Math.min(right, box.left + parent.clientLeft + parent.clientWidth)
        if (r.right <= box.left || r.left >= box.right) clipped = true
      }
      if (scrollY || scrollX) {
        hitLeft = Math.max(hitLeft, box.left + parent.clientLeft)
        hitTop = Math.max(hitTop, box.top + parent.clientTop)
        hitRight = Math.min(hitRight, box.left + parent.clientLeft + parent.clientWidth)
        hitBottom = Math.min(hitBottom, box.top + parent.clientTop + parent.clientHeight)
      }
    }
    if (clipped) continue
    if (!hasScroller && (r.left < left-4 || r.right > right+4 || r.top < top-4 || r.bottom > bottom+4))
      issues.add((button ? '按鈕超出畫面 ' : '文字超出畫面 ') + label)
    const style = getComputedStyle(node)
    if (node.clientWidth && ((style.overflowX === 'hidden' && node.scrollWidth > node.clientWidth+1) ||
        (style.overflowY === 'hidden' && node.scrollHeight > node.clientHeight+1)))
      issues.add('文字被切 ' + label)
    if (button && !node.disabled) {
      const x = r.x+r.width/2, y = r.y+r.height/2
      if (x >= hitLeft && x <= hitRight && y >= hitTop && y <= hitBottom) {
        const hit = document.elementFromPoint(x, y)
        // 捲動區裡剛好捲到一半的，捲到中間再看一次；真的按不到才算被蓋住。
        if (hit && !node.contains(hit)) {
          let scroller = node.parentElement
          while (scroller && !(scroller.scrollHeight > scroller.clientHeight && ['auto','scroll'].includes(getComputedStyle(scroller).overflowY))) scroller = scroller.parentElement
          const top = scroller?.scrollTop
          if (scroller) node.scrollIntoView({ block: 'center', behavior: 'instant' })
          const again = node.getBoundingClientRect(), now = document.elementFromPoint(again.x+again.width/2, again.y+again.height/2)
          if (!now || !node.contains(now)) issues.add('按鈕被蓋住 ' + label)
          if (scroller) scroller.scrollTop = top
        }
      }
    }
  }
  return [...issues]
}

async function overview(t, size, files) {
  const columns = Math.ceil(Math.sqrt(files.length))
  const width = columns * 300, height = Math.ceil(files.length / columns) * 240
  await t.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
  const { frameTree } = await t.send('Page.getFrameTree')
  await t.send('Page.setDocumentContent', { frameId: frameTree.frame.id, html:
    '<style>body{margin:0;background:#222;color:white;display:grid;grid-template-columns:repeat('+columns+',300px)}' +
    'figure{margin:0;height:240px;text-align:center}canvas{display:block;margin:auto}</style>' })
  for (const file of files) {
    const src = readFileSync(file).toString('base64')
    const caption = file.split(/[\\/]/).pop().slice(size.length+1, -4)
    await t.evaluate(`(async()=>{const figure=document.createElement('figure'), image=new Image(), small=document.createElement('canvas')
      figure.append(small,document.createElement('figcaption'))
      figure.lastChild.textContent=${JSON.stringify(caption)}
      document.body.append(figure)
      image.src='data:image/png;base64,${src}'
      await image.decode()
      // 只留縮圖；上百張原圖一起留著會讓瀏覽器斷線。
      const scale=Math.min(296/image.width,214/image.height)
      small.width=image.width*scale; small.height=image.height*scale
      small.getContext('2d').drawImage(image,0,0,small.width,small.height)
      image.src=''})()`)
  }
  // 用 JPEG：一次傳回的圖超過約 4 MB，Node 的連線會中斷。
  const { data } = await t.send('Page.captureScreenshot', { format: 'jpeg', quality: 85 })
  writeFileSync(join(out, size+'-總覽.jpg'), Buffer.from(data, 'base64'))
}

async function walk(size, url, launch, sleep) {
  const [width, height] = size.split('x').map(Number)
  const issues = [], files = []
  let t, count = 0, label = '啟動'
  try {
    t = await launch({ width, height, mobile: width <= 844, gpu: true })
    await t.send('Page.addScriptToEvaluateOnNewDocument', { source:
      "if(location.origin!=='null'){localStorage.clear()}" })
    await t.send('Page.navigate', { url })
    const wait = async condition => {
      for (let i = 0; i < 200; i++) {
        if (await t.evaluate(condition).catch(() => false)) return
        await sleep(100)
      }
      throw Error('等待逾時 ' + condition)
    }
    await wait('!!window.__game && !!document.querySelector("[data-action=begin]")')
    await t.evaluate('document.fonts.ready.then(()=>true)')
    for (const step of steps) {
      label = step.label
      for (const [action, value = ''] of step.clicks) {
        if (action === 'skip') await sleep(650)
        const error = await t.evaluate(`(async()=>{
          const action=${JSON.stringify(action)}, id=${JSON.stringify(value)}
          if(action==='bottom') {
            const panel=document.querySelector('.result-content')
            panel.scrollTop=panel.scrollHeight
            return
          }
          if(action==='story') return document.querySelector('.story-paper').click()
          if(action==='dialogue') return document.querySelector('.dialogue').click()
          await Promise.all(document.getAnimations().filter(a=>a.animationName==='unroll').map(a=>a.finished))
          const button=[...document.querySelectorAll('[data-action]')].find(b=>b.dataset.action===action && b.dataset.id===id)
          if(!button || button.disabled) throw Error(action+'/'+id+' 無法點選')
          button.scrollIntoView({block:'nearest',inline:'nearest'})
          const r=button.getBoundingClientRect()
          const x=r.x+r.width/2,y=r.y+r.height/2
          let left=0,top=0,right=innerWidth,bottom=innerHeight
          for(let p=button.parentElement;p;p=p.parentElement){const s=getComputedStyle(p),b=p.getBoundingClientRect()
            if((['auto','scroll'].includes(s.overflowY)&&p.scrollHeight>p.clientHeight)||
               (['auto','scroll'].includes(s.overflowX)&&p.scrollWidth>p.clientWidth)){
              left=Math.max(left,b.left+p.clientLeft);top=Math.max(top,b.top+p.clientTop)
              right=Math.min(right,b.left+p.clientLeft+p.clientWidth);bottom=Math.min(bottom,b.top+p.clientTop+p.clientHeight)
            }}
          const hit=x>=left&&x<=right&&y>=top&&y<=bottom?document.elementFromPoint(x,y):null
          button.click()
          if(hit && !button.contains(hit)) return action+'/'+id+' 被蓋住'
        })()`)
        if (error) issues.push(label + ' ' + error)
        if (action === 'skip') await wait('window.__game.state.phase==="result"')
        if (action === 'next') await wait('location.hash==="#case-'+value+'" && !!document.querySelector("[data-action=begin]")')
      }
      if (label==='錯寫結果' && !await t.evaluate("document.querySelector('.result-content')?.innerText.includes('你寫的：')"))
        issues.push(label+' 缺少事情經過')
      if (label.startsWith('審過了 ') || label==='略過演出' || label==='結果關於') {
        const page = await t.evaluate("document.querySelector('main.result')?.innerText || ''")
        const required = label==='結果關於' ? ['關於這個遊戲'] : label.startsWith('審過了 ') ? ['審過了'] :
          step.shot.endsWith('隔天') ? ['這一案沒判對','你判的：','隔天早上','重新審這一案'] : [c.tone==='莊重' ? '如果當時' : '今天的成績單']
        if (required.some(text=>!page.includes(text))) issues.push(label+' 結果頁缺字')
      }
      if (step.reply) {
        const text = await t.evaluate("document.querySelector('.reply')?.innerText || ''")
        if (/[{}]|undefined/.test(text) || step.reply.some(([, line]) => !text.includes(line)))
          issues.push(label + ' 台詞異常 ' + text)
      }
      if (step.shot || step.reply) {
        await sleep(step.shot ? 1000 : 30)
        // 電腦忙的時候一秒還不夠卷軸展開；等畫面上會結束的動畫走完再量，最多等八秒。
        if (step.shot) await t.evaluate(`Promise.race([new Promise(done=>setTimeout(done,8000)),
          Promise.all(document.getAnimations().filter(a=>a.playState==='running'&&a.effect?.getComputedTiming().endTime<1e4).map(a=>a.finished.catch(()=>0)))]).then(()=>true)`)
        for (const issue of await t.evaluate('('+measure+')()')) issues.push(label + ' ' + issue)
      }
      if (step.shot) {
        const number = String(files.length+1).padStart(2,'0')
        const file = join(out, size+'-'+number+'-'+step.shot.replace(/[<>:"/\\|?*]/g,'_')+'.png')
        await t.shot(file)
        files.push(file)
      }
      count++
    }
    await overview(t, size, files)
  } catch (error) {
    issues.push(label + ' ' + error.message)
  } finally {
    if (t) {
      issues.push(...t.consoleLog.filter(line => /^\[(error|exception)\]/.test(line)))
      await t.close()
    }
  }
  return { size, count, issues }
}

async function run() {
  const { launch, sleep, SLOW, pool } = await import('../../../../tools/browser.mjs').catch(error => {
    if (error.code !== 'ERR_MODULE_NOT_FOUND') throw error
    return import('../../../../../../tools/browser.mjs')
  })
  mkdirSync(out, { recursive: true })
  const server = address ? null : serve()
  if (server) await new Promise((done, fail) => server.once('error', fail).listen(0, '127.0.0.1', done))
  try {
    const url = new URL(address ?? 'http://127.0.0.1:'+server.address().port+'/')
    url.searchParams.set('check', '')
    url.hash = 'case-' + id
    const results = []
    await pool(sizes.split(','), SLOW ? 1 : 4, async size => results.push(await walk(size, url.href, launch, sleep)))
    console.log('尺寸\t步數\t問題')
    for (const { size, count, issues } of results) console.log(size, count, issues.length)
    for (const { size, issues } of results) for (const issue of issues) console.log(size, issue)
    if (results.some(result => result.issues.length)) process.exitCode = 1
  } finally {
    server?.close()
  }
}
