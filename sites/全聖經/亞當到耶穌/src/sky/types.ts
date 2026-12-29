// 星空的共同約定：故事內容、時間軸、鏡頭、three.js 畫面、介面都照這裡的型別接起來。
// 所有畫面都由「現在是第幾秒」算出來，所以可以隨時跳到任何地方。

/* ---------- 星圖：人物資料排成天上的位置 ---------- */

/** c 共同主線、m 馬太、l 路加、x 耶穌、t 支派和旁支、a 地上的燈（亞當到亞伯拉罕，和掛在他們旁邊的人）；h 是雅各連到各支派的線 */
export type LineKind = 'c' | 'm' | 'l' | 'x' | 't' | 'a';

export interface SkyStar {
  id: string;
  name: string;
  /** 星圖座標：寬 1920、高 1080，左上角是原點 */
  x: number;
  y: number;
  /** 大小，1 是主線上的人 */
  k: number;
  line: LineKind;
  /** 主線的星：在弧線上的位置 0–1 */
  u?: number;
  /** 支派或旁支的名稱 */
  tag?: string;
  /** 經文沒有寫父母，只有星、沒有連線 */
  loose?: boolean;
  /** 屬於哪一群（SkyPlace.id）；主線上的人沒有 */
  place?: string;
}

/** dashed：經文只說是後裔，沒有寫代數 */
export interface SkyLink { a: string; b: string; line: LineKind | 'h'; dashed?: boolean }

/** 一群人住的那塊天（或地）：一個支派、某人的家人、同時代的人 */
export interface SkyPlace {
  id: string;
  name: string;
  x: number;
  y: number;
  r: number;
  /** 這一群掛在主線的哪一個人旁邊 */
  anchor: string;
  ids: string[];
}

/** 名單：故事裡用這些名字一次點亮一群人 */
export type GroupKey =
  | 'common'    // 以撒到大衛
  | 'gold'      // 所羅門到耶哥尼雅（馬太）
  | 'cyan'      // 拿單到尼利（路加）
  | 'middle'    // 撒拉鐵、所羅巴伯
  | 'goldLate'  // 所羅巴伯之後，馬太
  | 'cyanLate'  // 所羅巴伯之後，路加
  | 'sons'      // 雅各的兒子（支派的頭一顆星）
  | 'tribes'
  | 'seventy'
  | 'twelve'
  | 'judah'
  | 'later';

export interface SkyMap {
  stars: Map<string, SkyStar>;
  links: SkyLink[];
  groups: Record<GroupKey, string[]>;
  /** 亞當到亞伯蘭，二十代，照順序 */
  ancestors: { id: string; name: string }[];
  joseph: string;
  jesus: string;
  /** 支派名字寫在天上的位置 */
  tribes: { name: string; x: number; y: number; r: number }[];
  /** 所有主線以外的人，一群一群；每個人只在一群裡 */
  places: SkyPlace[];
}

/* ---------- 鏡頭 ---------- */

/**
 * 世界座標（公尺）：亞伯蘭的帳棚在 (0, 0, -15)，門朝 +z；平常的眼睛在 (0, 1.7, 0) 看 -z。
 * 祖先的燈沿著 +z 往後排，亞當最遠。
 * 星圖是一個大平面，離眼睛 1300，抬頭 38 度、往右 30.7 度的地方，讓「以撒」正好在帳棚上方。
 */
export interface GroundFrame { kind: 'ground'; eye: [number, number, number]; yaw: number; pitch: number; fov?: number }
/** 正對星圖平面。x、y 是畫面中央；w、h 是至少要看得到的範圍（星圖座標）；roll 是鏡頭轉的角度（度） */
export interface SkyFrame { kind: 'sky'; x: number; y: number; w: number; h: number; roll?: number }
export type Frame = GroundFrame | SkyFrame;
/** wide 給橫的畫面，tall 給直拿的手機；沒寫 tall 就用 wide */
export interface Framing { wide: Frame; tall?: Frame; low?: Frame }

export interface ShotPath {
  /** road：跟著一盞一盞的燈走；其他是跟著星線走 */
  on: 'road' | 'common' | 'gold' | 'cyan';
  /** 名單裡的第幾個（可以是小數），從哪裡走到哪裡 */
  from: number;
  to: number;
  /** 鏡頭開始後第幾秒起步、走幾秒；不寫就走滿整個鏡頭 */
  at?: number;
  over?: number;
}

