# 看羊：三個角度＋走路的一格
import bpy,sys,math
from mathutils import Vector as V
out=sys.argv[-1]; sc=bpy.context.scene
C={'s_wool':(.75,.62,.42),'s_coat':(.22,.12,.07),'s_face':(.35,.19,.09),'s_horn':(.62,.5,.3),'s_dark':(.05,.03,.02),'s_eye':(.01,.01,.01),'rope':(.5,.35,.15)}
for m in bpy.data.materials:
    if m.name in C: m.node_tree.nodes['Principled BSDF'].inputs[0].default_value=(*C[m.name],1)
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes[0].inputs[0].default_value=(.55,.6,.7,1); w.node_tree.nodes[0].inputs[1].default_value=.6
s=bpy.data.objects.new('s',bpy.data.lights.new('s','SUN')); s.data.energy=3.5; s.rotation_euler=(.8,.2,-.7); sc.collection.objects.link(s)
c=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(c); sc.camera=c; c.data.type='ORTHO'; c.data.ortho_scale=1.75
sc.render.engine='BLENDER_EEVEE'; sc.render.resolution_x=640; sc.render.resolution_y=560; sc.view_settings.view_transform='AgX'; arm=bpy.data.objects['arm']
for i,(ang,act,f) in enumerate(((15,None,0),(55,None,0),(90,'Walk',5),(130,'Walk',14))):
    if act: arm.animation_data.action=bpy.data.actions[act]; sl=getattr(arm.animation_data,'action_slot',None); arm.animation_data.action_slot=bpy.data.actions[act].slots[0]; sc.frame_set(f)
    r=math.radians(ang); d=V((math.sin(r),-math.cos(r),.18)); m=V((0,-.12,.60)); c.location=m+d*5; c.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler(); sc.render.filepath=f'{out}_{i}.png'; bpy.ops.render.render(write_still=True)
