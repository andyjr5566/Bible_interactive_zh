# 進幔子以前（祭司聖衣）

祭司所有的衣服：怎麼做、怎麼穿、大祭司進至聖所以前要準備什麼。七幕故事（立體場景＋旁白），旁邊有一個「衣櫃」可以一件一件看。

## 檔案

| 位置 | 內容 |
| --- | --- |
| `src/data/story.js` | 每一段的經文、根據 |
| `src/data/narration.js` | 旁白稿；`＊` 開頭是邀請讀者動手的句子，會停下來等 |
| `src/data/verses.json` | `node tools/verses.mjs` 從知識庫抽出，不手改 |
| `src/story/acts/` | 每一幕的鏡頭、走位；時間寫成「第幾句旁白＋幾秒」 |
| `src/story/shell.js`、`shell.css` | 故事的介面；手機樣式在 `shell.css` 最後一段 |
| `src/main.js`、`src/ui/` | 衣櫃和它的使用教學 |
| `考證.md` | 考證紀錄 |
| `raw/` | Blender 匯出的原檔和腳本；`node pack-models.mjs` 壓成 `public/models/` |

改旁白：改稿後跑 `node tools/voice.mjs`（要有 `C:\Obsidian\video_maker`，錄音快取在 `_voice/`，不提交；沒有快取會全部重錄）。

`window.__story` 給拍封面、首頁短片和檢查用。

## 使用者已裁決

- 旁白像聊天，只唸重要的幾句經文；人沒有五官。
- 打開先停著，按「開始」才播。請讀者動手時停下來等，按「繼續」才走。
- 手機畫面鋪滿；「收起文字」在最下面那排。
- 後來的記載（拉比、約瑟夫）只放在衣櫃和「根據」，旁白不講。
- 烏陵和土明不畫。

## 素材來源

| 用在哪裡 | 來源 | 授權 |
| --- | --- | --- |
| 衣服、胸牌、幔子、院子 | 本專案自製 | |
| 影片裡的燈臺、桌子、香壇、約櫃 | thedeserttabernacle，改過材質，見〈照山上的樣式〉 | CC BY-NC 4.0（要署名、不可商用） |
| 人物底模、牛 | Quaternius | CC0 |
| 寶石研究 | Ephraim S. Ayil, *Identifying the Stones of Classical Hebrew*（2024） | CC BY-NC 4.0 |
| 古希伯來字母字體（做成貼圖） | Noto Sans Phoenician | SIL OFL 1.1 |
| 配樂 | Ruins of an Ancient Culture，Umplix，<https://opengameart.org/node/138647> | CC0 |
| 鈴 | freesound 350616，RP1312 | CC0 |
| 布 | freesound 103993，RutgerMuller | CC0 |
| 火 | freesound 800660，Sadiquecat | CC0 |
| 敲金子 | freesound 870773，CHallSmith | CC0 |
| 剪 | freesound 234679 | CC0 |
| 腳步 | freesound 767052，ThabzMalik | CC0 |
| 織布機 | freesound 582994，snapcam | CC0 |
| 旁白 | Kokoro 電腦語音，zm_031 | Apache-2.0 |

音效由試聽檔剪出。
