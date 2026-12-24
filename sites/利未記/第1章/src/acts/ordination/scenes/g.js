// g 七天：同一個鏡位，亞倫和四個兒子在會幕門口天黑天亮七次；淡到亮回到現在，父子坐在院門外；
// 爸爸抬頭看會幕，傍晚的光照在臉上，淡出。
import * as T from 'three';
import { V, cues, sp, lin, mix, during, rnd } from '../../../film/kit.js';
import { person, look, low, hand, shot } from '../stage.js';
import { lay } from '../../peace/stage-ab.js';

// 最後一鏡的夕陽：太陽從會幕那一邊低低照過來，臉、衣服、沙地都是暖的。
// world.js 載入時就要用到畫布，只能在瀏覽器裡、用到時才載入（測試環境沒有 document）
let sunset = false;
function addSunset() {
  if (sunset || typeof document === 'undefined') return;
  import('../../../film/world.js').then(({ LIGHT }) => {
    LIGHT.sunset ??= {
      ...LIGHT.dusk, dir: V(-.9, .34, .26).normalize(), fill: .7,
      sun: ['#ffae62', 4.3], sky: ['#ffd3ac', '#c4854e', .95], env: .7, fog: '#d69c6c', hill: ['#8a5e4c', '#b07e68'], exp: 1.36,
    };
    sunset = true;
  });
}
/** 手機直拿：人排收攏一點，鏡頭才能拉近 */
const isTall = () => { const e = document.getElementById('lb-stage'); return !!e && e.clientWidth / e.clientHeight < .8; };
/** 七天那一段經文後面的暗影只留在字的周圍，白天的畫面才不會整片灰 */
function verseShade(on) {
  if (!document.getElementById('ord-days-css')) {
    const st = document.createElement('style'); st.id = 'ord-days-css';
    st.textContent = '.lb.ord-days .lb-verse::before{position:absolute;inset:-22px -34px;height:auto;background:radial-gradient(closest-side,#1a0f08a6,#1a0f0866 62%,transparent)}';
    document.head.append(st);
  }
  document.querySelector('.lb')?.classList.toggle('ord-days', on);
}

const T0 = .5, DAY = 1.1, DUSK = .66, DAYS = 7, END = T0 + DAYS * DAY + .3;   // 最後一天停在天亮，接第八天
/** 五個人的位置：兒子、兒子、亞倫、兒子、兒子（由南到北） */
const SEAT = [[-12.35, 1.3, 1.45], [-12.85, .62, 1.62], [-12.7, -.12, 1.55], [-12.9, -.86, 1.5], [-12.45, -1.52, 1.25]];
const POT = V(-11.75, 0, 1.36), BASKET = V(-11.95, 0, -.12);
const LIE = V(-12.15, .135, -.78);             // 躺下的人：腳在這裡，頭往北
/** 每一天五個人各做什麼 */
const PLAN = [
  ['cook', 'sit', 'sit', 'sit', 'bread'],
  ['cook', 'eat', 'bread', 'eat', 'sit'],
  ['sit', 'doze', 'sit', 'lean', 'lie'],
  ['cook', 'bread', 'eat', 'doze', 'sit'],
  ['bread', 'doze', 'doze', 'eat', 'lie'],
  ['cook', 'lean', 'eat', 'sit', 'doze'],
  ['sit', 'sit', 'sit', 'sit', 'sit'],
];

