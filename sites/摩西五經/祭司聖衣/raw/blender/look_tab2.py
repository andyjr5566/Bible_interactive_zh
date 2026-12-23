import bpy,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import shot as S
for o in list(bpy.data.objects): bpy.data.objects.remove(o,do_unlink=True)
bpy.ops.import_scene.gltf(filepath=r'C:\Obsidian\Bible_interactive_zh\sites\出埃及記\第25章\public\models\tabernacle-main.glb')
from mathutils import Vector
R={}
for o in list(bpy.data.objects):
    if o.type!='MESH': continue
    b=[o.matrix_world@Vector(c) for c in o.bound_box]; lo=[min(p[i] for p in b) for i in range(3)]; hi=[max(p[i] for p in b) for i in range(3)]
    if lo[0]<-36 or hi[0]>12 or abs(lo[1])>12: bpy.data.objects.remove(o,do_unlink=True); continue
    k=o.name.split('.')[0]; r=R.setdefault((k,o.data.materials[0].name if o.data.materials else '-'),[0,0,[9e9]*3,[-9e9]*3]); r[0]+=1; r[1]+=len(o.data.polygons)
    for i in range(3): r[2][i]=min(r[2][i],lo[i]); r[3][i]=max(r[3][i],hi[i])
for k,r in sorted(R.items()): print('OB',k,r[0],r[1],[round(x,2) for x in r[2]],[round(x,2) for x in r[3]])
for m in bpy.data.materials: print('MAT',m.name,[n.image.name+str(tuple(n.image.size)) for n in m.node_tree.nodes if n.type=='TEX_IMAGE'])
for o in [o for o in bpy.data.objects if o.type=='MESH']:
    o.data=o.data.copy(); w=o.matrix_world.copy(); o.data.transform(w); o.parent=None; o.matrix_world.identity()
for o in [o for o in bpy.data.objects if o.type!='MESH']: bpy.data.objects.remove(o,do_unlink=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(S.OUT,'tab.blend'))
