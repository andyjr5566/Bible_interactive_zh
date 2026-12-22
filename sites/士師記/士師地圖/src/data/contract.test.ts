import { describe, expect, it } from 'vitest';
import { chapterStart, entries, parts, places, stories, verses, wholeVerse } from './index';
import type { Place, Story } from './types';

const TRIBE_IDS = new Set([
  'reuben', 'gad', 'manasseh-e', 'judah', 'simeon', 'benjamin', 'dan', 'ephraim',
  'manasseh-w', 'issachar', 'zebulun', 'asher', 'naphtali',
]);
const forbidden = /[A-Za-z]{3,}|資料|尚未|核對|TODO|\?\?/i;

/** 使用者不要的寫法：硬裝詩意、解說畫面怎麼變、公式句。 */
const phony = /盞|燈|亮起|點亮|照亮|冷色|暖色|這一次，|地圖(第一次|退回)|地圖上|圖上的|不是.{1,14}而是|不只是|不僅|彷彿|見證|一角|(故事|時間|歷史)(過去|留下|散在)/;

function assertRef(ref: string) {
  expect(Object.hasOwn(verses, ref), `經文 ${ref} 必須存在`).toBe(true);
  expect(wholeVerse(ref).ref, `${ref} 併在上一節，請改用上一節的節號`).toBe(ref);
}

function assertQuote(quote: { ref: string; text: string }) {
  assertRef(quote.ref);
  expect(verses[quote.ref], `${quote.ref} 的引句必須是連續原文`).toContain(quote.text);
}

function assertPlaceIds(ids: string[] | undefined, owner: string) {
  for (const id of ids ?? []) expect(Object.hasOwn(places, id), `${owner} 地點 ${id} 必須存在`).toBe(true);
}

function assertTribes(ids: string[] | undefined, owner: string) {
  for (const id of ids ?? []) expect(TRIBE_IDS.has(id), `${owner} 支派 ${id} 必須存在`).toBe(true);
}

function assertNoDuplicateTribes(rows: { tribe: string }[] | undefined, owner: string) {
  const ids = (rows ?? []).map(({ tribe }) => tribe);
  expect(new Set(ids).size, `${owner} 支派不可重複`).toBe(ids.length);
}

function assertReaderText(value: string | undefined, owner: string) {
  if (value === undefined) return;
  expect(value, `${owner} 不可含工程或資料處理字樣`).not.toMatch(forbidden);
  expect(value, `${owner} 要直接講事情`).not.toMatch(phony);
}

