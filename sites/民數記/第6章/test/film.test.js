import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { people } from '../src/content/people.js';
import { places } from '../src/content/word.js';
import { gifts, raised, standing, upright } from '../src/content/pictures.js';
import { story } from '../src/content/story.js';
import { portrait, solve } from '../src/film/camera.js';
import { chunks, createFilm, last } from '../src/film/timeline.js';
import { facing } from '../src/ui/sets.js';

const site = resolve(import.meta.dirname, '..'), voices = JSON.parse(readFileSync(resolve(site, 'src/content/voice.json'), 'utf8'));
const films = [['故事', createFilm(story, voices)], ...people.map(p => [p.name, createFilm([p], voices)])];
for (const [, film] of films) film.shots.forEach((shot, i) => { // 這個鏡頭裡的大字在直拿手機上是不是都只有一行
  const until = film.shots[i + 1]?.at ?? film.end, shown = film.bigs.filter((big, k) => big.at < until && (film.bigs[k + 1]?.at ?? film.end) > shot.at + .3);
  shot.brief = shown.every(big => (big.title?.replace(/：.*/, '') || big.verse || big.line || '').replaceAll('|', '').length <= 14 && !big.title?.includes('：'));
});
const has = path => existsSync(resolve(site, 'public', path));

// 每張畫裡主要那個人的頭（含頭髮）在哪裡 [左, 上, 右, 下]；兩個人一樣重要就寫兩組
const HEAD = {
  amaziah: [.125, .12, .2, .26],
  arrest: [.3, .23, .41, .42], corinth: [.12, .165, .22, .36], damascus: [.1, .3, .25, .5], 'four-court': [.3, .07, .41, .28], 'four-pay': [.09, .13, .19, .37], 'four-walk': [.55, .16, .63, .3], 'high-place': [.34, .35, .42, .49], 'vow-day': [.18, .06, .3, .25], 'vow-grow': [.09, .02, .26, .32],
  exile: [.13, .22, .24, .44], sandals: [.2, .13, .27, .28], zechariah: [.16, .11, .25, .27],
  fu1: [.27, .1, .37, .26], fu2: [.27, .1, .38, .26], fu3: [.27, .1, .38, .26], fu4: [.27, .1, .38, .26], hannah: [.19, .17, .31, .36],
  'john-prison': [.12, .04, .28, .22], 'john-river': [.24, .12, .35, .27], 'john-wild': [.15, .08, .34, .3],
  meal: [.18, .2, .29, .4], 'meal-after': [.16, .23, .25, .4], offer: [.16, .26, .26, .42], 'outside-camp': [.14, .17, .26, .38],
  'p-after': [.25, .04, .39, .33], 'p-farmer': [.21, .03, .38, .35], 'p-he': [.2, .03, .39, .36], 'p-high': [.2, 0, .39, .37], 'p-weaver': [.19, .02, .4, .42],
  'paul-harbour': [.25, .13, .33, .33], pots: [.14, .02, .34, .32], 'pots-tall': [.16, .05, .53, .25], 'plate-tall': [.12, .08, .88, .5], prophet: [.12, .12, .19, .26],
  'samson-gate': [.28, .12, .38, .28], philistines: [[.2, .16, .28, .34], [.37, .4, .45, .51]], 'samson-mill': [.25, .04, .36, .23], 'samson-mother': [.21, .06, .31, .26], 'samson-pillars': [.24, .1, .33, .28], 'samson-sleep': [.2, .48, .35, .66], 'samson-secret': [[.14, .08, .24, .3], [.4, .07, .48, .33]],
  'samuel-bring': [.17, .4, .29, .57], 'samuel-mizpah': [.12, .05, .26, .28], 'samuel-night': [.23, .07, .37, .29], 'youth-wide': [.23, .07, .33, .27], 'youth-wine': [.23, .07, .33, .27],
};
const heads = pic => !HEAD[pic] ? [] : HEAD[pic][0].length ? HEAD[pic] : [HEAD[pic]];
// 寬、高、上面工具列、下面播放列（實際量到的）
const SCREENS = [[1440, 900, 60, 60], [1280, 720, 60, 60], [844, 390, 46, 48], [754, 322, 46, 48], [390, 844, 96, 101], [402, 760, 96, 101], [390, 664, 96, 101]];

