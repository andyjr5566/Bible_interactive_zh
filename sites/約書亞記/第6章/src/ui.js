// 畫面上的字和按鈕：都像剪出來的紙條
const el = (tag, cls, html = '') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
const HORN = '<svg viewBox="0 0 40 26" aria-hidden="true"><path d="M2 20c10 5 21 1 25-15l9 3C32 25 14 31 2 23z"/></svg>';
const SUN = '<svg class="sun" viewBox="0 0 40 26" aria-hidden="true"><circle cx="20" cy="13" r="7"/><path d="M20 0v4m0 18v4M7 13h4m18 0h4M11 4l3 3m12 12 3 3M11 22l3-3M26 7l3-3"/></svg>';
export function createUI({ acts, onJump, onStart, onToggle, onAgain, onShout, onVolume, onSpeed }) {
  const root = document.querySelector('.ui'), go = root.querySelector('.title button');
  const tools = root.querySelector('.tools');
  const lap = el('div', 'lap', `<b></b><span></span>`); root.append(lap);
  const tag = el('div', 'tag', '<b></b><i></i>'); root.append(tag);
  const verse = el('figure', 'verse', '<blockquote></blockquote><figcaption></figcaption>'); root.append(verse);
  const ask = el('button', 'btn shout', ''); root.append(ask);
  const note = el('p', 'note'); root.append(note);
  const bar = el('div', 'bar'), play = el('button', 'btn', '暫停'), again = el('button', 'btn', '從頭看'), vol = el('label', 'vol', '<span>音量</span><input type="range" min="0" max="100" value="80" aria-label="音量">');
  const buttons = [];
  if (acts.length > 1) {
    const nav = el('nav', 'acts');
    nav.setAttribute('aria-label', '故事的段落');
    acts.forEach(({ title }, index) => {
      const button = el('button', 'btn');
      button.textContent = title;
      button.onclick = () => onJump(index);
      nav.append(button);
      buttons.push(button);
    });
    bar.append(nav);
  }
  const cover = el('div', 'cover');
  root.append(cover);
  const controls = el('div', 'controls'), fold = el('button', 'btn fold');
  const speeds = el('div', 'speeds', '<span>速度</span>');
  speeds.setAttribute('role', 'group');
  speeds.setAttribute('aria-label', '播放速度');
  const rates = [0.75, 1, 1.5, 2];
  const choices = ['慢', '正常', '快', '最快'].map((label, i) => {
    const button = el('button', 'btn', label);
    button.title = `${label}（${rates[i]} 倍）`;
    button.setAttribute('aria-label', button.title);
    button.onclick = () => api.speed(rates[i]);
    speeds.append(button);
    return button;
  });
  controls.append(play, again, vol);
  bar.append(controls, speeds);
  bar.id = 'menu';
  fold.setAttribute('aria-controls', bar.id);
  root.append(bar, fold);

  function read(key) { try { return localStorage.getItem(key); } catch { return null; } }
  function save(key, value) { try { localStorage.setItem(key, value); } catch { /* 只記這一次 */ } }
  let closed = read('jericho-menu') === 'closed', ended = false;
  function measure() {
    const edge = fold.getBoundingClientRect().left - 8;
    const crowded = [verse, note, ask].some(item => item.getBoundingClientRect().right > edge);
    const top = bar.inert
      ? innerWidth <= 640 || crowded ? fold.getBoundingClientRect().top : innerHeight - 24
      : bar.getBoundingClientRect().top;
    root.style.setProperty('--menu', `${innerHeight - top}px`);
  }
  function menu(hide) {
    bar.inert = hide;
    bar.classList.toggle('closed', hide);
    tools.classList.toggle('closed', hide);
    if (hide) tools.querySelector('details').open = false;
    fold.textContent = hide ? '選單' : '收起';
    fold.setAttribute('aria-expanded', String(!hide));
    measure();
  }
  fold.onclick = () => {
    closed = !bar.inert;
    save('jericho-menu', closed ? 'closed' : 'open');
    menu(closed);
  };
  const observer = new ResizeObserver(measure);
  for (const item of [bar, fold, verse, note, ask, root]) observer.observe(item);
  menu(closed);
  go.onclick = () => { api.started(); onStart(); }; play.onclick = onToggle; again.onclick = onAgain; ask.onclick = onShout;
  const range = vol.querySelector('input'); range.oninput = () => onVolume(range.value / 100);
  addEventListener('keydown', (e) => { if (e.code === 'Space' && !e.target.closest?.('button,input,dialog,summary')) { e.preventDefault(); onToggle(); } });
  let vKey = null, words = [], icons = null, filled = -1, tagName = '';
  const api = {
    speed(v) {
      const rate = rates.includes(v) ? v : 1;
      choices.forEach((button, i) => button.setAttribute('aria-pressed', String(rate === rates[i])));
      save('jericho-speed', rate);
      onSpeed(rate);
    },
    ready() {
      document.body.classList.add('ready');
      api.speed(Number(read('jericho-speed')));
      onVolume(range.value / 100);
      go.textContent = '開始';
      go.disabled = false;
      if (!document.querySelector('dialog[open]')) go.focus({ preventScroll: true });
    },
    started() { document.body.classList.add('on'); },
    playing(p) { play.textContent = p ? '暫停' : '播放'; },
    current(id) {
      buttons.forEach((button, i) => {
        if (acts[i].id === id) button.setAttribute('aria-current', 'true');
        else button.removeAttribute('aria-current');
      });
    },
    fade(opacity) { cover.style.opacity = opacity; },
    ask(on, text) {
      ask.textContent = text || '';
      document.body.classList.toggle('asking', on);
      if (on) ask.focus({ preventScroll: true });
    },
    end(on) {
      document.body.classList.toggle('ended', on);
      if (ended !== on) menu(on ? false : closed);
      ended = on;
    },
    note(text) {
      if (text && note.textContent !== text) note.textContent = text;
      note.classList.toggle('show', !!text);
    },
    badge(o) {
      lap.classList.toggle('show', !!o);
      if (!o) return;
      const key = o.icon + o.total;
      if (icons !== key) {
        icons = key;
        lap.querySelector('span').innerHTML = (o.icon === 'sun' ? SUN : HORN).repeat(o.total);
        filled = -1;
      }
      if (lap.firstChild.textContent !== o.text) lap.firstChild.textContent = o.text;
      if (filled !== o.n) {
        filled = o.n;
        lap.querySelectorAll('svg').forEach((svg, i) => svg.classList.toggle('full', i < filled));
      }
    },
    tag(o) {
      const on = !!o && o.on; tag.classList.toggle('show', on); if (!on) return;
      if (tagName !== o.name || tag.children[1].textContent !== (o.note || '')) { tagName = o.name; tag.children[0].textContent = o.name; tag.children[1].textContent = o.note || ''; }
      tag.style.transform = `translate(${(o.x * innerWidth).toFixed(1)}px, ${Math.max(tag.offsetHeight + 8, o.y * innerHeight).toFixed(1)}px) translate(-50%, -100%)`;
    },
    /** 經文：一個詞一個詞浮出來 */
    verse(item, t) {
      if (item !== vKey) { vKey = item; if (item) { const [, , lines, ref] = item, bq = verse.children[0]; bq.innerHTML = ''; words = []; bq.style.setProperty('--n', Math.max(...lines.map((l) => [...l].length))); for (const line of lines) { const p = el('span', 'line'); for (const ch of line) { const s = el('span', 'ch'); s.textContent = ch; p.append(s); words.push(s); } bq.append(p); } verse.children[1].textContent = ref; } }
      verse.classList.toggle('show', !!item && t < item[1] - 0.45);
      if (item) { const k = (t - item[0]) / 0.105; words.forEach((w, i) => { w.style.opacity = Math.min(1, Math.max(0, (k - i) / 3)); }); verse.children[1].style.opacity = Math.min(1, Math.max(0, (k - words.length) / 5)); }
    },
  };
  return api;
}
