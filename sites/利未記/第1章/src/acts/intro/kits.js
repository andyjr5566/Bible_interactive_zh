// 開場的人：摩西、營裡的百姓；雲和光（film/glory.js）；油燈和收尾的淡出。
import { materials } from '../grain/kits.js';
import { makeFlames } from '../../film/flame.js';
import { makeGlory } from '../../film/glory.js';
import { KIT_FILES } from '../../film/kit-names.js';

// 遠景排帳棚時空下來的地方：院門外站人、父子家門口
const keep = (x, z) => !(x > 13 && x < 29 && z > -9 && z < 10) && [[30, -6], [24, -10], [22, 8], [34, 4], [38, -11], [18, -12]].every(([a, b]) => Math.hypot(x - a, z - b) > 7.5);

export const intro = {
  files: [...KIT_FILES.moses, 'father', 'boy', 'mother', 'grain', 'peace'],
  build(W, g, { T, Puppet, MATS, craft, wood, dark, leather, addProps, D2 }) {
    const cloth = (a, b, o = {}) => craft('cloth', { a, b, w: 330, ...D2, fuzz: .3, ...o });
    const white = craft('wood', { a: '#e9e4da', b: '#cdc5b8', c: '#aaa093', ring: 50, cut: 30, chip: .4, seed: 201 });
    W.moses = new Puppet(g.moses, {
      wood: wood({ a: '#bd8d5b', b: '#935f36', seed: 202 }), wood_dark: white, leather,
      tunic: cloth('#d3c8ae', '#ece3cd', { seed: 203 }), belt: cloth('#43291a', '#5f3d27', { w: 180, seed: 204 }),
      coat: cloth('#6b2d1f', '#8a3d2a', { w: 250, seed: 205 }), scarf: cloth('#5a3f2c', '#7a5a40', { seed: 206 }),
    });
    W.people.push(W.moses);
    // 營裡的百姓：爸爸、媽媽、孩子的身材，換衣服顏色。手機少一半
    const tone = [['#8a7a62', '#b3a284', '#56614e', '#78836a'], ['#6e7f87', '#96a5a8', '#7a4632', '#9a5e44'], ['#a0704a', '#c4946a', '#4c4a5e', '#6c6a82'], ['#8d8f6e', '#b4b592', '#8a6a34', '#aa8a4e']];
    const small = Math.min(innerWidth, innerHeight) < 600;
    W.folk = Array.from({ length: small ? 5 : 10 }, (_, i) => {
      const [a, b, c, d] = tone[i % 4], kind = ['father', 'mother', 'mother', 'father', 'boy'][i % 5];
      const skin = wood({ a: ['#c99a68', '#b98955', '#d3a674'][i % 3], b: ['#a5733f', '#956338', '#b07c4b'][i % 3], seed: 210 + i });
      const mats = kind === 'father' ? { ...MATS.father, wood: skin, tunic: cloth(a, b, { seed: 220 + i }), coat: cloth(c, d, { w: 250, seed: 230 + i }), scarf: cloth(d, b, { seed: 240 + i }) }
        : kind === 'mother' ? { wood: skin, wood_dark: dark(250 + i), leather, tunic: cloth(c, d, { seed: 260 + i }), scarf: cloth(a, b, { seed: 270 + i, stripe: 'scarf' }), belt: cloth('#4a3a2a', '#6f5a42', { w: 180, seed: 280 + i }) }
        : { ...MATS.boy, wood: skin, tunic: cloth(c, d, { seed: 290 + i }) };
      const p = new Puppet(g[kind], mats); p.kind = kind; W.people.push(p); return p;
    });

    addProps(g.grain, materials(T, craft, wood));
    addProps(g.peace, { ...materials(T, craft, wood), p_wick: craft('cloth', { a: '#2a2019', b: '#4a3a2c', w: 160, seed: 124 }) });
    const scene = W.world.set.parent, flames = makeFlames(scene), lampLight = new T.PointLight('#ffc286', 0, 4.5, 1.8), face = new T.PointLight('#ffb884', 0, 6, 1.8);
    scene.add(lampLight, face);
    /** 一盞小油燈 */
    W.introLamp = (at, power, t) => {
      W.prop('lamp').position.copy(at);
      const tip = at.clone().add(new T.Vector3(.065, .042, 0)); flames(tip, .05, 0);
      lampLight.position.copy(tip).y += .4; lampLight.intensity = power * (1 + .05 * Math.sin(t * 7.3) + .03 * Math.sin(t * 12.1));
    };
    /** 補在臉上的一點光（遠處的火、門裡的光） */
    W.introFace = (at, power, color = '#ffb884') => { face.position.copy(at); face.intensity = power; face.color.set(color); };

    makeGlory(W, { keep });
    // 收尾：整個畫面慢慢暗下去
    const k = { value: 0 }, veil = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { k }, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform float k;void main(){gl_FragColor=vec4(.004,.002,.001,k);}' }));
    veil.frustumCulled = false; veil.renderOrder = 100; veil.visible = false; scene.add(veil);
    W.introFade = (x) => { veil.visible = x > .002; k.value = x; };
    // 遠景要很大範圍的影子，離開時還回去
    const sc = W.world.sun.shadow.camera;
    W.introShadow = (r) => { Object.assign(sc, { left: -r, right: r, top: r, bottom: -r }); sc.updateProjectionMatrix(); };
    W.onReset(() => { lampLight.intensity = face.intensity = 0; flames.hide(); veil.visible = false; if (sc.right !== 10) W.introShadow(10); });
  },
};
