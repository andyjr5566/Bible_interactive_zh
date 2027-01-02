// 新手盲玩：把玩家看得到的字整理成四份題目，給沒看過這一案的模型答，再對答案。
// node scripts/blind-play.mjs 出題 <案子 id> <資料夾> [案子檔.json]
// bash scripts/blind-play.sh <資料夾> [圖資料夾]        三個試玩員各答一次
// node scripts/blind-play.mjs 對答案 <資料夾>          印出卡住的地方，結果寫進 cases/盲玩/<案子 id>.json
// node scripts/blind-play.mjs 檢查 [main]              還沒過關的案子；不加 main 只看還在試玩的新案，加了就看所有和正式站不同的案子
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const [mode, a, b, file] = process.argv.slice(2)
const root = fileURLToPath(new URL('../', import.meta.url))
const plain = text => text.replace(/\{([^|}]+)\|[^}]+\}/g, '$1')
const say = rows => rows.map(([who, text]) => (who ? who + '：' : '（旁白）') + plain(text)).join('\n')
const intro = '你在玩一個網頁遊戲〈曠野斷案人〉。你演摩西，坐著審案；亞倫站在旁邊幫你。你是一般大眾，第一次玩，不熟聖經。\n' +
  '只能根據下面看得到的字回答，不要猜作者的意思，不要客氣。看不懂就說看不懂，不要自己補。不要開檔案，不要用工具。\n'
const json = shape => '\n只輸出 JSON，不要加別的字：\n' + shape + '\n'

if (mode === '出題') await write(a, b, file)
else if (mode === '對答案') check(a)
else if (mode === '檢查') gate(a === 'main')
else throw Error('node scripts/blind-play.mjs 出題 <案子 id> <資料夾> [案子檔.json]｜對答案 <資料夾>｜檢查 [main]')

async function engine() {
  const source = readFileSync(join(root, 'src/engine/game.ts'), 'utf8')
    .replace(/^const data = .+$/m, () => 'const data = []').replace(/^import data.+$/m, 'const data = []')
  return import('data:text/javascript;base64,' + Buffer.from(stripTypeScriptTypes(source)).toString('base64'))
}

