// 瀏覽人數計數：建置時由 tools/visitCount.mjs 放進每個網站與總覽首頁（新網站不必登記）。
// 畫面上什麼都不顯示，任何一步失敗都安靜略過；數字在 wiki 的「網站統計」頁看。
//
// 規則必須和 wiki 完全一樣（wiki 的 quartz/util/visitCounter.ts、visitStats.ts）：
// 兩邊在同一個網域，共用 localStorage 的 bwz-visits（今天算過哪些頁）和 bwz-online（在線訊號）。
// 改這裡要同時改 wiki；兩邊的測試用同一組固定值把關。
function biVisitCount(siteKey, env) {
  try {
    const w = env || window;
    const now = () => (env && env.now ? env.now() : Date.now());
    const { hostname, pathname } = w.location;
    const base = '/Bible_interactive_zh';
    let namespace = null;
    if (hostname === 'localhost' || hostname === '127.0.0.1') namespace = 'bwzh-7q3k9x-test';
    else if (hostname === 'andyjr5566.github.io' && (pathname === base || pathname.startsWith(base + '/'))) namespace = 'bwzh-7q3k9x';
    if (!namespace) return;

    const read = key => { try { return w.localStorage.getItem(key); } catch { return null; } };
    const write = (key, value) => { try { w.localStorage.setItem(key, JSON.stringify(value)); } catch {} };

    const hit = async key => {
      const controller = new AbortController();
      const timer = w.setTimeout(() => controller.abort(), 5000);
      try {
        const res = await w.fetch('https://abacus.jasoncameron.dev/hit/' + namespace + '/' + key, {
          signal: controller.signal, cache: 'no-store', credentials: 'omit', referrerPolicy: 'origin'
        });
        const value = res.ok ? (await res.json()).value : null;
        return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
      } catch {
        return null;
      } finally {
        w.clearTimeout(timer);
      }
    };

    // ---- 瀏覽次數：同一個瀏覽器、同一個網站、同一個本地日期只算一次 ----
    let pageKey = 's-home';
    if (siteKey !== 'home') {
      // 64 位元 FNV-1a（UTF-8 位元組）
      let hash = BigInt('0xcbf29ce484222325');
      for (const byte of new TextEncoder().encode(siteKey)) {
        hash = BigInt.asUintN(64, (hash ^ BigInt(byte)) * BigInt('0x100000001b3'));
      }
      pageKey = 's-' + hash.toString(16).padStart(16, '0');
    }

    const loadViews = () => {
      const date = new Date(now());
      const pad = n => String(n).padStart(2, '0');
      const today = date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
      try {
        const data = JSON.parse(read('bwz-visits'));
        if (data && data.date === today && Array.isArray(data.pages)) {
          return { date: today, pages: data.pages.filter(p => typeof p === 'string') };
        }
      } catch {}
      return { date: today, pages: [] };
    };

    const countView = async () => {
      if (loadViews().pages.includes(pageKey)) return;
      const [page] = await Promise.all([hit(pageKey), hit('site-views')]);
      if (page === null) return;
      const views = loadViews();
      write('bwz-visits', { date: views.date, pages: [...new Set([...views.pages, pageKey])] });
      // 日期與時段固定用台灣時間
      const taipei = new Date(now() + 8 * 60 * 60 * 1000).toISOString();
      for (const key of ['d-' + taipei.slice(0, 10), 'h-' + taipei.slice(11, 13),
        w.innerWidth <= 800 ? 'dev-mobile' : 'dev-desktop']) void hit(key);
    };

    // ---- 在線訊號：畫面看得到時，所有分頁合起來 60 秒送一次 ----
    const empty = { t: 0, v: 0, online: null, claim: 0 };
    let memory = null;
    const parseSample = raw => {
      try {
        const data = JSON.parse(raw);
        const num = n => (typeof n === 'number' && Number.isFinite(n) ? n : 0);
        if (data && typeof data === 'object') {
          const sample = { t: num(data.t), v: num(data.v), online: typeof data.online === 'number' ? data.online : null, claim: num(data.claim) };
          if (Math.max(sample.t, sample.claim) <= now() + 2000) return sample;
        }
      } catch {}
      return empty;
    };
    const last = sample => Math.max(sample.t, sample.claim);
    const loadSample = () => {
      const stored = parseSample(read('bwz-online'));
      const kept = memory && parseSample(JSON.stringify(memory));
      return kept && last(kept) > last(stored) ? kept : stored;
    };
    const saveSample = sample => { memory = sample; write('bwz-online', sample); };

    const tick = async () => {
      try {
        if (w.document.visibilityState !== 'visible') return;
        const t = now();
        const prev = loadSample();
        if (t - last(prev) < 58000) return;
        saveSample({ ...prev, claim: t }); // 先佔位再送
        const v = await hit('online-beats');
        if (v === null) return;
        const dt = t - prev.t;
        const dv = v - prev.v;
        const online = prev.t > 0 && dt >= 45000 && dt <= 150000 && dv > 0 ? Math.max(1, Math.round(dv * 60000 / dt)) : null;
        saveSample({ t, v, online, claim: t });
      } catch {}
    };

    countView().catch(() => {});
    w.document.addEventListener('visibilitychange', () => { void tick(); });
    w.setInterval(() => { void tick(); }, 5000);
    void tick();
  } catch {}
}
