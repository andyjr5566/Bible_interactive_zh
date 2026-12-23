# 木偶：木雕的頭、手、腳和真布的衣服，同一組骨頭。blender -b --factory-startup -P puppet.py -- father|boy|priest|mother
# 座標（Blender）：人面向 -y、左手在 +x、z 朝上，公尺。匯出後面向 +z。
import bpy, bmesh, sys, math, os, random, time
import numpy as np
from mathutils import Vector, Matrix, Quaternion, noise
WHO = sys.argv[sys.argv.index('--') + 1]; FAST = 'fast' in sys.argv
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.normpath(os.path.join(HERE, '..', 'raw')); os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); random.seed(7)
sc = bpy.context.scene; T0 = time.time()
V = Vector
def ss(a, b, x): t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t)

# ---------------------------------------------------------------- 身材
S = {   # 高度都是公尺；hs 手的大小
 'father': dict(H=1.72, head=.132, hip=.92, waist=1.04, sh=1.39, shw=.185, neck=1.45, hc=1.585, ua=.275, fa=.25, hs=1.10, hem=.13, tunicR=.235, sleeve=.84, thick=1.0),
 'priest': dict(H=1.70, head=.128, hip=.92, waist=1.04, sh=1.38, shw=.178, neck=1.44, hc=1.572, ua=.275, fa=.25, hs=1.08, hem=.07, tunicR=.225, sleeve=.88, thick=.96),
 'mother': dict(H=1.62, head=.124, hip=.87, waist=.985, sh=1.31, shw=.150, neck=1.368, hc=1.494, ua=.258, fa=.235, hs=1.00, hem=.075, tunicR=.226, sleeve=.86, thick=.90),
 'boy':    dict(H=1.14, head=.124, hip=.56, waist=.645, sh=.865, shw=.122, neck=.91, hc=1.030, ua=.172, fa=.155, hs=.74, hem=.27, tunicR=.170, sleeve=.82, thick=.72),
}[WHO]
A = math.radians(33)   # 手臂自然張開的角度
def armdir(s): return V((s * math.sin(A), 0, -math.cos(A)))
J = {'root': V((0, 0, 0)), 'hips': V((0, 0, S['hip'])), 'chest': V((0, 0, S['waist'])), 'head': V((0, .005, S['neck']))}
for s, n in ((1, 'L'), (-1, 'R')):
    J['up' + n] = V((s * S['shw'], 0, S['sh'])); J['fore' + n] = J['up' + n] + armdir(s) * S['ua']; J['hand' + n] = J['fore' + n] + armdir(s) * S['fa']
    J['leg' + n] = V((s * .085 * S['thick'], 0, S['hip'] - .03)); J['shin' + n] = V((s * .085 * S['thick'], -.01, S['hip'] * .52)); J['foot' + n] = V((s * .085 * S['thick'], .01, .075 * S['H'] / 1.7))

# ---------------------------------------------------------------- 小工具
def obj(name, bm):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o
def apply(o):
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); o.modifiers.clear(); o.data = me; return o
def ell(bm, c, r, rot=None, seg=24):
    m = Matrix.Translation(c) @ (rot.to_matrix().to_4x4() if rot else Matrix()) @ Matrix.Diagonal((*r, 1))
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=1, matrix=m)
def cap(bm, a, b, ra, rb, seg=20):   # 兩端圓的一段
    d = b - a; q = V((0, 0, 1)).rotation_difference(d.normalized()); ell(bm, a, (ra,) * 3, q, seg); ell(bm, b, (rb,) * 3, q, seg)
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=ra, radius2=rb, depth=d.length, matrix=Matrix.Translation((a + b) / 2) @ q.to_matrix().to_4x4())
def carve(o, voxel, faces, soften=2, cut=.0, lv=1):
    """合成一塊，再像用刀削過：先變成少少的平面，再把稜線磨圓一點。"""
    m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voxel
    m = o.modifiers.new('s', 'SMOOTH'); m.iterations = 3; m.factor = .5
    apply(o); n = len(o.data.polygons) * 2
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, faces / n); apply(o)
    if cut:
        for v in o.data.vertices: v.co += v.normal * (noise.noise(v.co * 23) * cut)
    m = o.modifiers.new('u', 'SUBSURF'); m.subdivision_type = 'SIMPLE'; m.levels = lv
    m = o.modifiers.new('s', 'SMOOTH'); m.iterations = soften; m.factor = .5
    apply(o); return o
def mat(name, rgb):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (*rgb, 1); b.inputs['Roughness'].default_value = .7; m.diffuse_color = (*rgb, 1); return m
def finish(o, bone, m):   # bone：名字，或 函數(座標) → [(骨頭, 權重)]
    o.data.materials.clear(); o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = True; p.material_index = 0
    sl = o.data.attributes.get('slv')
    for v in o.data.vertices:
        if sl: SLV[0] = sl.data[v.index].value
        for b, w in ([(bone, 1)] if isinstance(bone, str) else bone(v.co)):
            if w > .003: (o.vertex_groups.get(b) or o.vertex_groups.new(name=b)).add([v.index], w, 'REPLACE')
    return o
WOOD, DARK = mat('wood', (.62, .42, .25)), mat('wood_dark', (.20, .11, .06))
parts, cloths = [], []

