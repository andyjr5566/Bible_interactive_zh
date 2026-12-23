"""配件：腰帶、褲子、頭巾、冠冕、金牌、鈴鐺石榴、以弗得、胸牌。"""
import bpy,bmesh,math,random,os
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
import garments as G
from garments import L,C,np,smooth,thick,ribbon,tube,SPAN
FONT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','fonts','NotoSansPhoenician-Regular.ttf')
HEB='אבגדהוזחטיכלמנסעפצקרשת'; FIN=dict(zip('ךםןףץ','כמנפצ'))
def paleo(t):
    """希伯來字母換成同一組字母的古體，並排成由右往左。"""
    return ''.join(' ' if c==' ' else chr(0x10900+HEB.index(FIN.get(c,c))) for c in t)[::-1]
TRIBES=[('流便','ראובן'),('西緬','שמעון'),('利未','לוי'),('猶大','יהודה'),('但','דן'),('拿弗他利','נפתלי'),('迦得','גד'),('亞設','אשר'),('以薩迦','יששכר'),('西布倫','זבולן'),('約瑟','יוסף'),('便雅憫','בנימן')]
# 顏色照 Ayil 2024；第六顆證據不足
STONES=[('紅寶石','#8e2314'),('紅璧璽','#7d8a3a'),('紅玉','#3f6b49'),('綠寶石','#3fa39a'),('藍寶石','#20398c'),('金鋼石','#4a1430'),('紫瑪瑙','#6fb3a3'),('白瑪瑙','#b08a68'),('紫晶','#7e2a1d'),('水蒼玉','#c47a1e'),('紅瑪瑙','#2b1a18'),('碧玉','#8fa9bd')]
def add(name,me,*mats):
    ob=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(ob); [me.materials.append(m) for m in mats]; return ob
class Layer:
    """一件衣服的外表面，拿來讓下一件貼上去。"""
    def __init__(s,*obs,skip=None):
        V=[];F=[]; s.objs=obs
        dg=bpy.context.evaluated_depsgraph_get()
        for o in obs:
            e=o.evaluated_get(dg); me=e.to_mesh(); k=len(V); V+=[o.matrix_world@v.co for v in me.vertices]; ul=me.uv_layers.get('uv')
            for p in me.polygons:
                if ul and ul.data[p.loop_start].uv.y>1.9: continue
                if skip and skip(p.center): continue
                F.append(tuple(k+i for i in p.vertices))
            e.to_mesh_clear()
        s.t=BVHTree.FromPolygons(V,F)
    def front(s,x,z,back=False):
        for e in (.0007,-.0011,.0031):
            h=s.t.ray_cast(Vector((x+e,-.8 if back else .8,z+e)),Vector((0,1 if back else -1,0)),1.2)
            if h[0]: return h[0].y
    def r(s,a,z,cy=-.02,default=None):
        d=Vector((math.cos(a),math.sin(a),0)); h=s.t.ray_cast(Vector((0,cy,z))+d*1.2,-d,1.19)
        return (Vector((h[0].x,h[0].y-cy)).length) if h[0] else default
    def grid(s,A,Z,cy=-.02,sm=2,wrap=False):
        g=np.array([[s.r(a,z,cy) or np.nan for a in A] for z in Z],float)
        for i in range(len(Z)):
            row=g[i]; ok=~np.isnan(row)
            if ok.any(): row[~ok]=np.interp(np.arange(len(A))[~ok],np.arange(len(A))[ok],row[ok])
            else: row[:]=0
        for i in range(1,len(Z)):
            if g[i].max()<=0: g[i]=g[i-1]
        for i in range(len(Z)-2,-1,-1):
            if g[i].max()<=0: g[i]=g[i+1]
        n=np.maximum(g,np.maximum(np.roll(g,1,1),np.roll(g,-1,1)))
        for _ in range(sm):
            p=np.pad(n,((1,1),(1,1)),'edge')
            if wrap: p[1:-1,0]=n[:,-1]; p[1:-1,-1]=n[:,0]
            n=(p[1:-1,1:-1]*2+p[:-2,1:-1]+p[2:,1:-1]+p[1:-1,:-2]+p[1:-1,2:])/6
        return n
def sheet(name,mat,A,Z,Rr,cy=-.02,t=.004,wrap=False,ufun=None):
    V=[];UV=[];F=[]; n=len(A)
    for i,z in enumerate(Z):
        for j,a in enumerate(A): V.append((Rr[i][j]*math.cos(a),cy+Rr[i][j]*math.sin(a),z)); UV.append((a*.17,z) if not ufun else ufun(a,z))
    for i in range(len(Z)-1):
        for j in range(n if wrap else n-1): k=(j+1)%n; F.append((i*n+j,i*n+k,(i+1)*n+k,(i+1)*n+j))
    me=bpy.data.meshes.new(name); me.from_pydata(V,[],F); me.update(); ul=me.uv_layers.new(name='uv')
    for p in me.polygons:
        us=[UV[i] for i in p.vertices]; mx=max(u[0] for u in us)
        for li,u in zip(p.loop_indices,us): ul.data[li].uv=(u[0]+(2*math.pi*.17 if wrap and mx-u[0]>.5 else 0),u[1])
    bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    f0=max(bm.faces,key=lambda q:abs(q.normal.y)); c=f0.calc_center_median()
    if f0.normal.dot(Vector((c.x,c.y-cy,0)))<0: bmesh.ops.reverse_faces(bm,faces=bm.faces)
    bm.to_mesh(me); bm.free(); ob=add(name,me,mat); thick(ob,t); return smooth(ob)

FRONT=math.pi/2
def girdle(lay,name,mat,z,w,turns=1,off=.004,t=.003,bump=.0018):
    """貼著衣服繞圈。turns 圈，每圈略高低不同。"""
    obs=[]; A=np.linspace(0,2*math.pi,161)[:-1]
    for i in range(turns):
        dz=[0,.006,-.005,.003][i%4]; Z=np.linspace(z-w/2+dz,z+w/2+dz,9); R=lay.grid(A,Z,wrap=True,sm=5); R=np.tile(R.max(0),(9,1))*.5+R*.5+off+i*t
        R+=bump*np.sin(np.linspace(0,math.pi*3,9))[:,None]
        obs.append(sheet(f'{name}_{i}',mat,A,Z,R,wrap=True,t=t,ufun=lambda a,zz,z0=z-w/2+dz:(a*.17,zz-z0)))
    return obs
