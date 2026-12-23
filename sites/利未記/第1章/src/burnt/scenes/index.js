// 每段一個檔。做好的段都在這個資料夾；有新檔時存一次這個檔，開發伺服器才會看到。
const mods = import.meta.glob('./?.js', { eager: true, import: 'default' });
/** 三個故事，各有哪幾段 */
export const FILMS = [{ id: 'bull', name: '公牛', of: 'abcdefghijk' }, { id: 'flock', name: '羊', of: 'lmn' }, { id: 'bird', name: '鳥', of: 'opq' }];
export const SCENES = [...FILMS.map((f) => f.of).join('')].map((i) => mods[`./${i}.js`]);
