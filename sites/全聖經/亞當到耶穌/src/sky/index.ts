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
import { createLabels } from './ui/labels';
import { createWords } from './ui/words';
import { isTall } from './world';
import type { CameraPose, Film, Levels, SkyView } from './types';
import { Quaternion, Vector3 } from 'three';
import { createExplorer } from './explore';
import { last } from './film/timeline';

const levelsForMap: Levels = {
  common: 1, gold: 1, cyan: 1, tribes: 1, band: 1, density: .75, shine: .55, dawn: .3, light: 1,
  ground: 0, man: 0, fire: 0, sit: 0, birth: 0, lamps: 0, ark: 0, gather: 0, david: 0, beam: 0,
};

function glide(from: CameraPose, to: CameraPose, t: number): CameraPose {
  return {
    position: new Vector3(...from.position).lerp(new Vector3(...to.position), t).toArray(),
    quaternion: new Quaternion(...from.quaternion).slerp(new Quaternion(...to.quaternion), t).toArray(),
    fov: to.fov,
  };
}

const visitedKey = 'adam-jesus:sky-visited';
function visited() {
  try { return localStorage.getItem(visitedKey) === '1'; } catch { return false; }
}
function remember() {
  try { localStorage.setItem(visitedKey, '1'); } catch {}
}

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

export async function openSky(host: HTMLElement, options: { onCanvas(personId: string | null): void }): Promise<SkyView> {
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
  let exploring = false;
  let transition: { camera: CameraPose; levels: Levels; ground: boolean; elapsed: number } | undefined;
  const chrome = createChrome(host, player, sound, seek, {
    onCanvas() {
      if (!exploring) remember();
      options.onCanvas(exploring ? explorer.selected : null);
    },
    onExplore() {
      remember();
      const t = chrome.cover ? 1.6 : player.t;
      const aspect = width / height;
      const shot = film.shots[last(film.shots, t)].frame;
      const ground = (isTall(aspect) ? shot.tall ?? shot.wide : shot.wide).kind === 'ground';
      transition = { camera: cameraAt(film, t, aspect, map), levels: levelsAt(film, t), ground, elapsed: 0 };
      explore(null);
    },
    cover: initial === undefined,
  });
  const explorer = createExplorer(host, chrome.top, map, data as unknown as GenealogyData, stage, () => {
    exploring = false;
    transition = undefined;
    explorer.hide();
    history.replaceState(history.state, '', location.pathname + location.search);
    chrome.replay();
  });

  function explore(id: string | null) {
    exploring = true;
    chrome.leave();
    explorer.show(id);
    stage.setWords(null);
  }

  function drawMap(dt: number) {
    explorer.tick(dt);
    let camera = explorer.pose();
    // 拉得很遠時星星擠在一起，暗一點才看得出一群一群
    let levels = { ...levelsForMap, tribes: Math.min(1, .3 + explorer.scale * 1.9) };
    let explore = 1;
    if (transition && document.documentElement.dataset.motion !== 'off') {
      const t = Math.min(1, (transition.elapsed += dt) / (transition.ground ? 1.4 : 2));
      explore = t * t * (3 - 2 * t);
      for (const key of Object.keys(levels) as (keyof Levels)[]) {
        levels[key] = transition.levels[key] * (1 - explore) + levels[key] * explore;
      }
      if (transition.ground) {
        if (t < .5) camera = transition.camera;
        levels.light *= Math.abs(2 * t - 1);
      } else camera = glide(transition.camera, camera, explore);
    }
    if (explore === 1) transition = undefined;
    stage.draw({ t: player.t, clock, levels, camera, explore });
    explorer.el.hidden = !!transition;
    if (!transition) explorer.draw();
  }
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
    if (exploring) explorer.resize();
    else words.prepare(player.t, isTall(w / h));
  }

  function seek(t: number) {
    player.seek(t);
    chrome.reveal();
    words.prepare(player.t, isTall(width / height));
  }

  if (initial !== undefined) seek(initial);
  if (import.meta.env.DEV || initial !== undefined) {
    window.__sky = { player, film, seek(t) { chrome.stop(); seek(t); } };
  }

  function draw(now: number) {
    const dt = (now - previous) / 1000;
    previous = now;
    clock += dt;
    frame = requestAnimationFrame(draw);
    if (exploring) return drawMap(dt);
    player.tick(dt);
    const tall = isTall(width / height);
    const t = chrome.cover ? 1.6 : player.t;
    const levels = levelsAt(film, t);
    const camera = cameraAt(film, t, width / height, map);
    words.prepare(t, tall);
    stage.draw({ t, clock: t >= film.parts.at(-1)!.from ? t : clock, levels, camera, explore: 0 });
    const blocked = words.draw(t, levels, tall, height < 500, chrome.cover);
    blocked.push(...chrome.update());
    labels.draw(t, levels, tall, width, height, blocked);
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
    show(start = {}) {
      if (active) return;
      active = true;
      host.hidden = false;
      document.documentElement.classList.add('sky-open');
      fit();
      resize();
      const query = new URLSearchParams(location.search);
      if (start.explore || query.get('explore') === '1' || query.has('star') || (initial === undefined && visited())) {
        explore(start.personId ?? query.get('star'));
      }
      observer.observe(host);
      viewport?.addEventListener('resize', fit);
      visibility();
    },
    selected: () => exploring ? explorer.selected : null,
    positions() {
      const positions = new Map<string, { x: number; y: number }>();
      for (const id of map.stars.keys()) {
        const { x, y, visible } = stage.star(id);
        if (visible && x >= 0 && y >= 0 && x <= width && y <= height) positions.set(id, { x, y });
      }
      return positions;
    },
    hide() {
      if (!exploring) remember();
      explorer.hide();
      exploring = false;
      transition = undefined;
      active = false;
      visibility();
      observer.disconnect();
      viewport?.removeEventListener('resize', fit);
      host.hidden = true;
      document.documentElement.classList.remove('sky-open');
    },
  };
}
