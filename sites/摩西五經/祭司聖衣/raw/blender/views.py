import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy,shot as S
a=sys.argv[sys.argv.index('--')+1:]; kind=a[0]; px=int(a[1]) if len(a)>1 else 800
bpy.ops.wm.open_mainfile(filepath=os.path.join(S.OUT,kind+'.blend')); r=S.studio(); bpy.context.scene.eevee.taa_render_samples=8
for g in (0,90,180): S.ortho(r,g,f'{kind}_{g}',px=px)
