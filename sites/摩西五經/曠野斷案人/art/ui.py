"""Run with Blender -b -P art/ui.py. Python on PATH supplies Pillow.

Title font: art/fonts/ReggaeOne-Regular.ttf (SIL Open Font License, see OFL.txt there).
Pass -- --title-only to rebuild only both title images.
"""
from pathlib import Path
import subprocess
import tempfile
import random
import sys
from math import cos, sin, tau
root = Path(__file__).resolve().parents[1]
out = root / 'public/ui'
TITLE_SCRIPT = r"""
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops, ImageOps
from pathlib import Path
import random, sys
out=Path(sys.argv[1]); S=4; rng=random.Random(59)
font_path=str(out.parents[1]/'art/fonts/ReggaeOne-Regular.ttf')
def make(name,size,rows):
    w,h=size; image=Image.new('RGBA',(w*S,h*S),(0,0,0,0))
    for row,word in enumerate(rows):
        target=w*S*(.90 if len(rows)>1 else .945)
        nominal=190 if len(word)==5 else 188
        if len(rows)>1:
            nominal=225 if row==0 else 212
        f=ImageFont.truetype(font_path,round(nominal*S))
        raw=[f.getlength(c) for c in word]
        target *= .985 if len(rows)>1 and row==1 else 1
        scale=target/(sum(raw)+f.size*.04*(len(word)-1))
        f=ImageFont.truetype(font_path,max(1,round(f.size*scale)))
        widths=[f.getlength(c) for c in word]
        gap=f.size*.04
        line_width=sum(widths)+gap*(len(word)-1)
        x=(w*S-line_width)/2
        cy=h*S*(.45 if len(rows)==1 else (.24 if row==0 else .73))
        for c,advance in zip(word,widths):
            box=f.getbbox(c); gw=box[2]-box[0]; gh=box[3]-box[1]
            mask=Image.new('L',(gw+18*S,gh+18*S),0)
            ImageDraw.Draw(mask).text((9*S-box[0],9*S-box[1]),c,font=f,fill=255)
            if len(rows)>1 and mask.height>168*S:
                mask=mask.resize((mask.width,168*S),Image.Resampling.LANCZOS)
            if c=='\u65b7':
                mask=mask.resize((round(mask.width*.94),mask.height),Image.Resampling.LANCZOS)
            mask=mask.rotate(rng.uniform(-2.2,2.2),resample=Image.Resampling.BICUBIC,expand=True)
            px=round(x+advance/2-mask.width/2); py=round(cy+rng.uniform(-.012,.012)*h*S-mask.height/2)
            outside=ImageOps.invert(mask).point(lambda q:255 if q>128 else 0)
            ImageDraw.floodfill(outside,(0,0),0)
            holes=outside.filter(ImageFilter.GaussianBlur(.45*S))
            hole_layer=Image.new('RGBA',mask.size,'#5c3524'); hole_layer.putalpha(holes)
            image.alpha_composite(hole_layer,(px,py))
            for d in range(25*S,0,-1):
                side=Image.new('RGBA',mask.size,'#5c3524'); side.putalpha(mask)
                image.alpha_composite(side,(px+d,py+d))
            # Fine highlights stay within the face along the upper-left edge.
            inset=mask.filter(ImageFilter.MinFilter(8*S+1))
            rim=ImageChops.subtract(mask,inset)
            upper_left=Image.new('L',mask.size,0)
            ImageDraw.Draw(upper_left).polygon([(0,0),(mask.width,0),(mask.width*.56,mask.height*.54),(0,mask.height*.73)],fill=255)
            rim=ImageChops.multiply(rim,upper_left)
            light=Image.new('RGBA',mask.size,'#ffedc9'); light.putalpha(rim.point(lambda q:min(175,int(q*.78))))
            image.alpha_composite(light,(px,py))
            # Large, clean chisel planes, clipped to each independent glyph.
            face=Image.new('RGBA',mask.size,'#f3dcb0'); d=ImageDraw.Draw(face); fw,fh=mask.size
            d.polygon([(0,0),(fw*.62,0),(fw*.38,fh*.33),(0,fh*.49)],fill='#f8e6c2')
            d.polygon([(fw*.13,fh*.47),(fw*.68,fh*.19),(fw,fh*.52),(fw*.71,fh*.81)],fill='#e7c994')
            d.polygon([(0,fh*.68),(fw*.34,fh*.53),(fw*.59,fh),(fw*.08,fh)],fill='#e2c18b')
            face.putalpha(mask); image.alpha_composite(face,(px,py))
            x+=advance+gap
    image.resize(size,Image.Resampling.LANCZOS).save(out/(name+'.webp'),format='WEBP',quality=100,method=6,lossless=True)
make('title',(1040,232),['\u66e0\u91ce\u65b7\u6848\u4eba'])
make('title-phone',(640,448),['\u66e0\u91ce','\u65b7\u6848\u4eba'])
"""

