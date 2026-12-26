// 八幕故事。一個 beat 是一句旁白，和這句話開始時畫面、聲音、大字的改變。沒有寫的欄位就維持原樣。
//   say   旁白，也是字幕
//   shot  { pic, see, tall, push, via, at, free }  see 是一定要看得到的範圍 [左, 上, 右, 下]，用整張畫的比例；tall 是直拿手機、wide 是橫拿手機另外指定的範圍；free 是暗底的人像，上緣可以離開畫面頂端，讓出工具列；aside 是整張畫往左讓多少，右邊放字
//   shots 一句話裡換好幾次畫面時用，at 是從這句開始算的秒數
//   big   畫面上唯一的大字（一句話裡要換，就寫成一串，各自加 at）：{ title } 這一幕的標題、{ verse, ref } 經文、{ gold } 金色的那句話、{ word, note } 原文；null 是收掉
//         字裡的 | 是「放不下一行時，可以從這裡斷」
//   set   不用畫面，改用並排的畫：{ gifts: 幾幅亮起來 } 或 { people: 亮哪一位 }
//   amb   環境聲的組合；hit 是放一次的聲音；music 是配樂的音量（0 到 1）
//   rest  這句話說完停幾秒才接下一句（預設 .55）
export const HOLY = '歸耶和華為聖';

const HE = [.13, .2, .3, .56], CUP = [.21, .6, .43, .95];

