// 承接聖職的人和東西。大家共用（a～g）：
//   W.moses、W.aaron（W.dress(n)）、W.sons[0..3]（W.dressSons(on)）、W.youngDad（從前的爸爸）、W.folk（會眾）
//   W.ordFlash(k)：整個畫面淡到亮（k 0～1，現在／從前換場）。
//   道具：rack foldtunic foldrobe foldephod breastplate crownset oilhorn oiljar bloodbowl breadbasket cake0 cake1 cake2 staffmat crowd crowdbow
//   （manual 那一組另外給：manual_dipper claypot potsoup potstones firelog lamp home、W.manualFire／manualGlow／manualLamps）
// W.reset 會把亞倫和兒子換回舊衣服，每一格由場景自己再穿。
export const ordination = {
  files: ['moses', 'aaron', 'son', 'ordination', 'father', 'mother'],
  build(W, g, { T, Puppet, MATS, PROP, craft, wood, dark, leather, priestMat, addProps, D2 }) {
    const cloth = (a, b, o = {}) => craft('cloth', { a, b, w: 330, ...D2, fuzz: .3, ...o });
    const beard = (a, b, c, seed) => craft('wood', { a, b, c, ring: 50, cut: 30, chip: .4, seed });
    const white = beard('#e9e4da', '#cdc5b8', '#aaa093', 201), grey = beard('#cbc5ba', '#a49d91', '#817b72', 301);

    // 摩西：全部素布
    W.moses = new Puppet(g.moses, {
      wood: wood({ a: '#bd8d5b', b: '#935f36', seed: 202 }), wood_dark: white, leather,
      tunic: cloth('#d3c8ae', '#ece3cd', { seed: 203 }), belt: cloth('#43291a', '#5f3d27', { w: 180, seed: 204 }),
      coat: cloth('#6b2d1f', '#8a3d2a', { w: 250, seed: 205 }), scarf: cloth('#5a3f2c', '#7a5a40', { seed: 206 }),
    });
    W.people.push(W.moses);

    // 亞倫：內袍、外袍、以弗得、胸牌、金子用 glb 自己的材質；腰帶照祭司人偶的彩色條紋
    const sash = priestMat(1).sash;
    const old = cloth('#7a6b56', '#9c8c72', { seed: 302 });
    W.aaron = new Puppet(g.aaron, { wood: wood({ a: '#bd8d5b', b: '#935f36', seed: 303 }), wood_dark: grey, sash, old });
    W.people.push(W.aaron);
    const part = (p, name) => p.root.getObjectByName(name);
    const aaronParts = Object.fromEntries(['old_c', 'hair_c', 'tunic_c', 'sash_c', 'robe_c', 'ephod_c', 'breast_c', 'crown_c'].map((n) => [n, part(W.aaron, n)]));
    /** n：0 舊衣服 1 內袍腰帶 2 外袍 3 以弗得 4 胸牌 5 冠冕 */
    W.dress = (n) => {
      const on = { old_c: n < 1, hair_c: n < 5, tunic_c: n >= 1, sash_c: n >= 1, robe_c: n >= 2, ephod_c: n >= 3, breast_c: n >= 4, crown_c: n >= 5 };
      for (const k in aaronParts) if (aaronParts[k]) aaronParts[k].visible = on[k];
      W.aaronWears = n;
    };

    // 四個兒子：鬍子、膚色、高矮各不同
    const son = [
      { tall: 1.03, skin: ['#c1905c', '#9a6b3c'], hair: ['#4a3121', '#2e1d12', '#1f130b'], beard: 0 },
      { tall: 1.0, skin: ['#a87848', '#83552f'], hair: ['#241c18', '#14100d', '#0c0907'], beard: 1 },
      { tall: .975, skin: ['#d0a472', '#ab7a48'], hair: ['#7a4a2a', '#57321a', '#3c2210'], beard: 1 },
      { tall: .955, skin: ['#b98a58', '#936538'], hair: ['#5b4636', '#3d2e22', '#2a1f16'], beard: 0 },
    ];
    const sonParts = [];
    W.sons = son.map((s, i) => {
      g.son.scene.scale.setScalar(s.tall);
      const p = new Puppet(g.son, { wood: wood({ a: s.skin[0], b: s.skin[1], seed: 311 + i }), wood_dark: beard(...s.hair, 321 + i), sash, old });
      g.son.scene.scale.setScalar(1); W.people.push(p);
      sonParts.push(Object.fromEntries(['old_c', 'hair_c', 'tunic_c', 'sash_c', 'cap_c', 'beard0_c', 'beard1_c'].map((n) => [n, part(p, n)])));
      sonParts[i].style = s.beard; return p;
    });
    W.dressSons = (on) => sonParts.forEach((q) => {
      const show = { old_c: !on, hair_c: !on, tunic_c: on, sash_c: on, cap_c: on, beard0_c: q.style === 0, beard1_c: q.style === 1 };
      for (const k in show) if (q[k]) q[k].visible = show[k];
    });

    // 從前的爸爸：同一張臉和頭巾，鬍子顏色深一點（年輕），換一件衣服
    W.youngDad = new Puppet(g.father, { ...MATS.father, wood_dark: beard('#2b170b', '#190c05', '#0d0602', 331), tunic: cloth('#c3ac82', '#e2d1ad', { seed: 332 }), coat: craft('cloth', { a: '#86563a', b: '#a87450', c: '#3a2c28', w: 250, stripe: 'coat', ...D2, fuzz: .3, seed: 4 }) });
    W.people.push(W.youngDad);

    // 會眾：爸爸、媽媽換衣服顏色；遠處的用道具檔的 crowd
    const tone = [['#8a7a62', '#b3a284', '#56614e', '#78836a'], ['#6e7f87', '#96a5a8', '#7a4632', '#9a5e44'], ['#a0704a', '#c4946a', '#4c4a5e', '#6c6a82'], ['#8d8f6e', '#b4b592', '#8a6a34', '#aa8a4e']];
    const small = Math.min(innerWidth, innerHeight) < 600;
    W.folk = Array.from({ length: small ? 5 : 8 }, (_, i) => {
      const [a, b, c, d] = tone[i % 4], kind = i % 2 ? 'mother' : 'father';
      const skin = wood({ a: ['#c99a68', '#b98955', '#d3a674'][i % 3], b: ['#a5733f', '#956338', '#b07c4b'][i % 3], seed: 340 + i });
      const mats = kind === 'father'
        ? { ...MATS.father, wood: skin, tunic: cloth(a, b, { seed: 350 + i }), coat: cloth(c, d, { w: 250, seed: 360 + i }), scarf: cloth(d, b, { seed: 370 + i }) }
        : { wood: skin, wood_dark: dark(380 + i), leather, tunic: cloth(c, d, { seed: 390 + i }), scarf: cloth(a, b, { seed: 400 + i, stripe: 'scarf' }), belt: cloth('#4a3a2a', '#6f5a42', { w: 180, seed: 410 + i }) };
      const p = new Puppet(g[kind], mats); p.kind = kind; W.people.push(p); return p;
    });

    // 道具：摺好、掛著的衣服和亞倫身上接同一組材質
    const worn = {};
    g.aaron.scene.traverse((o) => { if (o.isMesh) worn[o.material.name] = o.material; });
    const names = ['check', 'robe', 'robe_trim', 'ephod', 'onyx', 'tunic', 'bluecord', 'purple', 'scarlet', ...Array.from({ length: 12 }, (_, i) => 'gem' + i)];
    const same = Object.fromEntries(names.filter((n) => worn[n]).map((n) => [n, worn[n]]));
    if (worn.gold) same.p_gold = worn.gold;
    addProps(g.ordination, { ...same, sash, p_cloth: cloth('#8c7a62', '#b5a488', { seed: 420 }), p_scarf: cloth('#bfae8c', '#ded0b0', { seed: 421 }) });
    // 油餅看起來要有油：另外一份材質，粗糙度低一點
    const oily = new T.MeshStandardMaterial({ color: '#ffe2b4', vertexColors: true, roughness: .28 });
    W.prop('cake1').traverse((m) => { if (m.isMesh) m.material = oily; });

    // 遠處的人一人一種顏色（道具原本的米白色遠看像石像）
    const coats = ['#8a7258', '#6f7d72', '#8c5c44', '#6a6478', '#a08a66', '#7a4a3a'].map((c) => new T.MeshStandardMaterial({ color: c, roughness: .92 }));
    for (let i = 0; i < 28; i++) W.prop('crowd', i).traverse((m) => { if (m.isMesh && m.name.startsWith('crowd_c')) m.material = coats[(i * 5) % coats.length]; });

    // 整個畫面淡到亮
    const k = { value: 0 }, veil = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { k }, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform float k;void main(){gl_FragColor=vec4(5.,4.3,3.3,k);}' }));
    veil.frustumCulled = false; veil.renderOrder = 100; veil.visible = false; W.world.set.parent.add(veil);
    W.ordFlash = (x) => { veil.visible = x > .002; k.value = Math.min(1, x); };

    W.onReset(() => { W.dress(0); W.dressSons(false); veil.visible = false; });
  },
};
