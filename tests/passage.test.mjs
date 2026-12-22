import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { injectPassage, passageFor } from '../tools/passage.mjs';

const key = '創世記/第6章';
const config = passageFor(key);
const script = readFileSync(new URL('../shared/passage.js', import.meta.url), 'utf8');
const page = '<html><head><meta name="viewport" content="width=device-width"><title>方舟</title><meta name="description" content="導覽"></head></html>';
const strip = html => html.replace(/<style id="bi-passage-style">[\s\S]*?<\/style><script id="bi-passage-script">[\s\S]*?<\/script>/g, '');

test('注入位置與原始文字', () => {
  const injected = injectPassage(page, config);
  assert.match(injected, /content="width=device-width"><style id="bi-passage-style">/);
  assert.equal(strip(injected), page);
  const fallback = '<html><head><title>方舟</title></head></html>';
  assert.match(injectPassage(fallback, config), /<head><style id="bi-passage-style">/);
  assert.equal(strip(injectPassage(fallback, config)), fallback);
});

test('重複注入與跳脫結束標籤', () => {
  const once = injectPassage(page, config);
  assert.equal(injectPassage(once, config), once);
  const updated = { ...config, title: '</script><script>錯誤</script>' };
  const injected = injectPassage(once, updated);
  assert.equal(injected, injectPassage(page, updated));
  assert.ok(injected.includes('\\u003c/script>'));
  assert.equal(strip(injected), page);
  assert.doesNotThrow(() => new Function(/<script id="bi-passage-script">([\s\S]*?)<\/script>/.exec(injected)[1]));
});

test('網站設定與相對路徑', () => {
  assert.equal(passageFor('不存在/第1章'), null);
  assert.equal(passageFor('toString'), null);
  assert.equal(config.key, key);
  assert.equal(config.still, '../../assets/scenes/ark-still.webp');
  assert.equal(config.stillTall, '../../assets/scenes/ark-still-tall.webp');
});

const storageKey = 'bible-interactive:passage';
const now = 100000;
const home = 'https://example.test/Bible_interactive_zh/';
const site = new URL(`${key}/`, home);

function browser(record, motion) {
  const records = new Map(record ? [[storageKey, JSON.stringify(record)]] : []);
  const sessionStorage = {
    getItem: name => records.get(name) || null,
    removeItem: name => records.delete(name),
    setItem: (name, value) => records.set(name, value)
  };
  const listeners = new Map();
  const layers = [];
  const style = { sheet: { disabled: false } };
  function element() {
    return {
      style: { setProperty() {} },
      setAttribute() {}, appendChild() {}, append() {}, addEventListener() {},
      classList: { add() {} }, decode: () => Promise.resolve(),
      getBoundingClientRect() {},
      remove() { layers.splice(layers.indexOf(this), 1); }
    };
  }
  const document = {
    baseURI: site.href,
    documentElement: { appendChild: layer => layers.push(layer) },
    createElement: element,
    getElementById: () => style,
    addEventListener: (type, listener) => listeners.set(type, listener),
    querySelector: () => null
  };
  const window = { innerWidth: 1440, innerHeight: 900, addEventListener() {} };
  runInNewContext(`${script}\nbiPassage(config);`, {
    config, document, window, location: new URL(site.href), sessionStorage,
    localStorage: { getItem: () => motion }, URL,
    Date: { now: () => now }, setTimeout() {}
  });
  function click(href, options = {}, attributes = []) {
    const link = { href, hasAttribute: name => attributes.includes(name) };
    const event = {
      button: 0, defaultPrevented: false,
      target: { closest: () => link },
      preventDefault() { this.defaultPrevented = true; },
      ...options
    };
    if (listeners.has('click')) listeners.get('click')(event);
    return event.defaultPrevented;
  }
  return { records, layers, click, style };
}

test('過期紀錄與錯誤網址直接進站', () => {
  for (const record of [
    { dir: 'in', to: site.pathname, at: now - 30000 },
    { dir: 'in', to: '/elsewhere/', at: now }
  ]) {
    const fake = browser(record);
    assert.equal(fake.layers.length, 0);
    assert.equal(fake.records.has(storageKey), false);
  }
});

test('讀取後刪除進站紀錄，中文與編碼網址視為相同', () => {
  const fake = browser({ dir: 'in', to: decodeURI(site.pathname), at: now });
  assert.equal(fake.layers.length, 1);
  assert.equal(fake.records.has(storageKey), false);
});

test('關閉動畫時直接進站及離站', () => {
  const fake = browser({ dir: 'in', to: site.pathname, at: now }, 'off');
  assert.equal(fake.layers.length, 0);
  assert.equal(fake.records.has(storageKey), false);
  assert.equal(fake.click(home), false);
  assert.equal(fake.records.has(storageKey), false);
  assert.equal(fake.style.sheet.disabled, true);
});

test('點擊首頁連結寫入離站紀錄', () => {
  for (const href of [home, home + 'index.html']) {
    const fake = browser();
    assert.equal(fake.click(href), true);
    assert.deepEqual(JSON.parse(fake.records.get(storageKey)), { dir: 'out', site: key, at: now });
    assert.equal(fake.layers.length, 1);
  }
});

test('修飾鍵與其他連結照常運作', () => {
  const fake = browser();
  for (const options of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }]) {
    assert.equal(fake.click(home, options), false);
  }
  assert.equal(fake.click(home, { defaultPrevented: true }), true);
  assert.equal(fake.click(home, {}, ['target']), false);
  assert.equal(fake.click(home, {}, ['download']), false);
  assert.equal(fake.click(site.href), false);
  assert.equal(fake.click('https://other.test/Bible_interactive_zh/'), false);
  assert.equal(fake.records.has(storageKey), false);
  assert.equal(fake.layers.length, 0);
});