def make_titles():
    out.mkdir(parents=True, exist_ok=True)
    subprocess.run(['python', '-c', TITLE_SCRIPT, str(out)], check=True)

if '--title-only' in sys.argv:
    make_titles()
    raise SystemExit(0)
make_titles()
import bpy
from mathutils import Vector
out.mkdir(parents=True, exist_ok=True)
rng = random.Random(42)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 4
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 2
scene.render.film_transparent = True
scene.view_settings.view_transform = 'Standard'
scene.view_settings.look = 'None'
scene.world = bpy.data.worlds.new('Sky')
scene.world.use_nodes = True
sky = scene.world.node_tree.nodes['Background']
sky.inputs[0].default_value = (1,1,1,1)
sky.inputs[1].default_value = .48
for name, direction, energy, angle, color in [
    ('Morning',(1,-.75,-.53),1.6,.22,(1,1,1)),
    ('Fill',(-.46,-.36,-1),1.04,.68,(1,1,1))
]:
    sun = bpy.data.lights.new(name,'SUN')
    sun.energy, sun.angle, sun.color = energy, angle, color
    obj = bpy.data.objects.new(name,sun)
    scene.collection.objects.link(obj)
    obj.rotation_euler = Vector(direction).to_track_quat('-Z','Y').to_euler()
camera = bpy.data.objects.new('Camera',bpy.data.cameras.new('Camera'))
scene.collection.objects.link(camera)
scene.camera = camera
camera.data.type = 'ORTHO'
camera.location.z = 500
camera.data.clip_end = 2000
materials = {}
wood, bark, cord, gold, hide = 'a95426','633429','dfaa63','efb959','f0dcb4'


def paint(obj, color):
    if color not in materials:
        mat = bpy.data.materials.new(color)
        mat.use_nodes = True
        shader = mat.node_tree.nodes['Principled BSDF']
        rgb = [(int(color[i:i+2],16)/255)**2.2 for i in (0,2,4)]
        shader.inputs['Base Color'].default_value = (*rgb,1)
        shader.inputs['Roughness'].default_value = .84
        materials[color] = mat
    obj.data.materials.append(materials[color])
    return obj


def slab(points, color, z=0, depth=5, bevel=2):
    n = len(points)
    vertices = [(x,y,h) for h in (z-depth,z) for x,y in points]
    faces = [tuple(reversed(range(n))),tuple(range(n,2*n))]
    for i in range(n):
        j = (i+1)%n
        faces.append((i,j,j+n,i+n))
    mesh = bpy.data.meshes.new('Facet')
    mesh.from_pydata(vertices,[],faces)
    mesh.update()
    obj = bpy.data.objects.new('Facet',mesh)
    scene.collection.objects.link(obj)
    paint(obj,color)
    if bevel:
        mod = obj.modifiers.new('Edge','BEVEL')
        mod.width = bevel
    return obj


def plate(x,y,color,z=0,cut=6):
    return slab([(-x,-y+cut),(-x+cut,-y),(x-cut,-y),(x,-y+cut),
                 (x,y-cut),(x-cut,y),(-x+cut,y),(-x,y-cut)],color,z)


