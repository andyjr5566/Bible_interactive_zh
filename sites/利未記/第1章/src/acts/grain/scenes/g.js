import * as T from 'three';
import { V, cues, sp, mix, route, stroll, gaze, nods, rnd } from '../../../film/kit.js';

const X = 49.5, path = route([53.8, -.03], [51.7, -.03], [X, -.04]);
const childPath = route([54.7, .07], [52.6, .07], [X + .84, .06]);
const crop = V(X + .08, .70, -.64);

function hand(pup, side, at, f, n, curl, k = 1) {
  pup.p.hands[side] = { at, f: V(...f).normalize(), n: V(...n).normalize(), pole: pup.vec(V(side === 'L' ? .8 : -.8, -.6, -.6)), mix: k };
  pup.p.curl[side] = curl;
}

// 末段沒有下一段的轉場，讓這個鏡頭自行淡到黑。
function fadePlane(W) {
  const mat = new T.ShaderMaterial({
    uniforms: { alpha: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: 'uniform float alpha; void main(){ gl_FragColor=vec4(0.,0.,0.,alpha); }',
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), mat);
  mesh.frustumCulled = false; mesh.renderOrder = 10000;
  W.world.set.parent.add(mesh); W.onReset(() => { mesh.visible = false; });
  return mesh;
}

export default {
  id: 'g', name: '初熟的禾穗', light: 'dusk', bed: { fire: 0, wind: .25, bgm: .24 },
  build(D) {
    const q = cues(D, 1.2);
    q.say('n10', .9); q.say('v6', .85); q.say('b5', .8); q.say('f6', .6);
    q.wait(5.2, 'farewell');
    const S = q.S, len = q.t, arrival = S.n10[1] - .25, v = S.v6[0];
    let fade;
    return { S, stops: q.stops, len, shade: [X + 1.4, 0],
      sfx: [{ at: .7, n: 'steps', v: .25 }, { at: v + 2.1, n: 'cloth', v: .22 }, { at: v + 5.2, n: 'cloth', v: .2 }],
      act(t, c, W) {
        W.world.hide('court', 'cloud'); W.field({ wind: .78, sway: .85 }); W.show(W.dad, W.boy);
        const { dad, boy } = W, A = dad.p, B = boy.p;
        stroll(A, path, -.8, arrival, t, { to: -2.85, stride: .53 });
        stroll(B, childPath, -.55, arrival + .25, t, { to: -1.85, stride: .35 });
        A.y = B.y = .035;
        A.breath = Math.sin(c * 1.35); B.breath = Math.sin(c * 1.55 + 1);
        const lean = sp(arrival - .45, v + .6, t), breakAt = v + 1.65;
        const reach = sp(v - .5, v + .95, t), pluck = sp(breakAt, breakAt + .65, t);
        const rub = sp(v + 2.3, v + 2.9, t) * (1 - sp(v + 3.8, v + 4.25, t));
        const offer = sp(v + 4.0, v + 5.15, t), accept = sp(v + 4.85, v + 5.8, t);
        const raise = sp(S.b5[0] - .4, S.b5[0] + .75, t);
        const settle = sp(S.f6[0] - .65, S.f6[0] + .8, t);
        const lower = sp(S.farewell[0], S.farewell[0] + 1.8, t);
        A.yaw = mix(A.yaw, -4.55, pluck);
        A.z -= .06 * lean;
        A.crouch = mix(mix(.35 * lean, .52, settle), 0, lower); A.bend = .37 * lean * (1 - pluck) + .14 * pluck * (1 - lower);
        B.bend = .10 * lean; B.yaw = mix(B.yaw, -1.97, lean);
        const center = crop.clone().lerp(V(X + .20, .93, -.23), pluck)
          .lerp(V(X + .48, .80, -.13), offer)
          .lerp(V(X + .62, 1.02, -.15), raise)
          .lerp(V(X + .64, .75, -.14), lower);
        const stems = W.prop('ears'); stems.position.copy(center);
        stems.rotation.set(0, .1, -.12 + .33 * offer - .19 * raise);
        W.part(stems, 'ears_r').visible = false;
        stems.visible = t >= breakAt;
        // 在田邊為手留下一簇可摘的穗子；摘下前莖根仍在土裡。
        for (let i = 0; i < 6; i++) {
          const stalk = W.prop('stalk', i);
          stalk.position.set(crop.x + .035 * Math.cos(i * 2.4), .035, crop.z + .035 * Math.sin(i * 2.4));
          stalk.scale.set(.85, .89 + .04 * rnd(i, 4), .85);
          stalk.rotation.set(.035 * Math.sin(c * 1.2 + i), i * 2.4, .04 * Math.cos(c * 1.3 + i));
          stalk.visible = t < breakAt;
        }
        const release = sp(v + 5.45, v + 6.15, t);
        // 一手握莖，一手搓穗。遞過去時孩子先托住，再鬆手。
        const right = center.clone().add(V(-.057, -.035, .05));
        hand(dad, 'R', right, [.48, .05, -.87], [-.82, .1, -.45], .68, reach * (1 - release));
        const left = center.clone().add(V(-.095 + .026 * Math.sin((t - v) * 18) * rub, .105, .025));
        hand(dad, 'L', left, [.9, -.05, -.35], [.05, -1, 0], .34 + .25 * rub, rub + .36 * offer * (1 - rub) * (1 - release));
        for (const [side, z] of [['L', -.065], ['R', .065]]) {
          const at = center.clone().add(V(.046, -.045, z * .7));
          hand(boy, side, at, [-.92, .08, -Math.sign(z) * .25], [0, .85, -Math.sign(z) * .35], .48, accept);
        }
        A.look = gaze(dad, center); A.look[1] = mix(.53, .29, pluck);
        const toBoy = sp(S.b5[0] - .6, S.b5[0] + .55, t);
        A.look = [mix(A.look[0], gaze(dad, V(B.x, 1.0, B.z))[0], toBoy), mix(A.look[1], .18 + .06 * nods(t, S.f6), toBoy)];
        B.look = gaze(boy, center); B.look[1] = mix(B.look[1], -.18, raise);
        B.look[0] = mix(B.look[0], -.15, settle * .6);
        fade ??= fadePlane(W);
        fade.visible = t > len - 1.7; fade.material.uniforms.alpha.value = sp(len - 1.7, len, t);
      },
      shots: [
        { t: [0, v - .25], from: [[57.4, 1.52, -.66], [52.5, .94, .05], 44], to: [[53.8, 1.51, -.56], [50.05, .94, .03], 42], ap: .19, tall: { from: [[57.8, 1.60, -.66], [52.6, .9, .03], 52], to: [[54.1, 1.56, -.53], [50.05, .9, .03], 52] } },
        { t: [v - .25, v + 3.8], from: [[50.70, 1.99, -1.34], [49.67, .80, .02], 38], to: [[50.58, 1.92, -1.26], [49.73, .82, .01], 37], ap: .19, tall: { from: [[50.86, 2.16, -1.58], [49.84, .85, -.12], 51], to: [[50.74, 2.10, -1.51], [49.88, .86, -.12], 51] } },
        { t: [v + 3.8, S.b5[0] - .2], from: [[49.95, 1.90, -1.65], [49.80, .84, .22], 37], to: [[50.06, 1.87, -1.58], [49.81, .87, .22], 37], ap: .19, tall: { from: [[50.03, 2.00, -1.85], [49.93, .83, -.06], 48], to: [[50.18, 1.98, -1.85], [49.98, .83, -.06], 48] } },
        { t: [S.b5[0] - .2, S.farewell[0]], from: [[49.95, 1.51, -1.56], [49.96, .94, -.04], 44], to: [[50.03, 1.48, -1.62], [49.96, .94, -.04], 44], ap: .25, tall: { from: [[49.95, 1.74, -2.02], [49.96, .93, -.04], 49], to: [[50.07, 1.74, -2.1], [49.96, .91, -.04], 49] } },
        { t: [S.farewell[0], len], from: [[54.4, 1.65, -1.9], [49.93, .95, 0], 44], to: [[59.8, 3.9, -4.1], [47.8, 1.5, .15], 45], ap: .04, tall: { from: [[54.4, 1.8, -1.9], [49.93, .95, 0], 54], to: [[59.8, 3.9, -4.1], [48.6, 1.5, .4], 52] } },
      ],
    };
  },
};
