# 公牛故事要用的小東西：刀、接血的盆、水罐、洗腿的木盆、疊好的皮、木雕的肉塊、草蓆、鏟子和灰桶、父子的帳棚、牛欄。
# 每樣一個空物件（名字就是網頁裡用的名字），原點在拿的地方或貼地的中心；公尺、z 朝上。
import bpy,bmesh,math,os,random
from mathutils import Vector as V, Matrix, noise
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.normpath(os.path.join(HERE,'..','raw','props.glb')); random.seed(5)
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
def mat(n):
    m=bpy.data.materials.get(n) or bpy.data.materials.new(n); m.use_nodes=True; return m
def new(n,parent,bm,m,smooth=True):
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]); me=bpy.data.meshes.new(n); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new(n,me); sc.collection.objects.link(o); me.materials.append(mat(m)); o.parent=parent
    for p in me.polygons: p.use_smooth=smooth
    return o
def root(n): e=bpy.data.objects.new(n,None); sc.collection.objects.link(e); return e
def apply(o):
    dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg),depsgraph=dg); o.modifiers.clear(); o.data=me; return o
def carve(o,vox,ratio,cut=.0):   # 和木偶一樣：先成一塊，再削成小平面，磨圓一點
    m=o.modifiers.new('r','REMESH'); m.mode='VOXEL'; m.voxel_size=vox; m=o.modifiers.new('s','SMOOTH'); m.iterations=3; apply(o)
    m=o.modifiers.new('d','DECIMATE'); m.ratio=ratio; apply(o)
    for v in o.data.vertices: v.co+=v.normal*(noise.noise(v.co*20)*cut)
    m=o.modifiers.new('u','SUBSURF'); m.subdivision_type='SIMPLE'; m.levels=1; m=o.modifiers.new('s','SMOOTH'); m.iterations=2; apply(o)
    for p in o.data.polygons: p.use_smooth=True
    return o
def cyl(bm,a,b,r0,r1=None,seg=16):
    d=b-a; q=V((0,0,1)).rotation_difference(d.normalized()); bmesh.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=r0,radius2=r0 if r1 is None else r1,depth=d.length,matrix=Matrix.Translation((a+b)/2)@q.to_matrix().to_4x4())
def ell(bm,c,r,rot=None): bmesh.ops.create_uvsphere(bm,u_segments=24,v_segments=14,radius=1,matrix=Matrix.Translation(c)@(rot or Matrix())@Matrix.Diagonal((*r,1)))
def cube(bm,c,s,rot=None): bmesh.ops.create_cube(bm,size=1,matrix=Matrix.Translation(c)@(rot or Matrix())@Matrix.Diagonal((*s,1)))
def lathe(bm,prof,seg=36):
    R=[[bm.verts.new(V((r*math.cos(a),r*math.sin(a),z))) for a in [i/seg*2*math.pi for i in range(seg)]] for r,z in prof]
    for j in range(len(R)-1):
        for i in range(seg): bm.faces.new((R[j][i],R[j][(i+1)%seg],R[j+1][(i+1)%seg],R[j+1][i]))
def sheet(bm,f,nu,nv,su,sv):
    uv=bm.loops.layers.uv.verify(); G=[[bm.verts.new(f(i/nu,j/nv)) for i in range(nu+1)] for j in range(nv+1)]
    for j in range(nv):
        for i in range(nu):
            q=bm.faces.new((G[j][i],G[j][i+1],G[j+1][i+1],G[j+1][i]))
            for l,(a,b) in zip(q.loops,((i,j),(i+1,j),(i+1,j+1),(i,j+1))): l[uv].uv=(a/nu*su,b/nv*sv)
E3=Matrix.Rotation
# 刀：木柄、銅刃；原點在柄的中間，刃朝 -y
k=root('knife'); bm=bmesh.new(); cyl(bm,V((0,.055,0)),V((0,-.055,0)),.014,.016,10); new('knife_h',k,bm,'p_wood')
bm=bmesh.new(); P=[(-.055,.012),(-.12,.020),(-.20,.018),(-.262,.002)]; prev=None
for y,h in P:
    R=[bm.verts.new(V(q)) for q in ((0,y,h),(.0035,y,0),(0,y,-h*.9),(-.0035,y,0))]
    if prev: [bm.faces.new((prev[i],prev[(i+1)%4],R[(i+1)%4],R[i])) for i in range(4)]
    prev=R
