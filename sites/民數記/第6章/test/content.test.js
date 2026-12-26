import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { IN_VAULT, VAULT_ROOT } from '../../../../tools/vault.mjs';
import { story } from '../src/content/story.js';
import { people } from '../src/content/people.js';
import { topics, who } from '../src/content/compare.js';
import { places, hebrewNote } from '../src/content/word.js';
import { more } from '../src/content/more.js';
import { about } from '../src/content/about.js';

const plain = text => text.replace(/[\p{P}\p{S}\s]/gu, '');
const SHORT = { 民: '民數記', 利: '利未記', 出: '出埃及記', 申: '申命記', 士: '士師記', 撒上: '撒母耳記上' };
const read = path => readFileSync(resolve(VAULT_ROOT, path), 'utf8');

/** 「民數記 6:7」「民 6:3–4」「士師記 13:5、7」→ 各節原文接在一起 */
function verse(ref) {
  const [, name, chapter, list] = ref.match(/^(\D+?) ?(\d+):([\d–、]+)$/) || [];
  if (!list) throw new Error('看不懂的出處：' + ref);
  const lines = read(`raw_scripture/${SHORT[name] || name}/第${chapter}章.txt`).split(/\r?\n/);
  return list.split('、').flatMap(part => {
    const [from, to = from] = part.split('–').map(Number);
    return lines.slice(from - 1, to);
  }).join('');
}

const beats = [...story, ...people].flatMap(part => part.beats.map(beat => ({ part, ...beat })));
const says = [...beats.map(beat => beat.say), ...story.filter(s => s.stop).map(s => s.stop.say)];
const bigs = beats.flatMap(beat => beat.big).filter(Boolean);
/** 旁白裡「」的每一段要出自哪裡：先查同一幕大字的出處，再查這張表 */
const SPOKEN = {
  不貪世上的快樂: ['ccbiblestudy_GT_numbers_6', '丁良才'],
  以主為樂: ['ccbiblestudy_GT_numbers_6', '丁良才'],
  '在人看來好像有點不近人情，但這是讓神居首位的見證': ['ccbiblestudy_CT_numbers_6', '黃迦勒'],
  '其實來自耶和華，而不是他的頭髮': ['ccbiblestudy_GT_judges_16', '串珠聖經註釋'],
  '嚴守許諾，為民間難得的好模範': ['ccbiblestudy_GT_amos_2', '啟導本'],
  對他們是一種譴責: ['ccbiblestudy_GT_amos_2', '唐佑之'],
  參孫是以色列人的象徵: ['ccbiblestudy_GT_judges_13', '曾祥新'],
  信仰敗壞的世代: ['ccbiblestudy_CT_numbers_6', '黃迦勒'],
  不被邪惡的環境所同化: ['ccbiblestudy_CT_numbers_6', '黃迦勒'],
  很可能是拿細耳人的願: ['ccbiblestudy_GT_numbers_6', '啟導本'],
};
const SPOKEN_VERSES = {
  拿細耳就是歸主的意思: '民數記 6:2', 是歸耶和華為聖: '民數記 6:8', 是在他頭上: '民數記 6:7',
  '我從你們子弟中興起先知，又從你們少年人中興起拿細耳人。': '阿摩司書 2:11',
  起首拯救以色列人脫離非利士人的手: '士師記 13:5', 專心歸向耶和華: '撒母耳記上 7:3',
  '使許多以色列人回轉，歸於主': '路加福音 1:16', '願耶和華賜福給你，保護你。': '民數記 6:24', 歸耶和華為聖: '出埃及記 28:36',
  '使他終身歸與耶和華，不用剃頭刀剃他的頭': '撒母耳記上 1:11', '請說，僕人敬聽！': '撒母耳記上 3:10',
  躺臥在象牙床上: '阿摩司書 6:4', 以大碗喝酒: '阿摩司書 6:6', 不要說預言: '阿摩司書 2:12',
  淡酒濃酒都不喝: '路加福音 1:15', 我就是給他提鞋也不配: '馬太福音 3:11',
  '你為什麼逼迫我？': '使徒行傳 9:4', 叫他們得以剃頭: '使徒行傳 21:24', 對著萬人為他作見證: '使徒行傳 22:15',
  '你們或吃或喝，無論做什麼，都要為榮耀神而行。': '哥林多前書 10:31',
  聖潔的國民: '出埃及記 19:6', '既得飽足，心就高傲，忘記了我': '何西阿書 13:6', '那裡的人卻戲笑他們，譏誚他們': '歷代志下 30:10', 是被鬼附著的: '馬太福音 11:18', 這營是我所住的: '民數記 5:3', 能悅人心: '詩篇 104:15', 起首: '士師記 13:5',
  為主預備合用的百姓: '路加福音 1:17', 喝受罰之人的酒: '阿摩司書 2:8', 為一雙鞋賣了窮人: '阿摩司書 2:6', '不要怕，只管講': '使徒行傳 18:9',
};
/** 旁白裡只是點出詞語的引號，不是引文 */
const WORDS = new Set(['冠', '憑據', '拿細耳人', '比一比']);

