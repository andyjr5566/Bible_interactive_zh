"""承接聖職和第八天要用的道具。

blender -b --factory-startup -P ordination.py
產出 raw/ordination.glb、raw/ordination.blend、raw/ordination-sheet.png。
公尺，z 朝上，正面朝 +x；每樣一個空物件當根，原點見各段註解。
"""
import os
import sys
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tent import *            # bpy、bmesh、V、noise、root、export、sheet_image
from math import sqrt, atan2, exp
import numpy as np


def clamp(t):
    return max(0, min(1, t))


def mix(a, b, t):
    return tuple(x + (y - x) * clamp(t) for x, y in zip(a, b))


def rough(p, scale=40):
    return noise.noise(V(p) * scale)


# ---------------------------------------------------------------- 材質
# 衣服、金、寶石的顏色和花樣照 puppet.py 做亞倫的那一套（名字也一樣）
def hexc(c):
    return np.array([int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)


GEMS = ('#b01c14', '#d9a51e', '#1f7a3a', '#1fa3a0', '#1c3fae', '#e8ecef',
        '#d8701c', '#8a8f96', '#7a35b0', '#5fbf5f', '#3a1c14', '#c23a78')

# 名字：(顏色, 金屬, 粗糙)
M = {
    'sash': ((.25, .2, .5), 0, .7), 'robe': ((.022, .042, .22), 0, .7),
    'robe_trim': ((.012, .016, .085), 0, .7), 'gold': ((.80, .55, .14), .65, .34),
    'p_gold': ((.80, .55, .14), .65, .34), 'gold_dark': ((.30, .18, .04), 0, .7),
    'bluecord': ((.03, .08, .42), 0, .7), 'purple': ((.17, .025, .20), 0, .7),
    'scarlet': ((.45, .022, .018), 0, .7), 'onyx': ((.030, .016, .012), 0, .2),
    'tunic': ((.90, .88, .83), 0, .7),
    'p_bronze': ((.46, .27, .09), .65, .5), 'p_blood': ((.19, .008, .006), 0, .2),
    'p_oil': ((.55, .34, .04), 0, .16),
    # 以下用頂點色
    'p_wood': ((.52, .32, .15), 0, .67), 'p_rope': ((.40, .27, .13), 0, .8),
    'p_horn': ((.42, .30, .17), 0, .42), 'p_leather': ((.20, .095, .04), 0, .75),
    'p_clay': ((.48, .24, .12), 0, .67), 'p_bread': ((.66, .41, .16), 0, .5),
    'p_straw': ((.58, .42, .19), 0, .75), 'p_mat': ((.56, .42, .19), 0, .8),
    'p_cloth': ((.58, .46, .30), 0, .85), 'p_scarf': ((.74, .66, .52), 0, .85),
}
VERTEX = {'p_wood', 'p_rope', 'p_horn', 'p_leather', 'p_clay', 'p_bread',
          'p_straw', 'p_mat', 'p_cloth', 'p_scarf'}
for i, c in enumerate(GEMS):
    M[f'gem{i}'] = (tuple(float(x) ** 2.2 for x in hexc(c)), 0, .18)


def checkpx():   # 白細麻的織格子（同 puppet.py）
    n = 128
    y, x = np.mgrid[0:n, 0:n] / n * 4
    u = np.abs(x % 1 - .5) * 2
    w = np.abs(y % 1 - .5) * 2
    odd = (np.floor(x) + np.floor(y)) % 2
    v = np.where(odd == 0, .93, .875) - .10 * np.maximum(u, w) ** 6 + .012 * np.sin(x * 50) * np.sin(y * 50)
    return np.dstack([v, v * .985, v * .945]).astype(np.float32)


def ephodpx():   # 金、藍、紫、朱、白的直紋（同 puppet.py）
    n = 256
    x = (np.arange(n) + .5) / n
    col = np.zeros((n, n, 3), np.float32)
    edge = 0
    for c, wd in (('#d4a93c', .07), ('#24357c', .19), ('#d4a93c', .04), ('#5e2466', .15), ('#d4a93c', .04),
                  ('#a3241f', .19), ('#d4a93c', .04), ('#e6dcc2', .09), ('#d4a93c', .07), ('#24357c', .12)):
        col[:, (x >= edge) & (x < edge + wd + 1e-6)] = hexc(c)
        edge += wd
    y, xx = np.mgrid[0:n, 0:n] / n
    dia = (np.abs((xx * 8) % 1 - .5) + np.abs((y * 8) % 1 - .5)) < .17
    col[dia] = hexc('#d4a93c')
    col *= (.90 + .10 * np.sin(y * n * math.pi / 3) * np.sin(xx * n * math.pi / 3))[..., None]
    return col


TEXTURES = {'check': (checkpx, .072, 0, .85), 'ephod': (ephodpx, .13, .15, .5)}


def mat(name):
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes.get('Principled BSDF')
    if name in TEXTURES:
        px_fn, tile, metal, rgh = TEXTURES[name]
        px = px_fn()
        hh, ww = px.shape[:2]
        im = bpy.data.images.new(name, ww, hh, alpha=True)
        a = np.ones((hh, ww, 4), np.float32)
        a[..., :3] = px
        im.pixels.foreach_set(a.ravel())
        im.pack()
        t = nt.nodes.new('ShaderNodeTexImage')
        t.image = im
        nt.links.new(t.outputs[0], b.inputs['Base Color'])
        uv = nt.nodes.new('ShaderNodeUVMap')
        uv.uv_map = 'UVMap'
        mp = nt.nodes.new('ShaderNodeMapping')
        mp.inputs['Scale'].default_value = (1 / tile, 1 / tile, 1)
        nt.links.new(uv.outputs[0], mp.inputs[0])
        nt.links.new(mp.outputs[0], t.inputs[0])
    else:
        color, metal, rgh = M[name]
        b.inputs['Base Color'].default_value = (*color, 1)
        m.diffuse_color = (*color, 1)
        if name in VERTEX:
            a = nt.nodes.new('ShaderNodeVertexColor')
            a.layer_name = 'Color'
            nt.links.new(a.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rgh
    return m


# ---------------------------------------------------------------- 物件
def mk(name, bm, material, parent, color=None, smooth=True, sharp=45):
    """bm 已經有 UV 就保留，沒有就照公尺做方盒投影。color：頂點色，tuple 或 函數(座標)。"""
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.normal_update()
    uv = uvlayer(bm)
    for f in bm.faces:
        if all(l[uv].uv.length < 1e-9 for l in f.loops):
            n = f.normal
            for l in f.loops:
                x, y, z = l.vert.co
                l[uv].uv = (x, y) if abs(n.z) > .6 else ((y, z) if abs(n.x) > abs(n.y) else (x, z))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.parent = parent
    names = [material] if isinstance(material, str) else material
    for n in names:
        me.materials.append(mat(n))
    for p in me.polygons:
        p.use_smooth = smooth
    if smooth and sharp:
        me.set_sharp_from_angle(angle=math.radians(sharp))
    if names[0] in VERTEX:
        base = M[names[0]][0]
        layer = me.color_attributes.new(name='Color', type='FLOAT_COLOR', domain='POINT')
        for v, c in zip(me.vertices, layer.data):
            value = base if color is None else (color(v.co) if callable(color) else color)
            if isinstance(value, (int, float)):
                value = tuple(clamp(x * value) for x in base)
            c.color = (*value, 1)
    return o


def uvlayer(bm):
    return bm.loops.layers.uv.get('UVMap') or bm.loops.layers.uv.new('UVMap')


def tube(bm, points, radius, seg=10, closed=False, mi=0):
    """沿路徑的圓管，兩頭封住；UV 用公尺。radius 可以是一串。"""
    P = [V(p) for p in points]
    n = len(P)
    uv = uvlayer(bm)
    rows, dist, x = [], [0], None
    for i, p in enumerate(P):
        t = (P[(i + 1) % n] - P[i - 1]) if closed else (P[min(i + 1, n - 1)] - P[max(i - 1, 0)])
        t.normalize()
        x = t.orthogonal().normalized() if x is None else (x - t * x.dot(t)).normalized()
        y = t.cross(x)
        r = radius[i] if isinstance(radius, list) else radius
        rows.append([bm.verts.new(p + (x * cos(2 * pi * j / seg) + y * sin(2 * pi * j / seg)) * r) for j in range(seg)])
        if i:
            dist.append(dist[-1] + (p - P[i - 1]).length)
    r0 = max(radius) if isinstance(radius, list) else radius

    def face(vs, uvs):
        f = bm.faces.new(vs)
        f.material_index = mi
        for l, c in zip(f.loops, uvs):
            l[uv].uv = c

    pairs = [(i, i + 1) for i in range(n - 1)] + ([(n - 1, 0)] if closed else [])
    for a, b in pairs:
        da, db = dist[a], dist[b] if b else dist[a] + (P[0] - P[a]).length
        for j in range(seg):
            k = (j + 1) % seg
            u0, u1 = j / seg * 2 * pi * r0, (j + 1) / seg * 2 * pi * r0
            face((rows[a][j], rows[a][k], rows[b][k], rows[b][j]), ((u0, da), (u1, da), (u1, db), (u0, db)))
    if not closed:
        for row, rev in ((rows[0], True), (rows[-1], False)):
            vs = row[::-1] if rev else row
            face(vs, [(v.co.x, v.co.y) for v in vs])
    return rows


def lathe(bm, profile, seg=48, center=(0, 0, 0), wob=0, mi=0, rfn=None):
    """profile：(半徑, 高) 一串，半徑 0 是封頂的點。"""
    cx, cy, cz = center
    rows = []
    for r, h in profile:
        if not r:
            rows.append([bm.verts.new((cx, cy, cz + h))])
            continue
        row = []
        for i in range(seg):
            a = 2 * pi * i / seg
            rr = r * (1 + wob * (sin(5 * a) + .4 * cos(9 * a + h * 38)))
            if rfn:
                rr = rfn(a, h, rr)
            row.append(bm.verts.new((cx + rr * cos(a), cy + rr * sin(a), cz + h)))
        rows.append(row)
    for a, b in zip(rows, rows[1:]):
        for i in range(seg):
            k = (i + 1) % seg
            if len(a) == 1:
                f = bm.faces.new((a[0], b[k], b[i]))
            elif len(b) == 1:
                f = bm.faces.new((a[i], a[k], b[0]))
            else:
                f = bm.faces.new((a[i], a[k], b[k], b[i]))
            f.material_index = mi
    return rows


def blob(bm, c, r, seg=16, rings=8, rot=None, mi=0):
    mtx = Matrix.Translation(V(c)) @ (rot.to_matrix().to_4x4() if rot else Matrix()) @ Matrix.Diagonal((*r, 1))
    vs = bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=1, matrix=mtx)['verts']
    for f in {f for v in vs for f in v.link_faces}:
        f.material_index = mi
    return vs


def box(bm, c, size, bevel=.006):
    t = bmesh.new()
    bmesh.ops.create_cube(t, size=1, matrix=Matrix.Translation(V(c)) @ Matrix.Diagonal((*size, 1)))
    if bevel:
        bmesh.ops.bevel(t, geom=list(t.edges), offset=bevel, segments=2, affect='EDGES', profile=.6)
    m = {v: bm.verts.new(v.co) for v in t.verts}
    for f in t.faces:
        bm.faces.new([m[v] for v in f.verts])
    t.free()


def shell(bm, fn, nu, nv, thick, uvf):
    """fn(u,v) 的曲面加厚成封閉的一塊；fn 給中面，兩面各推半個厚度。"""
    uv = uvlayer(bm)
    P = [[V(fn(i / nu, j / nv)) for i in range(nu + 1)] for j in range(nv + 1)]
    N = []
    for j in range(nv + 1):
        row = []
        for i in range(nu + 1):
            du = P[j][min(i + 1, nu)] - P[j][max(i - 1, 0)]
            dv = P[min(j + 1, nv)][i] - P[max(j - 1, 0)][i]
            row.append(du.cross(dv).normalized())
        N.append(row)
    A = [[bm.verts.new(P[j][i] + N[j][i] * thick / 2) for i in range(nu + 1)] for j in range(nv + 1)]
    B = [[bm.verts.new(P[j][i] - N[j][i] * thick / 2) for i in range(nu + 1)] for j in range(nv + 1)]

    def face(vs, ids):
        f = bm.faces.new(vs)
        for l, (i, j) in zip(f.loops, ids):
            l[uv].uv = uvf(i / nu, j / nv)

    for j in range(nv):
        for i in range(nu):
            ids = ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))
            face([A[b][a] for a, b in ids], ids)
            face([B[b][a] for a, b in ids[::-1]], ids[::-1])
    border = ([(i, 0) for i in range(nu)] + [(nu, j) for j in range(nv)]
              + [(i, nv) for i in range(nu, 0, -1)] + [(0, j) for j in range(nv, 0, -1)])
    for (a, b), (c, d) in zip(border, border[1:] + border[:1]):
        face((A[b][a], B[b][a], B[d][c], A[d][c]), ((a, b), (a, b), (c, d), (c, d)))


