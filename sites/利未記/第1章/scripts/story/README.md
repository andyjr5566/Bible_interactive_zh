# 木偶故事的原始程式

`raw/` 是中間產物，不進版本庫，可以重做。

1. **模型**：`cd blender`，用 Git Bash 跑 `bash go.sh father boy priest`（人）；羊用 `blender -b --factory-startup -P flock.py -- ram`（或 `goat`）；其他用 `blender -b --factory-startup -P set.py`（`props`、`bird`、`bull` 同）。Blender 5.2。公牛改自〈創世記第 6 章〉的 `bull.glb`。
2. **旁白**：台詞在 `src/acts/<幕>/script.js`。在這個資料夾跑 `python -B voice/make.py burnt` 先看讀音，`make.py burnt go <句子代號>` 錄音，`voice/speeds.sh burnt` 做 1.25、1.5 倍，`voice/check.py burnt <句子代號>` 把錄音轉回文字核對。錄音放 `raw/<幕>/`，讀錯的字一起寫進 `voice/pron.json`。語音程式借用本機的 `C:/Obsidian/video_maker`（Kokoro，旁白 zm_031、爸爸 zm_014、孩子 zf_074）。
3. **打包**：在網站資料夾跑 `node scripts/story/pack.mjs burnt`，可指定多幕，省略幕名就是全部。模型只有原始檔比成品新才壓縮，加 `--all` 全部重壓。旁白和位置表一起更新。
