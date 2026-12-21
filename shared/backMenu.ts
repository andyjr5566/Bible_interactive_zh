/** A native disclosure that follows its site's toolbar in every viewing mode. */
export function createBackMenu(): HTMLElement {
  if (!document.getElementById('bi-back-style')) {
    const style = document.createElement('style');
    style.id = 'bi-back-style';
    style.textContent = `
      .bi-back {
        position: relative; flex: 0 0 40px; width: 40px;
        height: var(--bi-back-slot-height, 40px); align-self: center;
        color: var(--bi-back-ink, var(--ink, #25211c));
        font: inherit; pointer-events: auto;
      }
      .bi-back > summary::before, .bi-back-panel {
        box-sizing: border-box;
        background: var(--bi-back-bg, var(--surface, #fffaf1));
        color: inherit; border: var(--bi-back-border-width, 1px) solid var(--bi-back-border, color-mix(in srgb, currentColor 28%, transparent));
        border-radius: var(--bi-back-radius, 10px);
      }
      .bi-back > summary {
        position: absolute; inset: 50% auto auto 0; transform: translateY(-50%);
        display: grid; place-items: center; width: 40px; height: 40px;
        padding: 0; list-style: none; cursor: pointer;
      }
      .bi-back > summary::before {
        content: ''; position: absolute; inset: 50% auto auto 50%;
        transform: translate(-50%, -50%);
        width: var(--bi-back-face, 40px); height: var(--bi-back-face, 40px);
        box-shadow: var(--bi-back-button-shadow, none);
        pointer-events: none;
      }
      .bi-back > summary::-webkit-details-marker { display: none; }
      .bi-back > summary svg {
        position: relative;
        width: var(--bi-back-icon-size, 22px); height: var(--bi-back-icon-size, 22px);
      }
      .bi-back-panel {
        position: absolute; top: calc(50% + var(--bi-back-face, 40px) / 2 + 4px);
        left: calc((40px - var(--bi-back-face, 40px)) / 2);
        z-index: var(--bi-back-z, 25); width: max-content;
        padding: 4px; box-shadow: var(--bi-back-shadow, 0 6px 20px #0003);
      }
      .bi-back:not([open]) > .bi-back-panel { display: none; }
      .bi-back-panel > a {
        box-sizing: border-box; display: flex; align-items: center;
        min-height: 44px; padding: 0 12px; white-space: nowrap;
        font: inherit; font-size: 16px; line-height: 1.4;
        color: inherit; text-decoration: none; border-radius: var(--bi-back-radius, 10px);
      }
      .bi-back > summary:hover::before, .bi-back-panel > a:hover {
        background: color-mix(in srgb, var(--bi-back-bg, var(--surface, #fffaf1)) 90%, currentColor);
      }
      .bi-back > summary:focus-visible { outline: none; }
      .bi-back > summary:focus-visible::before, .bi-back-panel > a:focus-visible {
        outline: 2px solid currentColor; outline-offset: -3px;
      }
    `;
    document.head.append(style);
  }

  const details = document.createElement('details');
  details.className = 'bi-back';
  const summary = document.createElement('summary');
  summary.title = '回總覽或知識庫';
  summary.setAttribute('aria-label', summary.title);
  summary.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M19 12H5m7-7-7 7 7 7"/></svg>';

  const panel = document.createElement('div');
  panel.className = 'bi-back-panel';
  const overview = document.createElement('a');
  overview.href = new URL('../../', document.URL).href;
  overview.textContent = '互動網站總覽';
  const wiki = document.createElement('a');
  wiki.href = 'https://andyjr5566.github.io/Bible_wiki_zh_website/';
  wiki.textContent = '聖經研讀知識庫';
  panel.append(overview, wiki);
  details.append(summary, panel);

  document.addEventListener('click', event => {
    if (details.open && !event.composedPath().includes(details)) details.open = false;
  }, true);
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !details.open) return;
    event.preventDefault();
    event.stopPropagation();
    details.open = false;
    summary.focus({ preventScroll: true });
  }, true);
  return details;
}
