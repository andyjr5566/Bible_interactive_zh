"""第 36、47 拍，同一個鏡位。-- 36|47 起格 迄格 [寬 高 取樣]"""
import sys,os,time; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy,math; import shot as S, holy as Hh, walk as Wk
from garments import np
a=sys.argv[sys.argv.index('--')+1:]; full=a[0]; b=full[:2]; close=full.endswith('c'); f0,f1=int(a[1]),int(a[2]); step=int(os.environ.get('STEP','1')); w,h,sm=(int(x) for x in (a[3:6] or (1280,720,24))); FPS=24
bpy.ops.wm.open_mainfile(filepath=os.path.join(S.OUT,('high_w' if b=='36' else 'atone_w')+'.blend')); hid=[o.name for o in bpy.data.objects if o.hide_render]; W=Wk.Walker(skip=hid); E=Hh.build(); Hh.engine(w,h,sm,exp=.45 if b=='36' else .75,haze=.009 if b=='36' else .010)
Hh.cam((.40,1.62,.46),(-.05,9.0,1.30),27); LT=[]
if b=='36':
    for i,(x,y,z) in enumerate(E['tops']):
        fl=Hh.P.lathe('fl',[(0,0),(.012,.012),(.015,.026),(.009,.050),(0,.078)],E['flame'],10); fl.location=(x,y,z-.004); LT.append((fl,None,i))
    cx,cy,cz=[sum(t[i] for t in E['tops'])/7 for i in range(3)]; LT.append((None,Hh.light('POINT','lamp',(cx,cy,cz+.10),170,.20,(1,.56,.24)),9)); Hh.light('AREA','door',(.9,.7,1.5),16,1.6,(.62,.70,1),(0,6,.7)); Hh.light('AREA','bounce',(-1.7,2.6,1.2),30,1.0,(1,.60,.30),(0,5.5,.7)); Hh.light('AREA','veil_l',(-.6,7.2,4.0),14,2.2,(1,.62,.32),(0,10.6,1.6))
else:
    glow=Hh.light('POINT','coal',(0,0,0),34,.09,(1,.36,.10)); Hh.light('AREA','door',(0,1.0,2.9),48,2.2,(.70,.80,1),(0,9,1.2))
    Hh.light('AREA','fill',(1.6,2.4,3.4),7,2,(.62,.72,1),(0,6,1)); Hh.light('AREA','veil_l',(0,7.4,4.1),10,2.4,(.8,.80,1),(0,10.6,1.6))
STEP=.92; A=.140; V=2*A/STEP
TC=.4+STEP+4+3.2; PA=(int((.4+STEP)*FPS)+25,int((.4+STEP+4)*FPS)-1)   # 停下來的四秒只算前一秒，其餘來回重播
def state(t):
    """回傳：走了多遠、步伐相位、擺幅。第 47 拍：先一步，停四秒，再走。"""
    if b=='36': u=t; return V*u,math.pi*u/STEP,1.0
    if t>=TC: u=t-TC; return 4.95+V*u,math.pi*u/STEP,1.0
    if t<.4: return 0,0,0
    if t<.4+STEP: q=(t-.4)/STEP; e=q*q*(3-2*q); return V*STEP*e,math.pi*e,math.sin(math.pi*min(1,q*1.0))**.5 if 0<q<1 else 0
    if t<.4+STEP+4: return V*STEP,math.pi,0
    u=t-(.4+STEP+4); k=min(1,u/.5); return V*STEP+V*(u-.25*k if u>.5 else u*u),math.pi+math.pi*(u-.25*k if u>.5 else u*u)/STEP,k
os.makedirs(os.path.join(S.OUT,os.environ.get('FD','f')+full),exist_ok=True); T0=time.time()
for f in range(f0,f1+1,step):
    if b=='47' and PA[0]<=f<=PA[1]: continue
    t=f/FPS; d,ph,am=state(t); X=.80 if b=='47' and t>=TC else 0; y0=4.35; W.pose(ph,A,(X,y0+d,0),0,am,1.0)
    for fl,l,i in LT:
        n=math.sin(t*9.1+i*2.3)*.5+math.sin(t*15.7+i*5.1)*.3+math.sin(t*23+i)*.2
        if fl: fl.scale=(1+.06*n,1+.06*n,1+.14*n)
        if l: l.data.energy=150*(1+.05*n)
    if b=='47': n=math.sin(t*5.3)*.5+math.sin(t*11.9+1)*.3; glow.location=(X,y0+d+.42,1.06); glow.data.energy=34*(1+.10*n)
    if close: Hh.cam((-.62,y0+d-.98,.17),(-.07,y0+d+.085,.235),42)
    bpy.context.scene.render.filepath=os.path.join(S.OUT,os.environ.get('FD','f')+full,f'{f:04d}.png'); bpy.ops.render.render(write_still=True); print('FR',f,round(time.time()-T0,1),flush=True)