export interface Shot {
  frame: Framing;
  /** 鏡頭停著的時候，慢慢推到這裡 */
  drift?: Framing;
  /** 沿路移動。road 會用 frame 的 eye 當作「離燈多遠」；星線會用 frame 的 w、h、roll */
  path?: ShotPath;
  /** glide：從上一個鏡頭滑過來；dark：先暗下去再亮起來；cut：直接換 */
  via?: 'glide' | 'dark' | 'cut';
  /** 滑過來花幾秒 */
  over?: number;
  /** 這一句開始後第幾秒才換 */
  at?: number;
}

/* ---------- 場面的數值：每一項都是 0–1，只有 lamps 是盞數 ---------- */

export interface FilmLevels extends Levels {
  maryBeam: number;
  maryGlow: number;
  egypt: number;
  reunion: number;
  morning: number;
  reverse: number;
  hideChart: number;
  nations: number;
  blessing: number;
  rise: number;
  withdraw: number;
}
export interface Levels {
  /** 沒有名字的星出現多少 */
  density: number;
  /** 沒有名字的星有多亮 */
  shine: number;
  /** 銀河 */
  band: number;
  /** 東邊地平線的黎明 */
  dawn: number;
  /** 帳棚、地面、祖先的燈這一層 */
  ground: number;
  /** 帳棚裡的燈 */
  fire: number;
  /** 站在外面的亞伯蘭 */
  man: number;
  /** 帳棚裡坐著的人 */
  sit: number;
  /** 帳棚裡抱著嬰孩的人 */
  birth: number;
  /** 祖先的燈亮到第幾盞（0–20，可以是小數） */
  lamps: number;
  /** 挪亞那一幕：別的燈暗下去、地面變成水，只剩一家八口的燈 */
  ark: number;
  /** 滿天的星聚成一句話 */
  gather: number;
  /** 主線、金線、青線、旁支的亮度 */
  common: number;
  gold: number;
  cyan: number;
  tribes: number;
  /** 大衛亮一下 */
  david: number;
  /** 帳棚連到以撒的光 */
  beam: number;
  /** 整個畫面的明暗，1 是正常 */
  light: number;
}
export type LevelKey = keyof FilmLevels;
/** 直接寫數字＝一秒半內變過去；要別的時間就寫 to、over、at；一句裡變好幾次就寫成陣列 */
export type LevelCue = number | { to: number; over?: number; at?: number; ease?: 'soft' | 'steady' };

/** 點亮星星：who 是人物編號或名單；一個接一個就寫 step */
export interface LightCue { who: string | GroupKey; at?: number; step?: number; generations?: number }

/** 線的名字。near 是希望靠近的那一代；直拿手機很窄，改放在 tall 那一代的名字的位置 */
export interface SkyTag { text: string; near: string; tall?: string; tone: 'gold' | 'cyan' }

/** 畫面上的大字 */
export interface Big {
  text?: string;
  ref?: string;
  /** 這一幕的標題 */
  title?: boolean;
  /** 由星星排成（配合 gather），不另外用文字畫 */
  stars?: boolean;
  place?: 'right' | 'left' | 'center';
  spoken?: boolean;
  at?: number;
}

/* ---------- 故事 ---------- */

export interface Beat {
  /** 旁白，也是字幕 */
  say: string;
  /** 會唸錯的字換個寫法，只給錄音用 */
  voice?: string;
  /** 說話前、說話後的停頓（秒） */
  lead?: number;
  rest?: number;
  shot?: Shot | Shot[];
  set?: Partial<Record<LevelKey, LevelCue | LevelCue[]>>;
  light?: LightCue[];
  /** 從這一句起，天上寫出哪些名字（人物編號或名單）；不寫就照舊 */
  names?: (string | GroupKey)[];
  /** 掛在某顆星旁邊的小標，例如「馬太」「路加」；和 names 一起換 */
  tags?: SkyTag[];
  /** null 是收掉大字 */
  big?: Big | Big[] | null;
  amb?: Record<string, number>;
  music?: number | Exclude<LevelCue, number>[];
  /** 說完停下來等讀者 */
}

