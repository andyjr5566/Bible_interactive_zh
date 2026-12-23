// 將經文依標點切成小段；solemn 指定的字句一定自成一段。
const CLAUSE_RE = /[^，。；：？！…]+(?:…+|[，。；：？！]+)?|(?:…+|[，。；：？！]+)/g;

function splitClauses(text) {
  if (!text) return [];
  const parts = [];
  let match;
  CLAUSE_RE.lastIndex = 0;
  while ((match = CLAUSE_RE.exec(text)) !== null) {
    parts.push({ text: match[0], solemn: false });
  }
  return parts;
}

export function splitVerse(text, solemn) {
  if (!text) return [];
  if (!solemn) return splitClauses(text);
  const idx = text.indexOf(solemn);
  if (idx === -1) return splitClauses(text);

  const before = text.slice(0, idx);
  const tail = text.slice(idx + solemn.length).match(/^[，。；：？！…]*/)[0];   // 句尾標點跟著這一段一起出現
  const after = text.slice(idx + solemn.length + tail.length);
  return [
    ...splitClauses(before),
    { text: solemn + tail, solemn: true },
    ...splitClauses(after),
  ];
}
