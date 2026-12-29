import type { SkyView } from './sky';

const app = document.querySelector<HTMLElement>('#app')!;
const host = document.querySelector<HTMLElement>('#sky')!;
const theme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!;
const viewport = document.querySelector<HTMLMetaElement>('meta[name="viewport"]')!;
const canvasTheme = theme.content;
const canvasViewport = viewport.content;
let sky: SkyView | undefined;
let loading = false;
let wantsSky = false;

function onCanvas(personId?: string) {
  wantsSky = false;
  sky?.hide();
  host.hidden = true;
  app.hidden = false;
  theme.content = canvasTheme;
  viewport.content = canvasViewport;
  if (personId) location.hash = 'p=' + encodeURIComponent(personId);
  void import('./main');
}

export async function showSky(beforeShow?: () => void) {
  if (loading) return;
  loading = wantsSky = true;
  try {
    if (!sky) {
      if (!document.createElement('canvas').getContext('webgl2')) return onCanvas();
      const { openSky } = await import('./sky');
      sky = await openSky(host, { onCanvas });
    }
    if (!wantsSky) return;
    beforeShow?.();
    history.replaceState(history.state, '', location.pathname + location.search);
    app.hidden = true;
    host.hidden = false;
    theme.content = '#060a18';
    viewport.content = canvasViewport + ', viewport-fit=cover';
    sky.show();
  } catch {
    if (wantsSky) onCanvas();
  } finally {
    loading = false;
  }
}

window.addEventListener('hashchange', () => {
  if (location.hash && wantsSky) onCanvas();
});
if (location.hash) onCanvas();
else void showSky();
