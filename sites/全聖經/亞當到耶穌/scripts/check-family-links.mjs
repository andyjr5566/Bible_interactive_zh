// 知識庫連過來的家族連結（#family=），打開後那一家要在畫面裡。指定家族時會拍圖到 .scratch/look：
// node scripts/check-family-links.mjs <網址> [寬x高] [家族,…]
import { launch, sleep } from '../../../../tools/browser.mjs';
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const out = fileURLToPath(new URL('../../../../.scratch/look', import.meta.url));
const [base, size = '1440x900', only] = process.argv.slice(2); const [width, height] = size.split('x').map(Number);
const families = JSON.parse(readFileSync(new URL('../src/data/genealogy.json', import.meta.url), 'utf8')).families;
const b = await launch({ width, height, mobile: width < 500, dpr: 1, gpu: true }); let bad = 0;
try { for (const f of families.filter(f => !only || only.split(',').includes(f.id))) {
  await b.send('Page.navigate', { url: 'about:blank' }); await b.send('Page.navigate', { url: base + '#family=' + f.id }); await sleep(only ? 3500 : 2200);
  const r = await b.evaluate(`(()=>{const roots=${JSON.stringify(f.roots ?? f.members)};const box=document.querySelector('.ag-canvas').getBoundingClientRect();const pos=id=>{const e=[...document.querySelectorAll('.ag-node[data-id]')].find(e=>e.dataset.id===id);if(!e)return null;const r=e.getBoundingClientRect();return {in:r.right>box.left&&r.left<box.right&&r.bottom>box.top&&r.top<box.bottom,w:Math.round(r.width)}};const p=roots.map(pos);return {found:p.filter(Boolean).length,inside:p.filter(p=>p?.in).length,all:roots.length,w:p.find(Boolean)?.w,nodes:document.querySelectorAll('.ag-node').length,vb:document.querySelector('.ag-canvas svg, svg.ag-canvas')?.getAttribute('viewBox')}})()`);
  const ok = r.inside > 0; if (!ok) bad++; console.log(ok ? '過　' : '不過', f.id, f.title, JSON.stringify(r)); if (only) { mkdirSync(out, { recursive: true }); await b.shot(`${out}/${f.id}-${size}.png`); }
} console.log(bad ? bad + ' 個不過' : '全部過', b.consoleLog.slice(0, 5).join('\n')); } finally { await b.close(); }