# ---------------------------------------------------------------- 木架：原點在底面中心，掛桿的軸心在 (0, y, 1.50)
BAR_Z = 1.50


def stick(bm, a, b, r, seed, seg=48, n=5):
    a, b = V(a), V(b)
    pts = [a.lerp(b, i / n) for i in range(n + 1)]
    rad = [r * (1 + .055 * sin(i * 1.7 + seed) + .04 * rough((seed, i * .4, 0), 1)) for i in range(n + 1)]
    rad[0] *= .86
    rad[-1] *= .86
    tube(bm, pts, rad, seg)


def rack():
    k = root('rack')
    bm = bmesh.new()
    for s in (-1, 1):
        stick(bm, (0, s * .912, 0), (0, s * .912, 1.55), .030, s + 2)
        box(bm, (0, s * .912, .025), (.45, .076, .05), .012)                   # 腳座
        for d in (-1, 1):
            stick(bm, (d * .17, s * .912, .04), (d * .012, s * .912, .34), .016, s + d, 12, 3)
        box(bm, (0, s * .912, .392), (.43, .05, .034), .008)                   # 托板的橫木
    stick(bm, (0, -.95, BAR_Z), (0, .95, BAR_Z), .025, 5, 48, 10)
    for i in range(3):                                                        # 1.9×.45 的矮板
        box(bm, ((i - 1) * .151, 0, .4295), (.148, 1.90, .041), .007)

    def grain(p):
        return 1 + .16 * sin(p.y * 90 + p.z * 70 + rough(p, 14) * 4) + .12 * rough((p.x * 3, p.y * 3, p.z), 30)

    mk('rack_m', bm, 'p_wood', k, grain)
    bm = bmesh.new()
    for s in (-1, 1):
        c = V((0, s * .912, BAR_Z))
        for d in (-1, 1):                                                      # 交叉綁
            n = 42
            pts = []
            for i in range(n + 1):
                a = 2 * pi * 3 * i / n
                off = (i / n - .5) * .030
                pts.append(c + V((.036 * cos(a), d * .040 * sin(a) + off, .040 * sin(a))))
            tube(bm, pts, .0048, 4)
        for z in (-.052, .052):
            tube(bm, [c + V((.035 * cos(2 * pi * i / 24), .035 * sin(2 * pi * i / 24), z + .004 * i / 24)) for i in range(49)], .0048, 4)
        tube(bm, [c + V((.040, -s * .01, -.02)), c + V((.045, -s * .02, -.07)), c + V((.042, -s * .018, -.13))], [.0045, .004, .0035], 6)
    mk('rack_s', bm, 'p_rope', k, lambda p: 1 + .3 * rough(p, 160))


