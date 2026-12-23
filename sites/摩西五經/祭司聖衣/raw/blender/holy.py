"""聖所：金板牆、幔子、沙地、上面的幕，加上燈臺、桌子、香壇（用〈照山上的樣式〉的模型）。
單位公尺。+Y 往西（往幔子），+X 往北。一肘 0.444。"""
import bpy,bmesh,math,os,random,sys
from mathutils import Vector,Matrix
import garments as G, pieces as P, shot as S
from garments import L,np
K=.444; VY=24*K; EY=4*K; HW=5*K; HT=10*K
def load_furniture():
    pre=set(bpy.data.objects)
    with bpy.data.libraries.load(os.path.join(S.OUT,'tab.blend')) as (a,b): b.objects=[n for n in a.objects if n.split('.')[0] in ('LampStand','Altar of Incense_0','Altar of Incense_1','Ark','Border')]
    o=[x for x in bpy.data.objects if x not in pre]; R=Matrix.Scale(K,4)@Matrix.Rotation(-math.pi/2,4,'Z'); W={}
    for x in o:
        if x.parent: pass
    for x in o: W[x]=x.matrix_world.copy()
    return o,R
def gold_mat():
    m=L.pbr('holygold','#c8953c',.36,.88); nt=m.node_tree; b=L.bsdf_of(m); tc=nt.nodes.new('ShaderNodeTexCoord'); n=L.noise_tex(nt,tc.outputs['Object'],3.2,5); n2=L.noise_tex(nt,tc.outputs['Object'],38,3); nt.links.new(L.math_node(nt,'ADD',.24,L.math_node(nt,'MULTIPLY',n,.32)),b.inputs['Roughness']); bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.25; bp.inputs['Distance'].default_value=.012; nt.links.new(L.math_node(nt,'ADD',n,L.math_node(nt,'MULTIPLY',n2,.12)),bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal']); return m
def box(name,c,s,mat,bev=.006):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1)
    for v in bm.verts: v.co=Vector((v.co.x*s[0]+c[0],v.co.y*s[1]+c[1],v.co.z*s[2]+c[2]))
    if bev: bmesh.ops.bevel(bm,geom=bm.edges,offset=bev,segments=2,affect='EDGES',profile=.5)
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return P.add(name,me,mat)
def veil(y=VY,name='veil',tile=(1.48,2.07)):
    nx,nz=420,60; V=[];UV=[];F=[]; rnd=random.Random(4); ph=[rnd.uniform(0,6.28) for _ in range(4)]; s=0; px=None
    for i in range(nx+1):
        x=-HW+2*HW*i/nx; f=lambda t:.045*math.sin(x*15+ph[0]+.9*math.sin(x*3+ph[1]))*(.75+.35*t)+.018*math.sin(x*31+ph[2])*(1-.4*t); dy=f(.5); s+=0 if px is None else math.hypot(x-px[0],dy-px[1]); px=(x,dy)
        for k in range(nz+1): t=k/nz; V.append((x,y+f(t),HT*(1-t)+.02)); UV.append((s/tile[0],-HT*t/tile[1]))
    for i in range(nx):
        for k in range(nz): a=i*(nz+1)+k; F.append((a,a+nz+1,a+nz+2,a+1))
    me=bpy.data.meshes.new(name); me.from_pydata(V,[],F); me.update(); ul=me.uv_layers.new(name='uv')
    for lp in me.loops: ul.data[lp.index].uv=UV[lp.vertex_index]
    return G.smooth(P.add(name,me,G.picture('veil','veil.png','veil_h.png',1,1,rough=.86)))
