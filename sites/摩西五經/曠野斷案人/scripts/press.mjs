// 交給使用者試玩之前必跑，要 0 個問題。
// 每一個畫面上看得到的按鈕都真的按一次（用滑鼠點在按鈕中間），找出：按了沒反應、被別的東西蓋住、在畫面外、按了出錯。
// 另外每一格都看名牌：全景要浮在人頭上，其他鏡頭要收在上面一排，掉在畫面中間就算錯。
// node scripts/press.mjs <網址> <案子 id> <寬x高> [只跑哪幾組，例如 open,win]
// 從下面每一種狀態出發，按到出現沒看過的畫面就繼續往下按。六個瀏覽器同時跑，一分半左右。
import { readFileSync } from 'node:fs'
const { launch, sleep, SLOW } = await import('../../../../tools/browser.mjs').catch(() => import('../../../../../../tools/browser.mjs'));
const [url,id,size='1440x900',only='']=process.argv.slice(2),[w,h]=size.split('x').map(Number)
const c=JSON.parse(readFileSync(new URL('../src/data/cases.json',import.meta.url),'utf8')).find(x=>x.id===id)
const cardFor=(read,slot)=>Object.keys(c.cards).find(k=>c.cards[k].reads[String(slot)]===read)
const verdict=row=>Object.fromEntries(c.slots.map(([k],i)=>[k,row[i]]))
const truth=c.truths[0],all={phase:'play',truth,cards:Object.keys(c.cards),items:Object.keys(c.items),times:Object.fromEntries(c.heard.map(k=>[k,1]))}
const filed=reads=>({facts:reads.map(cardFor),filed:reads})
const right={...all,...filed(c.correct),verdict:verdict(c.solutions[0])}
const joke=c.jokes?.[0]&&{...right.verdict,...Object.fromEntries(Object.entries(c.jokes[0].match).map(([k,v])=>[k,[v].flat()[0]]))}
const seeds={open:{phase:'story'},known:all,picked:{...all,target:c.cast.find(m=>c.targets[m.id]).id},facts:{...all,tab:'facts',facts:c.questions.map(()=>Object.keys(c.cards)[0])},law:{...right,tab:'law',verdict:{}},verdict:{...right,tab:'verdict'},
  ...(joke?{joke:{...right,tab:'verdict',verdict:joke}}:{}),win:{...right,phase:'result'},
  ...Object.fromEntries(Object.keys(c.next).map(next=>['wrong-'+next,{...right,phase:'result',next}]))}
