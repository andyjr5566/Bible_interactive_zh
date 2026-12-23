"""旁白有沒有多出來的怪音：python -X utf8 tools/check-voice.py <群組>/<網站> [音檔資料夾]

語音程式有時會把落單的引號、符號唸成一聲。這裡找兩種可疑的聲音：
結尾隔了一段空白又冒出的短聲，和句子中間前後都空的短聲。列出來的要自己聽過。
"""
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np

RATE, FRAME = 16000, 160  # 每格 0.01 秒
LOUD, GAP = -30, 10       # 夠大聲才算；空 0.1 秒以上算斷開


def sounds(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    wave = np.frombuffer(raw, np.float32)
    count = len(wave) // FRAME
    level = 20 * np.log10(np.sqrt((wave[:count * FRAME].reshape(count, FRAME) ** 2).mean(1)) + 1e-6)
    parts, start, last = [], None, 0
    for i, heard in enumerate([*(level > -48), *[False] * (GAP + 1)]):
        if heard:
            start = i if start is None else start
            last = i
        elif start is not None and i - last >= GAP:
            if level[start:last + 1].max() > LOUD:
                parts.append((start / 100, (last + 1) / 100))
            start = None
    return parts


def suspects(parts):
    for i in range(1, len(parts)):
        a, b = parts[i]
        before = a - parts[i - 1][1]
        ending = i == len(parts) - 1
        after = 9 if ending else parts[i + 1][0] - b
        if b - a < .5 and before > .3 and after > .3:
            yield a, b, '結尾' if ending else '中間'


def main():
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    folder = Path(__file__).resolve().parents[1] / 'sites' / sys.argv[1] / (sys.argv[2] if len(sys.argv) > 2 else 'public/voice')
    files = sorted(folder.glob('*.mp3'))
    if not files:
        raise SystemExit(f'沒有音檔：{folder}')
    with ThreadPoolExecutor(6) as pool:
        results = list(pool.map(sounds, files))
    found = 0
    for path, parts in zip(files, results):
        for a, b, where in suspects(parts):
            found += 1
            print(f'{path.name} {where} {a:.2f}–{b:.2f} 秒')
    print(f'{len(files)} 個檔，可疑 {found} 處')
    sys.exit(1 if found else 0)


main()
