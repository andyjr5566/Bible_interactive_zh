import { V, cues, sp, mix, during, route, stroll } from '../../../film/kit.js';
import { camp, neighbor, prop, person, look, low, handAt, below, fadeBag, highlightBag, shot } from '../stage.js';
import { MAT, SIX, DAD, JAR, BOY, bagAt, emptySpot, filling } from '../stage-c.js';

// 鄰居帳棚前，站在拉繩外面
const RECV = neighbor(.5, 0, 4.3), GIVE = RECV.clone().add(V(.80, 0, 0));
const MID = RECV.clone().lerp(GIVE, .5), WATCH = GIVE.clone().add(V(.50, 0, -.42));

// 裝第六袋：filling 的 8.9 用快一點的速度播，FILL 是實際秒數
const RATE = 1.2, FILL = 8.9 / RATE;
const view = (p, l, fov) => [[MAT.x + p[0], p[1], MAT.z + p[2]], [MAT.x + l[0], l[1], MAT.z + l[2]], fov];
// 電腦、手機各一組：經文時袋子在右半邊，停下來時在中間
const VERSE = view([-.52, 1.55, 2.65], [-.58, .46, -.02], 35), VERSE_T = view([-.14, 2.3, 2.95], [-.18, .48, -.05], 48);
const ASK = view([-.10, 1.50, 2.55], [-.12, .23, 0], 43), ASK_T = view([-.16, 2.15, 2.75], [-.18, .12, 0], 50);
const POUR = view([.12, 1.45, 2.35], [-.02, .25, -.04], 35), POUR_T = view([-.10, 2.0, 2.65], [-.14, .13, -.05], 49);

// 手機橫拿時畫面很矮，停點的選項會蓋住下半部：鏡頭壓低一點，袋子就往上移。
const WIDE = [ASK, POUR].map(v => [v, v[1][1], v[2]]);
function fitShort(k) {
  const short = innerHeight < 500 && innerWidth > innerHeight ? k : 0;
  for (const [v, y, fov] of WIDE) { v[1][1] = mix(y, .08, short); v[2] = mix(fov, 46, short); }
}

