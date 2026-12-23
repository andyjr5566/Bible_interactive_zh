// 平安祭自己的人和東西：媽媽、鄰居一家、母綿羊、餅籃、肉、餐墊、油燈。
import { materials } from '../grain/kits.js';
import { U } from '../../film/craft.js';
import { rnd } from '../../film/kit.js';

export const peace = {
  files: ['mother', 'ewe', 'grain', 'peace', 'father', 'boy'],
  build(W, g, { T, Puppet, Bull, MATS, craft, wood, dark, leather, flockMat, addProps, D2 }) {
    const cloth = (a, b, o = {}) => craft('cloth', { a, b, w: 330, ...D2, fuzz: .3, ...o });
    const woman = (seed, tunic, scarf, belt) => ({ wood: wood({ a: '#d3a674', b: '#b07c4b', c: '#96683f', seed }), wood_dark: dark(seed + 1), leather, tunic, scarf, belt });
    W.mom = new Puppet(g.mother, woman(91, cloth('#5f7280', '#8b9ca3', { seed: 92 }), cloth('#cfc1a4', '#ece1c8', { seed: 93, stripe: 'scarf' }), cloth('#7c3b2c', '#a85a43', { w: 180, seed: 94 })));
    // 鄰居一家：同樣的木偶，衣服和鬍子換顏色
    W.man = new Puppet(g.father, { ...MATS.father, wood: wood({ a: '#b98955', b: '#956338', c: '#7a4e2c', seed: 95 }), wood_dark: craft('wood', { a: '#7a6f64', b: '#544a42', c: '#38302b', ring: 50, cut: 30, chip: .4, seed: 96 }), tunic: cloth('#a99a80', '#cdbfa4', { seed: 97 }), coat: cloth('#4d5a4a', '#6f7c66', { w: 250, seed: 98 }), scarf: cloth('#a5533a', '#c67a58', { seed: 99 }) });
    W.woman = new Puppet(g.mother, woman(101, cloth('#8f5a3c', '#b98058', { seed: 102 }), cloth('#8d9a86', '#b5bfa9', { seed: 103 }), cloth('#4a3a2a', '#6f5a42', { w: 180, seed: 104 })));
    W.kid = new Puppet(g.boy, { ...MATS.boy, wood: wood({ a: '#c99a68', b: '#a5733f', c: '#8a5e34', seed: 105 }), tunic: cloth('#a8843f', '#cfae6a', { seed: 106 }) });
    W.people.push(W.mom, W.man, W.woman, W.kid);
    W.ewe = new Bull(g.ewe, flockMat(111, '#f0e2c4', '#d3bc92', '#5a3c26'), { s: .92, step: .61, top: 's_face', topZ: .56, lid: 's_face', eye: 's_eye', low: .16 });
    W.bulls.push(W.ewe);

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

    // 小火：油燈的一點火苗、火堆的火，用同一種。W.flame(位置, 高度, 第幾個)
    const geo = new T.PlaneGeometry(1, 1, 1, 6); geo.translate(0, .5, 0);
    const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { time: U.time },
      vertexShader: 'varying vec2 u;varying float s;void main(){u=uv;s=modelMatrix[3].x*31.+modelMatrix[3].z*57.;vec4 c=modelViewMatrix*vec4(0.,position.y,0.,1.);c.x+=position.x*length(modelMatrix[0].xyz);gl_Position=projectionMatrix*c;}',
      fragmentShader: 'uniform float time;varying vec2 u;varying float s;void main(){float h=u.y,w=.34*pow(1.-h,.8)*smoothstep(-.06,.22,h),b=(sin(s+time*6.+h*4.)*.10+sin(s*1.7+time*11.)*.05)*h;float a=(1.-smoothstep(w*.25,w+.03,abs(u.x-.5-b)))*(1.-smoothstep(.5,1.,h));gl_FragColor=vec4(mix(vec3(2.6,1.5,.42),vec3(1.7,.32,.04),h),a*.85);}' });
    const flames = [], scene = W.world.set.parent;
    W.flame = (at, h = .035, i = 0) => {
      const o = flames[i] ??= (() => { const m = new T.Mesh(geo, mat); m.renderOrder = 6; scene.add(m); return m; })();
      o.visible = true; o.position.copy(at); o.scale.set(h * .8, h, 1); return o;
    };
    /** 火堆：at 地上的位置。amt 火的大小 */
    W.camp = (at, amt = 1) => { const o = W.prop('campfire'); o.position.copy(at); for (let i = 0; i < 9; i++) { const a = rnd(i, 3) * 6.283, r = .17 * Math.sqrt(rnd(i, 4)); W.flame(at.clone().add(new T.Vector3(r * Math.cos(a), .07, r * Math.sin(a))), amt * (.26 + .22 * rnd(i, 5)), 20 + i); } glow(at, 11 * amt); return o; };
    /** 油燈：at 燈底，yaw 尖嘴朝哪裡 */
    W.lamp = (i, at, yaw = 0) => { const o = W.prop('lamp', i); o.position.copy(at); o.rotation.y = yaw; o.updateMatrixWorld(true); const tip = o.getObjectByName('lamp_tip')?.getWorldPosition(new T.Vector3()) ?? at.clone().setY(at.y + .04); W.flame(tip, .045, i); return o; };
    const light = new T.PointLight('#ff9a4a', 0, 7, 1.6); scene.add(light);   // 一開始就放著，用到才亮；中途才加燈，畫面會頓一下
    const glow = (at, power) => { light.position.copy(at).y += .5; light.intensity = power * (1 + .06 * Math.sin(U.time.value * 7.3) + .04 * Math.sin(U.time.value * 12.1)); };
    W.onReset(() => { for (const f of flames) if (f) f.visible = false; light.intensity = 0; });
  },
};
