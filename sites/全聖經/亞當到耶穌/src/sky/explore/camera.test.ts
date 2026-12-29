import { describe, expect, it } from 'vitest';
import { clamp, center, frame, overview, pose, zoom } from './camera';
import { mapToWorld, WORLD } from '../world';
import { Quaternion, Vector3 } from 'three';

const area = { width: 1440, height: 900, left: 20, right: 1020, top: 80, bottom: 820 };
const phone = { width: 390, height: 844, left: 12, right: 378, top: 70, bottom: 390 };

describe('鏡頭', () => {
  it('限制中心和倍率，直拿手機時以全高為準', () => {
    expect(clamp({ x: -300, y: 9000, scale: 50 }, area)).toEqual({ x: WORLD.left, y: WORLD.bottom, scale: 16 });
    expect(overview(phone).scale).toBeCloseTo(320 / 1760);
    expect(overview(area).scale).toBeCloseTo(740 / 1760);
  });

  it('縮放與雙指平移時，原本在指間的星跟著移動', () => {
    const view = { x: 500, y: 600, scale: 3 };
    const from = { x: 310, y: 290 }, to = { x: 390, y: 350 };
    const next = zoom(view, area, 10, from, to);
    const c = center(area);
    expect(next.scale).toBe(16);
    expect(next.x + (to.x - c.x) / next.scale).toBeCloseTo(view.x + (from.x - c.x) / view.scale);
    expect(next.y + (to.y - c.y) / next.scale).toBeCloseTo(view.y + (from.y - c.y) / view.scale);
  });

  it('把人物放在視窗剩下的空間，並保留邊距', () => {
    const view = frame([{ x: 600, y: 800 }, { x: 800, y: 900 }], phone, 9);
    expect(view).toEqual({ x: 700, y: 850, scale: 266 / 200 });
    expect(frame([view], phone, 9).scale).toBe(9);
    const camera = pose(view, phone);
    const p = mapToWorld(view.x, view.y).sub(new Vector3(...camera.position))
      .applyQuaternion(new Quaternion(...camera.quaternion).invert());
    const factor = phone.height / (-2 * p.z * Math.tan(camera.fov * Math.PI / 360));
    expect(phone.width / 2 + p.x * factor).toBeCloseTo(center(phone).x);
    expect(phone.height / 2 - p.y * factor).toBeCloseTo(center(phone).y);
  });
});
