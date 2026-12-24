import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeGlory } from '../../film/glory.js';
import { U, ground, NOISE_GLSL } from '../../film/craft.js';
import { materials } from '../grain/kits.js';
import { rnd, sp, mix, V, route } from '../../film/kit.js';

// 從洗濯盆後面（離鏡頭遠的那一側）繞過去再上壇。
export const FIRE_ROUTE = route([-14.8,0],[-11,0],[-9.3,-1.5],[-6.1,-1.5],[-4.6,0],[0,0]);

export const eighth = {
  files: ['grain', 'ordination', 'mother', 'father'],
  build(W, g, { T, Puppet, MATS, craft, wood, dark, leather, D2, addProps }) {
    addProps(g.grain, materials(T, craft, wood));
    makeGlory(W);
    const scene = W.world.set.parent;
    // 連手機也保留八位前排人物；沿用承接聖職已做好的木偶。
    W.eighthFront = [W.youngDad, ...W.folk].slice(0, 8);
    while (W.eighthFront.length < 8) {
      const i = W.eighthFront.length;
      const tunic = craft('cloth', { a: '#8c8067', b: '#b0a58b', seed: 520 + i, ...D2 });
      const coat = craft('cloth', { a: '#635a49', b: '#84775b', seed: 530 + i, ...D2 });
      const p = i % 2
        ? new Puppet(g.father, { ...MATS.father, tunic, coat })
        : new Puppet(g.mother, { wood:wood({seed:540+i}), wood_dark:dark(550+i), leather, tunic, scarf:coat, belt:craft('cloth',{a:'#514232',b:'#725a43',seed:560+i,...D2}) });
      W.people.push(p); W.eighthFront.push(p);
    }
    const count = Math.min(innerWidth, innerHeight) < 600 ? 15 : 30;
    // 上壇的斜坡：夯土，和院子地面同一種材質；邊緣不整齊，兩側往外斜。
    const N = 14, rv = [], ri = [];
    for (let j = 0; j <= N; j++) {
      const v = j / N, z = 1.22 + 1.98 * v, y = 1.35 * (1 - v) + (j && j < N ? .035 * (rnd(j, 41) - .5) : 0);
      const half = .48 + .17 * v, foot = half + .12 + .42 * (1 - v);
      for (const s of [-1, 1]) {
        const e = s * (half + .09 * (rnd(j, 42 + s) - .5)), f = s * (foot + .2 * (rnd(j, 45 + s) - .5));
        rv.push(f, 0, z + .08 * (rnd(j, 50 + s) - .5), (e + f) / 2 + s * .06 * rnd(j, 53 + s), y * .52, z, e, y - .03, z, e * .72, y + .004, z);
      }
    }
    for (let j = 0; j < N; j++) {
      const a = j * 8, b = a + 8;
      for (const [p, q] of [[0, 1], [1, 2], [2, 3], [3, 7], [7, 6], [6, 5], [5, 4]]) ri.push(a + p, b + p, a + q, a + q, b + p, b + q);
    }
    const rampGeo = new T.BufferGeometry();
    rampGeo.setAttribute('position', new T.Float32BufferAttribute(rv, 3)); rampGeo.setIndex(ri);
    const flat = rampGeo.toNonIndexed(); flat.computeVertexNormals();
    const earth = ground(), compile = earth.onBeforeCompile;
    earth.onBeforeCompile = (s) => { compile(s); s.fragmentShader = s.fragmentShader.replace('float r=length(g);', 'float r=length(g); col/=1.-.42*smoothstep(1.7,.95,max(abs(g.x),abs(g.y))*.98); col*=.82;'); };
    earth.customProgramCacheKey = () => 'eighthRamp'; earth.side = T.DoubleSide;
    const ramp = new T.Mesh(flat, earth);
    ramp.castShadow = ramp.receiveShadow = true; ramp.visible = false; scene.add(ramp);
    W.eighthRamp = () => { ramp.visible = true; };
    // 簡單人群沒有臉：離鏡頭 9 公尺以內一律不畫。
    const eye = { value: new T.Vector3(1e3, 1e3, 1e3) };
    const hideNear = (src) => 'uniform vec3 eye;\n' + src.replace('#include <project_vertex>', 'if(distance(instanceMatrix[3].xyz+vec3(0.,1.,0.),eye)<9.) transformed=vec3(0.);\n#include <project_vertex>');
    // 將模型的三種材質烘成頂點色，兩個姿勢各只需要一次實例繪製。
    function mesh(name) {
      const root = g.ordination.scene.getObjectByName(name), pieces = [];
      root.updateWorldMatrix(true, true);
      const inverse = root.matrixWorld.clone().invert();
      root.traverse(o => {
        if (!o.isMesh) return;
        const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
        geo.applyMatrix4(inverse.clone().multiply(o.matrixWorld));
        const cloth = o.name.startsWith(name + '_c');
        const color = new T.Color(o.name.startsWith(name + '_h') ? '#c99a68' : o.name.startsWith(name + '_t') ? '#dac9a7' : '#bdab91');
        const colors = new Float32Array(geo.attributes.position.count * 3);
        for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i);
        for (const key of Object.keys(geo.attributes)) if (!['position', 'normal'].includes(key)) geo.deleteAttribute(key);
        geo.setAttribute('color', new T.BufferAttribute(colors, 3));
        geo.setAttribute('clothPart', new T.BufferAttribute(new Float32Array(geo.attributes.position.count).fill(cloth ? 1 : 0), 1));
        pieces.push(geo);
      });
      const geo = mergeGeometries(pieces); pieces.forEach(p => p.dispose());
      const fade = new T.InstancedBufferAttribute(new Float32Array(count), 1);
      geo.setAttribute('poseFade', fade);
      const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .94 });
      mat.onBeforeCompile = shader => {
        shader.uniforms.eye = eye;
        shader.vertexShader = 'attribute float poseFade,clothPart; varying float vPoseFade;\n' + hideNear(shader.vertexShader)
          .replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nvColor.xyz /= max(instanceColor.xyz,vec3(.001));vColor.xyz *= mix(vec3(1.),instanceColor.xyz,clothPart);\n#endif')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPoseFade=poseFade;');
        const threshold = name === 'crowdbow' ? 'r<1.-vPoseFade' : 'r>=vPoseFade';
        shader.fragmentShader = 'varying float vPoseFade;\n' + shader.fragmentShader.replace('#include <alphatest_fragment>', `float r=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453);if(${threshold}) discard;\n#include <alphatest_fragment>`);
      };
      mat.customProgramCacheKey = () => name;
      const m = new T.InstancedMesh(geo, mat, count); m.frustumCulled = false; m.visible = false; scene.add(m);
      m.castShadow = true;
      m.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
      m.customDepthMaterial.onBeforeCompile = shader => { shader.uniforms.eye = eye; shader.vertexShader = hideNear(shader.vertexShader); };
      m.customDepthMaterial.customProgramCacheKey = () => 'eighthDepth';
      m.onBeforeRender = (r, sc, cam) => { eye.value.copy(cam.position); };
      return m;
    }
    const stand = mesh('crowd'), bow = mesh('crowdbow'), dummy = new T.Object3D();
    const colors = ['#e4d4bc', '#aebca8', '#c0927a'].map(c => new T.Color(c));
    for (let i = 0; i < count; i++) for (const m of [stand, bow]) m.setColorAt(i, colors[i % 3]);
    W.eighthCrowd = (positions, t, target, prostrate) => {
      stand.visible = bow.visible = false;
      for (let i = 0; i < count; i++) {
        const [x, z, turn, row] = positions[i], scale = .94 + .11 * rnd(i, 31);
        const k = sp(0, 1.5, prostrate - row * .55 - rnd(i, 3) * .5);
        const fade = sp(.42, .58, k), angle = Math.atan2(target.x - x, target.z - z) + turn - Math.PI / 2;
        if (fade < 1) stand.visible = true;
        if (fade > 0) bow.visible = true;
        const down = sp(0, .52, k);
        dummy.position.set(x, 0, z); dummy.rotation.set(0, angle, 0, 'YXZ');
        dummy.rotation.z = -.38 * down + .012 * Math.sin(t * .9 + i * 2.1) * (1 - down);
        dummy.scale.set(scale, scale * mix(1, .5, down), scale);
        dummy.updateMatrix(); stand.setMatrixAt(i, dummy.matrix);
        stand.geometry.attributes.poseFade.setX(i, 1 - fade);
        const settle = sp(.45, 1, k);
        dummy.rotation.z = 0; dummy.position.y = .004;
        dummy.scale.set(scale, scale * (1 + .3 * (1 - settle)), scale); dummy.updateMatrix();
        bow.setMatrixAt(i, dummy.matrix); bow.geometry.attributes.poseFade.setX(i, fade);
      }
      for (const m of [stand, bow]) { m.instanceMatrix.needsUpdate = true; m.geometry.attributes.poseFade.needsUpdate = true; }
    };
    // 大火。顏色和壇上平常的火一樣：中心黃白，外緣橘；火苗頂端金黃。
    const HEAT = 'vec3 heat(float h){vec3 c=mix(vec3(.9,.17,.004),vec3(1.7,.6,.025),smoothstep(0.,.45,h));return mix(c,vec3(3.6,2.3,.65),smoothstep(.55,1.,h));}';
    // 壇上的烈焰：同一種火合成一次畫。
    const NF = 15, flameGeo = new T.PlaneGeometry(1, 1, 1, 8); flameGeo.translate(0, .5, 0);
    const fireData = new T.InstancedBufferAttribute(new Float32Array(NF * 2), 2); flameGeo.setAttribute('fire', fireData);
    const blaze = new T.InstancedMesh(flameGeo, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { time: U.time },
      vertexShader: 'attribute vec2 fire;varying vec2 u;varying vec2 f;void main(){u=uv;f=fire;vec4 c=viewMatrix*vec4(instanceMatrix[3].xyz,1.);vec3 up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;c.xyz+=up*position.y*length(instanceMatrix[1].xyz)+vec3(position.x*length(instanceMatrix[0].xyz),0.,0.);gl_Position=projectionMatrix*c;}',
      // 雜訊會把火舌推出片子外面，四邊一定要淡到零，不然看得到方塊的直邊和橫邊
      fragmentShader: `${NOISE_GLSL}${HEAT}uniform float time;varying vec2 u;varying vec2 f;void main(){vec2 p=u;float t=time*2.2;p.x+=(vn(vec3(p.y*2.6-t*1.6,f.x,1.))-.5)*.5*p.y;float w=(1.-p.y*.8)*.4*smoothstep(-.04,.2,p.y);float d=abs(p.x-.5)/max(w,.001);float n=fbm(vec3(p.x*4.5,p.y*3.4-t*2.3,f.x));float k=smoothstep(1.2,.3,d+(n-.45)*1.4)*(1.-smoothstep(.5,.98,p.y+(n-.5)*.5));k*=smoothstep(0.,.18,u.x)*smoothstep(1.,.82,u.x)*(1.-smoothstep(.72,1.,u.y));float hot=clamp((1.-d*.8)*(1.-p.y*.95)+(n-.5)*.6,0.,1.);vec3 c=heat(hot);c=mix(c,max(c,vec3(1.5,.62,.02)),smoothstep(.35,.85,u.y));gl_FragColor=vec4(c,clamp(k*f.y*1.1,0.,.93));}` }), NF);
    blaze.frustumCulled = false; blaze.renderOrder = 6; blaze.visible = false; scene.add(blaze);
    const light = new T.PointLight('#ffa050', 0, 26, 1.4), spot = new T.PointLight('#ffb36c', 0, 9, 1.5);
    scene.add(light, spot);
    // 地上的火：一整條往前衝的火，頭高尾低。三片交錯的帶子，從哪個方向看都有厚度。
    const SEG = 56, SHEETS = 3, tongueGeo = new T.BufferGeometry();
    const verts = new T.BufferAttribute(new Float32Array(SHEETS * (SEG + 1) * 2 * 3), 3), info = new T.BufferAttribute(new Float32Array(SHEETS * (SEG + 1) * 2 * 4), 4);
    const index = [];
    for (let k = 0; k < SHEETS; k++) for (let i = 0; i < SEG; i++) { const a = k * (SEG + 1) * 2 + i * 2; index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    tongueGeo.setAttribute('position', verts); tongueGeo.setAttribute('info', info); tongueGeo.setIndex(index);
    const tongue = new T.Mesh(tongueGeo, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { time: U.time },
      vertexShader: 'attribute vec4 info;varying vec4 q;void main(){q=info;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      // q：x 尾 0 到頭 1、y 底 0 到頂 1、z 沿路公尺、w 第幾片
      fragmentShader: `${NOISE_GLSL}${HEAT}uniform float time;varying vec4 q;void main(){float s=q.x,v=q.y;float n=fbm(vec3(q.z*1.5-time*11.+v*1.6,v*2.2-time*3.,q.w*7.));float m=vn(vec3(q.z*.9-time*8.,q.w*3.,2.));float edge=.55+.45*m+(n-.5)*1.1;float k=smoothstep(edge+.22,edge-.18,v)*smoothstep(0.,.5,s)*(1.-smoothstep(.93,1.,s+(n-.5)*.14+v*.05));k*=smoothstep(0.,.07,v);float hot=clamp((1.-v*1.55)*(.35+.75*s)+(n-.5)*.9,0.,1.);vec3 c=heat(hot);gl_FragColor=vec4(c,clamp(k*(q.w<.5?.96:.7),0.,.96));}` }));
    tongue.frustumCulled = false; tongue.renderOrder = 7; tongue.visible = false; scene.add(tongue);
    const L = FIRE_ROUTE.L, RIM = L - 1.15, LEN = 7;
    /** s：從火衝出來算起的秒數。.9 秒時火頭碰到壇，之後 .4 秒尾巴收進壇裡 */
    W.eighthFire = (s) => {
      if (s <= 0 || s >= 1.3) return;
      const run = Math.min(1, s / .9), after = Math.max(0, s - .9);
      const head = RIM * run + Math.min(.9, after * 9);
      const whole = RIM * run - LEN, tail = Math.max(0, whole + (LEN + .9) * sp(0, .4, after));
      if (head - tail < .12) return;
      const rise = sp(0, 1.6, head - tail);
      for (let k = 0; k < SHEETS; k++) for (let i = 0; i <= SEG; i++) {
        const along = tail + (head - tail) * i / SEG, u = Math.max(0, Math.min(1, (along - (head - LEN)) / LEN));
        const height = (.16 + 1.4 * Math.pow(u, 1.15)) * (1 - .5 * sp(.9, 1, u)) * rise;
        for (let v = 0; v < 2; v++) {
          // 上緣往後倒，看得出是往前衝
          const [x, z, yaw] = FIRE_ROUTE.at(Math.max(0, along - v * .55 * height));
          const side = (k ? (k === 1 ? 1 : -1) : 0) * (.14 + .34 * v) * (.3 + .7 * u);
          const j = (k * (SEG + 1) + i) * 2 + v;
          const base = .05 + 1.28 * sp(-2.7, -1.35, x);
          verts.setXYZ(j, x - side * Math.cos(yaw), base + v * height * (k ? .8 : 1), z + side * Math.sin(yaw));
          info.setXYZW(j, u, v, along, k);
        }
      }
      verts.needsUpdate = info.needsUpdate = true; tongue.visible = true;
      const [hx, hz] = FIRE_ROUTE.at(Math.min(L, head));
      light.position.set(hx, 1.8, hz); light.intensity = 16 * (1 - sp(.9, 1.3, s));
    };
    /** 壇上的烈焰：peak 0～1，1 時火舌超過 3 公尺；keep 是平常那一點火 */
    const spotOf = new T.Object3D();
    W.eighthBlaze = (peak, t, keep = 0) => {
      let any = false;
      for (let i = 0; i < NF; i++) {
        const r = i ? .2 + .5 * rnd(i, 61) : 0, q = i * 2.4;
        const h = keep * (.45 + .4 * rnd(i, 62)) + peak * (1.7 + 1.7 * (1 - r) + .35 * Math.sin(t * 13 + i * 2));
        const w = .35 + h * .34;
        spotOf.position.set(Math.cos(q) * r * (1 + .3 * peak), 1.28, Math.sin(q) * r * (1 + .3 * peak));
        spotOf.scale.set(h < .06 ? 0 : w, h < .06 ? 0 : h * 1.06, 1); spotOf.updateMatrix(); blaze.setMatrixAt(i, spotOf.matrix);
        fireData.setXY(i, i * 3.17, Math.min(1, keep + peak * 1.3)); any ||= h >= .06;
      }
      blaze.instanceMatrix.needsUpdate = fireData.needsUpdate = true; blaze.visible = any;
      if (peak > .02) { light.position.set(0, 2.9, 0); light.intensity = 30 * peak; }
    };
    /** 照在臉上的一點光 */
    W.eighthFace = (x, y, z, power) => { spot.position.set(x, y, z); spot.intensity = power; };
    // 榮光：太陽換成從會幕那邊斜斜照出來（影子往外拉長），天色暗一點，地上漫開一片暖光。
    const sun = W.world.sun, sc = sun.shadow.camera, shade = W.world.shade;
    let skyU, hemi, glow = 0, saved;
    scene.traverse((o) => { if (o.material?.uniforms?.top && o.material.uniforms.hot) skyU ??= o.material.uniforms; if (o.isHemisphereLight && !hemi && o.intensity > 0) hemi = o; });
    hemi ??= scene.children.find((o) => o.isHemisphereLight);
    W.world.shade = (x, z) => {
      shade(x, z);
      if (glow <= 0) return;
      const d = new T.Vector3().copy(sun.position).sub(sun.target.position).normalize();
      d.lerp(new T.Vector3(-.91, .34, .12), sp(0, .8, glow)).normalize();
      sun.position.copy(d).multiplyScalar(40).add(sun.target.position);
    };
    const washU = { k: { value: 0 }, reach: { value: 0 }, time: U.time };
    const wash = new T.Mesh(new T.PlaneGeometry(30, 22), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: washU,
      vertexShader: 'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
      fragmentShader: 'uniform float k,reach,time;varying vec3 p;void main(){float d=length(vec2(p.x+14.8,p.z*1.25));float g=(1.-smoothstep(reach*.55,reach,d))*exp(-d/17.);float ray=.82+.18*sin(atan(p.z,p.x+16.)*23.+time*.4);gl_FragColor=vec4(vec3(1.,.66,.26)*g*ray*k,1.);}' }));
    wash.rotation.x = -Math.PI / 2; wash.position.set(.4, .022, 0); wash.renderOrder = 2; wash.visible = false; scene.add(wash);
    // 雲裡漫出來的柔光：沒有邊、沒有圈。
    const haloU = { k: { value: 0 } };
    const halo = new T.Mesh(new T.PlaneGeometry(26, 18), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: haloU,
      vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform float k;varying vec2 u;void main(){vec2 q=(u-.5)*2.;float g=max(0.,exp(-dot(q,q)*3.2)-.041);gl_FragColor=vec4(vec3(1.,.72,.34)*g*k,1.);}' }));
    halo.rotation.y = Math.PI / 2; halo.position.set(-14.2, 5.2, 0); halo.renderOrder = 4; halo.visible = false; scene.add(halo);
    W.eighthGlory = (g) => {
      if (g <= 0) return;
      glow = g;
      saved = { sun: sun.intensity, color: sun.color.clone(), hemi: hemi.intensity, env: scene.environmentIntensity, fog: scene.fog.color.clone(), sky: ['top', 'mid', 'low'].map((n) => skyU[n].value.clone()) };
      sun.intensity *= mix(1, .78, g); sun.color.lerp(new T.Color('#ffc163'), .85 * g);
      hemi.intensity *= 1 - .5 * g; scene.environmentIntensity *= 1 - .45 * g;
      ['top', 'mid', 'low'].forEach((n) => skyU[n].value.multiplyScalar(1 - .55 * g)); scene.fog.color.multiplyScalar(1 - .4 * g);
      Object.assign(sc, { left: -17, right: 17, top: 17, bottom: -17 }); sc.updateProjectionMatrix();
      washU.k.value = .34 * g; washU.reach.value = 4 + 30 * g; wash.visible = true;
      haloU.k.value = .5 * g; halo.visible = true;
    };
    const door = W.world.set.getObjectByName('door'), linen = W.world.set.getObjectByName('linen'), gate = W.world.set.getObjectByName('gate');
    const d0 = door.geometry.attributes.position.array.slice(), l0 = linen.geometry.attributes.position.array.slice(), g0 = gate.geometry.attributes.position.array.slice();
    door.geometry.computeBoundingBox();
    const box = door.geometry.boundingBox;
    // 門簾只從中間往兩邊掀開一個口；後面是暗的，看不到裡面。
    const inside = new T.Mesh(new T.PlaneGeometry(4.1, 4.2), new T.MeshBasicMaterial({ color: '#0a0604', fog: false }));
    inside.rotation.y = Math.PI / 2; inside.position.set(-14.95, 2.15, 0); inside.visible = false; scene.add(inside);
    // 掀開時把跨過中線的三角形拿掉，不然布會被拉成一張蓋住開口。門簾和院門都一樣。
    const splitter = (geo, rest) => {
      const whole = geo.index, corner = (i) => whole ? whole.getX(i) : i, kept = [];
      for (let i = 0; i < (whole ? whole.count : rest.length / 3); i += 3) {
        const v = [corner(i), corner(i + 1), corner(i + 2)], z = v.map((j) => rest[j * 3 + 2]);
        if (!(Math.min(...z) < 0 && Math.max(...z) >= 0)) kept.push(...v);
      }
      const parted = new T.BufferAttribute(new Uint32Array(kept), 1);
      return (open) => geo.setIndex(open ? parted : whole);
    };
    const splitDoor = splitter(door.geometry, d0), splitGate = splitter(gate.geometry, g0);
    W.eighthCurtain = (open, wind, t) => {
      splitDoor(open > .02);
      const p = door.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = d0[i * 3], y = d0[i * 3 + 1], z = d0[i * 3 + 2];
        const down = 1 - (y - box.min.y) / (box.max.y - box.min.y), az = Math.abs(z), edge = 1.02;
        const part = az < edge ? open * sp(.1, .75, down) * (edge - az) * .9 : 0;
        p.setXYZ(i, x + .06 * wind * down * Math.sin(z * 3 + t * 2) + .12 * (part > .02 ? down : 0), y, z + (z < 0 ? -part : part));
      }
      p.needsUpdate = true; inside.visible = open > .01;
      const a = linen.geometry.attributes.position;
      for (let i = 0; i < a.count; i++) {
        const x = l0[i * 3], y = l0[i * 3 + 1], z = l0[i * 3 + 2];
        a.setXYZ(i, x + .035 * wind * Math.sin(z + t * 2) * Math.sin(y), y, z + .035 * wind * Math.sin(x + t * 2) * Math.sin(y));
      }
      a.needsUpdate = true;
    };
    W.eighthGate = (k) => {
      splitGate(k > .02);
      const p = gate.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const z = g0[i * 3 + 2];
        p.setZ(i, mix(z, Math.sign(z || 1) * (4.5 - (4.5 - Math.abs(z)) * .16), k)); p.setX(i, g0[i * 3] + .09 * k * Math.sin(z * 21));
      }
      p.needsUpdate = true;
    };
    const logs = W.world.set.getObjectByName('logs'), log0 = logs.scale.clone(), logY = logs.position.y;
    const original = logs.material, char = new T.MeshStandardMaterial({ color: '#211914', roughness: 1 });
    const soot = new Map(), brown = new T.Color('#796044'), black = new T.Color('#201711');
    W.eighthBurn = (k) => {
      logs.scale.copy(log0); logs.scale.y *= 1 - .85 * k; logs.position.y = logY + 1.35 * .85 * k;
      if (k > 0) { char.color.copy(brown).lerp(black,k); logs.material = char; }
    };
    W.eighthChar = (o,k) => {
      if (k<=0) return;
      o.traverse(m => {
        if (!m.isMesh) return;
        if (!soot.has(m)) soot.set(m,{original:m.material,material:new T.MeshStandardMaterial({roughness:1})});
        const s=soot.get(m); s.material.color.set('#b99468').lerp(black,k); m.material=s.material;
      });
    };
    const veil = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { k: { value: 0 } }, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform float k;void main(){gl_FragColor=vec4(.002,.003,.006,k);}' }));
    veil.frustumCulled = false; veil.renderOrder = 101; veil.visible = false; scene.add(veil);
    // 兩段之間由亮淡回：顏色不要亮過頭，全白的時間才短。
    const fk = { value: 0 }, flash = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { k: fk }, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform float k;void main(){gl_FragColor=vec4(1.7,1.45,1.05,k);}' }));
    flash.frustumCulled = false; flash.renderOrder = 102; flash.visible = false; scene.add(flash);
    W.eighthFlash = (k) => { flash.visible = k > .002; fk.value = k; };
    W.eighthFade = k => { veil.visible = k > 0; veil.material.uniforms.k.value = k; };
    // 第八天的 d 段：經文的壓暗只留在字後面，其餘畫面保持亮
    const css = document.head.appendChild(document.createElement('style'));
    css.textContent = '.lb.eighth-soft .lb-verse::before{background:radial-gradient(ellipse 72% 46% at 14% 30%,#1a0f08b0,#1a0f0870 45%,#1a0f0800 100%)}.lb.eighth-tags #lb-tags span.small{background:#1a110ae6;border-radius:5px;padding:7px 14px;color:#f0c069;text-shadow:none}';
    W.eighthTags = (on) => document.querySelector('.lb')?.classList.toggle('eighth-tags', on);
    W.eighthSoft = (on) => document.querySelector('.lb')?.classList.toggle('eighth-soft', on);
    // d 段東西多，影子圖用小一半的。燈的數目不要動：一改就要整批重編材質，換段會卡好幾秒。
    // onReset 每一格都會叫，影子圖只在離開 d 段時才換回來，不要每格重建。
    let lean = false;
    const shadowSize = (n) => { const s = W.world.sun.shadow; if (s.mapSize.x === n) return; s.mapSize.set(n, n); s.map?.dispose(); s.map = null; };
    W.eighthLean = () => { lean = true; shadowSize(1024); };
    W.onReset(() => {
      if (lean) { lean = false; queueMicrotask(() => { if (!lean) shadowSize(2048); }); }
      W.eighthSoft(false); W.eighthTags(false);
      for (const b of [W.bull, ...W.herd, W.ram, ...W.flock]) b.root.scale.setScalar(1);
      stand.visible = bow.visible = ramp.visible = inside.visible = wash.visible = halo.visible = false; tongue.visible = blaze.visible = false;
      light.intensity = spot.intensity = 0; veil.visible = flash.visible = false; glow = 0;
      if (saved) {
        sun.intensity = saved.sun; sun.color.copy(saved.color); hemi.intensity = saved.hemi; scene.environmentIntensity = saved.env; scene.fog.color.copy(saved.fog);
        ['top', 'mid', 'low'].forEach((n, i) => skyU[n].value.copy(saved.sky[i])); saved = null;
        Object.assign(sc, { left: -10, right: 10, top: 10, bottom: -10 }); sc.updateProjectionMatrix();
      }
      splitDoor(false); splitGate(false); door.geometry.attributes.position.array.set(d0); door.geometry.attributes.position.needsUpdate = true;
      linen.geometry.attributes.position.array.set(l0); linen.geometry.attributes.position.needsUpdate = true;
      gate.geometry.attributes.position.array.set(g0); gate.geometry.attributes.position.needsUpdate=true;
      logs.scale.copy(log0); logs.position.y = logY; logs.material = original;
      for (const [m,s] of soot) m.material=s.original;
    });
  },
};
