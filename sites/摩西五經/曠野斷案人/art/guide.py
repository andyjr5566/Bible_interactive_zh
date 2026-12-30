"""Run Blender 5.2 -b -P art/guide.py, then python art/guide.py."""
from pathlib import Path
import sys

ART = Path(__file__).resolve().parent
OUT = ART.parent / 'public' / 'ui'


def render_hand():
    import bpy
    from mathutils import Vector

    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 16
    scene.render.film_transparent = True
    scene.view_settings.view_transform = 'Standard'
    scene.render.resolution_x = scene.render.resolution_y = 768
    scene.render.resolution_percentage = 100
    scene.render.filepath = str(ART / 'guide-hand.png')
    scene.world = bpy.data.worlds.new('Sky')
    scene.world.color = (1.95, 1.78, 1.61)

    def oval(center, radii, angle=0):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, location=center)
        obj = bpy.context.object
        obj.scale = radii
        obj.rotation_euler.y = angle

    # Thumb-side view of the right hand. The curled fingers face left.
    oval((.28, 0, -.18), (.48, .42, .69))
    oval((.22, 0, -.61), (.37, .34, .38))
    oval((0, 0, .78), (.183, .19, .52))
    oval((.045, 0, .44), (.212, .23, .35), -.12)
    for x, z, radius in [(-.42,.34,.19), (-.42,-.02,.185), (-.34,-.35,.165)]:
        oval((x, -.08, z), (radius, .23, radius))
        oval((x+.21, -.06, z), (.32, .23, radius*.95))
    oval((.26, -.28, -.19), (.33, .29, .45), -.48)
    oval((.045, -.435, .13), (.18, .175, .39), -.83)
    oval((-.16, -.47, .31), (.16, .15, .21), -.85)
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.join()
    hand = bpy.context.object
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    hand.data.remesh_voxel_size = .024
    bpy.ops.object.voxel_remesh()
    smooth = hand.modifiers.new('Round contours','SMOOTH')
    smooth.iterations = 9
    bpy.ops.object.modifier_apply(modifier=smooth.name)
    reduce = hand.modifiers.new('Facets','DECIMATE')
    reduce.ratio = 620 / len(hand.data.polygons)
    bpy.ops.object.modifier_apply(modifier=reduce.name)

    def material(code):
        mat = bpy.data.materials.new(code)
        mat.diffuse_color = tuple((int(code[i:i+2],16)/255)**2.2 for i in (0,2,4)) + (1,)
        mat.roughness = 1.0
        mat.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value = mat.diffuse_color
        return mat

    hand.data.materials.append(material('bd8357'))
    rings = [(-1.22,.52),(-.83,.44),(-.83,.48),(-.72,.48)]
    from math import cos, sin, tau
    count = 14
    verts = [(.22+r*cos(i*tau/count),r*sin(i*tau/count),z)
             for z,r in rings for i in range(count)]
    faces = [tuple(reversed(range(count)))]
    for k in range(3):
        for i in range(count):
            a = k*count+i
            b = k*count+(i+1)%count
            faces.append((a,b,b+count,a+count))
    faces.append(tuple(range(3*count,4*count)))
    mesh = bpy.data.meshes.new('Sleeve')
    mesh.from_pydata(verts, [], faces)
    sleeve = bpy.data.objects.new('Sleeve',mesh)
    scene.collection.objects.link(sleeve)
    for code in ('4a6382','f8dfb0'):
        mesh.materials.append(material(code))
    for face in mesh.polygons:
        face.material_index = int(face.index>count)
    union = hand.modifiers.new('Wrist','BOOLEAN')
    union.operation = 'UNION'
    union.material_mode = 'TRANSFER'
    union.object = sleeve
    bpy.ops.object.modifier_apply(modifier=union.name)
    bpy.data.objects.remove(sleeve,do_unlink=True)
    bpy.ops.object.camera_add(location=(0,-8,0),rotation=(1.570796,0,0))
    scene.camera = bpy.context.object
    scene.camera.data.type = 'ORTHO'
    scene.camera.data.ortho_scale = 2.68
    bpy.ops.object.light_add(type='SUN',location=(-4,-4,6))
    sun = bpy.context.object
    sun.rotation_euler = (-sun.location).to_track_quat('-Z','Y').to_euler()
    sun.data.energy = 2.75
    sun.data.color = (1,.84,.69)
    bpy.ops.render.render(write_still=True)


