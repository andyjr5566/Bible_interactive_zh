import meta from './meta.js';
import { LINES } from './script.js';
import dur from './voice.json';
import voices from './voices.json';
import { sin } from './kits.js';

const mods = import.meta.glob('./scenes/?.js', { eager: true, import: 'default' });
const films = [{ id: 'sin', name: '贖罪祭', of: 'abcdef' }];

export default {
  ...meta, chapters: [4, 5, 6, 10],
  kits: ['priest', 'bird', 'tent', 'sin'], ownKits: { sin },
  warm: ['bowl', 'dab', 'staff', 'bier', 'pyre', 'cage', 'pouch', 'pouchopen', 'handmeal', 'plainbowl', 'oiljar', 'tear', 'knife', 'basin', 'dove'],
  lights: ['morning', 'day', 'dusk', 'tent'], films,
  scenes: [...films[0].of].map((id) => mods[`./scenes/${id}.js`]),
  lines: LINES, dur, voices,
};
