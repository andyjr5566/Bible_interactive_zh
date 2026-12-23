"""第 43 拍：老人穿上四件細麻衣；華麗的那套掛在旁邊，鈴鐺不動。-- 起 迄 寬 高 取樣"""
import sys,os,time; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy,math,random; import shot as S, holy as Hh; from garments import np,L; import garments as G, pieces as P
from mathutils import Vector,Matrix
f0,f1,w,h,sm=[int(x) for x in sys.argv[sys.argv.index('--')+1:]]; step=int(os.environ.get('STEP','1'))
bpy.ops.wm.open_mainfile(filepath=os.path.join(S.OUT,'atone_w.blend')); D=bpy.data
def names(c): return [o.name for o in D.collections[c].objects]
tun,sash,crown=names('內袍'),names('腰帶'),names('冠冕'); man=[o for o in D.objects if o.type=='MESH']
# 衣架上的那一套
with D.libraries.load(os.path.join(S.OUT,'high.blend')) as (a,b): b.collections=[c for c in a.collections if c in ('外袍','領口','袖口邊','鈴鐺石榴','以弗得','肩石','金鍊','胸牌','金牌')]+['冠冕']
SX,SY,YAW=-1.02,.62,math.radians(-28); T=Matrix.Translation((SX,SY,.06))@Matrix.Rotation(YAW,4,'Z'); wood=L.pbr('wood','#5a3a20',.7)
for c in b.collections:
    for o in list(c.objects):
        bpy.context.scene.collection.objects.link(o); o.hide_render=False
bpy.context.view_layer.update()
for c in b.collections:
    for o in c.objects: o.matrix_world=T@o.matrix_world
def rod(p,q,r): t=G.tube('rod',[T@Vector(p),T@Vector(q)],[r,r],wood,seg=14,cap=True); return t
rod((0,-.03,-.06),(0,-.03,1.60),.020); rod((-.19,-.03,1.445),(.19,-.03,1.445),.018); rod((-.26,-.03,-.03),(.26,-.03,-.03),.022); rod((0,-.29,-.03),(0,.23,-.03),.022)
hd=P.lathe('head',[(0,0),(.085,.004),(.098,.03),(.098,.10),(.075,.155),(0,.17)],wood,32); hd.matrix_world=T@Matrix.Translation((0,-.035,1.60))
# 地、布幔、銅盆
Hh.ground(); lin=G.C.fabric_material('back','#a89a7c'); nx,nz=420,30; V=[];F=[]
for i in range(nx+1):
    x=-6.5+13*i/nx
    for k in range(nz+1): t=k/nz; V.append((x,-1.25+.05*math.sin(x*11+.8*math.sin(x*2.3))*(.4+.6*t)+.02*math.sin(x*27),2.75*(1-t)))
for i in range(nx):
    for k in range(nz): a_=i*(nz+1)+k; F.append((a_,a_+nz+1,a_+nz+2,a_+1))
