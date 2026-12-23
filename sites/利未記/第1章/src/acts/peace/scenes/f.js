// 分給誰：草蓆上四份，讀者點哪一份，拿到它的人就走過來捧起來。四份用什麼順序點都可以。
import { V, cues, sp, mix, during, gaze, H } from '../../../film/kit.js';
import { hand } from '../../grain/scenes/a.js';

const MAT = .017, ROW = .62;                          // 草蓆面、四份排的那一條線
const BREAST = V(3.0, MAT, ROW), THIGH = V(3.85, MAT, ROW), BREAD = V(4.45, MAT, ROW);
const DISH = V(5.15, MAT, ROW), BASKET = V(5.75, MAT, ROW), LOAF = V(6.18, MAT, ROW);
const BONE = V(.195, .046, .012);                     // 羊腿細的那一頭：左手扶在這裡
const START = -.7;
const P2 = [3.25, -.62], P1 = [4.2, -.72], WORK = [4.14, .28];   // 兩位祭司一開始站的地方；灑血的祭司後來拿東西的地方
const CHEST = V(0, .011, 0);                       // 右手托在羊腿底下的哪一點

/** 走一小段路：k 是走了幾成；中途身體轉向要去的方向 */
function walk(p, from, to, k, yaw0 = 0, yaw1 = 0) {
  const dx = to[0] - from[0], dz = to[1] - from[1], L = Math.hypot(dx, dz), dir = Math.atan2(dx, dz);
  p.x = mix(from[0], to[0], k); p.z = mix(from[1], to[1], k);
  p.yaw = mix(mix(yaw0, dir, sp(0, .3, k)), yaw1, sp(.7, 1, k));
  p.walk = k > .002 && k < .998 ? { phase: k * L / .46, stride: .46, amt: Math.min(1, Math.sin(k * Math.PI) * 1.8) } : null;
}
function kneel(p, k) { p.kneel = k; p.crouch = .13 * k; p.lean = .24 * k; p.bend = .05 + .32 * k; }
const down = (t) => sp(.95, 1.65, t) * (1 - sp(2.0, 2.75, t));

/** 還沒輪到的時候：各人重心不同，手也擺得不一樣；一開始動就放下 */
function wait(pup, c, i, { shift = 0, roll = 0, twist = 0, L, R }, k) {
  const p = pup.p;
  p.shift = (shift + .006 * Math.sin(c * .7 + i * 2)) * k; p.roll = roll * k; p.twist = twist * k;
  for (const [n, h] of [['L', L], ['R', R]]) {
    if (!h || k <= 0) continue;
    const s = n === 'L' ? 1 : -1;
    hand(pup, n, pup.toWorld(V(h[0] * pup.k, h[1] * pup.k + .006 * Math.sin(c * 1.3 + i), h[2] * pup.k)), pup.vec(V(-s * h[3], -h[4], h[5])), pup.vec(V(-s, 0, -.1)), [.35, .4, .45, .5, .2]);
    pup.p.hands[n].mix = k;
  }
}

/** 兩手從左右兩邊扶住東西（w 是半寬）；回傳的東西位置由呼叫的人決定 */
function sides(pup, at, w, h, k, { back = -.02, lift = 0, curl = [.3, .3, .3, .3, .1] } = {}) {
  if (k <= 0) return;
  for (const [n, s] of [['L', 1], ['R', -1]]) {
    const point = at.clone().add(V(s * (w + .05 * (1 - k)), h + .08 * (1 - k), back).applyAxisAngle(V(0, 1, 0), pup.p.yaw));
    hand(pup, n, point, pup.vec(V(-s * .08, -.28 * (1 - lift) - .05, 1)), pup.vec(V(-s, 0, 0)), curl);
    pup.p.hands[n].mix = k;
  }
}

