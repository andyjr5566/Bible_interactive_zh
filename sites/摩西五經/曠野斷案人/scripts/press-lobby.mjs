// 審案以外的每一頁（主畫面、審過的案子、試玩間、早上、日落、三天審完了）：看得到的按鈕都真的按一次，要 0 個問題。
// 找出：按了沒反應、被別的東西蓋住、在畫面外、按了出錯、進不了案子。審案裡面的按鈕用 press.mjs。
// node scripts/press-lobby.mjs <網址> [寬x高…]
const {launch,sleep}=await import('../../../../tools/browser.mjs').catch(()=>import('../../../../../../tools/browser.mjs'))
const [url,...rest]=process.argv.slice(2)
if(!url) throw new Error('node scripts/press-lobby.mjs <網址> [寬x高…]')
const p='wilderness-judge:'
const seeds={
  第一次來:{},
  玩過了:{[p+'record']:{unlocked:true,started:true,played:[['borrowed-donkey',[true,false,true]],['ox-gores-ox',[true,true,true]]]}}
}
async function crawl(size){
  const [width,height]=size.split('x').map(Number)
  const t=await launch({width,height,mobile:width<=844,gpu:true}),js=x=>t.evaluate(x)
  const bad=[],seen=new Set(),done=new Set();let presses=0
  const wait=async x=>{for(let i=0;i<120;i++){if(await js(x).catch(()=>0))return true;await sleep(50)}return false}
  const settle=async()=>{
    await wait("window.__game&&!!document.querySelector('main button')&&!document.querySelector('main').innerText.includes('稍等')")
    await js("document.querySelector('.story-paper .waiting')&&document.querySelector('.story-paper').click()")
    await wait("!document.getAnimations().some(a=>a.playState==='running'&&a.effect.getComputedTiming().iterations!==Infinity)")
  }
  const list=()=>js("[...(document.querySelector('dialog[open]')??document).querySelectorAll('button,summary,a[href]')].filter(b=>b.getClientRects().length&&getComputedStyle(b).visibility!=='hidden'&&!b.disabled).map((b,n)=>({n,tag:b.tagName,a:b.dataset.action??'',id:b.dataset.id??'',text:(b.getAttribute('aria-label')||b.innerText).replace(/\\s+/g,' ').trim().slice(0,24),on:b.classList.contains('selected')}))")
  const sig=()=>js("JSON.stringify([location.hash,document.querySelector('main').className,document.querySelector('main').innerHTML,document.querySelector('header').innerHTML,[...document.querySelectorAll('body>dialog,body>nav,body>div')].map(e=>e.innerHTML+e.className),window.__game?.state?.phase])")
  const key=()=>js("[document.querySelector('main').className,document.querySelector('main h2')?.innerText,!!document.querySelector('dialog[open]'),!!window.__game?.state,window.__game?.run?.day,[...new Set([...document.querySelectorAll('button')].filter(b=>b.getClientRects().length).map(b=>b.dataset.action))].sort().join()].join('|')")
  const find=b=>`[...(document.querySelector('dialog[open]')??document).querySelectorAll('button,summary,a[href]')].filter(b=>b.getClientRects().length&&getComputedStyle(b).visibility!=='hidden'&&!b.disabled)[${b.n}]`
  async function press(b){
    const at=await js(`(()=>{const e=${find(b)};if(!e)return null;e.scrollIntoView({block:'nearest',inline:'nearest'});const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,top=document.elementFromPoint(x,y);return {x,y,out:x<0||y<0||x>innerWidth||y>innerHeight,free:!!top&&(e===top||e.contains(top)),who:top?.className||top?.tagName}})()`)
    if(!at)return '不見了'
    if(at.out)return '在畫面外'
    if(!at.free)return '被蓋住：'+at.who
    if(b.tag==='A')return ''
    await t.click(at.x,at.y);presses++;return ''
  }
  async function open(node){
    await t.send('Page.navigate',{url:url+'?check&plain&n='+Math.random()})
    await wait('!!window.__game')
    await js(`localStorage.clear();for(const [k,v] of Object.entries(${JSON.stringify(seeds[node.seed])}))localStorage.setItem(k,JSON.stringify(v))`)
    await t.send('Page.reload');await sleep(80);await settle()
    for(const b of node.path){await press(b);await sleep(120);await settle()}
  }
  const queue=Object.keys(seeds).map(seed=>({seed,path:[]}))
  try{
    while(queue.length){
      const node=queue.shift();await open(node)
      const here=node.seed+await key();if(seen.has(here))continue
      seen.add(here)
      const where=node.seed+' › '+(node.path.map(b=>b.text).join(' › ')||'主畫面')
      for(const [i,b] of (await list()).entries()){
        if(['jump','visit','replay','filter'].includes(b.a)||b.tag==='A'){ // 一樣的按鈕按過一次就好
          const k=node.seed+b.a+b.id+b.text;if(done.has(k))continue;done.add(k)
        }
        if(i)await open(node)
        const before=await sig(),result=await press(b)
        if(result){bad.push([where,b.text,result]);continue}
        if(b.tag==='A')continue
        let changed=false
        for(let k=0;k<14&&!changed;k++){await sleep(50);changed=(await sig().catch(()=>'x'))!==before}
        if(!changed&&!b.on){bad.push([where,b.text,'按了沒反應']);continue}
        await settle()
        if(['jump','replay','startCase','tutorial'].includes(b.a)&&!await wait("!!window.__game?.state"))bad.push([where,b.text,'進不了案子'])
        const next=node.seed+await key()
        if(!await js('!!window.__game?.state')&&!seen.has(next))queue.push({seed:node.seed,path:[...node.path,b]})
      }
    }
    for(const line of t.consoleLog.filter(x=>x.includes('[error]')||x.includes('[exception]')))bad.push(['','',line])
  }finally{await t.close()}
  console.log(size,'看過',seen.size,'種畫面，按了',presses,'次，',bad.length,'個問題')
  for(const row of bad)console.log('  !!',row.join('｜'))
  if(bad.length)process.exitCode=1
}
await Promise.all((rest.length?rest:['1440x900','844x390','390x844']).map(crawl))
