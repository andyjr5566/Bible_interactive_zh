// 贖愆祭的人物、家中麥袋與陶罐、公綿羊和油燈。
import { materials } from '../grain/kits.js';
import { makeFlames } from '../../film/flame.js';
import { U } from '../../film/craft.js';
import { rnd } from '../../film/kit.js';

export const guilt = {
  files: ['mother', 'grain', 'peace', 'guilt', 'father', 'boy', 'ram'],
  build(W, g, { T, Puppet, Bull, MATS, PROP, craft, wood, dark, leather, flockMat, addProps, D2 }) {
    const cloth = (a, b, o = {}) => craft('cloth', { a, b, w: 330, ...D2, fuzz: .3, ...o });
    const woman = (seed, tunic, scarf, belt) => ({ wood: wood({ a: '#d3a674', b: '#b07c4b', c: '#96683f', seed }), wood_dark: dark(seed + 1), leather, tunic, scarf, belt });
    W.mom = new Puppet(g.mother, woman(91, cloth('#5f7280', '#8b9ca3', { seed: 92 }), cloth('#cfc1a4', '#ece1c8', { seed: 93, stripe: 'scarf' }), cloth('#7c3b2c', '#a85a43', { w: 180, seed: 94 })));
    // 鄰居一家：同樣的木偶，衣服和鬍子換顏色
    W.man = new Puppet(g.father, { ...MATS.father, wood: wood({ a: '#b98955', b: '#956338', c: '#7a4e2c', seed: 95 }), wood_dark: craft('wood', { a: '#7a6f64', b: '#544a42', c: '#38302b', ring: 50, cut: 30, chip: .4, seed: 96 }), tunic: cloth('#a99a80', '#cdbfa4', { seed: 97 }), coat: cloth('#4d5a4a', '#6f7c66', { w: 250, seed: 98 }), scarf: cloth('#a5533a', '#c67a58', { seed: 99 }) });
    W.woman = new Puppet(g.mother, woman(101, cloth('#8f5a3c', '#b98058', { seed: 102 }), cloth('#8d9a86', '#b5bfa9', { seed: 103 }), cloth('#4a3a2a', '#6f5a42', { w: 180, seed: 104 })));
    W.kid = new Puppet(g.boy, { ...MATS.boy, wood: wood({ a: '#c99a68', b: '#a5733f', c: '#8a5e34', seed: 105 }), tunic: cloth('#a8843f', '#cfae6a', { seed: 106 }) });
    W.people.push(W.mom, W.man, W.woman, W.kid);
    W.giver = new Puppet(g.father, { ...MATS.father, wood: wood({ seed: 150 }), wood_dark: dark(151), tunic: cloth('#a69878', '#c7b897', { seed: 152 }), coat: cloth('#555d77', '#727b91', { seed: 153 }), scarf: cloth('#afa085', '#d5c3a3', { seed: 154 }) });
    W.people.push(W.giver); // priest2 由共用 priest 組提供
    W.ram = new Bull(g.ram, flockMat(71, '#e3cda0', '#c2a473'), { s: 1, step: .66, top: 's_face', topZ: .61, lid: 's_face', eye: 's_eye', low: .17 });
    W.bulls.push(W.ram);

    const M = materials(T, craft, wood);
    addProps(g.grain, M);
    // 顏色畫在模型上的東西（餅皮的焦色、葡萄乾、餐墊的邊）：用模型的顏色，紋路照舊
    const painted = (m, name, mid) => { const bake = m.onBeforeCompile; m.vertexColors = true; m.onBeforeCompile = (sh) => { bake(sh); sh.fragmentShader = sh.fragmentShader.replace('diffuseColor.rgb=col;', `diffuseColor.rgb=vec3(clamp(dot(col,vec3(.333))/${mid.toFixed(3)},.72,1.25));`); }; m.customProgramCacheKey = () => 'peace-' + name; return m; };
    addProps(g.peace, {
      ...M,
      g_bread: painted(wood({ a: '#ffffff', b: '#e6e6e6', c: '#cccccc', s: 3, ring: 3, cut: 24, chip: .2, seed: 6 }), 'bread', .98),
      p_bone: wood({ a: '#eadcbd', b: '#d0bb92', c: '#b09a70', ring: 30, cut: 30, seed: 121 }),
      p_basket: craft('wood', { a: '#b88a52', b: '#8f6538', c: '#6b4826', ring: 24, cut: 60, chip: .3, seed: 122 }),
      p_cloth: painted(craft('cloth', { a: '#dddddd', b: '#ffffff', w: 120, ...D2, fuzz: .3, seed: 123 }), 'cloth', .85),
      p_wick: craft('cloth', { a: '#2a2019', b: '#4a3a2c', w: 160, seed: 124 }),
      g_crumb: craft('wood', { a: '#e9cf9c', b: '#d2b078', c: '#b48f58', ring: 3, cut: 60, chip: 1, seed: 125 }),
      g_raisin: painted(craft('wood', { a: '#ffffff', b: '#e6e6e6', c: '#cccccc', ring: 3, cut: 46, chip: .5, seed: 126 }), 'raisin', .8),
    });

    addProps(g.guilt, { ...M, p_sackcloth: cloth('#a38a62', '#c2ab82', { w: 110, fuzz: .4, seed: 202 }), p_cloth: cloth('#75644e', '#aa9676', { w: 120, seed: 203 }), p_rope: PROP.p_rope, p_mat: PROP.p_mat, p_leather: leather, g_wheat: wood({ a: '#d8b16b', b: '#ad8448', c: '#8c6333', seed: 204 }), g_silver: new T.MeshStandardMaterial({ color: '#c2c3be', metalness: .85, roughness: .38 }) });
    const scene = W.world.set.parent, flame = makeFlames(scene);
    const lights = Array.from({ length: 6 }, () => new T.PointLight('#ffb56b', 0, 5, 2));
    scene.add(...lights);
    // lift：光源離燈芯多高。帳棚裡離人很近，要抬高一點才不會把沙和臉照白。
    W.lamp = (i, at, yaw = 0, power = 3, lift = .12) => {
      const o = W.prop('lamp', i); o.position.copy(at); o.rotation.y = yaw; o.updateMatrixWorld(true);
      const tip = o.getObjectByName('lamp_tip')?.getWorldPosition(new T.Vector3()) ?? at.clone().add(new T.Vector3(0, .04, 0));
      if (power > 0) flame(tip, .045, i);
      lights[i].position.copy(tip).y += lift;
      lights[i].intensity = power * (1 + .05 * Math.sin(U.time.value * 7.3 + i));
      return o;
    };
    W.camp = (at, amt = 1) => {
      const o = W.prop('campfire'); o.position.copy(at);
      for (let i = 0; i < 9; i++) { const a = rnd(i, 3) * 6.283, r = .17 * Math.sqrt(rnd(i, 4)); flame(at.clone().add(new T.Vector3(r * Math.cos(a), .07, r * Math.sin(a))), amt * (.26 + .22 * rnd(i, 5)), 20 + i); }
      lights[5].position.copy(at).y += .5; lights[5].intensity = 11 * amt; return o;
    };
    W.onReset(() => { flame.hide(); lights.forEach(l => l.intensity = 0); });
  },
};
