# 拿細耳人

有旁白的畫面故事，八幕，約十分鐘；另有六組人物（各約一分鐘）、比一比、同一句話三個可以自己逛的地方。

看完要說得出四件事，改內容時不可以丟掉：

| 問題 | 答案 | 根據 |
| --- | --- | --- |
| 精神是什麼 | 甘願放下，專心歸給神 | 民 6:2、6:8 |
| 為的是什麼 | 「歸耶和華為聖」，專屬於神 | 民 6:8、出 28:36 |
| 聖經為什麼特別講 | 他們是神給百姓的禮物，讓人看見普通人也能歸給神 | 摩 2:9–12 |
| 神的呼召是什麼 | 人人都要歸他為聖；有些人另有工作，是為了百姓 | 民 6:8、士 13:5、撒上 7:3、路 1:16 |

貫穿全站的手法：「歸耶和華為聖」的金色大字停在同一個位置，後面的人一個一個換。

## 開發

```text
npm run dev      http://127.0.0.1:3023
npm test         引句、希伯來文、字數、取景、旁白檔案
npm run build
```

這台 Windows 的 vite、vitest 要從 PowerShell 跑；`scripts/` 裡的腳本兩邊都可以。

## 涵蓋章節

只登記民數記第 6 章（所以沒有 `appendix-chapters.json`）。其他書卷的人物是附帶介紹，登記了會讓首頁在那幾卷也列出這個網站；使用者 2026-12-26 決定只列在民數記。

## 直達網址

`#s=3` 第幾幕；`#p=samson`（samuel、youths、john、paul、four）某一組人物；`#people`、`#compare`、`#word`；`#ref=士13` 依章節找到對應的人物；`#cover` 停在封面。

## 檔案

| 位置 | 做什麼 |
| --- | --- |
| `src/content/story.js`、`people.js` | 每一句旁白，和這句開始時的畫面、大字、聲音。改故事只動這裡 |
| `src/content/compare.js`、`word.js`、`more.js`、`about.js` | 比一比、同一句話、更多、關於 |
| `src/content/pictures.js` | 哪些畫有燈火、五件禮物怎麼裁 |
| `src/content/voice.json` | 每句旁白幾秒、錄音時的文字（由 `build-audio.mjs` 產生） |
| `src/film/timeline.js` | 把內容排成一條時間軸；之後的一切都只看「現在第幾秒」 |
| `src/film/camera.js`、`layout.js`、`director.js`、`stage.js` | 取景、畫面分區、換鏡頭、用 WebGL 畫出來（不能用時改用一般圖片） |
| `src/film/player.js`、`src/sound.js` | 播放、暫停、跳段、停下來等讀者；旁白、環境聲、配樂 |
| `src/ui/` | 大字與字幕、人物牆、比一比、同一句話、更多、上下兩條工具列 |

### 加一句、換一個鏡頭

`see` 是這個鏡頭一定要看得到的範圍 `[左, 上, 右, 下]`（整張畫的比例），程式會讓它避開工具列、字幕和大字。人像要整個頭都看得到，寫 `free: true`，畫的上緣就可以離開螢幕頂端。人物牆照 `face`（臉的位置）裁切。

直拿手機時，畫一定鋪滿整個螢幕，字疊在下半部。橫的畫只看得到中間一條，所以另外告訴程式要對準哪裡，都寫在 `src/content/pictures.js`：

- `upright`：每張畫對準的左右位置；寫成 `[從, 到]`，鏡頭會慢慢橫移過去。單一鏡頭要不同，在那個鏡頭寫 `pan`。
- `raised`：主角在畫的下半部、會被字蓋住時，把畫往上推。
- `standing`：怎麼裁都不好看的，另外畫一張直的（目前是金牌和銅鍋）。
- `tall`：只給手、杯子這類特寫用，直接指定範圍。

改了字以後：

```text
node scripts/build-audio.mjs voice            只重錄改過的句子
node scripts/build-audio.mjs listen s3-5      轉回文字，對照有沒有唸錯
python -X utf8 scripts/build_fonts.py         大字的字型只留用得到的字，改字就要重做
npm test
```

## 其他腳本

| 腳本 | 做什麼 |
| --- | --- |
| `scripts/build_pictures.py` | 由原圖做出網站用的畫和深度圖。原圖 PNG 不在版本庫，環境變數 `ART` 指位置 |
| `scripts/build-audio.mjs sfx` | 重做環境聲和配樂；配樂原檔只在本機，環境變數 `MATERIALS` 指到有原檔的 `materials` |
| `scripts/look.mjs` | 每一句、每個停下來的地方拍一張，順便量橫向溢出、按鈕大小、字有沒有重疊 |
| `scripts/record.mjs` | 把故事或人物錄成有聲影片，並列出超過三秒半沒有旁白的地方 |

## 內容決定

