"""把一案的文字列成有編號的清單，拿去請人（或別的 AI）改寫；改好再放回案子檔。
用法：python scripts/lines.py 列出 ex22-26 > 清單.txt
      python scripts/lines.py 放回 ex22-26 回覆.txt
回覆裡每行寫「編號|新的句子」，沒寫到的維持原樣。字卡、證詞、首領引用的話會跟著台詞一起改，跟不上的會列出來。"""
import re, sys, yaml
sys.stdout.reconfigure(encoding='utf8')
mode, stem = sys.argv[1:3]
path = f'cases/{stem}.yaml'
raw = open(path, encoding='utf8', newline='').read()
src = raw.replace('\r\n', '\n')
root = yaml.compose(src)
data = yaml.safe_load(src)
kids = lambda n: {k.value: v for k, v in n.value}
top = kids(root)
strip = lambda t: re.sub(r'\{([^|}]+)\|[^}]+\}', r'\1', t)
brace = lambda t: re.sub(r'\{([^|}]+)\|[^}]+\}', r'{\1}', t)
name = lambda t: data['targets'].get(t, data['items'].get(t, t))
sections, blocks = [], []          # [(標題, [(節點, 說話的人, 字數上限)])]；blocks 只有台詞

def talk(head, node, most=30, where=''):
    rows = [(l.value[1], l.value[0].value, most) for l in node.value]
    if rows: sections.append((head, rows)); blocks.append((where, rows))
def plain(head, nodes, most=30):
    nodes = [n for n in nodes if n.value]
    if nodes: sections.append((head, [(n, None, most) for n in nodes]))
def states(node):
    seq = node.value if isinstance(node, yaml.SequenceNode) else [node]
    return [(kids(s), f'（第 {i+1} 種情況）' if len(seq) > 1 else '') for i, s in enumerate(seq)]
swaps = {}
if 'swaps' in top:
    for s in top['swaps'].value:
        f = kids(s)
        if 'truth' in f: swaps.setdefault(f['truth'].value, f['label'].value)
main = next(iter(swaps), None)
def when(f):
    w = f.get('when')
    if not w: return ''
    ids = [w.value] if isinstance(w, yaml.ScalarNode) else [x.value for x in w.value]
    return '' if main in ids else '（假設情況：' + '／'.join(swaps.get(i, i) for i in ids) + '）'
def words(f, asked):
    if 'match' not in f: return '其他情形'
    m = {k.value: v for k, v in f['match'].value}
    pick = []
    for k, v in m.items():
        for x in ([v] if isinstance(v, yaml.ScalarNode) else v.value): pick.append(asked(k, x.value))
    return '、'.join(pick)
opts = {k: v for k, v in (s for s in data.get('slots', []))}
def verdict(k, v):
    o = opts.get(k, {}).get(v, v); return o if isinstance(o, str) else str(v)
def fact(k, v):
    c = data['cards'].get(v) or data['readings'].get(v) or {}
    return f'第{"一二三"[int(k)]}題放「{strip(c.get("text", v)).strip("「」")}」'
def scenes(head, node):
    f = kids(node)
    if 'news' in f: plain(head + '・營地快報', [f['news']])
    for s in f['scenes'].value:
        g = kids(s)
        if 'lines' in g: talk(head, g['lines'], where='')

if 'account' in top:
    a = kids(top['account'])
    sections.append(('案件始末（真正發生的事）', [(e.value[1], e.value[0].value, 40) for e in a['events'].value]))
    plain('案件始末・重點', [a['point']], 24)
plain('開場故事', top['story'].value, 24)
talk('開場', top['intro'], where='intro')
for verb, zh in (('look', '看'), ('ask', '問'), ('touch', '摸')):
    for t, o in kids(kids(top['scene'])[verb]).items():
        for f, n in states(o): talk(f'玩家{zh}{name(t)}{n}', f['lines'], where=f'{verb}/{t}')
for i, m in kids(kids(top['scene'])['show']).items():
    for t, o in kids(m).items():
        for f, n in states(o): talk(f'玩家把{name(i)}拿給{name(t)}看{n}', f['lines'], where=f'show/{t}/{i}')
for k, o in kids(top['follow']).items():
    w = re.search(r'\{([^|}]+)\|' + re.escape(k) + r'\}', src)
    for f, n in states(o): talk(f'玩家追問「{w.group(1) if w else k}」{n}', f['lines'], where=f'follow/{k}')
plain('查明的題目', top['questions'].value if 'questions' in top else [])
for c in top['checks'].value if 'checks' in top else []:
    f = kids(c)
    if 'again' in f: talk(f'玩家查明答錯：{words(f, fact)}{when(f)}', f['again'])
