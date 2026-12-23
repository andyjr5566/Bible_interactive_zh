import meta from './meta.js';
import { LINES } from './script.js';
import dur from './voice.json';
import voices from './voices.json';
const mods = import.meta.glob('./scenes/?.js', { eager: true, import: 'default' });
const films = [{ id: 'bull', name: '公牛', of: 'abcdefghijk' }, { id: 'flock', name: '羊', of: 'lmn' }, { id: 'bird', name: '鳥', of: 'opq' }];
const scenes = [...films.map((f) => f.of).join('')].map((i) => mods[`./scenes/${i}.js`]);

export default {
  ...meta, chapters: [1, 6],
  kits: ['priest', 'bull', 'flock', 'bird'],
  warm: ['log', 'basin', 'hide', 'leg', 'home', 'tub', 'ashpile', 'jug', 'pail', 'mat', 'dove', 'crop', 'fleece'],
  lights: ['dusk', 'day', 'morning', 'dawn'],
  films, scenes, lines: LINES, dur, voices,
};
