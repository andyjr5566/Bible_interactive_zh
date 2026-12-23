import bpy, bmesh, math, os, random
from mathutils import Vector as V, Matrix, noise
from math import sin, cos, pi, exp, sqrt

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.normpath(os.path.join(HERE, '..', 'raw'))
OUT = os.path.join(RAW, 'grain.glb')
random.seed(17)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

COLORS = {
    'p_clay': (.48,.24,.12), 'p_wood': (.39,.23,.10),
    'p_stone': (.30,.27,.23), 'p_rope': (.51,.37,.20),
    'g_flour': (.96,.87,.69), 'g_oil': (.92,.64,.15),
    'g_resin': (.84,.60,.27), 'g_salt': (.89,.86,.77),
    'g_honey': (.65,.29,.045), 'g_mud': (.53,.32,.17),
    'g_ember': (.095,.078,.063), 'g_bread': (.76,.45,.18),
    'g_iron': (.10,.11,.105), 'g_ear': (.72,.48,.17),
    'g_stalk': (.63,.48,.21),
}

def mat(n):
    m = bpy.data.materials.get(n) or bpy.data.materials.new(n)
    m.use_nodes = True
    color = COLORS[n]
    m.diffuse_color = (*color,1)
    p = m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value = (*color,1)
    p.inputs['Roughness'].default_value = .3 if n in ('g_oil','g_honey','g_resin') else .84
    if n == 'g_iron': p.inputs['Metallic'].default_value = .35
    if n == 'g_ember':
        p.inputs['Emission Color'].default_value = (1,.13,.01,1)
        p.inputs['Emission Strength'].default_value = .3
    return m

def root(n):
    e = bpy.data.objects.new(n,None)
    sc.collection.objects.link(e)
    return e

def new(n,parent,bm,m,smooth=True,planar=False):
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
    uv = bm.loops.layers.uv.verify()
    for f in bm.faces:
        for l in f.loops:
            x,y,z = l.vert.co
            if planar or abs(f.normal.z) > .45:
                l[uv].uv = (x*3+.5,y*3+.5)
            elif abs(f.normal.x)>abs(f.normal.y):
                l[uv].uv = (y*3+.5,z*3)
            else:
                l[uv].uv = (x*3+.5,z*3)
    me = bpy.data.meshes.new(n)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(n,me); sc.collection.objects.link(o)
    me.materials.append(mat(m)); o.parent = parent
    for p in me.polygons: p.use_smooth = smooth
    return o

def cyl(bm,a,b,r0,r1=None,seg=12):
    a,b = V(a),V(b); d=b-a
    q=V((0,0,1)).rotation_difference(d.normalized())
    return bmesh.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=r0,
        radius2=r0 if r1 is None else r1,depth=d.length,
        matrix=Matrix.Translation((a+b)/2)@q.to_matrix().to_4x4())

def ell(bm,c,r,seg=16,rings=10):
    return bmesh.ops.create_uvsphere(bm,u_segments=seg,v_segments=rings,radius=1,
        matrix=Matrix.Translation(V(c))@Matrix.Diagonal((*r,1)))

def rough(p,scale=12):
    return noise.noise(V(p)*scale)

def ringmesh(bm, rings, skip=None):
    rows = [[bm.verts.new(V(p)) for p in row] for row in rings]
    for j,(a,b) in enumerate(zip(rows,rows[1:])):
        if len(a)==1:
            for i in range(len(b)): bm.faces.new((a[0],b[(i+1)%len(b)],b[i]))
        elif len(b)==1:
            for i in range(len(a)): bm.faces.new((a[i],a[(i+1)%len(a)],b[0]))
        else:
            for i in range(len(a)):
                if skip and skip(j,i): continue
                bm.faces.new((a[i],a[(i+1)%len(a)],b[(i+1)%len(b)],b[i]))
    return rows

