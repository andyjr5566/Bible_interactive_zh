"""從 materials/ 的高程與水系，產生地圖用的貼圖到 public/map/。

用法：npm run terrain（需要 numpy、Pillow，以及本機的 materials/maps/ 原檔）
輸出全部是等距經緯度投影，範圍寫在 frame.json：
  height.png   高程，R*256+G-1000 公尺，頂點位移用
  slope-x.webp slope-y.webp  往東、往北的坡度，打光用
  relief.webp  相對高低（谷地暗、山脊亮）
  water.webp   海與湖；rivers.webp 河道
  tribes.webp  十三個支派的範圍，5×3 拼成一張
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

SITE = Path(__file__).resolve().parents[1]
ROOT = SITE.parents[2]
OUT = SITE / "public/map"
JLD = ROOT / "sites/約書亞記/拈鬮分地/src/data"
Image.MAX_IMAGE_PIXELS = None

WEST, EAST, SOUTH, NORTH = 33.6, 37.2, 30.3, 34.2
LAT0 = (SOUTH + NORTH) / 2
KM_X = 111.320 * np.cos(np.radians(LAT0))
KM_Y = 110.9
W_KM, H_KM = (EAST - WEST) * KM_X, (NORTH - SOUTH) * KM_Y

TRIBES = ["reuben", "gad", "manasseh-e", "judah", "simeon", "benjamin", "dan", "ephraim",
          "manasseh-w", "issachar", "zebulun", "asher", "naphtali"]
SOURCE = {"manasseh-e": "manasseh-east", "manasseh-w": "manasseh-west"}
EASTERN = {"reuben", "gad", "manasseh-e"}


def size(px_per_km):
    return round(W_KM * px_per_km), round(H_KM * px_per_km)


def load_dem():
    path = ROOT / "materials/maps/terrain-tiles/P2A/overview.tif"
    im = Image.open(path)
    res = im.tag_v2[33550][0]
    ox, oy = im.tag_v2[33922][3], im.tag_v2[33922][4]
    return np.asarray(im, dtype=np.float32), ox, oy, res


def sample(dem, w, h):
    """把麥卡托高程重新取樣成等距經緯度；先降到相近的解析度，避免鋸齒。"""
    data, ox, oy, res = dem
    step = max(1, int((W_KM * 1000 / w) / 129 + 0.35))
    if step > 1:
        hh, ww = data.shape[0] // step * step, data.shape[1] // step * step
        data = data[:hh, :ww].reshape(hh // step, step, ww // step, step).mean(axis=(1, 3))
    lon = WEST + (np.arange(w) + 0.5) / w * (EAST - WEST)
    lat = NORTH - (np.arange(h) + 0.5) / h * (NORTH - SOUTH)
    R = 6378137.0
    x = np.radians(lon) * R
    y = np.log(np.tan(np.pi / 4 + np.radians(lat) / 2)) * R
    cx = np.clip((x - ox) / (res * step) - 0.5, 0, data.shape[1] - 1.001)
    cy = np.clip((oy - y) / (res * step) - 0.5, 0, data.shape[0] - 1.001)
    x0, y0 = cx.astype(int), cy.astype(int)
    fx, fy = (cx - x0)[None, :], (cy - y0)[:, None]
    a = data[np.ix_(y0, x0)] * (1 - fx) + data[np.ix_(y0, x0 + 1)] * fx
    b = data[np.ix_(y0 + 1, x0)] * (1 - fx) + data[np.ix_(y0 + 1, x0 + 1)] * fx
    return a * (1 - fy) + b * fy


def blur(a, radius):
    for _ in range(3):
        for axis in (0, 1):
            pad = [(0, 0), (0, 0)]
            pad[axis] = (radius + 1, radius)
            c = np.cumsum(np.pad(a, pad, mode="edge"), axis=axis, dtype=np.float64)
            n = 2 * radius + 1
            a = (c[n:] - c[:-n]) / n if axis == 0 else (c[:, n:] - c[:, :-n]) / n
    return a


def gray(name, a, quality=86):
    im = Image.fromarray(np.clip(a * 255 + 0.5, 0, 255).astype(np.uint8), "L")
    im.save(OUT / name, "WEBP", quality=quality, method=6)
    print(f"{name}: {im.size} {(OUT / name).stat().st_size:,} bytes")


def lines(geometry):
    c = geometry["coordinates"]
    return [c] if geometry["type"] == "LineString" else c


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    dem = load_dem()
    hydro = {f["id"]: f for f in json.loads((JLD / "hydro.json").read_text("utf-8"))["features"]}
    base = json.loads((JLD / "basemap.json").read_text("utf-8"))
    tribes = json.loads((JLD / "geometry-v1.json").read_text("utf-8"))["tribes"]

    # 水域
    w, h = size(4.6)
    ss = 3

    def px(p, k=ss):
        return ((p[0] - WEST) / (EAST - WEST) * w * k, (NORTH - p[1]) / (NORTH - SOUTH) * h * k)

    im = Image.new("L", (w * ss, h * ss), 0)
    d = ImageDraw.Draw(im)
    south, north = (lines(f["geometry"])[0] for f in base["coastline"]["features"])
    coast = [*north, *south]
    d.polygon([px(p) for p in [*coast, [32, south[-1][1]], [32, 35.5], [north[0][0], 35.5]]], fill=255)
    for key in ("galilee", "dead-sea"):
        for line in lines(hydro[key]["geometry"]):
            d.polygon([px(p) for p in line], fill=255)
    water = np.asarray(im.resize((w, h), Image.LANCZOS), dtype=np.float32) / 255
    gray("water.webp", water, 90)

    im = Image.new("L", (w * ss, h * ss), 0)
    d = ImageDraw.Draw(im)
    widths = {"jordan": 2.4, "yarmouk": 1.7, "jabbok": 1.7, "arnon": 1.7, "kishon": 1.6}
    for key, f in hydro.items():
        if f["properties"]["kind"] not in ("river", "valley"):
            continue
        for line in lines(f["geometry"]):
            d.line([px(p) for p in line], fill=255 if key in widths else 150,
                   width=round(widths.get(key, 1.1) * ss), joint="curve")
    rivers = np.asarray(im.resize((w, h), Image.LANCZOS), dtype=np.float32) / 255
    gray("rivers.webp", rivers * (1 - water), 84)

    # 高低與坡度
    z = sample(dem, w, h)
    z = np.where((water > 0.5) & (z < 0) & (np.arange(w)[None, :] < w * 0.6), 0, z)
    for key, level in (("dead-sea", -395.0), ("galilee", -212.0)):
        m = Image.new("L", (w, h), 0)
        for line in lines(hydro[key]["geometry"]):
            ImageDraw.Draw(m).polygon([px(p, 1) for p in line], fill=1)
        z = np.where(np.asarray(m) > 0, level, z)
    soft = blur(z, 1)
    dx, dy = W_KM * 1000 / w, H_KM * 1000 / h
    gy, gx = np.gradient(soft)
    gray("slope-x.webp", 0.5 + gx / dx / 1.2)
    gray("slope-y.webp", 0.5 - gy / dy / 1.2)
    local = (z - blur(z, 22)) / 420
    broad = (blur(z, 6) - blur(z, 90)) / 1100
    gray("relief.webp", 0.5 + 0.32 * np.tanh(local) + 0.18 * np.tanh(broad), 82)

    gw, gh = size(1.25)
    g = np.clip(resize(blur(z, 2), gw, gh), -900, 4000)
    code = np.round(g + 1000).astype(np.uint16)
    rgb = np.dstack([code >> 8, code & 255, np.zeros_like(code)]).astype(np.uint8)
    Image.fromarray(rgb, "RGB").save(OUT / "height.png", optimize=True)
    print(f"height.png: {gw}x{gh} {(OUT / 'height.png').stat().st_size:,} bytes")

    # 支派範圍：離該支派城邑近的地方；河東河西以約但河為界
    tw, th = size(0.55)
    lon = WEST + (np.arange(tw) + 0.5) / tw * (EAST - WEST)
    lat = NORTH - (np.arange(th) + 0.5) / th * (NORTH - SOUTH)
    X, Y = np.meshgrid(lon * KM_X, lat * KM_Y)
    river = sorted((p[1], p[0]) for line in lines(hydro["jordan"]["geometry"]) for p in line)
    ry = np.array([p[0] for p in river]); rx = np.array([p[1] for p in river])
    divide = np.interp(lat, [30.3, 30.9, *ry, 33.4], [35.35, 35.45, *rx, 35.66])
    east = np.clip((lon[None, :] - divide[:, None]) * KM_X / 3 + 0.5, 0, 1)
    dist = []
    for t in TRIBES:
        pts = np.array(tribes["allot-" + SOURCE.get(t, t)]["points"])
        ring = tribes["allot-" + SOURCE.get(t, t)]["ring"]
        dd = np.full((th, tw), 1e9)
        for x, y in pts:
            dd = np.minimum(dd, np.hypot(X - x * KM_X, Y - y * KM_Y))
        if ring:
            m = Image.new("L", (tw, th), 0)
            ImageDraw.Draw(m).polygon([((p[0] - WEST) / (EAST - WEST) * tw, (NORTH - p[1]) / (NORTH - SOUTH) * th) for p in ring], fill=1)
            dd = np.where((np.asarray(m) > 0) & (Y > 30.75 * KM_Y), np.minimum(dd, 9), dd)
        dist.append(dd)
    dist = np.array(dist)
    share = np.exp(-dist / 3.4)
    share /= share.sum(axis=0) + 1e-9
    land = 1 - resize(water, tw, th)
    # 沿海平原在士師記裡是非利士人的地，不算進任何支派亮起的範圍
    m = Image.new("L", (tw, th), 255)
    plain = [(33.5, 30.0), (34.50, 31.02), (34.72, 31.45), (34.82, 31.60), (34.90, 31.72), (34.90, 31.84), (34.70, 31.95), (33.5, 32.0)]
    ImageDraw.Draw(m).polygon([((x - WEST) / (EAST - WEST) * tw, (NORTH - y) / (NORTH - SOUTH) * th) for x, y in plain], fill=0)
    philistia = np.clip(blur(np.asarray(m, dtype=np.float32) / 255, 2) * 1.6 - 0.3, 0, 1)
    # 河東的地往曠野那邊慢慢暗下去，不畫出一圈假的邊界
    fade = np.clip((36.40 - lon[None, :]) / 0.52, 0, 1)
    fade = fade * fade * (3 - 2 * fade)
    cells = []
    for i, t in enumerate(TRIBES):
        reach = 1 - np.clip((dist[i] - 15) / 15, 0, 1)
        reach = reach * reach * (3 - 2 * reach)
        side = east * fade if t in EASTERN else 1 - east
        if t in ("judah", "dan", "simeon"):
            # 沿海平原在士師記裡是非利士人的地；別是巴以南的曠野也不算進「從但到別是巴」
            side = side * philistia * np.clip((Y / KM_Y - 30.92) / 0.24, 0, 1)
        cells.append(blur(mainland(share[i] * reach * side), 1) * np.clip(land * 1.6, 0, 1))
    # 第十四格：全地。把各支派之間的空隙補起來，全亮的時候才不會破一塊一塊的洞
    union = np.clip(np.sum(cells, axis=0), 0, 1)
    grown = np.clip(blur((union > 0.25).astype(np.float32), 7) * 2.6 - 0.35, 0, 1)
    south_edge = np.clip((Y / KM_Y - 30.95) / 0.24, 0, 1)
    cells.append(np.clip(np.maximum(union, blur(grown, 2)), 0, 1) * np.clip(land * 1.6, 0, 1) * philistia * south_edge * fade)
    atlas = np.zeros((th * 3, tw * 5))
    for i, c in enumerate(cells):
        r, k = divmod(i, 5)
        atlas[r * th:(r + 1) * th, k * tw:(k + 1) * tw] = c
    gray("tribes.webp", atlas, 88)

    centers = {}
    for i, t in enumerate(TRIBES):
        c = cells[i] ** 2
        centers[t] = [round(float((c * lon[None, :]).sum() / c.sum()), 4),
                      round(float((c * lat[:, None]).sum() / c.sum()), 4)]
    frame = {"west": WEST, "east": EAST, "south": SOUTH, "north": NORTH,
             "kmX": round(float(W_KM), 3), "kmY": round(float(H_KM), 3),
             "grid": [gw, gh], "tribeCell": [tw, th], "tribes": TRIBES, "tribeCenters": centers}
    (SITE / "src/data/frame.json").write_text(json.dumps(frame, ensure_ascii=False, indent=1) + "\n", "utf-8", newline="\n")


def mainland(cell):
    """只留相連的主要部分：零星一兩座城撐出來的小光斑會被看成另一塊領土。"""
    on = cell > 0.16
    label = np.zeros(on.shape, dtype=np.int32)
    sizes = [0]
    for start in zip(*np.nonzero(on)):
        if label[start]:
            continue
        sizes.append(0)
        label[start] = len(sizes) - 1
        stack = [start]
        while stack:
            r, c = stack.pop()
            sizes[-1] += 1
            for q in ((r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1)):
                if 0 <= q[0] < on.shape[0] and 0 <= q[1] < on.shape[1] and on[q] and not label[q]:
                    label[q] = len(sizes) - 1
                    stack.append(q)
    keep = np.isin(label, [k for k, n in enumerate(sizes) if k and n >= 0.3 * max(sizes)])
    return cell * np.clip(blur(keep.astype(np.float32), 2) * 2, 0, 1)


def resize(a, w, h):
    return np.asarray(Image.fromarray(a.astype(np.float32), "F").resize((w, h), Image.BILINEAR))


if __name__ == "__main__":
    main()
