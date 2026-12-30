import { expect, test } from 'vitest'
import { cases } from './game'

// 只列台灣正體不會用到的字；「后、里、只、谷、升斗」這類兩邊都用的不列。
const simplified = '们这说时对会过还问东车马鸟门开关见觉学习写买卖钱银铁错长张给让认识话语读谁请谢该误议论证词诉讼赔偿归断绳驴亚伦审诚实现场头个为么吗别听边从来两样样条带动鱼龙龟岁难欢乐观众间闻闭闲阳阴队陈际随险韦页顶项顺须预领频题颜额风飞饭饮饱饿马驮驱骂骑骗鸡鸭鸣麦黄齐齿总织经结绕绝统继续绩线练组细终绍纪约红级纸纷纯纳纵尽层属岛岗币师帮库应庙废张弹强彻径忆忧怀态怜惊惧惯愿战户扑执扩扫扬扰抚抛抢护报担拥择挂挡挣挤挥损换据'
const banned = ['聖經沒有寫', '視頻', '網絡', '信息', '質量', '通過了', 'undefined']

function* texts(value:unknown, key=''):Generator<[string,string]> {
  if (typeof value==='string') yield [key,value]
  else if (value && typeof value==='object') for (const [k,v] of Object.entries(value)) yield* texts(v,key?key+'.'+k:k)
}

for (const c of cases) test(c.title+'：沒有簡體字，台詞裡沒有英文和不該出現的說法',()=>{
  const wrong:string[]=[]
  for (const [key,text] of texts(c)) {
    const found=[...text].filter(char=>simplified.includes(char))
    if (found.length) wrong.push(key+'：'+found.join('')+'｜'+text)
    if (banned.some(word=>text.includes(word))) wrong.push(key+'｜'+text)
    // 台詞是有中文的句子；{亮字|識別碼} 的識別碼不顯示。
    const shown=text.replace(/{([^}|]+)\|[^}]+}/g,'$1')
    if (/[\u4e00-\u9fff]/.test(shown) && /[A-Za-z]{2,}/.test(shown)) wrong.push(key+' 有英文｜'+text)
  }
  expect(wrong).toEqual([])
})
