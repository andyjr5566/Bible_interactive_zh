"""做出一套衣服，存成 .blend。用法：-- 套名"""
import sys,os,time; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy
for o in list(bpy.data.objects): bpy.data.objects.remove(o,do_unlink=True)
import garments as G, pieces as P
from garments import L
from mathutils import Vector
full=sys.argv[sys.argv.index('--')+1]; W=full.endswith('_w'); kind=full[:-2] if W else full; t=time.time(); OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','out')
import json
C_=bpy.context
def group(n,obs):
    c=bpy.data.collections.new(n); bpy.context.scene.collection.children.link(c)
    for o in obs:
        for k in list(o.users_collection): k.objects.unlink(o)
        c.objects.link(o)
    print(n,len(obs),round(time.time()-t,1)); return obs
def face(age):
    dark=age<60; f.ch['brows'].data.materials.clear(); hm=P.hair_mat('#1d1410' if dark else '#a9a397'); f.ch['brows'].data.materials.append(hm); P.beard(f,hm,age)
    if not dark: P.aged(f)
def save(k):
    for m in M.values(): m.use_fake_user=True
    bpy.context.scene['M']=json.dumps({a:m.name for a,m in M.items()}); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT,k+'.blend')); print('BUILT',k,round(time.time()-t,1))
ZS=1.245
if kind in ('high','vest'):
    bpy.ops.wm.open_mainfile(filepath=os.path.join(OUT,'robe_w.blend' if W else 'robe.blend')); D=bpy.data; M={a:D.materials[n] for a,n in json.loads(bpy.context.scene['M']).items()}; me=list(D.collections['外袍'].objects); bpy.context.view_layer.update()
    f=type('F',(),{})(); f.body=next(o for o in D.objects if o.name.endswith('_body')); H=P.Head(f); lm=P.Layer(*me)
    e,tops,fl,_=P.ephod(lm,M); group('以弗得',e); mt=P.mount(fl,tops,M,lm); on=[o for o in mt if o.name.split('.')[0] in ('oseat','obezel','ostone','on')]; ch=[o for o in mt if o.name.split('.')[0] in ('chain','ouch')]; group('肩石',on); group('金鍊',ch); group('胸牌',[o for o in mt if o not in on and o not in ch]);
    for o in D.collections['腰帶'].objects: o.hide_render=True
    c=group('冠冕',P.crown(H,M['linen'])); group('金牌',P.plate(H,M,c)); save(full); sys.exit()
f=G.Fig(78,-62) if W else G.Fig(); M=P.gem_mats(G.mats()); H=P.Head(f)
if kind=='trousers': group('褲子',P.trousers(f,M['linen'],M['linen2'])); f.body.hide_render=True; [o.__setattr__('hide_render',True) for o in (f.ch['eyes'],f.ch['brows'])]; save(full); sys.exit()
tun=group('內袍',[G.gown(f,'ketonet',M['check' if kind=='robe' else 'linen'],hem=.06,belt=ZS,pleat=.05,sleeve=(.074,.066) if kind=='robe' else (.084,.070))]); lay=P.Layer(*tun,skip=lambda c:abs(c.x)>.176 and c.z>1.12)
group('腰帶',P.sash(lay,M['linen2' if kind=='atone' else 'sash'],end=.17 if kind=='robe' else .10))
if kind=='robe':
    me=group('外袍',[G.gown(f,'meil',M['blue'],hem=.150,m=.040,flare=.062,pleat=.045,npl=9,sleeve=None,neck=(.100,.092,-.040,1.482),coll=tun,seed=4)]); ne=[]; [ne.extend(q) for q in P.neck_edge(me[0],M['bluetrim'])]; group('領口',ne); group('袖口邊',P.arm_edge(me[0],M['bluetrim'])); group('鈴鐺石榴',P.bells(me[0],M,.150))
if kind=='priest': group('裹頭巾',P.cap(H,M['linen']))
if kind=='atone': group('冠冕',P.crown(H,M['linen']))
face(82 if kind!='priest' else 35); G.bare(f,foot=.66 if kind=='atone' and W else .16); save(full)
