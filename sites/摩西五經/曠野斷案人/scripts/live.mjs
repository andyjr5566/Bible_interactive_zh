// node scripts/live.mjs <放圖的資料夾>
// 正式站：用全新、沒登入的瀏覽器打開，三天和無盡都走到第一案，看是不是立體畫面、有沒有抓不到的檔案
const {launch,sleep}=await import('../../../../tools/browser.mjs')
const base='https://andyjr5566.github.io/Bible_interactive_zh/',url=base+encodeURI('摩西五經/曠野斷案人/')
const out=process.argv[2]??'.scratch'
await Promise.all([[1440,900,'days'],[390,844,'days'],[1440,900,'endless'],[390,844,'endless']].map(async([width,height,mode])=>{
  const t=await launch({width,height,mobile:width<500,gpu:true}),bad=[]
  t.onEvent(m=>{if(m.method==='Network.responseReceived'&&m.params.response.status>=400)bad.push(m.params.response.status+' '+m.params.response.url)})
  const click=a=>t.evaluate(`(()=>{const b=document.querySelector('[data-action=${a}]');b?.click();return !!b})()`)
  try{
    await t.send('Network.enable');await t.send('Page.navigate',{url:url+'?check'})
    for(let i=0;i<80&&!await t.evaluate("!!document.querySelector('canvas.ready')&&!!window.__game").catch(()=>0);i++)await sleep(250)
    await sleep(1500);await t.shot(`${out}/live-${mode}-${width}-home.png`)
    const info=await t.evaluate("JSON.stringify({立體:!!window.__game?.stage?.orbit,試玩間:!!document.querySelector('[data-action=lab]'),溢出:document.documentElement.scrollWidth-innerWidth})")
    const steps=[await click(mode)];await sleep(1500);if(mode==='endless'){steps.push(await t.evaluate("(()=>{const b=[...document.querySelectorAll('button')].find(b=>b.textContent.includes('我玩過了'));b?.click();return !!b})()"));await sleep(1500)}steps.push(await click('advance'));await sleep(2500);steps.push(await click('begin'));await sleep(2500)
    await t.shot(`${out}/live-${mode}-${width}-case.png`)
    console.log(mode,width,info,steps.join(),'案子='+await t.evaluate('window.__game.state?.phase+" "+window.__game.run?.id'),'壞的檔案',bad,t.consoleLog.filter(x=>/error/i.test(JSON.stringify(x))).slice(0,4))
  }finally{await t.close()}
}))
