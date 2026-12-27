import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { injectVisitCount, VISIT_MARK } from '../tools/visitCount.mjs';

const biVisitCount = new Function(readFileSync(new URL('../shared/visitCount.js', import.meta.url), 'utf8') + '\nreturn biVisitCount;')();

// 這組固定值和 wiki 的 quartz/util/visitStats.test.ts 相同，兩邊的算法跑掉就會不過。
const KEY_VECTORS = [
  ['創世記/第6章', 's-dcc9e72a10b8209e'],
  ['全聖經/亞當到耶穌', 's-1c03d69ca8804d82'],
  ['home', 's-home'],
];
const TIME_VECTORS = [
  ['2026-12-31T15:59:59Z', 'd-2026-12-31', 'h-23'],
  ['2026-12-31T16:00:00Z', 'd-2027-01-01', 'h-00'],
];

const settle = () => new Promise(resolve => setTimeout(resolve, 10));

// 假的瀏覽器環境：fetch 只記下網址，不連網路
function fakeEnv({ host = 'andyjr5566.github.io', path = '/Bible_interactive_zh/x/', width = 390, at = '2026-12-31T15:59:59Z', store = new Map(), fail = false, visible = 'visible' } = {}) {
  const env = {
    calls: [], options: [], clock: Date.parse(at), intervals: [], store,
    location: { hostname: host, pathname: path },
    innerWidth: width,
    localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
    document: { visibilityState: visible, addEventListener() {} },
    setTimeout, clearTimeout,
    setInterval: fn => env.intervals.push(fn),
    now: () => env.clock,
    fetch: async (url, options) => {
      env.calls.push(url.replace('https://abacus.jasoncameron.dev/hit/', ''));
      env.options.push(options);
      if (fail) throw new Error('離線');
      return { ok: true, json: async () => ({ value: 100 + env.calls.length }) };
    },
  };
  return env;
}
const keys = env => env.calls.map(call => call.split('/')[1]).filter(key => key !== 'online-beats').sort();

test('固定值：網站代號、台灣日期與時段', async () => {
  for (const [siteKey, expected] of KEY_VECTORS) {
    const env = fakeEnv();
    biVisitCount(siteKey, env);
    await settle();
    assert.ok(keys(env).includes(expected), siteKey);
  }
  for (const [at, day, hour] of TIME_VECTORS) {
    const env = fakeEnv({ at });
    biVisitCount('home', env);
    await settle();
    assert.deepEqual(keys(env), [day, 'dev-mobile', hour, 's-home', 'site-views'].sort());
  }
});

test('同一天只算一次，和 wiki 共用紀錄；換日再算', async () => {
  const at = '2026-12-27T04:00:00Z';
  const first = fakeEnv({ at, width: 1280 });
  biVisitCount('home', first);
  await settle();
  assert.ok(keys(first).includes('dev-desktop'));
  assert.ok(first.options.every(o => o.credentials === 'omit' && o.referrerPolicy === 'origin'));
  assert.deepEqual(JSON.parse(first.store.get('bwz-visits')).pages, ['s-home']);

  const again = fakeEnv({ at, store: first.store });
  biVisitCount('home', again);
  await settle();
  assert.deepEqual(keys(again), []);

  const nextDay = fakeEnv({ at: '2026-12-29T04:00:00Z', store: first.store });
  biVisitCount('home', nextDay);
  await settle();
  assert.equal(keys(nextDay).length, 5);
});

test('在線訊號：60 秒內不重送，之後算出人數', async () => {
  const env = fakeEnv({ at: '2026-12-27T04:00:00Z' });
  biVisitCount('home', env);
  await settle();
  const beats = () => env.calls.filter(c => c.endsWith('/online-beats')).length;
  assert.equal(beats(), 1);
  env.clock += 30_000;
  env.intervals[0]();
  await settle();
  assert.equal(beats(), 1);
  env.clock += 30_000;
  env.intervals[0]();
  await settle();
  assert.equal(beats(), 2);
  const sample = JSON.parse(env.store.get('bwz-online'));
  assert.equal(sample.t, env.clock);
  assert.ok(sample.online >= 1);
});

test('命名空間、其他網域、畫面看不到、連不上', async () => {
  const local = fakeEnv({ host: '127.0.0.1', path: '/x' });
  biVisitCount('home', local);
  const other = fakeEnv({ host: 'example.com' });
  biVisitCount('home', other);
  const wrongPath = fakeEnv({ path: '/Bible_wiki_zh_website/' });
  biVisitCount('home', wrongPath);
  const hidden = fakeEnv({ visible: 'hidden' });
  biVisitCount('home', hidden);
  const offline = fakeEnv({ fail: true });
  biVisitCount('home', offline);
  await settle();
  assert.ok(local.calls.every(c => c.startsWith('bwzh-7q3k9x-test/')) && local.calls.length > 0);
  assert.equal(other.calls.length + wrongPath.calls.length, 0);
  assert.ok(!hidden.calls.some(c => c.endsWith('/online-beats')));
  assert.equal(offline.store.has('bwz-visits'), false);
});

test('注入一次，重複注入不增加', () => {
  const once = injectVisitCount('<html><head><title>t</title></head><body></body></html>', '創世記/第6章');
  assert.equal(injectVisitCount(once, '創世記/第6章'), once);
  assert.equal(once.split(VISIT_MARK).length, 2);
  assert.match(once, /biVisitCount\("創世記\/第6章"\);\n\}\)\(\);<\/script><\/head>/);
});
