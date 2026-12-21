"""Build cropped 16-bit height PNG + hillshade + meta from AWS Terrain Tiles (Terrarium).

Usage:  python -I make_dem.py <cache_dir> <out_dir>
cache_dir : empty/new temp folder for downloaded tiles (data only, never executed)
out_dir   : materials/maps/dem
"""
import io
import json
import math
import os
import sys
import time
import urllib.request

import numpy as np
from PIL import Image

URL = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"
OFFSET = 11000  # stored = elevation_m + OFFSET (uint16, 1 m per step)
TILE = 256
R_EQ = 6378137.0

JOBS = {
    "shechem_valley": dict(lon=(35.20, 35.36), lat=(32.16, 32.27), z=13, zf=1.5),
    "canaan": dict(lon=(34.0, 36.6), lat=(31.0, 33.0), z=10, zf=3.0),
    "wide": dict(lon=(28.5, 48.0), lat=(26.5, 38.5), z=7, zf=6.0),
}


def world_px(lon, lat, z):
    n = TILE * (2 ** z)
    x = (lon + 180.0) / 360.0 * n
    s = math.sin(math.radians(lat))
    y = (0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)) * n
    return x, y


def px_to_lonlat(x, y, z):
    n = TILE * (2 ** z)
    lon = x / n * 360.0 - 180.0
    lat = math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y / n))))
    return lon, lat


def fetch(cache, z, x, y):
    p = os.path.join(cache, f"{z}_{x}_{y}.png")
    if not os.path.exists(p):
        url = URL.format(z=z, x=x, y=y)
        for attempt in range(4):
            try:
                with urllib.request.urlopen(url, timeout=60) as r:
                    data = r.read()
                with open(p, "wb") as f:
                    f.write(data)
                break
            except Exception as e:  # noqa
                if attempt == 3:
                    raise
                time.sleep(2)
    im = Image.open(p).convert("RGB")
    a = np.asarray(im).astype(np.float64)
    return a[..., 0] * 256.0 + a[..., 1] + a[..., 2] / 256.0 - 32768.0


