"""Colour preview (hypsometric tint x hillshade) for eyeballing. Usage: python -I make_preview.py <dem_dir>"""
import json
import sys

import numpy as np
from PIL import Image

d = sys.argv[1]
STOPS = [(-500, (60, 110, 60)), (0, (120, 160, 80)), (300, (200, 190, 120)), (800, (170, 130, 90)),
         (1500, (130, 100, 80)), (2500, (200, 190, 185)), (4000, (255, 255, 255))]


def tint(e):
    xs = [s[0] for s in STOPS]
    return np.stack([np.interp(e, xs, [s[1][c] for s in STOPS]) for c in range(3)], -1)


for n in ("shechem_valley", "canaan", "wide"):
    m = json.load(open(f"{d}/{n}_meta.json", encoding="utf-8"))
    e = np.asarray(Image.open(f"{d}/{n}_height.png")).astype(np.float64) - m["elevation_offset"]
    hs = np.asarray(Image.open(f"{d}/{n}_hillshade.png")).astype(np.float64) / 255.0
    land = e > 0
    sea = ~land
    # keep only sea connected to the image border (so Dead Sea / Galilee stay land-coloured)
    seed = np.zeros_like(sea)
    seed |= e < -600  # deep open sea (the Jordan rift/Dead Sea never goes below about -430 on land)
    if n == "wide":
        seed[0, :] = sea[0, :]; seed[-1, :] = sea[-1, :]; seed[:, 0] = sea[:, 0]; seed[:, -1] = sea[:, -1]
    cur = seed
    while True:
        nx = cur.copy()
        nx[1:, :] |= cur[:-1, :]; nx[:-1, :] |= cur[1:, :]; nx[:, 1:] |= cur[:, :-1]; nx[:, :-1] |= cur[:, 1:]
        nx &= sea
        if (nx == cur).all():
            break
        cur = nx
    rgb = tint(e)
    depth = np.clip(-e / 3000.0, 0, 1)[..., None]
    seac = (1 - depth) * np.array([140, 185, 225]) + depth * np.array([30, 70, 130])
    rgb = np.where(cur[..., None], seac, rgb)
    out = rgb * (0.45 + 0.75 * hs[..., None])
    Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(f"{d}/{n}_preview_color.png", optimize=True)
    print(n, "sea fraction", float(cur.mean()))
