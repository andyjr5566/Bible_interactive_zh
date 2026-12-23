"""把算好的圖組成影片。-- 段名…"""
import sys,os,subprocess as sp
from PIL import Image,ImageChops
H=os.path.dirname(os.path.abspath(__file__)); O=os.path.join(H,'..','out'); W=os.path.join(H,'..','web','public','media'); os.makedirs(W,exist_ok=True)
def seq(k):
    r=lambda a,b:list(range(a,b+1)) if a<=b else list(range(a,b-1,-1))
    if k=='47':   # 停住聽的那三秒：同一小段來回放；然後切到幔子前
        still=r(54,32)+r(33,55)+r(54,43)+r(44,55)+[55]; return r(0,55)+still+r(127,204),r(205,268)
    return {'36c':(r(0,87),),'36':(r(0,143),),'48':(r(24,192),),'43':(r(0,200),)}[k]
D={k:('v2_' if k in ('36c','36','47') else 'final_')+k for k in ('36c','36','47','48','43')}
def im(k,i): return Image.open(os.path.join(O,D[k],f'{i:04d}.png')).convert('RGB')
for k in sys.argv[1:]:
    S=seq(k); fn=os.path.join(W,k+'.mp4'); p=sp.Popen(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1280x720','-r','24','-i','-','-vf','noise=alls=3:allf=t','-c:v','libx264','-preset','slow','-crf','22','-pix_fmt','yuv420p','-movflags','+faststart','-an',fn],stdin=sp.PIPE); n=0; X=14
    for q,s in enumerate(S):
        for j,i in enumerate(s):
            a=im(k,i)
            if q+1<len(S) and j>=len(s)-X: continue       # 接縫留給下一段溶接
            if q>0 and j<X: a=Image.blend(im(k,S[q-1][len(S[q-1])-X+j]),a,(j+1)/(X+1))
            if k=='47' and q==len(S)-1 and j>=len(s)-20: a=ImageChops.multiply(a,Image.new('RGB',a.size,(int(255*(1-.55*(j-len(s)+20)/19)),)*3))
            if n==0: a.save(os.path.join(W,k+'.jpg'),quality=82)
            p.stdin.write(a.tobytes()); n+=1
    p.stdin.close(); p.wait(); print(k,n,'格',round(n/24,2),'秒',round(os.path.getsize(fn)/1024),'KB')
