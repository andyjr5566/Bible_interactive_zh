import { stories } from '../data';
import type { Cycle } from '../data/types';
import { h, icon, ICONS } from './dom';
import { open, setSheet } from './store';
import { refButton } from './verse';

const STEPS: [keyof Cycle, string][] = [['evil', '行惡'], ['pressed', '受壓'], ['cry', '呼求'], ['raised', '興起'], ['rest', '太平']];

function frame(title: string, ...body: (Node | null)[]): HTMLElement {
  return h('div', { class: 'jud-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': title, tabIndex: -1 },
    h('div', { class: 'jud-sheet-in' },
      h('div', { class: 'jud-sheet-head' }, h('h2', null, title),
        h('button', { class: 'jud-round', type: 'button', 'aria-label': '關閉', title: '關閉', on: { click: () => setSheet(null) } }, icon(ICONS.close))),
      ...body));
}

/** 手機的格子窄，附註改放在那一列下面。 */
function notes(cycle: Cycle): HTMLElement | null {
  const list = STEPS.filter(([key]) => cycle[key].note);
  return list.length ? h('tr', { class: 'jud-cycle-notes' }, h('td', { colSpan: 6 }, ...list.map(([key, name]) => h('p', null, h('b', null, name), cycle[key].note!)))) : null;
}

export function cycleSheet(): HTMLElement {
  const rows = stories.filter((s) => s.cycle);
  return frame('循環對照',
    h('p', { class: 'jud-sheet-lead' }, '士師記有六段故事是照同樣的順序寫的：百姓行惡、受外族欺壓、呼求耶和華、有人興起拯救、國中太平。耶弗他和參孫的故事沒有寫全。表裡的數字是士師記的章節。'),
    h('div', { class: 'jud-table-wrap' }, h('table', { class: 'jud-cycle' },
      h('thead', null, h('tr', null, h('th', { scope: 'col' }, '士師'), ...STEPS.map(([, name]) => h('th', { scope: 'col' }, name)))),
      h('tbody', null, ...rows.flatMap((story) => [h('tr', null,
        h('th', { scope: 'row' }, h('button', { class: 'jud-link', type: 'button', on: { click: () => open(story.id) } }, story.title)),
        ...STEPS.map(([key]) => {
          const cell = story.cycle![key];
          return h('td', { class: cell.ref ? 'is-told' : 'is-silent' }, h('i'), cell.ref ? refButton(cell.ref, cell.ref.replace(/^\D+/, '')) : h('span', null, '經文沒有寫'), cell.note ? h('small', null, cell.note) : null);
        })), notes(story.cycle!)])))),
    h('p', { class: 'jud-sheet-note' }, '陀拉、睚珥等幾位士師只有幾節經文，沒有列在表裡。'));
}

export function aboutSheet(): HTMLElement {
  const link = (href: string, text: string) => h('a', { href, target: '_blank', rel: 'noopener' }, text);
  const key = (kind: string, name: string, text: string) => h('li', { class: 'is-' + kind }, h('i'), h('b', null, name), text);
  return frame('怎麼看這張地圖',
    h('ul', { class: 'jud-keys' },
      key('lamp', '橘色的點', '故事發生的地方，可以點。'),
      key('came', '橘色的地', '去打仗的支派。'),
      key('absent', '藍色的地', '經文說沒有來的支派。'),
      key('target', '紅色的地', '被以色列人攻打的支派。'),
      key('cold', '藍色的點', '原來的居民沒有被趕出去的城。'),
      key('foe', '紅色的線', '敵人來攻打，或有人逃跑。'),
      key('own', '淺色的線', '以色列人往哪裡去。經文多半沒有寫走哪條路，這裡只畫方向。'),
      key('area', '空心的點', '確實地點不詳，只標大概的位置。')),
    h('h3', null, '為什麼沒有年代'),
    h('p', null, '士師記的故事分散在各地，有些可能同時發生，例如士師記 10:7 同時提到非利士人和亞捫人。所以這裡照書的章節排，沒有標年份。第 17–21 章寫在書的最後，事情多半發生在士師時代的早期。'),
    h('h3', null, '各支派的地'),
    h('p', null, '各支派的範圍是照約書亞記列出的城推算的，只是大概，不能當作準確的疆界。'),
    h('h3', null, '出處'),
    h('ul', { class: 'jud-sources' },
      h('li', null, '經文：和合本。'),
      h('li', null, '地點位置：', link('https://www.openbible.info/geo/', 'OpenBible.info'), '（CC BY 4.0），並參考〈拈鬮分地〉的考證。'),
      h('li', null, '地形：', link('https://github.com/tilezen/joerd/blob/master/docs/attribution.md', 'Terrain Tiles'), '（Mapzen／Tilezen，AWS 開放資料）。SRTM 與 GMTED2010 由美國地質調查局提供，ETOPO1 由美國國家海洋暨大氣總署提供。'),
      h('li', null, '海岸線：Natural Earth（公有領域）。湖岸：© ESA WorldCover project 2021，含修改過的 Copernicus Sentinel 資料（CC BY 4.0）；鹽海岸線參考 NASA／USGS Landsat 影像。')));
}
