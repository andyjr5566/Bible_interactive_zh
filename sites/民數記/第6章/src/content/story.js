// 八幕故事。一個 beat 是一句旁白，和這句話開始時畫面、聲音、大字的改變。沒有寫的欄位就維持原樣。
//   say   旁白，也是字幕
//   shot  { pic, see, tall, push, via, at, free }  see 是一定要看得到的範圍 [左, 上, 右, 下]，用整張畫的比例；tall 是直拿手機、wide 是橫拿手機另外指定的範圍；free 是暗底的人像，上緣可以離開畫面頂端，讓出工具列；aside 是整張畫往左讓多少，右邊放字
//   shots 一句話裡換好幾次畫面時用，at 是從這句開始算的秒數
//   big   畫面上唯一的大字（一句話裡要換，就寫成一串，各自加 at）：{ title } 這一幕的標題、{ verse, ref } 經文、{ gold } 金色的那句話、{ word, note } 原文；null 是收掉
//         字裡的 | 是「放不下一行時，可以從這裡斷」
//   set   不用畫面，改用並排的畫：{ gifts: 幾幅亮起來 } 或 { people: 亮哪一位, of: 只排出這幾位 }
//   amb   環境聲的組合；hit 是放一次的聲音（hitAt 是第幾秒，不寫就是一開始）；music 是配樂的音量（0 到 1）
//   rest  這句話說完停幾秒才接下一句（預設 .55）
export const HOLY = '歸耶和華為聖';

