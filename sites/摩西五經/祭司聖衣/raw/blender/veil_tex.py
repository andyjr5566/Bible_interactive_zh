"""幔子：藍、紫、朱紅線和撚的細麻，織出基路伯（出26:31）。沒有提到金線。基路伯長什麼樣沒有人知道，只織出翅膀的輪廓。"""
import numpy as np,math
from PIL import Image,ImageDraw
W,H=300,420; S=4; C=dict(b='#1c2660',p='#4c1f50',s='#7c181a',l='#c4b792'); im=Image.new('L',(W*S,H*S),0); d=ImageDraw.Draw(im)   # 0藍 1紫 2朱 3麻
def poly(P,v): d.polygon([(x*S,y*S) for x,y in P],fill=v)
def feather(x0,y0,a,L,w,v):
    P=[]
    for t in np.linspace(0,1,16): P.append((t,w*math.sin(math.pi*min(1,t*1.02))**.6*(1-.25*t)))
    Q=[(x0+L*t*math.cos(a)-q*math.sin(a),y0+L*t*math.sin(a)+q*math.cos(a)) for t,q in P]+[(x0+L*t*math.cos(a)+q*math.sin(a),y0+L*t*math.sin(a)-q*math.cos(a)) for t,q in P[::-1]]; poly(Q,v)
def figure(cx,cy):
    """兩對翅膀，不畫身體和臉。"""
    def wing(s,P,tiers,a0,a1):
        def bz(t): (x0,y0),(x1,y1),(x2,y2),(x3,y3)=P; u=1-t; return u**3*x0+3*u*u*t*x1+3*u*t*t*x2+t**3*x3,u**3*y0+3*u*u*t*y1+3*u*t*t*y2+t**3*y3
        for n,L0,L1,w,cols in tiers:
            for i in range(n):
                t=i/(n-1); x,y=bz(t); a=math.radians(a0+(a1-a0)*t**.85); feather(cx+s*x,cy+y,a if s>0 else math.pi-a,L0+(L1-L0)*t,w,cols[i%len(cols)])
        Q=[bz(t) for t in np.linspace(0,1,30)]
        for x,y in Q: d.ellipse([(cx+s*x-3.6)*S,(cy+y-3.6)*S,(cx+s*x+3.6)*S,(cy+y+3.6)*S],fill=3)
        for x,y in Q[::3]: d.ellipse([(cx+s*x-1.5)*S,(cy+y-1.5)*S,(cx+s*x+1.5)*S,(cy+y+1.5)*S],fill=2)
    for s in (-1,1):
        wing(s,((4,20),(30,34),(44,10),(28,-34)),((13,84,52,5.2,(3,1)),(11,50,32,4.6,(2,1)),(9,26,17,4,(3,2))),84,-52)
    for s in (-1,1):
        wing(s,((3,14),(16,-6),(22,-30),(10,-62)),((9,40,38,4.4,(1,3)),(7,24,22,3.8,(3,2))),58,-66)
    for k,r in enumerate((15,11,7,3.5)): d.ellipse([(cx-r)*S,(cy+16-r)*S,(cx+r)*S,(cy+16+r)*S],fill=(3,2,1,3)[k])
figure(75,158); figure(225,158); 
g=np.asarray(im.resize((W,H),Image.NEAREST)).copy(); m=g==0; yy,xx=np.mgrid[0:H,0:W]
for y0,h,v in ((0,5,2),(5,3,3),(8,14,1),(22,3,3),(25,5,2),(300,5,2),(305,3,3),(308,24,1),(332,3,3),(335,5,2)): g[y0:y0+h]=v
for y0,c in ((15,3),(320,3)):
    for x in range(0,W,20): 
        q=np.abs(xx-x-10)+np.abs(yy-y0)*1.2; g[(q<7)&(q>3.6)]=c; g[q<1.6]=2
z=yy>=345; t=np.abs((xx%30)-15)/15*26+352; g[z]=0; g[z&(np.abs(yy-t)<3)]=3; g[z&(np.abs(yy-t-12)<3)]=2; g[z&(np.abs(yy-t-22)<2.5)]=1
hexc=lambda h:np.array([int(h[i:i+2],16) for i in (1,3,5)])/255; col=np.stack([hexc(C[k]) for k in 'bpsl'])[g]; rng=np.random.default_rng(5); col=col*(1+rng.normal(0,.07,(H,W,1)))*(1+rng.normal(0,.06,(H,1,1)))
PX=6; Y,X=np.mgrid[0:H*PX,0:W*PX]; ty=(Y%PX+.5)/PX; tx=((X%PX+.5)/PX+(Y//PX%2)*.5)%1; h=np.sin(np.pi*ty)**.7*(.5+.5*np.sin(np.pi*tx)); o=np.clip(col[Y//PX,X//PX]*(.42+.62*h)[...,None],0,1)
Image.fromarray((o*255).astype('uint8')).save('../tex/veil.png'); Image.fromarray((h*255).astype('uint8')).save('../tex/veil_h.png'); Image.fromarray((np.clip(col,0,1)*255).astype('uint8')).resize((600,840)).save('../out/veil_look.png')
