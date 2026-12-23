import * as T from 'three';
import { clamp, ease } from './kit.js';
import bellPositions from '../data/bells.json' with { type: 'json' };
const eachMesh = (object, fn) => object.traverse(o => { if (o.isMesh) fn(o); });

export function hanging(parts) {
  const group = new T.Group(), batches = [], dummy = new T.Object3D();
  const ordered = [...bellPositions].sort((a, b) => Math.abs(Math.atan2(a[1], a[3])) - Math.abs(Math.atan2(b[1], b[3])));
  for (const [name, type] of [['bell', 1], ['pom', 0]]) {
    const rows = ordered.map((row, index) => ({ row, index })).filter(({ row }) => row[0] === type);
    eachMesh(parts[name], source => {
      const mesh = new T.InstancedMesh(source.geometry, source.material, rows.length);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.frustumCulled = false;
      group.add(mesh);
      batches.push({ mesh, rows });
    });
  }
  group.userData.hang = (progress = 1, swing = 0, time = 0) => {
    for (const { mesh, rows } of batches) {
      rows.forEach(({ row: [, x, y, z, angle], index }, i) => {
        const scale = ease(clamp((progress - index / ordered.length * .75) / .25));
        dummy.position.set(x, y, z);
        const phase = time * 18 + index * .23;
        dummy.rotation.set(swing * Math.sin(phase), angle, swing * Math.cos(phase), 'YXZ');
        dummy.scale.setScalar(scale);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
  group.userData.hang();
  return { bells: group };
}

