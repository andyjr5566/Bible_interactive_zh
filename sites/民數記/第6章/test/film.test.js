import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { people } from '../src/content/people.js';
import { places } from '../src/content/word.js';
import { gifts } from '../src/content/pictures.js';
import { story } from '../src/content/story.js';
import { solve } from '../src/film/camera.js';
import { chunks, createFilm, last } from '../src/film/timeline.js';
import { facing } from '../src/ui/sets.js';

const site = resolve(import.meta.dirname, '..'), voices = JSON.parse(readFileSync(resolve(site, 'src/content/voice.json'), 'utf8'));
const films = [['故事', createFilm(story, voices)], ...people.map(p => [p.name, createFilm([p], voices)])];
const has = path => existsSync(resolve(site, 'public', path));

// 每張畫裡主要那個人的頭（含頭髮）在哪裡 [左, 上, 右, 下]
const HEAD = {
  amaziah: [.125, .12, .2, .26],
  arrest: [.3, .23, .41, .42], corinth: [.12, .165, .22, .36], damascus: [.1, .3, .25, .5], 'four-court': [.3, .07, .41, .28], 'four-pay': [.09, .13, .19, .37], 'four-walk': [.55, .16, .63, .3], 'high-place': [.34, .35, .42, .49], 'vow-day': [.18, .06, .3, .25], 'vow-grow': [.09, .02, .26, .32],
  exile: [.13, .22, .24, .44], sandals: [.2, .13, .27, .28],
  fu1: [.27, .1, .37, .26], fu2: [.27, .1, .38, .26], fu3: [.27, .1, .38, .26], fu4: [.27, .1, .38, .26], hannah: [.19, .17, .31, .36],
  'john-prison': [.12, .04, .28, .22], 'john-river': [.24, .12, .35, .27], 'john-wild': [.15, .08, .34, .3],
  meal: [.18, .2, .29, .4], 'meal-after': [.16, .23, .25, .4], offer: [.16, .26, .26, .42], 'outside-camp': [.14, .17, .26, .38],
  'p-after': [.25, .04, .39, .33], 'p-farmer': [.21, .03, .38, .35], 'p-he': [.2, .03, .39, .36], 'p-high': [.2, 0, .39, .37], 'p-weaver': [.19, .02, .4, .42],
  'paul-harbour': [.25, .13, .33, .33], pots: [.14, .02, .34, .32], prophet: [.12, .12, .19, .26],
  'samson-gate': [.28, .12, .38, .28], philistines: [.21, .15, .44, .5], 'samson-mill': [.25, .04, .36, .23], 'samson-mother': [.21, .06, .31, .26], 'samson-pillars': [.24, .1, .33, .28], 'samson-sleep': [.2, .48, .35, .66], 'samson-secret': [.14, .07, .54, .33],
  'samuel-bring': [.17, .4, .29, .57], 'samuel-mizpah': [.12, .05, .26, .28], 'samuel-night': [.23, .07, .37, .29], 'youth-wide': [.23, .07, .33, .27], 'youth-wine': [.23, .07, .33, .27],
};
// 寬、高、上面工具列、下面播放列（實際量到的）
const SCREENS = [[1440, 900, 60, 60], [1280, 720, 60, 60], [844, 390, 46, 48], [754, 322, 46, 48], [390, 844, 96, 101], [402, 760, 96, 101], [390, 664, 96, 101]];

function view([width, height, over, under], shot) { // 和 layout.js、director.js 同一套算法
  const tall = width / height < .82, h = tall ? Math.min(height * .62, Math.max(height * .46, height - 330)) : height, frame = { x: 0, y: 0, w: width, h };
  const safe = tall ? { x: width * .03, y: over + 4, w: width * .94, h: h * .9 - over } : { x: width * .03, y: over + 4, w: width * (shot.words ? .56 : .93), h: height - over - under - 16 };
  const see = tall && shot.tall || width / height > 2 && shot.wide || shot.see;
  return { see, over, bottom: tall ? h : height - under, width, boxes: [1, shot.push ?? 1.035].map(zoom => solve(see, 16 / 9, frame, safe, { zoom, words: shot.words && !tall, free: shot.free || tall })) };
}

