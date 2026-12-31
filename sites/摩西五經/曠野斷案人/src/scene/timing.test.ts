import {expect,it} from 'vitest'
import {cases} from '../engine/game'
import {duration,reading} from './timing'
import type {EndingLine,Shot} from './contract'

// 玩家說過「還沒看完就跳到下一格」：每一句都要停到讀得完，最後一句講完、動作做完還要留一秒。
it('每一種結局的每一句都讀得完',()=>{
  const seen:string[]=[]
  const visit=(name:string,value:unknown)=>{
    if(Array.isArray(value)){value.forEach((v,i)=>visit(name+'.'+i,v));return}
    if(!value||typeof value!=='object') return
    const {scenes}=value as {scenes?:{steps:Shot[];lines?:EndingLine[]}[]}
    if(Array.isArray(scenes)){
      let total=0
      for(const scene of scenes){
        const lines=scene.lines??[]
        const time=duration(scene.steps[0],lines)
        total+=time.length
        expect(time.cues,name).toHaveLength(lines.length)
        time.cues.forEach(({start,end},i)=>{
          expect(end-start,name+lines[i][1]).toBeGreaterThanOrEqual([...lines[i][1]].length/8.4)
          expect(end-start,name+lines[i][1]).toBeCloseTo(reading(lines[i][1]))
        })
        if(scene.steps[0].do!=='night') expect(time.length-Math.max(time.action,time.cues.at(-1)?.end??0),name).toBeGreaterThanOrEqual(.99)
      }
      seen.push(name+' '+total.toFixed(1))
      expect(total,name+' 太長，請減台詞').toBeLessThan(35)
    }
    for(const [key,v] of Object.entries(value)) visit(name+'.'+key,v)
  }
  for(const c of cases) visit(c.title,c)
  console.log(seen.join('\n'))
  expect(seen.length).toBeGreaterThan(8)
})