def drape(lay,name,mat,x,z0,z1,w,off=.008,t=.003,n=60,wav=.006,seed=0,cy=-.02):
    """從 z0 垂到 z1 的帶尾，貼著衣服前面。"""
    P=[];sd=[]
    for i in range(n):
        u=i/(n-1); z=z0+(z1-z0)*u; xx=x+wav*math.sin(u*5+seed); y=-1
        for dx in (-w/2,0,w/2):
            a=math.atan2(.16,xx+dx); h=lay.t.ray_cast(Vector((xx+dx,.6,z)),Vector((0,-1,0)),.7)
            if h[0]: y=max(y,h[0].y)
        if y<0: y=P[-1][1]-off if P else .1
        P.append([xx,y+off,z]); tw=.35*math.sin(u*4+seed*2); sd.append(Vector((math.cos(tw),math.sin(tw)*.4,0)).normalized())
    Y=np.array([p[1] for p in P]); 
    for _ in range(4): Y[1:-1]=np.maximum(Y[1:-1],(Y[:-2]+Y[2:])/2); Y[1:-1]=(Y[:-2]+2*Y[1:-1]+Y[2:])/4
    for p,y in zip(P,Y): p[1]=y
    return ribbon(name,mat,P,w,side=sd,t=t)
def knot(mat,c,r=.022,seed=1,fl=.7):
    """結：一條同樣的帶子橫繞過去，把兩條尾端收住。"""
    V=[];UV=[];F=[]; n=40;m=20; rnd=random.Random(seed); q=rnd.uniform(0,6)
    for i in range(m+1):
        v=-math.pi/2+math.pi*i/m
        for j in range(n):
            a=2*math.pi*j/n; sg=lambda x,e:math.copysign(abs(x)**e,x); f=1+.07*math.sin(v*7+math.sin(a+q)*1.2)+.03*math.sin(a*3+q)
            V.append((c[0]+r*1.05*f*sg(math.cos(v),.55)*math.cos(a),c[1]+r*.62*fl*1.4*f*sg(math.cos(v),.55)*math.sin(a),c[2]+r*.98*sg(math.sin(v),.8)*(1+.05*math.sin(a*2+q)))); UV.append((a*r,(i/m)*r*2.6))
    for i in range(m):
        for j in range(n): k=(j+1)%n; F.append((i*n+j,i*n+k,(i+1)*n+k,(i+1)*n+j))
    me=bpy.data.meshes.new('knot'); me.from_pydata(V,[],F); me.update(); ul=me.uv_layers.new(name='uv')
    for pl in me.polygons:
        us=[UV[i] for i in pl.vertices]; mx=max(u[0] for u in us)
        for li,u in zip(pl.loop_indices,us): ul.data[li].uv=(u[0]+(2*math.pi*r if mx-u[0]>math.pi*r else 0),u[1])
    return smooth(add('knot',me,mat))
def loops(ob,ok):
    """衣服上一圈一圈的邊，依序排好。"""
    dg=bpy.context.evaluated_depsgraph_get(); me=ob.evaluated_get(dg).to_mesh(); bm=bmesh.new(); bm.from_mesh(me); E={}; out=[]
    for e in bm.edges:
        if e.is_boundary:
            for v in e.verts: E.setdefault(v.index,[]).append(e.other_vert(v).index)
    co={i:bm.verts[i].co.copy() for i in E} if not bm.verts.ensure_lookup_table() else 0; bm.free(); left=set(E)
    while left:
        a=min(left); L_=[a]; left.discard(a)
        while True:
            n=[q for q in E[L_[-1]] if q in left]
            if not n: break
            L_.append(n[0]); left.discard(n[0])
        P=[co[i] for i in L_]
        if len(P)>20 and sum(ok(q) for q in P)>len(P)*.8: out.append(P)
    return sorted(out,key=len,reverse=True)
def arm_edge(ob,mat,r=.0021):
    """袖口收邊。"""
    o=[]
    for P in loops(ob,lambda q:q.z>1.18 and abs(q.x)>.10)[:2]:
        n=len(P)
        for _ in range(8): P=[(P[i-1]+2*P[i]+P[(i+1)%n])/4 for i in range(n)]
        o.append(tube('armedge',P+P[:2],[r]*(n+2),mat,seg=8))
    return o