let kit;
/** 黑幕（天黑、最後淡出）和躺著的人枕的布捲 */
function extras(W) {
  if (kit?.W === W) return kit;
  const scene = W.world.set.parent, k = { value: 0 };
  const veil = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { k }, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform float k;void main(){gl_FragColor=vec4(.002,.003,.008,k);}' }));
  veil.frustumCulled = false; veil.renderOrder = 99; veil.visible = false; scene.add(veil);
  let mat; W.prop('staffmat').traverse((m) => { if (m.isMesh) mat ??= m.material; });
  const pillow = new T.Mesh(new T.CapsuleGeometry(.065, .26, 6, 14), mat);
  pillow.rotation.z = Math.PI / 2; pillow.castShadow = pillow.receiveShadow = true; pillow.visible = false; scene.add(pillow);
  W.onReset(() => { veil.visible = false; pillow.visible = false; verseShade(false); });
  kit = { W, veil: (x) => { veil.visible = x > .002; k.value = Math.min(1, x); }, pillow };
  return kit;
}
/** 這個鏡頭的影子跟著院門外的父子 */
const at = (s) => Object.assign(s, { shade: [16.5, .5] });
/** 現在的父子：坐法和開頭那一段一樣——坐正，手心貼在大腿上 */
function sitHome(P) {
  low(P, 1); P.p.lean = -.12; P.p.bend = -.07; P.p.shift = 0;
  sitHands(P);
}
function sitHands(P) {
  for (const [n, s] of [['L', 1], ['R', -1]]) {
    const at = P.toWorld(V(s * .135, .262, .022).multiplyScalar(P.k));
    lay(P, n, at, P.vec(V(-s * .1, -.55, .85)).toArray(), P.vec(V(0, -.8, -.6)).toArray(), .16, 1);
  }
}
/** 手平放在大腿上 */
function rest(p, n) {
  const s = n === 'L' ? 1 : -1;
  lay(p, n, p.toWorld(V(s * .125, .24, .09).multiplyScalar(p.k)), p.vec(V(-s * .12, -.5, .86)).toArray(), p.vec(V(0, -.85, -.5)).toArray(), .18, 1);
}
/** 七天裡的一種姿勢。i 第幾個人，lean 靠向哪一邊 */
function act(W, p, i, kind, c) {
  const [x, z0, yaw] = SEAT[i], z = isTall() ? -.12 + (z0 + .12) * .86 : z0;
  if (kind === 'lie') {
    person(p, V(LIE.x, 0, LIE.z), 0, c, i * 1.3);
    p.p.curl = { L: .3, R: .3 }; p.p.look = [.25, .06];
    return;
  }
  person(p, V(x, 0, z), yaw, c, i * 1.3);
  low(p, 1); p.p.lean = -.08; p.p.bend = -.05; p.p.shift = 0;
  if (kind === 'sit') {
    rest(p, 'L'); rest(p, 'R'); p.p.look = [(i - 2) * -.12 + .06 * Math.sin(c * .6 + i), -.02];
  } else if (kind === 'cook') {
    p.p.yaw = 1.57; p.p.crouch = .05; p.p.lean = .14; p.p.bend = .1;
    const a = c * 5.5, at = p.toWorld(V(-.1 + .02 * Math.cos(a), .5, .39 + .02 * Math.sin(a)));
    hand(p, 'R', at, 1, .75); rest(p, 'L');
    const dip = W.prop('manual_dipper'); dip.position.copy(at).add(V(.02, .012, 0)); dip.rotation.set(0, p.p.yaw - Math.PI / 2, -1.05, 'YXZ');
    p.p.look = [-.05, .42];
  } else if (kind === 'eat') {
    const bite = .5 + .5 * Math.sin(c * 2.6 + i * 2);
    const at = p.toWorld(V(-.12 + .02 * bite, .71 + .08 * bite, .23 - .03 * bite));
    hand(p, 'R', at, 1, .5); rest(p, 'L');
    const o = W.prop('cake0', i); o.scale.setScalar(.8); o.position.copy(at).add(p.vec(V(.3, .7, .45)).multiplyScalar(.03)); o.rotation.set(-.75, p.p.yaw, 0, 'YXZ');
    p.p.look = [-.1, .1 + .1 * (1 - bite)];
  } else if (kind === 'bread') {
    const at = p.toWorld(V(0, .52, .29));
    for (const [n, s] of [['L', 1], ['R', -1]]) hand(p, n, at.clone().addScaledVector(p.vec(V(1, 0, 0)), s * .085), 1, .3, true);
    const o = W.prop(['cake0', 'cake1', 'cake2'][i % 3], i + 1); o.position.copy(at); o.position.y += .012; o.rotation.set(0, p.p.yaw + i, 0, 'YXZ');
    p.p.look = [.08 * Math.sin(c + i), .38];
  } else if (kind === 'doze') {
    rest(p, 'L'); rest(p, 'R');
    p.p.bend = .12 + .012 * Math.sin(c * 1.2 + i); p.p.lean = .03; p.p.look = [.1, .52]; p.p.tilt = .14 * (i % 2 ? 1 : -1);
  } else if (kind === 'lean') {
    // 靠著旁邊的人睡
    rest(p, 'L'); rest(p, 'R');
    const s = i < 2 ? 1 : -1;
    p.p.roll = .2 * s; p.p.x += .0; p.p.look = [.12 * s, .34]; p.p.tilt = .3 * s;
  }
}

