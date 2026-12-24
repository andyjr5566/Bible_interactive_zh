// a、b、e 三段（都是晚上）自己用的：夜裡的營地、布幔透出的火光、會幕的雲調暗、天邊發藍。
import * as T from 'three';
import { V } from '../../film/kit.js';
import { U } from '../../film/craft.js';
import { camp, prop, local, HOME } from './stage.js';

const clouds = new WeakMap(), skies = new WeakMap(), curtains = new WeakMap();
const sceneOf = (W) => W.world.set.parent;

/** 空氣裡的浮塵：夜裡近拍會變成白點 */
export function noDust(W) {
  const o = sceneOf(W).children.find((m) => m.renderOrder === 7 && m.material?.uniforms?.op?.value === .75);
  if (o) o.visible = false; // 下一格 W.reset 會放回來
}

/** 會幕上面的雲：夜裡調得很淡 */
export function dimCloud(W, op = .12) {
  let o = clouds.get(W);
  if (!o) {
    o = sceneOf(W).children.find((m) => m.renderOrder === 3 && m.material?.uniforms?.op);
    clouds.set(W, o); const base = o.material.uniforms.op.value;
    W.onReset(() => { o.material.uniforms.op.value = base; });
  }
  o.material.uniforms.op.value = op;
}

/** 院子裡的火光從白布幔透出來：下面亮、上面暗。k 是亮度 */
export function glowCurtain(W, k) {
  let u = curtains.get(W);
  if (!u) {
    curtains.set(W, u = { value: 0 });
    const done = new Set();
    W.world.set.getObjectByName('linen').traverse((o) => {
      const m = o.material; if (!o.isMesh || done.has(m)) return; done.add(m);
      const bake = m.onBeforeCompile, key = m.customProgramCacheKey?.() ?? '';
      m.onBeforeCompile = (sh, r) => {
        bake.call(m, sh, r); sh.uniforms.uNightGlow = u;
        sh.vertexShader = 'varying vec3 vNight;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvNight=(modelMatrix*vec4(transformed,1.)).xyz;');
        sh.fragmentShader = 'uniform float uNightGlow;varying vec3 vNight;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          { float low=1.-smoothstep(.1,2.5,vNight.y); float near=.35+.65*exp(-length(vNight.xz)*.055);
            float fold=.82+.18*sin((vNight.x+vNight.z)*5.3)*sin((vNight.x-vNight.z)*1.7);
            totalEmissiveRadiance+=vec3(1.,.36,.07)*uNightGlow*(.18+.82*low*low)*near*fold; }`);
      };
      m.customProgramCacheKey = () => key + '-night'; m.needsUpdate = true;
    });
    W.onReset(() => { u.value = 0; });
  }
  u.value = k * (1 + .05 * Math.sin(U.time.value * 6.7) + .03 * Math.sin(U.time.value * 11.3));
}

/** 天邊一點點發藍：k 0～1 */
export function dawn(W, k) {
  let s = skies.get(W);
  if (!s) {
    const dome = sceneOf(W).children.find((m) => m.renderOrder === -10);
    skies.set(W, s = { u: dome.material.uniforms, base: null });
    W.onReset(() => { if (s.base) { s.u.low.value.copy(s.base[0]); s.u.mid.value.copy(s.base[1]); s.u.hot.value.copy(s.base[2]); s.base = null; } });
  }
  if (k <= 0) return;
  s.base ??= [s.u.low.value.clone(), s.u.mid.value.clone(), s.u.hot.value.clone()];
  s.u.low.value.copy(s.base[0]).lerp(new T.Color().setRGB(.20, .34, .62), k);
  s.u.mid.value.copy(s.base[1]).lerp(new T.Color().setRGB(.07, .13, .30), k);
  s.u.hot.value.copy(s.base[2]).lerp(new T.Color().setRGB(.42, .48, .72), k);
}

/** 一盞燈：小火苗＋暖光。i 0～3 */
export function lamp(W, i, at, power, { h = .045, lift = .18, reach = 5, dish = true } = {}) {
  if (dish) { prop(W, 'lamp', at, i); }
  const tip = at.clone().add(V(dish ? .065 : 0, .042, 0));
  W.manualFlame(tip, h, i);
  const l = W.manualLamps[i];
  l.position.copy(tip).y += lift; l.distance = reach;
  l.intensity = power * (1 + .05 * Math.sin(U.time.value * 7.3 + i) + .03 * Math.sin(U.time.value * 12.1 + i));
}

/** 遠景的營地：帳棚全黑，兩三頂有一點燈，布幔後面透出橘光 */
export function nightCamp(W, far = true) {
  camp(W);
  W.manualFire(.8, .16);
  dimCloud(W);
  glowCurtain(W, .42);
  noDust(W);
  if (far) {
    for (const [i, at, p] of [[1, V(22.2, .02, 5.0), 3], [2, V(36.8, .02, -8.0), 3], [3, local(-1.45, .02, .6), 1.4]])
      lamp(W, i, at, p, { h: i === 3 ? .12 : .24, lift: .5, reach: 6, dish: false });
  }
}
// 手機直拿：視角很窄，鏡頭要同時框住壇和帳棚
export const WIDE_TALL = [[58, 14, 14], [12, 1, -3.5], 54];
/** 短短一兩步的走動（stroll 要走兩秒以上，一步的距離會衝過頭） */
export function step(p, a, b, k, from, to) {
  const e = k * k * (3 - 2 * k), d = a.distanceTo(b), dir = Math.atan2(b.x - a.x, b.z - a.z);
  const near = (x, y) => x + Math.atan2(Math.sin(y - x), Math.cos(y - x));
  p.x = a.x + (b.x - a.x) * e; p.z = a.z + (b.z - a.z) * e;
  const turn = near(from, dir), u = Math.min(1, k / .35), w = Math.max(0, (k - .65) / .35);
  const mid = from + (turn - from) * u * u * (3 - 2 * u);
  p.yaw = mid + (near(mid, to) - mid) * w * w * (3 - 2 * w);
  const amt = Math.sin(Math.PI * Math.min(1, Math.max(0, k)));
  p.walk = amt > .01 ? { phase: e * d / .44, stride: .44, amt } : null;
}
export { HOME };