me=D.meshes.new('bk'); me.from_pydata(V,[],F); G.smooth(P.add('bk',me,lin)); br=L.pbr('bronze','#8a5a2a',.34,.95); bs=P.lathe('basin',[(0,.02),(.16,.02),(.10,.06),(.09,.22),(.20,.30),(.30,.38),(.315,.44),(.33,.445),(.30,.435),(.27,.36),(.0,.29)],br,56); bs.location=(.95,.42,0); wt=L.pbr('water','#20302f',.04,0,.8); wa=P.lathe('water',[(0,.405),(.295,.405)],wt,48); wa.location=(.95,.42,0)
Hh.engine(w,h,sm,exp=.35,haze=0); bg=next(n for n in bpy.context.scene.world.node_tree.nodes if n.type=='BACKGROUND'); bg.inputs[0].default_value=(.30,.40,.62,1); bg.inputs[1].default_value=.30
Hh.light('AREA','sun',(3.4,1.6,2.5),190,.9,(1,.76,.52),(-.2,0,1.0)); Hh.light('AREA','fill',(-2.6,3.4,2.2),26,2.6,(.66,.78,1),(0,0,1)); Hh.light('AREA','rim',(-1.6,-1.0,2.7),24,.7,(1,.86,.66),(0,0,1.3))
# 衣服的動作
def base(n): o=D.objects[n]; o.data=o.data.copy(); me=o.data; v=np.empty(len(me.vertices)*3); me.vertices.foreach_get('co',v); v=v.reshape(-1,3); mw=np.array(o.matrix_world); v=v@mw[:3,:3].T+mw[:3,3]; o.matrix_world=Matrix.Identity(4); return o,v
BT=[base(n) for n in tun]; BS=[base(n) for n in sash]; BC=[base(n) for n in crown]; ease=lambda u:(lambda q:q*q*(3-2*q))(min(1,max(0,u)))
def put(o,v): o.data.vertices.foreach_set('co',v.astype('f4').ravel()); o.data.update()
FD=os.path.join(S.OUT,os.environ.get('FD','f')+'43'); os.makedirs(FD,exist_ok=True); T0=time.time()
for f in range(f0,f1+1,step):
    t=f/24
    # 內袍放下來 .4–2.3；腰帶 3.1–5.1 繞上去；冠冕 6.0–7.3
    s=.50+.50*ease((t-.4)/1.7)+(.010*math.sin((t-2.1)*9)*math.exp(-(t-2.1)*3) if t>2.1 else 0)
    for o,v in BT:
        q=v.copy(); z=v[:,2]; k=z<1.16; arm=np.abs(v[:,0])>.24; k&=~arm; zz=1.16-(1.16-z)*s; q[:,2]=np.where(k,zz,z); c=(1-s)*np.clip((1.16-z)/.25,0,1)*k; r=np.hypot(v[:,0],v[:,1]+.02)+1e-6; an=np.arctan2(v[:,1]+.02,v[:,0]); d=c*(.030*np.sin(z*47+2.6*np.sin(an*2+.7)+1.3*np.sin(an*5))+.026*np.sin(z*23+an*3+1.7*np.sin(an*2))+.034); q[:,0]+=v[:,0]/r*d; q[:,1]+=(v[:,1]+.02)/r*d; put(o,q)
    u=ease((t-3.1)/1.5); e=ease((t-4.4)/.9)
    for o,v in BS:
        o.hide_render=t<3.1; n=o.name.split('.')[0]; q=v.copy()
        if n.startswith('sashend') or n=='knot':
            o.hide_render=t<4.35; z0=1.24; q[:,2]=np.where(v[:,2]<z0,z0-(z0-v[:,2])*(.12+.88*e),v[:,2]); q[:,1]+=.05*(1-e)*np.clip((z0-v[:,2])*2,0,1)
        else:
            i=int(n.split('_')[-1]) if n.split('_')[-1].isdigit() else 0; an=(np.arctan2(v[:,1]+.02,v[:,0])-math.pi/2)%(2*math.pi); lim=(u*3-i)*2*math.pi; o.hide_render|=lim<=0.02; a2=np.minimum(an,max(.02,lim)); r=np.hypot(v[:,0],v[:,1]+.02); 
            if lim<2*math.pi: q[:,0]=np.where(an>lim,np.cos(a2+math.pi/2)*r*.985,v[:,0]); q[:,1]=np.where(an>lim,np.sin(a2+math.pi/2)*r*.985-.02,v[:,1])
        put(o,q)
    c=ease((t-6.0)/1.3)
    for o,v in BC: o.hide_render=t<5.9; put(o,v+np.array([0,.02*(1-c),.20*(1-c)]))
    a=min(1,t/8.5); Hh.cam((1.10-.50*a,3.75-.15*a,1.28),(-.30+.05*a,0,.93),34)
    bpy.context.scene.render.filepath=os.path.join(FD,f'{f:04d}.png'); bpy.ops.render.render(write_still=True); print('FR',f,round(time.time()-T0,1),flush=True)
