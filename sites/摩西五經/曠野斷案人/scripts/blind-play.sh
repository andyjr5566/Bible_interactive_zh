# bash scripts/blind-play.sh <資料夾> [結尾圖的資料夾：S1.jpg、S2.jpg…] [只跑哪一份，例如 3回話]
# 三個沒看過案子的試玩員，每份題目各開一個新對話。已經答過的不重跑；要重跑先刪那個 .txt。
# 換試玩員：改 ask。不要用寫台詞的那個模型，也不要用很強的：太會猜，抓不到問題。
out="$(cd "$1" && pwd)"; pics="$2"; only="$3"; empty="${TMPDIR:-/tmp}/blind-play"; mkdir -p "$empty"; cd "$empty" || exit 1
img=(); [ -n "$pics" ] && for f in "$pics"/S*.jpg; do img+=(-i "$f"); done
ask() { # 試玩員 題目 答案
  case $1 in
    sonnet) local d; d="$(mktemp -d)"; local note="" # 只放圖，不讓它看到別的檔
       [[ "$2" == *4結尾* ]] && [ -n "$pics" ] && cp "$pics"/S*.jpg "$d/" && note="附圖就是這個資料夾裡的 S1.jpg、S2.jpg…，先逐張打開看再回答。除了開圖，不要用別的工具。"
       (cd "$d" && timeout 280 agy --model claude-sonnet-5-5-low -p "$(cat "$2")$note") > "$3" 2> "$3.err"; local ok=$?; rm -rf "$d"; [ $ok = 0 ] ;;
    *) local i=(); [[ "$2" == *4結尾* ]] && i=("${img[@]}")
       timeout 280 codex exec --skip-git-repo-check "${i[@]}" -m "$1" -c model_reasoning_effort=low --sandbox read-only -o "$3" - < "$2" > "$3.err" 2>&1 ;;
  esac && rm -f "$3.err"
}
for part in 1字卡 2查明 3回話 4結尾; do
  [ -n "$only" ] && [ "$only" != "$part" ] && continue
  for who in gpt-6-luna gpt-5.6-luna sonnet; do
    [ -s "$out/$part-$who.txt" ] || ask $who "$out/$part.md" "$out/$part-$who.txt" &
  done
done; wait; ls "$out"/*.err 2>/dev/null
