# 燔祭故事的原始程式

`raw/` 是中間產物，不進版本庫，可以重做。

1. **模型**：`cd blender`，用 Git Bash 跑 `bash go.sh father boy priest`（人）；羊用 `blender -b --factory-startup -P flock.py -- ram`（或 `goat`）；其他用 `blender -b --factory-startup -P set.py`（`props`、`bird`、`bull` 同）。Blender 5.2。公牛改自〈創世記第 6 章〉的 `bull.glb`。
2. **旁白**：台詞在 `src/burnt/script.js`。`python -B voice/make.py` 先看讀音，`make.py go <句子代號>` 錄音，`voice/speeds.sh` 做 1.25、1.5 倍，`voice/check.py <句子代號>` 把錄音轉回文字核對。讀錯的字寫進 `voice/pron.json`。語音程式借用本機的 `C:/Obsidian/video_maker`（Kokoro，旁白 zm_031、爸爸 zm_014、孩子 zf_074）。
3. **打包**：在網站資料夾跑 `node scripts/story/pack.mjs`。
