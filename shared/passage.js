function biPassage(config) {
  const started = Date.now();
  const passageKey = 'bible-interactive:passage';
  let record;
  try {
    const raw = sessionStorage.getItem(passageKey);
    sessionStorage.removeItem(passageKey);
    record = JSON.parse(raw);
  } catch {}

  function motionOff() {
    try { return localStorage.getItem('bible-interactive:motion') === 'off'; } catch { return false; }
  }

  if (motionOff()) {
    // 同時停用瀏覽器原生的跨頁轉場。
    const style = document.getElementById('bi-passage-style');
    if (style && style.sheet) style.sheet.disabled = true;
    return;
  }

  let veil = null;
  let holding = false;
  let navigating = false;

  function removeVeil() {
    if (veil) veil.remove();
    veil = null;
    holding = false;
    navigating = false;
  }

  function makeVeil(withTitle) {
    const layer = document.createElement('div');
    layer.className = 'bi-passage' + (withTitle ? '' : ' bi-passage-out');
    layer.setAttribute('role', 'status');
    layer.style.setProperty('--bi-passage-tone', config.tone);
    layer.style.setProperty('--bi-passage-ink', config.ink);

    const img = document.createElement('img');
    img.className = 'bi-passage-still';
    img.alt = '';
    img.setAttribute('decoding', 'sync');
    img.setAttribute('fetchpriority', 'high');
    img.addEventListener('error', () => { img.hidden = true; });
    img.src = window.innerWidth / window.innerHeight < 0.75
      ? config.stillTall : config.still;
    layer.appendChild(img);

    if (withTitle) {
      const shade = document.createElement('div');
      shade.className = 'bi-passage-shade';
      const caption = document.createElement('div');
      caption.className = 'bi-passage-caption';
      const title = document.createElement('div');
      title.className = 'bi-passage-title';
      title.textContent = config.title;
      const ref = document.createElement('div');
      ref.className = 'bi-passage-ref';
      ref.textContent = config.ref;
      const line = document.createElement('div');
      line.className = 'bi-passage-line';
      line.setAttribute('aria-hidden', 'true');
      caption.append(title, ref, line);
      layer.append(shade, caption);
      layer.addEventListener('click', release);
    }

    document.documentElement.appendChild(layer);
    veil = layer;
    return img;
  }

  function release() {
    if (!holding) return;
    holding = false;
    const layer = veil;
    layer.classList.add('bi-passage-release');
    setTimeout(() => { if (veil === layer) removeVeil(); }, 1400);
  }

  function isArrival() {
    try {
      const age = started - record.at;
      return record.dir === 'in' && age >= 0 && age < 30000 &&
        decodeURI(record.to) === decodeURI(location.pathname);
    } catch { return false; }
  }

  if (isArrival()) {
    makeVeil(true);
    holding = true;
    const layer = veil;
    let loaded = document.readyState === 'complete';
    window.addEventListener('load', () => { loaded = true; }, { once: true });

    function checkReady() {
      if (!holding || veil !== layer) return;
      const ready = config.ready ? document.querySelector(config.ready) : loaded;
      if (ready && Date.now() - started >= 500) release();
      else setTimeout(checkReady, 100);
    }

    setTimeout(checkReady, 0);
    setTimeout(() => { if (veil === layer) release(); }, Math.max(0, (config.hold === undefined ? 6000 : config.hold) - (Date.now() - started)));
    setTimeout(() => {
      if (holding && veil === layer) layer.classList.add('bi-passage-waiting');
    }, Math.max(0, 1600 - (Date.now() - started)));
  }

  document.addEventListener('keydown', event => {
    if (holding && ['Escape', 'Enter', ' '].includes(event.key)) {
      event.preventDefault();
      release();
    }
  });

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || motionOff()) return;
    const link = event.target && event.target.closest && event.target.closest('a[href]');
    if (!link || link.hasAttribute('target') || link.hasAttribute('download')) return;
    const target = new URL(link.href, document.baseURI);
    const home = new URL('../../', document.baseURI);
    if (target.origin !== location.origin || (target.pathname !== home.pathname && target.pathname !== home.pathname + 'index.html')) return;

    event.preventDefault();
    if (navigating) return;
    removeVeil();
    navigating = true;
    try {
      sessionStorage.setItem(passageKey, JSON.stringify({ dir: 'out', site: config.key, at: Date.now() }));
    } catch {}

    const img = makeVeil(false);
    const layer = veil;
    function navigate() {
      if (veil !== layer || !navigating) return;
      navigating = false;
      location.href = target.href;
    }
    setTimeout(navigate, 900);

    Promise.race([
      img.decode().catch(() => {}),
      new Promise(resolve => setTimeout(resolve, 350))
    ]).then(() => {
      if (veil !== layer || !navigating) return;
      // 先確立淡入前的樣式，讓瀏覽器能執行轉場。
      layer.getBoundingClientRect();
      layer.classList.add('bi-passage-enter');
      setTimeout(navigate, 450);
    });
  });

  window.addEventListener('pagehide', removeVeil);
  window.addEventListener('pageshow', event => { if (event.persisted) removeVeil(); });
}
