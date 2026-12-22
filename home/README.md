# 立體聖經首頁

首頁以 `sites.json` 產生書卷目錄、各卷網站入口、相關跨卷主題及全部網站索引。新增網站時仍沿用清單產生流程，書卷與章節對應由清單自動更新。現有 `#bwz-ia-b-1` 等書卷網址、相對網站網址、知識庫章節連結、404、深淺色設定全部保留。

`build.mjs` 負責產生靜態 HTML。`assets/home.js` 處理選卷、網址歷史、主題設定、預覽與返回。立體書的實體樣式與翻頁在 `assets/book.css`、`assets/book-motion.js`。不支援動態或無 JavaScript 時仍可使用連結。

深淺色延續原首頁的羊皮紙材質。白天使用 `parchment.webp`、暖淺紙色與深棕墨色，夜晚使用 `dark_parchment.webp`、深褐紙色與暖象牙墨色。工具列、文字、預覽及縮圖的配色由 `home.css` 的共用色彩變數控制，保留既有本機深淺色偏好。

本階段試作兩卷的立體紙雕與兩站預覽，其他書卷及跨卷主題用既有封面和文字入口。預覽圖僅於讀者開啟時載入，進站按鈕立即可用。關閉動態會直接進站。

## 素材來源

| 素材 | 來源 |
| --- | --- |
| `assets/folio-art/index.webp` | OpenAI ImageGen，2026-12-22 生成，呈現目前互動主題的無字紙雕構圖。 |
| `assets/folio-art/genesis.webp` | OpenAI ImageGen，2026-12-22 生成，家譜樹、方舟、律法卷軸。 |
| `assets/folio-art/numbers.webp` | OpenAI ImageGen，2026-12-22 生成，四方營陣、會幕及曠野小徑。 |
| `assets/folio-art/ark.webp`、`camp.webp` | Blender 5.2.1 由 `home/art/make_previews.py` 自製，幾何與材質由程式生成，無外部模型、貼圖、字型。640×320、1.2 秒單次播放後定格，造型、旗色與比例屬意象。程式依本專案 Apache-2.0。 |

前三張紙雕採專案指定構圖生成，未引入外部素材，畫面的象徵性細節不作史地考證。動畫預覽於專案根目錄依 `home/art/make_previews.py` 檔頭的 Blender 命令，以 `--mode render` 產出 PNG，之後在 PowerShell 執行：

```powershell
foreach ($scene in 'ark','camp') {
  ffmpeg -y -framerate 15 -start_number 1 -i ".scratch/popups/$scene/%04d.png" -frames:v 18 -c:v libwebp_anim -quality 83 -compression_level 6 -loop 1 "home/assets/folio-art/$scene.webp"
}
```

## 開發與測試

在專案根目錄執行 `node home/build.mjs --out .scratch/home-preview` 可獨立產出首頁，搭配已提交的封面與既有各站建置成果即可瀏覽。完整建置使用根目錄的 `npm run build`，測試使用 `npm test`。
