# 木雕的羊：blender … -P flock.py -- ram|goat|ewe 。自己雕、自己的骨頭，骨頭名字和牛一樣，網頁共用 Bull 的程式。公尺、面向 -y。
# ram 肥尾的公綿羊（捲角、垂耳、厚毛）；ewe 母綿羊（沒有角、身形小一點、肥尾巴更寬）；goat 公山羊（往後彎的長角、鬍子、短毛）
import bpy,bmesh,os,math,sys
from mathutils import Vector as V, Matrix, noise, Quaternion as Q
K=sys.argv[-1]; EWE=K=='ewe'; RAM=K in ('ram','ewe'); HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.normpath(os.path.join(HERE,'..','raw',K+'.glb'))
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
def ss(a,b,x): t=max(0,min(1,(x-a)/(b-a))); return t*t*(3-2*t)
def ell(bm,c,r,rot=None,seg=28): bmesh.ops.create_uvsphere(bm,u_segments=seg,v_segments=seg*2//3,radius=1,matrix=Matrix.Translation(V(c))@(rot or Matrix())@Matrix.Diagonal((*r,1)))
def cap(bm,a,b,ra,rb,seg=18):
    a,b=V(a),V(b); d=b-a; q=V((0,0,1)).rotation_difference(d.normalized()).to_matrix().to_4x4(); bmesh.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=ra,radius2=rb,depth=d.length,matrix=Matrix.Translation((a+b)/2)@q); ell(bm,a,(ra,)*3,seg=seg); ell(bm,b,(rb,)*3,seg=seg)
def apply(o):
    dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg),depsgraph=dg); o.modifiers.clear(); o.data=me; return o
def mat(n): m=bpy.data.materials.get(n) or bpy.data.materials.new(n); m.use_nodes=True; return m
PARTS=[]
def obj(n,bm,m,weights):
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]); me=bpy.data.meshes.new(n); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new(n,me); sc.collection.objects.link(o); me.materials.append(mat(m)); o['w']=1; PARTS.append((o,weights)); return o
def carve(o,vox,ratio,soften=2,wool=0):
    m=o.modifiers.new('r','REMESH'); m.mode='VOXEL'; m.voxel_size=vox; m=o.modifiers.new('s','SMOOTH'); m.iterations=4; apply(o)
    if wool:   # 毛：一撮一撮刻出來的小圓丘
        for v in o.data.vertices:
            p=v.co*17+V((noise.noise(v.co*9),noise.noise(v.co*9+V((7,0,0))),0))*.6; d=noise.voronoi(p)[0]; k=ss(-.02,.16,v.co.z-.36); v.co+=v.normal*wool*((d[1]-d[0])*1.5-.55)*(.45+.55*k)
        o.data.update(); m=o.modifiers.new('d','DECIMATE'); m.ratio=ratio; m=o.modifiers.new('s','SMOOTH'); m.iterations=1; m.factor=.4; apply(o)
    else:
        m=o.modifiers.new('d','DECIMATE'); m.ratio=ratio; apply(o); m=o.modifiers.new('u','SUBSURF'); m.subdivision_type='SIMPLE'; m.levels=1; m=o.modifiers.new('s','SMOOTH'); m.iterations=soften; apply(o)
    return o
# ---------------------------------------------------------------- 骨頭
N1,N2,HD=V((0,-.34,.66)),V((0,-.45,.78)),V((0,-.565,.90)); fx,hx=.095,.10
FS,FK,FF=V((fx,-.27,.52)),V((fx,-.265,.275)),V((fx,-.275,.0)); BS,BK,BH,BF=V((hx,.27,.55)),V((hx,.20,.37)),V((hx,.335,.235)),V((hx,.305,.0))
B=[('Body',(0,.30,.62),None),('Torso',(0,.10,.62),'Body'),('Neck1',N1,'Torso'),('Neck2',N2,'Neck1'),('Head',HD,'Neck2'),('Tail1',(0,.43,.66),'Body')]
for s,n in ((1,'L'),(-1,'R')):
    f=lambda p: V((p.x*s,p.y,p.z)); B+=[('FrontShoulder.'+n,f(FS),'Torso'),('FrontUpperLeg.'+n,f(FS-V((0,0,.05))),'FrontShoulder.'+n),('FrontLowerLeg.'+n,f(FK),'FrontUpperLeg.'+n),('BackShoulder.'+n,f(BS),'Body'),('BackUpperLeg.'+n,f(BK),'BackShoulder.'+n),('BackLowerLeg.'+n,f(BH),'BackUpperLeg.'+n)]
