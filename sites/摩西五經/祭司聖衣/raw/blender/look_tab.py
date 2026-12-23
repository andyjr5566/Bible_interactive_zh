import bpy,sys,os
for o in list(bpy.data.objects): bpy.data.objects.remove(o,do_unlink=True)
bpy.ops.import_scene.gltf(filepath=r'C:\Obsidian\Bible_interactive_zh\sites\出埃及記\第25章\public\models\tabernacle-main.glb')
from mathutils import Vector
n=0
for o in sorted(bpy.data.objects,key=lambda o:o.name):
    if o.type!='MESH': continue
    b=[o.matrix_world@Vector(c) for c in o.bound_box]; lo=[min(p[i] for p in b) for i in range(3)]; hi=[max(p[i] for p in b) for i in range(3)]; print('OB',o.name[:44],len(o.data.polygons),[round(x,2) for x in lo],[round(x,2) for x in hi],[m.name[:18] for m in o.data.materials][:2]); n+=1
print('OB total',n,len(bpy.data.images),[tuple(i.size) for i in bpy.data.images][:10])
