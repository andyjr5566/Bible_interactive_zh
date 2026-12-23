import bpy,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import shot as S
from mathutils import Vector
bpy.ops.wm.open_mainfile(filepath=os.path.join(S.OUT,'tab.blend'))
for i in bpy.data.images:
    if i.name in ('Image_3','Image_7','Image_4'): i.filepath_raw=os.path.join(S.OUT,i.name+'.png'); i.file_format='PNG'; i.save()
sc=bpy.context.scene; sc.render.engine='BLENDER_EEVEE'; sc.eevee.taa_render_samples=12; sc.eevee.use_raytracing=True; w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[1].default_value=.02
for x,y,z,e,s in ((-14.5,-4,5.3,900,.3),(-5,0,6,200,3)):
    d=bpy.data.lights.new('l','POINT'); d.energy=e; d.shadow_soft_size=s; d.color=(1,.62,.3); o=bpy.data.objects.new('l',d); o.location=(x,y,z); sc.collection.objects.link(o)
c=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); sc.collection.objects.link(c); c.data.lens=24; c.location=(-6.0,.6,2.0); c.rotation_euler=(Vector((-24,0,4.2))-c.location).to_track_quat('-Z','Y').to_euler(); sc.camera=c
sc.render.resolution_x,sc.render.resolution_y=960,540; sc.view_settings.view_transform='AgX'; sc.render.filepath=os.path.join(S.OUT,'tab1.png'); bpy.ops.render.render(write_still=True)
