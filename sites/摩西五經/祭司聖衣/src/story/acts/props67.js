// 第六、七幕自己要用的小物。寫法和 ../props.js 一樣：回傳一個 Group，會變化的放 userData.set(p)、會換色的放 userData.color(c)。
import * as T from 'three';
import { mat, gold, bronze, group, clamp, add, box, oval, rod, tube, ring, rng } from '../props.js';
import { loadParts, paint } from '../../three/kit.js';
import { hillY } from './act7.js';

// 淺淺的器皿：底是平的，火炭和香才不會穿出去
const dish = (g, m, r, h) => { const q = [[0, 0], [r * .62, 0], [r * .86, h * .28], [r, h], [r * .955, h], [r * .82, h * .36], [r * .58, h * .16], [0, h * .16]]; add(g, new T.LatheGeometry(q.map((p) => new T.Vector2(...p)), 44), m); ring(g, m, r * .978, h * .055, 0, h); return g; };
// 搗得很細的香：一小堆粉，不是一顆一顆
const powder = (r, h) => {
  const m = paint(mat('#c2a274', 0, 1), 'diffuseColor.rgb*=.62+.5*vn(p*900.)+.18*vn(p*260.);'), geo = new T.SphereGeometry(1, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .10 * Math.sin(x * 5 + 1) * Math.cos(z * 4) + .06 * Math.sin(x * 11 + z * 9); p.setXYZ(i, x * r * k, y ** 1.35 * h * k, z * r * k); }
  geo.computeVertexNormals(); const g = group(); add(g, geo, m).castShadow = false; return g;
};
// 衣服檔案裡的一件，照穿在身上的位置放；拿下來、放好的時候用
const worn = (names, look, base) => { const g = group(); g.userData.ready = Promise.all(names.map((n) => loadParts(base + 'models/' + n + '.glb', look))).then((all) => { for (const parts of all) for (const o of Object.values(parts)) g.add(o); }); return g; };
// 搭在前臂上的布：沿著 x 是前臂，兩邊垂下來
const drape = (look, name, { w, long, r, hem, fine = 2.2 }) => {
  const g = group(), m = look(name), N = 40, M = 26, geo = new T.PlaneGeometry(1, 1, M, N), p = geo.attributes.position, uv = geo.attributes.uv, half = Math.PI * r / 2, total = half + long;
  const at = (u, v) => { const s = v * total, side = Math.sign(s) || 1, a = Math.abs(s), hang = Math.max(0, a - half), fold = Math.min(1, hang / .12), y = a < half ? r * Math.cos(a / r) : -hang, z = a < half ? r * Math.sin(a / r) * side : side * (r + .012 * fold * Math.sin(u * 13 + side) + .02 * hang * Math.sin(u * 7 + 2 * side)); return [(u * w + .012 * fold * Math.sin(u * 13 + side)) * (1 - .10 * fold), y, z]; };
  for (let j = 0; j <= N; j++) for (let i = 0; i <= M; i++) { const k = j * (M + 1) + i, u = i / M - .5, v = (j / N - .5) * 2; p.setXYZ(k, ...at(u, v)); uv.setXY(k, u * w * fine, v * total * fine); }
  geo.computeVertexNormals(); m.side = T.DoubleSide; add(g, geo, m);
  if (hem) for (const side of [-1, 1]) for (let i = 0; i < 9; i++) { const [x, y, z] = at(i / 8.6 - .465, side); const o = oval(g, i % 2 ? hem.gold : hem.red[i % 4 / 2 | 0], x, y - .012, z, .0085, .0115, .0085); o.castShadow = false; }
  return g;
};

