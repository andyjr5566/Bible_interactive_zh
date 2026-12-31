from pathlib import Path
import argparse
import json
import sys

try:
    from fontTools import subset
    from fontTools.ttLib import TTFont
except ImportError:
    # 發布環境沒有裝字型工具；字型是提交好的成品，那裡不必重驗。
    if '--check' in sys.argv:
        print('fonttools not installed, font check skipped')
        raise SystemExit(0)
    raise SystemExit('Run: pip install fonttools brotli')

root = Path(__file__).resolve().parents[1]
# 完整的芫荽字型和〈約書亞記第 24 章〉共用同一份。
source = root.parents[1] / '約書亞記/第24章/src/assets/fonts/Iansui-Regular.ttf'
if not source.exists():
    source = root.parents[5] / 'sites/約書亞記/第24章/src/assets/fonts/Iansui-Regular.ttf'
target = root / 'public/fonts/iansui.woff2'


def characters():
    files = [root / 'index.html', root / 'src/main.ts', *sorted((root / 'src/engine').glob('*.ts')), *sorted((root / 'src/ui').glob('*.ts'))]
    files = [path for path in files if not path.name.endswith('.test.ts')]  # 測試檔的字不會出現在畫面上
    data = json.loads((root / 'src/data/cases.json').read_text(encoding='utf8'))
    content = json.dumps(data, ensure_ascii=False)
    content += (root / 'src/data/journey.json').read_text(encoding='utf8')
    content += ''.join(path.read_text(encoding='utf8') for path in files)
    content += '，。！？；：、…—「」『』《》〈〉（）【】〔〕．・／％＋－～“”‘’'
    content += '互動網站總覽聖經研讀知識庫回總覽或知識庫營地快報曠野斷案人宣判就這樣寫下來全景聲音開關案卷字卡東西查明律法卷判決'
    return set(range(32, 127)) | {ord(c) for c in content if not c.isspace() and ord(c) > 127}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    required = characters()
    font = TTFont(target if args.check else source)
    missing = required - font.getBestCmap().keys()
    if missing:
        raise SystemExit('Missing: ' + ''.join(map(chr, sorted(missing))))
    if not args.check:
        options = subset.Options()
        options.name_IDs = ['*']
        sub = subset.Subsetter(options)
        sub.populate(unicodes=required)
        sub.subset(font)
        font.flavor = 'woff2'
        target.parent.mkdir(parents=True, exist_ok=True)
        font.save(target)
    print(len(required), 'characters, 0 missing')


if __name__ == '__main__':
    main()
