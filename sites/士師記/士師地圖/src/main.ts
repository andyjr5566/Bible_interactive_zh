import './styles/app.css';
import { createBackMenu } from '../../../../shared/backMenu';
import { places, stories, storyById } from './data';
import { TRIBES, type TribeId } from './data/types';
import { beatShot, homeShot, spot, tribeSpot } from './map/direct';
import { MapScene } from './map/MapScene';
import { h, icon, ICONS } from './ui/dom';
import { Marks, type Mark } from './ui/Marks';
import { Panel } from './ui/Panel';
import { aboutSheet, cycleSheet } from './ui/Sheets';
import { fromHash, onChange, open, prefs, setPlaying, setPref, setSheet, state, step, visited } from './ui/store';
import { Strip } from './ui/Strip';
import { closeVerse } from './ui/verse';

const app = document.getElementById('jud-app')!;
const canvas = h('canvas', { class: 'jud-canvas', 'aria-hidden': 'true' });
const panel = new Panel(), strip = new Strip();
let map: MapScene | null = null;
const marks = new Marks(() => map);
let sheet: HTMLElement | null = null;

// ── 上方工具列 ──
const toggle = (key: 'big' | 'motion', on: string, off: string) => {
  const button = h('button', { class: 'jud-tool', type: 'button', on: { click: () => setPref(key, !prefs[key]) } });
  const update = () => { button.textContent = prefs[key] ? on : off; button.setAttribute('aria-pressed', String(prefs[key])); };
  update();
  onChange((change) => { if (change === 'prefs') update(); });
  return button;
};
const home = h('button', { class: 'jud-brand', type: 'button', title: '回到整張地圖', on: { click: () => open(null) } }, '各人任意而行');
const settings = h('details', { class: 'jud-menu' }, h('summary', { class: 'jud-tool' }, '設定'), h('div', null, toggle('big', '大字：開', '大字：關'), toggle('motion', '動態：開', '動態：關')));
const top = h('header', { class: 'jud-top' }, createBackMenu(), home,
  h('nav', { 'aria-label': '工具' },
    h('button', { class: 'jud-tool', type: 'button', on: { click: () => setSheet('cycle') } }, '循環對照'),
    h('button', { class: 'jud-tool', type: 'button', on: { click: () => setSheet('about') } }, '怎麼看'),
    settings));
const zoom = h('div', { class: 'jud-zoom', role: 'group', 'aria-label': '縮放地圖' },
  h('button', { class: 'jud-round', type: 'button', 'aria-label': '放大', title: '放大', on: { click: () => map?.zoomAt(0.7, innerWidth / 2, innerHeight / 2) } }, icon(ICONS.plus)),
  h('button', { class: 'jud-round', type: 'button', 'aria-label': '縮小', title: '縮小', on: { click: () => map?.zoomAt(1.42, innerWidth / 2, innerHeight / 2) } }, icon(ICONS.minus)));
app.append(canvas, marks.layer, panel.root, zoom, strip.root, top);
document.addEventListener('click', (event) => { if (settings.open && !event.composedPath().includes(settings)) settings.open = false; }, true);

// ── 地圖跟著目前讀到的地方走 ──
const narrow = matchMedia('(max-width: 820px), (max-height: 540px) and (max-width: 960px)');
function layout(): void {
  if (!map) return;
  const box = panel.root.getBoundingClientRect(), foot = strip.root.offsetHeight;
  const side = narrow.matches && innerWidth > innerHeight;
  const insets = narrow.matches && !side
    ? { left: 14, right: 14, top: 64, bottom: innerHeight - box.top + 6 }
    : { left: box.right + 12, right: side ? 16 : 70, top: 76, bottom: foot + 20 };
  panel.root.style.setProperty('--jud-panel-h', `${innerHeight - box.top}px`);
  map.resize(innerWidth, innerHeight, insets);
  marks.open = [insets.left, insets.top - 12, innerWidth - 12, innerHeight - insets.bottom];
  marks.blocked = [[0, 0, innerWidth, 58], [0, innerHeight - foot, innerWidth, innerHeight],
    narrow.matches && !side ? [0, box.top + 10, innerWidth, innerHeight] : [box.left, box.top, box.right - 30, box.bottom]];
}