export interface Part { id: number; title: string; ref: string; beats: Beat[]; more?: string }

/** 每一句錄音的長度；還沒錄就用字數估 */
export type Durations = Record<string, { seconds: number; text: string }>;

/* ---------- 排好的時間軸 ---------- */

export interface FilmShot extends Shot { at: number; until: number; via: 'glide' | 'dark' | 'cut'; over: number }
export interface LevelKeyframe { at: number; over: number; to: number; ease: 'soft' | 'steady' }
export interface FilmBig extends Big { at: number; until: number; phraseTimes?: number[] }
export interface FilmVoice { id: string; at: number; seconds: number; until: number; text: string }
export interface FilmPart { id: number; title: string; ref: string; from: number; to: number; more?: string }

export interface Film {
  parts: FilmPart[];
  voices: FilmVoice[];
  shots: FilmShot[];
  levels: Record<LevelKey, LevelKeyframe[]>;
  bigs: FilmBig[];
  ambs: { at: number; mix: Record<string, number> }[];
  musics: { at: number; level: number; over?: number }[];
  /** 每個人的星在第幾秒亮起來；不在裡面的還沒亮 */
  born: Map<string, number>;
  /** 每個時段要寫出名字的人 */
  names: { at: number; ids: string[]; tags: SkyTag[] }[];
  end: number;
}

/* ---------- 和畫布互換 ---------- */

export interface SkyView {
  /**
   * explore：直接到可以操作的星空，不放封面和故事。
   * settle：鏡頭馬上就位、不滑過去，緊接著就能拿 positions()。
   */
  show(start?: { personId?: string | null; explore?: boolean; settle?: boolean }): void;
  hide(): void;
  /** 選著的人；故事還在播就是 null */
  selected(): string | null;
  /** 看得見的星現在在畫面的哪裡（畫面座標，CSS 像素） */
  positions(): Map<string, { x: number; y: number }>;
}

/* ---------- 每一格要給畫面的東西 ---------- */

export interface CameraPose {
  position: [number, number, number];
  quaternion: [number, number, number, number];
  /** 垂直視角（度） */
  fov: number;
}

export interface FrameState {
  /** 故事的第幾秒 */
  t: number;
  /** 真實時間（秒）：只給星星閃爍、火光晃動用；故事暫停時也照走 */
  clock: number;
  camera: CameraPose;
  levels: Levels & Partial<FilmLevels>;
  /** 0 是故事，1 是讀者自己操作的星空：每個人都亮、下面是地上的燈；中間是兩者交替 */
  explore: number;
}

/* ---------- 讀者自己操作的星空 ---------- */

/** up：往上一路連到亞當；route：兩個人之間的路 */
export type RelationKind = 'up' | 'parent' | 'child' | 'spouse' | 'sibling' | 'kin' | 'descends' | 'route';

/** 和某個人有直接關係的人。word 是「他是那個人的什麼人」：父親、妻子、女兒、母舅…… */
export interface Relative { id: string; kind: RelationKind; word: string }

/** 點了一個人（或兩個人）以後，誰亮、哪些線亮；沒列到的人退到背景 */
export interface Focus {
  ids: string[];
  stars: Map<string, number>;
  links: { a: string; b: string; kind: RelationKind }[];
}

/** 名字、數字標在畫面上的哪裡 */
export interface Anchor { x: number; y: number; depth: number; visible: boolean }

export interface Stage {
  /** 換一份時間軸時呼叫一次，把每顆星亮起來的時間交給顯示卡 */
  setFilm(film: Film): void;
  /** 要用星星排成的字；null 收掉。lines 一行一個字串，橫排 */
  setWords(lines: string[] | null, ending?: boolean): Promise<void>;
  resize(width: number, height: number): void;
  draw(state: FrameState): void;
  /** 操作星空時誰亮誰暗；null 是都一樣亮。換人時自己平順地變 */
  setFocus(focus: Focus | null): void;
  /** 滑鼠停在哪顆星上 */
  setHover(id: string | null): void;
  /** 人物星（星圖）在畫面上的位置，draw 之後才準 */
  star(id: string): Anchor;
  /** 第幾盞祖先的燈（0 是亞當） */
  lamp(index: number): Anchor;
  dispose(): void;
}
