"""匯出網頁用的模型。胸牌座標：x 向右、y 向上、z 朝看的人，中心在原點，單位公尺。-- hoshen|front|robe"""
import sys,os,json; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy,bmesh,math
from mathutils import Matrix,Vector
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.join(HERE,'..','out'); WEB=os.path.join(HERE,'..','web'); MO=os.path.join(WEB,'public','models'); os.makedirs(MO,exist_ok=True)
kind=sys.argv[sys.argv.index('--')+1]; D=bpy.data
TILE=dict(ephod=(96*.0011,64*.0011,0),ephodx=(96*.0011,64*.0011,1),hosh=(96*.00055,64*.00055,0))
def bake(objs,T,keep=None,ratio={}):
    """把修改器、位置都算進去，切掉不要的，減面，貼圖座標改成一格一張圖。"""
    dg=bpy.context.evaluated_depsgraph_get(); out=[]
    for o in objs:
        me=D.meshes.new_from_object(o.evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg); mats=[m.name.split('.')[0] for m in o.data.materials if m]; mw=o.matrix_world.copy(); n=o.name.split('.')[0]
        bm=bmesh.new(); bm.from_mesh(me); bm.transform(mw)
        if keep: bmesh.ops.delete(bm,geom=[f for f in bm.faces if not keep(f.calc_center_median())],context='FACES')
        bm.transform(T); uv=bm.loops.layers.uv.active
        if uv and mats and mats[0] in TILE:
            w,h,sw=TILE[mats[0]]
            for f in bm.faces:
                for l in f.loops: u,v=l[uv].uv; l[uv].uv=(-v/w,u/h) if sw else (u/w,v/h)
        bm.to_mesh(me); bm.free(); q=D.objects.new('w_'+o.name,me); bpy.context.scene.collection.objects.link(q); out.append(q); q['src']=n
        r=ratio.get(n)
        if r: d=q.modifiers.new('d','DECIMATE'); d.ratio=r
    return out
def export(objs,fn,yup):
    for m in {m for o in objs for m in o.data.materials if m}:   # 只留名字，材質在網頁裡做
        m.use_nodes=False
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.hide_set(False); o.hide_render=False; o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(MO,fn),export_format='GLB',use_selection=True,use_active_scene=True,export_yup=yup,export_apply=True,export_materials='EXPORT',export_animations=False,export_normals=True,export_tangents=False,export_image_format='NONE',export_extras=False)
    print('WEB',fn,round(os.path.getsize(os.path.join(MO,fn))/1024),'KB',len(objs))
def joinby(objs,name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        bpy.context.view_layer.objects.active=o; o.select_set(True)
        for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
        o.select_set(False)
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]
    if len(objs)>1: bpy.ops.object.join()
    objs[0].name=name; objs[0].data.name=name; return objs[0]
if kind=='hoshen':
    for o in list(D.objects): D.objects.remove(o,do_unlink=True)
    import garments as G, pieces as P
    M=P.gem_mats(G.mats()); obs=P.hoshen(M); bpy.context.view_layer.update(); q=bake(obs,Matrix.Identity(4))
    for a,b in zip(obs,q): n=a.name; a.name='x_'+n; b.name=n; b.data.name=n
    S=P.SPAN; json.dump(dict(span=S,cells=[[round(v,5) for v in P.cell(i)] for i in range(12)],stone=[.043,.032]),open(os.path.join(WEB,'src','hoshen','layout.json'),'w'))
    export(q,'hoshen.glb',False)
if kind=='front':
    bpy.ops.wm.open_mainfile(filepath=os.path.join(OUT,'high.blend')); bpy.context.view_layer.update(); import garments as G, pieces as P
    m=D.objects['cloth0'].matrix_world.copy(); T=m.inverted(); g=lambda *n:[o for o in D.objects if o.type=='MESH' and o.name.split('.')[0] in n and not o.hide_render]
    keep=lambda c:c.z>.93; wood=D.materials.new('wood'); rod=lambda p,q,r:G.tube('rod',[Vector(p),Vector(q)],[r,r],wood,seg=16,cap=True)
    st=[rod((0,-.03,.90),(0,-.03,1.50),.020),rod((-.19,-.03,1.445),(.19,-.03,1.445),.018)]; bpy.context.view_layer.update()
    R=[]
    for name,src,rt in (('meil',g('meil'),{'meil':.16}),('trim',g('neckedge','armedge'),{'neckedge':.35,'armedge':.5}),('apron',g('apron'),{'apron':.30}),('belt',g('cheshev_0'),{}),('knot',[D.objects['knot.001']]+g('bandend'),{}),('straps',g('strap'),{}),('onyx',g('oseat','obezel','ostone','ouch'),{}),('onyxnames',g('on'),{'on':.6}),('wood',st,{})):
        q=bake(src,T,keep if name in('meil','apron','knot','wood') else None,rt); R.append(joinby(q,name))
    # 金鍊和藍帶的兩端
    L_=lambda v:[round(x,5) for x in T@v]; an={}; S=P.SPAN; rings=[o for o in g('ring')]
    ou=sorted(g('ouch'),key=lambda o:(T@o.matrix_world.translation).x); an['ouch']=[L_(o.matrix_world@Vector((0,0,.0055))) for o in ou]; up=[o for o in rings if abs(abs((T@o.matrix_world.translation).x)-(S/2-.006))>.002 or (T@o.matrix_world.translation).z<-.004]; up=sorted(up,key=lambda o:(T@o.matrix_world.translation).x); an['strapring']=[L_(o.matrix_world.translation) for o in up]
    an['top']=[[sx*(S/2-.006),S/2+.0085,.0048] for sx in(-1,1)]; an['low']=[[sx*(S/2-.006),-S/2+.004,-.002] for sx in(-1,1)]; print('ANCH',an); json.dump(an,open(os.path.join(WEB,'src','hoshen','anchors.json'),'w'))
    rg=bake(up,T); 
    for i,o in enumerate(rg): o.name=f'strapring{i}'
    export(R+rg,'front.glb',False)
if kind=='robe':
    bpy.ops.wm.open_mainfile(filepath=os.path.join(OUT,'robe.blend')); bpy.context.view_layer.update(); import garments as G, pieces as P
    M={a:D.materials[n] for a,n in json.loads(bpy.context.scene['M']).items()}; me=D.objects['meil']; Q,per=P.hem_loop(me,72,.150); E_,_p=P.hem_loop(me,432,.150); json.dump(dict(edge=[[round(q.x,5),round(q.z,5),round(-q.y,5)] for q in E_],points=[[round(q.x,5),round(q.z+.001,5),round(-q.y,5),round(math.atan2(q.y+.02,q.x),4)] for q in Q]),open(os.path.join(WEB,'src','bells','hem.json'),'w'))
    r=joinby(bake([me],Matrix.Identity(4),lambda c:c.z<.74,{'meil':.40}),'robe'); a=joinby(bake(list(P.bell_mesh(M)),Matrix.Identity(4)),'bell') 
    pm=list(P.pom_mesh(M)); bpy.context.view_layer.update(); b=joinby(bake(pm,Matrix.Identity(4)),'pom'); export([r],'robe.glb',True); export([a,b],'hang.glb',True)