# ---------------------------------------------------------------- 頭：沒有五官，只有削出來的臉面、鬍子、頭髮
h, hc = S['head'], V((0, 0, S['hc']))
bm = bmesh.new()
ell(bm, hc + V((0, 0, .10 * h)), (.86 * h, .95 * h, 1.02 * h)); ell(bm, hc + V((0, -.09 * h, -.30 * h)), (.70 * h, .80 * h, .82 * h)); ell(bm, hc + V((0, -.16 * h, -.62 * h)), (.48 * h, .62 * h, .52 * h))   # 腦殼、下巴
for s in (1, -1): ell(bm, hc + V((s * .86 * h, .05 * h, -.10 * h)), (.10 * h, .20 * h, .28 * h))   # 耳朵
cap(bm, V((0, .012, S['neck'] - .05)), hc + V((0, .02, -.5 * h)), .055 * S['thick'] + .006, .052 * S['thick'] + .006)
parts.append(finish(carve(obj('head', bm), h / 15, 300, 2, lv=2), 'head', WOOD))
def grooves(o, f, amp):   # 一條一條的刀痕
    for v in o.data.vertices: v.co += v.normal * f(v.co - hc) * amp
if WHO in ('father', 'priest'):
    bm = bmesh.new(); old = WHO == 'father'
    ell(bm, hc + V((0, -.44 * h, -.82 * h)), (.60 * h, .46 * h, .47 * h)); ell(bm, hc + V((0, -.58 * h, -1.28 * h)), (.38 * h, .27 * h, .54 * h))
    for s in (1, -1): ell(bm, hc + V((s * .62 * h, -.18 * h, -.50 * h)), (.18 * h, .32 * h, .50 * h), Quaternion((0, 1, 0), s * .30))
    o = carve(obj('beard', bm), h / 16, 700, 1, lv=2)
    grooves(o, lambda p: math.sin(math.atan2(p.x, -p.y - .1 * h) * 26 + 5 * p.z / h + 1.5 * noise.noise(p * 14)), .0030)
    parts.append(finish(o, 'head', DARK))
else:
    bm = bmesh.new(); ell(bm, hc + V((0, .05 * h, .22 * h)), (.98 * h, 1.04 * h, 1.00 * h), seg=32); ell(bm, hc + V((0, .42 * h, -.10 * h)), (.86 * h, .68 * h, .80 * h), seg=32)
    # 臉前面空出來：瀏海以下切掉
    o = obj('hair', bm); m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = h / 24; apply(o)
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Translation(hc + V((0, -.98 * h, -.62 * h))) @ Matrix.Rotation(-.18, 4, 'X') @ Matrix.Diagonal((1.62 * h, 1.7 * h, 2.0 * h, 1))); c = obj('cut', bm)
    m = o.modifiers.new('b', 'BOOLEAN'); m.object = c; m.operation = 'DIFFERENCE'; m.solver = 'EXACT'; apply(o); bpy.data.objects.remove(c)
    carve(o, h / 26, 760, 1, lv=2)
    grooves(o, lambda p: math.sin(math.atan2(p.x, p.y + .3 * h) * 19 + 3 * noise.noise(p * 11)), .0012 if WHO == 'mother' else .0030)
    if WHO == 'mother':   # 頭巾底下的頭髮壓平，才不會穿出來
        for v in o.data.vertices: q = v.co - hc; v.co = hc + V((q.x * .94, q.y * .93, q.z * (.88 if q.z > 0 else 1)))
    parts.append(finish(o, 'head', DARK))

