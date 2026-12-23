import bpy,sys,math
from mathutils import Vector as V
out=sys.argv[-1]; sc=bpy.context.scene
C={'p_dove':(.55,.36,.24),'p_dovew':(.26,.17,.12),'p_beak':(.35,.12,.08),'p_eye':(.01,.01,.01),'p_band':(.05,.05,.05),'p_crop':(.3,.12,.08),'s_wool':(.75,.62,.42)}
for m in bpy.data.materials:
    if m.name in C: m.node_tree.nodes['Principled BSDF'].inputs[0].default_value=(*C[m.name],1)
def sub(n): o=bpy.data.objects[n]; return [o,*o.children_recursive]
def show(on):
    for o in bpy.data.objects:
        if o.type=='MESH': o.hide_render=True
    for n in on:
        for o in sub(n): o.hide_render=False
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes[0].inputs[0].default_value=(.55,.6,.7,1); w.node_tree.nodes[0].inputs[1].default_value=.6
s=bpy.data.objects.new('s',bpy.data.lights.new('s','SUN')); s.data.energy=3.5; s.rotation_euler=(.8,.2,-.7); sc.collection.objects.link(s)
c=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(c); sc.camera=c; c.data.type='ORTHO'; sc.render.engine='BLENDER_EEVEE'; sc.render.resolution_x=640; sc.render.resolution_y=480; sc.view_settings.view_transform='AgX'
def shot(i,ang,up,size,z):
    r=math.radians(ang); d=V((math.sin(r),-math.cos(r),up)).normalized(); c.data.ortho_scale=size; m=V((0,0,z)); c.location=m+d*5; c.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler(); sc.render.filepath=f'{out}_{i}.png'; bpy.ops.render.render(write_still=True)
show(['dove']); [setattr(o,'hide_render',True) for n in ('dove_sl','dove_sr') for o in sub(n)]; shot(0,50,.3,.40,.06); shot(1,100,.2,.40,.06)
show(['dove']); [setattr(o,'hide_render',True) for n in ('dove_fl','dove_fr') for o in sub(n)]; shot(2,30,.9,.62,.06); shot(3,180,1.2,.62,.06)
show(['crop']); shot(4,30,.7,.2,.01); show(['fleece']); shot(5,30,.6,.8,.08)
