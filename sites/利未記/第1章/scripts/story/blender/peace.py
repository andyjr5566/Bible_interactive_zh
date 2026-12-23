import bpy, bmesh, math, os, random
from mathutils import Vector as V, Matrix, noise
from math import sin, cos, pi, exp, sqrt, hypot, atan2

# 平安祭要用的小東西。公尺，z 朝上；每樣一個空物件當根。
HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.normpath(os.path.join(HERE, '..', 'raw'))
OUT = os.path.join(RAW, 'peace.glb')
random.seed(23)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

COLORS = {
    'p_wood': (.39,.23,.10), 'p_fat': (.86,.74,.50), 'p_meat': (.46,.19,.11),
    'p_bone': (.86,.80,.64), 'g_bread': (.72,.40,.14), 'g_crumb': (.90,.72,.42),
    'p_basket': (.52,.34,.14), 'p_cloth': (.56,.42,.27), 'p_clay': (.48,.24,.12),
    'p_water': (.16,.30,.38), 'g_raisin': (.42,.20,.085), 'g_oil': (.80,.50,.09),
    'p_wick': (.74,.66,.48), 'p_stone': (.30,.27,.23), 'p_log': (.25,.135,.06),
    'g_ember': (.095,.078,.063),
}

def mat(n):
    m = bpy.data.materials.get(n) or bpy.data.materials.new(n)
    m.use_nodes = True
    color = COLORS[n]
    m.diffuse_color = (*color,1)
    p = m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value = (*color,1)
    p.inputs['Roughness'].default_value = .25 if n in ('g_oil','p_water') else .62 if n == 'p_fat' else .84
    if n == 'g_ember':
        p.inputs['Emission Color'].default_value = (1,.13,.01,1)
        p.inputs['Emission Strength'].default_value = .3
    return m

def root(n):
    e = bpy.data.objects.new(n,None)
    sc.collection.objects.link(e)
    return e

def new(n,parent,bm,m,smooth=True,planar=False,uvfn=None,sharp=None):
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
    uv = bm.loops.layers.uv.verify()
    for f in bm.faces:
        for l in f.loops:
            x,y,z = l.vert.co
            if uvfn: l[uv].uv = uvfn(x,y,z)
            elif planar or abs(f.normal.z) > .45:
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
    if sharp: me.set_sharp_from_angle(angle=math.radians(sharp))
    return o

def rough(p,scale=12):
    return noise.noise(V(p)*scale)

def clamp(x,a=0.,b=1.):
    return max(a,min(b,x))

def ringmesh(bm, rings):
    rows = [[bm.verts.new(V(p)) for p in row] for row in rings]
    for a,b in zip(rows,rows[1:]):
        if len(a)==1:
            for i in range(len(b)): bm.faces.new((a[0],b[(i+1)%len(b)],b[i]))
        elif len(b)==1:
            for i in range(len(a)): bm.faces.new((a[i],a[(i+1)%len(a)],b[0]))
        else:
            for i in range(len(a)):
                bm.faces.new((a[i],a[(i+1)%len(a)],b[(i+1)%len(b)],b[i]))
    return rows

def tube(bm,points,r,seg=8):
    # r 可以是常數或 r(t)
    rings=[]; n=len(points)
    for i,p in enumerate(points):
        p=V(p); d=V(points[min(i+1,n-1)])-V(points[max(i-1,0)])
        q=V((0,0,1)).rotation_difference(d.normalized())
        rr=r(i/(n-1)) if callable(r) else r
        rings.append([p+q@V((rr*cos(a*2*pi/seg),rr*sin(a*2*pi/seg),0)) for a in range(seg)])
    ringmesh(bm,[[V(points[0])]]+rings+[[V(points[-1])]])

def loop_tube(bm,points,r,seg=6):
    # 首尾相接的一圈
    n=len(points); rows=[]
    for i,p in enumerate(points):
        p=V(p); d=(V(points[(i+1)%n])-V(points[i-1])).normalized()
        side=d.cross(V((0,0,1))).normalized(); up=side.cross(d)
        rr=r(i/n) if callable(r) else r
        rows.append([bm.verts.new(p+side*(rr*cos(a*2*pi/seg))+up*(rr*sin(a*2*pi/seg))) for a in range(seg)])
    for i in range(n):
        a,b=rows[i],rows[(i+1)%n]
        for k in range(seg): bm.faces.new((a[k],a[(k+1)%seg],b[(k+1)%seg],b[k]))

def lathe(bm,prof,seg=48,wobble=.008,shape=None):
    rings=[]
    for r,z in prof:
        if r==0: rings.append([(0,0,z)]); continue
        row=[]
        for i in range(seg):
            a=i*2*pi/seg
            rr=r*(1+wobble*(sin(3*a+.3)+.4*sin(7*a+z*17)+.15*sin(11*a-z*9)))
            p=(rr*cos(a),rr*sin(a),z)
            row.append(shape(a,*p) if shape else p)
        rings.append(row)
    return ringmesh(bm,rings)

def lump(bm,c,r,sub=3,amp=.12,scale=30,power=1.,rot=None,shape=None):
    # 圓角石塊／肉塊：power<1 時往方塊靠
    g=bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1)
    M=rot or Matrix.Identity(3)
    for v in g['verts']:
        d=v.co.normalized()
        p=V([math.copysign(abs(d[i])**power,d[i])*r[i] for i in range(3)])
        p*=1+amp*rough(p+V(c),scale)
        if shape: p=shape(p)
        v.co=M@p+V(c)
    return g['verts']

def tint(o,fn):
    # fn 傳回亮度倍數，或一個顏色
    base=COLORS[o.data.materials[0].name]
    color=o.data.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
    for v,c in zip(o.data.vertices,color.data):
        f=fn(v.co)
        c.color=(*(f if isinstance(f,tuple) else tuple(clamp(f*x) for x in base)),1)
    m=o.data.materials[0]; nodes=m.node_tree.nodes
    if not nodes.get('Peace color'):
        a=nodes.new('ShaderNodeVertexColor'); a.name='Peace color'; a.layer_name='Color'
        m.node_tree.links.new(a.outputs['Color'],nodes.get('Principled BSDF').inputs['Base Color'])

def mix(a,b,t):
    return tuple(x+(y-x)*clamp(t) for x,y in zip(a,b))

