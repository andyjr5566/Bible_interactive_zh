import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy,shot as S,pieces as P
bpy.ops.wm.open_mainfile(filepath=os.path.join(S.OUT,'robe.blend')); bpy.context.view_layer.update()
me=list(bpy.data.collections['外袍'].objects); print(me,len(me[0].data.vertices)); l=P.Layer(*me)
for z in (.3,.8,1.0,1.1,1.165,1.2,1.3,1.4): print(z,l.front(0,z),l.front(.05,z),l.front(0,z,True),l.r(1.57,z),l.r(0,z))
r=S.studio(); bpy.context.scene.eevee.taa_render_samples=16
for g in (0,90,180): S.ortho(r,g,f'robe_{g}',px=700)
