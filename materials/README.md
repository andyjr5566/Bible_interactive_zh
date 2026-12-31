# 公用素材包

各網站都可以取用的製作原料。做新網站前先看這裡，有合用的就不必重新找、重新查授權。

## 怎麼用

- 這裡是**原料**。網站要用時，由該站的腳本讀原料、產出成品到自己的 `public/` 或 `src/assets/`，成品隨網站提交。網站的程式不可以直接引用 `materials/`：發布環境沒有大型原檔。
- 從網站資料夾往上三層就是專案根目錄：Node 用 `resolve(SITE, '../../../materials/…')`，Python 用 `SITE.parents[2] / "materials/…"`。
- 不直接修改原檔。要裁切、調色、混音，寫在各站的腳本裡，才能重做。
- 用了什麼，就把作者、授權、改動寫進該網站的素材來源；CC BY 與 CC BY-SA 的署名也要出現在網站的「關於」或出處區。
- 新增通用素材時放進對應資料夾，並在下表補一列：是什麼、作者與出處網址、授權。查不到授權的不收。
- 各站的舊紀錄若寫 `collect/openbible`、`collect/dem`、`collect/audio` 等路徑，指的就是現在的 `materials/maps/…`、`materials/audio/…`。

音效與參考照片在 GitHub 上有備份。地圖資料與配樂的大型原檔只在本機（見 `.gitignore`），下面寫了重新取得的方法。

## 地圖與地點　`maps/`

| 資料夾 | 內容 | 範圍 | 授權 | 不見了怎麼辦 |
| --- | --- | --- | --- | --- |
| [openbible](maps/openbible/SOURCE.md) | 聖經古地名的候選座標、經節、可信度分數 | 全聖經 | CC BY 4.0 | 在〈拈鬮分地〉跑 `npm run geodata -- --download` |
| [natural-earth](maps/natural-earth/SOURCE.md) | 海岸線、湖泊、河流向量圖 | 全世界，1:1000 萬 | 公有領域 | 同上 |
| [terrain-tiles](maps/terrain-tiles/SOURCE.md) | 高程瓦片、七張高程圖、兩期鹽海衛星影像、水域分類圖 | 迦南與約但河東，北緯 29.8–34.8、東經 33.6–37.2 | 各上游條款，見說明檔 | 瓦片與高程圖跑 `npm run elevation`；衛星影像與水域分類圖照說明檔的網址下載 |
| [dem](maps/dem/README.md) | 高程圖與暈渲圖：示劍山谷、迦南、廣域 | 廣域涵蓋埃及到兩河流域，北緯 26.5–38.5、東經 28.5–48 | 同上，署名文字見說明檔 | 跑 `dem/scripts/make_dem.py` |
| [reference](maps/reference/SOURCE.md) | 地名與遺址資料：STEPBible TIPNR、Pleiades、From Villages to Empires | 全聖經／古代世界／南黎凡特 | CC BY 4.0／CC BY 3.0／CC BY 4.0 | 跑 `npm run reference:download` |

未另外註明的 `npm run` 指令都在 `sites/約書亞記/拈鬮分地/` 執行。座標是候選，不是定論；用在網站上要另外考證，見該站的〈位置考證〉。

## 聲音　`audio/`

全部是 CC0，可自由使用，不必署名，但仍請記下作者與頁面。逐檔對照見 [attribution.md](audio/attribution.md) 與 [audio-candidates.md](audio/audio-candidates.md)（後者也列了當時找過、沒留檔的候選）。

| 想要的聲音 | 檔案 | 適合 |
| --- | --- | --- |
| 山谷、開闊地的風 | `candidates/valley-wind-1-553733.mp3` | 任何戶外場景 |
| 乾燥曠野的風 | `candidates/desert-wind-1-827840.mp3` | 曠野、行程 |
| 風吹樹葉 | `candidates/oak-leaves-1-435206.mp3` | 樹下、園子 |
| 大河流水 | `candidates/river-1-677397.mp3`、`processed/river-processed-1.mp3` | 約但河、大河 |
| 狂風大海 | `redsea/170829.mp3` | 紅海、海上風暴 |
| 巨浪拍下、雷聲 | `redsea/468899.mp3`、`482856.mp3`、`522025.mp3` | 紅海、洪水、西奈山 |
| 人群低聲交談 | `candidates/crowd-murmur-1-405000.mp3`、`processed/…` | 聚集、營地 |
| 人群齊聲回應 | `candidates/crowd-surge-1-764323.mp3`、`processed/…` | 立約、宣告 |
| 石頭落地 | `candidates/stone-thud-1-319222.mp3`、`processed/…` | 立石、祭壇 |
| 羊角 | `shofar/shofar-479310.mp3`、`shofar/shofar-223368.mp3` | 呼召、隊伍行進；片段與作者見 [來源說明](audio/shofar/SOURCE.md) |

`redsea/` 的作者與頁面在 `redsea/info.json`。

配樂（原檔在 `audio/bgm-candidates/` 與 `audio/bgm-more/raw/`）：