def seg_dist(x,y,a,b):
    ax,ay=a; bx,by=b; dx,dy=bx-ax,by-ay
    t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy))
    return hypot(x-ax-t*dx,y-ay-t*dy),t

def coords(half,step,edge):
    # 邊緣密、中間疏的格線
    near=[0,.12,.3,.55,.8,1.]
    inner=half-edge; n=max(2,round(2*inner/step))
    left=[-half+edge*t for t in near[:-1]]
    mid=[-inner+2*inner*i/n for i in range(n+1)]
    return left+mid+[-x for x in reversed(left)]

def slab(bm,xs,ys,corner,edge,topz,botz):
    # 圓角厚板：上面是格子，下面只留一圈倒角加一個平面
    hx,hy=xs[-1],ys[-1]; nx,ny=len(xs),len(ys)
    def place(x,y):
        cx,cy=hx-corner,hy-corner; dx,dy=abs(x)-cx,abs(y)-cy
        if dx>0 and dy>0:
            f=max(dx,dy)/hypot(dx,dy)
            x=math.copysign(cx+dx*f,x); y=math.copysign(cy+dy*f,y)
            d=corner-max(dx,dy)
        else: d=min(hx-abs(x),hy-abs(y))
        return x,y,d
    grid=[]
    for j,y0 in enumerate(ys):
        row=[]
        for i,x0 in enumerate(xs):
            x,y,d=place(x0,y0)
            e=sqrt(max(0,1-(1-clamp(d/edge))**2))
            mid=(topz(x,y)+botz(x,y))/2
            w=.002*rough((x,y,1),14) if d<edge else 0
            row.append(bm.verts.new((x+w,y+w,mid+(topz(x,y)-mid)*e)))
        grid.append(row)
    for j in range(ny-1):
        for i in range(nx-1):
            bm.faces.new((grid[j][i],grid[j][i+1],grid[j+1][i+1],grid[j+1][i]))
    loop=[grid[0][i] for i in range(nx)]+[grid[j][-1] for j in range(1,ny)]+\
         [grid[-1][i] for i in range(nx-2,-1,-1)]+[grid[j][0] for j in range(ny-2,0,-1)]
    low=[]
    for v in loop:
        x,y=v.co.x,v.co.y
        x*=1-edge*.8/hx; y*=1-edge*.8/hy
        low.append(bm.verts.new((x,y,botz(x,y))))
    n=len(loop)
    for i in range(n): bm.faces.new((loop[i],low[i],low[(i+1)%n],loop[(i+1)%n]))
    bm.faces.new(low)

def loft(bm,ts,section,seg,angle=None):
    # section(t,a) 傳回一圈上的點；t=0 與 t=1 收成一點
    rings=[]
    for t in ts:
        if t<=0 or t>=1: rings.append([section(t,-pi/2)]); continue
        rings.append([section(t,angle(i,seg) if angle else i*2*pi/seg) for i in range(seg)])
    ringmesh(bm,rings)

def ends(n):
    # 兩頭密一點
    return [(1-cos(pi*i/n))/2*.6+i/n*.4 for i in range(n+1)]

def interp(table,t):
    for (a,va),(b,vb) in zip(table,table[1:]):
        if t<=b:
            u=clamp((t-a)/(b-a)); u=u*u*(3-2*u)*.5+u*.5
            return va+(vb-va)*u
    return table[-1][1]

def spow(x,p):
    return math.copysign(abs(x)**p,x)

# ---- 木板 ----
k=root('board'); bm=bmesh.new()
marks=[]
for i in range(19):
    cx=random.uniform(-.25,.25); cy=random.uniform(-.15,.15)
    a=random.uniform(-.16,.16)+(.18 if i%3==0 else 0); L=random.uniform(.045,.13)
    marks.append(((cx-L*cos(a)/2,cy-L*sin(a)/2),(cx+L*cos(a)/2,cy+L*sin(a)/2),random.uniform(.0028,.0042)))
def board_cut(x,y):
    c=0
    for a,b,depth in marks:
        d,t=seg_dist(x,y,a,b)
        if d<.0075: c=max(c,depth*(1-d/.0075)*min(1,4*t*(1-t)+.15))
    return c
def board_top(x,y):
    return .0342+.0008*rough((x*.4,y*2,0),18)-board_cut(x,y)
slab(bm,coords(.36,.019,.014),coords(.22,.0088,.014),.045,.014,board_top,lambda x,y:0)
o=new('board_m',k,bm,'p_wood',planar=True,sharp=50)
def wood(p):
    g=sin(p.y*210+3.5*rough((p.x*.8,p.y*3,0),7)+1.3*sin(p.x*9))
    f=1+.11*g+.09*rough((p.x,p.y*5,p.z),9)
    f*=1+.55*clamp(board_cut(p.x,p.y)/.002)
    return f
tint(o,wood)

