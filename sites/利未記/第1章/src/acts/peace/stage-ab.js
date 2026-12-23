// a、b 兩段共用：帳棚前的營地、手的擺法、羊背的高度、爸爸手上那捲繩子。
import * as T from 'three';
import { V, mix } from '../../film/kit.js';
import { hand } from '../grain/scenes/a.js';

export function put(W, name, x, y, z, i = 0, yaw = 0) {
  const o = W.prop(name, i);
  o.position.set(x, y, z); o.rotation.y = yaw;
  return o;
}

export function camp(W) {
  put(W, 'home', 30.2, 0, -5.9, 0, -.42);
  put(W, 'hearth', 29.6, 0, -2.2);
  W.world.altar({ fire: .55, smoke: .65 });
}

/** 手心放到 at；f 指尖方向、n 手心朝向（世界座標）；k 從垂手慢慢過去的程度 */
export function lay(pup, name, at, f, n, curl = .3, k = 1) {
  if (k <= 0) return;
  delete pup.p.hands[name];
  hand(pup, name, at, V(...f), V(...n), curl);
  pup.p.hands[name].mix = k;
}

/** 兩個手部目標之間慢慢換過去（手已經有目標時用） */
export function move(pup, name, at, f, n, curl, k) {
  if (k <= 0) return;
  if (!pup.p.hands[name]) return lay(pup, name, at, f, n, curl, k);
  hand(pup, name, at, V(...f), V(...n), curl, k);
  pup.p.hands[name].mix = mix(pup.p.hands[name].mix ?? 1, 1, k);
}

// 母羊背上的高度：x 是沿身體的位置（正的朝頭），量自模型
const BACK = [[-.55, .55], [-.5, .60], [-.4, .69], [-.3, .73], [-.2, .74], [.2, .735], [.3, .78], [.4, .84]];
export function back(z) {
  let i = 1; while (i < BACK.length - 1 && z > BACK[i][0]) i++;
  const [a, b] = [BACK[i - 1], BACK[i]];
  return mix(a[1], b[1], Math.max(0, Math.min(1, (z - a[0]) / (b[0] - a[0]))));
}

// 爸爸手上整理的那捲繩子
let coil;
export function ropeCoil(W) {
  if (!coil) {
    coil = new T.Group();
    const mat = W.rope.mesh.material;
    for (let i = 0; i < 4; i++) {
      const o = new T.Mesh(new T.TorusGeometry(.095 - i * .004, .0105, 8, 36), mat);
      o.rotation.set(Math.PI / 2 + .09 * Math.sin(i * 2.3), .08 * Math.cos(i * 1.7), 0);
      o.position.set(.006 * Math.sin(i * 3), i * .011 - .016, .005 * Math.cos(i * 2));
      o.castShadow = true; coil.add(o);
    }
    const tail = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V(.092, .0, 0), V(.12, -.01, .05), V(.085, -.018, .11), V(.02, -.02, .125)]), 24, .0105, 8), mat);
    tail.castShadow = true; coil.add(tail);
    coil.name = 'ropecoil';
    W.world.set.parent.add(coil);
    W.onReset(() => { coil.visible = false; });
  }
  coil.visible = true;
  return coil;
}
