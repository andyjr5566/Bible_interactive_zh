import * as T from 'three';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { createRenderer, studio, createLooks, loadParts, clamp, ease } from './kit.js';
import { WHOLE, VIEW } from './views.js';
import { plansFor, visibleModels, donStages, stageProgress } from './dress.js';
import { cameraPose, positionCamera, createOrbit } from './orbit.js';
import { SETS } from '../data/pieces.js';
import { hanging } from './bells.js';
import { hingeOf, openPocket } from './pocket.js';

const BACKGROUND = '#120d09';
const RAD = Math.PI / 180;
const allModels = [...new Set(['body', ...SETS.flatMap(s => s.steps.flatMap(p => p.m)), 'vest'])];
const eachMesh = (object, fn) => object.traverse(o => { if (o.isMesh) fn(o); });

function figure(base, look, geometries, textures, dead) {
  const root = new T.Group(), models = new Map(), pending = new Map(), materials = new Set();
  let disposed = false;
  function makeLook(name, model) {
    const material = look(model === 'ysash' && name.replace(/^f_/, '') === 'sash' ? 'ysash' : name);
    material.name = name;
    material.userData.originalColor = material.color.clone();
    materials.add(material);
    for (const value of Object.values(material)) if (value?.isTexture) {
      if (dead()) value.dispose(); else textures.add(value);
    }
    return material;
  }
  async function load(model) {
    let parts = await loadParts(`${base}models/${model === 'ysash' ? 'sash' : model === 'bells' ? 'hang' : model}.glb`, name => makeLook(name, model));
    if (model === 'bells') parts = hanging(parts);
    const group = new T.Group(), seen = new Set();
    for (const object of Object.values(parts)) {
      // 同一個檔案裡，兩個不同出現時段的物件也要各有自己的材質。
      const replacements = new Map();
      eachMesh(object, mesh => {
        if (dead()) mesh.geometry.dispose(); else geometries.add(mesh.geometry);
        if (seen.has(mesh.material)) {
          if (!replacements.has(mesh.material)) replacements.set(mesh.material, makeLook(mesh.material.name, model));
          mesh.material = replacements.get(mesh.material);
        }
        mesh.userData.wearShadow = mesh.castShadow;
      });
      eachMesh(object, mesh => seen.add(mesh.material));
      object.userData.bounds = new T.Box3().setFromObject(object);
      group.add(object);
    }
    // 貼圖載好後才算衣服就緒，靜止的畫面也會顯示完整織紋。
    const deadline = performance.now() + 5000;
    while (!disposed && performance.now() < deadline && [...seen].some(m => [m.map, m.bumpMap, m.metalnessMap].some(t => t && !t.image))) {
      await new Promise(resolve => setTimeout(resolve, 40));
    }
    if (disposed) {
      for (const m of materials) m.dispose();
      group.traverse(o => { if (o.isInstancedMesh) o.dispose(); });
      return;
    }
    if (model === 'breast') group.userData.hinge = hingeOf(parts.cloth);
    group.visible = false;
    root.add(group);
    models.set(model, { group, parts });
  }
  // 網路偶爾斷一下，就再試兩次。
  async function retry(model, left = 2) {
    try { return await load(model); } catch (error) {
      if (!left || disposed) throw error;
      await new Promise(resolve => setTimeout(resolve, 600));
      return retry(model, left - 1);
    }
  }
  function ensure(model) {
    if (!pending.has(model)) pending.set(model, retry(model).catch(error => { pending.delete(model); throw error; }));
    return pending.get(model);
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const material of materials) material.dispose();
    root.traverse(o => { if (o.isInstancedMesh) o.dispose(); });
    root.clear();
    models.clear();
    pending.clear();
  }
  return { root, models, ensure, dispose };
}

