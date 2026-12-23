"""設計圖的底圖：每件衣服三個方向。-- 檔名"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy,shot as S
J={'trousers':[('褲子',['褲子'],0,.815,.60)],
'robe':[('內袍',['內袍'],0,.77,1.60),('外袍',['外袍','領口','袖口邊','鈴鐺石榴'],0,.83,1.62)],
'priest':[('腰帶',['內袍','腰帶'],0,.77,1.60),('裹頭巾',None,1,1.665,.40),('一般祭司',None,1,.93,1.95)],
'high':[('以弗得',['以弗得','肩石'],0,.86,1.60),('胸牌',['胸牌','金鍊'],0,1.325,.36,.16),('冠冕金牌',None,1,1.70,.42),('大祭司',None,1,.93,1.95)],
'atone':[('七月初十',None,1,.93,1.95)]}
k=sys.argv[sys.argv.index('--')+1]; bpy.ops.wm.open_mainfile(filepath=os.path.join(S.OUT,k+'.blend')); r=S.studio(); bpy.context.scene.eevee.taa_render_samples=12
C=bpy.data.collections; inC={o.name for c in C for o in c.objects}; keep={o.name:o.hide_render for o in bpy.data.objects}
only=sys.argv[sys.argv.index('--')+2:]
for n,vis,body,z,h,*cy in J[k]:
    if only and n not in only: continue
    for o in bpy.data.objects:
        if o.type=='LIGHT' or o.type=='CAMERA': continue
        if vis is None: o.hide_render=keep[o.name]
        elif o.name in inC: o.hide_render=not any(o.name in C[v].objects for v in vis)
        else: o.hide_render=True
    if n=='冠冕金牌':
        for v in ('外袍','領口','袖口邊','以弗得','肩石','金鍊','胸牌','鈴鐺石榴'): 
            for o in C[v].objects: o.hide_render=True
    for a in (0,90,180): S.ortho(r,a,f'sheet/{n}_{a}',(0,cy[0] if cy else -.02,z),h,900,.72 if h<1 else .62)
