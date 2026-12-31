// 一案接一案玩：換案以後，立體畫面裡的人有沒有跟著換、鏡頭有沒有回正、拖動和選人時畫面真的有沒有轉。
// node scripts/swap.mjs <網址> [寬x高]　　三天前七案，再加無盡模式五案，約一分鐘。days.mjs 不開立體畫面，抓不到這種錯。
import {readFileSync} from 'node:fs'
const {launch,sleep}=await import('../../../../tools/browser.mjs').catch(()=>import('../../../../../../tools/browser.mjs'))
const [url,size='1440x900']=process.argv.slice(2)
if(!url) throw Error('node scripts/swap.mjs <網址> [寬x高]')
const [width,height]=size.split('x').map(Number),mobile=Math.min(width,height)<500
let bad=0,tried=0
async function walk(mode,count){
  const t=await launch({width,height,mobile,gpu:true}),js=x=>t.evaluate(x)
  const wait=async x=>{for(let i=0;i<150;i++){if(await js(x).catch(()=>0))return;await sleep(100)}throw Error('等不到 '+x)}
  const click=async(a,id='')=>{const q=JSON.stringify(`[data-action=${a}]`+(id?`[data-id="${id}"]`:''));await wait(`!!document.querySelector(${q})`);await js(`document.querySelector(${q}).click()`)}
  const camera=async()=>await js('window.__game.stage.probe().camera')
  const far=(a,b)=>Math.hypot(...a.slice(0,3).map((v,i)=>v-b[i]))
  const drag=async()=>{
    const x=width*.7,y=height*.4,step=width*.02
    const send=(type,i)=>mobile
      ?t.send('Input.dispatchTouchEvent',{type:['touchStart','touchMove','touchEnd'][type],touchPoints:type===2?[]:[{x:x-i*step,y}]})
      :t.send('Input.dispatchMouseEvent',{type:['mousePressed','mouseMoved','mouseReleased'][type],x:x-i*step,y,button:'left',buttons:1,clickCount:1})
    await send(0,0);for(let i=1;i<=8;i++){await send(1,i);await sleep(16)}await send(2,8)
    await sleep(400)
  }
  try{
    await t.send('Page.navigate',{url:url+'?check'})
    await wait('!!window.__game')
    if(mode==='endless'){await js("localStorage.setItem('wilderness-judge:record',JSON.stringify({unlocked:true,started:true,played:[]}))");await t.send('Page.reload');await sleep(500);await wait('!!window.__game')}
    await click(mode)
    for(let i=0;i<count;i++){
      if(mode==='days'&&[0,2,4].includes(i)) await click('advance')
      await wait("window.__game?.state?.phase==='story'&&!!document.querySelector('[data-action=begin]')")
      await sleep(900)
      const id=await js('window.__game.run.id'),c=JSON.parse(readFileSync(new URL('../public/case-files/'+id+'.json',import.meta.url)))
      const problem=text=>{bad++;console.log('!!',mode,'第',i+1,'件',id,text)}
      const {ids,shot}=await js('(()=>{const p=window.__game.stage.probe();return {ids:p.bodies.map(b=>b.id).filter(x=>!x.startsWith("waiting")),shot:p.shot}})()')
      const want=c.cast.filter(m=>m.look?.kind==='person'&&m.spot!=='offstage').map(m=>m.id)
      tried++
      if(shot||!want.every(x=>ids.includes(x))||ids.some(x=>!c.cast.some(m=>m.id===x)&&x!=='judge')) problem('場景沒有換：'+ids+' '+(shot??''))
      if(await js('window.__game.stage.turned()')>.01) problem('上一案拖過的角度還留著')
      await click('begin');await sleep(300);await js("document.querySelector('main .dialogue')?.click()");await sleep(900)
      const wide=await camera()
      await click('target',want.find(x=>c.targets[x]));await sleep(900)
      const near=await camera();if(far(wide,near)<.3) problem('選了人，鏡頭沒有過去')
      await drag();if(far(near,await camera())<.3) problem('拖了畫面，沒有轉')
      if(i===count-1) break
      const state={phase:'acting',cards:Object.keys(c.cards),facts:c.correct.map((v,n)=>Object.keys(c.cards).find(k=>c.cards[k].reads[n]===v)),filed:c.correct,
        verdict:Object.fromEntries(c.slots.map(([x],n)=>[x,c.solutions[0][n]]))}
      await js('window.__game.load('+JSON.stringify(JSON.stringify(state))+')')
      await click('skip');await click('next')
      if(mode==='days'?[1,3,6].includes(i):i%3===2){await wait("!!document.querySelector('main.sunset')");await click('advance')}
    }
    for(const line of t.consoleLog.filter(l=>/^\[(error|exception)\]/.test(l))){bad++;console.log('!!',line)}
  }catch(error){bad++;console.log('!!',mode,'中斷',error.message)}finally{await t.close()}
}
await Promise.all([walk('days',7),walk('endless',5)])
console.log(size,'換了',tried,'案，',bad,'個問題')
process.exitCode=bad||tried!==12?1:0