# ---------------------------------------------------------------- 摺好的白內袍和腰帶：原點在底面中心，x .32、y .42
def foldtunic():
    k = root('foldtunic')
    bm = bmesh.new()

    def slab(z0, h, sx, sy, dx, dy, seed):
        nu = 40

        def ring(fx, z, top):
            row = []
            for i in range(48):
                a = 2 * pi * i / 48
                c, s = cos(a), sin(a)
                x = math.copysign(abs(c) ** .22, c) * sx / 2 * fx + dx
                y = math.copysign(abs(s) ** .22, s) * sy / 2 * fx + dy
                wr = .0022 * rough((x * 2 + seed, y, z0), 11) * top + .0012 * sin(y * 70 + seed + x * 30) * top
                row.append(bm.verts.new((x, y, z + wr)))
            return row

        rows = [ring(f, z0 + h * t, top) for f, t, top in
                ((.55, 0, 0), (.93, 0, 0), (.985, .14, 0), (1, .5, .3), (.985, .84, .7), (.94, 1, 1), (.7, 1.04, 1), (.4, 1.07, 1))]
        for a, b in zip(rows, rows[1:]):
            for i in range(48):
                bm.faces.new((a[i], a[(i + 1) % 48], b[(i + 1) % 48], b[i]))
        bm.faces.new(rows[0][::-1])
        bm.faces.new(rows[-1])

    slab(0, .0185, .32, .42, 0, 0, 1)
    slab(.0185, .0185, .308, .405, -.003, .004, 2)
    slab(.037, .0185, .300, .392, .002, -.003, 3)
    for s in (-1, 1):                                                          # 摺進來的兩隻袖子
        shell(bm, lambda u, v: (-.12 + .235 * v, s * (.178 - .085 * v - (.045 + .016 * v) * u), .0595 + .0016 * sin(v * 9 + u * 3)),
              3, 8, .005, lambda u, v: (u * .07, v * .26))
    mk('foldtunic_m', bm, 'check', k, sharp=60)
    bm = bmesh.new()
    # 捲起來的腰帶：橫放在上面，看得到兩端一圈一圈；留一小段垂在前面
    R, cz, cx = .0215, .0795, -.012
    n = 72
    turns = 2.6

    def spiral(u, v):
        t = v
        a = -pi / 2 - (1 - t) * turns * 2 * pi
        r = .006 + (R - .006) * t
        return (cx + r * cos(a), (u - .5) * .25, cz + r * sin(a))

    shell(bm, spiral, 2, n, .0042, lambda u, v: (u * .25, v * .28))

    def tail(u, v):
        x = cx + .165 * v + (.0 if v < .1 else 0)
        z = cz - R - (cz - R - .0605) * clamp(v / .25)
        if v > .82:
            x = cx + .165 * .82 + .014 * sin((v - .82) / .18 * pi / 2)
            z = .0605 - .045 * (v - .82) / .18
        return (x, (u - .5) * .085 + .006 * sin(v * 7), z + .001 * sin(u * 9))

    shell(bm, tail, 3, 18, .0042, lambda u, v: (u * .085, v * .2))
    for y in (-.085, .085):                                                    # 綁住腰帶的細繩
        tube(bm, [(cx + (R + .003) * cos(2 * pi * i / 48), y, cz + (R + .003) * sin(2 * pi * i / 48)) for i in range(32)], .0028, 5, True)
    mk('foldtunic_s', bm, 'sash', k)


# ---------------------------------------------------------------- 掛著的藍外袍和以弗得：原點在掛桿軸心
def over_bar(s, lf, lb, r):
    """沿布走的距離 s：前襬底 → 掛桿上 → 後襬底。回傳 (x, z, 外法線x, 外法線z, 垂下多少, 前後)。"""
    if s < lf:
        return r, -(lf - s), 1, 0, lf - s, 1
    s -= lf
    if s < pi * r:
        a = s / r
        return r * cos(a), r * sin(a), cos(a), sin(a), 0, 1 if a < pi / 2 else -1
    s -= pi * r
    return -r, -s, -1, 0, s, -1


def hung(bm, lf, lb, r, width, thick, nu, nv, wave, flare=0, lift=0, y0=0):
    total = lf + pi * r + lb

    def f(u, v):
        x, z, nx, nz, drop, side = over_bar(total * v, lf, lb, r + lift)
        t = clamp(drop / .5)
        y = y0 + (u - .5) * width * (1 + flare * t)
        d = wave(y - y0, drop, side) * t ** .7 + .012 * t
        return (x + nx * d, y, z + nz * d - .006 * t * (2 * u - 1) ** 2)

    shell(bm, f, nu, nv, thick, lambda u, v: (u * width, v * total))
    return f, total


