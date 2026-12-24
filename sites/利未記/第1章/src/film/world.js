// 場景：天光、院子、火、煙、雲、塵。x 朝東（院門），-x 是會幕；單位公尺。
import * as T from 'three';
import { craft, ground, water, U, NOISE_GLSL } from './craft.js';
const V = (x, y, z) => new T.Vector3(x, y, z);
const C = (x) => new T.Color(x), RGB = (...x) => new T.Color().setRGB(...x);
/** 一天裡的光。dir 太陽的方向；top/mid/low/hot 天空由上到下、太陽那邊；sun/hemi/amb 燈；fog 遠處；hill 遠山 */
export const LIGHT = {
  dawn: { dir: V(.86, .15, .34), top: RGB(.16, .26, .50), mid: RGB(.56, .50, .60), low: RGB(.62, .52, .60), hot: RGB(1.25, .62, .34), fill: .55, cloud: [RGB(.62, .52, .62), RGB(1.25, .78, .60)], sun: ['#ffbf8a', 2.9], sky: ['#a9b4dc', '#b08a72', .80], env: .80, fog: '#c39c8c', hill: ['#75636f', '#97838d'], ground: '#a08478', exp: 1.42, puff: ['#a08c98', '#ffd9bd'] },
  morning: { dir: V(.80, .47, .30), top: RGB(.14, .34, .66), mid: RGB(.55, .66, .76), low: RGB(.66, .66, .70), hot: RGB(1.05, .72, .42), cloud: [RGB(.93, .88, .84), RGB(1.15, .95, .74)], sun: ['#ffe0b8', 3.9], sky: ['#c6d6ea', '#c9a273', 1.0], env: .95, fog: '#cdb79f', hill: ['#8f7c78', '#a99a9c'], exp: 1.38, puff: ['#cfc9cc', '#fffaf0'] },
  day: { dir: V(.36, .84, .42), top: RGB(.12, .33, .70), mid: RGB(.52, .68, .82), low: RGB(.74, .76, .78), hot: RGB(.95, .82, .62), cloud: [RGB(.95, .93, .92), RGB(1.1, 1.04, .96)], sun: ['#fff0d8', 4.1], sky: ['#cfe0f2', '#d2b086', 1.05], env: 1, fog: '#d3c4b0', hill: ['#97898a', '#b0a6aa'], exp: 1.26, puff: ['#d8d6da', '#ffffff'] },
  dusk: { dir: V(-.84, .19, .46), top: RGB(.13, .20, .44), mid: RGB(.58, .46, .52), low: RGB(.66, .46, .44), hot: RGB(1.5, .68, .26), fill: 1.25, cloud: [RGB(.60, .44, .50), RGB(1.45, .74, .42)], sun: ['#ffab62', 3.5], sky: ['#9aa4cc', '#b27e58', .80], env: .82, fog: '#c08f72', hill: ['#6d5560', '#94737a'], exp: 1.42, puff: ['#a4888c', '#ffcf9c'] },
  // 晚上：月光從後面來，只看得到輪廓，暖光由燈和火給
  night: { dir: V(-.52, .55, -.50), top: RGB(.012, .022, .066), mid: RGB(.026, .042, .10), low: RGB(.050, .062, .12), hot: RGB(.075, .085, .15), fill: .10, cloud: [RGB(.03, .04, .08), RGB(.07, .08, .13)], sun: ['#8ea6e0', .62], sky: ['#3d4f86', '#2a2028', .34], env: .50, fog: '#141a30', hill: ['#10142a', '#1a2038'], exp: 1.45, puff: ['#2a3050', '#8088a8'] },
  // 會幕裡面：外面的光進不來，只剩燈臺
  tent: { dir: V(.90, .34, .10), top: RGB(.10, .07, .05), mid: RGB(.12, .08, .05), low: RGB(.14, .09, .05), hot: RGB(.30, .19, .09), cloud: [RGB(.1, .08, .06), RGB(.2, .14, .08)], sun: ['#ffd9a8', .5], sky: ['#6b4c30', '#3a2616', .34], env: .62, fog: '#1c120b', hill: ['#2a1c14', '#33241a'], exp: 1.42, puff: ['#4a3a2c', '#a88860'] },
}; for (const k in LIGHT) LIGHT[k].dir.normalize();

