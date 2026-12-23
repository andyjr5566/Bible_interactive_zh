"""正交三視圖的燈光與輸出。"""
import bpy,math,os,time
from mathutils import Vector
OUT=os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','out'))
def studio(world=.55,key=3.2):
    sc=bpy.context.scene; w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True
    bg=next(n for n in w.node_tree.nodes if n.type=='BACKGROUND'); bg.inputs[0].default_value=(1,.97,.92,1); bg.inputs[1].default_value=world
    r=sc.render; r.engine='BLENDER_EEVEE'; r.film_transparent=True; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'
    sc.eevee.taa_render_samples=32; sc.eevee.use_raytracing=True
    try: sc.eevee.use_fast_gi=True; sc.eevee.fast_gi_method='GLOBAL_ILLUMINATION'
    except Exception as e: print(e)
    sc.view_settings.view_transform='AgX'; sc.view_settings.exposure=-.12
    try: sc.view_settings.look='AgX - Medium High Contrast'
    except Exception as e: print(e)
    rig=bpy.data.objects.new('rig',None); sc.collection.objects.link(rig)
    for n,loc,e,s,c in(('k',(-2.2,3.2,3.2),key*60,1.2,(1,.95,.86)),('f',(3,2.4,1.6),key*14,2.5,(.86,.92,1)),('r',(1.5,-3,3),key*34,1.0,(1,.97,.9))):
        d=bpy.data.lights.new(n,'AREA'); d.energy=e; d.size=s; d.color=c; o=bpy.data.objects.new(n,d); sc.collection.objects.link(o); o.location=loc
        o.rotation_euler=(Vector((0,0,1))-Vector(loc)).to_track_quat('-Z','Y').to_euler(); o.parent=rig
    return rig
def ortho(rig,ang,name,center=(0,0,.93),h=1.95,px=1100,asp=.6,elev=0,persp=None):
    """ang：0 正面、90 人物左側、180 背面。"""
    sc=bpy.context.scene; a=math.radians(ang); c=Vector(center)
    cam=bpy.data.objects.get('cam') or bpy.data.objects.new('cam',bpy.data.cameras.new('cam'))
    if cam.name not in sc.collection.objects: sc.collection.objects.link(cam)
    d=Vector((-math.sin(a)*math.cos(elev),math.cos(a)*math.cos(elev),math.sin(elev))); cam.location=c+d*5; cam.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler()
    cam.data.type='ORTHO'; cam.data.ortho_scale=h; cam.data.sensor_fit='VERTICAL'; sc.camera=cam; rig.rotation_euler=(0,0,a)
    r=sc.render; r.resolution_x=int(px*asp); r.resolution_y=px; r.filepath=os.path.join(OUT,name+'.png'); t=time.time(); bpy.ops.render.render(write_still=True); print('RENDER',name,round(time.time()-t,1)); return r.filepath
