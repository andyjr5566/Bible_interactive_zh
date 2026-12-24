import { V, cues, sp, lin, mix, during, route, stroll } from '../../../film/kit.js';
import { prop, person, look, low, hand, arc, shot, steam } from '../stage.js';
import { water, shine, shatter, soot, deepen, embers } from '../stage-cd.js';
import { stream } from '../../grain/scenes/a.js';

// 煮肉的兩口鍋在院子北邊
const CLAY = V(-5.2, 0, -7.6), BRONZE = V(-5.82, 0, -7.86);
// 刷鍋的祭司蹲在洗濯盆東邊
const SCRUB = V(-5.45, 0, -1.25), SYAW = 1.35;
// 打碎瓦鍋的地方靠近北面布幔
const STAND = V(-3.6, 0, -9.75), QYAW = .42;
const front = (p, yaw, x, y, z) => V(x, y, z).applyAxisAngle(V(0, 1, 0), yaw).add(p);
const BREAK = front(STAND, QYAW, 0, 0, .38);
const DAD = V(-2.2, 0, -10.45), BOY = V(-2.72, 0, -10.0);
// 銅鍋墊在一塊石頭上，手才搆得到鍋裡，鍋子也不會碰到衣襬
const POT = front(SCRUB, SYAW, 0, .09, .55), JAR = front(SCRUB, SYAW, -.45, 0, .42);
const toward = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);

