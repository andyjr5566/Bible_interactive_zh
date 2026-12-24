import type { Scene, SceneId } from '../data/story';
import type { OfferingId } from '../data/types';
import { h } from './dom';
import { OFFERING_STYLE } from './meta';
import { sceneHref, sceneNav } from './shell';
import { omark } from './simulator';

const head = (kicker: string, title: string, mark?: HTMLElement | null, lede?: string) => h('header', { class: 'scene-head' },
  h('div', { class: 'kicker' }, kicker),
  h('h1', null, mark ?? null, title),
  lede ? h('p', { class: 'lede' }, lede) : null);

/** 原型階段：還沒做好的幕，先說明這一幕會放什麼 */
export function buildPlaceholder(s: Scene): HTMLElement {
  const mark = s.id in OFFERING_STYLE ? omark(s.id as OfferingId) : null;
  return h('article', { class: 'scene scene-soon' },
    h('div', { class: 'wrap' },
      head(s.range || '附錄', s.short, mark),
      h('div', { class: 'card soon-card' },
        h('p', null, h('b', null, '這一幕還在做。'), '這一版原型先完成「開場」和「燔祭」兩幕，確定方向對了，再照同樣的版型做完其他幕。'),
        h('p', { style: 'margin-top:12px' }, '這一幕會放：'),
        h('ul', null, ...(s.plan ?? []).map((t) => h('li', null, t)))),
      sceneNav(s.id)));
}

export function buildAbout(): HTMLElement {
  return h('article', { class: 'scene' },
    h('div', { class: 'wrap' },
      head('關於', '這個網站怎麼做的'),
      h('div', { class: 'about-grid' },
        h('div', { class: 'card' }, h('h3', null, '經文'),
          h('p', null, '經文用和合本。點句子後面的章節，例如 1:5，就會出現那一節。')),
        h('div', { class: 'card' }, h('h3', null, '各家看法'),
          h('p', null, '整理自黃迦勒、丁良才、《啟導本》、《雷氏研讀本》、《聖經精讀本》、《串珠聖經註釋》、《舊約聖經背景註釋》、KingComments、BibleHub。引號裡是原話；英文的書，引號裡是翻譯。')),
        h('div', { class: 'card' }, h('h3', null, '故事'),
          h('p', null, '故事用木偶演。旁白是電腦合成的聲音，配樂和音效都是公開授權（CC0）的素材。')),
        h('div', { class: 'card' }, h('h3', null, '會幕和器具'),
          h('p', null, '尺寸照出埃及記 26–30 章：院子長 100 肘、寬 50 肘，祭壇長寬各 5 肘、高 3 肘。一肘大約 44 公分。經文沒有寫的樣子，例如洗濯盆的形狀，是想像的。')),
        h('div', { class: 'card' }, h('h3', null, '同一系列'),
          h('p', null, '這座會幕是怎麼造的，尺寸和材料在出埃及記 25–27 章：'),
          h('a', { href: '../../出埃及記/第25章/' }, '照山上的樣式：出埃及記 25–27 章')),
      ),
      h('p', { style: 'margin-top:24px' }, h('a', { href: sceneHref('intro') }, '回到開場'))));
}

export type { SceneId };
