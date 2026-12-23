// 每一段的場景、鏡頭、走位，一幕一個檔（acts/）。
import a1 from './acts/act1.js';
import a2 from './acts/act2.js';
import a3 from './acts/act3.js';
import a4 from './acts/act4.js';
import a5 from './acts/act5.js';
import a6 from './acts/act6.js';
import a7 from './acts/act7.js';

export const STAGE = { ...a1, ...a2, ...a3, ...a4, ...a5, ...a6, ...a7 };
