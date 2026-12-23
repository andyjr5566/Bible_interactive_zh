import * as T from 'three';
import { V, cues, sp, mix, clamp, during, held, nods, rnd } from '../../../film/kit.js';
import { turn, armDir } from '../../../film/rig.js';

export const X = 27.2, Z = .30;
export const BOWL = V(X, .022, Z), OIL = V(X - .38, .02, Z);
export const DISH = V(X + .20, .02, Z - .24), SALT = V(X + .19, .02, Z - .53);
export const HONEY = V(X + .52, .02, Z + .27);
export const RESIN = ['tear', 'tearb', 'tearc'];
export const resinAt = (i) => DISH.clone().add(V(.028 * Math.cos(i * Math.PI / 3), .013, .028 * Math.sin(i * Math.PI / 3)));

export function prop(W, name, at, i = 0) {
  const o = W.prop(name, i);
  o.position.copy(at);
  return o;
}

// Aim the palm, accounting for the distance from the wrist.
export function hand(pup, name, at, f, n, curl = .35, k = 1) {
  const side = name === 'L' ? 1 : -1;
  f = f.clone().normalize(); n = n.clone().normalize();
  const target = { at: at.clone().addScaledVector(f, -.062 * pup.k).addScaledVector(n, -.012), f, n, pole: pup.vec(V(side * .85, -.4, -.65)) };
  blendHand(pup, name, target, curl, k);
}

function blendHand(pup, name, target, curl, k) {
  const old = pup.p.hands[name];
  if (old) {
    for (const key of ['at', 'f', 'n', 'pole']) target[key] = old[key].clone().lerp(target[key], k);
    const prev = pup.p.curl[name];
    curl = Array.isArray(curl) ? curl.map((v, i) => mix(Array.isArray(prev) ? prev[i] : prev, v, k)) : mix(prev, curl, k);
  }
  pup.p.hands[name] = target;
  pup.p.curl[name] = curl;
}

// Solve from the bent index finger's tip back to the wrist.
export function pinch(pup, name, at, f, n, k = 1) {
  const side = name === 'L' ? 1 : -1, d = armDir(side);
  const out = V(0, 0, 1).cross(d).multiplyScalar(side);
  if (out.x * side < 0) out.negate();
  const palm = out.clone().negate(), axis = d.clone().cross(palm).normalize();
  f = f.clone().normalize(); n = n.clone().normalize();
  const curl = 1.03, a = pup.rest['f0a' + name], b = pup.rest['f0b' + name];
  const segment = b.clone().sub(a);
  const grab = a.clone().sub(pup.rest['hand' + name])
    .add(segment.clone().applyAxisAngle(axis, curl * 1.25))
    .add(segment.clone().multiplyScalar(.90).applyAxisAngle(axis, curl * 2.7));
  const offset = grab.clone().applyQuaternion(turn(d, palm, f, n));
  blendHand(pup, name, { at: at.clone().sub(offset), grab, f, n, pole: pup.vec(V(side * .85, -.35, -.55)) }, [curl, .72, .8, .82, .85], k);
}

export function fingertip(pup, name) {
  const a = pup.rest['f0a' + name], b = pup.rest['f0b' + name];
  return pup.at('f0b' + name, b.clone().sub(a).multiplyScalar(.90));
}

export function closeThumb(pup, name, k = 1) {
  const first = pup.b['ta' + name];
  const a = first.getWorldPosition(V());
  const tip = pup.at('tb' + name, pup.rest['tb' + name].clone().sub(pup.rest['ta' + name]).multiplyScalar(.86));
  const index = fingertip(pup, name), target = index.clone().lerp(tip, .15);
  const q = new T.Quaternion().setFromUnitVectors(tip.clone().sub(a).normalize(), target.sub(a).normalize());
  pup.world('ta' + name, q.slerp(new T.Quaternion(), 1 - k).multiply(first.getWorldQuaternion(new T.Quaternion())));
}

const streams = new WeakMap();
export function stream(W, name, from, to, radius, color) {
  if (!streams.has(W)) {
    streams.set(W, new Map());
    W.onReset(() => { for (const o of streams.get(W).values()) o.visible = false; });
  }
  const cache = streams.get(W);
  if (!cache.has(name)) {
    const o = new T.Mesh(new T.CylinderGeometry(.76, 1, 1, 12), new T.MeshPhysicalMaterial({ color, roughness: .15, clearcoat: 1, clearcoatRoughness: .08 }));
    W.world.set.parent.add(o); cache.set(name, o);
  }
  const o = cache.get(name), delta = from.clone().sub(to);
  o.visible = delta.length() > .002;
  o.position.copy(from).lerp(to, .5);
  o.quaternion.setFromUnitVectors(V(0, 1, 0), delta.normalize());
  o.scale.set(radius, from.distanceTo(to), radius);
}

