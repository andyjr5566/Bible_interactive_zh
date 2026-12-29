import { createBackMenu } from '../../../../../../shared/backMenu';
import { button, h } from '../../ui/dom';
import { partAt } from '../film/director';
import type { Player } from '../film/player';
import type { createSound } from '../sound';

export function createChrome(host: HTMLElement, player: Player, sound: ReturnType<typeof createSound>,
  seek: (t: number) => void, onCanvas: () => void, count: () => void, cover: boolean) {
  const { film } = player;
  const action = (label: string, click: () => void, kind = '') => button(label, click, 'sky-button ' + kind);
  const sky = action('星空', () => {});
  const canvas = action('畫布', onCanvas);
  sky.setAttribute('aria-pressed', 'true');
  canvas.setAttribute('aria-pressed', 'false');
  const top = h('header', { className: 'sky-top' }, createBackMenu(),
    h('strong', {}, '從亞當到耶穌'), h('div', { className: 'sky-switch' }, sky, canvas));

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
  const start = h('section', { className: 'sky-start' }, h('h1', {}, '從亞當到耶穌'),
    action('開始', play, 'sky-primary'), action('直接看畫布', onCanvas, 'sky-quiet'));
  const ask = h('div', { className: 'sky-ask' }, action('點天上的星，數數看', count), action('繼續', play, 'sky-primary'));
  const end = h('div', { className: 'sky-ask' },
    action('從頭再看', () => { seek(0); play(); }, 'sky-primary'), action('看家譜畫布', onCanvas));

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
  const thumb = h('span', { className: 'sky-thumb' });
  const slider = h('div', {
    className: 'sky-slider', role: 'slider', tabIndex: 0, 'aria-label': '播放進度',
    'aria-valuemin': 0, 'aria-valuemax': film.end,
  }, h('span', { className: 'sky-track' }, ...film.parts.map(p =>
    h('i', { style: 'left:' + p.from / film.end * 100 + '%' })), thumb));
  const bottom = h('nav', { className: 'sky-bottom', 'aria-label': '播放' }, pause, slider, part, more, audio);
  host.append(top, start, ask, end, bottom, sheet);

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
    if (host.hidden || sheet.open || event.altKey || event.ctrlKey || event.metaKey) return;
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

  function update() {
    const current = partAt(film, player.t);
    start.hidden = !cover;
    ask.hidden = !player.waiting;
    end.hidden = !player.ended || dragging;
    bottom.hidden = cover || !!player.waiting || (player.ended && !dragging);
    const label = player.playing ? '暫停' : '播放';
    if (pause.textContent !== label) pause.textContent = label;
    if (part.textContent !== current.title) part.textContent = current.title;
    more.hidden = !current.more;
    const soundLabel = sound.on ? '有聲' : '靜音';
    if (audio.textContent !== soundLabel) {
      audio.setAttribute('aria-pressed', String(sound.on));
      audio.textContent = soundLabel;
    }
    slider.setAttribute('aria-valuenow', String(Math.min(film.end, Math.round(player.t * 10) / 10)));
    slider.style.setProperty('--sky-progress', player.t / film.end * 100 + '%');
    host.classList.toggle('sky-dim', player.playing && performance.now() - lastMove > 3000);
    const controls = [...top.children, bottom, ask, end];
    return controls.filter(node => !node.hasAttribute('hidden')).map(node => node.getBoundingClientRect());
  }

  return {
    update, get cover() { return cover; },
    stop() {
      resume = false;
      player.pause();
      if (sheet.open) sheet.close();
    },
    reveal() { cover = false; activity(); },
  };
}
