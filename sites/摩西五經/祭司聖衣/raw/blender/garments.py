"""祭司聖衣初模：依身體截面長出衣服，再用布料模擬垂下來。人面向 +Y，腳底 z=0，單位公尺。"""
import sys,os,math,random
R=r'C:\Obsidian\Bible_interactive_zh'
sys.path.insert(0,os.path.join(R,'sites','約書亞記','第24章','scripts','blender'))
import bpy,bmesh
import epic_lib as L, epic_chars as C
import numpy as np
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
SPAN=.222            # 一虎口：Bratcher 1959, p.170 普通尺度 22.21 公分
CUBIT=.46
COL=dict(linen='#c9bb98',linen2='#bfb08a',blue='#1a2054',purple='#5a2358',scarlet='#9c2420',gold='#c9982f',clay='#b9a48c')

class Fig:
    def __init__(s,arm=70,elbow=-14):
        s.ch=C.load_character('male','Dark',arm_drop=arm,elbow=elbow)
        s.body=s.ch['body']; s.key=s.ch['key']; s.slim(); pts=C.torso_points(s.body)
        zs=np.arange(.04,1.54,.02); rows=[]
        for z in zs:
            e=C.slice_ellipse(pts,z,.03) or rows[-1]; rows.append(e)
        a=np.array(rows); k=np.ones(5)/5
        p=np.vstack([a[:1]]*2+[a]+[a[-1:]]*2); a=np.stack([np.convolve(p[:,i],k,'valid') for i in range(4)],1)
        s.zs=zs; s.sl=a; s.tree=BVHTree.FromObject(s.body,bpy.context.evaluated_depsgraph_get())
    def slim(s,sx=.885,sy=.93,thin=.011):
        me=s.body.data; bm=bmesh.new(); bm.from_mesh(me); bm.transform(s.body.matrix_world); bm.normal_update()
        k=lambda z:1-min(1,max(0,(z-1.49)/.08))**2*(3-2*min(1,max(0,(z-1.49)/.08)))
        nn={v:v.normal.copy() for v in bm.verts}
        for v in bm.verts:
            p=v.co; t=k(p.z); hand=min(1,max(0,(p.z-1.0)/.12)) if abs(p.x)>.25 else 1; ft=min(1,max(0,(p.z-.12)/.1))
            v.co=p-nn[v]*thin*t*hand*ft; v.co.x*=1+(sx-1)*t; v.co.y=(v.co.y+.03)*(1+(sy-1)*t*ft)-.03
        bm.to_mesh(me); bm.free(); s.body.matrix_world=Matrix.Identity(4)
        for n,(a,b) in s.key.items():
            for p in (a,b): t=k(p.z); p.x*=1+(sx-1)*t; p.y=(p.y+.03)*(1+(sy-1)*t)-.03
    def prof(s,z):
        x0,x1,y0,y1=[float(np.interp(z,s.zs,s.sl[:,i])) for i in range(4)]
        return (x0+x1)/2,(y0+y1)/2,(x1-x0)/2,(y1-y0)/2
    def hang(s,z,top=1.36,cinch=None):
        """衣服垂下來的截面：往下不會縮進去；cinch=(z,寬度) 是束腰的地方。"""
        cx,cy,rx,ry=s.prof(z)
        for zz in np.arange(z,top,.04):
            a=s.prof(zz); w=.93; rx=max(rx,a[2]*w); ry=max(ry,a[3]*w)
        if cinch:
            c=s.prof(z); g=math.exp(-((z-cinch[0])/cinch[1])**2); rx+= (c[2]-rx)*g; ry+=(c[3]-ry)*g
        return cx,cy*.6+s.prof(1.2)[1]*.4,rx,ry

def smooth(ob):
    for p in ob.data.polygons: p.use_smooth=True
    return ob
def thick(ob,t=.004):
    m=ob.modifiers.new('sol','SOLIDIFY'); m.thickness=t; m.offset=1; return ob

def _capped(V,F,seg,n):
    return F+[tuple(range(seg)),tuple(range((n-1)*seg,n*seg))[::-1]]

def armx(z):
    """無袖的袖口開在哪裡：腋下窄，肩頭寬。"""
    q=min(1,max(0,(z-1.35)/.10)); return .146+.052*q*q*(3-2*q)