// Both scenes use this exact resting arrangement.
export function camp(W, { oil = 1, tears = 6, salt = 0 } = {}) {
  W.show(W.dad, W.boy);
  prop(W, 'home', V(30.2, 0, -5.9)).rotation.y = -.42;
  prop(W, 'hearth', V(29.6, 0, -2.2));
  prop(W, 'mat', V(X, 0, Z - .05));
  W.world.altar({ fire: .55, smoke: .7 });
  const bowl = W.bowl({ at: BOWL, oil, tears, salt });
  const jar = prop(W, 'oiljar', OIL), dish = prop(W, 'dish', DISH);
  const saltdish = prop(W, 'saltdish', SALT), honey = prop(W, 'honeyjar', HONEY);
  const dipper = prop(W, 'dipper', HONEY.clone().add(V(0, .28, 0)));
  dipper.rotation.z = -.13;
  for (let i = tears; i < 6; i++) prop(W, RESIN[i % 3], resinAt(i), 40 + i).rotation.y = rnd(i, 5) * 6.28;
  const dad = W.dad, boy = W.boy;
  Object.assign(dad.p, { x: X - .10, z: Z - .61, yaw: .06, kneel: 1, crouch: .13, lean: .32, bend: .40, look: [.10, .34] });
  Object.assign(boy.p, { x: X + .47, z: Z - .10, yaw: -1.40, kneel: 1, lean: .22, bend: .34, look: [0, .33], tilt: -.05 });
  hand(dad, 'L', V(X + .11, .22, Z - .23), V(-.12, -.56, .83), V(0, -1, -.65), .16);
  hand(dad, 'R', V(X - .115, .22, Z - .23), V(.12, -.56, .83), V(0, -1, -.65), .16);
  for (const [name, x] of [['L', .095], ['R', -.095]]) {
    hand(boy, name, boy.toWorld(V(x, .22, .16)), boy.vec(V(0, -.65, 1)), boy.vec(V(0, -1, -.65)), .23);
  }
  return { bowl, jar, dish, saltdish, honey, dipper };
}

export const view = (camera, look, fov) => [[X + camera[0], camera[1], Z + camera[2]], [X + look[0], look[1], Z + look[2]], fov];
export const endView = view([-.85, 1.02, 2.35], [.12, .37, -.12], 35);
export const endTall = view([-.95, 1.2, 2.8], [.13, .49, -.10], 48);

