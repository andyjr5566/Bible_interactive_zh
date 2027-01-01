# 把結尾的連拍圖拼成每一幕一張，給盲玩的試玩員看。
# python -X utf8 scripts/blind-pics.py <ending.mjs 拍的資料夾/案子 id/尺寸> <案子檔.json> <輸出資料夾>
import json, sys, pathlib
from PIL import Image
shots, case, out = map(pathlib.Path, sys.argv[1:])
name = next(iter(json.loads(case.read_text(encoding='utf8'))['success']['variants']))  # 和題目問的是同一種結尾
frames = [f for f in json.loads((shots / f'{name}.json').read_text(encoding='utf8')) if f['shot'] != 'report']
out.mkdir(parents=True, exist_ok=True)
for index in sorted({f['index'] for f in frames}):
    scene = [f for f in frames if f['index'] == index]
    picks = [scene[round(i * (len(scene) - 1) / 3)] for i in range(4)]
    images = [Image.open(f['file']) for f in picks]
    w, h = images[0].size
    sheet = Image.new('RGB', (w, h * 4))
    for i, image in enumerate(images): sheet.paste(image, (0, i * h))
    sheet.save(out / f'S{index + 1}.jpg', quality=85)
print(out, len(list(out.glob('S*.jpg'))), '幕')
