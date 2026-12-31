import {selectLeaders,judgeLast} from './finale-tools.mjs'
// 拍主畫面、故事、早晚、試玩間、審案簿每一頁：node scripts/view.mjs <輸出資料夾> <網址> [寬x高…]
import {mkdirSync} from 'node:fs'
const {launch,sleep,pool}=await import('../../../../tools/browser.mjs').catch(()=>import('../../../../../../tools/browser.mjs'))
const [out,url,...rest]=process.argv.slice(2)
if(!out||!url) throw new Error('node scripts/view.mjs <輸出資料夾> <網址> [寬x高…]')
mkdirSync(out,{recursive:true})
const sizes=rest.length?rest:['1440x900','844x390','740x360','390x844','1024x768','900x900','768x1024']
await pool(sizes,4,async size=>{
  const [width,height]=size.split('x').map(Number)
  const t=await launch({width,height,mobile:width<=844,gpu:true})
  const js=x=>t.evaluate(x)
  const click=async(action,id='')=>{
    const selector=`[data-action="${action}"][data-id="${id}"]`
    await wait(selector)
    await js(`document.querySelector('${selector}').click()`)
  }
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
    await sleep(name.startsWith('finale')?650:380)
    // 案卷提醒時會左右搖半秒，搖完再量
    for(let i=0;i<20&&await js("document.querySelector('.folder-button')?.getAnimations().some(a=>a.playState==='running')");i++)await sleep(50)
    const problems=await js(`[...document.querySelectorAll('button,main,header,p,small,b,section,nav')].filter(e=>{
      if(e.matches('main.journal') && [...e.querySelectorAll('.result-content,article,.journal-counts,.stamps')].some(node=>node.scrollWidth>node.clientWidth+1))return true
      if(e.matches('main.journal') && document.documentElement.scrollWidth>innerWidth+1)return true
      const r=e.getBoundingClientRect()
      if(!r.height||e.closest('.result-content')&&r.top>innerHeight)return false
      return e.matches('main.finale,main.finale section')&&e.scrollWidth>e.clientWidth+1||r.x<-.5||r.right>innerWidth+.5||!e.closest('.result-content')&&(r.top<-.5||r.bottom>innerHeight+.5)||parseFloat(getComputedStyle(e).fontSize)<14||e.tagName==='BUTTON'&&r.height<43.9
    }).map(e=>[e.innerText.slice(0,10),e.getBoundingClientRect().toJSON()])`)
    if(problems.length){process.exitCode=1;console.log(size,name,JSON.stringify(problems).slice(0,450))}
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
    for(const id of ['0:sunset','1:morning','1:sunset','2:morning','2:sunset','0:endless']){
      await click('visit',id)
      await shot(id.replace(':','-'),'main.story.lobby')
      if(id==='2:sunset'){
        await sleep(3400)
        await shot('2-night','main.story.lobby')
      }
      await nav('lab')
      await wait('.lab .rows')
    }
    for(const beat of [1,2,3,4,5,6,7,8,9,10,11]){
      const parts=beat===4?3:1
      for(let part=0;part<parts;part++){
        await js('window.__game.jumpFinale('+beat+','+part+')')
        const selector='main[data-beat="'+beat+'"]'
        if(beat===3) {
          await shot('finale-3-silence',selector)
          await wait(selector+' p')
        }
        await shot('finale-'+beat+(parts>1?'-'+part:''),selector)
        if(beat===7) {
          await sleep(3500)
          await shot('finale-7-divide',selector)
        }
        if(beat===6) {
          await click('chooseLeader')
          await shot('finale-6-reply',selector+' p')
          await click('skip')
          await wait('[data-action=nextLeader]')
          await selectLeaders(js,click,wait)
          await shot('finale-6-ready','[data-action=sendLeaders]')
        }
      }
      if([2,5,9,10].includes(beat)){
        await click('skip')
        await shot('finale-'+beat+'-choice','main[data-beat="'+beat+'"] button')
      }
      if(beat===10){
        await click('listen')
        await judgeLast(js,click,wait,()=>shot('last-confirm','[data-action=confirmJoke]'))
        await click('next')
        await wait('main[data-beat="11"]')
      }
    }
    await click('skip')
    await shot('total','[data-action=endless]')
    await nav('lab')
    await wait('.lab .rows')
    await click('jump','ox-gores-ox/win')
    await wait('[data-action=skip]')
    await click('skip')
    await shot('win','[data-action=account]')
    await js(`(()=>{
      const p='wilderness-judge:'
      localStorage.setItem(p+'record',JSON.stringify({played:[
        ['ox-kills-man',[true,false,true]],['borrowed-donkey',[true,true,true]],['ox-gores-ox',[true,false,true]]
      ]}))
      localStorage.setItem(p+'titles:ox-gores-ox',JSON.stringify(['會跟牛說話的人','騙不倒的摩西']))
      localStorage.setItem(p+'jokes:ox-gores-ox',JSON.stringify(['甲','乙','丙','丁'].map(key=>({key,text:'牛主人說了第 '+key+' 句話。'}))))
    })()`)
    await js("history.replaceState(null,'','#cases')")
    await t.send('Page.reload')
    await shot('cases','[data-action=replay]')
    await click('moreJokes','ox-gores-ox')
    await click('journalAccount','ox-gores-ox')
    await wait('.journal-account:not([hidden])')
    await js("document.querySelector('.journal-account:not([hidden])').scrollIntoView({block:'start'})")
    await shot('cases-account','.journal-account:not([hidden])')
    await nav('')
    await wait('[data-action=days]')
    await click('endless')
    await click('unlock')
    await shot('endless','[data-action=begin]')
    const errors=t.consoleLog.filter(x=>x.includes('[error]')||x.includes('[exception]'))
    if(errors.length)process.exitCode=1
    console.log(size,errors.slice(0,3))
  }catch(e){process.exitCode=1;console.log(size,e.message,t.consoleLog.slice(-3))}
  finally{await t.close()}
})