def trousers(f,mat,cord,top=1.055,bot=.575):
    """短褲：腰到大腿，有繫帶，前後不開口。"""
    P=np.array([tuple(v.co) for v in f.body.data.vertices]); parts=[]; sg=48
    def leg(z,sx):
        q=P[(np.abs(P[:,2]-z)<.02)&(P[:,0]*sx>0)&(np.abs(P[:,0])<.20)]; return (q[:,0].min()+q[:,0].max())/2,(q[:,1].min()+q[:,1].max())/2,np.ptp(q[:,0])/2,np.ptp(q[:,1])/2
    def solid(rings):
        V=[v for r in rings for v in r]; n=len(rings); k=len(rings[0]); F=[tuple(range(k))]+[(i*k+j,(i+1)*k+j,(i+1)*k+(j+1)%k,i*k+(j+1)%k) for i in range(n-1) for j in range(k)]+[tuple(range((n-1)*k,n*k))[::-1]]; me=bpy.data.meshes.new('t'); me.from_pydata(V,[],F); parts.append(me)
    A=[2*math.pi*j/sg for j in range(sg)]
    for sx in (-1,1):
        rg=[]
        for z in np.linspace(.90,bot-.02,34):
            cx,cy,rx,ry=leg(min(z,.80),sx); t=(.90-z)/.33; m=.014+.016*t; f_=lambda a:1+.045*t*math.sin(a*6+sx); rg.append([(cx+(rx+m)*f_(a)*math.cos(a),cy+(ry+m)*f_(a)*math.sin(a),z) for a in A])
        solid(rg)
    rg=[]
    for z in np.linspace(top+.02,.80,30):
        cx,cy,rx,ry=f.prof(max(z,.93)); w=.011+.012*min(1,(top-z)/.06 if z<top else 0); g=1 if z>.90 else 1-.55*((.90-z)/.10)**1.5; rg.append([(cx+(rx+w)*g*(1+.012*math.sin(a*16))*math.cos(a),cy+(ry+w)*g*(1+.012*math.sin(a*16))*math.sin(a),z) for a in A])
    solid(rg); bm=bmesh.new()
    for me in parts: bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new('褲子'); bm.to_mesh(me); bm.free(); o=add('trousers',me); r=o.modifiers.new('r','REMESH'); r.mode='VOXEL'; r.voxel_size=.009; q=o.modifiers.new('s','SMOOTH'); q.iterations=5; me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data=me
    bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.delete(bm,geom=[q for q in bm.faces if q.calc_center_median().z>top or q.calc_center_median().z<bot],context='FACES')
    for v in bm.verts:
        if v.is_boundary: v.co.z=top if v.co.z>.8 else bot
    vg=o.vertex_groups.new(name='pin'); bm.verts.index_update(); W=[(v.index,min(1,max(0,(v.co.z-(top-.05))/.03))) for v in bm.verts]; bm.to_mesh(me); bm.free()
    for i,w in W:
        if w>0: vg.add([i],w,'REPLACE')
    me.materials.append(mat); C.make_collider(f.body,.004); b=C.run_cloth(o,14,pin_group='pin',mass=.3,bending=9,quality=5,dist_min=.005,wind=0); bpy.data.objects.remove(o,do_unlink=True); b.name='trousers'; thick(b,.002); q=b.modifiers.new('ss','SUBSURF'); q.levels=1; q.render_levels=1; smooth(b)
    lay=Layer(b); Aq=np.linspace(0,2*math.pi,97); zc=top-.018; R_=[(lay.r(a,zc) or .15)+.003 for a in Aq]; out=[b]+rope('cord',[Vector((r*math.cos(a),-.02+r*math.sin(a),zc)) for a,r in zip(Aq,R_)],.0032,cord,twist=300)
    y=lay.front(0,zc)+.006; out.append(knot(cord,(0,y+.002,zc),.009))
    for sx,ln in ((-1,.16),(1,.13)): out+=rope('cordend',[Vector((sx*(.004+.016*u+.004*math.sin(u*6)),max(y,(lay.front(sx*.02,zc-ln*u) or y)+.006),zc-ln*u)) for u in np.linspace(0,1,40)],.0032,cord,twist=300)
    for sx in (-1,1): out+=rope('bow',[Vector((sx*(.004+.030*math.sin(math.pi*u)),y+.004+.004*math.sin(math.pi*u),zc-.002+.013*math.sin(2*math.pi*u)-.010*math.sin(math.pi*u))) for u in np.linspace(0,1,40)],.0030,cord,twist=300)
    return out
def neck_edge(ob,mat,zmin=1.38,r=.0032):
    """領口織出的邊：沿著領口擰一圈。"""
    P=loops(ob,lambda q:q.z>zmin and abs(q.x)<.125)[0]
    n=len(P)
    for _ in range(6): P=[(P[i-1]+2*P[i]+P[(i+1)%n])/4 for i in range(n)]
    Q=[]
    for i in range(n): Q+=[P[i].lerp(P[(i+1)%n],k/4) for k in range(4)]
    return [rope('neckedge',[q+Vector((0,0,0.001-k*.0026))+Vector((q.x,q.y+.04,0)).normalized()*(.0014+k*.0023) for q in Q+Q[:2]],r*.62,mat,strands=3,twist=700,seg=5) for k in range(5)]
def sash(lay,mat,z=1.245,end=.10,turns=3,w=.074,kn=None):
    o=girdle(lay,'sash',mat,z,w,turns); fy=lay.front(0,z)+.018
    o.append(knot(mat,(0.003,fy+.006,z),.029)); o+= [drape(lay,'sashend',mat,-.028,z-.015,end,w*.86,seed=1),drape(lay,'sashend2',mat,.034,z-.015,end+.035,w*.86,seed=2.3,off=.012)]
    return o

def hem_loop(ob,n,z0):
    """衣服下襬那一圈的點，平均取 n 個。"""
    dg=bpy.context.evaluated_depsgraph_get(); me=ob.evaluated_get(dg).to_mesh(); bm=bmesh.new(); bm.from_mesh(me)
    P=sorted([v.co.copy() for v in bm.verts if v.is_boundary and v.co.z<z0+.12],key=lambda p:math.atan2(p.y+.02,p.x)); bm.free(); P.append(P[0].copy()); d=[0]
    for a,b in zip(P,P[1:]): d.append(d[-1]+min((b-a).length,.05))
    o=[]; k=0
    for i in range(n):
        t=d[-1]*i/n
        while d[k+1]<t: k+=1
        o.append(P[k].lerp(P[k+1],(t-d[k])/max(1e-9,d[k+1]-d[k])))
    return o,d[-1]
def lathe(name,prof,mat,seg=24,off=0):
    V=[];F=[]
    for r,z in prof: V+=[(max(r,1e-5)*math.cos(2*math.pi*j/seg),max(r,1e-5)*math.sin(2*math.pi*j/seg),z) for j in range(seg)]
    for i in range(len(prof)-1):
        for j in range(seg): k=(j+1)%seg; F.append((i*seg+j,i*seg+k,(i+1)*seg+k,(i+1)*seg+j))
    me=bpy.data.meshes.new(name); me.from_pydata(V,[],F); me.update(); bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=2e-5); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
    return smooth(add(name,me,mat))
