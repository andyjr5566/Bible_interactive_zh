import * as T from 'three';
import { V, cues, sp, mix, rnd, gaze, during, held, H } from '../../../film/kit.js';
import { pinch, stream, hand as grasp } from './a.js';

const P = [26.6, .9], G = [27.9, 1], O = [29.3, .7];
const JAR = V(27.56, 0, .76), WET = V(G[0] - .078, .2155, G[1] - .062);   // 油瓶放哪裡、油澆在哪一塊
function put(W, name, x, y, z, i = 0, yaw = 0) {
  const o = W.prop(name, i);
  o.position.set(x, y, z); o.rotation.y = yaw;
  return o;
}

// 小火舌交錯，從爐口或鐵板下都看得到。
function fires(W) {
  const group = new T.Group(), time = { value: 0 };
  const mat = new T.ShaderMaterial({
    uniforms: { time }, transparent: true, depthWrite: false, side: T.DoubleSide,
    blending: T.AdditiveBlending,
    vertexShader: `varying vec2 u; varying float phase;
      void main(){u=uv; phase=modelMatrix[3].x*23.+modelMatrix[3].z*71.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float time; varying vec2 u; varying float phase;
      void main(){float h=u.y, w=.39*(1.-h)*smoothstep(0.,.15,h);
      float wave=sin(phase+time*8.+h*5.)*.13*h;
      float a=(1.-smoothstep(w*.2,w+.025,abs(u.x-.5-wave)))*smoothstep(0.,.14,h)*(1.-smoothstep(.55,.98,h));
      gl_FragColor=vec4(mix(vec3(2.5,.99,.1),vec3(1.5,.16,.025),h),a*.72);}`,
  });
  const geo = new T.PlaneGeometry(1, 1); geo.translate(0, .5, 0);
  for (const [j, [x, z, y, radius, height]] of [[...P, .035, .075, .14], [...G, .035, .13, .15], [...O, .07, .17, .64]].entries()) {
    for (let i = 0; i < 12; i++) {
      const a = rnd(i, j + 4) * 6.283, r = radius * Math.sqrt(rnd(i, j + 17));
      const o = new T.Mesh(geo, mat);
      o.position.set(x + r * Math.cos(a), y, z + r * Math.sin(a));
      o.rotation.y = a; o.scale.set(height * .52, height * (.6 + .4 * rnd(i, 9)), 1);
      group.add(o);
    }
  }
  W.world.set.parent.add(group);
  W.onReset(() => { group.visible = false; });
  return { group, time };
}

// 油澆下去，餅上留一片亮亮的油
let slick;
function wet(W) {
  if (!slick) {
    const g = new T.CircleGeometry(.036, 28); g.rotateX(-H); g.scale(1.25, 1, .85);
    slick = new T.Mesh(g, new T.MeshPhysicalMaterial({ color: '#a8640f', roughness: .1, clearcoat: 1, transparent: true, opacity: .62, depthWrite: false }));
    slick.position.copy(WET).y += .0085; W.world.set.parent.add(slick); W.onReset(() => { slick.visible = false; });
  }
  return slick;
}

function hand(pup, side, at, f, n, curl = .3) {
  pup.p.hands[side] = { at, f: V(...f), n: V(...n), pole: pup.vec(V(side === 'L' ? .85 : -.85, -.6, -.5)) };
  pup.p.curl[side] = curl;
}

