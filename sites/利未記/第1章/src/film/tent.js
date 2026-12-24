// 會幕裡面：金板牆、幔子、香壇、燈臺、桌子。幾幕共用。模型的座標就是真實位置，和院子疊在一起。
// W.tent({ flap, inside })：flap 南側的皮捲起多少（0 放下～1 全捲到屋頂）；inside 站在裡面看（牆關起來、皮不捲）
import * as T from 'three';
import { craft, U } from './craft.js';
import { makeFlames } from './flame.js';
import { KIT_FILES } from './kit-names.js';

export const tent = {
  files: KIT_FILES.tent,
  build(W, g) {
    const D2 = { side: T.DoubleSide }, gold = craft('metal', { a: '#e6b355', b: '#dba548', c: '#b98434', chip: .22, ...D2 }); gold.metalness = .38; gold.emissive.set('#7a4a10'); gold.emissiveIntensity = .16;
    const veil = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .9, side: T.DoubleSide });
    const map = new T.TextureLoader().load('./film/tex/veil.webp'); map.colorSpace = T.SRGBColorSpace; map.wrapS = map.wrapT = T.RepeatWrapping; map.repeat.set(1 / 1.48, 1 / 2.07); map.anisotropy = 8; veil.map = map;
    const M = {
      t_gold: gold, t_silver: craft('metal', { a: '#c9c6bd', b: '#a9a59a', c: '#7f7a70' }), t_veil: veil,
      t_ceil: craft('cloth', { a: '#8a7a5c', b: '#c8b690', w: 230, stripe: 'screen', seed: 13, ...D2 }),
      t_sand: craft('cloth', { a: '#8d6d48', b: '#b08c60', w: 260, fuzz: .1, seed: 14 }),
      screen: craft('cloth', { a: '#8a7a5c', b: '#c8b690', w: 230, trans: .5, stripe: 'screen', seed: 3, ...D2 }),
      hide: craft('cloth', { a: '#4a2f20', b: '#7a543a', w: 34, fuzz: .25, seed: 9, ...D2 }),
      g_ember: new T.MeshStandardMaterial({ color: '#2a1610', emissive: '#ff5a18', emissiveIntensity: .9, roughness: 1 }),
      g_bread: craft('wood', { a: '#d7a15b', b: '#b87632', c: '#82522d', s: 3, ring: 3, cut: 24, chip: .2, seed: 6 }),
    };
    const root = g.tent.scene, scene = W.world.set.parent, at = (n) => root.getObjectByName(n), wicks = [];
    root.traverse((o) => {
      if (o.name.startsWith('wick')) wicks.push(o);
      if (!o.isMesh) return;
      o.material = M[o.material.name] ?? o.material; o.castShadow = !['floor', 'veil'].includes(o.name); o.receiveShadow = true;
    });
    scene.add(root); root.visible = false; root.updateMatrixWorld(true);
    const tips = wicks.map((o) => o.getWorldPosition(new T.Vector3())), mid = tips.reduce((a, b) => a.add(b), new T.Vector3()).divideScalar(tips.length || 1);
    const flame = makeFlames(scene), lamp = new T.PointLight('#ffb164', 0, 11, 1.5), coal = new T.PointLight('#ff7a38', 0, 2.4, 1.8);
    scene.add(lamp, coal);   // 一開始就放著，用到才亮；中途才加燈，畫面會頓一下
    const flap = []; root.traverse((o) => { if (o.isMesh && o.morphTargetInfluences && o.morphTargetDictionary?.r1 !== undefined) flap.push(o); });
    const roll = (k) => { for (const o of flap) { const d = o.morphTargetDictionary, x = Math.min(3.9999, Math.max(0, k) * 4), i = Math.floor(x), f = x - i; o.morphTargetInfluences.fill(0); if (i) o.morphTargetInfluences[d['r' + i]] = 1 - f; o.morphTargetInfluences[d['r' + (i + 1)]] = f; } };
    /** 各樣東西的位置（世界座標），場景直接拿來用 */
    const place = (n) => new T.Box3().setFromObject(at(n));
    const box = place('incense'), top = box.max.y;
    W.tentAt = { incense: box.getCenter(new T.Vector3()).setY(0), incenseTop: top, lamp: mid.clone(), veilX: place('veil').max.x, doorX: -14.4 };
    W.tent = ({ flap: k = 0, inside = false, bright = 1 } = {}) => {
      root.visible = true; W.world.hide('roof', 'back', 'goat', 'door', ...(inside ? ['cloud'] : [])); roll(inside ? 0 : k);
      for (const n of ['wall_s']) { const o = at(n); if (o) o.visible = inside || k < .02; }
      const ceil = at('ceil'); if (ceil) ceil.visible = inside;
      tips.forEach((p, i) => flame(p, .055, i));
      const beat = 1 + .05 * Math.sin(U.time.value * 7.1) + .035 * Math.sin(U.time.value * 12.7);
      lamp.position.copy(mid).add(new T.Vector3(0, .16, -.10)); lamp.intensity = (inside ? 9 : 5) * bright * beat;
      coal.position.set(W.tentAt.incense.x, top + .12, W.tentAt.incense.z); coal.intensity = (inside ? .9 : .4) * beat;
      M.g_ember.emissiveIntensity = .8 + .25 * Math.sin(U.time.value * 2.3);
      return root;
    };
    W.onReset(() => { root.visible = false; lamp.intensity = coal.intensity = 0; flame.hide(); });
  },
};
