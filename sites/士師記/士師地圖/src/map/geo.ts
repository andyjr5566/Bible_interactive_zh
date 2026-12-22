import frame from '../data/frame.json';

/** 世界座標以公里為單位：x 往東、z 往南、y 往上（高度誇大）。 */
export const FRAME = frame;
export const RELIEF = 3.4;
const HALF_W = frame.kmX / 2;
const HALF_H = frame.kmY / 2;

export interface Flat { x: number; z: number }

export function toFlat(lon: number, lat: number): Flat {
  return {
    x: ((lon - frame.west) / (frame.east - frame.west)) * frame.kmX - HALF_W,
    z: ((frame.north - lat) / (frame.north - frame.south)) * frame.kmY - HALF_H,
  };
}

/** 地面高度表：把 height.png 解成公尺，供頂點位移與標記貼地使用。 */
export class Ground {
  private constructor(readonly w: number, readonly h: number, readonly meters: Float32Array) {}

  static from(image: HTMLImageElement): Ground {
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext('2d', { willReadFrequently: true })!;
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    const meters = new Float32Array(canvas.width * canvas.height);
    for (let i = 0; i < meters.length; i++) meters[i] = data[i * 4]! * 256 + data[i * 4 + 1]! - 1000;
    return new Ground(canvas.width, canvas.height, meters);
  }

  /** 世界座標的高度（公里，已誇大）。 */
  at(x: number, z: number): number {
    const u = Math.min(Math.max(((x + HALF_W) / frame.kmX) * this.w - 0.5, 0), this.w - 1.001);
    const v = Math.min(Math.max(((z + HALF_H) / frame.kmY) * this.h - 0.5, 0), this.h - 1.001);
    const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j;
    const m = this.meters, w = this.w;
    const top = m[j * w + i]! * (1 - fu) + m[j * w + i + 1]! * fu;
    const low = m[(j + 1) * w + i]! * (1 - fu) + m[(j + 1) * w + i + 1]! * fu;
    return ((top * (1 - fv) + low * fv) / 1000) * RELIEF;
  }
}