| 曲子 | 作者與出處 | 氣氛 |
| --- | --- | --- |
| Ruins of an Ancient Culture | Umplix，<https://opengameart.org/node/138647> | 古老、肅穆，用於序幕；〈進幔子以前〉整站配樂 |
| Sunset Plains | Yoiyami，<https://opengameart.org/content/sunset-plains> | 遼闊、平靜 |
| Epic Endgame Cinematic | cynicmusic，<https://opengameart.org/content/epic-endgame-cinematic> | 史詩、合唱 |
| Determined Pursuit | Emma_MA，<https://opengameart.org/content/determined-pursuit-epic-orchestra-loop> | 追趕、緊張 |
| Waiting II | Kistol，<https://opengameart.org/content/waiting-ii> | 等候、沉靜 |
| Unexplored Expansion | Bo Jingles，改編自 TAD，<https://opengameart.org/content/unexplored-expansion> | 展開、前行 |
| First Light Particles | Yoiyami，<https://opengameart.org/content/first-light-particles-%E2%80%93-cc0-atmospheric-pianoambient-track> | 清晨、鋼琴 |
| The Hope | TAD，<https://opengameart.org/content/the-hope> | 盼望、收尾 |

作者以本表為準；`bgm-more/raw/*/info.json` 是自動抓取的紀錄，作者欄不可靠。

配樂原檔不見了就到各頁面重新下載。`processed/` 是後製混音，沒有留下製作步驟，**無法重做**，不要刪。

## 參考照片　`photos/`

共 19 張，**只作建模與繪圖參考**，作者、出處與授權逐張列在 [refs.md](photos/refs.md)。多數是 CC BY-SA，直接放進網站會牽涉相同方式分享的條款，用之前先看清楚。

| 資料夾 | 內容 |
| --- | --- |
| `oak/` | 泰博橡樹：樹形、樹皮、葉與橡實 |
| `landscape/` | 以巴路山、基利心山與示劍谷地 |
| `clothing/` | 古代黎凡特衣著的壁畫與浮雕 |
| `standing-stone/` | 基色的立石 |
| `scroll/` | 皮質書卷 |

## 已經在各網站裡、可以借用的成品

這些隨網站放在 GitHub 上，不另外複製一份。要用就複製檔案到新網站，並帶上出處。

