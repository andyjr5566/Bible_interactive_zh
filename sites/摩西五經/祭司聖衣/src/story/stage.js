import * as T from 'three';
import { createRenderer, studio, createLooks, clamp, ease } from '../three/kit.js';
import { positionCamera } from '../three/orbit.js';
import { shotPose, darkJoin, joinFrame } from './camera.js';
import { createCast } from './cast.js';
import { createVideo } from './video.js';
import { loadSet } from './sets.js';
import { PROPS as BASE, LAMPS } from './props.js';
import props23 from './acts/props23.js';
import props45 from './acts/props45.js';
import props67 from './acts/props67.js';
import { createFx } from './fx.js';
import { ITEMS } from './time.js';
import { MOODS } from './moods.js';

const RAD = Math.PI / 180;
const PROPS = { ...BASE, ...props23, ...props45, ...props67 };
// 影片在這一段的第幾秒到第幾秒播；前後可以接立體畫面
const clipSpan = (stage) => { const from = stage.clipFrom ?? 0; return [from, from + stage.clipLen.reduce((a, x) => a + x, 0)]; };
const inClip = (stage, t) => !!stage.clip && (!stage.play || t >= clipSpan(stage)[0] && t < clipSpan(stage)[1]);
const clipJoin = (stage, t) => stage.clip && stage.play ? Math.max(0, ...clipSpan(stage).map(x => x > .1 ? 1 - Math.abs(t - x) / .4 : 0)) : 0;   // 換過去、換回來都先暗一下
const DEFAULT_MOOD = { bg: '#201810', fog: [30, 90], key: { color: '#ffe2bc', i: 2.4, pos: [-3.6, 5, 3.2] }, fill: { color: '#b9c8e0', i: .7 }, env: .75, exposure: 1.08 };

function actions(stage, item, t, h, clock) {
  const frame = { people: new Map(), props: new Map(), labels: [], spots: [], hidden: new Set(stage.hide ?? []), effects: [], crowds: new Map(), dim: 0, sun: undefined };
  const lin = (a, b) => a === b ? +(t >= a) : clamp((t - a) / (b - a));
  const s = {
    t, D: item.D, h, clock, lin, span: (a, b) => ease(lin(a, b)),
    say: (i, d = 0) => item.lines[i][0] + d,   // 第幾句旁白開始的秒數
    put: (name, options = {}) => frame.people.set(name, options),
    prop: (name, options = {}) => frame.props.set(name, options),
    label: (text, at) => frame.labels.push({ text, at }),
    spot: (id, at) => frame.spots.push({ id, at }),   // 可以點的東西：畫面上一個會亮的圈
    sun: k => { frame.sun = k; },
    lamps: count => LAMPS.forEach((at, i) => { const p = clamp(count - i); if (p) frame.effects.push(['flame', ['lamp' + i, at, .038 * p]]); }),
    crowd: (area, p) => frame.crowds.set(area, p),
    hide: (...names) => names.flat().forEach(name => frame.hidden.add(name)),
    dim: value => { frame.dim = clamp(value); },
  };
  for (const effect of ['flame', 'smoke', 'drops', 'stream']) s[effect] = (...args) => frame.effects.push([effect, args]);
  stage.play?.(s);
  return frame;
}

function mixedMood(mood, time) {
  const get = name => ({ ...DEFAULT_MOOD, ...MOODS[name] });
  if (!Array.isArray(mood)) return get(mood);
  let i = 0;
  while (i + 1 < mood.length && time >= mood[i + 1][0]) i++;
  const a = get(mood[i][1]), next = mood[i + 1];
  if (!next) return a;
  const b = get(next[1]), p = ease((time - mood[i][0]) / (next[0] - mood[i][0]));
  const number = (x, y) => T.MathUtils.lerp(x, y, p);
  const color = (x, y) => new T.Color(x).lerp(new T.Color(y), p);
  return {
    bg: color(a.bg, b.bg), fog: a.fog.map((v, j) => number(v, b.fog[j])),
    key: { color: color(a.key.color, b.key.color), i: number(a.key.i, b.key.i), pos: a.key.pos.map((v, j) => number(v, b.key.pos[j])) },
    fill: { color: color(a.fill.color, b.fill.color), i: number(a.fill.i, b.fill.i) },
    env: number(a.env, b.env), exposure: number(a.exposure, b.exposure),
  };
}