def smooth_profile(prof):
    result=[]
    for i,(a,b) in enumerate(zip(prof,prof[1:])):
        result.append(a)
        if not a[0] or not b[0]: continue
        p=prof[max(0,i-1)]; q=prof[min(len(prof)-1,i+2)]
        mid=tuple(max(min(a[j],b[j]),min(max(a[j],b[j]),(9*(a[j]+b[j])-p[j]-q[j])/16)) for j in range(2))
        if mid != a and mid != b: result.append(mid)
    result.append(prof[-1]); return result

def lathe(bm,prof,seg=56,wobble=.008,aspect=1,spout=0):
    rings=[]
    top=max(z for r,z in prof)
    for r,z in smooth_profile(prof):
        if r==0: rings.append([(0,0,z)]); continue
        row=[]
        for i in range(seg):
            a=i*2*pi/seg
            rr=r*(1+wobble*(sin(3*a+.3)+.4*sin(7*a+z*17)+.15*sin(11*a-z*9)))
            lip=spout*exp(-((math.atan2(sin(a),cos(a)))/.25)**2)*max(0,(z/top-.78)/.22)
            rr+=lip
            zz=z+(min(max(z,0),.035)*wobble*2)*(sin(5*a+.4)+.5*sin(9*a+z*30))
            row.append((rr*cos(a),rr*sin(a)*aspect,zz))
        rings.append(row)
    return ringmesh(bm,rings)

def vessel(n,prof,m='p_clay',aspect=1,spout=0):
    k=root(n); bm=bmesh.new(); lathe(bm,prof,aspect=aspect,spout=spout)
    new(n+'_m',k,bm,m,planar=True); return k

def tube(bm,points,r,seg=10):
    rings=[]
    for i,p in enumerate(points):
        p=V(p); d=V(points[min(i+1,len(points)-1)])-V(points[max(i-1,0)])
        q=V((0,0,1)).rotation_difference(d.normalized())
        rings.append([p+q@V((r*cos(a*2*pi/seg),r*sin(a*2*pi/seg),0)) for a in range(seg)])
    ringmesh(bm,[[V(points[0])]]+rings+[[V(points[-1])]])

def disk(bm,rx,ry,bottom,top,seg=64,nr=16,wobble=.025,center=(0,0),bevel=0):
    rings=[[(center[0],center[1],bottom(0,0))]]
    for side in (0,1):
        if side and bevel:
            row=[]
            for i in range(seg):
                a=i*2*pi/seg; r=1+wobble*(sin(5*a)+.35*sin(9*a+.7)+.1*sin(17*a))
                x,y=rx*r*cos(a),ry*r*sin(a)
                row.append((x+center[0],y+center[1],(top(x,y)+bottom(x,y))*.5))
            rings.append(row)
        for j in (range(nr,0,-1) if side else (nr,)):
            row=[]
            for i in range(seg):
                a=i*2*pi/seg; t=j/nr*(1-bevel)
                r=t*(1+wobble*(sin(5*a)+.35*sin(9*a+.7)+.1*sin(17*a)))
                x,y=rx*r*cos(a),ry*r*sin(a)
                z=(top if side else bottom)(x,y)
                row.append((x+center[0],y+center[1],z))
            rings.append(row)
    rings.append([(center[0],center[1],top(0,0))])
    ringmesh(bm,rings)

def stone(bm,c,r,sub=2,amp=.14):
    g=bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1,
        matrix=Matrix.Translation(V(c))@Matrix.Diagonal((*r,1)))
    for v in g['verts']:
        d=v.co-V(c); v.co+=d*(amp*rough(v.co+V((3,1,4)),85))

def tint(o,fn):
    # Bake marks and coal faces remain visible with the neutral preview material.
    color=o.data.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
    for v,c in zip(o.data.vertices,color.data):
        f=fn(v.co); c.color=(*(f*x for x in COLORS[o.data.materials[0].name]),1)
    m=o.data.materials[0]; nodes=m.node_tree.nodes
    if not nodes.get('Grain color'):
        a=nodes.new('ShaderNodeVertexColor'); a.name='Grain color'; a.layer_name='Color'
        m.node_tree.links.new(a.outputs['Color'],nodes.get('Principled BSDF').inputs['Base Color'])

