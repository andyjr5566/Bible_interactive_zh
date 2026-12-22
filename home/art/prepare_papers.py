"""把生成的紙雕原圖整理成首頁用的圖層。

    python home/art/prepare_papers.py <原圖資料夾>

原圖有真正的透明背景。這裡做四件事：清掉透明區裡的雜點、替前景左右兩側修出不規則的紙邊
（原圖是裁平的）、照紙框中間的開口做一張「窗」的遮罩（畫面才不會從葉縫露到框外）、存成 WebP。
窗的位置（上、右、下、左，舞台寬為 1）寫進 registry/papers.json。

要替新的書卷加紙雕：照 home/README.md 的規格生 <名字>-frame.png 和 <名字>-front.png，跑這支程式，
再到 registry/papers.json 的 pages 登記哪一卷用它。程式不用改。
"""
import json
import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.stdout.reconfigure(encoding="utf-8")
SOURCE = Path(sys.argv[1])
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "home" / "assets" / "scenes"
REGISTRY = ROOT / "registry" / "papers.json"
GOLD = np.array([206, 160, 78], float)
FRAME_INSET = -0.035  # .bwz-paper-frame 比舞台大一點，見 theatre.css


def drop_specks(alpha):
    """只留下和主體連在一起的部分。"""
    small = Image.fromarray(((alpha > 24) * 255).astype("uint8")).filter(ImageFilter.MinFilter(5))
    core = np.array(small.filter(ImageFilter.MaxFilter(15))) > 0
    clean = np.where(core, alpha, 0).astype(float)
    return np.clip((clean - 16) * 255 / 239, 0, 255)


def ragged_sides(rgb, alpha, seed):
    """左右各切出一道起伏的紙邊，邊上留一線金色。"""
    height, width = alpha.shape
    rng = np.random.default_rng(seed)
    ys = np.arange(height)
    distance = np.full((height, width), 1e9)
    for side in (0, 1):
        phase = rng.uniform(0, 6.28, 4)
        wave = sum(a * np.sin(ys / height * f + p) for a, f, p in zip((0.012, 0.008, 0.004, 0.0025), (17, 39, 83, 190), phase))
        edge = (0.028 + wave) * width
        xs = np.arange(width) if side == 0 else np.arange(width)[::-1]
        distance = np.minimum(distance, xs[None, :] - edge[:, None])
    rim = np.clip(1 - np.abs(distance - 2.4) / 2.6, 0, 1)[..., None]
    rgb = rgb * (1 - rim * 0.85) + GOLD * rim * 0.85
    return rgb, alpha * np.clip(distance, 0, 1)


def cut_window(name, alpha):
    """從正中間往外填，碰到紙就停；再往紙的背後多伸一點，接縫才看不到。"""
    size = alpha.shape[0]
    solid = Image.fromarray(((alpha > 170) * 255).astype("uint8"))
    for gap in (3, 7, 11, 17, 25, 35):
        region = solid.filter(ImageFilter.MaxFilter(gap)).convert("L")
        ImageDraw.floodfill(region, (size // 2, size // 2), 128)
        hole = np.array(region) == 128
        if not (hole[0].any() or hole[-1].any() or hole[:, 0].any() or hole[:, -1].any()):
            break
    else:
        raise SystemExit(name + "：紙框沒有圍起來")
    mask = Image.fromarray((hole * 255).astype("uint8"))
    for _ in range((gap // 2 + 7) // 4 + 1):
        mask = mask.filter(ImageFilter.MaxFilter(9))
    x0, y0, x1, y1 = mask.getbbox()
    mask = mask.crop((x0, y0, x1, y1)).filter(ImageFilter.GaussianBlur(1.5))
    mask = mask.resize((720, round(720 * (y1 - y0) / (x1 - x0))), Image.LANCZOS)
    white = Image.new("L", mask.size, 255)
    target = OUT / (name.replace("-frame", "-window") + ".webp")
    Image.merge("RGBA", (white, white, white, mask)).save(target, quality=60, method=6, alpha_quality=80)
    grow = 1 - 2 * FRAME_INSET
    place = lambda value: round((value / size) * grow + FRAME_INSET, 4)
    box = [place(y0), round(1 - place(x1), 4), round(1 - place(y1), 4), place(x0)]
    papers = json.loads(REGISTRY.read_text(encoding="utf-8"))
    papers["windows"][name.replace("-frame", "")] = box
    text = json.dumps(papers, ensure_ascii=False, indent=2)
    text = re.sub(r"\[\s+([^\]]+?)\s+\]", lambda m: "[" + re.sub(r"\s+", " ", m[1]) + "]", text)
    REGISTRY.write_text(text + "\n", encoding="utf-8", newline="\n")
    print(target.name, f"{target.stat().st_size / 1024:.0f} KB", box)


for path in sorted(SOURCE.glob("*.png")):
    pixels = np.array(Image.open(path).convert("RGBA")).astype(float)
    rgb, alpha = pixels[..., :3], drop_specks(pixels[..., 3])
    if path.stem.endswith("-front"):
        rgb, alpha = ragged_sides(rgb, alpha, len(path.stem))
        top = int(np.where(alpha.max(axis=1) > 40)[0][0])
        rgb, alpha = rgb[top:], alpha[top:]
    else:
        cut_window(path.stem, alpha)
    image = Image.fromarray(np.dstack([rgb, alpha]).round().clip(0, 255).astype("uint8"))
    target = OUT / f"{path.stem}.webp"
    image.save(target, quality=76, method=6, alpha_quality=88)
    print(target.name, image.size, f"{target.stat().st_size / 1024:.0f} KB")
