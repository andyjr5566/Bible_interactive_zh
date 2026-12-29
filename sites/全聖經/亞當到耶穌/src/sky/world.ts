import { Euler, Matrix4, Quaternion, Vector3 } from 'three';

// 場景裡的東西放在哪裡（公尺）。鏡頭和畫面都從這裡拿，不要各算各的。

const RAD = Math.PI / 180;

/** 平常的眼睛 */
export const EYE = new Vector3(0, 1.7, 0);
/** 帳棚：圖的底邊在地面，寬 7.2（圖是 1536×1024，地面線在圖高的 0.925） */
export const TENT = { x: 0, z: -15, width: 7.2, imageWidth: 1536, imageHeight: 1024, groundLine: 0.925 };
/** 坐著、抱嬰孩那兩張只有帳棚開口那一塊，疊在帳棚圖的這個位置（畫素） */
export const INSET = { x: 400, y: 340, width: 720, height: 620 };
/** 油燈的火焰在帳棚圖上的位置（畫素） */
export const FLAME = { x: 864, y: 835 };
/** 站著的亞伯蘭：圖是 350×564，腳底在圖高的 0.89 */
export const MAN = { x: -2.1, z: -9.2, height: 2.25, imageWidth: 350, imageHeight: 564, groundLine: 0.89 };

/** 祖先的燈：0 是亞當（最遠），19 是亞伯蘭（帳棚前面） */
export const LAMP_COUNT = 20;
export const LAMP_SPACING = 7;
export function roadPoint(index: number, out = new Vector3()): Vector3 {
  const back = LAMP_COUNT - 1 - index;
  const sway = Math.min(1, Math.max(0, back / 3));
  return out.set(Math.sin(index * 0.92 + 0.6) * 3.6 * sway * sway * (3 - 2 * sway) + 1.3 * (1 - sway), 0, -12 + back * LAMP_SPACING);
}

/** 星圖平面：1920×1080 的星圖，每單位 1 公尺，離眼睛 1300，抬頭 38 度、往右 30.7 度 */
export const MAP = { width: 1920, height: 1080, distance: 1300, pitch: 38, yaw: 30.7 };
export const SKY_QUATERNION = new Quaternion().setFromEuler(new Euler(MAP.pitch * RAD, -MAP.yaw * RAD, 0, 'YXZ'));
export const SKY_MATRIX = new Matrix4().compose(EYE, SKY_QUATERNION, new Vector3(1, 1, 1));

/** 星圖座標 → 世界座標。lift 是離開平面、往眼睛靠近多少 */
export function mapToWorld(x: number, y: number, lift = 0, out = new Vector3()): Vector3 {
  return out.set(x - MAP.width / 2, MAP.height / 2 - y, -MAP.distance + lift).applyMatrix4(SKY_MATRIX);
}

/** 垂直視角：橫的畫面 45 度，直拿放大到 62 度，中間平順地變 */
export function fovFor(aspect: number): number {
  const t = Math.min(1, Math.max(0, (1.25 - aspect) / 0.7));
  return 45 + 17 * t * t * (3 - 2 * t);
}
/** 直拿手機用 tall 的鏡位 */
export const isTall = (aspect: number): boolean => aspect < 0.85;

/** 顏色（sRGB 0–255） */
export const COLORS = {
  common: [255, 240, 208], matthew: [255, 190, 84], luke: [112, 224, 240], jesus: [255, 250, 232],
  side: [196, 214, 255], lamp: [255, 170, 80], gold: [255, 226, 160],
} as const;
