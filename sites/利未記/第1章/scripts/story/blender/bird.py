# 木雕的斑鳩、嗉子和羽毛、疊好的羊皮 → bird.glb。公尺、面向 -y。dove 的原點在身體正下方（手掌托著的地方）。
import bpy,bmesh,os,math
from mathutils import Vector as V, Matrix, noise
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.normpath(os.path.join(HERE,'..','raw','bird.glb')); R=Matrix.Rotation
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
def mat(n): m=bpy.data.materials.get(n) or bpy.data.materials.new(n); m.use_nodes=True; return m
def root(n,parent=None,at=(0,0,0)): e=bpy.data.objects.new(n,None); sc.collection.objects.link(e); e.parent=parent; e.location=at; return e
def apply(o):
    dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg),depsgraph=dg); o.modifiers.clear(); o.data=me; return o
def new(n,parent,bm,m,vox=0,ratio=.4,off=(0,0,0)):
    bmesh.ops.translate(bm,verts=bm.verts[:],vec=-V(off)); bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]); me=bpy.data.meshes.new(n); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new(n,me); sc.collection.objects.link(o); me.materials.append(mat(m)); o.parent=parent
    if vox:
        k=o.modifiers.new('r','REMESH'); k.mode='VOXEL'; k.voxel_size=vox; k=o.modifiers.new('s','SMOOTH'); k.iterations=3; k=o.modifiers.new('d','DECIMATE'); k.ratio=ratio; apply(o); k=o.modifiers.new('u','SUBSURF'); k.subdivision_type='SIMPLE'; k.levels=1; k=o.modifiers.new('s','SMOOTH'); k.iterations=1; apply(o)
    for p in o.data.polygons: p.use_smooth=True
    return o
