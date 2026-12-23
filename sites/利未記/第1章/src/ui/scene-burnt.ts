import { buildNotes } from '../burnt/notes-ui.js';
import '../burnt/notes.css';
import '../burnt/play.css';
import { SCENES, SCENE_BY_ID } from '../data/story';
import { h, motionOff, on } from './dom';
import { sceneNav } from './shell';

/** 播放器的畫面：class 和 id 都用 lb- 開頭 */
const STAGE = `
<div id="lb-play-box">
  <div id="lb-stage"><canvas id="lb-c"></canvas><div class="lb-shade"></div><div id="lb-veil"></div>
    <p class="lb-verse" id="lb-verse" aria-live="polite"></p>
    <div id="lb-tags" aria-hidden="true"></div>
    <div id="lb-spots"></div>
    <div class="lb-say" id="lb-say" aria-live="polite"></div>
    <div class="lb-ask" id="lb-ask"><span id="lb-askt" aria-live="polite"></span><div id="lb-picks"></div><button type="button" id="lb-skip">繼續</button></div>
    <div class="lb-open" id="lb-open"><small></small><h1>獻燔祭</h1><button type="button" id="lb-start" disabled>載入中…</button><div id="lb-orbox" hidden><span>也可以直接看</span><div id="lb-or"></div></div><em>公牛約五分鐘，羊和鳥各約一分鐘，有聲音。故事裡的父子是虛構的。</em></div>
    <div class="lb-done" id="lb-done"><div id="lb-more"></div><button type="button" id="lb-tonotes">看整理</button><button type="button" id="lb-again">再看一次</button></div>
    <nav id="lb-films" aria-label="選故事"></nav>
  </div>
  <div class="lb-bar"><div id="lb-bar" role="group" aria-label="選段落"></div><div class="lb-keys"><button type="button" id="lb-prev">上一段</button><button type="button" id="lb-play">播放</button><button type="button" id="lb-next">下一段</button><span id="lb-name"></span><button type="button" id="lb-top">從頭</button><button type="button" id="lb-speed" aria-label="播放速度">1 倍</button><button type="button" id="lb-mute" aria-pressed="true">聲音</button></div></div>
</div>
<button type="button" id="lb-peek">往下看整理<svg viewBox="0 0 20 12" aria-hidden="true"><path d="M2 2l8 8 8-8"/></svg></button>`;

/** 燔祭這一幕：滿版故事（公牛、羊、鳥），下面是整理 */
export function buildBurnt(): HTMLElement {
  const player = h('div', { class: 'lb', html: STAGE });
  const notes = h('div', { class: 'lb-notes' });
  const scene = SCENE_BY_ID.burnt;
  player.querySelector('.lb-open small')!.textContent = `利未記 1 章・第 ${SCENES.findIndex((s) => s.id === 'burnt') + 1} 幕，共 ${SCENES.length} 幕`;
  const el = h('article', { class: 'scene scene-burnt' }, player, notes, h('div', { class: 'wrap' }, sceneNav(scene.id)));

  // 播放器佔滿標題列以下的畫面，標題列多高就讓出多高
  const bar = document.querySelector<HTMLElement>('.topbar');
  const fit = () => { if (bar && bar.offsetHeight) el.style.setProperty('--lb-top', `${bar.offsetHeight}px`); };
  if (bar) new ResizeObserver(fit).observe(bar);
  fit();

  const glide = (to: HTMLElement) => scrollTo({
    top: to.getBoundingClientRect().top + scrollY - (bar?.offsetHeight ?? 0),
    behavior: (motionOff() ? 'instant' : 'smooth') as ScrollBehavior,
  });

  // 3D 只有打開這一幕才下載
  let story: { play(n: number): void; pause(): void } | null = null;
  import('../burnt/player.js').then(({ mountPlayer }) => { story = mountPlayer(player, { toNotes: () => glide(notes) }); })
    .catch(() => { player.querySelector('#lb-start')!.textContent = '故事載入失敗，請重新整理'; });
  buildNotes(notes, { top: () => glide(player), play: (n: number) => { glide(player); story?.play(n); } });
  on('scene', (id: string) => { if (id !== 'burnt') story?.pause(); });
  return el;
}
