// 印紙要幾秒：每印完一批停一下，讓按鈕上的進度動一動，也讓顯示卡先開始做它的份
const button = document.querySelector('.title button');
export function printed(share) {
  button?.style.setProperty('--done', share);
  return new Promise(resolve => setTimeout(resolve));
}
