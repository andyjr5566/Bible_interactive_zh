// 驗收首頁的短片與轉場：從首頁進某個網站再按返回，沿路連拍，拼成一張總覽。先開 npm run preview。
//
//   node tools/look-passage.mjs 士師記/士師地圖
//
// 要看：短片在播、主體沒被紙雕遮住；進站時地圖或場景不跳位；返回後停在原來那一卷。截圖放 .scratch/look/。
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from './browser.mjs';
import { REPO_ROOT } from './vault.mjs';

const BASE = process.env.LOOK_BASE || 'http://127.0.0.1:4300/Bible_interactive_zh/';
const key = process.argv[2];
const site = JSON.parse(readFileSync(join(REPO_ROOT, 'sites.json'), 'utf8')).sites.find(item => item.key === key);
const scene = JSON.parse(readFileSync(join(REPO_ROOT, 'registry', 'scenes.json'), 'utf8'))[key];
if (!site || !scene) throw new Error('sites.json 或 registry/scenes.json 沒有這個網站：' + key);
const OUT = join(REPO_ROOT, '.scratch', 'look');
mkdirSync(OUT, { recursive: true });
const path = decodeURI(new URL(BASE + key + '/').pathname);
const enter = `[...document.querySelectorAll('a[href]')].filter(a=>decodeURI(new URL(a.href).pathname)===${JSON.stringify(path)}&&a.textContent.includes('進入'))`;

async function trip(name, width, height, mobile) {
  const tab = await launch({ width, height, mobile, gpu: true });
  const files = [];
  const shot = async label => { const file = join(OUT, `passage-${scene.id}-${name}-${label}.png`); try { await tab.shot(file); files.push(file); } catch { /* 正在換頁，這一格拍不到 */ } };
  const burst = async (label, count) => { const start = Date.now(); for (let i = 0; i < count; i += 1) { await shot(label + i); await sleep(Math.max(0, (i + 1) * 300 - (Date.now() - start))); } };
  let bad = 0;
  const check = (label, ok, detail = '') => { if (!ok) bad += 1; console.log(`${site.title}・${name} ${ok ? '正常' : '有問題'}：${label}${detail ? '（' + detail + '）' : ''}`); };
  try {
    await tab.send('Page.navigate', { url: BASE });
    await sleep(3500);
    // 入口在哪一卷，就翻到那一卷
    const folio = await tab.evaluate(`(()=>{const p=${enter}[0]?.closest('[id^=bwz-]');return p?p.id:''})()`);
    if (folio) { await tab.evaluate(`location.hash=${JSON.stringify(folio)};true`); await sleep(3000); }
    // 一卷有好幾個網站時，先點名稱選到這一個
    const visible = `${enter}.find(a=>a.getBoundingClientRect().height>0)`;
    await tab.evaluate(`(()=>{const e=${visible}?.closest('[data-site]');if(e&&!e.classList.contains('is-picked'))e.querySelector('[data-pick]')?.click()})()`);
    await sleep(1500);
    await sleep(1200);
    // 正式站第一次要下載短片，最多等八秒
    let video = false;
    for (let i = 0; i < 40 && !video; i += 1) {
      video = await tab.evaluate(`[...document.querySelectorAll('video')].some(v=>(v.currentSrc||v.src).endsWith('/${scene.id}.mp4')&&!v.paused&&v.currentTime>0)`);
      if (!video) await sleep(200);
    }
    await shot('home');
    check('首頁短片在播', video);
    const from = await tab.evaluate('location.href');
    const found = await tab.evaluate(`(()=>{const a=${visible};if(a)a.click();return Boolean(a)})()`);
    check('找得到「進入」', found);
    if (!found) return bad;
    await burst('in', 12);
    await sleep(Math.max(1500, (scene.hold ?? 6000) - 1500));
    await shot('site');
    const state = await tab.evaluate("({path:decodeURI(location.pathname),veil:document.querySelectorAll('.bi-passage').length,width:document.documentElement.scrollWidth})");
    check('進到網站、轉場收乾淨', state.path === path && state.veil === 0, state.path);
    check('沒有橫向溢出', state.width <= width, String(state.width));
    const back = await tab.evaluate(`(()=>{const a=[...document.querySelectorAll('a[href]')].find(a=>new URL(a.href).pathname===${JSON.stringify(new URL(BASE).pathname)});a?.click();return Boolean(a)})()`);
    check('找得到返回', back);
    await burst('out', 9);
    await sleep(1800);
    await shot('back');
    const now = await tab.evaluate('location.href');
    check('返回後在原來那一卷', now === from, decodeURI(new URL(now).hash));
    const errors = tab.consoleLog.filter(line => /^\[(error|exception)\]/.test(line));
    check('沒有錯誤訊息', errors.length === 0, errors.slice(0, 3).join('；'));
  } finally { await tab.close(); }
  const sheet = join(OUT, `轉場-${scene.id}-${name}.png`);
  const made = spawnSync('python', ['-X', 'utf8', join(REPO_ROOT, 'tools', 'contact-sheet.py'), sheet, mobile ? '9' : '5', mobile ? '220' : '400', ...files], { encoding: 'utf8' });
  if (made.status === 0) { files.forEach(file => rmSync(file, { force: true, maxRetries: 5, retryDelay: 200 })); console.log('總覽 ' + sheet); } else console.log('總覽沒拼成（要有 Python 的 Pillow），請直接看 ' + OUT);
  return bad;
}

const results = await Promise.all([trip('桌機', 1440, 900, false), trip('手機', 390, 844, true)]);
if (results.some(Boolean)) process.exitCode = 1;