const SKY = /* glsl */`${NOISE_GLSL}
uniform vec3 sun,top,mid,low,hot,cl0,cl1; varying vec3 vD;
vec3 sky(vec3 d){ float h=max(d.y,0.); float s=max(dot(d,sun),0.); float az=.5+.5*dot(normalize(d.xz+1e-4),normalize(sun.xz));
 vec3 lo=mix(low,hot,az*az); vec3 c=mix(lo,mid,smoothstep(0.,.20,h)); c=mix(c,top,smoothstep(.12,.75,h)); c+=hot*vec3(.95,.86,.67)*pow(s,9.)*.42+vec3(1.,.8,.5)*pow(s,90.)*1.1;
 float cl=fbm(vec3(d.xz/(h+.16)*1.1,2.)); cl=smoothstep(.50,.80,cl)*smoothstep(.03,.20,h); c=mix(c,mix(cl0,cl1,az),cl*.55); return c; }`;
export function makeSky(renderer, scene) {
  const u = { sun: { value: V(0, 1, 0) }, top: { value: C() }, mid: { value: C() }, low: { value: C() }, hot: { value: C() }, cl0: { value: C() }, cl1: { value: C() } };
  const mat = (disc) => new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { ...u, disc: { value: disc } }, vertexShader: 'varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float disc;${SKY}\nvoid main(){vec3 d=normalize(vD);vec3 c=sky(d);if(d.y<0.)c=mix(c,vec3(.52,.38,.24)*.8,smoothstep(0.,.10,-d.y));c+=disc*vec3(9.,6.5,4.)*smoothstep(.9993,.9997,dot(d,sun));gl_FragColor=vec4(c,1.);}` });
  const geo = new T.SphereGeometry(400, 48, 32), es = new T.Scene(), pm = new T.PMREMGenerator(renderer), env = {}; es.add(new T.Mesh(geo, mat(0)));
  const set = (L) => { u.sun.value.copy(L.dir); for (const k of ['top', 'mid', 'low', 'hot']) u[k].value.copy(L[k]); u.cl0.value.copy(L.cloud[0]); u.cl1.value.copy(L.cloud[1]); };
  const dome = new T.Mesh(geo, mat(1)); dome.renderOrder = -10; scene.add(dome);
  return (name) => { const L = LIGHT[name]; set(L); scene.environment = env[name] ??= pm.fromScene(es, .02).texture; scene.environmentIntensity = L.env; };
}

const NOISE_TEX = (() => { const n = 128, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), d = x.createImageData(n, n); const g = []; for (let i = 0; i < 17 * 17; i++) g.push(Math.random()); const s = (u, v, k) => { u *= k; v *= k; const i = Math.floor(u), j = Math.floor(v), f = u - i, h = v - j, q = (a, b) => g[(a % 16) + (b % 16) * 17], e = (t) => t * t * (3 - 2 * t); return (q(i, j) * (1 - e(f)) + q(i + 1, j) * e(f)) * (1 - e(h)) + (q(i, j + 1) * (1 - e(f)) + q(i + 1, j + 1) * e(f)) * e(h); }; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = i / n, v = j / n, r = Math.hypot(u - .5, v - .5) * 2, a = s(u, v, 4) * .5 + s(u, v, 8) * .3 + s(u, v, 16) * .2, k = Math.max(0, 1 - r - (1 - a) * .55) * 1.9; d.data.set([255, 255, 255, Math.min(255, k * 255)], (j * n + i) * 4); } x.putImageData(d, 0, 0); const t = new T.CanvasTexture(c); return t; })();

