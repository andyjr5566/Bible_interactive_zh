import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { test } from 'node:test'
import { parse } from 'yaml'
import ts from 'typescript'

// Run the same TypeScript as the game, without Vite or a temporary build.
const read = path => readFileSync(path, 'utf8')
const { outputText } = ts.transpileModule(read('src/engine/game.ts'), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext }
})
const source = 'import.meta.env = { MODE: "table" };\n' + outputText
const game = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'))
const { checkFacts, fresh, judge, jokeFor, verdictText, scenesFor, endingFor } = game
const saved = JSON.parse(read('src/data/cases.json'))
const common = parse(read('common.yaml')).common
const directory = 'cases/判決表'
const results = ['判對', '錯判，演隔天', '離譜判決', '亞倫回一句', '什麼反應都沒有']
const product = choices => choices.reduce((rows, options) =>
  rows.flatMap(row => options.map(option => [...row, option])), [[]])
const clean = text => String(text).replace(/{([^|]+)\|[^}]+}/g, '$1').replaceAll('|', '｜').replace(/\r?\n/g, '<br>')
const lines = dialogue => dialogue.map(([who, text]) => (who || '旁白') + '：' + text).join('<br>')
const table = (head, rows) => [head, head.map(() => '---'), ...rows]
  .map(row => '| ' + row.map(clean).join(' | ') + ' |').join('\n')

function loadCase(file) {
  const c = parse(read('cases/' + file))
  c.swaps ??= []
  c.next ??= {}
  c.jokeCommon = common
  const previous = saved.find(entry => entry.id === c.id)
  const verses = [...Object.values(previous?.laws ?? {}), ...(previous?.rules ?? []).map(r => r.verse).filter(Boolean)]
  function scripture(verse) {
    const match = verses.find(v => v.ref === verse.ref && v.chapter === verse.chapter &&
      (v.book ?? previous.book) === (verse.book ?? c.book) && String(v.verses) === String(verse.verses))
    assert(match?.text, file + ' ' + verse.ref + ' 請先更新經文')
    return match.text
  }
  for (const law of Object.values(c.laws)) law.text = scripture(law)
  for (const rule of c.rules) {
    const v = rule.verse
    if (!v) continue
    const text = scripture(v)
    const start = text.indexOf(v.marks[0])
    const end = text.indexOf(v.marks.at(-1), start)
    assert(start >= 0 && end >= start, v.ref)
    rule.again.splice(v.insert, 0, ['亞倫', text.slice(start, end + v.marks.at(-1).length) + '（' + v.ref + '）'])
  }
  return c
}

