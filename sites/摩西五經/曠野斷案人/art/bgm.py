"""《曠野斷案人》的配樂。譜是自己寫的，聲音是真樂器的單音錄音，全部 CC0。

用法：python art/bgm.py <取樣資料夾> [輸出資料夾]      輸出預設 public/audio
取樣資料夾：照 bgm-sources.txt 下載（左邊網址，右邊檔名）。要裝 numpy、scipy，電腦要有 ffmpeg。
產出：
  bgm-beat.mp3   手鼓、沙鈴、低音撥弦（可以單獨聽，翻案卷想事情時只留這一軌）
  bgm-tune.mp3   撥弦、低音管、直笛（和上一軌等長，同時開始、同時循環）
  sting-win.mp3  判對的一小段
  sting-lose.mp3 判錯的一小段
循環的兩軌前後各多接了 0.3 秒：從 0.3 秒開始放，loopStart=0.2、loopEnd=0.2+40 小節的長度，接縫聽不出來。
曲子：D 調，音階 D ♭E ♯F G A ♭B C，每分鐘 104 拍，40 小節。
"""
import re
import subprocess
import sys
import tempfile
import warnings
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt

warnings.filterwarnings('ignore', category=wavfile.WavFileWarning)
SR = 44100
BPM = 104
STEP = 60 / BPM / 4            # 十六分音符
BAR = STEP * 16
SWING = .14                    # 後半拍往後拖一點，走路才會一扭一扭
rng = np.random.default_rng(21)

NAMES = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def hz(name):
    n = NAMES[name[0]]
    for sign in name[1:-1]:
        n += {'#': 1, 'b': -1}[sign]
    return 440 * 2 ** ((n + 12 * (int(name[-1]) + 1) - 69) / 12)


def band(x, low, high, order=2):
    return sosfilt(butter(order, [low, high], 'bandpass', fs=SR, output='sos'), x)


def low(x, cut, order=2):
    return sosfilt(butter(order, cut, 'lowpass', fs=SR, output='sos'), x)


def high(x, cut, order=2):
    return sosfilt(butter(order, cut, 'highpass', fs=SR, output='sos'), x)


# ── 樂器 ─────────────────────────────────────────────

SAMPLES = Path(sys.argv[1] if len(sys.argv) > 1 else 'samples')


