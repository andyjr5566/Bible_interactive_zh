// 改完東西，該重跑哪幾案的 check-case？案子會到一百個，不能每次全部重跑。
// node scripts/which-cases.mjs [改到的東西…] [--since=<版本>]
//   不加東西：只改到案子檔，就列那幾案；改到共用程式，就挑最少的幾案，把每一種人物、東西、動作、套式都帶到（最多六案）。
//   加上東西：只挑用得到它們的，例如 which-cases.mjs ox mat wide。
// --since 預設 HEAD（還沒提交的修改）。
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const args = process.argv.slice(2)
const since = args.find(a => a.startsWith('--since='))?.slice(8) ?? 'HEAD'
const wanted = args.filter(a => !a.startsWith('--'))
const cases = JSON.parse(readFileSync(new URL('../src/data/cases.json', import.meta.url), 'utf8'))
const git = (...a) => execFileSync('git', ['-c', 'core.quotepath=off', ...a], { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean)

// 一案用到的零件：外觀的每個選項、台詞和演出的動作、結局的套式
const parts = c => {
  const found = new Set(c.final ? ['final'] : [])
  for (const { look } of c.cast) for (const [key, value] of Object.entries(look)) {
    if (/color|robe|sash|skin/i.test(key)) continue
    for (const v of [value].flat()) if (typeof v === 'string' && v !== 'none' && !v.startsWith('#')) found.add(v)
      else if (v === true) found.add(key)
  }
  const walk = o => {
    if (Array.isArray(o)) o.forEach(walk)
    else if (o && typeof o === 'object') for (const [key, value] of Object.entries(o)) {
      if (['do', 'act', 'crowd', 'mood'].includes(key)) [value].flat().forEach(v => typeof v === 'string' && found.add(v))
      walk(value)
    }
  }
  walk(c)
  return found
}
const all = new Map(cases.map(c => [c.id, parts(c)]))
const known = new Set([...all.values()].flatMap(s => [...s]))
for (const w of wanted) if (!known.has(w)) throw Error('沒有案子用到「' + w + '」。可以填：' + [...known].sort().join(' '))

const changed = [...git('diff', '--name-only', '--relative', since), ...git('ls-files', '--others', '--exclude-standard')]
const own = new Set(changed.flatMap(f => /^cases\/[^/]+\.yaml$/.test(f) ? cases.filter(c => c.law === f.slice(6, -5)).map(c => c.id) : []))
const shared = changed.filter(f => /^(src\/(?!data\/)(?!.*\.test\.ts$)|public\/(models|ui|audio)\/|index\.html)/.test(f))

const picked = new Set(own)
if (wanted.length || shared.length) {
  const need = new Set(wanted.length ? wanted : known)
  const cover = id => { for (const p of all.get(id)) need.delete(p) }
  picked.forEach(cover)
  for (let n = 0; need.size && n < 6; n++) {
    const [id, gain] = [...all].filter(([id]) => !picked.has(id)).map(([id, p]) => [id, [...p].filter(x => need.has(x)).length])
      .sort((a, b) => b[1] - a[1])[0] ?? []
    if (!gain) break
    picked.add(id); cover(id)
  }
  if (need.size) console.log('挑滿六案，還沒帶到：' + [...need].join(' '))
}
if (shared.length) console.log('改到共用的部分：\n  ' + shared.join('\n  '))
console.log(picked.size ? '要重跑 ' + picked.size + ' 案（共 ' + cases.length + ' 案）：' : '不用重跑。')
for (const id of picked) console.log('node scripts/check-case.mjs ' + id)
