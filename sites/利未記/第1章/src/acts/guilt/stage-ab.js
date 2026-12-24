// a、b 兩段自己用的：平放的麥袋串、蓋在人身上的毯子。
import * as T from 'three';
import { V, mix } from '../../film/kit.js';
import { prop } from './stage.js';

/** 五袋串在一起。at 是繩圈的位置；flat 0 提著垂下來，1 整串躺在地上（袋子朝 yaw 的反方向攤開） */
export function sacks(W, at, flat = 0, yaw = 0) {
  const o = prop(W, 'sackrow', at);
  o.rotation.set(1.55 * flat, yaw, 0, 'YXZ');
  return o;
}

const made = new WeakMap();
/** 蓋在躺著的人身上的毯子：head 是肩膀那一端，foot 是腳那一端；high 是身體拱起多高（0 = 攤平在蓆子上） */
export function blanket(W, i, head, foot, high = 1, flat = false) {
  let list = made.get(W);
  if (!list) { made.set(W, list = []); W.onReset(() => list.forEach(o => { if (o) o.visible = false; })); }
  let o = list[i];
  if (!o) {
    const bed = W.prop('bedding', 9);
    let mat; bed.traverse(m => { if (m.isMesh && m.name === 'bedding_b') mat = m.material; });
    bed.visible = false;
    const geo = new T.PlaneGeometry(1, 1, 24, 36);
    mat = mat.clone(); // 只改雙面，紋路照原來的布
    const src = bed.getObjectByName('bedding_b').material;
    mat.defines = { ...src.defines }; mat.onBeforeCompile = src.onBeforeCompile; mat.customProgramCacheKey = src.customProgramCacheKey;
    mat.side = T.DoubleSide; mat.vertexColors = false;
    o = list[i] = new T.Mesh(geo, mat); o.castShadow = o.receiveShadow = true;
    W.world.set.parent.add(o);
  }
  o.visible = true;
  const along = foot.clone().sub(head), side = V(along.z, 0, -along.x).normalize();
  const p = o.geometry.attributes.position, uv = o.geometry.attributes.uv;
  for (let k = 0; k < p.count; k++) {
    const u = uv.getX(k) * 2 - 1, v = 1 - uv.getY(k); // u 橫向 -1～1，v 從肩到腳
    const body = v < .42 ? .27 + .07 * Math.sin(v / .42 * Math.PI / 2) : .34 - .22 * Math.min(1, (v - .42) / .45);
    const end = v > .9 ? 1 - .7 * (v - .9) / .1 : 1;
    const half = flat ? mix(.24, .31, Math.min(1, v / .2)) : .31 - .05 * v + .015 * Math.sin(v * 17);
    // flat：仰躺的人，毯子貼著身體、兩邊垂到蓆子上，只露頭
    const lie = v < .7 ? .245 + .02 * Math.sin(v / .7 * Math.PI) : .245 - .055 * (v - .7) / .3;
    const h = .045 + high * (flat ? (lie - .045) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 4)), .55) : body * end * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.4)), .6))
      + (flat ? .35 + .65 * high : 1) * (.014 * Math.sin(v * 23 + u * 4) * (1 - .6 * Math.abs(u)) + .008 * Math.sin(u * 11 - v * 9)) * (flat ? .6 : 1);
    const q = head.clone().addScaledVector(along, v).addScaledVector(side, u * half);
    p.setXYZ(k, q.x, flat && v < .01 ? Math.min(h, .12) : Math.max(.035, h), q.z); // 仰躺的毯子：肩頭那一邊往下收口，不留縫
  }
  p.needsUpdate = true; o.geometry.computeVertexNormals(); o.geometry.computeBoundingSphere();
  return o;
}
