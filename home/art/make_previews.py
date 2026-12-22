# -*- coding: utf-8 -*-
"""首頁點選後才看的兩張立體紙雕小動畫：方舟 ark、環繞會幕 camp。

指令（在專案根目錄、PowerShell）：
  & 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe' --background --factory-startup `
    --python-exit-code 1 --python home/art/make_previews.py -- --out .scratch/popups --mode proof
  proof  只出每個場景的終態 <out>/<名稱>/0018.png
  render 出 0001.png～0018.png（約 1.2 秒，一次播放不循環；壓成 webp 由另一步處理）

類型：示意用的藝術縮圖，不是考據重建。比例、船形、帳棚樣式、旗色、地形都只為辨識。
素材：全部由本腳本以幾何與程式材質生成，沒有外來模型、貼圖或字型；不存 .blend。

折紙規則：每一片都繞自己貼著紙面的鉸鏈立起，起始時向讀者這一側躺（不穿過紙面）。
後排先起、前排後起，後排永遠比前排立得直，片與片才不會互相穿過。
"""
import argparse
import math
import os
import shutil
import sys

import bpy
from mathutils import Vector

FRAMES = 18
START_ANGLE = math.radians(72)  # 首幀仍看得出輪廓
FOLD_TIME = 0.42                # 單片立起所占的時間比例
MAX_DELAY = 0.35                # 最前排的起步時間；合計 0.77，末幾格靜止

MATS = {}
HINGES = []  # (empty, 軸 0=X 1=Y, 方向, 起步時間)


