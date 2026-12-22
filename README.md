# 互動讀聖經

把一段經文做成可以走進去看的網站：會幕、方舟、曠野四十二站、分地的地圖、家譜、節期。全部以繁體中文寫成，經文用和合本。

網站：<https://andyjr5566.github.io/Bible_interactive_zh/>

逐章研經筆記與條目在另一個網站：[聖經知識庫](https://andyjr5566.github.io/Bible_wiki_zh_website/)。

## 專案之間的關係

| 專案 | 放什麼 | 怎麼用到這裡 |
| --- | --- | --- |
| 本專案 | 所有互動網站的原始碼、首頁、封面、部署 | — |
| [Bible_wiki_zh](https://github.com/andyjr5566/Bible_wiki_zh)（知識庫） | 經文、註釋來源、章節與條目 | 本專案的資料腳本與檢查讀它；它只收一份 `sites.json` 來產生連結 |
| Bible_wiki_zh_website | 知識庫的網站 | 讀同一份 `sites.json`，章節頁顯示通往這裡的卡片 |

## 資料夾

- `sites/<群組>/<網站>/`：每個網站是一個獨立的 Vite 專案，網址就是 `<站根>/<群組>/<網站>/`
- `home/`：首頁
- `shared/`：各網站共用的介面程式
- [介面改版手冊.md](介面改版手冊.md)：大改介面前先讀
- `covers/`：各網站的封面圖
- `registry/`：怎麼從資料夾找出網站；名稱、分類與對應章節的補充寫在 `overrides.json`
- `tools/`：建置、清單、預覽、檢查；`vault.mjs` 決定知識庫在哪裡
- `sites.json`：網站清單，由程式產生，不手改
- [更新日誌.md](更新日誌.md)：每次上線改了什麼

## 常用指令

需要 Node 22。Windows 請用 PowerShell 執行。

```powershell
npm test                              # 清單與首頁的測試
npm run build                         # 建置全部網站到 dist/（第一次加 -- --install）
npm run build -- 民數記/第33章         # 只建一個
npm run preview                       # 用正式的網址結構預覽 dist/
npm run check:dist                    # 檢查連結與大小
npm run manifest                      # 新增或改名網站後，更新 sites.json
npm run manifest:publish              # 更新 sites.json 並送到知識庫與 wiki
```

單獨開發一個網站：到它的資料夾 `npm ci`、`npm run dev`。

知識庫預設在相鄰的 `../Hermes/scripture`。放在別處就設環境變數 `BIBLE_VAULT`，或在根目錄建立 `vault.local.json`：`{"vault": "路徑"}`。找不到知識庫時仍可建置，只是略過要對照經文與條目的檢查。

## 部署

推到 `main` 就由 GitHub Actions 建置並發布到 GitHub Pages。只改說明文件不會觸發。

「Data check」每週一次，也在網站內容更動時執行：拿最新的知識庫核對經文、引句與條目連結，不影響發布。

## 授權

程式碼：Apache-2.0，見 [LICENSE](LICENSE)。各網站使用的地圖、模型、音檔與原文資料依其原始授權，標示在該網站的說明頁與資料夾內。