A=bpy.data.armatures.new('arm'); arm=bpy.data.objects.new('arm',A); sc.collection.objects.link(arm); bpy.context.view_layer.objects.active=arm; bpy.ops.object.mode_set(mode='EDIT')
for n,p,par in B:
    e=A.edit_bones.new(n); e.head=V(p); e.tail=V(p)+V((0,0,.08)); e.parent=A.edit_bones.get(par) if par else None
bpy.ops.object.mode_set(mode='OBJECT')
# ---------------------------------------------------------------- 身體
def body_w(p):
    w={}; t1=ss(N1.y+.10,N1.y-.05,p.y+(.66-p.z)*.25) ; t2=ss(.72,.84,p.z)*t1; t3=ss(-.50,-.60,p.y)*t1; b=ss(-.02,.22,p.y)
    w['Torso']=(1-t1)*(1-b); w['Body']=(1-t1)*b; w['Neck1']=t1*(1-t2); w['Neck2']=t1*t2*(1-t3); w['Head']=t1*t2*t3; return w
def one(n): return lambda p:{n:1}
W=.030 if RAM else .004; bm=bmesh.new(); g=1.0 if RAM else .80
ell(bm,(0,.02,.595),(.195*g,.36,.200*g)); ell(bm,(0,-.25,.60),(.165*g,.19,.19*g)); ell(bm,(0,.27,.60),(.190*g,.19,.200*g)); cap(bm,(0,-.30,.66),(0,-.47,.80),.135*g,.095*g); cap(bm,(0,-.46,.79),(0,-.555,.885),.095*g,.070*g)
for s in (1,-1): ell(bm,(.105*g*s,.26,.49),(.082 if RAM else .062,.13,.13)); ell(bm,(.10*g*s,-.27,.50),(.065,.09,.12))
o=obj('body',bm,'s_wool' if RAM else 's_coat',body_w); carve(o,.012 if RAM else .014,.55 if RAM else .22,wool=.030 if RAM else 0)
# 尾巴
bm=bmesh.new()
if EWE: ell(bm,(-.055,.445,.50),(.092,.066,.165)); ell(bm,(.055,.445,.50),(.092,.066,.165)); ell(bm,(0,.450,.56),(.110,.060,.110)); ell(bm,(0,.480,.345),(.034,.028,.055))   # 兩瓣，寬寬垂著
elif RAM: ell(bm,(0,.440,.51),(.105,.065,.150)); ell(bm,(0,.470,.39),(.045,.035,.060))
else: cap(bm,(0,.42,.68),(0,.50,.755),.030,.012)
o=obj('tail',bm,'s_wool' if RAM else 's_coat',one('Tail1')); carve(o,.011,.6 if RAM else .4,wool=.022 if RAM else 0)
# ---------------------------------------------------------------- 頭
bm=bmesh.new(); ell(bm,(0,-.61,.925),(.062,.085,.068)); cap(bm,(0,-.635,.913),(0,-.728,.848),.060,.043); ell(bm,(0,-.748,.838),(.041,.034,.037))
for s in (1,-1): ell(bm,(.030*s,-.655,.957),(.020,.030,.015))
o=obj('head',bm,'s_face',one('Head')); carve(o,.0085,.28)
for s in (1,-1):   # 耳朵：兩種都往下垂
    bm=bmesh.new(); L=.150 if not RAM else .115; r=Matrix.Rotation(s*(1.05 if not RAM else .75),4,'Y')@Matrix.Rotation(-s*.25,4,'Z'); ell(bm,V((.052*s,-.590,.930))+r.to_3x3()@V((s*L*.5,0,0)),(L*.55,.033,.011),r); o=obj('ear',bm,'s_face',one('Head')); carve(o,.006,.4)
    bm=bmesh.new(); ell(bm,(.0485*s,-.668,.940),(.0135,)*3); obj('eye',bm,'s_eye',one('Head'))
    bm=bmesh.new(); ell(bm,(.020*s,-.769,.850),(.006,.006,.004)); obj('nose',bm,'s_dark',one('Head'))
