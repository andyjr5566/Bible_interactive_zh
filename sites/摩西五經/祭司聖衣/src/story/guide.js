// 故事停下來的時候，下面那一條要說什麼、放哪些按鈕、箭頭指哪裡。
// 原則：停著就一定看得到怎麼繼續；請讀者動手時，一次只說一步。
const NEXT = ['繼續', 'go'], AGAIN = ['從頭再看', 'restart'];

/** ask 是「正在等讀者」：{ seen 點過的, acted 去看過了, done 做完了 }；沒有在等就是 null */
export function guide({ item, t = 0, mode, poster, ask, taps = 0, h = 0, line, final }) {
  const src = item.src, GO = final ? AGAIN : NEXT;   // final：最後一段，沒有下一段可以走
  if (poster) return item.kind === 'act' ? null : { text: '', main: ['從這裡開始', 'play'] };
  const asking = ask || (item.invite && t >= item.invite[0] && mode !== 'hold');
  if (!asking) return mode !== 'hold' ? null : { text: line || '已經暫停', main: ['繼續播放', 'play'] };
  if (src.spots) {
    const left = Object.keys(src.spots).length - (ask?.seen.size ?? 0);
    if (!ask?.seen.size) return { text: '點一下有圈圈的東西，看看是什麼', main: GO, quiet: true, point: 'spot' };
    return { text: left ? `還有 ${left} 樣可以點，看夠了就按繼續` : '都看過了，按繼續往下看', main: GO, point: 'main' };
  }
  if (src.hands) {
    const { n, label, say = {} } = src.hands, k = Math.min(taps, n), labels = Array.isArray(label) ? label : Array(n).fill(label);
    if (k >= n) return h < n - .01 ? { text: say.done ?? '做好了' } : { text: (say.done ?? '做好了') + '，按繼續往下看', main: GO, other: ['再做一次', 'again'], point: 'main' };
    let left = 1; while (k + left < n && labels[k + left] === labels[k]) left++;
    const more = `再${labels[k][0]} ${left} ${[...labels[k]].at(-1)}`;
    return { text: say[k] ?? more, main: [labels[k], 'hand'], other: k ? null : GO, point: say[k] ? 'main' : null };
  }
  if (src.open || src.link) {
    const [name, say, act] = src.open ? [src.openText, src.openSay, 'open'] : [src.link[0], src.link[2], 'link'];
    return ask?.acted ? { text: final ? '看完了，也可以從頭再看一次' : '看完了，按繼續往下看', main: GO, other: ['再去看一次', act], point: 'main' } : { text: say ?? '', main: [name, act], other: GO, point: 'main' };
  }
  return { text: '', main: GO, point: 'main' };
}