function sceneText(c, scenes) {
  const name = id => c.cast.find(m => m.id === id)?.name ?? c.targets[id] ?? c.items[id]?.name ?? c.items[id]
  function action(step) {
    const who = [step.who].flat().map(name).join('、')
    const what = name(step.what)
    const actions = {
      wolfLead:'牽驢交給驢主人',
      wolfSew:'縫回灰布',
      wolfWake:'驢叫醒看守的人',
      wolfEnd:'亞倫收尾',
      wolfRags:'舉起破布',
      wolfSleep:'樹下睡覺',
      wolfProof:'帶回證據或起誓',
      give: name(step.from) + '把' + what + '交給' + name(step.to),
      offer: name(step.from) + '把' + what + '遞給' + name(step.to),
      take: who + '帶走' + what, feed: who + '餵' + what, split: who + '分' + what,
      walk: who + '走路', solo: '鏡頭對著' + who, pair: '鏡頭對著' + who,
      wide: '全景' + (who ? '，' + who : ''), sit: who + '坐下', night: '入夜',
      roll: who + '把' + what + '滾到' + name(step.to), release: what + '落下',
      trail: who + '拖著' + what + '回家', halfCoat: '每個人只穿半件外衣', laundry: '大家圍著曬衣繩認衣服',
      passCoat: name(step.from) + '把自己的外衣遞給' + name(step.to), offerBread: name(step.from) + '拿餅請' + name(step.to) + '吃',
      pickPen: name(step.from) + '的筆掉了，' + name(step.to) + '撿起來', chase: '驢披著外衣跑了',
      relay: who + '隔著亞倫傳話', liftTogether: who + '一起把東西抬開', liftAlone: who + '一個人把東西抬開',
      wipeFaces: who + '抹臉', detour: '隊伍繞過路上倒的東西', doorPile: '門口堆滿家具，大家坐著等', handReins: '路過的人牽著驢，把繩子交給亞倫',
      pour: who + '倒出' + step.cups + '杯麥子', weighBeans: who + '用秤量豆子',
      carryPot: who + '一起送新鍋，四人扛鍋，一人接收',
      serveSoup: who + '煮熱湯', waitSoup: who + '伸出湯匙排隊等湯',
      inspectBreak: who + '查看側面撞破的鍋子', cloudClaims: '排隊的人三人一組指著雲',
      rehearse: '排隊的人兩兩對詞、咳嗽', checkMarks: who + '在板上畫三個勾',
      untieRibbon:'新郎解下紅布帶',
      tieShoes:'新郎蹲下撕開布帶，替小孩綁好兩隻鞋',
      farewell:'新郎背行囊出門，妻子和小孩揮手',
      newLaces:'小孩低頭看紅鞋帶，亞倫收尾',
      ribbonLine:'白髮老伯披紅布帶排隊喊新婚',
      carryChild:'妻子背行囊出門，新郎抱著哭鬧的小孩',
      weddingPair:'兩人披著紅布帶並肩站著',
      betrothed:'新郎抱著摺好的紅布帶，和未婚妻隔一步站著',
      untieOx:'解開三層布袋的死結，嘴套落地',
      eatWheat:'牛埋頭吃麥，主人抱頭',
      thresh:'牛拉著木橇繞圈踩麥穗',
      satisfied:'牛吃飽了，亞倫收尾',
      oxLine:'一排綁嘴的牛盯著主人',
      oxCoins:'牛蹄前擺了兩塊銀子',
      leadOx:'牽著綁嘴的牛走過帳棚',
      passCamp:'牛走過別人家的東西',
      restOx:'解開嘴套，牛和主人歇息',
      napOx:'牛在帳棚下打盹',
      passBasins: '把一舊一新兩個銅盆交給鄰居',
      carryTent: who + '抱著破帳棚布走回家',
      patchTent: who + '看著補好的人形破洞',
      moreHoles: '好幾頂帳棚都破了同樣的洞',
      borrowedGoods: '大家抱著別人的鍋、布和袋子',
      catchThief: '小偷抱著大銅盆出場',
      payDonkey: '看守的人牽驢交給鄰居',
      sitScale: who + '坐上秤'
    }
    assert(actions[step.do], c.title + ' 有新動作需要補上說明')
    return '（' + actions[step.do] + '）'
  }
  return scenes.map(scene => [...scene.steps.map(action), lines(scene.lines ?? [])].filter(Boolean).join('<br>')).join('<br>')
}