def bell_mesh(M,s=1.0,seg=24):
    """小金鈴：圓肩、開口外翻、裡面有鈴舌。吊環在原點上方。"""
    p=[(0,-.0035),(.003,-.0036),(.0055,-.0052),(.0072,-.0085),(.0080,-.0130),(.0088,-.0175),(.0104,-.0205),(.0108,-.0215),(.0098,-.0213),(.0080,-.0180),(.0071,-.0130),(.0060,-.0085),(.0035,-.0060),(0,-.0055)]
    b=lathe('bell',[(r*s,z*s) for r,z in p],M['gold'],seg); c=lathe('clapper',[(0,-.006*s),(.0008*s,-.0065*s),(.0008*s,-.018*s),(.0026*s,-.0195*s),(.003*s,-.0215*s),(.002*s,-.0235*s),(0,-.024*s)],M['gold'],12)
    me=ring(M['gold'],.0026*s,.0007*s,18,8); me.location=(0,0,-.0012*s); me.rotation_euler=(math.pi/2,0,0); return b,c,me
def ring(mat,R,r,n=32,k=10):
    bm=bmesh.new(); vs=[[bm.verts.new(((R+r*math.cos(b))*math.cos(a),(R+r*math.cos(b))*math.sin(a),r*math.sin(b))) for b in [2*math.pi*j/k for j in range(k)]] for a in [2*math.pi*i/n for i in range(n)]]
    for i in range(n):
        for j in range(k): bm.faces.new((vs[i][j],vs[(i+1)%n][j],vs[(i+1)%n][(j+1)%k],vs[i][(j+1)%k]))
    me=bpy.data.meshes.new('ring'); bm.to_mesh(me); bm.free(); return smooth(add('ring',me,mat))
def pom_mesh(M,s=1.0,seg=20):
    """線做的石榴：圓身加上小冠，表面一圈圈的線。三色線各佔幾瓣。"""
    pr=[(0,-.0235),(.0045,-.0228),(.0080,-.0195),(.0092,-.0150),(.0084,-.0100),(.0055,-.0065),(.0025,-.0050),(.0018,-.0020),(0,-.0015)]
    fine=[]; 
    for (a,b),(c,d) in zip(pr,pr[1:]):
        for i in range(4): u=i/4; fine.append((a+(c-a)*u,b+(d-b)*u))
    fine.append(pr[-1]); fine=[((r+.00022*(i%2)) if r>0 else 0,z) for i,(r,z) in enumerate(fine)]
    o=lathe('pom',[(r*s,z*s) for r,z in fine],M['blue'],seg); [o.data.materials.append(M[k]) for k in ('t_purple','t_scarlet')]
    for p in o.data.polygons: p.material_index=int((math.atan2(p.center.y,p.center.x)+math.pi)/(2*math.pi)*6)%3
    cr=lathe('calyx',[(0,-.0225*s),(.0022*s,-.0228*s),(.0020*s,-.0250*s),(.0034*s,-.0275*s),(.0026*s,-.0272*s),(0,-.0245*s)],M['t_scarlet'],6)
    return o,cr
def join(name,obs):
    dg=bpy.context.evaluated_depsgraph_get(); bm=bmesh.new(); mats=[]; 
    for o in obs:
        me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world); mp=[]
        for m in me.materials:
            if m not in mats: mats.append(m)
            mp.append(mats.index(m))
        for p in me.polygons: p.material_index=mp[p.material_index] if mp else 0
        bm.from_mesh(me); bpy.data.meshes.remove(me)
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for o in obs: bpy.data.objects.remove(o,do_unlink=True)
    return add(name,me,*mats)
def bells(ob,M,z0,n=36,s=1.0):
    """一個金鈴、一個石榴輪流掛在下襬。"""
    P,per=hem_loop(ob,n*2,z0); b=join('bell36',list(bell_mesh(M,s))); p=join('pom36',list(pom_mesh(M,s))); out=[]
    for i,q in enumerate(P):
        o=(b if i%2==0 else p).copy(); bpy.context.scene.collection.objects.link(o); o.location=q+Vector((0,0,.001)); o.rotation_euler=(0,0,math.atan2(q.y+.02,q.x)); out.append(o)
    print('hem perimeter',round(per,3),'pitch mm',round(per/n/2*1000,1)); 
    bpy.data.objects.remove(b); bpy.data.objects.remove(p); return out

# ---------------------------------------------------------------- 頭上
class Head:
    def __init__(s,f):
        dg=bpy.context.evaluated_depsgraph_get(); s.t=BVHTree.FromObject(f.body,dg); s.cy=-.035
        P=np.array([tuple(v.co) for v in f.body.data.vertices if v.co.z>1.6]); s.top=P[:,2].max(); q=P[P[:,2]>s.top-.09]; s.cy=(q[:,1].min()+q[:,1].max())/2
    def r(s,a,z):
        d=Vector((math.cos(a),math.sin(a),0)); h=s.t.ray_cast(Vector((0,s.cy,z))+d*.4,-d,.39); return Vector((h[0].x,h[0].y-s.cy)).length if h[0] else 0
def wraps(H,name,mat,rows,z0,dome,grow=1.0,pleats=4,seed=3):
    """一條布繞著頭一圈圈疊上去。rows：[(前面高度,後面高度,左右傾斜,寬,離頭多遠)]"""
    rnd=random.Random(seed); obs=[]; n=128; A=np.linspace(0,2*math.pi,n+1)[:-1]
    base=[max(H.r(a,zz) for zz in np.arange(z0+.0,z0+.05,.01)) for a in A]; base=np.array(base); base=np.minimum(base,np.median(base)*1.25)
    for _ in range(6): base=(np.roll(base,1)+2*base+np.roll(base,-1))/4
    for k,(zf,zb,tl,w,off) in enumerate(rows):
        m=pleats*4+1; V=[];UV=[]; ph=rnd.uniform(0,6)
        for i in range(m):
            u=i/(m-1); 
            for j,a in enumerate(A):
                f=(math.sin(a)+1)/2; z=zb+(zf-zb)*f+tl*math.cos(a)+(u-.5)*w*(1+.14*math.sin(a*2+ph)); 
                prof=math.sin(math.pi*u)**.55; pl=abs(math.sin(math.pi*pleats*(u+.05*math.sin(a*3+ph)))); r=base[j]+off+(.010*prof+.0022*pl)*grow
                # 往上收
                h=(z-z0)/dome; r*=math.sqrt(max(.04,1-max(0,h)**2.6*.92)) if h>0 else 1
                V.append((r*math.cos(a),H.cy+r*math.sin(a),z)); UV.append((a*.1,u*w))
        F=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(m-1) for j in range(n)]
        me=bpy.data.meshes.new(name); me.from_pydata(V,[],F); me.update(); ul=me.uv_layers.new(name='uv')
        for lp in me.loops: ul.data[lp.index].uv=UV[lp.vertex_index]
        o=smooth(add(f'{name}_{k}',me,mat)); thick(o,.002); obs.append(o)
    # 頂上蓋住
    V=[];m=14
    for i in range(m):
        t=i/(m-1); z=z0+dome*(.62+.40*math.sin(t*math.pi/2)); q=math.cos(t*math.pi/2)
        for j,a in enumerate(A): r=(base[j]+rows[-1][4]*.6)*.86*q*(1+.012*math.sin(a*9+t*7)); V.append((r*math.cos(a),H.cy+r*math.sin(a),z))
    F=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(m-1) for j in range(n)]
    me=bpy.data.meshes.new(name); me.from_pydata(V,[],F); me.update(); obs.append(smooth(add(name+'_top',me,mat))); return obs
