// 三天從第一案走到〈三天審完了〉，再進無盡模式、按上一頁；中途回主畫面再接著審，件數不可多算。
// node scripts/days.mjs <網址>
import assert from 'node:assert/strict'
const {launch,sleep}=await import('../../../../tools/browser.mjs').catch(()=>import('../../../../../../tools/browser.mjs'))
const url=process.argv[2]
if(!url) throw new Error('node scripts/days.mjs <網址>')
const t=await launch({width:740,height:360,mobile:true})
const js=x=>t.evaluate(x)
const wait=async (expr)=>{
  for(let i=0;i<120;i++){
    if(await js(expr).catch(()=>false))return
    await sleep(100)
  }
  throw Error(expr+' '+await js('document.body.innerText'))
}
const click=async action=>{
  const selector='[data-action='+action+']'
  await wait("!!document.querySelector('"+selector+"')")
  await js("document.querySelector('"+selector+"').click()")
}
try {
  await t.send('Page.navigate',{url:url+'?check&plain#days'})
  for(let i=0;i<7;i++){
    if([0,2,4].includes(i)) await click('advance')
    await wait("!!window.__game?.state && window.__game.state.phase==='story'")
    const id=await js('window.__game.run.id')
    const c=JSON.parse((await import('node:fs')).readFileSync('public/case-files/'+id+'.json'))
    const s={phase:'acting',cards:Object.keys(c.cards),facts:c.correct.map((v,i)=>Object.keys(c.cards).find(k=>c.cards[k].reads[i]===v)),filed:c.correct,
      verdict:Object.fromEntries(c.slots.map(([slot],i)=>[slot,c.solutions[0][i]]))}
    await js('window.__game.load('+JSON.stringify(JSON.stringify(s))+')')
    await click('skip')
    await wait('!!document.querySelector("[data-action=next]")')
    assert.equal(await js('window.__game.run.count'),i+1)
    console.log(id,await js('document.querySelector("[data-action=next]").innerText'))
    if(i===0){
      await click('menu')
      await click('home')
      await click('days')
      await wait('!!document.querySelector("[data-action=next]")')
      assert.equal(await js('window.__game.run.count'),1)
    }
    await click('next')
    if([1,3,6].includes(i)) {
      await wait("!!document.querySelector('main.sunset')")
      await click('advance')
    }
  }
  await click('advance')
  await click('endless')
  await wait("!!window.__game?.state && window.__game.state.phase==='story'")
  console.log('endless',await js('window.__game.run.id'))
  await js('history.back()')
  await wait("!!document.querySelector('main.lobby .result-content') && document.body.innerText.includes('三天審完了')")
  console.log('back OK')
}finally{await t.close()}
