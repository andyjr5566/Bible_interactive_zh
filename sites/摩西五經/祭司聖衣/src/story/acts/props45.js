// 第四、五幕自己要用的小物。寫法和 ../props.js 一樣：回傳一個 Group，會變化的放 userData.set(p)、會換色的放 userData.color(c)。
import * as T from 'three';
import { V, PROPS, mat, gold, bronze, group, clamp, add, box, oval, rod, tube, ring, vessel, liquid, rng, pile, folded } from '../props.js';
import { paint } from '../../three/kit.js';

// 座標都是從模型量出來的
const OIL = [[[0,1.893,0.018],[-0.023,1.888,-0.005],[-0.06,1.86,0.003],[-0.091,1.832,0.009],[-0.102,1.804,0.012],[-0.112,1.776,0.014],[-0.104,1.748,0.012],[-0.115,1.72,0.014],[-0.099,1.692,0.011],[-0.097,1.664,0.011]],[[0,1.893,0.018],[-0.02,1.888,0.009],[-0.052,1.86,0.04],[-0.075,1.832,0.063],[-0.084,1.804,0.071],[-0.093,1.776,0.08],[-0.088,1.748,0.075],[-0.092,1.72,0.079],[-0.081,1.692,0.068],[-0.079,1.664,0.066],[-0.074,1.636,0.061],[-0.063,1.608,0.051]],[[0,1.893,0.018],[-0.011,1.888,0.02],[-0.028,1.86,0.067],[-0.04,1.832,0.1],[-0.045,1.804,0.113],[-0.048,1.776,0.121],[-0.046,1.748,0.117]],[[0,1.893,0.018],[0.008,1.888,0.021],[0.02,1.86,0.069],[0.028,1.832,0.102],[0.032,1.804,0.12],[0.033,1.776,0.123],[0.033,1.748,0.122]],[[0,1.893,0.018],[0.019,1.888,0.012],[0.048,1.86,0.047],[0.069,1.832,0.072],[0.081,1.804,0.086],[0.082,1.776,0.088],[0.086,1.748,0.092],[0.088,1.72,0.095],[0.074,1.692,0.079],[0.072,1.664,0.076],[0.067,1.636,0.07],[0.058,1.608,0.059]],[[0,1.893,0.018],[0.022,1.888,-0.002],[0.059,1.86,0.011],[0.087,1.832,0.022],[0.103,1.804,0.028],[0.104,1.776,0.028],[0.11,1.748,0.03],[0.114,1.72,0.031],[0.086,1.692,0.021],[0.094,1.664,0.024]]];
const SPOTS_A = [[-0.089,1.424,0.16,0.0052],[0.145,0.663,0.135,0.0068],[-0.047,0.667,0.137,0.0035],[0.165,1.476,0.041,0.0048],[-0.016,1.102,0.163,0.0051],[0.094,1.306,0.163,0.0043],[-0.009,1.37,0.166,0.0041],[-0.006,0.701,0.163,0.006],[0.114,0.935,0.126,0.0036],[0.164,0.727,0.074,0.0044],[-0.015,0.715,0.157,0.0036],[0.041,1.3,0.167,0.0035],[0.036,1.435,0.118,0.0038],[0.031,0.93,0.166,0.0039],[0.004,1.246,0.17,0.0039],[-0.116,1.389,0.116,0.0053],[-0.041,1.497,0.077,0.0046],[-0.109,0.843,0.113,0.0073],[0.03,1.054,0.162,0.0036],[-0.022,0.777,0.149,0.0035],[0.065,1.289,0.169,0.0036],[0.015,1.273,0.168,0.007],[-0.044,0.978,0.136,0.0053],[0.112,1.063,0.122,0.0045],[0.097,1.462,0.108,0.004],[0.131,0.802,0.13,0.0038]];
const SPOTS_S = [[0.153,1.249,0.048,0.0037],[-0.152,0.879,0.044,0.0066],[0.088,0.805,0.084,0.0047],[0.087,0.987,0.086,0.004],[-0.05,0.801,0.13,0.0069],[-0.1,1.217,0.104,0.0057],[-0.02,0.856,0.131,0.0047],[-0.055,0.708,0.133,0.0042],[-0.012,1.281,0.131,0.0068],[0.093,0.824,0.081,0.0056],[0.029,0.687,0.126,0.006],[0.11,1.115,0.079,0.0068],[-0.151,1.277,0.06,0.0044],[0.168,1.422,0.026,0.0037],[-0.074,1.366,0.108,0.0065],[-0.16,1.398,0.037,0.0038],[0.163,0.832,0.028,0.0073],[0.114,1.19,0.072,0.0049],[-0.044,0.784,0.131,0.0035],[-0.167,0.739,0.033,0.0061],[-0.14,0.942,0.051,0.0046],[0.167,0.786,0.024,0.0049]];

