// 「出28:4；39:27」「利8:7、13」「出39:22-25」這種寫法拆成一節一節。省略書名就沿用前一個。
export const BOOKS = { 出: '出埃及記', 利: '利未記', 民: '民數記' };
export function parseRefs(text) {
  let book = '', out = [];
  for (const part of text.split('；')) {
    const m = part.match(/^([出利民])?(\d+):([\d、-]+)$/); if (!m) throw new Error(`看不懂的章節：${text}`);
    if (m[1]) book = m[1];
    for (const r of m[3].split('、')) { const [a, b = a] = r.split('-').map(Number); for (let v = a; v <= b; v++) out.push({ book, ch: +m[2], v }); }
  }
  return out;
}
export const keyOf = (r) => `${r.book}${r.ch}:${r.v}`;
