export const TRIBES = {
  reuben: '流便', gad: '迦得', 'manasseh-e': '瑪拿西（河東）', judah: '猶大', simeon: '西緬',
  benjamin: '便雅憫', dan: '但', ephraim: '以法蓮', 'manasseh-w': '瑪拿西', issachar: '以薩迦',
  zebulun: '西布倫', asher: '亞設', naphtali: '拿弗他利',
} as const;
export type TribeId = keyof typeof TRIBES;

/** point：遺址大致可信；area：只知道在這一帶；region：一片地方；off：在地圖範圍外，只用來指方向。 */
export type PlaceMode = 'point' | 'area' | 'region' | 'off';

export interface Place {
  id: string;
  name: string;
  kind: string;
  refs: string[];
  mode: PlaceMode;
  lon: number;
  lat: number;
  /** 可信候選離採用位置最遠幾公里；point 是 0。 */
  spreadKm: number;
  note?: string;
}

/** text 必須是該節經文裡連續的一段，一字不改。 */
export interface Quote { ref: string; text: string }
/** as：經文用別的名字稱呼這個支派時，照經文寫，例如「瑪吉」「基列人」。 */
export interface TribeRef { tribe: TribeId; ref: string; as?: string }

export interface Beat {
  /** 這一步的小標題，九個字以內；整段故事的小標題連起來要看得出經過。 */
  head: string;
  /** 鏡頭看向的地點；一個以上時把它們都框進來。 */
  at: string[];
  view?: 'near' | 'mid' | 'wide' | 'all';
  /** 交代前因後果的白話說明，每一拍都有；經文接在它後面。 */
  say: string;
  quote?: Quote;
  /** 並排對照的另一節，例如第 20 章的求問旁邊放第 1 章的求問。 */
  echo?: Quote;
  /** 說明所根據的經節；沒有引經文時一定要寫。 */
  refs?: string[];
  /** 地名底下的小字，蓋過故事共用的那一份。 */
  gloss?: Record<string, string>;
  /** 在地圖上標出所有支派的名字。 */
  tribes?: boolean;
  /** 顯示「行惡、受壓、呼求、得救、太平」的順序。 */
  pattern?: boolean;
  /** 這一拍要標出名字的地點；沒寫就用 at。 */
  mark?: string[];
  /** 走過的路線，每條依序列出地點。own 是暖色；foe 是紅色，表示來攻打或逃跑的一方。 */
  own?: string[][];
  foe?: string[][];
  came?: TribeId[];
  absent?: TribeId[];
  target?: TribeId[];
  /** 冷色的點：還沒趕出去的城。 */
  cold?: string[];
  /** 便雅憫以外的支派都出兵。 */
  whole?: boolean;
  /** 這一拍講到 story.trace 的事；最後一拍點那個地點會回到這裡。 */
  trace?: boolean;
  /** 全書最後一拍：把每個 story.trace 的地點和發生的事列在地圖上。 */
  finale?: boolean;
}

/** 循環的一格。ref 是 null 表示這一次經文沒有寫。 */
export interface CycleCell { ref: string | null; note?: string }
export interface Cycle {
  evil: CycleCell; pressed: CycleCell; cry: CycleCell; raised: CycleCell; rest: CycleCell;
}

/** label 要讓沒讀過故事的人也看得懂，例如「百姓放聲大哭」。 */
export interface Trace { place: string; label: string; quote: Quote }

/** 全書分成四部分，標在章節列和首頁。 */
export interface Part { id: number; title: string; span: string; text: string }

export interface Story {
  id: string;
  order: number;
  part: number;
  title: string;
  /** 顯示用的章節，例如「6–8 章」。 */
  span: string;
  chapters: number[];
  kind: 'people' | 'judge' | 'minor' | 'war';
  /** 地圖上這盞燈放在哪個地點。 */
  lamp: string;
  /** 地點的白話說明，例如「耶斯列平原一帶」。 */
  where: string;
  /** 故事開頭先認識的人和詞，最多四個。 */
  who?: { name: string; text: string }[];
  /** 地名底下的小字：地點 id 對一句十二字以內的說明。 */
  gloss?: Record<string, string>;
  foe?: { name: string; ref: string };
  came?: TribeRef[];
  absent?: TribeRef[];
  cycle?: Cycle;
  trace?: Trace;
  /** 連到本專案另一個網站，path 是「群組/網站/」加直達網址。 */
  links?: { label: string; path: string }[];
  beats: Beat[];
}

export interface Entry { type: string; name: string; url: string }
