// 拍主畫面、故事、早晚、試玩間、審過的案子每一頁：node scripts/view.mjs <輸出資料夾> <網址> [寬x高…]
import {mkdirSync} from 'node:fs'
const {launch,sleep}=await import('../../../../tools/browser.mjs').catch(()=>import('../../../../../../tools/browser.mjs'))
const [out,url,...rest]=process.argv.slice(2)
if(!out||!url) throw new Error('node scripts/view.mjs <輸出資料夾> <網址> [寬x高…]')
mkdirSync(out,{recursive:true})
const sizes=rest.length?rest:['1440x900','844x390','740x360','390x844']
await Promise.all(sizes.map(async size=>{
  const [width,height]=size.split('x').map(Number)
  const t=await launch({width,height,mobile:width<=844,gpu:true})
  const js=x=>t.evaluate(x)
  const click=(action,id='')=>js(`document.querySelector('[data-action="${action}"][data-id="${id}"]').click()`)
  const wait=async selector=>{
    for(let i=0;i<90;i++){
      if(await js(`!!document.querySelector('${selector}')`).catch(()=>false))return
      await sleep(100)
    }
    throw Error(selector)
  }
  const shot=async(name,selector)=>{
    await wait(selector)
    await js("document.querySelector('.story-paper')?.click()")
    await sleep(520)
    const problems=await js(`[...document.querySelectorAll('button,main,header,p,small')].filter(e=>{
      const r=e.getBoundingClientRect()
      if(!r.height||e.closest('.result-content')&&r.top>innerHeight)return false
      return r.x<-.5||r.right>innerWidth+.5||!e.closest('.result-content')&&(r.top<-.5||r.bottom>innerHeight+.5)||parseFloat(getComputedStyle(e).fontSize)<14||e.tagName==='BUTTON'&&r.height<43.9
    }).map(e=>[e.innerText.slice(0,10),e.getBoundingClientRect().toJSON()])`)
    if(problems.length)console.log(size,name,JSON.stringify(problems).slice(0,450))
    await t.shot(out+'/'+size+'-'+name+'.png')
  }
  const nav=async hash=>{
    await js('location.hash='+JSON.stringify(hash))
    await sleep(200)
  }
  try{
    await t.send('Page.navigate',{url:url+'?check'})
    await shot('home','[data-action=days]')
    await click('endless')
    await shot('locked','[data-action=unlock]')
    await click('about')
    await shot('about','[data-action=tutorial]')
    await click('back')
    await click('days')
    await shot('morning','main.morning')
    await click('advance')
    await shot('story','[data-action=begin]')
    await click('menu')
    await click('home')
    await shot('resume','[data-action=resetDays]')
    await click('lab')
    await shot('lab','.lab .rows')
    for(const id of ['0:sunset','1:morning','1:sunset','2:morning','2:sunset','0:endless','2:finale']){
      await click('visit',id)
      await shot(id.replace(':','-'),'main.story.lobby')
      if(id==='2:sunset'){
        await sleep(3400)
        await shot('2-night','main.story.lobby')
      }
      if(id==='2:finale'){
        await click('advance')
        await shot('total','[data-action=endless]')
      }
      await nav('lab')
      await wait('.lab .rows')
    }
    await click('jump','ox-gores-ox/win')
    await wait('[data-action=skip]')
    await click('skip')
    await shot('win','[data-action=account]')
    await nav('case-borrowed-donkey')
    await wait('[data-action=begin]')
    await js("window.__game.load(JSON.stringify({phase:'result',cards:[],facts:[],filed:['borrowed','present'],verdict:{law:'15',who:'borrower',act:'free',to:'owner'}}))")
    await nav('cases')
    await shot('cases','[data-action=replay]')
    await nav('')
    await wait('[data-action=days]')
    await click('endless')
    await click('unlock')
    await shot('endless','[data-action=begin]')
    console.log(size,t.consoleLog.filter(x=>x.includes('[error]')||x.includes('[exception]')).slice(0,3))
  }catch(e){console.log(size,e.message,t.consoleLog.slice(-3))}
  finally{await t.close()}
}))
