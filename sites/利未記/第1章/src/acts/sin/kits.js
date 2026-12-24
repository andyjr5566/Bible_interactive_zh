// 贖罪祭自己的人和東西：官長、長老、百姓、窮人、提籠子的人、大祭司、抬架子的人；血碗、手杖、木架、籠子、布袋。
import { materials } from '../grain/kits.js';
import { makeFlames } from '../../film/flame.js';
import { rnd } from '../../film/kit.js';

export const sin = {
  files: ['sin', 'grain', 'father', 'priest', 'goat'],
  build(W, g, { T, Puppet, Bull, MATS, PROP, craft, wood, dark, priestMat, flockMat, addProps, D2 }) {
    const cloth = (a, b, o = {}) => craft('cloth', { a, b, w: 330, ...D2, fuzz: .3, ...o });
    const beard = (a, b, seed) => craft('wood', { a, b, c: b, ring: 50, cut: 30, chip: .4, seed });
    const man = (seed, skin, hair, tunic, coat, scarf, extra = {}) => { const p = new Puppet(g.father, { ...MATS.father, wood: wood({ a: skin[0], b: skin[1], c: skin[2], seed }), wood_dark: beard(hair[0], hair[1], seed + 1), tunic: cloth(tunic[0], tunic[1], { seed: seed + 2 }), coat: cloth(coat[0], coat[1], { w: 250, seed: seed + 3, ...extra }), scarf: cloth(scarf[0], scarf[1], { seed: seed + 4 }) }); W.people.push(p); return p; };
    const tan = ['#c1905c', '#9a6b3c', '#7e5230'], deep = ['#a87848', '#83552f', '#694225'], pale = ['#d0a472', '#ab7a48', '#8a6038'];
    // 官長：深藍外袍、寬條紋，頭巾乾淨；窮人：褪色的麻布，沒有花紋
    W.ruler = man(131, pale, ['#4a3a2e', '#2c211a'], ['#c9bb98', '#e6dcc0'], ['#26344f', '#3d5074'], ['#e4d8bc', '#f6eedb'], { stripe: 'coat', c: '#a8803c' });
    W.elder = man(141, tan, ['#b8b0a4', '#8a8278'], ['#b7ab90', '#d6ccb2'], ['#5b4634', '#7d6248'], ['#c8bca0', '#e2d8c0']);
    W.commoner = man(151, deep, ['#33241a', '#1c130d'], ['#a08a66', '#c2ac86'], ['#7c5230', '#a07048'], ['#8c5a3c', '#b07c58']);
    W.poor = man(161, tan, ['#5a4838', '#382c22'], ['#8c8272', '#a89e8c'], ['#77705f', '#928a78'], ['#8f8672', '#aaa18c'], { w: 90, fuzz: .5 });
    W.birdman = man(171, pale, ['#3e2c20', '#241811'], ['#a49070', '#c4b08e'], ['#4d5c48', '#6e7e66'], ['#c09a68', '#dab98a']);
    W.bearers = [man(181, deep, ['#2e2019', '#1a110c'], ['#ab9a78', '#cbbb98'], ['#6d4a32', '#8f6648'], ['#a2947a', '#c0b296']), man(191, tan, ['#46362a', '#2a1f17'], ['#9a8c70', '#baac90'], ['#56604e', '#747e6a'], ['#b06a48', '#cc8a64']), W.commoner, W.birdman];
    W.high = new Puppet(g.priest, priestMat(12, { beard: { a: '#d8d2c6', b: '#b0a89a', c: '#8a8276' }, tunic: { a: '#e6e0d0', b: '#fbf7ec' }, sash: { a: '#3a4a86', b: '#a83a34' } })); W.people.push(W.high);
    W.goat = new Bull(g.goat, flockMat(77, '#4a3020', '#2f1d12', '#6a4529'), { s: 1, step: .66, top: 's_face', topZ: .61, lid: 's_face', eye: 's_eye', low: .17 }); W.bulls.push(W.goat);

    const M = materials(T, craft, wood);
    addProps(g.grain, M);
    addProps(g.sin, {
      ...M,
      p_basket: craft('wood', { a: '#b88a52', b: '#8f6538', c: '#6b4826', ring: 24, cut: 60, chip: .3, seed: 122 }),
      p_cloth: cloth('#8d8270', '#b3a892', { w: 120, seed: 201 }), p_sackcloth: cloth('#8a7452', '#b09a74', { w: 110, fuzz: .4, seed: 202 }),
      p_blood: PROP.p_blood,
    });
    const flame = makeFlames(W.world.set.parent), light = new T.PointLight('#ff9a4a', 0, 14, 1.6); W.world.set.parent.add(light);
    /** 營外的火：at 柴堆底中央，amt 火的大小 0～1 */
    W.blaze = (at, amt = 1) => { if (amt <= .01) return; for (let i = 0; i < 26; i++) { const a = rnd(i, 3) * 6.283, r = .85 * Math.sqrt(rnd(i, 4)); flame(at.clone().add(new T.Vector3(r * 1.1 * Math.cos(a), .35 + .35 * rnd(i, 6), r * .75 * Math.sin(a))), amt * (.7 + .8 * rnd(i, 5)), i); } light.position.copy(at).y += 1.5; light.intensity = 46 * amt; };
    W.onReset(() => { flame.hide(); light.intensity = 0; });
  },
};
