#!/usr/bin/env bash
# 在一台新的電腦（Linux 或 macOS）把做案子要用的東西裝好。可以重複跑。
#   bash scripts/setup.sh
# 裝三樣：網站套件、裁字型和拼圖用的 Python 套件、經文與註釋（另一個公開的 repo，只抓需要的資料夾）。
set -euo pipefail
cd "$(dirname "$0")/.."
root="$(git rev-parse --show-toplevel)"

node -e 'const [a,b]=process.versions.node.split(".").map(Number); if(a<22||(a===22&&b<13)){console.error("需要 Node 22.13 以上，現在是 "+process.versions.node);process.exit(1)}'
npm ci

python3 -c 'import fontTools, brotli, PIL' 2>/dev/null || python3 -m pip install --user fonttools brotli pillow \
  || python3 -m pip install --user --break-system-packages fonttools brotli pillow

# 經文在 raw_scripture/，註釋在 raw_data/。已經找得到知識庫就不再抓。
# 抓下來的放在 .scratch/（不會被提交），用 vault.local.json 告訴工具在哪裡（也不會被提交）。
has_vault() { node --input-type=module -e 'const {IN_VAULT}=await import("../../../tools/vault.mjs");process.exit(IN_VAULT?0:1)'; }
if ! has_vault; then
  vault="$root/.scratch/vault"
  mkdir -p "$root/.scratch"
  [ -d "$vault/.git" ] || git clone --depth 1 --filter=blob:none --sparse https://github.com/andyjr5566/Bible_wiki_zh.git "$vault"
  printf '%s\n' '/raw_scripture/' '/link_folder/' '/raw_data/*_genesis_*' '/raw_data/*_exodus_*' '/raw_data/*_leviticus_*' \
    '/raw_data/*_numbers_*' '/raw_data/*_deuteronomy_*' | git -C "$vault" sparse-checkout set --no-cone --stdin
  echo '{"vault": ".scratch/vault"}' > "$root/vault.local.json"
  has_vault || { echo '經文沒有抓成功'; exit 1; }
fi

# 檢查工具要用 Chrome 或 Chromium。
chrome="${CHROME_PATH:-}"
for c in google-chrome google-chrome-stable chromium chromium-browser; do
  [ -n "$chrome" ] || chrome="$(command -v "$c" || true)"
done
[ -n "$chrome" ] || [ ! -x '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' ] || chrome='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
[ -n "$chrome" ] || [ ! -x '/c/Program Files/Google/Chrome/Application/chrome.exe' ] || chrome='/c/Program Files/Google/Chrome/Application/chrome.exe'
if [ -z "$chrome" ]; then
  echo '找不到 Chrome。裝一個，例如：npx --yes playwright install --with-deps chromium'
  echo '裝好後把執行檔位置寫進環境變數：export CHROME_PATH=$(find ~/.cache/ms-playwright -name chrome -type f | head -1)'
else
  echo "Chrome：$chrome"
fi
node scripts/build-data.mjs --check
echo '好了。做案子看 .claude/skills/wilderness-judge-case/SKILL.md'