# ---------------------------------------------------------------- 手：手掌一塊、手指每節一塊，關節看得見
hs = S['hs']; FB = {}
for s, n in ((1, 'L'), (-1, 'R')):
    d = armdir(s); side = V((0, -1, 0)); out = d.cross(side).normalized() * s   # d 指尖方向、side 往前（拇指側）、out 手背（向外）
    w0 = J['hand' + n]; P = lambda a, b, c: w0 + (d * a + side * b + out * c) * hs
    q = Matrix((side, out, d)).transposed().to_quaternion()
    bm = bmesh.new(); ell(bm, P(.052, .0, 0), (.043 * hs, .0165 * hs, .052 * hs), q); ell(bm, P(.075, .004, 0), (.045 * hs, .015 * hs, .030 * hs), q); ell(bm, P(.012, 0, 0), (.027 * hs, .021 * hs, .026 * hs), q); ell(bm, P(.040, .026, -.006), (.022 * hs, .017 * hs, .034 * hs), q)
    parts.append(finish(carve(obj('palm' + n, bm), .0042 * hs, 200, 1, lv=2), 'hand' + n, WOOD))
    for i, (y, L, r) in enumerate(((.031, .074, .0105), (.0105, .082, .0110), (-.0105, .077, .0106), (-.031, .061, .0095))):
        a = P(.094 - abs(y - .008) * .22, y, 0); m = a + (d * .52 * L + side * y * .10) * hs; e = a + (d * L + side * y * .16) * hs
        FB[f'f{i}a{n}'] = (a, m, 'hand' + n); FB[f'f{i}b{n}'] = (m, e, f'f{i}a{n}')
        for nm, p0, p1, r0, r1 in ((f'f{i}a{n}', a, m, r, r * .92), (f'f{i}b{n}', m, e, r * .93, r * .74)):
            bm = bmesh.new(); u = (p1 - p0).normalized(); cap(bm, p0 + u * .002, p1 - u * r1 * hs * .5, r0 * hs, r1 * hs, 14); parts.append(finish(carve(obj(nm, bm), .0032 * hs, 90, 1), nm, WOOD))
    a = P(.030, .036, -.008); m = P(.062, .062, -.018); e = P(.092, .074, -.024)
    FB['ta' + n] = (a, m, 'hand' + n); FB['tb' + n] = (m, e, 'ta' + n)
    for nm, p0, p1, r0, r1 in (('ta' + n, a, m, .0135, .0118), ('tb' + n, m, e, .0118, .0092)):
        bm = bmesh.new(); u = (p1 - p0).normalized(); cap(bm, p0, p1 - u * r1 * hs * .5, r0 * hs, r1 * hs, 14); parts.append(finish(carve(obj(nm, bm), .0034 * hs, 90, 1), nm, WOOD))
    # 手臂、關節球
    k = S['thick']
    for nm, a, b, r0, r1 in (('up' + n, J['up' + n], J['fore' + n], .046 * k, .040 * k), ('fore' + n, J['fore' + n], J['hand' + n], .040 * k, .026 * k)):
        bm = bmesh.new(); u = (b - a).normalized(); cap(bm, a + u * r0 * .5, b - u * r1 * 1.0, r0, r1); parts.append(finish(carve(obj(nm + '_w', bm), .008 * k, 110, 1), nm, WOOD))
    bm = bmesh.new(); ell(bm, J['fore' + n], (.041 * k,) * 3, seg=16); parts.append(finish(obj('elbow' + n, bm), 'fore' + n, WOOD))
    bm = bmesh.new(); ell(bm, J['hand' + n], (.0235 * k + .003,) * 3, seg=16); parts.append(finish(obj('wrist' + n, bm), 'hand' + n, WOOD))
    # 腿和腳（涼鞋）
    for nm, a, b, r0, r1 in (('leg' + n, J['leg' + n], J['shin' + n], .068 * k, .050 * k), ('shin' + n, J['shin' + n], J['foot' + n], .050 * k, .033 * k)):
        bm = bmesh.new(); cap(bm, a, b, r0, r1); parts.append(finish(carve(obj(nm + '_w', bm), .010 * k, 130, 1), nm, WOOD))
    f = J['foot' + n]; g = S['H'] / 1.72; bm = bmesh.new()
    ell(bm, V((f.x, -.055 * g, .040 * g)), (.043 * g, .105 * g, .034 * g)); ell(bm, V((f.x, .025 * g, .045 * g)), (.034 * g, .042 * g, .040 * g)); ell(bm, V((f.x, f.y, f.z)), (.036 * k,) * 3)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, .016), plane_no=(0, 0, 1), clear_inner=True); bmesh.ops.holes_fill(bm, edges=bm.edges[:])
    parts.append(finish(carve(obj('foot_w' + n, bm), .007 * g, 170, 1), 'foot' + n, WOOD))
    if WHO != 'priest':   # 祭司在會幕裡是赤腳；父子穿涼鞋
        bm = bmesh.new(); ell(bm, V((f.x, -.040 * g, .010 * g)), (.052 * g, .135 * g, .012 * g))
        for y, z in ((-.095, .052), (-.015, .078)): bmesh.ops.create_cone(bm, cap_ends=True, segments=20, radius1=.047 * g, radius2=.044 * g, depth=.018 * g, matrix=Matrix.Translation((f.x, y * g, .036 * g)) @ Matrix.Rotation(math.pi / 2, 4, 'X') @ Matrix.Diagonal((1, z / .085, 1, 1)))
        parts.append(finish(obj('sandal' + n, bm), 'foot' + n, mat('leather', (.16, .08, .04))))

# ---------------------------------------------------------------- 身體（布料靠著它垂下來，不匯出）
k = S['thick']; bm = bmesh.new()
cap(bm, V((0, 0, S['hip'] - .02)), V((0, 0, S['waist'] + .02)), .125 * k, .112 * k); ell(bm, V((0, 0, S['sh'] - .13 * k)), (.165 * k, .110 * k, .19 * k)); ell(bm, V((0, .005, S['sh'] - .015)), (S['shw'] + .012, .070 * k, .058 * k))
for n in 'LR': cap(bm, J['leg' + n], J['foot' + n], .075 * k, .045 * k)
cap(bm, V((0, .01, S['sh'])), V((0, .01, S['neck'] + .05)), .062 * k, .058 * k)
print('PARTS', round(time.time() - T0, 1), flush=True); body = obj('body', bm); m = body.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = .012 * k; m = body.modifiers.new('s', 'SMOOTH'); m.iterations = 4; apply(body)

# ---------------------------------------------------------------- 布
def collider(o, thick=.004):
    c = o.modifiers.new('c', 'COLLISION'); o.collision.thickness_outer = thick; o.collision.cloth_friction = 12; return o