describe('故事、經文與地點資料契約', () => {
  it('故事 id 和順序不重複，所有地點參照都存在', () => {
    const ids = stories.map((story) => story.id);
    const orders = stories.map((story) => story.order);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(orders).size).toBe(orders.length);

    for (const story of stories) {
      assertPlaceIds([story.lamp], `${story.id}.lamp`);
      if (story.trace) {
        assertPlaceIds([story.trace.place], `${story.id}.trace.place`);
        assertQuote(story.trace.quote);
      }
      for (const [index, beat] of story.beats.entries()) {
        const owner = `${story.id}.beats[${index}]`;
        assertPlaceIds(beat.at, `${owner}.at`);
        assertPlaceIds(beat.mark, `${owner}.mark`);
        for (const route of [...(beat.own ?? []), ...(beat.foe ?? [])]) {
          assertPlaceIds(route, `${owner}.route`);
          expect(route.length, `${owner} 的路線至少要兩個地點`).toBeGreaterThan(1);
        }
        expect(beat.at.length, `${owner}.at`).toBeGreaterThan(0);
        assertPlaceIds(beat.cold, `${owner}.cold`);
      }
    }
  });

  it('所有經文參照都存在，引句是該節的連續原文', () => {
    for (const story of stories) {
      if (story.foe) assertRef(story.foe.ref);
      for (const row of [...(story.came ?? []), ...(story.absent ?? [])]) assertRef(row.ref);
      if (story.cycle) {
        for (const cell of Object.values(story.cycle)) if (cell.ref) assertRef(cell.ref);
      }
      if (story.trace) assertQuote(story.trace.quote);
      for (const beat of story.beats) {
        if (beat.quote) assertQuote(beat.quote);
        if (beat.echo) assertQuote(beat.echo);
        for (const ref of beat.refs ?? []) assertRef(ref);
      }
    }
  });

  it('每一拍都有小標題和說明；沒有引經文的說明要附經節', () => {
    for (const story of stories) {
      const heads = story.beats.map((beat) => beat.head);
      expect(new Set(heads).size, `${story.id} 的小標題不可重複`).toBe(heads.length);
      for (const beat of story.beats) {
        const owner = `${story.id}「${beat.head}」`;
        expect(beat.head?.length ?? 0, owner).toBeGreaterThan(1);
        expect(beat.head.length, owner).toBeLessThanOrEqual(9);
        expect(beat.say?.length ?? 0, `${owner} 要有說明`).toBeGreaterThan(8);
        expect(beat.say.length, `${owner} 的說明太長`).toBeLessThanOrEqual(beat.quote ? 72 : 88);
        expect((beat.quote ? 1 : 0) + (beat.refs?.length ?? 0), `${owner} 要有經節`).toBeGreaterThan(0);
        expect(beat.refs?.length ?? 0, `${owner} 的經節太多`).toBeLessThanOrEqual(4);
      }
    }
  });

  it('主要故事的第一步先交代起因和人物，不直接丟經文', () => {
    for (const story of stories.filter((s) => s.kind !== 'minor')) {
      expect(story.beats[0]!.quote, `${story.id} 第一步`).toBeUndefined();
      expect(story.who?.length ?? 0, `${story.id}.who`).toBeGreaterThan(0);
      expect(story.who!.length, `${story.id}.who`).toBeLessThanOrEqual(4);
      for (const { name, text } of story.who!) expect(name.length + text.length, `${story.id} ${name}`).toBeLessThanOrEqual(25);
    }
  });

  it('地名底下的小字只寫在有標出來的地點上，十二字以內', () => {
    for (const story of stories) {
      const shown = (beats: Story['beats']) => new Set(beats.flatMap((b) => b.mark ?? [...b.at, ...(b.own ?? []).flat(), ...(b.foe ?? []).flat()]));
      for (const id of Object.keys(story.gloss ?? {})) expect(shown(story.beats).has(id), `${story.id}.gloss ${id}`).toBe(true);
      for (const beat of story.beats) for (const id of Object.keys(beat.gloss ?? {})) expect(shown([beat]).has(id), `${story.id}「${beat.head}」gloss ${id}`).toBe(true);
      for (const text of [story, ...story.beats].flatMap((x) => Object.values(x.gloss ?? {}))) expect(text.length, `${story.id} ${text}`).toBeLessThanOrEqual(12);
    }
  });

  it('四個部分照順序排，每個故事都有所屬的部分', () => {
    expect(parts.map((part) => part.id)).toEqual([1, 2, 3, 4]);
    const order = stories.map((story) => story.part);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(new Set(order)).toEqual(new Set([1, 2, 3, 4]));
  });

  it('支派代號有效，故事的出戰與未出戰支派沒有重複', () => {
    for (const story of stories) {
      assertNoDuplicateTribes(story.came, `${story.id}.came`);
      assertNoDuplicateTribes(story.absent, `${story.id}.absent`);
      for (const row of [...(story.came ?? []), ...(story.absent ?? [])]) {
        assertTribes([row.tribe], `${story.id}`);
      }
      for (const beat of story.beats) {
        assertTribes(beat.came, `${story.id}.beat.came`);
        assertTribes(beat.absent, `${story.id}.beat.absent`);
        assertTribes(beat.target, `${story.id}.beat.target`);
      }
    }
  });

  it('讀者看得到的文字符合用語限制', () => {
    for (const story of stories) {
      assertReaderText(story.title, `${story.id}.title`);
      assertReaderText(story.trace?.label, `${story.id}.trace`);
      for (const { name, text } of story.who ?? []) assertReaderText(name + text, `${story.id}.who`);
      for (const text of [story, ...story.beats].flatMap((x) => Object.values(x.gloss ?? {}))) assertReaderText(text, `${story.id}.gloss`);
      assertReaderText(story.where, `${story.id}.where`);
      if (story.cycle) {
        for (const cell of Object.values(story.cycle)) assertReaderText(cell.note, `${story.id}.cycle.note`);
      }
      for (const [index, beat] of story.beats.entries()) {
        assertReaderText(beat.say, `${story.id}.beats[${index}].say`);
        assertReaderText(beat.head, `${story.id}.beats[${index}].head`);
      }
    }
    for (const part of parts) assertReaderText(part.title + part.text, `parts ${part.id}`);
    for (const place of Object.values(places) as Place[]) assertReaderText(place.note, `${place.id}.note`);
  });

  it('按鈕、說明、首頁的字也直接講事情', () => {
    const files = { ...import.meta.glob('../ui/*.ts', { query: '?raw', import: 'default', eager: true }), ...import.meta.glob('../main.ts', { query: '?raw', import: 'default', eager: true }), ...import.meta.glob('../../index.html', { query: '?raw', import: 'default', eager: true }) } as Record<string, string>;
    expect(Object.keys(files).length).toBeGreaterThan(5);
    for (const [file, text] of Object.entries(files)) {
      const shown = text.split('\n').filter((line) => !/^\s*(\/\/|\/?\*)/.test(line)).join('\n').match(/(['"`])(?:(?!\1)[^\n])*[\u4e00-\u9fff](?:(?!\1)[^\n])*\1/g) ?? [];
      for (const line of shown) expect(line, file).not.toMatch(phony);
    }
  });

  it('士師記第一至二十一章每章都有故事', () => {
    const covered = new Set(stories.flatMap((story) => story.chapters));
    const missing = Array.from({ length: 21 }, (_, index) => index + 1).filter((chapter) => !covered.has(chapter));
    expect(missing, '缺少故事的章數').toEqual([]);
  });

  it('痕跡在故事裡恰好出現一次，全書最後一拍收在士 21:25', () => {
    for (const story of stories) expect(story.beats.filter((b) => b.trace).length, `${story.id}.trace`).toBe(story.trace ? 1 : 0);
    const finales = stories.flatMap((story) => story.beats.filter((b) => b.finale));
    expect(finales).toEqual([stories.at(-1)!.beats.at(-1)]);
    expect(finales[0]!.quote?.ref).toBe('士21:25');
  });

  it('每一章都能直達，而且從那一章最前面的故事開始', () => {
    const landing = Array.from({ length: 21 }, (_, i) => chapterStart(i + 1)?.story);
    expect(landing).toEqual([
      'who-goes-first', 'bochim', 'bochim', 'deborah', 'deborah', 'gideon', 'gideon', 'gideon', 'abimelech', 'tola', 'jephthah',
      'jephthah', 'samson', 'samson', 'samson', 'samson', 'micah-dan', 'micah-dan', 'levite', 'benjamin', 'benjamin',
    ]);
    expect(chapterStart(22)).toBeNull();
  });

  it('相關網站的連結指向本專案裡的網站', () => {
    const sites = Object.keys(import.meta.glob('../../../../*/*/index.html'));
    for (const story of stories) for (const link of story.links ?? []) {
      const folder = link.path.split('#')[0];
      expect(sites, `${story.id} 的連結`).toContain(`../../../../${folder}index.html`);
      assertReaderText(link.label, `${story.id}.links`);
    }
  });

  it('地點座標落在地圖可用範圍', () => {
    for (const place of Object.values(places) as Place[]) {
      if (place.mode === 'off') continue;
      expect(place.lon, `${place.id}.lon`).toBeGreaterThanOrEqual(33.6);
      expect(place.lon, `${place.id}.lon`).toBeLessThanOrEqual(37.2);
      expect(place.lat, `${place.id}.lat`).toBeGreaterThanOrEqual(29.8);
      expect(place.lat, `${place.id}.lat`).toBeLessThanOrEqual(34.8);
    }
  });

  it('輸出資料表依 story id 保存條目陣列', () => {
    for (const story of stories as Story[]) {
      expect(Array.isArray(entries[story.id]), `${story.id} 必須有條目陣列`).toBe(true);
      for (const entry of entries[story.id]) expect(entry.url).toMatch(/^https:\/\//);
    }
  });
});

