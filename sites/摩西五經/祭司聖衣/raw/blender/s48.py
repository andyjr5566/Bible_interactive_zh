"""第 48 拍：香放在火上，煙遮住施恩座。-- 起 迄 寬 高 取樣"""
import sys,os,time; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy,math; import shot as S, holy as Hh; from garments import np,L
from mathutils import Vector
a=[int(x) for x in sys.argv[sys.argv.index('--')+1:]]; f0,f1,w,h,sm=a; K=Hh.K; step=int(os.environ.get('STEP','1'))
for o in list(bpy.data.objects): bpy.data.objects.remove(o,do_unlink=True)
g=Hh.gold_mat(); wood=L.pbr('dw','#2b1c10',.9); AY=30*K
for s in (-1,1):
    for i in range(8): Hh.box('board',(s*(Hh.HW+.04),(24.2+1.5*(i+.5))*K,Hh.HT/2),(.08,1.5*K-.010,Hh.HT),g,.007)
for i in range(8): Hh.box('board',((-4.5+1.29*(i+.0))*K,34.6*K+.04,Hh.HT/2),(1.29*K-.010,.08,Hh.HT),g,.007)
c=Hh.veil(0,'ceil'); c.data.materials.clear(); c.data.materials.append(Hh.G.picture('ceilm','veil.png','veil_h.png',1,1,rough=.9))
for v in c.data.vertices: x,y,z=v.co; v.co=(x,23.5*K+(Hh.HT-z)/Hh.HT*12*K,Hh.HT-.02+y*.6)
Hh.ground().location=(0,13,0); o,R=Hh.load_furniture()
for x in o:
    if x.type=='MESH' and x.name.startswith('Ark'): me=x.data.copy(); me.transform(R); n=bpy.data.objects.new('A_'+x.name,me); bpy.context.scene.collection.objects.link(n); me.materials.clear(); me.materials.append(g)
for x in o: bpy.data.objects.remove(x,do_unlink=True)
Hh.engine(w,h,sm,exp=.55,haze=0); e=bpy.context.scene.eevee; e.volumetric_tile_size='4'; e.volumetric_samples=72; e.volumetric_end=8; e.volumetric_start=.3; e.use_volumetric_shadows=False
# 香爐：長柄的淺盤，裡面是炭
CX,CY=.18,12.15; G=Hh.G; P=Hh.P; pan=P.lathe('pan',[(0,.012),(.10,.012),(.125,.030),(.135,.055),(.141,.056),(.133,.024),(.105,0),(0,0)],g,40); pan.location=(CX,CY,.0); hd=G.tube('hd',[(CX,CY-.12,.045),(CX+.01,CY-.25,.055),(CX+.02,CY-.42,.050)],[.012,.010,.013],g,seg=14,cap=True)
em=L.pbr('coal','#1a0f0a',.9); nt=em.node_tree; b=L.bsdf_of(em); tc=nt.nodes.new('ShaderNodeTexCoord'); n=L.noise_tex(nt,tc.outputs['Object'],34,3); b.inputs['Emission Color'].default_value=(1,.22,.04,1); st=L.math_node(nt,'MULTIPLY',L.math_node(nt,'POWER',n,6),190); nt.links.new(st,b.inputs['Emission Strength'])
import random; rnd=random.Random(2)
import bmesh
for i in range(46):
    r=.095*math.sqrt(rnd.random()); t=rnd.random()*6.28; bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=2,radius=rnd.uniform(.012,.021))
    for v in bm.verts: v.co*=1+rnd.uniform(-.16,.16)
    me=bpy.data.meshes.new('c'); bm.to_mesh(me); bm.free(); q=P.add('coalp',me,em); q.location=(CX+r*math.cos(t),CY+r*math.sin(t),.026+.014*rnd.random()+.018*(1-r/.095)); q.scale=(1,1,.7)