bm=bmesh.new(); ell(bm,(0,-.768,.815),(.028,.018,.006)); obj('mouth',bm,'s_dark',one('Head'))
if RAM:
    bm=bmesh.new(); ell(bm,(0,-.592,.985),(.055,.060,.030)); o=obj('cap',bm,'s_wool',one('Head')); carve(o,.009,.6,wool=.016)
else:
    bm=bmesh.new(); cap(bm,(0,-.715,.808),(0,-.705,.705),.021,.005); o=obj('beard',bm,'s_coat',one('Head')); carve(o,.006,.5)
# 角：一節一節
def tube(P,R,ridge,n=14):
    bm=bmesh.new(); prev=None; M=len(P)
    for i,(p,r) in enumerate(zip(P,R)):
        t=(P[min(i+1,M-1)]-P[max(i-1,0)]).normalized(); a=t.cross(V((0,0,1)) if abs(t.z)<.9 else V((1,0,0))).normalized(); b=t.cross(a); r*=1+ridge*(math.sin(i*1.25)*.5)
        ring=[bm.verts.new(p+a*r*math.cos(q)+b*r*math.sin(q)*.8) for q in [k/n*2*math.pi for k in range(n)]]
        if prev: [bm.faces.new((prev[k],prev[(k+1)%n],ring[(k+1)%n],ring[k])) for k in range(n)]
        else: bm.faces.new(ring[::-1])
        prev=ring
    bm.faces.new(prev); return bm
for s in (1,-1) if not EWE else ():
    P=[];R=[]; M=64
    for i in range(M+1):
        t=i/M
        if RAM: a=-.6+t*5.3; rr=.082*(1-.45*t); c=V((s*(.048+.085*t),-.585,.945)); P.append(c+V((0,math.sin(a)*rr*.95+.035,math.cos(a)*rr))); R.append(.027*(1-t)**.75+.004)
        else: P.append(V((s*(.026+.10*t+.03*math.sin(t*3)),-.600+.27*t**1.35,.975+.25*math.sin(t*1.75)))); R.append(.019*(1-t)**.7+.003)
    obj('horn',tube(P,R,.16),'s_horn',one('Head'))
# ---------------------------------------------------------------- 腿
for s,n in ((1,'L'),(-1,'R')):
    f=lambda p: V((p.x*s,p.y,p.z))
    def wf(p,n=n): k=ss(FK.z+.03,FK.z-.03,p.z); u=ss(.44,.50,p.z); return {'FrontLowerLeg.'+n:k,'FrontUpperLeg.'+n:(1-k)*(1-u),'FrontShoulder.'+n:(1-k)*u}
    def wb(p,n=n): k=ss(.255,.205,p.z); u=ss(.33,.41,p.z+(p.y-.25)*.4); return {'BackLowerLeg.'+n:k,'BackUpperLeg.'+n:(1-k)*(1-u),'BackShoulder.'+n:(1-k)*u}
    m='s_face' if RAM else 's_coat'
    bm=bmesh.new(); cap(bm,f(FS),f(FK),.050,.027); ell(bm,f(FK),(.029,.030,.034)); cap(bm,f(FK),f(FF+V((0,0,.055))),.024,.019); ell(bm,f(FF+V((0,-.004,.055))),(.024,.026,.022)); o=obj('fl',bm,m,wf); carve(o,.009,.35)
    bm=bmesh.new(); cap(bm,f(BS-(V((.03,0,.02)) if RAM else V())),f(BK),.055 if RAM else .075,.044 if RAM else .050); cap(bm,f(BK),f(BH),.046,.024); ell(bm,f(BH),(.024,.031,.032)); cap(bm,f(BH),f(BF+V((0,0,.055))),.022,.019); ell(bm,f(BF+V((0,-.004,.055))),(.024,.026,.022)); o=obj('bl',bm,m,wb); carve(o,.009,.35)
    for c,w in ((FF,wf),(BF,wb)):
        for q in (1,-1): bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=14,radius1=.0165,radius2=.012,depth=.044,matrix=Matrix.Translation(f(c)+V((q*.0125,-.010,.022)))@Matrix.Diagonal((.85,1.5,1,1))); obj('hoof',bm,'s_dark',w)
