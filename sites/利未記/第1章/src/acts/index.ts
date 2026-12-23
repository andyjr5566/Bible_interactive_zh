
// 每一幕的輕資料先讀；進入時才載入場景和播放器。
const metas = import.meta.glob('./*/meta.js', { eager: true, import: 'default' });
const notes = import.meta.glob('./*/notes.js', { eager: true, import: 'default' });
const acts = import.meta.glob('./*/act.js', { import: 'default' });

export interface FilmMeta { id: string; title: string; range: string }
export const filmMeta = (id: string) => metas[`./${id}/meta.js`] as FilmMeta | undefined;
export const filmNotes = (id: string) => notes[`./${id}/notes.js`];
export const loadAct = (id: string) => acts[`./${id}/act.js`]();