export default {
  id: 'd', name: '打碎的鍋', light: 'day', bed: { fire: .1, wind: .15 },
  build(D) {
    const q = cues(D, 1.0); q.say('n3', 1.1); q.say('v3', 1.1); q.say('b2', .7); q.say('f2', 1.8);
    const S = q.S, len = q.t;
    const wash = S.n3[0] + D.n3 * .45, pour = wash + 2.75, smash = S.v3[0] - .35;
    const impact = S.v3[0] + D.v3 * .74, drop = impact - .42, react = S.b2[0] - .15;
    const walk = route([STAND.x - 1.15, STAND.z - .12], [STAND.x - .5, STAND.z - .1], [STAND.x, STAND.z]);
    return {
      S, len, stops: q.stops, shade: () => [-4.5, -7],
      sfx: [{ at: wash + .5, n: 'cloth', v: .3 }, { at: wash + 1.7, n: 'cloth', v: .28 }, { at: pour, n: 'splash', v: .35 }, { at: smash + .2, n: 'steps', v: .22 }, { at: impact, n: 'thud', v: .65 }],
      act(t, c, W) {
        const { priest: P, priest2: Q, dad, boy } = W; W.manualFire(.64, .5);
        if (t >= wash && t < smash) W.world.hide('basin', 'laver', 'water');   // 洗濯盆就在旁邊，會擋在鏡頭前面
        embers(prop(W, 'potstones', CLAY), c); prop(W, 'potstones', BRONZE, 1, .35);
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .3; W.manualFlame(CLAY.clone().add(V(.125 * Math.cos(a), .035, .125 * Math.sin(a))), .13 + .03 * (i % 2), i); }

        if (t < wash) {
          // —— 瓦鍋裡煮著肉，銅鍋在旁邊 ——
          soot(prop(W, 'claypot', CLAY.clone().setY(.15)));
          const soup = prop(W, 'potsoup', CLAY.clone().setY(.385 + .003 * Math.sin(c * 7))); deepen(soup); soup.rotation.y = .04 * Math.sin(c * 1.3);
          steam(W, CLAY.clone().setY(.42), c);
          shine(W, prop(W, 'bronzepot', BRONZE.clone().setY(.15)), 0);
          return;
        }
        if (t < smash) {
          // —— 刷銅鍋，舀水沖乾淨 ——
          W.show(P);
          const clean = .25 * sp(wash, pour, t) + .75 * sp(pour + .2, pour + 1.3, t);
          const pot = prop(W, 'bronzepot', POT.clone(), 0, SYAW); shine(W, pot, clean);
          person(P, SCRUB, SYAW, c, 2); low(P, .93, .27);
          prop(W, 'potstones', V(POT.x, -.04, POT.z), 3, .8).scale.set(.8, .75, .8);

          // 草刷握在右手，在鍋裡一圈一圈轉；左手扶著鍋口
          const rubbing = 1 - sp(pour - 1.15, pour - .8, t), ang = (t - wash) * 6.2;
          const rest = front(SCRUB, SYAW, -.27, .06, .24);
          const inPot = POT.clone().add(V(.085 * Math.cos(ang), .26 + .008 * Math.sin(ang * 2), .085 * Math.sin(ang)));
          const away = sp(pour - 1.15, pour - .7, t);
          const brushAt = arc(inPot, rest, away, .12);
          const brush = prop(W, 'scourer', brushAt); brush.rotation.set(.25 * Math.sin(ang) * rubbing, 0, .25 * Math.cos(ang) * rubbing + 1.45 * away);
          hand(P, 'L', front(POT, SYAW, .19, .245, -.04), 1, .5);

          // 右手放下草刷，拿起瓦杓在水罐裡舀水，沖進鍋裡
          prop(W, 'claypot', JAR, 2, .6).scale.setScalar(.82);
          water(W, 'jar', JAR.clone().setY(.19), .098);
          const jarTop = JAR.clone().add(V(0, .25, 0)), over = front(POT, SYAW, -.17, .42, -.03);
          const lift = sp(pour - .25, pour + .15, t), back = sp(pour + 1.45, pour + 2.0, t);
          const at = arc(arc(jarTop, over, lift, .1), jarTop, back, .08);
          const tip = during(pour + .1, pour + 1.35, t, .35, .3);
          const yaw = toward(JAR, POT) - Math.PI / 2;
          const dip = prop(W, 'dipper', at); dip.rotation.set(0, yaw, -1.0 * tip, 'YXZ');
          const full = W.part(dip, 'dipper_w'); if (full) full.visible = t > pour - .3 && t < pour + .95;
          const use = sp(pour - .65, pour - .27, t);
          if (t < pour - .65) hand(P, 'R', brushAt.clone().add(V(0, .085, 0)), 1, .85);
          else hand(P, 'R', brushAt.clone().add(V(0, .085, 0)).lerp(at, use), 1, .8);
          if (t > pour + .3 && t < pour + 1.3) {
            const lip = dip.localToWorld(V(.16, -.005, 0));
            stream(W, 'rinse', lip, POT.clone().add(V(0, .08, 0)), .016, '#9fd4e0');
          }
          if (t > pour + .4) water(W, 'inpot', POT.clone().setY(POT.y + .07 + .05 * sp(pour + .4, pour + 1.3, t)), .12 + .02 * sp(pour + .4, pour + 1.3, t));
          look(P, POT.clone().setY(.42), c);
          P.p.look[1] = Math.min(P.p.look[1], .34);
          P.p.look[0] += .06 * Math.sin(ang * .5) * rubbing;
          return;
        }
        // —— 打碎瓦鍋 ——
        W.show(Q, dad, boy);
        person(Q, V(STAND.x - 1.15, 0, STAND.z - .12), QYAW, c, 3);
        stroll(Q.p, walk, smash - .7, smash + .75, t, { to: QYAW, stride: .44 });
        const up = sp(smash + .7, drop - .25, t);
        const carry = Q.toWorld(V(0, mix(.84, 1.13, up), mix(.33, .38, up)));
        if (t < drop) soot(prop(W, 'claypot', carry, 0, Q.p.yaw));
        else if (t < impact) {
          const fall = lin(drop, impact, t), from = front(STAND, QYAW, 0, 1.13, .38);
          const pot = prop(W, 'claypot', V(from.x, mix(from.y, 0, fall * fall), from.z), 0, QYAW); soot(pot); pot.rotation.z = .16 * fall;
        } else shatter(W, BREAK, t - impact, STAND.clone().sub(BREAK));
        // 兩手從鍋子兩邊扶著；放手時往外張開一點，再慢慢垂下
        const open = sp(drop - .05, drop + .2, t), grip = 1 - sp(drop + .35, drop + 1.1, t);
        const held = t < drop ? carry : front(STAND, QYAW, 0, 1.13, .38);
        for (const [n, s] of [['L', 1], ['R', -1]]) hand(Q, n, held.clone().add(V(s * (.19 + .09 * open), .13, -.02).applyAxisAngle(V(0, 1, 0), Q.p.yaw)), grip, .35 - .2 * open);
        // 換到下一鏡時，祭司已經退後半步、蹲下來看碎片
        if (t >= react) { const back = front(STAND, QYAW, 0, 0, -.45); Q.p.x = back.x; Q.p.z = back.z; low(Q, .95, .12); }
        look(Q, t < drop ? carry : BREAK, c);
        Q.p.look[1] = Math.min(Q.p.look[1], .42);

        // 父子站在旁邊：孩子嚇一跳，再低頭看碎片；爸爸蹲下來，手放在他肩上
        const startle = during(impact, impact + 1.3, t, .14, .7), comfort = sp(react - .6, react + .8, t);
        const boyAt = BOY.clone().add(V(.09 * startle, 0, -.06 * startle));
        const up2 = sp(S.f2[0] + .2, S.f2[0] + 1.0, t);
        person(boy, boyAt, mix(toward(BOY, BREAK), -.55, sp(react, react + .8, t)), c, 1);
        boy.p.bend = -.12 * startle; boy.p.crouch = .1 * startle;
        for (const [n, s] of [['L', 1], ['R', -1]]) if (startle > 0) hand(boy, n, boy.toWorld(V(s * .11, .72, .17)), startle, .6);
        const dadYaw = mix(toward(DAD, BREAK), toward(DAD, BOY) + .35, sp(react, react + 1, t));
        person(dad, DAD, dadYaw, c);
        low(dad, comfort * .9, .1); dad.p.lean *= .5;
        const eye = t < impact ? carry : BREAK.clone();
        look(boy, eye.lerp(DAD.clone().setY(1.05), up2), t, S.b2);
        boy.p.look[1] = Math.min(boy.p.look[1], .38) - .2 * startle;
        look(dad, t < react ? eye : BOY.clone().setY(.95), t, S.f2);
        dad.p.look[1] = Math.min(dad.p.look[1], .22) + (t > S.f2[0] ? .06 * Math.sin((t - S.f2[0]) * 4.4) * during(S.f2[0], S.f2[1], t) : 0);
        hand(dad, 'L', boy.toWorld(V(.13, .79, -.05)), sp(react + .9, react + 1.9, t), .25);
      },
      shots: [
        shot(0, wash,
          [[-4.42, 1.3, -6.5], [-5.43, .13, -7.62], 33], [[-4.55, 1.2, -6.66], [-5.44, .13, -7.63], 33],
          [[-4.2, 1.95, -5.9], [-5.46, .14, -7.66], 40], [[-4.35, 1.85, -6.05], [-5.46, .14, -7.66], 40]),
        shot(wash, smash,
          [[-3.75, 1.38, .18], [-5.04, .38, -1.25], 39], [[-3.86, 1.3, .02], [-5.06, .37, -1.25], 37],
          [[-3.4, 1.95, .65], [-5.02, .34, -1.22], 41], [[-3.52, 1.86, .48], [-5.04, .32, -1.22], 39]),
        shot(smash, react,
          [[-1.9, 1.45, -6.9], [-3.4, .68, -9.75], 44], [[-2.05, 1.4, -7.1], [-3.42, .64, -9.73], 43],
          [[-1.6, 1.85, -6.2], [-2.95, .58, -9.85], 54], [[-1.75, 1.75, -6.45], [-2.98, .55, -9.85], 53]),
        shot(react, len,
          [[-2.5, 1.8, -6.9], [-2.95, .24, -9.85], 39], [[-2.52, 1.7, -7.15], [-2.9, .28, -9.85], 38],
          [[-2.75, 2.1, -6.5], [-2.98, .1, -9.8], 47], [[-2.75, 2.0, -6.7], [-2.93, .12, -9.82], 46]),
      ],
    };
  },
};