describe('時間軸', () => {
  it.each(films)('%s：順序正確、用到的畫和聲音都在', (_, film) => {
    for (const list of [film.shots, film.bigs, film.voices, film.sets, film.ambs]) for (let i = 1; i < list.length; i++) expect(list[i].at).toBeGreaterThanOrEqual(list[i - 1].at - .02);
    for (const shot of film.shots) { expect(has(`pictures/${shot.pic}.webp`), shot.pic).toBe(true); for (const see of [shot.see, shot.tall, shot.wide].filter(Boolean)) expect(see[0] < see[2] && see[1] < see[3] && see[0] >= 0 && see[2] <= 1).toBe(true); }
    for (const v of [...film.voices, ...film.stops]) expect(has(`voice/${v.id}.mp3`), v.id).toBe(true);
    for (const { mix } of film.ambs) for (const id of Object.keys(mix)) expect(has(`audio/${id}.mp3`), id).toBe(true);
    for (const { id } of film.hits) expect(has(`audio/${id}.mp3`), id).toBe(true);
  });
  it('錄音就是現在的文字', () => {
    for (const [, film] of films) { for (const v of film.voices) expect(voices[v.id]?.text, v.id).toBe(v.text); for (const s of film.stops) expect(voices[s.id]?.text, s.id).toBe(s.say); }
  });
  it('故事八分鐘上下，旁白之間不超過三秒半沒有聲音', () => {
    const [[, film]] = films; expect(film.end).toBeGreaterThan(330); expect(film.end).toBeLessThan(600);
    film.voices.forEach((v, i) => { const next = film.voices[i + 1]; if (next) expect(next.at - v.at - v.seconds, v.id).toBeLessThan(3.5); });
  });
  it('找時間點、切字幕', () => {
    expect(last([{ at: 0 }, { at: 2 }], 1.9)).toBe(0); expect(last([{ at: 1 }], .5)).toBe(-1);
    for (const [, film] of films) for (const v of film.voices) expect(chunks(v.text, 28).map(c => c.text).join('')).toBe(v.text);
  });
});

describe('取景', () => {
  it.each(SCREENS)('%i×%i：每個鏡頭裡的頭都完整看得到', (...screen) => {
    for (const [name, film] of films) for (const shot of film.shots) {
      const head = HEAD[shot.pic]; if (!head) continue;
      const { see, over, bottom, width, boxes } = view(screen, shot), x = (head[0] + head[2]) / 2, y = (head[1] + head[3]) / 2;
      if (x < see[0] || x > see[2] || y < see[1] || y > see[3]) continue; // 這個鏡頭本來就不是看他（手、桌上的水果）
      for (const { x: left, y: top, w, h } of boxes) {
        const face = [left + head[0] * w, top + (head[1] + (head[3] - head[1]) * .22) * h, left + head[2] * w, top + head[3] * h], where = `${name} ${shot.pic} ${shot.at.toFixed(1)} ${face.map(Math.round)}`;
        expect(face[0], where).toBeGreaterThan(-4); expect(face[2], where).toBeLessThan(width + 4); expect(face[1], where).toBeGreaterThan(over * .72); expect(face[3], where).toBeLessThan(bottom);
      }
    }
  });
  it('人物牆不論框是寬是窄，臉都在框裡', () => {
    for (const { name, face: [left, top, right, bottom] } of people) for (const frame of [.2, .29, .4, .6, .8, 1.05, 1.3, 1.6]) {
      const wide = frame > 2 / 3, shown = wide ? 2 / 3 / frame : frame * 1.5, start = facing([left, top, right, bottom], frame) * (1 - shown), a = wide ? top : left, b = wide ? bottom : right;
      if (b - a > shown) continue;
      expect(start, name + frame).toBeLessThanOrEqual(a + .001); expect(start + shown, name + frame).toBeGreaterThanOrEqual(b - .001);
    }
  });
  it('同一句話、五件禮物的畫都在', () => { for (const { pic } of [...places, ...gifts]) expect(has(`pictures/${pic}.webp`), pic).toBe(true); });
});
