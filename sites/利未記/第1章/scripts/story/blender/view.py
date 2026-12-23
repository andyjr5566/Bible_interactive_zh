# 看模型：blender -b out/x.blend -P view.py -- 輸出.png [中心z 高]
import bpy, sys, math
from mathutils import Vector as V
a = sys.argv[sys.argv.index('--') + 1:]; sc = bpy.context.scene; cz = float(a[1]) if len(a) > 1 else .9; H = float(a[2]) if len(a) > 2 else 2.0
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes[0].inputs[0].default_value = (.55, .6, .7, 1); w.node_tree.nodes[0].inputs[1].default_value = .6
s = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); s.data.energy = 3.5; s.rotation_euler = (.9, .1, -.7); sc.collection.objects.link(s)
c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(c); sc.camera = c; c.data.type = 'ORTHO'; c.data.ortho_scale = H
sc.render.engine = 'BLENDER_EEVEE'; sc.render.resolution_x = 520; sc.render.resolution_y = 760; sc.view_settings.view_transform = 'AgX'
import os
for i, ang in enumerate((0, 50, 180)):
    r = math.radians(ang); d = V((math.sin(r), -math.cos(r), .12)); m = V((0, 0, cz)); c.location = m + d * 6; c.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = a[0].replace('.png', f'_{i}.png'); bpy.ops.render.render(write_still=True)
