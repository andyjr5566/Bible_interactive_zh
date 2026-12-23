// 畫布、攝影棚反光、材質、載入模型。模型裡只有材質的名字，樣子都在這裡定。
import * as T from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
const lin = (h) => new T.Color(h);

export function createRenderer(canvas) {
  const r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
  r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.08;   // 寶石和布的顏色有出處，不能被調色吃掉
  r.setClearColor('#120d09');
  return r;
}

// 暗房間、一大片暖色柔光、一條冷色邊光。金子好不好看都靠它。
export function studio(renderer) {
  const s = new T.Scene(), box = (c, i, w, h, p) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); };
  s.add(new T.Mesh(new T.SphereGeometry(12, 24, 16), new T.MeshBasicMaterial({ color: '#1c130c', side: T.BackSide })));
  box('#fff0da', 8, 5, 4, [-4, 5, 5]); box('#ffd9a8', 3, 3, 7, [6, 1, 3]); box('#9fb8dc', 2.4, 2, 6, [-6, 1, -4]); box('#ffe9cc', 5, 7, 1.2, [0, 6.5, -2]); box('#6b4526', 1.2, 10, 10, [0, -5, 1]);
  box('#e6c592', .8, 7, 6, [1, -.5, 7]);   // 正對著看的平面金子，反光才不會是黑的
  const g = new T.PMREMGenerator(renderer), target = g.fromScene(s, 0.035), t = target.texture;
  t.addEventListener('dispose', () => target.dispose());
  g.dispose(); s.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); return t;
}

const NOISE = `
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
const mat3 RT=mat3(.36,.48,-.80,-.80,.60,0.,.48,.64,.60);
float fbm(vec3 p){p=RT*p;float a=vn(p);p=RT*p*2.1+7.;a=.55*a+.28*vn(p);p=RT*p*2.05+3.;return a+.17*vn(p);}`;
// 在材質的底色後面插一段程式；p 是模型自己的座標（公尺）。
// 每個材質都帶 userData.reveal = { mode, t, a, b }：mode 0 全部看得到；1 由上往下（a 上緣、b 下緣）；2 由下往上；3 從背後往前繞。t 是 0 到 1。
const REVEAL = `
{float e=.006*(vn(vObj*vec3(260.,90.,260.))-.5);
if(rMode>2.5){if(abs(atan(vObj.x,-vObj.z))/3.14159>rT*1.02+e)discard;}
else if(rMode>1.5){if(vObj.y>mix(rB,rA,rT*1.01)+e)discard;}
else if(rMode>.5){if(vObj.y<mix(rA,rB,rT*1.01)+e)discard;}}`;
export function paint(m, body = '') {
  const R = { rMode: { value: 0 }, rT: { value: 1 }, rA: { value: 2 }, rB: { value: 0 } }, E = { value: new T.Color(0) };
  m.userData.reveal = { set(mode, t, a = 2, b = 0) { R.rMode.value = mode; R.rT.value = t; R.rA.value = a; R.rB.value = b; } };
  m.userData.glow = E.value;   // 比較兩套時「亮起來」用：加一點顏色
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, R, { rGlow: E });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;uniform float rMode,rT,rA,rB;uniform vec3 rGlow;\n' + NOISE)
      .replace('#include <map_fragment>', REVEAL + '\n#include <map_fragment>\n{vec3 p=vObj;' + body + '}').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=rGlow;');
  };
  m.customProgramCacheKey = () => body; return m;
}

// 和合本的名字、近年研究的看法、支派。顏色照 Ayil 2024，第六顆沒有定論。
export const GEMS = [
  { zh: '紅寶石', now: '紅玉髓', tribe: '流便', c: '#8e2314' }, { zh: '紅璧璽', now: '橄欖石', tribe: '西緬', c: '#7d8a3a' }, { zh: '紅玉', now: '綠碧玉', tribe: '利未', c: '#3f6b49' },
  { zh: '綠寶石', now: '綠松石', tribe: '猶大', c: '#3fa39a' }, { zh: '藍寶石', now: '青金石', tribe: '但', c: '#20398c' }, { zh: '金鋼石', now: '', tribe: '拿弗他利', c: '#4a1430' },
  { zh: '紫瑪瑙', now: '天河石', tribe: '迦得', c: '#6fb3a3' }, { zh: '白瑪瑙', now: '有色帶的瑪瑙', tribe: '亞設', c: '#b08a68' }, { zh: '紫晶', now: '紅碧玉', tribe: '以薩迦', c: '#7e2a1d' },
  { zh: '水蒼玉', now: '琥珀', tribe: '西布倫', c: '#c47a1e' }, { zh: '紅瑪瑙', now: '縞瑪瑙', tribe: '約瑟', c: '#2b1a18' }, { zh: '碧玉', now: '藍玉髓', tribe: '便雅憫', c: '#8fa9bd' },
];
function gem(i) {
  const m = new T.MeshPhysicalMaterial({ color: GEMS[i].c, roughness: .2, clearcoat: .7, clearcoatRoughness: .07, envMapIntensity: 1.1 });
  const body = i === 7 ? 'float w=.5+.5*sin((p.x+.35*p.y+.004*fbm(p*160.))*900.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.72,.58),w*w);'
    : i === 10 ? 'float w=pow(.5+.5*sin((p.x+.3*p.y+.004*fbm(p*160.))*800.),7.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.36,.31),w);'
    : i === 4 ? 'float n=fbm(p*260.);diffuseColor.rgb*=.7+.7*n;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.38,.10),smoothstep(.70,.76,fbm(p*520.+9.)));'
    : 'float n=fbm(p*230.);diffuseColor.rgb*=.55+.95*n;';
  return paint(m, `p+=vec3(${i}.7,${i}.3,0.);` + body);
}

