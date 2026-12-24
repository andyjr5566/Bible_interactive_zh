import { V, cues, sp, mix, during, route, stroll, H } from '../../../film/kit.js';
import { camp, neighbor, prop, person, look, handAt, exchange, shot } from '../stage.js';
import { tentLight, holdHands, faceLight, spark } from '../stage-de.js';

const GIVE = V(3.9, 0, .95), PRIEST = V(3.03, 0, .84), HAND = V(3.45, 1.13, 1.14);
// 交付祭司時，父子從右後方的空地走過，往院門去
const gateDad = route([4.4, -.78], [5.2, -.82], [6.2, -.82]);
const gateBoy = route([4.3, -.3], [5.1, -.34], [6.1, -.34]);
const dadRoad = route([18.6, 1.1], [20.4, 1.05], [22.2, .95]);
const boyRoad = route([18.6, 1.55], [20.6, 1.52], [22.45, 1.52]);
const DAD = V(22.2, 0, .95), MAN = neighbor(.85, 0, 2.8);
// 四頂依序亮燈的帳棚：[位置, 朝向]。第一頂是鄰居家
const TENTS = [[neighbor(0, 0, 0), -.12], [V(18.4, 0, -6.6), .15], [V(17.6, 0, 6.4), 2.5], [V(21.6, 0, -12.2), -.1]];
const mouth = ([at, yaw]) => V(.9, .03, 2.05).applyAxisAngle(V(0, 1, 0), yaw).add(at);