def ell(bm,c,r,rot=None,seg=22): bmesh.ops.create_uvsphere(bm,u_segments=seg,v_segments=seg*2//3,radius=1,matrix=Matrix.Translation(V(c))@(rot or Matrix())@Matrix.Diagonal((*r,1)))
def cap(bm,a,b,ra,rb):
    a,b=V(a),V(b); d=b-a; q=V((0,0,1)).rotation_difference(d.normalized()).to_matrix().to_4x4(); bmesh.ops.create_cone(bm,cap_ends=True,segments=18,radius1=ra,radius2=rb,depth=d.length,matrix=Matrix.Translation((a+b)/2)@q); ell(bm,a,(ra,)*3); ell(bm,b,(rb,)*3)
def feather(bm,a,ang,L,w,th=.0028,tilt=0):   # 一根羽毛：扁扁的木片，中間有一道梗；a 是根部
    m=Matrix.Translation(V(a))@R(ang,4,'Z')@R(tilt,4,'Y'); N=9; top=[];bot=[]
    for i in range(N+1):
        t=i/N; hw=w*(.35+.65*min(1,t*3.2))*(1 if t<.78 else math.sqrt(max(0,1-((t-.78)/.22)**2))*.98+.02); y=L*t
        top.append([bm.verts.new(m@V((x*hw,y,z))) for x,z in ((-1,0),(-.12,th*.6),(0,th),(.12,th*.6),(1,0))]); bot.append([bm.verts.new(m@V((x*hw,y,-th*.5))) for x in (-1,0,1)])
    for i in range(N):
        for k in range(4): bm.faces.new((top[i][k],top[i][k+1],top[i+1][k+1],top[i+1][k]))
        for k in range(2): bm.faces.new((bot[i][k+1],bot[i][k],bot[i+1][k],bot[i+1][k+1]))
        bm.faces.new((top[i][0],top[i+1][0],bot[i+1][0],bot[i][0])); bm.faces.new((top[i][4],bot[i][2],bot[i+1][2],top[i+1][4]))
# ---------------------------------------------------------------- 斑鳩
d=root('dove'); Z=.050
bm=bmesh.new(); ell(bm,(0,.005,Z),(.044,.080,.044)); ell(bm,(0,-.045,Z+.012),(.038,.045,.042)); cap(bm,(0,-.060,Z+.030),(0,-.080,Z+.068),.030,.020); cap(bm,(0,.06,Z+.002),(0,.115,Z-.004),.026,.012); new('dove_b',d,bm,'p_dove',.0045,.35)
bm=bmesh.new()
for i in range(7): feather(bm,(0,.085,Z-.002+.0016*abs(i-3)),(i-3)*.10,.120-.006*abs(i-3),.013)
new('dove_t',d,bm,'p_dovew')
h=root('dove_h',d,(0,-.080,Z+.066)); o=(0,-.080,Z+.066)   # 頭可以轉
bm=bmesh.new(); cap(bm,(0,-.078,Z+.058),(0,-.086,Z+.080),.0195,.0215); ell(bm,(0,-.092,Z+.082),(.0195,.024,.0195)); new('dh',h,bm,'p_dove',.0035,.4,o)
bm=bmesh.new(); cap(bm,(0,-.112,Z+.081),(0,-.135,Z+.075),.0058,.0018); new('dk',h,bm,'p_beak',0,0,o)
for s in (1,-1):
    bm=bmesh.new(); ell(bm,(.0168*s,-.098,Z+.087),(.0046,)*3); new('de',h,bm,'p_eye',0,0,o)
    for k in range(3): bm=bmesh.new(); ell(bm,(.0195*s,-.070+.004*k,Z+.058-.006*k),(.004,.009,.0022),R(.5,4,'X')); new('dn',h,bm,'p_band',0,0,o)
    n='l' if s>0 else 'r'; m=lambda b: bmesh.ops.scale(b,vec=(s,1,1),verts=b.verts[:])
    # 收起來的翅膀
    f=root('dove_f'+n,d); bm=bmesh.new(); ell(bm,(.040,-.005,Z+.010),(.013,.062,.030),R(-.12,4,'Z')); m(bm); new('fw',f,bm,'p_dovew',.0045,.4)
    bm=bmesh.new()
    for i in range(6): feather(bm,(.045-.002*i,-.030+.012*i,Z+.020-.007*i+.004),.13+.015*i,.140-.004*i,.0125,tilt=1.15)
    m(bm); new('ff',f,bm,'p_dovew')
    # 張開的翅膀：原點在肩膀，沿 z 轉就是拍翅
    P=V((.030,-.030,Z+.028)); q=root('dove_s'+n,d,(P.x*s,P.y,P.z)); bm=bmesh.new(); cap(bm,P,P+V((.075,-.020,.004)),.014,.010); cap(bm,P+V((.075,-.020,.004)),P+V((.150,.005,.004)),.010,.005); m(bm); new('sa',q,bm,'p_dove',.004,.4,(P.x*s,P.y,P.z))
    bm=bmesh.new()
    for i in range(16): t=i/15; a=P+V((.012+.140*t,-.012*math.sin(t*3.1)+.004,.004-.0012*(i%2))); feather(bm,a,-(.02+1.28*t**1.7),.085+.055*t**.8,.0125)
    m(bm); new('sf',q,bm,'p_dovew',0,0,(P.x*s,P.y,P.z))
    bm=bmesh.new()
    for i in range(11): t=i/10; feather(bm,P+V((.008+.120*t,-.012*math.sin(t*3.1)-.002,.0085)),-(.02+1.0*t**1.7),.045+.012*t,.0115)
    m(bm); new('sc',q,bm,'p_dove',0,0,(P.x*s,P.y,P.z))
    bm=bmesh.new(); cap(bm,(.014*s,.020,Z-.040),(.015*s,.012,Z-.056),.004,.003)
    for a in (-.45,0,.45): cap(bm,(.015*s,.012,Z-.056),(.015*s+math.sin(a)*.022,.012-math.cos(a)*.022,Z-.058),.003,.0015)
    new('foot',d,bm,'p_beak')
# ---------------------------------------------------------------- 嗉子和幾根羽毛
c=root('crop'); bm=bmesh.new(); ell(bm,(0,0,.013),(.021,.017,.013)); cap(bm,(.016,0,.016),(.034,.005,.018),.006,.004); new('crop_b',c,bm,'p_crop',.003,.4)
bm=bmesh.new()
for i,(x,y,a,L) in enumerate(((-.01,.01,.5,.06),(.01,-.005,2.1,.05),(0,.012,-1.2,.055),(-.012,-.01,3.6,.045))): feather(bm,(x,y,.005+.004*i),a,L,.008)
new('crop_f',c,bm,'p_dovew')
c=root('plume'); bm=bmesh.new(); feather(bm,(0,-.03,0),0,.06,.009); new('plume_f',c,bm,'p_dovew')
# ---------------------------------------------------------------- 疊好的羊皮：毛朝外
c=root('fleece'); bm=bmesh.new()
for i in range(3): ell(bm,(.006*(i-1),.004*i,.035+.052*i),(.27-.012*i,.20-.01*i,.036))
k=new('fleece_w',c,bm,'s_wool',.013,.45)
for v in k.data.vertices:
    dd=noise.voronoi(v.co*17)[0]; v.co+=v.normal*.020*((dd[1]-dd[0])*1.4-.5)
k.data.update()
for o in bpy.data.objects:
    if o.type=='MESH' and not o.data.uv_layers: o.data.uv_layers.new(name='UVMap')
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE,'..','raw','bird.blend'))
bpy.ops.export_scene.gltf(filepath=OUT,export_format='GLB',export_yup=True,export_animations=False)
print('DONE',sum(len(o.data.vertices) for o in bpy.data.objects if o.type=='MESH'),os.path.getsize(OUT)//1024,'KB')