# Flour surfaces are alternatives; the oil is a separately scalable patch.
k=vessel('flourbowl',[(0,0),(.108,0),(.122,.006),(.152,.025),(.18,.066),(.195,.102),(.201,.112),(.199,.12),(.187,.121),(.181,.113),(.178,.10),(.163,.065),(.132,.033),(.105,.022),(0,.022)])
def flour(x,y):
    r=sqrt(x*x+y*y)/.183
    return .107+.035*max(0,1-r*r)**.8+.004*rough((x,y,3),32)+.0025*sin(x*83+y*27+2*sin(y*31))*max(0,1-r)
for suffix,dent in [('f',False),('d',True)]:
    bm=bmesh.new()
    def height(x,y):
        return flour(x,y)-(.054*exp(-((x-.080)/.060)**2-((y+.012)/.052)**2) if dent else 0)
    disk(bm,.181,.181,lambda x,y:.047+.056*sqrt(x*x+y*y)/.181,height,seg=56,nr=25,wobble=.007)
    o=new('flourbowl_'+suffix,k,bm,'g_flour',planar=True)
    tint(o,lambda p:1)
bm=bmesh.new(); ox,oy=-.044,.018; oz=flour(ox,oy)+.001
disk(bm,.068,.046,lambda x,y:flour(x+ox,y+oy)-oz+.0005,
     lambda x,y:max(flour(x+ox,y+oy)-oz+.0018,.0025-.0018*((x/.068)**2+(y/.046)**2)),seg=56,nr=14,wobble=.10)
o=new('flourbowl_o',k,bm,'g_oil',planar=True); o.location=(ox,oy,oz)

for i,n in enumerate(('tear','tearb','tearc')):
    k=root(n); bm=bmesh.new(); g=ell(bm,(0,0,.0085),(.0065+.0006*i,.006,.009),16,10)
    for v in g['verts']:
        x,y,z=v.co; t=(z-.0085)/.009
        f=1-.42*max(0,t)+.18*rough((x+i,y,z),160)
        v.co.x=x*f+.002*t*t; v.co.y=y*f; v.co.z=max(0,z+.0007*rough((x,y,z),220))
    new(n+'_m',k,bm,'g_resin')

k=vessel('dish',[(0,0),(.029,0),(.035,.003),(.045,.012),(.055,.022),(.055,.027),(.051,.029),(.047,.025),(.037,.012),(0,.008)])
k=vessel('saltdish',[(0,0),(.038,0),(.047,.004),(.065,.020),(.066,.026),(.061,.029),(.057,.024),(.044,.012),(0,.009)],'p_wood')
bm=bmesh.new()
disk(bm,.052,.052,lambda x,y:.012,lambda x,y:.021+.025*max(0,1-(x*x+y*y)/.052**2),seg=40,nr=10,wobble=.04)
for _ in range(150):
    a=random.random()*2*pi; r=.049*sqrt(random.random()); size=random.uniform(.0018,.0043)
    z=.020+.025*(1-r*r/.052**2)
    stone(bm,(r*cos(a),r*sin(a),z),(size,size*.83,size*.72),1,.1)
new('saltdish_s',k,bm,'g_salt',False)

