// 營 → 繞城的路 → 營。位置是示意
import { road } from './scene.js';
import { smoothPath } from './path.js';
export const JOIN = -11.5;                                         // 從這裡走上繞城的路（在城門外、畫面左前方）
const j = road.at(JOIN), j2 = road.at(JOIN + 4), o1 = road.at(JOIN - 5), o2 = road.at(JOIN - 1.5);
const inPath = smoothPath([[-6, 66], [-18, 58], [-30, 60], [-37, 53], [-31, 46], [-26, 38], [-20.5, 28.5], [-14.5, 23.2], [j.x, j.z], [j2.x, j2.z]]), outPath = smoothPath([[o1.x, o1.z], [o2.x, o2.z], [-14.2, 21.6], [-20.5, 28.5], [-26, 38], [-31, 46], [-37, 53], [-30, 60], [-18, 58], [-6, 66]]);
export const IN = inPath.L - 4, LAP = road.L - 5, X = IN + LAP + outPath.L;
/** 出營、繞一圈、回營：0 是營裡，X 是回到營裡 */
export const oneLap = { at(s, off = 0) { if (s < 0 || s > X) return null; return s < IN ? inPath.at(s, off) : s < IN + LAP ? road.at(JOIN + s - IN, off) : outPath.at(s - IN - LAP, off); } };
/** 出營、一直繞：座標和 road 一樣，比 JOIN 小的還在來的路上 */
export const manyLaps = { at(s, off = 0) { return s >= JOIN ? road.at(s, off) : s < JOIN - IN ? null : inPath.at(IN + s - JOIN, off); } };
