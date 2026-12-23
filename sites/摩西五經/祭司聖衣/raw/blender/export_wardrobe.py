"""衣櫃用的每一件，各存一個 glb。座標：人朝 +Z、腳在 y=0、公尺。-- [名字…]（不寫就全部）"""
import sys,os,json,math; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy,bmesh
from mathutils import Matrix,Vector
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.join(HERE,'..','out'); MO=os.path.join(HERE,'..','..','站','raw'); os.makedirs(MO,exist_ok=True)
want=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []; D=bpy.data; R=Matrix.Rotation(math.pi,4,'Z')
TILE=dict(ephod=(96*.0011,64*.0011,0),ephodx=(96*.0011,64*.0011,1),hosh=(96*.00055,64*.00055,0),sash=(.222,.074,0))
def opened(k): bpy.ops.wm.open_mainfile(filepath=os.path.join(OUT,k+'.blend')); bpy.context.view_layer.update()
def pick(*names,coll=None): return [o for o in D.objects if o.type=='MESH' and o.name.split('.')[0].rstrip('0123456789') in names and (coll is None or o.users_collection[0].name in coll)]
def src(n): return D.objects.get(n) or D.objects['x_'+n]
def bake(objs,tris):
    """tris：每一類物件合起來要留多少三角形。"""
    dg=bpy.context.evaluated_depsgraph_get(); q=[]
    for o in objs:
        me=D.meshes.new_from_object(o.evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg); m0=o.data.materials[0].name.split('.')[0]; bm=bmesh.new(); bm.from_mesh(me); bm.transform(R@o.matrix_world); uv=bm.loops.layers.uv.active
        if uv and m0 in TILE:
            w,h,sw=TILE[m0]
            for f in bm.faces:
                for l in f.loops: u,v=l[uv].uv; l[uv].uv=(-v/w,u/h) if sw else (u/w,v/h)
        bm.to_mesh(me); bm.free(); x=D.objects.new('w_'+o.name,me); bpy.context.scene.collection.objects.link(x); x['k']=o.name.split('.')[0].rstrip('0123456789'); q.append(x)
    G={}
    for x in q: G.setdefault(x['k'],[]).append(x)
    for k,xs in G.items():
        n=sum(sum(len(p.vertices)-2 for p in x.data.polygons) for x in xs); t=tris.get(k)
        if t and t<n:
            for x in xs: d=x.modifiers.new('d','DECIMATE'); d.ratio=t/n
    return q
