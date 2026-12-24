import meta from './meta.js';
import { LINES } from './script.js';
import dur from './voice.json';
import voices from './voices.json';
import { guilt } from './kits.js';

const mods = import.meta.glob('./scenes/?.js', { eager: true, import: 'default' });
const films = [{ id: 'guilt', name: '贖愆祭', of: 'abcde' }];
export default {
  ...meta, chapters: [5, 6, 7],
  kits: ['priest', 'guilt'], ownKits: { guilt },
  warm: ['home', 'hearth', 'sack', 'sackrow', 'rowrope', 'sackopen', 'sackfill', 'grainjar', 'jarlid', 'scoop', 'bundle', 'scale', 'silver', 'purse', 'bedding', 'flapcorner', 'lamp', 'campfire', 'mat', 'basin', 'board', 'fattail', 'suet', 'kidneys', 'morsel', 'meatdish', 'cake'],
  lights: ['day', 'night', 'morning', 'dusk'], films,
  scenes: [...films[0].of].map(id => mods[`./scenes/${id}.js`]),
  lines: LINES, dur, voices,
};