for c in top['rules'].value if 'rules' in top else []:
    f = kids(c)
    if 'again' in f: talk(f'玩家判錯：{words(f, verdict)}{when(f)}', f['again'])
for c in top['jokes'].value if 'jokes' in top else []:
    f = kids(c); talk(f'玩家亂判：{words(f, verdict)}', f['show'], 22)
for k, o in (kids(top['next']).items() if 'next' in top else []):
    for e in (o.value if isinstance(o, yaml.SequenceNode) else [o]): scenes('判錯以後，隔天', e)
if 'success' in top: scenes('判對以後', top['success'])
for s in top['swaps'].value if 'swaps' in top else []:
    f = kids(s)
    plain('假設情況和判決', [f['label'], f['decision']])
    if 'ending' in f: scenes(f'假設情況判對以後：{f["label"].value}', f['ending'])
plain('提示', [top[k] for k in ('happened', 'lawAsk', 'lawNote') if k in top], 60)
if 'doubts' in top: plain('待查的疑問', [n for d in top['doubts'].value for n in d.value[:2]])
if 'leader' in top: plain('亞倫談誰適合當首領', [kids(l)['reply'] for l in top['leader'].value])

rows = [r for _, s in sections for r in s]
if mode == '列出':
    n = 0
    print('案名：' + data['title'])
    for head, s in sections:
        print(f'\n【{head}】')
        for node, who, _ in s:
            n += 1
            print(f'{n}|{"" if who is None else (who or "旁白") + "："}{brace(node.value)}')
    sys.exit()

new, trouble = {}, []
for line in open(sys.argv[3], encoding='utf8'):
    m = re.match(r'\s*(\d+)\s*[|｜]\s*(.+?)\s*$', line)
    if not m or not 1 <= int(m[1]) <= len(rows): continue
    node, who, most = rows[int(m[1]) - 1]; text = m[2]
    if who is not None: text = re.sub('^' + re.escape(who or '旁白') + '[：:]', '', text)
    if who is None and (lead := re.match(r'亞倫：(?=「)', node.value)) and not text.startswith(lead[0]): text = lead[0] + text
    marks = re.findall(r'\{([^|}]+)\|([^}]+)\}', node.value)
    got = re.findall(r'\{([^|}]+)\}', text)
    if len(got) != len(marks): trouble.append(f'{m[1]} 追問的字不見了：{text}'); continue
    keys = iter(k for _, k in marks)
    text = re.sub(r'\{([^|}]+)\}', lambda g: '{' + g[1] + '|' + next(keys) + '}', text)
    if len(strip(text)) > most: trouble.append(f'{m[1]} 太長（{len(strip(text))}／{most}）：{text}')
    if text != node.value: new[id(node)] = (node, text)
now = lambda node: new.get(id(node), (node, node.value))[1]

def follow_quote(node, where, who):
    """引用台詞的地方，台詞改了就跟著改。"""
    q = node.value.strip('「」')
    for w, b in blocks:
        if where and w != where: continue
        for i in range(len(b)):
            for j in range(i + 1, len(b) + 1):
                part = b[i:j]
                if len({x[1] for x in part}) > 1 or (who and part[0][1] != who): continue
                old = ''.join(strip(x[0].value) for x in part)
                if old == q:
                    if any(id(x[0]) in new for x in part):
                        text = ''.join(strip(now(x[0])) for x in part)
                        new[id(node)] = (node, node.value.replace(q, text))
                    return
    for w, b in blocks:
        for i in range(len(b)):
            for j in range(i + 1, len(b) + 1):
                if q in ''.join(strip(x[0].value) for x in b[i:j]):
                    text = ''.join(strip(now(x[0])) for x in b[i:j])
                    if q not in text: trouble.append(f'引用的話要自己改：{q} → {text}')
                    return
for c in top['cards'].value:
    f = kids(c[1])
    if f['text'].value.startswith('「'): follow_quote(f['text'], '', f['from'].value if 'from' in f else '')
for b in top['best'].value if 'best' in top else []: follow_quote(b.value[2], b.value[0].value, b.value[1].value)
for l in top['leader'].value if 'leader' in top else []: follow_quote(kids(l)['quote'], '', '')

def write(t):
    bad = re.search(r'''^[\s'"&*!|>%@`?\-]|[,\[\]{}#]|:(\s|$)|\s$|^[\d.]+$''', t)
    return "'" + t.replace("'", "''") + "'" if bad else t
out = src
for node, text in sorted(new.values(), key=lambda x: -x[0].start_mark.index):
    out = out[:node.start_mark.index] + write(text) + out[node.end_mark.index:]
yaml.safe_load(out)
open(path, 'w', encoding='utf8', newline='').write(out.replace('\n', '\r\n') if '\r\n' in raw else out)
print(f'{stem}：改了 {len(new)} 處')
for t in trouble: print('  要看：' + t)
