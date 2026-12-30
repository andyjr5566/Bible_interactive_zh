"""把一個資料夾裡的截圖拼成一張總覽，方便一次看完。

python scripts/sheet.py <資料夾> [每張多寬]    輸出 <資料夾>/總覽.jpg
檔名最後一個「-」前面相同的排在同一排，例如「驢主人-0、驢主人-1……」是一排。
"""
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

folder, width = Path(sys.argv[1]), int(sys.argv[2]) if len(sys.argv) > 2 else 260
files = sorted(folder.glob('*.png'))
if not files:
    raise SystemExit('沒有截圖：' + str(folder))


def small(file):
    with Image.open(file) as image:
        return image.convert('RGB').resize((width, round(width * image.height / image.width)))


with ThreadPoolExecutor(4) as pool:
    images = list(pool.map(small, files))
rows = {}
for file, image in zip(files, images):
    rows.setdefault(file.stem.rpartition('-')[0], []).append(image)
height = max(image.height for image in images)
sheet = Image.new('RGB', (max(map(len, rows.values())) * width, len(rows) * height), '#222222')
for y, row in enumerate(rows.values()):
    for x, image in enumerate(row):
        sheet.paste(image, (x * width, y * height))
sheet.save(folder / '總覽.jpg', quality=85)
print(len(files), 'images ->', len(rows), 'rows')
