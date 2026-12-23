# 聖經互動網站 — 開發規則

這個專案放所有聖經互動網站，獨立部署到 GitHub Pages：<https://andyjr5566.github.io/Bible_interactive_zh/>。
互動網站的開發只在這裡進行。

**要大改介面，先讀 [介面改版手冊.md](介面改版手冊.md)**：不能弄壞的網址、各站現況、共用介面做法、使用者已定的原則、驗收與發布步驟。

**要做新網站或加故事，先讀 [新站製作手冊.md](新站製作手冊.md)**：製作順序、故事寫法、地圖做法、檢查工具、上線與首頁短片。做的過程遇到通用的新坑，完工時補進去。

## 三個專案怎麼接

| 專案 | 本機位置 | 負責什麼 |
| --- | --- | --- |
| 本專案 | `C:\Obsidian\Bible_interactive_zh` | 互動網站、封面圖、總覽首頁、網站清單 `sites.json` |
| 知識庫 | `C:\Obsidian\Hermes\scripture` | 經文、註釋、條目、家譜資料 |
| wiki 網站 | `C:\Obsidian\Bible_wiki_zh_website_quartz` | 章節閱讀；章節頁的小卡依 `sites.json` 連到這裡 |

- 方向是單向的：本專案**讀**知識庫；知識庫與 wiki 只讀本專案的 `sites.json`。不要在本專案的工作裡修改另外兩個專案，唯一的例外是 `npm run manifest:publish`。
- 知識庫位置由 `tools/vault.mjs`（Python 用 `tools/vault.py`）決定：環境變數 `BIBLE_VAULT` → `vault.local.json` → 預設的相鄰位置。各網站不可自己另外定位。
- 部署建置沒有知識庫：建置只能用已提交的資料檔。需要對照知識庫的檢查用 `IN_VAULT` 判斷，不在就跳過；`describe.skipIf` 的本體仍會執行，讀檔要放在 `it()` 裡。`data-check` 工作流程會帶著知識庫把這些檢查跑一遍。

## 資料夾

```text
sites/<群組>/<網站>/   各網站（獨立的 Vite 專案）；群組是書卷名，跨卷的用「摩西五經」「全聖經」
covers/               總覽與章節小卡用的封面，檔名 <群組>-<網站>.webp
registry/             網站類型、補充章節、封面拍攝設定；scenes.json 首頁的活畫面與進站轉場；papers.json 各卷用哪組紙雕
home/                 總覽首頁（怎麼運作、怎麼擴充見 home/README.md）
shared/               各網站共用的介面程式：返回選單 backMenu、進出網站的接續畫面 passage
materials/            公用素材包：地圖資料、聲音、參考照片（目錄見 materials/README.md）
tools/                建置、清單、預覽、檢查
sites.json            產生檔，不手改
```

## 常用指令

```text
npm run build -- 創世記/第6章     建一個網站
npm run build                    全部建置，輸出到 dist/
npm run preview                  在 http://127.0.0.1:4300/Bible_interactive_zh/ 看成品
npm run manifest                 重新產生 sites.json
npm run manifest:publish         把 sites.json 送到知識庫
node tools/look.mjs 創世記/第6章   拍截圖並量橫向溢出、按鈕大小、錯誤訊息（驗收用）
node tools/look-passage.mjs 創世記/第6章   連拍首頁短片、進站與返回
npm run check:dist               檢查 dist/ 的成品（含每站的返回選單）；發布時不過就不會上線
npm test                         清單、首頁、工具的測試
```

單一網站的 `npm run dev`、`npm test` 在該網站資料夾裡跑。這台 Windows 要從 PowerShell 跑 vite／vitest；Git Bash 會被應用程式控制擋住原生模組。

## 分支與發布

