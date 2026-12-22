import { chapterStart, stories, storyById } from '../data';

const PREFIX = 'judges-map:';
const read = (key: string): string | null => { try { return localStorage.getItem(PREFIX + key); } catch { return null; } };
const write = (key: string, value: string): void => { try { localStorage.setItem(PREFIX + key, value); } catch { /* 無痕模式存不了就算了 */ } };

export type Sheet = 'cycle' | 'about' | null;
export interface State { story: string | null; beat: number; sheet: Sheet; playing: boolean }

export const state: State = { story: null, beat: 0, sheet: null, playing: false };
export const visited = new Set((read('visited') ?? '').split(',').filter((id) => storyById.has(id)));
export const prefs = { big: read('big') === '1', motion: read('motion') !== '0' };

const listeners = new Set<(change: 'story' | 'beat' | 'sheet' | 'play' | 'prefs') => void>();
export const onChange = (listener: Parameters<typeof listeners.add>[0]): void => { listeners.add(listener); };
const emit = (change: 'story' | 'beat' | 'sheet' | 'play' | 'prefs'): void => { for (const listener of listeners) listener(change); };

function hash(): string {
  if (state.sheet) return '#' + state.sheet;
  if (!state.story) return '';
  return '#' + state.story + (state.beat ? '/' + (state.beat + 1) : '');
}
function save(push: boolean): void {
  const url = location.pathname + location.search + hash();
  if (push) history.pushState(null, '', url); else history.replaceState(null, '', url);
}

export function open(id: string | null, beat = 0, push = true): void {
  const story = id ? storyById.get(id) : undefined;
  const changed = state.story !== (story?.id ?? null);
  state.story = story?.id ?? null;
  state.beat = story ? Math.min(Math.max(0, beat), story.beats.length - 1) : 0;
  state.sheet = null;
  if (!story) state.playing = false;
  save(push && changed);
  remember();
  emit(changed ? 'story' : 'beat');
}

function remember(): void {
  const story = state.story && storyById.get(state.story);
  if (!story || state.beat < story.beats.length - 1 || visited.has(story.id)) return;
  visited.add(story.id);
  write('visited', [...visited].join(','));
}

/** 往前或往後一步；到頭就接到相鄰的故事。 */
export function step(by: 1 | -1): boolean {
  const story = state.story ? storyById.get(state.story) : undefined;
  if (!story) { if (by === 1) open(stories[0]!.id); return true; }
  const beat = state.beat + by;
  if (beat >= 0 && beat < story.beats.length) { open(story.id, beat, false); return true; }
  const next = stories[stories.indexOf(story) + by];
  if (next) { open(next.id, by === 1 ? 0 : next.beats.length - 1); return true; }
  if (by === -1) { open(null); return true; }
  return false;
}

export function setSheet(sheet: Sheet): void { state.sheet = sheet; state.playing = false; save(sheet !== null); emit('sheet'); }
export function setPlaying(playing: boolean): void { if (state.playing === playing) return; state.playing = playing; emit('play'); }
export function setPref(key: 'big' | 'motion', value: boolean): void { prefs[key] = value; write(key, value ? '1' : '0'); emit('prefs'); }

/** 直達網址：#gideon、#gideon/3、#ch=7、#cycle、#about。 */
export function fromHash(): void {
  const text = decodeURIComponent(location.hash.slice(1));
  state.playing = false;
  if (text === 'cycle' || text === 'about') { state.sheet = text; emit('sheet'); return; }
  const start = chapterStart(Number(/^ch=(\d+)$/.exec(text)?.[1]));
  if (start) { open(start.story, start.beat, false); return; }
  const [id, beat] = text.split('/');
  open(storyById.has(id ?? '') ? id! : null, Number(beat ?? 1) - 1 || 0, false);
}