function showFigure(fig, plan, state, wearing = false) {
  const visible = visibleModels(plan, wearing);
  const highlight = state.view === 'compare' && state.slot;
  for (const [model, { group, parts }] of fig.models) {
    group.visible = visible.includes(model);
    for (const [name, object] of Object.entries(parts)) {
      object.visible = model !== 'ephod' || name !== 'apron' || plan.ephod !== 'vest';
      object.position.set(0, 0, model === 'sash' && plan.models.includes('check') ? .005 : 0);   // 格紋比較厚，腰帶往外一點
      object.scale.setScalar(1);
      const gem = model === 'breast' && state.view !== 'compare' && state.gem != null;
      const stone = /^(stone|name)(\d+)$/.exec(name);
      eachMesh(object, mesh => {
        const m = mesh.material;
        mesh.castShadow = mesh.userData.wearShadow;
        m.userData.reveal.set(0, 1);
        m.userData.glow.set(0);
        m.color.copy(m.userData.originalColor);
        if (gem && stone && +stone[2] === state.gem && stone[1] === 'stone') m.userData.glow.copy(m.color).multiplyScalar(.10);
        if (gem && (/^(cloth|back)$/.test(name) || stone && +stone[2] !== state.gem)) m.color.multiplyScalar(.45);
        if (highlight && !(plan.selected.includes(model) || model === 'vest' && plan.selected.includes('ephod'))) m.color.multiplyScalar(.38);
        if (m.userData.weave) m.bumpScale = m.userData.weave * (state.close ? 1 : .2);   // 遠看時細紋會變成水波紋
      });
    }
  }
}

function dressFrame(fig, plan, stages, elapsed) {
  for (const stage of stages) {
    const objects = [...plan.selected, ...(plan.ephod === 'vest' && plan.selected.includes('ephod') ? ['vest'] : [])]
      .flatMap(model => Object.entries(fig.models.get(model)?.parts ?? {}))
      .filter(([name]) => stage.parts.includes(name) || stage.parts.includes('stones') && /^(stone|name)\d+$/.test(name))
      .map(([, object]) => object);
    const t = stageProgress(stage, elapsed), p = ease(t);
    const box = new T.Box3();
    for (const o of objects) box.union(o.userData.bounds);
    const center = box.getCenter(new T.Vector3());
    // 外面那件放到哪裡，裡面會穿出來的就跟著藏到哪裡。
    if (stage.mode === 'down' && elapsed >= stage.start) for (const model of Object.keys(plan.covered)) if (plan.covered[model] === plan.focus) {
      eachMesh(fig.models.get(model).group, mesh => { mesh.castShadow = false; mesh.material.userData.reveal.set(2, 1 - p, box.max.y + .03, box.min.y); });
    }
    for (const o of objects) {
      o.visible = elapsed >= stage.start;
      if (stage.mode === 'pop') o.userData.hang(t);
      if (t >= 1) continue;
      const mode = { down: 1, up: 2, wrap: 3 }[stage.mode] ?? 0;
      const bounds = o.userData.bounds;
      if (stage.mode === 'down' || stage.mode === 'up') o.position.y = (stage.mode === 'down' ? .05 : -.05) * (1 - p);
      if (stage.mode === 'set') {
        const q = (1 - t) ** 3;
        o.scale.setScalar(1 - .1 * q);
        o.position.copy(center).multiplyScalar(.1 * q).add(new T.Vector3(0, .03 * q, .22 * q));
      }
      eachMesh(o, mesh => {
        mesh.castShadow = false;
        mesh.material.userData.reveal.set(mode, p, bounds.max.y, bounds.min.y);
      });
    }
  }
}

