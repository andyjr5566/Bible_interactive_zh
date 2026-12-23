// 病好了：早晨，帳棚前。孩子追羊兩步、喘氣；走到爸爸旁邊；爸爸放下繩子摸他的頭；再順著羊背摸到肥尾巴。
import { V, cues, sp, mix, during, nods, route, stroll, graze, gaze, H } from '../../../film/kit.js';
import { camp, lay, back, ropeCoil } from '../stage-ab.js';

const SHEEP = [26.7, -.3], DAD = [27.6, -.6], NEAR = [28.14, -.42], SIDE = [26.9, -.75];
const run = route([29.0, .8], [28.45, .78], [27.9, .7]);
const trot = route([27.55, .3], [27.1, -.12], [SHEEP[0], SHEEP[1]]);
const come = route([27.9, .7], [28.2, .15], NEAR);
const round = route(DAD, [27.45, -.92], SIDE);
const aside = route(NEAR, [28.05, -1.05], [27.6, -1.5]);   // 爸爸走開以後，孩子退到後面看
const DAD_YAW = 1.27, BOY_YAW = -1.62;

export default {
  id: 'a', name: '病好了', light: 'morning', bed: { wind: .25, fire: .02 },
  build(D) {
    const q = cues(D, .9);
    q.say('a1', 2.1); q.say('b1', 2.5); q.say('f1', 2.6); q.say('a2', 1.6);
    const S = q.S, len = q.t;
    const walk = [S.a1[1] + .2, S.b1[0] + .2];
    const drop = S.b1[1] + .1;                       // 彎下去放繩子
    const pat = [drop + 1.85, S.f1[1] + .5];         // 手放在頭上
    const go = [S.f1[1] + 1.0, S.a2[0] + .7];        // 走到羊的另一邊
    const stroke = [S.a2[0] + 1.2, len - 1.4];
    return {
      S, stops: q.stops, len, shade: [27.8, -.3],
      sfx: [{ at: .5, n: 'steps', v: .3 }, { at: walk[0] + .1, n: 'steps', v: .2 }, { at: drop + .75, n: 'pat', v: .22 }, { at: pat[0] + .5, n: 'cloth', v: .22 }, { at: go[0] + .1, n: 'steps', v: .2 }],
      act(t, c, W) {
        const { dad, boy, mom, ewe } = W, A = dad.p, B = boy.p, M = mom.p;
        W.show(dad, boy, mom, ewe); camp(W);

        // 羊：小跑兩步到位置上，之後偶爾回頭、低頭
        graze(ewe, trot, .35, 2.5, t, { to: -H, turn: .9 });
        const touched = during(stroke[0], len, t, .8, .6);
        ewe.turn = .28 * Math.sin(c * .43) * (1 - touched) * sp(2.4, 3.4, t) - .12 * touched;
        ewe.nod = .07 * Math.sin(c * .9) + .10 * during(4.0, 8.0, t, 1.2, 1.2);
        ewe.pose(c);

        // 媽媽站在帳棚口看
        Object.assign(M, { x: 29.45, z: -3.4, yaw: -.22, breath: Math.sin(c * 1.4 + 2), shift: .012 * Math.sin(c * .6) });
        const glad = during(S.a1[0] + 2.5, S.a1[1] + 2.0, t, .8, 1.0);
        M.look = gaze(mom, V(t < go[0] ? 28.1 : 26.9, .9, .1));
        M.look[1] += .10 * nods(t, [S.a1[0] + 2.8, S.a1[0] + 4.2]) * 1.4;
        M.tilt = .07 * glad;
        for (const [n, s] of [['L', 1], ['R', -1]]) {
          lay(mom, n, mom.toWorld(V(s * .035, .93 + .12 * glad * (n === 'R' ? 1 : .8), .19)), mom.vec(V(-s, -.15, .25)).toArray(), mom.vec(V(-s * .15, -.1, -1)).toArray(), .35);
        }

        // 孩子：跑四步，停下來撐著膝蓋喘，再走到爸爸旁邊
        const back2 = [S.f1[1] + 1.9, S.a2[0] + 1.6];
        const running = t < walk[0] - .55;   // 轉身要比起步早開始，才不會一下子跳過去
        if (running) stroll(B, run, .4, 2.25, t, { from: -H - .2, to: -H, stride: .27 });
        else if (t < back2[0] - .5) stroll(B, come, walk[0], walk[1], t, { from: -H, to: BOY_YAW, stride: .34 });
        else stroll(B, aside, back2[0], back2[1], t, { from: BOY_YAW, to: -.55, stride: .30 });
        const fast = running ? during(.4, 2.3, t, .25, .35) : 0;
        if (B.walk) B.walk.amt = Math.min(1.15, B.walk.amt * (1 + .25 * fast));
        const pant = during(2.15, walk[0] - .05, t, .5, .6);
        B.y = fast * .028 * Math.abs(Math.sin((B.walk?.phase ?? 0) * Math.PI));
        B.bend = .20 * fast + .34 * pant + .05 * pant * Math.sin(t * 6.2);
        B.lean = .08 * fast + .10 * pant;
        B.crouch = .05 * pant;
        B.breath = pant > 0 ? 2.2 * Math.sin(t * 6.2) * pant : Math.sin(c * 1.9 + 1);
        const elbows = fast;
        for (const [n, s] of [['L', 1], ['R', -1]]) {
          if (pant > 0) lay(boy, n, boy.toWorld(V(s * .11, .385, .15)), boy.vec(V(-s * .15, -.8, .55)).toArray(), boy.vec(V(-s * .2, -.35, -1)).toArray(), .25, pant);
          else if (elbows > 0) {
            const swing = Math.sin(((B.walk?.phase ?? 0) + .5) * Math.PI) * -s;
            lay(boy, n, boy.toWorld(V(s * .18, .60 + .04 * swing, .08 + .09 * swing)), boy.vec(V(0, .35 * swing, 1)).toArray(), boy.vec(V(-s, 0, 0)).toArray(), .6, elbows);
          }
        }

        // 爸爸：整理繩子 → 放下 → 半蹲摸頭 → 繞到羊旁邊
        const down = during(drop, drop + 1.7, t, .7, .6);
        const half = sp(drop + 1.1, drop + 1.85, t) * (1 - sp(go[0] - .45, go[0] + .25, t));
        if (t < go[0] - .5) { A.x = DAD[0]; A.z = DAD[1]; A.walk = null; }
        else stroll(A, round, go[0], go[1], t, { from: DAD_YAW, to: 0, stride: .40 });
        if (t < go[0] - .5) {
          const toBoy = sp(walk[0] + .6, walk[1] + .4, t);
          A.yaw = mix(.45, DAD_YAW, toBoy);
          if (toBoy > 0 && toBoy < 1) A.walk = { phase: toBoy * 2, stride: .24, amt: .4 * Math.sin(toBoy * Math.PI) };
        }
        const near = sp(go[1] - .5, stroke[0], t) * (1 - sp(stroke[1], stroke[1] + .8, t));
        A.kneel = Math.min(1, down + .72 * half);      // 單膝一樣地蹲低，衣襬才不會攤開
        A.crouch = .12 * down + .06 * half + .05 * near;
        A.bend = .04 + .42 * down + .06 * half + .18 * near;
        A.lean = .25 * down + .03 * half + .12 * near;
        A.breath = Math.sin(c * 1.5);

        boy.pose(0);
        const top = boy.at('head', V(0, .21, .0));

        // 繩子：兩手在腰前一圈一圈理好，然後放到左腳邊
        const place = dad.toWorld(V(.34, .03, .30));
        if (t < drop + .1) { this.rest = null; }
        const work = Math.sin(t * 3.1), lower = sp(drop + .05, drop + .75, t);
        const held = V(DAD[0], 0, DAD[1]).add(V(0, .93, .30).applyAxisAngle(V(0, 1, 0), mix(.45, DAD_YAW, sp(walk[0] + .6, walk[1] + .4, t))));
        // 放下的位置用爸爸放繩子那一刻的朝向算，之後不再跟著人走
        const ground = V(DAD[0], 0, DAD[1]).add(V(.27, .03, .36).applyAxisAngle(V(0, 1, 0), DAD_YAW));
        const at = held.clone().lerp(ground, lower);
        const coil = ropeCoil(W);
        coil.position.copy(at); coil.rotation.y = mix(.45, DAD_YAW, sp(walk[0] + .6, walk[1] + .4, t)) + .05 * work * (1 - lower);
        const keep = 1 - sp(drop + .85, drop + 1.35, t);
        if (keep > 0) {
          const axis = V(1, 0, 0).applyAxisAngle(V(0, 1, 0), coil.rotation.y);
          for (const [n, s] of [['L', 1], ['R', -1]]) {
            const busy = n === 'R' ? (1 - lower) : 0;
            const p = at.clone().addScaledVector(axis, s * (.103 - .004 * busy)).add(V(0, .006 + .022 * busy * Math.max(0, work), 0));
            const fwd = dad.vec(V(-s * .25, -.25 - .5 * lower, 1));
            lay(dad, n, p, fwd.toArray(), dad.vec(V(-s, -.15, 0)).toArray(), .62, keep);
          }
        }

        // 右手放到孩子頭上，輕輕揉兩下
        const on = sp(pat[0], pat[0] + .75, t) * (1 - sp(pat[1], pat[1] + .5, t));
        if (on > 0) {
          const rub = during(pat[0] + .9, pat[0] + 2.6, t, .4, .4) * Math.sin(t * 4.2);
          const dir = V(top.x - A.x, 0, top.z - A.z).normalize(), side = V(dir.z, 0, -dir.x);
          const p = top.clone().addScaledVector(side, .018 * rub).add(V(0, .008 + .09 * (1 - sp(pat[0], pat[0] + .75, t)) + .08 * sp(pat[1], pat[1] + .5, t), 0));
          lay(dad, 'R', p, [dir.x, -.12, dir.z], [0, -1, 0], .22, on);
        }

        // 左手順著羊背，從前面摸到尾巴
        const touch = sp(stroke[0] - .7, stroke[0], t) * (1 - sp(stroke[1] + .2, stroke[1] + .9, t));
        if (touch > 0) {
          const k = sp(stroke[0] + .1, stroke[1], t);
          const x = mix(SHEEP[0] - .02, SHEEP[0] + .46, k), local = SHEEP[0] - x;
          const p = V(x, back(local) + .006 + .07 * (1 - sp(stroke[0] - .7, stroke[0], t)), SHEEP[1] - .07);
          lay(dad, 'L', p, [.25 * k, -.12, 1], [0, -1, .08], .14, touch);
          A.shift = mix(-.04, .09, k);
        }

        // 眼睛看哪裡
        const boyHead = boy.at('head'), sheepHead = V(ewe.root.position.x - .4, .8, ewe.root.position.z);
        const atBoy = sp(walk[0] + .3, walk[0] + 1.1, t);
        const runLook = gaze(dad, V(B.x, .9, B.z)), boyLook = gaze(dad, boyHead), coilLook = gaze(dad, at);
        const busy = during(2.6, walk[0] + .4, t, .6, .5) * .8 + down;
        A.look = [mix(mix(runLook[0], boyLook[0], atBoy), coilLook[0], Math.min(1, busy)), mix(mix(.22, boyLook[1], atBoy), coilLook[1], Math.min(1, busy))];
        const onSheep = sp(go[0], go[0] + .8, t);
        if (onSheep > 0) {
          const g = gaze(dad, V(mix(26.55, 27.18, sp(stroke[0], stroke[1], t)), .72, SHEEP[1]));
          A.look = [mix(A.look[0], g[0], onSheep), mix(A.look[1], g[1], onSheep)];
        }
        A.look[1] += .08 * nods(t, S.f1);

        const dadHead = dad.at('head');
        const up = sp(walk[1] - .7, walk[1] + .1, t) * (1 - sp(go[0] - .2, go[0] + .5, t));
        const g1 = gaze(boy, sheepHead), g2 = gaze(boy, dadHead), g3 = gaze(boy, V(27.1, .65, -.4));
        const see = sp(walk[0], walk[0] + .8, t), after = sp(go[0], go[0] + .9, t);
        B.look = [mix(g1[0], g2[0], see), mix(g1[1], g2[1], see) + .3 * pant * (1 - see)];
        B.look[1] = mix(B.look[1], Math.max(-.5, g2[1] - .08), up);
        B.look = [mix(B.look[0], g3[0], after), mix(B.look[1], g3[1], after) + .07 * nods(t, S.b1)];
        // 被摸頭的時候身子定住一點；爸爸走開後往旁邊挪半步看
        B.tilt = .09 * during(pat[0] + .4, pat[1], t, .6, .6);
      },
      shots: [
        { t: [0, S.a1[1] + .1], from: [[26.2, 1.75, 5.0], [28.55, .72, -1.3], 37], to: [[26.5, 1.62, 4.55], [28.5, .72, -1.3], 36], focus: () => V(28.3, .8, -.4), ap: .25, tall: { from: [[26.5, 2.3, 7.2], [28.55, .85, -1.3], 46], to: [[26.7, 2.15, 6.7], [28.5, .85, -1.3], 46] } },
        { t: [S.a1[1] + .1, go[0] - .15], from: [[27.95, 1.30, 2.55], [27.82, .90, -.42], 39], to: [[28.0, 1.22, 2.25], [27.86, .86, -.46], 39], focus: 'boy', ap: .5, tall: { from: [[27.6, 1.65, 3.9], [27.55, .88, -.6], 60], to: [[27.65, 1.6, 3.7], [27.6, .86, -.6], 60] } },
        { t: [go[0] - .15, S.a2[0] + 1.7], from: [[26.3, 1.55, 2.85], [26.8, .94, -.5], 37], to: [[26.6, 1.52, 2.6], [26.9, .90, -.5], 36], focus: () => V(27.0, .9, -.5), ap: .4, tall: { from: [[26.4, 1.9, 3.7], [27.3, .90, -.6], 58], to: [[26.6, 1.85, 3.5], [27.3, .88, -.6], 57] } },
        // 繞到羊的斜後方，看得到又寬又厚的肥尾巴
        { t: [S.a2[0] + 1.7, len], end: len - 1.0, from: [[26.9, 1.50, 2.3], [26.95, .84, -.45], 36], to: [[28.65, 1.62, .78], [27.05, .84, -.42], 41], focus: () => V(27.2, .65, -.3), ap: .4, tall: { from: [[26.8, 1.8, 3.4], [27.15, .86, -.5], 54], to: [[29.0, 1.80, 1.15], [27.05, .82, -.42], 42] } },
      ],
    };
  },
};