def cap(H,mat):       # 裹頭巾：貼頭、低
    z=H.top-.088; return wraps(H,'cap',mat,[(z+.010,z-.020,.006,.040,.004),(z+.030,z+.004,-.008,.042,.007),(z+.047,z+.028,.008,.040,.007),(z+.064,z+.050,-.005,.036,.005)],z-.01,.118)
def crown(H,mat):     # 冠冕：大一號，多繞幾圈
    z=H.top-.090; return wraps(H,'crown',mat,[(z+.014,z-.022,.004,.050,.006),(z+.034,z+.002,-.014,.054,.016),(z+.052,z+.026,.015,.054,.022),(z+.074,z+.050,-.013,.054,.025),(z+.094,z+.076,.011,.052,.024),(z+.113,z+.102,-.006,.046,.018)],z-.01,.178,grow=1.5)
def text_mesh(t,size,depth,mat,name='txt',bevel=0):
    cu=bpy.data.curves.new(name,'FONT'); cu.font=bpy.data.fonts.load(FONT,check_existing=True); cu.body=paleo(t); cu.size=size; cu.extrude=depth; cu.align_x='CENTER'; cu.align_y='CENTER'; cu.bevel_depth=bevel; cu.resolution_u=4
    o=bpy.data.objects.new(name,cu); bpy.context.scene.collection.objects.link(o); dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o)
    P=np.array([tuple(v.co) for v in me.vertices]); c=(P.min(0)+P.max(0))/2; me.transform(Matrix.Translation((-c[0],-c[1],0))); return add(name,me,mat)
def plate(H,M,obs,z=None,w=.037):
    """金牌：兩指寬，從一邊耳朵到另一邊；字凹下去，用深色表示。藍帶繫在後面。"""
    lay=Layer(*obs); z=z or H.top-.081; hw=1.42; A=np.linspace(FRONT-hw,FRONT+hw,90); Z=np.linspace(z-w/2,z+w/2,9)
    def rad(a): 
        v=[lay.r(a,q,H.cy) for q in np.linspace(z-.01,z+.03,5)]; v=[x for x in v if x]; return max(v+[H.r(a,z)])
    R0=np.array([rad(a) for a in A]); 
    for _ in range(12): R0[1:-1]=np.maximum(R0[1:-1],(R0[:-2]+R0[2:])/2); R0[1:-1]=(R0[:-2]+2*R0[1:-1]+R0[2:])/4
    R0=R0+.002; p=sheet('plate',M['gold'],A,Z,np.tile(R0,(9,1)),cy=H.cy,t=.0012); out=[p]
    t=text_mesh('קדש ליהוה',.026,.0003,M['dark'],'platetext'); me=t.data; bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm,faces=bm.faces); bmesh.ops.subdivide_edges(bm,edges=[e for e in bm.edges if e.calc_length()>.006],cuts=2,use_grid_fill=False); bm.to_mesh(me); bm.free()
    s=np.cumsum([0]+[math.dist((R0[i]*math.cos(A[i]),R0[i]*math.sin(A[i])),(R0[i+1]*math.cos(A[i+1]),R0[i+1]*math.sin(A[i+1]))) for i in range(len(A)-1)]); mid=s[-1]/2
    for v in me.vertices:
        x,y,d=v.co; a=np.interp(mid+x,s,A); r=np.interp(a,A,R0)+.0014+d*.5; v.co=(r*math.cos(a),H.cy+r*math.sin(a),z+y)
    out.append(t)
    A2=np.linspace(FRONT+hw-.06,FRONT-hw+.06+2*math.pi,70); R2=np.array([max(lay.r(a,z+dz,H.cy) or 0 for dz in (-.004,0,.012)) for a in A2])
    for _ in range(8): R2[1:-1]=np.maximum(R2[1:-1],(R2[:-2]+R2[2:])/2)
    P=[Vector(((r+.003)*math.cos(a),H.cy+(r+.003)*math.sin(a),z)) for a,r in zip(A2,R2)]; sd=[Vector((0,0,1))]*len(P); out.append(ribbon('platecord',M['bluecord'],P,.011,side=sd,t=.0015))
    b=min(P,key=lambda p:p.y); out.append(knot(M['bluecord'],(b.x,b.y-.006,b.z),.011)); 
    for sx,ln in ((-1,.10),(1,.085)): out.append(ribbon('platetail',M['bluecord'],[(b.x+sx*(.006+.012*u),b.y-.006-.004*math.sin(u*3),b.z-ln*u) for u in np.linspace(0,1,14)],.010,t=.0015))
    return out