k=vessel('oiljar',[(0,0),(.044,0),(.053,.007),(.069,.035),(.076,.075),(.074,.105),(.062,.132),(.039,.151),(.025,.17),(.025,.185),(.031,.192),(.030,.20),(.022,.20),(.019,.19),(.019,.17),(.033,.151),(.056,.127),(.065,.10),(.061,.05),(.04,.015),(0,.015)],spout=.016)
bm=bmesh.new(); tube(bm,[(-.027-.046*sin(a),0,.178-.100*a/pi) for a in [i*pi/20 for i in range(21)]],.0075)
new('oiljar_h',k,bm,'p_clay')
k=vessel('honeyjar',[(0,0),(.039,0),(.047,.007),(.055,.034),(.053,.062),(.045,.082),(.045,.094),(.048,.098),(.045,.102),(.038,.10),(.037,.09),(.041,.074),(.048,.045),(.040,.014),(0,.014)])
bm=bmesh.new(); disk(bm,.038,.038,lambda x,y:.078,lambda x,y:.087+.0015*((x*x+y*y)/.038**2),seg=48,nr=7)
new('honeyjar_h',k,bm,'g_honey')
k=root('dipper'); bm=bmesh.new(); cyl(bm,(0,0,-.165),(0,0,0),.005,.004,12)
new('dipper_m',k,bm,'p_wood')
bm=bmesh.new(); lathe(bm,[(0,-.201),(.006,-.199),(.013,-.189),(.015,-.177),(.014,-.164),(.012,-.153),(.008,-.146),(0,-.143)],40,.08)
new('dipper_h',k,bm,'g_honey')

def embers(k,n,r,z):
    bm=bmesh.new()
    for i in range(33):
        a=random.uniform(0,2*pi); s=r*sqrt(random.random())*.85; size=random.uniform(.018,.040)*(r/.22)**.5
        stone(bm,(s*cos(a),s*sin(a),z+size*.30),(size,size*.7,size*.50),2,.22)
    o=new(n,k,bm,'g_ember',False)
    tint(o,lambda p:.55+.65*max(0,min(1,.65+rough(p,85)*2)))

# Oven wall: matching inner and outer rings around a real, open air vent.
k=root('oven'); bm=bmesh.new(); seg=80
prof=[(0,0),(.277,0),(.307,.018),(.312,.054),(.311,.085),(.309,.128),(.302,.20),(.287,.32),(.265,.45),(.233,.60),(.199,.76),(.184,.823),(.183,.843),(.180,.85),(.166,.85),(.145,.84),(.143,.823),(.151,.76),(.193,.60),(.225,.45),(.247,.32),(.262,.20),(.269,.128),(.271,.085),(.272,.054),(.270,.040),(0,.040)]
rings=[]
for r,z in prof:
    if not r: rings.append([(0,0,z)]); continue
    row=[]
    for i in range(seg):
        a=i*2*pi/seg; w=.0035*sin(9*a+z*34)+.0018*sin(17*a-z*43)+.003*sin(5*a)
        row.append(((r+w)*cos(a),(r+w)*sin(a),z+.003*sin(7*a+z*11)*min(1,z/.05)))
    rings.append(row)
vent=list(range(57,64))
rows=ringmesh(bm,rings,lambda j,i:j in (3,4) and i in vent or j in (22,23) and i in vent)
for i in vent:
    ni=i+1
    bm.faces.new((rows[3][i],rows[24][i],rows[24][ni],rows[3][ni]))
    bm.faces.new((rows[5][i],rows[5][ni],rows[22][ni],rows[22][i]))
for i in (vent[0],vent[-1]+1):
    for j in (3,4): bm.faces.new((rows[j][i],rows[j+1][i],rows[24-(j+1-3)][i],rows[24-(j-3)][i]))
oven=new('oven_m',k,bm,'g_mud')
mod=oven.modifiers.new('Rounded clay wall','SUBSURF'); mod.levels=1
bpy.context.view_layer.objects.active=oven
oven.select_set(True); bpy.ops.object.modifier_apply(modifier=mod.name); oven.select_set(False)
embers(k,'oven_g',.23,.045)
bm=bmesh.new()
for a,z in [(1.65,.784),(2.70,.784)]:
    # Bread adhered to the sloping interior, facing into the opening.
    before=set(bm.verts); disk(bm,.061,.051,lambda x,y:0,lambda x,y:.011+.003*rough((x,y,z),35),seg=40,nr=10,wobble=.05)
    for v in set(bm.verts)-before:
        x,y,d=v.co; zz=z+y
        r=.193-(zz-.60)*(.193-.151)/.16 if zz<.76 else .151-(zz-.76)*(.151-.143)/.063
        aa=a+x/r
        w=.0035*sin(9*aa+zz*34)+.0018*sin(17*aa-zz*43)+.003*sin(5*aa)
        rr=r+w*(1-min(1,d/.011))+.004-1.9*d
        v.co=(rr*cos(aa),rr*sin(aa),zz)
