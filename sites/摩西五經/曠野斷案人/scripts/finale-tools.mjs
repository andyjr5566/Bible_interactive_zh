import {readFileSync} from 'node:fs'

export async function selectLeaders(js,click,wait,checkChoices=false){
  const enabled=action=>js('!!document.querySelector("[data-action='+action+']:enabled")')
  for(let i=0;i<8;i++){
    if(await enabled('sendLeaders')) return
    if(await enabled('chooseLeader')){
      const chosen=await js('window.__game.run.finale.chosen.length')
      await click('chooseLeader')
      await click('skip')
      await wait('[data-action=nextLeader]')
      if(checkChoices){
        const ids=await js('window.__game.run.finale.chosen')
        if(ids.length>chosen){
          await click('removeLeader',ids.at(-1))
          await click('chooseLeader')
          await click('skip')
          await wait('[data-action=nextLeader]')
        }
      }
    }
    if(await enabled('sendLeaders')) return
    await click('nextLeader')
  }
  throw Error('找不到派他們去')
}

export async function judgeLast(js,click,wait,inspect){
  await wait('[data-action=begin]')
  const id=await js('window.__game.run.id')
  if(!await js('window.__game.run.lastCase')) throw Error('沒有進入最後一案')
  const c=JSON.parse(readFileSync('public/case-files/'+id+'.json','utf8'))
  const s={phase:'play',tab:'verdict',cards:Object.keys(c.cards),
    facts:c.correct.map((v,i)=>Object.keys(c.cards).find(k=>c.cards[k].reads[i]===v)),filed:c.correct,
    verdict:Object.fromEntries(c.slots.map(([slot],i)=>[slot,c.solutions[0][i]]))}
  await js('window.__game.load('+JSON.stringify(JSON.stringify(s))+')')
  await click('judge')
  await wait('[data-action=confirmJoke]')
  if(!await js('document.body.innerText.includes("這樣判，你確定嗎？")')) throw Error('沒有確認判決')
  if(inspect) await inspect()
  await click('confirmJoke')
  await click('skip')
  await wait('[data-action=next]')
}
