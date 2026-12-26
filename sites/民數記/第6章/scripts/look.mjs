// 拍畫面、量版面。用法：node scripts/look.mjs 輸出資料夾 尺寸 目標… [--url 網址]
//   目標：story 每一句拍一張；#word:0,1 打開後點第幾個；#更多:1,samson 那一段的「更多」和「關於」；samson 某個人每一句拍一張；story:12.5 第幾秒；#compare 某一頁；stops 每個停下來的地方和結尾
//   每張順便量：橫向溢出、太小的按鈕、字超出畫面、大字和人臉有沒有重疊由人看圖判斷
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { launch, sleep } from '../../../../tools/browser.mjs';

const args = process.argv.slice(2), at = args.indexOf('--url'), url = at < 0 ? 'http://127.0.0.1:3023/' : args.splice(at, 2)[1];
const [folder, sizes, ...targets] = args, out = resolve(folder); mkdirSync(out, { recursive: true });
const problems = [];

for (const size of sizes.split(',')) {
  const [width, height] = size.split('x').map(Number), mobile = width < 1000;
  const page = await launch({ width, height, mobile, dpr: mobile ? 2 : 1, gpu: true });
  try {
    await page.send('Page.navigate', { url });
    for (let i = 0; i < 80 && !await page.evaluate('!!globalThis.nazirite && document.fonts.status === "loaded" && nazirite.ready'); i++) await sleep(150);
    const files = [];
    async function snap(name) {
      for (let i = 0; i < 60 && !await page.evaluate('nazirite.ready || document.body.dataset.mode !== "film"'); i++) await sleep(80);
      await sleep(180);
      const { data } = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 84 });
      const file = join(out, `${size}-${name}.jpg`); writeFileSync(file, Buffer.from(data, 'base64')); files.push(file);
      const found = await page.evaluate(`(() => {
        const list = [], w = innerWidth, h = innerHeight, seen = n => { const r = n.getBoundingClientRect(), s = getComputedStyle(n); return r.width && r.height && s.visibility !== 'hidden' && s.opacity > .05; };
        if (document.documentElement.scrollWidth > w) list.push('橫向溢出 ' + document.documentElement.scrollWidth);
        for (const n of document.querySelectorAll('button,a,select,summary')) if (seen(n) && !n.closest('dialog:not([open])')) { const r = n.getBoundingClientRect(); if (r.height < 43.5) list.push('按鈕太矮 ' + Math.round(r.height) + ' ' + n.textContent.slice(0, 12)); }
        for (const n of document.querySelectorAll('.words > *, .caption, .cover > *, .ask > *, .ask .big, .place, .segments button, #top a, .tools button, .play, .more, .resume')) if (seen(n) && n.textContent) { const r = n.getBoundingClientRect(); if (r.left < -1 || r.right > w + 1 || r.top < -1 || r.bottom > h + 1) list.push('超出畫面 ' + n.className + ' ' + n.textContent.slice(0, 12) + ' ' + [r.left, r.top, r.right, r.bottom].map(Math.round)); }
        const odd = document.body.innerText.match(/undefined|NaN|false|null|object Object/); if (odd) list.push('畫面上有程式的字 ' + odd[0]);
        const box = q => { const n = document.querySelector(q); if (!n || !seen(n) || !n.textContent.trim()) return null; const r = document.createRange(); r.selectNodeContents(n); return r.getBoundingClientRect(); };
        const hit = (a, b) => a && b && a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 2 && b.top < a.bottom - 2;
        const parts = { 大字: box('.words'), 字幕: box('.caption'), 按鈕: box('.ask:not([hidden])'), 上列: box('#top nav') }, names = Object.keys(parts);
        names.forEach((a, i) => names.slice(i + 1).forEach(b => { if (hit(parts[a], parts[b])) list.push(a + '和' + b + '重疊'); }));
        const go = document.querySelector('.resume'), over = go && seen(go) && go.getBoundingClientRect(); // 「繼續故事」不可以蓋住字
        if (over) for (const n of document.querySelectorAll('.answer p, .answer dt, .answer dd, .why, .place, .ask.person')) if (seen(n)) { const t = document.createRange(); t.selectNodeContents(n); for (const r of t.getClientRects()) if (hit(r, over)) { list.push('被「繼續故事」蓋住 ' + n.textContent.slice(0, 12)); break; } }
        return list;
      })()`);
      for (const item of new Set(found)) problems.push(`${size} ${name}　${item}`);
    }
    for (const target of targets) {
      const [name, time] = target.split(':');
      if (target.startsWith('#')) { // #word:0,3 是打開以後點第幾個；#更多:3 是第三幕的「更多」
        if (name === '#更多') { for (const id of time.split(',')) { await page.evaluate(`nazirite.sheets.dialog.open && nazirite.sheets.dialog.close(), nazirite.sheets.more(${JSON.stringify(+id || id)}, '')`); await sleep(500); await snap('更多' + id); } await page.evaluate('nazirite.sheets.about()'); await sleep(500); await snap('關於'); await page.evaluate('nazirite.sheets.dialog.close()'); continue; }
        await page.evaluate(`nazirite.open(${JSON.stringify(name)})`); await sleep(900);
        if (!time) await snap(name.slice(1).replace('=', ''));
        else for (const i of time.split(',')) { await page.evaluate(`[...document.querySelectorAll('.segments:not([hidden]) button, .topics button')].filter(n => n.getClientRects().length)[${i}].click()`); await sleep(2100); await snap(name.slice(1) + i); }
        continue;
      }
      const film = name === 'stops' ? 'story' : name;
      await page.evaluate(`nazirite.open(${JSON.stringify(film === 'story' ? '#story' : '#p=' + film)})`);
      const times = time ? time.split(',').map(t => [t, +t]) : await page.evaluate(name === 'stops'
        ? `nazirite.films.story.film.stops.map(s => ['stop' + s.part, s.at])`
        : `nazirite.films['${film}'].film.voices.map(v => [v.id, v.at + v.seconds * .82])`);
      for (const [label, t] of times) { await page.evaluate(`nazirite.at(${t})`); if (name === 'stops') { await page.evaluate('nazirite.player.t -= .001, nazirite.player.play()'); await sleep(700); } await snap(label.startsWith?.('s') || label.includes?.('-') ? label : film + label); }
      if (name !== 'story' || !time) { await page.evaluate(`nazirite.at(nazirite.films['${film}'].film.end - .05), nazirite.player.play()`); await sleep(900); await snap(film + '-end'); }
    }
    const errors = page.consoleLog.filter(line => /exception|error/i.test(line)); if (errors.length) problems.push(size + ' 錯誤訊息 ' + [...new Set(errors)].slice(0, 4).join(' | '));
    // 拼成總覽
    const columns = width > height ? 3 : 6, w = width > height ? 640 : 300;
    for (let i = 0, k = 1; i < files.length; i += columns * (width > height ? 4 : 2), k++) {
      const part = files.slice(i, i + columns * (width > height ? 4 : 2));
      spawnSync('python', ['-X', 'utf8', '-c', `import sys
from PIL import Image
w,c=int(sys.argv[2]),int(sys.argv[3]);f=sys.argv[4:];h=round(w*${height}/${width});s=Image.new('RGB',(c*w,-(-len(f)//c)*h))
for i,p in enumerate(f): s.paste(Image.open(p).resize((w-4,h-4),Image.LANCZOS),(i%c*w,i//c*h))
s.save(sys.argv[1],quality=86)`, join(out, `總覽-${size}-${k}.jpg`), String(w), String(columns), ...part]);
    }
    console.log(size, files.length, '張');
  } finally { await page.close(); }
}
console.log(problems.length ? '有問題 ' + problems.length + '\n' + problems.join('\n') : '版面檢查沒有問題');
