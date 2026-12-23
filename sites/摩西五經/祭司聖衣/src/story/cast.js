import * as T from 'three';
import { clamp, ease, loadParts, paint } from '../three/kit.js';
import { DON } from '../three/views.js';
import { hanging } from '../three/bells.js';
import { hingeOf, openPocket } from '../three/pocket.js';
import { createRig, skinParts } from './rig.js';

const RAD = Math.PI / 180;
// 婦女的頭巾：從頭頂披到肩膀的一塊布，露出臉，下巴以下圍起來
function scarfParts(look) {
  const U = 56, H = 44, pos = [], uv = [], idx = [], { lerp, smoothstep } = T.MathUtils;
  const knots = [[1.819, .002, .002, 0], [1.806, .050, .058, 0], [1.772, .083, .098, 0], [1.712, .101, .120, -.004], [1.650, .103, .119, -.009], [1.592, .097, .106, -.018], [1.545, .102, .102, -.027], [1.500, .156, .138, -.024], [1.437, .214, .172, -.020], [1.350, .232, .194, -.012]];
  const at = (v) => { const x = v * (knots.length - 1), i = Math.min(knots.length - 2, Math.floor(x)), t = x - i, p = (k) => knots[Math.max(0, Math.min(knots.length - 1, i + k))]; return knots[0].map((_, n) => { const [a, b, c, d] = [p(-1)[n], p(0)[n], p(1)[n], p(2)[n]]; return b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))); }); };
  for (let i = 0; i <= H; i++) for (let j = 0; j <= U; j++) {
    const v = i / H, [y, rx, rz, cz] = at(v), open = .70 * smoothstep(v, .15, .27) * (1 - smoothstep(v, .50, .66)), a = lerp(open, 2 * Math.PI - open, j / U), loose = smoothstep(v, .3, 1);
    const fold = 1 + loose * (.030 * Math.sin(a * 7 + 5 * v) + .016 * Math.sin(a * 15 - 4 * v)), hem = -.05 * smoothstep(v, .7, 1) * (.5 + .5 * Math.cos(a)) - .012 * loose * Math.sin(a * 5);
    pos.push(rx * fold * Math.sin(a), y + hem, cz + rz * fold * Math.cos(a)); uv.push(j / U * .9, v * .5);
    if (i && j) { const k = i * (U + 1) + j; idx.push(k - U - 2, k - 1, k - U - 1, k - U - 1, k - 1, k); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const mesh = new T.Mesh(g, look('linen2')); mesh.castShadow = mesh.receiveShadow = true; return { scarf: mesh };
}
const meshEach = (object, fn) => object.traverse(o => { if (o.isMesh) fn(o); });
const stagesFor = (model, ephod) => DON[model === 'ysash' ? 'sash' : model === 'ephod' && ephod === 'vest' ? 'vest' : model] ?? [];
const progressOf = (options, model) => clamp(options.don?.[model] ?? 1);

export function dressParts(options = {}) {
  const models = [...new Set(['body', ...(options.wear ?? [])])];
  if (options.ephod === 'vest' && models.includes('ephod')) models.push('vest');
  if (options.parts?.['body.body'] === 0) models.splice(models.indexOf('body'), 1);
  const covered = {};
  for (const [inner, outer] of [['sash', 'robe'], ['trousers', 'tunic'], ['trousers', 'check']]) {
    if (!models.includes(inner) || !models.includes(outer)) continue;
    const p = donPart(options, outer, outer).p;
    covered[inner] = { outer, p };
  }
  return { models, covered };
}

export function donPart(options, model, name) {
  if (model === 'ephod' && name === 'apron' && options.ephod === 'vest') return { mode: 'set', p: 0 };
  const source = model === 'vest' && options.ephod === 'vest' && options.don?.vest == null ? 'ephod' :
    model === 'bells' && options.don?.bells == null && options.don?.robe != null ? 'robe' : model;
  const stages = stagesFor(source, options.ephod);
  const total = stages.reduce((sum, stage) => sum + stage[2], 0);
  let elapsed = progressOf(options, source) * total;
  let result = { mode: 'set', p: 1 };
  for (const [names, mode, seconds] of stages) {
    if (names.includes(name) || names.includes('stones') && /^(stone|name)\d+$/.test(name)) {
      result = { mode, p: clamp(elapsed / seconds) };
      break;
    }
    elapsed -= seconds;
  }
  if (model === 'bells' && source === 'bells') result = { mode: 'pop', p: progressOf(options, 'bells') };
  const part = options.parts?.[model + '.' + name];
  if (Array.isArray(part)) result = { mode: part[0], p: clamp(part[1]) };
  else if (typeof part === 'number') result = { mode: result.mode, p: clamp(part) };
  return result;
}

// 頭髮和鬍子直接長在人台的頭上：著色時換顏色，頂點往外推一點。長度、顏色由 uHair 決定。
const HAIR = `float hairMask(vec3 p,float on){float line=mix(1.615,1.738,smoothstep(-.035,.075,p.z));return on*smoothstep(line,line+.012,p.y);}
float beardMask(vec3 p,float on){float x=abs(p.x),top=1.633+.062*smoothstep(.040,.074,x);return on*smoothstep(top,top-.013,p.y)*smoothstep(-.022,.004,p.z)*smoothstep(1.545,1.578,p.y);}
`;
function skinMaterial() {
  const m = paint(new T.MeshStandardMaterial({ color: '#7d5138', roughness: .95 })), inner = m.onBeforeCompile;
  const u = m.userData.hair = { uHair: { value: new T.Vector3() }, uHairColor: { value: new T.Color('#2b1d14') } };   // x 頭髮、y 鬍子、z 鬍子多長
  m.onBeforeCompile = shader => {
    inner(shader);
    Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uHair;\n' + HAIR)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
{float h=hairMask(position,uHair.x),b=beardMask(position,uHair.y);transformed+=normal*(h*.007+b*(.006+.010*uHair.z));float chin=b*smoothstep(1.628,1.585,position.y)*smoothstep(.0,.05,position.z);transformed.y-=chin*(.014+.062*uHair.z);transformed.z+=chin*.016*uHair.z;transformed.x*=1.-.22*chin*uHair.z;}`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uHair;uniform vec3 uHairColor;\n' + HAIR)
      .replace('#include <roughnessmap_fragment>', '{float k=max(hairMask(vObj,uHair.x),beardMask(vObj,uHair.y));float strand=.72+.5*fbm(vec3(vObj.x*260.,vObj.y*34.,vObj.z*260.));diffuseColor.rgb=mix(diffuseColor.rgb,uHairColor*strand,k);}\n#include <roughnessmap_fragment>');
  };
  m.customProgramCacheKey = () => 'skin-hair';
  return m;
}

function applyPart(object, mode, p, center) {
  object.visible = p > 0;
  if (!object.visible) return;
  const q = ease(p), bounds = object.userData.bounds;
  if (mode === 'down' || mode === 'up') object.position.y = (mode === 'down' ? .05 : -.05) * (1 - q);
  if (mode === 'set') {
    const back = (1 - p) ** 3;
    object.scale.setScalar(1 - .1 * back);
    object.position.addScaledVector(center ?? bounds.getCenter(new T.Vector3()), .1 * back);
    object.position.y += .03 * back;
    object.position.z += .22 * back;
  }
  meshEach(object, mesh => {
    mesh.castShadow = mesh.userData.wearShadow && p === 1;
    mesh.material.userData.reveal?.set(p === 1 ? 0 : ({ down: 1, up: 2, wrap: 3 }[mode] ?? 0), q, bounds.max.y, bounds.min.y);
  });
}

export function createCast({ base = './', look, parent, compile = async () => {} }) {
  const people = new Map(), geometries = new Set(), textures = new Set();
  let disposed = false;
  // loadParts 共用原檔的幾何，每個物件重新取得材質才能獨立穿衣。
  function person(name, hi) {
    const key = name + ':' + !!hi;
    if (people.has(key)) return people.get(key);
    const root = new T.Group(), models = new Map(), pending = new Map(), materials = new Set();
    root.visible = false;
    parent.add(root);
    const fig = { root, models, pending, materials, rig: createRig() };
    people.set(key, fig);
    return fig;
  }

  function load(fig, model, hi) {
    if (fig.pending.has(model)) return fig.pending.get(model);
    const file = model === 'ysash' ? 'sash' : model === 'bells' ? 'hang' : model;
    const newLook = name => {
      const material = look(model === 'ysash' && name.replace(/^f_/, '') === 'sash' ? 'ysash' : name);
      material.name = name;
      material.userData.originalColor = material.color.clone();
      fig.materials.add(material);
      for (const v of Object.values(material)) if (v?.isTexture) textures.add(v);
      return material;
    };
    const promise = (async () => {
      let parts = model === 'scarf' ? scarfParts(newLook) : await loadParts(base + 'models/' + (hi ? '' : 'lo/') + file + '.glb', newLook);
      if (model === 'bells') parts = hanging(parts); else skinParts(parts, model, fig.rig.skeleton);
      const group = new T.Group(), seen = new Set();
      for (const object of Object.values(parts)) {
        const replacements = new Map();
        meshEach(object, mesh => {
          geometries.add(mesh.geometry);
          if (seen.has(mesh.material)) {
            if (!replacements.has(mesh.material)) replacements.set(mesh.material, newLook(mesh.material.name));
            mesh.material = replacements.get(mesh.material);
          }
          mesh.userData.wearShadow = mesh.castShadow;
        });
        meshEach(object, mesh => seen.add(mesh.material));
        object.userData.bounds = new T.Box3().setFromObject(object);
        group.add(object);
      }
      if (model === 'breast') group.userData.hinge = hingeOf(parts.cloth);
      const deadline = performance.now() + 5000;
      while (!disposed && performance.now() < deadline && [...seen].some(m => [m.map, m.bumpMap, m.metalnessMap].some(t => t && !t.image))) {
        await new Promise(resolve => setTimeout(resolve, 40));
      }
      if (disposed) {
        group.traverse(o => { if (o.isInstancedMesh) o.dispose(); });
        for (const m of fig.materials) m.dispose();
        for (const g of geometries) g.dispose();
        for (const t of textures) t.dispose();
        return;
      }
      group.userData.center = new T.Box3().setFromObject(group).getCenter(new T.Vector3());
      group.visible = false;
      // 先在背景編好著色程式再放上台，不然第一次出現時整個畫面會停住好幾秒
      if (model === 'body') {
        const bodies = [];
        meshEach(group, mesh => {
          mesh.userData.wood = mesh.material;
          mesh.userData.skin = skinMaterial();
          mesh.userData.skin.userData.originalColor = mesh.userData.skin.color.clone();
          fig.materials.add(mesh.userData.skin);
          bodies.push(mesh);
        });
        for (const mesh of bodies) mesh.material = mesh.userData.skin;
        await compile(group);
        for (const mesh of bodies) mesh.material = mesh.userData.wood;
      }
      await compile(group);
      if (disposed) return;
      fig.root.add(group);
      fig.models.set(model, { group, parts });
    })().catch(error => { fig.pending.delete(model); throw error; });
    fig.pending.set(model, promise);
    return promise;
  }

  function ensure(name, options) {
    const fig = person(name, options.hi);
    return dressParts(options).models.filter(model => !fig.models.has(model)).map(model => load(fig, model, options.hi));
  }
  function begin() { for (const fig of people.values()) fig.root.visible = false; }
  function put(name, options = {}) {
    const fig = person(name, options.hi), { root, models } = fig;
    const plan = dressParts(options), at = options.at ?? [0, 0], walk = options.walk ?? 0, phase = 2 * Math.PI * walk / .55;
    const fade = clamp(options.fade ?? 1);
    root.visible = fade > 0;
    root.position.set(at[0], (at.length === 3 ? at[1] : 0) + .015 * (1 - Math.cos(phase)) / 2, at.at(-1));
    root.rotation.set((options.lean ?? 0) * RAD, ((options.face ?? 0) + (options.turn ?? 0)) * RAD, Math.sin(phase) * RAD, 'YXZ');
    root.updateMatrixWorld(true);
    fig.rig.pose(options.skin ? options : null, root.matrixWorld);   // 木頭衣架不動
    const shade = .2 + .8 * fade;
    const covered = ['crown', 'cap', 'scarf'].some(model => plan.models.includes(model) && (options.don?.[model] ?? 1) > 0);
    for (const [model, { group, parts }] of models) {
      const cover = plan.covered[model];
      group.visible = plan.models.includes(model) && (!cover || cover.p < 1);
      if (!group.visible) continue;
      for (const [part, object] of Object.entries(parts)) {
        object.position.set(0, 0, (model === 'sash' || model === 'ysash') && plan.models.includes('check') ? .005 : 0);
        object.rotation.set(0, 0, 0);
        object.scale.setScalar(1);
        meshEach(object, mesh => {
          const m = mesh.material;
          mesh.castShadow = mesh.userData.wearShadow;
          m.userData.reveal?.set(0, 1);
          m.color.copy(m.userData.originalColor);
          if (model === 'body' && options.skin) {
            mesh.material = mesh.userData.skin;
            const { uHair, uHairColor } = mesh.material.userData.hair;
            uHair.value.set(covered ? 0 : 1, options.beard === false ? 0 : 1, options.old ? 1 : .15);
            uHairColor.value.set(options.old ? '#b9b2a4' : '#2b1d14').multiplyScalar(shade);
          } else if (model === 'body' && mesh.userData.wood) mesh.material = mesh.userData.wood;
          mesh.material.color.copy(mesh.material.userData.originalColor);
          if ((model === 'tunic' || model === 'cap') && options.tint) mesh.material.color.set(options.tint);
          if (model === 'scarf') mesh.material.color.set(options.scarf ?? options.tint ?? '#8a765a');
          if (mesh.material.userData.weave) mesh.material.bumpScale = mesh.material.userData.weave * (options.hi ? 1 : .2);
        });
        const { mode, p } = donPart(options, model, part);
        applyPart(object, mode, p, Array.isArray(options.parts?.[model + '.' + part]) ? null : group.userData.center);   // 整件一起戴上時繞同一個中心，寶石才不會離開金槽
        if (model === 'bells') object.userData.hang(p, 12 * RAD * (options.bells ?? 0), walk / .9);
      }
      group.rotation.set(0, 0, 0);
      group.position.set(0, 0, 0);
      const swing = options.swing?.[model] ?? 0;
      if (swing) {
        const angle = swing * RAD, pivot = 1.48;
        group.rotation.x = angle;
        group.position.set(0, pivot * (1 - Math.cos(angle)), -pivot * Math.sin(angle));
      }
      if (cover && cover.p > 0) {
        const outer = models.get(cover.outer);
        if (outer) {
          const names = stagesFor(cover.outer, options.ephod)[0][0], box = new T.Box3();
          for (const name of names) if (outer.parts[name]) box.union(outer.parts[name].userData.bounds);
          meshEach(group, mesh => {
            mesh.castShadow = false;
            mesh.material.userData.reveal?.set(2, 1 - ease(cover.p), box.max.y + .03, box.min.y);
          });
        }
      }
    }
    openPocket(fig, clamp(options.pocket ?? 0));
    for (const { group } of models.values()) if (group.visible) meshEach(group, m => m.material.color.multiplyScalar(shade));
  }
  function dispose() {
    disposed = true;
    for (const fig of people.values()) {
      fig.root.removeFromParent();
      fig.root.traverse(o => { if (o.isInstancedMesh) o.dispose(); });
      for (const m of fig.materials) m.dispose();
      fig.rig.dispose();
    }
    for (const g of geometries) g.dispose();
    for (const t of textures) t.dispose();
    people.clear();
  }
  return { begin, put, ensure, dispose };
}
