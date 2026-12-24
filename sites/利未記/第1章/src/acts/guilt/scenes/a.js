import { V, cues, sp, mix, during, held, route, stroll, pace, H } from '../../../film/kit.js';
import { camp, local, HOME_YAW, prop, person, look, low, handAt, transfer, shot } from '../stage.js';
import { sacks } from '../stage-ab.js';

// 鄰居沿著帳棚前面走；袋子掛在他靠鏡頭的左側。
const outgoing = route([31.0, -1.65], [29, -1.65], [25.4, -1.65]);
const T_DROP = 2.3, WALK = [.1, 4.9];
const at = (() => { const [d] = pace(outgoing.L, ...WALK, T_DROP); const [x, z] = outgoing.at(d); return V(x, 0, z); })();
const DROP = V(at.x - .06, .1, -1.33);          // 繩圈落地的地方
const PICK = V(DROP.x + .02, 0, DROP.z - .40);  // 爸爸蹲的位置
// 麥袋藏在門口布幔後面，靠右邊露出一角。
const FLAP = local(.92, 1.18, 2.22), HIDDEN = local(1.36, .1, 2.04);
const PUT = local(1.84, 0, 2.32), STAND = local(.78, 0, 2.66), PULL = local(1.03, 0, 2.6);
const ASK = local(-.16, 0, 2.86), CHILD = local(2.12, 0, 2.56);
const PUT_YAW = Math.atan2(HIDDEN.x - PUT.x, HIDDEN.z - PUT.z);
const DAD_FACE = HOME_YAW - H + .5, MAN_FACE = HOME_YAW + H - .5;
const xz = (v) => [v.x, v.z];
const door = local(2.2, 0, 3.2);
const pickup = route(xz(door), xz(local(.9, 0, 3.5)), xz(PICK));
const hide = route(xz(PICK), xz(local(1.0, 0, 3.55)), xz(PUT));
const toStand = route(xz(PUT), xz(local(1.3, 0, 2.72)), xz(STAND));
const toPull = route(xz(STAND), xz(PULL));
const returns = route(xz(local(-3.7, 0, 3.45)), xz(local(-1.6, 0, 3.0)), xz(ASK));
const leave = route(xz(ASK), xz(local(-1.6, 0, 3.2)), xz(local(-4.2, 0, 3.9)));