def drape(o, frames, pin=None, move=None, mass=.35, bend=.6, shrink=0, selfc=False):
    """放手讓布自己垂。pin：頂點 → 0…1；move：被釘住的點最後要到的位置（腰帶收緊用）"""
    if pin:
        g = o.vertex_groups.new(name='pin')
        for v in o.data.vertices:
            w = pin(v.co)
            if w > 0: g.add([v.index], w, 'REPLACE')
    if move:
        o.shape_key_add(name='a'); kb = o.shape_key_add(name='b')
        for i, v in enumerate(o.data.vertices): kb.data[i].co = move(v.co)
        kb.value = 0; kb.keyframe_insert('value', frame=2); kb.value = 1; kb.keyframe_insert('value', frame=int(frames * .45))
    m = o.modifiers.new('cloth', 'CLOTH'); c = m.settings; c.quality = 6; c.mass = mass; c.tension_stiffness = c.compression_stiffness = 22; c.shear_stiffness = 8; c.bending_stiffness = bend; c.air_damping = 2.5; c.shrink_min = shrink
    if pin: c.vertex_group_mass = 'pin'; c.pin_stiffness = 1
    q = m.collision_settings; q.distance_min = .005; q.collision_quality = 3; q.use_self_collision = selfc; q.self_distance_min = .004
    m.point_cache.frame_start = 1; m.point_cache.frame_end = frames; sc.frame_end = frames
    print('SIM', o.name, len(o.data.vertices), round(time.time() - T0, 1), flush=True)
    for f in range(1, frames + 1):
        sc.frame_set(f)
        if f % 10 == 0: print('  f', f, round(time.time() - T0, 1), flush=True)
    if move: pass
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    o.modifiers.clear(); o.shape_key_clear(); o.data = me; o.vertex_groups.clear(); sc.frame_set(1); return o
def relax(o, it=2, sub=0):
    m = o.modifiers.new('s', 'SMOOTH'); m.iterations = it; m.factor = .45
    if sub: m = o.modifiers.new('u', 'SUBSURF'); m.levels = sub
    return apply(o)
def grid(bm, rows, closed, uvs):
    """rows：每一圈的座標；接成布面，UV 用公尺"""
    uv = bm.loops.layers.uv.verify(); R = [[bm.verts.new(p) for p in r] for r in rows]
    for j in range(len(R) - 1):
        n = len(R[j])
        for i in range(n if closed else n - 1):
            q = (i + 1) % n; f = bm.faces.new((R[j][i], R[j][q], R[j + 1][q], R[j + 1][i])); U = uvs
            for l, (a, b) in zip(f.loops, ((j, i), (j, i + 1), (j + 1, i + 1), (j + 1, i))): l[uv].uv = U(a, b)
    return R
