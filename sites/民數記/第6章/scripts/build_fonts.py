# 大字用的字型，只留網站用得到的字。用法：python -X utf8 scripts/build_fonts.py
# 思源宋體 Noto Serif TC、Noto Serif Hebrew（都是 OFL 1.1），取自這台電腦的字型資料夾
import sys
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

SITE = Path(__file__).resolve().parents[1]; OUT = SITE / 'public/fonts'; FONTS = Path('C:/Windows/Fonts'); OUT.mkdir(parents=True, exist_ok=True)
text = ''.join(p.read_text(encoding='utf8') for p in [*(SITE / 'src').rglob('*.js'), SITE / 'index.html'])
def make(font, name, chars):
    options = subset.Options(); options.flavor = 'woff2'; options.layout_features = ['*']; options.hinting = False
    tool = subset.Subsetter(options); tool.populate(text=chars); tool.subset(font); path = OUT / name; subset.save_font(font, path, options)
    have = set(TTFont(path).getBestCmap()); missing = sorted({c for c in chars if ord(c) not in have and not c.isspace()})
    print(name, path.stat().st_size // 1000, 'KB', '缺字：' + ''.join(missing) if missing else '')
chinese = ''.join(sorted({c for c in text if '\u2e80' <= c <= '\uffef'} | set('0123456789:–—〈〉「」')))
for weight, name, chars in [(600, 'serif.woff2', chinese), (900, 'gold.woff2', '歸耶和華為聖萬軍之潔的國民')]:
    make(instancer.instantiateVariableFont(TTFont(FONTS / 'NotoSerifTC-VF.ttf'), {'wght': weight}), name, chars)
make(TTFont(FONTS / 'NotoSerifHebrew-Regular.ttf'), 'hebrew.woff2', ''.join(sorted({c for c in text if '\u0590' <= c <= '\u05ff'})))