function getView(state, plans, figures) {
  if (state.view === 'compare') {
    const focus = plans.find(p => p.focus !== 'whole')?.focus;
    const near = VIEW[focus]?.h < 1.4 ? VIEW[focus] : WHOLE;   // 長的衣服就看全身，兩邊的頭都要在畫面裡
    return { ...near, yaw: 0, w: 1.75 };
  }
  const plan = plans[0], view = VIEW[plan.focus] ?? WHOLE;
  if (!state.close) return { ...view, yaw: view.yaw + (state.back ? 180 : 0) };
  const cloth = plan.models.includes('ephod') ? 'ephod' : 'tunic';
  const close = view.close ?? VIEW[cloth].close, selected = plan.focus === 'whole' ? [cloth] : plan.selected;
  const sign = state.back ? -1 : 1;
  const ray = new T.Raycaster(new T.Vector3(close.x ?? 0, close.y, sign * 3), new T.Vector3(0, 0, -sign));
  const fig = figures[0];
  fig.root.updateMatrixWorld(true);
  const objects = (plan.focus === 'feet' ? ['body'] : [...selected, ...(plan.ephod === 'vest' && selected.includes('ephod') ? ['vest'] : [])])
    .flatMap(model => Object.entries(fig.models.get(model)?.parts ?? {}))
    .filter(([name]) => name !== 'apron' || plan.ephod !== 'vest').map(([, o]) => o);
  // 對穿好後的位置取景，即使衣服還在移動。
  const transforms = objects.map(o => [o.position.clone(), o.scale.clone()]);
  objects.forEach(o => { o.position.set(0, 0, 0); o.scale.setScalar(1); o.updateWorldMatrix(true, true); });
  const hit = ray.intersectObjects(objects, true)[0];
  objects.forEach((o, i) => { o.position.copy(transforms[i][0]); o.scale.copy(transforms[i][1]); o.updateWorldMatrix(true, true); });
  return { ...close, z: hit?.point.z ?? sign * .15, w: close.h, yaw: close.yaw + (state.back ? 180 : 0) };
}

function lighting(scene) {
  const key = new T.DirectionalLight('#ffe6c4', 2.4), fill = new T.DirectionalLight('#a6c6ff', .7);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.normalBias = .003;
  scene.add(key, key.target, fill);
  const aim = view => {
    key.target.position.set(view.x ?? 0, view.y, view.z ?? 0);
    const r = Math.max(view.h, view.w) * .8 + .2;
    Object.assign(key.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: .1, far: 15 });
    key.shadow.camera.updateProjectionMatrix();
  };
  // 燈光跟著鏡頭繞：像轉盤上的衣服，從哪一邊看都有光。
  const up = new T.Vector3(0, 1, 0), follow = yaw => {
    key.position.set(-3.6, 5, 3.2).applyAxisAngle(up, yaw).add(key.target.position);
    fill.position.set(3.8, 3, -3.2).applyAxisAngle(up, yaw);
    scene.environmentRotation.y = yaw;
  };
  follow(-14 * RAD);
  return { aim, follow, dispose: () => key.shadow.dispose() };
}

