// e、f 段自己的小東西：營外柴堆的火。
import * as T from 'three';
import { rnd } from '../../film/kit.js';
import { makeFlames } from '../../film/flame.js';

const fires = new WeakMap();
/** 柴堆上的火：火舌沿著柴堆四周往上竄，不蓋住上面的布。燈光借 W.blaze 原有的那一盞（小一點，布才不會白成一團） */
export function bonfire(W, at, amt) {
  if (!fires.has(W)) { const f = makeFlames(W.world.set.parent); fires.set(W, f); W.onReset(() => f.hide()); }
  if (amt <= .01) return;
  // 那盞燈放在布的下面（往下挪），地上有火光，布頂不會白掉
  W.blaze(at.clone().setY(at.y - 1.1), .24 * amt);
  const flame = fires.get(W);
  for (let i = 0; i < 30; i++) {
    const a = (i / 30 + .02 * rnd(i, 3)) * Math.PI * 2, r = .82 + .28 * rnd(i, 4);
    const p = at.clone().add(new T.Vector3(1.12 * r * Math.cos(a), .12 + .34 * rnd(i, 6), .80 * r * Math.sin(a)));
    flame(p, amt * (.42 + .55 * rnd(i, 5) * rnd(i, 7) + .12 * rnd(i, 8)), i);
  }
}
