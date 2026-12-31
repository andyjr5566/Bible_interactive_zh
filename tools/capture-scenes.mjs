// 首頁書頁裡的「活畫面」：到各網站自己的場景裡取景，錄成短片與進站用的定格。
//
//   npm run preview                                       先開著成品
//   node tools/capture-scenes.mjs [id…]                   不給 id 就全部重拍
//   node tools/capture-scenes.mjs ark --stills            只拍定格
//
// 加一個新網站：在 registry/scenes.json 登記 id，下面的 SCENES 加一段「怎麼取景」。
// 只要一張靜態畫面（registry 寫 "passage": false）的，寫 photo: true 就好。
//
// 產出 home/assets/scenes/<id>.mp4、<id>.webp（短片第一格）、<id>-still.webp、<id>-still-tall.webp。
// 拍的時候把網頁的時鐘接管過來，一格一格往前走，所以電腦再慢，短片也不會掉格。
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { REPO_ROOT } from './vault.mjs';

const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const BASE = process.env.SCENE_BASE || 'http://127.0.0.1:4300/Bible_interactive_zh/';
const OUT = join(REPO_ROOT, 'home', 'assets', 'scenes');
const FPS = 25;
const FADE = 0.7;
const sleep = ms => new Promise(done => setTimeout(done, ms));

const CLOCK = `(()=>{const rp=performance.now.bind(performance),rd=Date.now.bind(Date),rr=window.requestAnimationFrame.bind(window),rc=window.cancelAnimationFrame.bind(window);
let manual=false,t=0,base=0,n=1e7;const q=new Map();
performance.now=()=>manual?t:rp();Date.now=()=>manual?Math.round(base+t):rd();
window.requestAnimationFrame=cb=>{if(!manual)return rr(ts=>cb(manual?t:ts));const id=++n;q.set(id,cb);return id;};
window.cancelAnimationFrame=id=>{q.delete(id)||rc(id);};
window.__clock={freeze(){t=rp();base=rd()-t;manual=true;},step(ms){t+=ms;const c=[...q.values()];q.clear();c.forEach(f=>{try{f(t)}catch(e){}});}};})();`;

const hide = css => `(()=>{const s=document.createElement('style');s.id='bi-shoot';s.textContent=${JSON.stringify(css)};document.head.append(s)})()`;
const scrollInto = (selector, p) => `(()=>{const d=document.documentElement;d.style.scrollBehavior='auto';const s=document.querySelector(${JSON.stringify(selector)});const r=s.getBoundingClientRect();const top=r.top+scrollY;scrollTo(0,top+(r.height-innerHeight)*${p});})()`;

// 每一段：at(u) 回傳要在網頁裡跑的程式，u 由 0 到 1；warm 是正式開拍前先走幾格，讓鏡頭就位。
const ark = (id, from, to, seconds) => ({ seconds, warm: 60, at: u => `__gen6.go('${id}',${(from + (to - from) * u).toFixed(4)})` });
const story = (from, to, seconds, warm = 70) => ({ seconds, warm, at: u => scrollInto('.story', (from + (to - from) * u).toFixed(5)) });
// 捲過某一塊（黏在畫面上的舞台）；和 story 一樣，只是自己指定是哪一塊
const through = (selector, from, to, seconds, warm = 70) => ({ seconds, warm, at: u => scrollInto(selector, (from + (to - from) * u).toFixed(5)) });
// 一張大圖慢慢推近
const closer = (selector, from, to, seconds) => ({ seconds, warm: 10, at: u => `(scrollTo(0,0),document.querySelector('${selector}').style.transform='scale(${(from + (to - from) * u).toFixed(4)})')` });
const page = (from, to, seconds, warm = 90) => ({ seconds, warm, at: u => `(document.documentElement.style.scrollBehavior='auto',scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*${(from + (to - from) * u).toFixed(6)}))` });