function groundMesh() {
  const pixels = new Uint8Array(128 * 128 * 4);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
    const alpha = ease((1 - Math.hypot(x / 63.5 - 1, y / 63.5 - 1)) / .35) * 255;
    pixels.fill(alpha, (y * 128 + x) * 4, (y * 128 + x + 1) * 4);
  }
  const alphaMap = new T.DataTexture(pixels, 128, 128);
  alphaMap.needsUpdate = true;
  alphaMap.magFilter = T.LinearFilter;
  const ground = new T.Mesh(new T.CircleGeometry(1.6, 96), new T.MeshStandardMaterial({ color: BACKGROUND, roughness: 1, transparent: true, alphaMap, depthWrite: false }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -.002;
  ground.receiveShadow = true;
  return ground;
}

export function createWardrobe(canvas, { base = './', onLoad = () => {}, onReady = () => {}, onError = () => {}, onArrive = () => {}, onSound = () => {} } = {}) {
  let renderer, scene;
  try {
    renderer = createRenderer(canvas);
    scene = new T.Scene();
    scene.environment = studio(renderer);
  } catch {
    renderer?.dispose();
    onError();
    return { set() {}, frame() {}, resize() {}, snapshot: async () => '', dispose() {} };
  }
  scene.background = new T.Color(BACKGROUND);
  scene.environmentIntensity = .8;
  const lights = lighting(scene), ground = groundMesh();
  scene.add(ground);
  let width = 1, height = 1, edges = {}, job, raf = 0, idle = 0, lost = false, disposed = false, swinging = 0, pocket = 0, last = 0;
  const look = createLooks(base), geometries = new Set(), textures = new Set(), snapshots = new Set();
  const newFigure = () => figure(base, look, geometries, textures, () => disposed);
  const figures = [newFigure(), newFigure()];
  for (const f of figures) scene.add(f.root);
  const camera = new T.PerspectiveCamera(26, 1, .015, 100);
  const wake = () => { if (!raf && !lost && !disposed) raf = requestAnimationFrame(draw); };
  const orbit = createOrbit(canvas, camera, wake, velocity => {
    if (velocity < .16 || !job?.ready || job.stages.length && !job.dressed || !job.plans.some((p, i) => p.focus === 'robe' && figures[i].models.get('bells')?.group.visible)) return;
    swinging = performance.now();
    onSound('bell');
    wake();
  });

  function aim(reset = false) {
    if (!job) return;
    const view = getView(job.state, job.plans, figures);
    lights.aim(view);
    orbit.move(cameraPose(view, width, height, edges), reset);
  }
  function resize() {
    const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight);
    if (width !== w || height !== h) { width = w; height = h; renderer.setSize(w, h, false); }
    const { left = 0, top = 0, right = 0, bottom = 0 } = edges;
    camera.setViewOffset(width, height, (right - left) / 2, (bottom - top) / 2, width, height);
    aim(); wake();
  }
  function frame(next) { edges = { ...next }; resize(); }

  function updateFigures(current, now) {
    const { state, plans, stages } = current;
    const elapsed = current.start == null ? -1 : now - current.start;
    const wearing = stages.length > 0 && elapsed < stages.at(-1).end;
    for (let i = 0; i < figures.length; i++) {
      const fig = figures[i];
      fig.root.visible = !!plans[i];
      fig.root.position.x = plans.length === 2 ? (i ? .475 : -.475) : 0;
      if (!plans[i]) continue;
      showFigure(fig, plans[i], state, wearing);
      if (wearing && i === 0) dressFrame(fig, plans[i], stages, elapsed);
      else if (fig.models.has('bells')) fig.models.get('bells').parts.bells.userData.hang();
    }
    if (wearing && elapsed >= 0 && plans[0].focus === 'robe' && elapsed >= stages.at(-1).start && !current.bellSound) {
      current.bellSound = true;
      onSound('bell');
    }
    return wearing;
  }

  function preload() {
    if (idle || disposed || lost) return;
    const next = allModels.find(m => !figures[0].models.has(m));
    if (!next) return;
    idle = setTimeout(() => {
      idle = 0;
      if (raf || !job?.ready) return;
      figures[0].ensure(next).then(() => compiled(next)).then(() => { if (!disposed && !lost) return warmUp(next); }).then(preload, () => {});
    }, 150);
  }
  // 先在背景編好。不用 compileAsync：讀者中途離開時，它會去問已經丟掉的材質，跳出錯誤。
  const pause = ms => new Promise(done => setTimeout(done, ms));
  async function compiled(model) {
    if (disposed || lost) return;
    renderer.compile(scene, camera);
    const programs = new Set();
    eachMesh(figures[0].models.get(model).group, mesh => programs.add(renderer.properties.get(mesh.material).currentProgram));
    while (!disposed && !lost && [...programs].some(p => p && !p.isReady())) await pause(60);
  }
  // 顯示卡要真的畫過才算準備好：趁沒事在畫布角落先畫一次，第一次看整套才不會停住。一次畫一塊，中間讓開。
  async function warmUp(model) {
    const { group } = figures[0].models.get(model), meshes = [], met = new Set();
    eachMesh(group, mesh => {
      const kind = [renderer.properties.get(mesh.material).currentProgram?.id, mesh.material.map?.uuid, mesh.material.normalMap?.uuid, mesh.isInstancedMesh].join('|');
      if (!met.has(kind)) { met.add(kind); meshes.push(mesh); }
    });
    for (const mesh of meshes) {
      while (raf && !disposed && !lost) await pause(120);   // 讀者正在轉、正在穿，就先等
      if (disposed || lost) return;
      const undo = [], show = (o, name, value) => { const old = o[name]; undo.push(() => { o[name] = old; }); o[name] = value; };
      eachMesh(group, o => show(o, 'visible', o === mesh));
      for (let o = mesh.parent; o && o !== figures[0].root; o = o.parent) show(o, 'visible', true);
      show(mesh, 'frustumCulled', false);
      renderer.setViewport(0, 0, 1, 1);
      try { renderer.render(scene, camera); }
      finally { undo.forEach(back => back()); renderer.setViewport(0, 0, width, height); }
      renderer.render(scene, camera);   // 馬上畫回原來的樣子，讀者看不到
      await pause(60);
    }
  }
  function draw(now) {
    raf = 0;
    if (disposed || lost || !job) return;
    const current = job;
    const wearing = current.stages.length && !current.dressed ? updateFigures(current, now) : false;
    if (!wearing && current.ready) current.dressed = true;
    const dt = Math.min(50, now - last), opening = +(current.plans[0].focus === 'urim');
    last = now;
    if (pocket !== opening) { pocket = opening ? Math.min(1, pocket + dt / 900) : Math.max(0, pocket - dt / 300); updateFigures(current, now); }
    openPocket(figures[0], ease(pocket));
    const moving = orbit.update(now) || pocket !== opening;
    lights.follow(orbit.yaw());
    if (swinging) {
      const t = (now - swinging) / 1000;
      for (const fig of figures) if (fig.root.visible) fig.models.get('bells')?.parts.bells.userData.hang(1, 12 * RAD * (1 - clamp(t)), t);
      if (t >= 1) swinging = 0;
    }
    try { renderer.render(scene, camera); }
    catch { onError(); return; }
    if (current === job && current.ready && !wearing && !moving && !current.arrived) {
      current.arrived = true;
      onArrive();
    }
    if (moving || wearing && current.start != null || swinging) wake();
    else if (current.ready) preload();
  }

  function set(state, { animate = false } = {}) {
    if (disposed) return;
    clearTimeout(idle); idle = 0;
    const before = job, plans = plansFor(state), plan = plans[0];
    const changed = !before || ['view', 'set', 'step', 'feet', 'solo', 'close', 'back', 'left', 'right', 'slot'].some(k => before.state[k] !== state[k]);
    const newPiece = animate && state.view !== 'compare' && !plan.alone && !['whole', 'feet', 'urim'].includes(plan.focus)
      && (!before?.plans[0].models.includes(plan.selected[0]) || state.step === 0 && ['whole', 'feet'].includes(before?.plans[0].focus));
    const current = job = { state: { ...state }, plans, stages: newPiece ? donStages(plan) : [], start: null, ready: false, arrived: false };
    swinging = 0;
    updateFigures(current, performance.now());
    aim(changed); wake();
    const requests = plans.flatMap((p, i) => p.models.map(model => ({ fig: figures[i], model })));
    const missing = requests.filter(({ fig, model }) => !fig.models.has(model));
    let loaded = requests.length - missing.length;
    if (missing.length) onLoad(loaded / requests.length);
    Promise.all(missing.map(async ({ fig, model }) => {
      await fig.ensure(model);
      if (job !== current || disposed) return;
      onLoad(++loaded / requests.length);
      updateFigures(current, performance.now()); wake();
    })).then(() => {
      if (job !== current || disposed) return;
      current.ready = true;
      current.start = performance.now();
      if (current.stages.length && plan.focus !== 'plate') onSound('cloth');
      if (!(current.stages.length && plan.focus === 'robe') && plans.some((p, i) => p.models.includes('bells') && !before?.plans[i]?.models.includes('bells'))) onSound('bell');
      updateFigures(current, current.start); aim();
      if (!lost) onReady();
      wake();
    }, () => { if (job === current && !disposed) onError('load'); });
  }

  async function snapshot(state, size) {
    if (disposed || lost) return '';
    state = { ...state, view: 'dress', set: state.set ?? 'high', solo: true };
    const plans = plansFor(state);
    const fig = newFigure();
    snapshots.add(fig);
    const shot = new T.Scene(), shotLights = lighting(shot);
    let target, output, pass;
    const oldTarget = renderer.getRenderTarget(), oldColor = renderer.getClearColor(new T.Color()), oldAlpha = renderer.getClearAlpha();
    try {
      await Promise.all(plans[0].models.map(fig.ensure));
      if (disposed || lost) return '';
      showFigure(fig, plans[0], state); openPocket(fig, +(plans[0].focus === 'urim'));
      shot.add(fig.root);
      shot.environment = scene.environment; shot.environmentIntensity = .8;
      const view = getView(state, plans, [fig]), cam = new T.PerspectiveCamera(26, 1, .015, 100);
      positionCamera(cam, cameraPose(view, size, size)); shotLights.aim(view); shotLights.follow(view.yaw * RAD);
      const type = renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType;
      target = new T.WebGLRenderTarget(size, size, { type });
      output = new T.WebGLRenderTarget(size, size);
      pass = new OutputPass();
      renderer.setClearColor(0, 0);
      renderer.setRenderTarget(target);
      renderer.render(shot, cam);
      pass.render(renderer, output, target);
      const bytes = new Uint8Array(size * size * 4);
      renderer.readRenderTargetPixels(output, 0, 0, size, size, bytes);
      const c = document.createElement('canvas'); c.width = c.height = size;
      const ctx = c.getContext('2d'), image = ctx.createImageData(size, size);
      for (let y = 0; y < size; y++) image.data.set(bytes.subarray(y * size * 4, (y + 1) * size * 4), (size - 1 - y) * size * 4);
      ctx.putImageData(image, 0, 0);
      return c.toDataURL('image/png');
    } finally {
      if (!disposed && !lost) { renderer.setRenderTarget(oldTarget); renderer.setClearColor(oldColor, oldAlpha); }
      target?.dispose(); output?.dispose(); pass?.dispose(); shotLights.dispose(); fig.dispose(); snapshots.delete(fig);
      wake();
    }
  }

  function contextLost(event) {
    event.preventDefault(); lost = true;
    cancelAnimationFrame(raf); raf = 0;
    clearTimeout(idle); idle = 0;
    onError();
  }
  function contextRestored() {
    try {
      scene.environment.dispose(); scene.environment = studio(renderer);
      lost = false;
      if (job?.ready) onReady();
      resize();
    } catch { onError(); }
  }
  canvas.addEventListener('webglcontextlost', contextLost);
  canvas.addEventListener('webglcontextrestored', contextRestored);
  resize();
  return { set, frame, resize, snapshot, dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(raf); clearTimeout(idle);
    orbit.dispose();
    canvas.removeEventListener('webglcontextlost', contextLost);
    canvas.removeEventListener('webglcontextrestored', contextRestored);
    for (const fig of [...figures, ...snapshots]) fig.dispose();
    for (const g of geometries) g.dispose();
    for (const t of textures) t.dispose();
    geometries.clear(); textures.clear(); snapshots.clear();
    scene.environment.dispose(); lights.dispose();
    ground.geometry.dispose(); ground.material.alphaMap.dispose(); ground.material.dispose();
    renderer.dispose();
  } };
}