def gown(f,name,mat,hem=.06,m=.016,flare=.05,pleat=.035,npl=11,belt=None,sleeve=(.088,.070),slen=1.07,neck=(.088,.080,-.040,1.478),slit=0,vox=.012,frames=24,coll=(),seed=1,sim=True,trim=None,trim_h=.05,neck_trim=None,mass=.3,bend=4,top=1.42):
    """一件從肩膀垂下來的衣服。先把軀幹、裙身、袖管併成一個體，挖掉領口、袖口、下襬，再做布料模擬。sleeve=None 是無袖。"""
    rnd=random.Random(seed); ph=rnd.uniform(0,6.28); parts=[]; seg=128
    def drop(a,z):
        cx,cy,rx,ry=f.hang(z,cinch=(belt,.055) if belt else None); t=max(0,(1.1-z)/1.1); mm=m+flare*t**1.3
        fold=1+pleat*min(1,t*1.6+.10)*(math.sin(a*npl+ph+1.7*math.sin(a*2+ph))+.45*math.sin(a*(npl*2-3)+2*ph))
        x=cx+(rx+mm)*fold*math.cos(a)
        if not sleeve and z>1.08:      # 無袖：身片走在手臂和身體中間
            lim=inner(z); q=min(1,(z-1.08)/.10); x=x*(1-q)+q*math.copysign(min(abs(x),lim),x)
        return (x,cy+(ry+mm)*fold*math.sin(a),z)
    def inner(z):
        A,B=f.key['upperarm_r'][0],f.key['lowerarm_r'][0]; t=min(1,max(0,(A.z-z)/(A.z-B.z))); return abs(A.x+(B.x-A.x)*t)-.074
    nd=90; V=[];F=[]
    for i in range(nd+1): V+=[drop(2*math.pi*j/seg,top-.03+(hem-.01-top+.03)*i/nd) for j in range(seg)]
    for i in range(nd):
        for j in range(seg): k=(j+1)%seg; F.append((i*seg+j,(i+1)*seg+j,(i+1)*seg+k,i*seg+k))
    me=bpy.data.meshes.new('sk'); me.from_pydata(V,[],[tuple(range(seg))]+F+[tuple(range(nd*seg,(nd+1)*seg))[::-1]]); parts.append(me)
    # 軀幹
    bm=bmesh.new(); bm.from_mesh(f.body.data); bm.transform(f.body.matrix_world); arm={}
    for sd in 'lr': arm[sd]=[f.key[f'upperarm_{sd}'][0],f.key[f'lowerarm_{sd}'][0],f.key[f'hand_{sd}'][0]]
    def armt(p):
        """離手臂骨線最近的位置：回傳（邊，沿手臂走多遠，距離）。"""
        sd='l' if p.x<0 else 'r'; A,B,Cc=arm[sd]; best=None; o=0
        for a,b,ex in ((A,B,0),(B,Cc,.3)):
            d=b-a; L_=d.length; t=(p-a).dot(d)/L_; tc=min(max(t,0),L_+ex); q=(p-(a+d*(tc/L_))).length
            if best is None or q<best[2]: best=(sd,o+t if t>0 else t,q)
            o+=L_
        return best
    def kill(p): 
        s,t,q=armt(p); return p.z>1.555 or p.z<.8 or (abs(p.x)>.17 and t>.10)
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if kill(v.co)],context='VERTS')
    bmesh.ops.holes_fill(bm,edges=[e for e in bm.edges if e.is_boundary],sides=0)
    for _ in range(4): bmesh.ops.smooth_vert(bm,verts=bm.verts,factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.normal_update()
    for v in bm.verts:
        v.co+=v.normal*(m+.004)
        if not sleeve and v.co.z<1.37: v.co.x=math.copysign(min(abs(v.co.x),max(inner(v.co.z),.1)),v.co.x)
    me=bpy.data.meshes.new('to'); bm.to_mesh(me); bm.free(); parts.append(me)
    alen={}
    for sd in 'lr':
        A,B,Cc=arm[sd]; alen[sd]=(B-A).length+(Cc-B).length
        if not sleeve: continue
        n=26; sg=28; V=[];F=[]
        for i in range(n):
            t=i/(n-1)*(alen[sd]*slen+.02)-.03; l1=(B-A).length; p=A+(B-A).normalized()*t if t<l1 else B+(Cc-B).normalized()*(t-l1)
            d=((B-A).normalized().lerp((Cc-B).normalized(),min(1,max(0,(t-l1+.06)/.12)))).normalized(); x=d.cross(Vector((0,1,0))).normalized(); y=x.cross(d); u=i/(n-1); r=sleeve[0]+(sleeve[1]-sleeve[0])*u; r=min(r,.066+max(0,t+.03)*.35)
            p=p+Vector((0,0,-.014*min(1,u*3)))
            for j in range(sg): a=2*math.pi*j/sg; V.append(p+x*r*math.cos(a)+y*r*math.sin(a))
        for i in range(n-1):
            for j in range(sg): k=(j+1)%sg; F.append((i*sg+j,(i+1)*sg+j,(i+1)*sg+k,i*sg+k))
        me=bpy.data.meshes.new('sl'); me.from_pydata(V,[],[tuple(range(sg))]+F+[tuple(range((n-1)*sg,n*sg))[::-1]]); parts.append(me)
    bm=bmesh.new()
    for me in parts: bm.from_mesh(me); bpy.data.meshes.remove(me)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(ob)
    rm=ob.modifiers.new('r','REMESH'); rm.mode='VOXEL'; rm.voxel_size=vox; rm.adaptivity=0
    sm=ob.modifiers.new('s','SMOOTH'); sm.iterations=6; sm.factor=.5
    dg=bpy.context.evaluated_depsgraph_get(); me2=bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); ob.modifiers.clear(); ob.data=me2
    bm=bmesh.new(); bm.from_mesh(me2); bm.normal_update(); nx,ny,ncy,nz=neck; K=[]
    def nk(p,g=1.0): return (p.x/(nx*g))**2+((p.y-ncy)/(ny*g))**2
    for fc in bm.faces:
        c=fc.calc_center_median()
        if c.z>nz-.06 and nk(c)<1: K.append(fc); continue
        if c.z<hem+vox*.8 and (fc.normal.z<-.5 or c.z<hem): K.append(fc); continue
        if slit and abs(c.x)<slit and c.y>0 and c.z>nz-.16: K.append(fc); continue
        s,t,q=armt(c)
        if sleeve:
            if abs(c.x)>.25 and t>alen[s]*slen-.004 and q<.13: K.append(fc)
        elif c.z>1.232 and abs(c.x)>armx(c.z): K.append(fc)
    bmesh.ops.delete(bm,geom=K,context='FACES'); 
    # 只留最大的一塊
    seen=set(); best=[]
    for v in bm.verts:
        if v in seen: continue
        st=[v]; comp=[]; seen.add(v)
        while st:
            q=st.pop(); comp.append(q)
            for e in q.link_edges:
                o=e.other_vert(q)
                if o not in seen: seen.add(o); st.append(o)
        if len(comp)>len(best): best=comp
    bs=set(best); bmesh.ops.delete(bm,geom=[v for v in bm.verts if v not in bs],context='VERTS')
    # 邊緣修齊
    for v in bm.verts:
        if not v.is_boundary: continue
        p=v.co
        if p.z<hem+.06: p.z=hem
        elif nk(p,1.25)<1 and p.z>nz-.08:
            g=nk(p)**.5; p.x/=g; p.y=ncy+(p.y-ncy)/g
    bv=[v for v in bm.verts if v.is_boundary and v.co.z>hem+.02]
    for _ in range(12):
        nw={v:sum((e.other_vert(v).co for e in v.link_edges if e.is_boundary),Vector())/max(1,sum(e.is_boundary for e in v.link_edges)) for v in bv}
        for v,c in nw.items(): v.co=v.co.lerp(c,.5)
    for _ in range(3): bmesh.ops.smooth_vert(bm,verts=[v for v in bm.verts if not v.is_boundary and v.co.z>1.2],factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
    bm.to_mesh(ob.data); 
    vg=ob.vertex_groups.new(name='pin'); al=ob.data.attributes.new('part','FLOAT','POINT')
    uvv=[]; tor=[]
    for v in bm.verts:
        p=v.co; s,t,q=armt(p); w=0
        onarm=sleeve and abs(p.x)>.205 and t>.03 and q<.13
        if onarm:
            A,B,Cc=arm[s]; l1=(B-A).length; d=(B-A).normalized() if t<l1 else (Cc-B).normalized(); o=A+d*t if t<l1 else B+d*(t-l1); x=d.cross(Vector((0,1,0))).normalized(); y=x.cross(d); r=p-o
            uvv.append((math.atan2(r.dot(x),r.dot(y))*.085,2+t)); al.data[v.index].value=1; w=.10
        else: uvv.append(None); al.data[v.index].value=0
        tor.append((math.atan2(p.y+.02,p.x)*.17,p.z))
        w=max(w,min(1,max(0,(p.z-1.30)/.14))**1.5)
        if nk(p,1.35)<1 and p.z>1.36: w=1
        if belt: w=max(w,math.exp(-((p.z-belt)/.03)**2) if not onarm else 0)
        if w>.01: vg.add([v.index],w,'REPLACE')
    bm.free(); me=ob.data; ul=me.uv_layers.new(name='uv')
    for pl in me.polygons:
        us=[uvv[i] for i in pl.vertices]; us=[tor[i] for i in pl.vertices] if None in us else us; per=2*math.pi*(.085 if us[0][1]>1.9 else .17); mx=max(u[0] for u in us)
        for li,u in zip(pl.loop_indices,us): ul.data[li].uv=(u[0]+(per if mx-u[0]>per*.5 else 0),u[1])
    me.materials.append(mat)
    if trim: me.materials.append(trim)
    if sim:
        C.make_collider(f.body,.004)
        for c in coll: C.make_collider(c,.005)
        b=C.run_cloth(ob,frames,pin_group='pin',mass=mass,bending=bend,quality=5,dist_min=.006,wind=0); bpy.data.objects.remove(ob,do_unlink=True); b.name=name; ob=b
    if trim:
        for pl in ob.data.polygons:
            c=pl.center
            if nk(c,neck_trim or 1.22)<1 and c.z>nz-.09: pl.material_index=1
    s=ob.modifiers.new('sm','SMOOTH'); s.iterations=2; s.factor=.5
    s=ob.modifiers.new('ss','SUBSURF'); s.levels=1; s.render_levels=1
    return smooth(ob)

def tube(name,path,rad,mat,seg=24,cap=False,wr=0,seed=1):
    rnd=random.Random(seed); P=[Vector(p) for p in path]; n=len(P); V=[];F=[]
    up=Vector((0,1,0))
    for i,p in enumerate(P):
        t=(P[min(i+1,n-1)]-P[max(i-1,0)]).normalized(); x=t.cross(up).normalized(); y=x.cross(t)
        for j in range(seg):
            a=2*math.pi*j/seg; r=rad[i]*(1+wr*math.sin(i*1.9+2*math.sin(a+i*.6))+wr*.6*math.sin(a*3+i))
            V.append(p+x*r*math.cos(a)+y*r*math.sin(a))
    for i in range(n-1):
        for j in range(seg): k=(j+1)%seg; F.append((i*seg+j,i*seg+k,(i+1)*seg+k,(i+1)*seg+j))
    if cap: F+= [tuple(range(seg))[::-1],tuple(range((n-1)*seg,n*seg))]
    me=bpy.data.meshes.new(name); me.from_pydata(V,[],F); me.update(); ob=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(ob); me.materials.append(mat); return smooth(ob)

def band(f,name,mat,z0,z1,m,turns=1,seg=180,a0=0,a1=2*math.pi,tilt=0,wob=0,t=.004):
    """貼著身體繞一圈的帶子。"""
    V=[];F=[];n=int(seg*turns)+1; h=5; uvs=[]
    for i in range(n):
        u=i/(n-1); a=a0+(a1-a0)*u*turns if turns==1 else a0+2*math.pi*turns*u
        for k in range(h):
            z=z0+(z1-z0)*k/(h-1)+tilt*math.sin(a)+wob*math.sin(a*3+1); cx,cy,rx,ry=f.hang(z,cinch=((z0+z1)/2,.06)); mm=m+.004*(u*turns)
            V.append((cx+(rx+mm)*math.cos(a),cy+(ry+mm)*math.sin(a),z)); uvs.append((u*turns*1.0,k/(h-1)*(z1-z0)))
    for i in range(n-1):
        for k in range(h-1): F.append((i*h+k,(i+1)*h+k,(i+1)*h+k+1,i*h+k+1))
    me=bpy.data.meshes.new(name); me.from_pydata(V,[],F); me.update(); ul=me.uv_layers.new(name='uv')
    for lp in me.loops: ul.data[lp.index].uv=uvs[lp.vertex_index]
    ob=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(ob); me.materials.append(mat); thick(ob,t); return smooth(ob)

def ribbon(name,mat,path,w,side=Vector((1,0,0)),t=.003,uvscale=1):
    P=[Vector(p) for p in path]; V=[];F=[];u=0;uv=[]
    sd=side if isinstance(side,list) else [side]*len(P); W=w if isinstance(w,list) else [w]*len(P)
    for i,p in enumerate(P):
        if i: u+=(p-P[i-1]).length
        for k in range(5): V.append(p+sd[i]*W[i]*(k/4-.5)); uv.append((u*uvscale,k/4*W[i]*uvscale))
        if i:
            for k in range(4): q=(i-1)*5+k; F.append((q,q+1,q+6,q+5))
    me=bpy.data.meshes.new(name); me.from_pydata(V,[],F); me.update(); ul=me.uv_layers.new(name='uv')
    for lp in me.loops: ul.data[lp.index].uv=uv[lp.vertex_index]
    ob=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(ob); me.materials.append(mat); thick(ob,t); return smooth(ob)

def stripes(name,bands,axis='X',rough=.85,weave=900):
    """bands：[(顏色,公尺寬,是不是金線)]，一條一條排下去再重複。"""
    m=L.new_mat(name); nt=m.node_tree; b=L.bsdf_of(m); uv=nt.nodes.new('ShaderNodeUVMap'); uv.uv_map='uv'
    sp=nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(uv.outputs[0],sp.inputs[0]); c=sp.outputs[axis]; tot=sum(x[1] for x in bands)
    fr=L.math_node(nt,'FRACT',L.math_node(nt,'ADD',L.math_node(nt,'DIVIDE',c,tot),50))
    def rp(vals):
        q=nt.nodes.new('ShaderNodeValToRGB'); q.color_ramp.interpolation='CONSTANT'; el=q.color_ramp.elements
        while len(el)>1: el.remove(el[-1])
        p=0
        for i,(v,x) in enumerate(zip(vals,bands)):
            e=el[0] if i==0 else el.new(p/tot); e.position=p/tot; e.color=(*v,1); p+=x[1]
        nt.links.new(fr,q.inputs[0]); return q.outputs[0]
    base=rp([L.srgb(x[0]) for x in bands]); g=rp([(1,)*3 if len(x)>2 and x[2] else (0,)*3 for x in bands])
    wv=nt.nodes.new('ShaderNodeTexWave'); wv.bands_direction='Y' if axis=='X' else 'X'; wv.inputs['Scale'].default_value=weave/20; wv.inputs['Distortion'].default_value=.6; nt.links.new(uv.outputs[0],wv.inputs['Vector'])
    w2=nt.nodes.new('ShaderNodeTexWave'); w2.bands_direction=axis; w2.inputs['Scale'].default_value=weave/14; nt.links.new(uv.outputs[0],w2.inputs['Vector'])
    h=L.math_node(nt,'MULTIPLY',wv.outputs[1],w2.outputs[1]); dk=L.math_node(nt,'ADD',.62,L.math_node(nt,'MULTIPLY',h,.5))
    mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=1; nt.links.new(base,mx.inputs[6]); nt.links.new(dk,mx.inputs[7]); nt.links.new(mx.outputs[2],b.inputs['Base Color'])
    nt.links.new(g,b.inputs['Metallic']); nt.links.new(L.math_node(nt,'SUBTRACT',rough,L.math_node(nt,'MULTIPLY',g,rough-.34)),b.inputs['Roughness'])
    bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.45; bp.inputs['Distance'].default_value=.0012; nt.links.new(h,bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal'])
    return m

def picture(name,col,hgt,w,h,rough=.88,met=None,swap=False):
    m=L.new_mat(name); nt=m.node_tree; b=L.bsdf_of(m); uv=nt.nodes.new('ShaderNodeUVMap'); uv.uv_map='uv'; mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1/w,1/h,1); nt.links.new(uv.outputs[0],mp.inputs[0])
    if swap: mp.inputs['Rotation'].default_value=(0,0,math.pi/2); mp.inputs['Scale'].default_value=(1/h,1/w,1)
    T=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','tex')
    def im(f,data):
        t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(os.path.normpath(os.path.join(T,f)),check_existing=True); nt.links.new(mp.outputs[0],t.inputs[0])
        if data: t.image.colorspace_settings.name='Non-Color'
        return t.outputs[0]
    nt.links.new(im(col,0),b.inputs['Base Color'])
    if met: g=im(met,1); nt.links.new(g,b.inputs['Metallic']); nt.links.new(L.math_node(nt,'SUBTRACT',rough,L.math_node(nt,'MULTIPLY',g,rough-.32)),b.inputs['Roughness'])
    if not met: b.inputs['Roughness'].default_value=rough
    bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.6; bp.inputs['Distance'].default_value=.0012; nt.links.new(im(hgt,1),bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal']); return m

def checker(name,hexc,cell=.018):
    """同色凹凸小方格。"""
    m=L.new_mat(name); nt=m.node_tree; b=L.bsdf_of(m); uv=nt.nodes.new('ShaderNodeUVMap'); uv.uv_map='uv'
    sp=nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(uv.outputs[0],sp.inputs[0]); hs=[]
    for ax in 'XY':
        t=L.math_node(nt,'FRACT',L.math_node(nt,'DIVIDE',sp.outputs[ax],cell)); hs.append(L.math_node(nt,'ABSOLUTE',L.math_node(nt,'SUBTRACT',t,.5)))
    h=L.math_node(nt,'MAXIMUM',hs[0],hs[1]); h=L.math_node(nt,'POWER',L.math_node(nt,'MULTIPLY',h,2),3)
    b.inputs['Base Color'].default_value=(*L.srgb(hexc),1); b.inputs['Roughness'].default_value=.9
    c=L.mix_rgb(nt,[x*.80 for x in L.srgb(hexc)],L.srgb(hexc),h); nt.links.new(c,b.inputs['Base Color'])
    bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.9; bp.inputs['Distance'].default_value=.004; nt.links.new(h,bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal'])
    return m

def mats():
    M={k:C.fabric_material('f_'+k,COL[k]) for k in ('linen','linen2','blue')}
    M['bluetrim']=L.pbr('bluetrim','#161f4d',.8); M['clay']=L.pbr('clay','#8d7f70',.9); M['gold']=L.pbr('gold',COL['gold'],.28,1.0); M['bluecord']=L.pbr('bluecord','#22307a',.75)
    c=COL; g=c['gold']
    M['sash']=picture('sash','sash.png','sash_h.png',.222,.074)
    t=('ephod.png','ephod_h.png'); W_,H_=96*.0011,64*.0011
    M['ephod']=picture('ephod',*t,W_,H_,met='ephod_m.png'); M['ephodx']=picture('ephodx',*t,W_,H_,met='ephod_m.png',swap=True); M['hosh']=picture('hosh',*t,W_*.5,H_*.5,met='ephod_m.png')
    M['check']=checker('check',COL['linen']); M['onyx']=L.pbr('onyx','#3a1f18',.18)
    return M

def mask_body(f,keep):
    """衣服蓋住的皮膚拿掉，免得穿出來。keep(p) 為真的留下。"""
    bm=bmesh.new(); bm.from_mesh(f.body.data); mw=f.body.matrix_world
    bmesh.ops.delete(bm,geom=[q for q in bm.faces if not keep(mw@q.calc_center_median())],context='FACES'); me=f.body.data.copy(); bm.to_mesh(me); bm.free(); f.body.data=me
def bare(f,neck=1.44,wrist=.10,foot=.16):
    H={sd:(f.key[f'lowerarm_{sd}'][0],f.key[f'hand_{sd}'][0]) for sd in 'lr'}
    def k(p):
        if p.z<foot: return True
        if p.z>neck and abs(p.x)<.13: return True
        a,b=H['l' if p.x<0 else 'r']; d=(b-a).normalized(); return abs(p.x)>.25 and (p-b).dot(d)>-wrist
    mask_body(f,k)