def load(path):
    rate, x = wavfile.read(path)
    x = x.astype(float)
    if x.ndim > 1:
        x = x.mean(axis=1)
    if rate != SR:
        g = np.gcd(rate, SR)
        x = resample_poly(x, SR // g, rate // g)
    x = high(x, 40)
    loud = np.abs(x) > np.abs(x).max() * .06
    return x[max(0, int(loud.argmax()) - int(.004 * SR)):]


def pitch_of(x):
    """量這個錄音準不準（八度會量錯，八度看檔名）。"""
    part = x[int(.06 * SR):int(.42 * SR)]
    n = 2 ** 16
    c = np.fft.irfft(np.abs(np.fft.rfft(part * np.hanning(len(part)), n)) ** 2)
    c = c[:n // 2] / np.maximum(np.fft.irfft(np.abs(np.fft.rfft(np.hanning(len(part)), n)) ** 2)[:n // 2], 1e-3)
    first, last = int(SR / 1300), int(SR / 45)
    first = max(first, int((c < .5 * c[0]).argmax()))
    top = c[first:last].max()
    peaks = [i for i in range(first, last) if c[i] > .9 * top and c[i] >= c[i - 1] and c[i] >= c[i + 1]]
    i = peaks[0]
    shift = .5 * (c[i - 1] - c[i + 1]) / (c[i - 1] - 2 * c[i] + c[i + 1])
    return SR / (i + shift)


class Notes:
    """一種會唱音高的樂器：找最近的錄音，再微調到要的音。"""

    def __init__(self, folder, gain, attack=.002, release=.07, cut=None):
        self.gain, self.attack, self.release, self.cut = gain, attack, release, cut
        self.bank = []
        for path in sorted((SAMPLES / folder).glob('*.wav')):
            x = load(path)
            f = pitch_of(x)
            name = re.search(r'_([A-G])(s?)(\d)', path.name)
            right = hz(name[1] + '#' * len(name[2]) + str(int(name[3]) + 1))     # 這兩套錄音的八度都少寫一
            cents = (1200 * np.log2(f / right) + 600) % 1200 - 600
            f = right * 2 ** (cents / 1200)
            if abs(cents) > 25:
                print('  音高對不上，不用：', path.name, f'{f:.1f}')
                continue
            if '-v' in sys.argv:
                print('  ', path.name, f'{f:.1f} Hz {cents:+.0f}')
            head = x[:int(.3 * SR)]
            self.bank.append((f, x / np.sqrt((head ** 2).mean())))
        self.last = None

    def __call__(self, f, length, vel, bend=0.):
        near = sorted(self.bank, key=lambda s: abs(np.log2(s[0] / f)))
        best = abs(np.log2(near[0][0] / f))
        same = [s for s in near if abs(np.log2(s[0] / f)) < best + .03]      # 同一個音輪流用不同錄音
        pick = same[int(rng.integers(len(same)))]
        n = int(SR * (length + self.release))
        t = np.arange(n) / SR
        slide = bend * np.clip(t / length, 0, 1) ** 1.6
        where = np.cumsum(f / pick[0] * 2 ** (slide / 12))
        x = np.interp(where, np.arange(len(pick[1])), pick[1], right=0)
        env = np.minimum(t / self.attack, 1) * np.interp(t, [0, length, length + self.release], [1, 1, 0]) ** 1.5
        x = x * env * vel * self.gain
        return low(x, self.cut) if self.cut else x


class Hits:
    """沒有音高的打擊：同一種敲法輪流用不同錄音。"""

    def __init__(self, pattern, gain, seconds=.6, cut=None, tune=1.):
        self.bank = []
        for path in sorted(SAMPLES.glob(pattern)):
            x = load(path)
            x = np.interp(np.arange(0, len(x) - 1, tune), np.arange(len(x)), x)[:int(seconds * SR)]
            fade = int(.05 * SR)
            x[-fade:] *= np.linspace(1, 0, min(fade, len(x)))
            x = low(x, cut) if cut else x
            self.bank.append(x / np.abs(x).max() * gain)
        if not self.bank:
            raise FileNotFoundError(pattern)

    def __call__(self, vel, *_):
        return self.bank[int(rng.integers(len(self.bank)))] * vel


pluck = Notes('strum', .07, release=.09, cut=4000)
bass = Notes('contra', .15, release=.1)
short_reed = Notes('bassoon', .1, release=.05)
long_reed = Notes('bassoonlong', .1, attack=.02, release=.08)
flute = Notes('recorder', .06, attack=.03, release=.12, cut=5000)


def oud(f, length, vel):
    return pluck(f, max(length * 1.3, .2), vel)


def reed(f, length, vel, bend=0.):
    return (long_reed if length > .34 else short_reed)(f, length, vel, bend)


# 手鼓敲起來是 144 Hz，調高 2% 就是 D；框鼓 82 Hz 調低成 D
dum = Hits('darbuka/Darbuka_1_*.wav', .5, tune=1.02)
boom = Hits('frame/HDrumL_Hit_v2*.wav', .4, .8, tune=.9)
tek = Hits('darbuka/Darbuka_[34]_*.wav', .3, tune=1.02)
shake = Hits('shaker/*Double*.wav', .14, .2)
jingle = Hits('tamb/*Hit_v1*.wav', .12, .35)
clap = Hits('clap/Clap_rr*.wav', .3, .4)


# ── 排譜 ─────────────────────────────────────────────

class Track:
    def __init__(self, bars, wrap=True):
        self.n = int(round(bars * BAR * SR))
        self.wrap = wrap
        self.x = np.zeros((self.n if wrap else self.n + SR * 3, 2))

    def put(self, step, sound, pan=0., loose=.005):
        if step % 2:
            step += SWING
        at = int((step * STEP + rng.normal(0, loose)) * SR)
        gain = np.array([np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)]) * 1.414
        where = at + np.arange(len(sound))
        if self.wrap:                       # 尾音接回開頭，循環才不會斷
            where %= self.n
        else:
            keep = (where >= 0) & (where < len(self.x))
            where, sound = where[keep], sound[keep]
        np.add.at(self.x, where, sound[:, None] * gain)

    def line(self, bar, text, play, vel=.8, pan=0., short=.92):
        """「D4/2」是 D4 吹兩個十六分音符，「-/2」是休息；尾巴加 ! 是重音，加 , 是很短。"""
        step = bar * 16
        for token in text.split():
            name, length = token.split('/')
            hard = length.endswith('!')
            clipped = length.endswith(',')
            size = int(length.rstrip('!,'))
            if name != '-':
                seconds = size * STEP * (.45 if clipped else short)
                force = min(1, vel * (1.25 if hard else 1) * rng.uniform(.9, 1.06))
                self.put(step, play(hz(name), seconds, force), pan)
            step += size
        if (step - bar * 16) % 16:
            raise ValueError(f'第 {bar} 小節起的長度不對：{step - bar * 16}')


def room(x, wet, seconds=.55, wrap=True):
    n = int(SR * seconds)
    t = np.arange(n) / SR
    out = x.copy()
    for side in range(2):
        tail = low(rng.normal(0, 1, n), 3600) * np.exp(-t * 6.9 / seconds)
        tail[:int(.012 * SR)] = 0
        tail /= np.sqrt((tail ** 2).sum())
        full = fftconvolve(x[:, side], tail)
        if wrap:
            rest = full[len(x):]
            full = full[:len(x)].copy()
            full[:len(rest)] += rest
        else:
            full = full[:len(x)]
        out[:, side] += wet * full
    return out


BARS = 40

# 低音：踮著腳走路。每段八小節。
WALK = [
    'D3/2, -/4 A2/2, D3/2, -/2 Eb3/2, D3/2,',
    'D3/2, -/4 A2/2, D3/2, -/6',
    'D3/2, -/4 A2/2, D3/2, -/2 Eb3/2, D3/2,',
    'D3/2, -/2 C3/2, -/2 Bb2/2, -/2 A2/2, -/2',
    'G2/2, -/4 D3/2, G2/2, -/2 A2/2, Bb2/2,',
    'G2/2, -/4 D3/2, Eb3/2, -/6',
    'Eb3/2, -/4 Bb2/2, Eb3/2, -/2 F#2/2, G2/2,',
    'A2/2, -/2 A2/2, -/2 D3/2! -/6',
]
DRONE = [
    'D3/3 -/5 D3/2, -/6',
    'D3/3 -/5 A2/2, -/2 C3/2, -/2',
    'G2/3 -/5 G2/2, -/6',
    'G2/3 -/5 Bb2/2, -/2 A2/2, -/2',
    'Eb3/3 -/5 Eb3/2, -/6',
    'D3/3 -/5 D3/2, -/2 C3/2, -/2',
    'C3/3 -/5 G2/2, -/2 Bb2/2, -/2',
    'A2/3 -/5 D3/2! -/6',
]


def beat():
    k = Track(BARS)
    for section in range(5):
        for i in range(8):
            bar = section * 8 + i
            k.line(bar, (DRONE if section == 2 else WALK)[i], bass, .8, -.08, .8)
            at = bar * 16
            stop = i == 7                       # 每段最後一小節都留一個空拍，好笑要留空
            for s, v in ((0, .9), (6, .5), (8, .75)):
                if not (stop and s > 8):
                    k.put(at + s, dum(v))
            k.put(at, boom(.7), -.1)
            for s, v in ((4, .7), (10, .38), (12, .72)):
                if not (stop and s > 8):
                    k.put(at + s, tek(v), .22)
            if not stop:
                for s in (3, 7, 11, 14, 15):
                    if rng.random() < .55:
                        k.put(at + s, tek(.2 + .14 * rng.random()), .3)
            if section in (1, 2, 4):
                for s in range(0, 9 if stop else 16, 2):
                    k.put(at + s, shake(.75 if s % 4 else .42), -.35)
            if section in (2, 4) and not stop:
                k.put(at + 4, clap(.6), -.15)
                k.put(at + 12, clap(.7), .15)
            if section == 3 and not stop:
                k.put(at + 12, jingle(.6), .3)
            if stop:                            # 空完再敲兩下：「扣扣」
                k.put(at + 13, tek(.55), .1)
                k.put(at + 14, tek(.8), .1)
    return k


def tune():
    k = Track(BARS)
    # 一：撥弦躡手躡腳，低音管在後面吐槽
    first = [
        '-/2 D4/1, Eb4/1, F#4/2, -/2 G4/2, -/2 F#4/2, -/2',
        'Eb4/2, -/2 D4/2, -/10',
        '-/2 D4/1, Eb4/1, F#4/2, G4/2, A4/2, -/2 Bb4/2, -/2',
        'A4/3! -/13',
        'C5/2, Bb4/1, A4/1, Bb4/2, -/2 A4/1, G4/1, A4/2, -/4',
        'Bb4/2, A4/1, G4/1, A4/2, -/2 G4/1, F#4/1, G4/2, -/4',
        'A4/1, G4/1, F#4/2, G4/1, F#4/1, Eb4/2, F#4/1, Eb4/1, D4/2, C4/2, Eb4/2,',
        'D4/2, -/2 A3/2, -/2 D4/2! -/6',
    ]
    for i, text in enumerate(first):
        k.line(i, text, oud, .72, .18)
    k.line(1, '-/8 D3/1, D3/1, -/2 Eb3/2 D3/2,', reed, .62, -.3)
    k.line(3, '-/6 A2/2, Bb2/2, C3/2, D3/4', reed, .66, -.3)

    # 二：同一段，加花，低音管回嘴回得更長
    second = [
        '-/2 D4/1, Eb4/1, F#4/1, G4/1, F#4/1, Eb4/1, F#4/2, G4/2, A4/2, -/2',
        'G4/1, F#4/1, Eb4/2, D4/2, -/10',
        '-/2 A4/1, Bb4/1, C5/2, Bb4/1, A4/1, Bb4/2, A4/2, G4/2, -/2',
        'A4/3! -/13',
        'D5/2, C5/1, Bb4/1, C5/2, -/2 Bb4/1, A4/1, Bb4/2, -/4',
        'C5/2, Bb4/1, A4/1, Bb4/2, -/2 A4/1, G4/1, A4/2, -/4',
        'Bb4/1, A4/1, G4/2, A4/1, G4/1, F#4/2, G4/1, F#4/1, Eb4/2, F#4/2, Eb4/2,',
        'D4/2, -/2 A3/2, -/2 D4/2! -/6',
    ]
    for i, text in enumerate(second):
        k.line(8 + i, text, oud, .74, .18)
    k.line(9, '-/8 D3/2, F#3/2, Eb3/2, D3/2,', reed, .64, -.3)
    k.line(11, '-/4 D3/1, D3/1, D3/2, Eb3/2, D3/2, C3/1, C3/1, D3/2,', reed, .66, -.3)
    k.line(13, '-/12 D3/2, G3/2,', reed, .5, -.3)

    # 三：直笛正經唱四小節，低音管笨手笨腳學一遍，學到一半忘詞
    k.line(16, 'D5/4 Eb5/2 D5/2 C5/4 D5/4', flute, .62, -.12, .94)
    k.line(17, 'D5/6 -/10', flute, .6, -.12, .94)
    k.line(18, 'Bb4/4 C5/2 Bb4/2 A4/4 Bb4/4', flute, .62, -.12, .94)
    k.line(19, 'G4/6 -/10', flute, .6, -.12, .94)
    k.line(17, '-/8 A4/1, F#4/1, D4/2, F#4/2, A4/2,', oud, .5, .3)
    k.line(20, 'D3/4 Eb3/2 D3/2 C3/4 D3/4', reed, .62, -.25, .8)
    k.line(21, 'D3/4 -/4 D3/2, -/2 D3/2, -/2', reed, .6, -.25, .8)
    k.line(22, 'Bb3/2, A3/2, G3/2, F#3/2, Eb3/2, D3/2, C3/2, -/2', reed, .62, -.25)
    k.line(23, 'A2/2, -/2 A2/2, -/2 D3/2! -/6', reed, .62, -.25)

    # 四：低音管自己偷偷摸摸走，撥弦只在後面嚇它一下
    fourth = [
        'D3/2, -/2 F#3/2, -/2 G3/2, F#3/2, Eb3/2, -/2',
        'D3/2, -/2 C3/2, -/2 D3/4 -/4',
        'D3/2, -/2 F#3/2, -/2 G3/2, A3/2, Bb3/2, -/2',
        'A3/6 -/10',
        'C4/2, Bb3/2, A3/2, -/2 Bb3/2, A3/2, G3/2, -/2',
        'A3/2, G3/2, F#3/2, -/2 G3/2, F#3/2, Eb3/2, -/2',
        'Eb3/2, -/2 F#3/2, -/2 G3/2, F#3/2, Eb3/2, C3/2,',
        'D3/2, -/2 A2/2, -/2 D3/2! -/6',
    ]
    for i, text in enumerate(fourth):
        k.line(24 + i, text, reed, .62, -.2)
    for bar, text in {
        25: '-/12 D4/1, D4/1, -/2',
        27: '-/8 A4/1, Bb4/1, A4/1, G4/1, F#4/2! -/2',
        29: '-/14 D4/1! Eb4/1!',
        30: 'D4/1! -/15',
    }.items():
        k.line(bar, text, oud, .62, .25)

    # 五：低音管搶走主旋律，撥弦只插嘴，最後四小節才一起
    for i, text in enumerate([
        '-/2 D3/1, Eb3/1, F#3/2, -/2 G3/2, -/2 F#3/2, -/2',
        'Eb3/2, -/2 D3/2, -/10',
        '-/2 D3/1, Eb3/1, F#3/2, G3/2, A3/2, -/2 Bb3/2, -/2',
        'A3/4! -/12',
    ]):
        k.line(32 + i, text, reed, .66, -.25)
    k.line(33, '-/8 D4/1, D4/1, -/2 Eb4/2, D4/2,', oud, .6, .2)
    k.line(35, '-/6 A3/2, Bb3/2, C4/2, D4/4', oud, .6, .2)
    for i in range(4, 8):
        k.line(32 + i, first[i], oud, .58, .18)
    k.line(38, '-/8 G3/1, F#3/1, Eb3/2, D3/2, C3/2,', reed, .6, -.25)
    k.line(39, 'D3/2, -/2 A2/2, -/2 D3/2! -/6', reed, .62, -.25)
    return k


def win():
    k = Track(1, wrap=False)
    k.line(0, 'D4/1 F#4/1 A4/1 D5/1 -/2 A4/2, D5/4! -/4', oud, .85, .15)
    k.line(0, 'D3/2, -/2 A2/2, -/2 D3/4! -/4', bass, .9)
    k.line(0, '-/8 F#3/6 -/2', reed, .5, -.25)
    for s, v in ((0, .8), (4, .7), (6, .6), (8, 1)):
        k.put(s, dum(v))
    for s, v in ((2, .5), (3, .4), (6, .7), (8, .9), (11, .5), (12, .7), (13, .5), (14, .8)):
        k.put(s, tek(v), .2)
    for s in (8, 12, 14, 16):
        k.put(s, clap(.8), -.1)
    return k


def lose():
    """低音管洩氣：叭——叭——叭———，最後一聲一路掉下去。"""
    k = Track(3, wrap=False)
    at = 0
    for name, length, bend in (('A3', 4, -.3), ('G3', 4, -.3), ('F#3', 4, -.3), ('Eb3', 12, -4)):
        k.put(at, reed(hz(name), length * STEP * .86, .8, bend), -.05)
        at += length
    k.put(0, dum(.6))
    k.put(at + 2, tek(.7), .2)
    k.put(at + 4, dum(.9))
    return k


def save(x, path, loud, wrap):
    x = high(x.T, 45).T
    peak = np.abs(x).max()
    x = np.tanh(x / peak * 1.15) / np.tanh(1.15)
    if not wrap:                             # 只響一次的，把後面的空白切掉
        end = np.flatnonzero(np.abs(x).max(axis=1) > .004)[-1]
        x = x[:end] * np.minimum(np.arange(end)[::-1] / (.1 * SR), 1)[:, None]
    if wrap:                                 # 前後各多接 0.3 秒，瀏覽器解碼多出來的空白才不會變成斷點
        pad = int(.3 * SR)
        x = np.concatenate([x[-pad:], x, x[:pad]])
    with tempfile.TemporaryDirectory() as folder:
        wav = Path(folder) / 'a.wav'
        wavfile.write(wav, SR, (x * 32000 * loud).astype(np.int16))
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(wav), '-c:a', 'libmp3lame', '-b:a', '80k', str(path)], check=True)
    print(path.name, f'{len(x) / SR:.3f} 秒', path.stat().st_size // 1024, 'KB')


if __name__ == '__main__':
    out = Path(sys.argv[2] if len(sys.argv) > 2 else Path(__file__).parent.parent / 'public' / 'audio')
    out.mkdir(parents=True, exist_ok=True)
    save(room(beat().x, .1), out / 'bgm-beat.mp3', .8, True)
    save(room(tune().x, .16), out / 'bgm-tune.mp3', .8, True)
    save(room(win().x, .16, wrap=False), out / 'sting-win.mp3', .85, False)
    save(room(lose().x, .16, wrap=False), out / 'sting-lose.mp3', .85, False)
