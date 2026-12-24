// 載入木偶、牛、院子、小東西；每一格先全部收起來，再由那一段自己擺出來。
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { craft, water } from './craft.js';
import { Puppet, Bull, Rope, V } from './rig.js';
import { makeSky, makeWorld, Puffs } from './world.js';
import { KIT_FILES } from './kit-names.js';
import { tent } from './tent.js';

const wood = (o) => craft('wood', { a: '#cda06c', b: '#a87443', c: '#8f6038', ring: 44, cut: 34, ...o }), dark = (seed) => craft('wood', { a: '#4a2c18', b: '#2c180c', c: '#1c0f08', ring: 50, cut: 30, chip: .4, seed });
const leather = craft('cloth', { a: '#3a2113', b: '#54331f', w: 60 }), cord = craft('cloth', { a: '#5e2f1c', b: '#8c4e30', w: 150, fuzz: .3 }), D2 = { side: T.DoubleSide };
const bullMat = (a, b, c, seed, light = '#b98656') => { const m = craft('wood', { a, b, c, s: .31, ring: 34, cut: 15, chip: 1, seed }); return { bull_main: m, bull_main2: m, bull_light: wood({ s: .31, a: light, b: '#91603a', cut: 20, seed: seed + 1 }), bull_muzzle: MUZ, bull_hoof: HOOF, bull_horn: HORN, bull_eye: EYE, rope: ROPE }; };
const MUZ = craft('wood', { a: '#3c2416', b: '#28160c', c: '#1c0f08', s: .31, ring: 40, cut: 26, seed: 33 }), HOOF = craft('wood', { a: '#33231a', b: '#1f140e', c: '#140c08', s: .31, seed: 34 }), HORN = craft('wood', { a: '#d8c39a', b: '#b89c6e', c: '#8f744c', s: .31, ring: 60, cut: 24, chip: .5, seed: 35 }), EYE = new T.MeshPhysicalMaterial({ color: '#0b0705', roughness: .12, clearcoat: 1 }), ROPE = craft('cloth', { a: '#8a7047', b: '#bda06c', w: 60 });
const priestMat = (seed, o = {}) => ({ wood: wood({ a: '#bd8d5b', b: '#935f36', seed: 20 + seed }), wood_dark: craft('wood', { a: '#6b625a', b: '#463e38', c: '#2f2925', ring: 50, cut: 30, chip: .4, seed: 21 + seed, ...o.beard }), leather, tunic: craft('cloth', { a: '#d9d2c0', b: '#f3eee0', w: 420, ...D2, fuzz: .3, seed: 23, ...o.tunic }), sash: craft('cloth', { a: '#cfc4a8', b: '#e6dcc2', w: 380, stripe: 'sash', ...D2, ...o.sash }) });
/** 羊的木頭：毛、短毛、臉和腿、角 */
const flockMat = (seed, a, b, face = '#7a4e2c') => ({ s_wool: wood({ a, b, c: b, ring: 30, cut: 40, seed }), s_coat: wood({ a, b, c: b, ring: 44, cut: 26, seed }), s_face: wood({ a: face, b: '#3c2413', c: '#2a180c', cut: 34, seed: seed + 1 }), s_horn: craft('wood', { a: '#cdb487', b: '#a5895a', c: '#7d6340', ring: 60, cut: 30, chip: .5, seed: seed + 2 }), s_dark: craft('wood', { a: '#2a1c14', b: '#18100b', c: '#0f0906', seed: seed + 3 }), s_eye: EYE, rope: ROPE });
const MATS = {
  father: { wood: wood({ seed: 1 }), wood_dark: dark(2), leather, tunic: craft('cloth', { a: '#b49c74', b: '#d9c7a2', w: 330, ...D2 }), belt: cord, coat: craft('cloth', { a: '#7d4a30', b: '#9c6544', c: '#3a2c28', w: 250, stripe: 'coat', ...D2, fuzz: .3, seed: 4 }), scarf: craft('cloth', { a: '#d8c8a6', b: '#efe3c8', w: 340, stripe: 'scarf', ...D2, fuzz: .3, seed: 6 }) },
  boy: { wood: wood({ a: '#dbb07e', b: '#b98350', c: '#a06f42', seed: 11 }), wood_dark: craft('wood', { a: '#5b3820', b: '#38200f', c: '#241409', ring: 50, cut: 30, chip: .4, seed: 12 }), leather, tunic: craft('cloth', { a: '#7f8a72', b: '#a9b094', w: 330, ...D2, fuzz: .28, seed: 13 }), belt: craft('cloth', { a: '#7a5a34', b: '#a88452', w: 160 }) },
};
const PROP = {
  p_dove: wood({ a: '#b98a66', b: '#94674a', c: '#7a5038', ring: 90, cut: 60, seed: 61 }), p_dovew: craft('wood', { a: '#6e4d38', b: '#4c3324', c: '#33211a', ring: 90, cut: 60, seed: 62, side: T.DoubleSide }), p_beak: wood({ a: '#7a3f2c', b: '#5a2c1e', c: '#40200f', seed: 63 }), p_band: craft('wood', { a: '#1b1512', b: '#0f0b09', c: '#080605', seed: 64 }), p_eye: EYE, p_crop: wood({ a: '#7d4a35', b: '#5b3324', c: '#40231a', ring: 90, cut: 60, seed: 65 }), s_wool: wood({ a: '#e3cda0', b: '#c2a473', c: '#c2a473', ring: 30, cut: 40, seed: 71 }),
  p_wood: craft('wood', { a: '#a5774a', b: '#7a5230', c: '#5a3a20', ring: 60, cut: 26, seed: 41 }), p_bronze: craft('metal', { a: '#b8743f', b: '#96592f', c: '#573722' }), p_blood: new T.MeshStandardMaterial({ color: '#2a0805', roughness: .18, side: T.DoubleSide }), p_clay: craft('wood', { a: '#a9653f', b: '#8f5232', c: '#74412a', ring: 3, cut: 30, chip: .35, seed: 44 }), p_water: water(),
  p_meat: wood({ a: '#96603f', b: '#74432b', c: '#57301f', ring: 40, cut: 30, seed: 46 }), p_fat: wood({ a: '#dcc293', b: '#c0a06c', c: '#a0804f', ring: 40, cut: 36, seed: 47 }), p_hide: craft('cloth', { a: '#6f4526', b: '#97633a', w: 34, fuzz: .35, seed: 48, ...D2 }), p_mat: craft('cloth', { a: '#8a6a46', b: '#bb9a6c', w: 46, seed: 49, ...D2 }), p_log: craft('wood', { a: '#6e4c30', b: '#432c19', c: '#24170e', ring: 40, cut: 20, seed: 50 }), p_ash: craft('cloth', { a: '#5a5550', b: '#a39c93', w: 5 }), p_tent: craft('cloth', { a: '#2c241e', b: '#54463a', w: 90, ...D2, fuzz: .2, trans: .15 }), p_rope: ROPE, p_stone: (() => { const m = craft('metal', { a: '#a08a6c', b: '#7f6b52', c: '#5e4d3b' }); m.metalness = 0; return m; })(),
};

