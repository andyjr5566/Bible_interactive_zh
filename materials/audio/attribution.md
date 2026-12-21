# 網站音效來源與授權對照表（Audio Attribution）

> [!NOTE]
> 本表與專案所使用之所有音效候選及來源，均為 Creative Commons 0 (CC0 1.0 Universal) 公眾領域貢獻錄音。

本檔記錄網站（約書亞記第 24 章示劍之約）所使用的 9 段音效檔來源對照、授權與處理依據。建置腳本為 `scripts/build-audio-assets.py`，輸出目標為 `src/assets/audio/`。

## 合成狀態說明
所有音效**均非腳本程式合成（synthesized）**。依 `scripts/build-audio-assets.py` 第 3–5 行說明，全數取材自 Freesound 之 Creative Commons 0 錄音候選或中繼後製檔，並透過 ffmpeg 進行濾波、淡入淡出、時長裁切與單聲道壓縮，未使用 Web Audio 或程式波形合成。

## 來源對照表

| 網站音效名稱 | 來源檔 | Freesound 頁面 | 作者 | 授權 | 處理方式 | 依據 |
|---|---|---|---|---|---|---|
| valley-wind | `materials/audio/candidates/valley-wind-1-553733.mp3` | https://freesound.org/people/globofonia/sounds/553733/ | globofonia | Creative Commons 0 | 非合成。取自戶外開闊地風聲錄音；經 ffmpeg 裁切起始 12.0 秒、長度 10.5 秒，高通 70Hz、低通 2600Hz，前後淡入淡出 1.2 秒，轉單聲道 24kHz 48kbps MP3 | `scripts/build-audio-assets.py` 第 29–35 行；`materials/audio/audio-candidates.md` 第 10 行 |
| oak-leaves | `materials/audio/candidates/oak-leaves-1-435206.mp3` | https://freesound.org/people/kvgarlic/sounds/435206/ | kvgarlic | Creative Commons 0 | 非合成。取自夏日橡樹林風吹樹葉錄音；經 ffmpeg 裁切起始 26.0 秒、長度 10.0 秒，高通 220Hz、低通 5000Hz，前後淡入淡出 1.1 秒，轉單聲道 24kHz 48kbps MP3 | `scripts/build-audio-assets.py` 第 37–43 行；`materials/audio/audio-candidates.md` 第 18 行 |
| river | `materials/audio/processed/river-processed-1.mp3` | https://freesound.org/people/AugustSandberg/sounds/677397/<br>https://freesound.org/people/viv1186/sounds/735315/<br>https://freesound.org/people/Pfannkuchn/sounds/459412/ | AugustSandberg<br>viv1186<br>Pfannkuchn | Creative Commons 0<br>Creative Commons 0<br>Creative Commons 0 | 由下列三段 CC0 錄音中的一段或多段疊加、降調、低通、裁切而成（未記錄確切採用哪幾段） | `scripts/build-audio-assets.py` 第 45–51 行；`materials/audio/audio-candidates.md` 第 42、43、44、86–88 行 |
| sea-wind | `materials/audio/candidates/sea-wind-3-447623.mp3` | https://freesound.org/people/Yarmonics/sounds/447623/ | Yarmonics | Creative Commons 0 | 非合成。取自海岸遠浪與低沉風聲錄音；經 ffmpeg 裁切起始 20.0 秒、長度 10.5 秒，低通 3200Hz，前後淡入淡出 1.2 秒，轉單聲道 24kHz 48kbps MP3 | `scripts/build-audio-assets.py` 第 53–59 行；`materials/audio/audio-candidates.md` 第 52 行 |
| sea-close | `materials/audio/processed/sea-close-processed-1.mp3` | https://freesound.org/people/YouMightLikeThis/sounds/789889/<br>https://freesound.org/people/Skjor1/sounds/321737/<br>https://freesound.org/people/qubodup/sounds/442944/ | YouMightLikeThis<br>Skjor1<br>qubodup | Creative Commons 0<br>Creative Commons 0<br>Creative Commons 0 | 由下列三段 CC0 錄音中的一段或多段疊加、降調、低通、裁切而成（未記錄確切採用哪幾段） | `scripts/build-audio-assets.py` 第 61–67 行；`materials/audio/audio-candidates.md` 第 58、59、60、86–88 行 |
| desert-wind | `materials/audio/candidates/desert-wind-1-827840.mp3` | https://freesound.org/people/Sassaby/sounds/827840/ | Sassaby | Creative Commons 0 | 非合成。取自墨西哥沙漠實地錄音；經 ffmpeg 裁切起始 18.0 秒、長度 10.0 秒，高通 90Hz、低通 2500Hz，前後淡入淡出 1.1 秒，轉單聲道 24kHz 48kbps MP3 | `scripts/build-audio-assets.py` 第 69–75 行；`materials/audio/audio-candidates.md` 第 66 行 |
| crowd-murmur | `materials/audio/processed/crowd-murmur-processed-1.mp3` | https://freesound.org/people/kyles/sounds/405000/<br>https://freesound.org/people/KikeVilaplana/sounds/566891/<br>https://freesound.org/people/gecop/sounds/640254/ | kyles<br>KikeVilaplana<br>gecop | Creative Commons 0<br>Creative Commons 0<br>Creative Commons 0 | 由下列三段 CC0 錄音中的一段或多段疊加、降調、低通、裁切而成（未記錄確切採用哪幾段） | `scripts/build-audio-assets.py` 第 77–83 行；`materials/audio/audio-candidates.md` 第 26、27、28、86–88 行 |
| crowd-surge | `materials/audio/processed/crowd-surge-processed-1.mp3` | https://freesound.org/people/ShangusBurger/sounds/764323/<br>https://freesound.org/people/ShangusBurger/sounds/764162/<br>https://freesound.org/people/mglennsound/sounds/725697/ | ShangusBurger<br>ShangusBurger<br>mglennsound | Creative Commons 0<br>Creative Commons 0<br>Creative Commons 0 | 由下列三段 CC0 錄音中的一段或多段疊加、降調、低通、裁切而成（未記錄確切採用哪幾段） | `scripts/build-audio-assets.py` 第 85–91 行；`materials/audio/audio-candidates.md` 第 34、35、36、86–88 行 |
| stone-thud | `materials/audio/processed/stone-thud-processed-1.mp3` | https://freesound.org/people/worthahep88/sounds/319222/<br>https://freesound.org/people/kasparsj/sounds/513694/<br>https://freesound.org/people/deleted_user_2104797/sounds/325268/ | worthahep88<br>kasparsj<br>deleted_user_2104797 | Creative Commons 0<br>Creative Commons 0<br>Creative Commons 0 | 由下列三段 CC0 錄音中的一段或多段疊加、降調、低通、裁切而成（未記錄確切採用哪幾段） | `scripts/build-audio-assets.py` 第 93–99 行；`materials/audio/audio-candidates.md` 第 74、75、76、86–88 行 |


## 配樂（OpenGameArt，皆 CC0）

見 `素材來源.md`〈配樂〉；來源檔放在 `materials/audio/bgm-candidates/`，建置腳本為 `scripts/build-music-assets.py`，輸出 `src/assets/music/`。

## 2026-10-27 更新

上表的 sea-wind、sea-close 已不用。紅海改為 sea-roar（KevinT1001 170829）與 sea-crash（Shark_Anthony 468899、craigsmith 482856、Nimlos 522025 疊合），原檔與授權在 `materials/audio/redsea/info.json`；環境循環音改為 30 秒無縫、−30 LUFS。正式出處以 `素材來源.md` 為準。