- **推上 `main` 就會自動發布到正式站**，沒有另外的確認步驟（只改 `.md` 檔的推送除外）。改到一半的東西不要推上 `main`。
- 大改（介面翻新、跨多個網站的修改）先開分支：`git switch -c <名稱>`，使用者看過同意後才合併到 `main`。分支推上 GitHub 不會發布。
- 合併前依序跑 `npm test`、`npm run manifest:check`、`npm run build`、`npm run check:dist`，再用 `npm run preview` 實際看過。
- 上線後要退回，用 `git revert` 再推送，不強制推送、不改寫 `main` 的歷史。
- 同一時間只讓一個人或一個 agent 改同一批檔案；開工前先看 `git status`，不要動到別人未提交的修改。

## 長時間的工作：額度用完要會自己接著做

五小時的額度用完，工作就會停下來。會做很久的工作，開工時就先設好自動接續的提醒，不要等使用者來叫。

- 知道重置時間，就設在重置後兩、三分鐘；另外設一個每小時的當備份。不知道重置時間，先設每小時的。
- 提醒裡寫清楚：做哪件事、看哪個資料夾、做到哪裡為止、已經在跑的不要重開。
- 提醒不算使用者同意。提交、推送、上線和還沒核准的部分，照樣要等使用者親自說可以。
- 提醒只在視窗開著時有效，設好要告訴使用者時間，並提醒不要關視窗。
- 工作交出去、只等使用者回覆時，把提醒刪掉。

## 新增一個網站

動手前先看 [新站製作手冊.md](新站製作手冊.md) 和 [materials/README.md](materials/README.md)：後者把地圖資料、聲音、照片和其他網站可借用的模型都列出來了。

1. 建 `sites/<群組>/<網站>/`：`package.json`、`src/`、`vite.config.ts`（`base: './'`）、`index.html`（要有 `<title>` 與 meta description），鎖檔 `package-lock.json` 要提交。
   新網站要把 `shared/backMenu` 放進工具列最左邊。
2. 涵蓋不只一章時加 `appendix-chapters.json`；章數很多、不想列進每一章時寫成 `{"toc_only": true, "chapters": [...]}`。
3. `registry/overrides.json` 加類型與封面拍攝設定，拍封面放 `covers/`。首頁會先用封面圖；要讓讀者從書頁裡「穿進」這個網站，照 [home/README.md](home/README.md)〈加一個網站〉登記並錄一段畫面。
4. `npm run manifest` → `npm run build -- <群組>/<網站>` → 用 `npm run preview` 實際看過 → 提交、推送。
5. 新站上線後才 `npm run manifest:publish`，再到知識庫跑 `python util/build_appendix_links.py`、提交，最後同步 wiki。順序顛倒，讀者會點到還不存在的網頁。

讀者看得到的改變，上線時在 [更新日誌.md](更新日誌.md) 最上面記一筆。

改既有網站的內容或畫面只需要做到第 4 步；標題、說明、涵蓋章節有變，或新增封面檔，才需要第 5 步；重拍同名的封面不用。
**資料夾名稱就是網址，上線後不要改名**；非改不可，要在舊位置留轉址。

## 家譜的資料

〈從亞當到耶穌〉的 `src/data/*.json` 由知識庫的 `appendix/genealogy/build_genealogy.py` 產生並寫進這裡。內容錯誤要到知識庫改來源再重生，不直接改 json。

## 各站自己的文件

- 開工前先讀該站的 `README.md`。`GOAL`、`HANDOFF`、`SPEC`、`進度` 等檔多半是當時的工作紀錄，和現在的程式不同時，以程式和 README 為準；和本檔衝突時，以本檔為準。
- 其中寫「使用者已裁決」的內容仍然有效，除非使用者這次另有指示。
- 舊文件指定的模型不要照用。Gemini Hydrogen 已停用，改用 Helium；派工前先跑 `agy models` 查目前可用的型號。

## 內容規則

