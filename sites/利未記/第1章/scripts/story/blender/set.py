# 院子：細麻帷子、柱子、銅壇、洗濯盆、會幕、營地。原點在壇的正中央；x 朝東、z 朝上，公尺（一肘 0.45）。
import bpy,bmesh,math,os,random
from mathutils import Vector as V, Matrix, noise
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.normpath(os.path.join(HERE,'..','raw','set.glb')); random.seed(3)
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; K=.45
def mat(n,c=(.6,.6,.6)):
    m=bpy.data.materials.get(n) or bpy.data.materials.new(n); m.use_nodes=True; next(q for q in m.node_tree.nodes if q.type=='BSDF_PRINCIPLED').inputs['Base Color'].default_value=(*c,1); return m
def new(n,bm,m,smooth=True):
    me=bpy.data.meshes.new(n); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new(n,me); sc.collection.objects.link(o); me.materials.append(mat(m))
    for p in me.polygons: p.use_smooth=smooth
    return o
def mods(o,*L):
    for t,kw in L:
        m=o.modifiers.new(t,t)
        for a,b in kw.items(): setattr(m,a,b)
    dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg),depsgraph=dg); o.modifiers.clear(); o.data=me; return o
def cube(bm,c,s,rot=None): bmesh.ops.create_cube(bm,size=1,matrix=Matrix.Translation(c)@(rot or Matrix())@Matrix.Diagonal((*s,1)))
def cyl(bm,a,b,r0,r1=None,seg=14):
    d=b-a; q=V((0,0,1)).rotation_difference(d.normalized()); bmesh.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=r0,radius2=r0 if r1 is None else r1,depth=d.length,matrix=Matrix.Translation((a+b)/2)@q.to_matrix().to_4x4())
def sheet(bm,f,nu,nv,su,sv):   # f(u,v)→點；UV 用公尺
    uv=bm.loops.layers.uv.verify(); G=[[bm.verts.new(f(i/nu,j/nv)) for i in range(nu+1)] for j in range(nv+1)]
    for j in range(nv):
        for i in range(nu):
            q=bm.faces.new((G[j][i],G[j][i+1],G[j+1][i+1],G[j+1][i]))
            for l,(a,b) in zip(q.loops,((i,j),(i+1,j),(i+1,j+1),(i,j+1))): l[uv].uv=(a/nu*su,b/nv*sv)
XE,XW,ZN=32*K,-68*K,25*K   # 院子東、西、南北
# ---- 帷子和柱子
def hang(bm,a,b,h,seed,pl=5,amp=.045,nu=30,nv=9,base=.07):
    d=(b-a); L=d.length; n=V((-d.y,d.x,0)).normalized()
    def f(u,v):
        z=base+(h-base)*(1-v); sag=.05*math.sin(math.pi*u)*(1-v)+.012*math.sin(u*pl*2*math.pi)*(1-v)
        w=amp*(.35+.65*v)*math.sin(u*pl*2*math.pi+1.3*noise.noise(V((seed,u*2,v)))*2+seed)+.05*noise.noise(V((seed*3.1,u*2.2,v*1.6)))*v
        e=min(1,min(u,1-u)*9); return a+d*u+n*(w*e)+V((0,0,z-sag))
    sheet(bm,f,nu,nv,L,h)
linen=bmesh.new(); gate=bmesh.new(); post=bmesh.new(); silver=bmesh.new(); bronze=bmesh.new(); rope=bmesh.new(); H=5*K
def pole(p,out):
    q=p+V((random.uniform(-.012,.012),random.uniform(-.012,.012),0)); cyl(post,p+V((0,0,.05)),q+V((0,0,H+.04)),.052,.046,10); cyl(silver,q+V((0,0,H+.02)),q+V((0,0,H+.13)),.062,.050,12); cyl(silver,q+V((0,0,H-.10)),q+V((0,0,H-.05)),.056,.056,12); cyl(bronze,p,p+V((0,0,.12)),.13,.095,10)
    e=p+out*1.15; cyl(rope,q+V((0,0,H-.04)),e+V((0,0,.06)),.008,None,5); cyl(bronze,e+V((0,0,-.03))+out*.02,e+V((0,0,.12))-out*.02,.013,None,6)