RES = .017 if FAST else .0115
def tunic(name, R, hem, zt, sleeve, open_front=False, grow=0, wide=1.0, armhole=False):
    """一件式：身體一圈、兩隻袖子，連成一塊布。整件先做寬，靠腰帶收出皺褶。"""
    bm = bmesh.new(); seg = 64; n = 40; rows = []; H1 = S['H'] / 1.72
    for j in range(n + 1):
        t = j / n; z = zt - (zt - hem) * t; top = 1 - ss(0, .11 * H1, zt - z); rx = R * (1 + .24 * t) * wide; ry = rx * (.66 + .16 * t)
        rows.append((z, rx * (1 - top) + (S['shw'] * 1.0 + grow) * top, ry * (1 - top) + (.074 * k + grow) * top))
    z, rx, ry = rows[0]; rows = [(z + .030 * k, rx * .30, ry * .55), (z + .024 * k, rx * .62, ry * .75), (z + .012 * k, rx * .88, ry * .90)] + rows
    P = [[bm.verts.new((rx * math.cos(a), ry * math.sin(a), z)) for a in [i / seg * 2 * math.pi for i in range(seg)]] for z, rx, ry in rows]
    for j in range(len(P) - 1):
        for i in range(seg): bm.faces.new((P[j][i], P[j + 1][i], P[j + 1][(i + 1) % seg], P[j][(i + 1) % seg]))
    bm.faces.new(P[0]); bm.faces.new(P[-1][::-1]); L = (S['ua'] + S['fa']) * sleeve
    r1 = (.112 if WHO != 'priest' else .125) * k
    if sleeve:
        for s in (1, -1):
            o0 = J['up' + ('L' if s > 0 else 'R')]; d = armdir(s); a = o0 - d * .03 + V((0, 0, -.012 * k)); b = o0 + d * (L + .03) + V((0, 0, -.012 * k)); q = V((0, 0, 1)).rotation_difference(d)
            bmesh.ops.create_cone(bm, cap_ends=True, segments=40, radius1=.088 * k, radius2=r1, depth=(b - a).length, matrix=Matrix.Translation((a + b) / 2) @ q.to_matrix().to_4x4())
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); o = obj(name, bm); m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = RES; m = o.modifiers.new('s', 'SMOOTH'); m.iterations = 4; m.factor = .5; apply(o)
    bm = bmesh.new(); bm.from_mesh(o.data); neck = .070 * k + .010 + grow * .5; kill = []
    def outside(c):   # 袖口才剪開，身體那一圈不要剪到（孩子的腰上破過洞）
        t = max(0, min(1, (zt - c.z) / (zt - hem))); rx = R * (1 + .24 * t) * wide; return (c.x / rx) ** 2 + (c.y / (rx * (.66 + .16 * t))) ** 2 > 1.12
    for f in bm.faces:
        c = f.calc_center_median(); s = 1 if c.x > 0 else -1; o0 = J['up' + ('L' if s > 0 else 'R')]; u = (c - o0).dot(armdir(s))
        if c.z < hem + RES * 1.2 and abs(c.x) < R * 1.4 * wide: kill.append(f)
        elif sleeve and u > L and ((c - o0) - armdir(s) * u).length < r1 * 1.25 and s * c.x > S['shw'] and outside(c): kill.append(f)
        elif c.z > zt - .02 * k and (c.x / neck) ** 2 + ((c.y + .012) / (neck * .95)) ** 2 < 1: kill.append(f)
        elif open_front and c.y < 0 and abs(c.x) < .035 + .05 * ss(zt, hem, c.z): kill.append(f)
        elif armhole and abs(c.x) > S['shw'] * .98 and zt - .30 * H1 < c.z < zt + .02 and abs(c.y) < .115 * H1: kill.append(f)
    bmesh.ops.delete(bm, geom=kill, context='FACES')
    for f in [f for f in bm.faces if sum(e.is_boundary for e in f.edges) >= 2]: bm.faces.remove(f)   # 邊緣的鋸齒
    for e in [e for e in bm.edges if not e.link_faces]: bm.edges.remove(e)
    for v in [v for v in bm.verts if not v.link_faces]: bm.verts.remove(v)
    for _ in range(14):   # 邊緣拉順
        mv = {v: sum((e.other_vert(v).co for e in v.link_edges if e.is_boundary), V()) / 2 for v in bm.verts if sum(e.is_boundary for e in v.link_edges) == 2}
        for v, q in mv.items(): v.co = v.co.lerp(q, .6)
    uv = bm.loops.layers.uv.verify()
    for f in bm.faces:   # UV：公尺；接縫在背後和袖子下面
        c = f.calc_center_median(); s = 1 if c.x > 0 else -1; o0 = J['up' + ('L' if s > 0 else 'R')]; d = armdir(s); arm = sleeve and abs(c.x) > S['shw'] + max(0, S['sh'] - c.z) * .3 + .01
        a2 = d.cross(V((0, 1, 0))) * s
        def ang(p): return math.atan2((p - o0).dot(V((0, 1, 0))), (p - o0).dot(a2)) if arm else math.atan2(p.x, -p.y * 1.4)
        a0 = ang(c)
        for l in f.loops:
            a = ang(l.vert.co); a += 2 * math.pi * round((a0 - a) / (2 * math.pi)); l[uv].uv = ((a * .1 * k + 3, (l.vert.co - o0).dot(d)) if arm else (a * R * wide, l.vert.co.z))
    bm.to_mesh(o.data); bm.free(); at = o.data.attributes.new('slv', 'FLOAT', 'POINT')   # 哪裡是袖子：垂下來以前先記好
    for i, v in enumerate(o.data.vertices):
        p = v.co; line = S['shw'] * .96 + max(0, S['sh'] - p.z) * .34; w = .045 * k if p.z > S['sh'] - .07 * k else .020 * k; at.data[i].value = ss(-w, w, abs(p.x) - line) if sleeve and p.z > S['hip'] - .1 else 0
    return o

SLV = [0]
LEGS = lambda x: ss(-.09 * k, .09 * k, x)
def wcloth(sleeved=True, loose=0):
    skirt = 8
    def f(p):
        x, y, z = p; out = {}; s = 1 if x > 0 else -1; n = 'L' if s > 0 else 'R'; ax = abs(x)
        arm = 0
        if sleeved:
            o0 = J['up' + n]; d = armdir(s); u = (p - o0).dot(d); side = (p - o0) - d * u
            arm = SLV[0]
            if arm:
                e = ss(-.045, .045, u - S['ua']); out['up' + n] = arm * (1 - e); out['fore' + n] = arm * e
        r = 1 - arm; b = ss(S['waist'] - .05, S['waist'] + .10, z); hd = 0
        out['chest'] = out.get('chest', 0) + r * b
        low = ss(S['hip'] + .02, S['hip'] - .22 * S['H'] / 1.72, z); out['hips'] = r * (1 - b) * (1 - low)
        if low:   # 裙襬：八根骨頭圍一圈
            a = (math.atan2(y, x) / (2 * math.pi) * skirt) % skirt; i = int(a); t = a - i; t = t * t * (3 - 2 * t)
            for j, w in ((i, 1 - t), ((i + 1) % skirt, t)): out[f'sk{j}'] = out.get(f'sk{j}', 0) + r * (1 - b) * low * w
        q = sorted(out.items(), key=lambda c: -c[1])[:4]; t = sum(c[1] for c in q); return [(a, w / t) for a, w in q]
    return f

collider(body)
zt = S['sh'] + .062 * k; wz = S['waist']; belt = .118 * k + .012
def pleat(R, n, amp, z0=wz):   # 腰帶把布收成一摺一摺
    def f(p):
        if abs(p.z - z0) > .020: return p
        a = math.atan2(p.y, p.x * .8); r = R + amp * (.5 + .5 * math.sin(a * n + 2 * math.sin(a * 3))); return V((math.cos(a) * r * 1.10, math.sin(a) * r * .88, z0 + (p.z - z0) * .8))
    return f
