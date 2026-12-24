import { V, cues, sp } from '../../../film/kit.js';
import { prop, person, look, low, hand, shot } from '../stage.js';
import { layout } from '../stage-cd.js';

const names = ['燔祭', '素祭', '贖罪祭', '贖愆祭', '平安祭'];
// 中間夾的是看不見的連字符，手機上靠右邊時才不會折成兩行
const texts = ['燒掉', '給祭司', '自己吃'].map((s) => [...s].join('\u2060'));
// 每塊草蓆上的東西：[名字, 第幾格（0 靠壇、2 靠人）, 左右, 前後, 放大, 轉向, 墊高]
const items = [
  [['chunk', 0, -.24, -.02, 1.15, .2], ['chunk', 0, .02, .05, .95, 2.1], ['leg', 0, .29, -.03, .74, 1.75], ['manual_hide', 1, 0, 0, 1.25, 1.62]],
  [['handful', 0, -.15, 0, 3.2, .3], ['tear', 0, .13, -.07, 4.2, 0], ['tear', 0, .22, .05, 3.6, 1.5], ['tear', 0, .09, .1, 3.2, 3],
    ['cake', 1, -.24, 0, 2.1, 0], ['cake', 1, -.23, .02, 2, 1.7, .04], ['cake', 1, -.25, -.01, 1.9, 3.3, .08], ['flourbowl', 1, .24, 0, .9, 0]],
  [['suet', 0, 0, 0, 1.75, .15], ['breast', 1, -.21, 0, 1.15, .25], ['morsel', 1, .14, -.1, 2.7, 0], ['morsel', 1, .3, .06, 2.5, 2], ['morsel', 1, .11, .14, 2.3, 4]],
  [['fattail', 0, -.22, 0, 1.4, .1], ['suet', 0, .23, 0, 1.35, 1.7], ['breast', 1, .2, 0, 1.15, -.25], ['morsel', 1, -.3, -.08, 2.7, 1], ['morsel', 1, -.13, .08, 2.5, 3], ['morsel', 1, -.31, .14, 2.3, 5]],
  [['suet', 0, 0, 0, 1.75, -.15], ['breast', 1, -.24, 0, 1.25, .2], ['thigh', 1, .2, 0, .95, 1.75], ['meatdish', 2, -.2, 0, .92, 0],
    ['cake', 2, .27, -.06, 1.9, 0], ['cake', 2, .26, -.05, 1.8, 1.4, .037], ['cake', 2, .28, -.06, 1.7, 2.9, .074], ['cake', 2, .2, .15, 1.6, 4]],
];
const row = [-.6, 0, .6], X = 4.6;
// 每塊草蓆的中心 [x, z]。鏡頭從東往西看壇，畫面左邊是 +z。兩塊中間空得下一塊以上，字才不會壓到隔壁
const spots = {
  wide: [2, 1, 0, -1, -2].map((k) => [X, k * 2.6]),
  // 手機直拿：上二、中二、下一
  tall: [[3.2, 1.15], [3.2, -1.15], [5.7, 1.15], [5.7, -1.15], [8.2, 0]],
};
spots.flat = spots.wide;
function closeup(i, form) {
  const [x, z] = spots[form][i];
  // 手機下面有選項蓋著，鏡頭往前移，草蓆才會落在上半部
  if (form === 'tall') return [[x + 2.8, 3.4, z - .36], [x + .76, 0, z - .36], 45];
  if (form === 'flat') return [[x + 1.9, 3.7, z - .35], [x + .22, 0, z - .35], 34];
  return [[x + 1.75, 2.85, z - .25], [x + .18, 0, z - .25], 40];
}
const OVER = {
  wide: [[11.6, 5.9, 0], [4.35, 0, 0], 38],
  flat: [[10.3, 4.6, 0], [4.9, 0, 0], 38],
  tall: [[13.25, 12.0, 0], [8.35, 0, 0], 44],
};
const HIGH = {
  wide: [[7.9, 9.0, 0], [4.45, 0, 0], 40],
  flat: [[8.6, 7.4, 0], [4.8, 0, 0], 40],
  tall: [[10.5, 14.2, 0], [6.9, 0, 0], 45],
};
/** 畫面沒那麼寬時往後退，五塊草蓆才放得下 */
function fit([p, l, f], form) {
  if (form !== 'wide') return [p, l, f];
  const e = document.getElementById('lb-stage'), k = Math.min(1.7, Math.max(1, 2.15 / (e ? e.clientWidth / e.clientHeight : 2.15)));
  return [p.map((v, i) => l[i] + (v - l[i]) * k), l, f];
}
const PEOPLE = {
  // 父子和媽媽站在平安祭草蓆的左前方，右邊留給三個標籤
  wide: { priest: [3.05, 1.3], priest2: [3.05, -1.3], dad: [4.6, -3.8], mom: [3.7, -3.7], boy: [5.35, -4.25] },
  tall: { priest: [1.9, .6], priest2: [1.9, -.6], dad: [8.4, 1.75], mom: [7.5, 1.8], boy: [8.75, .85] },
};
PEOPLE.flat = PEOPLE.wide;

const sized = new WeakSet();
/** 手機橫拿時字要小一點（字的樣式是播放器的，換段、換鏡時還原） */
function smallTags(W, small) {
  const all = () => document.getElementById('lb-tags')?.children ?? [];
  if (!sized.has(W)) { sized.add(W); W.onReset(() => { for (const e of all()) e.style.fontSize = ''; }); }
  if (small) for (const e of all()) e.style.fontSize = '23px';
}

