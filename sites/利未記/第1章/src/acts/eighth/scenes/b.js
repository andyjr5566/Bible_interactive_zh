import { V, cues, sp, mix } from '../../../film/kit.js';
import { people, priests, walkTo, hand, offering, shot, EAST, WEST } from '../stage.js';

// 三組祭物分開站：為自己（左）、為百姓的贖罪祭和燔祭（中）、為百姓的平安祭和素祭（右）。
const GROUPS = [[6.8, 4.9], [9.0, 0], [6.8, -4.9]];
const animals = [
  [0, 7.1, 4.3, .68], [3, 6.3, 5.8, 1],
  [6, 9.0, -1.25, .85], [1, 9.6, .05, .62], [4, 8.9, 1.3, .7],
  [2, 6.9, -4.4, .95], [5, 6.6, -6.1, 1],
];
export default {
  id: 'b', name: '換亞倫', light: 'morning', bed: { wind: .22, fire: .04 },
  build(D) {
    const q = cues(D, 1); q.say('n2', 1.5); q.wait(3.8);
    // 手機橫拿時畫面很矮，問題框會蓋住下半部：鏡頭往下看，讓牲口移到上半部。
    const flat = typeof innerHeight === 'number' && innerHeight < 500;
    const view = (x, z) => ({ at: flat ? [[x + 4.6, 2.1, z + 1.5], [x, .3, z], 38] : [[x + 4.4, 2.0, z + 1.5], [x, .55, z], 36], tall: [[x + 6.2, 3.2, z + 1.8], [x, .5, z], 50] });
    q.stop({ id: 'animals', kind: 'each', g: 'g1', text: '看看這些祭物是為誰獻的。', spots: GROUPS.map(([x, z], i) => ({ label: ['公牛犢、公綿羊', '公山羊、牛犢、羊羔', '公牛、公綿羊'][i], line: 'o' + (i + 1), at: [x, 1.05, z], view: view(x, z) })) });
    // 點過那一群，鏡頭過去以後才說這是為誰獻的
    const asked = q.stops[q.stops.length - 1].at, picked = [false, false, false]; let near = -1;
    const labels = GROUPS.map(([x, z], i) => ({ text: i ? '為百姓' : '為自己', small: true, at: [x, 1.6, z], get t() { return picked[i] && (near < 0 || near === i) ? [asked - 2, asked + .6] : [1e9, 1e9 + 1]; } }));
    q.wait(3.4, 'bowl'); q.say('n3', 1); q.wait(4.5);
    const low = flat ? 8.5 : 7.4;
    const S = q.S, len = q.t, cuts = [S.bowl[0], S.n3[0] + .6, S.n3[1] + .35];
    return {
      S, len, stops: q.stops, labels, shade: [2.8, 0],
      sfx: [{ at: cuts[1] + 1.3, n: 'splash', v: .3 }, { at: cuts[2] + 1.8, n: 'flare', v: .22 }],
      act(t, c, W) {
        W.eighthTags(true);
        picked.forEach((_, i) => { const s = W.did('animals', i); picked[i] = t <= asked + .001 && s > .5 && s < 1e5; });
        // 靠近看時字在牲口上面；回到全景時抬高，才不會壓到亮圈
        near = W.near('animals')?.[0] ?? -1; labels.forEach((l) => { l.at[1] = near >= 0 ? 1.6 : innerWidth < innerHeight ? 3.9 : 2.5; });
        W.eighthCurtain(0, .8, c); people(W, c, { target: V(1.9, 1.3, .4) });
        W.glory({ drop: .9, thick: 1, light: 0, fire: 0, spread: 0 });
        const { aaron: A, moses: M, sons } = W;
        priests(W, c, V(1.95, 0, .45), V(3.5, 0, -1.7), WEST, [[3.0, -2.9], [2.3, -3.2], [4.4, -2.6], [1.5, -3.4]]);
        // 摩西退到旁邊，亞倫走上前
        walkTo(M.p, [[2.2, .2], [3.5, -1.7]], sp(.6, 3.4, t), -.75, -.65, { back: true });
        walkTo(A.p, [[3.7, 2.3], [2.6, 1.2], [1.95, .45]], sp(.8, 5.6, t), WEST, WEST);
        const nod = sp(5.6, 6.0, t) * (1 - sp(6.2, 6.7, t)), meet = sp(5.2, 5.7, t) * (1 - sp(7, 7.6, t));
        A.p.yaw = mix(A.p.yaw, .62, meet); if (meet > 0) A.p.look = [.2 * meet, .2 * nod];
        M.p.look = [0, .05 + .2 * nod];
        W.world.altar({ fire: 0, smoke: 0 });
        if (t < cuts[0]) {
          const beasts = [W.bull, W.herd[0], W.herd[1], W.ram, ...W.flock];
          for (const [i, x, z, s] of animals) {
            const b = beasts[i]; W.show(b); b.put(x, z, -.55 + .3 * Math.sin(i * 2.3)); b.root.scale.setScalar(s);
            b.nod = .045 * Math.sin(c * 1.7 + i); b.turn = .16 * Math.sin(c * .8 + i); b.shut((c + i * 1.31) % 5.3 < .13); b.pose(c);
          }
          W.prop('flourbowl').position.set(7.7, .05, -5.3);
          return;
        }
        const son = sons[0], bowl = W.prop('bloodbowl');
        Object.assign(son.p, { x: 2.78, z: .45, yaw: WEST }); son.p.look = [0, .25];
        // 身子轉向時，兩隻手跟著身子的左右走
        const side = (p, s) => V(Math.cos(p.p.yaw), 0, -Math.sin(p.p.yaw)).multiplyScalar(s);
        const holds = (p, at, k, half = .075) => { for (const [n, s] of [['L', 1], ['R', -1]]) hand(p, n, at.clone().addScaledVector(side(p, s), half).add(V(0, -.03, 0)), k, .3, true); };
        if (t < cuts[2]) {
          const from = V(2.46, 1.04, .45), to = V(2.3, 1.08, .45);
          const pass = sp(cuts[0] + 1.5, cuts[0] + 2.8, t), turn = sp(cuts[1] - .2, cuts[1] + 1.1, t);
          const pour = sp(cuts[1] + 1.1, cuts[1] + 2.2, t) * (1 - sp(cuts[1] + 2.7, cuts[2], t));
          A.p.x = 1.95; A.p.z = .45; A.p.yaw = mix(EAST, WEST, turn); A.p.look = [0, .22]; A.p.walk = null;
          const point = from.clone().lerp(to, pass);
          if (turn > 0) { point.set(1.95 + .4 * Math.sin(A.p.yaw), 1.1, .45 + .4 * Math.cos(A.p.yaw)); point.lerp(V(1.36, 1.3, .45), sp(.9, 1, turn)); }
          bowl.position.copy(point); bowl.rotation.set(0, 0, .8 * pour);
          holds(son, point, 1 - sp(cuts[0] + 2.8, cuts[0] + 3.3, t));
          holds(A, point, sp(cuts[0] + .4, cuts[0] + 1.4, t), .1);
          if (pour > .05) W.spray('drops', (i) => { const u = (c * 2.4 + i / 40) % 1; return [point.x - .12 - u * .3, point.y - .02 - .12 * u * u, point.z + .09 * Math.sin(i * 2), .022, 1 - u * .7, i]; }, c);
        } else {
          const k = sp(cuts[2] + 1, cuts[2] + 2.6, t), fat = W.prop('fat', 4), start = V(1.32, 1.12, .68), end = V(1.02, 1.5, .52);
          bowl.position.set(2.5, 1.04, .45); holds(son, bowl.position, 1);
          A.p.x = 1.62; A.p.z = mix(.7, .55, sp(cuts[2], cuts[2] + .9, t)); A.p.yaw = WEST - .12; A.p.walk = null; A.p.look = [0, .3];
          const f = start.clone().lerp(end, k); f.y += .2 * Math.sin(k * Math.PI);
          fat.position.copy(f); fat.scale.setScalar(.8);
          holds(A, f, 1 - sp(cuts[2] + 2.8, cuts[2] + 3.4, t), .09);
          W.world.altar({ fire: .2 + .45 * sp(.9, 1, k), smoke: .65 * sp(.8, 1, k) });
          offering(W);
        }
      },
      shots: [
        // 亞倫走上前，和摩西點頭
        shot(0, S.n2[1] + .8, [[-.7, 1.9, 5.0], [2.6, 1.0, .2], 33], [[-.3, 1.75, 4.6], [2.5, 1.05, -.1], 32], [[-1.2, 2.2, 5.8], [2.5, 1, .2], 42], [[-.9, 2.1, 5.6], [2.5, 1, -.1], 42]),
        shot(S.n2[1] + .8, cuts[0], [[18.5, 6.8, 1.2], [low, .2, 0], 42], [[18, 6.5, .8], [low, .2, 0], 42], [[21.5, 17, .6], [10.4, .2, 0], 57]),
        // 兒子遞碗
        shot(cuts[0], cuts[1], [[2.6, 1.6, 3.9], [2.35, 1.08, .3], 33], [[2.45, 1.6, 3.7], [2.3, 1.08, .3], 32], [[2.5, 1.7, 4.4], [2.35, 1.05, .3], 40]),
        // 灑在壇邊
        shot(cuts[1], cuts[2], [[2.5, 2.1, 3.6], [1.55, 1.15, .4], 34], [[2.3, 2.05, 3.5], [1.5, 1.15, .4], 33], [[2.8, 2.4, 4.2], [1.6, 1.1, .4], 42]),
        // 脂油放上壇
        shot(cuts[2], len, [[2.9, 2.35, 3.4], [1.25, 1.2, .4], 35], [[2.7, 2.35, 3.3], [1.2, 1.25, .4], 34], [[3.3, 2.7, 4.0], [1.35, 1.15, .4], 43]),
      ],
    };
  },
};