function view([width, height, over, under], shot) { // 和 layout.js、director.js 同一套算法
  const tall = width / height < .82, frame = { x: 0, y: 0, w: width, h: height };
  const safe = tall ? { x: width * .03, y: over, w: width * .94, h: height - over - under - (shot.words ? 215 : 85) } : { x: width * .03, y: over + 4, w: width * (shot.words ? .56 : .93), h: height - over - under - 16 };
  // 看鏡頭的開頭，和推近、橫移停下來以後
  return [0, 1].map(k => {
    const see = tall ? standing[shot.pic]?.[1] || portrait(shot, upright[shot.pic], k, raised[shot.pic]) : width / height > 2 && shot.wide || shot.see;
    return { see, over, width, bottom: height - under - (tall ? shot.words ? shot.brief ? 146 : 182 : 70 : 0), box: solve(see, tall && standing[shot.pic] ? 9 / 16 : 16 / 9, frame, safe, { zoom: k ? shot.push ?? 1.035 : 1, words: shot.words && !tall, free: shot.free || tall, low: tall ? under + 60 : 0 }) };
  });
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
    const cut = [];
    for (const [name, film] of films) for (const shot of film.shots) for (const head of heads(screen[0] / screen[1] < .82 && standing[shot.pic]?.[0] || shot.pic)) {
      const x = (head[0] + head[2]) / 2, y = (head[1] + head[3]) / 2, views = view(screen, shot);
      const wrong = ({ see, over, bottom, width, box: { x: left, y: top, w, h } }) => {
        if (x < see[0] || x > see[2] || y < see[1] || y > see[3]) return null; // 這時候本來就不是看他（手、桌上的水果、旁邊的人）
        const face = [left + head[0] * w, top + (head[1] + (head[3] - head[1]) * .22) * h, left + head[2] * w, top + head[3] * h];
        return face[0] > -4 && face[2] < width + 4 && face[1] > over * .72 && face[3] < bottom ? '' : `${name} ${shot.pic} ${shot.at.toFixed(1)} ${face.map(Math.round)} 下緣 ${Math.round(bottom)}`;
      };
      cut.push(...views.map(wrong).filter(Boolean));
    }
    expect(cut).toEqual([]);
  });
  it('人物牆不論框是寬是窄，臉都在框裡', () => {
    for (const { name, face: [left, top, right, bottom] } of people) for (const frame of [.2, .29, .4, .6, .8, 1.05, 1.3, 1.6]) {
      const wide = frame > 2 / 3, shown = wide ? 2 / 3 / frame : frame * 1.5, start = facing([left, top, right, bottom], frame) * (1 - shown), a = wide ? top : left, b = wide ? bottom : right;
      if (b - a > shown) continue;
      expect(start, name + frame).toBeLessThanOrEqual(a + .001); expect(start + shown, name + frame).toBeGreaterThanOrEqual(b - .001);
    }
  });
  it('直拿手機：每張畫都定好要對準哪裡', () => {
    for (const shot of [...films.flatMap(([, film]) => film.shots), ...places]) expect(standing[shot.pic] || upright[shot.pic] !== undefined, shot.pic).toBeTruthy();
    for (const [pic] of Object.values(standing)) expect(has(`pictures/${pic}.webp`) && has(`pictures/${pic}.far.webp`), pic).toBe(true);
  });
  it('同一句話、五件禮物的畫都在', () => { for (const { pic } of [...places, ...gifts]) expect(has(`pictures/${pic}.webp`), pic).toBe(true); });
});
