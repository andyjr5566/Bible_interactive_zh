// 把故事錄成有聲影片：一格一格走，電腦再慢也不掉格；聲音照網站實際送出的指令另外混好。
//   node scripts/record.mjs 輸出.mp4 1280x720 story          整段故事，停下來的地方等說完就自己繼續
//   node scripts/record.mjs 輸出.mp4 390x844 samson          某一個人物
//   可加 --from 秒 --to 秒 --fps 25 --url 網址
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, sleep } from '../../../../tools/browser.mjs';

const args = process.argv.slice(2), option = (name, fallback) => { const i = args.indexOf('--' + name); return i < 0 ? fallback : args.splice(i, 2)[1]; };
const fps = +option('fps', 20), from = +option('from', 0), to = +option('to', 1e9), url = option('url', 'http://127.0.0.1:3023/');
const [out, size, name] = args, [width, height] = size.split('x').map(Number), mobile = width < 1000, site = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CLOCK = `(()=>{const rp=performance.now.bind(performance),rr=requestAnimationFrame.bind(window);let hand=false,t=0;const q=[];
performance.now=()=>hand?t:rp();window.requestAnimationFrame=f=>{if(!hand)return rr(f);q.push(f);return 1};
window.__clock={freeze(){t=rp();hand=true},step(ms){t+=ms;q.splice(0).forEach(f=>f(t))}}})();`;

const work = mkdtempSync(join(tmpdir(), 'nazirite-record-')), page = await launch({ width, height, mobile, dpr: mobile ? 2 : 1, gpu: true });
try {
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: CLOCK });
  await page.send('Page.navigate', { url: url + (name === 'story' ? '#story' : '#p=' + name) });
  for (let i = 0; i < 100 && !await page.evaluate('!!globalThis.nazirite && document.fonts.status === "loaded" && nazirite.ready'); i++) await sleep(150);
  // 聲音不真的放，只記下網站在什麼時候要了什麼
  await page.evaluate(`(() => { const s = nazirite.sound, log = window.__log = []; window.__at = 0;
    let voice = '', mix = '';
    s.say = (id, offset) => { if (voice !== id) log.push([__at, 'say', voice = id, Math.max(0, offset)]); };
    s.hit = id => log.push([__at, 'hit', id]); s.hush = () => { if (voice) log.push([__at, 'hush']); voice = ''; };
    s.mix = (a, m) => { const k = JSON.stringify([a, m]); if (k !== mix) { mix = k; log.push([__at, 'mix', a, m]); } };
    document.querySelector('#bottom').style.setProperty('--x', 0); })()`);
  const video = join(work, 'video.mp4');
  const encoder = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(fps), '-i', '-', '-c:v', 'libx264', '-preset', 'fast', '-crf', '25', '-pix_fmt', 'yuv420p', '-vf', 'hqdn3d=3:2:5:4,scale=trunc(iw/2)*2:trunc(ih/2)*2', video], { stdio: ['pipe', 'inherit', 'inherit'] });
  const start = Date.now(); let frames = 0, wait = 0;
  await page.evaluate(`__clock.freeze(), nazirite.at(${from}), nazirite.player.play()`);
  await page.send('Animation.enable'); await page.send('Animation.setPlaybackRate', { playbackRate: .5 });
  for (;;) {
    const state = await page.evaluate(`(__at = ${frames / fps}, __clock.step(${1000 / fps}), { t: nazirite.player.t, waiting: nazirite.player.waiting?.seconds, ended: nazirite.player.ended, slow: nazirite.player.slow })`);
    if (!state.slow) {
      const { data } = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 90 });
      if (!encoder.stdin.write(Buffer.from(data, 'base64'))) await new Promise(done => encoder.stdin.once('drain', done));
      frames++;
    } else await sleep(60);
    if (state.waiting && (wait += 1 / fps) > state.waiting + 1.4) { wait = 0; if (state.t >= to) break; await page.evaluate('nazirite.player.play()'); }
    if (state.ended && (wait += 1 / fps) > 3 || state.t >= to) break;
    if (frames % (fps * 30) === 0 && !state.slow) console.log(`影片 ${frames / fps} 秒，花了 ${Math.round((Date.now() - start) / 1000)} 秒`);
  }
  encoder.stdin.end(); await new Promise(done => encoder.on('close', done));
  writeFileSync(join(work, 'log.json'), JSON.stringify({ seconds: frames / fps, log: await page.evaluate('__log') }));
  const mixed = spawnSync('python', ['-X', 'utf8', join(site, 'scripts/mix.py'), join(work, 'log.json'), join(work, 'sound.wav')], { encoding: 'utf8' });
  if (mixed.status) throw new Error(mixed.stderr); console.log(mixed.stdout.trim());
  spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', video, '-i', join(work, 'sound.wav'), '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-shortest', '-movflags', '+faststart', resolve(out)], { stdio: 'inherit' });
  console.log('完成', resolve(out), (frames / fps).toFixed(1), '秒');
} finally { await page.close(); rmSync(work, { recursive: true, force: true }); }