function outcome(c, values, found) {
  const s = fresh(c)
  s.filed = c.correct
  s.verdict = Object.fromEntries(c.slots.map(([key], i) => [key, values[i]]))
  const result = judge(c, s.verdict, s.filed)
  const joke = jokeFor(c, s.verdict, s.filed)
  const back = [...result.flags.map(key => {
    const i = c.slots.findIndex(([slot]) => slot === key)
    return i ? '第' + i + '格' : '律法'
  }), ...result.factFlags.map(i => '查明：' + c.questions[i])].join('、')
  if (result.win) return { kind: 0, story: sceneText(c, scenesFor(c, s)) + (c.success.news ? '<br>營地快報：' + c.success.news : ''), back }
  if (result.next) {
    s.next = result.next
    const endings = [c.next[s.next]].flat()
    const story = endings.map(({ after }) => {
      const conditions = [after ?? []].flat().map(value => {
        const [kind, id] = value.split('/')
        if (kind === 'item') {
          s.items.push(id)
          return '拿到' + (c.items[id].name ?? c.items[id])
        }
        const name = c.cast.find(m => m.id === id)?.name ?? c.targets[id]
        if (kind === 'confess') {
          s.confess.push(id)
          return '聽過' + name + '招認'
        }
        s.times[value] = 1
        return '問過' + name
      })
      const ending = endingFor(c, s)
      const condition = conditions.join('、') || '一般情況'
      return (endings.length > 1 ? '【' + condition + '】<br>' : '') + sceneText(c, scenesFor(c, s)) +
        (ending.news ? '<br>營地快報：' + ending.news : '')
    }).join('<br>')
    return { kind: 1, story, back }
  }
  const reply = lines(result.again ?? [])
  if (joke) {
    found.add(joke)
    s.jokeShow = joke.show
    s.jokeCurrent = JSON.stringify(joke.match)
    const story = [sceneText(c, scenesFor(c, s)), '演完後：', lines([['亞倫', common.after[0]]]), reply].join('<br>')
    return { kind: 2, story, back }
  }
  return { kind: reply ? 3 : 4, story: reply, back,
    generic: !reply || reply === '亞倫：' + (c.calm ?? '這一案，請再想一想。') }
}

// Merge only rectangles with identical choices on every other axis.
function merge(rows, width) {
  for (let i = width - 1; i >= 0; i--) {
    const groups = new Map()
    for (const row of rows) {
      const key = JSON.stringify([row.result, row.cells.filter((_, j) => j !== i)])
      const group = groups.get(key)
      if (group) group.cells[i].push(...row.cells[i])
      else groups.set(key, row)
    }
    rows = [...groups.values()]
  }
  return rows.sort((a, b) => a.result.kind - b.result.kind)
}

function factRows(c, notes) {
  const cards = Object.keys(c.cards)
  const correct = c.correct.map((read, i) => cards.find(id => c.cards[id].reads[i] === read))
  assert(!checkFacts(c, correct), c.title)
  const rows = []
  for (const [i, question] of c.questions.entries()) {
    for (const id of cards) {
      const card = c.cards[id]
      if (card.reads[i] === c.correct[i]) continue
      const facts = [...correct]
      facts[i] = id
      const checked = checkFacts(c, facts)
      const reply = checked?.again.length ? lines(checked.again) :
        checked ? '通用提示：' + c.doubts[i][0] : '沒有回話，通過查明'
      const label = card.from + '：' + card.text
      if (!checked?.again.length) notes.push('查明沒有專屬回話：' + question + '　' + label + '　' + reply)
      rows.push([question, label, reply])
    }
  }
  return rows
}

