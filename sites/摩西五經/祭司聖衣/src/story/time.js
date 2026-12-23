// 每一項有多長、經文和短句什麼時候出現。STAGE 裡的時間寫成 0～1，在這裡換成秒。
import { ACTS, BEATS } from '../data/story.js';
import { STAGE } from './beats.js';
import { SAY } from '../data/narration.js';
import VOICE from '../data/voice.json' with { type: 'json' };
import { subtitles } from './say.js';

const read = (text, least) => Math.max(least, 1.6 + [...text].length * .15);
const START = .7, GAP = .5, TAIL = .9;
export const VOICE_AT = .8;
const AFTER = 1.3, INVITE = .5;   // 旁白從這一段的第幾秒開始、唸完再停多久；邀請人動手的，唸完就停下來等

// 有旁白的，長度照旁白走；經文照著唸的，唸到才浮現
function spoken(id, src) {
  const got = VOICE.items[id]; if (!SAY[id] || !got) return null;
  const say = subtitles(SAY[id], got.t).map((x) => ({ ...x, a: x.a + VOICE_AT, b: x.b + VOICE_AT })), invite = say.find((x) => x.invite), clip = STAGE[id]?.clip && !STAGE[id].play ? STAGE[id].clipLen.reduce((n, x) => n + x, 0) + .4 : 0, D = Math.max(VOICE_AT + got.dur + (invite ? INVITE : AFTER), clip, STAGE[id]?.least ?? 0), read = say.find((x) => x.quote);
  return { D, say, invite: invite ? [invite.a, D] : null, talk: [VOICE_AT, VOICE_AT + got.dur], lines: got.t.map(([a, b]) => [a + VOICE_AT, b + VOICE_AT]), windows: { verse: src.v ? [read ? read.a - .15 : START, D] : null, line: null } };
}

function texts(b) {
  const verse = b.v ? read(b.v[1], 3.2) + (b.solemn ? 1.2 : 0) : 0, line = b.line ? read(b.line, 2.8) : 0;
  if (b.lineFirst) { const l = [b.lineFirst, b.lineFirst + line]; return { line: l, verse: verse ? [l[1] + GAP, l[1] + GAP + verse] : null }; }
  const v = verse ? [START, START + verse] : null, from = v ? v[1] + GAP : START;
  return { verse: v, line: line ? [from, from + line] : null };
}

function beat(b) {
  const said = spoken(b.n, b);
  if (said) return { id: String(b.n), kind: 'beat', act: b.act, n: b.n, src: b, ...said };
  const stage = STAGE[b.n], w = texts(b), last = !w.line || w.verse && w.verse[0] > w.line[0] ? 'verse' : 'line';
  const clip = stage.clip ? stage.clipLen.reduce((a, x) => a + x, 0) + .4 : 0;
  const D = Math.max((w[last]?.[1] ?? 0) + TAIL, stage.min ?? 6, clip);
  if (w[last]) w[last][1] = D;   // 最後出現的那一段留到這一拍結束
  return { id: String(b.n), kind: 'beat', act: b.act, n: b.n, D, src: b, windows: w };
}
const act = (a) => ({ id: `act${a.n}`, kind: 'act', act: a.n, D: 2.5 + [...a.why, ...a.words.flat().join('')].length * .115, src: a, windows: { verse: null, line: null }, ...spoken(`act${a.n}`, a) });

export const ITEMS = ACTS.flatMap((a) => [act(a), ...BEATS.filter((b) => b.act === a.n).map(beat)]);
for (const item of ITEMS) {
  // 時間可以寫成這一段的幾成（0～1），也可以寫 '@2+1.5'：第 2 句（從 0 數）開始後 1.5 秒
  const when = (f) => { if (typeof f === 'number') return f * item.D; const [, i, d] = f.match(/^@(\d+)([+-][\d.]+)?$/); return Math.max(0, Math.min(item.D, item.lines[i][0] + +(d ?? 0))); };
  const s = STAGE[item.id], sec = (list) => list.map(([f, ...rest]) => [when(f), ...rest]);
  s.shot = sec(s.shot ?? []);
  if (Array.isArray(s.mood)) s.mood = sec(s.mood);
  item.cues = (s.cues?.(item.D, (i) => item.lines[i][0]) ?? []).sort((a, b) => a[0] - b[0]);
  item.loop = s.loop ?? null;
  item.music = s.music ?? 1;   // 進到幔子裡面的那幾段沒有配樂，要聽得出沒有鈴聲
  if (s.clipFrom) s.clipFrom = when(s.clipFrom);
  if (s.hands) item.hands = s.hands.map(when);   // 自動播放時，動手的部分從哪裡做到哪裡
}
export const windows = (item) => item.windows;
export const TOTAL = ITEMS.reduce((a, x) => a + x.D, 0);