describe('引句', () => {
  it.skipIf(!IN_VAULT)('大字經文逐字出自所寫的章節', () => {
    for (const { verse: text, gold, ref } of bigs) {
      if (text) expect(ref, text).toBeTruthy(); // 金色的那句話可以不寫出處，經文一定要寫
      if ((text || gold) && ref) expect(plain(verse(ref)), ref).toContain(plain(text || gold));
    }
  });

  it.skipIf(!IN_VAULT)('旁白裡引號內的話，出自經文或具名的註釋', () => {
    for (const say of [...says, ...people.map(p => p.call[0]), ...Object.values(more).flatMap(m => m.cause)]) {
      for (const [, quote] of say.matchAll(/「([^」]+)」/g)) {
        if (WORDS.has(quote)) continue;
        if (SPOKEN_VERSES[quote]) expect(plain(verse(SPOKEN_VERSES[quote])), quote).toContain(plain(quote));
        else {
          expect(SPOKEN[quote], '沒有登記出處：' + quote).toBeTruthy();
          expect(plain(read(`raw_data/${SPOKEN[quote][0]}.txt`)), quote).toContain(plain(quote));
        }
      }
    }
  });

  it.skipIf(!IN_VAULT)('比一比、同一句話、人物結尾的經文和出處相符', () => {
    for (const { quotes = [], groups } of topics) {
      for (const [text, ref] of quotes) expect(plain(verse(ref)), ref).toContain(plain(text));
      for (const { of, refs } of groups) {
        expect(refs.length).toBe(of.length);
        for (const ref of refs) if (ref) expect(verse(ref).length, ref).toBeGreaterThan(0);
      }
    }
    for (const { quote, ref, gold = '歸耶和華為聖' } of places) {
      expect(plain(verse(ref)), ref).toContain(plain(quote));
      expect(plain(quote), ref).toContain(gold);
    }
    for (const { why, call } of people) for (const [, ref] of [why, call]) expect(verse(ref).length, ref).toBeGreaterThan(0);
  });

  it.skipIf(!IN_VAULT)('「更多」的註釋逐字出自所寫的書', () => {
    for (const [id, { notes }] of Object.entries(more)) {
      for (const { quote, src } of notes) expect(plain(read(`raw_data/${src}.txt`)), id + '：' + quote).toContain(plain(quote));
    }
  });

  it.skipIf(!IN_VAULT)('希伯來文對得上 STEP Bible', () => {
    const letters = text => text.normalize('NFD').replace(/[^\u05d0-\u05ea]/g, '');
    const step = (file, number) => read(`raw_data/stepbible_${file}.txt`).split(/\r?\n/).filter(line => line.includes(number)).map(line => letters(line.split('|').at(-2) || ''));
    for (const [file, number, word] of [
      ['numbers_6', 'H5145', 'נזר'], ['leviticus_8', 'H5145', 'נזר'], ['leviticus_21', 'H5145', 'נזר'], ['numbers_6', 'H5139', 'נזיר'],
      ['numbers_6', 'H6918', 'קדוש'], ['exodus_19', 'H6918', 'קדוש'], ['exodus_28', 'H6944', 'קדש'], ['jeremiah_2', 'H6944', 'קדש'], ['zechariah_14', 'H6944', 'קדש'],
    ]) {
      const found = step(file, number);
      expect(found.length, file + number).toBeGreaterThan(0);
      expect(found.every(item => item.startsWith(word)), `${file} ${number} ${found}`).toBe(true);
    }
  });
});

describe('文字', () => {
  it('每一幕旁白不超過 510 字，每組人物不超過 320 字', () => {
    for (const part of story) expect(part.beats.map(b => b.say).join('').length, part.title).toBeLessThanOrEqual(510);
    for (const part of people) expect(part.beats.map(b => b.say).join('').length, part.name).toBeLessThanOrEqual(320);
  });

  it('標點後面本來就會斷行，不再加「|」', () => {
    for (const { title, verse, line } of bigs) expect(String(verse || line || title || ''), verse).not.toMatch(/[，。；：、！？]\|/);
  });

  it('讀者看得到的字沒有內部用語', () => {
    const strip = html => html.replace(/<[^>]*>/g, '');
    const text = [
      ...says, ...bigs.flatMap(Object.values), ...story.flatMap(s => [s.title, s.short, s.stop?.label]),
      ...people.flatMap(p => [p.name, p.full, p.note, p.tag, p.time, p.ref, ...p.why, ...p.call]), ...Object.values(who),
      ...topics.flatMap(t => [t.name, t.why, ...t.groups.flatMap(g => [g.say, ...g.refs])]),
      ...places.flatMap(p => [p.name, p.ref, p.quote, p.say]), hebrewNote,
      ...Object.values(more).flatMap(m => [...m.cause, m.text, m.hebrew?.text, ...m.links.map(l => l.label), ...m.notes.flatMap(n => [n.zh, n.by.replace('King Comments', '')])]),
      strip(about).replace(/Kokoro|Freesound|Kistol|Waiting II|CC0|STEP Bible|CC BY 4\.0|AI/g, ''),
    ].filter(value => typeof value === 'string');
    for (const value of text) expect(value).not.toMatch(/[a-z]{3,}|\?\?|undefined|json|webp|資料尚未|已核對|對位/i);
    for (const value of text) expect(value, value).not.toMatch(/不是[^，。「」]{1,12}，?而是/);
  });

  it('每一幕、每組人物都有「更多」', () => {
    for (const id of [...story.map(s => s.id), ...people.map(p => p.id)]) { expect(more[id]?.notes.length, id).toBeGreaterThan(0); expect(more[id].cause.length, id).toBeGreaterThan(0); }
  });
});