/** 一團一團的煙或雲：每一顆的位置由時間算出來，可以倒退、可以跳 */
export class Puffs {
  constructor(n, f, { color = '#fff', lit = '#fff', opacity = .3, blending = T.NormalBlending, order = 5, round = false } = {}) {
    this.n = n; this.f = f; const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.c = new T.InstancedBufferAttribute(new Float32Array(n * 2), 2); g.setAttribute('a', this.a); g.setAttribute('c', this.c);
    this.mesh = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending, uniforms: { t: { value: NOISE_TEX }, col: { value: new T.Color(color) }, lit: { value: new T.Color(lit) }, op: { value: opacity } },
      vertexShader: 'attribute vec4 a;attribute vec2 c;varying vec2 u;varying float o;varying float up;void main(){float q=c.y,s=sin(q),k=cos(q);u=mat2(k,-s,s,k)*position.xy*.5+.5;up=position.y*.5+position.x*.35;o=c.x;vec4 p=modelViewMatrix*vec4(a.xyz,1.);p.xy+=position.xy*a.w;gl_Position=projectionMatrix*p;}',
      fragmentShader: 'uniform sampler2D t;uniform vec3 col,lit;uniform float op;varying vec2 u;varying float o,up;void main(){float k=' + (round ? 'smoothstep(.5,.28,length(u-.5))' : 'texture2D(t,u).a') + ';gl_FragColor=vec4(mix(col,lit,smoothstep(-.5,.7,up)*(1.-k*.35)),k*o*op);}' })); this.mesh.frustumCulled = false; this.mesh.renderOrder = order;
  }
  at(t) { for (let i = 0; i < this.n; i++) { const p = this.f(i, t, this.n); this.a.setXYZW(i, p[0], p[1], p[2], p[3]); this.c.setXY(i, p[4], p[5]); } this.a.needsUpdate = this.c.needsUpdate = true; }
}
const R = (i, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

function flames() {
  const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1, 1, 6); q.translate(0, .5, 0); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
  const n = 26, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const r = Math.sqrt(R(i)) * .72, w = R(i, 1) * 6.283; a.set([Math.cos(w) * r, Math.sin(w) * r, .55 + R(i, 2) * .55 - r * .35, R(i, 3) * 20], i * 4); } g.setAttribute('a', new T.InstancedBufferAttribute(a, 4));
  const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { time: U.time, amp: { value: 1 } }, vertexShader: 'uniform float amp;attribute vec4 a;varying vec2 u;varying float s;void main(){u=uv;s=a.w;vec2 q=a.xy*(.38+.62*min(amp,1.));vec4 b=modelViewMatrix*vec4(q.x,position.y*a.z*1.25*(amp<.6?.25+amp*.58:amp),q.y,1.);b.x+=position.x*.46*(.6+a.z*.5)*(.45+.55*min(amp,1.3));gl_Position=projectionMatrix*b;}',
    fragmentShader: `${NOISE_GLSL}uniform float time;varying vec2 u;varying float s;void main(){vec2 p=u;float t=time*1.5;p.x+=(vn(vec3(p.y*2.4-t*1.7,s,1.))-.5)*.55*p.y;float w=(1.-p.y)*.40*smoothstep(-.05,.16,p.y);float d=abs(p.x-.5)/max(w,.001);float n=fbm(vec3(p.x*4.,p.y*3.-t*2.4,s));float k=smoothstep(1.,.15,d+n*.9-.25)*smoothstep(1.,.45,p.y);k*=smoothstep(0.,.10,p.y);vec3 c=mix(vec3(1.4,.26,.03),vec3(2.2,1.15,.32),k*(1.-p.y*.8));gl_FragColor=vec4(c*k*.62,k);}` })); m.position.y = 1.16; m.frustumCulled = false; m.renderOrder = 6; return m;
}

export function dress(set) {
  const M = {
    linen: craft('cloth', { a: '#d9d1bd', b: '#f3ecdc', w: 260, trans: .8, side: T.DoubleSide, fuzz: .12 }), screen: craft('cloth', { a: '#8a7a5c', b: '#c8b690', w: 230, trans: .5, side: T.DoubleSide, stripe: 'screen', seed: 3 }),
    post: craft('wood', { a: '#a5774a', b: '#7a5230', c: '#5a3a20', s: 1, ring: 60, cut: 16, seed: 5 }), silver: craft('metal', { a: '#c9c6bd', b: '#a9a59a', c: '#7f7a70' }), bronze: craft('metal', { a: '#a8693a', b: '#8a4f28', c: '#4a2f1e' }), bronze_dark: craft('metal', { a: '#7a4a28', b: '#5e371f', c: '#33241a' }), gold: craft('metal', { a: '#e0ab4c', b: '#c98f36', c: '#8e6226' }),
    rope: craft('cloth', { a: '#6d5638', b: '#a08258', w: 90 }), ash: craft('cloth', { a: '#4b4640', b: '#8a837a', w: 5 }), log: craft('wood', { a: '#5b3d25', b: '#34210f', c: '#1b120b', ring: 40, cut: 20, seed: 8 }), hide: craft('cloth', { a: '#4a2f20', b: '#7a543a', w: 34, fuzz: .25, seed: 9, side: T.DoubleSide }), goat: craft('cloth', { a: '#1e1a18', b: '#38302a', w: 60, side: T.DoubleSide }), tentcloth: craft('cloth', { a: '#2c241e', b: '#54463a', w: 22, side: T.DoubleSide, fuzz: .15 }), stone: craft('metal', { a: '#a08a6c', b: '#7f6b52', c: '#5e4d3b' }), water: water(),
  }; M.stone.metalness = 0;
  set.traverse((o) => { if (!o.isMesh) return; o.material = M[o.material.name] ?? o.material; const far = ['camp', 'stones', 'water', 'ropes'].includes(o.name); o.castShadow = !far && !['linen', 'back', 'goat', 'net'].includes(o.name); o.receiveShadow = o.name !== 'camp'; });
}

