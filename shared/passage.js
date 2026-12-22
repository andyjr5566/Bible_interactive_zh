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
    layer.className = 'bi-passage' + (withTitle ? ' bi-passage-arriving' : ' bi-passage-out');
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
    const still = layer.querySelector('.bi-passage-still');
    // 從鏡頭目前的位置接著往前推，不跳回原位
    const at = still ? getComputedStyle(still).transform : 'none';
    if (still) {
      still.style.animation = 'none';
      still.style.transform = at;
      still.getBoundingClientRect();
    }
    layer.classList.add('bi-passage-release');
    if (still) still.style.transform = 'scale(1.15)';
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
  }

  // 讀者剛從首頁進來：退回還留在瀏覽器裡的首頁，馬上就能收回書頁，不必整頁重載
  function goHome(target, home) {
    try {
      const here = window.navigation.currentEntry.index;
      const entries = window.navigation.entries();
      let i = here - 1;
      while (i >= 0 && new URL(entries[i].url).pathname === location.pathname) i -= 1;
      if (i >= 0 && [home.pathname, home.pathname + 'index.html'].includes(new URL(entries[i].url).pathname)) {
        const moved = window.navigation.traverseTo(entries[i].key);
        moved.finished.catch(() => {});
        // 讀者按了停止就留在原處；其他原因退不回去，改走一般連結
        moved.committed.catch(error => {
          if (error && error.name === 'AbortError') removeVeil();
          else location.href = target.href;
        });
        return;
      }
    } catch {}
    location.href = target.href;
  }

  document.addEventListener('keydown', event => {
    // 遮罩底下的東西還看不到，不讓鍵盤先操作；讀者按了鍵就是想開始，馬上揭開
    if (holding && ['Escape', 'Enter', ' ', 'Tab'].includes(event.key)) {
      event.preventDefault();
      release();
    } else if (veil && !holding && !veil.classList.contains('bi-passage-release') && ['Enter', ' ', 'Tab'].includes(event.key)) {
      event.preventDefault();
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
      goHome(target, home);
      // 換頁一直沒有發生（例如讀者按了停止）：把畫面還給讀者
      setTimeout(() => { if (veil === layer) removeVeil(); }, 8000);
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