export default {
  id: 'a', name: '細麵、油、乳香', light: 'morning', bed: { wind: .25, fire: .02 },
  build(D) {
    const q = cues(D, .8);
    q.say('a1', .8); q.say('a2', 6.65); q.say('b1', .60); q.say('f1', 1.5);
    const S = q.S, len = q.t;
    const pourFrom = S.a2[0] + 1.5, pourTo = S.a2[0] + 4.25;
    const resinFrom = S.a2[0] + 4.95, resinTo = S.b1[0] - .25;
    const span = (resinTo - resinFrom) / 6;
    const resinState = (t) => {
      const j = Math.min(5, Math.max(0, Math.floor((t - resinFrom) / span)));
      const phase = clamp((t - resinFrom - j * span) / span);
      return { j, phase, count: t >= resinTo ? 6 : j + (phase >= .78 ? 1 : 0) };
    };
    return {
      S, stops: q.stops, len, shade: [X, Z],
      sfx: [{ at: pourFrom, n: 'pour', v: .26 }, { at: pourTo + .7, n: 'pat', v: .24 }],
      act(t, c, W) {
        const { j, phase, count } = resinState(t);
        const { bowl, jar } = camp(W, { oil: clamp((t - pourFrom) / (pourTo - pourFrom)), tears: count });
        const dad = W.dad, boy = W.boy;
        const liftFrom = S.a2[0] + .1, liftTo = pourTo + .95, lift = during(liftFrom, liftTo, t, 1.1, .85), grasp = held(liftFrom, liftTo, t, .7, .55);
        if (grasp > 0) {
          const tilt = during(pourFrom - .55, pourTo + .55, t, .55, .55);
          const lip = V(X - .045, .39, Z - .018);
          jar.rotation.z = -1.88 * tilt;
          const mouth = V(.044, .197, 0).applyQuaternion(jar.quaternion);
          jar.position.copy(OIL).lerp(lip.clone().sub(mouth), lift);
          jar.updateMatrixWorld(true);
          const handle = jar.localToWorld(V(-.072, .13, 0));
          hand(dad, 'R', handle, V(.45, -.65, .40).applyQuaternion(jar.quaternion), V(.7, -.1, .6).applyQuaternion(jar.quaternion), .84, grasp);
          if (t >= pourFrom && t <= pourTo) {
            const from = jar.localToWorld(V(.044, .197, 0));
            const surface = bowl.o.localToWorld(V(-.044, .137, -.018));
            stream(W, 'oil', from, surface, .0034 + .0004 * Math.sin(t * 13), '#c58b2e');
          }
        }
        if (t >= resinFrom && t < resinTo) {
          const from = resinAt(j).add(V(0, .012, 0));
          const to = bowl.tear(j).add(V(0, .012, 0));
          const transfer = sp(.23, .68, phase);
          const point = from.clone().lerp(to, transfer);
          point.y += .12 * Math.sin(Math.PI * transfer);
          if (phase < .23) point.y += .11 * (1 - sp(0, .23, phase));
          if (phase >= .78) {
            point.lerp(resinAt(Math.min(j + 1, 5)).add(V(0, .122, 0)), sp(.78, 1, phase));
            point.y += .05 * Math.sin(Math.PI * sp(.78, 1, phase));
          }
          const k = sp(resinFrom, resinFrom + .26, t) * (1 - sp(resinTo - .25, resinTo, t));
          dad.p.lean += .22 * k; dad.p.bend += .25 * k; dad.p.crouch += .13 * k;
          pinch(dad, 'L', point, V(-.12, -.91, .33), V(-.12, -.36, -.92), k);
        }
        const ask = during(S.b1[0] - .35, S.f1[0] + .55, t, .55, .68);
        const answer = during(S.f1[0] - .20, S.f1[1] + .65, t, .55, .65);
        boy.p.look = [mix(0, .62, ask + .35 * answer), mix(.33, -.38, ask + .4 * answer)];
        boy.p.tilt -= .15 * ask; boy.p.bend -= .20 * ask;
        dad.p.look = [mix(.1, 1.0, answer), mix(.34, -.10, answer) + .07 * nods(t, S.f1)];
        dad.p.twist = .15 * answer;
      },
      late(t, c, W) {
        if (t < resinFrom || t >= resinTo) return;
        const { j, phase } = resinState(t), dad = W.dad;
        closeThumb(dad, 'L', during(.15, .88, phase, .1, .1));
        if (phase >= .23 && phase < .78) {
          const tear = W.prop(RESIN[j % 3], 40 + j);
          tear.position.copy(fingertip(dad, 'L')).y -= .012;
        }
      },
      shots: [
        { t: [0, S.a2[0] - .32], from: view([1.75, 1.22, 3.35], [-.62, .58, -.95], 38), to: view([1.25, 1.06, 2.75], [-.30, .44, -.60], 36), focus: [X, .5, Z], ap: .4, tall: { from: view([2.7, 1.6, 4.2], [.0, .66, -.8], 49), to: view([2.2, 1.45, 3.6], [.1, .58, -.6], 48) } },
        { t: [S.a2[0] - .32, resinFrom], from: view([-.80, 1.28, 1.04], [-.23, .33, 0], 31), to: view([-.73, 1.19, .94], [-.23, .32, 0], 30), focus: [X - .10, .25, Z], ap: 0, tall: { from: view([-.9, 1.33, 1.13], [-.10, .31, 0], 43), to: view([-.83, 1.23, 1.03], [-.10, .30, 0], 42) } },
        { t: [resinFrom, S.b1[0] - .3], from: view([.10, .96, 1.03], [.10, .22, .04], 28), to: view([.05, .90, .99], [.10, .21, .04], 28), focus: [X + .08, .17, Z], ap: 0, tall: { from: view([.35, 1.22, 1.12], [.09, .26, .03], 43), to: view([.30, 1.16, 1.07], [.09, .25, .03], 42) } },
        { t: [S.b1[0] - .3, S.f1[0] - .20], from: view([-.92, .90, 1.95], [.30, .40, -.12], 35), to: view([-.85, .88, 1.87], [.31, .40, -.12], 35), focus: 'boy', ap: .75, tall: { from: view([-1.0, 1.02, 2.0], [.46, .52, -.08], 48), to: view([-.95, .99, 1.93], [.46, .52, -.08], 48) } },
        { t: [S.f1[0] - .20, len], from: view([-.68, 1.0, 2.15], [.06, .40, -.20], 35), to: endView, focus: 'dad', ap: .5, tall: { from: view([-.86, 1.15, 2.6], [.13, .53, -.17], 48), to: endTall } },
      ],
    };
  },
};
