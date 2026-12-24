import { V, cues, sp, lin, mix, clamp, during, route, stroll, graze, rnd, gaze, H } from '../../../film/kit.js';
import { prop, person, look, low, handAt, shot } from '../stage.js';
import { boardHold, spark, holdHands, faceLight } from '../stage-de.js';
import { openGate } from '../../sin/stage-ab.js';
import { basinHold } from '../../peace/stage-cd.js';
import { marks } from '../../burnt/scenes/e.js';

// 進門後停下來看壇的地方
const STOP = 11.2;
const ramPath = route([14.7, -.15], [12.6, -.15], [STOP - .9, -.15]);
const dadPath = route([15.4, .87], [13.2, .8], [STOP, .85]);
const boyPath = route([15.9, 1.52], [13.8, 1.6], [STOP + .25, 1.55]);
// 查看公羊：羊側身朝南，祭司在北邊，父子在羊尾那一頭
const RAM = V(4.5, 0, .2);
// 灑血走的路
const EAST = [2.14, -.14];
// 一開始就在壇的東邊，往壇走兩步（鏡頭拍側面）
const walk = route([2.62, -.2], [2.38, -.17], EAST);
const FIRE = V(.76, 1.45, .08);

export default {
  id: 'd', name: '還要來會幕', light: 'day', bed: { wind: .22, fire: .16, bgm: .2 },
  build(D) {
    const q = cues(D, .7);
    q.say('n3', 4.3); q.say('v2', 3.0); q.say('n4', 1.2); q.say('v3', 3.4);
    const S = q.S, len = q.t, inspection = S.v2[0] - .7, blood = S.n4[0] - .2;
    const burn = blood + 2.9, meal = burn + 2.7, reflection = meal + 1.9, close = reflection + 3.9;
    const T1 = blood + 1.6;
    return {
      S, len, stops: q.stops, shade: [4.6, 1],
      sfx: [{ at: .4, n: 'steps', v: .34 }, { at: 2.4, n: 'steps', v: .24 }, { at: T1 + .12, n: 'splash', v: .34 }, { at: burn + 1.5, n: 'flare', v: .35 }],
      act(t, c, W) {
        const { dad, boy, ram, priest, priest2 } = W;
        const feed = sp(burn + 1.4, burn + 2.1, t);
        W.world.altar({ fire: .65 + .65 * feed * (1 - .5 * sp(reflection, len, t)), smoke: .75 + .4 * feed, up: .25 * feed + .3 * sp(reflection, reflection + 1.5, t) });
        if (t < inspection) {
          // 院門中間的簾子往兩旁收起，父子牽羊走進來；爸爸停下，看著壇
          openGate(W, -.95, 2.15);
          W.show(dad, boy, ram);
          stroll(dad.p, dadPath, 0, 3.7, t, { stride: .53, from: -H, to: -H - .05 });
          stroll(boy.p, boyPath, 0, 3.9, t, { stride: .4, from: -H, to: -H - .2 });
          dad.p.y = boy.p.y = 0;
          graze(ram, ramPath, 0, 3.6, t, { from: -H, to: -H });
          ram.nod = .055 * Math.sin(t * 2.2); ram.turn = .1 * Math.sin(t * 1.2); ram.pose(t);
          handAt(dad, 'L', dad.toWorld(V(.19, .92, .22)), .98, .82);
          const see = sp(3.5, 4.5, t);
          look(dad, ram.halter().lerp(V(0, 2.0, .4), see), t, undefined, .45);
          dad.p.look[1] = mix(Math.min(.2, dad.p.look[1]), -.04, see);
          dad.p.breath = Math.sin(t * 1.3) * (1 + .8 * during(4.4, 7.4, t, .8, 1));
          dad.p.lean = .05 * sp(5.2, 6.4, t); dad.p.bend = .08 * sp(5.6, 6.8, t);
          dad.p.look[1] += .2 * sp(6.2, 7.2, t);
          look(boy, V(dad.p.x, 1.5, dad.p.z).lerp(V(0, 1.4, 0), during(6.2, 8.2, t, .7, .6)), t);
          boy.p.breath = Math.sin(t * 1.8 + 1);
        } else if (t < blood) {
          // 祭司把公羊從頭看到尾，直起身，點頭
          W.show(dad, boy, ram, priest);
          ram.put(RAM.x, RAM.z, -H); ram.walk = 0; ram.nod = .03 * Math.sin(t * 1.1); ram.turn = .02 * Math.sin(t * .6); ram.pose(0);
          const a = inspection, check = sp(a + 1.0, a + 4.0, t), over = during(a + .1, a + 4.9, t, .8, .8);
          person(priest, V(mix(4.05, 4.9, check), 0, -.4), 0, t);
          priest.p.walk = check > 0 && check < 1 ? { phase: check * 2.4, stride: .36, amt: .5 * Math.sin(check * Math.PI) } : null;
          Object.assign(priest.p, { lean: .2 * over, bend: .34 * over, crouch: .12 * over });
          const spot = V(mix(3.95, 5.0, check), .8, .2);
          look(priest, spot.lerp(V(5.75, 1.45, -.2), sp(a + 4.5, a + 5.4, t)), t, undefined, .9);
          priest.p.look[1] += .2 * Math.sin((t - a - 5.3) * 5.4) * during(a + 5.3, a + 6.5, t, .3, .4);
          handAt(priest, 'L', V(mix(4.22, 4.85, check), .83, .05), during(a + .3, a + 4.3, t, .7, .7), .15, -.45);
          person(dad, V(5.75, 0, -.35), -1.2, t, 1); person(boy, V(5.7, 0, .3), -1.45, t, 3);
          boy.p.lean = .02 * Math.sin(t * 1.3);
          look(dad, V(mix(4.0, 4.9, check), 1.1, -.2), t); look(boy, V(mix(3.9, 4.9, check), .9, .1), t);
        } else if (t < burn) {
          // 祭司沿著壇走，把血灑在壇的側面
          W.show(priest);
          const P = priest, up = sp(T1 - 1.2, T1 - .7, t), wind = sp(T1 - .7, T1 - .25, t), go = sp(T1 - .22, T1 + .16, t), back = sp(T1 + .7, T1 + 1.5, t);
          const u = up * (1 - back), w = wind * (1 - go), s = go * (1 - back);
          person(P, V(2.62, 0, -.2), -H + .34, t);
          stroll(P.p, walk, blood, T1 - .6, t, { from: -H + .34, to: -H + .34, stride: .4 });
          Object.assign(P.p, { bend: .04 - .03 * w + .15 * s, lean: .05 * s, look: [0, .22 - .10 * u + .02 * s] });
          basinHold(W, P, P.toWorld(V(0, .98 + .09 * u - .05 * w + .09 * s, .335 - .06 * w + .17 * s)), { tilt: -.14 * w + .98 * s, level: 1 - .6 * sp(T1 - .1, T1 + .3, t) });
          marks(W, [lin(T1 + .34, T1 + 1.6, t) ** .7 * .9, 0, 0]);
          if (t > T1 - .02 && t < T1 + .85) {
            const from = P.toWorld(V(0, 1.24, .68)), mu = W.fx.drops.mesh.material.uniforms; mu.lit.value.set('#40110b'); mu.col.value.set('#230604');
            W.spray('drops', (n) => { const r = rnd(n, 3), k = (t - T1 - .04 - .30 * rnd(n, 7)) / (.36 + .10 * r), g = clamp(k); if (k <= 0 || k >= 1) return [0, -9, 0, 0, 0, 0]; const side = (rnd(n, 11) - .5) * .92, y = 1.06 + .20 * (rnd(n, 13) - .5), z = from.clone().add(P.vec(V(1, 0, 0)).multiplyScalar(side * .22)).lerp(V(1.129, y, .34 - side), g); z.y += .55 * g * (1 - g); return [z.x, z.y, z.z, .012 + .020 * r, .9, n]; }, t);
          }
        } else if (t < meal) {
          // 祭司端著板子站到壇邊，手伸出去，脂油和肥尾巴滑進火裡
          W.show(priest); marks(W, [.9, 0, 0]);
          const u = t - burn, near = sp(0, .9, u), out = sp(.5, 1.3, u), back = sp(2.1, 2.7, u);
          person(priest, V(mix(2.0, 1.62, near), 0, .1), -H, t);
          priest.p.walk = near > 0 && near < 1 ? { phase: near * 1.2, stride: .34, amt: Math.sin(near * Math.PI) } : null;
          priest.p.bend = .1 * out * (1 - back); priest.p.lean = .06 * out * (1 - back);
          const tilt = .42 * sp(1.15, 1.5, u) * (1 - back);
          const at = priest.toWorld(V(0, 1.16 + .27 * out * (1 - .6 * back), .3 + .15 * out * (1 - back)));
          boardHold(W, priest, at, tilt);
          const slide = sp(1.35, 1.9, u), gone = 1 - sp(2.0, 2.7, u);
          for (const [i, name, dz] of [[0, 'fattail', -.13], [1, 'suet', .14]]) {
            const start = at.clone().add(V(-.02, .03, dz)), end = FIRE.clone().add(V(0, .02, dz));
            const o = prop(W, name, start.lerp(end, slide));
            o.position.y += .07 * Math.sin(Math.PI * slide); o.rotation.y = -H; o.scale.setScalar((i ? .9 : 1) * gone);
          }
          look(priest, FIRE, t, undefined, .3); priest.p.look[1] = .3;
          for (let i = 0; i < 7; i++) spark(W, FIRE.clone().add(V((rnd(i, 2) - .5) * .34, -.02, (rnd(i, 5) - .5) * .5)), .3 * during(1.7, 2.9, u, .25, .5) * (.6 + rnd(i, 8)), i);
        } else if (t < reflection) {
          // 兩位祭司在院子裡坐著吃
          W.show(priest, priest2);
          const table = V(4.95, .0, -.75);
          prop(W, 'mat', table); prop(W, 'meatdish', table.clone().add(V(0, .02, .05)));
          prop(W, 'cake', table.clone().add(V(.42, .025, .0)));
          for (const [i, P, x, yaw] of [[0, priest, 4.35, .75], [1, priest2, 5.55, -.75]]) {
            person(P, V(x, 0, -1.15), yaw, t, i * 2); low(P, 1, .1); P.p.y = -.07;
            const eat = during(meal + .2 + i * .6, meal + 1.7 + i * .6, t, .55, .5), n = i ? 'L' : 'R', s = i ? 1 : -1;
            const food = P.toWorld(V(s * mix(.19, .17, eat), mix(.55, .72, eat), mix(.34, .3, eat)));
            prop(W, 'morsel', food, i);
            handAt(P, n, food.clone().add(V(0, -.025, 0)), 1, .63, .2);
            P.p.look = [-s * .35 * (1 - eat), .2 - .08 * eat];
            P.p.tilt = .04 * Math.sin(t * 7 + i * 2) * sp(meal + 1, meal + 1.4, t);
          }
        } else {
          // 煙往上，爸爸抬頭，肩膀慢慢放下來；孩子握住他的手
          W.show(dad, boy);
          person(dad, V(4.62, 0, 1.75), -.72, t);
          person(boy, V(4.1, 0, 1.5), -.55, t, 3);
          const relief = sp(reflection + 1.4, reflection + 4.6, t), up = sp(reflection + .4, reflection + 1.8, t);
          dad.p.bend = .14 * (1 - relief); dad.p.lean = .09 * (1 - relief);
          dad.p.look = [-.32, mix(.1, -.3, up)]; dad.p.breath = Math.sin(t * 1.2) * (1.6 - relief);
          const toDad = during(close + .5, len + 1, t, .8, .5);
          boy.p.look = [mix(-.25, .5, toDad), mix(.05, -.42, up)]; boy.p.tilt = .08 * toDad;
          holdHands(dad, boy, sp(reflection + 2.2, reflection + 3.4, t));
          faceLight(W, dad, 2.2 * sp(reflection + .4, reflection + 2, t), .35);
        }
      },
      late(t, c, W) { if (t < inspection) W.lead(c, W.ram, W.dad, 'L'); },
      shots: [
        // 院內往東看，三個人和羊迎面走進來
        shot(0, 4.7, [[8.0, 1.75, 3.7], [12.1, .85, .7], 36], [[8.0, 1.6, 3.4], [11.2, .9, .7], 34], [[6.6, 2.1, 4.3], [12.2, .8, .7], 48], [[6.8, 1.9, 3.9], [11.1, .8, .65], 43]),
        // 爸爸身後望向壇
        shot(4.7, inspection, [[14.1, 2.0, 3.2], [9.0, .75, .4], 42], [[13.7, 1.95, 2.9], [8.6, .8, .3], 40], [[14.15, 2.7, 2.3], [8.0, .5, .75], 50], [[13.95, 2.65, 2.2], [8.0, .5, .7], 48]),
        shot(inspection, blood, [[4.1, 1.35, 4.0], [4.3, .93, 0], 34], [[4.2, 1.3, 3.6], [4.38, .9, 0], 33], [[4.5, 1.8, 5.4], [4.72, .9, 0], 42], [[4.5, 1.75, 5.1], [4.72, .9, 0], 41]),
        shot(blood, burn, [[3.6, 2.25, 3.4], [1.55, 1.0, .05], 33], [[3.35, 2.15, 3.15], [1.5, 1.02, 0], 31], [[4.1, 2.6, 4.4], [1.65, .95, .05], 42], [[3.85, 2.5, 4.2], [1.6, .97, 0], 40]),
        shot(burn, meal, [[1.9, 2.3, 3.0], [1.15, 1.38, .1], 33], [[1.7, 2.25, 2.75], [1.05, 1.42, .1], 31], [[2.1, 2.6, 4.2], [1.2, 1.3, .1], 40], [[1.9, 2.5, 3.95], [1.15, 1.35, .1], 38]),
        shot(meal, reflection, [[4.95, 1.35, 2.2], [4.95, .66, -1.0], 33], [[4.95, 1.3, 2.0], [4.95, .66, -1.0], 32], [[4.95, 1.7, 3.8], [4.95, .65, -1.0], 37]),
        // 仰角：壇上的煙和抬頭的父子
        shot(reflection, close, [[2.0, .75, 6.3], [2.9, 1.65, .5], 42], [[2.2, .7, 6.0], [3.0, 1.75, .6], 42], [[2.6, .65, 7.4], [3.6, 1.9, .5], 52], [[2.7, .65, 7.2], [3.7, 1.95, .6], 52]),
        shot(close, len, [[2.3, 1.3, 4.45], [3.75, 1.13, 1.8], 34], [[2.5, 1.28, 4.15], [3.9, 1.13, 1.8], 33], [[1.75, 1.35, 5.25], [4.35, 1.05, 1.65], 37], [[1.9, 1.35, 5.05], [4.35, 1.07, 1.65], 36]),
      ],
    };
  },
};