async function write(id, out, path) {
  const c = JSON.parse(readFileSync(path ?? join(root, 'public/case-files', id + '.json'), 'utf8'))
  const game = await engine()
  mkdirSync(out, { recursive: true })
  const answers = { id, title: c.title, version: hash(c), questions: c.questions, cards: {}, replies: [], scenes: [] }
  const names = Object.keys(c.cards).filter(x => !c.cards[x].when || c.cards[x].when === c.truths[0]) // 假設情況才有的字卡，審這一案時拿不到
    .sort((x, y) => hash(x).localeCompare(hash(y))) // 打散，不讓順序洩漏答案
  const number = Object.fromEntries(names.map((name, i) => [name, 'K' + (i + 1)]))
  const from = card => c.cards[card].from === '你' ? '你看到的' : c.cards[card].from + '說'
  const cards = names.map(name => `${number[name]}（${from(name)}）${c.cards[name].text}`).join('\n')
  for (const name of names) answers.cards[number[name]] = { text: c.cards[name].text,
    fits: c.questions.map((_, i) => { const r = c.cards[name].reads[i]; return !r ? '沒回答' : r === c.correct[i] ? '對' : '錯' }) }
  const slots = c.questions.map((q, i) => `第${i + 1}題：${q}`).join('\n')

  // 一、字卡單獨看像不像答案。不給案情：玩家選的時候就是拿題目和字卡對。
  save(out, '1字卡', intro + `\n審案時要回答下面的題目，每一題從字卡裡挑一張放進去。先不看案情，只看字面：把字卡當成這一題的回答唸出來，通不通？\n\n${slots}\n\n字卡：\n${cards}\n\n` +
    '每一張字卡對每一題打分數：3＝一看就是在回答這一題；2＝想一下可以算回答；1＝有點關係但不算回答；0＝答非所問。' +
    json(`{"分數":{"K1":[${c.questions.map((_, i) => '第' + (i + 1) + '題的分數').join(',')}],…}}`))

  // 二、從頭玩到選律法
  const seen = []
  const visit = (label, value) => [value].flat().slice(0, 2).forEach((beat, i) => {
    if (beat?.lines && !beat.after) seen.push(`〔${label}${i ? '，再一次' : ''}〕\n${say(beat.lines)}`)
    else if (beat?.lines) seen.push(`〔${label}，後來〕\n${say(beat.lines)}`)
  })
  for (const verb of ['look', 'ask', 'touch']) for (const [target, value] of Object.entries(c.scene[verb] ?? {}))
    visit(`${c.verbs[verb]}${c.targets[target] ?? target}`, value)
  for (const [item, group] of Object.entries(c.scene.show ?? {})) for (const [target, value] of Object.entries(group))
    visit(`拿${c.items[item]?.name ?? c.items[item] ?? item}給${c.targets[target] ?? target}看`, value)
  for (const value of Object.values(c.follow ?? {})) visit('追問', value)
  const laws = Object.entries(c.laws).filter(([key]) => Object.hasOwn(c.slots[0][1], key))
  const lawText = laws.map(([, law], i) => `L${i + 1}　${law.ref}「${law.use}」${law.text}`).join('\n')
  answers.law = 'L' + (laws.findIndex(([key]) => key === c.solutions[0][0]) + 1)
  answers.laws = [...new Set(c.solutions.map(row => 'L' + (laws.findIndex(([key]) => key === row[0]) + 1)))]
  save(out, '2查明', intro + `\n〔開場〕\n${c.story.join('\n')}\n${say(c.intro)}\n\n〔你到處看、問、摸，聽到這些〕\n${seen.join('\n\n')}\n\n〔查明〕\n${slots}\n\n你拿到的字卡：\n${cards}\n\n〔律法卷〕${c.lawAsk}\n${lawText}\n\n` +
    '1. 他們在吵什麼？用一句話說。\n2. 每一題你放哪一張字卡？為什麼？\n3. 這一題好不好選：3＝馬上知道；2＝想一下；1＝勉強選一張；0＝不知道題目在問什麼。1 或 0 要說哪裡不清楚。\n4. 你選哪一條律法？為什麼？\n5. 對話裡有哪幾句看不懂，或不知道在講誰、講什麼？照抄那一句。好笑但看得懂的不用列。' +
    json('{"吵什麼":"","題目":[{"字卡":"K?","為什麼":"","好選":3,"不清楚":""}],"律法":"L?","為什麼":"","看不懂":[{"句子":"","原因":""}]}'))

  // 三、故意選錯，看亞倫的回話能不能把人帶回對的地方
  const truth = c.truths[0], right = c.correct.map((reading, i) => names.find(name => c.cards[name].reads[i] === reading))
  const items = []
  const add = (facts, law) => {
    let lines, where
    const wrong = game.checkFacts(c, facts, truth)
    if (wrong) { lines = wrong.again; where = wrong.slots.map(i => '第' + (i + 1) + '題') }
    else {
      const state = { phase: 'play', tab: 'law', filed: facts.map((name, i) => c.cards[name].reads[i]), truth, verdict: {}, flags: [], factFlags: [], stuck: 0,
        cards: names, asked: [], items: [], confess: c.cast.map(m => m.id), times: {} }
      game.chooseLaw(c, state, law)
      const only = { again: state.verdictSaid, factFlags: state.factFlags }
      if (!only?.again) return
      lines = only.again; where = only.factFlags.length ? only.factFlags.map(i => '第' + (i + 1) + '題') : ['律法']
    }
    const text = say(lines)
    if (items.some(item => item.text === text)) return
    items.push({ text, where, facts, law, stage: wrong ? '查明' : '律法' })
  }
  for (const [i] of c.questions.entries()) for (const name of names) if (c.cards[name].reads[i] !== c.correct[i])
    add(right.map((card, j) => j === i ? name : card), c.solutions[0][0])
  const row = (i, j) => names.find(name => c.cards[name].reads[j] && c.cards[name].reads[j] !== c.correct[j] && i) ?? right[j]
  add(c.questions.map((_, j) => row(true, j)), c.solutions[0][0])
  for (const [law] of laws) if (law !== c.solutions[0][0]) add(right, law)
  const shown = items.map((item, i) => {
    answers.replies.push({ id: 'R' + (i + 1), where: item.where, text: item.text })
    return `R${i + 1}\n${item.facts.map((name, j) => `第${j + 1}題「${c.questions[j]}」你放：${c.cards[name].text}`).join('\n')}\n` +
      (item.stage === '律法' ? `你選的律法：${c.laws[item.law].ref}「${c.laws[item.law].use}」${c.laws[item.law].text}\n` : '（還沒選律法）\n') + `亞倫他們回你：\n${item.text}`
  }).join('\n\n')
  save(out, '3回話', intro + `\n案情：${c.story.join('')}\n審案時先放字卡回答題目，再選一條律法。下面每一段是一次選錯，旁邊的人會回話。每一段分開看。\n\n${shown}\n\n` +
    '每一段回答：\n- 錯在哪：照他們說的話，你覺得要改哪裡？寫「第1題」「第2題」…或「律法」，可以不只一個；看不出來就寫「看不出來」。\n- 清楚：3＝馬上知道要改哪裡；2＝想一下；1＝勉強猜；0＝看不懂。\n- 亂講：他們說律法、經文寫了什麼的時候，經文裡真的有嗎？把經文沒有的那句照抄下來；沒有就留空白。說案情或開玩笑的不算。' +
    json('{"R1":{"錯在哪":["第1題"],"清楚":3,"亂講":"","不清楚":""},…}'))

  // 四、判對以後的演出，知道真相以後再回頭看題目
  const scenes = [...Object.values(c.success.variants)[0], ...c.success.scenes].filter(scene => scene.steps[0].do !== 'night') // 全黑的轉場規定不能有字，不考
  answers.scenes = scenes.map((scene, i) => ({ id: 'S' + (i + 1), does: scene.steps.map(step => step.do), lines: say(scene.lines ?? []) }))
  save(out, '4結尾', intro + `\n案情：${c.story.join('')}\n審案時你已經看過、聽過這些：\n${names.map(name => from(name) + '：' + c.cards[name].text).join('\n')}\n\n你判對了：${c.swaps.find(swap => swap.truth === truth)?.decision ?? ''}\n接著播一段演出。附圖依序是每一幕（從上到下是同一幕裡先後的畫面），字幕也抄在這裡：\n\n` +
    scenes.map((scene, i) => `S${i + 1}\n${say(scene.lines ?? [])}`).join('\n\n') +
    `\n\n每一幕回答：發生什麼事、為什麼會這樣；每一句是誰對誰說、在說什麼；清楚：3＝馬上懂，2＝想一下，1＝大概猜的，0＝不懂。1 或 0 要說哪裡不懂。沒交代的就說沒交代，不要自己補。\n\n` +
    `演完後遊戲告訴你真相：\n${c.account?.events.map(([when, what]) => when + '：' + what).join('\n') ?? c.happened}\n\n審案時的題目和正確答案：\n` +
    c.questions.map((q, i) => `第${i + 1}題 ${q} → ${c.readings[c.correct[i]].text}`).join('\n') +
    '\n\n現在知道真相了，回頭看每一題的問法：有沒有說錯事實、會讓人想到別的地方去？答案有沒有直接回答題目？「有問題」只在玩家真的會被問法帶錯時填 true。' +
    json(`{"幕":{"S1":{"發生什麼事":"","清楚":3,"不清楚":""},…},"真相看得懂嗎":"","題目問法":[${c.questions.map(() => '{"有問題":false,"哪裡":""}').join(',')}]}`))
  writeFileSync(join(out, '答案.json'), JSON.stringify(answers, null, 1))
  console.log(out, '題目四份，回話', items.length, '段，結尾', scenes.length, '幕')
}
function save(out, name, text) { writeFileSync(join(out, name + '.md'), text) }
function hash(value) {
  const { version, status, ...rest } = typeof value === 'object' ? value : { value }
  return createHash('sha256').update(JSON.stringify(rest)).digest('hex').slice(0, 12)
}

