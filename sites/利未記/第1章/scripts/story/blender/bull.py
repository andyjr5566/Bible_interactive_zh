# 木雕的公牛：底模是 Quaternius（CC0），把平面的稜線磨圓，加上籠頭。
import bpy,bmesh,os,math,sys
from mathutils import Vector as V, Matrix
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.normpath(os.path.join(HERE,'..','raw','bull.glb'))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(HERE,*['..']*5)+r'/創世記/第6章/public/models/animals/bull.glb')
cow=next(o for o in bpy.data.objects if o.type=='MESH' and o.find_armature()); arm=cow.find_armature()
for o in list(bpy.data.objects):
    if o not in (cow,arm): bpy.data.objects.remove(o)
for a in list(bpy.data.actions):
    if a.name not in ('Idle','Walk','Eat'): bpy.data.actions.remove(a)
if arm.animation_data:
    arm.animation_data.action=None
arm.data.pose_position='REST'; bpy.context.view_layer.update()
bm=bmesh.new(); bm.from_mesh(cow.data); bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=1e-5); print('V',len(bm.verts)); bm.to_mesh(cow.data); bm.free()
if cow.data.has_custom_normals:
    bpy.context.view_layer.objects.active=cow; bpy.ops.mesh.customdata_custom_splitnormals_clear()
mods=[m for m in cow.modifiers if m.type=='ARMATURE']
for m in mods: cow.modifiers.remove(m)
m=cow.modifiers.new('u','SUBSURF'); m.subdivision_type='SIMPLE'; m.levels=2
m=cow.modifiers.new('s','SMOOTH'); m.factor=.5; m.iterations=2
dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(cow.evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg); cow.modifiers.clear(); cow.data=me
names={'Main':'bull_main','Main_Light':'bull_light','Muzzle':'bull_muzzle','Hooves':'bull_hoof','Horns':'bull_horn','Eye_Black':'bull_eye','Eye_White':'bull_main2'}
for m in cow.data.materials: m.name=names.get(m.name.split('.')[0],m.name)
for p in cow.data.polygons: p.use_smooth=True
# 籠頭：量頭在某個切面上的輪廓，繞一圈繩子
W=cow.matrix_world; head=arm.matrix_world@arm.data.bones['Head'].head_local; pts=[W@v.co for v in cow.data.vertices]
print('HEAD',head[:],'nose',min(pts,key=lambda p:p.y)[:],'back top',max((p for p in pts if abs(p.y)<.5),key=lambda p:p.z)[:])
def ring(c,nrm,r,grow=.03):
    nrm=nrm.normalized(); ax=V((1,0,0)); ay=nrm.cross(ax).normalized(); near=[p-c for p in pts if abs((p-c).dot(nrm))<.10 and p.y<-3.2]
    out=[]
    for i in range(48):
        a=i/48*2*math.pi; d=ax*math.cos(a)+ay*math.sin(a); s=max((q.dot(d) for q in near),default=.3); out.append((d,s))
    # 支撐函數 → 外輪廓
    P=[]
    for i,(d,s) in enumerate(out):
        a=i/48*2*math.pi; t=min(sj/max(1e-6,d.dot(dj)) for dj,sj in out if d.dot(dj)>.2); P.append(c+d*(t+grow))
    bm=bmesh.new(); R=[]
    for i,p in enumerate(P):
        t=(P[(i+1)%48]-P[i-1]).normalized(); u=(p-c).normalized(); w=t.cross(u).normalized(); R.append([bm.verts.new(p+u*r*math.cos(g)+w*r*math.sin(g)) for g in [k/8*2*math.pi for k in range(8)]])
    for i in range(48):
        for k in range(8): bm.faces.new((R[i][k],R[i][(k+1)%8],R[(i+1)%48][(k+1)%8],R[(i+1)%48][k]))
    me=bpy.data.meshes.new('h'); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new('h',me); bpy.context.scene.collection.objects.link(o); return o,P
eye=next(i for i,m in enumerate(cow.data.materials) if m.name.startswith('bull_eye')); beads=[]
for s in (1,-1):   # 眼睛：一顆黑色的珠子
    Q=[W@cow.data.vertices[i].co for p in cow.data.polygons if p.material_index==eye for i in p.vertices]; Q=[q for q in Q if q.x*s>0]; c=sum(Q,V())/len(Q); print('EYE',c[:],max((q-c).length for q in Q))
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=20,v_segments=12,radius=.125,matrix=Matrix.Translation(c-V((s*.060,0,0)))); me=bpy.data.meshes.new('e'); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new('e',me); bpy.context.scene.collection.objects.link(o); me.materials.append(cow.data.materials[eye]); beads.append(o)
for p in cow.data.polygons:
    if p.material_index==eye: p.material_index=next(i for i,m in enumerate(cow.data.materials) if m.name.startswith('bull_light'))
rope=bpy.data.materials.new('rope'); rope.use_nodes=True
a,Pa=ring(V((0,-4.62,3.22)),V((0,-.80,-.60)),.040); 
hs=[a,*beads]
for o in hs:
    if o is a: o.data.materials.append(rope)
    g=o.vertex_groups.new(name='Head'); g.add(range(len(o.data.vertices)),1,'REPLACE')
    for p in o.data.polygons: p.use_smooth=True
    o.parent=arm; o.matrix_world=Matrix(); 
bpy.ops.object.select_all(action='DESELECT'); cow.select_set(True); [o.select_set(True) for o in hs]; bpy.context.view_layer.objects.active=cow; bpy.ops.object.join()
m=cow.modifiers.new('a','ARMATURE'); m.object=arm; cow.name='bull_mesh'
arm.data.pose_position='POSE'
print('PART',len(cow.data.vertices),[m.name for m in cow.data.materials])
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE,'..','raw','bull.blend'))
bpy.ops.export_scene.gltf(filepath=OUT,export_format='GLB',export_yup=True,export_animations=True,export_animation_mode='ACTIONS',export_skins=True,export_def_bones=False)
print('DONE',os.path.getsize(OUT)//1024,'KB')
