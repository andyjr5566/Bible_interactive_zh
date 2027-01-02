# 曠野斷案人

玩家扮演摩西，從證詞和證物整理案情，讀律法卷再宣判。每一案的故事、人物對話、笑話、營地快報和隔天的發展都是虛構。經文取自聖經研讀知識庫的 `raw_scripture`，每一案用到的經節寫在 `cases/` 的案子檔。替身場景由本站用 Canvas 畫色塊和圓形，咕噥聲由 Web Audio 即時合成。立體場景在 `src/scene/`，模型由 `art/` 的 Blender 腳本產生。

正式站：<https://andyjr5566.github.io/Bible_interactive_zh/摩西五經/曠野斷案人/>。新案子怎麼上線，看 [skill](.claude/skills/wilderness-judge-case/SKILL.md) 的〈上線〉。

打包到 claude.ai 的試玩版只給自己看：公開連結的訪客讀不到 `.glb` 模型（403），會看到替身場景。要給別人玩，給正式站的網址。

## 執行

在本站目錄執行。Windows 用 PowerShell。新電腦（Linux、macOS）先跑 `bash scripts/setup.sh`，它會裝套件並抓經文和註釋。

- `npm run data` 讀案子和經文，產生案件資料、旅程資料和公開索引。
- `npm run table` 從最新案子檔產生作者用的判決表，含草稿，從 `cases/判決表/總表.md` 點案名查看。經文沿用已抽出的文字，新增經節時先跑 `npm run data`。
- `node scripts/verdict-table.mjs --check` 只比對表格，`node scripts/verdict-table.mjs --test` 驗證每種拼法恰好列一次。
- `node scripts/build-data.mjs --check` 比對產生檔。有知識庫時逐節核對，離線時沿用已存經文。知識庫位置由專案的 `tools/vault.mjs` 決定。
- `npm test` 檢查反應、線索、判決、存檔和真相分支。
- `npm run dev` 開發，`npm run build` 驗證並建置，`npm run preview` 用 HTTP 開啟 dist。
- `node scripts/check-case.mjs <案子 id>` 把下面走查、鏡頭、按鈕、結局、笑話、轉一圈、全景的檢查一次跑完，印一張「過／沒過」的表，圖和紀錄放在 `.scratch/check/<案子 id>/`。先 `npm run build`。
- `python scripts/lines.py 列出｜放回 <律法編號>` 把一案的文字列成有編號的清單拿去改寫，改好再放回案子檔。
- `node scripts/swap.mjs <網址> [寬x高]` 一案接一案玩，看換案後立體畫面有沒有跟著換、能不能轉。
- `node scripts/live.mjs <放圖的資料夾>` 上線後用全新的瀏覽器打開正式站，三天和無盡兩種模式都走到第一案，看是不是立體畫面、有沒有抓不到的檔案。
- `node scripts/which-cases.mjs [改到的東西]` 看這次改了什麼，挑出該重跑檢查的案子，不用每次全部重跑。
- `node scripts/joke.mjs <輸出> <網址> <寬x高> <案子 id>` 把每一種離譜判決都演一遍。
- `node scripts/blind-play.mjs 檢查` 列出還沒通過新手盲玩的新案；怎麼做見做案子的說明第 8 步。
- `node scripts/walk-case.mjs ox-gores-ox .walk-tmp` 逐步操作第一案並輸出各尺寸截圖；結束碼 0 表示沒有檢查問題，1 表示至少一項問題。
- 可在命令後加尺寸清單、網址或 `--plan`；檢查結果會列出步數、問題數與逐項問題，截圖存到指定輸出資料夾。
- `node scripts/ending.mjs <輸出> <網址> <案子 id> [寬x高]` 用三個瀏覽器逐幕檢查。省略尺寸就跑 390×844、844×390、1440×900。每 0.3 秒拍一張，另存各結局的總覽、量測資料與 `errors.json`。需要 Chrome、Python 和 Pillow。
- `node scripts/press.mjs <網址> <案子 id> <寬x高>` 走遍每一種畫面、按每一顆看得到的按鈕，抓沒反應、被蓋住、在畫面外和名牌掉在畫面中間；交給人試玩前，每案三種尺寸都要 0。它用 `?check` 才有的 `window.__game.load(存檔)` 換狀態。
- `node scripts/press-lobby.mjs <網址> [寬x高…]` 審案以外的每一頁（主畫面、審過的案子、試玩間、早上、日落、三天審完了）也把每顆按鈕按過，要 0。含每一案都留有舊進度的情形：試玩間按〈從頭〉一定要從頭開始。
- `node scripts/view.mjs <輸出> <網址> [寬x高…]` 拍上面那些頁。接近方形和平板的尺寸（1024×768、900×900、768×1024）也要看：`main.ts` 的 `layout()` 和 `styles.css` 最後一段在寬高比 11:10 以下改成上下排，兩邊的數字要一致。
- `node scripts/days.mjs <網址>` 從第一天走到葉忒羅來訪，檢查重整、重選、取消、派人、喝水和總成績，再進無盡模式、按上一頁。
- `view.mjs` 和 `press-lobby.mjs` 預設跑 1440×900、390×844、844×390、740×360、1024×768、900×900、768×1024。前者拍葉忒羅每一拍，後者檢查按鈕反應。從試玩間進入或用 `?check` 的 `window.__game.jumpFinale(拍數, 句序, 等待操作)` 預覽，句序從 0 起算。預覽不寫入一般模式的進度。
- 沒有片段的網址開主畫面。`#days` 接一般模式，`#endless` 接無盡模式，`#cases` 看判對過的案子。`#case-ox-gores-ox` 和 `#case-ex21-35` 單審第一案。網址加 `?plain` 使用替身場景，加 `?check` 可在 `window.__game` 讀取 stage、state 和 run，並用 load 還原案件。
- 本機儲存鍵以 `wilderness-judge:` 開頭。days、endless 分別存整輪和當前案件，record 存解鎖與歷次章，單案用案件 id。案件版本有變時先驗證舊進度，無法還原才重開當前一件。試玩間的〈從頭〉會存單案進度和章，其他跳法只在該分頁的瀏覽紀錄中保留試玩狀態。
- `journey.yaml` 定義主畫面人物、固定教學案、早晚故事、抽案偏好、人數、光線和隔天早上的十一拍。三天各審 2、2、3 件。葉忒羅、摩西的台詞和出 22:26 由資料腳本從知識庫抽出，原節和演出用的引句都在 `src/data/journey.json`。人數是遊戲設定。無盡模式每三件結算。
- `src/engine/finale.ts` 記錄拍數、句序、答過的選項、候選人位置和選取結果。`src/ui/finale.ts` 用 `ending.ts` 的幕演出。略過會停在下一次操作，重新整理接著目前這一拍。試玩間可跳到第 1、2、6、7、9、11 拍。
- 三天固定審 `journey.yaml` 的 `cases` 七案。葉忒羅來訪時，玩家從最多八位候選人中選出四位首領。摩西喝水後接最後一案 `ox-kills-man`（`final: true`），判完回到第 11 拍。總成績只算前三天。
- 無盡模式只抽清單外、非 `final` 的 `ready` 新案。每輪隨機抽完才重洗，優先接同一池的續集。只有一案時才會連續重複。目前暫用原來七案，第一件新案就緒後就只抽新案。舊存檔可審完手上的案子，接案時重抽已退出輪替的預排案，保留件數和連對紀錄。
- `#lab` 在 localhost、127.0.0.1 或含 `<meta name="lab" content="on">` 的試玩版開放。用 `node scripts/pack-artifact.mjs` 打包試玩版。可以搜尋、篩選或跳到指定情節，按清除並確認才會清除本站所有進度。

## 新增案件

做法和標準看 [skill](.claude/skills/wilderness-judge-case/SKILL.md)，每一欄怎麼填看 [欄位說明](.claude/skills/wilderness-judge-case/references/欄位說明.md)。複製 `cases/ex22-14.yaml`，每案一檔。必填 `status: ready` 或 `draft`、`level: 1` 或 `2`。長度 `size` 預設 normal，短案填 short。續集用 `follows` 填前一案 id。試玩間可單獨試玩所有案子，包括草稿。number 供試玩間辨識。檔名排序較後的案子排在試玩間上方。

每個 `ready` 案子都要有 `leader`，草稿可以先省略。資料腳本會核對人物、引句和亮字。候選人的資料隨目錄載入，重複審過的案子只列一次。

執行 `npm run data`、`python scripts/build-fonts.py`、`npm run build`。目錄和旅程資料在 `src/data/catalog.json`、`src/data/journey.json`，遊戲按需載入 `public/case-files/<id>.json`。測試和走查用 `src/data/cases.json`，律法站用 `public/cases.json`。每案每枚章只計一次，總稱號依 0–2、3–5、6 枚以上分三級。