# ---------------------------------------------------------------- 胸牌
def slab(name,w,h,r,z0,z1,mat,bev=.0006,n=8,dome=0):
    """圓角方塊；dome>0 上面微微鼓起。面朝 +Z。"""
    P=[]
    for cx,cy,a0 in ((w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)):
        for i in range(n+1): a=math.radians(a0+90*i/n); P.append((cx+r*math.cos(a),cy+r*math.sin(a)))
    k=len(P); rings=[(1,z0),(1,z1-bev)]; steps=7
    for i in range(1,steps+1):
        t=i/steps; s=1-t**1.6; rings.append((s,z1-bev+bev*min(1,t*4)+dome*(1-s**2)))
    V=[(x*s,y*s,z) for s,z in rings[:-1] for x,y in P]+[(0,0,rings[-1][1])]; F=[tuple(range(k))[::-1]]
    for i in range(len(rings)-2):
        for j in range(k): q=(j+1)%k; F.append((i*k+j,i*k+q,(i+1)*k+q,(i+1)*k+j))
    b=(len(rings)-2)*k; F+=[(b+j,b+(j+1)%k,len(V)-1) for j in range(k)]
    me=bpy.data.meshes.new(name); me.from_pydata(V,[],F); me.update(); ul=me.uv_layers.new(name='uv')
    for lp in me.loops: v=me.vertices[lp.vertex_index].co; ul.data[lp.index].uv=(v.x,v.y)
    return smooth(add(name,me,mat))
def frame(name,w,h,r,t,z0,z1,mat,n=8):
    """金槽的邊：一圈圓角框。"""
    def lp(w,h,r):
        P=[]
        for cx,cy,a0 in ((w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)):
            for i in range(n+1): a=math.radians(a0+90*i/n); P.append((cx+r*math.cos(a),cy+r*math.sin(a)))
        return P
    O=lp(w+2*t,h+2*t,r+t); M_=lp(w+t,h+t,r+t/2); I=lp(w-.0006,h-.0006,r); k=len(O); V=[(x,y,z0) for x,y in O]+[(x,y,z1-.0006) for x,y in O]+[(x,y,z1) for x,y in M_]+[(x,y,z1-.0008) for x,y in I]+[(x,y,z0) for x,y in I]
    F=[(i*k+j,i*k+(j+1)%k,((i+1)%5)*k+(j+1)%k,((i+1)%5)*k+j) for i in range(5) for j in range(k)]
    me=bpy.data.meshes.new(name); me.from_pydata(V,[],F); me.update(); return smooth(add(name,me,mat))
def rope(name,path,r,mat,strands=3,twist=260,seg=8):
    """幾股金線擰成的繩。path 要夠密。"""
    P=[Vector(p) for p in path]; d=[0]; out=[]
    for a,b in zip(P,P[1:]): d.append(d[-1]+(b-a).length)
    for k in range(strands):
        Q=[]
        for i,p in enumerate(P):
            t=(P[min(i+1,len(P)-1)]-P[max(i-1,0)]).normalized(); x=t.cross(Vector((.3,.2,1))).normalized(); y=x.cross(t); a=d[i]*twist+2*math.pi*k/strands; Q.append(p+(x*math.cos(a)+y*math.sin(a))*r*.52)
        out.append(tube(name,Q,[r*.5]*len(Q),mat,seg=seg))
    return out
CW,CH=.0600,.0470
def cell(i):
    """第 i 顆的位置。從看的人來說，由右往左、由上往下。"""
    row,col=divmod(i,3); return ((1-col)*CW,(1.5-row)*CH)
def hoshen(M,names=True,stones=range(12)):
    """胸牌：面朝 +Z，中心在原點，單位公尺。疊成兩層，上面開口。"""
    S=SPAN; o=[]
    for k,z in ((0,0),(1,.0055)): o.append(slab(f'cloth{k}',S,S,.004,z,z+.004,M['hosh'],bev=.0012))
    fold=tube('fold',[(-S/2+.001,-S/2+.001,.0048),(S/2-.001,-S/2+.001,.0048)],[.0047]*2,M['hosh'],seg=16,cap=True); o.append(fold)
    for i in stones:
        x,y=cell(i); w,h=.043,.032; b=slab(f'seat{i}',w+.004,h+.004,.009,.0094,.0108,M['gold']); fr=frame(f'bezel{i}',w,h,.008,.0019,.0094,.0140,M['gold']); s=slab(f'stone{i}',w-.0004,h-.0004,.0078,.0105,.0132,M[f's{i}'],bev=.0008,dome=.0022)
        for q in (b,fr,s): q.location=(x,y,0)
        o+=[b,fr,s]
        if names:
            n=TRIBES[i][1]; t=text_mesh(n,.0150,.0002,M['cut%d'%i],f'name{i}'); P=[v.co for v in t.data.vertices]; ww=max(p.x for p in P)-min(p.x for p in P); hh=max(p.y for p in P)-min(p.y for p in P); sc=min(1,.033/ww,.019/hh); bm=bmesh.new(); bm.from_mesh(t.data); bmesh.ops.triangulate(bm,faces=bm.faces); bmesh.ops.subdivide_edges(bm,edges=[e for e in bm.edges if e.calc_length()>.004],cuts=1); bm.to_mesh(t.data); bm.free()
            for v in t.data.vertices:
                X,Y=v.co.x*sc,v.co.y*sc; u=max(abs(X)/(w/2),abs(Y)/(h/2)); v.co=(X,Y,.0132+.0022*(1-u**2)+v.co.z+.00025)
            t.location=(x,y,0); o.append(t)
    for sx in (-1,1):
        for sy in (-1,1):
            q=ring(M['gold'],.0062,.0013); q.location=(sx*(S/2-.006),sy*(S/2+.0035) if sy>0 else -S/2+.004,.0048 if sy>0 else -.002); q.rotation_euler=(0,math.pi/2,0) if sy>0 else (math.pi/2,0,math.pi/2); o.append(q)
    return o