const HE = [.13, .2, .3, .56], CUP = [.21, .6, .43, .95];
const BORN = ['samson', 'samuel', 'john']; // 一出生就歸給神的三個人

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
      { say: '古時候的人許願，多半是有事求神。拿細耳人求什麼，聖經沒有寫，只寫了這段日子他屬於誰。', shots: [{ at: 0, pic: 'vow-day', see: [.05, .06, .56, .95], tall: [.08, .06, .5, .92], via: 'fade' }, { at: 4.3, pic: 'p-he', see: [.12, 0, .56, .9], tall: [.12, 0, .56, .9], free: true, via: 'fade', push: 1.05 }], big: null, amb: { wind: .16 }, rest: .9 },
      { say: '以色列人剛離開埃及，還在曠野的時候，神就把拿細耳人的條例告訴摩西。', shot: { pic: 'wilderness', see: [.04, .1, .96, .95], tall: [.1, .1, .6, .95], via: 'fade' }, big: null, amb: { wind: .3, steps: .12 }, rest: .7 },
      { say: '神說，在這段日子裡，他「是歸耶和華為聖」。', shot: { pic: 'p-he', see: [.12, 0, .56, .9], tall: [.12, 0, .56, .9], free: true, via: 'fade', push: 1.05 }, big: { gold: HOLY, ref: '民數記 6:8', at: 2.5 }, amb: { wind: .16 }, rest: .9 },
      { say: '耶和華是神的名字。這句話的意思是：他專屬於神。', rest: 1.1 },
      { say: '大祭司的額上有一面金牌，中文聖經寫的也是這一句。', shot: { pic: 'p-high', see: [.12, 0, .56, .9], tall: [.12, 0, .56, .9], free: true, via: 'fade', push: 1.03 }, big: { gold: HOLY, ref: '出埃及記 28:36' }, rest: .8 },
      { say: '大祭司，只有一個家族的男人能當。', rest: .7 },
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
      { say: '酒讓人快樂。註釋家丁良才說，他不喝，是表明「不貪世上的快樂」，要「以主為樂」。', rest: 1.8 },
    ],
  },
  {
    id: 4, title: '他不剃頭：讓人看見他屬於誰', short: '不剃頭', music: .4,
    beats: [
      { say: '第二件，不剃頭。', shot: { pic: 'meal', see: [.05, .16, .42, .95], tall: [.06, .18, .4, .92], via: 'dark', push: 1 }, big: { title: true }, amb: { chatter: { g: .3, lp: 1600 }, fire: .22 }, lead: .8, rest: .8 },
      { say: '許願那一天，他的頭髮還很短。從那天起，頭髮一天一天長，旁人都看得見。', shots: [{ at: 0, pic: 'vow-day', see: [.05, .06, .56, .95], tall: [.08, .06, .5, .92], via: 'dark' }, { at: 3.6, pic: 'vow-grow', see: [.05, .06, .66, .95], tall: [.08, .06, .5, .92], via: 'dark' }], big: [{ line: '許願那一天' }, { at: 3.6, line: '日子久了' }], amb: { field: .35, wind: .12 }, rest: 1.8 },
      { say: '長髮是記號，證明他歸給了神。聖經說，這個憑據「是在他頭上」。', shot: { pic: 'meal', see: [.08, .18, .3, .6], tall: [.08, .18, .3, .6], push: 1.05, via: 'fade' }, amb: { chatter: { g: .2, lp: 1200 }, fire: .22 }, big: { verse: '那離俗歸神的憑據|是在他頭上', ref: '民數記 6:7' }, rest: 1.1 },
      { say: '大祭司額上有一面金牌，刻著「歸耶和華為聖」。', shot: { pic: 'plate', see: [.16, .22, .84, .7], tall: [.28, .2, .73, .75], aside: .11, via: 'fade' }, big: { gold: HOLY, ref: '出埃及記 28:36' }, amb: { wind: .14 }, rest: .7 },
      { say: '拿細耳人沒有金牌。他的記號，就是這一頭長髮。', shot: { pic: 'p-he', see: [.12, 0, .56, .9], tall: [.12, 0, .56, .9], free: true, via: 'fade', push: 1.05 }, big: { gold: HOLY, ref: '民數記 6:8' }, rest: .7 },
      { say: '人一看見，就知道他屬於神。', rest: 1.8 },
    ],
  },
  {
    id: 5, title: '他不靠近死人：守住給神的日子', short: '不靠近死人', music: 0,
    beats: [
      { say: '第三件，不靠近死人。', shot: { pic: 'fu1', see: [.05, .08, .95, .95], tall: [.2, .1, .62, .95], via: 'dark', push: 1.04 }, big: { title: true }, amb: { steps: .5, wind: .25 }, lead: .8, rest: .9 },
      { say: '為什麼？神是賜生命的神，歸給他的人，要遠離死亡。以色列人碰過死人，或進過停放死人的帳棚，就不潔淨了，要到營地外面住七天，用水潔淨，才能回到神面前。', shots: [{ at: 0, pic: 'fu1', see: [.05, .08, .95, .95], tall: [.2, .1, .62, .95] }, { at: 6.6, pic: 'fu1', see: [.46, .34, .98, .84], tall: [.42, .3, .86, .8], wide: [.05, .08, .95, .95] }, { at: 12.1, pic: 'outside-camp', see: [.06, .1, .72, .95], tall: [.12, .1, .54, .9], wide: [.06, .14, .7, .6], via: 'fade' }, { at: 15.5, pic: 'outside-camp', see: [.12, .08, .72, .72], tall: [.36, .1, .74, .6], wide: [.12, .14, .7, .56] }], big: null, amb: { steps: { g: .34, lp: 1400, pan: .25 }, wind: .3 }, rest: .6 },
      { say: '拿細耳人的每一天，都歸給神，天天都要潔淨。所以連父母過世，他也不能靠近遺體，和大祭司一樣。萬一碰到了，先前的日子都不算，要從頭來過。可以想見，這有多難。', shot: { pic: 'fu2', see: [.05, .08, .95, .95], tall: [.2, .1, .62, .95], via: 'fade' }, shots: [{ at: 1.2, pic: 'fu2', see: [.24, .1, .44, .62], tall: [.22, .1, .46, .66] }, { at: 5.3, pic: 'fu2', see: [.05, .08, .95, .95], tall: [.2, .1, .62, .95] }], big: [{ at: 0 }, { at: 1.9, gold: HOLY, ref: '民數記 6:8' }, { at: 5.4, verse: '他的父母|或是弟兄姊妹|死了的時候，他不可因他們|使自己不潔淨', ref: '民數記 6:7' }, { at: 12.3, verse: '先前的日子|要歸徒然', ref: '民數記 6:12' }], amb: { steps: { g: .2, lp: 900, pan: .3 }, wind: .36 }, rest: 1.4 },
      { say: '註釋家黃迦勒說，這「在人看來好像有點不近人情，但這是讓神居首位的見證」。', shot: { pic: 'fu3', see: [.05, .08, .95, .95], tall: [.2, .1, .62, .95], via: 'sweep' }, big: null, amb: { steps: { g: .08, lp: 500, pan: .35 }, wind: .4 }, rest: .9 },
      { say: '三件事合起來，就是拿細耳人的精神：甘願放下，專心歸給神。', shot: { pic: 'fu4', see: [.05, .08, .95, .95], tall: [.2, .1, .62, .95], via: 'fade' }, big: { line: '甘願放下，專心歸給神', at: 3 }, amb: { wind: .45 }, music: .4, rest: 2 },
    ],
    stop: { say: '一般人和祭司，也要守這三件事嗎？打開「比一比」，可以自己看。', go: 'compare', label: '比一比' },
  },
  {
    id: 6, title: '聖經為什麼|特別講他們？', short: '為什麼講他們', music: .4,
    beats: [
      { say: '聖經為什麼特別講他們？', shot: { pic: 'sinai', see: [.04, .1, .7, .95], tall: [.06, .1, .5, .95], via: 'dark' }, big: { title: true }, amb: { wind: .24 }, lead: .8, rest: .7 },
      { say: '神領以色列人出了埃及，在西奈山對全體百姓說，他們要作「聖潔的國民」。', big: { verse: '你們要歸我作祭司的國度|為聖潔的國民', ref: '出埃及記 19:6', at: 4.9 }, rest: 1 },
      { say: '拿細耳人就住在百姓中間，讓大家看見：普通人也能這樣歸給神。', shot: { pic: 'meal', see: [.04, .16, .62, .95], tall: [.05, .18, .4, .9], via: 'fade' }, big: null, amb: { chatter: .3, fire: .22 }, rest: 1 },
      { say: '然而，幾百年後，以色列國富裕了，許多人卻忘了神。', shot: { pic: 'youth-wide', see: [.36, .1, .96, .95], tall: [.37, .22, .74, .8], via: 'dark', push: 1.05 }, big: { verse: '既得飽足|心就高傲，忘記了我', ref: '何西阿書 13:6', at: 3.3 }, amb: { banquet: .4 }, rest: 1 },
      { say: '他們大碗喝酒。窮人欠債，哪怕只是一雙鞋的錢，也被賣作奴僕。', shots: [{ at: 1.7, pic: 'sandals', see: [.04, .1, .7, .95], tall: [.05, .1, .5, .95], via: 'fade' }], big: [{ at: 0 }, { at: 3.7, verse: '為一雙鞋|賣了窮人', ref: '阿摩司書 2:6' }], amb: { banquet: { g: .24, lp: 1200 } }, rest: 1 },
      { say: '可以想見，這時候作拿細耳人，很不容易。身邊的人喝酒享樂，他不喝；他的長髮，誰都看得見。', shot: { pic: 'youth-wide', see: [.16, .06, .58, .95], tall: [.18, .06, .52, .92], via: 'fade' }, shots: [{ at: 7.3, pic: 'youth-wide', see: [.2, .04, .46, .5], tall: [.2, .04, .48, .54], push: 1.05 }], big: null, amb: { banquet: { g: .34, lp: 1500 } }, rest: 1.2 },
      { say: '先知阿摩司來替神傳話：再不回頭，就會被擄走。他也提醒他們神做過的事：', shot: { pic: 'prophet', see: [.06, .1, .7, .95], tall: [.1, .1, .5, .9], via: 'fade' }, big: null, amb: { court: .3, wind: .12 }, rest: .5 },
      { say: '領他們出埃及，帶他們走過曠野，把應許的地給他們。', sets: [{ at: .1, gifts: 1 }, { at: 1.6, gifts: 2 }, { at: 3.4, gifts: 3 }], amb: { steps: .2, wind: .24 }, rest: .7 },
      { say: '還有：「我從你們子弟中興起先知，又從你們少年人中興起拿細耳人。」', sets: [{ at: .3, gifts: 4 }, { at: 3.6, gifts: 5 }], amb: { banquet: .2 }, rest: 1.1 },
      { say: '這樣的人，也是神給百姓的。可以說，先知用話提醒，拿細耳人用生活提醒：你們屬於神。', rest: .8 },
      { say: '所以聖經特別講他們。', rest: 1.3 },
      { say: '百姓卻不領情。他們拿酒給拿細耳人喝，要他破壞向神許的願。', set: null, shot: { pic: 'youth-wine', see: [.12, .06, .62, .95], tall: [.18, .06, .54, .92], via: 'fade' }, big: { verse: '你們卻給|拿細耳人酒喝', ref: '阿摩司書 2:12', at: 2.6 }, amb: { banquet: .5 }, hit: 'pour', music: 0, rest: .9 },
      { say: '他們又叫先知「不要說預言」，祭司要趕阿摩司走。', shot: { pic: 'amaziah', see: [.04, .06, .66, .95], tall: [.115, .1, .5, .8], via: 'fade' }, big: { verse: '囑咐先知說：不要說預言', ref: '阿摩司書 2:12' }, amb: { court: .3 }, rest: 1 },
      { say: '為什麼？註釋家唐佑之說，拿細耳人的奉獻精神，「對他們是一種譴責」。', shot: { pic: 'youth-wine', see: [.2, .04, .4, .5], tall: [.18, .04, .44, .56], via: 'fade', push: 1.05 }, big: null, amb: { banquet: { g: .3, lp: 900 } }, rest: .7 },
      { say: '看見有人認真歸給神，他們受不了，就想把他拉下來。', rest: .7 },
      { say: '推開神派來的人，也就是推開神。', rest: 1.2 },
      { say: '百姓還是不聽。幾十年後，神讓強國亞述攻下京城，把他們擄走，正像阿摩司說的。', shot: { pic: 'exile', see: [.02, .1, .62, .95], tall: [.1, .18, .48, .95], via: 'dark', push: 1.04 }, big: { verse: '亞述王攻取了撒瑪利亞|將以色列人擄到亞述', ref: '列王紀下 17:6', at: 3.3 }, amb: { wind: .4, steps: .3 }, music: .3, rest: 1.4 },
      { say: '許多人忘記了神，這些少年人卻記得自己屬於神。這件難得的事，聖經替他們記了下來。', shot: { pic: 'youth-wide', see: [.24, .06, .46, .5], tall: [.22, .06, .48, .54], via: 'dark', push: 1.06 }, big: [{ at: 0 }, { at: 1.8, verse: '又從你們少年人中|興起拿細耳人', ref: '阿摩司書 2:11' }], amb: { banquet: { g: .14, lp: 700 }, wind: .1 }, music: .4, rest: 2 },
    ],
  },
  {
    id: 7, title: '神呼召他們|做什麼？', short: '神的呼召', music: .4,
    beats: [
      { say: '神對每一個拿細耳人，要求都一樣：專心歸給他。', shot: { pic: 'p-he', see: [.12, 0, .56, .9], tall: [.12, 0, .56, .9], free: true, via: 'dark', push: 1.06 }, big: { title: true }, amb: { wind: .14 }, lead: .8, rest: .9 },
      { say: '一般許願的人，聖經沒有說還有別的工作。', big: null, rest: .7 },
      { say: '參孫不一樣，願不是他自己許的。神先定了，他一出生就是拿細耳人。', shot: { pic: 'samson-mother', see: [.08, .07, .66, .95], tall: [.14, .08, .54, .95], free: true, via: 'fade' }, big: { verse: '這孩子一出胎|就歸神作拿細耳人', ref: '士師記 13:5', at: 4 }, amb: { field: .35 }, rest: .9 },
      { say: '往回推幾百年，阿摩司還沒出生，以色列人離開神，被非利士人管了四十年。神要參孫開始救他們。', shots: [{ at: 0, pic: 'high-place', see: [.02, .1, .7, .95], tall: [.3, .1, .68, .86], wide: [.04, .13, .7, .78], via: 'fade' }, { at: 4.7, pic: 'philistines', see: [.06, .08, .68, .95], tall: [.18, .1, .58, .95], wide: [.04, .12, .7, .78], via: 'fade' }, { at: 7.4, pic: 'samson-gate', see: [.02, .03, .64, .95], tall: [.08, .03, .5, .95], via: 'fade' }], big: [{ at: 0 }, { at: 7.7, verse: '起首拯救以色列人|脫離非利士人的手', ref: '士師記 13:5' }], amb: { night: .4, steps: .2 }, rest: .8 },
      { say: '他力氣很大，扛走過城門，卻不看重自己的身分，一再親近敬拜別神的非利士女子。後來，他告訴一個女人：剃掉長髮，他就沒有力氣了。她收了敵人的錢，趁他睡著，叫人來剃掉。', shots: [{ at: 2.4, pic: 'samson-secret', see: [.04, .04, .6, .62], tall: [.1, .04, .58, .62], wide: [.04, .03, .62, .56], via: 'dark' }, { at: 8.4, pic: 'samson-secret', see: [.02, .03, .72, .95], tall: [.08, .04, .58, .95], wide: [.04, .03, .7, .7] }, { at: 13.9, pic: 'samson-sleep', see: [.06, .14, .7, .95], tall: [.12, .14, .6, .95], wide: [.1, .18, .64, .68], via: 'fade' }], hit: 'cut', hitAt: 17.3, big: null, amb: { night: .4 }, rest: 1 },
      { say: '力氣是神給的。他自己說了出去，沒有守住歸給神的記號，神離開了他，他被抓去坐牢。最後，他求神再給一次力量，推倒柱子，和仇敵同死。', shots: [{ at: 2.4, pic: 'samson-secret', see: [.04, .04, .6, .62], tall: [.1, .04, .58, .62], wide: [.04, .03, .62, .56], via: 'fade' }, { at: 7.6, pic: 'samson-mill', see: [.1, .04, .62, .95], tall: [.16, .04, .56, .9], via: 'dark' }, { at: 9.95, pic: 'samson-pillars', see: [.1, .06, .66, .95], tall: [.16, .06, .58, .95], via: 'dark' }], amb: { banquet: .3 }, rest: 1.4 },
      { say: '像參孫這樣，還沒出生就定了要一生歸給神的，還有兩個人：撒母耳一生不剃頭，施洗約翰一生不喝酒。聖經沒有叫他們倆拿細耳人，但神也給了他們工作。', set: { people: BORN, of: BORN }, amb: { wind: .14 }, rest: .9 },
      { say: '撒母耳出生以前，母親就許願把他獻給神。那時百姓拜別的神。神在夜裡叫撒母耳，這孩子回答：「請說，僕人敬聽！」長大後，他叫百姓「專心歸向耶和華」。非利士人來攻打，他為百姓禱告，神把他們打退了。', set: null, shots: [{ at: 0, pic: 'hannah', see: [.08, .1, .66, .95], tall: [.14, .1, .56, .95], via: 'fade' }, { at: 4.8, pic: 'high-place', see: [.02, .1, .7, .95], tall: [.3, .1, .68, .86], wide: [.04, .13, .7, .78], via: 'fade' }, { at: 7.75, pic: 'samuel-night', see: [.14, .06, .6, .95], tall: [.18, .06, .56, .92], via: 'fade' }, { at: 13.1, pic: 'samuel-mizpah', see: [.06, .07, .7, .95], tall: [.09, .1, .53, .95], via: 'fade' }], big: [{ at: 0 }, { at: 11.5, verse: '請說，僕人敬聽', ref: '撒母耳記上 3:10' }, { at: 13.1 }, { at: 15.9, verse: '專心歸向耶和華', ref: '撒母耳記上 7:3' }, { at: 22, verse: '從此|非利士人就被制伏', ref: '撒母耳記上 7:13' }], amb: { court: .3, wind: .2 }, rest: 1 },
      { say: '約一千年後，救主耶穌快要來了。神先派施洗約翰來預備人心。他住在曠野，過得和別人不同，有人說他被鬼附著。然而，他「使許多以色列人回轉，歸於主」。', shots: [{ at: 0, pic: 'john-wild', see: [.06, .04, .46, .56], tall: [.1, .04, .42, .52], via: 'fade' }, { at: 8.1, pic: 'john-wild', see: [.08, .08, .64, .95], tall: [.14, .08, .54, .95] }, { at: 14, pic: 'john-river', see: [.1, .04, .62, .95], tall: [.18, .04, .54, .92], via: 'fade' }], big: [{ at: 0 }, { at: 14.9, verse: '使許多以色列人回轉，歸於主', ref: '路加福音 1:16' }], amb: { river: .5 }, rest: 1 },
      { say: '三個人工作不同，都是為了幫助百姓。', set: { people: BORN, of: BORN }, big: null, amb: { wind: .14 }, rest: .7 },
    ],
    stop: { say: '這裡有六組人物。聖經直接叫拿細耳人的，是參孫和阿摩司時代的少年人。另外四組，只有一部分相同。點一幅畫，聽他們的故事。', go: 'people', set: { people: 'all' } },
  },
  {
    id: 8, title: '神要的|不只是這幾個人', short: '不只這幾個人', music: .5,
    beats: [
      { say: '那個用手蓋住杯子的人，日子滿了。他來獻祭，剃下長髮，放進煮祭肉的火裡，願就還完了。', shots: [{ at: 0, pic: 'meal', see: [.1, .18, .56, .95], tall: [.12, .18, .5, .95], via: 'dark' }, { at: 3.7, pic: 'offer', see: [.04, .1, .8, .95], tall: [.06, .2, .5, .92], wide: [.1, .25, .64, .95], via: 'fade', push: 1.05 }], set: null, big: [{ title: true }, { at: 3.6 }], amb: { fire: .6, lamb: .12 }, lead: .8, rest: 1 },
      { say: '他又可以喝酒，回到平常的日子。', shot: { pic: 'meal-after', see: [.03, .16, .66, .95], tall: [.1, .18, .56, .9], via: 'fade' }, big: { verse: '然後拿細耳人|可以喝酒', ref: '民數記 6:20' }, amb: { chatter: .4, fire: .22 }, hit: 'pour', rest: .9 },
      { say: '那麼，平常的日子，就不屬於神了嗎？', shot: { pic: 'meal-after', see: [.1, .18, .5, .7], tall: [.1, .18, .5, .75], push: 1.05 }, big: null, amb: { chatter: { g: .2, lp: 900 }, fire: .22 }, rest: 1.2 },
      { say: '不是的。寫完拿細耳人的條例，聖經接著寫的，是給全體以色列人的祝福：', shot: { pic: 'village-dark', see: [.02, .1, .98, .95], tall: [.3, .3, .74, .9], via: 'dark', push: 1.04 }, big: null, amb: { night: .35 }, rest: .5 },
      { say: '「願耶和華賜福給你，保護你。」', shot: { pic: 'village', see: [.02, .1, .98, .95], tall: [.3, .3, .74, .9], via: 'lights', push: 1.04 }, big: { verse: '願耶和華賜福給你，保護你', ref: '民數記 6:24' }, rest: 1.8 },
      { say: '沒有許願的人，也在這祝福裡。神要的，是全體百姓都歸給他。聖經說，當初全體以色列人，也是「歸耶和華為聖」，後來卻離開了神。', shots: [{ at: 3.5, pic: 'israel', see: [.04, .2, .7, .95], tall: [.08, .3, .52, .95], via: 'fade' }, { at: 12.4, pic: 'high-place', see: [.02, .1, .7, .95], tall: [.3, .1, .68, .86], wide: [.04, .13, .7, .78], via: 'dark', push: 1.04 }], big: [{ at: 0 }, { at: 10.2, gold: HOLY, ref: '耶利米書 2:3' }, { at: 12.4 }], amb: { night: .2, wind: .2 }, rest: 1 },
      { say: '但是神沒有放棄他們。先知撒迦利亞說，將來有一天，神要作全地的王。到那時，大家平常過日子用的東西，也都專屬於神：馬的鈴鐺上，有「歸耶和華為聖」，和大祭司的金牌一樣；家家煮飯的鍋，也歸神為聖，可以煮獻祭的肉。', shots: [{ at: 0, pic: 'land', see: [.04, .1, .7, .95], tall: [.06, .1, .5, .95], via: 'fade', push: 1.05 }, { at: 13, pic: 'bells', see: [.12, .1, .66, .9], tall: [.27, .02, .64, .72], via: 'fade' }, { at: 14.8, pic: 'bell-near', see: [.2, .04, .6, .8], tall: [.2, .04, .56, .84], wide: [.14, .3, .66, .78], via: 'fade', push: 1.04 }, { at: 16.6, pic: 'plate', see: [.16, .22, .84, .7], tall: [.28, .2, .73, .75], aside: .11, via: 'fade' }, { at: 19.1, pic: 'pots', see: [.08, .06, .66, .95], tall: [.1, .03, .58, .9], wide: [.1, .3, .66, .92], via: 'fade' }], big: [{ at: 0 }, { gold: HOLY, ref: '撒迦利亞書 14:20', at: 15 }, { gold: HOLY, ref: '出埃及記 28:36', at: 16.6 }, { at: 19.1 }], amb: { bells: .4, fire: .3 }, rest: 1.8 },
      { say: '東西是這樣，人也是這樣。平常的日子，怎麼歸給神？傳講耶穌的保羅，對信耶穌的人說：「你們或吃或喝，無論做什麼，都要為榮耀神而行。」連吃一頓飯，都可以感謝神，也為同桌的人著想。', shots: [{ at: 0, pic: 'p-after', see: [.12, 0, .56, .9], tall: [.12, 0, .56, .9], free: true, via: 'fade', push: 1.05 }, { at: 6.7, pic: 'corinth', see: [.08, .1, .66, .95], tall: [.09, .1, .53, .95], via: 'fade' }, { at: 15.6, pic: 'meal-after', see: [.03, .16, .98, .95], tall: [.36, .16, .8, .92], wide: [.03, .18, .98, .9], via: 'fade' }], big: [{ at: 0 }, { at: 10.6, verse: '你們或吃或喝，無論做什麼，都要為榮耀神而行', ref: '哥林多前書 10:31' }, { at: 15.6 }], amb: { chatter: .3, fire: .22 }, rest: 1.2 },
      { say: '普通的人，平常的日子，一樣可以專屬於神。', shot: { pic: 'p-after', see: [.12, 0, .56, .9], tall: [.12, 0, .56, .9], free: true, via: 'fade', push: 1.05 }, big: { gold: HOLY }, amb: { wind: .14 }, rest: 2.6 },
    ],
  },
];
