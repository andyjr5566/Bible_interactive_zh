// 畫面分區。safe 是人物一定要待在裡面的範圍：避開上方工具列、下方字幕和按鈕、旁邊的大字。
export function createLayout(top, bottom) {
  const layout = { changed: true };
  function measure() {
    const width = innerWidth, height = innerHeight, tall = width / height < .82;
    const over = Math.round(top.getBoundingClientRect().bottom), under = bottom.hidden ? 0 : Math.round(height - bottom.getBoundingClientRect().top);
    const frame = tall ? Math.round(Math.min(height * .62, Math.max(height * .46, height - 330))) : height;
    Object.assign(layout, {
      width, height, tall, wide: width / height > 2, changed: true,
      frame: { x: 0, y: 0, w: width, h: frame },
      fade: tall ? [frame * .8, frame] : [height + 1, height + 2],
      safe(words) {
        if (tall) return { x: width * .03, y: over + 4, w: width * .94, h: frame * .9 - over };
        return { x: width * .03, y: over + 4, w: width * (words ? .56 : .93), h: height - over - under - 16 };
      },
    });
    const style = document.documentElement.style;
    style.setProperty('--over', over + 'px'); style.setProperty('--under', under + 'px'); style.setProperty('--frame', frame + 'px');
    document.documentElement.classList.toggle('tall', tall);
  }
  const observer = new ResizeObserver(measure); observer.observe(top); observer.observe(bottom);
  addEventListener('resize', measure); measure();
  return layout;
}
