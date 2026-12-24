import { OFFERING_BY_ID } from './offerings';
import type { Fact, OfferingId, Ref } from './types';

/**
 * 故事線：照利未記 1–9 章自己的順序分幕。
 * 每一幕上層是重點（任何人都看得懂），下層是可展開的細節。
 * 這裡的每一句話和其他資料一樣進資料閘門（registry.ts → data.test.ts）。
 */

const f = (text: string, status: Fact['status'], refs: Ref[] = [], q?: string): Fact => ({ text, status, refs, q });

export type SceneId =
  | 'intro' | OfferingId | 'manual' | 'ordination' | 'eighth' | 'review' | 'voices';

export type SceneGroup = 'start' | 'offerings' | 'priests' | 'end';

export interface Scene {
  id: SceneId;
  /** 進度列上的短名 */
  short: string;
  /** 經文範圍，給一般讀者看的寫法 */
  range: string;
  group: SceneGroup;
  /** 原型階段：還沒做好的幕顯示預告 */
  ready: boolean;
  /** 預告頁要列出：這一幕會放哪些東西 */
  plan?: string[];
}

export const GROUP_LABEL: Record<SceneGroup, string> = {
  start: '開場',
  offerings: '五種祭（利1:1–6:7）',
  priests: '祭司（利6:8–9章）',
  end: '收尾',
};

export const SCENES: Scene[] = [
  { id: 'intro', short: '開場', range: '出40・利1:1', group: 'start', ready: true },
  { id: 'burnt', short: '燔祭', range: '利1', group: 'offerings', ready: true },
  { id: 'grain', short: '素祭', range: '利2', group: 'offerings', ready: true },
  { id: 'peace', short: '平安祭', range: '利3', group: 'offerings', ready: true },
  { id: 'sin', short: '贖罪祭', range: '利4:1–5:13', group: 'offerings', ready: true },
  { id: 'guilt', short: '贖愆祭', range: '利5:14–6:7', group: 'offerings', ready: true },
  { id: 'manual', short: '給祭司的條例', range: '利6:8–7:38', group: 'priests', ready: true },
  { id: 'ordination', short: '承接聖職', range: '利8', group: 'priests', ready: true },
  { id: 'eighth', short: '第八天', range: '利9', group: 'priests', ready: true },
  { id: 'review', short: '複習', range: '利1–9', group: 'end', ready: true },
  { id: 'voices', short: '各家怎麼讀', range: '', group: 'end', ready: true },
];

export const SCENE_BY_ID = Object.fromEntries(SCENES.map((s) => [s.id, s])) as Record<SceneId, Scene>;

/* ================================================================== 開場 */

export const INTRO = {
  title: '會幕立起來以後',
  beats: [
    f('出埃及記最後，會幕立起來了。雲彩遮蓋會幕，耶和華的榮光充滿帳幕，連摩西都不能進去。', 'explicit',
      ['出40:34-35'], '摩西不能進會幕'),
    f('利未記第一句接著說：神從會幕裡呼叫摩西，要他告訴以色列人怎樣獻供物。', 'explicit',
      ['利1:1-2'], '耶和華從會幕中呼叫摩西'),
    f('1–7 章講百姓帶什麼來、怎麼獻；8–9 章講亞倫和他的兒子怎樣成為祭司，第一次在壇前供職。', 'synthesis',
      ['利1:2', '利8:1-2', '利9:1']),
    f('到第 9 章結尾，摩西、亞倫進入會幕，又出來為百姓祝福，耶和華的榮光就向眾民顯現。', 'explicit',
      ['利9:23'], '耶和華的榮光就向眾民顯現'),
  ],
  /** 「怎麼讀這個網站」 */
  howto: [
    '一幕講一件事，照利未記的順序往下走。上面是重點，下面可以展開細節。',
    '句子後面的「利1:3」可以點，會跳出和合本經文。',
    '沒有標記的句子，經文直接這樣寫。標了「綜合整理」的，是把幾節放在一起看出來的；標了「經文沒說」的，經文在那裡沒有交代。',
    '註釋家的不同讀法，全部集中在最後一幕「各家怎麼讀」。',
  ],
};

/** 開場的路線圖：1–9 章分成五段 */
export const ROADMAP: { range: string; title: string; text: string; scenes: SceneId[] }[] = [
  { range: '利1–3', title: '自願獻的祭', text: '經文說「若有人獻」，沒有規定一定要獻。', scenes: ['burnt', 'grain', 'peace'] },
  { range: '利4:1–6:7', title: '犯了錯要獻的祭', text: '誤犯了罪、或虧負了人，就「當」獻。', scenes: ['sin', 'guilt'] },
  { range: '利6:8–7:38', title: '給祭司的條例', text: '同樣五種祭再講一遍，這次是對亞倫和他的子孫說。', scenes: ['manual'] },
  { range: '利8', title: '七天承接聖職', text: '摩西為亞倫和他的兒子穿聖衣、膏抹、獻祭。', scenes: ['ordination'] },
  { range: '利9', title: '第八天', text: '亞倫第一次自己獻祭，榮光向眾民顯現。', scenes: ['eighth'] },
];

export const ROADMAP_FACTS: Fact[] = [
  f('自願獻的祭', 'explicit', ['利1:2'], '你們中間若有人獻供物給耶和華'),
  f('犯了錯要獻的祭', 'explicit', ['利4:3'], '就當為他所犯的罪'),
  f('給祭司的條例', 'explicit', ['利6:9'], '你要吩咐亞倫和他的子孫說'),
  f('七天承接聖職', 'explicit', ['利8:33'], '因為主叫你們七天承接聖職'),
  f('第八天', 'explicit', ['利9:1'], '到了第八天'),
];

/* ============================================================ 每種祭的重點 */

export type Lane = 'offerer' | 'priest' | 'unstated';

/** 「誰做什麼」兩線圖的一格 */
export interface LaneStep {
  who: Lane;
  label: string;
  fact: Fact;
}

export interface KeyCard {
  id: 'when' | 'bring' | 'who' | 'where';
  title: string;
  lines: Fact[];
}

export interface OfferingKeys {
  offering: OfferingId;
  /** 這一幕的經文範圍（讀經文用） */
  read: { ch: number; from: number; to: number; title: string }[];
  cards: KeyCard[];
  lanes?: { caption: string; steps: LaneStep[]; foot?: Fact };
}

export const OFFERING_KEYS: Partial<Record<OfferingId, OfferingKeys>> = {
  // 五種祭都改成滿版故事，文字在 src/acts/ 各幕的 notes.js
};

/** 給資料閘門：故事線新增的所有事實 */
export function storyFacts(): Fact[] {
  const out: Fact[] = [...INTRO.beats, ...ROADMAP_FACTS];
  for (const k of Object.values(OFFERING_KEYS)) {
    if (!k) continue;
    for (const c of k.cards) out.push(...c.lines);
    if (k.lanes) {
      out.push(...k.lanes.steps.map((s) => s.fact));
      if (k.lanes.foot) out.push(k.lanes.foot);
    }
  }
  return out;
}

/** 讀經文用：這一幕之前、之後的幕 */
export function neighbors(id: SceneId): { prev?: Scene; next?: Scene } {
  const i = SCENES.findIndex((s) => s.id === id);
  return { prev: SCENES[i - 1], next: SCENES[i + 1] };
}

export const offeringName = (id: OfferingId) => OFFERING_BY_ID[id].name;
