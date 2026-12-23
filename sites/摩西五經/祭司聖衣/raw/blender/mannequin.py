"""衣櫃用的人偶：同一個身體，沒有臉。-- 存成 out/mannequin.blend 並拍一張。"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy,bmesh,math
for o in list(bpy.data.objects): bpy.data.objects.remove(o,do_unlink=True)
import garments as G, shot as S
from garments import L
from mathutils import Vector
import numpy as np
f=G.Fig(); b=f.body; bpy.context.view_layer.update()
me=bpy.data.meshes.new_from_object(b.evaluated_get(bpy.context.evaluated_depsgraph_get())); me.transform(b.matrix_world)
for o in list(bpy.data.objects): bpy.data.objects.remove(o,do_unlink=True)
bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0004)
# 只留身體那一塊（眼睛、口腔裡面的拿掉）
seen=set(); isl=[]
for v in bm.verts:
    if v in seen: continue
    st=[v]; seen.add(v); c=[]
    while st:
        q=st.pop(); c.append(q)
        for e in q.link_edges:
            w=e.other_vert(q)
            if w not in seen: seen.add(w); st.append(w)
    isl.append(c)
isl.sort(key=len,reverse=True); print('ISL',[len(c) for c in isl][:8]); bmesh.ops.delete(bm,geom=[v for c in isl[1:] for v in c],context='VERTS')
# 嘴巴、鼻孔、耳朵裡面看不到的面也拿掉，不然磨平以後會留下一條縫
from mathutils.bvhtree import BVHTree
tz=max(v.co.z for v in bm.verts); hv=[v for v in bm.verts if v.co.z>tz-.24 and abs(v.co.x)<.14]; ax=Vector((0,sum(v.co.y for v in hv)/len(hv),0)); bv=BVHTree.FromBMesh(bm); hid=[]
for v in hv:
    t=Vector((0,ax.y,min(v.co.z,tz-.12))); d=(v.co-t).normalized(); o=t+d*.4; h=bv.ray_cast(o,-d)[3]
    if h is not None and h<(v.co-o).length-.0012: hid.append(v)
print('HIDDEN',len(hid)); bmesh.ops.delete(bm,geom=hid,context='VERTS')
seen=set(); isl=[]
for v in bm.verts:
    if v in seen: continue
    st=[v]; seen.add(v); c=[]
    while st:
        q=st.pop(); c.append(q)
        for e in q.link_edges:
            w=e.other_vert(q)
            if w not in seen: seen.add(w); st.append(w)
    isl.append(c)
isl.sort(key=len,reverse=True); bmesh.ops.delete(bm,geom=[v for c in isl[1:] for v in c],context='VERTS')
bmesh.ops.holes_fill(bm,edges=[e for e in bm.edges if e.is_boundary],sides=0); bmesh.ops.triangulate(bm,faces=[q for q in bm.faces if len(q.verts)>4])
z=max(v.co.z for v in bm.verts); print('TOP',z); bm.verts.ensure_lookup_table()
hd=[v for v in bm.verts if v.co.z>z-.27 and abs(v.co.x)<.14]; P=np.array([tuple(v.co) for v in hd if v.co.z>z-.21]); c=(P.min(0)+P.max(0))/2; r=(P.max(0)-P.min(0))/2; print('HEAD',c.round(3),r.round(3))
# 頭換成光滑的卵形：往橢圓球上靠，脖子以下慢慢放手
rx,ry,rz=.084,.099,.122; cc=Vector((0,c[1],z-rz-.001))
hd=[v for v in hd if v.is_valid]
def egg():
    for v in hd:
        d=v.co-cc; u=max(0,min(1,(v.co.z-(z-.235))/.05)); u=u*u*(3-2*u); n=Vector((d.x/rx,d.y/ry,d.z/rz)); q=cc+Vector((n.x*rx,n.y*ry,n.z*rz))/max(1e-6,n.length); v.co=v.co.lerp(q,u)
def soft(k):
    for _ in range(k): bmesh.ops.smooth_vert(bm,verts=[v for v in bm.verts if v.co.z>z-.30 and abs(v.co.x)<.13],factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
egg(); soft(14); egg(); soft(10); egg(); soft(6)
body=[v for v in bm.verts if .16<v.co.z<1.50 and not (abs(v.co.x)>.30 and v.co.z<1.02)]; V0=sum(e.calc_length() for e in bm.edges)
for _ in range(11): bmesh.ops.smooth_vert(bm,verts=body,factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=False)
bm.normal_update()
for v in body: v.co+=v.normal*.0045
for _ in range(3): bmesh.ops.smooth_vert(bm,verts=[v for v in bm.verts if v.co.z>.12],factor=.4,use_axis_x=True,use_axis_y=True,use_axis_z=True)
bm.normal_update(); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new('body',me); bpy.context.scene.collection.objects.link(o); me.materials.clear(); me.materials.append(L.pbr('wood','#7a5234',.62)); [p.__setattr__('use_smooth',True) for p in me.polygons]
sb=o.modifiers.new('s','SUBSURF'); sb.levels=1; sb.render_levels=1
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(S.OUT,'mannequin.blend')); rig=S.studio()
for a in (0,90,180): S.ortho(rig,a,f'man_{a}',px=760)