export default {
  id: 'c', name: '要還幾袋', light: 'morning', bed: { wind: .19, bgm: .15 },
  build(D) {
    const q = cues(D, .8);
    q.say('v1', 1.1); q.wait(.3);
    q.stop({ id: 'count', kind: 'choice', g: 'g1', text: '爸爸撿了五袋。要還幾袋？',
      // 答對的時候爸爸已經開始裝了，按繼續就從裝到一半的地方接下去，不再等一次
      resume: (did) => { const x = did(1), other = [0, 2].some(i => did(i) > 0 && did(i) < x); return x > 0 && !other ? Math.min(x, FILL) : 0; }, options: [
      { text: '五袋', line: 'oa' }, { text: '六袋', line: 'ob', ok: true, view: { at: POUR, tall: POUR_T } }, { text: '十袋', line: 'oc' },
    ] });
    const stop = q.S.count[0];
    q.wait(FILL + .25);
    const delivery = q.t;
    q.say('n2', 2.9);
    const S = q.S, len = q.t;
    return {
      S, len, stops: q.stops, shade: [27, -1],
      sfx: [{ at: stop + .75, n: 'cloth', v: .21 }, ...[0, 1].map(i => ({ at: stop + (2.9 + i * 2.3) / RATE, n: 'scoop', v: .22 })), { at: delivery + 3, n: 'cloth', v: .25 }],
      act(t, c, W) {
        fitShort(sp(stop - 1.2, stop, t) * (1 - sp(stop + .05, stop + 1.6, t)));
        camp(W, true);
        const { dad, boy, man } = W;
        W.show(dad, boy);
        if (t < delivery) {
          // 停點可以重選，取最近一次點擊；直接按繼續也照樣裝第六袋。
          const options = [0, 1, 2].map(i => W.did('count', i));
          const last = options.map((v, i) => [v, i]).filter(([v]) => v > 0 && v < 1e5).sort((a, b) => a[0] - b[0])[0];
          const asking = t <= stop + .01;
          const chosen = asking ? last?.[1] : 1;
          const feedback = asking ? (last?.[0] ?? 0) : t - stop;
          const fillTime = chosen === 1 ? (asking ? feedback : t - stop) * RATE : -1;
          const busy = during(.1, 8.9, fillTime, .7, .6);

          person(dad, DAD, .08, t); low(dad, 1, .20 + .18 * busy); dad.p.lean += .10 * busy;
          person(boy, BOY, 1.12, t, 2); low(boy, .98, .06); boy.p.lean = .06;
          prop(W, 'mat', MAT, 0, 0);
          prop(W, 'grainjar', JAR);
          for (let i = 0; i < 5; i++) {
            const o = prop(W, 'sack', bagAt(i), i, .07 * (i - 2));
            highlightBag(o, chosen === 0 ? 1.4 * during(0, 3.4, feedback, .3, .7) : 0);
          }
          // 十袋：前面再排五袋，多的四袋淡掉，剩下的一袋淡到第六個位置。
          const ten = chosen === 2 && feedback > 0;
          // 淡掉的袋子不留影子
          const faded = (o, k) => { fadeBag(o, k); o.traverse(m => { if (m.isMesh) m.castShadow = k > .5; }); };
          if (ten) {
            const swap = sp(2.6, 3.5, feedback);
            for (let i = 0; i < 5; i++) {
              const o = prop(W, 'sack', bagAt(i).add(V(0, 0, .18)), 20 + i, .07 * i);
              faded(o, sp(0, .5, feedback) * (i < 4 ? 1 - sp(1.3, 2.6, feedback) : 1 - swap));
            }
            const o = prop(W, 'sack', SIX, 26); faded(o, swap);
          }
          emptySpot(W, (fillTime < 1.1) && !(ten && feedback > 3));
          filling(fillTime, W, dad);

          // 爸爸看手上的東西；裝好以後看孩子一眼
          const after = sp(8.3, 9.0, fillTime);
          const eye = fillTime < 0 ? bagAt(3) : fillTime < 1.6 ? JAR.clone().add(V(0, .6, 0))
            : SIX.clone().lerp(BOY.clone().add(V(0, .8, 0)), after);
          look(dad, eye, t, undefined, .5);
          // 鏡頭從高處看，頭抬一點才看得到臉
          dad.p.look[1] = Math.min(-.2, dad.p.look[1] - .25);
          // 孩子跟著數一遍，再看爸爸裝
          const count = during(1.2, stop - .2, t, .6, .7);
          const k = Math.max(0, Math.min(4, (t - 1.8) / .7));
          look(boy, count > 0 ? bagAt(k) : fillTime < 0 ? bagAt(2) : SIX, t, undefined, .6);
          boy.p.look[1] = Math.min(.40, boy.p.look[1]);
          if (after > 0) boy.p.look[1] += .12 * Math.sin((fillTime - 8.9) * 7) * during(8.9, 9.8, fillTime, .2, .3);
          const sh = boy.toWorld(V(-.15, .60, .05));
          const aim = bagAt(k).add(V(0, .15, 0)).sub(sh).setLength(.31).add(sh);
          handAt(boy, 'R', aim, count, .12, -.4);
        } else {
          // 鄰居帳棚前：爸爸帶著六袋走過來，兩人的手都碰到了才鬆開。
          const u = t - delivery, path = route([GIVE.x + .9, GIVE.z + .25], [GIVE.x, GIVE.z]);
          person(dad, GIVE, -1.18, t); stroll(dad.p, path, delivery, delivery + 1.7, t, { to: -1.18, stride: .38 });
          person(man, RECV, 1.18, t, 2);
          person(boy, WATCH, -1.0, t, 4);
          W.show(man);
          const carried = dad.toWorld(V(0, .98, .25)), middle = MID.clone().add(V(0, 1.02, .02)), taken = man.toWorld(V(0, .99, .25));
          const out = sp(1.8, 2.5, u), back = sp(3.4, 4.4, u);
          const point = carried.clone().lerp(middle, out).lerp(taken, back);
          prop(W, 'sackrow', point, 0, .15);
          const sixth = point.clone().add(V(0, -.015, .20));
          prop(W, 'sack', sixth, 5);
          // 爸爸：右手提繩、左手托第六袋；鄰居：左手接繩、右手接第六袋
          const give = 1 - sp(3.4, 4.0, u), take = sp(1.9, 2.9, u);
          const at = (v, x, y, z) => v.clone().add(V(x, y, z));
          handAt(dad, 'R', at(u < 3.4 ? point : middle, .03, .0, -.01), give, .85, -.3);
          below(dad, 'L', at(u < 3.4 ? sixth : at(middle, 0, -.015, .20), .04, -.012, 0), give);
          handAt(man, 'L', at(u < 2.9 ? middle : point, -.03, .0, -.01), take, .85, -.3);
          below(man, 'R', at(u < 2.9 ? at(middle, 0, -.015, .20) : sixth, -.04, -.012, 0), take);
          // 爸爸一直低著頭
          dad.p.bend = .14 * sp(1.5, 2.6, u); dad.p.lean = .03;
          look(dad, point.clone().lerp(at(MID, -.2, .5, 0), sp(3.8, 4.6, u)), t, undefined, .3);
          dad.p.look[1] = mix(dad.p.look[1], .42, sp(1.4, 2.4, u));
          // 鄰居一袋一袋看過去，看到第六袋，抬頭看爸爸，點一下頭
          const up = sp(4.8, 5.5, u);
          const count = at(point, -.08 + .08 * sp(3.9, 4.5, u), -.3 + .3 * sp(4.3, 4.8, u), .20 * sp(4.3, 4.8, u));
          look(man, count.lerp(at(GIVE, 0, 1.45, 0), up), t, undefined, .5);
          man.p.look[1] += .24 * Math.sin(Math.PI * sp(5.7, 6.5, u));
          look(boy, point.clone().lerp(at(RECV, 0, 1.5, 0), up), t, undefined, .5);
        }
      },
      shots: [
        shot(0, 4.6, VERSE, VERSE, VERSE_T, VERSE_T),
        shot(4.6, stop + .05, VERSE, ASK, VERSE_T, ASK_T),
        shot(stop + .05, stop + 2.4, ASK, POUR, ASK_T, POUR_T),
        shot(stop + 2.4, delivery, POUR, view([.10, 1.50, 2.55], [-.04, .47, -.04], 39), POUR_T, view([-.10, 1.95, 2.6], [-.14, .14, -.05], 49)),
        shot(delivery, delivery + 4.0, [[MID.x + .45, 1.45, MID.z + 3.4], [MID.x + .22, .90, MID.z - .1], 35], [[MID.x + .35, 1.43, MID.z + 3.2], [MID.x + .18, .92, MID.z - .1], 34], [[MID.x + .35, 1.55, MID.z + 3.8], [MID.x + .24, .88, MID.z], 45], [[MID.x + .3, 1.52, MID.z + 3.55], [MID.x + .18, .9, MID.z], 45]),
        shot(delivery + 4.0, len, [[MID.x + .45, 1.45, MID.z + 2.7], [MID.x + .12, 1.14, MID.z - .1], 33], [[MID.x + .35, 1.45, MID.z + 2.45], [MID.x + .08, 1.17, MID.z - .1], 33], [[MID.x + .4, 1.55, MID.z + 3.45], [MID.x + .26, 1.02, MID.z], 45], [[MID.x + .3, 1.52, MID.z + 3.15], [MID.x + .22, 1.07, MID.z], 45]),
      ],
    };
  },
};