col = {'father': (.60, .48, .33), 'boy': (.66, .52, .34), 'priest': (.86, .84, .78), 'mother': (.42, .50, .60)}[WHO]
o = tunic('tunic', S['tunicR'], S['hem'], zt, 0)
def pintunic(p):   # 腰、肩線、袖口固定住，袖子才不會被腰帶扯上去
    if abs(p.z - wz) < .012 and abs(p.x) < S['tunicR'] * 1.10: return 1
    s = 1 if p.x > 0 else -1; o0 = J['up' + ('L' if s > 0 else 'R')]; d = armdir(s); u = (p - o0).dot(d); L = (S['ua'] + S['fa']) * S['sleeve']
    if abs(p.x) > S['shw'] and ((p - o0) - d * u).length < .19 * k and u > .02: return .55 if u > L - .035 else .10
    return .25 if p.z > S['sh'] + .03 * k else 0
drape(o, 60 if FAST else 95, pin=pintunic, move=pleat(belt, 17 if WHO != 'boy' else 13, .016 * k), bend=.35 if WHO == 'priest' else .7)
print('TUNIC', len(o.data.vertices), round(time.time() - T0, 1), flush=True)
relax(o, 2); cloths.append(finish(o, wcloth(False), mat('tunic', col)))
# 袖子：自己一管布，肩膀那頭是圓的，套在衣服裡面；手怎麼舉都不會把衣服扯破。手肘那一圈跟著 elb（轉一半）
def sleeve(s, n):
    o0 = J['up' + n]; d = armdir(s); fw = V((0, -1, 0)); ot = d.cross(fw).normalized() * s; L = (S['ua'] + S['fa']) * S['sleeve']; top = .060 if WHO == 'mother' else .073; r0 = top * k; bm = bmesh.new(); seg = 36; rows = []; us = []
    for j in range(1, 8): t = j / 8 * math.pi / 2; rows.append((-r0 * math.cos(t), r0 * math.sin(t))); 
    m = int(L / (.0075 * k ** .5))
    for j in range(m + 1):
        t = j / m; u = L * t; rows.append((u, (top - .012 * ss(0, .45, t) * (top > .07) + (.020 if WHO == 'priest' else .013) * ss(.62, 1, t)) * k))
    R = []
    for u, rr in rows:
        ring = []; el = math.exp(-((u - S['ua']) / (.055 * k)) ** 2); cu = ss(.72 * L, L, u)
        for i in range(seg):
            a = i / seg * 2 * math.pi; c = d * u + (fw * math.cos(a) + ot * math.sin(a)) * rr
            w = 1 + (.030 + .035 * el) * math.sin(u / (.030 * k) + 1.7 * math.sin(a + s) + 2.2 * noise.noise(c * 9 / k)) * ss(0, .05, u) + (.020 + .055 * cu) * math.sin(5 * a + 2.5 * noise.noise(c * 5 / k + V((3, 1, s))))
            ring.append(o0 + d * u + (fw * math.cos(a) + ot * math.sin(a)) * rr * w - V((0, 0, 1)) * .010 * k * ss(.3 * L, L, u))
        R.append(ring)
    grid(bm, R, True, lambda j, i: (i / seg * .42 * k + 3, rows[j][0])); bmesh.ops.contextual_create(bm, geom=[v for v in bm.verts if (v.co - o0).dot(d) < -r0 * .97]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    o = obj('sleeve' + n, bm); mo = o.modifiers.new('sol', 'SOLIDIFY'); mo.thickness = .003; mo.offset = -1; apply(o)
    def wt(p):
        u = (p - o0).dot(d) - S['ua']; a = ss(-.060 * k, -.012 * k, u); b = ss(.012 * k, .060 * k, u); return [q for q in (('up' + n, 1 - a), ('elb' + n, a * (1 - b)), ('fore' + n, a * b)) if q[1] > 0]
    return finish(o, wt, mat('tunic', col))
for s_, n_ in ((1, 'L'), (-1, 'R')): cloths.append(sleeve(s_, n_))

# 腰帶：繞一圈，前面打結垂下兩條
def band(name, z, R, hgt, col, bone, tails=(), dy=.88, thick=.006, wob=.004):
    bm = bmesh.new(); n = 72; rows = []
    for j, (dz, dr) in enumerate(((-.5, 0), (-.5, thick), (-.2, thick * 1.7), (.15, thick * 1.7), (.5, thick), (.5, 0))):
        rows.append([V((math.cos(a) * (R + dr) * 1.10, math.sin(a) * (R + dr) * dy, z + dz * hgt + wob * math.sin(a * 2 + 1))) for a in [i / n * 2 * math.pi for i in range(n)]])
    grid(bm, rows, True, lambda j, i: (i / n * 2 * math.pi * R, j * hgt / 5))
    for x, L, w, tilt in tails:
        fy = -(R + thick * 2) * dy; m = 14; P = []
        for j in range(m + 1):
            t = j / m; P.append([V((x + tilt * t * L + w * (u - .5), fy - .012 - .010 * math.sin(t * 5 + x * 40) - .02 * t + .004 * math.cos((u - .5) * 5), z - L * t)) for u in (0, .33, .67, 1)])
        grid(bm, P, False, lambda j, i: (i * w / 3, -j * L / m))
    if tails: ell(bm, V((sum(t[0] for t in tails) / len(tails), -(R + thick * 2) * dy - .012, z)), (.026 * k, .017 * k, .021 * k), seg=14)
    o = obj(name, bm); m = o.modifiers.new('sol', 'SOLIDIFY'); m.thickness = .003; apply(o); return finish(o, bone, col)
def beltw(p):
    t = ss(S['waist'] - .06, S['waist'] - .30, p.z); return [('hips', 1 - t), ('sk6', t)] if t < 1 else [('sk6', 1)]
if WHO == 'father': cloths.append(band('belt', wz, belt + .016 * k, .052, mat('belt', (.30, .13, .07)), beltw, ((.02, .20, .036, .10), (-.02, .24, .036, -.08))))
if WHO == 'boy': cloths.append(band('belt', wz, belt + .015 * k, .024, mat('belt', (.36, .22, .12)), beltw, ((.012, .15, .014, .10), (-.012, .12, .014, -.14)), thick=.007))
if WHO == 'mother': cloths.append(band('belt', wz + .004, belt + .030 * k, .056, mat('belt', (.45, .20, .16)), beltw, ((.018, .34, .030, .06), (-.018, .40, .030, -.05))))
if WHO == 'priest': cloths.append(band('belt', wz + .03, belt + .014 * k, .085, mat('sash', (.25, .2, .5)), beltw, ((.024, .62, .050, .05), (-.026, .68, .050, -.03))))

if WHO == 'father':
    tun = cloths[0]; collider(tun, .005)
    # 外衣：前面開的長背心
    o = tunic('coat', S['tunicR'] * 1.02, .30, zt + .012, 0, open_front=True, grow=.018, wide=1.10, armhole=True)
    drape(o, 50 if FAST else 80, pin=lambda p: 1 if p.z > zt - .004 else 0, bend=1.2, mass=.5)
    print('COAT', len(o.data.vertices), round(time.time() - T0, 1), flush=True)
    relax(o, 2); m = o.modifiers.new('sol', 'SOLIDIFY'); m.thickness = .005; m.offset = 1; apply(o); cloths.append(finish(o, wcloth(False), mat('coat', (.30, .17, .10))))
def headcloth():
    bm = bmesh.new(); n = 72; rows = []; c = hc + V((0, .02 * h, .16 * h)); R = 1.07 * h; L = (2.75 if WHO == 'mother' else 1.95) * h
    for j in range(1, 40):
        t = j / 39; arc = t * (math.pi / 2 * R + L); a = min(arc / R, math.pi / 2); drop = max(0, arc - math.pi / 2 * R)
        rows.append([V((c.x + math.cos(b) * (R * math.sin(a) + drop * (.16 + .42 * max(0, math.sin(b)))) * .95, c.y + math.sin(b) * (R * math.sin(a) + drop * (.16 + .42 * max(0, math.sin(b)))) * 1.05, c.z + R * math.cos(a) * 1.0 - drop)) for b in [i / n * 2 * math.pi for i in range(n)]])
    grid(bm, rows, True, lambda j, i: (i / n * 2 * math.pi * R, j * .012)); bmesh.ops.contextual_create(bm, geom=[v for v in bm.verts if v.co.z > c.z + R * .997])
    cut = [v for v in bm.verts if v.co.z < c.z + .34 * h and v.co.y < c.y - (.62 if WHO == 'mother' else .30) * h - .10 * max(0, (c.z - v.co.z))]   # 臉的開口
    bmesh.ops.delete(bm, geom=cut, context='VERTS')
    for _ in range(8):
        mv = {v: sum((e.other_vert(v).co for e in v.link_edges if e.is_boundary), V()) / 2 for v in bm.verts if sum(e.is_boundary for e in v.link_edges) == 2}
        for v, q in mv.items(): v.co = v.co.lerp(q, .5)
    return obj('scarf', bm), c, R
if WHO in ('father', 'mother'):
    for o in parts:
        if o.name in ('head', 'beard', 'hair'): collider(o, .004)
    if WHO == 'mother': collider(cloths[0], .010)
    collider(cloths[-1], .012); o, c, R = headcloth()
    drape(o, 60 if FAST else 90, pin=lambda p: 1 if p.z > c.z + (.80 if WHO == 'mother' else .36) * h else 0, bend=.5, mass=.3); relax(o, 2)
    from mathutils.bvhtree import BVHTree
    dg = bpy.context.evaluated_depsgraph_get(); trees = [BVHTree.FromObject(q, dg) for q in (body, cloths[0], cloths[-1])]
    for _ in range(4):   # 不要陷進外衣裡：從身體中心往外量，永遠在最外面
        for v in o.data.vertices:
            p = v.co
            if p.z > hc.z - .75 * h: continue
            cen = V((0, .01, min(p.z - .06, S['sh'] - .05))); d = (p - cen); L = d.length; d.normalize(); far = 0
            for t in trees:
                hit = t.ray_cast(cen + d * .6, -d, .6)
                if hit[0]: far = max(far, (hit[0] - cen).length)
            if L < far + .012: v.co = cen + d * (far + .012)
        relax(o, 1)
    m = o.modifiers.new('sol', 'SOLIDIFY'); m.thickness = .004; m.offset = 1; apply(o)
    def ws(p): t = ss(hc.z - .9 * h, hc.z - 1.7 * h, p.z); return [('head', 1 - .75 * t), ('chest', .75 * t)]
    cloths.append(finish(o, ws, mat('scarf', (.74, .66, .52))))
    bm = bmesh.new()   # 頭箍：兩股搓在一起
    for ph in (0, math.pi) if WHO == 'father' else ():
        n = 120; rows = []
        for i in range(n):
            a = i / n * 2 * math.pi; tw = a * 14 + ph; cc = V((math.cos(a) * R * .935, math.sin(a) * R * 1.03, 0)) + V((math.cos(a), math.sin(a), 0)) * (.0045 * math.cos(tw)); cc.z = .0055 * math.sin(tw) + math.sin(a) * -.012; ux = V((math.cos(a), math.sin(a), 0))
            rows.append([c + V((0, 0, .42 * h)) + cc + ux * .0075 * math.cos(g) + V((0, 0, .0075 * math.sin(g))) for g in [q / 8 * 2 * math.pi for q in range(8)]])
        rows.append(rows[0]); grid(bm, rows, True, lambda j, i: (i * .006, j * .006))
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-5); 
    if bm.verts: cloths.append(finish(obj('cord', bm), 'head', mat('belt', (.30, .13, .07))))
