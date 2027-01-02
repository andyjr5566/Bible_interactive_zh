import {selectLeaders,judgeLast} from './finale-tools.mjs'
import {readFileSync,readdirSync} from 'node:fs'
// 審案以外的每一頁（主畫面、審案簿、試玩間、早上、日落、三天審完了）：看得到的按鈕都真的按一次，要 0 個問題。
// 找出：按了沒反應、被別的東西蓋住、在畫面外、按了出錯、進不了案子。審案裡面的按鈕用 press.mjs。
// node scripts/press-lobby.mjs <網址> [寬x高…]　一種尺寸同時開四個瀏覽器分著按。
const {launch,sleep,pool,SLOW}=await import('../../../../tools/browser.mjs').catch(()=>import('../../../../../../tools/browser.mjs'))
const [url,...rest]=process.argv.slice(2)
if(!url) throw new Error('node scripts/press-lobby.mjs <網址> [寬x高…]')
const p='wilderness-judge:'
const first=JSON.parse(readFileSync(new URL('../public/case-files/ox-gores-ox.json',import.meta.url),'utf8'))
const playing=c=>({version:c.version,state:{phase:'play',truth:c.truths[0],
  cards:[],facts:c.correct.map(()=>''),verdict:{},dialogue:c.intro,target:Object.keys(c.targets)[0],tab:''}})