o=new('oven_c',k,bm,'g_bread',planar=True)
tint(o,lambda p:.73+.25*max(0,rough(p,28)+.5))

k=vessel('lid',[(0,0),(.188,0),(.201,.006),(.202,.014),(.193,.024),(.148,.037),(.077,.049),(0,.052)],'g_mud')
bm=bmesh.new(); tube(bm,[(.046*cos(a),0,.042+.047*sin(a)) for a in [i*pi/16 for i in range(17)]],.010)
new('lid_h',k,bm,'g_mud')

def supports(k,n,r,h):
    bm=bmesh.new()
    for i in range(3):
        a=(i*2*pi/3)+.40
        before=set(bm.verts)
        g=ell(bm,(r*cos(a),r*sin(a),h*.49),(.071,.064,h*.54),24,14)
        for v in g['verts']:
            c=V((r*cos(a),r*sin(a),h*.49)); v.co=c+(v.co-c)*(1+.065*rough(v.co,19))
        for v in set(bm.verts)-before: v.co.z=min(h+.004,max(0,v.co.z))
    new(n,k,bm,'p_stone',True)

k=root('griddle'); bm=bmesh.new()
def griddle_top(x,y): return .200-.012*(x*x+y*y)/.26**2+.0015*rough((x,y,0),18)
disk(bm,.26,.26,lambda x,y:griddle_top(x,y)-.012,griddle_top,seg=56,nr=18,wobble=.009,bevel=.012)
new('griddle_m',k,bm,'g_iron',planar=True); supports(k,'griddle_s',.185,.184); embers(k,'griddle_g',.165,.018)
k=root('pan'); bm=bmesh.new()
lathe(bm,[(0,.179),(.100,.179),(.116,.184),(.131,.210),(.145,.258),(.150,.274),(.151,.280),(.144,.283),(.139,.276),(.137,.259),(.124,.214),(.106,.195),(0,.195)],wobble=.008)
for s in (-1,1):
    tube(bm,[(s*(.145+.043*sin(a)),.037*cos(a),.264+.006*sin(a)) for a in [i*pi/15 for i in range(16)]],.008)
new('pan_m',k,bm,'g_iron',planar=True)
bm=bmesh.new(); disk(bm,.120,.120,lambda x,y:.204,lambda x,y:.215+.001*(x*x+y*y)/.12**2,seg=56,nr=10,wobble=.014)
new('pan_o',k,bm,'g_oil',planar=True); supports(k,'pan_s',.097,.180); embers(k,'pan_g',.095,.016)

def bread_height(x,y,r,h,kind):
    t=sqrt(x*x+y*y)/r
    edge=1-.28*max(0,(t-.83)/.2)
    z=h*edge + h*.07*rough((x,y,2),38) + h*.035*sin(x*90+y*37)
    if kind=='cake':
        for i in range(11):
            a=i*2*pi/11; z-=.009*exp(-((x-r*.62*cos(a))**2+(y-r*.62*sin(a))**2)/.0025**2)
    if kind in ('wafer','flat','flatq'):
        for bx,by,s in [(-.28,.3,.18),(.36,.1,.15),(-.06,-.4,.16)]:
            z+=h*.30*exp(-((x-r*bx)**2+(y-r*by)**2)/(r*s)**2)
    return z

