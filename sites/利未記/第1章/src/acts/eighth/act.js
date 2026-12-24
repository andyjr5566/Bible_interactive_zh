import meta from './meta.js';
import { LINES } from './script.js';
import dur from './voice.json';
import voices from './voices.json';
import { ordination } from '../ordination/kits.js';
import { eighth } from './kits.js';

const mods = import.meta.glob('./scenes/?.js', { eager: true, import: 'default' });
const films = [{ id: 'eighth', name: '第八天', of: 'abcde' }];
export default {
  ...meta, chapters: [9], kits: ['bull', 'flock', 'tent', 'ordination', 'eighth'],
  ownKits: { ordination, eighth }, films, lights: ['morning', 'day', 'dusk'],
  warm: ['bloodbowl', 'crowd', 'crowdbow', 'fat', 'chunk', 'log', 'flourbowl', 'staffmat'],
  scenes: [...films[0].of].map((id) => mods[`./scenes/${id}.js`]),
  lines: LINES, dur, voices,
};
