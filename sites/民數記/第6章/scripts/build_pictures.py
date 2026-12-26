# 把原畫做成網站用的圖。用法：python -X utf8 scripts/build_pictures.py [名字…]
# 原畫太大，不在版本庫裡；位置用環境變數 ART 指定，預設在主資料夾的 .scratch/拿細耳人/art。
# 景深圖用 Depth Anything V2 Small（Apache-2.0）算：DEPTH_MODEL 指到 onnx 檔，DEPTH_PYTHON 指到裝有 onnxruntime 的 python；沒有就沿用已經做好的。
import json, os, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

SITE = Path(__file__).resolve().parents[1]; OUT = SITE / 'public/pictures'
ART = Path(os.environ.get('ART') or 'C:/Obsidian/Bible_interactive_zh/.scratch/拿細耳人/art')
W, H = 1672, 941
OUT.mkdir(parents=True, exist_ok=True)

def find(name):
    for path in (f'v5/{name}/{name}.png', f'v3/{name}/{name}.png', f'v3/{name}.png', f'{name}/{name}.png'):
        if (ART / path).exists(): return Image.open(ART / path).convert('RGB')
    raise SystemExit('找不到原畫：' + name)

def patch(base, piece, box, soft=14):
    """把修正過或畫得更細的一塊貼回去，邊緣羽化"""
    size = (box[2] - box[0], box[3] - box[1]); piece = piece.resize(size, Image.LANCZOS)
    mask = Image.new('L', size, 0); mask.paste(255, (soft, soft, size[0] - soft, size[1] - soft)); base.paste(piece, box[:2], mask.filter(ImageFilter.GaussianBlur(soft * .45)))
    return base

def mend(base, name, area, boxes, soft=14):
    """area 是送去重畫的範圍；重畫後只把 boxes 裡改過的地方貼回去，其他保持原樣"""
    new = find(name).resize((area[2] - area[0], area[3] - area[1]), Image.LANCZOS)
    for box in boxes: patch(base, new.crop((box[0] - area[0], box[1] - area[1], box[2] - area[0], box[3] - area[1])), box, soft)
    return base

def tidy(name, box, shift):
    """畫圖模型自己在角落寫了像簽名的筆跡：拿旁邊的草或地面蓋掉"""
    im = find(name); return patch(im, im.crop((box[0] + shift[0], box[1] + shift[1], box[2] + shift[0], box[3] + shift[1])), box, 6)

def finer(name, details, scale=2):
    """放大兩倍，再貼上近看用的細節"""
    big = find(name).resize((W * scale, H * scale), Image.LANCZOS)
    for piece, box in details:
        big = patch(big, find(piece), tuple(v * scale for v in box), 30)
    return big

def carve(im, mask, k=1):
    """把遮罩裡的字刻進金屬面。光從左上來：凹下去的左上緣暗，右下緣亮；k 是刻痕的粗細"""
    a = np.asarray(im).astype(np.float32) / 255; s, e = round(3 * k), round(4 * k)
    m = np.asarray(mask.filter(ImageFilter.GaussianBlur(1.1 * k))).astype(np.float32) / 255
    deep = np.asarray(mask.filter(ImageFilter.GaussianBlur(3.2 * k))).astype(np.float32) / 255
    slope = np.roll(deep, (s, s), (0, 1)) - np.roll(deep, (-s, -s), (0, 1))
    shade = 1 - .56 * m + np.clip(slope, -1, 1) * -.55 * m
    edge = np.clip(np.roll(deep, (e, e), (0, 1)) - m, 0, 1) * .34
    a = a * shade[..., None] + edge[..., None] * np.array([1, .86, .5])
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))

LETTERS = 'קדש ליהוה'[::-1]  # 出埃及記 28:36、撒迦利亞書 14:20「歸耶和華為聖」。這裡的繪字不處理由右到左，先倒過來
def words(size, at, pixels):
    mask = Image.new('L', size, 0); ImageDraw.Draw(mask).text(at, LETTERS, 255, ImageFont.truetype('C:/Windows/Fonts/NotoSerifHebrew-Bold.ttf', pixels), anchor='mm'); return mask