function report(c) {
  const choices = c.slots.map(([, options]) => Object.keys(options))
  const counts = results.map(() => 0)
  const found = new Set()
  const rows = merge(product(choices).map(values => {
    const result = outcome(c, values, found)
    counts[result.kind]++
    return { cells: values.map(value => [value]), result }
  }), choices.length)
  const total = counts.reduce((a, b) => a + b)
  const labels = (values, i) => values.map(value => c.slots[i][1][value]).join('、')
  const display = cells => cells.map((cell, i) => cell.length > 1 && cell.length === choices[i].length ?
    '哪一個都一樣' : labels(cell, i))
  const sentence = values => verdictText(c, { verdict: Object.fromEntries(c.slots.map(([key], i) => [key, values[i]])) })
  const headings = choices.map((_, i) => i ? '第' + i + '格' : '律法')
  const notes = []
  for (const joke of c.jokes ?? []) {
    if (!found.has(joke)) notes.push('拼不到的笑話：' + lines(joke.show))
  }
  const repeated = new Map()
  const judgments = rows.map(({ cells, result }) => {
    const size = cells.reduce((n, cell) => n * cell.length, 1)
    if (result.generic) notes.push('沒有專屬台詞：' + display(cells).join('／') + '（' + size + '種）')
    if (result.kind < 3) {
      const group = repeated.get(result.story) ?? []
      group.push({ cells, size })
      repeated.set(result.story, group)
    }
    return [...display(cells), size, results[result.kind], result.story || '無', result.back || '—']
  })
  for (const group of repeated.values()) {
    const size = group.reduce((n, row) => n + row.size, 0)
    if (size > 1) notes.push('演出相同（' + size + '種）：' + group.map(row => display(row.cells).join('／')).join('<br>'))
  }
  const swaps = c.swaps.map((swap, i) => {
    const s = fresh(c, swap.truth)
    s.swap = i
    s.original = true
    const ending = swap.ending ? sceneText(c, scenesFor(c, s)) + '<br>營地快報：' + swap.ending.news :
      swap.truth === c.truths[0] ? '見上方判對的演出' : '只看判法，沒有演出'
    return [swap.label, c.laws[swap.law].ref + '　' + swap.decision, ending]
  })
  const facts = factRows(c, notes)
  const text = [
    '# ' + c.title + (c.status === 'draft' ? '（草稿）' : ''),
    ...Object.values(c.laws).map(law => '**' + law.ref + '**　' + law.text),
    '判決句：' + c.verdictSentence.replace(/{(\d+)}/g, (_, i) => '【' + headings[i] + '】'),
    '正解：' + c.solutions.map(sentence).join('<br>'),
    '全部 **' + total + ' 種**。' + results.map((label, i) => label + ' ' + counts[i] + ' 種').join('，') + '。',
    '## 查明對了以後怎麼判',
    '每格任選一項。' + (c.tone === '莊重' ? '這一案沒有離譜判決。' : '離譜判決列出第一次演完的回話。'),
    table([...headings, '幾種', '結果', '演什麼、說什麼', '回哪裡重查'], judgments),
    '## 查明放錯字卡',
    '每次只換一張，其他題都放對。',
    table(['題目', '放了哪張字卡', '亞倫怎麼回'], facts),
    '## 如果當時',
    swaps.length ? table(['情況', '正解', '結局'], swaps) : '沒有',
    '## 要注意的',
    ...(notes.some(note => note.startsWith('演出相同')) ? ['判法依上表的順序列出，先看律法，再看各格。'] : []),
    notes.length ? notes.map(note => '- ' + clean(note)).join('\n') : '沒有'
  ].join('\n\n') + '\n'
  return { text, rows, choices, total, counts, notes }
}

const cases = readdirSync('cases').filter(file => file.endsWith('.yaml')).sort().map(loadCase)
const files = new Map()
const summary = []
for (const c of cases) {
  const { text, rows, choices, total, counts } = report(c)
  const file = c.law + '.md'
  assert(!files.has(file), file)
  files.set(file, text)
  summary.push(['[' + c.title + '](./' + file + ')', total, ...counts])
  if (process.argv.includes('--test')) {
    test(c.title + '：每種拼法恰好一列', () => {
      const expected = product(choices).map(values => JSON.stringify(values)).sort()
      const listed = rows.flatMap(row => product(row.cells).map(values => JSON.stringify(values))).sort()
      assert.deepEqual(listed, expected)
      assert.equal(total, choices.reduce((n, options) => n * options.length, 1))
      assert.equal(rows.reduce((n, row) => n + product(row.cells).length, 0), total)
    })
  }
}
files.set('總表.md', '# 判決組合總表\n\n' + table(['案名', '全部幾種', ...results], summary) + '\n')

if (!process.argv.includes('--test')) {
  const check = process.argv.includes('--check')
  if (!check) mkdirSync(directory, { recursive: true })
  for (const [file, text] of files) {
    const path = directory + '/' + file
    if (existsSync(path) && readFileSync(path).equals(Buffer.from(text))) continue
    if (check) {
      console.error('需要更新：' + path)
      process.exitCode = 1
    } else writeFileSync(path, text)
  }
  console.log(cases.length + ' 案')
}