export function createStoryStage({ canvas, video, labels, base = './', staging, onLoad = () => {}, onReady = () => {}, onError = () => {} }) {
  let renderer, environment;
  try {
    renderer = createRenderer(canvas);
    environment = studio(renderer);
  } catch {
    renderer?.dispose();
    onError();
    return { show() {}, prepare() {}, playing() {}, frame() {}, resize() {}, setActive() {}, dispose() {} };
  }

  const scene = new T.Scene(), camera = new T.PerspectiveCamera(26, 1, .05, 140);
  scene.environment = environment;
  scene.background = new T.Color(DEFAULT_MOOD.bg);
  scene.fog = new T.Fog(DEFAULT_MOOD.bg, ...DEFAULT_MOOD.fog);
  const key = new T.DirectionalLight(), fill = new T.HemisphereLight();
  key.castShadow = true;
  key.shadow.normalBias = .012;
  key.shadow.bias = -.00015;
  scene.add(key, key.target, fill);
  const fx = createFx(scene);
  let started = false;
  // 在背景編好著色程式，再一個一個取用；每個第一次取用要幾十毫秒，全擠在同一格畫面就會停頓
  async function compile(object) {
    const materials = await renderer.compileAsync(object, camera, scene).then(() => {
      const found = new Set();
      object.traverse(o => { for (const m of [].concat(o.material ?? [])) found.add(m); });
      return found;
    }).catch(() => []);
    const used = new Set();
    for (const material of materials) {
      const program = renderer.properties.get(material).currentProgram;
      if (!program || used.has(program) || touched.has(program)) continue;
      used.add(program); touched.add(program);
      if (disposed) return;
      program.getUniforms();
      if (started) await new Promise(resolve => setTimeout(resolve, 70));
    }
    if (!disposed && object !== warm) { chill(object); setTimeout(wake); }
  }
  // 編好還不夠：顯示卡第一次真的畫一種東西時，還要準備幾十毫秒，整個院子加起來會停住兩秒。
  // 所以把還沒畫過的排進 cold，平常畫圖時順便在畫布角落先各畫一次。同一種只排一個。
  const cold = [], met = new Set(), COLD = 31;
  let beat = 0;
  function chill(object) {
    object.traverse(o => {
      if (!o.isMesh && !o.isPoints && !o.isLine) return;
      const kinds = [].concat(o.material).flatMap(m => [renderer.properties.get(m).currentProgram?.id, m.side, m.transparent, ...Object.values(m).filter(v => v?.isTexture).map(v => v.source.uuid)]);
      const shape = Object.entries(o.geometry.attributes).map(([name, a]) => name + (a.array ?? a.data.array).constructor.name + a.itemSize + a.normalized).sort();
      const kind = [...kinds, ...shape, !!o.isSkinnedMesh, !!o.isInstancedMesh, !!o.instanceColor, o.castShadow].join('|');
      if (met.has(kind)) return;
      met.add(kind); cold.push({ mesh: o, material: o.material });
    });
  }
  const chain = o => { const list = []; for (; o; o = o.parent) list.push(o); return list; };
  const onStage = ({ mesh, material }) => { const list = chain(mesh); return list.at(-1) === scene && mesh.material === material && list.every(o => o.visible); };
  function thaw(n, first = []) {
    const batch = first.slice(0, n);
    for (const entry of cold) { if (batch.length >= n) break; if (!batch.includes(entry) && chain(entry.mesh).at(-1) === scene) batch.push(entry); }
    if (!batch.length) return false;
    const undo = [], mask = camera.layers.mask, set = (o, name, value) => { const old = o[name]; if (old !== value) { undo.push(() => { o[name] = old; }); o[name] = value; } };
    for (const entry of batch) {
      const { mesh, material } = entry;
      cold.splice(cold.indexOf(entry), 1);
      for (const o of chain(mesh)) set(o, 'visible', true);
      set(mesh, 'material', material); set(mesh, 'frustumCulled', false);
      if (mesh.isInstancedMesh && !mesh.count) set(mesh, 'count', 1);
      if (!mesh.geometry.drawRange.count) set(mesh.geometry.drawRange, 'count', 3);
      mesh.layers.enable(COLD); undo.push(() => mesh.layers.disable(COLD));
    }
    scene.traverse(o => { if (o.isLight) o.layers.enable(COLD); });
    camera.layers.set(COLD); renderer.setViewport(0, 0, 1, 1);
    try { renderer.render(scene, camera); }
    finally { camera.layers.mask = mask; renderer.setViewport(0, 0, width, height); while (undo.length) undo.pop()(); }
    return true;
  }
  const touched = new WeakSet();
  const look = createLooks(base), cast = createCast({ base, look, parent: scene, compile });
  // 影子用的程式也先編好（單面、雙面、一次畫很多個的），不然第一次出現時會停頓
  const warm = new T.Group(), warmGeometry = new T.PlaneGeometry(.01, .01), warmTarget = new T.WebGLRenderTarget(4, 4);
  const warmSkin = new T.PlaneGeometry(.01, .01), warmBones = new T.Skeleton([new T.Bone()]);
  warmSkin.setAttribute('skinIndex', new T.BufferAttribute(new Uint8Array(16), 4)); warmSkin.setAttribute('skinWeight', new T.BufferAttribute(new Float32Array(16).fill(.25), 4));
  for (const side of [T.BackSide, T.DoubleSide, T.FrontSide]) for (const kind of [0, 1, 2, 3]) {
    const material = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side });
    const mesh = kind === 3 ? new T.SkinnedMesh(warmSkin, material) : kind ? new T.InstancedMesh(warmGeometry, material, 1) : new T.Mesh(warmGeometry, material);
    if (kind === 3) mesh.bind(warmBones, new T.Matrix4());
    if (kind === 2) mesh.setColorAt(0, new T.Color());
    warm.add(mesh);
  }
  function warmShadows() {
    const { fog } = scene, target = renderer.getRenderTarget();
    scene.fog = null; renderer.setRenderTarget(warmTarget);
    const done = compile(warm);
    renderer.setRenderTarget(target); scene.fog = fog;
    return done;
  }
  const sets = new Map(), props = new Map(), labelNodes = new Map(), watched = new Set();
  const indexes = new Map(ITEMS.map((item, index) => [String(item.id), index]));
  let active = true, disposed = false, lost = false, raf = 0, job, width = 1, height = 1, edges = {}, mobile, moving = false, playing = false;
  let readyId, errorId;
  function wake() {
    if (!raf && active && !disposed && !lost && job) raf = requestAnimationFrame(draw);
  }
  const movie = createVideo(video, base, wake);

  function setRecord(name = 'plain') {
    if (name === 'holy') name = 'court';
    if (sets.has(name)) return sets.get(name);
    const record = {};
    record.promise = loadSet(name, { base, look, renderer }).then(async set => {
      await compile(set.group);
      record.value = set;
      record.visible = new Map(Object.values(set.nodes ?? {}).map(o => [o, o.visible]));
      if (disposed) { release(set.group); return; }
      set.group.visible = false;
      scene.add(set.group);
    }).catch(error => { sets.delete(name); throw error; });
    sets.set(name, record);
    return record;
  }

  function propRecord(name, options) {
    // 變形或換色的物件與原樣的物件分開留存，回捲才會還原。
    const key = name + ':' + (options.p != null) + ':' + (options.color != null);
    if (props.has(key)) return props.get(key);
    const type = name.split('#')[0], factory = PROPS[type];
    if (!factory) throw new Error('Unknown prop: ' + type);
    const object = factory(look, base);
    const record = { object, ready: false };
    object.visible = false;
    scene.add(object);
    record.promise = Promise.resolve(object.userData.ready).then(() => compile(object)).then(() => {
      record.ready = true;
      if (disposed) release(object);
    }).catch(error => { props.delete(key); object.removeFromParent(); release(object); throw error; });
    props.set(key, record);
    return record;
  }

  function requests(stage, frame) {
    const pending = [], record = setRecord(stage.set);
    if (!record.value) pending.push(record.promise);
    for (const [name, options] of frame.people) pending.push(...cast.ensure(name, options));
    for (const [name, options] of frame.props) if (options.on !== false) {
      const prop = propRecord(name, options);
      if (!prop.ready) pending.push(prop.promise);
    }
    return pending;
  }

  function prepare(id) {
    const stage = staging[id], item = ITEMS[indexes.get(String(id))];
    if (!stage || !item || disposed) return;
    if (stage.clip) { movie.prepare(stage.clip); if (!stage.play) return; }
    try {
      const n = item.src?.hands?.n ?? 0;
      for (const fraction of [0, .25, .5, .75, 1]) {
        const p = requests(stage, actions(stage, item, item.D * fraction, n * fraction, 0));
        for (const promise of p) promise.catch(() => {});
      }
    } catch {}
  }

  function show(id, t, { h = 0, clock = 0 } = {}) {
    id = String(id);
    const changed = !job || job.id !== id || job.t !== t || job.h !== h;
    if (job?.id !== id) { readyId = errorId = undefined; }
    job = { id, t, h, clock, at: performance.now() };
    if (changed || moving || playing && staging[id]?.clip) wake();
  }

  function resize() {
    width = Math.max(1, canvas.clientWidth || video.clientWidth);
    height = Math.max(1, canvas.clientHeight || video.clientHeight);
    mobile = matchMedia('(pointer: coarse)').matches || width < 900;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
    renderer.setSize(width, height, false);
    const size = mobile ? 1024 : 2048;
    if (key.shadow.mapSize.x !== size) { key.shadow.map?.dispose(); key.shadow.map = null; key.shadow.mapSize.set(size, size); }
    applyEdges(); wake();
  }
  function applyEdges() {
    const { left = 0, right = 0, top = 0, bottom = 0 } = edges;
    camera.setViewOffset(width, height, (right - left) / 2, (bottom - top) / 2, width, height);
    movie.frame(edges, width, height);
  }
  // 讀者收起或打開文字時，主角慢慢移到新的位置
  let glide = null;
  function frameTo(value, smooth) {
    const next = { left: 0, right: 0, top: 0, bottom: 0, ...value };
    if (smooth && started) { glide = { from: { ...edges }, to: next, at: performance.now() }; wake(); return; }
    if (!glide && Object.keys(next).every(k => next[k] === edges[k])) return;
    glide = null; edges = next; resize();
  }

  function cameraFrame(stage, item, t, h) {
    const shot = (data, time, duration, hands) => shotPose(data.shot, time, duration, hands, width, height, edges);
    const index = indexes.get(String(item.id)), prev = ITEMS[index - 1], next = ITEMS[index + 1];
    const previous = prev && staging[prev.id], following = next && staging[next.id];
    const pose = shot(stage, t, item.D, h), start = shot(stage, 0, item.D, 0), end = shot(stage, item.D, item.D, item.src?.hands?.n ?? 0);
    const before = previous && shot(previous, prev.D, prev.D, prev.src?.hands?.n ?? 0);
    const after = following && shot(following, 0, next.D, 0);
    const darkBefore = darkJoin(previous, stage, before, start), darkAfter = !item.invite && darkJoin(stage, following, end, after);   // 停下來等讀者的，畫面不可以先暗
    return joinFrame({ t, D: item.D, pose, before, darkBefore, darkAfter });
  }

  function lighting(mood, pose) {
    scene.background.set(mood.bg);
    scene.fog.color.copy(scene.background);
    scene.fog.near = Math.max(mood.fog[0], pose.distance * 1.3);   // 直拿手機的鏡頭退得遠，霧要跟著退
    scene.fog.far = scene.fog.near + mood.fog[1] - mood.fog[0];
    scene.environmentIntensity = mood.env;
    renderer.toneMappingExposure = mood.exposure;
    key.target.position.set(pose.x, pose.y, pose.z);
    key.position.set(...mood.key.pos).applyAxisAngle(new T.Vector3(0, 1, 0), pose.yaw * RAD).add(key.target.position);
    key.color.set(mood.key.color); key.intensity = mood.key.i;
    fill.color.set(mood.fill.color); fill.groundColor.set(mood.bg); fill.intensity = mood.fill.i;
    const radius = Math.max(1.3, pose.distance * .44 + .6);
    Object.assign(key.shadow.camera, { left: -radius, right: radius, top: radius, bottom: -radius, near: .05, far: 70 });
    key.shadow.camera.updateProjectionMatrix();
  }
  function fade(dim) {
    const filter = 'brightness(' + (1 - clamp(dim)) + ')';
    canvas.style.filter = video.style.filter = labels.style.filter = filter;
  }

  function updateLabels(values) {
    const used = new Set(), occupied = [];
    const vector = new T.Vector3();
    const left = edges.left ?? 0, right = width - (edges.right ?? 0), top = edges.top ?? 0, bottom = height - (edges.bottom ?? 0);
    camera.updateMatrixWorld();
    for (const { text, at } of values) {
      vector.set(...at).project(camera);
      if (vector.z < -1 || vector.z > 1) continue;
      let x = (vector.x + 1) * width / 2, y = (1 - vector.y) * height / 2;
      if (x < left || x > right || y < top || y > bottom) continue;
      let node = labelNodes.get(text);
      if (!node) {
        node = document.createElement('span');
        node.textContent = text;
        Object.assign(node.style, { position: 'absolute', transform: 'translate(-50%, -50%)', opacity: '0', transition: 'opacity .18s', pointerEvents: 'none', whiteSpace: 'nowrap', padding: '2px 6px', textShadow: '0 1px 4px #000', background: '#120d09b0', borderRadius: '3px' });
        labels.append(node);
        labelNodes.set(text, node);
      }
      const w = node.offsetWidth, h = node.offsetHeight;
      x = Math.max(left + w / 2, Math.min(right - w / 2, x));
      y = Math.max(top + h / 2, Math.min(bottom - h / 2, y));
      while (occupied.some(r => Math.abs(x - r.x) < (w + r.w) / 2 + 5 && Math.abs(y - r.y) < (h + r.h) / 2 + 4)) y += h + 5;
      if (y + h / 2 > bottom) continue;
      occupied.push({ x, y, w, h });
      used.add(text);
      node.style.left = x + 'px'; node.style.top = y + 'px';
      node.style.opacity = '1';
    }
    for (const [text, node] of labelNodes) if (!used.has(text)) node.style.opacity = '0';
  }

  // 手機上人很小，圈圈會疊在一起，點這個變成點到那個：太近的互相推開，多往左右、少往上下
  function apart(places, gap = 36) {
    for (let round = 0; round < 24; round++) {
      let moved = false;
      for (let i = 0; i < places.length; i++) for (let j = i + 1; j < places.length; j++) {
        const a = places[i], b = places[j], dx = b.x - a.x || (j % 2 ? 1 : -1), dy = b.y - a.y, far = Math.hypot(dx, dy);
        if (far >= gap - .5) continue;
        const ux = dx * 2, long = Math.hypot(ux, dy), push = (gap - far) / 2;
        a.x -= ux / long * push; b.x += ux / long * push; a.y -= dy / long * push; b.y += dy / long * push; moved = true;
      }
      if (!moved) break;
    }
  }
  const spotNodes = new Map();
  function updateSpots(values, spots = {}) {
    const used = new Set(), vector = new T.Vector3(), places = [];
    for (const { id, at } of values) {
      vector.set(...at).project(camera);
      if (vector.z < -1 || vector.z > 1 || !spots[id]) continue;
      let node = spotNodes.get(id);
      if (!node) {
        node = document.createElement('button');
        node.className = 'story-spot'; node.dataset.spot = id; node.innerHTML = '<i></i><span></span>'; node.lastChild.textContent = spots[id][0];
        labels.append(node); spotNodes.set(id, node);
      }
      used.add(id); node.hidden = false;
      places.push({ node, x: (vector.x + 1) * width / 2, y: (1 - vector.y) * height / 2 });
    }
    apart(places);
    for (const { node, x, y } of places) { node.style.left = x + 'px'; node.style.top = y + 'px'; }
    for (const [id, node] of spotNodes) if (!used.has(id)) node.hidden = true;
  }

  function draw(now) {
    raf = 0;
    if (!job || disposed || lost || !active) return;
    const { id, t, h, at } = job, stage = staging[id], item = ITEMS[indexes.get(id)];
    if (!stage || !item) return;
    const clock = job.clock + Math.max(0, now - at) / 1000;
    moving = false;
    const p = glide && clamp((now - glide.at) / 450);
    if (glide) { edges = Object.fromEntries(Object.keys(glide.to).map(k => [k, (glide.from[k] ?? 0) + (glide.to[k] - (glide.from[k] ?? 0)) * ease(p)])); applyEdges(); if (p === 1) glide = null; else setTimeout(wake); }
    try {
      const shot = cameraFrame(stage, item, t, h);
      if (inClip(stage, t)) {
        canvas.style.visibility = 'hidden';
        updateLabels([]); updateSpots([]);
        fade(Math.max(shot.dim, clipJoin(stage, t)));
        if (cold.length && ++beat % 8 === 0) thaw(1);
        const ready = movie.show(stage.clip, stage.clipLen, t - clipSpan(stage)[0]);
        if (movie.failed()) { fail(id); return; }
        if (ready && readyId !== id) { readyId = id; onReady(); }
        else if (!ready) onLoad(0);
        return;
      }
      movie.hide();
      canvas.style.visibility = 'visible';
      const frame = actions(stage, item, t, h, clock);
      const pending = requests(stage, frame);
      if (pending.length) {
        if (errorId === id) return;
        fade(1); updateLabels([]); updateSpots([]);
        onLoad(0);
        for (const promise of pending) if (!watched.has(promise)) {
          watched.add(promise);
          promise.then(() => { watched.delete(promise); wake(); }, () => { watched.delete(promise); if (job?.id === id) fail(id); else wake(); });
        }
        return;
      }
      const record = setRecord(stage.set), set = record.value;
      for (const other of sets.values()) if (other.value) other.value.group.visible = other === record;
      for (const [name, node] of Object.entries(set.nodes ?? {})) node.visible = record.visible.get(node) && !frame.hidden.has(name);
      for (const area of ['door', 'court', 'gate']) if (!frame.crowds.has(area)) set.crowd?.(area, 0);
      for (const [area, p] of frame.crowds) set.crowd?.(area, p);
      if (frame.sun != null) set.sun?.(frame.sun);
      moving = !!set.update?.(clock);
      cast.begin();
      for (const [name, options] of frame.people) cast.put(name, options);
      for (const prop of props.values()) prop.object.visible = false;
      for (const [name, options] of frame.props) {
        if (options.on === false) continue;
        const { object } = propRecord(name, options);
        object.visible = true;
        object.position.set(...(options.at ?? [0, 0, 0]));
        object.rotation.set(...(options.rot ?? [0, 0, 0]).map(v => v * RAD));
        if (Array.isArray(options.scale)) object.scale.set(...options.scale);
        else object.scale.setScalar(options.scale ?? 1);
        if (options.p != null) object.userData.set?.(options.p);
        if (options.color != null) object.userData.color?.(options.color);
      }
      positionCamera(camera, shot.pose);
      lighting(mixedMood(stage.mood, t), shot.pose);
      fx.begin();
      for (const [effect, args] of frame.effects) fx[effect](...args);
      moving = !!fx.end(clock, camera) || moving;
      fade(Math.max(frame.dim, shot.dim, clipJoin(stage, t)));
      updateLabels(frame.labels); updateSpots(frame.spots, item.src.spots);
      if (cold.length) {
        const now = cold.filter(onStage);
        // 直接跳到還沒準備好的一段：先暗著準備，不要讓畫面凍住
        if (readyId !== id && now.length > 2) {
          const gl = renderer.getContext(), pixel = new Uint8Array(4), until = performance.now() + 50;
          do { thaw(1, now); now.shift(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel); } while (now.length && performance.now() < until);   // 讀一點回來，等顯示卡真的做完
          fade(1); updateLabels([]); updateSpots([]); onLoad(0); wake(); return;
        }
        if (++beat % (playing ? 8 : 2) === 0) thaw(1, now);
        if (!playing && cold.some(({ mesh }) => chain(mesh).at(-1) === scene)) wake();
      }
      renderer.render(scene, camera);
      started = true;
      if (readyId !== id) { readyId = id; onReady(); }
      if (moving) wake();
    } catch { fail(id); }
  }
  function fail(id) { if (!disposed && active && errorId !== id) { errorId = id; onError(); } }
  function release(group) {
    group.traverse(o => {
      o.geometry?.dispose();
      for (const m of [].concat(o.material ?? [])) {
        for (const v of Object.values(m)) if (v?.isTexture) v.dispose();
        m.dispose();
      }
      if (o.isInstancedMesh) o.dispose();
    });
  }
  function contextLost(event) {
    event.preventDefault(); lost = true; movie.playing(false);
    cancelAnimationFrame(raf); raf = 0;
    onError();
  }
  function contextRestored() {
    if (disposed) return;
    try {
      scene.environment.dispose(); scene.environment = studio(renderer);
      lost = false; readyId = errorId = undefined; movie.playing(playing && active); resize();
    } catch { onError(); }
  }
  canvas.addEventListener('webglcontextlost', contextLost);
  canvas.addEventListener('webglcontextrestored', contextRestored);
  resize();
  warmShadows();
  fx.flame('_', [0, 0, 0]); fx.smoke('_', [0, 0, 0], 0); fx.drops('_', [0, 0, 0], [0, 0, 0], 0); fx.stream('_', [0, 0, 0], [0, 1, 0], 0);
  fx.begin();
  for (const o of fx.root.children) if (!o.isLight) compile(o);   // 燈已經在場景裡，一起編會被算兩次
  return {
    show, prepare, cold: () => cold.length, settled: () => readyId === job?.id && !watched.size,
    playing(value) { playing = value; movie.playing(value && active); },
    rate(value) { movie.rate(value); },
    frame: frameTo, resize,
    setActive(value) {
      active = value;
      if (!active) { cancelAnimationFrame(raf); raf = 0; movie.hide(); }
      else { movie.playing(playing); resize(); wake(); }
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(raf);
      canvas.removeEventListener('webglcontextlost', contextLost);
      canvas.removeEventListener('webglcontextrestored', contextRestored);
      movie.dispose(); cast.dispose(); fx.dispose(); release(warm); warmTarget.dispose();
      for (const record of sets.values()) if (record.value) release(record.value.group);
      for (const { object } of props.values()) release(object);
      for (const node of labelNodes.values()) node.remove();
      scene.environment.dispose(); key.shadow.dispose(); renderer.dispose();
    },
  };
}
