import * as T from 'three';
const RAD = Math.PI / 180;
const eachMesh = (object, fn) => object.traverse(o => { if (o.isMesh) fn(o); });

// 胸牌疊成兩層，上面開口。前面那層繞著下緣往前打開，看得到裡面。
const FRONT = /^(cloth|setting|stone\d+|name\d+)$/;
export function hingeOf(cloth) {
  const low = cloth.userData.bounds.min.y + .006, v = new T.Vector3(), sum = new T.Vector3();
  let n = 0;
  eachMesh(cloth, mesh => {
    const p = mesh.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) if (v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld).y < low) { sum.add(v); n++; }
  });
  return sum.divideScalar(n);
}
export function openPocket(fig, amount) {
  const breast = fig.models.get('breast');
  if (!breast) return;
  const { hinge } = breast.group.userData, a = amount * 9 * RAD;
  eachMesh(breast.parts.back, m => { m.material.color.copy(m.material.userData.originalColor).multiplyScalar(1 - .8 * amount); });   // 夾層裡面是暗的
  for (const [name, o] of Object.entries(breast.parts)) if (FRONT.test(name)) {
    o.rotation.x = a;
    if (a) o.position.set(0, hinge.y - hinge.y * Math.cos(a) + hinge.z * Math.sin(a), hinge.z - hinge.y * Math.sin(a) - hinge.z * Math.cos(a));
  }
}

