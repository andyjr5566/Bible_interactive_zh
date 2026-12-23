import sys,os,time; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy
for o in list(bpy.data.objects): bpy.data.objects.remove(o,do_unlink=True)
import garments as G, shot as S
t=time.time(); f=G.Fig(); M=G.mats(); g=G.gown(f,'ketonet',M['check'],hem=.06,belt=1.12,pleat=.05); print('gown',time.time()-t,len(g.data.vertices))
G.bare(f); r=S.studio(); S.bpy.context.scene.eevee.taa_render_samples=16; [S.ortho(r,a,f't1_{a}',px=800) for a in (0,90,180)]