| 成品 | 位置 | 授權 |
| --- | --- | --- |
| 迦南立體地圖：高程、坡度、水域、河流、支派範圍，連同鏡頭與點亮程式 | `sites/士師記/士師地圖/public/map/`、`src/map/` | 地形各上游條款，見該站 README〈素材來源〉 |
| 會幕院子模型（尺寸照出 27） | `sites/利未記/第1章/public/models/courtyard.glb` | 本專案自製 |
| 帳棚、車輛、抬運的器物、曠野地形 | `sites/民數記/第2章/public/models/` | 本專案自製（`bull.glb` 是 Quaternius，CC0） |
| 一家人與祭司、住屋、陶器 | `sites/利未記/第11章/public/models/` | 本專案自製 |
| 方舟、祭壇、挪亞一家、鳥 | `sites/創世記/第6章/public/models/` | 本專案自製 |
| 十七種動物 | `sites/創世記/第6章/public/models/animals/` | CC0；大象、長頸鹿、獅子、駱駝是 CC BY 3.0，**要署名**，見該站 `src/data/credits.ts` |
| 會幕全景、約櫃、燈臺、陳設餅桌、銅壇 | `sites/出埃及記/第25章/public/models/` | CC BY-NC 4.0，**要署名、不可商用**，見該站 `src/data/credits.ts` |
| 人物底模、頭髮、鬍子 | `sites/約書亞記/第24章/scripts/blender/assets/ubc/` | CC0，見同資料夾上層的 `ASSETS.md` |
| 祭司的衣服十二件（褲子、內袍、腰帶、裹頭巾、藍外袍、以弗得兩種、胸牌、冠冕、金牌等）與人偶 | `sites/摩西五經/祭司聖衣/public/models/`（較小的在 `lo/`；原檔和 Blender 腳本在同站 `raw/`） | 衣服自製；人偶底模 Quaternius，CC0 |
| 會走路、手會動、會換衣服的人物，和工坊、器物、煙火等場景程式 | `sites/摩西五經/祭司聖衣/src/story/`（`cast.js`、`rig.js`、`props.js`、`fx.js`） | 本專案程式 |
| 至聖所幔子、以弗得、腰帶的織紋貼圖 | `sites/摩西五經/祭司聖衣/public/tex/` | 本專案自製 |
| 鈴、布、火、敲金子、剪、赤腳腳步、織布機七段音效 | `sites/摩西五經/祭司聖衣/public/audio/` | CC0，逐檔見該站 README〈素材來源〉 |
| 木偶人（爸爸、媽媽、孩子、祭司，穿布衣、關節會動；換顏色就是鄰居一家）、公牛、公綿羊、母綿羊、公山羊、鴿子、會幕院子和燔祭器具；細麵、油瓶、烤爐、鐵鏊、煎盤、餅、麥穗；餅籃、羊肉、脂油、餐墊、大盤、杯子、油燈、火堆、帳棚；摩西、亞倫（大祭司的衣服）、亞倫的兒子；會幕裡面（金板牆、幔子、香壇、燈臺、桌子）；各幕的器具在 `sin`、`guilt`、`manual`、`ordination` 四個檔 | `sites/利未記/第1章/public/film/models/`（Blender 腳本在同站 `scripts/story/blender/`） | 本專案自製；公牛改自 Quaternius，CC0 |
| 木偶故事的播放器：停下來等讀者點、三種速度、旁白和配樂、木偶動作（關節不會轉過頭，`arm.js`、`rig.js`）、壓縮模型的打包；讀者點完一樣會自己回到選擇畫面。另有會幕上的雲和榮光（`glory.js`）、小火苗（`flame.js`）、會幕裡面（`tent.js`） | `sites/利未記/第1章/src/film/`、`scripts/story/pack.mjs` | 本專案程式 |
| 紙雕立體故事的底子：紙雕函式庫（`papercraft/`，MIT，Shikhar）、分段播放器（停下來等讀者、換段）、收起來的選單和速度、紙人和隊伍、會塌的城牆 | `sites/約書亞記/第6章/src/`（`player.js`、`ui.js`、`people.js`、`cast.js`、`doll.js`、`walls.js`、`bellows.js`） | papercraft：MIT，Shikhar；其餘本專案程式 |
| 變快變慢但音高不變的旁白（`stretch.js`、`sound.js`），以及羊角、呼喊、城牆倒塌、大隊腳步等音效（`public/audio/`） | `sites/約書亞記/第6章/src/`、`public/audio/` | 程式：本專案；音效：CC0 錄音改作，逐檔來源見該站 README |
| 畫面故事的播放器：一張張的畫配旁白、直排大字、會動的鏡頭（避開按鈕和字、頭不會被切）、燈火閃動、近遠錯開；停下來等讀者、人物牆；整段錄成有聲影片 | `sites/民數記/第6章/src/film/`、`src/ui/`、`scripts/record.mjs` | 本專案程式 |
| 油畫風格的聖經場景五十多張：家庭晚餐、送葬、宴席、會幕獻祭、夜裡的村子、出埃及、參孫、撒母耳、施洗約翰、保羅、聖殿院子；人像（大祭司、織布的女人、種田的人）。同名的 `.far.webp` 是深度圖 | `sites/民數記/第6章/public/pictures/` | OpenAI 圖像模型為本專案生成；人物長相是想像 |
| 餐桌人聲、宴席、港口、腳步、河水、倒酒、石磨、羊、蜜蜂、馬鈴、剪髮等十七段環境聲 | `sites/民數記/第6章/public/audio/` | CC0，逐檔見該站 README；石磨聲是本站合成 |
| 旁白錄音（文字變成語音和每句時間）、字幕切句、播放與停下來等讀者 | `sites/摩西五經/祭司聖衣/tools/voice.mjs`、`src/story/say.js`、`src/story/guide.js` | 本專案程式；語音 Kokoro，Apache-2.0 |
| 羊叫、關門、營火、收割、麥田風、夜晚蟲鳴、哭聲、牲畜隊伍等 12 段音效與一首配樂 | `sites/摩西五經/耶和華的節期/public/audio/` | CC0，逐檔見該站 `data/audio-sources.yaml` |
| 低多邊形大眼睛的人物（換零件就是新的人：臉、頭髮、鬍子、衣服、配件，會說話、會躺、會喝水）、牛、驢、帳棚營地和一大群排隊的人，早晨到夜晚的光線；繩子、草蓆、井、鍋、糧袋等小東西 | `sites/摩西五經/曠野斷案人/public/models/`、`src/scene/`（Blender 腳本在同站 `art/`） | 本專案自製 |
| 星空的畫法：上萬顆星、銀河、星星排成文字、夜裡的帳棚和地上的燈，手機也順 | `sites/全聖經/亞當到耶穌/src/sky/stage/` | 本專案程式；帳棚和人物的剪影見該站 README |
| 照時間算的有聲故事：鏡頭、數值、大字、旁白一起排在時間軸上，可調速、可略過，能停在任一秒 | `sites/全聖經/亞當到耶穌/src/sky/film/`、`sound.ts`、`stretch.ts` | 本專案程式；語音與配樂見該站 README |
| 兩種看法互換時，同一批人從星星飛成名牌的轉場 | `sites/全聖經/亞當到耶穌/src/morph.ts` | 本專案程式 |

〈約書亞記第 24 章〉`lab/assets-codex/`、`lab/assets-gemini/` 有一批 AI 生成的人物與場景圖（列祖、出埃及、過紅海、曠野營地、過約但河等），是為那個網站的構圖和畫風畫的，所以留在原處。只在本機，沒有放上 GitHub；做相同題材時可以參考。
