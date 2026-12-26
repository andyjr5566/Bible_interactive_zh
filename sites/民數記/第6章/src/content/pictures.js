// 畫的資料。lamps：會閃的燈火 [左, 上, 光的半徑]；at：排成長條時露出畫的哪一段（0 左、1 右）
const MEAL = [[.074, .13, .1], [.452, .262, .08]];
export const lamps = {
  meal: MEAL, 'meal-short': MEAL, 'meal-mid': MEAL, 'meal-after': MEAL,
  hannah: [[.07, .485, .13]], 'samson-sleep': [[.08, .185, .11]], 'samuel-night': [[.113, .42, .12]], zechariah: [[.08, .21, .2]],
  pots: [[.37, .95, .2]], offer: [[.36, .7, .14]],
};
export const gifts = [
  { pic: 'exodus', at: .28, name: '出埃及' }, { pic: 'wilderness', at: .3, name: '曠野' }, { pic: 'land', at: .3, name: '應許之地' },
  { pic: 'prophet', at: .02, name: '先知' }, { pic: 'youth-wide', at: .29, name: '拿細耳人' },
];
