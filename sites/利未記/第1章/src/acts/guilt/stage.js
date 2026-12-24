import * as T from 'three';
import { V, sp, mix, gaze, nods, rnd } from '../../film/kit.js';
import { lay, put } from '../peace/stage-ab.js';
import { palmAt } from '../peace/stage-g.js';

export { lay, put, palmAt };
export const HOME = V(30.2, 0, -5.9), HOME_YAW = -.42;
export const NEIGHBOR = V(23.9, 0, -5.6);
export const local = (x, y, z) => V(x, y, z).applyAxisAngle(V(0, 1, 0), HOME_YAW).add(HOME);
export const neighbor = (x, y, z) => V(x, y, z).applyAxisAngle(V(0, 1, 0), -.12).add(NEIGHBOR);
export function prop(W, name, at, i = 0, yaw = 0) {
  return put(W, name, at.x, at.y, at.z, i, yaw);
}
export function camp(W, other = false) {
  prop(W, 'home', HOME, 0, HOME_YAW);
  prop(W, 'hearth', V(29.6, 0, -2.2));
  if (other) prop(W, 'home', NEIGHBOR, 1, -.12);
  W.world.altar({ fire: .55, smoke: .6 });
}
export function person(pup, at, yaw, t, phase = 0) {
  Object.assign(pup.p, { x: at.x, y: at.y, z: at.z, yaw, breath: Math.sin(t * 1.43 + phase), shift: .008 * Math.sin(t * .8 + phase) });
}
export function look(pup, at, t, line, max = .92) {
  pup.p.look = gaze(pup, at, max);
  pup.p.look[1] += .07 * nods(t, line);
}
export function low(pup, k, bend = .35) {
  Object.assign(pup.p, { kneel: k, crouch: .16 * k, lean: .23 * k, bend: bend * k });
}
export function handAt(pup, name, at, k = 1, curl = .65, down = -.15) {
  const s = name === 'L' ? 1 : -1;
  lay(pup, name, at, pup.vec(V(-s * .1, down, 1)).toArray(), pup.vec(V(-s, -.12, 0)).toArray(), curl, k);
}
export function below(pup, name, at, k = 1) {
  lay(pup, name, at, pup.vec(V(0, .05, 1)).toArray(), [0, 1, 0], .22, k);
}
export function arc(a, b, k, h = .12) {
  const pos = a.clone().lerp(b, k);
  pos.y += h * Math.sin(Math.PI * k);
  return pos;
}
export function transfer(a, b, t, start, finish, height = .08) {
  return arc(a, b, sp(start, finish, t), height);
}
// 兩手在同一個交接位置停留，再由接的人拿走。
export function exchange(giver, receiver, gHand, rHand, from, middle, to, t, start, meet, release, finish) {
  const at = t <= meet ? transfer(from, middle, t, start, meet) : transfer(middle, to, t, release, finish);
  const g = 1 - sp(release, release + .45, t), r = sp(meet - .6, meet, t);
  handAt(giver, gHand, t <= release ? at : middle, g, .78);
  handAt(receiver, rHand, t <= meet ? middle.clone().add(V(0, -.025, 0)) : at.clone().add(V(0, -.025, 0)), r, .78);
  return at;
}
export function joinedHands(dad, boy, k = 1) {
  const a = dad.toWorld(V(-.27, .77, .08)), b = boy.toWorld(V(.19, .72, .08));
  const at = a.lerp(b, .5);
  handAt(dad, 'R', at, k, .65, -.7);
  handAt(boy, 'L', at, k, .65, .1);
  return at;
}
export function shot(start, end, from, to, tallFrom, tallTo = tallFrom, ap = .25) {
  return { t: [start, end], from, to, tall: { from: tallFrom, to: tallTo }, ap };
}
// 麥粒逐粒從勺口落到袋口，每一格由時間重新算。
const grains = new WeakMap();
export function fallingWheat(W, from, to, t, amount) {
  if (!grains.has(W)) {
    const geo = new T.SphereGeometry(1, 6, 4), mat = new T.MeshStandardMaterial({ color: '#cfa45d', roughness: .9 });
    const pieces = Array.from({ length: 64 }, () => {
      const o = new T.Mesh(geo, mat); W.world.set.parent.add(o); return o;
    });
    grains.set(W, pieces);
    W.onReset(() => pieces.forEach(o => { o.visible = false; }));
  }
  grains.get(W).forEach((o, i) => {
    const phase = (t * 3.4 + rnd(i, 11)) % 1;
    o.visible = i < 64 * amount;
    o.position.copy(from).lerp(to, phase * phase);
    o.position.x += (rnd(i, 12) - .5) * .035 * phase;
    o.position.z += (rnd(i, 13) - .5) * .035 * phase;
    o.scale.set(.0032, .0058, .0025);
    o.rotation.set(t * 9 + i, i * 2.1, t * 6 + i);
  });
}
// 淡出額外的麥袋，材質為這一袋獨立複製，避免改到其他道具。
const faded = new WeakMap();
export function fadeBag(o, opacity) {
  if (!faded.has(o)) {
    const mats = [];
    o.traverse(m => { if (m.isMesh) {
      const original = m.material;
      m.material = original.clone();
      m.material.defines = { ...original.defines }; // clone 會丟掉貼圖座標的設定
      m.material.onBeforeCompile = original.onBeforeCompile;
      m.material.customProgramCacheKey = original.customProgramCacheKey;
      m.material.transparent = true; m.material.depthWrite = false; mats.push(m.material);
    } });
    faded.set(o, mats);
  }
  o.visible = opacity > .005;
  for (const m of faded.get(o)) m.opacity = opacity;
}
const highlights = new WeakMap();
export function highlightBag(o, power) {
  if (!highlights.has(o)) {
    const mats = [];
    o.traverse(m => {
      if (!m.isMesh) return;
      const original = m.material;
      m.material = original.clone();
      m.material.defines = { ...original.defines }; // clone 會丟掉貼圖座標的設定
      m.material.onBeforeCompile = original.onBeforeCompile;
      m.material.customProgramCacheKey = original.customProgramCacheKey;
      mats.push(m.material);
    });
    highlights.set(o, mats);
  }
  for (const m of highlights.get(o)) {
    m.emissive?.set('#e5af54');
    if (m.emissive) m.emissiveIntensity = power * .35;
  }
}