def build(name, job, cache, out):
    z = job["z"]
    (lon0, lon1), (lat0, lat1) = job["lon"], job["lat"]
    x0f, y0f = world_px(lon0, lat1, z)  # top-left (west, north)
    x1f, y1f = world_px(lon1, lat0, z)  # bottom-right (east, south)
    px0, py0 = int(math.floor(x0f)), int(math.floor(y0f))
    px1, py1 = int(math.ceil(x1f)), int(math.ceil(y1f))
    tx0, tx1 = px0 // TILE, (px1 - 1) // TILE
    ty0, ty1 = py0 // TILE, (py1 - 1) // TILE
    W, H = (tx1 - tx0 + 1) * TILE, (ty1 - ty0 + 1) * TILE
    big = np.zeros((H, W), dtype=np.float64)
    for ty in range(ty0, ty1 + 1):
        for tx in range(tx0, tx1 + 1):
            big[(ty - ty0) * TILE:(ty - ty0 + 1) * TILE,
                (tx - tx0) * TILE:(tx - tx0 + 1) * TILE] = fetch(cache, z, tx, ty)
    ox, oy = tx0 * TILE, ty0 * TILE
    dem = big[py0 - oy:py1 - oy, px0 - ox:px1 - ox]
    h, w = dem.shape

    stored = np.clip(np.rint(dem + OFFSET), 0, 65535).astype(np.uint16)
    Image.fromarray(stored).save(os.path.join(out, f"{name}_height.png"), optimize=True)

    # ground size of a pixel: Web Mercator px = (2*pi*R/(256*2^z)) / cos(lat) in map units,
    # true ground distance = map units * cos(lat) -> constant-per-row cos(lat) cancels? No:
    # true ground metres per pixel = 2*pi*R*cos(lat)/(256*2^z)
    rows = np.arange(py0, py1) + 0.5
    lats = np.array([px_to_lonlat(0, r, z)[1] for r in rows])
    mpp = 2 * math.pi * R_EQ * np.cos(np.radians(lats)) / (TILE * 2 ** z)
    mpp_col = mpp[:, None]

    zf = job["zf"]
    gy, gx = np.gradient(dem)
    dzdx = gx / mpp_col      # east positive
    dzdy = -gy / mpp_col     # north positive (row index grows southward)
    dzdx *= zf
    dzdy *= zf
    az, alt = math.radians(315.0), math.radians(45.0)
    # light vector (east, north, up) dot surface normal
    lx, ly, lz = math.sin(az) * math.cos(alt), math.cos(az) * math.cos(alt), math.sin(alt)
    nx, ny, nz = -dzdx, -dzdy, np.ones_like(dzdx)
    nl = np.sqrt(nx * nx + ny * ny + nz * nz)
    hs = (nx * lx + ny * ly + nz * lz) / nl
    hs8 = np.clip(hs, 0, 1) * 255
    Image.fromarray(hs8.astype(np.uint8), "L").save(os.path.join(out, f"{name}_hillshade.png"), optimize=True)

    # actual lon/lat of the crop edges (pixel-edge based)
    wlon, nlat = px_to_lonlat(px0, py0, z)
    elon, slat = px_to_lonlat(px1, py1, z)
    mid = (lat0 + lat1) / 2
    meta = {
        "name": name,
        "requested_bbox": {"west": lon0, "east": lon1, "south": lat0, "north": lat1},
        "actual_bbox": {"west": wlon, "east": elon, "south": slat, "north": nlat},
        "width_px": w,
        "height_px": h,
        "zoom": z,
        "meters_per_pixel_at_center_lat": float(2 * math.pi * R_EQ * math.cos(math.radians(mid)) / (TILE * 2 ** z)),
        "meters_per_pixel_range_north_to_south": [float(mpp[0]), float(mpp[-1])],
        "min_elevation_m": float(dem.min()),
        "max_elevation_m": float(dem.max()),
        "elevation_offset": OFFSET,
        "height_encoding": "uint16 pixel value = elevation_m + elevation_offset (1 unit = 1 m, rounded). elevation_m = value - elevation_offset.",
        "projection": (
            "Web Mercator (EPSG:3857) tile pixels, cropped, not reprojected. "
            f"World pixel size at zoom {z} is 256*2^{z} = {TILE * 2 ** z}. "
            "For lon/lat -> image pixel: X = (lon+180)/360*N - origin_x; "
            "Y = (0.5 - ln((1+sin(lat))/(1-sin(lat)))/(4*pi))*N - origin_y; N = 256*2^zoom. "
            "Inverse: lon = (X+origin_x)/N*360-180; lat = atan(sinh(pi*(1-2*(Y+origin_y)/N))). "
            "Pixel (0,0) top-left corner is the NW corner of the crop; pixel edges, not centers."
        ),
        "origin_world_px": {"origin_x": px0, "origin_y": py0},
        "tiles": {"x": [tx0, tx1], "y": [ty0, ty1], "count": (tx1 - tx0 + 1) * (ty1 - ty0 + 1)},
        "hillshade": f"8-bit, azimuth 315, altitude 45, vertical exaggeration x{zf}, per-row true ground pixel size (cos(lat) corrected); preview only.",
        "source_url_pattern": URL,
        "source_elevation_formula": "(R*256 + G + B/256) - 32768 meters (Terrarium encoding)",
        "source_note": "AWS Open Data Terrain Tiles (Tilezen/Joerd). In this region the underlying data is mainly SRTM / GMTED2010 (land) and ETOPO1 (sea floor).",
        "license_and_attribution": ATTRIB,
        "downloaded": time.strftime("%Y-%m-%d"),
    }
    with open(os.path.join(out, f"{name}_meta.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)
    print(name, w, h, meta["min_elevation_m"], meta["max_elevation_m"], meta["tiles"]["count"])
    return dem


ATTRIB = (
    "Terrain data from Mapzen/Tilezen Terrain Tiles (AWS Open Data, https://registry.opendata.aws/terrain-tiles/). "
    "SRTM and GMTED2010 terrain data courtesy of the U.S. Geological Survey. "
    "Global ETOPO1 terrain data U.S. National Oceanic and Atmospheric Administration. "
    "Attribution requirements: https://github.com/tilezen/joerd/blob/master/docs/attribution.md"
)

if __name__ == "__main__":
    cache, out = sys.argv[1], sys.argv[2]
    os.makedirs(out, exist_ok=True)
    only = sys.argv[3:] or list(JOBS)
    for n in only:
        build(n, JOBS[n], cache, out)