export default {
  id: 'e', name: '招手', light: 'day', bed: { wind: .20, fire: .04, bgm: .25 },
  build(D) {
    const q = cues(D, .4);
    q.say('n5', .8); q.say('b3', 1.9); q.say('f3', 6.2);
    const S = q.S, len = q.t;
    const road = 4.8, front = 7.9, hello = S.b3[1] + .05, back = hello + 1.9, last = S.f3[1] + .2;
    return {
      S, len, stops: q.stops, shade: [22.6, -.5], lightAt: t => t < road ? 'day' : 'dusk',
      sfx: [{ at: .8, n: 'cloth', v: .22 }, { at: 1.4, n: 'steps', v: .2 }, { at: road + .4, n: 'steps', v: .22 }, { at: hello + .8, n: 'cloth', v: .14 }],
      act(t, c, W) {
        const { dad, boy, giver, priest, man } = W;
        W.show(dad, boy);
        W.world.altar({ fire: .58, smoke: .65 });
        if (t < road) {
          W.show(giver, priest);
          person(giver, GIVE, -1.22, t); person(priest, PRIEST, 1.22, t, 2);
          const purse0 = giver.toWorld(V(.14, 1.03, .30)), purse1 = priest.toWorld(V(-.15, 1.04, .3));
          const purse = exchange(giver, priest, 'L', 'R', purse0, HAND, purse1, t, .75, 1.65, 2.15, 3.15);
          prop(W, 'purse', purse.clone().add(V(0, -.08, 0)));
          const scale0 = giver.toWorld(V(-.15, 1.17, .30));
          const scale1 = priest.toWorld(V(.15, 1.17, .30));
          const scaleHand = HAND.clone().add(V(.02, .03, -.19));
          const at = exchange(giver, priest, 'R', 'L', scale0, scaleHand, scale1, t, 1.9, 2.85, 3.35, 4.3);
          const scale = prop(W, 'scale', at);
          scale.rotation.y = .25; scale.rotation.z = .07 * Math.sin(t * 5) * during(1.9, 4.6, t, .35, .4);
          // 碎銀在秤盤上；秤盤跟著提環移動，沒有懸浮。
          const silver = V(.17, -.196, 0).applyEuler(scale.rotation).add(at);
          prop(W, 'silver', silver, 0, .25);
          look(giver, HAND, t, undefined, .36); giver.p.look[1] = Math.min(.26, giver.p.look[1]); giver.p.bend = .03;
          look(priest, at, t, undefined, .36);
          const inspection = during(3.1, road, t, .4, .4);
          priest.p.look[1] += .1 * inspection;
          priest.p.tilt = .05 * inspection;
          giver.p.shift = .018 * sp(3.35, 4.0, t);
          giver.p.breath = Math.sin(t * 1.4);
          // 祭司把銀秤舉穩一點看兩盤，另一手仍然拿著皮袋。
          const steady = sp(3.35, 4.15, t);
          priest.p.look[0] *= 1 - .4 * steady;
          priest.p.twist = .06 * steady;
          giver.p.tilt = -.045 * steady;
          const nod = .07 * Math.sin((t - 3.8) * 5) * during(3.8, 4.6, t, .2, .3);
          giver.p.look[1] += nod;
          stroll(dad.p, gateDad, 0, road + .8, t, { stride: .42, from: H, to: H });
          stroll(boy.p, gateBoy, 0, road + .8, t, { stride: .36, from: H, to: H });
          dad.p.y = boy.p.y = 0;
          dad.p.look = [-.1, .08]; boy.p.look = [.2, -.3];
          holdHands(dad, boy);
        } else {
          camp(W, true);
          W.world.altar({ fire: .58, smoke: .65 });
          // 傍晚回營地：背影、長長的影子；孩子略慢半步
          stroll(dad.p, dadRoad, road - .3, hello - .2, t, { from: H, to: H, stride: .46 });
          stroll(boy.p, boyRoad, road - .1, hello, t, { from: H, to: H, stride: .34 });
          dad.p.y = boy.p.y = 0;
          dad.p.breath = Math.sin(t * 1.6); boy.p.breath = Math.sin(t * 1.9 + .7);
          const question = during(S.b3[0] - .2, hello + .6, t, .6, .5);
          boy.p.look = [.42 * question, -.34 * question]; dad.p.look = [-.36 * question, .12 * question];
          holdHands(dad, boy, 1 - sp(hello - .1, hello + .5, t));
          // 鄰居站在自己帳棚前，看見父子，舉手揮
          if (t >= front) W.show(man);
          person(man, MAN, -.55, t, 4);
          const hi = sp(hello + .1, hello + .8, t) * (1 - sp(last + 2.6, last + 3.6, t));
          const wave = Math.sin((t - hello) * 6.4);
          handAt(man, 'R', man.toWorld(V(-.36 + .09 * wave, 1.56 + .02 * Math.cos((t - hello) * 6.4), .24)), hi, .13, .9);
          look(man, DAD.clone().add(V(0, 1.3, 0)), t);
          man.p.roll = .03 * hi + .012 * wave * hi; man.p.twist = -.07 * hi;
          // 父子停下，轉身面向鄰居
          const turn = sp(hello + .2, hello + 1.4, t);
          dad.p.yaw = mix(dad.p.yaw, 2.63, turn); boy.p.yaw = mix(boy.p.yaw, 2.62, turn);
          if (turn > 0) { look(dad, MAN.clone().add(V(0, 1.4, 0)), t, S.f3, .4); look(boy, MAN.clone().add(V(0, 1.4, 0)), t, undefined, .4); }
          // 孩子先揮手、跳一下
          const boyWave = sp(back + .1, back + .55, t) * (1 - sp(last + 2.8, last + 3.8, t));
          const hop = during(back + .45, back + 1.15, t, .34, .34);
          boy.p.y = .15 * hop;
          boy.p.crouch = .09 * during(back + .2, back + .6, t, .2, .2) + .07 * during(back + 1.05, back + 1.45, t, .18, .22);
          boy.p.roll = -.06 * boyWave;
          handAt(boy, 'R', boy.toWorld(V(-.3 + .08 * Math.sin((t - back) * 8), 1.08 + .02 * Math.cos((t - back) * 8), .16)), boyWave, .14, .85);
          // 爸爸先低頭看看孩子，才慢慢把手舉起來
          const glance = during(back, back + 1.6, t, .45, .5);
          dad.p.look = [mix(dad.p.look[0], -.55, glance), mix(dad.p.look[1], .22, glance)];
          const reply = sp(back + 1.3, back + 2.7, t) * (1 - sp(last + 3.3, last + 4.3, t));
          handAt(dad, 'L', dad.toWorld(V(.34 + .04 * Math.sin(t * 4.2) * sp(back + 2.6, back + 3, t), mix(1.05, 1.5, reply), .25)), sp(back + 1.3, back + 1.9, t) * (1 - sp(last + 3.3, last + 4.3, t)), .15, .85);
          dad.p.bend = .05 * (1 - reply); dad.p.tilt = .05 * reply; dad.p.twist = .05 * reply;
          // 旁邊的灶火照著三個人；帳棚一頂一頂亮起燈
          const fire = sp(last - .6, last + .4, t);
          W.camp(V(23.6, 0, -.35), .17 * fire);
          for (let i = 0; i < 5; i++) spark(W, V(23.6 + .09 * Math.cos(i * 2.5), .06, -.35 + .09 * Math.sin(i * 2.5)), fire * (.27 + .05 * (i % 3) + .025 * Math.sin(t * 9 + i * 2)), 10 + i);
          // 拍爸爸的兩鏡逆光，臉前補一點光
          if (t >= front && t < hello) faceLight(W, dad, 2.4, .5);
          if (t >= back && t < last) faceLight(W, dad, 2.4, .2);
          if (t >= back) dad.p.look[1] -= .12 * (1 - glance);
          TENTS.forEach((tent, i) => {
            if (i) prop(W, 'home', tent[0], i + 1, tent[1]);
            tentLight(W, i, mouth(tent), sp(last + .3 + i * .95, last + .8 + i * .95, t));
          });
        }
      },
      shots: [
        shot(0, road, [[3.9, 1.6, 3.9], [3.85, .9, .5], 36], [[3.8, 1.55, 3.7], [3.8, .9, .5], 35], [[3.55, 1.8, 5.3], [3.65, .85, .4], 44], [[3.55, 1.78, 5.15], [3.65, .85, .4], 43]),
        shot(road, front, [[15.6, 3.3, 3.2], [21.0, .1, .5], 34], [[16.4, 3.1, 3.0], [21.6, .1, .5], 34], [[15.0, 3.6, 2.5], [20.6, .1, .9], 44], [[15.8, 3.4, 2.3], [21.2, .1, .9], 44]),
        shot(front, hello, [[24.6, 1.25, 3.9], [21.45, .95, 1.25], 33], [[25.0, 1.25, 3.7], [21.95, .95, 1.25], 32], [[25.4, 1.4, 4.0], [21.35, .9, 1.3], 39], [[25.8, 1.4, 3.8], [21.85, .9, 1.3], 39]),
        shot(hello, back, [[23.75, 1.4, -.2], [24.38, 1.22, -2.72], 33], [[23.75, 1.4, -.35], [24.38, 1.22, -2.72], 31], [[23.6, 1.45, .3], [24.38, 1.18, -2.72], 36], [[23.6, 1.45, .15], [24.38, 1.18, -2.72], 35]),
        shot(back, last, [[24.6, 1.2, -.85], [22.35, .9, 1.35], 36], [[24.45, 1.2, -.7], [22.35, .92, 1.35], 34], [[25.1, 1.35, -1.25], [22.35, .9, 1.35], 40], [[24.95, 1.35, -1.1], [22.35, .92, 1.35], 38]),
        shot(last, len, [[25.9, 2.0, .2], [22.6, .8, -.4], 42], [[30.6, 4.9, 2.0], [21.6, .5, -1.6], 42], [[30.0, 3.1, 0], [22.9, .7, -.9], 60], [[35.0, 7.0, 1.3], [21.6, .4, -.9], 58]),
      ],
    };
  },
};