def foldrobe():
    k = root('foldrobe')
    bm = bmesh.new()
    width, r = .585, .033

    def wave(y, drop, side):
        return .024 * (.5 + .5 * sin(y * 42 + 1.3 * sin(y * 13) + side)) + .004 * sin(y * 97 + drop * 9)

    lf, lb = .70, .64
    f, total = hung(bm, lf, lb, r, width, .008, 30, 30, wave, .045)
    mk('foldrobe_m', bm, ['robe', 'robe_trim'], k)
    o = bpy.data.objects['foldrobe_m']
    trim = bmesh.new()
    for v in (0, 1):
        tube(trim, [f(i / 30, v) for i in range(31)], .0075, 6)
    for u in (0, 1):
        tube(trim, [f(u, i / 40) for i in range(41)], .0055, 4)
    for y in (.09,):                                                           # 領口織邊：袍子中央、掛桿上的開口
        tube(trim, [V(f(.5 + y / width * cos(2 * pi * i / 40), (lf + pi * r / 2 + .115 * sin(2 * pi * i / 40)) / total))
                    + V((.006 if sin(2 * pi * i / 40) < 0 else -.006, 0, .002)) for i in range(40)], .006, 5, True)
    for face in trim.faces:
        face.material_index = 1
    tm = bpy.data.meshes.new('trim')
    bmesh.ops.recalc_face_normals(trim, faces=list(trim.faces))
    trim.to_mesh(tm)
    trim.free()
    for n in ('robe', 'robe_trim'):
        tm.materials.append(mat(n))
    for p in tm.polygons:
        p.use_smooth = True
    t = bpy.data.objects.new('trim', tm)
    bpy.context.scene.collection.objects.link(t)
    t.parent = k
    join([o, t])
    gold, pom = bmesh.new(), bmesh.new()
    N = 14
    for v, out in ((0, 1), (1, -1)):
        for i in range(N):
            p = V(f((i + .5) / N, v)) + V((out * .002, 0, -.004))
            top = p + V((0, 0, -.004))
            if i % 2 == 0:                                                     # 金鈴
                tube(gold, [top + V((0, .0045 * cos(a), .004 + .0045 * sin(a))) for a in [2 * pi * j / 8 for j in range(8)]], .0014, 4, True)
                lathe(gold, [(0, -.001), (.0062, -.004), (.0085, -.011), (.0095, -.019), (.0140, -.027), (.0148, -.030),
                             (.0120, -.0295), (.0080, -.020), (0, -.012)], 12, top)
                blob(gold, top + V((0, 0, -.031)), (.0042,) * 3, 8, 4)
                tube(gold, [top + V((0, 0, -.012)), top + V((0, 0, -.031))], .0009, 3)
            else:                                                              # 藍、紫、朱的石榴
                mi = (i // 2) % 3
                tube(pom, [top + V((0, 0, .006)), top + V((0, 0, -.008))], .0018, 4, mi=mi)
                c = top + V((0, 0, -.020))
                lathe(pom, [(0, .0140), (.0080, .0122), (.0135, .0060), (.0150, -.001), (.0128, -.009), (.0070, -.0130),
                            (.0042, -.0140), (.0070, -.0205), (.0030, -.0170), (0, -.0160)], 12, c, mi=mi,
                      rfn=lambda a, h, rr: rr * (1 + (.45 * max(0, cos(6 * a)) - .1 if h < -.018 else .03 * cos(6 * a))))
    mk('foldrobe_g', gold, 'p_gold', k)
    mk('foldrobe_p', pom, ['bluecord', 'purple', 'scarlet'], k)


def join(objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    return objs[0]


def foldephod():
    k = root('foldephod')
    cloth, gold, stone = bmesh.new(), bmesh.new(), bmesh.new()
    r = .031

    def wave(y, drop, side):
        return .010 * (.5 + .5 * sin(y * 38 + side * 1.4))

    f, _ = hung(cloth, .47, .43, r, .39, .008, 20, 30, wave, .07)
    for v in (0, 1):
        tube(gold, [f(i / 20, v) for i in range(21)], .0062, 6)
    for u in (0, 1):
        tube(gold, [f(u, i / 34) for i in range(35)], .0048, 5)
    for s in (-1, 1):                                                          # 兩條肩帶，跨在上面，前面垂下
        g, _ = hung(cloth, .30, .26, r, .054, .007, 2, 24, lambda y, d, side: .011, 0, .012, s * .105)
        for u in (0, 1):
            tube(gold, [g(u, i / 28) for i in range(29)], .0038, 4)
        for v in (0, 1):
            tube(gold, [g(i / 3, v) for i in range(4)], .0042, 4)
        p = V(g(.5, .30 / (.30 + pi * (r) + .26) * .80))
        x = max(p.x, r + .016)
        c = V((x + .006, s * .105, p.z))
        blob(gold, c, (.009, .026, .033), 24, 6)
        tube(gold, [c + V((.006, .0215 * cos(2 * pi * i / 48), .0285 * sin(2 * pi * i / 48))) for i in range(32)], .0034, 5, True)
        blob(stone, c + V((.008, 0, 0)), (.010, .019, .026), 24, 8)
    for s in (-1, 1):                                                          # 腰間同色的帶子垂下來
        def band(u, v, s=s):
            z = -.205 - .405 * v
            x = r + .030 + .006 * sin(v * 8 + s) - .016 * exp(-v * 14)
            y = s * (.175 + .022 * v + .006 * sin(v * 6)) + (u - .5) * .040 * s
            return (x, y, z)

        shell(cloth, band, 2, 14, .006, lambda u, v: (u * .04, v * .405))
        for u in (0, 1):
            tube(gold, [band(u, i / 14) for i in range(15)], .0034, 4)
        tube(gold, [band(i / 2, 1) for i in range(3)], .0048, 5)
        for j in range(5):
            p = V(band((j + .5) / 5, 1))
            tube(gold, [p, p + V((0, 0, -.022))], [.0022, .0012], 4)

    def waist(u, v):                                                           # 束在前面的腰帶
        y = (u - .5) * .40
        return (r + .022 + .010 * (.5 + .5 * sin(y * 38 + 1.4)) * .5, y, -.205 - .040 * v)

    shell(cloth, waist, 24, 2, .008, lambda u, v: (v * .04 + .03, u * .40))
    for v in (0, 1):
        tube(gold, [waist(i / 24, v) for i in range(25)], .0040, 5)
    mk('foldephod_m', cloth, 'ephod', k)
    mk('foldephod_g', gold, 'p_gold', k)
    mk('foldephod_s', stone, 'onyx', k)


# ---------------------------------------------------------------- 胸牌：平放，上緣朝 -x，三行沿 y；原點在底面中心
def torus(bm, c, rx, ry, r, seg=48, sec=6, rot=None, mi=0):
    q = rot or Matrix.Identity(3)
    tube(bm, [V(c) + q @ V((rx * cos(2 * pi * i / seg), ry * sin(2 * pi * i / seg), 0)) for i in range(seg)], r, sec, True, mi)


def breastplate():
    k = root('breastplate')
    bm = bmesh.new()
    shell(bm, lambda u, v: (-.104 + .208 * v, -.104 + .208 * u, .007 + .0012 * sin(u * pi) * sin(v * pi)),
          12, 12, .014, lambda u, v: (u * .208, -v * .208))
    mk('breastplate_m', bm, 'ephod', k)
    gold = bmesh.new()
    e = .1032
    frame = []
    for a, b in (((-e, -e), (-e, e)), ((-e, e), (e, e)), ((e, e), (e, -e)), ((e, -e), (-e, -e))):
        frame += [V((a[0] + (b[0] - a[0]) * i / 12, a[1] + (b[1] - a[1]) * i / 12, .0105)) for i in range(12)]
    tube(gold, frame, .0068, 8, True)
    for x in (-e, e):
        for y in (-e, e):
            blob(gold, (x, y, .0112), (.010, .010, .0082), 16, 6)
    gems = []
    for row in range(4):
        for col in range(3):
            x = -.0705 + row * .047
            y = (col - 1) * .0615
            torus(gold, (x, y, .0165), .0182, .0232, .0036, 28, 4)
            g = bmesh.new()
            rings_ = [(0, .013), (1, .0155), (.99, .0185), (.80, .0225), (.50, .0248), (0, .025)]
            lathe(g, rings_, 16, (x, y, 0),
                  rfn=lambda a, h, rr: rr / sqrt((cos(a) / .0160) ** 2 + (sin(a) / .0210) ** 2))
            gems.append((row * 3 + col, g))
    for s in (-1, 1):                                                          # 上面兩角的短金鍊
        start = V((-e - .006, s * e, .008))
        torus(gold, start, .0085, .0085, .0024, 16, 5)
        pts = [start + V((-.0125 - .0105 * j, s * (.006 * sin(j * .9) - .0022 * j), -.002)) for j in range(4)]
        for j, p in enumerate(pts):
            d = (pts[min(j + 1, 3)] - pts[max(j - 1, 0)]).normalized()
            q = V((1, 0, 0)).rotation_difference(d).to_matrix()
            if j % 2:
                q = q @ Matrix.Rotation(1.15, 3, 'X')
            torus(gold, p + V((0, 0, .002 if j % 2 else 0)), .0085, .0056, .0021, 16, 5, q)
        torus(gold, pts[-1] + V((-.013, -s * .002, .001)), .0075, .0075, .0026, 16, 5)
    mk('breastplate_g', gold, 'p_gold', k)
    for i, g in gems:
        mk(f'breastplate_{i}', g, f'gem{i}', k, smooth=False)


# ---------------------------------------------------------------- 白冠冕和金牌：原點在底面中心，正面 +x
def crownset():
    k = root('crownset')
    bm = bmesh.new()
    turns = 7
    n = 48
    radii = []
    for q in range(turns):
        t = q / (turns - 1)
        z = .0175 + t * .113
        r = .1015 - .040 * t ** 1.7
        tilt = .0125 * sin(q * 2.4 + .5) if q else 0
        rows = []
        for i in range(n):
            a = 2 * pi * i / n
            ux = V((cos(a), sin(a), 0))
            mid = V((0, 0, z + sin(a + q) * tilt)) + ux * r
            rows.append([mid + ux * (.0112 * cos(g) + .0007 * sin(3 * g + a * 2 + q))
                         + V((0, 0, .0205 * sin(g) * (1 if q else .80))) for g in [2 * pi * j / 7 for j in range(7)]])
        vs = [[bm.verts.new(p) for p in row] for row in rows]
        for a_, b_ in zip(vs, vs[1:] + vs[:1]):
            for j in range(7):
                bm.faces.new((a_[j], a_[(j + 1) % 7], b_[(j + 1) % 7], b_[j]))
    lathe(bm, [(0, .006), (.092, .006), (.096, .020), (.093, .060), (.083, .105), (.066, .135), (.052, .153),
               (.033, .165), (0, .170)], 48, wob=.004)
    mk('crownset_m', bm, 'tunic', k, sharp=80)
    gold = bmesh.new()
    PZ, R = .048, .1165
    span = .92

    def plate(u, v):
        a = -span + 2 * span * u
        h = .0195 * (1 - .35 * max(0, abs(2 * u - 1) - .8) / .2)
        return (R * cos(a), R * sin(a), PZ + (2 * v - 1) * h)

    shell(gold, plate, 28, 2, .0036, lambda u, v: (u * .22, v * .04))
    rim = [V(plate(u / 48, .1)) for u in range(1, 48)] + [V(plate(u / 48, .9)) for u in range(47, 0, -1)]
    tube(gold, [V((p.x * (R + .0024) / R, p.y * (R + .0024) / R, p.z)) for p in rim], .0016, 6, True)
    mk('crownset_g', gold, 'p_gold', k)
    cord = bmesh.new()
    pts = []
    for i in range(73):                                                        # 從金牌兩端繞到後面
        a = span - .03 + (2 * pi - 2 * span + .06) * i / 72
        away = clamp(min(i, 72 - i) / 10)
        rr = R + .001 - .0015 * away
        pts.append(V((rr * cos(a), rr * sin(a), PZ)))
    tube(cord, pts, .0048, 6)
    for s in (-1, 1):
        a = s * (span - .06)
        torus(cord, ((R + .0035) * cos(a), (R + .0035) * sin(a), PZ), .0058, .0058, .0024, 24, 8,
              Matrix.Rotation(a, 3, 'Z') @ Matrix.Rotation(pi / 2, 3, 'Y'))
    tube(cord, [(-R + .001, 0, PZ), (-R - .008, .006, PZ - .012), (-R - .006, .013, PZ - .040)], .0042, 8)
    tube(cord, [(-R + .001, 0, PZ), (-R - .008, -.006, PZ - .012), (-R - .005, -.015, PZ - .036)], .0042, 8)
    mk('crownset_s', cord, 'bluecord', k)


# ---------------------------------------------------------------- 膏油角：原點在手握處，口朝 +x 往上 25 度
def oilhorn():
    k = root('oilhorn')
    pitch = math.radians(25)
    X = V((cos(pitch), 0, sin(pitch)))          # 尖 → 口
    Z = V((-sin(pitch), 0, cos(pitch)))         # 彎的方向
    L, RM, GRIP = .34, .030, .60

    def center(t):                              # t：0 尖、1 口
        return X * (L * (t - GRIP)) + Z * (.052 * (1 - t) ** 2 - .052 * (1 - GRIP) ** 2)

    def radius(t):
        return .0036 + (RM - .0036) * t ** .82

    def tangent(t):
        return (center(t + .001) - center(t - .001)).normalized()

    def frame(t):
        d = tangent(t)
        side = V((0, 1, 0))
        return side, d.cross(side).normalized()

    seg = 48
    bm = bmesh.new()
    rows = [[bm.verts.new(center(-.008))]]

    def ring(t, r):
        a, b = frame(t)
        c = center(t)
        return [bm.verts.new(c + (a * cos(2 * pi * j / seg) + b * sin(2 * pi * j / seg)) * r) for j in range(seg)]

    for i in range(31):
        t = i / 30
        rows.append(ring(t, radius(t) * (1 + .030 * max(0, sin(t * 95)) * (1 - t) + .02 * rough((t * 9, 0, 0), 1))))
    for t, r in ((1.0, RM - .0045), (.95, radius(.95) - .0048), (.86, radius(.86) - .0050), (.76, radius(.76) - .0052)):
        rows.append(ring(t, r))
    rows.append([bm.verts.new(center(.73))])
    for a, b in zip(rows, rows[1:]):
        for j in range(seg):
            q = (j + 1) % seg
            if len(a) == 1:
                bm.faces.new((a[0], b[q], b[j]))
            elif len(b) == 1:
                bm.faces.new((a[j], a[q], b[0]))
            else:
                bm.faces.new((a[j], a[q], b[q], b[j]))

    def horncolor(p):
        t = clamp(p.dot(X) / L + GRIP)
        c = mix((.075, .045, .028), (.56, .42, .23), (t - .12) / .6)
        f = 1 + .22 * sin(atan2(p.y, p.dot(Z)) * 9 + rough(p, 30) * 3) + .20 * rough(p, 55)
        return tuple(clamp(x * f) for x in c)

    mk('oilhorn_m', bm, 'p_horn', k, horncolor)
    bm = bmesh.new()

    def collar(t0, t1, r_in, r_out):
        prof = [(t0, r_in(t0)), (t0, r_out(t0) - .0012), (t0 + .004, r_out(t0)), (t1 - .004, r_out(t1)),
                (t1, r_out(t1) - .0012), (t1, r_in(t1))]
        rs = []
        for t, r in prof:
            a, b = frame(t)
            c = center(t)
            rs.append([bm.verts.new(c + (a * cos(2 * pi * j / seg) + b * sin(2 * pi * j / seg)) * r) for j in range(seg)])
        for u, w in zip(rs, rs[1:] + rs[:1]):
            for j in range(seg):
                bm.faces.new((u[j], u[(j + 1) % seg], w[(j + 1) % seg], w[j]))

    collar(.950, 1.012, lambda t: min(radius(t), RM) - .0050, lambda t: min(radius(t), RM) + .0032)
    mk('oilhorn_b', bm, 'p_bronze', k)
    bm = bmesh.new()
    a, b = frame(.945)
    c = center(.945)
    r = radius(.945) - .0042
    top = [c + (a * cos(2 * pi * j / seg) + b * sin(2 * pi * j / seg)) * r for j in range(seg)]
    d = tangent(.945)
    vs = [[bm.verts.new(p) for p in top], [bm.verts.new(p - d * .006) for p in top]]
    for j in range(seg):
        bm.faces.new((vs[0][j], vs[0][(j + 1) % seg], vs[1][(j + 1) % seg], vs[1][j]))
    bm.faces.new(vs[0])
    bm.faces.new(vs[1][::-1])
    mk('oilhorn_o', bm, 'p_oil', k, sharp=30)
    bm = bmesh.new()
    p0 = center(.80) - Z * (radius(.80) + .002)
    p1 = center(.30) - Z * (radius(.30) + .002)
    pts = [p0.lerp(p1, i / 32) - V((0, 0, .085 * sin(pi * i / 32))) + V((0, .012 * sin(2 * pi * i / 32), 0)) for i in range(33)]
    tube(bm, pts, .0036, 6)
    for t in (.80, .30):
        a, b = frame(t)
        tube(bm, [center(t) + (a * cos(2 * pi * j / 48) + b * sin(2 * pi * j / 48)) * (radius(t) + .0022) for j in range(48)], .0030, 4, True)
    mk('oilhorn_s', bm, 'p_leather', k, lambda p: 1 + .3 * rough(p, 130))


def claycolor(p):
    base = mix((.50, .245, .115), (.30, .14, .07), rough(p, 14) * 1.4)
    f = 1 + .08 * sin(p.z * 700) + .10 * rough(p, 95)
    return tuple(clamp(c * f) for c in base)


def oiljar():
    k = root('oiljar')
    bm = bmesh.new()
    lathe(bm, [(0, 0), (.030, 0), (.038, .004), (.052, .022), (.0595, .052), (.060, .072), (.056, .098), (.044, .122),
               (.026, .140), (.0165, .153), (.0150, .172), (.0165, .185), (.0230, .193), (.0245, .197), (.022, .200),
               (.0140, .199), (.0105, .192), (.0098, .170), (.0110, .150), (.022, .135), (.040, .116), (.050, .090),
               (.053, .062), (.045, .028), (.028, .012), (0, .010)], 48, wob=.006)
    hand = [(0, .0135, .178), (0, .036, .184), (0, .055, .172), (0, .061, .150), (0, .056, .128), (0, .044, .113)]
    pts = []
    for i in range(len(hand) - 1):
        a, b, c, d = [V(hand[max(0, min(len(hand) - 1, i + j))]) for j in (-1, 0, 1, 2)]
        for j in range(5):
            t = j / 5
            pts.append(.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t))
    pts.append(V(hand[-1]))
    tube(bm, pts, .0078, 10)
    mk('oiljar_m', bm, 'p_clay', k, claycolor, sharp=75)


def bloodbowl():
    k = root('bloodbowl')
    bm = bmesh.new()
    lathe(bm, [(0, 0), (.034, 0), (.037, .006), (.033, .009), (.052, .018), (.068, .034), (.0765, .052), (.0775, .063),
               (.0800, .066), (.0800, .069), (.0775, .070), (.0735, .069), (.0715, .063), (.0700, .051), (.0625, .036),
               (.048, .024), (.028, .018), (0, .017)], 48, wob=.002)
    for z, r in ((.0555, .0772), (.049, .0752)):
        torus(bm, (0, 0, z), r, r, .0016, 48, 5)
    mk('bloodbowl_m', bm, 'p_bronze', k)
    bm = bmesh.new()
    lathe(bm, [(0, .022), (.040, .022), (.058, .0318), (.0630, .0365), (.0622, .0372), (.056, .0362), (.03, .0360), (0, .0360)], 48)
    mk('bloodbowl_w', bm, 'p_blood', k)


# ---------------------------------------------------------------- 餅
def bread(bm, colors, kind, c, rot, seed, seg=48, nr=8, stab=True):
    """kind：0 無酵餅、1 油餅、2 薄餅。c 是底面中心。colors 收集 (頂點, 顏色)。"""
    R, H = ((.080, .020), (.075, .025), (.095, .006))[kind]
    rnd = random.Random(seed)
    holes = []
    if kind < 2 and stab:
        for frac, count in ((.24, 4), (.50, 7), (.74, 9)):
            off = rnd.random() * 2 * pi
            holes += [(frac * R, off + k * 2 * pi / count) for k in range(count)]
    spots = [(rnd.uniform(-.8, .8) * R, rnd.uniform(-.8, .8) * R, rnd.uniform(.006, .018)) for _ in range(9 if kind != 1 else 6)]
    q = Matrix.Rotation(rot, 3, 'Z')
    c = V(c)

    def curl(x, y):
        if kind != 2:
            return 0
        return .016 * max(0, x / R) ** 2 + .007 * (y / R) ** 2 + .0016 * sin(x * 130 + seed) * sin(y * 110)

    def point(j, i, top):
        a = 2 * pi * i / seg
        t = j / nr
        rr = R * t * (1 + (.030 * sin(3 * a + seed) + .018 * sin(7 * a + seed * 2)) * t)
        x, y = rr * cos(a), rr * sin(a)
        edge = max(0, t - .72) / .28
        if kind == 2:
            h = H * (1 - .35 * edge ** 2)
            z = h if top else 0
            z += curl(x, y)
        else:
            h = H * (1 - .42 * edge ** 2)
            z = h + (.0014 if kind == 0 else .0024) * rough((x + seed, y, 0), 55) if top else H * .20 * edge ** 2
        col = (.70, .46, .20) if kind == 0 else ((.60, .31, .07) if kind == 1 else (.76, .55, .28))
        burn = 0
        for sx, sy, sr in spots:
            d = sqrt((x - sx) ** 2 + (y - sy) ** 2) / sr
            burn = max(burn, clamp(1.3 - d))
        col = mix(col, (.19, .075, .022), burn * (.85 if top else .6))
        col = mix(col, (.34, .15, .045), edge * (.55 if kind != 2 else .35))
        f = 1 + .14 * rough((x + seed * .1, y, z), 120)
        if kind == 1 and top:
            f *= 1 + .22 * max(0, rough((x - seed, y, 1), 45))
        return q @ V((x, y, z)) + c, tuple(clamp(k * f) for k in col)

    def add(p_col):
        v = bm.verts.new(p_col[0])
        colors.append((v, p_col[1]))
        return v

    grids = []
    for top in (True, False):
        g = [[add(point(0, 0, top))]]
        for j in range(1, nr + 1):
            g.append([add(point(j, i, top)) for i in range(seg)])
        grids.append(g)
        for i in range(seg):
            k = (i + 1) % seg
            tri = (g[0][0], g[1][i], g[1][k])
            bm.faces.new(tri if top else tri[::-1])
            for j in range(1, nr):
                quad = (g[j][i], g[j + 1][i], g[j + 1][k], g[j][k])
                bm.faces.new(quad if top else quad[::-1])
    a, b = grids
    for i in range(seg):
        k = (i + 1) % seg
        bm.faces.new((a[nr][i], b[nr][i], b[nr][k], a[nr][k]))
    for hr, ha in holes:                                                      # 戳孔：邊上微微鼓起、中間是深色
        x, y = hr * cos(ha), hr * sin(ha)
        t = hr / R
        z = H * (1 - .42 * (max(0, t - .72) / .28) ** 2) + .0014 * rough((x + seed, y, 0), 55) * (kind == 0) + .0024 * rough((x + seed, y, 0), 55) * (kind == 1)
        ring = []
        for rr, dz, col in ((.0040, -.0006, (.50, .27, .09)), (.0027, .0007, (.32, .16, .05))):
            ring.append([add((q @ V((x + rr * cos(k * pi / 3), y + rr * sin(k * pi / 3), z + dz)) + c, col)) for k in range(6)])
        mid = add((q @ V((x, y, z + .0001)) + c, (.085, .035, .012)))
        under = add((q @ V((x, y, z - .003)) + c, (.3, .15, .05)))
        for k in range(6):
            m = (k + 1) % 6
            bm.faces.new((ring[0][k], ring[0][m], ring[1][m], ring[1][k]))
            bm.faces.new((ring[1][k], ring[1][m], mid))
            bm.faces.new((ring[0][m], ring[0][k], under))


def mkbread(name, bm, colors, parent, rgh=None):
    bm.verts.index_update()
    table = {v.index: col for v, col in colors}
    o = mk(name, bm, 'p_bread', parent, sharp=60)
    for i, d in enumerate(o.data.color_attributes['Color'].data):
        d.color = (*table[i], 1)
    return o


def cakes():
    for kind, seed in ((0, 3), (1, 8), (2, 12)):
        k = root(f'cake{kind}')
        bm = bmesh.new()
        col = []
        bread(bm, col, kind, (0, 0, 0), 0, seed, 48, 7)
        mkbread(f'cake{kind}_m', bm, col, k)


def breadbasket():
    k = root('breadbasket')
    bm = bmesh.new()
    seg, stakes = 72, 24
    zs = [.010 + .0095 * i for i in range(12)]

    def rad(z):
        return .150 + .056 * clamp((z - .006) / .115) ** .7

    def weave(a, h, rr):
        j = int(round((h - .010) / .00475))
        row, gap = (j // 2), j % 2
        s = cos(a * stakes / 2 + pi * row)
        return rr + (-.0015 if gap else .0042 * s + .0012)

    outer = [(0, 0), (.090, 0), (.145, .002)]
    for i in range(23):
        z = .010 + .00475 * i
        outer.append((rad(z), z))
    lathe(bm, outer, seg, rfn=lambda a, h, rr: weave(a, h, rr) if h >= .0099 else rr)
    top = .010 + .00475 * 22
    inner = [(rad(top) - .009, top)] + [(rad(z) - .010, z) for z in (.100, .082, .064)] + [(.150, .052), (.09, .050), (0, .050)]
    lathe(bm, inner, seg)
    # 把外壁和內壁的口緣接起來
    bm.verts.ensure_lookup_table()
    bm.edges.ensure_lookup_table()
    rim = [e for e in bm.edges if e.is_boundary]
    bmesh.ops.bridge_loops(bm, edges=rim)
    for phase in (0, pi):                                                      # 兩股搓在一起的口緣
        pts = []
        for i in range(112):
            a = 2 * pi * i / 112
            tw = a * 26 + phase
            r = .2025 + .0048 * cos(tw)
            pts.append((r * cos(a), r * sin(a), .1182 + .0048 * sin(tw)))
        tube(bm, pts, .0066, 5, True)

    def straw(p):
        a = atan2(p.y, p.x)
        row = int(max(0, p.z - .010) / .0095 + .25)
        s = cos(a * stakes / 2 + pi * row)
        f = .90 + .22 * s + .16 * rough((a * 3, p.z * 60, row), 3) + .10 * rough(p, 130)
        if p.z < .012 or p.x * p.x + p.y * p.y < .140 ** 2:
            f = .85 + .2 * sin(sqrt(p.x * p.x + p.y * p.y) * 420) + .1 * rough(p, 90)
        return f

    mk('breadbasket_m', bm, 'p_straw', k, straw, sharp=55)
    bm = bmesh.new()
    col = []
    n = 0
    for kind, ang, count, step in ((0, 1.75, 4, .0185), (1, 3.85, 3, .0232), (2, 5.95, 4, .0064)):
        for i in range(count):
            d = .083 if kind < 2 else .074
            x = d * cos(ang) + .006 * sin(i * 2.3 + kind)
            y = d * sin(ang) + .006 * cos(i * 1.9 + kind)
            bread(bm, col, kind, (x, y, .0505 + i * step + (.004 if kind == 2 else 0)), i * 1.3 + kind, 30 + n, 24, 6, i == count - 1)
            n += 1
    mkbread('breadbasket_b', bm, col, k)


# ---------------------------------------------------------------- 草蓆：x .75、y 1.8；原點在中心、貼地
def staffmat():
    k = root('staffmat')
    bm = bmesh.new()
    N = 64
    cords = [-.335, -.224, -.112, 0, .112, .224, .335]
    xs = [-.375] + cords + [.375]
    tone = []
    for j in range(N):
        y = -.8902 + j * 1.7804 / (N - 1)
        rnd = .78 + random.random() * .42
        pts, rad = [], []
        for x in xs:
            z = .0118
            for n, c in enumerate(cords):                                      # 草在繩子上下交錯
                if abs(x - c) < .02:
                    z += .0022 * (1 if (n + j) % 2 else -1)
            pts.append((x + (random.uniform(-.006, .006) if abs(x) > .37 else 0), y + .0012 * sin(x * 19 + j), z))
            rad.append(.0098)
        rad[0] = rad[-1] = .0070
        before = len(bm.verts)
        tube(bm, pts, rad, 5)
        tone.append((before, len(bm.verts), rnd))

    def colors(o, tone):
        layer = o.data.color_attributes['Color'].data
        for a, b, f in tone:
            for i in range(a, b):
                p = o.data.vertices[i].co
                g = f * (1 + .14 * rough(p, 90))
                layer[i].color = (*(clamp(c * g) for c in M['p_mat'][0]), 1)

    n = len(bm.verts)
    for i, x in enumerate(cords):
        pts = []
        for j in range(N):
            y = -.8902 + j * 1.7804 / (N - 1)
            z = .0135 + (.0095 * cos(pi * (j + i + 1)))
            pts.append((x, y, max(.004, z)))
        tube(bm, pts, .0046, 3)
    for x in (-.366, .366):
        tube(bm, [(x, -.90 + i * 1.80 / 60, .0105 + .002 * sin(i * 2.1)) for i in range(37)], .0095, 6)
    o = mk('staffmat_m', bm, 'p_mat', k, .46, sharp=60)
    colors(o, tone)


# ---------------------------------------------------------------- 第八天的人（低面數）
def loft(bm, secs, seg, mi=0):
    """secs：(中心, 軸向u, 軸向v) 一串；兩端封住。"""
    rows = []
    for c, u, v in secs:
        rows.append([bm.verts.new(V(c) + V(u) * cos(2 * pi * i / seg) + V(v) * sin(2 * pi * i / seg)) for i in range(seg)])
    for a, b in zip(rows, rows[1:]):
        for i in range(seg):
            bm.faces.new((a[i], a[(i + 1) % seg], b[(i + 1) % seg], b[i]))
    bm.faces.new(rows[0][::-1])
    bm.faces.new(rows[-1])


def ico(bm, c, r, sub=1):
    for v in bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)['verts']:
        v.co = V(c) + V((v.co.x * r[0], v.co.y * r[1], v.co.z * r[2]))


SKIN, ROBE_C, SASH_C = (.50, .30, .17), (.34, .23, .14), (.17, .07, .035)
SCARF_C, BEARD_C = (.56, .45, .29), (.115, .070, .045)


def crowd():
    k = root('crowd')
    h, c, t = bmesh.new(), bmesh.new(), bmesh.new()
    loft(c, [((x, 0, z), (rx, 0, 0), (0, ry, 0)) for x, z, rx, ry in (
        (0, .065, .165, .215), (0, .55, .145, .185), (0, .96, .112, .158), (0, 1.00, .118, .164), (0, 1.04, .112, .158),
        (0, 1.30, .125, .195), (0, 1.42, .100, .205), (0, 1.48, .055, .090))], 14)
    for s in (-1, 1):
        a, b, d = V((0, s * .175, 1.40)), V((0, s * .265, 1.10)), V((.045, s * .275, .83))
        loft(c, [(p, (r, 0, 0), (0, r, r * .25 * s)) for p, r in ((a, .060), (b, .052), (d, .058))], 8)
        ico(h, d + V((.008, 0, -.055)), (.030, .022, .060))
        ico(h, (.045, s * .085, .033), (.105, .048, .033))
        loft(h, [((0, s * .08, z), (.038, 0, 0), (0, .038, 0)) for z in (.04, .12)], 6)
    ico(h, (.008, 0, 1.570), (.092, .085, .108), 2)
    # 鬍子、頭巾
    loft(t, [((x, 0, z), (rx, 0, 0), (0, ry, 0)) for x, z, rx, ry in (
        (.092, 1.385, .012, .018), (.088, 1.44, .030, .045), (.074, 1.50, .040, .068), (.062, 1.535, .034, .070))], 10)
    n_beard = len(t.verts)

    def dome(a_row):
        x, z, rx, ry, open_ = a_row
        row = []
        for i in range(16):
            a = 2 * pi * i / 16
            f = cos(a)
            cut = open_ if f > .55 else 0
            row.append(t.verts.new((x + rx * f * (1 - cut), ry * sin(a) * (1 + .04 * sin(a * 5)), z)))
        return row

    rows = [dome(r) for r in ((-.035, 1.40, .100, .150, .9), (-.022, 1.50, .100, .112, .42), (-.006, 1.575, .112, .104, .34),
                              (.004, 1.625, .110, .102, .10), (.006, 1.665, .092, .090, 0), (.004, 1.690, .058, .056, 0))]
    for a, b in zip(rows, rows[1:]):
        for i in range(16):
            t.faces.new((a[i], a[(i + 1) % 16], b[(i + 1) % 16], b[i]))
    t.faces.new(rows[0][::-1])
    t.faces.new([t.verts.new((.004, 0, 1.70))] + [rows[-1][0], rows[-1][1]])
    top = t.verts[:]  # 頂點
    t.verts.ensure_lookup_table()
    tip = t.verts[-1]
    for i in range(1, 16):
        t.faces.new((tip, rows[-1][i], rows[-1][(i + 1) % 16]))
    mk('crowd_h', h, 'p_wood', k, lambda p: tuple(x * (1 + .08 * rough(p, 25)) for x in SKIN))
    mk('crowd_c', c, 'p_cloth', k, lambda p: SASH_C if .95 < p.z < 1.05 and abs(p.y) < .17 else
       tuple(x * (1 + .10 * sin(atan2(p.y, p.x) * 9) * clamp(1.2 - p.z)) for x in ROBE_C), sharp=55)
    o = mk('crowd_t', t, 'p_scarf', k, sharp=55)
    for i, d in enumerate(o.data.color_attributes['Color'].data):
        col = BEARD_C if i < n_beard else SCARF_C
        if i >= n_beard and abs(o.data.vertices[i].co.z - 1.625) < .012:
            col = (.20, .09, .045)                                             # 頭箍
        d.color = (*col, 1)


def crowdbow():
    k = root('crowdbow')
    h, c, t = bmesh.new(), bmesh.new(), bmesh.new()
    # 背：臀部最高，往前低下去
    loft(c, [((x, 0, z), (-rz * sin(a), 0, rz * cos(a)), (0, ry, 0)) for x, z, rz, ry, a in (
        (-.350, .210, .105, .140, -.35), (-.280, .285, .160, .185, -.15), (-.150, .290, .155, .180, .12),
        (.000, .255, .120, .170, .30), (.150, .225, .105, .195, .15), (.270, .195, .095, .200, .30), (.350, .160, .060, .095, .45))], 14)
    # 大腿、小腿和鋪在地上的袍子
    loft(c, [((x, 0, z), (0, ry, 0), (0, 0, rz)) for x, z, ry, rz in (
        (-.440, .075, .150, .060), (-.340, .125, .205, .122), (-.180, .130, .215, .128), (.000, .090, .195, .090), (.085, .045, .150, .043))], 14)
    for s in (-1, 1):
        a, b, d = V((.265, s * .165, .215)), V((.350, s * .250, .085)), V((.560, s * .150, .040))
        loft(c, [(p, (r, 0, 0), (0, r * .9, r * .5)) for p, r in ((a, .060), (b, .050))], 8)
        loft(c, [(p, (0, r, 0), (0, 0, r * .8)) for p, r in ((b, .050), (d, .040))], 8)
        ico(h, (.625, s * .140, .016), (.085, .036, .016))
        ico(h, (.610, s * .108, .013), (.040, .014, .013))
        ico(h, (-.500, s * .085, .050), (.070, .040, .050))
    ico(h, (.455, 0, .092), (.098, .082, .092), 2)
    for v in h.verts:
        v.co.z = max(0, v.co.z)

    def drape_(u, v):                                                          # 頭巾：從額頭蓋到肩背
        x = .515 - .215 * v
        a = (u - .5) * (3.7 + .5 * v)
        r = .099 + .030 * sin(v * pi * .75) + .022 * v
        zc = .100 + .070 * v
        return (x + .012 * cos(a) - .045 * v * abs(sin(a)), r * 1.04 * sin(a) * (1 + .04 * sin(a * 5) * v), zc + r * cos(a) * (1 + .16 * v))

    shell(t, drape_, 7, 5, .010, lambda u, v: (u * .34, v * .28))
    n_scarf = len(t.verts)
    loft(t, [((x, 0, z), (0, ry, 0), (rz, 0, rz * .4)) for x, z, ry, rz in (
        (.500, .060, .055, .030), (.520, .030, .040, .026), (.535, .008, .018, .008))], 10)
    for v in t.verts:
        v.co.z = max(0, v.co.z)
    mk('crowdbow_h', h, 'p_wood', k, lambda p: tuple(x * (1 + .08 * rough(p, 25)) for x in SKIN))
    mk('crowdbow_c', c, 'p_cloth', k, lambda p: SASH_C if -.04 < p.x < .03 and p.z > .17 else
       tuple(x * (1 + .10 * sin(p.y * 75) * clamp(.3 - p.x)) for x in ROBE_C), sharp=55)
    o = mk('crowdbow_t', t, 'p_scarf', k, sharp=55)
    for i, d in enumerate(o.data.color_attributes['Color'].data):
        d.color = (*(BEARD_C if i >= n_scarf else SCARF_C), 1)


NAMES = ['rack', 'foldtunic', 'foldrobe', 'foldephod', 'breastplate', 'crownset', 'oilhorn', 'oiljar', 'bloodbowl',
         'breadbasket', 'cake0', 'cake1', 'cake2', 'staffmat', 'crowd', 'crowdbow']


def build():
    reset()
    random.seed(23)
    rack(); foldtunic(); foldrobe(); foldephod(); breastplate(); crownset(); oilhorn(); oiljar(); bloodbowl()
    breadbasket(); cakes(); staffmat(); crowd(); crowdbow()
    export('ordination')


def verify():
    """重讀匯出的 glb，逐項核對。"""
    reset()
    bpy.ops.import_scene.gltf(filepath=os.path.join(RAW, 'ordination.glb'))
    bpy.context.view_layer.update()
    total = 0
    for n in NAMES:
        k = bpy.data.objects[n]
        assert k.type == 'EMPTY' and k.location.length < 1e-6, n
        pts, tris, parts = [], 0, []
        for o in sorted(k.children, key=lambda o: o.name):
            o.data.calc_loop_triangles()
            t = len(o.data.loop_triangles)
            tris += t
            assert o.data.uv_layers, o.name
            bm = bmesh.new()
            bm.from_mesh(o.data)
            bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=.00001)   # glb 會在 UV 縫上拆點
            bad = sum(not e.is_manifold for e in bm.edges)
            bm.free()
            pts += [o.matrix_world @ v.co for v in o.data.vertices]
            parts.append(f'{o.name}[{",".join(m.name for m in o.data.materials)}] {t}' + (f' 開口邊{bad}' if bad else ''))
        lo = [min(p[i] for p in pts) for i in range(3)]
        hi = [max(p[i] for p in pts) for i in range(3)]
        print('CHECK', n, 'size', [round(b - a, 3) for a, b in zip(lo, hi)], 'min', [round(a, 3) for a in lo],
              'max', [round(a, 3) for a in hi], 'tris', tris)
        print('PARTS', ' | '.join(parts))
        total += tris
    print('TOTAL', total)
    assert total <= 90000, total


