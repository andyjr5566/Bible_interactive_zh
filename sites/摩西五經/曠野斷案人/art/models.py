"""Blender 5.2 -b -P art/models.py. Original geometry, metres, front -Y (glTF +Z).
Select one body_* and matching arms per person. For slim or old, move
the shared head to the corresponding head_slim or head_old socket. Hide unused hair_, beard_,
brows_, mouth_ and extras. L/R refer to the character. Ox dead pose uses
the same rig. For bare chins, use the mouth offset in pose(). See pose() and cattle() for example local transforms.
"""
import bpy, sys, math
from math import sin, cos, pi
from mathutils import Vector, Euler
from pathlib import Path

ART = Path(__file__).resolve().parent
OUT = ART.parent / 'public/models'
PREVIEW = ART / 'preview'
for folder in (OUT, PREVIEW):
    folder.mkdir(parents=True, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
palette = dict(skin='df9563', robe='d77642', sash='256e78', hair='593746', brow='321c2b',
    eye='fff9e9', pupil='281d30', mouth='512536', lip='b7564e', tongue='ed7980',
    tear='6ed9ef', sweat='a6e5ed', leather='693b34', gold='efb959',
    wood='925634', paper='f6d598', grass='739339', leaf='acc455',
    patch='36acb4', thread='f1c589', coat='b76337', cream='ffe0ad',
    muzzle='d78670', nostril='633439', horn='eed4a2', hoof='54343b',
    cloth='398c89', rope='dfaa63', sand='e7bd88', flush='ca6551')
materials = {}
def material(key, color):
    mat = bpy.data.materials.new(key)
    mat.use_nodes = True
    mat.use_backface_culling = key != 'cloth'
    shader = mat.node_tree.nodes.get('Principled BSDF')
    rgb = [(int(color[i:i+2],16)/255)**2.2 for i in (0,2,4)]
    shader.inputs['Base Color'].default_value = (*rgb,1)
    shader.inputs['Roughness'].default_value = .84
    if key=='hair':
        shader.inputs['Emission Color'].default_value = (*rgb,1)
        shader.inputs['Emission Strength'].default_value = .23
    return mat

for key, color in palette.items():
    materials[key] = material(key,color)

def node(name, parent=None, at=(0,0,0)):
    obj = bpy.data.objects.new(name,None)
    scene.collection.objects.link(obj)
    obj.parent = parent
    obj.location = at
    return obj

# Batch each joint's surfaces by material, keeping the pivot at local zero.
class Shape:
    def __init__(self, joint, key):
        self.joint, self.key = joint,key
        self.vertices, self.faces = [],[]
    def add(self, vertices, faces):
        start = len(self.vertices)
        self.vertices.extend(vertices)
        self.faces.extend(tuple(start+i for i in face) for face in faces)
    def rings(self, rows, n=12):
        vertices = []
        for x,y,z,a,b in rows:
            for i in range(n):
                t = 2*pi*i/n
                vertices.append((x+a*cos(t),y+b*sin(t),z))
        self.loft(vertices,n)
    def loft(self, vertices, n):
        faces = [tuple(reversed(range(n)))]
        for j in range(0,len(vertices)-n,n):
            for i in range(n):
                a,b = j+i,j+(i+1)%n
                faces.append((a,b,b+n,a+n))
        faces.append(tuple(range(len(vertices)-n,len(vertices))))
        self.add(vertices,faces)
    def oval(self, at, size, rot=(0,0,0), n=10, bands=5):
        matrix = Euler(rot).to_matrix()
        vertices = []
        for j in range(bands):
            lat = pi*((j+.5)/bands-.5)
            for i in range(n):
                t = 2*pi*i/n
                v = Vector((size[0]*cos(lat)*cos(t),size[1]*cos(lat)*sin(t),size[2]*sin(lat)))
                vertices.append(Vector(at)+matrix@v)
        self.loft(vertices,n)
    def tube(self, points, widths, n=7):
        points = list(map(Vector,points))
        vertices = []
        for i,p in enumerate(points):
            direction = (points[min(i+1,len(points)-1)]-points[max(0,i-1)]).normalized()
            u = direction.orthogonal().normalized()
            if i:
                u = (previous-direction*direction.dot(previous)).normalized()
            previous = u
            v = direction.cross(u)
            for j in range(n):
                t = 2*pi*j/n
                vertices.append(p+widths[i]*(cos(t)*u+sin(t)*v))
        self.loft(vertices,n)
    def finish(self):
        mesh = bpy.data.meshes.new(self.joint.name+'_'+self.key)
        mesh.from_pydata(self.vertices,[],self.faces)
        mesh.materials.append(materials[self.key])
        mesh.update()
        obj = bpy.data.objects.new(mesh.name,mesh)
        scene.collection.objects.link(obj)
        obj.parent = self.joint

shapes = {}
def shape(joint,key):
    if (joint,key) not in shapes:
        shapes[joint,key] = Shape(joint,key)
    return shapes[joint,key]

def export(name):
    for part in shapes.values():
        part.finish()
    shapes.clear()
    bpy.ops.export_scene.gltf(filepath=str(OUT/(name+'.glb')),export_format='GLB',
        use_active_scene=True,export_yup=True,export_animations=False,export_cameras=False,
        export_lights=False,export_materials='EXPORT',export_texcoords=False)
    print(name, sum(len(o.data.loop_triangles) for o in scene.objects if o.type=='MESH'))

def clear():
    for obj in list(scene.objects):
        bpy.data.objects.remove(obj,do_unlink=True)

SIDES = ((-1,'R'),(1,'L'))
def body(root, style):
    old = style=='old'
    top = dict(round=1.19, slim=1.34, old=1.09)[style]
    shoulder = dict(round=.235, slim=.165, old=.207)[style]
    width = dict(round=.42,slim=.185,old=.26)[style]
    joint = node('body_'+style,root)
    # Height, width, depth, forward offset
    profiles = {
        'round': [(.092,.31,.25,0),(.17,.32,.27,0),(.43,.39,.32,0),
                  (.65,.42,.36,-.028),(.74,.405,.34,-.025),(.81,.35,.274,0),
                  (.89,.34,.27,0),(1.06,.285,.225,0),(1.16,.25,.19,0)],
        'slim': [(.092,.224,.18,0),(.17,.218,.177,0),(.75,.185,.155,0),
                 (.81,.176,.144,0),(.89,.185,.155,0),(1.22,.193,.16,0),(1.31,.18,.14,0)],
        'old': [(.092,.291,.218,0),(.18,.285,.21,0),(.64,.25,.205,0),
                (.81,.236,.19,0),(.89,.254,.225,0),(.99,.245,.25,-.029),
                (1.055,.211,.225,-.082),(1.117,.148,.149,-.154)]
    }
    rows = [(0,y,z,a,b) for z,a,b,y in profiles[style]]
    neck = -.21 if old else 0
    rows.append((0,neck,top+.042,.13,.115))
    shape(joint,'robe').rings(rows,16)
    trim = shape(joint,'sash')
    for index in (0,5 if style=='round' else 3):
        _,_,z,a,b = rows[index]
        if index==0:
            trim.rings([(0,0,z+.018,a+.009,b+.011),(0,0,z+.046,a+.013,b+.018)],16)
        else:
            trim.rings([(0,0,.795,a+.018,b+.019),(0,0,.863,a+.019,b+.022)],16)
            shape(joint,'leather').rings([(0,0,.814,a+.022,b+.024),(0,0,.843,a+.023,b+.025)],16)
    trim.oval((-.1,-b,.827),(.068,.042,.048))
    trim.tube([(-.12,-b,.82),(-.16,-b-.047,.68),(-.15,-b-.065,.565)],[.034,.041,.036])
    shape(joint,'skin').oval((0,neck,top),(.098,.086,.115))
    trim.rings([(0,neck,top-.04,.181,.146),(0,neck,top+.013,.146,.122)])
    patches = node('patches',joint)
    for x,z,angle in [(-.115,.46,.26),(.105,.615,-.19),(.046,.255,.14)]:
        lower,upper = next((lo,hi) for lo,hi in zip(rows,rows[1:]) if lo[2]<=z<=hi[2])
        t = (z-lower[2])/(upper[2]-lower[2])
        a,b = [lower[k]+t*(upper[k]-lower[k]) for k in (3,4)]
        y = b*math.sqrt(1-(x/a)**2)
        for key,offset,scale in [('thread',.007,1.12),('patch',.012,1)]:
            shape(patches,key).oval((x,y+offset,z),(.103*scale,.025,.089*scale),(0,angle,-x/width),4,3)
    for s,side in SIDES:
        x = s*width*.45
        shape(joint,'leather').oval((x,-.066,.032),(.087,.153,.034),n=10)
        shape(joint,'skin').oval((x,-.069,.067),(.078,.143,.047))
        for y in (-.151,-.076):
            shape(joint,'leather').oval((x,y,.086),(.082,.022,.039))
    return shoulder,top

def arms(root, shoulder, top):
    for s,side in SIDES:
        arm = node('upperArm_'+side,root,(s*shoulder,-.064 if top<1.1 else 0,top-.085))
        arm.rotation_euler.y = -s*(.56 if top==1.19 else .32)
        shape(arm,'robe').rings([(0,0,z,r,r*.96) for z,r in [(-.213,.115),(-.17,.117),(-.02,.105),(.052,.086),(.084,.045)]])
        shape(arm,'sash').rings([(0,0,-.224,.119,.115),(0,0,-.196,.121,.117)])
        fore = node('forearm_'+side,arm,(0,0,-.212))
        shape(fore,'skin').rings([(0,0,z,r,r) for z,r in [(-.194,.0248),(-.097,.061),(-.015,.067),(.044,.051)]])
        shape(fore,'leather').rings([(0,0,-.17,.059,.059),(0,0,-.14,.063,.063)])
        hand = node('hand_'+side,fore,(0,0,-.2))
        shape(hand,'skin').oval((0,0,-.046),(.078,.084,.101))
        shape(hand,'skin').oval((-s*.034,-.046,-.025),(.044,.042,.061))
        if s==-1:
            grass = node('grass',hand,(0,0,-.045))
            for i in range(11):
                a = i*2.4
                x,y = .085*cos(a),.079*sin(a)
                h = .26+.047*sin(i*3.7)
                shape(grass,'grass' if i%2 else 'leaf').tube(
                    [(x*.35,y*.35,-.129),(0,0,0),(x,y,h*.68),(x*1.7,y*1.6,h)],
                    [.009,.012,.024,.002],5)
            staff = node('staff',hand,(0,-.02,-.045))
            shape(staff,'wood').tube([(0,0,-.59),(0,0,.37),(.016,0,.57),(-.039,0,.64),(-.105,0,.6),(-.11,0,.54)],[.024,.028,.032,.032,.029,.018])
            pen = node('reed',hand,(0,0,-.034))
            shape(pen,'gold').tube([(-.101,0,.114),(.101,-.057,-.102),(.123,-.06,-.13)],[.012,.012,.002])
        else:
            board = node('board',hand,(0,-.076,-.043))
            for key,y,a,b in [('wood',0,.205,.162),('paper',-.021,.18,.137)]:
                shape(board,key).rings([(0,y,-b,a,.018),(0,y,b,a,.018)],4)
            for z in (.06,0,-.06):
                shape(board,'wood').tube([(-.08,-.042,z),(.072,-.042,z)],[.005,.005],5)

def hair(head):
    for style in ('short','curly','bald','wrap'):
        joint = node('hair_'+style,head)
        if style=='wrap':
            joint.location.z = .135
            shape(joint,'robe').rings([(0,.12,-.15,.307,.205),(0,.1,.31,.32,.264),(0,0,.45,.307,.29),(0,0,.562,.19,.19),(0,0,.58,.09,.09)],16)
            for z,r in [(.352,.31),(.42,.312),(.485,.278)]:
                shape(joint,'paper').oval((0,-.01,z),(r,r*.98,.078),n=16)
            shape(joint,'sash').oval((0,-.01,.385),(.329,.321,.047),n=16)
            continue
        locks = shape(joint,'hair')
        if style!='bald':
            locks.oval((0,.096,.398),(.32,.249,.211),n=16,bands=7)
            for i in range(7):
                a = (i-3)*.29
                locks.oval((.265*sin(a),-.194*cos(a),.535+.016*cos(i*2)),(.081,.079,.077), (0,a*.5,0))
        for i in range(11):
            a = (i-5)*.375
            locks.oval((.276*sin(a),.248*cos(a)+.044,.248+.022*cos(i)),(.075,.078,.108))
        if style=='curly':
            for i in range(9):
                a = i*2*pi/9
                locks.oval((.212*sin(a),.165*cos(a),.552+.017*cos(i*2)),(.105,.101,.104))
            locks.oval((-.032,-.04,.532),(.139,.139,.09))

def beard(head):
    for style in ('short','long','mustache'):
        joint = node('beard_'+style,head)
        locks = shape(joint,'hair')
        for s,side in SIDES:
            locks.oval((s*.064,-.278,.119),(.078,.03,.022),(0,s*.23,0))
            if style=='mustache':
                locks.oval((s*.118,-.265,.102),(.058,.028,.027),(0,-s*.46,0))
                continue
            locks.oval((s*.202,-.135,.092),(.077,.079,.118),(0,-s*.52,0))
            locks.oval((s*.139,-.194,.024),(.084,.063,.094),(0,-s*.48,0))
        locks.oval((0,-.173,-.011),(.173,.108,.072))
        locks.oval((0,-.199,.031),(.156,.103,.112),n=16,bands=9)
        if style=='long':
            for i in range(-2,3):
                locks.oval((i*.063,-.17+.013*abs(i),-.111+.034*abs(i)),(.076,.1,.203-.034*abs(i)),(0,-i*.18,0))
        else:
            for i in range(-2,3):
                locks.oval((i*.052,-.205+.01*abs(i),-.048+.014*abs(i)),(.059,.055,.065))

def face(root, old):
    head = node('head_old' if old else 'head',root,(0,-.21 if old else 0,0))
    shape(head,'skin').rings([(0,0,z,r,d) for z,r,d in [
        (-.033,.104,.12),(.017,.18,.189),(.1,.251,.229),(.192,.284,.245),
        (.321,.278,.237),(.438,.232,.201),(.505,.154,.144),(.53,.068,.068)]],18)
    shape(head,'skin').oval((0,-.264,.167),(.057,.058,.058))
    hair(head)
    beard(head)
    for s,side in SIDES:
        shape(head,'skin').oval((s*.272,-.01,.17),(.057,.055,.075))
        shape(head,'flush').oval((s*.301,-.043,.17),(.024,.027,.041))
        eye = node('eye_'+side,head,(s*.108,-.228,.242))
        shape(eye,'eye').oval((0,0,0),(.102,.056,.085),n=14,bands=7)
        pupil = node('pupil_'+side,eye,(0,-.055,0))
        shape(pupil,'pupil').oval((0,0,0),(.038,.016,.047),n=12)
        shape(pupil,'eye').oval((-.011,-.014,.017),(.009,.004,.009),n=6)
        lid = node('lid_'+side,eye)
        lid = node('cap_'+side,lid)
        lid.scale = (.108,.072,.096)
        # A shallow cap rotates around the eye, keeping the lower edge on the globe.
        cap = shape(lid,'skin')
        cap.rings([(0,0,z,r,r) for z,r in
                   [(0,1),(.383,.94),(.707,.75),(.924,.43),(.994,.14)]],16)
        for style,r in [('thin',.015),('thick',.031),('bushy',.039)]:
            brow = node('brows_'+style+'_'+side,head,(s*.116,-.251,.373))
            shape(brow,'brow').oval((0,0,0),(.104,.039,r),(0,s*.12,0))
            if style=='bushy':
                shape(brow,'brow').oval((s*.053,0,.014),(.056,.036,.027),(0,-s*.34,0))
        tear = node('tear_'+side,head,(s*.13,-.281,.174))
        shape(tear,'tear').oval((0,0,-.047),(.028,.024,.071))
        shape(tear,'tear').tube([(0,0,0),(0,0,-.038)],[.009,.02])
        rim = node('rim_'+side,eye)
        shape(rim,'flush').oval((0,.009,-.01),(.113,.051,.096))
    sweat = node('sweat',head,(.235,-.214,.313))
    shape(sweat,'sweat').oval((0,0,-.018),(.033,.026,.046))
    shape(sweat,'sweat').tube([(0,0,.061),(0,0,-.012)],[.006,.029])
    for style in ('flat','smile','frown','open','round','wail'):
        mouth = node('mouth_'+style,head,(0,-.296,.037))
        if style in ('open','round','wail'):
            a,b = dict(open=(.099,.048),round=(.078,.074),wail=(.099,.072))[style]
            mouth.location.z = .008 if style!='open' else .024
            shape(mouth,'lip').oval((0,.001,0),(a+.013,.013,b+.012),n=14)
            shape(mouth,'mouth').oval((0,-.007,0),(a,.012,b),n=14)
            shape(mouth,'tongue').oval((0,-.017,-b*.45),(a*.69,.007,b*.32))
        else:
            curve = dict(flat=0,smile=.036,frown=-.035)[style]
            points = [(i*.029,.004*i*i,curve*(i/3)**2) for i in range(-3,4)]
            if style=='smile':
                mouth.rotation_euler.y = -.22
                mouth.location.z = .028
                mouth.location.x = .006
            shape(mouth,'lip').tube(points,[.016,.022,.023,.023,.023,.022,.016])
            shape(mouth,'mouth').tube([(x,y-.005,z) for x,y,z in points],[.011,.016,.017,.017,.017,.016,.011])
    return head

def person(style='round'):
    root = node('person')
    shoulder,top = body(root,style)
    arms(node('arms_'+style,root),shoulder,top)
    head = face(root,style=='old')
    head.location.z = top
    return root

def cattle():
    root = node('ox')
    body = node('body',root)
    shape(body,'coat').oval((0,.15,.82),(.58,.931,.584),n=16,bands=9)
    shape(body,'coat').oval((0,-.446,1.01),(.53,.48,.48),n=14,bands=7)
    shape(body,'cream').oval((0,.1,.524),(.478,.754,.32),n=14,bands=7)
    for s,side in SIDES:
        for y,label in [(-.369,'front'),(.621,'back')]:
            leg = node(label+'_'+side,body,(s*.331,y,.519))
            shape(leg,'coat').rings([(0,0,z,r,r*1.12) for z,r in [
                (-.402,.107),(-.274,.123),(-.09,.146),(.11,.183),(.234,.139)]])
            shape(leg,'cream').rings([(0,0,-.405,.111,.126),(0,0,-.314,.123,.141)])
            for dx in (-.051,.051):
                shape(leg,'hoof').oval((dx,-.023,-.448),(.065,.137,.076))
    tail = node('tail',body,(0,1.031,1.02))
    shape(tail,'coat').tube([(0,0,0),(0,.146,-.071),(.052,.167,-.31),(.137,.126,-.551)],[.051,.037,.032,.03])
    shape(tail,'hoof').oval((.164,.126,-.608),(.067,.064,.14),(0,-.38,0))
    head = node('head',body,(0,-.568,1.03))
    shape(head,'coat').oval((0,-.338,.083),(.467,.444,.456),n=16,bands=9)
    shape(head,'cream').oval((0,-.726,.16),(.114,.055,.231),n=12)
    shape(head,'muzzle').oval((0,-.673,-.139),(.425,.294,.223),n=16,bands=7)
    jaw = node('jaw',head,(0,-.427,-.205))
    shape(jaw,'cream').oval((0,-.221,-.079),(.313,.231,.119))
    shape(jaw,'mouth').oval((0,-.259,-.032),(.308,.25,.074))
    tongue = node('tongue',jaw,(0,-.397,-.046))
    shape(tongue,'tongue').oval((0,-.114,-.061),(.131,.222,.053),(.46,0,0),n=12)
    for s,side in SIDES:
        shape(head,'nostril').oval((s*.196,-.907,-.091),(.082,.027,.052),(0,-s*.34,s*.34))
        ear = node('ear_'+side,head,(s*.397,-.332,.261))
        shape(ear,'coat').oval((s*.172,0,.008),(.224,.084,.117),(0,s*.24,0))
        shape(ear,'muzzle').oval((s*.187,-.056,.007),(.163,.047,.082),(0,s*.24,0))
        horn = node('horn_'+side,head,(s*.269,-.343,.413))
        shape(horn,'horn').tube([(0,0,0),(s*.101,0,.063),(s*.191,-.011,.179),(s*.22,-.061,.327)],[.112,.091,.06,.009],10)
        if s==1:
            drape = node('hornCloth',horn,(.135,0,.121))
            shape(drape,'cloth').tube([(-.045,0,.053),(.036,0,.043),(.071,0,-.055)],[.085,.095,.086])
            shape(drape,'cloth').add([(-.012,-.074,-.027),(.157,-.078,-.034),
                (.24,-.084,-.462),(.108,-.106,-.546),(-.034,-.091,-.479)],[(0,1,2,3,4)])
            shape(drape,'thread').tube([(-.027,-.098,-.423),(.106,-.111,-.483),(.229,-.092,-.411)],[.011]*3)
        eye = node('eye_'+side,head,(s*.222,-.672,.208))
        eye.rotation_euler.z = s*.46
        shape(eye,'eye').oval((0,0,0),(.145,.094,.139),n=14,bands=7)
        pupil = node('pupil_'+side,eye,(-s*.018,-.087,-.018))
        shape(pupil,'pupil').oval((0,0,0),(.059,.021,.067))
        shape(pupil,'eye').oval((-.018,-.018,.024),(.014,.007,.014),n=6)
        closed = node('closed_'+side,head)
        shape(closed,'hoof').tube([(s*.22+x,-.761+s*x*.48,.204-.018*(1-(x/.095)**2))
                                  for x in (-.095,-.047,0,.047,.095)],[.013]*5)
        lid = node('lid_'+side,eye,(0,0,.109))
        shape(lid,'coat').oval((0,0,0),(.151,.104,.062),n=12)
    return root

def props():
    rope = node('rope')
    # Four turns in the vertical plane, with a free end and two bindings.
    points = [(.196*cos(t),.107-.041*t/(2*pi),.196*sin(t))
              for t in [i*pi/16 for i in range(129)]]
    points.extend([(.205,-.073,-.067),(.19,-.087,-.18),(.159,-.084,-.295),(.17,-.07,-.39)])
    shape(rope,'rope').tube(points,[.022]*len(points),8)
    for x in (-.196,.196):
        binding = [(x+.033*cos(t),.044+.103*sin(t),.035)
                   for t in [i*pi/8 for i in range(17)]]
        shape(rope,'gold').tube(binding,[.012]*len(binding))
    cloth = node('cloth')
    vertices = []
    for i in range(7):
        for j in range(6):
            x,y = (i-3)*.052,(j-2.5)*.048
            if j in (0,5):
                y += .019*sin(i*4)
            if i in (0,6):
                x += .022*sin(j*5)
            vertices.append((x,y,.034+.019*sin(i*2+j*.51)))
    faces = []
    for i in range(6):
        for j in range(5):
            index = i*6+j
            if (i,j)!=(4,2):
                faces.append((index,index+6,index+7,index+1))
    shape(cloth,'cloth').add(vertices,faces)
    for i in range(6):
        shape(cloth,'thread').tube([vertices[i*6+1],vertices[(i+1)*6+1]],[.004,.004],5)

def descendants(root):
    return [root,*root.children_recursive]

def clone(source):
    copies = {}
    for original in descendants(source):
        obj = original.copy()
        scene.collection.objects.link(obj)
        obj.parent = copies.get(original.parent)
        copies[original] = obj
    return copies[source]

def find(root,name):
    return next(o for o in descendants(root) if o.name.split('.')[0]==name)

def show(obj,visible):
    for child in descendants(obj):
        child.hide_render = not visible

def paint(root,colors):
    swaps = {key:material(key+'Sample',value) for key,value in colors.items()}
    for obj in descendants(root):
        if obj.type=='MESH':
            slot = obj.material_slots[0]
            if slot.material.name in swaps:
                replacement = swaps[slot.material.name]
                slot.link = 'OBJECT'
                slot.material = replacement

# Brow tilt, height, lid height, gaze X/Y, mouth, head tilt.
expressions = {
    'calm': (.07,0,1.2,0,0,'flat',0),
    'smug': (.45,.001,.31,.033,-.007,'smile',-.19),
    'guilty': (-.59,.015,.89,-.048,-.012,'frown',.16),
    'angry': (.66,-.014,.24,0,-.009,'open',-.06),
    'cry': (-.64,.021,.32,0,-.025,'wail',-.15),
    'shock': (0,.05,1.52,0,.005,'round',.065),
    'tired': (-.14,-.02,-.025,.025,-.026,'flat',.22)
}
def pose(root,mood,hairstyle='curly',facial='short',brows='thick',extra='',colors=None):
    angle,raise_brow,lid,gaze,down,mouth,tilt = expressions[mood]
    selected = dict(hair=hairstyle,beard=facial,mouth=mouth,brows=brows)
    for obj in descendants(root):
        name = obj.name.split('.')[0]
        if obj.type!='EMPTY':
            continue
        if name.startswith(('hair_','beard_','mouth_','brows_')):
            category,style,*_ = name.split('_')
            show(obj,style==selected[category])
        if name in ('staff','board','reed','grass','patches','sweat'):
            show(obj,name==extra or (name=='reed' and extra=='board') or (name=='sweat' and mood=='guilty'))
    if facial in ('none','mustache'):
        lips = find(root,'mouth_'+mouth)
        lips.location.y = -.224
        lips.location.z += .037
    head = next(o for o in root.children if o.name.startswith('head'))
    head.rotation_euler.y = tilt
    head.rotation_euler.x = -.18 if head.name.startswith('head_old') else 0
    for s,side in SIDES:
        brow = find(root,'brows_'+brows+'_'+side)
        brow.rotation_euler.y = -s*angle
        brow.location.z += raise_brow
        if mood=='smug' and s==1:
            brow.location.z += .058
            brow.rotation_euler.y = .17
        find(root,'lid_'+side).rotation_euler.x = -lid
        pupil = find(root,'pupil_'+side)
        pupil.location.x = gaze
        pupil.location.z = down
        pupil.location.y = -.054 + 3*gaze**2
        if mood=='shock':
            pupil.scale = (.69,1,.73)
        if mood=='smug' and s==1:
            find(root,'lid_'+side).rotation_euler.x -= .51
        show(find(root,'tear_'+side),mood=='cry')
        show(find(root,'rim_'+side),extra=='grass' or mood=='cry')
    if extra in ('grass','board','staff'):
        arm = find(root,'upperArm_R')
        arm.rotation_euler.x = -.24
        find(root,'forearm_R').rotation_euler.x = -.8
        if extra=='staff':
            find(root,'staff').rotation_euler.x = 1.04
            find(root,'staff').location.z -= .16
        if extra=='grass':
            find(root,'grass').rotation_euler.x = .67
        if extra=='board':
            find(root,'upperArm_L').rotation_euler.x = -.46
            find(root,'forearm_L').rotation_euler.x = -.81
            find(root,'forearm_L').rotation_euler.y = -.83
            find(root,'board').rotation_euler.x = 1.27
            find(root,'board').location = (-.085,-.107,-.019)
            find(root,'reed').rotation_euler.x = .98
    if colors:
        if 'hair' in colors:
            colors['brow'] = colors['hair']
        paint(root,colors)

def lighting():
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 3
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 2
    scene.cycles.diffuse_bounces = 2
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.world = bpy.data.worlds.new('Sky')
    scene.world.use_nodes = True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.92,.85,.76,1)
    scene.world.node_tree.nodes['Background'].inputs[1].default_value = .86
    sun = bpy.data.lights.new('Morning','SUN')
    sun.energy = 3.5
    sun.color = (1,.749,.492)
    sun.angle = .22
    key = bpy.data.objects.new('Morning',sun)
    scene.collection.objects.link(key)
    key.rotation_euler = Vector((1,.53,-.75)).to_track_quat('-Z','Y').to_euler()
    fill = bpy.data.lights.new('Fill','SUN')
    fill.energy = 1.35
    fill.angle = .68
    light = bpy.data.objects.new('Fill',fill)
    scene.collection.objects.link(light)
    light.rotation_euler = Vector((-.46,1,-.36)).to_track_quat('-Z','Y').to_euler()
    camera = bpy.data.objects.new('Camera',bpy.data.cameras.new('Camera'))
    scene.collection.objects.link(camera)
    scene.camera = camera
    camera.data.type = 'ORTHO'
    bpy.ops.mesh.primitive_plane_add(size=100)
    bpy.ops.mesh.primitive_plane_add(size=100,location=(0,4,0),rotation=(pi/2,0,0))
    bpy.context.object.data.materials.append(materials['sand'])
    bpy.context.object.data.materials.append(materials['sand'])

