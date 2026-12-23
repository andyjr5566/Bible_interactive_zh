# 1.25、1.5 倍的旁白（音高不變）
if [ "$#" -ne 1 ]; then echo 'speeds.sh <幕>'; exit 1; fi
cd "$(dirname "$0")/../raw/$1" || exit 1
for s in 125:1.25 150:1.5; do mkdir -p "voice${s%%:*}"; for f in voice/*.mp3; do ffmpeg -y -loglevel error -i "$f" -af "atempo=${s##*:}" -ac 1 -ar 24000 -b:a 48k "voice${s%%:*}/$(basename "$f")" & done; wait; done