function draw(quick = false): void {
  if (!map) return;
  const story = state.story ? storyById.get(state.story) : undefined;
  const beat = story?.beats[state.beat];
  const shot = story && beat ? beatShot(map, story, beat) : homeShot(map, visited);
  map.setTribes(shot.tribes);
  map.setLamps(shot.lamps);
  map.setPaths(shot.paths);
  map.setMoon(shot.moon);
  map.flyTo(shot.view, quick);

  const list: Mark[] = [];
  if (!story) {
    const rank = { judge: 0, war: 1, people: 2, minor: 3 };
    for (const s of stories) list.push({ id: 'lamp-' + s.id, kind: 'lamp', at: spot(s.lamp), label: s.title, title: `${s.title}（士師記 ${s.span}）`, rank: 2 + rank[s.kind], bright: visited.has(s.id), onClick: () => open(s.id) });
  } else {
    const gloss = (id: string) => beat!.gloss?.[id] ?? story.gloss?.[id];
    for (const p of shot.places) list.push({ id: 'place-' + p.id, kind: shot.cold.includes(p) ? 'cold' : p.mode === 'area' ? 'area' : 'place', at: spot(p.id), label: p.name, gloss: gloss(p.id), rank: p.id === beat!.at.at(-1) ? 0 : 1, edge: p.mode === 'off' });
    for (const p of shot.cold) if (!shot.places.includes(p)) list.push({ id: 'place-' + p.id, kind: 'cold', at: spot(p.id), title: p.name, rank: 6 });
    const named = (ids: TribeId[] | undefined, sub?: string) => { for (const id of ids ?? []) list.push({ id: 'tribe-' + id, kind: 'tribe', at: tribeSpot(id), label: [...(story.came ?? []), ...(story.absent ?? [])].find((t) => t.tribe === id)?.as ?? TRIBES[id], sub, rank: sub ? 3 : 4 }); };
    named(beat!.absent, '沒有來');
    named(beat!.target, '被攻打');
    named(beat!.tribes ? Object.keys(TRIBES) as TribeId[] : beat!.whole ? undefined : beat!.came);
    if (beat!.finale) for (const s of stories) if (s.trace) list.push({ id: 'trace-' + s.id, kind: 'place', at: spot(s.trace.place), label: places[s.trace.place]!.name, gloss: s.trace.label, title: `回去看${s.title}`, rank: 1, onClick: () => open(s.id, s.beats.findIndex((b) => b.trace)) });
  }
  marks.set(list);
}

// ── 自動播放 ──
let timer = 0;
function schedule(): void {
  clearTimeout(timer);
  if (!state.playing || !state.story) return;
  const beat = storyById.get(state.story)!.beats[state.beat]!;
  const who = state.beat === 0 ? storyById.get(state.story)!.who ?? [] : [];
  const length = beat.say.length + (beat.quote?.text.length ?? 0) + (beat.echo?.text.length ?? 0) + who.reduce((n, w) => n + w.name.length + w.text.length, 0);
  timer = window.setTimeout(() => { if (!step(1)) setPlaying(false); }, 3200 + length * 170);
}

onChange((change) => {
  if (change === 'sheet' || change === 'story' || change === 'beat') {
    sheet?.remove();
    sheet = state.sheet === 'cycle' ? cycleSheet() : state.sheet === 'about' ? aboutSheet() : null;
    if (sheet) { app.append(sheet); sheet.focus({ preventScroll: true }); }
  }
  if (change === 'story' || change === 'beat' || change === 'play') {
    closeVerse();
    panel.render(change === 'story' ? 'story' : 'beat');
    strip.update();
    if (change !== 'play') { layout(); draw(); }
    schedule();
  }
  if (change === 'prefs') applyPrefs();
});
function applyPrefs(): void {
  document.documentElement.classList.toggle('jud-big', prefs.big);
  document.documentElement.classList.toggle('jud-still', !prefs.motion);
  if (map) map.motion = prefs.motion;
  layout();
  marks.measure();
  draw();
}
panel.root.addEventListener('jud-resize', () => { layout(); if (narrow.matches) draw(); });

// ── 拖曳、縮放、鍵盤 ──
const fingers = new Map<number, { x: number; y: number }>();
canvas.addEventListener('pointerdown', (event) => { canvas.setPointerCapture(event.pointerId); fingers.set(event.pointerId, { x: event.clientX, y: event.clientY }); map?.stopFlight(); setPlaying(false); });
canvas.addEventListener('pointermove', (event) => {
  const old = fingers.get(event.pointerId);
  if (!old || !map) return;
  const other = [...fingers].find(([id]) => id !== event.pointerId)?.[1];
  const now = { x: event.clientX, y: event.clientY };
  if (other) {
    const before = Math.hypot(old.x - other.x, old.y - other.y), after = Math.hypot(now.x - other.x, now.y - other.y);
    if (after > 10) map.zoomAt(before / after, (now.x + other.x) / 2, (now.y + other.y) / 2);
    map.panBy((now.x - old.x) / 2, (now.y - old.y) / 2);
  } else map.panBy(now.x - old.x, now.y - old.y);
  fingers.set(event.pointerId, now);
});
for (const name of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(name, (event) => fingers.delete(event.pointerId));
canvas.addEventListener('wheel', (event) => { event.preventDefault(); map?.stopFlight(); map?.zoomAt(Math.exp(Math.max(-60, Math.min(60, event.deltaY)) * 0.0045), event.clientX, event.clientY); }, { passive: false });
addEventListener('keydown', (event) => {
  if (event.key === 'Escape') { if (!closeVerse() && state.sheet) setSheet(null); return; }
  if (state.sheet || event.altKey || event.ctrlKey || event.metaKey || (event.target as HTMLElement).closest?.('input, .jud-verse')) return;
  if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); setPlaying(false); step(event.key === 'ArrowRight' ? 1 : -1); }
});
addEventListener('popstate', fromHash);
addEventListener('hashchange', fromHash);
let resizing = 0;
addEventListener('resize', () => { cancelAnimationFrame(resizing); resizing = requestAnimationFrame(() => { layout(); draw(true); }); });

fromHash();
if (state.sheet) panel.render('story');
MapScene.create(canvas).then((scene) => {
  map = scene;
  map.motion = prefs.motion;
  map.onFrame = () => marks.place();
  applyPrefs();
  draw(true);
  map.start();
  app.classList.add('is-ready');
  void document.fonts?.ready.then(() => { layout(); marks.measure(); draw(true); });
  if (import.meta.env.DEV || location.search.includes('check')) Object.assign(window, { judges: { map, state, open, step, places } });
}).catch(() => app.classList.add('is-flat'));