// 家譜的星空：從某一句開口後的第幾秒，走到第幾秒
const starry = (voice, from, to, seconds) => ({
  seconds, warm: 6,
  at: u => `(()=>{const s=window.__sky,v=s.film.voices.find(v=>v.id==='${voice}');s.seek(v.at+${(from + (to - from) * u).toFixed(4)})})()`,
});
// 士師記地圖：直接跳到某一步，讓路線和支派的光在鏡頭裡亮起來，同時慢慢推近（push 是每一格推多少）
const judges = (step, seconds, push, warm = 4) => ({
  seconds, warm,
  at: () => `if(window.__judges!=='${step}'){window.__judges='${step}';history.replaceState(null,'','#${step}');dispatchEvent(new Event('hashchange'));dispatchEvent(new Event('resize'))}else document.querySelector('.jud-canvas').dispatchEvent(new WheelEvent('wheel',{deltaY:${-push},clientX:640,clientY:400,cancelable:true}))`,
});
// 會幕前的一天：某一段從第幾秒走到第幾秒
const puppet = (id, from, to, seconds) => ({ seconds, warm: 4, at: u => `__lev.seek('${id}',${(from + (to - from) * u).toFixed(4)})` });
// 祭司聖衣：停在某一段，時間自己往前走
const garment = (id, from, to, seconds) => ({
  seconds, warm: 50, before: `__story.goF('${id}',${from})`,
  at: u => `__story.goF('${id}',${(from + (to - from) * u).toFixed(5)})`,
});
// 耶利哥的城牆：跳到某一段某一秒，之後照平常的速度自己往前走
const jericho = (act, from, seconds, clip) => ({
  seconds, warm: 6, ...(clip ? { clip } : {}),
  at: () => `if(window.__shot!=='${act}/${from}'){window.__shot='${act}/${from}';__film.seek(${from},'${act}');__papercraft.resume()}`,
});
// 拿細耳人：跳到故事的某一秒，之後照平常的速度往前走
const nazirite = (from, seconds, clip) => ({
  seconds, warm: 4, ...(clip ? { clip } : {}), before: `nazirite.at(${from})`,
  at: () => `if(window.__shot!==${from}){window.__shot=${from};nazirite.at(${from});nazirite.player.play()}`,
});
// 曠野斷案人：擺好某一案的人，鏡頭看著某一個，慢慢繞
const judge = (id, seconds, { look = null, part = 'face', act = '', light = 'dawn', waiting = 12, turn = 0.6, clip } = {}) => ({
  seconds, warm: 60, ...(clip ? { clip } : {}),
  before: `(async()=>{const s=__game.stage;${id ? `await s.setCast((await (await fetch('case-files/${id}.json')).json()).cast);` : ''}s.setLight('${light}');s.setWaiting(${waiting});s.setInsets({left:0,right:0,top:0,bottom:0,whole:true});s.focus(${JSON.stringify(look)},'${part}')})()`,
  at: u => `${act && u === 0 ? `void __game.stage.act('${look}','${act}');` : ''}__game.stage.orbit(${turn},0)`,
});
// 只留一塊畫面，其他的字和按鈕都藏起來
const onlyShow = selector => `body *{visibility:hidden!important}${selector}{visibility:visible!important}`;

const NUM_HIDE = '.topbar,.story-steps,.story-scrim,.story-rail,.shud,.story-tools,.sskip,.story-loading,.three-bar,.three-hud,.tl3,.three-labels{visibility:hidden!important;opacity:0!important}.story-stage::after{display:none!important}';

const DIM = blur => `gblur=sigma=${blur},colorchannelmixer=rr=0.54:gg=0.47:bb=0.38`;

