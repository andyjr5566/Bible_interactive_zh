"""腰帶花樣：麻布底，藍、紫、朱紅線繡的花（花樣是自己選的，照約瑟夫說有花）。"""
from PIL import Image,ImageDraw,ImageFilter
import numpy as np,math
P=8; W,H=int(22.2*48),int(7.4*48); S=2
im=Image.new('RGB',(W*S,H*S),'#d6cbb0'); d=ImageDraw.Draw(im); B,U,R='#22306b','#5a2358','#9c2420'
def line(y,h,c): d.rectangle([0,(y)*S*48,W*S,(y+h)*S*48],fill=c)
for y0,sg in ((.25,1),(7.15,-1)):
    for k,c in enumerate((B,R,U)): y=y0+sg*k*.30; line(min(y,y+sg*.17),.17,c)
cm=48*S
def flower(cx,cy,c,c2,r=1.62):
    for k in range(8):
        a=k*math.pi/4; pts=[]
        for t in np.linspace(0,1,24):
            w=.44*math.sin(math.pi*t**.75)*r*.62; q=.24*r+t*r*.78; pts.append((q,w))
        poly=[(cx+q*math.cos(a)-w*math.sin(a),cy+q*math.sin(a)+w*math.cos(a)) for q,w in pts]+[(cx+q*math.cos(a)+w*math.sin(a),cy+q*math.sin(a)-w*math.cos(a)) for q,w in pts[::-1]]
        d.polygon([(x*cm,y*cm) for x,y in poly],fill=c if k%2==0 else c2)
    d.ellipse([(cx-.30)*cm,(cy-.30)*cm,(cx+.30)*cm,(cy+.30)*cm],fill='#d6cbb0'); d.ellipse([(cx-.19)*cm,(cy-.19)*cm,(cx+.19)*cm,(cy+.19)*cm],fill=c2)
for i,(c,c2) in enumerate(((B,U),(R,B),(U,R))):
    cx=3.7+7.4*i; flower(cx,3.7,c,c2)
    for sy in (-1,1):
        x=cx+3.7
        for k in range(3): q=.34-.09*k; y=3.7+sy*(.42+.62*k); d.ellipse([((x%22.2)-q)*cm,(y-q)*cm,((x%22.2)+q)*cm,(y+q)*cm],fill=(R,U,B)[(k+i)%3])
        if x>=22.2-.01:
            for k in range(3): q=.34-.09*k; y=3.7+sy*(.42+.62*k); d.pieslice([(22.2-q)*cm,(y-q)*cm,(22.2+q)*cm,(y+q)*cm],90,270,fill=(R,U,B)[(k+i)%3])
im=im.resize((W,H),Image.LANCZOS); a=np.asarray(im).astype(float)/255; y,x=np.mgrid[0:H,0:W]
isl=(np.abs(a-np.array([0xd6,0xcb,0xb0])/255).sum(2)<.06)
t=np.where(isl,.90+.10*np.sin(x*2*math.pi/P)*np.sin(y*2*math.pi/P),.80+.20*np.sin((x*.5+y)*2*math.pi/6)); n=np.random.default_rng(1).normal(0,.025,(H,W))
Image.fromarray((np.clip(a*(t+n)[...,None],0,1)*255).astype('uint8')).save('../tex/sash.png'); hh=np.where(isl,.35+.15*np.sin(x*2*math.pi/P)*np.sin(y*2*math.pi/P),.7+.3*np.sin((x*.5+y)*2*math.pi/6)); Image.fromarray((np.clip(hh,0,1)*255).astype('uint8')).save('../tex/sash_h.png')