export default {
  id: 'c', name: '東西怎麼分', light: 'morning', bed: { wind: .18, fire: .08 },
  build(D) {
    let looking = false;
    const q = cues(D, 1.0); q.say('n2', 1.2);
    q.stop({ id: 'share', kind: 'each', g: 'g2', text: '選一種祭，看看分給了誰。', spots: names.map((label, i) => ({
      label, line: `o${i + 1}`,
      // 鏡頭靠近看的時候，亮圈收起來（放到畫面外），下面的按鈕還在
      at: () => { const [x, z] = spots[layout()][i]; return looking ? V(x, 0, 999) : V(x + (layout() === 'flat' ? -.4 : 0), .05, z); },
      view: { get at() { return closeup(i, layout()); }, get tall() { return closeup(i, 'tall'); } },
    })) });
    q.wait(3.4, 'finish');
    const S = q.S, len = q.t, stop = S.share[0];
    const labels = texts.map((text) => ({ text, at: [0, -50, 0], t: [1e9, 2e9] }));
    const shots = [
      shot(0, stop + .05, OVER.wide, OVER.wide, OVER.tall),
      shot(stop + .05, stop + 2.4, OVER.wide, HIGH.wide, OVER.tall, HIGH.tall),
      shot(stop + 2.4, len, HIGH.wide, HIGH.wide, HIGH.tall),
    ];
    return {
      S, len, stops: q.stops, shade: [4.6, 0], labels, shots,
      act(t, c, W) {
        const form = layout(), P = PEOPLE[form], tall = form === 'tall';
        const { dad, boy, mom, priest, priest2 } = W; W.show(dad, boy, mom, priest, priest2); W.manualFire(.75, .5);
        const over = fit(OVER[form], form), high = fit(HIGH[form], form), far = [[over[0][0] + .9, over[0][1] + .8, over[0][2]], over[1], over[2]];
        Object.assign(shots[0], { from: far, to: over, tall: { from: [[OVER.tall[0][0] + .6, OVER.tall[0][1] + 1.0, 0], OVER.tall[1], OVER.tall[2]], to: OVER.tall } });
        Object.assign(shots[1], { from: over, to: high }); Object.assign(shots[2], { from: high, to: high });

        // 點到哪一塊，三個標籤就指到那一塊的東西旁邊
        const near = W.near('share'), now = near ? [near[1], near[0]] : null;
        looking = !!now;
        // 手機橫拿很寬，靠近看的時候只留點到的那一塊
        const only = form === 'flat' && now ? now[1] : null;
        spots[form].forEach(([x, z], i) => {
          if (only !== null && i !== only) return;
          prop(W, 'portionmat', V(x, 0, z), i, Math.PI / 2);
          items[i].forEach(([name, r, side, deep, size, yaw, up = 0], j) => {
            const o = W.prop(name, i * 10 + j); o.position.set(x + row[r] + deep, .032 + up, z - side); o.rotation.set(0, yaw, 0); o.scale.setScalar(size);
            if (name === 'flourbowl') for (const m of o.children) if (m.name.endsWith('_o')) m.visible = false;
          });
        });

        smallTags(W, form === 'flat');
        labels.forEach((l, r) => {
          if (!now || !items[now[1]].some((it) => it[1] === r)) { l.t = [1e9, 2e9]; return; }
          const [age, i] = now, [x, z] = spots[form][i];
          l.at = [x + row[r], .05, z - (form === 'flat' ? 1.08 : tall ? .93 : .95)]; l.t = [t - Math.max(0, age - .5), 2e9];
        });

        // 人
        const at = (n) => V(P[n][0], 0, P[n][1]);
        const face = (n, p) => Math.atan2(p[0] - P[n][0], p[1] - P[n][1]);
        person(priest, at('priest'), Math.PI / 2 - .12, c, 1); person(priest2, at('priest2'), Math.PI / 2 + .12, c, 2);
        const peace = spots[form][4];
        person(dad, at('dad'), face('dad', [X, peace[1] * .35]), c, 3); person(mom, at('mom'), face('mom', [X, peace[1] * .35]), c, 4);
        person(boy, at('boy'), face('boy', [peace[0] + .5, peace[1]]), c, 5);
        const chosen = W.did('share', 4), crouch = Math.max(chosen > 0 ? sp(.2, 1.3, chosen) : 0, sp(stop + .1, stop + 1.3, t));
        low(boy, crouch, .14);
        // 靠近看的時候，擋在旁邊的人先不出現
        if (only !== null) for (const p of [dad, mom, boy, priest, priest2]) p.root.visible = false;
        else if (now && now[1] === 3 && form === 'wide') for (const p of [dad, mom, boy]) p.root.visible = false;
        const gazeAt = now ? spots[form][now[1]] : [X, spots[form][4][1] * .35];
        for (const p of [priest, priest2, dad, mom]) look(p, V(gazeAt[0], .1, gazeAt[1]), c);
        look(boy, V(peace[0] + .6, .1, peace[1]), c);
        // 祭司偶爾互相看一看，媽媽低頭看看孩子
        const turn = (p, a, b, k) => { p.p.look[0] += k * sp(a, a + .7, c % 9) * (1 - sp(b, b + .7, c % 9)); };
        turn(priest, 2, 4, -.45); turn(priest2, 5, 7, .45); turn(mom, 4, 6, -.4);
        hand(boy, 'R', boy.toWorld(V(-.1, .3, .24)), crouch, .25, true);
      },
    };
  },
};
