// 同一句話：字停在同一個位置，後面的畫換。asideWide 是橫拿手機時畫往左讓多少（說明放右邊）。hebrew 是那個地方用的字，查自 STEP Bible。
export const places = [
  { id: 'plate', name: '大祭司的金牌', short: '金牌', ref: '出埃及記 28:36', pic: 'plate', see: [.16, .22, .84, .7], aside: .1, asideWide: .3,
    quote: '你要用精金做一面牌，在上面按刻圖書之法刻著歸耶和華為聖', say: '金牌繫在大祭司的額上，他每次到神面前都戴著。', hebrew: 'קֹדֶשׁ' },
  { id: 'nazirite', name: '拿細耳人', ref: '民數記 6:8', pic: 'p-he', see: [.12, 0, .56, .9], free: true, asideWide: .1,
    quote: '在他一切離俗的日子是歸耶和華為聖', say: '這次說的是一個普通人。他許了願，這段日子就專屬於神。', hebrew: 'קָדֹשׁ' },
  { id: 'nation', name: '聖潔的國民', short: '國民', ref: '出埃及記 19:6', pic: 'sinai', see: [.04, .1, .7, .95],
    quote: '你們要歸我作祭司的國度，為聖潔的國民', say: '這是神在西奈山對全以色列說的。拿細耳人的事，還在這以後。', hebrew: 'קָדוֹשׁ', gold: '聖潔的國民' },
  { id: 'israel', name: '全以色列', short: '以色列', ref: '耶利米書 2:3', pic: 'israel', see: [.04, .2, .7, .95],
    quote: '那時以色列歸耶和華為聖', say: '耶利米提醒百姓：他們從前在曠野跟隨神，後來卻離開了他。', hebrew: 'קֹדֶשׁ' },
  { id: 'bells', name: '馬的鈴鐺', short: '鈴鐺', ref: '撒迦利亞書 14:20', pic: 'bell-near', see: [.04, 0, .72, .98], asideWide: .16,
    quote: '當那日，馬的鈴鐺上必有歸耶和華為聖的這句話', say: '說的是將來神作全地的王。本來只在大祭司額上的字，連馬身上也有。', hebrew: 'קֹדֶשׁ' },
  { id: 'pots', name: '家裡的鍋', short: '鍋', ref: '撒迦利亞書 14:21', pic: 'pots', see: [.08, .06, .66, .95], asideWide: .12,
    quote: '凡耶路撒冷和猶大的鍋都必歸萬軍之耶和華為聖', say: '最平常的一口鍋，也歸給神。', hebrew: 'קֹדֶשׁ', gold: '歸萬軍之耶和華為聖' },
];

export const hebrewNote = '這幾處在希伯來文是同一個字根。金牌、全以色列、鈴鐺和鍋用的是 קֹדֶשׁ（聖物、聖潔）；拿細耳人和「聖潔的國民」用的是 קָדוֹשׁ（聖潔的）。';