const folder=new URL('../public/case-files/',import.meta.url)
const everyCase=readdirSync(folder).filter(f=>f.endsWith('.json')).map(f=>JSON.parse(readFileSync(new URL(f,folder),'utf8')))
const seeds={
  // 版本故意寫舊的：改版以前玩到一半的人也要進得去。
  每一案都審到一半:Object.fromEntries(everyCase.map(c=>[p+c.id,{...playing(c),version:'old'}])),
  第一次來:{},
  審到一半:{[p+first.id]:{version:first.version,state:{phase:'play',truth:first.truths[0],
    cards:[],facts:first.correct.map(()=>''),verdict:{},dialogue:first.intro,target:'owner',tab:''}}},
  玩過了:{
    [p+'titles:'+first.id]:first.titles.slice(0,2),
    [p+'jokes:'+first.id]:first.jokes.slice(0,4).map((joke,index)=>({
      key:JSON.stringify(joke.match),text:'牛主人說了第 '+(index+1)+' 句話。'
    })),
    [p+'record']:{unlocked:true,started:true,played:[['ox-kills-man',[true,false,true]],['borrowed-donkey',[true,false,true]],['ox-gores-ox',[true,true,true]]]}}
}
async function crawl(size){
  const [width,height]=size.split('x').map(Number)
  const bad=[],seen=new Set(),done=new Set();let presses=0,active=0
  const errors=new Set()
  // 要做的事放在同一個佇列：看一種畫面有哪些按鈕、按其中一顆、走葉忒羅的一拍。做的時候會再長出新的。
  const jobs=Object.keys(seeds).map(seed=>({node:{seed,path:[]}}))
  for(const beat of [6,1,2,3,4,5,7,8,9,10,11,'answer','pick','drink','menu'])jobs.push({beat})
  const worker=async()=>{
  const t=await launch({width,height,mobile:width<=844,gpu:true}),js=x=>t.evaluate(x)
  const wait=async x=>{for(let i=0;i<120;i++){if(await js(x).catch(()=>0))return true;await sleep(50)}return false}
  const still=()=>wait("!document.getAnimations().some(a=>a.playState==='running'&&a.effect.target?.closest('main,dialog,header')&&a.effect.getComputedTiming().iterations!==Infinity)")
  const settle=async()=>{
    await wait("window.__game&&!!document.querySelector('main button,main.finale')&&!document.querySelector('main').innerText.includes('稍等')")
    await js("document.querySelector('.story-paper .waiting')&&document.querySelector('.story-paper').click()")
    await still()
  }
  const list=()=>js("[...(document.querySelector('dialog[open]')??document).querySelectorAll('button,summary,a[href]')].filter(b=>b.getClientRects().length&&getComputedStyle(b).visibility!=='hidden'&&!b.disabled).map((b,n)=>({n,tag:b.tagName,a:b.dataset.action??'',id:b.dataset.id??'',text:(b.getAttribute('aria-label')||b.innerText).replace(/\\s+/g,' ').trim().slice(0,24),on:b.classList.contains('selected')}))")
  const sig=()=>js("JSON.stringify([location.hash,document.querySelector('main')?.className,document.querySelector('main')?.innerHTML,document.querySelector('header')?.innerHTML,document.querySelector('aside')?.innerHTML,[...document.querySelectorAll('body>dialog,body>nav,body>div')].map(e=>e.innerHTML+e.className),window.__game?.state?.phase])")
  const key=()=>js("[document.querySelector('main').className,document.querySelector('main h2')?.innerText,!!document.querySelector('dialog[open]'),!!window.__game?.state,window.__game?.run?.day,[...new Set([...document.querySelectorAll('button')].filter(b=>b.getClientRects().length).map(b=>b.dataset.action))].sort().join()].join('|')")
  const find=b=>`[...(document.querySelector('dialog[open]')??document).querySelectorAll('button,summary,a[href]')].filter(b=>b.getClientRects().length&&getComputedStyle(b).visibility!=='hidden'&&!b.disabled)[${b.n}]`
  // 電腦忙的時候換頁會慢：先等到那一顆真的在那裡，按完等到畫面變了。
  const there=b=>wait('(()=>{const e='+find(b)+';return !!e&&(e.dataset.action??"")==='+JSON.stringify(b.a)+'&&(e.dataset.id??"")==='+JSON.stringify(b.id)+'})()')
  const turned=async before=>{for(let k=0;k<60;k++){await sleep(50);if((await sig().catch(()=>before))!==before)return true}return false}
  async function press(b){
    if(!await there(b))return '不見了'
    await still() // 紙卷展開要三分之一秒，展開以前按不到
    // 長清單在畫面外的卡片捲到了才畫，位置會動：捲過去，等兩格畫面再量。
    await js(`new Promise(done=>{${find(b)}?.scrollIntoView({block:'nearest',inline:'nearest'});requestAnimationFrame(()=>requestAnimationFrame(()=>done(1)))})`)
    const at=await js(`(()=>{const e=${find(b)};if(!e)return null;e.scrollIntoView({block:'nearest',inline:'nearest'});const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,top=document.elementFromPoint(x,y);return {x,y,out:x<0||y<0||x>innerWidth||y>innerHeight,free:!!top&&(e===top||e.contains(top)),who:top?.className||top?.tagName}})()`)
    if(!at)return '不見了'
    if(at.out)return '在畫面外'
    if(!at.free)return '被蓋住：'+at.who
    if(b.tag==='A')return ''
    await t.click(at.x,at.y);presses++;return ''
  }
  async function open(node){
    if(!await js('!!window.__game').catch(()=>false)){
      await t.send('Page.navigate',{url:url+'?check&plain'})
      await wait('!!window.__game')
    }
    await js('history.replaceState(null,"",location.pathname+location.search)')
    await js(`localStorage.clear();for(const [k,v] of Object.entries(${JSON.stringify(seeds[node.seed])}))localStorage.setItem(k,JSON.stringify(v))`)
    // 剛啟動時重新整理會慢：在舊畫面做記號，記號不見了才是新畫面。
    await js('window.__old=true;0')
    await t.send('Page.reload')
    if(!await wait('!window.__old&&!!window.__game'))throw Error('重新整理後沒有載入')
    await settle()
    for(const b of node.path){const before=await sig(),missed=await press(b);if(missed)throw Error(b.text+'：'+missed);await turned(before);await settle()}
  }
  const look=async node=>{
    await open(node)
    const here=node.seed+await key();if(seen.has(here))return
    seen.add(here)
    for(const b of await list()){
      if(node.seed==='每一案都審到一半'&&(['visit','filter'].includes(b.a)||b.a==='jump'&&!b.id.endsWith('/start')))continue // 其他起點按過了
      if(['jump','visit','replay','filter','journalAccount','moreJokes'].includes(b.a)||b.tag==='A'){ // 一樣的按鈕按過一次就好
        const k=node.seed+b.a+b.id+b.text;if(done.has(k))continue;done.add(k)
      }
      jobs.push({node,b})
    }
  }
  const tryButton=async (node,b)=>{
    const where=node.seed+' › '+(node.path.map(b=>b.text).join(' › ')||'主畫面')
    await open(node)
    const before=await sig(),result=await press(b)
    if(result){bad.push([where,b.text,result]);return}
    if(b.tag==='A')return
    if(!await turned(before)&&!b.on){bad.push([where,b.text,'按了沒反應']);return}
    await settle()
    if(['jump','replay','resume','startCase','continueCase','tutorial'].includes(b.a)&&!await wait("!!window.__game?.state||!!document.querySelector('[data-action=continueCase]')"))bad.push([where,b.text,'進不了案子'])
    if(b.a==='jump'&&b.id.endsWith('/start')&&!await js("window.__game?.state?.phase==='story'"))bad.push([where,b.text+' '+b.id,'沒有從頭開始'])
    const next=node.seed+await key()
    if(!await js('!!window.__game?.state||!!document.querySelector("main.finale")')&&!seen.has(next))jobs.push({node:{seed:node.seed,path:[...node.path,b]}})
  }
  // 各拍分開回放，同一顆按鈕在不同拍也要有反應。
  const jump=async (beat,waiting=false)=>{
    await js('window.__game.jumpFinale('+beat+',0,'+waiting+')')
    if(!await wait('document.querySelector("main")?.dataset.beat==="'+beat+'"')) throw Error('沒有第 '+beat+' 拍')
  }
  const checkButton=async (action,id='')=>{
    const found=await wait('!!document.querySelector("[data-action='+action+'][data-id=\\"'+id+'\\"]:enabled")')
    if(!found){bad.push(['葉忒羅',action,'找不到按鈕']);return}
    await still()
    const b=(await list()).find(b=>b.a===action&&b.id===id)
    const before=await sig()
    const result=await press(b)
    if(result)bad.push(['葉忒羅',b.text,result])
    else {
      if(!await turned(before))bad.push(['葉忒羅',b.text,'按了沒反應'])
    }
  }
  const waitButton=async selector=>{
    if(!await wait('!!document.querySelector('+JSON.stringify(selector)+')')) throw Error(selector)
  }
  const finale=async beat=>{
    await open({seed:'玩過了',path:[]})
    if(beat==='answer'){
      await jump(2,true)
      for(const id of ['1','2']){
        await checkButton('answer',id)
        await checkButton('skip')
      }
      await checkButton('answer','0')
    }else if(beat==='pick'){await jump(5,true);await checkButton('pick')}
    else if(beat==='drink'){await jump(9,true);await checkButton('drink')}
    else if(beat==='menu'){
      await jump(1)
      for(const action of ['menu','menuSound','closePaper','home'])await checkButton(action)
    }else if(beat===10){
      await jump(10)
      await checkButton('skip')
      await checkButton('listen')
      await judgeLast(js,checkButton,waitButton)
      await checkButton('next')
      await waitButton('main[data-beat="11"]')
    }else if(beat!==6){await jump(beat);await checkButton('skip')}
    else{
      await jump(6)
      await selectLeaders(js,checkButton,waitButton,true)
      await checkButton('sendLeaders')
    }
  }
  try{
    while(jobs.length||active){
      const job=jobs.shift()
      if(!job){await sleep(60);continue}
      active++
      try{
        if(job.beat)await finale(job.beat)
        else if(job.b)await tryButton(job.node,job.b)
        else await look(job.node)
      }catch(e){bad.push([JSON.stringify(job).slice(0,120),'',e.message])}
      active--
    }
    for(const line of t.consoleLog)if(line.includes('[error]')||line.includes('[exception]'))errors.add(line)
  }finally{await t.close()}
  }
  await Promise.all(Array.from({length:SLOW?1:rest.length===1?6:4},worker))
  for(const line of errors)bad.push(['','',line])
  console.log(size,'看過',seen.size,'種畫面，按了',presses,'次，',bad.length,'個問題')
  for(const row of bad)console.log('  !!',row.join('｜'))
  if(bad.length)process.exitCode=1
}
await pool(rest.length?rest:['1440x900','844x390','740x360','390x844','1024x768','900x900','768x1024'],SLOW?1:2,crawl)