if WHO == 'priest':   # 裹頭巾：一圈一圈纏上去
    bm = bmesh.new(); c = hc + V((0, .02 * h, .30 * h)); turns = 5; n = 60
    for q in range(turns):
        t = q / (turns - 1); z = c.z - .02 * h + t * .62 * h; r = (1.02 - .42 * t ** 1.7) * h; tilt = .16 * math.sin(q * 2.1 + .5); w = .150 * h * (1.15 - .2 * t); rows = []
        for i in range(n):
            a = i / n * 2 * math.pi; ux = V((math.cos(a), math.sin(a) * 1.06, 0)); mid = V((c.x, c.y, z)) + ux * r + V((0, 0, math.sin(a + q) * tilt * h))
            rows.append([mid + ux * (w * .72 * math.cos(g) + .004 * math.sin(3 * g + a * 2 + q)) + V((0, 0, w * 1.25 * math.sin(g))) for g in [u / 16 * 2 * math.pi for u in range(16)]])
        rows.append(rows[0]); grid(bm, rows, True, lambda j, i: (i * .012, j * .012))
    ell(bm, c + V((0, 0, .42 * h)), (.72 * h, .76 * h, .42 * h), seg=28); bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-5); cloths.append(finish(obj('turban', bm), 'head', mat('tunic', col)))

