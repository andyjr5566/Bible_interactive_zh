/** 照標點分段，每段自己成一塊：換行會落在標點後面，不會把一個詞拆成兩半；太長的那段再照頓號和引號分 */
export const phrases = line => line.split(/(?<=[，。；：！？][」』]?)(?![」』])/).filter(Boolean).flatMap(part => part.length > 13 ? part.split(/(?<=、)|(?<=[^，。；：！？])(?=「)/) : part).map(part => el('span', { class: 'keep' }, part));

export function el(tag, attributes = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attributes)) {
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key === 'html') node.innerHTML = value;
    else if (key === 'class') node.className = value;
    else if (value === true) node.setAttribute(key, '');
    else if (value !== false && value != null) node.setAttribute(key, value);
  }
  node.append(...children.flat().filter(child => child != null && child !== false));
  return node;
}
export const text = (node, value) => { if (node.textContent !== value) node.textContent = value; };

/** 記在這台裝置上；讀寫失敗（例如無痕模式）就只記這一次 */
export const memory = {
  read(key) { try { return localStorage.getItem('nazirite-' + key); } catch { return null; } },
  save(key, value) { try { localStorage.setItem('nazirite-' + key, value); } catch { /* 不記就算了 */ } },
};
