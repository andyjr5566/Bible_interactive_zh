import { readFileSync } from 'node:fs';

const scenes = JSON.parse(readFileSync(new URL('../registry/scenes.json', import.meta.url), 'utf8'));
const css = readFileSync(new URL('../shared/passage.css', import.meta.url), 'utf8');
const script = readFileSync(new URL('../shared/passage.js', import.meta.url), 'utf8');

export function passageFor(key) {
  if (!Object.prototype.hasOwnProperty.call(scenes, key)) return null;
  const { files, ...entry } = scenes[key]; // files 是首頁預先下載用的，網站這一側不需要
  if (entry.passage === false) return null; // 只有靜態畫面，還沒接轉場
  return {
    ...entry,
    still: `../../assets/scenes/${entry.id}-still.webp`,
    stillTall: `../../assets/scenes/${entry.id}-still-tall.webp`,
    key
  };
}

export function injectPassage(html, config) {
  const clean = html.replace(/<style id="bi-passage-style">[\s\S]*?<\/style>|<script id="bi-passage-script">[\s\S]*?<\/script>/g, '');
  const viewport = [...clean.matchAll(/<meta\b(?:"[^"]*"|'[^']*'|[^'">])*>/gi)]
    .find(([tag]) => /\sname\s*=\s*(?:"viewport"|'viewport'|viewport(?=\s|\/?>))/i.test(tag));
  const insertion = viewport || /<head\b[^>]*>/i.exec(clean);
  if (!insertion) throw new Error('找不到 <head>，無法加入跨頁轉場');
  const index = insertion.index + insertion[0].length;
  const json = JSON.stringify(config).replace(/</g, '\\u003c');
  const block = `<style id="bi-passage-style">${css}</style><script id="bi-passage-script">${script}\nbiPassage(${json});</script>`;
  return clean.slice(0, index) + block + clean.slice(index);
}