const SCENES = {
  ark: {
    key: '創世記/第6章',
    ready: "!!document.querySelector('.stage.ready')",
    settle: 2500,
    css: '.topbar,.story,.srail,.explore,.stage-veil,.labels3d{visibility:hidden!important}',
    still: "__gen6.go('hero',0)",
    crf: 31,
    shots: [ark('animals', 0.25, 0.7, 3.2), ark('lifted', 0.2, 0.62, 2.8), ark('bow', 0.35, 0.8, 3.2)],
  },
  camp: {
    key: '民數記/第2章',
    ready: "!!document.querySelector('.story-stage.is-live')",
    settle: 2500,
    css: NUM_HIDE,
    still: scrollInto('.story', 0),
    shots: [story(0.03, 0.09, 2.8), story(0.225, 0.3, 3.6), story(0.445, 0.478, 2.6)],
  },
  nazirite: {
    key: '民數記/第6章',
    ready: "document.documentElement.classList.contains('ready') && nazirite.ready",
    settle: 1200,
    css: 'body>:not(#stage),main>:not(#stage){visibility:hidden!important}',
    still: '0',
    crf: 30,
    shots: [nazirite(2, 3), nazirite(8.6, 3), nazirite(299, 3)],
  },
  stations: {
    key: '民數記/第33章',
    ready: 'document.readyState === "complete"',
    settle: 1500,
    css: NUM_HIDE,
    still: scrollInto('.story', 0),
    shots: [story(0.0, 0.05, 2.2), story(0.2, 0.42, 3.6), story(0.44, 0.62, 3.2), story(0.78, 0.92, 2.6)],
  },
  feasts: {
    key: '摩西五經/耶和華的節期',
    ready: "document.documentElement.classList.contains('jf-ready')",
    settle: 1500,
    prep: "[...document.querySelectorAll('button')].find(b=>b.textContent.includes('略過'))?.click()",
    css: '#jf-app{opacity:0!important}',
    still: 'scrollTo(0,0)',
    crf: 34,
    shots: [page(0.0, 0.006, 2.8), page(0.05, 0.058, 2.8), page(0.262, 0.268, 2.8), page(0.4775, 0.482, 2.6)],
  },
  genealogy: {
    key: '全聖經/亞當到耶穌',
    query: '?t=0',
    ready: '!!window.__sky',
    settle: 2000,
    css: '.sky-view>*:not(canvas){visibility:hidden!important;opacity:0!important}.sky-view>*:not(canvas) *{visibility:hidden!important}',
    still: "(()=>{const s=window.__sky;s.seek(s.film.end)})()",
    crf: 30,
    shots: [starry('s2-1', 1, 4.4, 3.2), starry('s5-2', 0, 4, 3.4), starry('s6-3', 6, 13, 3.8), starry('s8-5', 21, 29, 4.6)],
  },
  // 圖表和文字的網站，進站時標題要壓得住，定格先模糊、調暗
  law: {
    key: '摩西五經/律法地圖',
    ready: "!!document.querySelector('.lm-hero')",
    settle: 1500,
    prep: "document.querySelector('.lm-coach-head button')?.click()",
    css: '.lm-top,.lm-coach,.lm-coach-pin{visibility:hidden!important}.lm-block-head{visibility:hidden!important}.lm-questions{transform:translateX(95px)}.lm-where{transform:translateX(45px) scale(.84)}', // 內容往窗的中間收，字才不會被紙雕遮到
    still: 'scrollTo(0,0)',
    stillFilter: DIM(12),
    clip: [225, 0, 980, 613],
    crf: 30,
    shots: [page(0, 0.012, 3.4, 30), { ...page(0.115, 0.135, 3.4, 30), clip: [40, 190, 900, 563] }, { ...page(0.47, 0.5, 3.8, 30), clip: [40, 62, 1180, 738] }],
  },
  tabernacle: {
    key: '出埃及記/第25章',
    ready: "!!document.querySelector('.tour-stage')&&!document.querySelector('.stage-poster')",
    settle: 2500,
    css: onlyShow('.tour-stage,.stage-canvas,.stage-canvas canvas'),
    still: 'scrollTo(0,0)',
    stillCss: '.topbar{visibility:hidden!important}',
    stillFilter: DIM(9),
    clip: [480, 170, 790, 494],
    shots: [page(0.0, 0.005, 2.8), page(0.075, 0.095, 3), page(0.155, 0.17, 2.8), page(0.235, 0.26, 3.2)],
  },
  offerings: {
    key: '利未記/第1章',
    ready: "!!document.querySelector('.lb.ready')",
    settle: 2500,
    css: onlyShow('#lb-c') + '.topbar,.lb-bar,#lb-peek{display:none!important}.lb{--lb-top:0px!important}',
    stillCss: '.topbar,.lb-bar,#lb-peek,.lb-open{visibility:hidden!important}html,body{background:#17120d!important}',
    stillFilter: DIM(9),
    still: 'scrollTo(0,0)',
    clip: [40, 0, 1200, 750],
    // 開場：雲彩遮蓋會幕、夜裡的火光、神從會幕中呼叫摩西
    shots: [puppet('a', 2, 5.2, 3.2), puppet('b', 3, 6, 3), puppet('c', 3, 6.2, 3.2)],
  },
  purity: {
    key: '利未記/第11章',
    ready: "!!document.querySelector('.hero-render')&&!!document.querySelector('.fly-canvas')",
    settle: 2000,
    css: onlyShow('.hero-camp canvas,.hero-render,.fly-canvas') + 'html,body{background:#141a2a!important}',
    still: 'scrollTo(0,0)',
    clip: [84, 105, 1112, 695],
    shots: [closer('.hero-render', 1.02, 1.16, 3.6), through('.fly', 0.56, 0.7, 3), through('.fly', 0.76, 0.97, 3)],
  },
  allotment: {
    key: '約書亞記/拈鬮分地',
    ready: "!!document.querySelector('.jld-map-base')",
    settle: 3000,
    css: onlyShow('.jld-map-frame,.jld-map-frame *') + '.jld-map-frame button,.jld-map-frame button *,.jld-map-legend,.jld-map-legend *{visibility:hidden!important}',
    still: 'scrollTo(0,0)',
    stillCss: '.jld-coach{visibility:hidden!important}',
    stillFilter: DIM(9),
    clip: [544, 130, 712, 445],
    crf: 30,
    shots: [page(0.075, 0.085, 3), page(0.155, 0.165, 3), page(0.345, 0.355, 3)],
  },
  shechem: {
    key: '約書亞記/第24章',
    ready: "!!document.querySelector('.jos-canvas')",
    settle: 6000,
    css: onlyShow('.jos-canvas,.jos-station-player,.jos-station-player *'),
    clip: [72, 65, 1136, 710],
    stillFilter: 'colorchannelmixer=rr=0.62:gg=0.56:bb=0.5', // 標題會壓在人物和樹上，調暗才看得清楚
    still: 'scrollTo(0,0)',
    shots: [{ ...page(0.0, 0.004, 2.8), clip: [180, 60, 900, 563] }, page(0.074, 0.08, 3), page(0.345, 0.352, 3), page(0.495, 0.502, 3)],
  },
  jericho: {
    key: '約書亞記/第6章',
    ready: "document.body.classList.contains('ready')",
    settle: 1500,
    css: '.ui,.poster{display:none!important}',
    stillCss: '.ui{visibility:hidden!important}.ui *{visibility:hidden!important}',
    still: '0',
    crf: 30,
    // 夜裡從窗口縋下去、白天繞城、城牆倒下
    shots: [jericho('spies', 80.4, 3.2), jericho('sixdays', 42.6, 3.2), jericho('day7', 63.4, 4)],
  },
  judges: {
    key: '士師記/士師地圖',
    ready: "!!document.querySelector('#jud-app.is-ready')",
    settle: 2500,
    // 文字欄整個拿掉，地圖才會移到畫面正中間；下方留一條空的，路線才不會被紙雕的前景遮到
    css: '.jud-panel,.jud-top,.jud-zoom,.jud-marks{display:none!important}.jud-strip{visibility:hidden!important;height:180px!important}.jud-strip *{visibility:hidden!important}',
    // 定格留著原來的版面，揭開時地圖的位置才對得上
    stillCss: '.jud-panel,.jud-strip,.jud-top,.jud-zoom,.jud-marks{visibility:hidden!important}.jud-panel *,.jud-strip *,.jud-top *,.jud-zoom *,.jud-marks *{visibility:hidden!important}',
    still: '0',
    shots: [{ ...judges('deborah/10', 3.4, 0.5, 20), clip: [150, 25, 980, 613] }, judges('gideon', 3.8, 0.3), judges('samson/8', 3, 0.5), { ...judges('benjamin', 3.4, 0.7), clip: [150, 40, 980, 613] }],
  },
  judge: {
    key: '摩西五經/曠野斷案人',
    query: '?check',
    ready: "!!document.querySelector('canvas.ready')&&!!window.__game",
    settle: 2500,
    css: 'body>:not(canvas),body>:not(canvas) *{visibility:hidden!important}',
    still: '0',
    crf: 30,
    shots: [judge('', 3.2), judge('ox-gores-ox', 3.2, { look: 'ox', act: 'moo' }), judge('stolen-ox', 3, { look: 'ox', part: 'whole' }), judge('ox-kills-man', 3.4, { light: 'sunset', waiting: 60 })],
  },
  garments: {
    key: '摩西五經/祭司聖衣',
    ready: "document.documentElement.dataset.ready==='1'",
    settle: 3000,
    css: '.story-copy{display:none!important}.story-shell *{visibility:hidden!important}.story-shell canvas{visibility:visible!important}',
    stillCss: '.story-shell *{visibility:hidden!important}.story-shell canvas{visibility:visible!important}',
    still: '0',
    shots: [garment('14', 0.35, 0.5, 3.2), garment('22', 0.3, 0.42, 3), garment('26', 0.3, 0.45, 3.2), garment('37', 0.6, 0.75, 3.2)],
  },
};