def render(sheet,width,height,span,center,angle):
    camera = scene.camera
    camera.data.ortho_scale = span
    camera.location = (0,-12*cos(angle),center+12*sin(angle))
    camera.rotation_euler = (pi/2-angle,0,0)
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.filepath = str(PREVIEW/('sheet-'+sheet+'.png'))
    bpy.ops.render.render(write_still=True)

def read_row():
    import numpy as np
    path = Path(scene.render.filepath)
    image = bpy.data.images.load(str(path))
    pixels = np.array(image.pixels[:],dtype=np.float32).reshape(*reversed(image.size),4)
    bpy.data.images.remove(image)
    path.unlink()
    return pixels

def save_rows(name,rows):
    import numpy as np
    pixels = np.concatenate(rows[::-1])
    height,width,_ = pixels.shape
    sheet = bpy.data.images.new(name,width=width,height=height,alpha=True)
    sheet.pixels.foreach_set(pixels.ravel())
    sheet.filepath_raw = str(PREVIEW/('sheet-'+name+'.png'))
    sheet.file_format = 'PNG'
    sheet.save()

def previews():
    lighting()
    templates = {}
    for style in ('round','slim','old'):
        templates[style] = person(style)
    ox = cattle()
    for part in shapes.values():
        part.finish()
    shapes.clear()
    for source in [*templates.values(),ox]:
        show(source,False)
    rows = []
    for row in range(2):
        samples = []
        for i,mood in enumerate(list(expressions)[row*4:row*4+4]):
            actor = clone(templates['round'])
            show(actor,True)
            pose(actor,mood)
            actor.location.x = (i-1.5)*1.06
            samples.append(actor)
        render('row',1600,400,4.24,1.39,0)
        rows.append(read_row())
        for actor in samples:
            show(actor,False)
    save_rows('moods',rows)
    cast = [
        ('round','smug','curly','short','thick','',{}),
        ('slim','guilty','short','none','thin','grass',dict(robe='77958a',sash='ab5039',skin='c78457')),
        ('old','tired','bald','long','bushy','',dict(robe='a86455',sash='e0ac56',hair='f5e6cf')),
        ('slim','calm','wrap','short','thick','board',dict(robe='e7dbb8',sash='487b9e',hair='807475')),
        ('old','calm','short','long','bushy','staff',dict(robe='86543d',sash='d6a451',hair='aaa098'))]
    samples = []
    for i,(style,*options) in enumerate(cast):
        actor = clone(templates[style])
        show(actor,True)
        pose(actor,*options)
        actor.location.x = (i-2)*1.13
        samples.append(actor)
    render('cast',1800,720,5.72,.97,.105)
    for actor in samples:
        show(actor,False)
    rows = []
    animals = []
    for i,turn in enumerate((0,.61,1.42,-.21,.28,1.24)):
        animal = clone(ox)
        show(animal,True)
        animals.append(animal)
        animal.location.x = (i%3-1)*3.52 - {2:.18,5:.67}.get(i,0)
        animal.rotation_euler.z = turn
        show(find(animal,'hornCloth'),i==1)
        show(find(animal,'tongue'),i==3)
        if i==3:
            find(animal,'jaw').rotation_euler.x = .42
        if i==4:
            find(animal,'head').rotation_euler.z = 1.05
            for s,side in SIDES:
                find(animal,'pupil_'+side).location.x = .042
        for s,side in SIDES:
            show(find(animal,'closed_'+side),i==5)
        if i==5:
            animal.rotation_euler.y = pi/2
            animal.location.z = .49
            animal.rotation_euler.z = .49
            for s,side in SIDES:
                show(find(animal,'eye_'+side),False)
        if i%3==2:
            render('row',1800,480,10.56,.93,.105)
            rows.append(read_row())
            for animal in animals:
                show(animal,False)
    save_rows('ox',rows)

if __name__=='__main__':
    root = person()
    for style in ('slim','old'):
        shoulder,top = body(root,style)
        arms(node('arms_'+style,root),shoulder,top)
    node('head_old',root,(0,-.21,top))
    node('head_slim',root,(0,0,1.34))
    export('people')
    clear()
    cattle()
    export('ox')
    clear()
    props()
    export('props')
    clear()
    if '--models-only' not in sys.argv:
        previews()