# 脖子上的繩圈
bm=bmesh.new(); c=V((0,-.470,.790)); nrm=V((0,-.62,.78)).normalized(); ax=V((1,0,0)); ay=nrm.cross(ax); prev=first=None; r=.098 if RAM else .081
for i in range(41):
    a=i/40*2*math.pi; u=ax*math.cos(a)+ay*math.sin(a); p=c+u*r; ring=[bm.verts.new(p+u*.008*math.cos(q)+nrm*.008*math.sin(q)) for q in [k/8*2*math.pi for k in range(8)]]
    if prev: [bm.faces.new((prev[k],prev[(k+1)%8],ring[(k+1)%8],ring[k])) for k in range(8)]
    prev=ring
obj('loop',bm,'rope',one('Neck2'))
# ---------------------------------------------------------------- 合起來
print('PART',[(o.name,len(o.data.vertices)) for o,_ in PARTS])
for o,wf in PARTS:
    G={}
    for v in o.data.vertices:
        for n,k in wf(o.matrix_world@v.co).items():
            if k>.001: (G.get(n) or G.setdefault(n,o.vertex_groups.new(name=n))).add([v.index],k,'REPLACE')
    for p in o.data.polygons: p.use_smooth=True
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o,_ in PARTS]; bpy.context.view_layer.objects.active=PARTS[0][0]; bpy.ops.object.join(); me=bpy.context.view_layer.objects.active; me.name=K+'_mesh'; me.parent=arm; m=me.modifiers.new('a','ARMATURE'); m.object=arm
# ---------------------------------------------------------------- 走路、站著（骨頭都是直立的，繞 x 轉）
for pb in arm.pose.bones: pb.rotation_mode='XYZ'
def key(act,F,fn):
    a=bpy.data.actions.new(act); arm.animation_data_create(); arm.animation_data.action=a
    for f in range(0,F+1):
        P=fn(f/F)
        for pb in arm.pose.bones: r=P.get(pb.name,(0,0,0)); pb.rotation_euler=r; pb.keyframe_insert('rotation_euler',frame=f)
        b=arm.pose.bones['Body']; b.location=P.get('loc',(0,0,0)); b.keyframe_insert('location',frame=f)
    a.use_fake_user=True; return a
AMP=.36
def leg(p):   # p 0～.62 踩在地上往後推，之後提起來往前
    p%=1
    if p<.62: return AMP*(1-2*p/.62),0
    q=(p-.62)/.38; return -AMP+2*AMP*ss(0,1,q),math.sin(q*math.pi)
def walk(u):
    P={}
    for n,o,fr in (('L',0,0),('L',.25,1),('R',.5,0),('R',.75,1)):
        a,l=leg(u+1-o)
        if fr: P['FrontShoulder.'+n]=(-a-.20*l,0,0); P['FrontLowerLeg.'+n]=(-0+.85*l,0,0)
        else: P['BackShoulder.'+n]=(-a*.95-.22*l,0,0); P['BackUpperLeg.'+n]=(.35*l,0,0); P['BackLowerLeg.'+n]=(-.30*l,0,0)
    P['loc']=(0,-.004+.006*math.cos(u*4*math.pi),0) ; P['Neck1']=(.035*math.sin(u*4*math.pi),0,0); P['Head']=(-.03*math.sin(u*4*math.pi),0,0); P['Tail1']=(0,.10*math.sin(u*2*math.pi),0); P['Torso']=(0,.02*math.sin(u*2*math.pi),0); return P
def idle(u): s=math.sin(u*2*math.pi); return {'Neck1':(.02*s,0,0),'Head':(.03*math.sin(u*4*math.pi),0,.04*s),'Tail1':(0,.12*math.sin(u*6*math.pi)*ss(.3,.5,u)*ss(.8,.6,u),0)}
key('Walk',24,walk); key('Idle',80,idle); arm.animation_data.action=None
for pb in arm.pose.bones: pb.rotation_euler=(0,0,0); pb.location=(0,0,0)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE,'..','raw',K+'.blend'))
bpy.ops.export_scene.gltf(filepath=OUT,export_format='GLB',export_yup=True,export_animations=True,export_animation_mode='ACTIONS',export_skins=True,export_def_bones=False)
print('DONE',len(me.data.vertices),os.path.getsize(OUT)//1024,'KB')