async function launch(width, height, dpr = 1) {
  const profile = mkdtempSync(join(tmpdir(), 'bi-scenes-'));
  const port = 9900 + Math.floor(Math.random() * 90);
  const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
    '--no-first-run', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--hide-scrollbars', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
  let target;
  for (let i = 0; i < 150 && !target; i += 1) {
    try { target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page'); } catch { await sleep(200); }
  }
  if (!target) throw new Error('Chrome 沒有起來');
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((done, fail) => { socket.onopen = done; socket.onerror = fail; });
  const waiting = new Map();
  let id = 0;
  socket.onmessage = event => {
    const message = JSON.parse(event.data);
    const wait = waiting.get(message.id);
    if (!wait) return;
    waiting.delete(message.id);
    if (message.error) wait.fail(new Error(message.error.message)); else wait.done(message.result);
  };
  const send = (method, params = {}) => new Promise((done, fail) => {
    waiting.set(++id, { done, fail });
    socket.send(JSON.stringify({ id, method, params }));
  });
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dpr, mobile: false });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }, { name: 'prefers-reduced-motion', value: 'no-preference' }] });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: CLOCK });
  const run = async expression => {
    const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    return result.result.value;
  };
  // clip 寫的是視窗裡的位置；截圖指令認的是整頁的位置，要加上已經捲動的距離
  const shoot = async (file, quality = 92, clip = null) => {
    const [x, y] = clip ? await run('[scrollX, scrollY]') : [0, 0];
    const { data } = await send('Page.captureScreenshot', {
      format: 'jpeg', quality, ...(clip ? { clip: { x: clip[0] + x, y: clip[1] + y, width: clip[2], height: clip[3], scale: 1 } } : {}),
    });
    writeFileSync(file, Buffer.from(data, 'base64'));
  };
  const close = async () => {
    try { await send('Browser.close'); } catch { /* 已經關了 */ }
    socket.close();
    await sleep(500);
    try { rmSync(profile, { recursive: true, force: true }); } catch { /* Chrome 還沒放開檔案 */ }
  };
  return { send, run, shoot, close };
}

