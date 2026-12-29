import './sky.css';
import data from '../data/genealogy.json';
import type { GenealogyData } from '../data/types';
import { story } from './content/story';
import durations from './content/voice.json';
import { buildSkyMap } from './map';
import { createFilm } from './film/timeline';
import { cameraAt, levelsAt } from './film/director';
import { createPlayer, type Player } from './film/player';
import { createSound } from './sound';
import { createStage } from './stage';
import { createChrome } from './ui/chrome';
import { createCounter } from './ui/count';
import { createLabels } from './ui/labels';
import { createWords } from './ui/words';
import { isTall } from './world';
import type { Film } from './types';

export interface SkyView { show(): void; hide(): void }

declare global {
  interface Window {
    __sky?: { player: Player; film: Film; seek(t: number): void };
  }
}

function debugTime(film: Film) {
  const query = new URLSearchParams(location.search);
  if (query.has('t')) return Number(query.get('t'));
  if (!query.has('part')) return undefined;
  const part = Number(query.get('part'));
  const beat = Number(query.get('beat') || 1);
  const voice = film.voices.find(v => v.id === `s${part}-${beat}`);
  return (voice?.at ?? film.parts.find(p => p.id === part)?.from ?? 0) + Number(query.get('plus'));
}

export async function openSky(host: HTMLElement, options: { onCanvas(personId?: string): void }): Promise<SkyView> {
  const map = buildSkyMap(data as unknown as GenealogyData);
  const film = createFilm(story, durations, map);
  const sound = createSound();
  const player = createPlayer(film, sound);
  const initial = debugTime(film);
  host.classList.add('sky-view');
  const viewport = window.visualViewport;
  function fit() {
    if (!viewport || viewport.scale !== 1) return;
    host.style.height = viewport.height + 'px';
    host.style.width = viewport.width + 'px';
  }
  fit();
  // 舞台建立時就要知道手機畫面的大小。
  host.style.visibility = 'hidden';
  host.hidden = false;
  const stage = await createStage(host, map).finally(() => {
    host.hidden = true;
    host.style.visibility = '';
  });
  stage.setFilm(film);
  const labels = createLabels(host, map, film, stage);
  const words = createWords(host, film, stage);
  const counter = createCounter(host, stage);
  const chrome = createChrome(host, player, sound, seek, () => options.onCanvas(), () => counter.touch(), initial === undefined);
  let width = 0, height = 0, clock = 0, previous = 0, frame = 0;
  let active = false;
  const observer = new ResizeObserver(resize);

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h || (width === w && height === h)) return;
    width = w;
    height = h;
    stage.resize(w, h);
    host.classList.toggle('sky-portrait', isTall(w / h));
    host.classList.toggle('sky-low', h < 500 && !isTall(w / h));
    words.prepare(player.t, isTall(w / h));
  }

  function seek(t: number) {
    player.seek(t);
    chrome.reveal();
    counter.reset();
    words.prepare(player.t, isTall(width / height));
  }

  if (initial !== undefined) seek(initial);
  if (import.meta.env.DEV || initial !== undefined) {
    window.__sky = { player, film, seek(t) { chrome.stop(); seek(t); } };
  }
  host.querySelector('canvas')?.addEventListener('click', event => {
    if (player.waiting) counter.touch(event.offsetX, event.offsetY);
  });

  function draw(now: number) {
    const dt = (now - previous) / 1000;
    previous = now;
    clock += dt;
    player.tick(dt);
    const tall = isTall(width / height);
    const t = chrome.cover ? 1.6 : player.t;
    const levels = levelsAt(film, t);
    const camera = cameraAt(film, t, width / height, map);
    counter.update(levels, clock, !!player.waiting);
    words.prepare(t, tall);
    stage.draw({ t, clock, levels, camera });
    counter.draw();
    const blocked = words.draw(t, levels, tall, height < 500, chrome.cover);
    blocked.push(...chrome.update());
    labels.draw(t, levels, tall, width, height, blocked);
    frame = requestAnimationFrame(draw);
  }

  function visibility() {
    cancelAnimationFrame(frame);
    if (!active || document.hidden) {
      chrome.stop();
      return;
    }
    resize();
    previous = performance.now();
    draw(previous);
  }
  document.addEventListener('visibilitychange', visibility);
  return {
    show() {
      if (active) return;
      active = true;
      host.hidden = false;
      document.documentElement.classList.add('sky-open');
      fit();
      observer.observe(host);
      viewport?.addEventListener('resize', fit);
      visibility();
    },
    hide() {
      active = false;
      visibility();
      observer.disconnect();
      viewport?.removeEventListener('resize', fit);
      host.hidden = true;
      document.documentElement.classList.remove('sky-open');
    },
  };
}
