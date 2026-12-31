// 一案做完，一個指令把該跑的檢查全部跑一遍，最後印一張表。
// node scripts/check-case.mjs <案子 id> [同時跑幾項]
// 先 npm run build，它看的是 dist/。圖和紀錄放在 .scratch/check/<案子 id>/，數字全過以後還要自己逐張看圖。
// 有顯示卡時同時跑兩項，約六分鐘；沒有顯示卡時一項一項跑，會久很多。同時跑太多，畫面會變慢而誤報。
import { spawn } from 'node:child_process'
import { createReadStream, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const { SLOW } = await import('../../../../tools/browser.mjs')
const [id, count = SLOW ? 1 : 2] = process.argv.slice(2)
if (!id) throw Error('node scripts/check-case.mjs <案子 id>')
const dist = join(root, 'dist')
if (!existsSync(join(dist, 'case-files', id + '.json'))) throw Error('dist 裡沒有 ' + id + '，先跑 npm run data 和 npm run build')
const out = join(root, '.scratch/check', id)
mkdirSync(out, { recursive: true })

const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', woff2: 'font/woff2',
  webp: 'image/webp', svg: 'image/svg+xml', glb: 'model/gltf-binary', mp3: 'audio/mpeg' }
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
  const file = resolve(dist, '.' + (path === '/' ? '/index.html' : path))
  if (!file.startsWith(dist + sep)) return res.writeHead(404).end()
  res.setHeader('Content-Type', types[extname(file).slice(1)] ?? 'application/octet-stream')
  createReadStream(file).on('error', () => res.writeHead(404).end()).pipe(res)
})
await new Promise(done => server.listen(0, '127.0.0.1', done))
const url = 'http://127.0.0.1:' + server.address().port + '/'

const run = (tool, args) => new Promise(done => {
  const child = spawn(process.execPath, [join('scripts', tool + '.mjs'), ...args], { cwd: root, windowsHide: true })
  let text = ''
  child.stdout.on('data', d => text += d)
  child.stderr.on('data', d => text += d)
  child.on('close', code => done({ code, text }))
})
// 每一項：名稱、工具、參數、除了結束碼以外怎樣算沒過
const sizes = ['1440x900', '390x844', '844x390']
const jobs = [
  ['整案玩完', 'walk-case', [id, join(out, 'walk')], null],
  ['鏡頭帶回來', 'camera', [url, id], t => !/沒帶回來 0 次/.test(t)],
  ...sizes.map(s => ['每顆按鈕 ' + s, 'press', [url, id, s], null]),
  ['每一種結局', 'ending', [join(out, 'ending'), url, id], null],
  ...(JSON.parse(readFileSync(join(dist, 'case-files', id + '.json'), 'utf8')).jokes?.length ? // 莊重的案子沒有笑話
    [['每一種笑話', 'joke', [join(out, 'joke'), url, '1440x900', id], null]] : []),
  ['每個人轉一圈', 'turn', [join(out, 'turn'), url, id], t => /中斷/.test(t) || !/錯誤 \[\]/.test(t)],
  ...['1440x900', '390x844'].map(s => ['全景和觀眾 ' + s, 'wide', [join(out, 'wide'), url, id, s], t => /中斷/.test(t) || !/錯誤 \[\]/.test(t)]),
]
const rows = [], queue = [...jobs.entries()]
async function worker() {
  while (queue.length) {
    const [index, [name, tool, args, bad]] = queue.shift(), start = Date.now()
    const { code, text } = await run(tool, args)
    const ok = code === 0 && !bad?.(text)
    writeFileSync(join(out, name.replace(/ /g, '-') + '.txt'), text)
    rows[index] = [ok ? '過' : '沒過', name, Math.round((Date.now() - start) / 1000) + ' 秒']
    console.log(rows[index].join('　'))
    if (!ok) console.log(text.split(/\r?\n/).filter(l => /✗|!!|中斷|Error|錯誤|\d+x\d+/.test(l)).slice(0, 12).map(l => '    ' + l.slice(0, 200)).join('\n'))
  }
}
await Promise.all(Array.from({ length: Math.max(1, +count) }, worker))
server.close()
writeFileSync(join(out, '結果.txt'), rows.map(r => r.join('　')).join('\n') + '\n')
console.log('\n圖和紀錄：' + out + '\n數字過了還要自己看圖：walk、turn、joke 的總覽，ending 每種結局的拼圖，wide 的觀眾。')
process.exit(rows.some(r => r[0] !== '過') ? 1 : 0)
