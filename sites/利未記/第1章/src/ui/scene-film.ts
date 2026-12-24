import { buildNotes } from '../film/notes-ui.js';
import '../film/notes.css';
import '../film/play.css';
import { filmMeta, filmNotes, loadAct } from '../acts';
import { introGuide } from './scene-intro';
import { neighbors, type SceneId } from '../data/story';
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
    <div class="lb-open" id="lb-open"><h1></h1><button type="button" id="lb-start" disabled>載入中…</button><div id="lb-orbox" hidden><span>也可以直接看</span><div id="lb-or"></div></div></div>
    <div class="lb-done" id="lb-done"><div id="lb-more"></div><button type="button" id="lb-next-act" hidden></button><button type="button" id="lb-tonotes">看整理</button><button type="button" id="lb-again">再看一次</button></div>
    <nav id="lb-films" aria-label="選故事"></nav>
  </div>
  <div class="lb-bar"><div id="lb-bar" role="group" aria-label="選段落"></div><div class="lb-keys"><button type="button" id="lb-prev">上一段</button><button type="button" id="lb-play">播放</button><button type="button" id="lb-next">下一段</button><span id="lb-name"></span><button type="button" id="lb-top">從頭</button><button type="button" id="lb-speed" aria-label="播放速度">1 倍</button><button type="button" id="lb-mute" aria-pressed="true">聲音</button></div></div>
</div>
<button type="button" id="lb-peek">往下看整理<svg viewBox="0 0 20 12" aria-hidden="true"><path d="M2 2l8 8 8-8"/></svg></button>`;

const player = h('div', { class: 'lb', html: STAGE });
const pages = new Map<string, { slot: HTMLElement; notes: HTMLElement }>();
let story: ReturnType<typeof import('../film/player.js').mountPlayer> | undefined;
let turn = 0, shown = '', watchingHeader = false;
const bar = () => document.querySelector<HTMLElement>('.topbar');
const glide = (to: HTMLElement) => scrollTo({
  top: to.getBoundingClientRect().top + scrollY - (bar()?.offsetHeight ?? 0),
  behavior: (motionOff() ? 'instant' : 'smooth') as ScrollBehavior,
});
const toNotes = () => { const page = pages.get(shown); if (page) glide(page.notes); };
player.querySelector<HTMLButtonElement>('#lb-peek')!.onclick = toNotes;

/** 網址寫成 #/burnt/3，就打開那一幕的第 3 個問題（〈各家怎麼讀〉的連結用） */
function openAsk(notes: HTMLElement) {
  const want = notes.querySelector<HTMLDetailsElement>(`[data-ask="${Number(location.hash.split('/')[2]) || 0}"]`);
  if (!want) return;
  notes.querySelectorAll<HTMLDetailsElement>('[data-ask]').forEach((d) => { d.open = d === want; });
  scrollTo({ top: want.getBoundingClientRect().top + scrollY - (bar()?.offsetHeight ?? 0) - 20, behavior: 'instant' as ScrollBehavior });
}

// 換幕的事件在頁面已經接上之後才發出。播放器跟著移過去。
on('scene', async (id: string) => {
  const mine = ++turn;
  shown = id;
  story?.close();
  const page = pages.get(id), meta = filmMeta(id);
  if (!page || !meta) return;
  page.slot.append(player);
  openAsk(page.notes);
  player.className = 'lb';
  // 變數裡的相對網址會照樣式檔的位置去找，打包後就錯了，要寫完整網址
  player.style.setProperty('--lb-poster', `url(${new URL(`film/${meta.id}/notes/poster.webp`, document.baseURI).href})`);
  player.querySelector('.lb-open h1')!.textContent = meta.title;
  for (const part of ['bar', 'name', 'verse', 'say', 'tags', 'spots', 'picks']) player.querySelector(`#lb-${part}`)!.replaceChildren();
  player.querySelector<HTMLElement>('#lb-veil')!.style.opacity = '0';
  const start = player.querySelector<HTMLButtonElement>('#lb-start')!;
  start.disabled = true; start.textContent = '載入中…';
  player.querySelector<HTMLElement>('#lb-orbox')!.hidden = true;
  try {
    const [act, mod] = await Promise.all([loadAct(id), import('../film/player.js')]);
    if (mine !== turn) return;
    story ??= mod.mountPlayer(player, { toNotes, nextAct: (id: SceneId) => neighbors(id).next });
    await story.open(act, page.slot);
  } catch (e) { if (mine === turn) { console.error(e); start.textContent = '故事載入失敗，請重新整理'; } }
});

/** 每幕滿版故事，下面接整理。 */
export function buildFilm(id: SceneId): HTMLElement {
  const slot = h('div');
  const notes = h('div', { class: 'lb-notes' });
  // 開場先放五種祭和路線圖，再接整理
  const guide = id === 'intro' ? h('div', { class: 'wrap' }, ...introGuide()) : null;
  pages.set(id, { slot, notes: guide ?? notes });
  const el = h('article', { class: 'scene scene-film' }, slot, guide, notes, h('div', { class: 'wrap' }, sceneNav(id)));

  // 播放器佔滿標題列以下的畫面，標題列多高就讓出多高
  const header = bar();
  const fit = () => { if (header?.offsetHeight) player.style.setProperty('--lb-top', `${header.offsetHeight}px`); };
  if (header && !watchingHeader) { new ResizeObserver(fit).observe(header); watchingHeader = true; }
  fit();
  buildNotes(notes, filmNotes(id), id, { top: () => glide(slot), play: (n: number) => { glide(slot); story?.play(n); } });
  return el;
}