export default {
  id: 'f', name: '分給誰', light: 'day', bed: { fire: .08 },
  build(D) {
    const q = cues(D, 1.2);
    q.wait(3.6);
    // 手機直拿：只稍微靠近，四個亮圈都還在畫面裡、分得開
    const view = (x, far = 0) => { const m = mix(x, 4.35, .7); return { at: [[x + .45, 2.35 + far * .1, 4.5 + far], [x, .36, .3], 36], tall: [[m + .15, 3.9, 6.8], [m, .15, .4], 46] }; };
    q.stop({ id: 'share', kind: 'each', g: 'g2', text: '每一份都點一下，看看歸誰', spots: [
      { label: '胸', line: 'oa', at: [BREAST.x, .1, ROW], view: view(3.2) },
      { label: '右腿', line: 'ob', at: [THIGH.x - .03, .04, ROW + .3], view: view(3.95) },
      { label: '餅', line: 'oc', at: [BREAD.x + .02, .25, ROW - .2], view: view(4.35) },
      { label: '其他', line: 'od', at: [5.55, .08, ROW + .14], view: view(5.65, .4) },
    ] });
    q.wait(5, 'end');
    const S = q.S, len = q.t, stop = S.share[0];
    let seen = [];                                     // 讀者點過的那一份已經進行到哪裡（按繼續時接著做，不倒回去）
    const taken = (W, i, t, c) => {
      const o = W.did('share', i);
      if (o === 0) { seen[i] = null; return 0; }
      if (o < 1e5) { seen[i] = { o, c }; return o; }
      return seen[i] ? seen[i].o + Math.max(0, c - seen[i].c) : Math.max(0, t - stop - .1);
    };
    return {
      S, stops: q.stops, len, shade: [4.5, .2],
      sfx: [],
      act(t, c, W) {
        const { dad, boy, mom, priest, priest2 } = W;
        W.show(dad, boy, mom, priest, priest2); W.world.altar({ fire: .7, smoke: .8 });
        const [t0, t1, t2, t3] = [0, 1, 2, 3].map((i) => taken(W, i, t, c));
        for (const [i, x] of [[0, 3.15], [1, 5.25]]) W.prop('mat', i).position.set(x, 0, .6);
        for (const [i, p] of [dad, mom, boy, priest, priest2].entries()) p.p.breath = Math.sin(c * (1.4 + i * .11) + i * 1.7);

        // 待命：兩手交握、垂手、手放胸前、牽著衣角……各人不同，開始動就放下
        const idle = (tt) => 1 - sp(0, .7, tt);
        walk(priest2.p, P2, [3.0, .2], 0, .1, 0); walk(priest.p, P1, WORK, 0, -.12, 0); walk(dad.p, [5.1, -.66], WORK, 0, .1, 0); walk(mom.p, [5.72, -.76], WORK, 0, -.14, 0); walk(boy.p, [6.14, -.5], WORK, 0, -.3, 0);
        wait(priest2, c, 0, { shift: .03, roll: .03, L: [.05, 1.0, .2, .7, .15, .7], R: [-.04, .97, .22, .7, .15, .7] }, idle(t0));
        wait(priest, c, 1, { shift: -.025, roll: -.02 }, idle(Math.max(t0, t1, t2)));
        wait(dad, c, 2, { shift: -.03, roll: -.03, L: [.03, 1.12, .21, .8, -.1, .6] }, idle(t3));
        wait(mom, c, 3, { shift: .025, roll: .02, L: [.035, .93, .2, .7, .4, .6], R: [-.035, .93, .2, .7, .4, .6] }, idle(t3));
        wait(boy, c, 4, { shift: .03, roll: .05, twist: .08 }, idle(t3));

        // —— 胸：另一位祭司走過來，兩手扶著兩邊捧起來 ——
        const A = priest2.p;
        walk(A, P2, [3.0, .2], sp(.15, 1.3, t0), .1, 0);
        kneel(A, down(t0));
        const lift0 = sp(1.85, 2.6, t0);
        A.yaw += .28 * sp(2.5, 3.3, t0);
        const breast = W.prop('breast');
        breast.position.copy(BREAST).lerp(priest2.toWorld(V(0, mix(.93, .62, A.kneel), .34)), lift0);
        breast.position.y += .05 * Math.sin(Math.PI * lift0);
        breast.rotation.y = A.yaw * lift0;
        sides(priest2, breast.position, .122, .04, sp(1.2, 1.75, t0), { lift: lift0 });

        // —— 右腿和餅：灑血的那位祭司。右手托著腿，左手托餅，先點哪一個都可以 ——
        const P = priest.p, mine = Math.max(t1, t2);
        // 胸先點、他手上還空著：走過去幫忙托；後來點了自己的那兩份，再走回來拿
        const early = t0 > 0 ? Math.max(0, t0 - mine) : 0, aid = sp(.35, 1.7, early), go = sp(0, 1.3, mine);
        const helpAt = [mix(P1[0], 3.48, aid), mix(P1[1], .2, aid)], helpYaw = mix(-.12, -.8, aid);
        walk(P, P1, [3.48, .2], aid, -.12, -.8);
        if (go > 0) walk(P, helpAt, WORK, go, helpYaw, 0);
        // 人先蹲好，手才到得了地上
        const low = (tt) => sp(.75, 1.5, tt) * (1 - sp(2.0, 2.75, tt)), dip = Math.max(low(t1), low(t2));
        kneel(P, dip); P.bend += .2 * dip; P.lean += .08 * dip; P.crouch += .05 * dip;
        const helping = sp(2.35, 3.0, early) * (1 - sp(0, .45, mine));
        if (helping > 0) {
          const under = breast.position.clone().add(V(.065, -.004 - .1 * (1 - helping), .085));
          hand(priest, 'R', under, V(-1, 0, -.1), V(0, 1, 0), [.15, .15, .15, .15, -.2]);
          priest.p.hands.R.mix = helping;
        }
        // 右腿：右手從旁邊插到肉厚的地方底下，左手扶著細的那一頭，兩手捧起來。
        // 要拿餅的時候，左手放開，腿轉成順著右手臂靠著
        const lift1 = sp(1.9, 2.7, t1), thigh = W.prop('thigh');
        const free = t2 > 0 && t2 >= t1 - .05 ? 0 : 1 - sp(0, .8, t2);        // 左手空著的程度（先拿了餅就沒空）
        const cradle = priest.toWorld(V(mix(-.21, -.17, free), mix(.96, .74, P.kneel), mix(.31, .28, free)));
        const palm = THIGH.clone().add(CHEST).lerp(cradle, lift1); palm.y += .04 * Math.sin(Math.PI * lift1);
        thigh.rotation.set(0, mix(0, P.yaw + mix(-H, -.3, free), lift1), 0, 'YXZ');
        thigh.position.copy(palm).sub(CHEST.clone().applyEuler(thigh.rotation));
        const grab1 = sp(1.15, 1.75, t1);
        if (grab1 > 0) {
          const out = 1 - sp(1.6, 1.92, t1), at = palm.clone().add(V(0, .012 * out, -.13 * out));
          hand(priest, 'R', at, priest.vec(V(.08, 0, 1)), V(0, 1, 0), [.12, .12, .12, .12, -.3]);
          priest.p.hands.R.mix = grab1;
        }
        const help1 = sp(1.25, 1.75, t1) * free;
        if (help1 > 0) {
          const at = thigh.localToWorld ? BONE.clone().applyEuler(thigh.rotation).add(thigh.position) : palm.clone();
          at.y += .1 * (1 - sp(1.45, 1.85, t1)) + .06 * (1 - free);
          const close = sp(1.65, 1.9, t1) * free;
          hand(priest, 'L', at, priest.vec(V(-.12, -.22, 1)), V(0, -1, 0), [mix(.3, 1.0, close), 1.05 * close, 1.05 * close, 1.05 * close, .7 * close]);
          priest.p.hands.L.mix = help1;
        }
        // 四種餅疊成一小疊，手從旁邊插到最下面那張底下
        const lift2 = sp(1.95, 2.7, t2), stack = BREAD.clone().lerp(priest.toWorld(V(.27, mix(.99, .76, P.kneel), .29)), lift2);
        stack.y += .012 * sp(1.6, 1.85, t2) * (1 - lift2) + .04 * Math.sin(Math.PI * lift2);
        for (const [name, y, size] of [['flat', 0, .6], ['wafer', .0095, 1], ['cake', .0155, 1], ['loaf', .038, 1]]) {
          const o = W.prop(name); o.position.copy(stack).y += y; o.scale.setScalar(size); o.rotation.y = P.yaw * lift2;
        }
        const grab2 = sp(1.15, 1.7, t2);
        if (grab2 > 0) {
          const out = 1 - sp(1.6, 1.92, t2), at = stack.clone().add(V(.02 * out, .012 * out, -.015 - .13 * out).applyAxisAngle(V(0, 1, 0), P.yaw * lift2));
          hand(priest, 'L', at, priest.vec(V(-.05, 0, 1)), V(0, 1, 0), [.1, .1, .1, .1, -.3]);
          priest.p.hands.L.mix = grab2;
        }

        // —— 其他的肉和餅：一家人 ——
        const D0 = dad.p, M = mom.p, B = boy.p, t3m = Math.max(0, t3 - .1), t3b = Math.max(0, t3 - .18);
        walk(D0, [5.1, -.66], [5.15, .17], sp(.15, 1.3, t3), .1, 0);
        walk(M, [5.72, -.76], [5.75, .18], sp(.15, 1.3, t3m), -.14, 0);
        walk(B, [6.14, -.5], [6.19, .34], sp(.15, 1.3, t3b), -.3, 0);
        kneel(D0, down(t3)); kneel(M, down(t3m)); kneel(B, .92 * down(t3b));
        const lift3 = sp(1.85, 2.6, t3), dish = W.prop('meatdish');
        dish.position.copy(DISH).lerp(dad.toWorld(V(0, mix(.93, .62, D0.kneel), .42)), lift3); dish.position.y += .04 * Math.sin(Math.PI * lift3);
        sides(dad, dish.position, .252, .042, sp(1.2, 1.75, t3), { back: -.02, lift: lift3 });
        const lift4 = sp(1.85, 2.6, t3m), basket = W.prop('basket');
        basket.position.copy(BASKET).lerp(mom.toWorld(V(0, mix(.84, .56, M.kneel), .37)), lift4); basket.position.y += .04 * Math.sin(Math.PI * lift4);
        basket.rotation.y = 0;
        for (const [name, i, x, y, z] of [['loaf', 1, -.082, .016, .04], ['loaf', 2, .082, .016, .045], ['cake', 1, -.01, .016, -.095], ['cake', 2, .006, .04, -.09]]) W.prop(name, i).position.copy(basket.position).add(V(x, y, z));
        sides(mom, basket.position, .224, .115, sp(1.2, 1.75, t3m), { back: 0, lift: lift4, curl: [.75, .8, .8, .8, .4] });
        const lift5 = sp(1.85, 2.6, t3b), loaf = W.prop('loaf', 3);
        loaf.position.copy(LOAF).lerp(boy.toWorld(V(0, mix(.66, .46, B.kneel), .25)), lift5); loaf.position.y += .03 * Math.sin(Math.PI * lift5);
        sides(boy, loaf.position, .078, .042, sp(1.2, 1.75, t3b), { back: -.01, lift: lift5 });

        // —— 眼睛看哪裡 ——
        const look = (p, at, k = 1) => { const g = gaze(p, at); p.p.look = [g[0] * k, Math.min(.55, g[1])]; };
        look(priest2, breast.position);
        look(priest, mine > 0 ? (t2 > 0 && (t1 === 0 || t2 < t1) ? stack : thigh.position) : t0 > 0 ? breast.position : V(4.16, .1, ROW));
        if (t0 > 0 && mine > 3) {                       // 手上有東西了，轉頭看另一位祭司捧的胸
          const k = during(.2, 3.4, t0, .8, .9);
          if (k > 0) { const g = gaze(priest, breast.position); P.look = [mix(P.look[0], g[0], k), mix(P.look[1], .3, k)]; P.twist = -.22 * k; P.look[1] += .1 * Math.sin(Math.max(0, t0 - 2.4) * 6) * during(2.4, 3.45, t0, .25, .35); }
        }
        look(dad, dish.position, .9); look(mom, basket.position, .9); look(boy, loaf.position);
        const chat = during(2.5, 5.0, t, .7, .8) * (t3 > 0 ? 0 : 1);
        M.look[0] = mix(M.look[0], -.7, chat); B.look = [mix(B.look[0], -.8, chat), mix(B.look[1], -.35, chat)];
        B.tilt = .08 * Math.sin(c * .7); D0.shift = .012 * Math.sin(c * .6) * (t3 > 0 ? 0 : 1);
        const done = sp(3.0, 3.8, t3);                  // 捧好了，一家人互相看一看
        if (done > 0) { D0.look = [mix(D0.look[0], .5, done), mix(D0.look[1], .2, done)]; M.look = [mix(M.look[0], -.45, done), mix(M.look[1], .18, done)]; B.look = [mix(B.look[0], -.6, done), mix(B.look[1], -.4, done)]; }
      },
      shots: [
        { t: [0, 4.2], from: [[3.75, 2.35, 5.1], [3.9, .6, .1], 37], to: [[5.15, 2.35, 5.1], [5.0, .6, .1], 37], focus: [4.4, .5, .2], ap: .15, tall: { from: [[3.3, 3.0, 5.8], [3.35, .6, .15], 47], to: [[5.9, 3.0, 5.8], [5.85, .6, .15], 47] } },
        { t: [4.2, stop + .05], end: stop, from: [[4.6, 2.45, 5.2], [4.6, .08, .4], 45], focus: [4.5, .4, ROW], ap: .12, tall: { from: [[4.38, 4.6, 7.9], [4.38, .15, .4], 46] } },
        { t: [stop + .05, len], from: [[4.6, 2.3, 4.3], [4.6, .48, .28], 36], to: [[4.6, 2.5, 4.7], [4.6, .55, .2], 36], focus: [4.5, .8, .3], ap: .15, tall: { from: [[8.9, 4.5, 4.2], [4.65, .2, .3], 46], to: [[9.3, 4.8, 4.5], [4.65, .25, .3], 46] } },
      ],
    };
  },
};