// 摺好的布：一整條來回摺成一疊，前後是圓的摺邊，摸得到一層一層；w 寬、d 深、t 一層多厚、n 幾層
const pleated = (m, w, d, t, n, seed = 1) => {
  const path = []; for (let i = 0; i < n; i++) { const dir = i % 2 ? -1 : 1; for (let k = 0; k <= 10; k++) path.push([dir * (k / 10 - .5) * d, i * t]); if (i < n - 1) for (let k = 1; k < 6; k++) { const a = k / 6 * Math.PI; path.push([dir * (d / 2 + Math.sin(a) * t * .62), i * t + (1 - Math.cos(a)) * t / 2]); } }
  const M = 24, geo = new T.PlaneGeometry(1, 1, M, path.length - 1), p = geo.attributes.position, uv = geo.attributes.uv; let run = 0;
  path.forEach(([z, y], j) => { if (j) run += Math.hypot(z - path[j - 1][0], y - path[j - 1][1]); const k = y / Math.max(t, (n - 1) * t); for (let i = 0; i <= M; i++) { const u = i / M - .5, q = j * (M + 1) + i, edge = Math.max(0, Math.abs(u) - .38) / .12; p.setXYZ(q, u * w * (1 + .012 * Math.sin(y * 260 + seed)) + .004 * Math.sin(y * 170 + seed * 2), y + .0035 + k * (.0035 * Math.sin(u * 7 + z * 17 + seed) + .0022 * Math.sin(u * 15 - z * 31)) - k * t * .5 * edge * edge, z * (1 + .015 * Math.sin(y * 210 + seed * 3)) + .0025 * Math.sin(u * 10 + y * 190)); uv.setXY(q, u * w * 2.2, run * 2.2); } });
  geo.computeVertexNormals(); m.side = T.DoubleSide; const g = group(); add(g, geo, m); return g;
};

