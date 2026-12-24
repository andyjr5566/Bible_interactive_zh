const wiki = 'https://andyjr5566.github.io/Bible_wiki_zh_website/' + encodeURIComponent('06-約書亞記');
export const about = `
  <button class="btn">關閉</button>
  <h2>關於這個故事</h2>
  <p>故事取自約書亞記第 2 章和第 6 章，經文用和合本。</p>
  <a target="_blank" rel="noopener" href="${wiki}/${encodeURIComponent('第2章')}">讀第 2 章</a>
  <a target="_blank" rel="noopener" href="${wiki}/${encodeURIComponent('第6章')}">讀第 6 章</a>
  <h3>哪些是想像的</h3>
  <p>經文沒有說耶利哥城的樣子、營在哪個方向、隊伍有多少人，也沒有寫每個人的長相。畫面上的這些都是想像。</p>
  <p>喇合的家在城牆上（書 2:15）。她家那一段城牆沒有倒，是《約書亞記雷氏研讀本》的看法，經文沒有直接說。</p>
  <h3>聲音和工具</h3>
  <p>羊角聲是真的錄音，由 Sonicsheep 和 Sauron974 錄製；人群、石頭和風聲取自 Freesound 的錄音；腳步聲是合成的；配樂是 Umplix 的〈Ruins of an Ancient Culture〉。以上都是 CC0。旁白是電腦語音（Kokoro）。</p>
  <p>紙雕畫面用 papercraft（Shikhar，MIT）和 three.js 做成。</p>`;

export function createAbout() {
  const button = document.createElement('button');
  button.className = 'btn about';
  button.textContent = '關於';
  const dialog = document.createElement('dialog');
  dialog.innerHTML = about;
  dialog.setAttribute('aria-label', dialog.querySelector('h2').textContent);
  button.onclick = () => dialog.showModal();
  dialog.querySelector('button').onclick = () => dialog.close();
  dialog.onclick = e => {
    const rect = dialog.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) dialog.close();
  };
  dialog.onclose = () => button.focus({ preventScroll: true });
  document.body.append(dialog);
  return button;
}