# ---- 肥尾巴 ----
k=root('fattail'); bm=bmesh.new()
# t=0 是下面的小尖（-y），t=1 是上緣
tailw=[(0,0),(.035,.012),(.09,.021),(.13,.026),(.20,.058),(.34,.087),(.55,.106),(.74,.120),(.87,.115),(.95,.085),(1,0)]
tailh=[(0,0),(.035,.012),(.12,.022),(.22,.044),(.45,.070),(.70,.086),(.87,.082),(.95,.062),(1,0)]
locks=[]
for r in range(10):
    for c in range(-4,4):
        locks.append(((c+.5*(r%2)+.25)*.038+.005*rough((c,r,0),3.7), -.128+r*.031+.005*rough((c,r,5),3.1), 1 if (c+r//2)%2 else -1))
def tuft(x,y):
    # 一撮一撮往下垂的捲毛：上圓下尖，撮和撮之間刻深
    best=0
    for cx,cy,side in locks:
        t=(cy+.022-y)/.044          # 0 撮根，1 撮尖
        if not 0<t<1: continue
        half=.0185*sin(pi*t**.62)**.6*(1-.35*t)
        u=(x-cx-side*.009*t*t)/max(half,.0008)
        if abs(u)<1:
            strand=exp(-((u+side*.1)/.17)**2)*clamp(t*2.4-.5)
            best=max(best,(1-u*u)**.45*(.55+.45*t)*(1-.45*strand))
    return best
def tail_section(t,a):
    y=-.15+.30*t
    w=interp(tailw,t); h=interp(tailh,t)
    x=w*spow(cos(a),.75)
    s=sin(a)
    groove=1-.50*exp(-(x/.012)**2)*clamp((t-.14)/.2)
    zc=.016 if t>.12 else .016*t/.12+.006*(1-t/.12)
    if s>=0: z=zc+(h-zc)*s**.62*groove
    else: z=zc*(1-abs(s)**.35)
    if s>.05 and 0<t<1:
        amp=.0095*clamp(s*3)*clamp((1-t)*9)*clamp((t-.1)*8)
        d=tuft(x,y)*amp
        z+=d*(.6+.4*s); x+=d*.55*cos(a)
    y-=.024*exp(-(x/.020)**2)*clamp((t-.82)/.14)
    return (x,y,z)
def tail_angle(i,n):
    top=n*7//10           # 上面分得細，底面不用
    return pi*i/top if i<=top else pi+pi*(i-top)/(n-top)
loft(bm,ends(62),tail_section,72,tail_angle)
o=new('fattail_m',k,bm,'p_fat',planar=True)
tint(o,lambda p:mix((.66,.47,.24),(.94,.85,.63),tuft(p.x,p.y)*1.5) if p.z>.012 else COLORS['p_fat'])

# ---- 兩個腰子 ----
k=root('kidneys'); bm=bmesh.new()
for side in (-1,1):
    g=bmesh.ops.create_uvsphere(bm,u_segments=22,v_segments=14,radius=1)
    for v in g['verts']:
        x,y,z=v.co
        px=x*.0245; py=y*.0375; pz=z*.0170
        inner=-side*x          # 朝向另一顆的那一面
        px+=side*.0075*(y*y-.35)
        if inner>0: px+=side*.012*inner*exp(-(y/.30)**2)
        v.co=V((side*.029+px,py+side*.002,.0245+pz))
new('kidneys_m',k,bm,'p_meat')
bm=bmesh.new()
def pad(a,rr):
    w=1+.08*sin(5*a+.7)+.04*sin(9*a+2)
    return (rr*.070*w*cos(a),rr*.055*w*sin(a))
rings=[[(0,0,0)]]
for rr,z in [(.45,0),(.82,0),(.97,.002),(1.0,.0055),(.94,.0095),(.78,.012),(.60,.0125),(.42,.0130),(.22,.0130)]:
    rings.append([(*pad(i*2*pi/36,rr),z+(.0022*rough((*pad(i*2*pi/36,rr),2),75) if z>.004 else 0)) for i in range(36)])
rings.append([(0,0,.013)])
ringmesh(bm,rings)
new('kidneys_f',k,bm,'p_fat')

# ---- 脂油 ----
# 一整片厚脂油，隨手對折一次；像融過又凝固的蠟
for _ in range(112): random.random()     # 讓後面各物件的亂數和先前一樣
k=root('suet'); bm=bmesh.new()
NX,NS=40,33
def suet_path(q,x):
    # q 由 0 到 1：下層由後往前、折回、蓋到一半多；折線是斜的
    y1,y0,R=.082,-.062+.13*x+.006*sin(x*31),.0150
    A=y1-y0; B=pi*R; C=.100+.022*sin(x*24+1)-.10*x; L=q*(A+B+C)
    if L<A: return V((0,y1-L,.0090)),V((0,0,-1))
    if L<A+B:
        th=(L-A)/R
        return V((0,y0-R*sin(th),.0090+R-R*cos(th))),V((0,-sin(th),-cos(th)))
    d=L-A-B
    return V((0,y0+d,.0090+2*R-.006*clamp(d/C)**2)),V((0,0,1))
# 三條細而淺的分枝紋路：貼著表面、只浮出一點點（主脈、岔出去的小脈）
VEINS=[([(-.098,.024),(-.074,.010),(-.050,.012),(-.024,-.002),(.004,.000)],.0021),
       ([(-.050,.012),(-.040,-.012),(-.046,-.034)],.0015),
       ([(.098,.022),(.072,.006),(.048,.012),(.030,.002),(.012,.014)],.0019),
       ([(.072,.006),(.060,-.016),(.066,-.034)],.0014),
       ([(-.016,-.048),(.002,-.032),(.022,-.036),(.040,-.024)],.0017)]
suet_veins=[]
def suet_point(i,j,side):
    u=-sin(pi/2*(1-2*i/NX))*.55-(1-2*i/NX)*.45     # 邊緣的格子密一點
    v=j/NS; q=v-.035*sin(2*pi*v)*.6
    q=clamp(q)
    # 大波浪的邊
    wave=.085*sin(q*15+(2.1 if u>0 else .4))+.030*sin(q*29+u)
    corner=clamp(1-min(v,1-v)/.24)
    x=u*.126*(1+wave*abs(u)**4)*(1-.20*corner**2*abs(u)**3)
    lo=.040*(1+sin(u*5.2+.6))+.075*u**6
    hi=1-.055*(1+sin(u*6.4+2.4))-.05*u*u-.08*u**6
    q2=q+lo*(1-q)**6+(hi-1)*q**6
    p,n=suet_path(q2,x)
    ex=clamp((1-abs(u))/.20); eq=clamp(min(v,1-v)/.11)
    edge=sqrt(max(0,1-(1-ex)**2))*sqrt(max(0,1-(1-eq)**2))
    # 厚薄不一
    thick=1+.42*rough((x*.9,q2*.22,3),22)+.16*sin(x*47+q2*11)
    th=.0014+.0078*edge*thick
    base=p+n*(side*th)
    base.x=x
    swell=.0072*sin(x*36+base.y*27+1.1)*sin(base.y*41-x*13)+.0030*rough((x,base.y,8),17)
    base.z+=swell*clamp(q2*3)*(.4+.6*edge)
    vw=0
    base.z=max(0,base.z)
    return base,vw
def suet_vert(i,j,side):
    p,vw=suet_point(i,j,side)
    suet_veins.append(vw)
    return bm.verts.new(p)
outer=[[suet_vert(i,j,1) for j in range(NS+1)] for i in range(NX+1)]
inner=[[suet_vert(i,j,-1) for j in range(NS+1)] for i in range(NX+1)]
for i in range(NX):
    for j in range(NS):
        bm.faces.new((outer[i][j],outer[i+1][j],outer[i+1][j+1],outer[i][j+1]))
        bm.faces.new((inner[i][j],inner[i][j+1],inner[i+1][j+1],inner[i+1][j]))
    for j in (0,NS):
        bm.faces.new((outer[i][j],inner[i][j],inner[i+1][j],outer[i+1][j]))
for j in range(NS):
    for i in (0,NX):
        bm.faces.new((outer[i][j],outer[i][j+1],inner[i][j+1],inner[i][j]))
from mathutils.bvhtree import BVHTree
skin=BVHTree.FromBMesh(bm)
for points,r0 in VEINS:
    N=12; path=[]
    for i in range(N):
        f=i/(N-1)*(len(points)-1); a=min(int(f),len(points)-2); u=f-a
        def cr(k):
            p0,p1,p2,p3=(points[max(0,min(len(points)-1,a+d))][k] for d in (-1,0,1,2))
            return .5*(2*p1+(p2-p0)*u+(2*p0-5*p1+4*p2-p3)*u*u+(3*p1-p0-3*p2+p3)*u**3)
        x,y=cr(0),cr(1)
        hit=skin.ray_cast(V((x,y,1)),V((0,0,-1)))[0]
        path.append(hit-V((0,0,r0*.20*i/(N-1))))
    before=len(bm.verts)
    tube(bm,path,lambda t:1.3*r0*(1-.6*t),4)
    suet_veins.extend([1]*(len(bm.verts)-before))
o=new('suet_m',k,bm,'p_fat')
vein_of=iter(suet_veins)
tint(o,lambda p:mix(tuple(clamp(c*(1+.05*rough(p,26))) for c in COLORS['p_fat']),(.72,.52,.30),next(vein_of)*.8))

# ---- 羊胸 ----
k=root('breast'); bm=bmesh.new()
# t=0 下尖（-y），t=1 上緣
bw=[(0,0),(.04,.034),(.14,.064),(.32,.083),(.52,.106),(.74,.118),(.88,.116),(.95,.095),(1,0)]
bh=[(0,0),(.04,.020),(.15,.040),(.40,.062),(.68,.072),(.88,.064),(.95,.048),(1,0)]
RIBS=(-.075,-.030,.015,.060)
rib_weight=[]
def breast_section(t,a):
    # 一圈一圈的格線順著肋骨的弧線彎，弧線才會平滑
    yr=-.15+.30*t; s=sin(a)
    u=abs(cos(a))**.8
    y=yr+.044*u*u*clamp(t/.2)*clamp((1-t)/.2)
    te=clamp((y+.15)/.30)
    w=interp(bw,te); h=interp(bh,te)
    if t<=0 or t>=1: w=0
    x=w*spow(cos(a),.8)
    zc=.012+.008*clamp(min(te/.10,(1-te)/.08))
    rib=max(exp(-((yr-c)/.0095)**2) for c in RIBS)
    rib*=clamp((abs(x)-.010)/.020)*clamp((.99-u)/.14)*clamp(s*3)
    keel=exp(-(x/.017)**2)*clamp((1-te)*6)*clamp(te*5)*clamp(s*2.2)
    if s>=0:
        z=zc+(h-zc)*s**.55
        if 0<t<1: z+=.012*keel+.0085*rib-.0022*clamp(s*2.2)
    else: z=zc*(1-abs(s)**.35)
    rib_weight.append(max(.8*rib,keel*clamp((z-.05)/.02)))
    y+=-.014*exp(-(x/.035)**2)*clamp((t-.86)/.12)
    # 肉比油邊內縮一點，下半和下尖收得更多，油邊才包得住
    shrink=1-.045-.13*clamp((.022-z)/.014)
    x*=shrink
    y=y*(1-(1-shrink)*.7)+.010*clamp((.16-te)/.16)
    return (x,y,max(0,z))
loft(bm,[0,.008]+[i/40 for i in range(1,40)]+[.992,1],breast_section,56)
o=new('breast_m',k,bm,'p_meat',planar=True)
rib_of=iter(rib_weight)
tint(o,lambda p:mix(tuple(clamp(c*(1+.10*rough(p,30))) for c in COLORS['p_meat']),(.68,.40,.25),next(rib_of)))
bm=bmesh.new()
def rim_point(i,n=80):
    if i<=n//2: t,s=.985*(i/(n//2)),1
    else: t,s=.985*(1-(i-n//2)/(n//2)),-1
    w=interp(bw,t)
    y=-.15+.30*t-.014*exp(-(w*s/.035)**2)*clamp((t-.86)/.12)
    return V((s*w*.972,y,.019))
pts=[rim_point(i) for i in range(80)]
pts=[p for i,p in enumerate(pts) if (p-pts[i-1]).length>.0015]
for _ in range(2):
    pts=[(pts[i-1]+pts[i]*2+pts[(i+1)%len(pts)])/4 for i in range(len(pts))]
def tipness(p): return clamp((-.105-p.y)/.035)
loop_tube(bm,pts,lambda t:(.0086+.0010*sin(t*2*pi*7))*(1+.45*tipness(pts[int(round(t*len(pts)))%len(pts)])),8)
for v in bm.verts: v.co.z=max(0,.019+(v.co.z-.019)*(.85+.45*tipness(v.co)))
new('breast_f',k,bm,'p_fat')

# ---- 右後腿 ----
k=root('thigh'); bm=bmesh.new()
# 粗的一頭在 -x，骨頭在 +x
ty=[(0,0),(.05,.052),(.16,.082),(.32,.088),(.50,.072),(.66,.047),(.80,.033),(.92,.031),(.97,.027),(1,0)]
tz=[(0,0),(.05,.047),(.16,.070),(.32,.075),(.50,.063),(.66,.042),(.80,.030),(.92,.029),(.97,.026),(1,0)]
def thigh_cy(x): return .016*sin((x+.23)*7.0)-.008
def carve(x,y,z):
    d1=abs(y-(-.030+.11*(x+.12)+.030*sin((x+.2)*11)))
    d2=abs(y-(.052-.30*(x+.14)))
    return .0055*exp(-(d1/.0065)**2)*clamp((x+.20)*14)*clamp((.10-x)*14) + .004*exp(-(d2/.006)**2)*clamp((x+.19)*14)*clamp((-.02-x)*14)
def thigh_section(t,a):
    x=-.23+.405*t
    ry=interp(ty,t); rz=interp(tz,t); s=sin(a); c=cos(a)
    zc=rz*.82 if x<0 else rz*.82+0
    y=thigh_cy(x)+ry*spow(c,.9)
    z=zc+(rz if s>=0 else zc)*spow(s,.9 if s>=0 else .6)
    if s>.2 and 0<t<1:
        z-=carve(x,y-thigh_cy(x),z)
    return (x,y,max(0,z))
loft(bm,ends(44),thigh_section,37)
# 抬高細的一頭不必要：整條平放
o=new('thigh_m',k,bm,'p_meat',planar=True)
tint(o,lambda p:1.0+.22*clamp((p.z-.07)/.06)+.11*rough(p,30)-30*carve(p.x,p.y-thigh_cy(p.x),p.z)*(p.z>.05))
bm=bmesh.new()
by=thigh_cy(.19)
path=[(.130+.085*i/10,by-.002*i/10,.026) for i in range(11)]
tube(bm,path,lambda t:.0135+.003*t*t,14)
for dy in (-.0115,.0115):
    lump(bm,(.214,by-.002+dy,.026),(.016,.0155,.018),2 if False else 3,.04,60)
new('thigh_b',k,bm,'p_bone')

# ---- 有酵的餅 ----
def loaf_point(a,t):
    # t：0 底面中心 → 1 頂端
    prof=[(0,0,0),(.12,.048,0),(.22,.066,.003),(.30,.077,.012),(.38,.080,.026),(.48,.076,.044),(.60,.066,.062),(.74,.049,.075),(.87,.027,.0825),(1,0,.085)]
    for i,((ta,ra,za),(tb,rb,zb)) in enumerate(zip(prof,prof[1:])):
        if t<=tb:
            p0=prof[max(0,i-1)]; p3=prof[min(len(prof)-1,i+2)]
            u=(t-ta)/(tb-ta)
            def cr(j):
                m1=(prof[i+1][j]-p0[j])*.5; m2=(p3[j]-prof[i][j])*.5
                u2,u3=u*u,u*u*u
                return (2*u3-3*u2+1)*prof[i][j]+(u3-2*u2+u)*m1+(-2*u3+3*u2)*prof[i+1][j]+(u3-u2)*m2
            r=max(0,cr(1)); z=clamp(cr(2),0,.085)
            break
    wob=1+.028*sin(3*a+1)+.016*sin(5*a)
    return r*wob*cos(a), r*wob*sin(a), z
def crack_dist(x,y):
    line=.009*sin(y*75)+.0035*sin(y*190+1)+.008
    end=clamp((.052-abs(y))/.030)
    return abs(x-line),end
def loaf_surface(a,t):
    x,y,z=loaf_point(a,t)
    if t>.5:
        d,end=crack_dist(x,y)
        z+=end*clamp((t-.5)*5)*(-.0095*exp(-(d/.0048)**2)+.0042*exp(-((d-.011)/.006)**2))
    if .25<t<1: z+=.0016*rough((x,y,z),45)*clamp((1-t)*5)
    return (x,y,z)
def crust(p):
    base=COLORS['g_bread']
    d,end=crack_dist(p.x,p.y)
    c=mix((.86,.60,.28),base,(p.z-.012)/.045)
    c=mix(c,(.46,.20,.055),(p.z-.062)/.022+rough(p,30)*.8)
    if p.z>.05 and end>0: c=mix(c,(.93,.72,.40),exp(-(d/.0065)**2)*end*1.3)
    return tuple(clamp(x*(1+.10*rough(p,70))) for x in c)
def loaf_ts(n): return [i/n for i in range(n+1)]
k=root('loaf'); bm=bmesh.new()
rings=[]
for t in loaf_ts(32):
    if t<=0: rings.append([(0,0,0)])
    elif t>=1: rings.append([loaf_surface(0,1)])
    else: rings.append([loaf_surface(i*2*pi/56,t) for i in range(56)])
ringmesh(bm,rings)
o=new('loaf_m',k,bm,'g_bread',planar=True); tint(o,crust)

# ---- 掰開的半個：留 +y 那一半，斷面朝 -y ----
k=root('loafh'); bm=bmesh.new()
NA,NT=24,24
def jag(x,z): return .0045*rough((x,z,1),42)+.002*rough((x,z,7),120)
grid=[]
for j in range(1,NT):
    t=j/NT; row=[]
    for i in range(NA+1):
        a=pi*i/NA
        x,y,z=loaf_surface(a,t)
        if i in (0,NA): y=jag(x,z)
        else: y=max(y,jag(x,z)+.001) if y<.012 else y
        row.append(bm.verts.new((x,y,z)))
    grid.append(row)
bottom=bm.verts.new((0,jag(0,0),0)); top=bm.verts.new((loaf_surface(0,1)[0],jag(0,.085),loaf_surface(0,1)[2]))
for j in range(len(grid)-1):
    for i in range(NA): bm.faces.new((grid[j][i],grid[j][i+1],grid[j+1][i+1],grid[j+1][i]))
for i in range(NA):
    bm.faces.new((bottom,grid[0][i+1],grid[0][i])); bm.faces.new((top,grid[-1][i],grid[-1][i+1]))
# 斷面外圈（右側由下往上，再左側由上往下）
loop=[bottom]+[r[0] for r in grid]+[top]+[r[NA] for r in reversed(grid)]
outline=[(v.co.x,v.co.z) for v in loop]
centre=(0,.038)
def scaled(s,i):
    x,z=outline[i]
    return (centre[0]+(x-centre[0])*s, centre[1]+(z-centre[1])*s)
prev=loop; n=len(loop)
for s,dy in [(.93,.006),(.82,.015),(.45,.017)]:
    row=[]
    for i in range(n):
        x,z=scaled(s,i); row.append(bm.verts.new((x,jag(x,z)*(s>.9)+dy,z)))
    for i in range(n): bm.faces.new((prev[i],prev[(i+1)%n],row[(i+1)%n],row[i]))
    prev=row
bm.faces.new(prev)
o=new('loafh_m',k,bm,'g_bread'); tint(o,crust)
holes=[]
tries=0
while len(holes)<30 and tries<4000:
    tries+=1
    x=random.uniform(-.066,.066); z=random.uniform(.012,.071)
    r=random.choice([.0028,.0032,.004,.0048,.0062,.0085])
    if (x/.068)**2+((z-.036)/.040)**2>.80: continue
    if any(hypot(x-a,z-b)<(r+c)*1.22 for a,b,c in holes): continue
    holes.append((x,z,r))
def pit(x,z):
    d=0
    for a,b,r in holes:
        q=hypot((x-a)/1.15,(z-b)/.9)/r
        if q<1.1: d=max(d,min(.0085,r*1.5)*clamp((1.1-q)/.32))
    return d
bm=bmesh.new()
M=72; R=19
rim=[]
for i in range(M):
    f=i/M*n; a=int(f); u=f-a
    p,q=outline[a%n],outline[(a+1)%n]
    rim.append((p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u))
def at(s,i): return (centre[0]+(rim[i][0]-centre[0])*s,centre[1]+(rim[i][1]-centre[1])*s)
front=[]
for j in range(R):
    s=.945*(1-j/R)
    row=[]
    for i in range(M):
        x,z=at(s,i)
        row.append((x,jag(x,z)+.0020+pit(x,z)*(j>1),z))
    front.append(row)
x,z=centre; front.append([(x,jag(x,z)+.0020+pit(x,z),z)])
def back(s,y): return [(at(s,i)[0],y,at(s,i)[1]) for i in range(M)]
ringmesh(bm,[[(centre[0],.019,centre[1])],back(.5,.019),back(.80,.0165),back(.925,.0085)]+front)
o=new('loafh_i',k,bm,'g_crumb',planar=False)
tint(o,lambda p:mix(tuple(clamp(x*(1+.07*rough(p,90))) for x in COLORS['g_crumb']),(.44,.24,.075),pit(p.x,p.z)/.0045))

# ---- 籃子 ----
k=root('basket'); bm=bmesh.new()
def brad(z): return .166+.031*clamp((z-.008)/.090)**.7
STAKES=32
lump_seg=76
for row in range(7):
    z=.0115+row*.0123
    pts=[]
    for i in range(lump_seg):
        a=i*2*pi/lump_seg
        rr=brad(z)+.0058*cos(a*STAKES/2+pi*row)
        pts.append((rr*cos(a),rr*sin(a),z+.0008*sin(a*5+row)))
    loop_tube(bm,pts,.0064,5)
for s in range(STAKES):
    a=s*2*pi/STAKES
    tube(bm,[(brad(z)*cos(a),brad(z)*sin(a),z) for z in (.006,.04,.07,.10)],.0048,5)
# 口緣：兩股扭在一起
for phase in (0,pi):
    pts=[]
    for i in range(96):
        a=i*2*pi/96; tw=a*16+phase
        rr=.1985+.0048*cos(tw)
        pts.append((rr*cos(a),rr*sin(a),  .0975+.0048*sin(tw)))
    loop_tube(bm,pts,.0068,5)
# 底：厚 .01，再盤幾圈
lathe(bm,[(0,0),(.150,0),(.168,.003),(.170,.007),(.160,.010),(0,.010)],36,.004)
for rr in (.035,.065,.095,.125,.153):
    loop_tube(bm,[(rr*cos(i*2*pi/48),rr*sin(i*2*pi/48),.0088) for i in range(36)],.0042,4)
for side in (-1,1):
    # 提把：從口緣拱起來的半圈，中間是空的
    for off,r in ((0,.0066),(.010,.0046)):
        pts=[]
        for i in range(15):
            t=i/14; a=(t-.5)*.62
            h=sin(pi*t)**.55
            rr=.197+.024*h-off*.9*h
            pts.append((side*rr*cos(a),rr*sin(a),.0975+(.043-off*1.1)*h))
        tube(bm,pts,r,7)
o=new('basket_m',k,bm,'p_basket')
tint(o,lambda p:1+.22*rough(p,55)+.10*sin(p.z*520))

# ---- 餐墊 ----
k=root('spread'); bm=bmesh.new()
STRIPES=[(.11,.25,(.34,.13,.075)),(.29,.33,(.34,.13,.075)),(.37,.41,(.12,.15,.22))]
def lines(half,step):
    n=round(2*half/step)
    xs=set(round(v,4) for v in [-half,-half+.004,half-.004,half]+[-half+.05+(2*half-.1)*i/n for i in range(n+1)])
    for a,b,_ in STRIPES:
        for d in (a,b):
            for s in (-1,1):
                for e in (-.003,.003): xs.add(round(s*(half-d+e),4))
    return sorted(xs)
def cloth(x,y): return .0042*sin(x*4.6+1.3*sin(y*2.1))*sin(y*5.3+.6)+.0025*rough((x,y,0),2.6)+.0068
def cloth_top(x,y): return cloth(x,y)+.0105
slab(bm,lines(1.6,.30),lines(1.2,.30),.028,.011,cloth_top,cloth)
def cloth_uv(x,y,z): return (x+1.6,y+1.2)
def tassel(x,y,dx,dy,phase):
    side=V((-dy,dx,0))
    d=V((dx,dy,0)); base=V((x,y,cloth(x,y)+.005))-d*.008
    sway=side*.010*sin(phase)
    tip=V((x,y,0))+d*.078+sway*1.6; tip.z=.0045
    a=base.lerp(tip,.2); b=base.lerp(tip,.34); c=base.lerp(tip,.7)+sway*.4
    a.z=base.z; b.z=base.z-.002; c.z=.006
    radii=[.0050,.0100,.0060,.0048]
    tube(bm,[base,a,b,tip],lambda t:radii[min(3,round(t*3))],4)
n=0
for i in range(44):
    x=-1.56+3.12*i/43
    for s in (-1,1): tassel(x,s*1.2,0,s,n*1.7); n+=1
for i in range(32):
    y=-1.16+2.32*i/31
    for s in (-1,1): tassel(s*1.6,y,s,0,n*2.3); n+=1
o=new('spread_m',k,bm,'p_cloth',uvfn=cloth_uv)
def stripes(p):
    d=min(1.6-abs(p.x),1.2-abs(p.y))
    c=COLORS['p_cloth']
    if d<0: c=(.70,.58,.40)
    for a,b,col in STRIPES:
        if a-.0005<=d<=b+.0005: c=col
    return tuple(clamp(x*(1+.06*rough(p,30))) for x in c)
tint(o,stripes)

# ---- 肉 ----
def roast(p):
    base=COLORS['p_meat']
    c=mix(base,(.66,.31,.13),rough(p,28)*1.3+.25)
    # 烤痕是深褐色的斜紋
    band=max(0,sin((p.x*.8+p.y*.6)*250+rough(p,14)*2))**6
    c=mix(c,(.13,.05,.025),band*.85*clamp(rough(p,11)*2+1))
    return c
def bone(bm,a,b,r=.0095):
    a,b=V(a),V(b); d=(b-a).normalized(); side=d.cross(V((0,0,1))).normalized()
    tube(bm,[a.lerp(b,i/6) for i in range(7)],lambda t:r*(1+.28*t**3),10)
    for s in (-1,1): lump(bm,b+side*(s*r*.72),(r*1.12,r*1.12,r*1.05),2,.03,60)

k=root('meatdish'); bm=bmesh.new()
lathe(bm,[(0,0),(.160,0),(.185,.005),(.218,.022),(.242,.043),(.250,.052),(.247,.059),(.238,.060),(.230,.054),(.218,.042),(.196,.028),(.165,.018),(0,.018)],44,.007)
new('meatdish_m',k,bm,'p_clay',planar=True)
bm=bmesh.new()
chunks=[(-.105,.055,.045,.066,.047,.032,.5),(.025,.108,.044,.062,.050,.031,-.2),(.115,.030,.046,.068,.046,.033,1.1),
        (.062,-.090,.043,.064,.048,.030,.35),(-.070,-.082,.045,.066,.045,.033,-.6),(-.008,.008,.050,.064,.052,.034,.15),
        (-.016,.012,.096,.060,.043,.030,-.45),(.063,.052,.078,.048,.038,.026,.8)]
for x,y,z,a,b,c,rz in chunks:
    lump(bm,(x,y,z),(a,b,c),4 if False else 3,.20,26,.68,Matrix.Rotation(rz,3,'Z'))
o=new('meatdish_f',k,bm,'p_meat'); tint(o,roast)
bm=bmesh.new()
bone(bm,(.095,.030,.058),(.180,.078,.100),.0125)
bone(bm,(-.072,-.078,.056),(-.146,-.130,.100),.0125)
new('meatdish_b',k,bm,'p_bone')

k=root('morsel'); bm=bmesh.new()
g=lump(bm,(0,0,.0175),(.0368,.0248,.0177),4,.19,55,.66)
low=min(v.co.z for v in g)
for v in g: v.co.z-=low
o=new('morsel_m',k,bm,'p_meat'); tint(o,roast)

# ---- 杯 ----
k=root('cup'); bm=bmesh.new()
lathe(bm,[(0,0),(.024,0),(.028,.004),(.0285,.012),(.033,.034),(.0362,.062),(.0375,.078),(.0372,.0835),(.0352,.085),(.0330,.0835),(.0322,.078),(.0312,.060),(.028,.034),(.023,.014),(0,.012)],48,.006)
new('cup_m',k,bm,'p_clay',planar=True)
bm=bmesh.new()
lathe(bm,[(0,.052),(.026,.052),(.0305,.066),(.0308,.069),(.029,.0695),(.015,.069),(0,.069)],40,0)
new('cup_w',k,bm,'p_water',planar=True)

# ---- 葡萄餅 ----
k=root('raisin'); bm=bmesh.new()
lathe(bm,[(0,0),(.030,0),(.043,.001),(.049,.006),(.0505,.013),(.048,.020),(.041,.0235),(.028,.0245),(.014,.025),(0,.025)],48,.022)
fruit=[]
cake_verts=len(bm.verts)
def raisin_at(x,y,z,a,tilt=None):
    fruit.append((x,y,z))
    s=random.uniform(.85,1.12)
    M=Matrix.Rotation(a,3,'Z')@(tilt or Matrix.Identity(3))
    g=bmesh.ops.create_icosphere(bm,subdivisions=2,radius=1)
    for v in g['verts']:
        d=v.co.copy()
        p=V((d.x*.0072*s,d.y*.0046*s,d.z*.0040*s))*(1+.38*rough(d+V((x*40,y*40,0)),2.6))
        v.co=M@p+V((x,y,z))
for i in range(17):
    r=.0395*sqrt((i+.5)/17); a=i*2.39996
    raisin_at(r*cos(a),r*sin(a),  .0245-.0025*(r/.04)**4,random.uniform(0,pi))
for i in range(10):
    a=i*2*pi/10+.2
    raisin_at(.0492*cos(a),.0492*sin(a),.0125+.0035*sin(i*2.3),a+pi/2,Matrix.Rotation(pi/2,3,'X'))
o=new('raisin_m',k,bm,'g_raisin',planar=True)
color=o.data.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
for i,(v,c) in enumerate(zip(o.data.vertices,color.data)):
    if i<cake_verts: base,f=COLORS['g_raisin'],1+.20*rough(v.co,120)
    else: base,f=(.105,.032,.030),1+.6*rough(v.co,300)
    c.color=(*(clamp(x*f) for x in base),1)
m=o.data.materials[0]; nodes=m.node_tree.nodes
a=nodes.new('ShaderNodeVertexColor'); a.name='Peace color'; a.layer_name='Color'
m.node_tree.links.new(a.outputs['Color'],nodes.get('Principled BSDF').inputs['Base Color'])

# ---- 油燈 ----
k=root('lamp'); bm=bmesh.new()
def spout(a,x,y,z):
    d=atan2(sin(a),cos(a))
    g=exp(-(d/.36)**2)
    pinch=exp(-((abs(d)-.62)/.24)**2)
    r=hypot(x,y); high=clamp(z/.020)
    r2=r*(1+(.42*g-.09*pinch)*high)
    return (r2*cos(a),r2*sin(a),z+(.0015*g if z>.025 else 0))
lathe(bm,[(0,0),(.034,0),(.046,.003),(.056,.012),(.0605,.022),(.060,.030),(.0565,.0335),(.0525,.032),(.050,.025),(.044,.015),(.030,.009),(0,.008)],64,.008,spout)
new('lamp_m',k,bm,'p_clay',planar=True)
bm=bmesh.new()
lathe(bm,[(0,.012),(.040,.012),(.0485,.022),(.0505,.0252),(.048,.0262),(.02,.026),(0,.026)],64,0,
      lambda a,x,y,z:spout(a,x,y,z))
new('lamp_o',k,bm,'g_oil',planar=True)
bm=bmesh.new()
wick=[(.040,0,.022),(.052,.001,.0262),(.063,0,.029),(.071,0,.033),(.0755,0,.0385),(.0770,0,.0455)]
tube(bm,wick,.0033,8)
new('lamp_w',k,bm,'p_wick')
e=bpy.data.objects.new('lamp_tip',None); sc.collection.objects.link(e)
e.parent=k; e.location=wick[-1]; e.empty_display_size=.01

# ---- 火堆 ----
k=root('campfire'); bm=bmesh.new()
for i in range(13):
    a=i*2*pi/13+random.uniform(-.04,.04)
    rx=random.uniform(.052,.060); ry=random.uniform(.078,.090); rz=random.uniform(.045,.063)
    lump(bm,(.345*cos(a),.345*sin(a),rz*.86),(rx,ry,rz),3,.20,17,.82,Matrix.Rotation(a,3,'Z'))
for v in bm.verts: v.co.z=max(0,v.co.z)
o=new('campfire_s',k,bm,'p_stone',sharp=42)
tint(o,lambda p:1+.30*rough(p,23))
bm=bmesh.new()
ends_at=[]
for i in range(6):
    a=i*2*pi/6+.25
    start=V((.265*cos(a),.265*sin(a),.038))
    stop=V((-.075*cos(a+.42),-.075*sin(a+.42),.135+.016*(i%3)))
    d=(stop-start).normalized(); q=V((0,0,1)).rotation_difference(d)
    r0=.029+.003*(i%2)
    rings=[[start]]
    L=(stop-start).length
    for j,(t,s) in enumerate([(0,.55),(0,.90),(.012,1),(.2,1.03),(.4,.96),(.6,1),(.8,.93),(.985,.90),(1,.82),(1,.50)]):
        row=[]
        for n2 in range(14):
            b=n2*2*pi/14
            bend=V((0,0,.010*sin(pi*t)))+q@V((.009*rough((t*3,i,0),1.7),.009*rough((t*3,i,4),1.7),0))
            rr=r0*s*(1+(.12*(n2%2)+.30*rough((n2*.7,t*4,i),1.3) if 1<j<8 else 0))
            row.append(start+d*(L*t)+bend+q@V((rr*cos(b),rr*sin(b),0)))
        rings.append(row)
    rings.append([stop])
    ringmesh(bm,rings)
    ends_at.append((start,d,L))
o=new('campfire_l',k,bm,'p_log',sharp=38)
def logc(p):
    for start,d,L in ends_at:
        t=(p-start).dot(d); r=((p-start)-d*t).length
        if (t<.006 or t>L-.006) and r<.030:
            return mix((.66,.43,.20),(.40,.24,.10),max(0,sin(r*700))**3)
    return tuple(clamp(c*(1+.45*rough(p,40))) for c in COLORS['p_log'])
tint(o,logc)
bm=bmesh.new()
for i in range(28):
    a=random.uniform(0,2*pi); s=.245*sqrt(random.random()); size=random.uniform(.026,.042)
    lump(bm,(s*cos(a),s*sin(a),size*.50),(size,size*.75,size*.55),2,.34,45)
for v in bm.verts: v.co.z=max(0,v.co.z)
o=new('campfire_e',k,bm,'g_ember',False)
tint(o,lambda p:(.85,.20,.025) if rough(p,48)>.12 else (.075,.055,.048))

# ---- 收尾 ----
# 同一材質只要有一個用了頂點色，其他的也要有，不然匯出會變黑
for o in sc.objects:
    if o.type=='MESH' and o.data.materials[0].node_tree.nodes.get('Peace color') and not o.data.color_attributes:
        color=o.data.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
        for c in color.data: c.color=o.data.materials[0].diffuse_color

def meshes(k): return [o for o in k.children if o.type=='MESH']

# 原點放在底面中心
for k in [o for o in sc.objects if o.type=='EMPTY' and not o.parent]:
    pts=[v.co for o in meshes(k) for v in o.data.vertices]
    lo=[min(p[i] for p in pts) for i in range(3)]; hi=[max(p[i] for p in pts) for i in range(3)]
    shift=V((0,0,lo[2]))
    if k.name in ('fattail','breast','thigh','suet','kidneys','loafh'):
        shift=V(((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,lo[2]))
    for o in meshes(k): o.data.transform(Matrix.Translation(-shift))
    for o in k.children:
        if o.type=='EMPTY': o.location-=shift

# 規格尺寸
FIT={
    'board':(.72,.44,.035), 'fattail':(.24,.30,.09), 'suet':(.26,.18,.05),
    'breast':(.24,.30,.085), 'thigh':(.46,None,None), 'loaf':(.16,.16,.085),
    'loafh':(.16,None,.085), 'cup':(.075,.075,.085), 'morsel':(.075,.05,.035),
    'raisin':(.10,.10,.03), 'campfire':(.80,.80,None), 'meatdish':(.50,.50,None),
}
for name,target in FIT.items():
    k=bpy.data.objects[name]
    pts=[v.co for o in meshes(k) for v in o.data.vertices]
    size=[max(p[i] for p in pts)-min(p[i] for p in pts) for i in range(3)]
    f=[1 if target[i] is None else target[i]/size[i] for i in range(3)]
    for o in meshes(k): o.data.transform(Matrix.Diagonal((*f,1)))

total=0
for k in sorted((o for o in sc.objects if o.type=='EMPTY' and not o.parent),key=lambda o:o.name):
    pts=[v.co for o in meshes(k) for v in o.data.vertices]
    dims=[max(p[i] for p in pts)-min(p[i] for p in pts) for i in range(3)]
    tris=sum(len(p.vertices)-2 for o in meshes(k) for p in o.data.polygons)
    total+=tris
    print('MODEL',k.name,*(round(d,4) for d in dims),tris)
print('TOTAL',total)
bpy.ops.export_scene.gltf(filepath=OUT,export_format='GLB',export_yup=True,export_animations=False)
print('DONE',os.path.getsize(OUT)//1024,'KB')
