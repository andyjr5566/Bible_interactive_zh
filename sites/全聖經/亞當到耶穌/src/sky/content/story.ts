import type { Frame, Framing, GroundFrame, Part, Shot, SkyFrame } from '../types';

// 經文只用和合本原句；每一句旁白和大字由 scripts/check-sky-story.mjs 逐字對過。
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
const FAMILY = f(sky(800, 585, 1540, 1030), sky(825, 555, 890, 1600, 65));
const BIRTH = f(sky(1765, 755, 520, 312), sky(1725, 728, 175, 370));
const WHOLE = f(sky(960, 520, 2060, 1250), sky(960, 470, 1900, 2200));
const MEETING = f(sky(1715, 704, 220, 142), sky(1715, 704, 151, 265));
const MARY = '馬利亞#耶穌的母親';
const JOSEPH = '約瑟#馬利亞的丈夫';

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
        rest: 3.6,
        shot: { frame: LOOK_UP, drift: NIGHT, over: 3 },
        set: { density: { to: 0.6, over: 9, ease: 'steady' }, shine: 1, band: { to: 0.35, over: 9 } },
        big: { text: '你向天觀看，數算眾星，能數得過來嗎', ref: '創世記 15:5', place: 'right', at: 1 },
      },
      {
        say: '神又對他說：「你的後裔將要如此。」',
        lead: 0.8, rest: 3.6,
        set: { density: { to: 1, over: 3 }, band: { to: 0.55, over: 3 }, gather: { to: 1, over: 4.2, at: 0.6 } },
        big: [{ at: -0.8 }, { text: '你的後裔將要如此', ref: '創世記 15:5', stars: true, place: 'center', at: 0.6 }],
        music: 0.75,
      },
      {
        say: '亞伯蘭這時連一個孩子都沒有，可是他相信神說的話，神就因為這樣，把他看作義人。',
        rest: 3.2,
        shot: { frame: NIGHT, drift: MAN, over: 3 },
        set: { gather: { to: 0, over: 3.6, at: 0.2 } },
        big: [{ at: 0 }, { text: '亞伯蘭信耶和華，耶和華就以此為他的義', ref: '創世記 15:6', place: 'right', at: 5 }],
        music: 0.5,
      },
    ],
  },
  {
    id: 3, title: '從亞當到亞伯蘭', ref: '創世記 5、11:10–26',
    more: '路加福音在亞法撒和沙拉中間多寫一位該南，照那一份數是二十一代（路 3:36）。',
    beats: [
      {
        say: '亞伯蘭又是誰的後代呢？',
        lead: 1, rest: 2.4,
        shot: { frame: ROAD, path: { on: 'road', from: 19, to: 0.2, at: 1.4 }, over: 3 },
        set: { density: { to: 0.3, over: 3 }, shine: { to: 0.5, over: 3 }, band: { to: 0.15, over: 3 }, fire: 1 },
        big: null,
      },
      {
        say: '聖經的家譜從亞當記起，一代一代傳下來。',
        rest: 4.8,
        shot: { frame: ROAD, path: { on: 'road', from: 0.2, to: 5, at: 3.6 }, over: 1 },
        set: { lamps: [{ to: 1, over: 1.2, at: 1 }, { to: 2, over: 0.8, at: 3 }, { to: 3, over: 0.8, at: 4.2 }, { to: 9, over: 4, at: 5, ease: 'steady' }] },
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
        // 燈亮到帳棚門口以後不說話，鏡頭從地上的燈抬回天上
        rest: 7.4,
        shot: [
          { frame: ROAD, path: { on: 'road', from: 8.8, to: 16, at: 1.4 }, over: 3 },
          { frame: MAN, over: 2.6, at: 6.6 }, { frame: NIGHT, over: 3.6, at: 8.7 },
        ],
        set: {
          ark: { to: 0, over: 2 }, lamps: [{ to: 11, over: 0.8, at: 1.4 }, { to: 20, over: 4.6, at: 2, ease: 'steady' }],
          density: { to: 0.9, over: 3.4, at: 8.7 }, shine: { to: 1, over: 3.4, at: 8.7 },
        },
        amb: { night: 0.7 },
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
    id: 5, title: '雅各的十二個兒子', ref: '創世記 35:22–26、46:27；申命記 10:22',
    more: '利未的子孫在會幕裡服事神，分到的是城和周圍的郊野（書 21 章）。約瑟的兩個兒子各成一個支派，所以分地的仍有十二個支派。',
    beats: [
      {
        say: '以撒生了雅各。雅各又叫以色列。', lead: 1.5,
        shot: { frame: f(sky(308, 682, 220, 135), sky(308, 682, 120, 210)), via: 'dark',
          drift: f(sky(323, 647, 250, 150), sky(323, 647, 135, 225)) },
        set: { ground: { to: 0, at: .8, over: .2 }, birth: { to: 0, at: .8, over: .2 },
          beam: { to: 0, at: .8, over: .2 }, density: { to: .005, at: .8, over: .2 },
          band: { to: 0, at: .8, over: .2 }, common: { to: 1, at: .8, over: .2 }, tribes: 1 },
        light: [{ who: '以色列', at: 2.55 }], names: ['以撒', '以色列'],
        amb: { night: .6 },
      },
      {
        say: '雅各有十二個兒子，他們的子孫成了以色列的十二個支派。',
        shot: { frame: FAMILY, over: 4.6 },
        light: [{ who: '猶大', at: .5 }, { who: 'sons', at: .95, step: .39 }],
        names: ['以色列', '猶大', 'sons'],
      },
      {
        say: '後來鬧饑荒，雅各全家搬到埃及，一共七十個人。',
        shot: { frame: FAMILY, drift: f(sky(810, 585, 1590, 1050), sky(825, 555, 900, 1600, 65)) },
        set: { egypt: { to: 1, over: .9 } },
        light: [{ who: 'seventy', at: 1.8, step: .025 }],
      },
      {
        say: '四百三十年後，神叫摩西領他們離開埃及。',
        shot: { frame: f(sky(840, 520, 1640, 1020), sky(830, 540, 945, 1700, 62)), over: 5 },
        set: { egypt: { to: 0, over: 1.4 } },
        light: [{ who: 'twelve', at: 1.2, generations: 2.1 }], names: [],
      },
      {
        say: '摩西對他們說，當年下埃及的只有七十個人，現在，神「使你如同天上的星那樣多」。',
        rest: 6.3,
        shot: { frame: f(WHOLE.wide, sky(820, 510, 1100, 2100, 58)), at: 2.2, over: 6.3 },
        light: [{ who: 'twelve', at: 5.3, step: .003 }],
        set: { density: { to: .95, at: 5.1, over: 3.2 }, shine: { to: .85, at: 5.1, over: 3 },
          band: { to: 1, at: 5.1, over: 3.2 } },
        big: { text: '使你如同天上的星那樣多', ref: '申命記 10:22', place: 'right', at: 4.8 },
      },
    ],
  },
  {
    id: 6, title: '大衛以後，兩條線', ref: '撒母耳記下 7:16；馬太福音 1；路加福音 3',
    more: '兩條線走到撒拉鐵和所羅巴伯，名字又相同，之後再分開。馬太略過了幾位王，也寫了四位母親：他瑪、喇合、路得、烏利亞的妻子。',
    beats: [
      {
        say: '十二支派裡，猶大這一支後來出了大衛王。',
        lead: .5, rest: 2.8,
        shot: { frame: f(sky(0, 0, 700, 400), sky(0, 0, 250, 540, 58)),
          path: { on: 'common', from: 2, to: 12, at: 1.8, over: 5.05 }, over: 2.7 },
        set: { density: .8, shine: .75 },
        light: [{ who: 'judah', at: 2, step: .45 }, { who: 'later', at: 5.8, step: .012 }],
        names: ['common'],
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
        rest: 3,
        shot: { frame: f(sky(1330, 420, 1180, 840), sky(1350, 440, 420, 1240, 58)), drift: f(sky(1390, 470, 1140, 800), sky(1372, 462, 420, 1220, 55)), over: 6 },
        set: {
          david: [{ to: 1, over: 1.2, at: 1.4 }, { to: 0.4, over: 3, at: 4 }],
          gold: { to: 0.8, over: 4, at: 4.5 }, cyan: { to: 0.8, over: 4, at: 4.5 }, shine: { to: 0.7, over: 4, at: 3 }, band: { to: 0.9, over: 4, at: 3 },
        },
        light: [{ who: 'goldLate', at: 6, step: 0.3 }, { who: 'cyanLate', at: 6, step: 0.17 }],
        names: ['大衛', 'middle'],
        music: 0.6,
      },
    ],
  },
  {
    id: 7, title: '耶穌降生', ref: '馬太福音 1:16–25；路加福音 1:26–35、3:23；啟示錄 22:16',
    more: '「大衛的根」有兩種解釋：大衛從他而來；或他出自大衛這一家。約瑟的父親，馬太寫雅各，路加寫希里，各家的解釋列在「經文不同的地方」。',
    beats: [
      {
        say: '兩條線最後都到了馬利亞的丈夫約瑟。', rest: 1.8,
        shot: { frame: MEETING, drift: BIRTH, over: 4.3 },
        light: [{ who: MARY, at: 2.6 }, { who: JOSEPH, at: 3.8 }],
        names: ['雅各#馬但', '希里', JOSEPH, MARY],
        set: { gold: 1, cyan: 1, david: 0 },
      },
      {
        say: '馬利亞還沒有嫁過去的時候，就從聖靈懷了孕。',
        shot: { frame: BIRTH, over: 1.9 },
        set: { maryGlow: { to: 1, at: 3.15, over: 1.1 },
          maryBeam: { to: .29, at: 3.15, over: 2.55, ease: 'steady' } },
      },
      {
        say: '約瑟照天使的話把她娶過來。她生下一個兒子，取名叫耶穌。',
        shot: { frame: BIRTH, drift: f(sky(1760, 755, 460, 302), sky(1725, 728, 170, 360)) },
        light: [{ who: '耶穌', at: 6.95 }], names: [MARY, JOSEPH, '耶穌'],
        set: { maryBeam: { to: 1, over: 6.7, ease: 'steady' } },
        big: { text: '那稱為基督的耶穌是從馬利亞生的', ref: '馬太福音 1:16', place: 'right', at: 5.9 },
      },
      {
        say: '天使對馬利亞說過，神要把大衛的位給這個孩子，「他的國也沒有窮盡」。',
        shot: { frame: { ...f(sky(1460, 565, 1300, 1040), sky(1370, 470, 600, 1760, 49)),
          low: sky(1460, 575, 1300, 1350) }, over: 4.2 },
        names: ['大衛', '耶穌'],
        set: { maryGlow: { to: 0, over: 3.5 }, maryBeam: { to: 0, at: 3.5, over: 0 },
          david: [{ to: 1, at: 2.4, over: 1.6 }, { to: 0, at: 4.3, over: 2 }] },
        big: [{ at: 0 }, { text: '他的國也沒有窮盡', ref: '路加福音 1:33', place: 'right', at: 4.2 }],
      },
      {
        say: '神答應大衛的國位，就在耶穌身上成就了。', rest: 1.5,
        set: { reunion: { to: 1, at: .4, over: 4.2, ease: 'steady' } }, big: null,
      },
      {
        say: '聖經的最後一章，耶穌說：「我是大衛的根，又是他的後裔。我是明亮的晨星。」',
        rest: 7.63,
        shot: { frame: { ...f(sky(1560, 659, 930, 555), sky(1680, 610, 390, 910)),
          low: sky(1540, 680, 1050, 620) }, over: 3.6 },
        names: ['goldLate', 'cyanLate', JOSEPH, '耶穌'],
        set: { reunion: { to: 0, over: 1.6 }, dawn: { to: 1, at: 1.2, over: 5.4 },
          morning: { to: 1, at: 1.2, over: 5.4 }, shine: { to: .52, at: 1.2, over: 5.4 },
          band: { to: .65, at: 1.2, over: 5.4 }, gold: 1, cyan: 1 },
        big: { text: '我是大衛的根，又是他的後裔。我是明亮的晨星。', ref: '啟示錄 22:16', place: 'left', spoken: true },
      },
    ],
  },
  {
    id: 8, title: '神的兒女', ref: '路加福音 3:38；使徒行傳 17:26；創世記 12:3、15:5；加拉太書 3:26；約翰一書 3:1',
    more: '當時有人說，外族人信了耶穌，還要受割禮、守摩西的律法（徒 15:1、5）。保羅說，大家在基督裡成為一了，「你們既屬乎基督，就是亞伯拉罕的後裔」（加 3:28–29）。',
    beats: [
      {
        say: '家譜最早的一代，寫的是：「亞當是神的兒子。」',
        lead: 5.6, rest: 1.3, names: [],
        shot: [
          { frame: f(sky(980, 501, 1920, 1160), sky(960, 510, 1740, 2000)), over: 2.5 },
          { frame: f(ground(0, 4.6, 14, -7), ground(0, 5, 14, -9)),
            path: { on: 'road', from: 19, to: 0, at: 3.1, over: 3.25 }, at: 2.5, via: 'dark', over: 1.6 },
        ],
        set: {
          reverse: [{ to: 1, over: 2.5, ease: 'steady' }, { to: 0, at: 2.6, over: .6 }],
          morning: { to: 0, over: 2 }, dawn: { to: 0, over: 2 },
          hideChart: { to: 1, at: 2.5, over: .8 }, ground: { to: 1, at: 3.3, over: 0 },
          lamps: { to: 20, at: 3.3, over: 0 }, fire: { to: 1, at: 3.3, over: 0 },
          density: { to: .23, at: 3.3, over: 0 }, band: { to: .15, at: 3.3, over: 0 },
        },
        big: [{ title: true, at: -2.1 }, { at: 0 }, { text: '亞當是神的兒子', ref: '路加福音 3:38', at: 2.1 }],
        amb: { night: .8 },
      },
      {
        say: '萬族都從亞當而來，每一個人都是神所生的。',
        voice: '萬族兜從亞當而來，每一個人兜是神所生的。',
        lead: .3, rest: 1.8, big: null,
        shot: { frame: f(ground(1, 12, 143, -12), ground(1, 13, 143, -13)), over: 2.6 },
        set: { nations: { to: 1, at: .8, over: 5.2, ease: 'steady' } },
      },
      {
        say: '神應許亞伯拉罕：「地上的萬族都要因你得福。」',
        voice: '神英許亞伯拉罕：「地上的萬族兜要因你德福。」',
        lead: .2, rest: 2.4,
        shot: { frame: f(ground(0, 8, 23, -6), ground(0, 9, 28, -7)), over: 5.9 },
        set: { blessing: { to: 1, at: 2.4, over: 4.3, ease: 'steady' } },
        big: { text: '地上的萬族都要因你得福', ref: '創世記 12:3' },
      },
      {
        say: '耶穌來了，這福就臨到每一個信他的人。「你們因信基督耶穌都是神的兒子。」',
        voice: '耶穌來了，這福就臨到每一個信他的人。「你們因信基督耶穌兜是神的兒子。」',
        lead: .2, rest: 1.2,
        shot: { frame: f(ground(0, 8, 23, 41), ground(0, 9, 28, 46)), at: 1.1, over: 6.7 },
        set: {
          lamps: { to: 0, at: .4, over: 7.5 },
          rise: { to: 1, at: .4, over: 7.5, ease: 'steady' },
          density: { to: 1, at: 1, over: 6.8 }, shine: { to: 1, over: 7.8 },
          band: { to: .55, at: 1, over: 6.8 },
        },
        big: { text: '你們因信基督耶穌都是神的兒子', ref: '加拉太書 3:26' },
      },
      {
        say: '「你看父賜給我們是何等的慈愛，使我們得稱為神的兒女；我們也真是他的兒女。」',
        voice: '「你看父賜給我們是何等的慈愛，使我們德稱維神的兒女；我們也真是他的兒女。」',
        lead: .2, rest: 30.2,
        shot: [
          { frame: NIGHT, at: 10.644, over: 3 },
          { frame: f({ ...ground(0, 1.6, 52, 40), fov: 105 }, { ...ground(0, 1.6, 80, 43), fov: 112 }), at: 21.044, over: 8 },
          // 原地抬頭，等地面整個離開畫面才飛向家譜
          { frame: f({ ...ground(0, 1.6, 52, 43), fov: 72 }, { ...ground(0, 1.6, 80, 45), fov: 76 }), at: 31.544, over: 2.4 },
          { frame: WHOLE, at: 33.944, over: 4.4 },
        ],
        set: {
          gather: [
            { to: 1, at: 2.2, over: 3.45 }, { to: 0, at: 10.644, over: 3 },
            { to: 1, at: 14.644, over: 3.4 }, { to: 0, at: 31.544, over: 2.8 },
          ],
          man: [{ to: 1, at: 11.6, over: 1.8 }, { to: 0, at: 33.944, over: 0 }],
          fire: { to: 0, at: 33.944, over: 0 },
          withdraw: [{ to: 1, at: 21.044, over: 8 }, { to: 0, at: 31.544, over: 6.5 }],
          blessing: { to: 0, at: 10.644, over: 3 },
          nations: { to: 0, at: 31.544, over: 3.2 }, rise: { to: 0, at: 34.744, over: 0 },
          ground: { to: 0, at: 33.944, over: 0 }, hideChart: { to: 0, at: 33.944, over: 4.3 },
          density: { to: .75, at: 31.544, over: 6.5 }, shine: { to: .55, at: 31.544, over: 6.5 },
          dawn: { to: .3, at: 31.544, over: 6.5 }, band: { to: 1, at: 21.044, over: 8 },
        },
        // 蟲聲會蓋住音樂，最後只留音樂
        amb: {},
        music: [{ at: 10.644, to: 2, over: 3 }, { at: 21.044, to: 5.5, over: 9 }, { at: 31.044, to: 0, over: 7 }],
        big: [
          { text: '我們也真是他的兒女', ref: '約翰一書 3:1', stars: true, place: 'center' },
          { at: 10.444 }, { text: '你的後裔將要如此', ref: '創世記 15:5', stars: true, place: 'center', at: 14.444 },
          { at: 31.344 },
        ],
      },
    ],
  },
];

export const story = STORY;
export type { Shot };