export default {
  id: 'c', name: '三種做法', light: 'day', bed: { fire: .18 },
  build(D) {
    const q = cues(D, 1);
    q.say('n3', 1);
    q.stop({ id: 'look', kind: 'look', g: 'g2', text: '點一下亮圈，看看怎麼做。看完按繼續。', spots: [
      { label: '爐', line: 'oa', at: [O[0], .73, O[1]], view: { at: [[29.52, 2.08, 1.62], [29.3, .60, .86], 34], tall: [[29.6, 2.05, 2.15], [29.3, .52, .90], 44] } },
      { label: '鐵鏊', line: 'ob', hold: 10.2, at: [G[0], .22, G[1]], view: { at: [[28.05, 1.04, 1.96], [27.87, .145, 1.02], 41], tall: [[28.12, 1.04, 2.05], [27.86, .21, 1], 47] } },
      { label: '煎盤', line: 'oc', at: [P[0], .27, P[1]], view: { at: [[26.30, .92, 1.75], [26.6, .11, .96], 34], tall: [[26.26, 1.05, 1.85], [26.6, .19, .9], 43] } },
    ] });
    q.wait(1, 'resume'); q.say('n4', 1.6);
    const S = q.S, len = q.t;
    let fire;
    return { S, stops: q.stops, len, shade: [27.9, .65],
      sfx: [{ at: S.n4[0] + 2.65, n: 'cloth', v: .22 }],
      act(t, c, W) {
        const { dad, boy } = W, A = dad.p, B = boy.p;
        W.show(dad, boy); W.world.altar({ fire: .55, smoke: .55 });
        put(W, 'home', 30.2, 0, -5.9, 0, -.42); put(W, 'hearth', 29.6, 0, -2.2);
        put(W, 'pan', P[0], 0, P[1]); put(W, 'griddle', G[0], 0, G[1]); put(W, 'oven', O[0], 0, O[1]);
        const lid = put(W, 'lid', 29.66, .20, .80); lid.rotation.z = -1.24;
        put(W, 'platter', 29.18, .008, 1.23);
        for (let i = 0; i < 2; i++) {
          put(W, 'cake', 29.05 + i * .08, .024, 1.21, i);
          put(W, 'wafer', 29.25 + i * .04, .027 + i * .007, 1.25, i, i * .6);
        }
        for (let i = 0; i < 3; i++) {
          const a = i * Math.PI * 2 / 3;
          put(W, 'puff', P[0] + .058 * Math.cos(a), .213 + .002 * Math.sin(c * 3 + i), P[1] + .058 * Math.sin(a), i);
        }
        fire ??= fires(W); fire.group.visible = true; fire.time.value = c;
        W.spray('steam', (i, time, n) => {
          const j = i % 3, [x, z] = [P, G, O][j], k = (i / n + time * .54 + j * .18) % 1;
          const a = rnd(i, 7) * 6.283, r = .04 + .09 * k;
          return [x + r * Math.cos(a) + .1 * k * k, (j === 2 ? .83 : .25) + k * .63, z + r * Math.sin(a), .025 + k * .085, .42 * Math.sin(k * Math.PI), rnd(i, 8) * 6.28 + time * .11];
        }, c);
        Object.assign(A, { x: 27.9, z: .48, yaw: 0, kneel: 1, crouch: .14, bend: .32, breath: Math.sin(c * 1.4) });
        Object.assign(B, { x: 27.32, z: .31, yaw: .32, crouch: .30, bend: .16, breath: Math.sin(c * 1.7 + 1) });
        const obs = W.did('look', 1), cut = obs > 0 ? sp(3.5, 5.5, obs) : 0;
        const take = sp(S.n4[0] + .35, S.n4[0] + 1.65, t), pass = sp(S.n4[0] + 2, S.n4[0] + 3.3, t);
        const present = V(27.76, .60, .75), give = V(27.45, .53, .60);
        const bread = V(G[0], .207, G[1]).lerp(present, take).lerp(give, pass);
        let hold = bread;
        const flat = put(W, 'flat', bread.x, bread.y, bread.z);
        flat.visible = cut < .01;
        flat.rotation.set(.08 + .38 * take, .1, .06 * take);
        if (cut > .01) {
          for (let i = 0; i < 4; i++) {
            const a = i * H, r = .033 * cut;
            const o = put(W, 'flatq', G[0] + r * Math.cos(a + Math.PI / 4), .202, G[1] - r * Math.sin(a + Math.PI / 4), i, a);
            if (i === 2) {
              o.position.lerp(bread.clone().add(V(.065, .0, -.065)), take);
              o.rotation.x = .46 * take; o.updateMatrixWorld(true); hold = o.localToWorld(V(.06, 0, -.06));
            }
          }
        }
        // 手從上面捏住餅的左右兩邊；餅分開以後，再移到要拿的那一塊
        const half = cut > .01 ? sp(S.n4[0] - .7, S.n4[0] + .3, t) : 0;
        const release = sp(S.n4[0] + 3.2, S.n4[0] + 4.0, t), whole = flat.visible ? bread : V(G[0], .207, G[1]);
        for (const [n, s] of [['L', 1], ['R', -1]]) {
          const grip = whole.clone().add(V(s * (.142 + .024 * cut), .013, -.03)).lerp(hold.clone().add(V(s * .062, .010, -.012)), half);
          grip.y += .05 * Math.sin(Math.PI * half);
          pinch(dad, n, grip.lerp(dad.toWorld(V(s * .19, .47, .20)), release), V(-s * .55, -.50, .67), V(-s * .42, -.86, -.28));
        }
        // 分好了，右手拿旁邊的油瓶來澆；讀者提早按繼續，就趕快放回去
        const jar = put(W, 'oiljar', JAR.x, JAR.y, JAR.z), l = S.look[0];
        const lift = during(6.1, 10, obs, 1, .9) * (1 - sp(l, l + .6, t)), reach = held(6.1, 10, obs, .6, .55) * (1 - sp(l + .6, l + .95, t));
        if (reach > 0) {
          jar.rotation.z = -1.88 * during(6.9, 9.2, obs, .55, .55) * (1 - sp(l, l + .3, t));
          const mouth = V(.044, .197, 0).applyQuaternion(jar.quaternion);
          jar.position.lerp(WET.clone().add(V(0, .17, 0)).sub(mouth), lift); jar.updateMatrixWorld(true);
          grasp(dad, 'R', jar.localToWorld(V(-.072, .13, 0)), V(.45, -.65, .40).applyQuaternion(jar.quaternion), V(.7, -.1, .6).applyQuaternion(jar.quaternion), .84, reach);
          if (obs > 7.45 && obs < 8.65 && t <= l + .01) stream(W, 'oil', jar.localToWorld(V(.044, .197, 0)), WET, .0032 + .0004 * Math.sin(obs * 13), '#c58b2e');
        }
        if (cut > .99 && obs > 7.45) { const o = wet(W); o.visible = true; o.scale.setScalar(sp(7.45, 8.7, obs)); }
        A.bend = mix(.78, .12, take); A.crouch = mix(.14, .03, take); A.look = [mix(.02, -.56, pass), mix(.69, .32, take)];
        for (const [n, s] of [['L', 1], ['R', -1]]) {
          const rest = boy.toWorld(V(s * .11, .39, .19));
          hand(boy, n, rest.lerp(hold.clone().add(V(s * (cut > .01 ? .035 : .10), -.030, -.075)), sp(S.n4[0] + 2, S.n4[0] + 3.3, t)), [-s * .28, .10, 1], [0, 1, 0], .12);
        }
        B.look = gaze(boy, bread); B.look[1] = mix(.2, .43, pass);
      },
      shots: [
        { t: [0, S.look[0]], from: [[25.9, 1.35, 3.55], [27.18, .43, .76], 43], to: [[28.9, 1.42, 4.3], [27.92, .37, .8], 43], ap: .16, tall: { from: [[26.0, 1.46, 4.6], [27.15, .43, .73], 58], to: [[28.0, 1.70, 5.9], [28.0, .30, .80], 66] } },
        { t: [S.look[0], S.n4[0] + .1], from: [[28.9, 1.42, 4.3], [27.92, .37, .8], 43], ap: .12, tall: { from: [[28.0, 1.70, 5.9], [28.0, .30, .80], 66] } },
        { t: [S.n4[0] + .1, len], from: [[27.33, 1.25, 3.20], [27.63, .46, .64], 41], to: [[27.20, 1.17, 3.05], [27.52, .50, .53], 41], focus: [27.53, .62, .64], ap: .20, tall: { from: [[27.5, 1.28, 3.2], [27.63, .56, .64], 49], to: [[27.42, 1.20, 3.1], [27.52, .60, .53], 49] } },
      ],
    };
  },
};
