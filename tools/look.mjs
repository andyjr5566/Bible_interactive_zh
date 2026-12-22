// 驗收用：打開網站拍截圖，順便量橫向溢出、太小的按鈕、錯誤訊息，最後拼成一張總覽。
//
//   node tools/look.mjs 士師記/士師地圖                              首頁（桌機與手機）
//   node tools/look.mjs 士師記/士師地圖 --hash ",gideon/3,about"     多個直達網址；開頭的逗號代表不帶 # 的那一頁
//   node tools/look.mjs home --size 1440x900,844x390
//   node tools/look.mjs http://127.0.0.1:3015/ --hash gideon         開發中的網站
//
// 其他選項：--out 資料夾（預設 .scratch/look）、--wait 每張等幾毫秒（預設 1500）、
//          --first 第一次載入多等幾毫秒（預設 2500，3D 站要加長）、--reload 每個網址都重新載入、--js "每張拍之前先跑的程式"
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { launch, sleep } from './browser.mjs';
import { REPO_ROOT } from './vault.mjs';

const BASE = process.env.LOOK_BASE || 'http://127.0.0.1:4300/Bible_interactive_zh/';
const [target, ...rest] = process.argv.slice(2);
if (!target || target.startsWith('--')) throw new Error('要給網站，例如 士師記/士師地圖、home 或完整網址');
const option = { size: '1440x900,390x844', hash: '', out: '.scratch/look', wait: '1500', first: '2500', js: '' };
let reload = false;
for (let i = 0; i < rest.length; i += 1) {
  const name = rest[i].replace(/^--/, '');
  if (name === 'reload') reload = true;
  else if (name in option && rest[i + 1] !== undefined) option[name] = rest[i += 1];
  else throw new Error('看不懂的選項：' + rest[i]);
}
const url = /^https?:/.test(target) ? target : BASE + (target === 'home' ? '' : target.split('/').map(encodeURIComponent).join('/') + '/');
const hashes = option.hash.split(',').map(hash => hash.trim().replace(/^#/, ''));
const out = resolve(REPO_ROOT, option.out);
mkdirSync(out, { recursive: true });

const MEASURE = `(()=>{const small=[...document.querySelectorAll('button,summary,[role=button]')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&r.bottom>0&&r.top<innerHeight&&(r.height<40||r.width<40)&&(t=>t&&(e.contains(t)||false))(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))});
return {width:document.documentElement.scrollWidth,small:small.map(e=>(e.textContent.trim()||e.getAttribute('aria-label')||e.className).slice(0,12))}})()`;

async function look(size) {
  const [width, height] = size.split('x').map(Number);
  if (!width || !height) throw new Error('尺寸要寫成 1440x900：' + size);
  const mobile = width <= 820 || height <= 540;
  const tab = await launch({ width, height, mobile, gpu: true });
  const files = [];
  let bad = 0;
  try {
    for (const [index, hash] of hashes.entries()) {
      const address = url + (hash ? '#' + hash : '');
      if (index === 0 || reload) {
        await tab.send('Page.navigate', { url: 'about:blank' });
        await tab.send('Page.navigate', { url: address });
        for (let i = 0; i < 60 && !(await tab.evaluate("location.href!=='about:blank'&&document.readyState==='complete'").catch(() => false)); i += 1) await sleep(200);
        await tab.evaluate('document.fonts.ready.then(()=>true)');
        await sleep(Number(option.first));
      } else await tab.evaluate(`location.hash=${JSON.stringify(hash)};true`);
      if (option.js) await tab.evaluate(option.js);
      await sleep(Number(option.wait));
      const file = join(out, `${size}-${(hash || 'top').replace(/[^\p{L}\p{N}]+/gu, '-')}.png`);
      await tab.shot(file);
      files.push(file);
      const { width: page, small } = await tab.evaluate(MEASURE);
      const notes = [];
      if (page > width) { bad += 1; notes.push(`橫向溢出：${page} > ${width}`); }
      if (mobile && small.length) notes.push('請看一下小於 40px 的按鈕（行內的經節連結不算）：' + [...new Set(small)].join('、'));
      console.log(`${size} #${hash || '（首頁）'} ${notes.join('；') || '正常'}`);
    }
    const errors = tab.consoleLog.filter(line => /^\[(error|exception)\]/.test(line));
    if (errors.length) { bad += 1; console.log(`${size} 錯誤訊息：\n` + errors.slice(0, 5).join('\n')); }
  } finally { await tab.close(); }
  const sheet = join(out, `總覽-${size}.png`);
  const wide = width > height;
  const made = spawnSync('python', ['-X', 'utf8', join(REPO_ROOT, 'tools', 'contact-sheet.py'), sheet, wide ? '3' : '8', wide ? '640' : '240', ...files], { encoding: 'utf8' });
  console.log(made.status === 0 ? '總覽 ' + sheet : '總覽沒拼成（要有 Python 的 Pillow），請直接看 ' + out);
  return bad;
}

const results = await Promise.all(option.size.split(',').map(look));
if (results.some(Boolean)) process.exitCode = 1;
