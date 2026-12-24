import { V, cues, sp, mix, during, held } from '../../../film/kit.js';
import { camp, local, HOME_YAW, prop, person, look, low, handAt, transfer, shot } from '../stage.js';
import { sacks, blanket } from '../stage-ab.js';

// 三個人都在帳棚頂下面（local z 1.3 以內），背景是帳棚後面的布。
const A = local(.34, 0, .62), B = local(1.22, 0, .76), NEAR = local(1.12, 0, .74);
const M = local(-.98, 0, .95), BED_MOM = local(-1.0, .025, .2);
const BED_BOY = local(1.62, .025, .35), FEET = local(1.62, 0, -.34);
const LAMP = local(1.28, .025, 1.5);
const CORNER = local(-.02, .11, 1.16), CENTER = local(.8, .11, 1.04);
const GLOW = 2.45, LIFT = .44;

export default {
  id: 'b', name: '睡不著', light: 'night', bed: { bgm: 0, wind: .075, fire: .08 },
  build(D) {
    const q = cues(D, .7);
    q.say('n1', 4.2); q.say('f1', 1.65); q.say('b2', 1.2); q.say('f2', 3.0);
    const S = q.S, len = q.t, inside = 4.6;
    // 爸爸近景（孩子在鏡頭外）的時候把他換成坐好的樣子，不演躺著爬起來
    const back = S.f1[0] - .2;
    const shift = S.b2[1] - .3, reach = S.f2[0] + .45, down = reach + 1.9;
    const L = (x, y, z) => local(x, y, z).toArray();
    return {
      S, len, stops: q.stops, shade: [30, -4],
      sfx: [{ at: inside + .7, n: 'cloth', v: .12 }, { at: shift, n: 'cloth', v: .17 }, { at: reach + .6, n: 'cloth', v: .19 }],
      act(t, c, W) {
        camp(W, true);
        prop(W, 'hearth', local(3.7, 0, 3.1)); // 和上一段一樣
        const { dad, boy, mom } = W;
        W.show(dad, boy, mom);
        prop(W, 'bedding', BED_MOM, 0, HOME_YAW + Math.PI / 2).getObjectByName('bedding_b').visible = false;
        prop(W, 'bedding', BED_BOY, 1, HOME_YAW + Math.PI / 2).getObjectByName('bedding_b').visible = false;
        // 一盞小燈：光源抬高、調弱，近處暖、遠處暗。
        const flame = W.lamp(0, LAMP, HOME_YAW + .45, GLOW, LIFT);
        flame.scale.setScalar(1.25);
        // ── 爸爸 ──
        const confess = sp(S.f1[0] + D.f1 * .5, S.f1[0] + D.f1 * .5 + .8, t);
        const see = sp(reach - .2, reach + .5, t), quiet = sp(down + .2, down + 1.1, t);
        person(dad, A, HOME_YAW + .2 + .28 * confess, t);
        low(dad, 1, .1); dad.p.y = -.07; dad.p.lean = .05;
        const sackEye = CORNER.clone().setY(.15);
        const boyEye = V(boy.p.x || B.x, .86, boy.p.z || B.z);
        look(dad, sackEye.clone().lerp(B.clone().setY(.9), confess).lerp(CENTER, see * (1 - quiet)), t, S.f1, .75);
        dad.p.look[1] = mix(Math.min(dad.p.look[1], .34), Math.min(dad.p.look[1], .2), confess);
        dad.p.look[1] += .12 * during(inside, back, t, .7, .6);
        dad.p.look[1] += .1 * during(S.b2[0], S.f2[0], t, .4, .5);
        dad.p.tilt = -.06 * (1 - confess);
        dad.p.breath += .5 * during(S.b2[1], reach, t, .5, .4) * Math.sin((t - S.b2[1]) * 2.2);
        for (const [n, s] of [['L', 1], ['R', -1]]) {
          const at = dad.toWorld(V(s * .13, .33 + .008 * Math.sin(t * 1.3), .19));
          handAt(dad, n, at, 1, .24, -.4);
        }
        // ── 媽媽側躺睡著 ──
        person(mom, M, HOME_YAW + Math.PI / 2, t, 2);
        mom.p.y = .2;
        mom.p.breath *= .5;
        mom.p.look = [-.05, .2]; mom.p.tilt = .14; mom.p.bend = .1;
        handAt(mom, 'L', mom.toWorld(V(.1, 1.1 + .006 * Math.sin(t * 1.5), .2)), .9, .38, -.25);
        handAt(mom, 'R', mom.toWorld(V(-.05, 1.34, .18)), .95, .32, .5);
        // ── 孩子：前面仰躺著睡，換鏡頭以後已經跪坐好 ──
        const asleep = t < back, closer = sp(shift, shift + 1.1, t);
        if (asleep) {
          person(boy, FEET.clone().setY(.12), HOME_YAW + Math.PI, t, 4);
          boy.p.breath *= .5;
          boy.p.look = [.5, .1];
        } else {
          person(boy, B.clone().lerp(NEAR, closer), HOME_YAW - .62 - .2 * closer, t, 4);
          low(boy, .96, .12);
          boy.p.y = -.06;
          boy.p.lean = .06 + .09 * closer;
          boy.p.roll = -.12 * closer * (1 - .4 * see);
          for (const [n, s] of [['L', 1], ['R', -1]]) handAt(boy, n, boy.toWorld(V(s * .1, .26, .15)), 1, .22, -.45);
        }
        // ── 麥袋：爸爸伸手拉到燈下，放在兩人中間 ──
        const k = sp(reach, down, t);
        const row = transfer(CORNER, CENTER, t, reach, down, .02);
        sacks(W, row, 1, HOME_YAW + Math.PI + .35).scale.setScalar(1.12);
        const grip = held(reach, down, t, .65, .5);
        if (grip > 0) {
          handAt(dad, 'R', row.clone().add(V(0, .015, 0)), grip, .8, -.45);
          dad.p.bend += .26 * grip; dad.p.lean += .2 * grip;
        }
        const touch = during(inside + .45, back - .35, t, .8, .65);
        if (touch > 0) {
          const pat = .012 * Math.sin((t - inside) * 4) * during(inside + 1.3, back - 1, t, .3, .3);
          handAt(dad, 'R', CORNER.clone().add(V(pat, .05, .05)), touch, .35, -.55);
          dad.p.bend += .24 * touch; dad.p.lean += .18 * touch;
        }
        // 承認的時候，另一隻手在膝上握緊又鬆開。
        const remorse = during(S.f1[0] - .4, S.f1[1] + .7, t, .6, .6);
        dad.p.curl.L = mix(.24, .75, remorse);
        dad.p.breath *= 1 - .3 * remorse;
        if (!asleep) {
          look(boy, V(dad.p.x, .98, dad.p.z).lerp(row, see * (1 - quiet)), t, S.b2, .7);
          boy.p.tilt = mix(-.12, -.05, quiet);
        }
        // ── 毯子 ──
        blanket(W, 0, local(-.96, 0, -.32), local(-.96, 0, 1.12), 1 + .03 * Math.sin(t * 1.5));
        if (asleep) blanket(W, 1, local(1.62, 0, .5), local(1.63, 0, -.56), 1, true);
        else blanket(W, 1, local(1.68, 0, .3), local(1.7, 0, -.56), 0, true); // 掀開了，攤在旁邊的蓆子上
      },
      late(t, c, W) {
        // 睡姿不改骨架資料，讀者拖回之前的時間也會重算。
        W.mom.root.rotateZ(-Math.PI / 2);
        W.mom.root.updateMatrixWorld(true);
        if (t < back) {
          W.boy.root.rotateX(-Math.PI / 2);
          W.boy.root.updateMatrixWorld(true);
        }
      },
      shots: [
        // 外面的夜景慢慢推近，看得到媽媽和孩子睡著、爸爸坐著
        shot(0, inside, [L(-3.2, 2.7, 7.3), L(0, .75, .4), 39], [L(.7, 1.0, 4.9), L(.35, .55, .45), 42], [L(-2.6, 3, 8.4), L(0, .78, .4), 51], [L(.8, 1.05, 6.2), L(.35, .6, .45), 52]),
        // 這個近景看不到孩子的蓆子；切回去時他已經坐好了
        shot(inside, back, [L(1.48, 1.05, 2.08), L(-.04, .53, .95), 43], [L(1.4, 1.0, 1.97), L(-.04, .51, .97), 42], [L(1.4, 1.02, 2.12), L(.24, .52, .84), 57], [L(1.34, .98, 2.04), L(.23, .5, .86), 56]),
        shot(back, S.f2[0] - .1, [L(1.05, .9, 3.45), L(.74, .63, .7), 30], [L(.98, .88, 3.2), L(.74, .63, .7), 30], [L(1.1, .95, 4.1), L(.76, .62, .7), 39], [L(1.05, .92, 3.9), L(.76, .62, .7), 38]),
        shot(S.f2[0] - .1, len, [L(.95, 1.2, 3.4), L(.68, .4, .95), 35], [L(.85, 1.12, 3.15), L(.7, .4, .95), 35], [L(1.0, 1.25, 4.2), L(.68, .4, .95), 43], [L(.92, 1.18, 4.0), L(.68, .4, .95), 42]),
      ],
    };
  },
};