export default {
  id: 'g', name: '七天', light: 'morning', bed: { wind: .2, fire: .08 },
  build(D) {
    addSunset();
    const q = cues(D, T0 + .3); q.say('v3', .2);
    const S = q.S;
    S.v3[1] = T0 + DAYS * DAY - 1;                       // 經文跟著七天慢慢浮出來
    const up = END + .4, sw = END + 1.2;                  // 淡到亮，換回現在
    q.wait(sw + 1.0 - q.t); q.say('b2', .6); q.say('f2', .4);
    const raise = q.t, len = raise + 6.2;
    const lightAt = (t) => {
      if (t >= raise && sunset) return 'sunset';
      if (t >= sw) return 'dusk';
      const d = Math.floor((t - T0) / DAY), u = (t - T0) / DAY - d;
      return d >= 0 && d < DAYS - 1 && u >= DUSK ? 'night' : 'morning';
    };
    /** 天黑天亮之間壓暗一下，換光和換姿勢都藏在最暗的那一刻 */
    const dark = (t) => {
      let a = 0;
      for (let d = 0; d < DAYS; d++) {
        const night = T0 + d * DAY;                       // 天亮：換姿勢
        if (d) a = Math.max(a, .985 * (1 - sp(.015, .2, Math.abs(t - night))));
        if (d < DAYS - 1) a = Math.max(a, .9 * (1 - sp(.0, .17, Math.abs(t - night - DUSK * DAY))));
      }
      return a;
    };
    return {
      S, len, stops: q.stops, lightAt, shade: [-12.4, 0],
      sfx: [{ at: up, n: 'cloth', v: .15 }],
      act(t, c, W) {
        const X = extras(W);
        X.veil(t < sw ? dark(t) : sp(len - 1.5, len - .15, t));
        W.ordFlash(sp(up, sw, t) * (1 - sp(sw + .08, sw + 1.3, t)));

        verseShade(t < sw);
        if (t < sw) {
          // —— 七天 ——
          const d = Math.max(0, Math.min(DAYS - 1, Math.floor((t - T0) / DAY)));
          const night = lightAt(t) === 'night';
          const { aaron, sons } = W, five = [sons[0], sons[1], aaron, sons[2], sons[3]];
          W.show(...five); W.dress(5); W.dressSons(true);
          W.manualFire(.2, .2);
          for (const [i, z] of [[0, -1.05], [1, 1.05]]) { const m = W.prop('mat', i); m.position.set(-12.55, 0, z); m.rotation.y = Math.PI / 2; }
          W.prop('potstones').position.copy(POT);
          W.prop('claypot').position.copy(POT).setY(.15);
          const soup = W.prop('potsoup'); soup.position.copy(POT).setY(.385 + .003 * Math.sin(c * 7));
          for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .3; W.manualFlame(POT.clone().add(V(.13 * Math.cos(a), .035, .13 * Math.sin(a))), (night ? .17 : .12) + .03 * (i % 2), i); }
          W.spray('steam', (i) => { const u = (c * .55 + rnd(i, 4)) % 1; return [POT.x + .11 * (rnd(i, 2) - .5), .42 + .6 * u, POT.z + .11 * (rnd(i, 3) - .5), .04 + .16 * u, .8 * (1 - u) * Math.min(1, u * 9), i]; }, c);
          W.prop('breadbasket').position.copy(BASKET).setY(.017);
          const oil = W.prop('lamp'); oil.position.set(-11.6, .017, -.4);
          const L = W.manualLamps;
          L[0].position.set(-11.6, .62, 1.0); L[0].intensity = night ? 3.6 : .4; L[0].distance = 6;
          L[1].position.set(-11.3, .75, -.6); L[1].intensity = night ? 2.0 : 0; L[1].distance = 5;
          five.forEach((p, i) => act(W, p, i, PLAN[d][i], c));
          if (PLAN[d].includes('lie')) { X.pillow.visible = true; X.pillow.position.set(LIE.x, .065, LIE.z - 1.43); }
          return;
        }
        // —— 回到現在：父子坐在院門外，太陽快下山 ——
        const { dad, boy } = W; W.show(dad, boy);
        W.world.hide('ropes'); W.manualFire(.7, .5);
        person(dad, V(17.7, 0, -.08), -.2, c, 1); person(boy, V(17.66, 0, .8), Math.PI + .2, c, 3);
        sitHome(dad); sitHome(boy);
        if (t < raise) {
          look(boy, V(17.7, 1.2, -.08), c, S.b2);
          look(dad, V(17.66, .85, .8), c, S.f2);
          dad.p.look[0] = Math.max(-.6, Math.min(.6, dad.p.look[0])); dad.p.look[1] = Math.max(-.1, Math.min(.12, dad.p.look[1]));
          boy.p.tilt = .08 * during(S.b2[0] - .2, S.b2[1] + .8, t, .5, .6);
          return;
        }
        // 換鏡的時候孩子已經挨到爸爸身邊，兩人一起看會幕；頭只抬一點，整張臉看得到
        const see = sp(raise + .2, raise + 1.9, t), follow = sp(raise + .7, raise + 2.4, t);
        person(dad, V(17.7, 0, -.08), -.85, c, 1); person(boy, V(17.62, 0, .31), -1.3, c, 3);
        sitHome(dad); sitHome(boy);
        boy.p.roll = .18; boy.p.tilt = .24; sitHands(boy);
        dad.p.look = [mix(-.3, -.62, see), mix(.06, -.16, see)];
        boy.p.look = [mix(0, -.22, follow), mix(.02, -.17, follow)];
        W.manualGlow(V(16.2, 1.0, .35), 1.1);
      },
      late(t, c, W) {
        // 躺下的人：整個放平（骨頭和衣服擺好以後才轉）
        if (t >= sw) return;
        const d = Math.max(0, Math.min(DAYS - 1, Math.floor((t - T0) / DAY))), i = PLAN[d].indexOf('lie');
        if (i < 0) return;
        const { aaron, sons } = W, p = [sons[0], sons[1], aaron, sons[2], sons[3]][i];
        p.root.rotation.order = 'YXZ'; p.root.rotation.x = -Math.PI / 2; p.root.updateMatrixWorld(true);
      },
      shots: [
        shot(0, sw, [[-7.6, 2.1, .2], [-12.4, .76, .22], 31], [[-7.9, 2.05, .2], [-12.4, .76, .22], 30], [[-8.5, 1.75, -.12], [-12.6, .86, -.12], 47], [[-8.75, 1.7, -.12], [-12.6, .86, -.12], 46]),
        at(shot(sw, raise, [[20.75, 1.12, .6], [17.6, .64, .36], 25], [[20.55, 1.1, .6], [17.6, .64, .36], 25], [[21.95, 1.25, .5], [17.3, .66, .36], 40], [[21.75, 1.23, .5], [17.3, .66, .36], 40])),
        at(shot(raise, len, [[15.3, 1.1, .97], [17.66, .7, .1], 31], [[15.55, 1.08, .9], [17.66, .73, .1], 29], [[15.3, 1.1, .85], [17.66, .76, .1], 40], [[15.55, 1.08, .78], [17.66, .78, .1], 38])),
      ],
    };
  },
};