def plate():
    im = find('plate'); return carve(im, words(im.size, (832, 408), 128))
def plate_tall(): # 直拿手機用的
    im = find('plate-tall'); return carve(im, words(im.size, (467, 446), 74), .7)

def bell():
    """鈴鐺是圓的：字先寫在攤平的面上，再照圓弧包上去"""
    im = find('bell-near'); cx, cy, r, bow = 625, 486, 186, 34; flat = np.asarray(words((800, 200), (400, 100), 76)).astype(np.float32)
    y, x = np.mgrid[0:im.height, 0:im.width]; sin = np.clip((x - cx) / r, -.999, .999); angle = np.arcsin(sin)
    u = np.clip(400 + angle * r, 0, 799).astype(int); v = y - cy - bow * (1 - np.cos(angle)) + 100
    mask = np.where((np.abs(x - cx) < r) & (v >= 0) & (v < 199), flat[np.clip(v, 0, 199).astype(int), u], 0)
    return carve(im, Image.fromarray(mask.astype(np.uint8)), .6)

village = lambda: patch(find('village2'), find('door'), (477, 508, 1077, 846), 24)
CUP, FRUIT, FACE = (340, 572, 996, 941), (800, 538, 1516, 941), (100, 130, 660, 445)
# 手腳畫錯的地方：area 是送去重畫的範圍，後面是貼回去的小塊。meal 用兩倍大的座標
MENDS = {
    'meal': [('meal-foot', (1200, 900, 2160, 1440), [(1500, 1150, 1900, 1400)]), ('meal-right', (1672, 942, 3344, 1882), [(2727, 1330, 3145, 1862)])],
    'meal-after': [('after-foot', (600, 450, 1080, 720), [(750, 575, 950, 700)]), ('after-right', (836, 471, 1672, 941), [(1360, 690, 1570, 935)])],
    'youth-wine': [('wine-shoulder', (240, 200, 880, 560), [(392, 205, 616, 440)])],
    'samson-sleep': [('sleep-arm', (100, 380, 900, 830), [(380, 580, 660, 755)])],
    'samson-mill': [('mill-foot', (40, 480, 520, 750), [(44, 492, 214, 726)])],
    'amaziah': [('gate-sheep', (200, 300, 680, 570), [(340, 390, 426, 466)])],
    'arrest': [('arrest-hand', (120, 330, 760, 690), [(276, 354, 496, 562)])],
    'exodus': [('exodus-hands', (200, 670, 680, 940), [(368, 676, 500, 922)])],
    'four-court': [('court-arm', (0, 380, 640, 740), [(48, 460, 268, 690)])],
    'zechariah': [('zech-hand', (180, 250, 660, 520), [(352, 315, 478, 415)])],
}
def mended(name, base=None):
    base = base or find(name)
    for piece, area, boxes in MENDS[name]: mend(base, piece, area, boxes, 24 if name == 'meal' else 12)
    return base

special = {
    **{name: (lambda name=name: mended(name)) for name in MENDS},
    'meal': lambda: mended('meal', finer('meal', [('cup-cover3', CUP), ('d-fruit', FRUIT)] + ([('d-he', FACE)] if (ART / 'v5/d-he/d-he.png').exists() else []))),
    'plate': plate, 'plate-tall': plate_tall, 'bell-near': bell, 'vow-day': lambda: find('vow-day2'), 'offer': lambda: find('offer2'), 'fu4': lambda: Image.composite(find('fu4b'), find('fu4'), tomb()),
    'village': village, 'samson-pillars': lambda: find('samson-pillars2'),
    'fu1': lambda: tidy('fu1', (1586, 906, 1660, 938), (-210, 0)), 'john-wild': lambda: tidy('john-wild', (1496, 878, 1620, 912), (0, 28)),
}
def tomb():
    mask = Image.new('L', (W, H), 0); mask.paste(255, (1054, 192, 1286, 374)); return mask.filter(ImageFilter.GaussianBlur(6))