def line(points,r,color,z):
    curve = bpy.data.curves.new('Cord','CURVE')
    curve.dimensions = '3D'
    curve.bevel_depth = r
    curve.bevel_resolution = 0
    path = curve.splines.new('POLY')
    path.points.add(len(points)-1)
    for p,(x,y) in zip(path.points,points):
        p.co = (x,y,z,1)
    obj = bpy.data.objects.new('Cord',curve)
    scene.collection.objects.link(obj)
    paint(obj,color)


def pebble(x,y,r,color,z,stretch=1):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=r,location=(x,y,z))
    obj = paint(bpy.context.object,color)
    obj.scale.x = stretch
    obj.rotation_euler.z = rng.random()*tau


def shoot(name,w,h):
    camera.data.ortho_scale = w
    scene.render.resolution_x = 2*w
    scene.render.resolution_y = 2*h
    scene.render.filepath = str(tmp / (name+'.png'))
    bpy.ops.render.render(write_still=True)
    for obj in list(scene.objects):
        if obj.type not in ('CAMERA','LIGHT'):
            bpy.data.objects.remove(obj,do_unlink=True)


def rod(y,axis=False):
    line([(-174,y),(174,y)],8,wood,5)
    if axis:
        line([(-151,y),(151,y)],13,hide,6)
    for side in (-1,1):
        for x,r,c in [(169,10,bark),(165,10,gold),(158,9,wood)]:
            line([(side*x,y),(side*(x-4),y)],r,c,5)


def parchment(phone, body=False):
    edge = 202 if phone else 160
    points = [(-edge,-64),(-edge+10,-69),(edge-10,-69),(edge,-64)]
    for y in range(-52,60,13):
        points.append((edge+rng.uniform(-4,3),y))
    points.extend([(edge,62),(edge-8,70),(-edge+8,70),(-edge,62)])
    for y in range(52,-60,-13):
        points.append((-edge+rng.uniform(-3,4),y))
    slab(points,'bc895f',-4)
    slab([(x*.988,y*.97) for x,y in points],hide,0)
    if body:
        shoot('scroll-body',360,160)
        return
    rod(68)
    if not phone:
        rod(-68)
        for s in (-1,1):
            for t in (-1,1):
                x,y = 143*s,68*t
                pebble(x,y-16*t,5,bark,0)
                for dx in (-4,4):
                    line([(x,y-16*t),(x+dx,y+7*t)],2.4,cord,12)
                pebble(x,y,5,cord,15)
                line([(x,y),(x+10*s,y-13*t)],2,cord,13)
    shoot('hide-phone' if phone else 'hide',360,160)


def controls():
    for selected in (False,True):
        suffix = '-selected' if selected else ''
        plate(57,29,'87654c',-4,11)
        slab([(-57,-16),(-47,-27),(34,-28),(56,-20),(55,17),(42,28),
              (-40,27),(-55,20)],'efbb54' if selected else 'd7b48b',2,6,4)
        shoot('verb'+suffix,120,64)
        line([(-48,7),(0,36),(48,7)],2.4,bark,0)
        plate(65,20,bark,-3)
        plate(63,19,gold if selected else 'e8b974',2)
        for x in (-49,49):
            pebble(x,12,3,bark,3)
            line([(x,12),(x,20)],2,cord,4)
        shoot('tag'+suffix,136,80)
        plate(98,30,'622921',-5,10)
        plate(96,29,'74251b' if selected else 'a63f2b',1,10)
        plate(91,25,gold,2,8)
        plate(89,23,'74251b' if selected else 'a63f2b',3,7)
        shoot('main-down' if selected else 'main',200,64)
    plate(98,28,'ad7c4e',-3)
    plate(96,27,'f5dfa8',2)
    for x in range(-83,84,12):
        for y in (-21,21):
            line([(x,y),(x+6,y)],1,wood,2)
    shoot('quiet',200,60)
    plate(115,43,bark,-4)
    plate(112,40,'754327',1)
    for x in (-95,95):
        line([(x,35),(x,58)],3,cord,4)
        pebble(x,35,5,gold,5)
    shoot('plaque',240,116)


