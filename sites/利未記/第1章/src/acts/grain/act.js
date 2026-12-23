import meta from './meta.js';
import { LINES } from './script.js';
import dur from './voice.json';
import voices from './voices.json';
import { grain } from './kits.js';
import { inspectScene } from './inspect.js';

const mods = import.meta.glob('./scenes/?.js', { eager: true, import: 'default' });
const films = [{ id: 'grain', name: '素祭', of: 'abcdefg' }];
const scenes = [...films[0].of].map((id) => mods[`./scenes/${id}.js`]);

export default {
  ...meta, chapters: [2, 6, 7],
  kits: ['priest', 'grain'], ownKits: { grain },
  warm: ['flourbowl', 'tear', 'tearb', 'tearc', 'dish', 'saltdish', 'oiljar', 'honeyjar', 'dipper', 'oven', 'lid', 'griddle', 'pan', 'platter', 'cake', 'wafer', 'flat', 'flatq', 'puff', 'handful', 'ears', 'stalk'],
  lights: ['morning', 'day', 'dusk'], films,
  scenes: scenes.map(inspectScene),
  lines: LINES,
  dur, voices,
};
