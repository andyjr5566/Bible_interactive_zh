import * as T from 'three';

// 共用檢查器的附加指令，正式場景也能使用。沒有畫面上的入口。
let looking = null;
const names = new Set(['field', 'field2', 'field3', 'bowl', 'bowl-dent', 'flourbowl', 'tear', 'tearb', 'tearc', 'dish', 'saltdish', 'oiljar', 'honeyjar', 'dipper', 'oven', 'lid', 'griddle', 'pan', 'platter', 'cake', 'wafer', 'flat', 'flatq', 'puff', 'handful', 'ears', 'stalk', 'flour', 'salt', 'oil', 'scent', 'resin-dish', 'bread', 'cookware']);

function closeUp(W, c) {
  W.world.hide('court', 'cloud');
  if (looking.startsWith('field')) {
    W.world.light('dusk');
    W.field();
    const views = {
      field: [[52, 1.5, .1], [64, .8, 0], 48],
      field2: [[56, 1, 3.2], [60, .85, -1], 48],
      field3: [[48, 5, 6], [62, .3, -1], 49],
    };
    return { t: [-1, 1e6], from: views[looking], shade: [60, 0], ap: 0 };
  }
  const at = new T.Vector3(27, 0, 0);
  const box = new T.Box3();
  const put = (name, x = 0, y = 0, z = 0, i = 0) => {
    const o = W.prop(name, i);
    o.position.copy(at).add(new T.Vector3(x, y, z));
    o.updateMatrixWorld(true);
    box.expandByObject(o);
    return o;
  };
  if (['bowl', 'bowl-dent', 'flourbowl', 'flour', 'salt', 'oil', 'scent'].includes(looking)) {
    const dent = looking === 'bowl-dent';
    const { o } = W.bowl({ at, dent, tears: dent ? 0 : 6, oil: looking === 'oil' ? .5 : 1 });
    box.expandByObject(o);
    if (['flour', 'salt', 'oil', 'scent'].includes(looking)) {
      W.spray(looking, (i, t, n) => {
        const k = i / n, rising = looking === 'scent', stream = looking === 'oil';
        const y = .15 + .24 * k;
        const spread = stream ? .003 : rising ? .008 + k * .012 : .06 * k;
        const x = 27 + Math.sin(i * 17.4) * spread, z = Math.cos(i * 9.1) * spread;
        return [x, y, z, stream ? .004 : rising ? .012 + k * .025 : looking === 'salt' ? .0025 : .003, rising ? (1 - k) * .8 : .95, 0];
      }, c);
      box.expandByPoint(new T.Vector3(27, .39, 0));
    }
  } else if (looking === 'resin-dish') {
    put('dish');
    for (let i = 0; i < 9; i++) {
      const angle = i * 2.4, r = .012 * Math.sqrt(i);
      put(['tear', 'tearb', 'tearc'][i % 3], r * Math.cos(angle), .012, r * Math.sin(angle), i);
    }
  } else if (looking === 'bread') {
    const griddle = put('griddle');
    const top = new T.Box3().setFromObject(griddle).max.y;
    put('flat', 0, top, 0);
  } else if (looking === 'cookware') {
    put('griddle', -.34); put('pan', .34);
  } else put(looking);
  const center = box.getCenter(new T.Vector3());
  const size = box.getSize(new T.Vector3()), radius = Math.max(size.x, size.y, size.z);
  if (box.min.y < -.02 || radius < .06) W.world.hide('ground');
  const pos = center.clone().add(new T.Vector3(.8, .8, 1.4).normalize().multiplyScalar(Math.max(.19, radius * 2.2)));
  // 相機的近裁切面是 .1 公尺，小顆乳香用放大後的鏡頭檢視。
  const fov = radius < .07 ? 18 : 33;
  return { t: [-1, 1e6], from: [pos.toArray(), center.toArray(), fov], shade: [27, 0], ap: .15 };
}

function attach() {
  const inspector = window.__lev;
  if (!inspector || inspector.act !== 'grain' || inspector.look) return;
  looking = null;
  const seek = inspector.seek.bind(inspector), play = inspector.play.bind(inspector);
  inspector.seek = (...args) => { looking = null; return seek(...args); };
  inspector.play = (...args) => { looking = null; return play(...args); };
  inspector.look = (name) => {
    if (!inspector.W()) return;
    if (!names.has(name)) return [...names];
    looking = name;
    seek('a', .5);
    return name;
  };
}

export function inspectScene(scene) {
  return {
    ...scene,
    build(D) {
      const built = scene.build(D), shots = [...built.shots];
      return {
        ...built, shots,
        act(t, c, W, S) {
          attach();
          if (looking) {
            shots.splice(0, shots.length, closeUp(W, c));
          } else {
            if (shots[0] !== built.shots[0]) shots.splice(0, shots.length, ...built.shots);
            built.act(t, c, W, S);
          }
        },
        late(t, c, W, S) { if (!looking) built.late?.(t, c, W, S); },
      };
    },
  };
}
