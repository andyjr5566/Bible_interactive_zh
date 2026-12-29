import type { Frame, Framing, GroundFrame, Part, Shot, SkyFrame } from '../types';

// 樣張先做第一到第四幕、第六幕。經文只用和合本原句；每一句旁白和大字由 scripts/check-sky-story.mjs 逐字對過。
const ground = (x: number, y: number, z: number, pitch: number, yaw = 0): GroundFrame => ({ kind: 'ground', eye: [x, y, z], yaw, pitch });
const sky = (x: number, y: number, w: number, h: number, roll = 0): SkyFrame => ({ kind: 'sky', x, y, w, h, roll });
const f = (wide: Frame, tall?: Frame): Framing => (tall ? { wide, tall } : { wide });

// 常用的鏡位
const FAR = f(ground(0, 1.6, 18, 8.5), ground(0, 1.6, 22, 9));
const TENT = f(ground(0, 1.5, -3, 4), ground(0, 1.6, 1, 6));
const INSIDE = f(ground(0.2, 1.4, -8.6, 1), ground(0, 1.5, -4.6, 3));
const INSIDE_LEFT = f(ground(1.9, 1.45, -7.4, 1.5), ground(0, 1.7, -3.6, 9));
const MAN = f(ground(0, 1, -4.1, 7.5), ground(-0.9, 1, -3, 13));
const LOOK_UP = f(ground(0, 0.85, -3.7, 17), ground(-0.9, 0.9, -2.6, 21));
const NIGHT = f(ground(0, 0.8, -3.4, 21), ground(-0.9, 0.85, -2.2, 25));
const CLOSE = f(ground(-1.25, 1.4, -5.6, 5), ground(-1.75, 1.4, -5.3, 9));
const MAN_AND_STAR = f(ground(-0.3, 1.1, -0.5, 18), ground(-0.9, 1.2, -0.5, 21));
const TENT_AND_STAR = f(ground(0, 1.2, 2, 11.5), ground(0, 1.3, 1, 16.5));
// 跟著燈走：站在燈後面高一點的地方，前面同時看得到四、五盞
const ROAD = f(ground(0, 4.6, 14, -11), ground(0, 5, 14, -9));