k=0
for i in range(20):
    x0,x1=XW+(XE-XW)*i/20,XW+(XE-XW)*(i+1)/20
    for s in (1,-1): hang(linen,V((x0,s*ZN,0)),V((x1,s*ZN,0)),H,k); k+=1; pole(V((x0,s*ZN,0)),V((0,s,0)))
for i in range(10):
    y0,y1=-ZN+2*ZN*i/10,-ZN+2*ZN*(i+1)/10; hang(linen,V((XW,y0,0)),V((XW,y1,0)),H,k); k+=1; pole(V((XW,y0,0)),V((-1,0,0)))
    if i<3 or i>6: hang(linen,V((XE,y0,0)),V((XE,y1,0)),H,k); k+=1
    pole(V((XE,y0,0)),V((1,0,0)))
pole(V((XE,ZN,0)),V((.7,.7,0))); pole(V((XW,ZN,0)),V((-.7,.7,0)))
for i in range(4): y0,y1=(-10+5*i)*K,(-5+5*i)*K; hang(gate,V((XE,y0,0)),V((XE,y1,0)),H,k,6,.06); k+=1
new('linen',linen,'linen'); new('gate',gate,'screen'); new('posts',post,'post'); new('silver',silver,'silver'); new('feet',bronze,'bronze'); new('ropes',rope,'rope')
# ---- 銅壇：五肘見方、高三肘，四角有角，下半有網，兩側有槓
A,AH=2.5*K,3*K; bm=bmesh.new(); t=.055
for s in (1,-1):
    cube(bm,V((s*(A-t/2),0,AH/2+.02)),(t,2*A,AH-.04)); cube(bm,V((0,s*(A-t/2),AH/2+.02)),(2*A-2*t,t,AH-.04))
for z,w,hh in ((AH-.02,.085,.075),(AH*.52,.17,.045),(.045,.06,.09)):   # 上緣、中間的邊、底
    for s in (1,-1): cube(bm,V((s*(A-t+w/2),0,z)),(w,2*A+2*w-2*t,hh)); cube(bm,V((0,s*(A-t+w/2),z)),(2*A-2*t,w,hh))
o=new('altar',bm,'bronze',False); mods(o,('BEVEL',dict(width=.010,segments=2,limit_method='ANGLE')),('SUBSURF',dict(subdivision_type='SIMPLE',levels=1)))
bm=bmesh.new()
for sx in (1,-1):
    for sy in (1,-1):   # 角：往外彎、往上收
        P=[(0,0,.17),(.02,.10,.15),(.07,.20,.115),(.10,.30,.070),(.105,.385,.018)]; prev=None
        for q,(off,z,w) in enumerate(P):
            c=V((sx*(A-.09+off*.55),sy*(A-.09+off*.55),AH+z)); R=[bm.verts.new(c+V((math.cos(a)*w*.62,math.sin(a)*w*.62,0))) for a in [math.pi/4+i/8*2*math.pi for i in range(8)]]
            if prev: [bm.faces.new((prev[i],prev[(i+1)%8],R[(i+1)%8],R[i])) for i in range(8)]
            prev=R
        bm.faces.new(prev)
bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]); o=new('horns',bm,'bronze'); mods(o,('SUBSURF',dict(levels=2)))
bm=bmesh.new()   # 網
for s in (1,-1):
    for i in range(27):
        u=-A+.05+(2*A-.1)*i/26
        for a in (0,1):
            p=(lambda x,z:V((x,s*(A+.012),z))) if a==0 else (lambda x,z:V((s*(A+.012),x,z)))
            for dr in (1,-1):
                x1=u+dr*(AH*.5-.09)*.55
                if abs(x1)<A-.03: cyl(bm,p(u,.10),p(x1,AH*.5),.0065,None,5)
