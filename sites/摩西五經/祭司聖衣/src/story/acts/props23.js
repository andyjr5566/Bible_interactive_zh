// 第二、三幕自己要用的小物。寫法和 ../props.js 一樣：回傳一個 Group，會變化的放 userData.set(p)、會換色的放 userData.color(c)。
import * as T from 'three';
import { V, mat, group, clamp, add, box, rod } from '../props.js';
import { loadParts, paint } from '../../three/kit.js';

// 織機，和 props.js 的 loom 同一個樣子；布兩面都看得到，鏡頭可以從背後拍，梭子另外放（要跟著手走）
const LOOM = { y0: .2, H: 1.48, half: .52 };
function loom(look) {
  const g = group(), wood = look('wood'), warp = look('linen');
  for (const x of [-.62, .62]) { box(g, wood, .075, 1.8, .08, x, .9); box(g, wood, .11, .09, .55, x, .045); }
  for (const y of [.18, 1.72]) rod(g, wood, [-.62, y, 0], [.62, y, 0], .043);
  for (let i = 0; i < 76; i++) rod(g, warp, [-LOOM.half + i * 1.04 / 75, .2, 0], [-LOOM.half + i * 1.04 / 75, 1.72, 0], .0014);
  const woven = paint(mat('#eadfc4', 0, 1), 'float r=floor(p.y*64.),q=.5-.5*cos(p.y*402.1),k=vn(vec3(r*1.7,p.x*7.,0.));diffuseColor.rgb*=.76+.17*q+.14*k;diffuseColor.rgb*=.94+.10*vn(vec3(p.x*60.,p.y*3.,1.));');
  woven.side = T.DoubleSide;
  // 布的形狀照實際高度重畫，紋路才不會被拉長；正面朝織機背後，那是鏡頭看的方向
  const geo = new T.PlaneGeometry(1.04, 1, 1, 24).rotateY(Math.PI), p = geo.attributes.position, panel = add(g, geo, woven, 0, 0, -.003), bar = rod(g, wood, [-.58, 0, .030], [.58, 0, .030], .016);
  g.userData.set = (t) => {
    t = clamp(t, 0, 1); const h = Math.max(.001, LOOM.H * t);
    for (let i = 0; i < p.count; i++) p.setY(i, LOOM.y0 + h * (1 - Math.floor(i / 2) / 24));
    p.needsUpdate = true; geo.computeBoundingSphere(); panel.visible = t > 0;
  };
  g.userData.bar = bar; g.userData.set(0); return g;
}

// 腰帶的布：平放在桌上，左邊繡好了，右邊還是素的。p 是繡到哪裡（0～1）。寬四指、三色花，圖樣和身上那條同一張
export const BAND = { L: .72, W: .082 };
function sashwork(look) {
  const g = group(), m = look('sash'), edge = { value: 0 }, inner = m.onBeforeCompile, geo = new T.PlaneGeometry(BAND.L, BAND.W, 120, 6), q = geo.attributes.position, uv = geo.attributes.uv;
  m.onBeforeCompile = (s) => {
    inner(s); s.uniforms.uEdge = edge;
    s.fragmentShader = s.fragmentShader.replace('varying vec3 vObj;', 'varying vec3 vObj;uniform float uEdge;')
      .replace('#include <roughnessmap_fragment>', '{vec2 c=floor(vObj.xy*520.);float n=vn(vec3(c*.37,3.)),k=step(uEdge+(n-.5)*.030,vObj.x);vec3 plain=vec3(.64,.56,.42)*(.86+.24*vn(vec3(vObj.xy*900.,1.)));diffuseColor.rgb=mix(diffuseColor.rgb,plain,k);}\n#include <roughnessmap_fragment>');
  };
  m.customProgramCacheKey = () => 'p2sash';
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i); uv.setX(i, x / (BAND.W * 3) + .5); q.setZ(i, .0022 + .0016 * Math.sin(x * 21) * Math.cos(y * 30)); }
  geo.computeVertexNormals(); const o = add(g, geo, m); o.rotation.x = -Math.PI / 2;
  g.userData.set = (t) => { edge.value = -BAND.L / 2 + BAND.L * clamp(t, 0, 1); };
  g.userData.set(0);
  const maps = [m.map, m.bumpMap].filter(Boolean);
  g.userData.ready = (async () => { const until = Date.now() + 5000; while (maps.some((t) => !t.image) && Date.now() < until) await new Promise((r) => setTimeout(r, 40)); })();
  return g;
}
// 針上的線：從布面拉到針眼，長一公尺，用 scale 調長短
function thread() { const g = group(), m = mat('#27367f', 0, 1), o = add(g, new T.CylinderGeometry(.0011, .0011, 1, 6), m, 0, .5); o.castShadow = false; g.userData.color = (c) => m.color.set(c); return g; }
function shuttle(look) { const g = group(), s = new T.Shape(); s.moveTo(-.12, 0); s.quadraticCurveTo(0, .034, .12, 0); s.quadraticCurveTo(0, -.034, -.12, 0); add(g, new T.ExtrudeGeometry(s, { depth: .018, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 2 }), look('wood'), 0, 0, -.009); const y = add(g, new T.CapsuleGeometry(.0125, .09, 4, 12), mat('#efe6d2', 0, 1)); y.rotation.z = Math.PI / 2; y.scale.set(1, 1, 1.25); return g; }

