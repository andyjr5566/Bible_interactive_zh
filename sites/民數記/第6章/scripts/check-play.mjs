// 真的操作一遍、真的從頭播到尾，量開場速度、每秒格數、停頓、記憶體。
//   node scripts/check-play.mjs 網址 1440x900 open     開場：幾秒看得到、下載多少
//   node scripts/check-play.mjs 網址 1440x900 play     從頭播到尾，照讀者的方式按
//   node scripts/check-play.mjs 網址 1440x900 use      滑鼠、鍵盤、上一頁、直達網址、速度、聲音、切分頁
import { launch, sleep } from '../../../../tools/browser.mjs';

const [url, size, mode] = process.argv.slice(2), [width, height] = size.split('x').map(Number), mobile = width < 1000;
const page = await launch({ width, height, mobile, dpr: mobile ? 2 : 1, gpu: true }), run = page.evaluate;
const problems = [], ok = (name, pass, more = '') => { console.log((pass ? '過　' : '沒過') + name + (more === '' ? '' : '　' + more)); if (!pass) problems.push(name); };
const until = async (expression, seconds = 10) => { const start = Date.now(); while (Date.now() - start < seconds * 1000) { if (await run(expression).catch(() => false)) return (Date.now() - start) / 1000; await sleep(40); } return null; };
const READY = '!!globalThis.nazirite && nazirite.ready && !document.querySelector(".cover").hidden';
/** 照讀者的方式按：手機用手指，電腦用滑鼠；按不到（被蓋住）就算失敗 */
async function press(text, scope = 'button,a,summary') {
  const at = await run(`(() => { const n = [...document.querySelectorAll(${JSON.stringify(scope)})].find(n => n.getClientRects().length && getComputedStyle(n).visibility !== 'hidden' && (n.innerText || n.textContent).trim().startsWith(${JSON.stringify(text)})); if (!n) return null; const r = n.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, top = document.elementFromPoint(x, y); return n.contains(top) || top?.contains(n) ? [x, y] : 'covered'; })()`);
  if (!Array.isArray(at)) { problems.push('按不到 ' + text); console.log('沒過按不到「' + text + '」', at || ''); return false; }
  if (mobile) { await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: at[0], y: at[1] }] }); await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); } else await page.click(...at);
  await sleep(120); return true;
}
const key = async (code, name = code) => { for (const type of ['keyDown', 'keyUp']) await page.send('Input.dispatchKeyEvent', { type, code, key: name, windowsVirtualKeyCode: { Space: 32, ArrowRight: 39, ArrowLeft: 37, Escape: 27 }[code], ...(code === 'Space' && type === 'keyDown' ? { text: ' ' } : {}) }); await sleep(150); };
const state = () => run(`({ t: nazirite.player.t, playing: nazirite.player.playing, waiting: nazirite.player.waiting?.id, ended: nazirite.player.ended, slow: nazirite.player.slow, part: nazirite.player.part?.id, voice: nazirite.sound.state.voice, ctx: nazirite.sound.state.ctx, loops: nazirite.sound.state.loops, hash: decodeURIComponent(location.hash), mode: document.body.dataset.mode, play: document.querySelector('.play').textContent, scroll: scrollY + document.scrollingElement.scrollTop })`);