for sx in (1,-1):
    for sy in (1,-1): bmesh.ops.create_circle; cyl(bm,V((sx*(A-.12),sy*(A+.12),AH*.55)),V((sx*(A-.17),sy*(A+.12),AH*.55)),.075,None,16)
new('net',bm,'bronze_dark')
bm=bmesh.new()
for s in (1,-1): cyl(bm,V((-A-.75,s*(A+.12),AH*.55)),V((A+.75,s*(A+.12),AH*.55)),.042,None,14)
new('bars',bm,'bronze_dark')
bm=bmesh.new(); cube(bm,V((0,0,AH*.80)),(2*A-.1,2*A-.1,.06)); new('ashbed',bm,'ash')
bm=bmesh.new()   # 柴
for i in range(26):
    lay=i//7; a=(0 if lay%2 else math.pi/2)+random.uniform(-.13,.13); off=(i%7-3)*.22+random.uniform(-.04,.04); L=random.uniform(.62,.82); c=V((off if lay%2==0 else 0,0 if lay%2==0 else off,AH*.86+lay*.085)); d=V((math.cos(a),math.sin(a),random.uniform(-.03,.03))); cyl(bm,c-d*L,c+d*L,random.uniform(.034,.052),random.uniform(.030,.045),9)
for v in bm.verts: v.co+=V((noise.noise(v.co*9),noise.noise(v.co*9+V((5,0,0))),0))*.012
new('logs',bm,'log')
# ---- 洗濯盆
def lathe(bm,prof,c,seg=40):
    R=[[bm.verts.new(c+V((r*math.cos(a),r*math.sin(a),z))) for a in [i/seg*2*math.pi for i in range(seg)]] for r,z in prof]
    for j in range(len(R)-1):
        for i in range(seg): bm.faces.new((R[j][i],R[j][(i+1)%seg],R[j+1][(i+1)%seg],R[j+1][i]))
bm=bmesh.new(); C=V((-16*K,0,0)); lathe(bm,[(.0,.0),(.40,.0),(.42,.05),(.24,.12),(.13,.24),(.115,.45),(.15,.58),(.40,.68),(.60,.80),(.68,.96),(.71,.98),(.68,1.0),(.62,.95),(.50,.86),(0,.84)],C); new('laver',bm,'bronze')
bm=bmesh.new(); bmesh.ops.create_circle(bm,cap_ends=True,segments=40,radius=.635,matrix=Matrix.Translation(C+V((0,0,.945)))); new('water',bm,'water')
# ---- 會幕：上面蓋著皮，前面是五根柱子和門簾
TX0,TX1,TW,TH=-62*K,-32*K,5*K,10*K
def roof(u,v):   # u 沿長、v 從北到南一整片披下來
    s=v*2-1; drop=TH-.25; tot=TW+drop; d=abs(s)*tot; sg=1 if s>=0 else -1; r=.35
    x=TX0-.12+(TX1-TX0+.42)*u; n=.05*noise.noise(V((x*.9,s*3,1)))+.018*noise.noise(V((x*4,s*7,2)))
    if d<TW-r: y,z=d,TH+.10-.05*math.sin(math.pi*u*5)**2-.03*d/TW+n*.8
    elif d<TW-r+r*math.pi/2: a=(d-(TW-r))/r; y,z=TW-r+r*math.sin(a)+n*.3,TH+.10-r*(1-math.cos(a))+n*.3
    else: e=d-(TW-r+r*math.pi/2); y,z=TW+.02+e*.10+n*2*min(1,e)+.035*math.sin(x*4.1+noise.noise(V((x,3,0)))*3)*min(1,e*.7),TH+.10-r-e
    return V((x,sg*y,z))
