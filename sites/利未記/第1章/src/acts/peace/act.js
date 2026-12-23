import meta from './meta.js';
import { LINES } from './script.js';
import dur from './voice.json';
import voices from './voices.json';
import { peace } from './kits.js';

const mods = import.meta.glob('./scenes/?.js', { eager: true, import: 'default' });
const films = [{ id: 'peace', name: '平安祭', of: 'abcdefg' }];

export default {
  ...meta, chapters: [3, 7],
  kits: ['priest', 'peace'], ownKits: { peace },
  warm: ['home', 'mat', 'cake', 'wafer', 'flat', 'board', 'fattail', 'kidneys', 'suet', 'breast', 'thigh', 'loaf', 'loafh', 'basket', 'spread', 'meatdish', 'morsel', 'cup', 'raisin', 'lamp', 'campfire', 'jug', 'basin', 'hearth'],
  lights: ['morning', 'day', 'dusk'], films,
  scenes: [...films[0].of].map((id) => mods[`./scenes/${id}.js`]),
  lines: LINES, dur, voices,
};