export default {
  // ── 第六幕
  // 香爐：p 是火炭裝了多少（0 空的、1 滿的）。柄朝 -x
  p6censer(look) {
    const g = dish(group(), bronze(), .12, .06), m = paint(mat('#2a1a14', 0, .95), 'diffuseColor.rgb*=.5+fbm(p*70.);'), rand = rng(17), fire = group(); g.add(fire);
    m.emissive.set('#ff5a14');
    for (let i = 0; i < 34; i++) { const a = rand() * 6.283, d = Math.sqrt(rand()) * .078, s = .013 + rand() * .011, o = add(fire, new T.DodecahedronGeometry(s, 0), m, d * Math.cos(a), .020 + .026 * (1 - (d / .085) ** 2) * (.4 + rand() * .6) + .006, d * Math.sin(a)); o.rotation.set(rand() * 6, rand() * 6, rand() * 6); o.scale.y = .8; }
    rod(g, bronze(), [-.36, .046, 0], [-.10, .046, 0], .0105); oval(g, bronze(), -.362, .046, 0, .015, .015, .015);
    g.userData.set = (t) => { t = clamp(t, 0, 1); fire.visible = t > .001; fire.scale.set(.35 + .65 * t, Math.max(.001, t), .35 + .65 * t); m.emissiveIntensity = .9 * t; }; g.userData.set(1); return g;
  },
  // 壇上燒紅的火炭，一塊一塊的
  p6embers() {
    const g = group(), hot = mat('#1c0f0a', 0, 1), warm = mat('#1c0f0a', 0, 1), ash = mat('#4a4038', 0, 1), rand = rng(31); hot.emissive.set('#ff5a18'); hot.emissiveIntensity = 1; warm.emissive.set('#b52c08'); warm.emissiveIntensity = .8;
    const bed = oval(g, paint(mat('#33261f', 0, 1), 'diffuseColor.rgb*=.45+.9*fbm(p*34.);'), 0, .004, 0, .55, .036, .64); bed.castShadow = false;
    for (let i = 0; i < 420; i++) { const a = rand() * 6.283, d = Math.sqrt(rand()) * .52, s = .018 + rand() * .026, o = add(g, new T.DodecahedronGeometry(s, 0), [hot, warm, warm, ash, ash][Math.floor(rand() * 5)], d * Math.cos(a), .02 + .05 * (1 - d / .55) * rand(), d * Math.sin(a) * 1.15); o.rotation.set(rand() * 6, rand() * 6, rand() * 6); o.scale.y = .75; o.castShadow = false; }
    return g;
  },
  p6incense() { const g = powder(.058, .034); const o = group(); o.add(g); o.userData.set = (t) => g.scale.set(Math.max(.001, .45 + .55 * t), Math.max(.001, t), Math.max(.001, .45 + .55 * t)); o.userData.set(1); return o; },
  // 裝香的小器皿，柄朝 -x；p 是裝了多少
  p6spoon() { const g = dish(group(), bronze(), .072, .036), q = powder(.050, .034); q.position.y = .0135; g.add(q); rod(g, bronze(), [-.29, .028, 0], [-.058, .028, 0], .008); oval(g, bronze(), -.29, .028, 0, .0115, .0115, .0115); g.userData.set = (t) => { q.visible = t > .001; q.scale.set(.5 + .5 * t, Math.max(.001, t), .5 + .5 * t); }; g.userData.set(1); return g; },
  p6bench(look) { const g = group(), m = look('wood'); box(g, m, .66, .05, .34, 0, .425, 0); for (const x of [-.25, .25]) for (const z of [-.12, .12]) rod(g, m, [x * 1.1, 0, z * 1.1], [x, .41, z], .024); return g; },
  p6bowl(look) { const g = dish(group(), look('wood'), .105, .058), q = powder(.074, .032); q.position.y = .023; g.add(q); g.userData.set = (t) => q.scale.set(1, .3 + .7 * t, 1); g.userData.set(1); return g; },
  // 洗身時遮住的布：掛在兩根桿子中間，從地上到肩膀
  p6screen(look) {
    const g = group(), wood = look('wood'), m = look('linen2'), W = 1.7, H = 1.49, geo = new T.PlaneGeometry(W, H, 110, 24), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), k = .55 + .45 * (.5 - y / H); p.setZ(i, k * (.030 * Math.sin(x * 21 + .6 * Math.sin(y * 2)) + .012 * Math.sin(x * 47 + y))); p.setX(i, x * (1 - .015 * k)); }
    geo.computeVertexNormals(); add(g, geo, m, 0, H / 2 + .03, 0);
    for (const x of [-W / 2 - .03, W / 2 + .03]) { rod(g, wood, [x, 0, 0], [x, 1.66, 0], .024, .019); box(g, wood, .10, .04, .34, x, .02, 0); } rod(g, wood, [-W / 2 - .06, 1.525, 0], [W / 2 + .06, 1.525, 0], .013); return g;
  },
  // 搭在桿子上等著穿的細麻衣服
  p6hang: (look) => drape(look, 'linen', { w: .42, long: .56, r: .019 }),
  // 彈在地上的血點，一次一小處；p 是第幾次
  p6drops() {
    const g = group(), m = mat('#5a0d0c', 0, .45), rand = rng(77), sets = [];
    for (let k = 0; k < 7; k++) { const c = group(), x = -.10 + .035 * (k % 3), z = (k - 3) * .072 + .02 * (rand() - .5); g.add(c); sets.push(c); for (let i = 0; i < 7; i++) { const a = rand() * 6.283, d = Math.sqrt(rand()) * .045, s = .0045 + rand() * .0075, o = add(c, new T.CircleGeometry(s, 12), m, x + d * Math.cos(a), .0015 + .0002 * i, z + d * Math.sin(a)); o.rotation.x = -Math.PI / 2; o.castShadow = false; } }
    g.userData.set = (t) => sets.forEach((o, i) => { o.visible = t > i + .999; }); g.userData.set(0); return g;
  },
  // ── 第七幕
  p7crown: (look, base = './') => worn(['crown'], look, base),
  p7mitre: (look, base = './') => worn(['crown', 'plate'], look, base),
  // 摺好放著的四件：內袍、褲子、帶子、冠冕
  p7four(look, base = './') {
    const g = group(), tunic = pleated(look('linen'), .40, .30, .0135, 6, 1), trousers = pleated(look('linen'), .29, .22, .0125, 4, 4), sash = pleated(look('ysash'), .062, .17, .0075, 6, 7); g.add(tunic, trousers, sash);
    trousers.position.set(-.03, .086, .005); trousers.rotation.y = .07; sash.position.set(.075, .139, .02); sash.rotation.y = .16;
    for (let i = 0; i < 6; i++) { const m = new T.MeshBasicMaterial({ color: '#120b06', transparent: true, opacity: .13, depthWrite: false }), o = add(g, new T.CircleGeometry(1, 40), m, .012, .0008 + i * .0002, .012); o.rotation.x = -Math.PI / 2; o.scale.set(.205 + i * .014, .155 + i * .014, 1); o.castShadow = o.receiveShadow = false; }   // 地上的影子
    const crown = worn(['crown'], look, base); crown.position.set(-.075, .139 - 1.682, -.012); g.add(crown); g.userData.ready = crown.userData.ready; return g;
  },
  p7sash(look) { const g = group(), m = look('ysash'); for (const [x, L] of [[-.018, .34], [.018, .40]]) { const geo = new T.PlaneGeometry(.052, L, 4, 30), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / L; p.setXYZ(i, p.getX(i) + x, (y - .5) * L, .008 * Math.sin(y * 9 + x * 90) + x * .4); } geo.computeVertexNormals(); m.side = T.DoubleSide; add(g, geo, m); } return g; },
  p7robe: (look) => drape(look, 'blue', { w: .26, long: .46, r: .058, hem: { gold: gold(), red: [look('t_scarlet'), look('t_purple')] } }),
  p7ephod: (look) => drape(look, 'ephod', { w: .22, long: .33, r: .072, fine: 5.4 }),
  // 牽羊的繩子：從羊的脖子到人的手
  p7lead() { const g = group(); tube(g, mat('#8a734f', 0, 1), [[.30, .70, 0], [.55, .60, .07], [.80, .70, .33], [.965, .905, .57]].map(([x, y, z]) => [x, y, z]), .007); return g; },
  // 何珥山：山頂往下的山坡，有一條比較平的路往 +x 走
  p7hill() {
    const m = paint(mat('#8f745b', 0, 1), 'float n=fbm(p*1.7),q=fbm(p*9.);diffuseColor.rgb*=.60+.42*n+.26*q;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.31,.22),.45*smoothstep(1.3,.3,abs(p.z+.15+.25*sin(p.x*.9)))*smoothstep(1.8,3.,p.x));');
    const pos = [], idx = [], A = 120, R = 46, g = group();
    for (let j = 0; j <= R; j++) for (let i = 0; i <= A; i++) { const r = 2.1 + (j / R) ** 1.6 * 32, a = i / A * Math.PI * 2, x = r * Math.cos(a), z = r * Math.sin(a); pos.push(x, hillY(x, z) - (r < 2.6 ? .05 : 0), z); if (i && j) { const k = j * (A + 1) + i; idx.push(k - A - 2, k - A - 1, k - 1, k - 1, k - A - 1, k); } }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); add(g, geo, m).castShadow = false;
    const plain = add(g, new T.CircleGeometry(98, 72), paint(mat('#a5805f', 0, 1), 'diffuseColor.rgb*=.72+.34*fbm(p*.12)+.16*fbm(p*.9);'), 0, -11.02, 0); plain.rotation.x = -Math.PI / 2; plain.castShadow = false;   // 山下的平地，營地的帳棚在上面
    const rand = rng(5), stone = mat('#7d6551', 0, 1);
    for (let i = 0; i < 90; i++) { const a = rand() * 6.283, r = 3.6 + rand() * 13, x = r * Math.cos(a), z = r * Math.sin(a), s = .08 + rand() * rand() * .55; if (x > 0 && Math.abs(z + .15) < 1.2 + s) continue; const o = add(g, new T.DodecahedronGeometry(s, 0), stone, x, hillY(x, z) + s * .15, z); o.rotation.set(rand() * 6, rand() * 6, rand() * 6); o.scale.y = .7; }
    return g;
  },
};