def bread(n,r,h):
    k=root(n); bm=bmesh.new()
    def base(x,y): return max(0,h*.04+h*.12*rough((x,y,0),24))
    disk(bm,r,r,base,lambda x,y:bread_height(x,y,r,h,n),seg=56,nr=26,wobble=.018,bevel=.028)
    o=new(n+'_m',k,bm,'g_bread',planar=True)
    def baked(p):
        f=max(.28,min(1,.80+.40*rough(p,45)+.22*rough(p,100)))
        if n=='cake':
            for i in range(11):
                a=i*2*pi/11
                f*=1-.66*exp(-((p.x-r*.62*cos(a))**2+(p.y-r*.62*sin(a))**2)/.0023**2)
        return f
    tint(o,baked)
    return k

bread('cake',.065,.022); bread('wafer',.10,.0042); bread('flat',.17,.0115); bread('puff',.035,.030)
# A cut quarter of the same flatbread: the straight cut edges meet at (0,0).
k=root('flatq'); bm=bmesh.new(); rows=[]
for j in range(25):
    row=[]
    for i in range(25):
        a=i*pi/48; t=j/24
        r=.17*t*(1+.025*(sin(5*a)+.6*sin(9*a+.7)+.32*sin(17*a)))
        row.append((r*cos(a),r*sin(a)))
    rows.append(row)
for side in (0,1):
    grid=[]
    for row in rows:
        grid.append([bm.verts.new((x,y,bread_height(x,y,.17,.0115,'flatq') if side else max(0,.00046+.00138*rough((x,y,0),24)))) for x,y in row])
    for j in range(24):
        for i in range(24): bm.faces.new((grid[j][i],grid[j+1][i],grid[j+1][i+1],grid[j][i+1]))
    if side==0: lower=grid
    else: upper=grid
for j in range(24):
    for i in (0,24): bm.faces.new((lower[j][i],lower[j+1][i],upper[j+1][i],upper[j][i]))
for i in range(24): bm.faces.new((lower[-1][i],lower[-1][i+1],upper[-1][i+1],upper[-1][i]))
bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.000001)
o=new('flatq_m',k,bm,'g_bread',planar=True); tint(o,lambda p:max(.28,min(1,.80+.40*rough(p,45)+.22*rough(p,100))))

k=vessel('platter',[(0,0),(.155,0),(.177,.005),(.209,.016),(.23,.031),(.230,.038),(.222,.042),(.212,.036),(.190,.020),(.15,.013),(0,.013)],'p_wood',aspect=.652)
k=root('handful'); bm=bmesh.new(); g=ell(bm,(0,0,.022),(.0425,.030,.0225),40,24)
for v in g['verts']:
    d=v.co-V((0,0,.022)); v.co+=d*(.20*rough(v.co,75)+.09*rough(v.co,160)); v.co.z=max(0,v.co.z)
o=new('handful_m',k,bm,'g_flour',planar=True)
tint(o,lambda p:1)
for v,c in zip(o.data.vertices,o.data.color_attributes['Color'].data):
    f=.7*exp(-((v.co.x-.013)/.015)**2-((v.co.y+.012)/.012)**2-((v.co.z-.039)/.014)**2)
    c.color=(.88-.10*f,.78-.19*f,.60-.26*f,1)

