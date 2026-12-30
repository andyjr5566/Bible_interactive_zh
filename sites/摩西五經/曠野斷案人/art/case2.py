"""Blender 5.2 -b -P art/case2.py. Front -Y, left +X."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from models import *

def donkey():
    root = node('donkey')
    body = node('body',root)
    shape(body,'coat').oval((0,.06,.72),(.33,.65,.365),n=14,bands=7)
    shape(body,'cream').oval((0,.08,.533),(.311,.52,.219),n=14,bands=7)
    shape(body,'coat').oval((0,-.42,.92),(.254,.28,.437),(.49,0,0))
    for i in range(6):
        shape(body,'hair').oval((0,-.28-i*.067,1.067+i*.07),(.082,.121,.126),(.39,0,0),8,4)
    tail = node('tail',body,(0,.67,.83))
    shape(tail,'coat').tube([(0,0,0),(.02,.09,-.086),(.06,.1,-.3),(.08,.08,-.46)],[.031,.023,.019,.02])
    shape(tail,'hair').oval((.091,.083,-.526),(.053,.055,.127))
    head = node('head',body,(0,-.61,1.19))
    shape(head,'coat').oval((0,-.195,.02),(.285,.32,.317),n=14,bands=7)
    shape(head,'hair').oval((0,-.24,.296),(.102,.151,.069),(.4,0,0))
    shape(head,'cream').oval((0,-.488,-.132),(.242,.257,.182),n=14,bands=7)
    jaw = node('jaw',head,(0,-.33,-.209))
    shape(jaw,'cream').oval((0,-.13,-.056),(.195,.207,.082))
    shape(jaw,'mouth').oval((0,-.181,-.019),(.187,.21,.048))
    tongue = node('tongue',jaw,(0,-.34,-.028))
    shape(tongue,'tongue').oval((0,-.06,-.025),(.072,.113,.031))
    for s,side in SIDES:
        for y,label in [(-.352,'front'),(.461,'back')]:
            leg = node(label+'_'+side,body,(s*.175,y,.515))
            shape(leg,'coat').rings([(0,0,z,r,r*1.15) for z,r in [
                (-.41,.055),(-.26,.06),(-.13,.076),(.06,.106),(.22,.119)]],9)
            shape(leg,'hoof').oval((0,-.023,-.457),(.076,.106,.064))
        shape(head,'nostril').oval((s*.105,-.711,-.098),(.045,.019,.031),(0,-s*.36,s*.44))
        ear = node('ear_'+side,head,(s*.16,-.143,.224))
        shape(ear,'coat').oval((s*.064,0,.196),(.09,.064,.243),(0,s*.31,0))
        shape(ear,'muzzle').oval((s*.067,-.04,.207),(.063,.038,.18),(0,s*.31,0))
        eye = node('eye_'+side,head,(s*.164,-.418,.087))
        eye.rotation_euler.z = s*.65
        shape(eye,'eye').oval((0,0,0),(.105,.069,.105),n=12)
        pupil = node('pupil_'+side,eye,(-s*.018,-.06,-.005))
        shape(pupil,'pupil').oval((0,0,0),(.063,.021,.071))
        shape(pupil,'eye').oval((-.021,-.019,.027),(.015,.008,.015),n=6)
        lid = node('lid_'+side,eye,(0,0,.109))
        shape(lid,'coat').oval((0,0,0),(.109,.076,.047))
        closed = node('closed_'+side,head)
        shape(closed,'hoof').tube([(s*.164+x,-.454+s*x*.76,.089-.018*(1-(x/.079)**2))
                                  for x in (-.079,-.04,0,.04,.079)],[.012]*5)
    return root

def props2():
    shoe = node('shoe')
    outline = [(0,-.16),(.062,-.148),(.092,-.105),(.09,-.053),(.073,.014),
               (.064,.105),(.046,.15),(0,.162)]
    outline += [(-x,y) for x,y in reversed(outline[1:-1])]
    shape(shoe,'leather').loft([(x,y,z) for z in (.002,.032) for x,y in outline],len(outline))
    for sign in (-1,1):
        shape(shoe,'wood').tube([(sign*.08,-.094,.024),(sign*.074,-.082,.085),
            (0,-.038,.124),(-sign*.064,.012,.102),(-sign*.07,.027,.03)],[.018]*5,8)
    shape(shoe,'wood').tube([(-.063,.04,.032),(-.065,.064,.104),(-.05,.124,.115),
        (0,.148,.118),(.05,.124,.115),(.065,.064,.104),(.063,.04,.032)],[.011]*7)
    palm = node('palm')
    shape(palm,'skin').oval((0,0,-.049),(.081,.035,.081))
    for i,length in enumerate((.076,.1,.092,.068)):
        x = (i-1.5)*.035
        shape(palm,'skin').tube([(x,0,-.086),(x*1.23,0,-.106-length)],[.017,.014])
    shape(palm,'skin').tube([(.046,0,-.026),(.106,0,-.075)],[.027,.019])
    knot = node('knot')
    shape(knot,'sash').oval((0,0,0),(.082,.068,.078))
    for angle in (-.71,.71,0):
        points = []
        for i in range(13):
            t = i*pi/6
            x,z = .106*cos(t),.069*sin(t)
            points.append((x*cos(angle)-z*sin(angle),.065*sin(t),x*sin(angle)+z*cos(angle)))
        shape(knot,'sash').tube(points,[.035]*13)
    shape(knot,'sash').tube([(0,0,0),(.035,-.02,-.104),(.018,-.02,-.19)],[.04,.036,.029])
    sacks = node('sacks')
    for s,side in SIDES:
        bag = node('bag_'+side,sacks,(s*.326,0,0))
        vertices = []
        for z,r,fold in [
            (.008,.268,.005),(.045,.302,.009),(.14,.306,.013),(.32,.29,.02),
            (.51,.28,.019),(.66,.231,.023),(.755,.106,.014),(.81,.083,.009),
            (.875,.129,.022),(.934,.144,.026)]:
            for i in range(32):
                a = i*pi/16
                radius = r+fold*cos(8*a+z*2)+.006*sin(3*a+s)
                height = z+.014*sin(5*a) if z>.92 else z
                vertices.append((radius*cos(a),radius*.92*sin(a),height))
        shape(bag,'paper').loft(vertices,32)
        seam = [vertices[i*32+27] for i in range(7)]
        shape(bag,'wood').tube(seam,[.009]*len(seam))
        for start,end in zip(seam,seam[1:]):
            for i in range(1,5):
                x,y,z = Vector(start).lerp(Vector(end),i/5)
                shape(bag,'thread').tube([(x-.012,y-.006,z-.005),(x+.012,y+.006,z+.005)],[.005]*2)
        if s==1:
            patch = shape(bag,'patch')
            for i in range(4):
                row = vertices[(2+i)*32:(3+i)*32]
                for x,y,z in row[21:25]:
                    patch.vertices.append((x*1.055,y*1.055,z+.018*x))
            patch.faces.extend((i,i+1,i+5,i+4) for i in range(11) if i%4!=3)
        shape(bag,'sash').rings([(0,0,.755,.127,.118),(0,0,.821,.119,.112)])
        shape(bag,'sash').tube([(0,-.104,.787),(0,-.226,.696),(0,-.259,.543)],[.036,.041,.044])
        shape(bag,'sash').tube([(0,-.26,.56),(s*.09,-.253,.19)],[.047,.034])
    grains = node('grains',sacks)
    for i in range(19):
        x = .22*sin(i*2.4)+.35*cos(i*.72)
        y = -.31-.14*abs(sin(i*3.7))
        shape(grains,'gold').oval((x,y,.012),(.025,.012,.011),(0,0,i*1.8),7,4)
    feet = node('feet')
    for s,side in SIDES:
        foot = node('foot_'+side,feet,(s*.106,0,0))
        shape(foot,'skin').oval((0,-.003,.068),(.078,.143,.047))
        shape(foot,'skin').oval((0,.047,.171),(.056,.062,.129))
        if s==1:
            for i in range(5):
                shape(foot,'skin').oval((.056-i*.028,-.159+.006*i,.056),(.016,.034,.024),n=8,bands=4)
    legs = node('crossed')
    for s,side in SIDES:
        knee = (s*.413,-.24,.222)
        shape(legs,'robe').tube([(s*.1,0,.22),(s*.31,-.128,.237),knee],[.145,.142,.11],10)
        shape(legs,'robe').oval(knee,(.119,.125,.118))
        ankle = (-s*.235,-.405+.063*s,.09)
        shape(legs,'robe').tube([knee,(s*.22,-.34,.17),(-s*.108,-.405+.04*s,.13)],[.105,.088,.076],10)
        shape(legs,'skin').tube([(-s*.092,-.4+.04*s,.13),ankle],[.068,.055])
        shape(legs,'skin').oval((-s*.285,ankle[1]-.052,.076),(.118,.065,.068),(0,0,s*.42))
        for i in range(5):
            shape(legs,'skin').oval((-s*(.365+.01*i),ankle[1]-.124+.022*i,.059),
                                    (.032,.019,.026-.002*i),n=7,bands=4)
    stones = node('stones')
    for i,key in enumerate(['hoof','cream','wood','cloth','hoof']):
        shape(stones,key).oval(((i-2)*.117,-.52,.026),(.049,.044,.038+.008*(i%2)),n=7,bands=4)
    return shoe,knot,sacks,feet,legs,stones

def rest(animal):
    show(find(animal,'tongue'),False)
    find(animal,'jaw').location.z += .048
    for s,side in SIDES:
        show(find(animal,'eye_'+side),False)
        show(find(animal,'closed_'+side),True)
    find(animal,'ear_L').rotation_euler.y = -1.52
    find(animal,'head').location.x = .086
    find(animal,'head').rotation_euler.y = -1.09
    find(animal,'head').rotation_euler.z = .24
    for label in ('front','back'):
        find(animal,label+'_L').location.x -= .1
    for s,side in SIDES:
        for label in ('front','back'):
            find(animal,label+'_'+side).rotation_euler.x = -.32 if label=='front' else .29
    animal.rotation_euler.y = pi/2
    animal.rotation_euler.z = pi/2
    animal.location.z = .326

def previews():
    import subprocess
    import bmesh
    lighting()
    scene.cycles.samples = 5
    animal = donkey()
    shoe,knot,sacks,feet,legs,stones = props2()
    actor = person('slim')
    for part in shapes.values():
        part.finish()
    shapes.clear()
    show(bpy.data.objects['palm'],False)
    for item in [animal,shoe,knot,sacks,feet,legs,stones,actor]:
        show(item,False)
    paint(animal,dict(coat='988378',cream='f2dcc0'))
    def attach(item,parent,at):
        obj = clone(item)
        obj.parent = parent
        obj.location = at
        show(obj,False)
        return obj
    for side in ('L','R'):
        attach(knot,find(sacks,'bag_'+side),(0,-.26,.55))
    labels = ['驢站著','驢側躺','皮涼鞋','糧袋','孩子盤腿坐','左腳光著','舉手起誓','扛兩袋糧']

    labels.append('一人扛一袋')
    for i,label in enumerate(labels):
        span,center,angle = 2.4,.82,.16
        sample = [animal,animal,shoe,sacks,actor,actor,actor,actor,actor][i]
        show(sample,True)
        if i==0:
            animal.rotation_euler.z = .68
            show(find(animal,'tongue'),False)
            for s,side in SIDES:
                show(find(animal,'closed_'+side),False)
        if i==1:
            rest(animal)
            show(shoe,True)
            shoe.scale = (1.6,)*3
            shoe.rotation_euler.z = .62
            shoe.location = (0,-.11,0)
            animal.location.x = -.28
            shoe.location.x = -.28
            span,center,angle = 3.05,.42,.19
        if i==2:
            shoe.location = (0,0,0)
            span,center,angle = .78,.055,.76
        if i==3:
            span,center,angle = 1.55,.46,.18
        if i>=4:
            show(actor,True)
            pose(actor,'calm','curly','none' if i==4 else 'short',colors=dict(robe='418a92',sash='bd4f37'))
            for s,side in SIDES:
                arm = find(actor,'upperArm_'+side)
                arm.rotation_euler.y = -s*.25
                find(actor,'forearm_'+side).rotation_euler.x = -.16
            if i==4:
                actor.scale = (.55,)*3
                find(actor,'head').scale = (1.38,)*3
                for s,side in SIDES:
                    find(actor,'eye_'+side).scale = (1.12,1.15,1.12)
                    find(actor,'brows_thick_'+side).scale = (.68,.84,.63)
                actor.location.z = -.236
                body = find(actor,'body_slim')
                body.location.z = .44
                body.scale.z = .67
                paint(legs,dict(robe="418a92",skin="df9563"))
                show(legs,True)
                show(stones,True)
                for obj in (legs,stones):
                    obj.scale = (.55,)*3
                span,center,angle = 1.23,.53,.34
            else:
                actor.scale = (1,)*3
                find(actor,'body_slim').location.z = 0
                find(actor,'body_slim').scale.z = 1
                find(actor,'head').scale = (1,)*3
                for s,side in SIDES:
                    find(actor,'eye_'+side).scale = (1,)*3
                    find(actor,'brows_thick_'+side).scale = (1,)*3
                actor.location.z = 0
            if i==5:
                body = find(actor,'body_slim')
                body.scale.z = .85
                body.location.z = .2
                show(feet,True)
                originals = {obj: obj.data for obj in body.children if obj.type=='MESH'
                             and obj.name.startswith(('body_slim_leather','body_slim_skin'))}
                for obj in originals:
                    obj.data = obj.data.copy()
                    bm = bmesh.new()
                    bm.from_mesh(obj.data)
                    bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z<.21],context='VERTS')
                    bm.to_mesh(obj.data)
                    bm.free()
                left = find(feet,'foot_L')
                left.scale = (1.3,)*3
                left.location = (.01,-.104,.108)
                left.rotation_euler.z = -.36
                sandal = attach(shoe,find(feet,'foot_R'),(0,-.066,0))
                sandal.scale = (1,)*3
                sandal.rotation_euler.z = .23
                show(sandal,True)
                show(attach(knot,actor,(-.16,-.23,.67)),True)
                paint(actor,dict(sash='bd4f37'))
                actor.rotation_euler.z = .31
                feet.rotation_euler.z = .31
                span,center,angle = 2.32,.99,.27
                actor.rotation_euler.y = -.07
                actor.location.x = .063
            if i==6:
                actor.rotation_euler = (0,0,0)
                for obj,mesh in originals.items():
                    obj.data = mesh
                actor.location.x = 0
                show(find(actor,'knot'),False)
                find(actor,'body_slim').scale.z = 1
                find(actor,'body_slim').location.z = 0
                find(actor,'upperArm_R').rotation_euler = (0,pi/2,0)
                find(actor,'forearm_R').rotation_euler = (0,pi/2,0)
                hand = find(actor,'hand_R')
                show(hand,False)
                show(attach(bpy.data.objects['palm'],hand,(0,0,0)),True)
                paint(hand,dict(skin='df9563'))
                span,center = 1.55,1.39
                find(actor,'head').rotation_euler.x = -.06
            if i>=7:
                show(hand,True)
                for prop in ('grass','staff','board','reed'):
                    show(find(actor,prop),False)
                show(find(hand,'palm'),False)
                show(find(actor,'knot'),False)
                show(sacks,True)
                sacks.location.z = 1.19
                sacks.location.y = .025
                for s,side in SIDES:
                    bag = find(sacks,'bag_'+side)
                    bag.location.x = s*.254
                    bag.rotation_euler.y = s*.33
                    arm = find(actor,'upperArm_'+side)
                    fore = find(actor,'forearm_'+side)
                    down = Vector((0,0,-1))
                    raised = down.rotation_difference(Vector((s*.17,-.12,-.035)))
                    bent = down.rotation_difference(Vector((s*.115,-.09,.185)))
                    arm.rotation_euler = raised.to_euler()
                    fore.rotation_euler = (raised.inverted() @ bent).to_euler()
                if i==8:
                    show(find(sacks,'bag_R'),False)
                    find(actor,'upperArm_R').rotation_euler = (0,.25,0)
                    find(actor,'forearm_R').rotation_euler = (-.16,0,0)
                span,center = 2.54,1.02
        render('case2-cell'+str(i),450,486,span,center,angle)
        for item in [animal,shoe,sacks,actor,feet,legs,stones]:
            show(item,False)
    subprocess.run(['python','-c',f"""
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
folder = Path({str(PREVIEW)!r})
sheet = Image.new('RGB',(1350,1620),'#fff3db')
draw = ImageDraw.Draw(sheet)
font = ImageFont.truetype('C:/Windows/Fonts/msjh.ttc',27)
for i,label in enumerate({labels!r}):
    path = folder / ('sheet-case2-cell'+str(i)+'.png')
    x,y = i%3*450,i//3*540
    with Image.open(path) as tile:
        sheet.paste(tile,(x,y))
    path.unlink()
    draw.text((x+225,y+512),label,font=font,fill='#55362e',anchor='mm')
sheet.save(folder/'sheet-case2.png')
"""],check=True)

if __name__=='__main__':
    donkey()
    props2()
    for part in shapes.values():
        part.finish()
    shapes.clear()
    for obj in scene.objects:
        if obj.type=='MESH':
            for face in obj.data.polygons:
                face.use_smooth = not obj.name.startswith(('bag_', 'crossed'))
    for side,color in [('L','b88a55'),('R','a97b4c')]:
        canvas = bpy.data.objects['bag_'+side+'_paper']
        canvas.data.materials[0] = material('canvas_'+side,color)
    bpy.data.objects['bag_L_patch'].data.materials[0] = material('mend','865b3e')
    export('case2')
    clear()
    if '--models-only' not in sys.argv:
        previews()
