# 照 record.mjs 記下的指令混出聲音，比例和 src/sound.js 一樣。順便列出超過三秒半沒有旁白的地方。
import json, subprocess, sys
from pathlib import Path
import numpy as np

RATE, AMBIENT, MUSIC, STEP = 24000, 1.5, .55, 240   # STEP：音量每 0.01 秒算一次
public = Path(__file__).resolve().parents[1] / 'public'
data = json.loads(Path(sys.argv[1]).read_text(encoding='utf8')); total = int(data['seconds'] * RATE); steps = total // STEP + 1
cache = {}
def load(path, low=None):
    if (path, low) not in cache:
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(public / (path + '.mp3')), *(['-af', f'lowpass=f={low}'] if low else []), '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
        cache[path, low] = np.frombuffer(raw, np.float32)
    return cache[path, low]
def glide(events, tau):
    """setTargetAtTime：每次改目標後，照時間常數靠過去"""
    out = np.zeros(steps); value, target, at = events[0][1] if events and events[0][0] <= 0 and tau < .2 else 0, 0, 0
    events = sorted(events, key=lambda e: e[0]); k = 1 - np.exp(-.01 / tau)
    for i in range(steps):
        while at < len(events) and events[at][0] <= i * .01: target = events[at][1]; at += 1
        value += (target - value) * k; out[i] = value
    return np.repeat(out, STEP)[:total]
def loop(sound):
    fade = min(RATE // 2, len(sound) // 3); ramp = np.linspace(0, 1, fade); piece = sound.copy(); piece[:fade] *= ramp; piece[-fade:] *= ramp[::-1]
    out = np.zeros(total + len(piece)); at = 0
    while at < total: out[at:at + len(piece)] += piece; at += len(piece) - fade
    return out[:total]

main, talk, spoken = np.zeros(total), [(0, 1)], []
log = data['log']
for i, (at, kind, *rest) in enumerate(log):
    start = int(at * RATE)
    if kind == 'say':
        name, offset = rest; sound = load('voice/' + name)[int(offset * RATE):]
        stop = next((int(l[0] * RATE) for l in log[i + 1:] if l[1] in ('say', 'hush')), total)
        sound = sound[:max(0, min(stop, total) - start)]; main[start:start + len(sound)] += sound
        talk += [(at, .5), (at + len(sound) / RATE, 1)]; spoken.append((at, at + len(sound) / RATE, name))
    if kind == 'hit':
        sound = load('audio/' + rest[0])[:total - start]; main[start:start + len(sound)] += sound * .8
mixes = [(at, a, m) for at, kind, *rest in log if kind == 'mix' for a, m in [rest]]
background = np.zeros(total)
for name, low in {(name, v.get('lp') if isinstance(v, dict) else None) for _, a, _ in mixes for name, v in a.items()}:
    def level(a):
        v = a.get(name); v = v if isinstance(v, dict) else {'g': v} if v is not None else None
        return v['g'] if v and v.get('lp') == low else 0
    background += loop(load('audio/' + name, low)) * glide([(at, level(a)) for at, a, _ in mixes], .5)
background += loop(load('audio/music')) * glide([(at, m * MUSIC) for at, _, m in mixes], .8)
main += background * AMBIENT * glide(talk, .3)
main = np.tanh(main * 1.05); peak = np.abs(main).max()
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', sys.argv[2]], input=main.astype(np.float32).tobytes(), check=True)
quiet = [(b, c) for (_, b, _), (c, _, _) in zip(spoken, spoken[1:]) if c - b > 3.5]
print(f'聲音 {total / RATE:.1f} 秒，最大 {peak:.2f}；旁白之間超過 3.5 秒的地方：' + ('、'.join(f'{b:.1f}–{c:.1f}' for b, c in quiet) or '沒有'))
