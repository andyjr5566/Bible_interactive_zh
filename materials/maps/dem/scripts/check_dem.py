"""Self-check: peaks in shechem_valley, Dead Sea in canaan. Usage: python -I check_dem.py <dem_dir>"""
import json
import math
import sys

import numpy as np
from PIL import Image


def load(d, n):
    m = json.load(open(f"{d}/{n}_meta.json", encoding="utf-8"))
    a = np.asarray(Image.open(f"{d}/{n}_height.png")).astype(np.float64) - m["elevation_offset"]
    return m, a


def to_px(m, lon, lat):
    z = m["zoom"]; N = 256 * 2 ** z
    x = (lon + 180) / 360 * N - m["origin_world_px"]["origin_x"]
    s = math.sin(math.radians(lat))
    y = (0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)) * N - m["origin_world_px"]["origin_y"]
    return x, y


def to_ll(m, x, y):
    z = m["zoom"]; N = 256 * 2 ** z
    X = x + m["origin_world_px"]["origin_x"]; Y = y + m["origin_world_px"]["origin_y"]
    return X / N * 360 - 180, math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * Y / N))))


def peak(m, a, lon, lat, r_deg=0.02):
    cx, cy = to_px(m, lon, lat)
    x0, x1 = to_px(m, lon - r_deg, lat)[0], to_px(m, lon + r_deg, lat)[0]
    y0, y1 = to_px(m, lon, lat + r_deg)[1], to_px(m, lon, lat - r_deg)[1]
    xs, xe, ys, ye = int(x0), int(x1) + 1, int(y0), int(y1) + 1
    sub = a[ys:ye, xs:xe]
    iy, ix = np.unravel_index(np.argmax(sub), sub.shape)
    lo, la = to_ll(m, xs + ix + 0.5, ys + iy + 0.5)
    return float(sub[iy, ix]), lo, la


d = sys.argv[1]
m, a = load(d, "shechem_valley")
print("Ebal   (search around 35.2865E 32.2325N):", peak(m, a, 35.2865, 32.2325))
print("Gerizim(search around 35.2745E 32.2000N):", peak(m, a, 35.2745, 32.2000))
x, y = to_px(m, 35.2570, 32.2210)
print("Nablus city centre approx:", a[int(y), int(x)])
m, a = load(d, "canaan")
for nm, lon, lat in [("Dead Sea north shore", 35.50, 31.77), ("Dead Sea mid", 35.47, 31.50), ("Sea of Galilee", 35.59, 32.82),
                     ("Jordan valley near Jericho", 35.45, 31.87), ("Jerusalem", 35.22, 31.78), ("Mt Carmel region", 35.04, 32.74)]:
    x, y = to_px(m, lon, lat)
    print(nm, a[int(y), int(x)])
neg = a < 0
print("canaan negative px (land+sea):", int(neg.sum()))
# Dead Sea min within 35.3-35.7E, 31.0-31.8N
x0, y1 = to_px(m, 35.3, 31.0); x1, y0 = to_px(m, 35.7, 31.8)
sub = a[int(y0):int(y1), int(x0):int(x1)]
print("Dead Sea box min/max:", sub.min(), sub.max())