async function open(scene, width, height, dpr, css = scene.css) {
  const tab = await launch(width, height, dpr);
  await tab.send('Page.navigate', { url: BASE + scene.key.split('/').map(encodeURIComponent).join('/') + '/' + (scene.query ?? '') });
  for (let i = 0; i < 120; i += 1) {
    await sleep(250);
    try { if (await tab.run(scene.ready ?? 'document.readyState === "complete"')) break; } catch { /* 還在換頁 */ }
  }
  await sleep(scene.settle);
  if (scene.prep) { await tab.run(scene.prep); await sleep(700); }
  await tab.run(hide(css));
  return tab;
}

function ffmpeg(args) {
  const result = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', ...args], { encoding: 'utf8' });
  if (result.status !== 0) throw new Error(result.stderr);
}

async function still(name, scene, tall) {
  const tab = await open(scene, tall ? 480 : 1440, tall ? 1000 : 900, tall ? 1.6 : 1.15, scene.stillCss ?? scene.css);
  const file = join(tmpdir(), `bi-still-${name}${tall ? '-tall' : ''}.jpg`);
  await tab.run(scene.still);
  await sleep(2200);
  await tab.shoot(file, 96);
  await tab.close();
  ffmpeg(['-i', file, ...(scene.stillFilter ? ['-vf', scene.stillFilter] : []), '-c:v', 'libwebp', '-quality', '80', '-compression_level', '6', join(OUT, `${name}-still${tall ? '-tall' : ''}.webp`)]);
}