- 「歸耶和華為聖」在和合本是同一句，希伯來文不完全相同。金牌、耶 2:3、亞 14:20–21 用 `קֹדֶשׁ`；民 6:8、出 19:6 用同字根的 `קָדוֹשׁ`。所以旁白只說「中文聖經寫的也是這一句」。
- 聖冠的「冠」（利 8:9，也見 21:12）和拿細耳人頭上的「憑據」（民 6:7）是同一個字 `נֵזֶר`。
- 只有參孫和阿摩司時代的少年人，經文直接叫他們拿細耳人。撒母耳、施洗約翰、保羅、耶路撒冷的四個人，都在看得見的地方寫明「經文沒有直接叫他拿細耳人」和相同的是哪一點。
- 天使和神不畫形像，只畫光。參孫用手推石磨；施洗約翰穿駱駝毛；祭司不穿大祭司的衣服。
- 每引一處經文，旁白都要交代它的前因後果，不能只因為字相同就擺上去。旁白放不下的，寫在「更多」最上面的「前因後果」（`src/content/more.js` 的 `cause`）。
  - 阿摩司書 2:11–12：神給百姓的恩典 → 百姓不領情，拿酒給拿細耳人喝 → 亞述擄走（王下 17:6）。
  - 耶利米書 2:3 是責備：當初歸神，後來離開了神。
  - 利未記 19:27 是限制（頭的周圍不可剃），不是准許。
- 經文只寫百姓拿酒給拿細耳人喝，沒有寫他們怎樣取笑他；畫裡旁人的笑是想像。北國人笑話神的使者，見歷代志下 30:10。
- 「為一雙鞋賣了窮人」（摩 2:6）有欠債、賄賂兩種解釋，旁白用欠債這一種（《串珠聖經註釋》列在前面），兩種都寫在「更多」。
- 參孫吃死獅子裡的蜜（士 14:5–9）算不算違反拿細耳人的條例，註釋家看法不同，只放在「更多」。
- 結尾引哥林多前書 10:31，前後文是吃喝時感謝神、為別人的益處著想（10:24–33）。保羅不是在講拿細耳人，旁白也不這樣說。
- 「可以說」「可以想見」開頭的是本站的整理，不是經文或註釋的話。
- 知識庫目前沒有使徒行傳 18、21 章的註釋，保羅和四個人只用經文，以及民數記第 6 章註釋裡提到他們的話。

## 製作時記下的事

- 旁白的多音字不靠耳朵猜：用語音程式自己的注音轉換印出每一句的讀音，逐字看過，再把唸錯的寫進 `SOUND`。
- 大字的字型用思源宋體。仙游體類的「為」會畫成「爲」，而且太細，手機上看不清楚。
- 直排的長句要在 `|` 標出可以斷行的地方，不然最後一個字會自己站一行。
- 換鏡頭、大字、聲音全部由時間算出來，跳到任何一秒都對；不要在播放時累加狀態。
- 「比一比」的人物寬度同時受左右和上下限制，用 `cqw`、`cqh` 算；外層要有確定的高度，`cqh` 才不會是 0。

## 素材來源

| 檔案 | 來源、作者與授權 | 改作 |
| --- | --- | --- |
| `public/pictures/*.webp` | OpenAI 圖像模型（經 Codex），2026-12-25、26 為本站生成 | 裁切、調色、壓縮。金牌和鈴鐺上的字由 `scripts/build_pictures.py` 刻上去。人物長相和場景是想像 |
| `public/pictures/*.far.webp` | 由上面的畫用 Depth Anything V2 Small（Apache-2.0）算出 | 縮小、模糊 |
| `public/voice/*.mp3` | Kokoro v1.1-zh，聲音 `zm_031`（Apache-2.0），電腦語音 | 裁掉頭尾空白、調整音量 |
| `public/audio/music.mp3` | 〈Waiting II〉，Kistol，OpenGameArt，CC0 | 裁切、淡入淡出 |
| `public/audio/chatter.mp3` | Freesound 253069，JonnyThePonny，CC0 | 以下各檔都是裁切、濾波、調整音量 |
| `public/audio/banquet.mp3` | Freesound 457606，Pfannkuchn，CC0 | |
| `public/audio/harbour.mp3` | Freesound 208074，Further_Roman，CC0 | |
| `public/audio/steps.mp3` | Freesound 473792，timothyd4y，CC0 | |
| `public/audio/bowl.mp3` | Freesound 264760，kessir，CC0 | |
| `public/audio/river.mp3`、`pour.mp3` | Freesound 677397，AugustSandberg，CC0 | |
| `public/audio/wind.mp3` | Freesound 553733，Globofonia，CC0 | |
| `public/audio/court.mp3` | Freesound 405000，kyles，CC0 | |
| `public/audio/night.mp3` | Freesound 651241，felix.blume，CC0 | |
| `public/audio/fire.mp3` | Freesound 729395，HECKFRICKER，CC0 | |
| `public/audio/field.mp3` | Freesound 38976，Uganda，CC0 | |
| `public/audio/lamb.mp3` | Freesound 182509，swiftoid，CC0 | |
| `public/audio/bells.mp3` | Freesound 163454，venaportae，CC0 | |
| `public/audio/cut.mp3` | Freesound 234679，deleted_user_4233930，CC0 | |
| `public/audio/mill.mp3` | 本站合成（`scripts/mill.py`），Apache-2.0 | |
| `public/fonts/serif.woff2`、`gold.woff2` | Noto Serif TC，OFL 1.1 | 只留用到的字 |
| `public/fonts/hebrew.woff2` | Noto Serif Hebrew，OFL 1.1 | 只留用到的字 |
| 希伯來文 | STEP Bible，CC BY 4.0 | |
| `src/stretch.js` | 取自本專案〈耶利哥的城牆〉，Apache-2.0 | |
