"""莊重的案子用的配樂（出人命的那幾件）：慢、少、留白，不用低音管和手鼓。

用法：python art/bgm-solemn.py <取樣資料夾> [輸出資料夾]      取樣和 bgm.py 同一套，全部 CC0，譜是自己寫的。
產出 bgm-solemn.mp3：每分鐘 60 拍、16 小節（64 秒）。循環點和 bgm.py 一樣：從 0.3 秒開始放，loopStart=0.2、loopEnd=0.2+64。
"""
import sys
from pathlib import Path

import bgm

bgm.STEP = 60 / 60 / 4
bgm.BAR = bgm.STEP * 16
bgm.SWING = 0
BARS = 16
CHORDS = [
    'D3 A3 D4 A3', 'D3 A3 F4 A3', 'G2 D3 Bb3 D3', 'D3 A3 F4 A3',
    'Bb2 F3 D4 F3', 'Bb2 F3 D4 F3', 'G2 D3 Bb3 D3', 'D3 A3 F4 A3',
    'D3 A3 F4 A3', 'C3 G3 E4 G3', 'Bb2 F3 D4 F3', 'G2 D3 Bb3 D3',
    'C3 G3 E4 G3', 'Bb2 F3 D4 F3', 'D3 A3 F4 A3', 'D3 A3 F4 A3',
]
SONG = {
    1: '-/12 A4/4', 2: 'Bb4/6 A4/2 G4/8', 3: 'A4/12 -/4',
    5: 'D5/6 C5/2 Bb4/8', 6: 'Bb4/6 A4/2 G4/8', 7: 'A4/12 -/4',
    9: 'C5/6 Bb4/2 A4/4 G4/4', 10: 'Bb4/8 D5/8', 11: 'Bb4/6 A4/2 G4/8',
    12: 'G4/6 F4/2 E4/8', 13: 'F4/6 E4/2 D4/8', 14: 'D4/14 -/2',
}


def flute(f, length, vel):          # 越高吹得越輕，才不會搶過對白
    return bgm.low(bgm.flute(f, length, vel * min(1, 440 / f)), 2600)


def solemn():
    k = bgm.Track(BARS)
    for bar, chord in enumerate(CHORDS):
        k.line(bar, ' '.join(n + '/4' for n in chord.split()), bgm.oud, .62, .18, 1.2)
        root = chord.split()[0]
        k.line(bar, root + '/8 -/8', bgm.bass, .26, -.08)
        if bar % 2 == 0:
            k.put(bar * 16, bgm.low(bgm.boom(.2), 400), -.1)
    for bar, text in SONG.items():
        k.line(bar, text, flute, .6, -.12, .97)
    return k


if __name__ == '__main__':
    out = Path(sys.argv[2] if len(sys.argv) > 2 else Path(__file__).parent.parent / 'public' / 'audio')
    bgm.save(bgm.room(solemn().x, .36, 2.4), out / 'bgm-solemn.mp3', .8, True)