async function photo(name, scene) {
  const tab = await open(scene, 1440, 900, 1.4);
  const file = join(tmpdir(), `bi-photo-${name}.jpg`);
  await sleep(600);
  await tab.shoot(file, 96, scene.clip);
  await tab.close();
  ffmpeg(['-i', file, '-vf', 'scale=1280:-2:flags=lanczos', '-c:v', 'libwebp', '-quality', '80', '-compression_level', '6', join(OUT, `${name}-still.webp`)]);
}

async function film(name, scene) {
  const work = mkdtempSync(join(tmpdir(), `bi-film-${name}-`));
  const tab = await open(scene, 1280, 800, 1);
  await tab.run('__clock.freeze()');
  for (const [index, shot] of scene.shots.entries()) {
    const total = Math.round(shot.seconds * FPS);
    for (const step of [shot.before, shot.then]) {
      if (!step) continue;
      await tab.run(step);
      for (let i = 0; i < 40; i += 1) await tab.run('__clock.step(40)');
      await sleep(900);
    }
    await tab.run(shot.at(0));
    for (let i = 0; i < shot.warm; i += 1) {
      await tab.run('__clock.step(40)');
      if (i % 12 === 0) await tab.shoot(join(work, 'warm.jpg'), 30); // 讓瀏覽器真的更新一次捲動位置
    }
    for (let i = 0; i < total; i += 1) {
      await tab.run(shot.at(i / (total - 1)) + `;__clock.step(${1000 / FPS})`);
      await tab.shoot(join(work, `s${index}-${String(i).padStart(3, '0')}.jpg`), 92, shot.clip ?? scene.clip);
    }
  }
  await tab.close();
  // 各段交叉淡接，最後一段再淡回第一段的開頭，循環時看不出接縫
  const shots = scene.shots.length;
  const inputs = [...scene.shots.keys(), 0].flatMap(i => ['-framerate', String(FPS), '-i', join(work, `s${i}-%03d.jpg`)]);
  let graph = inputs.filter(arg => arg === '-i').map((_, i) => `[${i}:v]scale=960:600:flags=lanczos,setsar=1[c${i}];`).join('');
  let last = 'c0';
  let length = scene.shots[0].seconds;
  for (let i = 1; i <= shots; i += 1) {
    const next = scene.shots[i % shots].seconds;
    graph += `[${last}][c${i}]xfade=transition=fade:duration=${FADE}:offset=${(length - FADE).toFixed(3)}[x${i}];`;
    last = `x${i}`;
    length += next - FADE;
  }
  const end = length - scene.shots[0].seconds + FADE;
  graph += `[${last}]trim=start=${FADE}:end=${end.toFixed(3)},setpts=PTS-STARTPTS,format=yuv420p[v]`;
  const movie = join(OUT, `${name}.mp4`);
  ffmpeg([...inputs, '-filter_complex', graph, '-map', '[v]', '-c:v', 'libx264', '-preset', 'veryslow', '-crf', String(scene.crf ?? 27), '-movflags', '+faststart', '-an', movie]);
  ffmpeg(['-i', movie, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '82', join(OUT, `${name}.webp`)]);
  rmSync(work, { recursive: true, force: true });
}

const args = process.argv.slice(2);
const only = args.find(arg => arg === '--stills' || arg === '--films');
const wanted = args.filter(arg => !arg.startsWith('--'));
const unknown = wanted.filter(id => !SCENES[id]);
if (unknown.length) throw new Error('沒有這個場景：' + unknown.join('、'));
mkdirSync(OUT, { recursive: true });
const known = Object.values(JSON.parse(readFileSync(join(REPO_ROOT, 'registry', 'scenes.json'), 'utf8'))).map(scene => scene.id);
const results = await Promise.allSettled((wanted.length ? wanted : Object.keys(SCENES)).map(async id => {
  if (!known.includes(id)) throw new Error(id + ' 不在 registry/scenes.json');
  if (SCENES[id].photo) { await photo(id, SCENES[id]); console.log('完成 ' + id); return; }
  if (only !== '--films') { await still(id, SCENES[id], false); await still(id, SCENES[id], true); }
  if (only !== '--stills') await film(id, SCENES[id]);
  console.log('完成 ' + id);
}));
for (const result of results) if (result.status === 'rejected') { console.error(result.reason); process.exitCode = 1; }
