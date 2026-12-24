import meta from './meta.js';
import { LINES } from './script.js';
import dur from './voice.json';
import voices from './voices.json';
import { intro } from './kits.js';

const mods = import.meta.glob('./scenes/?.js', { eager: true, import: 'default' });
const films = [{ id: 'intro', name: '會幕前的一天', of: 'abc' }];
export default {
  ...meta, chapters: [1, ['exodus', 40]], kits: ['intro'], ownKits: { intro }, warm: ['home', 'lamp'],
  lights: ['morning', 'night'], films,
  scenes: [...films[0].of].map(id => mods[`./scenes/${id}.js`]),
  lines: LINES, dur, voices,
};
