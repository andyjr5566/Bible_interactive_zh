// 每一幕和每組人物的「更多」。quote 逐字出自知識庫收的註釋，src 是檢查時對照的檔名；by 是讀者看到的掛名。
const wiki = 'https://andyjr5566.github.io/Bible_wiki_zh_website/link_folder/';
const link = (kind, name, label) => ({ href: wiki + encodeURIComponent(kind) + '/' + encodeURIComponent(name), label });

export const more = {
  1: {
    notes: [
      { quote: '在以色列族中有一類人，男女自為區別，許願離俗歸耶和華為聖', by: '李道生《舊約聖經問題總解》', src: 'ccbiblestudy_GT_numbers_6' },
      { quote: '除了少數人終身歸給神(如：撒母耳、施洗約翰)之外，大多數人皆為定期歸給神', by: '黃迦勒《基督徒文摘解經系列》', src: 'ccbiblestudy_CT_numbers_6' },
    ],
    hebrew: { word: 'נָזִיר', text: '「拿細耳人」照希伯來文的讀音翻譯，意思是分別出來、歸給神的人。' },
    links: [link('原文', '拿細耳人（nazir）', '拿細耳人')],
  },
  2: {
    notes: [
      { quote: '祭司只限男人，但婦女也可做拿細耳人', by: '《啟導本聖經註釋》', src: 'ccbiblestudy_GT_numbers_6' },
      { quote: '拿細耳人的聖潔程度，超過祭司而接近大祭司', by: '《串珠聖經註釋》', src: 'ccbiblestudy_GT_numbers_6' },
    ],
    hebrew: { word: 'קָדוֹשׁ', text: '民數記 6:8 的「聖」。大祭司金牌上刻的是同字根的 קֹדֶשׁ，兩個字只差在母音和詞性。' },
    links: [link('神學', '歸耶和華為聖', '歸耶和華為聖')],
  },
  3: {
    notes: [
      { quote: '酒就成了人生中最大樂趣的記號，沒有了酒，人生就算是乏味。但是拿細耳人卻遠離酒', by: '黃迦勒《基督徒文摘解經系列》', src: 'ccbiblestudy_CT_numbers_6' },
      { quote: '要表明不貪世上的快樂（詩一百零四15），乃是以主為樂的意思', by: '丁良才《民數記註釋》', src: 'ccbiblestudy_GT_numbers_6' },
    ],
    text: '喝酒在當時不算壞事。申命記 14:26 說，百姓到神面前過節，可以買清酒濃酒，歡喜快樂。',
    links: [],
  },
  4: {
    notes: [
      { quote: '拿細耳人未剃的頭髮是可看見的離俗記號，提醒自己和人們他已許願歸給神', by: '《士師記綜合解讀》所收的註釋', src: 'ccbiblestudy_GT_judges_13' },
      { quote: '拿細耳人留頭髮表示承認神的主權', by: '《聖經精讀本》', src: 'ccbiblestudy_GT_numbers_6' },
    ],
    hebrew: { word: 'נֵזֶר', text: '民數記 6:7 的「憑據」、利未記 8:9 的「聖冠」、利未記 21:12 大祭司頭上的「冠冕」，都是這個字。拿細耳人的名稱也和它同字根。' },
    links: [link('主題', '剃頭刀不可過頭（拿細耳人長髮）', '剃頭刀不可過頭')],
  },
  5: {
    notes: [
      { quote: '奉獻給神的人,不能愛父母、弟兄超過愛神,但不是讓人斷絕與父母弟兄之間的親情', by: '《聖經精讀本》', src: 'ccbiblestudy_GT_numbers_6' },
      { quote: '離俗的人不可因他的親屬使自己陷於不潔', by: '丁良才《民數記註釋》', src: 'ccbiblestudy_GT_numbers_6' },
    ],
    text: '如果旁邊忽然有人死了，他要在第七天剃頭，第八天獻祭，重新許願，先前的日子不算（民數記 6:9–12）。',
    links: [link('主題', '不可挨近死屍（拿細耳人的潔淨）', '不可挨近死屍')],
  },
  6: {
    notes: [
      { quote: 'Prophets have proclaimed Who God is in their preaching, Nazirites have shown Who God is in their lives.', zh: '先知用傳講，說出神是誰；拿細耳人用生活，讓人看見神是誰。', by: 'King Comments（英文註釋，本站翻譯）', src: 'kingcomments_amos_2' },
      { quote: '興起先知和拿細耳人，引導他們行在耶和華的旨意中，奉獻自己給神為聖', by: '《串珠聖經註釋》', src: 'ccbiblestudy_GT_amos_2' },
      { quote: '拿細耳人的奉獻精神對他們是一種譴責', by: '唐佑之《天道聖經註釋──阿摩司書》', src: 'ccbiblestudy_GT_amos_2' },
    ],
    links: [],
  },
  7: {
    notes: [
      { quote: '參孫作拿細耳人，是神所吩咐的；撒母耳作拿細耳人，卻是他母親主動獻上的', by: '《撒母耳記上綜合解讀》', src: 'ccbiblestudy_GT_1_samuel_1' },
      { quote: '舊約只提到參孫和撒母耳終生作拿細耳人，新約只提到施洗約翰終生作拿細耳人', by: '《撒母耳記上綜合解讀》', src: 'ccbiblestudy_GT_1_samuel_1' },
    ],
    text: '和合本直接稱為拿細耳人的，只有參孫和阿摩司時代的少年人。其他幾位，經文寫了同樣的記號。',
    links: [],
  },
  8: {
    notes: [
      { quote: '神不是單單祝福拿細耳人；神的心意是賜福全以色列民', by: '《串珠聖經註釋》', src: 'ccbiblestudy_GT_numbers_6' },
      { quote: '昔日，大祭司冠冕上的金牌刻有「歸耶和華為聖」幾個字。（出28:36）但當神統管世界時，所有人、物件與動物都歸神為聖', by: '《串珠聖經註釋》', src: 'ccbiblestudy_GT_zechariah_14' },
    ],
    text: '期滿時要獻一隻公羊羔、一隻母羊羔、一隻公綿羊和一筐無酵餅（民數記 6:14–15）。',
    links: [link('事件', '拿細耳人滿期還俗條例', '期滿的條例')],
  },
  samson: {
    notes: [
      { quote: '長頭髮是他離俗作拿細耳人的標誌，長髮剃掉，表示他奉獻給神的生活已告終止', by: '《串珠聖經註釋》', src: 'ccbiblestudy_GT_judges_16' },
      { quote: '卻並非出於許願，而是神所命定的', by: '《士師記綜合解讀》', src: 'ccbiblestudy_GT_judges_13' },
      { quote: '參孫觸犯了拿細耳人不可觸摸死屍的條例(參民6：6)；不過這禁例可能限於觸摸人類屍體的情況', by: '《串珠聖經註釋》', src: 'ccbiblestudy_GT_judges_14' },
    ], links: [],
  },
  samuel: {
    notes: [
      { quote: '是作拿細耳人的規例，離俗歸耶和華為聖的記號', by: '《串珠聖經註釋》', src: 'ccbiblestudy_GT_1_samuel_1' },
      { quote: '撒母耳作拿細耳人，卻是他母親主動獻上的', by: '《撒母耳記上綜合解讀》', src: 'ccbiblestudy_GT_1_samuel_1' },
    ], links: [],
  },
  youths: {
    notes: [
      { quote: '為民間難得的好模範（民六1～21）；百姓卻藐視神的訓誨，迫他們犯戒喝酒', by: '《啟導本聖經註釋》', src: 'ccbiblestudy_GT_amos_2' },
      { quote: '他們自己在放縱中，也不想看見拿細耳人潔身自愛的端正生活', by: '唐佑之《天道聖經註釋──阿摩司書》', src: 'ccbiblestudy_GT_amos_2' },
    ], links: [],
  },
  john: {
    notes: [
      { quote: '新約只提到施洗約翰終生作拿細耳人', by: '《撒母耳記上綜合解讀》', src: 'ccbiblestudy_GT_1_samuel_1' },
      { quote: '約翰勇往直前的力量不是來自酒，而是自母腹開始便充滿他的聖靈', by: '《啟導本聖經註釋》', src: 'ccbiblestudy_GT_luke_1' },
    ], text: '經文只說他不喝酒，沒有提到頭髮。畫裡的長髮是照拿細耳人的規矩想像的。', links: [],
  },
  paul: {
    notes: [
      { quote: '《使徒行傳》提到的保羅和他人所許的願，很可能是拿細耳人的願', by: '《啟導本聖經註釋》', src: 'ccbiblestudy_GT_numbers_6' },
    ], text: '保羅在外地剪頭髮，和民數記說的「在會幕門口剃」不同，所以各家看法不一。', links: [link('解經爭議', '拿細耳人長髮與保羅禁令的張力', '保羅怎麼看男人留長髮')],
  },
  four: {
    notes: [
      { quote: '指定要用三隻羊，表示以聖潔事奉神是需要付代價的', by: '《串珠聖經註釋》', src: 'ccbiblestudy_GT_numbers_6' },
      { quote: '史家約瑟夫說，主後第一世紀流行此舉', by: '《啟導本聖經註釋》', src: 'ccbiblestudy_GT_numbers_6' },
    ], links: [link('事件', '拿細耳人滿期還俗條例', '期滿的條例')],
  },
};