const bad=new Map(),seen=new Set(),done=new Set();let presses=0,left=0
const names=Object.keys(seeds).filter(n=>!only||only.split(',').includes(n)),queue=names.map(n=>({state:seeds[n],path:[],key:''})),end=Date.now()+(SLOW?2400000:360000);let busy=0
async function crawl(){
  const t=await launch({width:w,height:h,mobile:w<=844,gpu:true}),js=x=>t.evaluate(x)
  const load=async state=>{
    for(let i=0;i<100 && !(await js("!!window.__game?.state && location.hash==='#case-"+id+"'"));i++)await sleep(60)
    await js(`(()=>{localStorage.clear();return window.__game.load(${Object.keys(state).length?JSON.stringify(JSON.stringify(state)):'null'})})()`)
    await still()
  }
  const watch=()=>js(`if(!window.__watch){window.__watch=1;window.__loose='';let n=0;const f=()=>{const box=document.querySelector('#names'),dock=box.classList.contains('dock'),near=document.querySelector('canvas').dataset.camera,show=[...box.querySelectorAll('button')].filter(b=>b.getClientRects().length&&getComputedStyle(b).visibility!=='hidden');n=show.length&&!dock&&(near||show.some(b=>!b.classList.contains('floating')))?n+1:0;if(n>3)window.__loose='鏡頭 '+(near||'全景')+'：'+show.map(b=>b.innerText).join('、');requestAnimationFrame(f)};f()}`)
  const sig=()=>js("JSON.stringify([document.querySelector('#guide .aaron')?.getAnimations().map(a=>a.startTime)??0,location.hash,document.querySelector('main').className,document.querySelector('main').hidden,...['main','aside','header'].map(q=>document.querySelector(q)?.innerHTML),...[...document.querySelectorAll('body>div,body>dialog,body>nav')].map(e=>e.innerHTML+e.className),document.querySelector('canvas').dataset.camera,[...document.querySelectorAll('details')].map(d=>d.open),[...document.querySelectorAll('section,.result-content')].map(e=>e.scrollTop),window.__game?.state])")
  const key=()=>js("(()=>{const s=window.__game?.state;if(!s)return 'lobby';const on=e=>e.getClientRects().length;return [document.querySelector('main').className,s.phase,s.tab,!!s.original,!!s.next,!!s.jokePending,!!s.flags.length,!!s.factFlags.length,!!document.querySelector('main .about-banner'),document.querySelector('dialog[open]')?.className,document.querySelector('canvas').dataset.camera?'近景':'全景',[...new Set([...document.querySelectorAll('button')].filter(on).map(b=>b.dataset.action).filter(a=>!['fact','factSlot','slot','fill','follow','hint'].includes(a)))].sort().join()].join('|')})()")
  async function still(){ // 等話講完、畫面停下來；演出中不等
    await watch()
    for(let i=0,last='';i<60;i++){
      if(await js("!!document.querySelector('dialog[open]')")){
        await js("Promise.all(document.querySelector('dialog').getAnimations({subtree:true}).map(a=>a.finished.catch(()=>{})))")
        return
      }
      if(await js("!window.__game?.state || window.__game.state.phase==='acting'"))return
      if(await js("!!document.querySelector('.story-paper .waiting')"))await js("document.querySelector('.story-paper').click()")
      if(await js("!!document.querySelector('canvas').dataset.speaking"))await js("document.querySelector('main.play .dialogue')?.click()")
      const now=await js("document.getAnimations().some(a=>a.playState==='running'&&a.effect.getComputedTiming().iterations!==Infinity)")?'動':await sig();if(now===last&&now!=='動')return;last=now;await sleep(30)
    }
  }
  const list=()=>js("[...(document.querySelector('dialog[open]')??document).querySelectorAll('button,summary,a[href]')].filter(b=>b.getClientRects().length&&getComputedStyle(b).visibility!=='hidden'&&!b.disabled).map(b=>({tag:b.tagName,a:b.dataset.action??'',id:b.dataset.id??'',text:(b.getAttribute('aria-label')||b.innerText).replace(/\\s+/g,' ').trim().slice(0,22),on:b.classList.contains('selected')||!!b.querySelector('.selected')||b.getAttribute('aria-pressed')==='true',href:b.getAttribute('href')??''}))")
  const find=b=>`[...(document.querySelector('dialog[open]')??document).querySelectorAll('${b.tag==='A'?'a[href]':b.tag.toLowerCase()}')].find(e=>e.getClientRects().length&&(e.dataset.action??'')===${JSON.stringify(b.a)}&&(e.dataset.id??'')===${JSON.stringify(b.id)}&&(e.getAttribute('aria-label')||e.innerText).replace(/\\s+/g,' ').trim().slice(0,22)===${JSON.stringify(b.text)})`
  async function press(b){
    const at=await js(`(()=>{const e=${find(b)};if(!e)return null;e.scrollIntoView({block:'nearest',inline:'nearest'});const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,top=document.elementFromPoint(x,y);return {x,y,out:x<0||y<0||x>innerWidth||y>innerHeight,free:!!top&&(e===top||e.contains(top)||top.contains(e)&&false),who:top?.className||top?.tagName}})()`)
    if(!at)return 'gone'
    if(at.out)return 'out'
    if(!at.free)return 'covered:'+at.who
    await t.click(at.x,at.y);presses++;return ''
  }
  try{
    await t.send('Page.navigate',{url:url+'?check&plain#case-'+id});for(let i=0;i<100&&!(await js("!!window.__game?.state").catch(()=>0));i++)await sleep(60)
    while(Date.now()<end){
      const one=queue.shift();if(!one){if(!busy)break;await sleep(60);continue}
      if(one.key&&seen.has(one.key))continue
      busy++
      try{
        const again=async()=>{await load(one.state);for(const b of one.path){await press(b);await still()}}
        await again();const here=await key();if(seen.has(here))continue
        seen.add(here)
        const buttons=(await list()).filter(b=>{
          if (b.a==='menu' || b.a==='confirmRestart') {
            const k=b.a+here.split('|')[0]
            if(done.has(k))return false
            done.add(k)
          } // 字卡這類一樣的按鈕，同一種畫面按過一次就好
          if(!['fact','factSlot','slot','fill','follow','target','item','swap','useLaw','sound','case','menuSound'].includes(b.a))return true
          const k=here.split('|').slice(1,6).join()+b.a+b.id;if(done.has(k))return false;done.add(k);return true
        })
        for(const b of buttons){
          if(Date.now()>end)break
          if(b.tag==='A'){if(!/^(https?:|\.|\/|#)/.test(b.href))bad.set(here+b.text,[here,b.text,'連結是空的']);const r=await js(`(()=>{const e=${find(b)};if(!e)return 1;e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect(),q=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!q&&(e===q||e.contains(q))})()`);if(!r)bad.set(here+b.text,[here,b.text,'連結被蓋住']);continue}
          const before=await sig(),result=await press(b)
          if(result==='gone')continue
          if(result){bad.set(here+b.a+b.id,[here,b.text,result]);continue}
          let changed=false;for(let i=0;i<9&&!changed;i++){await sleep(45);changed=(await sig().catch(()=>'reload'))!==before}
          if(!changed&&!b.on)bad.set(here+b.a+b.id,[here,b.text,'按了沒反應'])
          const loose=await js('window.__loose').catch(()=>'');if(loose){bad.set('名牌'+loose,[here,b.text,'名牌掉在畫面中間（'+loose+'）']);await js("window.__loose=''")}
          if(b.tag==='SUMMARY'){await press(b);continue}
          if(!changed)continue
          await still();const now=await key().catch(()=>here)
          if(now===here){await again();continue}
          if(now!=='lobby'&&!seen.has(now)&&!queue.some(q=>q.key===now)&&new URL(await js('location.href')).hash.endsWith(id)){
            const saved=await js('window.__game.state')
            await load(saved);queue.push(await key()===now?{state:saved,path:[],key:now}:{state:one.state,path:[...one.path,b],key:now})
          }else if(!(await js('location.href')).endsWith(id)){await js(`location.hash='case-${id}'`);await sleep(200)}
          await again()
        }
      }finally{busy--}
    }
  }catch(e){bad.set('中斷'+e.message,['','中斷',e.message])}
  for(const l of t.consoleLog.filter(l=>/^\[(error|exception)\]/.test(l)))bad.set(l,['','程式錯誤',l.slice(0,160)])
  await t.close().catch(error=>{if(error.code!=='EBUSY')throw error})
}
await Promise.all(Array.from({length:SLOW?2:6},crawl));left=new Set(queue.map(q=>q.key).filter(k=>!seen.has(k))).size
console.log(`${c.title} ${size}：${seen.size} 種畫面，按了 ${presses} 次，有問題 ${bad.size} 個${left?`；時間到，還有 ${left} 個畫面沒按`:''}`)
for(const [where,what,why] of bad.values())console.log(' ✗',what,'｜',why,'｜',where)
process.exit(bad.size||left?1:0)
