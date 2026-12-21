// Chrome 擷取 1440×900 畫面，關閉教學框，裁切成 640×400 WebP。
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { setTimeout as sleep } from 'node:timers/promises';
import { REPO_ROOT } from './vault.mjs';
import { readJson, siteConfig } from './manifest.mjs';
import { encodeKey, coverFileName } from '../registry/registry.mjs';

const width = 1440, height = 900;
const words = ['略過', '跳過', '關閉', '知道了', '稍後', '不用了', '先逛逛', '自己看', '×', '✕'];
const sites = readJson(join(REPO_ROOT, 'registry', 'overrides.json'));
const keys = [];
let base = siteConfig.base;
const args = process.argv.slice(2);
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--base') {
    base = args[++i];
    if (!base) throw new Error('--base 後面要接網址');
  } else keys.push(args[i]);
}
base = base.replace(/\/+$/, '');
const targets = keys.length ? keys : Object.keys(sites);
for (const key of targets) if (!Object.hasOwn(sites, key)) throw new Error('找不到網站：' + key);

const chrome = process.env.CHROME_PATH || (process.platform === 'win32'
  ? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
  : 'google-chrome');
const profile = mkdtempSync(join(tmpdir(), 'bible-covers-'));
const portFile = join(profile, 'DevToolsActivePort');
const browser = spawn(chrome, ['--headless=new', '--incognito', '--no-first-run', '--remote-debugging-port=0',
  '--user-data-dir=' + profile, '--window-size=' + width + ',' + height,
  ...(process.env.CHROME_FLAGS || '').split(/\s+/).filter(Boolean), 'about:blank'], { stdio: 'ignore' });
let launchError;
browser.on('error', error => { launchError = error; });
let socket;
let failures = 0;
try {
  for (let i = 0; i < 200 && !existsSync(portFile); i++) {
    if (launchError) throw launchError;
    if (browser.exitCode !== null) throw new Error('Chrome 已結束');
    await sleep(100);
  }
  const port = readFileSync(portFile, 'utf8').split(/\r?\n/)[0];
  const pages = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
  socket = new WebSocket(pages.find(page => page.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  let seq = 0;
  const pending = new Map();
  socket.addEventListener('message', event => {
    const message = JSON.parse(event.data);
    const request = pending.get(message.id);
    if (!request) return;
    pending.delete(message.id);
    clearTimeout(request.timer);
    if (message.error) request.reject(new Error(message.error.message));
    else request.resolve(message.result);
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++seq;
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error('Chrome 指令逾時：' + method));
    }, 60000);
    pending.set(id, { resolve, reject, timer });
    socket.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async expression => {
    const response = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (response.exceptionDetails) throw new Error(response.exceptionDetails.exception?.description || response.exceptionDetails.text);
    return response.result.value;
  };
  const dismiss = async () => {
    await evaluate('(() => { const words = ' + JSON.stringify(words) + '; for (const el of document.querySelectorAll(\'button, [role="button"]\')) { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); if (r.width && r.height && cs.visibility !== "hidden" && cs.display !== "none" && words.some(w => (el.textContent + " " + (el.getAttribute("aria-label") || "")).includes(w))) el.click(); } })()');
    for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  };
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  const out = join(REPO_ROOT, 'covers');
  mkdirSync(out, { recursive: true });
  for (const key of targets) {
    try {
      const cover = sites[key].cover ?? {};
      const url = base + '/' + encodeKey(key) + '/' + (cover.hash ?? '');
      console.log('拍攝 ' + key);
      const navigation = await send('Page.navigate', { url });
      if (navigation.errorText) throw new Error(navigation.errorText);
      await sleep(14000);
      await dismiss();
      await sleep(1500);
      await dismiss();
      await sleep(2500);
      const { data } = await send('Page.captureScreenshot', { format: 'png' });
      const [x, y, w, h] = cover.crop ?? [0, 0, width, height];
      // 利用獨立空白頁的 canvas，避開網站 CSP 並維持原本的 fit: cover 裁切規則。
      await send('Page.navigate', { url: 'about:blank' });
      const webp = await evaluate(`(async () => {
        const image = new Image();
        image.src = 'data:image/png;base64,${data}';
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = 640; canvas.height = 400;
        const scale = Math.max(640 / ${w}, 400 / ${h});
        const sw = 640 / scale, sh = 400 / scale;
        canvas.getContext('2d').drawImage(image, ${x} + (${w} - sw) / 2, ${y} + (${h} - sh) / 2, sw, sh, 0, 0, 640, 400);
        return canvas.toDataURL('image/webp', 0.72).split(',')[1];
      })()`);
      writeFileSync(join(out, coverFileName(key)), Buffer.from(webp, 'base64'));
      console.log('完成 ' + key);
    } catch (error) {
      failures++;
      console.error(key, error);
    }
  }
} finally {
  socket?.close();
  if (browser.pid && browser.exitCode === null) {
    browser.kill();
    await once(browser, 'close');
  }
  rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
if (failures) process.exitCode = 1;
