"""用法：python scripts/subset_sky_font.py <LXGWWenKaiTC-Regular.ttf> <LXGWWenKai-Regular.ttf>

用 TC 版（逗號、句號在字的正中間）。它的「為、真、既、鄉」是舊字形，讀者會以為是錯字，
這幾個字改用同一套字型的另一版。"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

from fontTools import subset
from fontTools.pens.filterPen import DecomposingFilterPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

SITE = Path(__file__).resolve().parents[1]
OUT = SITE / "src" / "assets" / "fonts" / "sky-kai.woff2"
MODERN = "為真既鄉"
ALWAYS = "0123456789０１２３４５６７８９一二三四五六七八九十百千萬零第章節卷代上下，。、；：！？「」『』（）【】—…·・ "


def titles(value: object) -> str:
    if isinstance(value, dict):
        return "".join(text if key == "title" and isinstance(text, str) else titles(text) for key, text in value.items())
    return "".join(map(titles, value)) if isinstance(value, list) else ""


def used_characters() -> str:
    chars = set(ALWAYS)
    for path in sorted((SITE / "src/sky/content").glob("*.ts")):
        chars.update(path.read_text(encoding="utf-8"))
    for path in sorted((SITE / "src/sky").rglob("*.ts")):
        text = path.read_text(encoding="utf-8")
        for match in re.finditer(r"(['\"`])(?:\\.|(?!\1).)*?\1", text, re.S):
            literal = match.group(0)
            if re.search(r"[\u3400-\u9fff]", literal):
                chars.update(literal)
    genealogy = json.loads((SITE / "src/data/genealogy.json").read_text(encoding="utf-8"))
    for person in genealogy.get("persons", []):
        chars.update(person.get("name", ""))
        chars.update(person.get("qualifier", "") or "")
        for alias in person.get("names", []) or []:
            chars.update(alias.get("as", ""))
        for relative in [*(person.get("kin") or []), *(person.get("siblings") or [])]:
            if isinstance(relative, dict):
                chars.update(relative.get("rel", "") or "")
    # 星座的名字取自大圖上的牌子
    chars.update(titles(genealogy.get("placements", {})))
    chars.update("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz")
    return "".join(sorted(char for char in chars if char.isprintable()))


def use_modern_forms(font: TTFont, other: TTFont) -> None:
    if font["head"].unitsPerEm != other["head"].unitsPerEm:
        raise ValueError("兩個字型的單位大小不同")
    glyphs, ours, theirs = other.getGlyphSet(), font.getBestCmap(), other.getBestCmap()
    for char in MODERN:
        pen = TTGlyphPen(None)
        glyphs[theirs[ord(char)]].draw(DecomposingFilterPen(pen, glyphs))
        name = ours[ord(char)]
        glyph = pen.glyph()
        glyph.recalcBounds(font["glyf"])
        font["glyf"][name] = glyph
        font["hmtx"][name] = (other["hmtx"][theirs[ord(char)]][0], glyph.xMin)


def main() -> int:
    if len(sys.argv) != 3:
        print(__doc__)
        return 2
    source = Path(sys.argv[1])
    text = used_characters()
    font = TTFont(str(source))
    use_modern_forms(font, TTFont(sys.argv[2]))
    cmap = set().union(*(table.cmap.keys() for table in font["cmap"].tables))
    missing = sorted({char for char in text if ord(char) not in cmap})
    options = subset.Options()
    options.flavor = "woff2"
    options.layout_features = ["*"]
    options.name_IDs = ["*"]
    options.name_languages = ["*"]
    options.notdef_outline = True
    subsetter = subset.Subsetter(options)
    subsetter.populate(text=text)
    subsetter.subset(font)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    subset.save_font(font, str(OUT), options)
    print(f"{len(text)} 個字；{OUT.stat().st_size:,} bytes")
    if missing:
        print("字型缺字：" + "、".join(missing))
        return 1
    print("字型沒有缺字")
    return 0


if __name__ == "__main__":
    sys.exit(main())