def gem_mats(M):
    for i,(n,c) in enumerate(STONES):
        m=L.pbr(f's{i}',c,.16,0,.6); b=L.bsdf_of(m); nt=m.node_tree; tc=nt.nodes.new('ShaderNodeTexCoord'); no=L.noise_tex(nt,tc.outputs['Object'],70,5); base=L.srgb(c)
        if i in (7,10):   # 有色帶
            wv=nt.nodes.new('ShaderNodeTexWave'); wv.inputs['Scale'].default_value=34; wv.inputs['Distortion'].default_value=5; wv.inputs['Detail Scale'].default_value=1.2; nt.links.new(tc.outputs['Object'],wv.inputs['Vector']); hi=L.srgb('#e8dcc6' if i==7 else '#a5988c'); fc=L.math_node(nt,'POWER',wv.outputs[1],2 if i==7 else 9)
            nt.links.new(L.mix_rgb(nt,base,hi,fc),b.inputs['Base Color'])
        elif i==4: v=L.mix_rgb(nt,base,L.srgb('#b99a4a'),L.math_node(nt,'GREATER_THAN',no,.70)); nt.links.new(v,b.inputs['Base Color'])
        else: nt.links.new(L.mix_rgb(nt,[x*.62 for x in base],[min(1,x*1.35+.01) for x in base],no),b.inputs['Base Color'])
        if 'Coat Weight' in b.inputs: b.inputs['Coat Weight'].default_value=.5; b.inputs['Coat Roughness'].default_value=.06
        M[f's{i}']=m; lum=sum(base)/3; M[f'cut{i}']=L.pbr(f'cut{i}','#e9dfc8' if lum<.12 else '#2a1c12',.8)
    M['dark']=L.pbr('dark','#3a2408',.7); 
    for k in ('purple','scarlet'): M['t_'+k]=L.pbr('t_'+k,G.COL[k],.9)
    return M
def onyx(M,names,s=1.0):
    """肩石：一塊刻六個名字，鑲在金槽裡。"""
    w,h=.050,.040; o=[slab('oseat',w+.005,h+.005,.012,0,.0016,M['gold']),frame('obezel',w,h,.011,.0024,0,.0062,M['gold']),slab('ostone',w-.0004,h-.0004,.0108,.001,.0050,M['s10'],bev=.001,dome=.0035)]
    for k,n in enumerate(names):
        c,r=divmod(k,3); t=text_mesh(n,.0092,.0002,M['cut10'],'on'); X0=(.0108 if c==0 else -.0108); Y0=(1-r)*.0108; P=[v.co.x for v in t.data.vertices]; sc=min(1,.0195/(max(P)-min(P)))
        for v in t.data.vertices: X,Y=v.co.x*sc+X0,v.co.y*sc+Y0; u=max(abs(X)/(w/2),abs(Y)/(h/2)); v.co=(X,Y,.0050+.0035*(1-u**2)+v.co.z+.0003)
        o.append(t)
    return o
def place(obs,M4):
    for o in obs: o.matrix_world=M4@o.matrix_basis
    return obs

# ---------------------------------------------------------------- 以弗得
def ephod(lay,M,hem=.225,zb=1.165,gap=.40,bw=.062):
    """圍裙式：從背後圍過來，前面留一道；上面一條同料的帶子，兩條肩帶從前面的帶子越過肩膀接到背後。"""
    o=[]; A=np.linspace(FRONT+gap,FRONT-gap+2*math.pi,150); Z=np.linspace(hem,zb+.02,90); R=lay.grid(A,Z,sm=6)+.010
    for i in range(len(Z)): t=min(1,max(0,(zb-Z[i])/.55)); R[i]+=.012*t*(np.sin(A*11+.6*np.sin(A*3))+.5*np.sin(A*19+1))+.012*t
    ap=sheet('apron',M['ephod'],A,Z,R,t=0); ap.modifiers.clear(); vg=ap.vertex_groups.new(name='pin')
    for v in ap.data.vertices:
        w=min(1,max(0,(v.co.z-(zb-.05))/.03))
        if w>0: vg.add([v.index],w,'REPLACE')
    for q in lay.objs: C.make_collider(q,.005)
    b=C.run_cloth(ap,22,pin_group='pin',mass=.45,bending=7,quality=5,dist_min=.006,wind=0); bpy.data.objects.remove(ap,do_unlink=True); b.name='apron'; thick(b,.0035); o.append(smooth(b))
    full=Layer(*[x for x in lay_objs(lay)],o[0]); band=girdle(full,'cheshev',M['ephod'],zb,bw,1,off=.005,t=.004,bump=.0008); o+=band
    fl=Layer(*lay_objs(lay),o[0],*band); fy=fl.front(0,zb); o.append(knot(M['ephodx'],(0,fy+.010,zb),.024)); o+=[drape(fl,'bandend',M['ephodx'],x,zb-.012,zb-l,.040,seed=q,off=.008) for x,l,q in ((-.022,.36,1),(.026,.31,2))]
    straps=[];tops=[]
    for sx in (-1,1):
        P=strap_path(full,sx,zb); sd=[Vector((1,0,0))]*len(P); W=[.052]*len(P); straps.append(ribbon('strap',M['ephodx'],P,W,side=[strap_side(full,p,sx) for p in P],t=.004)); tops.append(P)
    return o+straps,tops,fl,full
def lay_objs(l): return l.objs
def strap_path(fl,sx,zb,x=.098,n=40):
    """從前面的帶子往上，貼著前胸越過肩膀，再下到背後的帶子。"""
    pts=[]; X=sx*x
    for z in np.linspace(zb+.021,1.36,20):
        y=fl.front(X,z)
        if y is not None: pts.append((Vector((X,y,z)),Vector((0,1,0))))
    O=Vector((X,-.03,1.36))
    for t in np.linspace(0,math.pi,n)[1:-1]:
        d=Vector((0,math.cos(t),math.sin(t))); h=fl.t.ray_cast(O+d*.7+Vector((.0007,0,0)),-d,.69)
        if h[0]: pts.append((h[0],d))
    for z in np.linspace(1.36,zb+.021,20):
        y=fl.front(X,z,True)
        if y is not None: pts.append((Vector((X,y,z)),Vector((0,-1,0))))
    P=[a+d*.0065 for a,d in pts]
    for _ in range(5): P=[P[0]]+[max(((P[i-1]+2*P[i]+P[i+1])/4,P[i]),key=lambda q:(q-pts[i][0]).dot(pts[i][1])) if _<3 else (P[i-1]+2*P[i]+P[i+1])/4 for i in range(1,len(P)-1)]+[P[-1]]
    return P
def strap_side(fl,p,sx):
    h=fl.t.find_nearest(p); n=h[1] if h[0] else Vector((0,1,0)); s=Vector((1,0,0)); s=(s-n*s.dot(n)*.8); return s.normalized()
