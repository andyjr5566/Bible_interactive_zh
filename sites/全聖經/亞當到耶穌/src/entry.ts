import type { SkyView } from './sky/types';
import { morph, type Spot } from './morph';

const app = document.querySelector<HTMLElement>('#app')!;
const host = document.querySelector<HTMLElement>('#sky')!;
const theme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!;
const viewport = document.querySelector<HTMLMetaElement>('meta[name="viewport"]')!;
const canvasTheme = theme.content;
const canvasViewport = viewport.content;
let sky: SkyView | undefined;
let canvas: typeof import('./main')['canvasView'] | undefined;
let busy = false;
let now: 'sky' | 'canvas' | undefined;

const memory = {
  get() { try { return localStorage.getItem('adam-jesus:view'); } catch { return null; } },
  set(value: string) { try { localStorage.setItem('adam-jesus:view', value); } catch { /* 不能儲存就每次從星空開始 */ } },
};
const frames = (count: number) => new Promise<void>(done => {
  const next = () => count-- ? requestAnimationFrame(next) : done();
  next();
});

function dress(view: 'sky' | 'canvas') {
  now = view;
  theme.content = view === 'sky' ? '#060a18' : canvasTheme;
  viewport.content = view === 'sky' ? canvasViewport + ', viewport-fit=cover' : canvasViewport;
  document.title = view === 'sky' ? '從亞當到耶穌｜家譜星空' : '從亞當到耶穌｜家譜畫布';
}

async function cross(toCanvas: boolean, person: string | null) {
  await frames(2);
  if (document.documentElement.dataset.motion === 'off') return;
  const stars = new Map<string, Spot>();
  for (const [id, { x, y }] of sky!.positions()) stars.set(id, { x, y, width: 6, height: 6 });
  const spots = canvas!.spots();
  await morph({
    sky: { spots: stars, el: host }, canvas: { spots, el: app }, cards: canvas!.el,
    toCanvas, tone: canvas!.tone, links: canvas!.links(), person,
    home: id => canvas!.ancestorIn(id, spots) ?? person,
  });
}

/** 換到畫布；personId 沒給就照畫布原來的樣子 */
async function showCanvas(personId?: string | null) {
  if (busy || now === 'canvas') return;
  busy = true;
  const leaving = now === 'sky';
  app.hidden = false;
  try {
    if (!canvas) {
      canvas = (await import('./main')).canvasView;
      // 畫布剛打開會自己擺一次鏡頭，等它擺好再去找人
      await frames(3);
    }
    if (leaving) {
      // 沒交代是誰，表示是網址指到畫布的某個地方，由畫布自己去
      if (personId !== undefined) canvas.select(personId);
      await cross(true, personId ?? canvas.selected());
    }
  } finally {
    sky?.hide();
    host.hidden = true;
    if (location.hash.startsWith('#star=')) history.replaceState(null, '', location.pathname + location.search);
    dress('canvas');
    busy = false;
  }
}

/** 換到星空。從畫布過來就直接到可以操作的星空，選著同一個人 */
export async function showSky(start: Parameters<SkyView['show']>[0] = {}) {
  if (busy || now === 'sky') return;
  busy = true;
  const coming = now === 'canvas';
  try {
    if (!document.createElement('canvas').getContext('webgl2')) throw new Error('WebGL2');
    sky ??= await (await import('./sky')).openSky(host, {
      onCanvas(personId?: string | null) { memory.set('canvas'); void showCanvas(personId); },
    });
    const person = canvas?.selected() ?? null;
    host.hidden = false;
    if (coming) host.style.opacity = '0';
    sky.show(coming ? { personId: person, explore: true, settle: true } : start);
    if (coming) {
      memory.set('sky');
      await cross(false, person);
    }
    host.style.opacity = '';
    app.hidden = true;
    dress('sky');
    busy = false;
  } catch {
    // 這台裝置畫不出星空，就用畫布
    host.hidden = true;
    host.style.opacity = '';
    busy = false;
    if (!coming) void showCanvas();
  }
}

function open() {
  const hash = location.hash.slice(1);
  if (hash.startsWith('star=')) {
    let id = '';
    try { id = decodeURIComponent(hash.slice(5)); } catch { /* 網址壞了就看整片星空 */ }
    void showSky({ personId: id || null, explore: true });
  } else if (hash || (memory.get() === 'canvas' && !location.search)) void showCanvas();
  else void showSky();
}
window.addEventListener('hashchange', () => {
  if (location.hash && !location.hash.startsWith('#star=') && now === 'sky') void showCanvas();
});
open();