def pottery():
    for i in range(4):
        points = [(-78,-17),(-64,-26),(rng.randint(-43,-30),-24),(32,-26),
                  (rng.randint(58,74),-22),(78,10),(rng.randint(61,75),24),
                  (25,26),(-26,24),(-rng.randint(54,72),26),(-77,10)]
        points[i*2] = (points[i*2][0]*.87,points[i*2][1]*.65)
        slab(points,'a8573a',-4)
        slab([(x*.99,y*.96) for x,y in points],['dd9a6c','e09d70','da976a','df9966'][i],1,5,3)
        shoot('shard-'+str(i+1),160,56)
    rim = [(-77,-15),(-67,-25),(-19,-24),(11,-25),(64,-24),(77,-15),
           (76,10),(69,23),(32,25),(-12,24),(-66,25),(-76,16)]
    slab(rim,'fff0c9',0,bevel=0)
    slab([(x+1,y-1) for x,y in rim],'91603c',1,bevel=0)
    slab([(x*.977+1,y*.93-1) for x,y in rim],'dfbd8d',2,bevel=0)
    shoot('slot',160,56)


def seals():
    for kind in ('eye','law','squint','empty'):
        empty = kind == 'empty'
        points = []
        for i in range(25):
            angle = tau*i/25
            r = rng.uniform(42,47)
            points.append((r*cos(angle),r*sin(angle)))
        slab(points,'c8a16c' if empty else 'a34e32',0)
        for radius, color, z in [(39,'98643f' if empty else '713122',2),
                                  (35,'d6b585' if empty else 'bf6841',4)]:
            slab([(radius*cos(tau*i/24),radius*sin(tau*i/24)) for i in range(24)],color,z)
        if kind == 'eye':
            line([(-26,0),(-12,12),(0,15),(12,12),(26,0),(12,-12),(0,-15),(-12,-12),(-26,0)],3,bark,5)
            pebble(0,0,9,bark,5)
        if kind == 'law':
            for x in (-12,12):
                slab([(x-9,-18),(x+9,-18),(x+9,13),(x+4,19),(x-4,19),(x-9,13)],'efb779',7)
                for y in (-9,0,9):
                    line([(x-5,y),(x+5,y)],1.6,bark,8)
        if kind == 'squint':
            for s in (-1,1):
                line([(s*4,9),(s*21,16)],3,bark,5)
                line([(s*4,1),(s*14,-4),(s*24,0)],3,bark,5)
            line([(-9,-15),(0,-12),(9,-15)],2,bark,5)
        shoot('seal-'+kind,96,96)


def banner():
    slab([(-178,-36),(-90,-42),(0,-39),(94,-44),(178,-36),(178,41),
          (85,38),(0,42),(-88,38),(-178,41)],'2f5a74',0)
    for y in (-32,32):
        line([(-170,y),(170,y)],1.8,gold,1)
    for x in (-179,179):
        line([(x,-52),(x,52)],7,wood,3)
        for y in (-49,49):
            pebble(x,y,8,gold,3)
    shoot('banner',384,120)


with tempfile.TemporaryDirectory() as folder:
    tmp=Path(folder)
    parchment(False)
    parchment(True, body=True)
    parchment(True)
    for name in ('top','bottom'):
        rod(0,True)
        shoot('scroll-'+name,360,32)
    controls()
    pottery()
    seals()
    banner()
    subprocess.run(['python','-c',"""
from PIL import Image
from pathlib import Path
import sys
for path in Path(sys.argv[1]).glob('*.png'):
    image = Image.open(path)
    if path.stem in ('main','banner'):
        shift = (-2,-9,-14) if path.stem == 'main' else (-12,-6,-4)
        image = Image.merge('RGBA',[band.point(lambda v:v+d) for band,d in zip(image.split(),(*shift,0))])
    image.save(Path(sys.argv[2])/(path.stem+'.webp'),quality=100,method=6,lossless=True)
""",folder,str(out)],check=True)