/** 下載一個檔。八秒沒有動靜就重抓，最多四次 */
async function grab(url, step) {
  for (let i = 0; ; i++) {
    const stop = new AbortController(); let timer; const alive = () => { clearTimeout(timer); timer = setTimeout(() => stop.abort(), 8000); };
    try {
      alive(); const r = await fetch(url, { signal: stop.signal, cache: i ? 'reload' : 'default' }); if (!r.ok) throw new Error(url + ' ' + r.status);
      const all = +r.headers.get('content-length') || 4e6, parts = []; let n = 0; for (const rd = r.body.getReader(); ;) { alive(); const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; step(Math.min(.99, n / all)); }
      step(1); return await new Blob(parts).arrayBuffer();
    } catch (e) { if (i >= 3) throw e; } finally { clearTimeout(timer); }
  }
}
export function makeStage(r, scene) {
  const L = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), W = { people: [], bulls: [] }, loaded = new Set(), files = new Map(), resets = [];
  const pool = {}, used = {}, src = {};
  const addProps = (gltf, mats = {}) => {
    gltf.scene.updateMatrixWorld(true);
    for (const o of gltf.scene.children) { src[o.name] = o; o.position.set(0, 0, 0); o.traverse((m) => { if (m.isMesh) { m.material = mats[m.material.name] ?? PROP[m.material.name] ?? m.material; m.castShadow = !['p_water', 'p_blood'].includes(m.material.name) && !m.name.startsWith('mat'); m.receiveShadow = true; } }); }
  };
  const api = { T, V, craft, wood, dark, leather, cord, D2, Puppet, Bull, MATS, PROP, priestMat, bullMat, flockMat, addProps };
  const kits = {
    base: { files: KIT_FILES.base, build(W, g) {
      const sky = makeSky(r, scene); W.world = makeWorld(scene, g.set); W.world.sky = sky;
      W.dad = new Puppet(g.father, MATS.father); W.boy = new Puppet(g.boy, MATS.boy);
      W.people.push(W.dad, W.boy); W.rope = new Rope(ROPE); scene.add(W.rope.mesh); addProps(g.props);
    } },
    priest: { files: KIT_FILES.priest, build(W, g) {
      W.priest = new Puppet(g.priest, priestMat(1)); W.priest2 = new Puppet(g.priest, priestMat(5, { beard: { a: '#3f2a1c', b: '#291a10', c: '#1a100a' } }));
      W.priestB = new Puppet(g.priest, priestMat(1, { tunic: { a: '#a58a63', b: '#c9b187', w: 300 }, sash: { a: '#6b4a2e', b: '#8a6440', stripe: 'none' } }));   // 換了別的衣服（利 6:11），同一個人
      W.people.push(W.priest, W.priest2, W.priestB);
    } },
    bull: { files: KIT_FILES.bull, build(W, g) {
      W.bull = new Bull(g.bull, bullMat('#9a6a42', '#7b4e2d', '#5e3a21', 31)); W.herd = [['#5f4634', '#463024', '#2f2018', 61, '#7d5e44'], ['#c0a07a', '#a07e58', '#7f6041', 71, '#d8bd96'], ['#8a5134', '#6a3a23', '#4d2918', 81, '#a86f48']].map((q) => new Bull(g.bull, bullMat(...q)));
      W.bulls.push(W.bull, ...W.herd);
    } },
    flock: { files: KIT_FILES.flock, build(W, g) {
      const R = { s: 1, step: .66, top: 's_face', topZ: .61, lid: 's_face', eye: 's_eye', low: .17 }; W.ram = new Bull(g.ram, flockMat(71, '#e3cda0', '#c2a473'), R); W.flock = [new Bull(g.ram, flockMat(73, '#d3b98a', '#ab8c5e', '#5b3a22'), R), new Bull(g.ram, flockMat(75, '#e8d6b0', '#c9ae80', '#3d2716'), R), new Bull(g.goat, flockMat(77, '#4a3020', '#2f1d12', '#6a4529'), R), new Bull(g.goat, flockMat(79, '#a9764a', '#80532f', '#b98656'), R)]; W.bulls.push(W.ram, ...W.flock);
    } },
    bird: { files: KIT_FILES.bird, build(W, g) { addProps(g.bird); } },
    tent,
  };
  // 同一檔只下載一次；每次的進度只算這次缺的檔案。
  W.need = async (names, step = () => {}, own = {}, act = '') => {
    const todo = ['base', ...names].map((n) => [own[n] ? act + ':' + n : n, own[n] ?? kits[n]]).filter(([n]) => !loaded.has(n));
    const wanted = [...new Set(todo.flatMap(([, k]) => k.files))], pending = wanted.filter((n) => files.get(n)?.value == null);
    const tell = () => step(pending.length ? pending.reduce((sum, n) => sum + (files.get(n)?.progress ?? 0), 0) / pending.length : 1);
    for (const n of pending) {
      if (files.has(n)) continue;
      const entry = { progress: 0, listeners: new Set() }; files.set(n, entry);
      entry.promise = grab(`./film/models/${n}.glb`, (q) => { entry.progress = q; entry.listeners.forEach((fn) => fn()); }).then((data) => L.parseAsync(data, './film/models/')).then((g) => (entry.value = g)).catch((e) => { files.delete(n); throw e; });
    }
    const entries = pending.map((n) => files.get(n)); entries.forEach((e) => e.listeners.add(tell)); tell();
    try { await Promise.all(entries.map((e) => e.promise)); } finally { entries.forEach((e) => e.listeners.delete(tell)); }
    for (const [n, k] of todo) {
      if (loaded.has(n)) continue;
      k.build(W, Object.fromEntries(k.files.map((f) => [f, files.get(f).value])), api);
      for (const p of [...W.people, ...W.bulls]) if (!p.root.parent) { p.root.visible = false; scene.add(p.root); }
      loaded.add(n);
    }
  };
  W.onReset = (fn) => resets.push(fn);
  /** 拿一個小東西出來用。同一段裡用同樣的 i 就是同一個 */
  W.prop = (name, i = 0) => { const k = name + i; if (!pool[k]) { if (!src[name]) throw new Error('沒有這個東西 ' + name); pool[k] = src[name].clone(); scene.add(pool[k]); } const o = pool[k]; if (!used[k]) { used[k] = 1; o.visible = true; o.position.set(0, 0, 0); o.rotation.set(0, 0, 0, 'YXZ'); o.scale.setScalar(1); } return o; };
  /** 小東西的某個零件（例如盆裡的水） */
  W.part = (o, name) => o.children.find((m) => m.name.startsWith(name));
  const splash = (n, col, lit, op, round = false) => { const p = new Puffs(n, () => [0, -9, 0, 0, 0, 0], { color: col, lit, opacity: op, order: 7, round }); scene.add(p.mesh); return p; };
  W.fx = { drops: splash(40, '#3a0a06', '#6b1a10', 1.6), water: splash(60, '#a9bcbd', '#f4faf8', .6, true), ash: splash(50, '#6f6660', '#b3a698', .5), steam: splash(40, '#d8cfc6', '#fff4e4', .35) };   // f(i,t,n) → [x,y,z,大小,濃淡,轉]
  W.reset = () => { for (const p of W.people) { p.reset(); p.root.visible = false; } for (const b of W.bulls) { b.root.visible = false; b.walk = b.nod = b.turn = 0; } W.rope.mesh.visible = false; for (const k in used) { used[k] = 0; pool[k].visible = false; } for (const k in W.fx) W.fx[k].mesh.visible = false; W.world.restore(); W.world.altar(); resets.forEach((fn) => fn()); };
  W.show = (...a) => { for (const x of a) (x.root ?? x).visible = true; };
  /** 牽牛的繩子：牛頭到爸爸的左手（late 裡用） */
  W.lead = (c, bull = W.bull, who = W.dad, n = 'L') => { W.rope.mesh.visible = true; const a = bull.halter(), b = who.at('hand' + n, V(n === 'L' ? .035 : -.035, -.06, .01)), m = a.clone().lerp(b, .5); m.y -= .10 + .02 * Math.sin(c * 1.1); const e = b.clone().add(V(.02, -.16, .03)), z = b.clone().add(V(.05, -.42 + .01 * Math.sin(c * 1.7), .02)); W.rope.set([a, a.clone().lerp(m, .5).add(V(0, -.03, 0)), m, m.clone().lerp(b, .55).add(V(0, -.02, 0)), b, e, z]); };
  /** 斑鳩。at 世界座標（身體正下方）、yaw 面向、look [左右, 上下]、open 0 翅膀收起 1 張開、flap 拍翅的角度、roll／pitch 身體傾斜 */
  W.dove = ({ at, yaw = 0, look = [0, 0], open = 0, flap = 0, pitch = 0, roll = 0, head = true, i = 0 }) => { const o = W.prop('dove', i); o.position.copy(at); o.rotation.set(pitch, yaw, roll, 'YXZ'); for (const p of o.children) { const n = p.name; if (n.startsWith('dove_h')) { p.visible = head; p.rotation.set(look[1], look[0], 0, 'YXZ'); } else if (n.startsWith('dove_f')) p.visible = open < .02; else if (n.startsWith('dove_s')) { const s = n.endsWith('l') ? 1 : -1; p.visible = open >= .02; p.rotation.set(0, s * (1 - open) * 1.15, s * flap, 'YXZ'); p.scale.set(.45 + .55 * open, 1, 1); } } return o; };
  W.spray = (k, f, t) => { W.fx[k].mesh.visible = true; W.fx[k].f = f; W.fx[k].at(t); };
  return W;
}