bm=bmesh.new(); sheet(bm,roof,110,90,14,13); o=new('roof',bm,'hide')
bm=bmesh.new(); sheet(bm,lambda u,v:V((TX0-.1,-TW+2*TW*u,.05+(TH)*v))+V((.03*noise.noise(V((u*6,v*5,0))),0,0)),20,16,4.5,4.5); new('back',bm,'hide')
def under(u,v):
    p=roof(1,v); return V((TX1+.02+.06*u+.02*math.sin(v*90),p.y*(.985),p.z-.03-.42*u*(1 if abs(v*2-1)<TW/(TW+TH-.25) else 0)))
bm=bmesh.new(); sheet(bm,under,3,90,.4,13); new('goat',bm,'goat')
bm=bmesh.new(); g=bmesh.new(); f=bmesh.new()
for i in range(5):
    y=-TW+.28+(2*TW-.56)*i/4; cyl(g,V((TX1-.25,y,.1)),V((TX1-.25,y,TH-.18)),.10,.092,20); cyl(g,V((TX1-.25,y,TH-.32)),V((TX1-.25,y,TH-.14)),.115,.16,20); cyl(f,V((TX1-.25,y,0)),V((TX1-.25,y,.16)),.19,.15,16)
    if i<4: hang(bm,V((TX1-.40,y,0)),V((TX1-.40,y+(2*TW-.56)/4,0)),TH-.22,300+i,5,.05,36,14,.10)
new('door',bm,'screen'); new('pillars',g,'gold'); new('sockets',f,'bronze')
# ---- 院子外面的帳棚
bm=bmesh.new(); spots=[]
def camp(p,ang,s):
    M=Matrix.Translation(p)@Matrix.Rotation(ang,4,'Z'); L,W,Hh=3.1*s,2.0*s,1.75*s
    def f(u,v):
        x=(u-.5)*2*L; q=abs(v-.5)*2; peak=1-.30*(math.sin(u*math.pi*3)**2); e=min(u,1-u); z=Hh*peak*(1-q**1.25)*min(1,.42+e*4); return M@V((x,(v-.5)*2*W*(1+.1*math.cos(u*9)),max(.02,z+.03*noise.noise(V((x,v*5,p.x))))))
    sheet(bm,f,18,12,6*s,4.5*s)
for i in range(120):
    a=random.uniform(0,2*math.pi); r=random.uniform(34,105); p=V((-8+math.cos(a)*r*1.12,math.sin(a)*r,0))
    if (abs(p.x+8)<30 and abs(p.y)<19) or any((p-q).length<7.5 for q in spots): continue
    if p.x>14 and abs(p.y)<5: continue
    spots.append(p); camp(p,random.choice((0,math.pi/2))+random.uniform(-.25,.25),random.uniform(.85,1.2))
new('camp',bm,'tentcloth')
bm=bmesh.new()   # 小石頭
for i in range(420):
    r=.7+13*random.random()**.8; a=random.uniform(0,2*math.pi); x,y=3+math.cos(a)*r,math.sin(a)*r*.8; s=.008+.030*random.random()**4
    if abs(x)<1.25 and abs(y)<1.25: continue
    g=bmesh.ops.create_icosphere(bm,subdivisions=1,radius=s,matrix=Matrix.Translation((x,y,s*.25))@Matrix.Rotation(random.random()*6,4,'Z')@Matrix.Diagonal((1.3,.9,.6,1)))
    for v in g['verts']: v.co+=V((noise.noise(v.co*60),noise.noise(v.co*60+V((9,0,0))),0))*s*.35
new('stones',bm,'stone',False)
print('SPOTS',len(spots),'VERTS',sum(len(o.data.vertices) for o in bpy.data.objects))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE,'..','raw','set.blend'))
bpy.ops.export_scene.gltf(filepath=OUT,export_format='GLB',export_yup=True,export_animations=False)
print('DONE',os.path.getsize(OUT)//1024,'KB')