def preview():
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_EEVEE'
    sc.render.resolution_x, sc.render.resolution_y = 640, 480
    sc.render.image_settings.file_format = 'PNG'
    sc.view_settings.view_transform = 'AgX'
    w = sc.world = bpy.data.worlds.new('w')
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (.30, .29, .29, 1)
    w.node_tree.nodes['Background'].inputs[1].default_value = 1.0
    for name, energy, rot in (('sun', 3.0, (.75, .35, .9)), ('fill', 1.0, (1.1, -.2, 2.6))):
        s = bpy.data.objects.new(name, bpy.data.lights.new(name, 'SUN'))
        s.data.energy = energy
        s.rotation_euler = rot
        sc.collection.objects.link(s)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    sc.collection.objects.link(cam)
    sc.camera = cam
    cam.data.type = 'ORTHO'
    cam.data.clip_start = .05
    views = {
        'rack': (1, -.45, .35), 'foldtunic': (.9, -.5, .85), 'foldrobe': (1, -.38, .16), 'foldephod': (1, -.34, .16),
        'breastplate': (.55, -.12, 1), 'crownset': (1, -.45, .35), 'oilhorn': (.85, -1, .7), 'oiljar': (1, -.55, .45),
        'bloodbowl': (.8, -.5, .9), 'breadbasket': (.7, -.4, 1), 'cake0': (.5, -.3, 1), 'cake1': (.5, -.3, 1),
        'cake2': (.8, -.5, .8), 'staffmat': (.6, -.75, 1), 'crowd': (1, -.55, .2), 'crowdbow': (.5, -1, .45)}
    paths = []
    for i, n in enumerate(NAMES):
        k = bpy.data.objects[n]
        for o in sc.objects:
            if o.type == 'MESH':
                o.hide_render = o.parent != k
        pts = [o.matrix_world @ v.co for o in k.children for v in o.data.vertices]
        center = (V([min(p[a] for p in pts) for a in range(3)]) + V([max(p[a] for p in pts) for a in range(3)])) / 2
        d = V(views[n]).normalized()
        rot = (-d).to_track_quat('-Z', 'Y')
        proj = [rot.inverted() @ (p - center) for p in pts]
        mid = [(max(p[a] for p in proj) + min(p[a] for p in proj)) / 2 for a in (0, 1)]
        ex = [max(p[a] for p in proj) - min(p[a] for p in proj) for a in (0, 1)]
        cam.location = center + rot @ V((mid[0], mid[1], 0)) + d * 4
        cam.rotation_euler = rot.to_euler()
        cam.data.ortho_scale = max(ex[0], ex[1] * 4 / 3) * 1.12
        paths.append(shot(cam, 'ordination', i, cam.location.copy(), cam.location - d, 38))
    sheet_image('ordination', paths, 4)


if __name__ == '__main__':
    build()
    verify()
    preview()
