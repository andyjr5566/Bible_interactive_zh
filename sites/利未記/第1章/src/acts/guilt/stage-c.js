// c 段（要還幾袋）自己用的東西：草蓆上的位置、空位的記號、從陶罐舀麥子裝第六袋。
import * as T from 'three';
import { V, sp, mix, during } from '../../film/kit.js';
import { prop, lay, handAt, transfer, fallingWheat } from './stage.js';

// 草蓆放在帳棚前的空地，離爐灶和拉繩遠一點
export const MAT = V(26.9, .02, -.55);
export const bagAt = i => MAT.clone().add(V((i - 2.5) * .19, 0, .16));
export const SIX = bagAt(5);
export const DAD = SIX.clone().add(V(-.13, -.02, -.43));
export const JAR = SIX.clone().add(V(-.59, -.02, -.38));
export const BOY = MAT.clone().add(V(-.80, -.02, -.02));
// 蓋子拿下來以後，立著靠在陶罐後面（手不必繞過罐身）
const LID = JAR.clone().add(V(.08, .17, -.27));
const SCOOP = JAR.clone().add(V(.31, .016, .22));
const EMPTY = SIX.clone().add(V(.24, 0, -.17));

// 第六袋的空位：草蓆上一圈淡淡的虛線
const rings = new WeakMap();
export function emptySpot(W, show) {
  if (!rings.has(W)) {
    const g = new T.Group(), mat = new T.MeshBasicMaterial({ color: '#fff0c8', transparent: true, opacity: .8, depthWrite: false });
    for (let i = 0; i < 12; i++) {
      const o = new T.Mesh(new T.TorusGeometry(.066, .0045, 6, 6, .32), mat);
      o.rotation.set(-Math.PI / 2, 0, i * Math.PI / 6); g.add(o);
    }
    g.position.copy(SIX).add(V(0, .014, 0));
    W.world.set.parent.add(g); rings.set(W, g);
    W.onReset(() => { g.visible = false; });
  }
  rings.get(W).visible = show;
}

/** 裝第六袋，從頭到尾 8.9。t 小於 0 表示還沒開始 */
export function filling(t, W, dad) {
  // 蓋子：右手掀起來立到罐子後面
  const k = sp(.6, 1.5, t);
  const lid = prop(W, 'jarlid', transfer(JAR.clone().add(V(0, .612, 0)), LID, t, .6, 1.5, .2));
  lid.rotation.x = -1.42 * k;
  const grip = lid.position.clone().add(V(0, mix(.06, .165, k), mix(0, -.02, k)));
  // 空袋子：左手拿到空位上
  const bagPos = transfer(EMPTY, SIX, t, .7, 1.5, .09);
  // 兩勺：勺頭先朝罐裡舀，提起來轉向前面，倒進袋口
  const high = JAR.clone().add(V(.11, .74, .06)), dip = JAR.clone().add(V(.10, .60, .06));
  const above = SIX.clone().add(V(0, .31, -.12));
  const IN = Math.PI, OUT = Math.PI * 1.5;
  // 陶罐和袋口之間往前繞一點，手才不會擠到自己胸前
  const bulge = u => .2 * Math.sin(Math.PI * u);
  let handle = SCOOP.clone(), yaw = IN, angle = 0, pour = 0, full = 0, loaded = false;
  for (let i = 0; i < 2; i++) {
    const s = 2.2 + i * 2.3, x = t - s;
    full += sp(1.45, 2.0, x) / 2;
    if (x < 0 || (x >= 2.3 && i < 1)) continue;
    if (x < .5) { handle = transfer(i ? above : SCOOP, high, x, 0, .5, .08); yaw = i ? mix(OUT, IN, sp(0, .45, x)) : IN; angle = -.55 * sp(.25, .5, x); handle.z += bulge(sp(0, .5, x)); }
    else if (x < .8) { handle = transfer(high, dip, x, .5, .8, 0); yaw = IN; angle = -.55; }
    else if (x < 1.1) { handle = transfer(dip, high, x, .8, 1.1, 0); yaw = IN; angle = -.55 * (1 - sp(.8, 1.1, x)); }
    else { handle = transfer(high, above, x, 1.1, 1.5, .05); yaw = mix(IN, OUT, sp(1.1, 1.5, x)); angle = -.85 * during(1.35, 2.15, x, .3, .25); handle.z += bulge(sp(1.1, 1.5, x)); }
    loaded = x > .75 && x < 1.85;
    pour = during(1.45, 2.02, x, .12, .15);
  }
  if (t >= 6.8) { handle = transfer(above, SCOOP, t, 6.8, 7.4, .12); yaw = mix(OUT, IN, sp(6.8, 7.3, t)); angle = 0; loaded = false; }
  const scoop = prop(W, 'scoop', handle); scoop.rotation.set(0, yaw, angle, 'YXZ');
  const grain = W.part(scoop, 'scoop_f'); if (grain) grain.visible = loaded;
  if (pour > 0) {
    const mouth = V(.145, .01, 0).applyEuler(scoop.rotation).add(handle);
    fallingWheat(W, mouth, SIX.clone().add(V(0, .115 * full + .03, 0)), t, pour);
  }
  // 右手：蓋子 → 勺子
  const toScoop = sp(1.6, 2.1, t);
  const right = grip.clone().lerp(handle, toScoop);
  right.y += .36 * Math.sin(Math.PI * toScoop);
  // 拿勺子：手心朝下握住柄，手指和柄垂直
  const axis = V(1, 0, 0).applyEuler(scoop.rotation);
  const across = V(0, 1, 0).cross(axis).normalize();
  const f = V(-.5, -.25, .8).lerp(across.add(V(0, -.2, 0)), toScoop).normalize();
  lay(dad, 'R', right, f.toArray(), [0, -1, 0], mix(.75, 1.3, toScoop), sp(.1, .55, t) * (1 - sp(7.45, 7.9, t)));
  // 左手：拿空袋子、扶住袋口、最後兩手把袋口綁起來
  const side = SIX.clone().add(V(.06, .09, -.01));
  const hold = t < 1.6 ? bagPos.clone().add(V(.06, .09, -.01)) : side.clone().lerp(SIX.clone().add(V(.035, .14, 0)), sp(7.0, 7.5, t));
  handAt(dad, 'L', hold, sp(.2, .65, t) * (1 - sp(8.4, 8.9, t)), .7, -.5);
  const tie = during(7.45, 8.5, t, .3, .35);
  if (tie > 0) handAt(dad, 'R', SIX.clone().add(V(-.035, .14 + .012 * Math.sin(t * 14), 0)), tie, .85, -.5);
  const tied = t >= 8.0;
  const open = prop(W, 'sackopen', bagPos); open.visible = !tied;
  const fill = prop(W, 'sackfill', SIX); fill.scale.y = Math.max(.02, full); fill.visible = !tied && full > .01;
  const done = prop(W, 'sack', SIX, 5); done.visible = tied;
}
