import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy,shot as S
"""近看：-- 檔名 輸出名 角度 cx cy cz 高 px"""
a=sys.argv[sys.argv.index('--')+1:]; bpy.ops.wm.open_mainfile(filepath=os.path.join(S.OUT,a[0]+'.blend')); r=S.studio(); bpy.context.scene.eevee.taa_render_samples=16
for q in a[1:]:
    n,g,x,y,z,h=q.split(','); S.ortho(r,float(g),n,(float(x),float(y),float(z)),float(h),800,1.2)