# ---------- 材質 ----------
def linear(hex_color):
    def channel(v):
        return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    return tuple(channel(int(hex_color[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (1.0,)


def mat(hex_color, metal=0.0, rough=0.82):
    key = (hex_color, metal, rough)
    if key not in MATS:
        m = bpy.data.materials.new("paper_" + hex_color)
        m.use_nodes = True
        nodes, links = m.node_tree.nodes, m.node_tree.links
        bsdf = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
        bsdf.inputs["Base Color"].default_value = linear(hex_color)
        bsdf.inputs["Roughness"].default_value = rough
        bsdf.inputs["Metallic"].default_value = metal
        if "Specular IOR Level" in bsdf.inputs:
            bsdf.inputs["Specular IOR Level"].default_value = 0.2
        # 很淡的紙紋
        geo = nodes.new("ShaderNodeNewGeometry")
        noise = nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = 28.0
        bump = nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = 0.18
        bump.inputs["Distance"].default_value = 0.03
        links.new(geo.outputs["Position"], noise.inputs["Vector"])
        links.new(noise.outputs[0], bump.inputs["Height"])
        links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
        MATS[key] = m
    return MATS[key]


def gold():
    return mat("D5A845", metal=0.45, rough=0.4)


# ---------- 幾何 ----------
def link(obj, parent):
    bpy.context.scene.collection.objects.link(obj)
    if parent is not None:
        obj.parent = parent  # 座標即鉸鏈的局部座標
    return obj


def mesh(verts, faces, material, parent=None):
    data = bpy.data.meshes.new("m")
    data.from_pydata(verts, [], faces)
    data.update()
    data.materials.append(material)
    return link(bpy.data.objects.new("m", data), parent)


def prism(profile, axis, a, b, material, parent=None):
    """把凸多邊形沿 X 或 Y 擠出。axis='y' 時 profile 是 (x,z)；'x' 時是 (y,z)。"""
    n = len(profile)
    verts = []
    for t in (a, b):
        for p, z in profile:
            verts.append((p, t, z) if axis == "y" else (t, p, z))
    faces = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))]
    faces += [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    return mesh(verts, faces, material, parent)


def box(x0, x1, y0, y1, z0, z1, material, parent=None):
    return prism([(x0, z0), (x1, z0), (x1, z1), (x0, z1)], "y", y0, y1, material, parent)


def line(points, radius, material, parent=None):
    data = bpy.data.curves.new("c", "CURVE")
    data.dimensions = "3D"
    data.bevel_depth = radius
    data.bevel_resolution = 1
    data.use_fill_caps = True
    spline = data.splines.new("POLY")
    spline.points.add(len(points) - 1)
    for i, p in enumerate(points):
        spline.points[i].co = (p[0], p[1], p[2], 1.0)
    data.materials.append(material)
    return link(bpy.data.objects.new("c", data), parent)


def ridge(xs, tops, thickness, material, parent):
    """波浪與山的直立剪影：底邊貼紙面，上緣依 tops。"""
    n = len(xs)
    verts = []
    for y in (0.0, thickness):
        verts += [(x, y, 0.0) for x in xs]
        verts += [(x, y, z) for x, z in zip(xs, tops)]
    back = 2 * n
    faces = []
    for i in range(n - 1):
        faces.append((i, i + 1, n + i + 1, n + i))
        faces.append((back + i + 1, back + i, back + n + i, back + n + i + 1))
        faces.append((n + i, n + i + 1, back + n + i + 1, back + n + i))
        faces.append((i + 1, i, back + i, back + i + 1))
    faces.append((0, n, back + n, back))
    faces.append((n - 1, back + n - 1, back + 2 * n - 1, 2 * n - 1))
    return mesh(verts, faces, material, parent)


def hinge(y, delay, x=0.0, z=0.012, axis=0, sign=1):
    e = bpy.data.objects.new("hinge", None)
    e.location = (x, y, z)
    link(e, None)
    HINGES.append((e, axis, sign, delay))
    return e


def delay_for(y, back, front):
    return MAX_DELAY * min(1.0, max(0.0, (back - y) / (back - front)))


# ---------- 共用紙頁 ----------
def page(x, y0, y1, ground):
    box(-x - .22, x + .22, y0 - .22, y1 + .22, -.34, -.25, gold())
    box(-x - .16, x + .16, y0 - .16, y1 + .16, -.25, -.15, mat("E9DCBC"))
    box(-x - .07, x + .07, y0 - .07, y1 + .07, -.15, -.09, gold())
    box(-x, x, y0, y1, -.09, 0.0, mat(ground))
    inset = .13
    line([(-x + inset, y0 + inset, .006), (x - inset, y0 + inset, .006),
          (x - inset, y1 - inset, .006), (-x + inset, y1 - inset, .006),
          (-x + inset, y0 + inset, .006)], .012, gold())


# ---------- 方舟 ----------
def wave(y, half, height, length, phase, color, delay):
    h = hinge(y, delay)
    n = 130
    xs = [-half + 2 * half * i / (n - 1) for i in range(n)]

    def top(x):
        s = abs(math.sin(math.pi * (x / length + phase)))
        return height * (.58 + .42 * (1 - s) ** 1.7)

    tops = [top(x) for x in xs]
    ridge(xs, tops, .07, mat(color), h)
    line([(x, -.012, z) for x, z in zip(xs, tops)], .018, gold(), h)
    line([(x, -.01, z - .065) for x, z in zip(xs, tops)], .022, mat("F4EBD3"), h)
    for level, c in ((.62, "8FC0BC"), (.34, "D5A845")):
        line([(x, -.008, z * level) for x, z in zip(xs, tops)], .009, mat(c), h)
    # 浪頭的捲紋
    k = math.ceil(-half / length + phase)
    while (k - phase) * length < half:
        cx = (k - phase) * length
        if abs(cx) < half - .3:
            pts = []
            for i in range(30):
                t = i / 29
                a = math.pi * .5 - t * math.pi * 2.6
                r = .17 * (1 - .78 * t)
                pts.append((cx + .1 + r * math.cos(a), -.025, height - .2 + r * math.sin(a)))
            line(pts, .022, mat("F4EBD3"), h)
        k += 1


def build_ark():
    page(5.0, -2.45, 2.55, "EFE4C8")
    back, front = 1.95, -1.6
    wave(1.95, 4.75, 1.55, 2.3, .15, "78A7A8", delay_for(1.95, back, front))
    wave(1.28, 4.85, 1.12, 1.75, .62, "3F7F86", delay_for(1.28, back, front))

    h = hinge(0.0, delay_for(0.0, back, front))
    wood, dark, light = mat("A66D35"), mat("5E3A20"), mat("C58E4B")
    # 長箱形船身
    prism([(-2.75, 0), (2.75, 0), (3.0, 1.02), (-3.0, 1.02)], "y", .05, .95, wood, h)
    for z in (.2, .4, .6, .8):
        e = 2.75 + .25 * z / 1.02 - .02
        line([(-e, .035, z), (e, .035, z)], .012, dark, h)
    for i in range(-5, 6):
        line([(i * .5, .025, .04), (i * .52, .025, .98)], .022, light, h)
    box(-3.06, 3.06, .0, 1.0, 1.0, 1.1, dark, h)
    line([(-3.06, -.005, 1.1), (3.06, -.005, 1.1)], .022, gold(), h)
    # 上層與窗
    box(-2.3, 2.3, .14, .86, 1.1, 1.58, light, h)
    for i in range(-4, 5):
        x = i * .49
        box(x - .11, x + .11, .105, .14, 1.23, 1.46, mat("2F251D"), h)
        line([(x - .13, .095, 1.47), (x + .13, .095, 1.47)], .016, gold(), h)
    # 側門
    box(.5, .98, .015, .05, .08, .8, dark, h)
    line([(.5, .005, .08), (.5, .005, .8), (.98, .005, .8), (.98, .005, .08)], .018, gold(), h)
    # 長屋頂與瓦線
    prism([(.01, 1.55), (.99, 1.55), (.5, 2.08)], "x", -2.58, 2.58, mat("7E4A28"), h)
    for t in (.25, .5, .75):
        line([(-2.57, .01 + .49 * t - .012, 1.55 + .53 * t + .012),
              (2.57, .01 + .49 * t - .012, 1.55 + .53 * t + .012)], .012, light, h)
    for i in range(-9, 10):
        line([(i * .27, -.005, 1.56), (i * .27, .485, 2.09)], .008, dark, h)
    line([(-2.6, .5, 2.09), (2.6, .5, 2.09)], .034, gold(), h)
    line([(-2.58, .0, 1.55), (2.58, .0, 1.55)], .022, gold(), h)

    wave(-.42, 4.85, .57, 1.45, .1, "24636E", delay_for(-.42, back, front))
    wave(-1.0, 4.75, .46, 1.9, .55, "4F9392", delay_for(-1.0, back, front))
    wave(-1.6, 4.65, .34, 1.3, .3, "1F5260", delay_for(-1.6, back, front))


# ---------- 環繞會幕 ----------
def mountains(y, height, peaks, color, delay):
    h = hinge(y, delay)
    n = 90
    xs = [-4.75 + 9.5 * i / (n - 1) for i in range(n)]
    tops = []
    for x in xs:
        z = max(p * height * max(0.0, 1 - abs(x - c) / w) for c, w, p in peaks)
        tops.append(height * .22 + z * .78)
    ridge(xs, tops, .07, mat(color), h)
    line([(x, -.012, z) for x, z in zip(xs, tops)], .018, gold(), h)
    line([(x, -.01, z * .62) for x, z in zip(xs, tops)], .01, mat("F0DCA8"), h)


def tent(x, y, color, back, front):
    h = hinge(y - .2, delay_for(y - .2, back, front), x=x)
    w, d, top = .25, .4, .4
    prism([(-w, 0), (w, 0), (0, top)], "y", 0, d, mat(color), h)
    prism([(-.085, 0), (.085, 0), (0, .24)], "y", -.012, 0, mat("493528"), h)
    line([(-w, -.016, .008), (0, -.016, top), (w, -.016, .008)], .017, mat("FFF4D8"), h)
    line([(0, -.015, top + .008), (0, d, top + .008)], .019, gold(), h)


def banner(x, y, color, back, front):
    h = hinge(y, delay_for(y, back, front), x=x)
    line([(0, 0, 0), (0, 0, .72)], .022, gold(), h)
    prism([(.02, .46), (.36, .49), (.28, .59), (.36, .69), (.02, .69)],
          "y", -.01, .025, mat(color), h)


def wall_x(y, delay):
    """前後帷幕（沿 X）。"""
    h = hinge(y, delay)
    box(-1.45, 1.45, 0, .05, 0, .36, mat("FBF6E8"), h)
    line([(-1.45, -.008, .37), (1.45, -.008, .37)], .016, gold(), h)
    for i in range(11):
        x = -1.45 + i * .29
        line([(x, -.018, 0), (x, -.018, .42)], .016, mat("A9773F", .35, .45), h)


def wall_y(x, delay, gate):
    """兩側帷幕（沿 Y），向外側躺平後立起；東側（右）中間留門。"""
    sign = 1 if x > 0 else -1
    h = hinge(0, delay, x=x, axis=1, sign=sign)
    spans = [(-.76, -.3), (.3, .76)] if gate else [(-.76, .76)]
    for a, b in spans:
        box(-.025, .025, a, b, 0, .36, mat("FBF6E8"), h)
        line([(0, a, .37), (0, b, .37)], .016, gold(), h)
    if gate:
        for i, c in enumerate(("376A9B", "765078", "A5443C", "376A9B")):
            box(-.02, .02, -.3 + i * .15, -.15 + i * .15, 0, .29, mat(c), h)
    for y in (-.76, -.3, .3, .76):
        line([(0, y, 0), (0, y, .43)], .02, mat("A9773F", .35, .45), h)


def build_camp():
    page(5.0, -2.75, 3.15, "E8D4A8")
    back, front = 2.95, -2.3
    mountains(2.95, 1.25, [(-3.1, 2.3, .85), (.4, 2.8, 1.0), (3.5, 2.0, .8)],
              "C69A58", delay_for(2.95, back, front))
    mountains(2.52, .78, [(-4.0, 1.8, .9), (-1.2, 2.2, .75), (2.0, 2.5, 1.0)],
              "B57C3F", delay_for(2.52, back, front))

    # 四方各三組：每組坐在自己的紙墊上，組與組之間留空
    camps = {"north": "668083", "south": "A75843", "east": "C39337", "west": "647B54"}

    def mat_pad(x0, x1, y0, y1):
        box(x0 - .025, x1 + .025, y0 - .025, y1 + .025, 0, .004, gold())
        box(x0, x1, y0, y1, .001, .008, mat("F3E7C9"))

    for cx in (-2.35, 0.0, 2.35):
        for side, rows, pole_y in (("north", (1.2, 1.76), 1.5), ("south", (-1.35, -1.93), -1.63)):
            mat_pad(cx - .76, cx + .76, rows[1 if side == "south" else 0] - .25,
                    rows[0 if side == "south" else 1] + .25)
            for y in rows:
                for dx in (-.3, .3):
                    tent(cx + dx, y, camps[side], back, front)
            banner(cx - .7, pole_y, camps[side], back, front)
    for side, s in (("east", 1), ("west", -1)):
        for y in (.68, 0.0, -.68):
            mat_pad(min(s * 2.1, s * 4.5), max(s * 2.1, s * 4.5), y - .27, y + .27)
            for x in (2.4, 2.98, 3.56):
                tent(s * x, y, camps[side], back, front)
            banner(s * 4.03, y, camps[side], back, front)

    # 院子與會幕
    box(-1.55, 1.55, -.86, .86, 0, .005, gold())
    box(-1.51, 1.51, -.82, .82, .001, .009, mat("D9BC85"))
    wall_x(.76, delay_for(.76, back, front))
    wall_y(-1.47, delay_for(0, back, front), False)
    wall_y(1.47, delay_for(0, back, front), True)

    h = hinge(-.3, delay_for(-.3, back, front), x=-.42)
    box(-.72, .72, 0, .56, 0, .48, mat("B98A45", .3, .5), h)
    prism([(-.05, .46), (.61, .46), (.28, .78)], "x", -.77, .77, mat("8E3F30"), h)
    for x in (-.77, -.38, 0, .38, .77):
        line([(x, -.06, .465), (x, .28, .79), (x, .62, .465)], .014, mat("C77B52"), h)
    line([(-.78, .28, .795), (.78, .28, .795)], .026, gold(), h)
    line([(-.77, -.06, .46), (.77, -.06, .46)], .019, gold(), h)
    for i in range(7):
        x = -.66 + i * .22
        line([(x, -.012, .02), (x, -.012, .45)], .014, gold(), h)

    # 院中的祭壇
    a = hinge(-.17, delay_for(-.17, back, front), x=.88)
    box(-.17, .17, 0, .34, 0, .22, mat("A56A38", .35, .45), a)
    for x in (-.15, .15):
        for y in (.02, .32):
            line([(x, y, .2), (x, y, .31)], .025, gold(), a)

    wall_x(-.81, delay_for(-.81, back, front))


# ---------- 燈光、動作、相機 ----------
def setup_scene():
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    HINGES.clear()
    scene = bpy.context.scene

    world = bpy.data.worlds.new("ivory")
    scene.world = world
    world.use_nodes = True
    nodes, links = world.node_tree.nodes, world.node_tree.links
    nodes.clear()
    # 鏡頭看到暖象牙底色；照到物體的環境光另外壓低
    path = nodes.new("ShaderNodeLightPath")
    ambient = nodes.new("ShaderNodeBackground")
    ambient.inputs["Color"].default_value = linear("FFF3DF")
    ambient.inputs["Strength"].default_value = 0.56
    backdrop = nodes.new("ShaderNodeBackground")
    backdrop.inputs["Color"].default_value = linear("F6EEDB")
    mix = nodes.new("ShaderNodeMixShader")
    out = nodes.new("ShaderNodeOutputWorld")
    links.new(path.outputs["Is Camera Ray"], mix.inputs[0])
    links.new(ambient.outputs[0], mix.inputs[1])
    links.new(backdrop.outputs[0], mix.inputs[2])
    links.new(mix.outputs[0], out.inputs["Surface"])

    sun = bpy.data.lights.new("key", "SUN")
    sun.energy = 2.3
    sun.color = (1.0, .91, .78)
    sun.angle = math.radians(16)  # 柔和接觸陰影
    lamp = link(bpy.data.objects.new("key", sun), None)
    lamp.rotation_euler = (math.radians(38), math.radians(-32), 0)

    r = scene.render
    r.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 32
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.use_denoising = False
    scene.cycles.max_bounces = 3
    scene.cycles.seed = 7
    r.resolution_x, r.resolution_y, r.resolution_percentage = 640, 320, 100
    r.image_settings.file_format = "PNG"
    r.image_settings.color_mode = "RGB"
    r.use_persistent_data = True
    scene.view_settings.view_transform = "Standard"


def pose(frame):
    progress = (frame - 1) / (FRAMES - 1)
    angles = []
    for empty, axis, sign, delay in HINGES:
        t = min(1.0, max(0.0, (progress - delay) / FOLD_TIME))
        angle = sign * START_ANGLE * (1 - t) ** 3
        rotation = [0.0, 0.0, 0.0]
        rotation[axis] = angle
        empty.rotation_euler = rotation
        angles.append(angle)
    bpy.context.view_layer.update()
    return tuple(angles)


def fit_camera(elevation):
    """以首末兩個姿態的外框取景：主體占滿、又不被切掉。"""
    e = math.radians(elevation)
    up = Vector((0, math.sin(e), math.cos(e)))
    forward = Vector((0, math.cos(e), -math.sin(e)))
    us, vs = [], []
    for frame in (1, FRAMES):
        pose(frame)
        for obj in bpy.context.scene.collection.objects:
            if obj.type in {"MESH", "CURVE"}:
                for corner in obj.bound_box:
                    p = obj.matrix_world @ Vector(corner)
                    us.append(p.x)
                    vs.append(p.dot(up))
    cam = bpy.data.cameras.new("cam")
    cam.type = "ORTHO"
    cam.sensor_fit = "HORIZONTAL"
    cam.ortho_scale = max(max(us) - min(us), 2 * (max(vs) - min(vs))) * 1.035
    obj = link(bpy.data.objects.new("cam", cam), None)
    center = Vector(((max(us) + min(us)) / 2, 0, 0)) + up * ((max(vs) + min(vs)) / 2)
    obj.location = center - forward * 30
    obj.rotation_euler = (math.radians(90 - elevation), 0, 0)
    bpy.context.scene.camera = obj


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", required=True)
    parser.add_argument("--mode", choices=("proof", "render"), default="proof")
    args = parser.parse_args(argv)

    for name, build, elevation in (("ark", build_ark, 21), ("camp", build_camp, 43)):
        setup_scene()
        MATS.clear()
        build()
        fit_camera(elevation)
        folder = os.path.join(os.path.abspath(args.out), name)
        os.makedirs(folder, exist_ok=True)
        previous_pose, previous_file = None, None
        frames = [FRAMES] if args.mode == "proof" else range(1, FRAMES + 1)
        for frame in frames:
            current = pose(frame)
            target = os.path.join(folder, f"{frame:04d}.png")
            if current == previous_pose:
                shutil.copyfile(previous_file, target)  # 靜止格不重算
            else:
                bpy.context.scene.render.filepath = target
                bpy.ops.render.render(write_still=True)
            previous_pose, previous_file = current, target
            print(f"[popup] {name} {frame}/{FRAMES} -> {target}", flush=True)


if __name__ == "__main__":
    main()