export default {
  id: 'a', name: '掉了五袋', light: 'day', bed: { wind: .23, fire: .02, bgm: .16 },
  build(D) {
    const q = cues(D, .7);
    q.say('a1', 7.1);
    const ask = q.t;
    q.say('a2', 3.1);
    q.say('b1', 3.1);
    const S = q.S, len = q.t, crouch = 6.0, lift = 7.4, carry = 9.45;
    // 爸爸先藏好、站起來轉過身，鄰居才從畫面外走進來
    const arrive = 11.4, put = 11.45, stand = 12.45, enter = 13.0, cut = 11.4;
    const question = enter + 1.85, shake = S.a2[1] + .3, gone = shake + 1.35, cover = S.b1[1] + .2, turn = gone + .2;
    const L = (x, y, z) => local(x, y, z).toArray();
    const W3 = (x, y, z) => [DROP.x + x, y, DROP.z + z];
    return {
      S, len, stops: q.stops, shade: [29, -2],
      sfx: [{ at: .5, n: 'steps', v: .25 }, { at: T_DROP + .45, n: 'thud', v: .23 }, { at: 4.4, n: 'steps', v: .24 }, { at: lift, n: 'cloth', v: .22 }, { at: carry, n: 'steps', v: .25 }, { at: cover, n: 'cloth', v: .25 }],
      act(t, c, W) {
        camp(W, true);
        prop(W, 'hearth', local(3.7, 0, 3.1)); // 火塘挪開，門口留給這場戲
        const { dad, man, boy } = W;
        const A = dad.p, M = man.p;
        // ── 鄰居 ──
        const out = t < 4.6, back = t >= enter && t < gone + 4.2;
        let bags = DROP.clone(), flat = 1, yaw = Math.PI;
        if (out || back) {
          W.show(man);
          if (out) stroll(M, outgoing, ...WALK, t, { stride: .48, from: -H, to: -H });
          else if (t < gone) stroll(M, returns, enter, question + .4, t, { stride: .46, to: MAN_FACE });
          else stroll(M, leave, gone + .25, gone + 4.8, t, { stride: .46, from: MAN_FACE });
          M.breath = Math.sin(t * 1.6);
          if (out) {
            const bundle = prop(W, 'bundle', man.toWorld(V(0, 1.15, -.31)), 0, M.yaw + Math.PI);
            bundle.rotation.z = .04 * Math.sin((M.walk?.phase ?? 0) * Math.PI);
            handAt(man, 'R', man.toWorld(V(-.15, 1.22, .15)), 1, .7);
            M.look = [.1, .06];
          } else if (t < gone) {
            const asking = during(question, shake + .55, t, .6, .5);
            for (const [n, s] of [['L', 1], ['R', -1]]) {
              // 兩手比出一小袋的寬度，大小跟地上的袋子相同。
              const width = .085 + .03 * Math.sin((t - question) * 3.2);
              handAt(man, n, man.toWorld(V(s * width, 1.03, .34)), asking, .24);
            }
            look(man, STAND.clone().setY(1.45), t, [question, question + 1.8], .5);
            M.tilt = -.07 * during(question, shake, t, .6, .5);
            M.look[1] += .14 * during(shake + .5, gone + .2, t, .3, .2); // 有點失望
          } else M.look = [0, .16];
        }
        // ── 麥袋 ──
        if (t < T_DROP + .5) {
          const hang = man.toWorld(V(.3, mix(1.14, .9, sp(T_DROP - .5, T_DROP, t)), -.17));
          const fall = sp(T_DROP, T_DROP + .5, t);
          const [d] = pace(outgoing.L, ...WALK, T_DROP), [x, z] = outgoing.at(d);
          const from = V(x + .1, .9, z + .34);
          bags = t < T_DROP ? hang : from.lerp(DROP, fall * fall);
          flat = fall; yaw = mix(-H, Math.PI, fall);
        }
        // ── 爸爸 ──
        if (t >= 4.0) {
          W.show(dad);
          if (t < carry) stroll(A, pickup, 4.0, 6.2, t, { stride: .46, to: 0 });
          else if (t < stand) stroll(A, hide, carry + .2, arrive, t, { stride: .46, from: 0, to: PUT_YAW });
          else if (t < turn) stroll(A, toStand, stand, stand + 1.2, t, { stride: .42, from: PUT_YAW, to: DAD_FACE });
          else {
            stroll(A, toPull, turn, turn + 2.2, t, { stride: .34 });
            A.yaw = mix(DAD_FACE, HOME_YAW + H - .65, sp(turn, turn + 2.3, t)); // 慢慢轉身，裙子才不會甩開
          }
          A.y = 0; A.breath = Math.sin(t * 1.38);
          const down = during(crouch, carry + .1, t, .8, .7);
          low(dad, down, .34);
          if (t >= lift) {
            const k = sp(lift, lift + .9, t);
            const holdAt = dad.toWorld(V(.1, mix(.95, .66, down), .26));
            bags = transfer(DROP, holdAt, t, lift, lift + .9, .03);
            flat = 1 - k; yaw = mix(Math.PI, A.yaw, k);
          }
          if (t >= carry) { bags = dad.toWorld(V(.14, .92, .25)); flat = 0; yaw = A.yaw; }
          const setting = sp(put, put + .6, t);
          const bend = during(put - .45, stand + .15, t, .5, .5);
          if (bend > 0) { low(dad, bend, .3); A.kneel = .82 * bend; }
          if (setting > 0) {
            bags = dad.toWorld(V(.14, .92, .25)).lerp(HIDDEN, setting);
            flat = setting; yaw = mix(A.yaw, PUT_YAW + Math.PI, setting);
          }
          handAt(dad, 'L', bags, held(lift, put + .6, t, .55, .4), .84, -.4 * down);
          // 右手一袋一袋點過去
          const count = during(8.25, 9.75, t, .3, .3);
          if (count > 0) {
            const i = Math.min(4, Math.max(0, (t - 8.45) / .24));
            handAt(dad, 'R', bags.clone().add(V(-.17 + .05 * i, -.2 + .025 * Math.abs(Math.sin(i * Math.PI)), .07)), count, .5, -.6);
          }
          if (t < put - .4) {
            look(dad, bags.clone().add(V(0, .1, 0)), t, undefined, .5);
            A.look[1] = Math.min(A.look[1], .42);
            // 數完，抬頭往鄰居走掉的方向望
            const glance = during(9.0, 10.2, t, .45, .4);
            A.look[0] = mix(A.look[0], -1.0, glance); A.look[1] = mix(A.look[1], -.02, glance);
          } else if (t < stand) {
            look(dad, HIDDEN, t, undefined, .4);
            A.look[0] = mix(A.look[0], -.6, during(put + .7, stand + .1, t, .3, .2));
          } else if (t < turn) {
            look(dad, V(M.x, 1.45, M.z), t, undefined, .5);
            const unsure = during(question + .5, shake, t, .6, .3);
            A.look[0] = mix(A.look[0], .45, unsure); A.look[1] += .2 * unsure;
            const denial = during(shake, shake + 1.25, t, .25, .35);
            A.look[0] += .34 * Math.sin((t - shake) * 8.5) * denial; A.look[1] += .06 * denial;
            handAt(dad, 'R', dad.toWorld(V(-.17, 1.0, .25)), denial, .2);
            A.look[1] += .18 * sp(shake + 1.3, shake + 2, t);
          }
        }
        // ── 孩子、布幔 ──
        const down = sp(cover, cover + .9, t), scale = mix(.73, 1.0, down);
        if (t >= S.b1[0] - 1.6) {
          W.show(boy); person(boy, CHILD, HOME_YAW - H + .55, t, 3);
          const up = sp(S.b1[0] + .1, S.b1[0] + .8, t);
          look(boy, HIDDEN.clone().setY(.2).lerp(V(A.x, 1.55, A.z), up), t, S.b1, .7);
          boy.p.tilt = .08 * up;
        }
        if (t >= S.b1[0] - .2) {
          // 側臉對著鏡頭：瞄孩子一眼，眼睛就落到地上，不再看他
          const meet = during(S.b1[0] + .45, S.b1[0] + 1.6, t, .45, .45);
          const ground = sp(S.b1[0] - .2, S.b1[0] + .5, t);
          A.look[0] = mix(mix(A.look[0], -.42, ground), .5, meet);
          A.look[1] = mix(mix(A.look[1], .4, ground), .08, meet);
          A.tilt = .05 * ground * (1 - meet);
          // 人不蹲，左手伸到身側抓住布邊往下拉，手和布一起走
          const pull = during(cover - .7, cover + 1.6, t, .65, .7);
          A.bend = .07 * pull;
          const edge = local(1.36, mix(1.0, .76, down), 2.27);
          handAt(dad, 'L', edge, held(cover, cover + .9, t, .55, .35), .68, -.5);
        }
        sacks(W, bags, flat, yaw).scale.setScalar(1.12);
        const curtain = prop(W, 'flapcorner', FLAP, 0, HOME_YAW);
        curtain.scale.y = scale;
      },
      shots: [
        shot(0, 4.5, [W3(.75, 1.55, 3.6), W3(.12, .96, -.15), 39], [W3(.2, 1.2, 2.8), W3(-.08, .62, -.1), 39], [W3(2.0, 1.75, 4.4), W3(1.75, .9, -.2), 52], [W3(.35, 1.45, 3.5), W3(-.05, .62, -.1), 50]),
        shot(4.5, 9.4, [W3(.62, .62, 1.3), W3(0, .24, -.05), 40], [W3(1.1, 1.15, 2.3), W3(-.04, .86, -.25), 44], [W3(.75, .8, 1.75), W3(0, .26, -.05), 52], [W3(1.2, 1.3, 3.0), W3(-.02, .84, -.25), 52]),
        // 鏡頭接著同一個位置轉過去，跟著爸爸走到門口
        shot(9.4, cut, [W3(1.1, 1.15, 2.3), W3(-.04, .86, -.25), 44], [W3(2.0, 1.3, 2.5), W3(2.0, .8, -1.7), 44], [W3(1.2, 1.3, 3.0), W3(-.02, .84, -.25), 52], [W3(2.2, 1.5, 3.2), W3(2.2, .8, -1.8), 54]),
        shot(cut, S.b1[0] - .45, [L(1.75, 1.15, 5.8), L(.52, 1.0, 2.5), 40], [L(1.65, 1.12, 5.5), L(.55, .99, 2.5), 40], [L(2.5, 1.25, 6.8), L(.78, .95, 2.5), 55], [L(2.35, 1.22, 6.5), L(.82, .95, 2.5), 54]),
        shot(S.b1[0] - .45, len, [L(1.9, 1.15, 5.4), L(1.45, .98, 2.45), 39], [L(1.85, 1.08, 5.1), L(1.42, .92, 2.45), 39], [L(1.95, 1.2, 6.2), L(1.55, .95, 2.45), 50], [L(1.9, 1.12, 5.8), L(1.5, .9, 2.45), 50]),
      ],
    };
  },
};