- 經文只取自知識庫的 `raw_scripture/`，由腳本抽出，不改寫。註釋引句要能在 `raw_data/` 逐字找到，並正確掛名。STEP Bible 是原文證據，不是一家註釋；沒列出某義不等於否定該義。
- 不編造經文、音譯、希伯來／希臘字母、文獻或地點座標；考證不出來就說有不同看法，或不畫。上網查的資料要附來源，不引用維基百科。
- 條目只給名稱、類型、最多一句，再連到 wiki 的條目頁；不把知識庫內容抄一份進來。

## 畫面文字

讀者是一般大眾，全部用繁體中文，寫得讓沒有背景的人看得懂。讀者看得到的每一個字（含按鈕、提示、空白與錯誤畫面）都不可出現：

- 檔名、欄位名、資料格式、程式術語（json、slug、match、STEP 的內部座標等）。
- 資料缺漏或處理流程的說明（「資料尚未加入」「已核對」「對位」）。沒有資料就不顯示那一區。
- 出處要保留，用讀者看得懂的寫法，例如「出處：STEP Bible（CC BY 4.0）」。

工程上的限制寫在提交訊息、程式註解或該站的 README。

## 介面與驗收

- 每個網站都要有返回選單（`shared/backMenu.ts`，連到「互動網站總覽」和「聖經研讀知識庫」）。外觀和位置可以改，不能拿掉。
- 全站統一的介面（顏色、字體、工具列、按鈕等）先做在 `shared/`，再讓各站套用；不要在每個網站各抄一份。改了 `shared/` 等於改了所有網站，每一站都要重新看過。
- 不自動捲動頁面、不在特定模式藏掉導覽、新功能要有看得見的入口。使用者主動按的播放不因 reduced-motion 停掉。
- localStorage 與 wiki、其他網站共用同一個網域：鍵名一定要有自己網站的前綴，讀寫包 try/catch。
- 完成前要親眼看過：至少 1440×900 與 390×844，量手機寬度有沒有橫向溢出；捲動故事要看多個捲動位置。只看數字不算驗收。
- iPhone：固定圖層放在捲動容器外；音量用 GainNode，不用 `audio.volume`。

## 上線後的固定收尾

使用者說可以上線，就把下面幾件一次做完，不要等他逐項提醒。做完逐項回報，沒做的說明原因：

1. **更新日誌**：[更新日誌.md](更新日誌.md) 最上面記一筆，和網站一起上線。
2. **正式站驗過**：等發布跑完，用電腦和手機大小打開正式站看。
3. **共通資源放好**：會跨網站用到的原料放 `materials/`；可以借用的模型、聲音、程式登記在 [materials/README.md](materials/README.md)；任何網站都能用的檢查工具放 `tools/`；通用的新坑補進 [新站製作手冊.md](新站製作手冊.md)。
4. **知識庫**：新站，或標題、說明、涵蓋章節有變時，更新清單和章節連結並提交（〈新增一個網站〉第 5 步）。推送和 wiki 同步由使用者處理。
5. **刪暫存檔**：照下一節。別的視窗還在借用的不刪，先告訴它。

## 做完要收拾

每次做完、上線確認沒問題後，把這次用不到的暫存檔刪掉，不要留給下一次：

- `.scratch/` 裡這次的截圖、樣張、派工規格、紀錄檔、瀏覽器設定檔；`dist/_*` 的試排成品；自己在系統暫存資料夾開的東西。
- 刪之前先看內容。自己做的、已經用不到的直接刪；別人放的或分不清楚的，先問使用者。
- 以後還會用到的留下（使用者定案的設計、可重用的工具與說明），放在 `.scratch/<主題>/`，完工時告訴使用者留了什麼。
- 正式素材、原始檔與 `materials/` 不是暫存檔，不在此列。

## 授權

程式碼 Apache-2.0。經文、註釋、STEP Bible（CC BY 4.0）、地圖、音樂、模型各依原授權；素材來源記在各網站的 README 或 SOURCE／ASSETS 檔，新增素材要一起補上。會跨網站用到的原料放 `materials/`，由各站腳本產出成品後提交在自己的網站裡；網站程式不可直接引用 `materials/`，發布環境沒有大型原檔。
