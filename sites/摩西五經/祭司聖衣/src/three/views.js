// 鏡頭看哪裡：y 看的高度、h 畫面要裝下多高、w 多寬、yaw 從哪邊看（度，正數是往祭司的左手邊繞）、pitch 往下看幾度。
// close 是「看織紋」。x、z 不寫就是身體中線、前面的布面。單位公尺。
export const WHOLE = { y: .95, h: 2.08, w: .95, yaw: -14, pitch: 4 };
export const VIEW = {
  trousers: { y: .80, h: 1.06, w: .7, yaw: -20, pitch: 4, close: { x: .06, y: .98, h: .22, yaw: -8, pitch: 4 } },
  tunic: { y: .92, h: 1.94, w: .95, yaw: -20, pitch: 4, close: { x: 0, y: 1.27, h: .26, yaw: -4, pitch: 3 } },
  check: { y: .92, h: 1.94, w: .95, yaw: -20, pitch: 4, close: { x: 0, y: 1.28, h: .24, yaw: -4, pitch: 3 } },
  sash: { y: .80, h: 1.52, w: .7, yaw: -12, pitch: 3, close: { x: 0, y: 1.22, h: .24, yaw: 0, pitch: 2 } },
  cap: { y: 1.66, h: .56, w: .5, yaw: -24, pitch: 6, close: { x: .03, y: 1.76, h: .18, yaw: -20, pitch: 6 } },
  robe: { y: .92, h: 1.94, w: .95, yaw: -20, pitch: 4, close: { x: 0, y: .19, h: .30, yaw: -6, pitch: 6 } },
  ephod: { y: .92, h: 1.78, w: .9, yaw: -22, pitch: 5, close: { x: .17, y: .86, h: .26, yaw: 34, pitch: 3 } },
  band: { y: 1.10, h: .62, w: .62, yaw: -14, pitch: 4, close: { x: .06, y: 1.165, h: .2, yaw: -8, pitch: 2 } },
  breast: { y: 1.34, h: .52, w: .56, yaw: -10, pitch: 3, close: { x: 0, y: 1.32, h: .29, yaw: -4, pitch: 2 } },
  urim: { y: 1.335, h: .38, w: .4, yaw: -10, pitch: 34, close: { x: 0, y: 1.40, h: .2, yaw: -6, pitch: 44 } },
  crown: { y: 1.68, h: .6, w: .54, yaw: -24, pitch: 6, close: { x: .03, y: 1.79, h: .2, yaw: -20, pitch: 6 } },
  plate: { y: 1.69, h: .46, w: .44, yaw: -8, pitch: 3, close: { x: 0, y: 1.73, h: .14, yaw: 0, pitch: 0 } },
  feet: { y: .12, h: .48, w: .6, yaw: -24, pitch: 16, close: { x: 0, y: .06, h: .26, yaw: -20, pitch: 20 } },
};
// 穿上的樣子：down 從上往下、up 從下往上、wrap 從背後繞到前面、set 從前面裝上。[物件名字們, 樣子, 秒數]，一段接一段。
export const DON = {
  trousers: [[['trousers', 'cord'], 'up', 1.5]],
  tunic: [[['tunic'], 'down', 2]], check: [[['check'], 'down', 2]],
  sash: [[['sash'], 'wrap', 1.7], [['sashknot'], 'down', .3]],
  cap: [[['cap'], 'wrap', 1.4]], crown: [[['crown'], 'wrap', 1.6]],
  robe: [[['robe', 'trim'], 'down', 2.2], [['bells'], 'pop', .9]],
  ephod: [[['apron'], 'wrap', 1.5], [['strap'], 'down', .7], [['gold', 'onyx', 'onyxname'], 'set', .7]],
  vest: [[['vest', 'strap'], 'down', 1.6], [['gold', 'onyx', 'onyxname'], 'set', .7]],
  band: [[['band'], 'wrap', 1.1], [['bandtie'], 'down', .5]],
  breast: [[['cloth', 'back', 'setting', 'gold', 'lace', 'stones'], 'set', 1.3]],
  plate: [[['plate', 'platetext'], 'set', .9], [['platecord'], 'wrap', .7]],
};