def ground():
    m=L.pbr('sand','#8a6a45',.97); nt=m.node_tree; b=L.bsdf_of(m); tc=nt.nodes.new('ShaderNodeTexCoord'); n=L.noise_tex(nt,tc.outputs['Object'],2.2,8); n2=L.noise_tex(nt,tc.outputs['Object'],120,3); nt.links.new(L.mix_rgb(nt,L.srgb('#6d5236'),L.srgb('#9c7b52'),n),b.inputs['Base Color']); bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.8; bp.inputs['Distance'].default_value=.03; nt.links.new(L.math_node(nt,'ADD',n,L.math_node(nt,'MULTIPLY',n2,.10)),bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal'])
    bm=bmesh.new(); bmesh.ops.create_grid(bm,x_segments=2,y_segments=2,size=12); me=bpy.data.meshes.new('ground'); bm.to_mesh(me); bm.free(); o=P.add('ground',me,m); o.location=(0,6,0); return o
def build(lamps=True):
    g=gold_mat(); sv=L.pbr('silver','#b9b4a8',.35,1.0); wood=L.pbr('dw','#2b1c10',.9)
    for s in (-1,1):
        for i in range(20):
            y=(4.5+1.5*(i+.5))*K; box('board',(s*(HW+.04),y,HT/2),(.08,1.5*K-.010,HT),g,.007)
            for q in (-.36,.36): box('socket',(s*(HW+.03),y+q*K*1.05,.05),(.16,.66*K,.10),sv,.01)
        box('back',(s*(HW+.12),(4.5+15)*K,HT/2),(.04,30*K,HT),wood,0)
        for q in (.5,): box('bar',(s*(HW+.13),12*K,HT*q),(.05,20*K,.09),g,.01)
    ceil=veil(0,'ceil',(1.48,2.07)); ceil.data.materials.clear(); ceil.data.materials.append(G.picture('ceilm','veil.png','veil_h.png',1,1,rough=.9)); 
    for v in ceil.data.vertices: x,y,z=v.co; v.co=(x,EY+(HT-z)/HT*30*K,HT-.02-.10*math.sin(math.pi*(x+HW)/(2*HW))+y*.6)
    vl=veil(); gr=ground(); o,R=load_furniture(); em=L.pbr('flame','#ffb050',.5); b=L.bsdf_of(em); b.inputs['Emission Color'].default_value=(1,.50,.16,1); b.inputs['Emission Strength'].default_value=38
    col=bpy.data.collections.new('聖所傢俱'); bpy.context.scene.collection.children.link(col); tops=[]
    for x in o:
        if x.type!='MESH': continue
        me=x.data.copy(); me.transform(R); n=bpy.data.objects.new('F_'+x.name,me); col.objects.link(n); me.materials.clear(); me.materials.append(g)
        if x.name.startswith('LampStand'): n.name='lampstand'; tops=flames(me); print('LAMPS',[tuple(round(float(c),2) for c in t) for t in tops])
    for x in o: bpy.data.objects.remove(x,do_unlink=True)
    return dict(veil=vl,tops=tops,flame=em,gold=g,col=col)
def flames(me):
    """燈臺上七盞燈的位置：找最高的幾群點。"""
    P_=np.array([tuple(v.co) for v in me.vertices]); z=P_[:,2]; c=[]; 
    for i in np.argsort(-z):
        p=P_[i]
        if all(math.hypot(p[0]-q[0],p[1]-q[1])>.10 for q in c): c.append(p)
        if len(c)==7: break
    return [tuple(q) for q in c]
def light(kind,name,loc,e,size,color,target=None):
    d=bpy.data.lights.new(name,kind); d.energy=e; d.color=color
    if kind=='AREA': d.size=size
    else: d.shadow_soft_size=size
    o=bpy.data.objects.new(name,d); bpy.context.scene.collection.objects.link(o); o.location=loc
    if target: o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    return o
def cam(loc,target,lens=30):
    c=bpy.data.objects.get('cam') or bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); 
    if c.name not in bpy.context.scene.collection.objects: bpy.context.scene.collection.objects.link(c)
    c.data.type='PERSP'; c.data.lens=lens; c.location=loc; c.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); bpy.context.scene.camera=c; c.data.clip_start=.03; return c
def engine(w=1280,h=720,samples=24,exp=0,haze=.012):
    sc=bpy.context.scene; r=sc.render; r.engine='BLENDER_EEVEE'; r.resolution_x,r.resolution_y=w,h; r.film_transparent=False; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGB'; e=sc.eevee; e.taa_render_samples=samples; e.use_raytracing=True; e.use_shadows=True
    try: e.use_fast_gi=True; e.fast_gi_method='GLOBAL_ILLUMINATION'; e.volumetric_tile_size='8'; e.volumetric_samples=48; e.use_volumetric_shadows=False; e.volumetric_start=.1; e.volumetric_end=16
    except Exception as x: print(x)
    sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=exp
    w_=bpy.data.worlds.new('hw'); sc.world=w_; w_.use_nodes=True; nt=w_.node_tree; bg=next(n for n in nt.nodes if n.type=='BACKGROUND'); bg.inputs[0].default_value=(.10,.12,.18,1); bg.inputs[1].default_value=.02
    if haze:
        m=L.new_mat('haze'); nt=m.node_tree; [nt.nodes.remove(n) for n in list(nt.nodes) if n.type=='BSDF_PRINCIPLED']; v=nt.nodes.new('ShaderNodeVolumePrincipled'); v.inputs['Density'].default_value=haze; v.inputs['Color'].default_value=(.9,.85,.75,1); nt.links.new(v.outputs[0],next(n for n in nt.nodes if n.type=='OUTPUT_MATERIAL').inputs['Volume']); o=box('hazebox',(0,8,HT/2),(2*HW-.1,14,HT-.05),m,0); return o
