"""以弗得和胸牌的布：一格是一根緯線壓過一根經線。五種線都有；花樣是自己選的，經文沒寫。"""
import numpy as np
from PIL import Image
PX=8; W=96; C=dict(b='#1f2a68',p='#562156',s='#86191b',l='#cfc2a0',g='#c8962c'); rows=[]
def band(n,f): rows.extend([[f(x,y,n) for x in range(W)] for y in range(n)])
gold=lambda x,y,n:'g'
def loz(ground,fig,per,n0):     # 菱形格
    def f(x,y,n):
        u=abs((x%per)-per/2)/(per/2); v=abs(y-(n-1)/2)/(n/2); q=u+v
        return fig if abs(q-.92)<.085 or (abs(x%per-per/2)<1.5 and abs(y-(n-1)/2)<1.5) else ground
    return f
def dots(ground,fig,per):
    return lambda x,y,n: fig if abs(y-(n-1)/2)<=1.5 and (x%per) in (0,1,2) else ground
def zig(ground,fig,per):
    def f(x,y,n):
        t=abs((x%per)-per/2)/(per/2)*(n-7)+3; return fig if abs(y-t)<1.3 else ground
    return f
for g,f,n in (('b',loz('b','g',16,0),23),('p',dots('p','l',8),9),('s',zig('s','g',12),17),('l',dots('l','b',8),7)): band(2,gold); band(n,f)
R=np.array(rows); H=len(R); print('wefts',H,'height cm',H*.075)
hexc=lambda h:np.array([int(h[i:i+2],16) for i in (1,3,5)])/255
col=np.zeros((H,W,3)); met=(R=='g').astype(float)
for k,h in C.items(): col[R==k]=hexc(h)
rng=np.random.default_rng(3); col*=(1+rng.normal(0,.06,(H,W,1)))*(1+rng.normal(0,.05,(H,1,1)))
y,x=np.mgrid[0:H*PX,0:W*PX]; ty=(y%PX+.5)/PX; tx=(x%PX+.5)/PX; iy,ix=y//PX,x//PX
off=(iy%2)*.5; txx=(tx+off)%1; hgt=(np.sin(np.pi*ty)**.7)*(.45+.55*np.sin(np.pi*txx)**.8); m=met[iy,ix]
hg=np.where(m>0,(ty>.10)*(ty<.90)*(.55+.25*np.sin(np.pi*txx)),hgt); sh=np.where(m>0,.62+.38*(hg>.3),.40+.62*hgt)
im=np.clip(col[iy,ix]*sh[...,None],0,1)
Image.fromarray((im*255).astype('uint8')).save('../tex/ephod.png'); Image.fromarray((np.clip(hg,0,1)*255).astype('uint8')).save('../tex/ephod_h.png'); Image.fromarray((m*255).astype('uint8')).save('../tex/ephod_m.png')

import json; json.dump(dict(w=W,rows=[''.join(r) for r in R.tolist()]),open('../web/src/hoshen/pattern.json','w'))
for n,q in (('ephod',82),('ephod_h',70),('ephod_m',70)): Image.open(f'../tex/{n}.png').save(f'../web/public/tex/{n}.webp',quality=q)
