# 台詞 → 每句一個 mp3 和長度。make.py <幕> 只印讀音，加 go 才錄
import sys,re,json,subprocess,os
sys.path.insert(0,'C:/Obsidian/video_maker/scripts'); sys.dont_write_bytecode=True
import tts,soundfile as sf,numpy as np
from misaki import zh
if len(sys.argv)<2 or not re.fullmatch(r'[\w-]+',sys.argv[1]): sys.exit('make.py <幕> [go] [句子…]')
act=sys.argv[1]; args=sys.argv[2:]; here=os.path.dirname(os.path.abspath(__file__)); src=os.path.join(here,'..','..','..','src','acts',act); raw=os.path.join(here,'..','raw',act); out=os.path.join(raw,'voice')
g=zh.ZHG2P(version='1.1'); only=[a for a in args if a!='go']
L=[(m[0],m[1],m[2]) for m in re.findall(r"id: '(\w+)', who: '(\w)', (?:side: 1, )?text: '([^']+)'",open(os.path.join(src,'script.js'),encoding='utf-8').read())]
PRON=json.load(open(os.path.join(here,'pron.json'),encoding='utf-8'))
def ph(t):
    t=t.replace('「','').replace('」','')
    for a,b in PRON.items(): t=t.replace(a,b)
    p=g(tts.to_simplified(t)); return p[0] if isinstance(p,tuple) else p
if 'go' not in args:
    for i,w,t in L:
        if not only or i in only: print(i,t,'|',ph(t))
    sys.exit()
os.makedirs(out,exist_ok=True)
k=tts.load('zh'); N='zm_031'; F=os.environ.get('DAD','zm_014'); dur={}
def save(name,t,v,sp,up=1.0,gain=5.5):
    a,sr=k.create(ph(t),voice=v,speed=sp,is_phonemes=True); w=os.path.join(raw,name+'.wav');
    idx=np.where(np.abs(a)>.012)[0]; a=a[max(0,idx[0]-int(.04*sr)):idx[-1]+int(.12*sr)]; sf.write(w,a,sr)
    f=(f'asetrate={int(sr*up)},aresample=24000,atempo={1/up:.4f},' if up!=1 else '')+f'volume={gain}dB,alimiter=limit=.7'
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',w,'-af',f,'-ac','1','-ar','24000','-b:a','64k',os.path.join(out,name+'.mp3')],check=True); dur[name]=round(len(a)/sr,2)
old=os.path.join(src,'voice.json'); dur=json.load(open(old,encoding='utf-8')) if only and os.path.exists(old) else {}
for i,w,t in L:
    if only and i not in only: continue
    if w=='b': save(i,t,'zf_074',.96,1.04)   # 孩子：使用者選的 2 號
    else: save(i,t,F if w=='f' else N,.94 if w=='f' else 1.0 if w=='g' else .96)
json.dump(dur,open(old,'w',encoding='utf-8')); print(dur)
