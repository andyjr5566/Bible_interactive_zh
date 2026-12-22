import { places, stories } from '../data';
import { TRIBES, type Beat, type Place, type Story, type TribeId } from '../data/types';
import { FRAME } from './geo';
import { spotOf, type Lamp, type MapScene, type Path, type Spot, type TribeLight, type View } from './MapScene';

const WIDTH = { near: 66, mid: 128, wide: 205, all: 0 } as const;
/** 只走幾公里的路，鏡頭要再靠近，不然線會被地名蓋住。 */
const SHORT_WALK = 17, CLOSE = 40;
/** 從但到別是巴，加上河東，全圖要看得到的四個角。 */
export const WHOLE: Spot[] = [spotOf(34.45, 33.42), spotOf(36.15, 33.42), spotOf(34.45, 31.05), spotOf(36.15, 31.05)];

/** 地圖範圍外的地方只用來指方向，收到圖框邊上。 */
export function spot(id: string): Spot {
  const p = places[id]!;
  const inset = 0.12;
  return spotOf(Math.min(FRAME.east - inset, Math.max(FRAME.west + inset, p.lon)), Math.min(FRAME.north - inset, Math.max(FRAME.south + inset, p.lat)));
}

const span = (values: number[]): number => Math.max(...values) - Math.min(...values);
const marked = (beat: Beat): string[] => beat.mark ?? [...new Set([...beat.at, ...(beat.own ?? []).flat(), ...(beat.foe ?? []).flat()])];

/** 有地名要標時用 marked；光只照在讀者正在讀的地方。 */
export interface Shot { view: View; lamps: Lamp[]; tribes: TribeLight; paths: Path[]; moon: number; places: Place[]; cold: Place[] }

export function homeShot(map: MapScene, visited: Set<string>): Shot {
  return {
    view: map.frameFor(WHOLE, 0), moon: 1.12, places: [], cold: [], paths: [],
    tribes: { came: [], absent: [], target: [], whole: false, dark: [] },
    lamps: stories.map((s) => ({ id: 'story-' + s.id, at: spot(s.lamp), radius: s.kind === 'minor' ? 15 : 27, power: visited.has(s.id) ? 0.85 : 0.5, tone: 'warm' })),
  };
}

export function beatShot(map: MapScene, story: Story, beat: Beat): Shot {
  const view = beat.view ?? 'mid';
  const list = marked(beat), cold = beat.cold ?? [];
  const spots = [...new Set([...beat.at, ...(view === 'near' || view === 'mid' ? list : [])])].filter((id) => places[id]!.mode !== 'off').map(spot);
  const walk = [...(beat.own ?? []), ...(beat.foe ?? [])].flat().map(spot);
  const close = view === 'near' && walk.length > 0 && Math.hypot(span(walk.map((s) => s.x)), span(walk.map((s) => s.z))) < SHORT_WALK;
  const lamps: Lamp[] = cold.map((id) => ({ id: 'cold-' + id, at: spot(id), radius: 13, power: 0.75, tone: 'cold' }));
  const main = beat.at[beat.at.length - 1]!;
  if (view !== 'all' && list.includes(main)) {
    const red = (beat.foe ?? []).some((path) => path[0] === main || path.at(-1) === main) && !beat.own;
    lamps.push({ id: 'main-' + main, at: spot(main), radius: close ? 30 : view === 'near' ? 44 : view === 'mid' ? 58 : 70, power: cold.includes(main) ? 0 : 1.15, tone: red ? 'red' : 'warm' });
    for (const id of list) if (id !== main && !cold.includes(id) && places[id]!.mode !== 'off') lamps.push({ id: 'side-' + id, at: spot(id), radius: 20, power: 0.42, tone: 'warm' });
  }
  if (beat.finale) for (const s of stories) if (s.trace) lamps.push({ id: 'trace-' + s.id, at: spot(s.trace.place), radius: 24, power: 0.7, tone: 'warm' });
  const paths: Path[] = [];
  for (const kind of ['own', 'foe'] as const) for (const path of beat[kind] ?? []) paths.push({ id: `${story.id}-${kind}-${path.join('>')}`, points: path.map(spot), kind });
  if (view === 'near') for (const id of beat.at) {
    const p = places[id]!;
    if (p.mode === 'area' && p.spreadKm <= 26) paths.push({ id: 'ring-' + id, kind: 'ring', points: ring(spot(id), p.spreadKm) });
  }
  return {
    view: view === 'all' ? map.frameFor(WHOLE, 0) : map.frameFor(spots, close ? CLOSE : WIDTH[view]),
    lamps, paths, moon: beat.whole ? 1.15 : view === 'all' ? 1.05 : 0.86,
    places: list.map((id) => places[id]!), cold: cold.map((id) => places[id]!),
    tribes: { came: beat.came ?? [], absent: beat.absent ?? [], target: beat.target ?? [], whole: beat.whole ?? false, dark: beat.whole ? [spot('jabesh-gilead')] : [] },
  };
}

function ring(center: Spot, km: number): Spot[] {
  return Array.from({ length: 40 }, (_, i) => ({ x: center.x + Math.cos((i / 40) * Math.PI * 2) * km, z: center.z + Math.sin((i / 40) * Math.PI * 2) * km }));
}

export const tribeSpot = (id: TribeId): Spot => { const [lon, lat] = (FRAME.tribeCenters as unknown as Record<TribeId, [number, number]>)[id]; return spotOf(lon, lat); };
export const tribeNames = TRIBES;
