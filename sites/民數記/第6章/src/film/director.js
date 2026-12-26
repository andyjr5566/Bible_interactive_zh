import { between, clamp, ease, mix, solve, step } from './camera.js';
import { last } from './timeline.js';

const SAME = new Set(['time', 'sweep', 'lights']);

/** 決定現在畫哪一張、鏡頭在哪裡。故事照時間軸走；「同一句話」則由讀者點一張換一張。 */
export function createDirector(stage, pictures, layout, calm) {
  const box = (shot, k) => {
    const see = layout.tall && shot.tall || layout.wide && shot.wide || shot.see;
    const place = solve(see, pictures.load(shot.pic).aspect, layout.frame, layout.safe(shot.words), { zoom: mix(1, shot.push ?? 1.035, clamp(k, 0, 1)), words: shot.words && !layout.tall, free: shot.free || layout.tall });
    const aside = layout.tall ? 0 : layout.wide && shot.asideWide || shot.aside; if (aside) place.x -= aside * layout.width; // 往左讓，右邊暗下去放字
    return place;
  };
  const view = (shot, k) => { const { name, lamps } = pictures.load(shot.pic); return { name, lamps, box: box(shot, k) }; };

  function draw(shot, before, now, seconds, dark) {
    const k = before && shot.over ? (now - shot.at) / shot.over : 1;
    const length = s => (now - s.at) / Math.max(4, s.until - s.at);
    const frame = { width: layout.width, height: layout.height, fade: layout.fade, seconds, dark, calm: calm.matches, sway: calm.matches ? [0, 0] : [.007 * Math.sin(seconds * .23), .003 * Math.sin(seconds * .17 + 1)] };
    if (k >= 1) stage.draw({ ...frame, a: view(shot, length(shot)) });
    else if (shot.via === 'glide') { const { name, lamps } = pictures.load(shot.pic); stage.draw({ ...frame, a: { name, lamps, box: between(box(before, length(before)), box(shot, length(shot)), ease(k)) } }); }
    else {
      const a = view(before, length(before)), b = view(shot, length(shot));
      if (SAME.has(shot.via)) a.box = b.box = between(a.box, b.box, ease(k)); // 同一個構圖換時間：兩張要對齊，鏡頭一起走
      stage.draw({ ...frame, a, b, t: k, via: shot.via });
    }
  }

  let hand = null, held = null;
  return {
    /** 故事演到第 t 秒的畫面 */
    film(film, t) {
      const i = last(film.shots, t), k = last(film.sets, t);
      if (i < 0) return;
      const set = film.sets[k], was = film.sets[k - 1]?.set;
      const dark = !set ? 1 : set.set ? was ? 0 : 1 - step(t, set.at, set.at + .7) : was ? step(t, set.at, set.at + .8) : 1;
      draw(film.shots[i], film.shots[i - 1], t, t, dark);
      hand = null;
    },
    /** 這個時間點要用的畫都到了沒有；順便先抓後面的 */
    ready(film, t, ahead = 26) {
      const i = Math.max(0, last(film.shots, t));
      for (let k = i + 1; k < film.shots.length && film.shots[k].at < t + ahead; k++) pictures.load(film.shots[k].pic);
      return pictures.load(film.shots[i].pic).ready && (!i || t > film.shots[i].at + film.shots[i].over || pictures.load(film.shots[i - 1].pic).ready);
    },
    /** 換成讀者點的那張 */
    show(shot, now) {
      held = hand; hand = { push: 1.05, over: 1.6, via: 'fade', ...shot, at: now, until: now + 14 };
    },
    /** 還在動就回傳 true */
    hand(now) {
      if (!hand || !pictures.load(hand.pic).ready) return true;
      if (!hand.shown) { hand.shown = true; hand.at = now; hand.until = now + 14; }
      draw(hand, held, now, now, 1);
      return true;
    },
  };
}