export const story = [
  {
    id: 1, title: '拿細耳人', short: '他是誰', music: .5,
    beats: [
      { say: '晚上，一家人圍著吃飯。', shot: { pic: 'meal', see: [.06, .16, .98, .95], tall: [.06, .18, .5, .92], push: 1.05 }, amb: { chatter: .5, fire: .25 }, rest: .8, lead: 1.2 },
      { say: '酒傳過來，只有他用手蓋住杯子。', shots: [{ at: 0, pic: 'meal', see: [.36, .22, .66, .66], tall: [.38, .22, .64, .7] }, { at: 1.3, pic: 'meal', see: CUP, push: 1.06 }], hit: 'pour', amb: { chatter: { g: .3, lp: 1400 }, fire: .22 }, rest: 1 },
      { say: '他是拿細耳人。', shot: { pic: 'meal', see: HE, push: 1.05 }, big: { title: true }, amb: { chatter: { g: .18, lp: 800 }, fire: .22 }, rest: 1.3 },
      { say: '中文聖經在這個名字旁邊註明：「拿細耳就是歸主的意思」。主，就是神。', big: { verse: '拿細耳|就是歸主的意思', ref: '民數記 6:2' }, rest: .9 },
      { say: '他不是專門服事神的祭司，也沒有離開家。', shot: { pic: 'meal', see: [.04, .16, .62, .95], tall: [.05, .18, .4, .9] }, big: null, amb: { chatter: .36, fire: .22 } },
      { say: '他向神許了願，把一段日子分出來，專心歸給神。', shot: { pic: 'meal', see: [.1, .18, .4, .92], tall: [.08, .18, .38, .92] }, rest: .8 },
      { say: '男人女人，都可以許這個願。', shot: { pic: 'meal', see: [.13, .2, .42, .62], tall: [.14, .2, .42, .64] }, big: { verse: '無論男女|許了特別的願，就是拿細耳人的願', ref: '民數記 6:2' }, rest: 1.6 },
    ],
  },
  {
    id: 2, title: '他為的|是什麼？', short: '為的是什麼', music: .45,
    beats: [
      { say: '他為的是什麼？', shot: { pic: 'p-he', see: [.12, 0, .56, .9], tall: [.12, 0, .56, .9], free: true, via: 'dark', push: 1.06 }, big: { title: true }, amb: { wind: .16 }, lead: .8, rest: 1 },
      { say: '民數記說，他在這段日子「是歸耶和華為聖」。', big: { gold: HOLY, ref: '民數記 6:8' }, rest: .9 },
      { say: '耶和華是神的名字。這句話的意思是：他專屬於神。', rest: 1.1 },
      { say: '大祭司的額上有一面金牌，中文聖經寫的也是這一句。', shot: { pic: 'p-high', see: [.12, 0, .56, .9], tall: [.12, 0, .56, .9], free: true, via: 'fade', push: 1.03 }, big: { gold: HOLY, ref: '出埃及記 28:36' }, rest: .8 },
      { say: '大祭司，只有亞倫家的男人能當。', rest: .7 },
      { say: '拿細耳人不看出身。', shot: { pic: 'p-weaver', see: [.12, 0, .56, .9], tall: [.12, 0, .56, .9], free: true, via: 'fade' }, big: { gold: HOLY, ref: '民數記 6:8' }, rest: .5 },
      { say: '織布的女人、種田的人，許了願，這段日子就專屬於神。', shots: [{ at: 1.7, pic: 'p-farmer', see: [.12, 0, .56, .9], tall: [.12, 0, .56, .9], free: true, via: 'fade' }], rest: 1.8 },
    ],
  },
  {
    id: 3, title: '他不喝酒：甘願放下', short: '不喝酒', music: .4,
    beats: [
      { say: '願期裡，他有三件事和別人不一樣。', shot: { pic: 'meal', see: [.02, .14, .98, .97], tall: [.04, .18, .46, .92], via: 'dark' }, big: { title: true }, amb: { chatter: .45, fire: .22 }, lead: .8, rest: .8 },
      { say: '第一件，不喝酒，連葡萄和葡萄乾也不吃。', shots: [{ at: 0, pic: 'meal', see: CUP }, { at: 1.5, pic: 'meal', see: [.56, .66, .78, .95], tall: [.54, .62, .78, .95] }], big: { verse: '他就要遠離|清酒濃酒', ref: '民數記 6:3' }, hit: 'bowl', amb: { chatter: { g: .3, lp: 1500 }, fire: .22 }, rest: .9 },
      { say: '這杯酒，他本來可以喝。', shot: { pic: 'meal', see: [.1, .18, .56, .95], tall: [.12, .18, .5, .95] }, big: null, hit: 'pour', amb: { chatter: .5, fire: .22 }, rest: .7 },
      { say: '沒有人逼他。是他自己許了願，甘願放下。', shot: { pic: 'meal', see: HE, push: 1.06 }, amb: { chatter: { g: .16, lp: 700 }, fire: .22 }, music: 0, rest: .9 },
      { say: '註釋家丁良才說，這是「以主為樂」的意思。', rest: 1.8 },
    ],
  },
  {
    id: 4, title: '他不剃頭：讓人看見他屬於誰', short: '不剃頭', music: .4,
    beats: [
      { say: '第二件，不剃頭。', shot: { pic: 'meal-short', see: [.05, .16, .42, .95], tall: [.06, .18, .4, .92], via: 'dark', push: 1 }, big: { title: true }, amb: { chatter: { g: .3, lp: 1600 }, fire: .22 }, lead: .8, rest: .8 },
      { say: '從許願那天起，頭髮一天一天長，旁人都看得見。', shots: [{ at: 1.7, pic: 'meal-mid', see: [.05, .16, .42, .95], tall: [.06, .18, .4, .92], via: 'time', push: 1 }, { at: 3.6, pic: 'meal', see: [.05, .16, .42, .95], tall: [.06, .18, .4, .92], via: 'time', push: 1 }], big: [{ line: '許願那一天' }, { at: 1.9 }], rest: 1.8 },
      { say: '長髮是歸神的記號。聖經說，這個憑據「是在他頭上」。', shot: { pic: 'meal', see: [.08, .18, .3, .6], tall: [.08, .18, .3, .6], push: 1.05 }, big: { verse: '那離俗歸神的憑據|是在他頭上', ref: '民數記 6:7' }, rest: 1.1 },
      { say: '大祭司頭上有聖冠，拿細耳人頭上有長髮。', shot: { pic: 'plate', see: [.16, .22, .84, .7], tall: [.28, .2, .73, .75], aside: .11, via: 'fade' }, big: { word: 'נֵזֶר', note: '聖冠的「冠」', ref: '利未記 8:9' }, amb: { wind: .14 }, rest: .7 },
      { say: '聖冠的「冠」，和他頭上的「憑據」，在聖經原文裡是同一個字。', shots: [{ at: 1.5, pic: 'p-he', see: [.18, .02, .56, .84], tall: [.14, 0, .56, .86], free: true, via: 'fade' }], big: { word: 'נֵזֶר', note: '他頭上的「憑據」', ref: '民數記 6:7', at: 1.5 }, rest: .8 },
      { say: '可以說，長髮就是他的冠冕。', rest: 1.8 },
    ],
  },
  {
    id: 5, title: '他不靠近死人：守住給神的日子', short: '不靠近死人', music: 0,
    beats: [
      { say: '第三件，不靠近死人。', shot: { pic: 'fu1', see: [.05, .08, .95, .95], tall: [.2, .1, .62, .95], via: 'dark', push: 1.04 }, big: { title: true }, amb: { steps: .5, wind: .25 }, lead: .8, rest: .9 },
      { say: '就算身邊忽然有人死了，先前守的日子也不算，要從頭來過。', shot: { pic: 'fu1', see: [.46, .34, .98, .84], tall: [.42, .3, .86, .8], wide: [.05, .08, .95, .95] }, big: null, amb: { steps: { g: .34, lp: 1400, pan: .25 }, wind: .3 }, rest: .7 },
      { say: '連父母過世，他也不能靠近遺體。大祭司也是這樣。', shot: { pic: 'fu2', see: [.05, .08, .95, .95], tall: [.2, .1, .62, .95], via: 'sweep' }, big: { verse: '他的父母|或是弟兄姊妹|死了的時候，他不可因他們|使自己不潔淨', ref: '民數記 6:7' }, amb: { steps: { g: .2, lp: 900, pan: .3 }, wind: .36 }, rest: .9 },
      { say: '因為歸神的記號在他們頭上：大祭司的頭倒過膏油，拿細耳人留著長髮。', shot: { pic: 'fu2', see: [.24, .1, .44, .62], tall: [.22, .1, .46, .66] }, rest: 1 },
      { say: '《聖經精讀本》說，這「不是讓人斷絕與父母弟兄之間的親情」，只是要人把神放在第一位。', shot: { pic: 'fu3', see: [.05, .08, .95, .95], tall: [.2, .1, .62, .95], via: 'sweep' }, big: null, amb: { steps: { g: .08, lp: 500, pan: .35 }, wind: .4 }, rest: .9 },
      { say: '三件事合起來，就是拿細耳人的精神：甘願放下，專心歸給神。', shot: { pic: 'fu4', see: [.05, .08, .95, .95], tall: [.2, .1, .62, .95], via: 'sweep' }, big: { line: '甘願放下，專心歸給神', at: 3 }, amb: { wind: .45 }, music: .4, rest: 2 },
    ],
    stop: { say: '一般人和祭司，也要守這三件事嗎？打開「比一比」，可以自己看。', go: 'compare', label: '比一比' },
  },
  {
    id: 6, title: '聖經為什麼|特別講他們？', short: '為什麼講他們', music: .4,
    beats: [
      { say: '幾百年後，先知阿摩司提醒百姓，神為他們做過什麼。', shot: { pic: 'prophet', see: [.06, .1, .7, .95], tall: [.1, .1, .5, .9], via: 'dark' }, big: { title: true }, amb: { court: .3, wind: .12 }, lead: .8, rest: .8 },
      { say: '領他們出埃及。', set: { gifts: 1 }, big: null, amb: { steps: .24, wind: .16 }, rest: .7 },
      { say: '帶他們走過曠野。', set: { gifts: 2 }, amb: { steps: .16, wind: .36 }, rest: .7 },
      { say: '把那地給他們。', set: { gifts: 3 }, amb: { field: .4 }, rest: .7 },
      { say: '還有：「我從你們子弟中興起先知，又從你們少年人中興起拿細耳人。」', sets: [{ at: 1, gifts: 4 }, { at: 3.6, gifts: 5 }], amb: { banquet: .2 }, rest: 1.2 },
      { say: '所以聖經特別講他們：可以說，他們和出埃及一樣，是神給百姓的禮物。', rest: 1.2 },
      { say: '先知傳神的話，拿細耳人用生活讓人看見：普通人也能歸給神。', shot: { pic: 'youth-wide', see: [.16, .06, .58, .95], tall: [.18, .06, .52, .92], via: 'fade' }, set: null, big: { verse: '又從你們少年人中|興起拿細耳人', ref: '阿摩司書 2:11' }, amb: { banquet: { g: .3, lp: 1500 } }, rest: 1 },
      { say: '百姓卻不要這份禮物：給他們酒喝，叫先知「不要說預言」。', shot: { pic: 'youth-wine', see: [.12, .06, .62, .95], tall: [.18, .06, .54, .92], via: 'fade' }, big: { verse: '你們卻給|拿細耳人酒喝', ref: '阿摩司書 2:12' }, amb: { banquet: .5 }, hit: 'pour', music: 0, rest: 2 },
    ],
  },
  {
    id: 7, title: '神呼召他們|做什麼？', short: '神的呼召', music: .4,
    beats: [
      { say: '神對每一個拿細耳人的要求都一樣：歸他為聖。', shot: { pic: 'four-court', see: [.06, .04, .6, .95], tall: [.12, .04, .58, .92], via: 'dark' }, big: { title: true }, amb: { court: .25, wind: .14 }, lead: .8, rest: .9 },
      { say: '有人自己許願；也有三個人，還沒出生，就定了要為神所用。', set: { people: 'none' }, sets: [{ at: .1, people: ['paul', 'four'] }, { at: 1.9, people: ['samson', 'samuel', 'john'] }], big: null, amb: { wind: .14 }, rest: .5 },
      { say: '聖經直接叫參孫拿細耳人。撒母耳和施洗約翰，也有相同的記號。', sets: [{ at: .3, people: 'samson' }, { at: 3.9, people: ['samson', 'samuel', 'john'] }], rest: .7 },
      { say: '神還各交給這三個人一件工作。', rest: .6 },
      { say: '參孫，「起首拯救以色列人脫離非利士人的手」。', set: null, shot: { pic: 'samson-pillars', see: [.1, .06, .66, .95], tall: [.16, .06, .58, .95], via: 'fade' }, big: { verse: '起首拯救以色列人|脫離非利士人的手', ref: '士師記 13:5' }, amb: { banquet: .3 }, rest: .9 },
      { say: '撒母耳，叫百姓「專心歸向耶和華」。', shot: { pic: 'samuel-mizpah', see: [.06, .07, .7, .95], tall: [.09, .1, .53, .95], via: 'fade' }, big: { verse: '專心歸向耶和華', ref: '撒母耳記上 7:3' }, amb: { court: .3, wind: .2 }, rest: .9 },
      { say: '施洗約翰，「使許多以色列人回轉，歸於主」。', shot: { pic: 'john-river', see: [.1, .04, .62, .95], tall: [.18, .04, .54, .92], via: 'fade' }, big: { verse: '使許多以色列人回轉，歸於主', ref: '路加福音 1:16' }, amb: { river: .5 }, rest: .9 },
      { say: '工作不同，都是為了百姓。', set: { people: ['samson', 'samuel', 'john'] }, big: null, amb: { wind: .14 }, rest: 1.2 },
    ],
    stop: { say: '像這樣歸給神的，還有阿摩司時代的少年人、保羅，和耶路撒冷的四個人。點一幅畫，聽他們的故事。', go: 'people', set: { people: 'all' } },
  },
  {
    id: 8, title: '神要的|不只是這幾個人', short: '不只這幾個人', music: .5,
    beats: [
      { say: '日子滿了，他來獻祭，剃下長髮，放在祭物下的火上。', shot: { pic: 'offer', see: [.04, .1, .8, .95], tall: [.06, .2, .5, .92], via: 'dark', push: 1.05 }, set: null, big: { title: true }, amb: { fire: .6, lamb: .12 }, lead: .8, rest: 1 },
      { say: '他又可以喝酒，回到平常的日子。', shot: { pic: 'meal-after', see: [.03, .16, .66, .95], tall: [.1, .18, .56, .9], via: 'fade' }, big: { verse: '然後拿細耳人|可以喝酒', ref: '民數記 6:20' }, amb: { chatter: .4, fire: .22 }, hit: 'pour', rest: 1.1 },
      { say: '聖經接著寫的，是給全體以色列人的祝福：', shot: { pic: 'village-dark', see: [.02, .1, .98, .95], tall: [.3, .3, .74, .9], via: 'dark', push: 1.04 }, big: null, amb: { night: .35 }, rest: .5 },
      { say: '「願耶和華賜福給你，保護你。」', shot: { pic: 'village', see: [.02, .1, .98, .95], tall: [.3, .3, .74, .9], via: 'lights', push: 1.04 }, big: { verse: '願耶和華賜福給你，保護你', ref: '民數記 6:24' }, rest: 1.8 },
      { say: '先知耶利米也這樣說以色列：「歸耶和華為聖」。', shot: { pic: 'israel', see: [.04, .2, .7, .95], tall: [.08, .3, .52, .95], via: 'fade' }, big: { gold: HOLY, ref: '耶利米書 2:3' }, amb: { night: .2, fire: .15 }, rest: 1 },
      { say: '撒迦利亞說，有一天，連最平常的東西，馬的鈴鐺、家裡的鍋，都歸耶和華為聖。', shots: [{ at: 0, pic: 'bells', see: [.12, .1, .66, .9], tall: [.18, .1, .6, .9], via: 'fade' }, { at: 3.4, pic: 'pots', see: [.08, .06, .66, .95], tall: [.1, .03, .58, .9], via: 'fade' }], big: { gold: HOLY, ref: '撒迦利亞書 14:20–21' }, amb: { bells: .4, fire: .3 }, rest: 1.2 },
      { say: '他的願期滿了，長髮也剃了。', shots: [{ at: 0, pic: 'p-he', see: [.12, 0, .56, .9], tall: [.12, 0, .56, .9], free: true, via: 'fade', push: 1 }, { at: 1.6, pic: 'p-after', see: [.12, 0, .56, .9], tall: [.12, 0, .56, .9], free: true, via: 'time', push: 1.05 }], big: { gold: HOLY }, amb: { wind: .14 }, rest: .7 },
      { say: '普通的人，平常的日子，一樣可以專屬於神。', rest: 2.6 },
    ],
  },
];
