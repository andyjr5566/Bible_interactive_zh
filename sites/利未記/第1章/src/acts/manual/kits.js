import { materials } from '../grain/kits.js';
import { makeFlames } from '../../film/flame.js';

export const manual = {
  files: ['mother', 'grain', 'peace', 'guilt', 'manual'],
  build(W, g, { T, Puppet, craft, wood, dark, leather, addProps, D2, PROP }) {
    const cloth = (a, b, o = {}) => craft('cloth', { a, b, w: 330, ...D2, fuzz: .3, ...o });
    W.mom = new Puppet(g.mother, {
      wood: wood({ a: '#d3a674', b: '#b07c4b', c: '#96683f', seed: 91 }), wood_dark: dark(92), leather,
      tunic: cloth('#5f7280', '#8b9ca3', { seed: 92 }), scarf: cloth('#cfc1a4', '#ece1c8', { seed: 93, stripe: 'scarf' }), belt: cloth('#7c3b2c', '#a85a43', { w: 180, seed: 94 }),
    });
    W.people.push(W.mom);
    const M = materials(T, craft, wood);
    addProps(g.grain, M);
    addProps(g.peace, { ...M, p_bone: wood({ a: '#eadcbd', b: '#d0bb92', c: '#b09a70', seed: 121 }), p_basket: PROP.p_mat });
    addProps(g.guilt, { ...M, p_cloth: cloth('#75644e', '#aa9676', { w: 120, seed: 203 }), p_mat: PROP.p_mat });
    // 模型本身有燻黑、年輪、皮革與繩子的顏色。
    const colored = (roughness = .85, metalness = 0) => new T.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness, metalness });
    const manualScene=new T.Group();
    for(const source of g.manual.scene.children) { const o=source.clone(); if(['hide','dipper'].includes(o.name)) o.name='manual_'+o.name; manualScene.add(o); }
    addProps({scene:manualScene}, Object.fromEntries(['p_clay','p_broth','p_meat','p_stone','p_coal','p_straw','p_water','p_hide','p_leather','p_bark','p_wood','p_mat','p_rope','p_bronze'].map(n => [n, colored(n === 'p_water' || n === 'p_broth' ? .25 : n === 'p_bronze' ? .42 : .85, n === 'p_bronze' ? .65 : 0)])));
    const scene = W.world.set.parent, flames = makeFlames(scene);
    const altarLight = new T.PointLight('#ff9a4a', 0, 20, 1.4);
    altarLight.position.set(0, 2.2, 0);
    const faceLight = new T.PointLight('#ffc08a', 0, 5, 2);
    scene.add(altarLight, faceLight);
    // a、b、e 段的油燈光（一開始就放著，中途才加燈畫面會頓一下）
    const lamps = [0, 1, 2, 3].map(() => { const l = new T.PointLight('#ffb164', 0, 5, 2); scene.add(l); return l; });
    W.manualLamps = lamps;
    W.onReset(() => { lamps.forEach(l => { l.intensity = 0; l.distance = 5; }); });
    const rampGeo=new T.BufferGeometry();
    rampGeo.setAttribute('position',new T.Float32BufferAttribute([-.58,0,1.16,.58,0,1.16,-.58,0,5.2,.58,0,5.2,-.58,1.08,1.16,.58,1.08,1.16],3));
    rampGeo.setIndex([0,3,2,0,1,3,0,2,4,1,5,3,4,3,5,4,2,3,0,5,1,0,4,5]); rampGeo.computeVertexNormals();
    const ramp=new T.Mesh(rampGeo,PROP.p_stone); ramp.castShadow=ramp.receiveShadow=true; ramp.visible=false; scene.add(ramp);
    W.manualRamp=()=>{ ramp.visible=true; };
    W.manualFire = (f, smoke = .7) => { W.world.altar({ fire: f, smoke }); altarLight.intensity = 16 * f; };
    W.manualGlow = (at, power) => { faceLight.position.copy(at); faceLight.intensity = power; };
    W.manualFlame = flames;
    W.onReset(() => { altarLight.intensity = 0; faceLight.intensity = 0; ramp.visible=false; flames.hide(); });
  },
};
