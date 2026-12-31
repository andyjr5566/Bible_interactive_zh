// 工具共用：開一個自己的 headless Chrome（獨立設定檔），回傳操作它的方法。只關自己開的 Chrome。
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve as resolvePath } from 'node:path';

const WINDOWS_CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
// 找 Chrome：環境變數 CHROME_PATH → 各系統常見的位置。
const CHROME = process.env.CHROME_PATH || [
  WINDOWS_CHROME,
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find((path) => existsSync(path)) || WINDOWS_CHROME;
// 只有這種 Windows 顯示卡設定用得到 d3d11；其他系統，或設了 LOOK_SOFTWARE=1，一律改用軟體繪圖（慢，但畫得出來）。
const HAS_GPU = process.platform === 'win32' && !process.env.LOOK_SOFTWARE;
/** 沒有顯示卡：立體畫面全靠處理器畫，一次只開一兩個瀏覽器、等久一點。 */
export const SLOW = !HAS_GPU;
/** 同時最多做 count 件，照順序拿。 */
export async function pool(items, count, work) {
  const queue = [...items];
  await Promise.all(Array.from({ length: Math.min(count, queue.length) }, async () => {
    while (queue.length) await work(queue.shift());
  }));
}
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function launch({ width = 1440, height = 900, mobile = false, dpr = 1, headless = true, gpu = false, ua = null } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'bi-look-'));
  const args = [
    '--remote-debugging-port=0',
    `--user-data-dir=${dir}`,
    '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--mute-audio',
    '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required',
    `--window-size=${width},${height}`,
  ];
  if (process.platform === 'linux') args.push('--no-sandbox', '--disable-dev-shm-usage'); // 容器裡多半要這兩個才開得起來
  if (!gpu || !HAS_GPU) args.push('--enable-unsafe-swiftshader', '--use-angle=swiftshader');
  else args.push('--use-angle=d3d11', '--enable-gpu-rasterization');
  if (headless) args.unshift('--headless=new');
  const proc = spawn(CHROME, [...args, 'about:blank'], { stdio: 'ignore', windowsHide: headless });
  let launchError;
  proc.on('error', (error) => { launchError = error; });
  const exited = new Promise((resolve) => proc.once('close', resolve));
  const closeProcess = async () => {
    proc.kill();
    await exited;
    const path = resolvePath(dir);
    if (dirname(path) === resolvePath(tmpdir()) && basename(path).startsWith('bi-look-')) {
      // 電腦忙的時候，Chrome 關掉後檔案還會被佔住一陣子；刪不掉就留著，不要讓檢查因此當掉。
      await rm(path, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 })
        .catch((error) => console.warn('暫存資料夾刪不掉：' + path + '（' + error.code + '）'));
    }
  };
  let ws;
  try {
    for (let i = 0; i < 60; i++) {
      if (launchError) throw launchError;
      if (proc.exitCode !== null) break;
      try {
        const [port] = readFileSync(join(dir, 'DevToolsActivePort'), 'utf8').split(/\r?\n/);
        if (!/^\d+$/.test(port)) throw new Error('Invalid Chrome debugger port');
        const list = await (await fetch(`http://127.0.0.1:${port}/json`, { signal: AbortSignal.timeout(1000) })).json();
        const page = list.find((target) => target.type === 'page');
        if (page) { ws = new WebSocket(page.webSocketDebuggerUrl); break; }
      } catch {}
      await sleep(250);
    }
    if (!ws) throw new Error('Chrome 沒有開起來：' + CHROME + '（可用環境變數 CHROME_PATH 指定位置）');
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Chrome debugger connection timed out')), 3000);
      ws.addEventListener('open', () => { clearTimeout(timeout); resolve(); }, { once: true });
      ws.addEventListener('error', () => { clearTimeout(timeout); reject(new Error('Chrome debugger connection failed')); }, { once: true });
    });
  } catch (error) {
    await closeProcess();
    throw error;
  }
  let id = 0;
  const pending = new Map();
  const listeners = [];
  ws.addEventListener('close', () => {
    for (const { reject } of pending.values()) reject(new Error('Chrome debugger disconnected'));
    pending.clear();
  });
  ws.addEventListener('message', (e) => {
    const msg = JSON.parse(e.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
    } else if (msg.method) listeners.forEach((fn) => fn(msg));
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    if (ws.readyState !== WebSocket.OPEN) return reject(new Error('Chrome debugger is not connected'));
    const i = ++id;
    const timeout = setTimeout(() => {
      pending.delete(i);
      reject(new Error(`Chrome debugger timed out: ${method}`));
    }, 20000);
    pending.set(i, {
      resolve: (value) => { clearTimeout(timeout); resolve(value); },
      reject: (error) => { clearTimeout(timeout); reject(error); },
    });
    ws.send(JSON.stringify({ id: i, method, params }));
  });
  try {
    await send('Page.enable');
    await send('Runtime.enable');
    if (ua) await send('Network.setUserAgentOverride', { userAgent: ua });
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dpr, mobile });
    if (mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  } catch (error) {
    await closeProcess();
    throw error;
  }
  const consoleLog = [];
  listeners.push((m) => {
    if (m.method === 'Runtime.consoleAPICalled') consoleLog.push(`[${m.params.type}] ${m.params.args.map((a) => a.value ?? a.description).join(' ')}`);
    if (m.method === 'Runtime.exceptionThrown') consoleLog.push(`[exception] ${m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text}`);
  });
  const evaluate = async (expression) => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };
  const shot = async (file) => {
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    const { writeFileSync } = await import('node:fs');
    writeFileSync(file, Buffer.from(data, 'base64'));
  };
  const wheel = async (dy, x = width / 2, y = height / 2) =>
    send('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY: dy });
  const click = async (x, y) => {
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  };
  const close = async () => {
    // Let Chrome close its own file handles before removing the temporary profile.
    await send('Browser.close').catch(() => {});
    await Promise.race([exited, sleep(2000)]);
    await closeProcess();
  };
  const onEvent = (fn) => listeners.push(fn);
  return { send, evaluate, shot, wheel, click, close, consoleLog, dir, onEvent };
}