const STORY: Part[] = [
  {
    id: 1, title: '亞伯蘭沒有孩子', ref: '創世記 12:1–8、15:1–5',
    more: '這之前，亞伯蘭曾帶人打仗，把姪兒羅得救回來（創 14）。他說的僕人叫以利以謝。亞伯蘭還沒住到哈蘭，神就叫他離開家鄉了（徒 7:2–4）。',
    beats: [
      {
        say: '神叫亞伯蘭離開家鄉，答應他：「我必叫你成為大國。」',
        lead: 2.6, rest: 1,
        shot: { frame: FAR, drift: f(ground(0, 1.6, 12, 8), ground(0, 1.6, 16, 9)), via: 'dark' },
        set: { ground: 1, fire: 1, density: 0, shine: 0.7, light: 1 },
        big: { title: true, place: 'center', at: -1.8 },
        amb: { night: 0.7 }, music: 0.5,
      },
      {
        say: '亞伯蘭七十五歲那年，帶著妻子撒萊去了迦南，在那裡搭帳棚住下來。',
        shot: { frame: TENT, drift: f(ground(0, 1.5, -5, 3.5), ground(0, 1.6, -1, 5)), over: 6 },
        big: null,
      },
      {
        say: '過了幾年，他們還是沒有孩子。',
        rest: 1.6,
        shot: { frame: INSIDE, drift: f(ground(0.2, 1.4, -9.2, 1), ground(0, 1.5, -5.2, 3)), over: 4 },
        set: { sit: { to: 1, over: 2.4, at: 0.4 } },
        amb: { night: 0.4, fire: 0.6 },
      },
      { say: '有一天，神對他說，不要怕，我必大大賞賜你。', rest: 1 },
      {
        say: '亞伯蘭說：「我既無子，你還賜我什麼呢？」他想，家業以後只能留給家裡的一個僕人了。',
        shot: { frame: INSIDE_LEFT, over: 4 },
        big: { text: '我既無子，你還賜我什麼呢', ref: '創世記 15:2', place: 'right', at: 1.2 },
      },
      { say: '神說，這個人不會繼承你。繼承你的，是你親生的孩子。', rest: 1.2, big: null },
      {
        say: '說完，神就領他走到外面。',
        lead: 1.2, rest: 1.8,
        shot: { frame: MAN, drift: LOOK_UP, via: 'dark' },
        set: { sit: { to: 0, over: 0.4, at: 0.7 }, man: { to: 1, over: 0.4, at: 0.7 }, density: { to: 0.04, over: 4, at: 1.5 } },
        amb: { night: 0.8 },
      },
    ],
  },
  {
    id: 2, title: '數算天上的星', ref: '創世記 15:5–6',
    more: '後來保羅引用這一句，說明人是因為相信而被神看作義人（羅 4；加 3:6）。',
    beats: [
      {
        say: '神對他說：「你向天觀看，數算眾星，能數得過來嗎？」',
        voice: '神對他說：「你向天觀看，屬算眾星，能屬得過來嗎？」',
        rest: 1.6,
        shot: { frame: LOOK_UP, drift: NIGHT, over: 3 },
        set: { density: { to: 0.36, over: 7, ease: 'steady' }, shine: 1, band: { to: 0.25, over: 7 } },
        big: { text: '你向天觀看，數算眾星，能數得過來嗎', ref: '創世記 15:5', place: 'right', at: 1 },
      },
      { say: '你也數數看。', voice: '你也屬屬看。', rest: 0.4, big: null, stop: 'count' },
      {
        say: '神又對他說：「你的後裔將要如此。」',
        lead: 0.8, rest: 3.6,
        set: { density: { to: 1, over: 3 }, band: { to: 0.55, over: 3 }, gather: { to: 1, over: 4.2, at: 0.6 } },
        big: { text: '你的後裔將要如此', ref: '創世記 15:5', stars: true, place: 'center', at: 0.6 },
        music: 0.75,
      },
      {
        say: '後裔就是子孫。亞伯蘭這時連一個孩子都沒有，可是他相信神說的話，神就因為這樣，把他看作義人。',
        rest: 2.4,
        shot: { frame: NIGHT, drift: MAN, over: 3 },
        set: { gather: { to: 0, over: 3.6, at: 0.2 } },
        big: [{ at: 0 }, { text: '亞伯蘭信耶和華，耶和華就以此為他的義', ref: '創世記 15:6', place: 'right', at: 8 }],
        music: 0.5,
      },
    ],
  },
  {
    id: 3, title: '從亞當到亞伯蘭', ref: '創世記 5、11:10–26',
    more: '路加福音在亞法撒和沙拉中間多寫一位該南，照那一份數是二十一代（路 3:36）。',
    beats: [
      {
        say: '亞伯蘭自己又是誰的後代呢？往回看。',
        lead: 1, rest: 1.6,
        shot: { frame: ROAD, path: { on: 'road', from: 19, to: 0.2, at: 1.4 }, over: 3 },
        set: { density: { to: 0.3, over: 3 }, shine: { to: 0.5, over: 3 }, band: { to: 0.15, over: 3 }, fire: 1 },
        big: null,
      },
      {
        say: '聖經的家譜從第一個人亞當記起。亞當生了塞特，塞特又生兒子，一代一代傳下來。',
        rest: 0.8,
        shot: { frame: ROAD, path: { on: 'road', from: 0.2, to: 5, at: 5 }, over: 1 },
        set: { lamps: [{ to: 1, over: 1.2, at: 1.4 }, { to: 2, over: 0.8, at: 4 }, { to: 3, over: 0.8, at: 5.6 }, { to: 9, over: 4, at: 6.6, ease: 'steady' }] },
      },
      {
        say: '第十代是挪亞。他們一家進了方舟，洪水過後活了下來。',
        lead: 0.6, rest: 1.8,
        shot: { frame: f(ground(0, 3.4, 10, -9), ground(0, 4, 11, -8)), path: { on: 'road', from: 5, to: 8.8, over: 3.6 }, over: 3.6 },
        set: { lamps: { to: 10, over: 0.8, at: 0.4 }, ark: { to: 1, over: 2.2, at: 2.6 } },
        amb: { night: 0.5, water: 0.6 },
      },
      {
        say: '從挪亞的兒子閃開始，再數十代，就到了亞伯蘭。',
        voice: '從挪亞的兒子閃開始，再屬十代，就到了亞伯蘭。',
        rest: 2,
        shot: { frame: ROAD, path: { on: 'road', from: 8.8, to: 16, at: 1.4 }, over: 3 },
        set: { ark: { to: 0, over: 2 }, lamps: [{ to: 11, over: 0.8, at: 1.4 }, { to: 20, over: 4.6, at: 2, ease: 'steady' }] },
        amb: { night: 0.7 },
      },
      {
        say: '這些人是他的祖先。神說會像星那麼多的，是他以後的子孫。',
        rest: 2,
        shot: [{ frame: MAN, over: 3 }, { frame: NIGHT, over: 5, at: 3 }],
        set: { density: { to: 0.9, over: 4, at: 3 }, shine: { to: 1, over: 4, at: 3 } },
      },
    ],
  },
  {
    id: 4, title: '撒拉生了以撒', ref: '創世記 16、17、21:1–7',
    more: '神也賜福給以實瑪利，說他會成為大國（創 17:20）。亞伯拉罕後來又娶基土拉，生了六個兒子（創 25:1–2）。',
    beats: [
      {
        say: '看星星那一晚過後，撒萊還是沒有懷孕。',
        lead: 1.4, rest: 1,
        shot: { frame: TENT, drift: f(ground(0, 1.5, -5, 4), ground(0, 1.6, -1, 6)), via: 'dark' },
        set: { man: { to: 0, over: 0.3, at: 0.7 }, lamps: { to: 0, over: 0.3, at: 0.7 }, density: { to: 0.22, over: 0.3, at: 0.7 }, shine: { to: 0.55, over: 0.3, at: 0.7 }, fire: { to: 0.8, over: 0.3, at: 0.7 } },
        amb: { night: 0.5, fire: 0.4 }, music: 0.4,
      },
      {
        say: '她把使女夏甲給亞伯蘭做妾，盼望藉著夏甲得個孩子。夏甲生了以實瑪利，那年亞伯蘭八十六歲。',
        voice: '她把使女夏甲給亞伯蘭做妾，盼望藉著夏甲德個孩子。夏甲生了以實瑪利，那年亞伯蘭八十六歲。',
        rest: 1.2,
        shot: { frame: TENT_AND_STAR, over: 6, at: 3 },
        light: [{ who: '以實瑪利', at: 7.4 }],
        names: ['以實瑪利'],
      },
      {
        say: '又過了十三年，撒萊自己還是沒有孩子。',
        lead: 0.8, rest: 2.6,
        set: { fire: { to: 0.45, over: 3 } },
      },
      {
        say: '亞伯蘭九十九歲的時候，神向他顯現，說：「你要作多國的父。」從這天起，他改名叫亞伯拉罕，撒萊改名叫撒拉。',
        lead: 1.4, rest: 0.8,
        shot: { frame: MAN, drift: LOOK_UP, via: 'dark' },
        set: { man: { to: 1, over: 0.3, at: 0.7 }, fire: { to: 0.9, over: 0.3, at: 0.7 }, density: { to: 0.6, over: 5, at: 1 }, shine: { to: 0.8, over: 4, at: 1 } },
        big: { text: '你要作多國的父', ref: '創世記 17:4', place: 'right', at: 4.4 },
        names: [],
      },
      {
        say: '神說，明年這個時候，撒拉會生一個兒子。以實瑪利，神也會賜福；可是神立的約，要由撒拉的孩子接下去。', rest: 1,
        shot: { frame: MAN_AND_STAR, over: 5, at: 2.4 },
        names: ['以實瑪利'], big: null,
      },
      {
        say: '亞伯拉罕心裡說：「一百歲的人還能得孩子嗎？」',
        voice: '亞伯拉罕心裡說：「一百歲的人還能德孩子嗎？」',
        lead: 1.4, rest: 1.6,
        shot: { frame: CLOSE, drift: f(ground(-1.35, 1.42, -5.9, 5), ground(-1.8, 1.42, -5.5, 9)), over: 3.6 },
      },
      {
        say: '第二年，撒拉真的生了一個兒子，取名叫以撒。',
        lead: 1.6, rest: 7.5,
        shot: [
          { frame: INSIDE, drift: f(ground(0.2, 1.4, -9.2, 1), ground(0, 1.5, -5.2, 3)), via: 'dark' },
          { frame: TENT_AND_STAR, over: 4.5, at: 4.6 },
        ],
        set: {
          man: { to: 0, over: 0.3, at: 0.7 }, birth: { to: 1, over: 0.3, at: 0.7 }, fire: { to: 1, over: 2, at: 0.8 },
          density: { to: 0.4, over: 0.3, at: 0.7 }, shine: { to: 0.6, over: 0.3, at: 0.7 }, beam: { to: 1, over: 2.6, at: 6.6 },
        },
        light: [{ who: '以撒', at: 6 }],
        names: ['以實瑪利', '以撒'],
        big: { text: '他兒子以撒生的時候，亞伯拉罕年一百歲', ref: '創世記 21:5', place: 'right', at: 7.6 },
        amb: { night: 0.5, fire: 0.6 }, music: 0.7,
      },
    ],
  },
  {
    id: 6, title: '大衛以後，兩條線', ref: '撒母耳記下 7:16；馬太福音 1；路加福音 3',
    more: '兩條線走到撒拉鐵和所羅巴伯，名字又相同，之後再分開。馬太略過了幾位王，也寫了四位母親：他瑪、喇合、路得、烏利亞的妻子。',
    beats: [
      {
        say: '十二支派裡，猶大這一支後來出了大衛王。',
        lead: 3, rest: 1.6,
        shot: [
          { frame: f(sky(780, 500, 1560, 920), sky(700, 470, 760, 1560, 60)), via: 'dark' },
          { frame: f(sky(0, 0, 700, 400), sky(0, 0, 250, 540, 58)), path: { on: 'common', from: 2.4, to: 12.5 }, over: 3.4, at: 2.8 },
        ],
        set: {
          ground: { to: 0, over: 0.3, at: 0.7 }, man: { to: 0, over: 0.3, at: 0.7 }, birth: { to: 0, over: 0.3, at: 0.7 }, beam: { to: 0, over: 0.3, at: 0.7 },
          density: { to: 0.8, over: 0.3, at: 0.7 }, shine: { to: 0.75, over: 0.3, at: 0.7 }, band: { to: 1, over: 0.3, at: 0.7 },
          common: { to: 1, over: 0.3, at: 0.7 }, tribes: { to: 1, over: 0.3, at: 0.7 },
        },
        light: [{ who: 'sons', at: 0.6 }, { who: 'tribes', at: 0.6 }, { who: 'common', at: 0.6 }],
        names: ['common'],
        big: [{ title: true, place: 'center', at: -2 }, { at: 0.4 }],
        amb: { night: 0.4 }, music: 0.6,
      },
      {
        say: '神應許大衛：「你的國位也必堅定，直到永遠。」',
        rest: 2,
        shot: { frame: f(sky(1110, 215, 470, 265), sky(1006, 219, 190, 410, 58)), over: 4 },
        set: { david: { to: 1, over: 1.6, at: 1 } },
        names: ['大衛', '耶西'],
        big: { text: '你的國位也必堅定，直到永遠', ref: '撒母耳記下 7:16', place: 'right', at: 1.8 },
      },
      {
        say: '大約一千年後，馬太福音和路加福音各記下一份耶穌的家譜。馬太寫的是大衛的兒子所羅門這一支，路加寫的是另一個兒子拿單這一支，家譜就從這裡分成兩條線。',
        rest: 1.4,
        shot: { frame: f(sky(1240, 290, 660, 372), sky(1236, 286, 280, 700, 68)), drift: f(sky(1244, 292, 640, 360), sky(1235, 286, 280, 690, 68)), over: 5 },
        set: { david: { to: 0.35, over: 3 }, gold: 1, cyan: 1 },
        light: [{ who: 'gold', at: 7, step: 0.3 }, { who: 'cyan', at: 11, step: 0.24 }, { who: 'middle', at: 16, step: 0.6 }],
        names: ['大衛', 'gold', 'cyan', 'middle'],
        tags: [{ text: '馬太記的線', near: '約沙法', tall: '羅波安', tone: 'gold' }, { text: '路加記的線', near: '以利亞敬#路3:30', tall: '瑪達他', tone: 'cyan' }],
        big: null,
      },
      {
        say: '馬太這一條，開頭是一個接一個的王。',
        rest: 1.8,
        shot: { frame: f(sky(0, 0, 330, 186), sky(0, 0, 150, 330, 68)), path: { on: 'gold', from: 0.4, to: 11.5, at: 0.6 }, over: 2.6 },
        set: { cyan: { to: 0.35, over: 2 } },
        names: ['大衛', 'gold'],
      },
      {
        say: '後來巴比倫人打來，抓走了王，燒了耶路撒冷，猶大國就亡了。',
        rest: 2.2,
        shot: { frame: f(sky(0, 0, 330, 186), sky(0, 0, 150, 330, 68)), path: { on: 'gold', from: 11.5, to: 16.6 }, over: 2 },
        set: { gold: { to: 0.14, over: 3.5, at: 2.8 }, shine: { to: 0.45, over: 3.5, at: 2.8 }, band: { to: 0.5, over: 3.5, at: 2.8 } },
        music: 0.35,
      },
      {
        say: '可是神答應過大衛，他的國位要直到永遠。國家都亡了，這句話要怎麼成就呢？',
        rest: 5,
        shot: { frame: f(sky(1330, 420, 1180, 840), sky(1350, 440, 420, 1240, 58)), drift: f(sky(1390, 470, 1140, 800), sky(1372, 462, 420, 1220, 55)), over: 6 },
        set: {
          david: [{ to: 1, over: 1.2, at: 1.4 }, { to: 0.4, over: 3, at: 4 }],
          gold: { to: 0.8, over: 4, at: 4.5 }, cyan: { to: 0.8, over: 4, at: 4.5 }, shine: { to: 0.7, over: 4, at: 3 }, band: { to: 0.9, over: 4, at: 3 },
          dawn: { to: 0.5, over: 7, at: 6 },
        },
        light: [{ who: 'goldLate', at: 6, step: 0.3 }, { who: 'cyanLate', at: 6, step: 0.17 }],
        names: ['大衛', 'middle'],
        music: 0.6,
      },
    ],
  },
];

export const story = STORY;
export type { Shot };
