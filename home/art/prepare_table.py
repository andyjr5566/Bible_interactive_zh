"""把羊皮紙做成書本後面的桌面背景：先模糊、先調好色調。

    python home/art/prepare_table.py

以前是用 CSS filter 即時算，但背景上方有持續飄動的微塵，瀏覽器每一格都得重算一次
全螢幕模糊，大螢幕會吃滿繪圖資源。先做進圖裡，畫面相同而不用再算。
產出 home/assets/table-light.webp、table-dark.webp。換了羊皮紙底圖要重跑。
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ASSETS = Path(__file__).resolve().parents[1] / "assets"
WIDTH = 1600
BLUR = 3 * WIDTH / 1440


def saturate(s):
    return np.array([
        [0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s],
        [0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s],
        [0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s],
    ])


def sepia(a):
    full = np.array([[0.393, 0.769, 0.189], [0.349, 0.686, 0.168], [0.272, 0.534, 0.131]])
    return np.eye(3) * (1 - a) + full * a


def bake(source, target, steps):
    image = Image.open(ASSETS / source).convert("RGB")
    image = image.resize((WIDTH, round(image.height * WIDTH / image.width)), Image.LANCZOS)
    pixels = np.asarray(image, float) / 255
    for step in steps:
        pixels = np.clip(pixels @ step.T if isinstance(step, np.ndarray) else pixels * step, 0, 1)
    image = Image.fromarray((pixels * 255).round().astype("uint8"))
    image.filter(ImageFilter.GaussianBlur(BLUR)).save(ASSETS / target, quality=82, method=6)
    print(target, (ASSETS / target).stat().st_size // 1024, "KB")


bake("parchment.webp", "table-light.webp", [saturate(0.8), 0.97])
bake("dark_parchment.webp", "table-dark.webp", [1.45, sepia(0.28), saturate(1.15)])
