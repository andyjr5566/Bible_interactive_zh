// b 洗：會幕門口站著一排人和百姓；摩西用小瓦杓舀水，倒在亞倫合起來的手上。
import { V, cues, sp, lin, rnd, held } from '../../../film/kit.js';
import { person, look, hand, turn, shot, crowd, row, LAVER, EAST, WEST } from '../stage.js';

const MOSES = V(-6.05, 0, .2), DIP = WEST, POUR = 1.05;
const f = (yaw) => V(Math.sin(yaw), 0, Math.cos(yaw));
// 亞倫合著手的地方：摩西前面 .48
const CUP = MOSES.clone().addScaledVector(f(POUR), .48).setY(1.02);
const AARON = CUP.clone().addScaledVector(f(-Math.PI / 3), -.34).setY(0);
const SONS = [[-4.3, -.15], [-3.7, .5], [-3.05, -.1], [-2.45, .5]];
export default {
  id: 'b', name: '洗', light: 'morning', join: true, bed: { wind: .2, fire: .05 },
  build(D) {
    const q = cues(D, .9); q.say('n1', .9); const wash = q.t - .4; q.say('v1', .3); q.wait(2.2, 'still');
    const S = q.S, len = q.t, pan = 4.1, near = wash + 5.0;
    return {
      S, len, stops: q.stops, shade: () => [-9, 0],
      sfx: [{ at: wash + 2.9, n: 'pour', v: .5 }],
      act(t, c, W) {
        W.ordFlash(1 - sp(0, 1.4, t));
        W.manualFire(0, 0); // 這一天早上壇還沒開始用
        if (t < wash) {
          row(W, c); crowd(W, c);
          const { aaron, moses, sons } = W;
          look(moses, V(-10.2, 1.4, 1.8 * Math.sin(t * .35)), c);
          look(aaron, V(-11.0, 1.4, .5), c);
          return;
        }
        const { moses, aaron, sons } = W; W.show(moses, aaron, ...sons);
        crowd(W, c, { north: true, south: true });
        const u = t - wash;
        // 舀水 0.3～1.1，起身 1.1～1.7，轉身 1.6～2.6，遞過去、倒 2.6～5.4
        const dip = sp(.15, .85, u) * (1 - sp(1.05, 1.7, u)), out = sp(2.2, 2.9, u) * (1 - sp(5.7, 6.4, u)), tip = sp(2.75, 3.35, u) * (1 - sp(5.3, 5.9, u));
        person(moses, MOSES, DIP, c, 1); if (u > 1.5) turn(moses.p, DIP, POUR, lin(1.55, 2.45, u));
        Object.assign(moses.p, { crouch: .2 * dip, lean: .42 * dip, bend: .3 * dip });
        const rest = moses.toWorld(V(-.17, 1.08, .3)), scoop = moses.toWorld(V(-.1, .97, .47)), give = CUP.clone().addScaledVector(f(POUR), -.12).setY(1.25);
        const at = rest.clone().lerp(scoop, dip).lerp(give, out);
        hand(moses, 'R', at, 1, .72);
        const pot = W.prop('manual_dipper'); pot.position.copy(at).addScaledVector(f(moses.p.yaw), .025); pot.position.y += .012;
        pot.rotation.set(0, moses.p.yaw - Math.PI / 2, -.95 * tip, 'YXZ');
        W.part(pot, 'dipper_w').visible = u > .85 && u < 4.9;
        // 亞倫兩手併攏接水，接完輕輕搓一搓
        person(aaron, AARON, -Math.PI / 3, c, 2);
        const rub = sp(5.2, 5.6, u) * Math.sin(u * 6);
        for (const [n, s] of [['L', 1], ['R', -1]]) hand(aaron, n, CUP.clone().add(aaron.vec(V(1, 0, 0)).multiplyScalar(s * (.052 + .008 * rub))).add(aaron.vec(V(0, 0, 1)).multiplyScalar(s * .018 * rub)), 1, .28, true);
        look(aaron, u < 2.4 ? V(MOSES.x, 1.4, MOSES.z) : CUP, c); aaron.p.look[1] = Math.min(.4, aaron.p.look[1]);
        look(moses, u < 1.6 ? V(-6.7, .9, .25) : CUP, c); moses.p.look[1] = Math.min(.3, moses.p.look[1]);
        sons.forEach((p, i) => { person(p, V(SONS[i][0], 0, SONS[i][1]), -1.05, c, i + 3); look(p, CUP, c); p.p.look[1] *= .6; });
        const flow = sp(3.0, 3.4, u) * (1 - sp(5.0, 5.6, u)), drip = sp(3.2, 3.8, u) * (1 - sp(6.0, 7.2, u));
        if (flow > .01 || drip > .01) {
          const lip = pot.position.clone().add(V(.165, .0, 0).applyQuaternion(pot.quaternion));
          W.spray('water', (i) => {
            const k = (u * 1.9 + rnd(i, 1)) % 1;
            if (i < 30) { const p = lip.clone().lerp(CUP, k); p.y = lip.y + (CUP.y + .02 - lip.y) * k * k; return [p.x + .008 * (rnd(i, 2) - .5), p.y, p.z + .008 * (rnd(i, 3) - .5), .013 + .006 * rnd(i, 4), flow * .95, 0]; }
            const s = i % 2 ? 1 : -1, x = CUP.x + .06 * s * (.6 + rnd(i, 5)) + .05 * k * s, z = CUP.z + .08 * (rnd(i, 6) - .5) + .05 * k;
            return [x, Math.max(.01, CUP.y - .03 - (CUP.y - .03) * k * k), z, k > .96 ? .024 : .011, drip * .85, 0];
          }, u);
        }
      },
      shots: [
        shot(0, pan, [[-6.9, 2.45, 1.15], [-11.9, .9, 0], 33], [[-7.3, 2.32, .85], [-11.9, .92, 0], 32], [[-7.6, 2.4, 4.1], [-11.9, .82, .5], 57], [[-7.9, 2.3, 3.9], [-11.9, .84, .45], 56]),
        shot(pan, wash, [[-7.9, 1.6, .9], [-10.9, 1.25, 4.6], 30], [[-8.35, 1.52, 1.35], [-10.1, 1.32, 3.35], 25], [[-7.6, 1.65, .5], [-10.8, 1.15, 4.6], 40], [[-8.0, 1.55, 1.0], [-10.1, 1.22, 3.35], 33]),
        shot(wash, near, [[-5.7, 1.62, 4.3], [-6.15, 1.02, .3], 30], [[-5.65, 1.6, 4.05], [-6.1, 1.04, .3], 29], [[-5.55, 1.75, 4.9], [-5.9, .85, .3], 40], [[-5.55, 1.72, 4.7], [-5.85, .88, .3], 39]),
        shot(near, len, [[-5.35, 1.45, 2.55], [-5.65, 1.2, .35], 35], [[-5.35, 1.43, 2.4], [-5.62, 1.2, .35], 34], [[-5.3, 1.55, 2.9], [-5.6, 1.0, .35], 38], [[-5.3, 1.52, 2.75], [-5.58, 1.0, .35], 37]),
      ],
    };
  },
};
