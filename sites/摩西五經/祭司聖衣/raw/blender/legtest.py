"""量腿有沒有穿出衣服：每個步伐相位，裙襬高度以上的皮膚點往四周打線，四邊都碰到衣服才算在裡面。"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy,math,numpy as np; import shot as S, walk as Wk
from mathutils.bvhtree import BVHTree; from mathutils import Vector
for k in ('high_w','atone_w'):
    bpy.ops.wm.open_mainfile(filepath=os.path.join(S.OUT,k+'.blend')); hid=[o.name for o in bpy.data.objects if o.hide_render]; W=Wk.Walker(skip=hid)
    print('OBJ',k,[(o.name,len(v),bool(ft)) for o,v,ft in W.o if v[:,2].min()<.5])
    body=[(o,v) for o,v,ft in W.o if ft][0]; o,v=body; m=v[:,2]<.7; print('LEG',np.round(v[m].min(0),3),np.round(v[m].max(0),3))
    gown=[g for g,_,ft in W.o if g.name.startswith('ketonet')][0]
    for i in range(0,24):
        ph=2*math.pi*i/24; W.pose(ph,.140,(0,0,0))
        P=np.empty(len(o.data.vertices)*3); o.data.vertices.foreach_get('co',P); P=P.reshape(-1,3); used=np.zeros(len(P),bool); used[[a for f in o.data.polygons for a in f.vertices]]=True
        G=np.empty(len(gown.data.vertices)*3); gown.data.vertices.foreach_get('co',G); G=G.reshape(-1,3); T=BVHTree.FromPolygons([Vector(q) for q in G],[tuple(f.vertices) for f in gown.data.polygons])
        out=[]; 
        for j in np.where(used&(P[:,2]<.75))[0]:
            p=Vector(P[j]); n=0
            for d in ((1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(.7,.7,0),(-.7,.7,0),(.7,-.7,0),(-.7,-.7,0)):
                n+=T.ray_cast(p,Vector(d),2)[0] is not None
            if n<8 and p.z>.075: out.append((round(p.x,3),round(p.y,3),round(p.z,3),n,round(float(v[j,2]),3)))
        z=[q[2] for q in out]; print('PH',i,'後',sum(q[1]<0 for q in out),'前',sum(q[1]>0 for q in out),'z',(min(z),max(z)) if z else '',sorted(out,key=lambda q:-q[2])[:2],'襬',round(float(G[:,2].min()),3),flush=True)