try {
  if (mode === 'open') {
    let bytes = 0; const files = [];
    page.onEvent(m => { if (m.method === 'Network.loadingFinished') { bytes += m.params.encodedDataLength; } if (m.method === 'Network.responseReceived') files.push(decodeURIComponent(new URL(m.params.response.url).pathname.split('/').slice(-2).join('/')) + ' ' + m.params.response.status); });
    await page.send('Network.enable'); await page.send('Network.setCacheDisabled', { cacheDisabled: true });
    for (const [name, down, latency] of [['平常的網路', -1, 0], ['4G（每秒 10 Mb、延遲 60 毫秒）', 10e6 / 8, 60]]) {
      bytes = 0; files.length = 0; await page.send('Network.emulateNetworkConditions', { offline: false, latency, downloadThroughput: down, uploadThroughput: down });
      const start = Date.now(); await page.send('Page.navigate', { url: 'about:blank' }); await sleep(200); const from = Date.now(); await page.send('Page.navigate', { url });
      await until('!!document.querySelector(".cover h1")', 20); const words = (Date.now() - from) / 1000; await until(READY, 20); const seen = (Date.now() - from) / 1000, first = bytes; await sleep(2500);
      ok('開場三秒內看得到：' + name, seen < 3, `標題 ${words.toFixed(2)} 秒，畫面 ${seen.toFixed(2)} 秒`); ok('按開始以前下載不超過 3 MB', bytes < 3e6, `看到畫面時 ${(first / 1e6).toFixed(2)} MB，之後停著不動共 ${(bytes / 1e6).toFixed(2)} MB`);
      const bad = files.filter(f => !/ (200|206|304)$/.test(f)); ok('沒有找不到的檔案', !bad.length, bad.join('、'));
    }
  }
  if (mode === 'play') {
    await page.send('Page.navigate', { url }); await until(READY, 20);
    await run(`(() => { const f = window.__f = { n: 0, long: [], last: 0 }; const tick = now => { if (nazirite.player.playing) { f.n++; const d = now - f.last; if (f.last && d > 120) f.long.push([+nazirite.player.t.toFixed(1), Math.round(d)]); } f.last = now; requestAnimationFrame(tick); }; requestAnimationFrame(tick); })()`);
    const heap = async () => { await page.send('HeapProfiler.collectGarbage'); return (await run('performance.memory.usedJSHeapSize')) / 1e6; };
    for (const round of [1, 2]) {
      const before = await heap(), start = Date.now(), rates = [], spoken = []; let quiet = 0, worst = [], stops = [], frames = 0, stalled = 0, lastAt = Date.now();
      await run('__f.n = 0, __f.long = []'); await press(round === 1 ? '開始' : '重看');
      for (;;) {
        await sleep(200); const now = Date.now(), dt = (now - lastAt) / 1000, s = await state(), n = await run('__f.n'); lastAt = now;
        if (s.playing) { rates.push((n - frames) / dt); if (s.slow) stalled += dt; const film = await run(`(() => { const { film, t } = nazirite.player; return film.voices.some(v => t >= v.at && t <= v.at + v.seconds); })()`); quiet = film ? 0 : quiet + dt; if (quiet > 3.5) worst.push(s.t.toFixed(1)); }
        frames = n; if (s.voice && spoken.at(-1) !== s.voice) spoken.push(s.voice);
        if (s.waiting) { const shown = await run(`[...document.querySelectorAll('.ask button')].map(b => b.textContent).join('／')`); stops.push(s.waiting + '（' + shown + '）'); await sleep(2500); await press('繼續'); quiet = 0; lastAt = Date.now(); }
        if (s.ended) break; if (now - start > (await run('nazirite.player.film.end') + 60) * 1e3) { problems.push('播不完'); break; }
      }
      const sorted = rates.slice(3).sort((a, b) => a - b), long = await run('__f.long');
      ok(`第 ${round} 輪播完`, true, `${((Date.now() - start) / 1000).toFixed(0)} 秒，念了 ${spoken.length} 句，停下來：${stops.join('、')}`);
      ok('每秒 30 格以上', sorted[Math.floor(sorted.length * .05)] >= 29, `平均 ${(sorted.reduce((a, b) => a + b, 0) / sorted.length).toFixed(1)}，最慢的 5% ${sorted[Math.floor(sorted.length * .05)].toFixed(1)}`);
      ok('沒有卡住', stalled < 1, `等下載 ${stalled.toFixed(1)} 秒；超過 0.12 秒的格：${long.map(l => l.join('秒 ')).join('、') || '沒有'}`); ok('沒有超過三秒半的空白', !worst.length, worst.join('、'));
      const twice = spoken.filter((v, i) => spoken.indexOf(v) !== i); ok('每句只念一次', !twice.length, twice.join('、'));
      const after = await heap(); console.log(`記憶體 ${before.toFixed(1)} → ${after.toFixed(1)} MB，畫布上的圖 ${await run('nazirite.textures ?? "—"')}`);
    }
    ok('結尾的四個去處', (await run(`[...document.querySelectorAll('.ask button')].map(b => b.textContent).join('')`)) === '六組人物比一比同一句話重看');
  }
  if (mode === 'use') {
    await page.send('Page.navigate', { url }); await until(READY, 20); let s = await state();
    ok('打開時停著，按鈕寫播放', !s.playing && s.play === '播放' && !s.ctx); await press('開始'); await sleep(2500); s = await state(); ok('按開始就播、有聲音', s.playing && s.play === '暫停' && s.ctx === 'running' && s.t > 1 && !!s.voice, `${s.t.toFixed(1)} 秒，${s.voice}`);
    await press('暫停'); s = await state(); await sleep(500); ok('暫停', !s.playing && s.play === '播放' && (await state()).t === s.t && (await state()).ctx === 'suspended'); await press('播放'); await sleep(400); ok('再播放', (await state()).t > s.t);
    if (!mobile) {
      await run('document.activeElement.blur()'); await key('Space', ' '); ok('空白鍵暫停', !(await state()).playing); await key('Space', ' '); ok('空白鍵播放', (await state()).playing);
      const t = (await state()).t; await key('ArrowRight'); ok('右鍵到下一句', (await state()).t > t + .5); const u = (await state()).t; await key('ArrowLeft'); await key('ArrowLeft'); ok('左鍵回上一句', (await state()).t < u);
      await key('Tab'); 
    }
    const scenes = await run('document.querySelectorAll(".segments:not([hidden]) button").length'); ok('八幕都有按鈕', scenes === 8, scenes);
    await run('document.querySelectorAll(".segments:not([hidden]) button")[4].click()'); await sleep(700); s = await state(); ok('點第五幕', s.part === 5 && s.playing && s.hash === '#s=5', s.hash);
    await run(`(() => { const n = document.querySelector('.speed select'); n.value = '1.5'; n.dispatchEvent(new Event('change')); })()`); const a = (await state()).t; await sleep(2000); const faster = ((await state()).t - a) / 2; ok('一倍半速', faster > 1.3 && faster < 1.75, faster.toFixed(2)); await run(`(() => { const n = document.querySelector('.speed select'); n.value = '1'; n.dispatchEvent(new Event('change')); })()`);
    await press('聲音'); ok('關聲音', await run('!nazirite.sound.on')); await press('聲音'); ok('開聲音', await run('nazirite.sound.on'));
    await press('更多'); await sleep(400); s = await state(); ok('打開更多會停下來', !s.playing && await run('document.querySelector(".sheet").open')); if (mobile) await press('關閉'); else await key('Escape'); await sleep(300); ok('關掉更多接著播', (await state()).playing && !(await run('document.querySelector(".sheet").open')));
    // 停下來的地方 → 比一比 → 回故事
    await run('nazirite.player.seek(nazirite.player.film.stops[0].at - .4), nazirite.player.play()'); await until('!!nazirite.player.waiting', 5); s = await state(); ok('第五幕結尾停下來等', s.waiting === 's5-stop' && !s.playing); await press('比一比', '.ask button'); await sleep(500); s = await state(); ok('到比一比', s.mode === 'compare' && s.hash === '#compare');
    for (const tab of ['喝酒', '頭髮', '怎麼成為', '多久']) await press(tab, '.topics button'); ok('五個分頁都能點', await run('document.querySelector(".topics [aria-selected=true]").textContent') === '多久');
    await press('繼續故事'); await sleep(900); s = await state(); ok('回故事接著播', s.mode === 'film' && s.playing && s.part >= 5, `第 ${s.part} 幕`);
    // 人物牆 → 每一個人 → 回牆
    await run('nazirite.player.seek(nazirite.player.film.stops[1].at - .4), nazirite.player.play()'); await until('!!nazirite.player.waiting', 5); ok('第七幕結尾停下來等', (await state()).waiting === 's7-stop');
    await press('參孫', '.wall button'); await sleep(700); s = await state(); ok('點參孫就播', s.hash === '#p=samson' && s.playing); await run('nazirite.player.seek(nazirite.player.film.end - .3), nazirite.player.play()'); await until('nazirite.player.ended', 5); await sleep(200);
    for (const next of ['下一位：撒母耳', '下一位：少年人', '下一位：施洗約翰', '下一位：保羅', '下一位：四個人']) { await press(next, '.ask button'); await sleep(500); const now = await state(); ok(next, now.playing && now.t < 3, now.hash); await run('nazirite.player.seek(nazirite.player.film.end - .3), nazirite.player.play()'); await until('nazirite.player.ended', 5); await sleep(150); }
    await press('回到六組人物', '.ask button'); await sleep(400); ok('回到人物牆，看過的有記號', (await state()).mode === 'people' && await run('document.querySelectorAll(".wall .done").length') === 6); await press('撒母耳', '.wall button'); await sleep(500); ok('看過的可以再點', (await state()).playing);
    await run('history.back()'); await sleep(500); s = await state(); ok('上一頁回到人物牆', s.mode === 'people', s.hash); await press('故事', '#top a'); await sleep(700); s = await state(); ok('回故事停在原來的地方', s.mode === 'film' && s.part >= 7, `第 ${s.part} 幕`);
    await press('同一句話', '#top a'); await sleep(500); for (let i = 0; i < 6; i++) { await run(`document.querySelectorAll('.segments:not([hidden]) button')[${i}].click()`); await sleep(250); } ok('同一句話六處都能點', await run('document.querySelector(".place .quote").textContent.includes("鍋")')); await press('是同一個字嗎'); ok('原文說明打得開', await run('!document.querySelector(".explain").hidden')); await press('關於'); await sleep(300); ok('關於打得開', await run('document.querySelector(".sheet").open && document.querySelector(".sheet h2").textContent === "關於這個網站"')); await press('關閉');
    // 切到別的分頁
    await press('故事', '#top a'); await sleep(400); if (!(await state()).playing) await press('播放'); await sleep(600);
    await run(`Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }), document.dispatchEvent(new Event('visibilitychange'))`); await sleep(300); s = await state(); ok('切走就停', !s.playing && s.ctx === 'suspended'); await run(`delete document.hidden, document.dispatchEvent(new Event('visibilitychange'))`); await sleep(300); ok('切回來停在原處，按播放接著走', !(await state()).playing); await press('播放'); await sleep(500); ok('接著播', (await state()).playing);
    ok('頁面沒有自己捲動', (await state()).scroll === 0);
    // 直達網址
    for (const [hash, want] of [['#s=3', '3'], ['#p=samson', 'samson'], ['#ref=士13', 'samson'], ['#ref=撒上3', 'samuel'], ['#ref=摩2', 'youths'], ['#ref=路1', 'john'], ['#ref=徒18', 'paul'], ['#ref=徒21', 'four'], ['#ref=民6', '1'], ['#people', 'people'], ['#compare', 'compare'], ['#word', 'word'], ['#亂寫', '1']]) {
      await page.send('Page.navigate', { url: 'about:blank' }); await sleep(80); await page.send('Page.navigate', { url: url + hash }); await until('!!globalThis.nazirite && nazirite.ready || document.body?.dataset.mode && document.body.dataset.mode !== "film"', 15); await sleep(250); s = await state();
      ok('直達 ' + hash, s.mode === 'film' ? String(s.part) === want && !s.playing : s.mode === want, `${s.mode} ${s.part}`);
    }
    ok('返回選單', await run('!!document.querySelector(".bi-back summary")')); await run('document.querySelector(".bi-back summary").click()'); await sleep(200); ok('返回選單有兩個去處', await run('document.querySelectorAll(".bi-back a").length') >= 2);
  }
  const errors = [...new Set(page.consoleLog.filter(line => /\[exception\]|\[error\]/.test(line)))]; ok('沒有錯誤訊息', !errors.length, errors.slice(0, 3).join(' | '));
} finally { await page.close(); }
console.log(problems.length ? '沒過的：' + problems.join('、') : '全部過了');