def join(q,name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in q:
        bpy.context.view_layer.objects.active=o; o.select_set(True)
        for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
        o.select_set(False)
    for o in q: o.select_set(True)
    bpy.context.view_layer.objects.active=q[0]
    if len(q)>1: bpy.ops.object.join()
    for x in (D.objects.get(name),D.meshes.get(name)):
        if x and x not in (q[0],q[0].data): x.name='x_'+name
    q[0].name=name; q[0].data.name=name; return q[0]
def save(fn,parts,tris={}):
    """parts：{ 物件名字: [Blender 物件…] }"""
    if want and fn not in want: return
    q=[join(bake(v,tris),k) for k,v in parts.items() if v]
    for m in {m for o in q for m in o.data.materials if m}: m.use_nodes=False
    bpy.ops.object.select_all(action='DESELECT')
    for o in q: o.select_set(True)
    p=os.path.join(MO,fn+'.glb'); bpy.ops.export_scene.gltf(filepath=p,export_format='GLB',use_selection=True,use_active_scene=True,export_yup=True,export_apply=True,export_materials='EXPORT',export_animations=False,export_normals=True,export_tangents=False,export_image_format='NONE',export_extras=False)
    print('GLB',fn,round(os.path.getsize(p)/1024),'KB',{o.name:sum(len(f.vertices)-2 for f in o.data.polygons) for o in q},flush=True)
    for o in q: D.objects.remove(o,do_unlink=True)
if not want or 'body' in want: opened('mannequin'); save('body',{'body':pick('body')},{'body':15000})
if not want or 'trousers' in want:
    opened('trousers')
    for o in pick('trousers'):   # 褲腳的小疙瘩磨平，褲腰和褲腳的邊不動
        bm=bmesh.new(); bm.from_mesh(o.data); lo=min(v.co.z for v in bm.verts); vs=[v for v in bm.verts if lo+.012<v.co.z<.985]
        for _ in range(26): bmesh.ops.smooth_vert(bm,verts=vs,factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
        bm.to_mesh(o.data); bm.free()
    save('trousers',{'trousers':pick('trousers'),'cord':pick('cord','cordend','bow','knot')},{'trousers':16000,'cord':1200,'cordend':900,'bow':900,'knot':700})
if not want or {'tunic','sash','cap'}&set(want):
    opened('priest'); save('tunic',{'tunic':pick('ketonet')},{'ketonet':26000}); save('sash',{'sash':pick('sash_','sashend',coll=['腰帶']),'sashknot':pick('knot',coll=['腰帶'])},{'sash_':7000,'knot':1000}); save('cap',{'cap':pick('cap_','cap_top')},{'cap_':17000,'cap_top':1600})
if not want or 'check' in want: opened('robe'); save('check',{'check':pick('ketonet')},{'ketonet':26000})
if not want or {'robe','ephod','band','breast','crown','plate','bell'}&set(want):
    opened('high')
    save('robe',{'robe':pick('meil'),'trim':pick('neckedge','armedge')},{'meil':26000,'neckedge':5000,'armedge':2400})
    if not want or 'bell' in want:
        P=[dict(k=o.name.split('.')[0][:4],p=[round(v,5) for v in (R@o.matrix_world).translation],a=round((R@o.matrix_world).to_euler().z,4)) for o in D.objects if o.name.split('.')[0] in('bell36','pom36')]
        json.dump([[1 if x['k']=='bell' else 0,round(x['p'][0],5),round(x['p'][2],5),round(-x['p'][1],5),x['a']] for x in P],open(os.path.join(HERE,'..','..','站','src','data','bells.json'),'w')); print('BELLS',len(P))
    save('ephod',{'apron':pick('apron'),'strap':pick('strap'),'gold':pick('oseat','obezel'),'onyx':pick('ostone'),'onyxname':pick('on')},{'apron':26000,'on':7000})
    save('band',{'band':pick('cheshev_'),'bandtie':pick('bandend',coll=['以弗得'])+pick('knot',coll=['以弗得'])})
    BR=dict(cloth=[o for o in pick('cloth',coll=['胸牌']) if o.name.split('.')[0]=='cloth1']+pick('fold',coll=['胸牌']),back=[o for o in pick('cloth',coll=['胸牌']) if o.name.split('.')[0]=='cloth0'],setting=pick('bezel','seat',coll=['胸牌']),gold=pick('ring',coll=['胸牌'])+pick('chain','ouch'),lace=pick('lace')+pick('knot',coll=['胸牌']))
    for i in range(12): BR[f'stone{i}']=[src(f'stone{i}')]; BR[f'name{i}']=[src(f'name{i}')]
    save('breast',BR,{'name':9000,'chain':6000,'knot':900}); save('crown',{'crown':pick('crown_','crown_top')},{'crown_':24000,'crown_top':1600}); save('plate',{'plate':pick('plate'),'platetext':pick('platetext'),'platecord':pick('platecord','platetail')+pick('knot',coll=['金牌'])},{'platetext':2600,'knot':500})
if 'vest' in want:   # 背心式：從腋下到胯，前後都包住；肩帶、帶子、肩石和圍裙式共用
    opened('high'); import numpy as np, garments as G, pieces as P
    M={a:D.materials[n] for a,n in json.loads(bpy.context.scene['M']).items()}; lm=P.Layer(*D.collections['外袍'].objects); A=np.linspace(P.FRONT,P.FRONT+2*math.pi,181); Z=np.linspace(1.015,1.338,46); Rr=lm.grid(A,Z,sm=8,wrap=True)+.0042
    for i in range(len(Z)): t=max(0,(1.10-Z[i])/.085); Rr[i]+=.006*t*t
    v=P.sheet('vest',M['ephod'],A,Z,Rr,t=.0022,wrap=True)
    for o in D.objects:
        if o.name.split('.')[0]=='apron': o.hide_render=True
    if 'look' in want:
        import shot as S; rig=S.studio(); [S.ortho(rig,a,f'vest_{a}',px=760) for a in (0,70,180)]
    save('vest',{'vest':[v]},{'vest':14000})
