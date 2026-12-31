import { expect, test } from 'vitest'
import { cases, fresh, restore, type State } from './game'
import { actor } from '../ui/pages'

for (const c of cases) {
  test(c.title+'的演出',()=>{
    const lines = [...c.intro]
    function collect(value:unknown) {
      if (!value || typeof value!=='object') return
      if ('lines' in value) lines.push(...value.lines as State['dialogue'])
      else Object.values(value).forEach(collect)
    }
    collect([c.scene,c.follow,c.next,c.success,c.swaps])
    const first = c.id==='ox-gores-ox'
    // 原案含旁白及所有結局分支，固定原有的 62 句上限。
    const quiet = lines.filter(([, ,cue])=>!cue?.act && !cue?.mood)
    expect(quiet.length,'沒有表情也沒有動作的台詞太多，最多一半').toBeLessThanOrEqual(first?62:lines.length/2)
    if(c.tone!=='莊重') expect(lines.filter(([, ,cue])=>cue?.crowd).length,'排隊的人反應太少，全部台詞加起來至少 10 句帶 crowd').toBeGreaterThanOrEqual(10)
    expect(lines.filter(([, ,cue])=>cue?.judge).length,'至少兩句帶 judge，切到摩西的臉').toBeGreaterThanOrEqual(2)
    const moods = new Map(c.cast.map(m=>[m.id,m.mood]))
    for (const [who,,cue] of c.intro) {
      const member = actor(c,who)!
      expect(cue?.mood ?? member.mood,who+' 開場沒有表情').toBeTruthy()
    }
    let speaking=0,changes=0
    for (const [who,,cue] of lines) {
      const member=actor(c,who)
      if (member?.look?.kind!=='person') continue
      speaking++
      for (const mood of [cue?.mood].flat()) {
        if (!mood || mood===moods.get(member.id)) continue
        changes++
        moods.set(member.id,mood)
      }
    }
    expect(changes,'表情換得太少，至少每四句換一次').toBeGreaterThanOrEqual(Math.ceil(speaking/4))
  })

  test(c.title+'的故事與審案進度可還原',()=>{
    const s=fresh(c)
    s.phase='story'
    s.storyLines=2
    expect(restore(c,JSON.stringify(s))).toEqual(s)
    s.phase='play'
    s.target=Object.keys(c.targets)[0]
    s.moods[s.target]='shock'
    expect(restore(c,JSON.stringify(s))).toEqual(s)
  })
}