bm.faces.new(prev); new('knife_b',k,bm,'p_bronze',False)
# 接血的銅盆；裡面的液面分開，網頁可以藏起來
k=root('basin'); bm=bmesh.new(); lathe(bm,[(0,0),(.085,0),(.095,.012),(.155,.075),(.175,.115),(.180,.122),(.172,.120),(.148,.080),(.088,.022),(0,.018)]); new('basin_m',k,bm,'p_bronze')
bm=bmesh.new(); bmesh.ops.create_circle(bm,cap_ends=True,segments=36,radius=.157,matrix=Matrix.Translation((0,0,.092))); new('basin_f',k,bm,'p_blood')
# 陶水罐：原點在底
k=root('jug'); bm=bmesh.new(); lathe(bm,[(0,0),(.06,0),(.075,.01),(.115,.09),(.125,.16),(.105,.23),(.055,.285),(.048,.33),(.066,.36),(.060,.362),(.040,.33),(.046,.285),(.09,.225),(0,.20)]); new('jug_m',k,bm,'p_clay')
bm=bmesh.new(); prev=None
for i in range(13):
    a=i/12*math.pi; c=V((.052+.075*math.sin(a),0,.335-.13*i/12)); t=.011
    R=[bm.verts.new(c+V((t*math.cos(b)*math.sin(a+.4),t*1.3*math.sin(b),t*math.cos(b)))) for b in [q/8*2*math.pi for q in range(8)]]
    if prev: [bm.faces.new((prev[q],prev[(q+1)%8],R[(q+1)%8],R[q])) for q in range(8)]
    prev=R
new('jug_h',k,bm,'p_clay')
# 洗腿的木盆＋水面
k=root('tub'); bm=bmesh.new(); lathe(bm,[(0,0),(.34,0),(.36,.02),(.41,.24),(.415,.25),(.385,.25),(.335,.05),(0,.045)],22); new('tub_m',k,bm,'p_wood',False)
bm=bmesh.new(); bmesh.ops.create_circle(bm,cap_ends=True,segments=40,radius=.372,matrix=Matrix.Translation((0,0,.185))); new('tub_w',k,bm,'p_water')
# 肉塊：木雕，看得出是哪一塊，沒有血
def piece(n,build,vox=.012,ratio=.10,m='p_meat',cut=.006):
    k=root(n); bm=bmesh.new(); build(bm); carve(new(n+'_m',k,bm,m),vox,ratio,cut); return k
def leg(bm): ell(bm,V((0,.12,.09)),(.10,.19,.085)); cyl(bm,V((0,-.02,.08)),V((0,-.34,.055)),.062,.036); ell(bm,V((0,-.36,.055)),(.042,.05,.045))
def ribs(bm):
    for i in range(7): y=-.24+.08*i; prevp=None; [cyl(bm,V((.24*math.cos(a),y,.03+.15*math.sin(a))),V((.24*math.cos(a+.32),y+.004,.03+.15*math.sin(a+.32))),.026,.026,8) for a in [.1+.32*q for q in range(9)]]
    ell(bm,V((0,0,.165)),(.09,.31,.045)); ell(bm,V((0,0,.12)),(.20,.28,.05))
def chunk(bm): ell(bm,V((-.04,0,.085)),(.17,.13,.08)); ell(bm,V((.10,.04,.075)),(.11,.12,.07),E3(.5,4,'Z')); ell(bm,V((.02,-.09,.06)),(.12,.07,.055))
def loin(bm): ell(bm,V((0,0,.07)),(.095,.27,.068)); ell(bm,V((.05,.09,.06)),(.08,.15,.055))
def fat(bm):
    for i in range(9): a=i*2.4; r=.05+.012*i; ell(bm,V((math.cos(a)*r,math.sin(a)*r,.035+.006*(i%3))),(.065,.045,.032),E3(a,4,'Z'))
piece('leg',leg); piece('ribs',ribs,.011,.16); piece('chunk',chunk); piece('loin',loin); piece('fat',fat,.009,.2,'p_fat')
# 疊好的牛皮：三摺，垂一點邊
k=root('hide'); bm=bmesh.new(); L=6
for j in range(L):
    z=.018+.030*j; w=.30-.012*(j%2); d=.21+.010*((j+1)%2); s=j*1.7
    sheet(bm,lambda u,v:V(((u-.5)*2*w+.010*noise.noise(V((v*3,s,1))),(v-.5)*2*d+.012*noise.noise(V((u*4,s,2))),z-.040*max(0,abs(u-.5)*2-.86)/.14-.030*max(0,abs(v-.5)*2-.86)/.14+.009*noise.noise(V((u*5+s,v*5,3))))),26,18,.6,.42)
