import sys,os,math,time
R=r'C:\Obsidian\Bible_interactive_zh'
sys.path.insert(0,os.path.join(R,'sites','約書亞記','第24章','scripts','blender'))
import bpy
t=time.time()
import epic_lib as L, epic_chars as C
bpy.ops.wm.read_factory_settings(use_empty=True)
ch=C.load_character('male','Dark',arm_drop=70,elbow=14)
for k,(a,b) in ch['key'].items(): print('KEY',k,[round(x,3) for x in a],[round(x,3) for x in b])
b=ch['body']; zs=[v.co.z for v in b.data.vertices]; print('H',min(zs),max(zs),len(zs),'objs',[o.name for o in bpy.data.objects])
pts=C.torso_points(b)
for z in (0.1,0.3,0.5,0.7,0.85,0.95,1.05,1.15,1.25,1.35,1.45,1.5,1.55): print('SL',z,C.slice_ellipse(pts,z))
print('SEC',round(time.time()-t,1))
