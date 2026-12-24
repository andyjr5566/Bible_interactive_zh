// d、e 兩段用：捧著板子送上壇、壇上兩塊脂油、亮燈的帳棚口。
import { V, sp, H } from '../../film/kit.js';
import { prop, handAt } from './stage.js';
import { makeFlames } from '../../film/flame.js';

const fires = new WeakMap();
/** 另外加的小火苗（壇上、帳棚口） */
export function spark(W, at, size, i) {
  if (!fires.has(W)) { const f = makeFlames(W.world.set.parent); fires.set(W, f); W.onReset(() => f.hide()); }
  fires.get(W)(at, size, i);
}

/** 祭司兩手端著木板。at 是板子底面中心（世界座標），tilt 往前倒多少 */
export function boardHold(W, P, at, tilt = 0, mixK = 1) {
  const b = prop(W, 'board', at);
  b.rotation.set(0, P.p.yaw + H, 0);
  b.rotateOnWorldAxis(P.vec(V(1, 0, 0)), tilt);
  b.scale.setScalar(.8);
  for (const [n, s] of [['L', 1], ['R', -1]]) {
    P.p.hands[n] = { at: at.clone().add(V(s * .185, -.012 + .17 * Math.sin(tilt), -.17).applyAxisAngle(V(0, 1, 0), P.p.yaw)), f: P.vec(V(-s * .06, .1 - tilt, 1)).normalize(), n: P.vec(V(-s * .8, .62, 0)).normalize(), pole: P.vec(V(s * .75, -.7, -.5)), mix: mixK };
    P.p.curl[n] = [.12, .16, .2, .24, .14];
  }
  return b;
}
/** 帳棚口的燈一盞亮起：小火苗加大一點，遠遠的才看得到 */
export function tentLight(W, i, at, k) {
  if (k <= 0) return;
  W.lamp(i, at, 0, 1.7 * k);
  spark(W, at.clone().add(V(0, .2, 0)), .26 * k * (1 + .3 * (1 - sp(.5, 1, k))), 30 + i);
}
/** 牽手：比共用的高一點，爸爸的手臂才搆得到 */
export function holdHands(dad, boy, k = 1) {
  const at = dad.toWorld(V(-.25, .89, .08)).lerp(boy.toWorld(V(.2, .79, .08)), .5);
  handAt(dad, 'R', at, k, .65, -.7);
  handAt(boy, 'L', at, k, .65, .1);
}
/** 臉前補一點柔光。借用油燈組沒用到的那盞燈（中途加燈，畫面會頓一下） */
export function faceLight(W, pup, power, side = 0) {
  const l = W.world.set.parent.children.filter((o) => o.isPointLight && o.color.getHexString() === 'ffb56b')[4];
  if (!l || power <= 0) return;
  l.position.copy(pup.toWorld(V(side, 1.75, .8)));
  l.intensity = power;
}