o=new('hide_m',k,bm,'p_hide'); m=o.modifiers.new('s','SOLIDIFY'); m.thickness=.024; m.offset=0; m=o.modifiers.new('b','SUBSURF'); m.levels=1; apply(o); [setattr(p,'use_smooth',True) for p in o.data.polygons]
# 攤開的皮：剝皮時鋪在地上
def flat(u,v):
    x,y=(u-.5)*2,(v-.5)*2; r=1-.16*math.cos(4*math.atan2(y,x))+.05*noise.noise(V((x*2,y*2,4))); a=math.atan2(y,x); m=max(abs(x),abs(y)); return V((math.cos(a)*m*r*1.15,math.sin(a)*m*r*.80,.012+.022*max(0,noise.noise(V((x*3,y*3,1))))))
k=root('skin'); bm=bmesh.new(); sheet(bm,flat,40,30,2.3,1.6); o=new('skin_m',k,bm,'p_hide'); m=o.modifiers.new('s','SOLIDIFY'); m.thickness=.012; apply(o)
# 草蓆
k=root('mat'); bm=bmesh.new(); sheet(bm,lambda u,v:V(((u-.5)*2.1,(v-.5)*1.3,.010+.010*max(0,noise.noise(V((u*7,v*5,0)))))),40,24,2.1,1.3); new('mat_m',k,bm,'p_mat')
# 一根柴；網頁自己擺成堆
k=root('log'); bm=bmesh.new(); cyl(bm,V((-.42,0,0)),V((.42,0,0)),.046,.038,9); cyl(bm,V((.10,0,.02)),V((.19,.03,.085)),.017,.012,7); bmesh.ops.subdivide_edges(bm,edges=[e for e in bm.edges if e.calc_length()>.4],cuts=7)
for v in bm.verts: v.co+=V((0,noise.noise(v.co*6),noise.noise(v.co*6+V((4,0,0)))))*.022
new('log_m',k,bm,'p_log')
# 鏟子：原點在柄的中間，鏟頭朝 -y
k=root('shovel'); bm=bmesh.new(); cyl(bm,V((0,.42,0)),V((0,-.36,0)),.015,.014,10); new('shovel_h',k,bm,'p_wood'); bm=bmesh.new(); sheet(bm,lambda u,v:V(((u-.5)*.20*(1-.12*v),-.36-.22*v,.045*(abs(u-.5)*2)**2.5+.02*(1-v)**3)),10,8,.2,.2); o=new('shovel_b',k,bm,'p_bronze'); m=o.modifiers.new('s','SOLIDIFY'); m.thickness=.005; apply(o)
# 灰桶（銅盆，有提把）；原點在提把
k=root('pail'); bm=bmesh.new(); lathe(bm,[(0,-.40),(.105,-.40),(.115,-.39),(.150,-.17),(.158,-.16),(.144,-.165),(.105,-.375),(0,-.375)])
prev=None
for i in range(17):
    a=i/16*math.pi; c=V((.150*math.cos(a),0,-.17+.17*math.sin(a))); R=[bm.verts.new(c+V((.007*math.cos(b)*math.cos(a),.007*math.sin(b),.007*math.cos(b)*math.sin(a)))) for b in [q/6*2*math.pi for q in range(6)]]
    if prev: [bm.faces.new((prev[q],prev[(q+1)%6],R[(q+1)%6],R[q])) for q in range(6)]
    prev=R
new('pail_m',k,bm,'p_bronze')
bm=bmesh.new(); ell(bm,V((0,0,-.185)),(.135,.135,.045))
for v in bm.verts: v.co.z+=.018*noise.noise(v.co*22)
new('pail_a',k,bm,'p_ash')
# 灰堆
k=root('ashpile'); bm=bmesh.new()
def pile(u,v): a=u*2*math.pi; r=v*.42*(1+.14*noise.noise(V((math.cos(a),math.sin(a),2)))); return V((math.cos(a)*r,math.sin(a)*r,.15*(1-v)**1.4+.022*noise.noise(V((math.cos(a)*r*9,math.sin(a)*r*9,1)))*(1-v)-.004))
sheet(bm,pile,40,14,2,.5);
uv=bm.loops.layers.uv.verify()
for f in bm.faces:
    for l in f.loops: l[uv].uv=(l.vert.co.x*1.3,l.vert.co.y*1.3)   # 花紋照平面鋪，不要變成放射狀