// 布的細紋：經緯交錯的小凹凸，不用圖檔
function weaveBump(n = 8, px = 128) {
  const c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d'), d = x.createImageData(px, px), s = px / n;
  for (let j = 0; j < px; j++) for (let i = 0; i < px; i++) {
    const u = (i % s) / s, v = (j % s) / s, over = ((i / s | 0) + (j / s | 0)) % 2, a = Math.sin(Math.PI * (over ? v : u)), b = Math.sin(Math.PI * (over ? u : v)) * .5 + .5, k = 60 + 190 * a * b;
    d.data.set([k, k, k, 255], (j * px + i) * 4);
  }
  x.putImageData(d, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
}

// 一格一格的內袍：格子中間微微凹下去，格線是浮起來的線。一張圖是 4 格。
function checkBump(px = 256, n = 4) {
  const c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d'), d = x.createImageData(px, px), s = px / n;
  for (let j = 0; j < px; j++) for (let i = 0; i < px; i++) {
    const u = Math.abs((i % s) / s - .5) * 2, v = Math.abs((j % s) / s - .5) * 2, r = Math.max(u, v), th = .5 + .5 * Math.sin((u > v ? j : i) * Math.PI / 2.0), k = Math.min(255, 60 + 130 * r ** 4 + 26 * th);
    d.data.set([k, k, k, 255], (j * px + i) * 4);
  }
  x.putImageData(d, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
}

// look(名字) 每次給一個新的材質：每件衣服各自控制怎麼出現。貼圖只載一次。
export function createLooks(base = './') {
  const L = new T.TextureLoader(), cache = {}, once = (k, f) => (cache[k] ??= f());
  const tex = (n, srgb) => once(n, () => { const t = L.load(`${base}tex/${n}.webp`); t.wrapS = t.wrapT = T.RepeatWrapping; t.flipY = false; t.anisotropy = 8; if (srgb) t.colorSpace = T.SRGBColorSpace; return t; });
  const bump = (rep) => once('w' + rep, () => { const b = once('weave', weaveBump).clone(); b.repeat.set(rep, rep); return b; });
  const std = (o) => new T.MeshStandardMaterial(o), cloth = (color, rep = 90, o = {}) => std({ color, roughness: .92, bumpMap: bump(rep), bumpScale: 1.2, side: T.DoubleSide, ...o }), woven = (m) => { m.userData.weave = m.bumpScale; return m; };
  const LINEN = '#e6dcc3', BLUE = '#1e2b70';
  const ephod = () => std({ map: tex('ephod', 1), metalness: 1, metalnessMap: tex('ephod_m'), roughness: .62, bumpMap: tex('ephod_h'), bumpScale: 1.6, side: T.DoubleSide });
  const F = {
    gold: () => std({ color: '#ecb850', metalness: 1, roughness: .27 }), linen: () => woven(cloth(LINEN)), linen2: () => woven(cloth('#d9cba9')), blue: () => woven(cloth(BLUE)),
    check: () => cloth(LINEN, 90, { bumpMap: once('check', () => { const t = checkBump(); t.repeat.set(1 / .072, 1 / .072); return t; }), bumpScale: 1.7 }),
    sash: () => std({ map: tex('sash', 1), roughness: .9, bumpMap: tex('sash_h'), bumpScale: 1.4, side: T.DoubleSide }), ysash: () => cloth('#dfd3b6', 12),
    bluetrim: () => std({ color: '#161f4d', roughness: .85 }), bluecord: () => std({ color: '#2a3a92', roughness: .78 }), t_purple: () => std({ color: '#562156', roughness: .9 }), t_scarlet: () => std({ color: '#86191b', roughness: .9 }),
    dark: () => std({ color: '#3a2408', roughness: .7 }), ephod, ephodx: ephod, hosh: ephod,
    wood: () => std({ color: '#8d7053', roughness: .66 }),
  };
  const WOOD = 'float n=fbm(vec3(p.x*70.,p.y*5.,p.z*70.));diffuseColor.rgb*=.72+.5*n;';
  return (name) => {
    const k = name.replace(/\.\d+$/, '').replace(/^f_/, ''), s = k.match(/^s(\d+)$/), c = k.match(/^cut(\d+)$/);
    if (s) return gem(+s[1]);
    if (c) { const g = lin(GEMS[+c[1]].c); return paint(std({ color: (g.r + g.g + g.b) / 3 < .12 ? '#efe6d2' : '#2a1c12', roughness: .8 })); }
    if (!F[k]) { console.warn('沒有這個材質', k); return paint(std({ color: '#f0f' })); }
    return paint(F[k](), k === 'wood' ? WOOD : '');
  };
}

// 載入 glb，照名字換上材質；回傳 { 名字: Object3D }（多材質的物件是 Group）。同一個檔可以載兩次，材質各自獨立。
const files = new Map();
export async function loadParts(url, look) {
  if (!files.has(url)) files.set(url, new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url).catch((e) => { files.delete(url); throw e; }));
  const root = (await files.get(url)).scene.clone(true), out = {}, mats = {};
  root.updateMatrixWorld(true);
  root.traverse((o) => { if (o.isMesh) { const k = o.material.name.replace(/\.\d+$/, ''); o.material = mats[k] ??= look(k); o.receiveShadow = true; o.castShadow = !/^cut/.test(k); } });
  for (const o of [...root.children]) out[o.name.replace(/\.?00\d$/, '')] = o;
  return out;
}

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const span = (t, a, b) => ease((t - a) / (b - a));