function load(id) { return JSON.parse(readFileSync(join(root, 'public/case-files', id + '.json'), 'utf8')) }

// 還沒過關的案子一行一個，有就 exit 1。專案的 hook 靠這個擋。
function gate(all) {
  const bad = []
  for (const f of readdirSync(join(root, 'public/case-files')).filter(f => f.endsWith('.json'))) {
    const c = load(f.slice(0, -5))
    if (all) {
      let live
      try { live = JSON.parse(execFileSync('git', ['show', 'origin/main:./public/case-files/' + f], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })) } catch {}
      if (live && hash(live) === hash(c)) continue
    } else if (c.status === 'ready') continue
    const path = join(root, 'cases/盲玩', c.id + '.json')
    const result = existsSync(path) && JSON.parse(readFileSync(path, 'utf8'))
    if (!result) bad.push(`〈${c.title}〉還沒盲玩過`)
    else if (result.version !== hash(c)) bad.push(`〈${c.title}〉盲玩以後又改過字，要重測`)
    else if (result.stuck.length) bad.push(`〈${c.title}〉盲玩卡住 ${result.stuck.length} 處還沒改`)
  }
  console.log(bad.join('\n') || '都過關了')
  if (bad.length) process.exitCode = 1
}

function check(out) {
  const key = JSON.parse(readFileSync(join(out, '答案.json'), 'utf8')), stuck = [], notes = []
  const read = part => readdirSync(out).filter(f => f.startsWith(part + '-') && f.endsWith('.txt')).flatMap(f => {
    const text = readFileSync(join(out, f), 'utf8')
    try { return [{ who: f.slice(part.length + 1, -4), ...JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)) }] }
    catch { console.log('讀不出來，要重跑：' + f); return [] }
  })
  const most = (rows, test) => rows.length && rows.filter(test).length * 2 > rows.length // 過半就算卡住
  const middle = values => [...values].sort((x, y) => x - y)[Math.floor((values.length - 1) / 2)]
  const people = {}
  let rows = read('1字卡'); people.字卡 = rows.length
  for (const [i, q] of key.questions.entries()) {
    const scored = Object.entries(key.cards).map(([id, card]) => ({ ...card, id, fit: card.fits[i], score: middle(rows.map(r => +(r.分數?.[id]?.[i] ?? 0))) }))
    const right = scored.filter(card => card.fit === '對')
    if (!right.some(card => card.score === 3)) stuck.push(`查明第${i + 1}題「${q}」沒有一張對的字卡看起來就是答案：` + right.map(card => card.text + card.score).join(' '))
    for (const card of right) if (card.score <= 1) notes.push(`第${i + 1}題「${q}」放 ${card.text} 算對，可是看起來不像在回答（${card.score} 分）`)
    for (const card of scored) if (card.fit === '沒回答' && card.score >= 3) notes.push(`第${i + 1}題「${q}」放 ${card.text} 看起來像答案，遊戲卻說沒回答`)
  }
  rows = read('2查明'); people.查明 = rows.length
  for (const [i, q] of key.questions.entries()) {
    const wrong = rows.filter(r => key.cards[r.題目?.[i]?.字卡]?.fits[i] !== '對')
    if (most(rows, r => wrong.includes(r))) stuck.push(`查明第${i + 1}題「${q}」過半選錯：` + wrong.map(r => key.cards[r.題目?.[i]?.字卡]?.text + '（' + r.題目?.[i]?.為什麼 + '）').join('；'))
    if (most(rows, r => (r.題目?.[i]?.好選 ?? 0) <= 1)) stuck.push(`查明第${i + 1}題「${q}」不好選：` + rows.map(r => r.題目?.[i]?.不清楚).filter(Boolean).join('；'))
  }
  if (most(rows, r => !key.laws.includes(r.律法))) stuck.push('律法過半選錯：' + rows.map(r => r.律法 + ' ' + r.為什麼).join('；'))
  for (const r of rows) for (const x of r.看不懂 ?? []) notes.push(`對話看不懂（${r.who}）：${x.句子}　${x.原因}`)
  rows = read('3回話'); people.回話 = rows.length
  for (const reply of key.replies) {
    const got = rows.map(r => r[reply.id] ?? {})
    // 兩題都錯、先被帶去改一題，不算帶錯；一題都沒指到，或叫人去改沒錯的，才算
    const miss = r => !reply.where.some(w => [r.錯在哪].flat().includes(w)) || [r.錯在哪].flat().some(w => !reply.where.includes(w))
    if (most(got, miss)) stuck.push(`回話把人帶錯地方，要改${reply.where.join('、')}，他們以為是 ${got.map(r => [r.錯在哪].flat().join('、')).join('｜')}：\n    ${reply.text.replace(/\n/g, '\n    ')}`)
    else if (most(got, r => (r.清楚 ?? 0) <= 1)) stuck.push(`回話看不懂：\n    ${reply.text.replace(/\n/g, '\n    ')}\n    ${got.map(r => r.不清楚).filter(Boolean).join('；')}`)
    const lies = got.filter(r => r.亂講)
    if (lies.length * 2 > got.length) stuck.push(`說了經文沒有寫的話：${lies.map(r => r.亂講).join('｜')}`)
    else for (const r of lies) notes.push(`可能說了經文沒有寫的話：${r.亂講}`)
  }
  rows = read('4結尾'); people.結尾 = rows.length
  for (const scene of key.scenes) {
    const got = rows.map(r => r.幕?.[scene.id] ?? {})
    const text = `結尾 ${scene.id}（${scene.does.join('、')}）：${scene.lines.replace(/\n/g, ' ')}\n    ` + got.map(r => `${r.清楚} ${r.發生什麼事}${r.不清楚 ? '　不懂：' + r.不清楚 : ''}`).join('\n    ')
    // 沒有一個人馬上看懂就算卡住。第九案舊版使用者看不懂的那幾幕，試玩員給 2、2、1，只看「過半給 1」會放過
    if (most(got, r => (r.清楚 ?? 0) <= 1) || !got.some(r => r.清楚 === 3)) stuck.push(text)
    else notes.push(text)
  }
  for (const [i, q] of key.questions.entries()) {
    const got = rows.map(r => r.題目問法?.[i]).filter(x => x?.有問題).map(x => x.哪裡)
    if (got.length * 2 > rows.length) stuck.push(`題目問法「${q}」：` + got.join('；'))
    else if (got.length) notes.push(`題目問法「${q}」：` + got.join('；'))
  }
  const enough = Object.values(people).every(n => n >= 3)
  const result = JSON.stringify({ id: key.id, title: key.title, version: key.version, people, stuck, notes }, null, 1) + '\n'
  writeFileSync(join(out, '結果.json'), result)
  // 舊版拿來測方法的不算數；現在這一版才記到案子旁邊
  if (enough && key.version === hash(load(key.id))) {
    mkdirSync(join(root, 'cases/盲玩'), { recursive: true })
    writeFileSync(join(root, 'cases/盲玩', key.id + '.json'), result)
  }
  console.log(`〈${key.title}〉試玩員 ${JSON.stringify(people)}${enough ? '' : '　人數不夠，不算數'}\n\n卡住 ${stuck.length} 處`)
  for (const x of stuck) console.log('- ' + x)
  console.log(`\n要自己看一眼 ${notes.length} 處`)
  for (const x of notes) console.log('- ' + x)
}