export default {
  // 抓在手上、收成一圈的衣服：從頭上套下去，放到哪裡就剩下多少。p 是還剩多厚
  p4bunch(look) {
    const g = group(), m = look('linen'), N = 120, M = 14, geo = new T.TorusGeometry(1, .1, M, N), p = geo.attributes.position, uv = geo.attributes.uv;
    m.color.set('#e6dcc3'); add(g, geo, m);
    g.userData.set = (t) => {
      const k = clamp(t, .02, 1);
      for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) {
        const q = j * (N + 1) + i, a = i / N * Math.PI * 2, b = j / M * Math.PI * 2, fold = .82 + .18 * Math.sin(a * 23 + 2 * Math.sin(b)) + .12 * Math.sin(a * 41 + b), sag = .012 * Math.sin(a * 3 + .6) * k;
        const r = .030 * k * fold, x = .252 + r * Math.cos(b), z = .196 + r * Math.cos(b);
        p.setXYZ(q, x * Math.cos(a), sag + .060 * k * fold * Math.sin(b), z * Math.sin(a) - .035); uv.setXY(q, a * .25, b * .02);
      }
      p.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();
    };
    g.userData.color = (c) => m.color.set(c); g.userData.set(1); return g;
  },
  // 裝油的角：開口朝 -x，裡面看得到油
  p4horn(look) { const g = PROPS.horn(look), o = add(g, new T.CircleGeometry(.036, 28), mat('#c98f2e', .1, .18), .012, 0, 0); o.rotation.y = -Math.PI / 2; g.traverse((m) => { if (m.isMesh) m.material.side = T.DoubleSide; }); return g; },
  // 右耳：人台的頭沒有做耳朵，抹耳垂的近景要看得見。朝 -x，原點在耳朵中間
  p4ear() {
    const g = group(), m = paint(new T.MeshStandardMaterial({ color: '#7d5138', roughness: .95 })), deep = paint(new T.MeshStandardMaterial({ color: '#5c3826', roughness: 1 }));
    oval(g, m, .004, .002, 0, .009, .029, .017); oval(g, deep, -.0035, .003, .002, .004, .017, .009);
    const rim = add(g, new T.TorusGeometry(.0155, .0042, 8, 30, 5.0), m, -.003, .008, 0); rim.rotation.set(0, Math.PI / 2, 0); rim.scale.set(1, 1.35, 1); rim.rotation.z = 0;
    oval(g, m, -.001, -.024, .004, .0075, .0105, .0095); return g;
  },
  // 抹上去的油：薄薄一道，由上往下變長
  p4smear() { const g = group(), m = new T.MeshStandardMaterial({ color: '#fff0b8', roughness: .08, metalness: .35, transparent: true, opacity: .62 }), o = oval(g, m, 0, 0, 0, .020, .15, .004); o.castShadow = false; g.userData.set = (t) => { const k = Math.max(.001, t); o.scale.y = .15 * k; o.position.y = -.15 * k; }; g.userData.set(1); return g; },
  // 膏油從頭頂流下來的幾道（亞倫的身前座標，照冠冕和臉旁的表面量的）
  p4oilrun() {
    const g = group(), m = new T.MeshStandardMaterial({ color: '#d99a2b', roughness: .12, metalness: .15, emissive: '#5a3608', emissiveIntensity: .35 }), R = 7, lines = OIL.map((pts, i) => {
      const n = 44, curve = new T.CatmullRomCurve3(pts.map(([x, y, z]) => { const r = Math.hypot(x, z + .01) || 1; return V(x + x / r * .0015, y, z + (z + .01) / r * .0015); })), geo = new T.TubeGeometry(curve, n, 1, R, false), p = geo.attributes.position;
      for (let a = 0; a <= n; a++) { const t = a / n, c = curve.getPointAt(t), w = (.0042 - .0014 * t) * (1 + .22 * Math.sin(a * .9 + i * 2)) * (i % 2 ? .82 : 1); for (let b = 0; b <= R; b++) { const k = a * (R + 1) + b, v = V().fromBufferAttribute(p, k).sub(c).multiplyScalar(w).add(c); p.setXYZ(k, v.x, v.y, v.z); } }
      geo.computeVertexNormals(); const o = add(g, geo, m); o.castShadow = false; const tip = oval(g, m, 0, 0, 0, .0045, .006, .0045); tip.castShadow = false; return { o, tip, curve, total: geo.index.count, per: geo.index.count / n, n, late: [.10, .02, 0, .06, .04, .14][i] };
    });
    const pool = oval(g, m, 0, 1.888, .012, .030, .006, .030); pool.castShadow = false;
    g.userData.set = (t) => { pool.visible = t > 0; pool.scale.set(.030 * Math.min(1, t * 8), .006, .030 * Math.min(1, t * 8)); for (const l of lines) { const k = clamp((t - l.late) / (1 - l.late), 0, 1), e = Math.floor(k * l.n); l.o.visible = e > 0; l.o.geometry.setDrawRange(0, e * l.per); l.tip.visible = e > 0 && k < 1; l.tip.position.copy(l.curve.getPointAt(Math.max(.001, e / l.n))); } };
    g.userData.set(1); return g;
  },
  // 點燈用的小枝子：從手握的地方往 +x，火在另一頭（火用 s.flame 畫）
  p5taper(look) { const g = group(); rod(g, look('wood'), [-.05, 0, 0], [.25, 0, 0], .0045); return g; },
  // 鏟子上的灰。p 是多少
  p5ashload() { const g = pile(group(), mat('#8e8478'), 26, .055, .035), o = group(); g.scale.set(1.25, 1, .8); o.add(g); o.userData.set = (t) => g.scale.set(1.25 * Math.max(.001, t), Math.max(.001, t), .8 * Math.max(.001, t)); return o; },
  // 水流到地上，沙子濕了一片。p 是多大
  p5wet() {
    const g = group(), m = new T.MeshStandardMaterial({ color: '#4a3320', roughness: .55, transparent: true, opacity: .55, depthWrite: false }), sh = new T.Shape();
    for (let i = 0; i <= 26; i++) { const a = i / 26 * Math.PI * 2, k = .36 + .035 * Math.sin(a * 3 + 1) + .025 * Math.sin(a * 5) + .012 * Math.sin(a * 11); (i ? sh.lineTo : sh.moveTo).call(sh, k * Math.cos(a), .72 * k * Math.sin(a)); }
    const o = add(g, new T.ShapeGeometry(sh), m, 0, .006, 0); o.rotation.x = -Math.PI / 2; o.castShadow = false; g.userData.set = (t) => g.scale.set(Math.max(.001, t), 1, Math.max(.001, t)); return g;
  },
  // 彈在衣服上的小點，一半是膏油、一半是血。p 是落下幾成
  p4spotsA: () => specks(SPOTS_A), p4spotsS: () => specks(SPOTS_S),
};
function specks(list) {
  const g = group(), oil = mat('#b98a34', .1, .25), blood = mat('#7a1a14', 0, .6), all = list.map(([x, y, z, r], i) => { const o = oval(g, i % 2 ? blood : oil, x, y, z + .0015, r, r * 1.2, .0014); o.castShadow = false; o.rotation.y = Math.atan2(x, .16) * .9; return o; });
  g.userData.set = (t) => all.forEach((o, i) => { o.visible = i < t * all.length; }); g.userData.set(1); return g;
}