def frame_at(p,n,up=Vector((0,0,1))):
    n=n.normalized(); x=up.cross(n).normalized(); y=n.cross(x); m=Matrix((x,y,n)).transposed().to_4x4(); m.translation=p; return m
def mount(fl,tops,M,lay,zb=1.165,bw=.062):
    """把胸牌、肩石、金鍊、藍帶裝上去。"""
    zc=zb+bw/2+SPAN/2+.006; ys=[]
    for x in np.linspace(-.09,.09,7):
        for z in np.linspace(zc-SPAN*.45,zc+SPAN*.42,7):
            h=lay.front(x,z); ys.append((x,z,h)) if h is not None else None
    A=np.array([[z-zc,1] for x,z,y in ys]); Y=np.array([y for *_,y in ys]); k,b=np.linalg.lstsq(A,Y,rcond=None)[0] if False else fit(A[:,0],Y); off=max(y-(k*(z-zc)+b) for x,z,y in ys)
    n=Vector((0,1,-k)).normalized(); m=frame_at(Vector((0,b+off+.0065,zc)),n); H=hoshen(M); place(H,m); out=list(H)
    for q,(sx,P) in enumerate(zip((-1,1),tops)):
        i=max(range(len(P)),key=lambda i:P[i].z); i=max(0,i-3); p=P[i]; t=(P[i-1]-P[i+1]).normalized(); nn=Vector((1,0,0)).cross(t); nn=nn if nn.z>0 else -nn; names=[TRIBES[j][1] for j in (range(6) if sx>0 else range(6,12))]
        out+=place(onyx(M,names),frame_at(p+nn*.004,nn,Vector((0,-1,0))))
        j=max(0,i-9); s=P[j]; tt=(P[j-1]-P[j+1]).normalized(); n2=Vector((1,0,0)).cross(tt); n2=n2 if n2.y>0 else -n2; ou=[slab('ouch',.018,.018,.005,0,.004,M['gold'],dome=.002)]; out+=place(ou,frame_at(s+n2*.004,n2)); a=s+n2*.0095
        e=m@Vector((-sx*(SPAN/2-.006),SPAN/2+.0085,.0048)); path=[a.lerp(e,u)+Vector((0,.006*math.sin(math.pi*u),-.012*math.sin(math.pi*u))) for u in np.linspace(0,1,90)]; out+=rope('chain',path,.0023,M['gold'])
        # 下面：胸牌裡側的環，用藍帶繫到肩帶下端、帶子以上的環
        r1=m@Vector((-sx*(SPAN/2-.006),-SPAN/2+.004,-.002)); pz=min(P[:20],key=lambda v:abs(v.z-(zb+bw/2+.018))); r2=pz+Vector((sx*.018,.004,0)); g=ring(M['gold'],.0062,.0013); g.matrix_world=frame_at(r2,Vector((0,1,0))); out.append(g)
        out.append(tube('lace',[r1.lerp(r2,u)+Vector((0,.004*math.sin(math.pi*u),-.003*math.sin(math.pi*u*2))) for u in np.linspace(-.05,1.05,24)],[.0022]*24,M['bluecord'],seg=10)); out.append(knot(M['bluecord'],r1.lerp(r2,.5)+Vector((0,.005,0)),.006))
    return out
def fit(x,y):
    mx,my=x.mean(),y.mean(); k=((x-mx)*(y-my)).sum()/max(1e-9,((x-mx)**2).sum()); return k,my-k*mx

def hair_mat(c):
    m=L.pbr('hair',c,.7); b=L.bsdf_of(m); nt=m.node_tree; tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(260,120,14); nt.links.new(tc.outputs['Object'],mp.inputs[0]); no=L.noise_tex(nt,mp.outputs[0],1.0,4); k=L.srgb(c)
    nt.links.new(L.mix_rgb(nt,[x*.35 for x in k],[min(1,x*1.5) for x in k],no),b.inputs['Base Color']); bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.9; bp.inputs['Distance'].default_value=.004; nt.links.new(no,bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal']); return m
def beard(f,mat,age):
    """鬍子留長（利21:5 祭司不可剃除鬍鬚的周圍）。"""
    o=C.hair_object('Hair_Beard'); o.data.materials.clear(); o.data.materials.append(mat); me=o.data; bm=bmesh.new(); bm.from_mesh(me); bm.normal_update(); zs=[v.co.z for v in bm.verts]; z1=min(zs); z0=z1+(max(zs)-z1)*.55; ln=2.5 if age>60 else 1.6; print('beard z',z1,max(zs))
    for v in bm.verts:
        if v.co.z<z0:
            t=(z0-v.co.z)/(z0-z1); v.co+=v.normal*.007*min(1,t*2); v.co.z=z0-(z0-v.co.z)*(1+(ln-1)*t); v.co.x*=1+.10*math.sin(t*2.6); v.co.y-=.010*t*t*(ln-1); v.co+=Vector((math.sin(v.co.z*160+v.co.x*90),0,0))*.0014*t
    bm.to_mesh(me); bm.free(); q=o.modifiers.new('ss','SUBSURF'); q.levels=1; q.render_levels=1; return smooth(o)
def aged(f):
    """老人的臉：雙頰、眼窩凹一點，皮膚加細紋。"""
    me=f.body.data
    for v in me.vertices:
        x,y,z=v.co
        if z<1.56 or y<0: continue
        for sx in (-1,1):
            for cx,cz,w,d in ((.050,1.625,.017,.0065),(.031,1.668,.010,.0025)): k=math.exp(-((x-sx*cx)**2+(z-cz)**2)/w**2); v.co.y-=d*k; v.co.x-=sx*d*.7*k
    m=me.materials[0]; nt=m.node_tree; b=L.bsdf_of(m); tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(45,45,190); nt.links.new(tc.outputs['Object'],mp.inputs[0]); a=L.noise_tex(nt,mp.outputs[0],1,5); c=L.noise_tex(nt,tc.outputs['Object'],160,4); h=L.math_node(nt,'ADD',L.math_node(nt,'MULTIPLY',a,.7),L.math_node(nt,'MULTIPLY',c,.4)); bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.55; bp.inputs['Distance'].default_value=.004; nt.links.new(h,bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal'])
