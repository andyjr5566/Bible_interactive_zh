// 衣服列的小圖：先開 npm run dev，再跑 node tools/thumbs.mjs [埠]。畫好存成 public/thumbs/*.webp。
import { writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { launch, sleep } from '../../../../tools/browser.mjs';
import { SETS } from '../src/data/pieces.js';
const tab = await launch({ width: 900, height: 700, gpu: true }), done = new Set();
await tab.send('Page.navigate', { url: `http://127.0.0.1:${process.argv[2] || 4379}/` });
for (let i = 0; i < 100 && !(await tab.evaluate("document.documentElement.dataset.ready==='1'").catch(() => false)); i++) await sleep(150);
for (const s of SETS) for (let i = 0; i <= s.steps.length; i++) {
  const x = s.steps[i], name = x ? x.m[0] || x.p : `set-${s.id}`; if (done.has(name)) continue; done.add(name);
  const url = await tab.evaluate(`__stage.snapshot({view:'dress',set:'${s.id}',step:${i},feet:false,solo:true,close:false,back:false,ephod:'apron',gem:null,slot:null},480)`);
  const png = `public/thumbs/${name}.png`; writeFileSync(png, Buffer.from(url.split(',')[1], 'base64'));
}
// 裁到剛好、放進正方形
spawnSync('python', ['-I', '-c', `
import glob, os
from PIL import Image
for f in glob.glob('public/thumbs/*.png'):
    i = Image.open(f).convert('RGBA'); i = i.crop(i.getchannel('A').point(lambda a: 255 if a > 20 else 0).getbbox()); s = max(i.size) + 8
    o = Image.new('RGBA', (s, s)); o.paste(i, ((s - i.width) // 2, (s - i.height) // 2)); i.close()
    o.resize((128, 128), Image.LANCZOS).save(f[:-3] + 'webp', quality=88); os.remove(f)
`], { stdio: 'inherit' });
console.log([...done].join(' ')); await (tab.close?.() ?? 0); process.exit(0);
