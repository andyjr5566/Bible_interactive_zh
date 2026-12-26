// 畫的資料。lamps：會閃的燈火 [左, 上, 光的半徑]；at：排成長條時露出畫的哪一段（0 左、1 右）
const MEAL = [[.074, .13, .1], [.452, .262, .08]];
export const lamps = {
  meal: MEAL, 'meal-after': MEAL,
  hannah: [[.07, .485, .13]], 'samson-sleep': [[.08, .185, .11]], 'samson-secret': [[.087, .7, .1]], 'samuel-night': [[.113, .42, .12]], zechariah: [[.08, .21, .2]],
  pots: [[.37, .95, .2]], 'pots-tall': [[.74, .62, .14]], offer: [[.36, .7, .14]],
};
export const gifts = [
  { pic: 'exodus', at: .28, name: '出埃及' }, { pic: 'wilderness', at: .3, name: '曠野' }, { pic: 'land', at: .3, name: '應許之地' },
  { pic: 'prophet', at: .02, name: '先知' }, { pic: 'youth-wide', at: .29, name: '拿細耳人' },
];
/** 直拿手機：畫鋪滿整個螢幕時只看得到四分之一寬。數字是對準的左右位置（0 左、1 右），兩個數字是從哪裡慢慢移到哪裡 */
export const upright = {
  meal: .23, 'meal-after': .28, 'p-he': .31, 'p-high': .31, 'p-weaver': .31, 'p-farmer': .31, 'p-after': .32,
  'vow-day': [.25, .3], 'vow-grow': [.2, .5], wilderness: [.17, .55], sinai: [.24, .58], offer: .285, israel: [.2, .5], land: [.2, .46],
  fu1: [.62, .34], fu2: .34, fu3: .34, fu4: .34, 'outside-camp': [.22, .5], village: .45, 'village-dark': .45, bells: .45, 'bell-near': .385,
  'youth-wide': .29, 'youth-wine': .325, sandals: [.2, .5], prophet: [.18, .42], amaziah: [.42, .2], exile: [.17, .5],
  'samson-mother': .27, 'high-place': [.22, .46], philistines: [.18, .42], 'samson-gate': .33, 'samson-secret': [.16, .46], 'samson-sleep': .325, 'samson-mill': .3, 'samson-pillars': .28,
  hannah: .26, 'samuel-bring': [.22, .46], 'samuel-night': .32, 'samuel-mizpah': .21, zechariah: [.22, .28], 'john-wild': .25, 'john-river': [.32, .35], 'john-prison': .22,
  damascus: .21, corinth: [.44, .23], 'paul-harbour': [.29, .35], 'four-court': .35, 'four-pay': [.38, .2], 'four-walk': [.3, .57], arrest: .34,
};
/** 要看的東西在畫的下半部：直拿手機把畫往上提，從這個高度（0 上、1 下）開始看，才不會被字蓋住 */
export const raised = { sinai: .3, offer: .24, village: .3, 'village-dark': .3, 'bell-near': .3, 'samson-sleep': .2 };
/** 橫的裁不出來，另外畫了直的：[畫, 一定要看得到的範圍] */
export const standing = { plate: ['plate-tall', [.12, .1, .88, .8]], pots: ['pots-tall', [.06, .04, .97, .7]] };