def barley(bm,base,head,scale=1,leaves=False):
    base,head=V(base),V(head); d=(head-base).normalized()
    q=V((0,0,1)).rotation_difference(d)
    # Two overlapping ranks of flattened kernels follow a gently drooping rachis.
    def p(x,y,z):
        t=max(0,z/.10)
        return head+q@V(((x+.029*t*t)*scale,y*scale,(z-.011*t*t)*scale))
    tube(bm,[base,base.lerp(head,.55),head],.0022*scale,6)
    for side in (-1,1):
        for j in range(5):
            z=.010+j*.015
            x=side*(.0055-.0025*j/4)
            center=p(x,0,z)
            rings=[[p(x-side*.002,0,z-.013)]]
            for zz,w in [(-.007,1),(.005,.87)]:
                rings.append([p(x+.006*w*cos(2*pi*a/5),.0042*w*sin(2*pi*a/5),z+zz) for a in range(5)])
            rings.append([p(x+side*.001,0,z+.014)])
            ringmesh(bm,rings)
            # Each grain carries a narrow, tapered awn.
            start=p(x,0,z+.010); tip=p(x+side*(.025-.002*j),.009*side,z+.067)
            w=.0009*scale
            bm.faces.new([bm.verts.new(v) for v in [start+q@V((0,-w,0)),start+q@V((0,w,0)),tip]])
            bm.faces.new([bm.verts.new(v) for v in [start+q@V((-w,0,0)),tip,start+q@V((w,0,0))]])
    if leaves:
        for j in range(2):
            c=base.lerp(head,.43+j*.22); direction=1 if j==0 else -1
            a=c+V((direction*.045,.008,.07)); b=c+V((direction*.115,.012,.16))
            verts=[bm.verts.new(v) for v in (c,a+V((0,.012,0)),b,a+V((0,-.012,0)),a+V((0,0,.009)))]
            for f in [(0,1,4),(1,2,4),(2,3,4),(3,0,4)]: bm.faces.new([verts[i] for i in f])

k=root('ears'); bm=bmesh.new()
for i in range(7):
    a=i*2*pi/7; r=.022 if i else 0
    barley(bm,(.008*cos(a),.008*sin(a),-.12),(r*cos(a),r*sin(a),.17+random.uniform(-.015,.015)),.95)
new('ears_m',k,bm,'g_ear')
bm=bmesh.new()
for j in range(3):
    tube(bm,[(.017*cos(i*2*pi/22),.017*sin(i*2*pi/22),-.006+j*.005+i*.00022) for i in range(23)],.0021,5)
tube(bm,[(.016,0,.004),(.026,-.005,.002),(.031,-.012,-.025)],.002,5)
new('ears_r',k,bm,'p_rope')

k=root('stalk'); bm=bmesh.new(); barley(bm,(0,0,0),(.012,0,.825),1,True)
new('stalk_m',k,bm,'g_stalk')
# Maintain the established prop envelope; scene choreography uses these sizes.
envelopes = {
    'cake': (.133,.132,.023), 'wafer': (.205,.203,.0055),
    'griddle': (.526,.523,.201), 'pan': (.391,.307,.284),
    'oiljar': (.157,.152,.201), 'honeyjar': (.111,.110,.103),
    'oven': (.631,.633,.853), 'platter': (.463,.300,.043),
    'flourbowl': (.402,.402,.156), 'saltdish': (.133,.132,.047),
    'ears': (.079,.091,.415), 'stalk': (.137,.052,.947),
}
for name,target in envelopes.items():
    k=bpy.data.objects[name]
    pts=[o.matrix_local@v.co for o in k.children for v in o.data.vertices]
    size=[max(p[i] for p in pts)-min(p[i] for p in pts) for i in range(3)]
    factors=V([target[i]/size[i] for i in range(3)])
    for o in k.children:
        # The rope and stems remain centred on the established grip point.
        for v in o.data.vertices:
            v.co=V([v.co[i]*factors[i] for i in range(3)])
        o.location=V([o.location[i]*factors[i] for i in range(3)])
    bpy.context.view_layer.update()
print('PARTS',sorted(o.name for o in bpy.data.objects if o.type=='EMPTY'))
for k in sorted((o for o in bpy.data.objects if o.type=='EMPTY'),key=lambda o:o.name):
    pts=[o.matrix_local@v.co for o in k.children if o.type=='MESH' for v in o.data.vertices]
    dims=[max(p[i] for p in pts)-min(p[i] for p in pts) for i in range(3)]
    tris=sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in k.children if o.type=='MESH')
    print('MODEL',k.name,*(round(d,5) for d in dims),tris)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(RAW,'grain.blend'))
bpy.ops.export_scene.gltf(filepath=OUT,export_format='GLB',export_yup=True,export_animations=False)
print('DONE',os.path.getsize(OUT)//1024,'KB')
