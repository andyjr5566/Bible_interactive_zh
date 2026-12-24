# 耶利哥的城牆

三段立體紙雕故事：〈朱紅線繩〉講喇合藏起探子、送他們下城；〈六天〉講以色列人照吩咐繞城；〈第七天〉講呼喊後城牆倒下。內容取自約書亞記第 2 章、6:1–25，全程約四分半。

## 開發

```text
npm run dev      http://127.0.0.1:3019
npm test
npm run build
npm run preview  http://127.0.0.1:4187
```

## 檔案

一段故事對應 `src/acts/spies.js`、`src/acts/sixdays.js`、`src/acts/day7.js`；各段自己安排事件時間與音效，播放順序由 `src/acts/index.js` 決定。`src/lines.js` 放旁白文字，`src/voice.json` 放每句秒數，`public/voice/` 放錄音；`src/verses.js` 放畫面經文。`src/player.js` 播放與換段，`src/sound.js`、`src/stretch.js` 管聲音與變速，`src/ui.js` 管選單和畫面文字。`src/scene.js`、`src/people.js`、`src/cast.js`、`src/doll.js`、`src/walls.js`、`src/bellows.js` 等負責場景、人物、紙雕與城牆；`scripts/build-audio.mjs` 由原料重做音效或旁白。

音效指定重做才會輸出：`node scripts/build-audio.mjs sfx horn-1`、`node scripts/build-audio.mjs sfx --all`；補缺少旁白用 `node scripts/build-audio.mjs voice --missing`，全部重錄用 `node scripts/build-audio.mjs voice --all`。旁白腳本預設使用相鄰的 `../video_maker`，也可用 `VIDEO_MAKER` 指定位置。

## 直達網址

`#ch=2` 從〈朱紅線繩〉開始，`#ch=6` 從〈六天〉開始；`#spies`、`#sixdays`、`#day7` 分別選對應段落。`#still=<段>/<秒>` 會停在指定段落與秒數，供拍攝畫面。

## 內容決定

喇合藏探子、城門關閉、探子從窗戶下去、六天繞城，以及第七天的角聲、呼喊和城牆倒下，依約書亞記第 2 章、6 章呈現。經文沒有交代城的外形、營地方向、隊伍人數或每個人的長相；這些畫面安排是想像。第一段沒有以色列營帳，因為當時他們還沒過約但河。人物採紙雕人偶的簡化造型，不主張還原個人真實長相。

結尾小字「喇合房子所在的城牆並沒有倒塌」依《約書亞記雷氏研讀本》；《啟導本》只說「喇合的房子無恙」。這是研讀本的解釋，經文沒有直接說明那一段城牆如何倒塌。

## 製作時記下的事

- `src/papercraft/` 和 `src/harness.js` 取自 papercraft，本站改過的地方都寫了中文註解：
  - `paperkit-3d.js` 的材質加了夾值，避免手機直向畫面把一個壞像素模糊成白圈；`prismFold` 可以不印看不到的那一面（`print.back`）。
  - `paperkit-2d.js` 多了 `P.region()`：好幾個小面印在同一張紙上時，疊層只處理自己那一塊，位置也才會對。
  - `harness.js` 把聲音交給故事；畫面慢下來時分步補足時間，不會落後旁白；著色程式在印紙的同時先送去編譯。
- 開啟時要現場印兩百多張紙，電腦上大約五秒。`src/progress.js` 讓按鈕上的進度動一動；人偶的面集中印、相同的只印一次（`doll.js`）。加人或加屋子以後，用 `window.__papercraft.printStats()` 看哪一行印得最久。
- 開場圖 `public/poster.webp`、`poster-tall.webp` 就是故事還沒開始的那一格，改了開場畫面要重拍，不然換過去會跳一下。
- 跳到指定時間後第一格偶爾會畫壞；拍攝要多畫兩格再取圖。
- Kokoro 會把「著」讀成另一個音，合成旁白時要換成「着」；只補錄缺句用 `voice --missing`。
- 喇合家窗口是在城牆上實際切出的洞，探子才會從窗裡下去。
- 經文與小字的可用高度跟著選單高度走，使用 `--menu`，不要各自寫死。

## 素材來源

| 檔案 | 來源、作者與授權 | 改作 |
| --- | --- | --- |
| `public/audio/horn-1.mp3`–`horn-4.mp3`、`horn-long.mp3` | Freesound 479310（Sonicsheep）、223368（Sauron974），CC0；片段見 [羊角來源說明](../../../materials/audio/shofar/SOURCE.md) | 裁切、少量變調、淡入淡出、輕微回音；長角聲由多段疊合並分置左右 |
| `public/audio/shout.mp3` | Freesound 764323（ShangusBurger）與 processed crowd-surge（來源候選及作者見 `materials/audio/attribution.md`），CC0 | 疊合、微調音高、漸強與淡出；processed 檔實際採用的候選組合待確認 |
| `public/audio/collapse.mp3` | processed stone-thud（來源候選與作者見 `materials/audio/attribution.md`），CC0 | 多次錯開、左右移動，最後加固定種子的低頻碎屑聲；processed 檔實際採用的候選組合待確認 |
| `public/audio/wind.mp3` | Freesound 827840，Sassaby，CC0 | 裁切、交叉淡化成循環 |
| `public/audio/march.mp3` | 本站以固定種子合成，程式 Apache-2.0 | 濾波雜訊顆粒錯開組合成腳步循環 |
| `public/audio/music.mp3` | 〈Ruins of an Ancient Culture〉，Umplix，CC0 | 裁切並淡化接成循環 |
| `public/audio/knock.mp3`、`gate.mp3`、`rope.mp3` | processed stone-thud；來源候選與作者見 `materials/audio/attribution.md`，CC0 | 敲門取片段重排；門聲以石頭錄音作低沉撞擊；繩聲以固定種子雜訊和石聲混合。processed 檔實際採用的候選組合待確認 |
| `public/audio/runners.mp3` | 本站以固定種子合成，程式 Apache-2.0 | 濾波雜訊加密度起伏、由近而遠淡出 |
| `public/audio/straw.mp3` | Freesound 435206，kvgarlic，CC0 | 橡樹葉錄音裁切、濾波、降速作乾草沙沙聲 |
| `public/voice/*.mp3` | Kokoro 中文語音模型，Apache-2.0 | 旁白為電腦語音；逐句文字在 `src/lines.js` |
| `src/papercraft/` | papercraft，Shikhar，MIT；three.js，MIT | 紙雕函式庫與 3D 呈現依授權附檔及套件授權使用 |

## 檢查

在網站資料夾跑 `npm test`、`npm run build`；音效腳本可跑 `node --check scripts/build-audio.mjs`。實際畫面驗收需看 1440×900 和 390×844，確認手機沒有橫向溢出；三段故事各看幾個時間點（主控台可用 `__film.seek(秒, 'spies')` 跳過去）。旁白和聲音要實際聽過。