for v in bm.verts: v.co.z+=.012*noise.noise(v.co*14)
bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=1e-4); new('ashpile_m',k,bm,'p_ash')
# 父子的帳棚：黑羊毛布，前面撐開
k=root('home'); bm=bmesh.new(); L,W,Hh=2.7,1.9,1.95; ps=[(-1.8,0),(0,0),(1.8,0)]
def tent(u,v):
    x=(u-.5)*2*L; q=(v-.5)*2; s=min(1,.35+min(u,1-u)*5); h=Hh*(.86+.14*math.cos(x*math.pi/1.8)**2)*s; front=q<0; edge=1.12 if front else .22
    z=h*(1-abs(q)**1.15)+edge*abs(q)**1.15*(1 if front else 1); return V((x,q*W*(1.15 if front else 1),z-.10*math.sin(abs(q)*math.pi)+.03*noise.noise(V((x*1.3,q*2.5,0)))))
sheet(bm,tent,54,30,5.4,4.4); new('home_c',k,bm,'p_tent')
bm=bmesh.new(); sheet(bm,lambda u,v:V(((u-.5)*2*L*.97,W*.93+.05*math.sin(u*40)+.05*noise.noise(V((u*8,v*3,0))),.02+v*.62)),60,8,5.2,.7); new('home_b',k,bm,'p_tent')
bm=bmesh.new(); rb=bmesh.new()
for x,_ in ps: cyl(bm,V((x,0,0)),V((x,0,Hh-.03)),.035,.028,9); cyl(bm,V((x,-W*1.13,0)),V((x,-W*1.13,1.14)),.028,.022,9); cyl(rb,V((x,-W*1.13,1.12)),V((x*1.05,-W*1.13-1.25,.02)),.008,None,5)
new('home_p',k,bm,'p_wood'); new('home_r',k,rb,'p_rope')
bm=bmesh.new(); sheet(bm,lambda u,v:V(((u-.5)*3.6,(v-.5)*2.4,.012+.008*noise.noise(V((u*9,v*7,0))))),30,20,3.6,2.4); new('home_m',k,bm,'p_mat')
# 小營火：石頭圈和餘燼
k=root('hearth'); bm=bmesh.new()
for i in range(11):
    a=i/11*2*math.pi; g=bmesh.ops.create_icosphere(bm,subdivisions=2,radius=.085,matrix=Matrix.Translation((.33*math.cos(a),.33*math.sin(a),.04))@E3(i*1.3,4,'Z')@Matrix.Diagonal((1.2,.85,.75,1)))
    for v in g['verts']: v.co+=V((noise.noise(v.co*14),noise.noise(v.co*14+V((3,0,0))),noise.noise(v.co*14+V((0,5,0)))))*.03
new('hearth_s',k,bm,'p_stone',False); bm=bmesh.new(); bmesh.ops.create_circle(bm,cap_ends=True,segments=24,radius=.27,matrix=Matrix.Translation((0,0,.02))); new('hearth_a',k,bm,'p_ash')
# 食槽
k=root('trough'); bm=bmesh.new(); cube(bm,V((0,0,.20)),(1.5,.44,.05)); [cube(bm,V((0,s*.21,.32)),(1.5,.04,.26)) for s in (1,-1)]; [cube(bm,V((s*.73,0,.32)),(.04,.42,.26)) for s in (1,-1)]; [cyl(bm,V((sx*.6,sy*.17,0)),V((sx*.6,sy*.17,.2)),.035,None,8) for sx in (1,-1) for sy in (1,-1)]; new('trough_m',k,bm,'p_wood',False)
print('PARTS',sorted(o.name for o in bpy.data.objects if o.type=='EMPTY'),'VERTS',sum(len(o.data.vertices) for o in bpy.data.objects if o.type=='MESH'))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE,'..','raw','props.blend')); bpy.ops.export_scene.gltf(filepath=OUT,export_format='GLB',export_yup=True,export_animations=False); print('DONE',os.path.getsize(OUT)//1024,'KB')