coal=Hh.light('POINT','coal',(CX,CY-.05,.24),26,.10,(1,.42,.15)); coal.data.volume_factor=1.1; am=Hh.light('AREA','amb',(-1.5,11.2,3.4),16,1.6,(1,.80,.60),(0,13.4,.9)); am.data.volume_factor=.55; bk=Hh.light('AREA','back',(1.4,14.6,3.3),10,1.2,(.80,.84,1),(0,12.8,.8)); bk.data.volume_factor=.8
# 煙
m=L.new_mat('smoke'); nt=m.node_tree; [nt.nodes.remove(x) for x in list(nt.nodes) if x.type=='BSDF_PRINCIPLED']; N=nt.nodes.new; k=nt.links.new; M=lambda op,x,y=None:L.math_node(nt,op,x,y)
geo=N('ShaderNodeNewGeometry'); mp=N('ShaderNodeMapping'); k(geo.outputs['Position'],mp.inputs[0]); mp.inputs['Scale'].default_value=(1,1,.62); n1=N('ShaderNodeTexNoise'); n1.noise_dimensions='4D'; n1.inputs['Scale'].default_value=2.6; n1.inputs['Detail'].default_value=6; n1.inputs['Roughness'].default_value=.58; n1.inputs['Distortion'].default_value=.9; k(mp.outputs[0],n1.inputs['Vector'])
sp=N('ShaderNodeSeparateXYZ'); k(geo.outputs['Position'],sp.inputs[0]); vT=N('ShaderNodeValue'); vC=N('ShaderNodeValue')   # vT：煙柱高度；vC：雲的厚薄
dx=M('SUBTRACT',sp.outputs[0],CX); dy=M('SUBTRACT',sp.outputs[1],CY); wob=M('MULTIPLY',M('SUBTRACT',n1.outputs[0],.5),M('MULTIPLY',sp.outputs[2],.75)); rr=M('SQRT',M('ADD',M('MULTIPLY',M('ADD',dx,wob),M('ADD',dx,wob)),M('MULTIPLY',dy,dy)))
wd=M('ADD',.06,M('MULTIPLY',sp.outputs[2],.17)); col=M('MULTIPLY',M('MAXIMUM',0,M('SUBTRACT',1,M('DIVIDE',rr,wd))),M('MULTIPLY',L.math_node(nt,'SUBTRACT',vT.outputs[0],sp.outputs[2],True),1.0)); plume=M('MULTIPLY',col,M('ADD',2.2,M('MULTIPLY',n1.outputs[0],5)))
ax=M('DIVIDE',sp.outputs[0],1.15); ay=M('DIVIDE',M('SUBTRACT',sp.outputs[1],AY-.35),1.0); az=M('DIVIDE',M('SUBTRACT',sp.outputs[2],1.20),.62); d2=M('SQRT',M('ADD',M('ADD',M('MULTIPLY',ax,ax),M('MULTIPLY',ay,ay)),M('MULTIPLY',az,az)))
cl=M('MAXIMUM',0,M('SUBTRACT',M('ADD',M('MULTIPLY',vC.outputs[0],1.45),M('MULTIPLY',M('SUBTRACT',n1.outputs[0],.5),1.9)),d2)); den=M('ADD',plume,M('MULTIPLY',M('MINIMUM',cl,.55),M('MULTIPLY',vC.outputs[0],8)))
v=N('ShaderNodeVolumePrincipled'); v.inputs['Color'].default_value=(.86,.84,.80,1); v.inputs['Anisotropy'].default_value=.25; k(den,v.inputs['Density']); k(v.outputs[0],next(x for x in nt.nodes if x.type=='OUTPUT_MATERIAL').inputs['Volume']); Hh.box('smokebox',(0,13.1,1.65),(4.3,3.6,3.2),m,0)
T0=time.time(); D=os.path.join(S.OUT,os.environ.get('FD','f')+'48'); os.makedirs(D,exist_ok=True); mpv=mp.inputs['Location']
for f in range(f0,f1+1,step):
    t=f/24; u=min(1,t/7.0); vT.outputs[0].default_value=min(4.2,max(0,(t-.3))*1.15); q=min(1,max(0,(t-1.6)/4.6)); vC.outputs[0].default_value=.78*q*q*(3-2*q); n1.inputs['W'].default_value=t*.16; mpv.default_value=(0,0,-t*.24); coal.data.energy=26*(1+.09*math.sin(t*5.1)+.05*math.sin(t*12.7))
    Hh.cam((-.62+.10*u,10.80+.14*u,1.50),(.05,13.1,.50+.08*u),25); bpy.context.scene.render.filepath=os.path.join(D,f'{f:04d}.png'); bpy.ops.render.render(write_still=True); print('FR',f,round(time.time()-T0,1),flush=True)