# ---------------------------------------------------------------- 骨架、合併、匯出
ad = bpy.data.armatures.new('rig'); arm = bpy.data.objects.new('rig', ad); sc.collection.objects.link(arm); bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
def bone(n, a, parent, b=None):
    e = ad.edit_bones.new(n); e.head = a; e.tail = a + V((0, 0, .05)); e.roll = 0
    if parent: e.parent = ad.edit_bones[parent]
bone('root', J['root'], None); bone('hips', J['hips'], 'root'); bone('chest', J['chest'], 'hips'); bone('head', J['head'], 'chest')
for n in 'LR':
    bone('up' + n, J['up' + n], 'chest'); bone('fore' + n, J['fore' + n], 'up' + n); bone('elb' + n, J['fore' + n], 'up' + n); bone('hand' + n, J['hand' + n], 'fore' + n)
    bone('leg' + n, J['leg' + n], 'hips'); bone('shin' + n, J['shin' + n], 'leg' + n); bone('foot' + n, J['foot' + n], 'shin' + n)
for n, (a, b, p) in FB.items(): bone(n, a, p)
for i in range(8): a = i / 8 * 2 * math.pi; bone(f'sk{i}', V((math.cos(a) * .11 * k, math.sin(a) * .09 * k, S['hip'] + .02)), 'hips')
bpy.ops.object.mode_set(mode='OBJECT')
for o in list(bpy.data.objects):
    if o.type == 'MESH' and o not in parts and o not in cloths: bpy.data.objects.remove(o)
for o in parts + cloths:
    for m in list(o.modifiers): o.modifiers.remove(m)
    if not o.data.uv_layers: o.data.uv_layers.new(name='UVMap')
    o.data.uv_layers[0].name = 'UVMap'
bpy.ops.object.select_all(action='DESELECT')
def merge(L, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in L: o.select_set(True)
    bpy.context.view_layer.objects.active = L[0]; bpy.ops.object.join(); L[0].name = name; return L[0]
for o in (merge(parts, WHO + '_wood'), merge(cloths, WHO + '_cloth')):
    o.parent = arm; m = o.modifiers.new('a', 'ARMATURE'); m.object = arm; print('PART', o.name, len(o.data.vertices), [m.name for m in o.data.materials])
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, '..', 'raw', WHO + '.blend'))
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, WHO + '.glb'), export_format='GLB', export_yup=True, export_animations=False, export_normals=True, export_skins=True, export_def_bones=False)
print('DONE', WHO, round(time.time() - T0, 1), os.path.getsize(os.path.join(OUT, WHO + '.glb')) // 1024, 'KB')
