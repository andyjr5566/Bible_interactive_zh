# 手推石磨：來回兩下一組的石頭摩擦聲，加上穀粒碎裂的細響。用法：python scripts/mill.py 輸出.wav
import sys, wave, numpy as np
rate, long = 24000, 15.4
rng = np.random.default_rng(7); n = int(rate * long); f = np.fft.rfftfreq(n, 1 / rate); t = np.arange(n) / rate
def band(x, low, high, slope=1.):
    gain = 1 / (1 + (low / np.maximum(f, 1)) ** 4) / (1 + (f / high) ** 4) / np.maximum(f, 60) ** (slope / 2)
    y = np.fft.irfft(np.fft.rfft(x) * gain, n); return y / np.abs(y).max()
push = np.zeros(n); k = 0; at = .15
while at < long - 1.2:
    d = (.62 if k % 2 == 0 else .5) * (1 + rng.uniform(-.08, .08)); a = (1 if k % 2 == 0 else .62) * rng.uniform(.85, 1)
    i = (t >= at) & (t < at + d); push[i] += a * np.sin(np.pi * ((t[i] - at) / d) ** .7) ** 1.4
    at += d + (.1 if k % 2 == 0 else .34) * (1 + rng.uniform(-.2, .2)); k += 1
grain = np.zeros(n); where = rng.integers(0, n, 5200); grain[where] = rng.standard_normal(5200) * rng.uniform(.2, 1, 5200) ** 3
y = (band(rng.standard_normal(n), 180, 1500) * .75 + band(rng.standard_normal(n), 1800, 5200) * .22) * push + band(grain, 1500, 7000, 0) * push * .8
y = y / np.abs(y).max() * .7
with wave.open(sys.argv[1], 'wb') as out: out.setnchannels(1); out.setsampwidth(2); out.setframerate(rate); out.writeframes((y * 32767).astype('<i2').tobytes())
