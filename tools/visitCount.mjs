import { readFileSync } from 'node:fs';

const script = readFileSync(new URL('../shared/visitCount.js', import.meta.url), 'utf8');

export const VISIT_MARK = '<script id="bi-visit-count">';

// siteKey 是網站清單裡的 key（群組/網站，就是資料夾路徑）；總覽首頁用 'home'。重複注入只會留一份。
export function injectVisitCount(html, siteKey) {
  const clean = html.replace(/<script id="bi-visit-count">[\s\S]*?<\/script>/g, '');
  const json = JSON.stringify(siteKey).replace(/</g, '\\u003c');
  const block = `${VISIT_MARK}(function () {\n${script}\nbiVisitCount(${json});\n})();</script>`;
  const head = /<\/head>/i.exec(clean);
  if (!head) throw new Error('找不到 </head>，無法加入瀏覽計數');
  return clean.slice(0, head.index) + block + clean.slice(head.index);
}