def find_detail(name): return Image.open(ART / name / (name[2:] + '.png')).convert('RGB')
_find = find
def find(name): return find_detail(name) if name == 'd-fruit' else _find(name)

plain = '''vow-grow outside-camp p-he p-high p-weaver p-farmer p-after village-dark fu2 fu3 prophet youth-wide wilderness land israel bells pots pots-tall sinai
samson-mother philistines hannah samuel-bring samuel-night samuel-mizpah john-river john-prison high-place damascus corinth paul-harbour four-pay
four-walk samson-gate sandals exile four samson-secret'''.split()
walls = {'w-samson': 'v5/samson-long', 'w-samuel': 'v5/samuel-long', 'w-youths': 'youths', 'w-john': 'john', 'w-paul': 'v5/paul-long', 'w-four': 'four-bread'}

def make(name):
    try: im = Image.open(ART / walls[name] / (Path(walls[name]).name + '.png')).convert('RGB') if name in walls else special[name]() if name in special else find(name)
    except (SystemExit, FileNotFoundError) as error: return f'{name:14s} 略過：{error}'
    if name in walls: im = im.resize((720, round(im.height * 720 / im.width)), Image.LANCZOS)
    path = OUT / (name + '.webp'); im.save(path, 'WEBP', quality=80 if name == 'meal' else 84, method=6)
    return f'{name:14s} {im.width}×{im.height}  {path.stat().st_size // 1000:4d} KB'

def depths(names):
    model, python = os.environ.get('DEPTH_MODEL'), os.environ.get('DEPTH_PYTHON')
    if not model or not python: return print('沒有指定景深模型，沿用現有的景深圖')
    with tempfile.TemporaryDirectory() as folder:
        folder = Path(folder)
        for name in names:
            im = Image.open(OUT / (name + '.webp')).convert('RGB'); im = im.resize((924, 518) if im.width > im.height else (518, 924), Image.LANCZOS)
            x = (np.asarray(im).astype(np.float32) / 255 - [.485, .456, .406]) / [.229, .224, .225]; np.save(folder / (name + '.npy'), x.transpose(2, 0, 1)[None].astype(np.float32))
        code = 'import sys,glob,numpy as np,onnxruntime as o\ns=o.InferenceSession(sys.argv[1],providers=["CPUExecutionProvider"])\nfor p in glob.glob(sys.argv[2]+"/*.npy"): np.save(p,s.run(None,{s.get_inputs()[0].name:np.load(p)})[0][0])'
        subprocess.run([python, '-B', '-c', code, model, str(folder)], check=True)
        for name in names:
            d = np.load(folder / (name + '.npy')); low, high = np.percentile(d, [2, 98]); d = (np.clip((d - low) / (high - low), 0, 1) * 255).astype(np.uint8)
            # 近的東西往外撐一點，移動時輪廓才不會被扯開
            im = Image.fromarray(d).resize((418, 235) if d.shape[1] > d.shape[0] else (235, 418), Image.LANCZOS).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(2.6)); im.save(OUT / (name + '.far.webp'), 'WEBP', quality=72, method=6)
    print('景深圖', len(names), '張')

if __name__ == '__main__':
    names = sys.argv[1:] or plain + list(special) + list(walls)
    with ThreadPoolExecutor(6) as pool:
        for line in pool.map(make, names): print(line)
    depths([n for n in names if n not in walls and n != 'four' and (OUT / (n + '.webp')).exists()])
    files = sorted(p.stem for p in OUT.glob('*.webp') if not p.stem.endswith('.far'))
    total = sum(p.stat().st_size for p in OUT.glob('*.webp')) / 1e6; print(len(files), '張', round(total, 1), 'MB')