// 量寬度的線，從左邊長到右邊；兩頭各有一小截
function ruler() {
  const g = group(), m = mat('#e0b04e', .2, .5), W = .222; m.emissive.set('#7a5310');
  const line = box(g, m, W, .0016, .0024, 0, .001, 0, .0005), a = box(g, m, .0024, .0016, .018, -W / 2, .001, 0, .0005), b = box(g, m, .0024, .0016, .018, 0, .001, 0, .0005);
  g.userData.set = (t) => { t = Math.max(.001, t); line.scale.x = t; line.position.x = W * (t - 1) / 2; b.position.x = W * (t - .5); }; g.userData.set(1); return g;
}

// 裹在頭上的長布條：從額頭往上，一圈一圈繞。p 是繞了多少；頭巾和冠冕各一種大小
function wrap(look, { rx, rz, cz, y0, y1, turns, w }) {
  const g = group(), m = look('linen'), seg = 64 * turns, C = 6, pos = [], idx = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, a = -.6 + t * turns * Math.PI * 2, y = y0 + (y1 - y0) * t + .0035 * Math.sin(a * 2.3);
    for (let j = 0; j <= C; j++) {
      const v = j / C - .5, yy = y + v * w, u = clamp((yy - y0) / (y1 + .02 - y0), 0, .995), r = Math.sqrt(1 - u ** 2.6), out = 1.02 + .040 * Math.cos(Math.PI * v) + .012 * Math.sin(a * 3.1);
      pos.push(rx * r * out * Math.sin(a), yy, cz + rz * r * out * Math.cos(a));
      if (i && j) { const k = i * (C + 1) + j; idx.push(k - C - 2, k - 1, k - C - 1, k - C - 1, k - 1, k); }
    }
  }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(pos.flatMap((_, i) => (i % 3 ? [] : [Math.floor(i / 3 / (C + 1)) * .009, (i / 3 % (C + 1)) / C * w])), 2)); geo.setIndex(idx); geo.computeVertexNormals();
  add(g, geo, m); g.userData.set = (t) => geo.setDrawRange(0, Math.round(clamp(t, 0, 1) * seg) * C * 6); g.userData.set(0); return g;
}

// 一個鈴鐺、一個石榴：掛的那一點在原點，才能照身上的位置一個一個掛
const hung = (name) => (look, base = './') => { const g = group(); g.userData.ready = loadParts(base + 'models/hang.glb', look).then((parts) => { g.add(parts[name]); }); return g; };

export default {
  p2loom: loom, p2shuttle: shuttle, p2sash: sashwork, p2thread: thread,
  p2wrap: (look) => wrap(look, { rx: .103, rz: .118, cz: -.008, y0: 1.700, y1: 1.826, turns: 5, w: .040 }),
  p3wrap: (look) => wrap(look, { rx: .124, rz: .138, cz: -.008, y0: 1.700, y1: 1.880, turns: 7, w: .042 }),
  p3span: ruler, p3bell: hung('bell'), p3pom: hung('pom'),
};
