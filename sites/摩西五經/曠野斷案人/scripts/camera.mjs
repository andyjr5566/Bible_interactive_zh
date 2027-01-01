// 鏡頭有沒有帶回來：每個對象 × 看、問、摸 × 三次，加上每樣東西拿給每個人；話講完鏡頭要回到選的那個。再試點一下跳過、收起案卷。
// node camera.mjs <網址> <案子id>    每個對象開一個瀏覽器同時跑
const { launch, sleep, SLOW, pool } = await import('../../../../tools/browser.mjs').catch(() => import('../../../../../../tools/browser.mjs'));
const [url, id] = process.argv.slice(2); let bad = 0, tried = 0;
async function open() {
  const t = await launch({ width: 960, height: 600, gpu: true }), js = x => t.evaluate(x);
  await t.send('Page.navigate', { url: url + '?check#case-' + id });
  for (let i = 0; i < 100 && !(await js("!!window.__game&&!!document.querySelector('main [data-action=begin]')").catch(() => 0)); i++) await sleep(150);
  await js("try{localStorage.setItem('wilderness-judge:guide','off')}catch{};document.querySelector('main [data-action=begin]').click()");
  await sleep(400); await js("document.querySelector('[data-action=begin]')?.click()");
  const quiet = async () => { for (let i = 0; i < 600; i++) { await sleep(150); if (!(await js("document.querySelector('canvas').dataset.speaking"))) return } throw Error("對話超時") };
  const press = (a, k = '') => js(`(()=>{const b=[...document.querySelectorAll('[data-action="${a}"]')].find(e=>e.dataset.id===${JSON.stringify(k)}&&e.getClientRects().length&&!e.disabled);if(b)b.click();return !!b})()`);
  const cam = () => js("document.querySelector('canvas').dataset.camera??'?'");
  await js("document.querySelector('main .dialogue')?.click()"); await quiet();
  return { t, js, quiet, press, cam };
}
const first = await open(); const who = await first.js("[...document.querySelectorAll('#names [data-action=target]')].map(e=>[e.dataset.id,e.textContent.trim()])"); await first.t.close();
await pool(who, SLOW ? 1 : 6, async ([k, name]) => {
  const { t, js, quiet, press, cam } = await open();
  const check = async (what, want = k) => { tried++; const c = await cam(); if (c !== want) { bad++; console.log(`!! ${name}・${what}：鏡頭停在「${c}」，應該在「${want}」`) } };
  try {
    await press('target', k); await sleep(300);
    for (const v of ['look', 'ask', 'touch']) for (let n = 1; n <= 3; n++) {
      if (!(await press('verb', v))) continue;
      if (n === 3) { await sleep(500); await js("document.querySelector('main .dialogue')?.click()"); await sleep(350); await check(v + ' 跳過') }
      else { await quiet(); await sleep(1100); await check(v + ' 第' + n + '次') }
    }
    await press('verb', 'show'); await sleep(150);
    const items = await js("[...document.querySelectorAll('main [data-action=item]')].map(e=>e.dataset.id)");
    for (const i of items) { await press('verb', 'show'); await sleep(120); if (await press('item', i)) { await quiet(); await sleep(1100); await check('拿 ' + i) } }
    await press('folder'); await sleep(300); await press('close'); await sleep(400); await check('收起案卷');
    await press('wide'); await sleep(900); await check('看全景', '');
    const e = t.consoleLog.filter(l => /^\[(error|exception)\]/.test(l)); if (e.length) { bad++; console.log('!!', name, e.slice(0, 2)) }
  } catch (e) { bad++; console.log('!!', name, '中斷', e.message) } finally { await t.close() }
});
console.log(id, '試了', tried, '次，沒帶回來', bad, '次');
