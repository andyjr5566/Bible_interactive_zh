import meta from './meta.js';
import { LINES } from './script.js';
import dur from './voice.json';
import voices from './voices.json';
import { manual } from './kits.js';

const mods = import.meta.glob('./scenes/?.js', { eager: true, import: 'default' });
const films = [{ id: 'manual', name: '給祭司的條例', of: 'abcde' }];
export default {
  ...meta, chapters: [1, 4, 6, 7, 17], kits: ['priest', 'manual'], ownKits: { manual },
  warm: ['claypot','potbroken','bronzepot','potsoup','potstones','scourer','manual_dipper','manual_hide','firelog','woodstack','stool','poker','portionmat','chunk','leg','ribs','loin','handful','tear','flourbowl','cake','fattail','suet','breast','thigh','morsel','meatdish','bedding','home','lamp'],
  lights: ['night', 'morning', 'day', 'dusk'], films,
  scenes: [...films[0].of].map(id => mods[`./scenes/${id}.js`]),
  lines: LINES, dur, voices,
};
