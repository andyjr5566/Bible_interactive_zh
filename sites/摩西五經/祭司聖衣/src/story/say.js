// 把旁白切成一句一句的字幕，算出每一句什麼時候出現。
// 在標點後面切開。不用「往前看」的正規式：iOS 16.4 以前的 Safari 讀不懂，整頁會打不開
export const cut = (text, marks) => text.replace(marks, '$&\n').split('\n').filter(Boolean);
// 寫進畫面時一小句一格，換行才會落在標點後面，不會把一個詞拆成兩行
export const phrases = (node, text) => node.replaceChildren(...cut(text, /[，。：；！？、]/g).map((part) => Object.assign(document.createElement('span'), { textContent: part })));
export const sentences = (text) => cut(text, /[。！？；]」$|[。！？；]/g);   // 最後的下引號跟著前一句，不自成一句
export const plain = (text) => text.replace(/[＊＃]/g, '');
const size = (t) => [...t.replace(/[，。、：；！？「」＊＃]/g, '')].length;

/** times 是每一整句的 [開始, 結束]。回傳 [{ i 第幾句, text, a, b, quote 照經文唸的, invite 邀請人點按鈕的, tip 教人怎麼暫停的 }] */
export function subtitles(text, times, most = 20) {
  const out = []; let quote = false;
  sentences(text).forEach((sentence, i) => {
    const bits = [], invite = sentence.startsWith('＊'), tip = sentence.startsWith('＃');
    for (const part of cut(sentence.replace(/「/g, '\n「'), /[，：；。！？」]/g)) {
      if (part.startsWith('「')) quote = true;
      const words = part.replace(/[「」＊＃]/g, ''), last = bits.at(-1);
      if (size(words)) { if (last && last.quote === quote && size(last.text) + size(words) <= most) last.text += words; else bits.push({ i, text: words, quote, invite, tip }); }
      if (part.endsWith('」') || part.startsWith('」')) quote = false;
    }
    const [a, b] = times[i], all = bits.reduce((n, x) => n + size(x.text), 0); let t = a;
    for (const bit of bits) { bit.a = t; t += (b - a) * size(bit.text) / all; bit.b = t; out.push(bit); }
  });
  out.forEach((x, k) => { x.text = x.text.replace(/[，。：；]$/, ''); if (out[k + 1] && out[k + 1].a - x.b < .5) x.b = out[k + 1].a; });
  return out;
}
