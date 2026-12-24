import { createBackMenu } from '../../../../shared/backMenu.ts';
import { createAbout } from './about.js';

const ui = document.querySelector('.ui');
const tools = document.createElement('div');
tools.className = 'tools';
tools.append(createBackMenu(), createAbout());
ui.prepend(tools);

async function start() {
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) throw new Error();
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  await import('./film.js');
}

start().catch(() => {
  document.body.classList.remove('ready', 'on', 'cover-shot');
  ui.querySelector('.big')?.remove();
  const error = document.createElement('div');
  error.className = 'error';
  error.textContent = '這個瀏覽器打不開立體畫面，換一個瀏覽器或另一台裝置試試。';
  ui.querySelector('.title').append(error);
});
