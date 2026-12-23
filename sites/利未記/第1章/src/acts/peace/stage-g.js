// g 段（一桌飯）用的小工具：手的時間表、掌心的位置、星星、會幕的光、淡到黑。
import * as T from 'three';
import { V, sp, rnd } from '../../film/kit.js';
import { armFrame } from '../../film/arm.js';
import { lay } from './stage-ab.js';

const FR = { L: armFrame(1, 33 * Math.PI / 180), R: armFrame(-1, 33 * Math.PI / 180) };
/** 掌心（要在木偶擺好姿勢以後用）。off 是東西中心離掌心多遠 */
export const palmAt = (pup, n, off = 0) => pup.at('hand' + n, FR[n].d.clone().multiplyScalar(.062 * pup.k).addScaledVector(FR[n].palm, .012 + off));

/** 一隻手整段的時間表：keys = [[秒, 姿勢或 null]]。姿勢 { at, f, n, curl, arc }，null 是自然垂手 */
export function track(pup, name, t, keys) {
  let i = 0; while (i < keys.length - 1 && t >= keys[i + 1][0]) i++;
  const [ta, a] = keys[i], [tb, b] = keys[Math.min(i + 1, keys.length - 1)];
  const k = tb > ta ? sp(ta, tb, t) : 1;
  if (!a && !b) return;
  if (!a || !b) { const p = a ?? b; lay(pup, name, p.at, p.f, p.n, p.curl, a ? 1 - k : k); return; }
  const at = a.at.clone().lerp(b.at, k), mixv = (x, y) => x.map((v, j) => v + (y[j] - v) * k);
  if (b.arc) at.y += b.arc * Math.sin(Math.PI * k);
  lay(pup, name, at, mixv(a.f, b.f), mixv(a.n, b.n), a.curl + (b.curl - a.curl) * k);
}

const made = new WeakMap();
/** 天上的星星、會幕門口的暖光、最後的黑幕。只建一次 */
export function evening(W) {
  if (made.has(W)) return made.get(W);
  const scene = W.world.set.parent;
  const n = 480, pos = [], size = [], late = [], low = [];
  for (let i = 0; i < n; i++) {
    // 多半放在西邊（鏡頭看過去的方向）、偏低，畫面裡才看得到
    const a = Math.PI + (rnd(i, 71) - .5) * 3.6, h = .07 + rnd(i, 72) ** 1.1 * .62, r = 390;
    pos.push(Math.cos(a) * Math.cos(h) * r, Math.sin(h) * r, Math.sin(a) * Math.cos(h) * r);
    size.push(1.6 + 3.4 * rnd(i, 73) ** 3); late.push(rnd(i, 74));
    low.push(Math.min(1, (h - .07) / .14));
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('s', new T.Float32BufferAttribute(size, 1)); g.setAttribute('late', new T.Float32BufferAttribute(late, 1)); g.setAttribute('low', new T.Float32BufferAttribute(low, 1));
  const starMat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { a: { value: 0 }, time: { value: 0 }, px: { value: 1 } },
    vertexShader: 'attribute float s,late,low;uniform float time,px,a;varying float v;void main(){v=(.75+.25*sin(time*2.+position.x*.07+position.z*.1))*(.25+.75*low)*smoothstep(0.,.3,a*1.3-late);gl_PointSize=s*px;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying float v;void main(){float k=smoothstep(.5,.1,length(gl_PointCoord-.5));gl_FragColor=vec4(vec3(2.4,2.2,1.9),k*v);}',
  });
  const stars = new T.Points(g, starMat); stars.frustumCulled = false; stars.renderOrder = 6.5; scene.add(stars);
  // 天色暗下來：畫在景物上面、火苗下面（火和星星不會跟著暗）
  const dim = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: { alpha: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform float alpha;void main(){gl_FragColor=vec4(.006,.008,.03,alpha);}' }));
  dim.frustumCulled = false; dim.renderOrder = 5.5; scene.add(dim);
  // 遠山是半透明、不寫深度的：疊一層看不見的同形狀，星星才會被山擋住
  const ridges = scene.children.filter((o) => o.isMesh && o.material.isMeshBasicMaterial && o.geometry.attributes.position.count === 482).map((h) => { const m = new T.Mesh(h.geometry, new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide, transparent: true })); m.renderOrder = 6.4; m.frustumCulled = false; scene.add(m); return m; });
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 2, 64, 64, 63);
  gr.addColorStop(0, 'rgba(255,214,140,1)'); gr.addColorStop(.35, 'rgba(255,170,80,.35)'); gr.addColorStop(1, 'rgba(255,150,60,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  const tex = new T.CanvasTexture(c);
  const glow = [[-14.2, 2.0, 0, 7, 5], [-18.5, 3.6, 0, 15, 11]].map(([px, py, pz, w, h]) => { const s = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, opacity: 0 })); s.position.set(px, py, pz); s.scale.set(w, h, 1); s.renderOrder = 6.5; scene.add(s); return s; });
  const fade = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: { alpha: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform float alpha;void main(){gl_FragColor=vec4(0.,0.,0.,alpha);}' }));
  fade.frustumCulled = false; fade.renderOrder = 10000; scene.add(fade);
  // 借用營火那一盞燈（中途才加燈，畫面會頓一下）
  const lamp = scene.children.find((o) => o.isPointLight && o.color.getHexString() === 'ff9a4a');
  const halo = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, fog: false, opacity: 0 }));
  halo.position.set(18.4, .45, 3.5); halo.scale.set(6.5, 3.6, 1); halo.renderOrder = 6.5; scene.add(halo);
  W.onReset(() => { halo.visible = false; for (const m of ridges) m.visible = false; stars.visible = fade.visible = dim.visible = false; for (const s of glow) s.visible = false; });
  const api = {
    set(c, { star = 0, shine = 0, black = 0, night = 0 }) {
      dim.visible = night > 0; dim.material.uniforms.alpha.value = .72 * night;
      stars.visible = star > 0; for (const m of ridges) m.visible = star > 0; starMat.uniforms.a.value = star; starMat.uniforms.time.value = c; starMat.uniforms.px.value = Math.min(2, window.devicePixelRatio || 1);
      halo.visible = night > 0; halo.material.opacity = .12 * night;
      for (const s of glow) { s.visible = shine > 0; s.material.opacity = shine; }
      fade.visible = black > 0; fade.material.uniforms.alpha.value = black;
    },
    light(c, at, power) { if (!lamp) return; lamp.position.copy(at); lamp.intensity = power * (1 + .05 * Math.sin(c * 7.3) + .03 * Math.sin(c * 12.1)); },
  };
  made.set(W, api);
  return api;
}