def portrait():
    import numpy as np
    from PIL import Image, ImageDraw
    import subprocess
    subprocess.run(['node','art/guide.mjs'],cwd=ART.parent,check=True)
    triangles = np.fromfile(ART/'guide-pose.bin',dtype=np.float32).reshape(-1,12)
    size = 768
    pixels = np.zeros((size,size,4),dtype=np.uint8)
    depth = np.full((size,size),-np.inf)
    for row in triangles:
        points = row[:9].reshape(3,3)
        points[:,:2] = (points[:,:2]-[.015,1.57])*[777,-777]+384
        x,y,z = points.T
        left,top = np.maximum(0,np.floor([x.min(),y.min()]).astype(int))
        right,bottom = np.minimum(size,np.ceil([x.max(),y.max()]).astype(int))
        if left>=right or top>=bottom:
            continue
        u,v = x[1:]-x[0],y[1:]-y[0]
        det = u[0]*v[1]-u[1]*v[0]
        if abs(det)<.001:
            continue
        dx = np.arange(left,right)+.5-x[0]
        dy = np.arange(top,bottom)[:,None]+.5-y[0]
        a = (dx*v[1]-dy*u[1])/det
        b = (dy*u[0]-dx*v[0])/det
        h = z[0]+a*(z[1]-z[0])+b*(z[2]-z[0])
        region = depth[top:bottom,left:right]
        mask = (a>=0)&(b>=0)&(a+b<=1)&(h>region)
        region[mask] = h[mask]
        pixels[top:bottom,left:right][mask] = [*np.clip(row[9:]*255,0,255),255]
    base = Image.new('RGBA',(size,size))
    draw = ImageDraw.Draw(base)
    circle = (8,12,759,763)
    draw.ellipse(circle,'#f0dcb4',outline='#6b4230',width=7)
    clip = Image.new('L',base.size)
    ImageDraw.Draw(clip).ellipse(circle,255)
    pixels[390:,:,3] &= np.asarray(clip)[390:]
    base.alpha_composite(Image.fromarray(pixels))
    return base


def finish_hand():
    from PIL import Image
    source = Image.open(ART/'guide-hand.png').convert('RGBA')
    alpha = source.getchannel('A').point(lambda a: 255 if a >= 128 else 0)
    left, top, right, bottom = alpha.getbbox()
    tip = alpha.crop((left, top, right, top+6)).getbbox()
    center = left + (tip[0]+tip[2])//2
    scale = (bottom-top)/240
    image = source.transform((256,256), Image.Transform.EXTENT,
                             (center-128*scale, top-8*scale,
                              center+128*scale, top+248*scale),
                             Image.Resampling.BICUBIC)
    path = OUT/'guide-hand.webp'
    image.save(path, quality=95, method=6)
    image = Image.open(path)
    print(path.stat().st_size, image.getbbox())
    assert path.stat().st_size < 25000
    sheet = Image.new('RGB', (480,256), '#f3bd8e')
    sheet.paste(image, (0,0), image)
    for i, angle in enumerate((0,180,45)):
        tile = image.rotate(angle, Image.Resampling.BICUBIC).resize((72,72), Image.Resampling.LANCZOS)
        sheet.paste(tile, (264+i*72,90), tile)
    sheet.save(ART/'guide-check.png')


def finish():
    from PIL import Image
    sheet = Image.new('RGB',(816,792))
    for i, (name,source,size) in enumerate([
        ('hand',Image.open(OUT/'guide-hand.webp'),256), ('aaron',portrait(),192)
    ]):
        path = OUT/f'guide-{name}.webp'
        image = source.resize((size,size),Image.Resampling.LANCZOS)
        if name == 'aaron':
            image.save(path,quality=95,method=6)
        print(path.name,path.stat().st_size,image.getbbox())
        assert path.stat().st_size<25000
        image = Image.open(path)
        for j,color in enumerate(['#f3bd8e','#b97f8c','#6b4230']):
            x,y = j*272,i*396
            sheet.paste(color,(x,y,x+272,y+396))
            for width,offset,top in [(256,8,0),(72,54,284),(56,159,292)]:
                tile = image.resize((width,width),Image.Resampling.LANCZOS)
                sheet.paste(tile,(x+offset,y+top),tile)
    sheet.save(ART/'guide-check.png')


if 'bpy' in sys.modules:
    render_hand()
else:
    finish_hand()
    if "--portrait" in sys.argv:
        finish()
