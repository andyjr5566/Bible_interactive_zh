import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { weights, createRig, NAMES } from '../src/story/rig.js';

test('每一點的權重合計是 1，左右對稱', () => {
  for (const kind of ['body', 'sleeve', 'vest']) for (let y = 0; y < 1.8; y += .05) for (let x = -.4; x < .41; x += .04) {
    const w = weights(x, y, 0, kind); assert.ok(w.length && w.length <= 4); assert.ok(Math.abs(w.reduce((a, q) => a + q[1], 0) - 1) < 1e-6);
  }
  assert.equal(NAMES[weights(.39, .81, .07)[0][0]], 'f0bL'); assert.equal(NAMES[weights(-.39, .81, .07)[0][0]], 'f0bR');
});
test('手會到指定的地方', () => {
  const rig = createRig(), m = new T.Matrix4().makeRotationY(1.2).setPosition(2, 0, 1);
  for (const side of ['l', 'r']) for (const p of (side === "l" ? [[.1, 1.1, .28], [.02, 1.2, .25], [.2, 1.3, .3]] : [[-.1, 1.1, .28], [-.02, 1.2, .25], [-.2, 1.3, .3]])) {
    const at = new T.Vector3(...p).applyMatrix4(m), dir = new T.Vector3(0, -.3, 1).normalize().transformDirection(m);
    rig.pose({ [side]: { at: at.toArray(), dir: dir.toArray() } }, m);
    const wrist = new T.Vector3().setFromMatrixPosition(rig.bones[side === 'l' ? 'handL' : 'handR'].matrixWorld).applyMatrix4(m);
    assert.ok(wrist.distanceTo(at.clone().addScaledVector(dir, -.078)) < .006, side + p + ' ' + wrist.distanceTo(at));
  }
});