export function makeWorld(scene, gltf) {
  const set = gltf.scene; dress(set); scene.add(set);
  // 地面：近處細、遠處粗，院子外面起伏
  const g = new T.PlaneGeometry(1, 1, 220, 220); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const w = (u) => Math.sign(u) * (Math.abs(u) * 40 + Math.pow(Math.abs(u) * 2, 4) * 340); const x = w(p.getX(i)), z = w(p.getZ(i)), d = Math.max(0, Math.hypot(x + 8, z * 1.3) - 60); p.setXYZ(i, x, -.004 + .012 * Math.sin(x * 1.1) * Math.sin(z * 1.4 + 1) + Math.min(1, d / 160) * (Math.sin(x * .021 + 2) * Math.cos(z * .017) * 9 + 3), z); }
  g.computeVertexNormals(); const gr = new T.Mesh(g, ground()); gr.receiveShadow = true; scene.add(gr);
  const hills = [], hillMeshes = [];   // 遠山：兩層剪影
  for (const [r, h, c, sd] of [[250, 34, '#8f7c78', 1], [330, 58, '#a99a9c', 5]]) { const n = 240, v = [], ix = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; let y = 0; for (let k = 1; k < 6; k++) y += Math.abs(Math.sin(a * (3 * k + sd) + sd * k * 1.7)) / k; y = h * (.25 + .34 * y); v.push(Math.cos(a) * r, -6, Math.sin(a) * r, Math.cos(a) * r, y, Math.sin(a) * r); if (i < n) { const q = i * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(v, 3)); b.setIndex(ix); hills.push(new T.MeshBasicMaterial({ color: c, side: T.DoubleSide, fog: false, transparent: true, opacity: .75, depthWrite: false })); const mesh = new T.Mesh(b, hills.at(-1)); hillMeshes.push(mesh); scene.add(mesh); }
  const sun = new T.DirectionalLight('#ffe0b8', 3.9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 90 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 5; scene.add(sun, sun.target);
  const hemi = new T.HemisphereLight('#c6d6ea', '#c9a273', 1.0); scene.add(hemi); const fill = new T.DirectionalLight('#b7a4c6', 0); scene.add(fill, fill.target); /* 逆光時補一點天光，臉才看得到 */ const fire = new T.PointLight('#ff8a35', 9, 7, 1.8); fire.position.set(0, 1.75, 0); scene.add(fire);
  const fl = flames(); scene.add(fl);
  let blow = 1, reach = 1; const smoke = new Puffs(64, (i, t, n) => { const l = ((i / n + t * .035) % 1 + 1) % 1, y = 1.7 + l * 11 * reach, s = .22 + l * 1.7 * (.6 + .4 * reach); return [(R(i) - .5) * .8 * (1 - l) - l * l * 3.2 * blow + Math.sin(t * .4 + i) * .14 * l, y, (R(i, 1) - .5) * .8 * (1 - l) + l * l * .8 * blow, s, Math.min(1, l * 9) * (1 - l) * (1 - l) * .9, R(i, 2) * 6 + t * .1]; }, { color: '#8d857f', lit: '#f3dcc0', opacity: .30 }); scene.add(smoke.mesh);
  // 會幕上面的雲（出 40:34-38）
  const cloud = new Puffs(90, (i, t) => { const a = R(i) * 6.283, r = Math.sqrt(R(i, 1)), y = R(i, 2); return [-21 + Math.cos(a) * r * (5.5 + y * 3.5) + Math.sin(t * .05 + i) * .3, 5.6 + y * 7, Math.sin(a) * r * (2.4 + y * 3), 2.4 + R(i, 3) * 2.4, .9, R(i, 4) * 6 + t * .012 * (R(i, 5) - .5)]; }, { color: '#cfc9cc', lit: '#fffaf0', opacity: 1.5, order: 3 }); scene.add(cloud.mesh);
  const dust = new Puffs(70, (i, t) => [1 + (R(i) * 9 + t * .06) % 9, .15 + ((R(i, 1) * 2.6 + t * .02 * (R(i, 4) - .3)) % 2.6 + 2.6) % 2.6, -2.5 + R(i, 2) * 5 + Math.sin(t * .3 + i) * .15, .006 + R(i, 3) * .008, .5 + .5 * Math.sin(t * .8 + i * 2), 0], { color: '#ffe2b0', lit: '#ffe2b0', opacity: .75, blending: T.AdditiveBlending, order: 7 }); scene.add(dust.mesh);
  const logs = set.getObjectByName('logs'), W = { sun, set, fireAmt: 1, L: null };
  const parts = { ground: [gr], hills: hillMeshes, cloud: [cloud.mesh], court: [set, fl, smoke.mesh, dust.mesh, fire] };
  const hidden = new Set();
  W.hide = (...names) => { for (const n of names.length ? names : Object.keys(parts)) { const objects = parts[n] ?? [set.getObjectByName(n)]; objects.forEach((o) => { if (o) { o.visible = false; hidden.add(o); } }); } };
  W.restore = () => { for (const o of hidden) o.visible = true; hidden.clear(); };
  /** 換成某個時候的光，影子跟著 at 這個地方 */
  W.light = (name) => { if (W.L === name) return; W.L = name; const L = LIGHT[name]; W.sky(name); sun.color.set(L.sun[0]); sun.intensity = L.sun[1]; hemi.color.set(L.sky[0]); hemi.groundColor.set(L.sky[1]); hemi.intensity = L.sky[2]; scene.fog.color.set(L.fog); hills.forEach((h, i) => h.color.set(L.hill[i])); U.sunDir.value.copy(L.dir); cloud.mesh.material.uniforms.col.value.set(L.puff[0]); cloud.mesh.material.uniforms.lit.value.set(L.puff[1]); smoke.mesh.material.uniforms.lit.value.set(L.puff[1]).multiplyScalar(.92); smoke.mesh.material.uniforms.col.value.set(L.puff[0]).multiplyScalar(.62); W.exp = L.exp; for (const n of ['altar', 'horns', 'net', 'bars', 'laver']) { const o = set.getObjectByName(n); if (o) o.material.metalness = name === 'dusk' ? .55 : 1; } fill.intensity = L.fill ?? 0; fill.position.set(-L.dir.x, .55, -L.dir.z).multiplyScalar(30); };
  W.shade = (x, z) => { sun.target.position.set(x, 0, z); sun.position.copy(LIGHT[W.L].dir).multiplyScalar(40).add(sun.target.position); sun.target.updateMatrixWorld(); };
  /** fire 火的大小 0～1.6；smoke 煙的濃淡；up 煙直直往上的程度 0～1；logs 壇上原本的柴在不在 */
  W.altar = ({ fire: f = .75, smoke: k = .8, up = 0, logs: g = true, glow = 1 } = {}) => { W.fireAmt = f; W.glow = glow; fl.visible = f > .02; fl.material.uniforms.amp.value = f; smoke.mesh.material.uniforms.op.value = .30 * k; blow = 1 - up * .85; reach = 1 + up * .7; logs.visible = g; };
  W.tick = (t) => { U.time.value = t; smoke.at(t); cloud.at(t); dust.at(t); fire.intensity = (8 + 1.6 * Math.sin(t * 11) * Math.sin(t * 7.3) + Math.sin(t * 23) * .7) * Math.min(1.5, W.fireAmt) * (W.glow ?? 1); };
  return W;
}
