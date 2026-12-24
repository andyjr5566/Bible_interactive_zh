# 會幕前的一天

利未記 1–9 章的互動導覽：五祭（燔祭、素祭、平安祭、贖罪祭、贖愆祭）與承接聖職、第八天首次獻祭。技術為 Vite、TypeScript、three.js。非商業研經用途。

網站照利未記自己的順序分成十一幕（開場、五種祭、給祭司的條例、承接聖職、第八天、複習、各家怎麼讀），網址 `#/burnt` 這樣切換。每一幕上層是「重點」，下層是可展開的「細節」；註釋家的分歧集中在最後一幕。開場、五種祭、給祭司的條例、承接聖職、第八天都是滿版的木偶故事，有旁白，下面接整理（宰殺只用象徵式演出，不畫傷口）。複習有院子的立體圖和小練習，各家怎麼讀是一張問題清單。

## 本機啟動

```powershell
npm ci
npm run dev        # http://127.0.0.1:3011/
npm run build      # 先跑 typecheck 與資料閘門，通過才產生 dist/
npm run preview    # http://127.0.0.1:4181/
```

可部署的是 `dist/`；`npm run build -- <群組>/<網站>` 只在 `dist/index.html` 存在時才把本站列入附錄。

本機若遇到 rollup 原生模組被 Windows 應用程式控制擋下，`package.json` 的 `overrides` 已把 rollup 固定在已放行的版本。

## 資料與出處

| 檔案 | 內容 |
| --- | --- |
| `src/data/story.ts` | 十一幕的清單、開場、五種祭各幕的重點卡與「誰做什麼」兩線圖 |
| `src/data/later.ts` | 給祭司的條例、承接聖職、第八天各幕的重點卡，第八天的 3D 步驟，複習的問題 |
| `src/acts/<幕>/script.js`、`notes.js` | 每幕故事的台詞與下面的整理 |
| `src/data/offerings.ts` | 五祭每個分支的逐步流程與結果（步驟上的 `act`、`part` 只給 3D 演練用，不是經文內容） |
| `src/data/priesthood.ts` | 利8–9：聖衣、抹血、三隻祭牲、第八天 |
| `src/data/compare.ts` | 五祭對照表與分份 |
| `src/data/objects.ts` | 器具與地點 |
| `src/data/debates.ts` | 經文沒說的事、翻牌小卡 |
| `src/data/entry.ts` | 首頁填空句的判斷規則 |
| `src/data/verses.json` | 由 `npm run verses` 從庫根 `raw_scripture/` 產生，不手改 |

每一筆資料都帶證據等級（經文明說／綜合整理／註釋解讀／經文沒說）與經節。`src/data/data.test.ts` 是資料閘門，`npm run build` 前一定會跑：

- 「」摘句必須逐字出現在所引經節（和合本 `raw_scripture/`）。
- 經節必須存在；「經文明說」一定要有經節。
- 註釋家原話必須逐字出現在 `03 利未記/第{章}章.md`，而且落在主檔的「」引號內；主檔作者的轉述不能當原話引用。
- `verses.json` 必須和 `raw_scripture/` 一致。

## 建置與動畫

- 在本機要從 PowerShell 執行 `npm run dev`／`npm run build`；Git Bash 底下 rollup 的原生模組會被 Windows 應用程式控制擋住。
- 3D 演練和平面圖播放是使用者自己按的，只聽本站右上角「減少動態」開關，不跟著作業系統的減少動態設定（`src/ui/dom.ts` 的 `animOff()`）；裝飾性動畫才看作業系統設定（`motionOff()`）。
- 3D 演練：`src/three/rehearsal.ts`（人物、祭牲、各種動作）、`src/ui/theater.ts`（字幕欄與播放控制）。不支援 WebGL 時自動改用平面圖。

## 木偶故事

- 入口 `src/ui/scene-film.ts`；`src/film/` 的播放器、舞台、聲音與整理版面各幕共用。模型放 `public/film/models/`，音效放 `public/film/audio/`，進幕時按需要載入。
- 新幕放 `src/acts/<幕>/`：`meta.js` 放標題、範圍和介紹，`act.js` 列出模型組、預熱的東西、故事、場景以及註釋的章（`chapters`）；每段一個單字母檔放 `scenes/`。`notes.js` 放整理。畫面只由第幾段、第幾秒算出來。自己的模型組用 `ownKits`，可以另寫 `kits.js`。
- 播放器的 class 和 id 都用 `lb-` 開頭。換幕或往下看整理會停，回來保留進度。停下來可以用 `look`、`tap`、`each`、`choice`，場景用 `W.did` 看讀者點過什麼。停點的 `g` 那句播放器停下來時會自己唸，場景裡不可再 `say`（會報錯）。
- 每幕的 `voice.json` 是每句旁白的長度，`voices.json` 是每句在合併音檔裡的位置，和 `public/film/<幕>/voice*.mp3` 一起換。整理的圖片及海報放在該幕的 `notes/`。
- `src/acts/acts.test.ts` 核對各幕的經文、註釋原話、錄音和場景，建置前一定會跑。
- 旁白用 Kokoro 產生。音效與配樂都是 CC0：bgm〈Ruins of an Ancient Culture〉（Umplix，OpenGameArt）；freesound：wind 827840 Sassaby，fire、flare 800660 Sadiquecat，steps 767052 ThabzMalik，cloth、scoop 103993 RutgerMuller，log、thud 319222 worthahep88，pour、splash 677397 AugustSandberg；pat 是自製的；crowd-surge 取自 `materials/audio`（freesound 764323、764162 ShangusBurger，725697 mglennsound，CC0）。
- 公牛的模型改自〈創世記第 6 章〉的 `bull.glb`；其他人物、羊、鳥、器具由 Blender 腳本產生。

## 3D 模型

`public/models/courtyard.glb` 由 `scripts/blender/build_courtyard.py` 產生，單位為肘。尺寸依出27（院子、燔祭壇）、出30（香壇），會幕外觀與洗濯盆形狀為示意重建。重建方式：Blender 開啟 MCP addon（port 9876）後執行

```powershell
python scripts/blender/send.py scripts/blender/build_courtyard.py
```
