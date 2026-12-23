import { mountStory } from './story/shell.js';
import { isWardrobeHash } from './ui/state.js';
import './style.css';

const app = document.querySelector('#app');
const originalHash = location.hash;
const root = document.createElement('div');
root.className = 'story-shell';
app.append(root);
let wardrobe, wardrobeRoot, pendingHash;
const story = mountStory(root, { onWardrobe: openWardrobe });

async function openWardrobe(hash) {
  if (wardrobe) { wardrobe.navigate(hash); return; }
  pendingHash = hash;
  if (wardrobeRoot) return;
  story.setActive(false);
  wardrobeRoot = document.createElement('div');
  app.append(wardrobeRoot);
  const target = wardrobeRoot;
  const { mountWardrobe } = await import('./main.js');
  if (wardrobeRoot !== target) return;
  wardrobe = mountWardrobe(wardrobeRoot, { hash: pendingHash, onClose: closeWardrobe });
  wardrobeRoot.querySelector('[data-act="story"]')?.focus();
}

function closeWardrobe() {
  wardrobe?.dispose();
  wardrobeRoot?.remove();
  wardrobe = wardrobeRoot = null;
  story.setActive(true);
  history.replaceState(null, '', story.hash());
  (root.querySelector('.story-ask:not([hidden]) .main') ?? root.querySelector('[data-action="wardrobe"]'))?.focus();
}

window.addEventListener('hashchange', () => {
  const hash = location.hash;
  if (isWardrobeHash(hash)) openWardrobe(hash);
  else {
    if (wardrobeRoot) closeWardrobe();
    story.navigateHash(hash);
  }
});
if (isWardrobeHash(originalHash)) openWardrobe(originalHash);

