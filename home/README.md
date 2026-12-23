# 立體聖經首頁

一本攤開的書。左頁選網站，右頁是紙雕圍成的窗，窗裡播那個網站自己的畫面。按「進入」後鏡頭往窗裡推，穿過紙雕，接上真正的網站；從網站按返回，畫面再收回書頁裡。

## 檔案

| 檔案 | 做什麼 |
| --- | --- |
| `build.mjs` | 由 `sites.json`、`registry/papers.json`、`registry/scenes.json` 產生靜態 HTML |
| `passage-init.js` | 放在 `<head>`：從網站回來時，第一格就先蓋好定格；開關跨頁轉場 |
| `assets/home.js` | 選卷、選站、網址歷史、主題與動態開關、索引籤與選書卷選單 |
| `assets/book.css`、`book-motion.js` | 書的外觀與翻頁 |
| `assets/theatre.css`、`theatre.js` | 右頁的紙雕舞台：立起、收平、換畫面、滑鼠景深 |
| `assets/passage.js` | 進站與回站的鏡頭 |
| `../shared/passage.js`、`passage.css` | 網站那一側的接續畫面，建置時由 `tools/passage.mjs` 放進各站的 `index.html` |

網址 `#bwz-index`、`#bwz-all`、`#bwz-wide`、`#bwz-ia-b-<卷序>` 不能改，外面有連結連進來。沒有 JavaScript 時，整份目錄和各站連結照樣能用。工具列的「動態：關」會停掉翻頁、短片和轉場，直接進站；預設開，不跟作業系統的「減少動態」。

本機瀏覽器存的鍵：`bible-interactive:theme`、`:motion`、`:opened`、`:recent-folio`、`:return-folio`；`sessionStorage` 的 `bible-interactive:passage` 只在進出網站的那一下使用。

## 加一個網站

什麼都不做也會出現在目錄和「全部網站」裡，右頁先用封面圖。要有活畫面：

1. 在 `registry/scenes.json` 加一行，`id` 是英文短名。
   - 要能穿進去：填 `title`、`ref`、`tone`（定格的主色）、`ink`（標題字色）。`ready` 是網站準備好的選擇器，不填就等頁面載完；`hold` 是最久等幾毫秒。`files` 列出一開場就要用的大檔（模型），讀者手指移到「進入」就先下載。
   - 只要一張靜態畫面：寫 `"passage": false`。
2. 在 `tools/capture-scenes.mjs` 的 `SCENES` 加一段取景：開場、要藏掉的介面、鏡頭從哪裡走到哪裡。靜態的寫 `photo: true`。網站是文字或淺色底時，定格要調暗（`stillFilter`），進站標題才看得清楚。
3. `npm run build -- <群組>/<網站>`，開著 `npm run preview`，跑 `node tools/capture-scenes.mjs <id>`。
4. `node tools/look-passage.mjs <群組>/<網站>` 連拍進站與返回，在書頁的窗裡看過短片和定格再提交；取景要訣見 [新站製作手冊](../新站製作手冊.md)〈六〉。一段短片控制在 1 MB 以內。畫面全是文字或圖表的網站，定格要模糊（`stillFilter`），標題才不會和字疊在一起。

網站的外觀大改之後，短片也要重拍。

## 加一卷書的紙雕

沒有專屬紙雕的書卷用通用的一組（`registry/papers.json` 的 `fallback`）。要替某一卷加專屬的：

1. 生兩張透明背景的 PNG：
   - `<名字>-frame.png`，正方形。中間是空的開口，約寬 10–90%、高 24–70%；外圍留 2–3% 空白。
   - `<名字>-front.png`，橫式 3:2。前景只佔下面六成，左右滿版，上緣不規則。
   - 刻紙質感、金箔邊、左上來光，和現有的放在一起要像同一疊紙剪的。不放文字、人物、神或天使的形像。
2. `python home/art/prepare_papers.py <放原圖的資料夾>`，會存成 WebP、做窗的遮罩，並把窗的位置寫進 `registry/papers.json`。
3. 在 `registry/papers.json` 的 `pages` 登記書卷名用哪一組。好幾卷可以共用一組。

## 書卷變多之後

書卷到九卷時，目錄自動依聖經分部排成兩欄。門檻是 `build.mjs` 的 `GROUP_FROM`。書口每卷一籤，桌機依書高顯示目前卷附近的索引，目錄與跨書卷主題保留在兩端；手機橫向滑動索引籤。工具列的「選書卷」列出所有書卷與跨書卷主題，桌機直排、手機橫排；選卷後直接翻頁。改版面時用一份六十六卷、上百站的假清單試排過再提交。一頁的清單超過六個螢幕高時（手機上的「全部網站」最先遇到），`book-motion.js` 會改成直接換頁，只留紙雕立起。

## 素材來源

| 素材 | 來源 |
| --- | --- |
| `assets/scenes/genesis-*.webp`、`numbers-*.webp`、`exodus-*.webp`、`leviticus-*.webp`、`joshua-*.webp`、`judges-*.webp`、`common-*.webp`（通用） | OpenAI ImageGen，2026-12-22 生成（`judges-*` 為 2026-12-23），由 `art/prepare_papers.py` 去雜點、修邊、做遮罩。圖中細節不作史地考證。 |
| `assets/folio-art/index.webp` | OpenAI ImageGen，2026-12-22 生成。目錄與「全部網站」頁還沒指到哪一卷時，窗裡的紙雕全景。 |
| `assets/scenes/` 其餘短片與定格 | 由 `tools/capture-scenes.mjs` 錄自本專案各網站，模型與地圖的授權見各站 README。 |
| `assets/table-light.webp`、`table-dark.webp` | 由 `parchment.webp`、`dark_parchment.webp` 經 `art/prepare_table.py` 模糊、調色。 |

## 開發與測試

`node tools/build.mjs --home` 只重建首頁。完整建置用 `npm run build`，測試用 `npm test`。
