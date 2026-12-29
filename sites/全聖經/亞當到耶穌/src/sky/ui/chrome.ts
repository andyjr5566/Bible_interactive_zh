import { createBackMenu } from '../../../../../../shared/backMenu';
import { button, h } from '../../ui/dom';
import { createViewSwitch } from '../../ui/view-switch';
import { partAt } from '../film/director';
import type { Player } from '../film/player';
import type { createSound } from '../sound';

export function createChrome(host: HTMLElement, player: Player, sound: ReturnType<typeof createSound>,
  seek: (t: number) => void, options: { onCanvas: () => void; onExplore: () => void; cover: boolean }) {
  const { film } = player;
  let cover = options.cover;
  let explored = false;
  const action = (label: string, click: () => void, kind = '') => button(label, click, 'sky-button ' + kind);
  const switcher = createViewSwitch('sky', options.onCanvas);
  switcher.classList.add('sky-switch');
  const top = h('header', { className: 'sky-top' }, createBackMenu(),
    h('strong', {}, '從亞當到耶穌'), switcher);

  function play() {
    cover = false;
    sound.unlock();
    player.play();
    activity();
  }
  function toggle() {
    if (player.playing) player.pause();
    else play();
  }
  const minutes = Math.max(1, Math.round(film.end / 60));
  const start = h('section', { className: 'sky-start' }, h('h1', {}, '從亞當到耶穌'),
    h('div', { className: 'sky-start-primary' }, action('看故事', play, 'sky-primary'), h('small', {}, `約 ${minutes} 分鐘`)),
    action('直接看星空', options.onExplore, 'sky-button sky-outline'));

  const sheet = h('dialog', { className: 'sky-sheet' });
  const close = action('關閉', () => sheet.close());
  function openSheet(list: boolean) {
    player.pause();
    const part = partAt(film, player.t);
    sheet.classList.toggle('sky-list', list);
    sheet.replaceChildren(close);
    if (list) {
      for (const p of film.parts) {
        const number = '〇一二三四五六七八九十'[p.id] ?? p.id;
        const item = action(`第${number}幕　${p.title}`, () => {
          sheet.close();
          seek(p.from);
          play();
        });
        if (p === part) item.setAttribute('aria-current', 'true');
        sheet.append(item);
      }
    } else {
      sheet.append(h('h2', {}, part.title), h('p', {}, part.more), h('cite', {}, part.ref));
    }
    sheet.showModal();
  }
  sheet.addEventListener('click', event => {
    if (event.target !== sheet) return;
    const box = sheet.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) sheet.close();
  });

  const pause = action('播放', toggle);
  const part = action('', () => openSheet(true), 'sky-part');
  const more = action('更多', () => openSheet(false));
  const audio = action('聲音', () => sound.turn(!sound.on));
  const speed = action(`${player.rate} 倍速`, () => { speeds.hidden = !speeds.hidden; });
  speed.setAttribute('aria-haspopup', 'true');
  const speeds = h('div', { className: 'sky-speed-list', hidden: true });
  for (const value of [0.75, 1, 1.25, 1.5, 2]) {
    const item = action(value === .75 ? '0.75 倍（慢）' : `${value} 倍`, () => {
      player.rate = value;
      speeds.hidden = true;
    });
    item.dataset.rate = String(value);
    speeds.append(item);
  }
  const skip = action('略過', options.onExplore);
  const thumb = h('span', { className: 'sky-thumb' });
  const slider = h('div', {
    className: 'sky-slider', role: 'slider', tabIndex: 0, 'aria-label': '播放進度',
    'aria-valuemin': 0, 'aria-valuemax': film.end,
  }, h('span', { className: 'sky-track' }, ...film.parts.map(p =>
    h('i', { style: 'left:' + p.from / film.end * 100 + '%' })), thumb));
  const bottom = h('nav', { className: 'sky-bottom', 'aria-label': '播放' }, slider, pause, part, more, audio, speed, skip, speeds);
  host.append(top, start, bottom, sheet);

  let dragging = false, resume = false;
  const move = (event: PointerEvent) => {
    const bounds = thumb.parentElement!.getBoundingClientRect();
    seek((event.clientX - bounds.left) / bounds.width * film.end);
  };
  slider.addEventListener('pointerdown', event => {
    if (dragging || event.button !== 0) return;
    dragging = true;
    resume = player.playing;
    player.pause();
    slider.setPointerCapture(event.pointerId);
    slider.focus({ preventScroll: true });
    move(event);
  });
  slider.addEventListener('pointermove', event => {
    if (slider.hasPointerCapture(event.pointerId)) move(event);
  });
  slider.addEventListener('lostpointercapture', () => {
    dragging = false;
    if (resume && !player.ended && !host.hidden && !document.hidden) play();
  });

  let lastMove = performance.now();
  function activity() { lastMove = performance.now(); }
  host.addEventListener('pointermove', activity);
  host.addEventListener('pointerdown', activity);
  host.addEventListener('focusin', activity);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') speeds.hidden = true;
    if (host.hidden || host.classList.contains('sky-exploring') || sheet.open || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target as Element;
    if (event.key === ' ' && !target.closest('button,summary,a')) {
      event.preventDefault();
      toggle();
    } else if (['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault();
      cover = false;
      seek(player.t + (['ArrowRight', 'ArrowUp'].includes(event.key) ? 5 : -5));
    }
    activity();
  });
  host.addEventListener('pointerdown', event => {
    if (!speeds.hidden && !speeds.contains(event.target as Node) && event.target !== speed) speeds.hidden = true;
  });

  function update() {
    const current = partAt(film, player.t);
    start.hidden = !cover;
    bottom.hidden = cover;
    if (player.ended && !explored) { explored = true; options.onExplore(); }
    const label = player.playing ? '暫停' : '播放';
    if (pause.textContent !== label) pause.textContent = label;
    if (part.textContent !== current.title) part.textContent = current.title;
    more.hidden = !current.more;
    const soundLabel = sound.on ? '有聲' : '靜音';
    if (audio.textContent !== soundLabel) {
      audio.setAttribute('aria-pressed', String(sound.on));
      audio.textContent = soundLabel;
    }
    const speedLabel = `${player.rate} 倍速`;
    if (speed.textContent !== speedLabel) speed.textContent = speedLabel;
    for (const item of speeds.children) {
      const button = item as HTMLButtonElement;
      if (button.dataset.rate === String(player.rate)) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    }
    slider.setAttribute('aria-valuenow', String(Math.min(film.end, Math.round(player.t * 10) / 10)));
    slider.style.setProperty('--sky-progress', player.t / film.end * 100 + '%');
    host.classList.toggle('sky-dim', player.playing && performance.now() - lastMove > 3000);
    const controls = [...top.children, bottom];
    return controls.filter(node => !node.hasAttribute('hidden')).map(node => node.getBoundingClientRect());
  }

  return {
    update, top, get cover() { return cover; },
    replay() {
      explored = false;
      seek(0);
      play();
    },
    leave() {
      speeds.hidden = true;
      player.playing = false;
      sound.hush();
      sound.mix({}, 0);
      host.classList.remove('sky-dim');
    },
    stop() {
      resume = false;
      player.pause();
      if (sheet.open) sheet.close();
    },
    reveal() { cover = false; activity(); },
  };
}
