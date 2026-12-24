import meta from './meta.js';
import { LINES } from './script.js';
import dur from './voice.json';
import voices from './voices.json';
import { manual } from '../manual/kits.js';
import { ordination } from './kits.js';

const mods = import.meta.glob('./scenes/?.js', { eager: true, import: 'default' });
const films = [{ id: 'ordination', name: '亞倫當祭司的那一天', of: 'abcdefg' }];
export default {
  ...meta, chapters: [8], kits: ['priest', 'bull', 'flock', 'tent', 'manual', 'ordination'], ownKits: { manual, ordination },
  warm: ['rack', 'foldtunic', 'foldrobe', 'foldephod', 'breastplate', 'crownset', 'oilhorn', 'oiljar', 'bloodbowl', 'breadbasket', 'cake0', 'cake1', 'cake2', 'staffmat', 'crowd', 'crowdbow', 'manual_dipper', 'claypot', 'lamp', 'home'],
  lights: ['night', 'morning', 'day', 'dusk', 'tent'], films,
  scenes: [...films[0].of].map((id) => mods[`./scenes/${id}.js`]),
  lines: LINES, dur, voices,
};
