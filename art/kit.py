"""One bench for every picture on both sites: the same camera helpers, light and materials.

Run a scene file with Blender 5:
  blender -b --factory-startup -P art/room.py -- OUT_FOLDER [name=value ...]

Values any scene takes: samples=, scale= (size of the picture), eye=x,y,z to=x,y,z lens= (another
camera), exposure=, name= (file name), lang=en|ko (what the papers are written in), paper.<name>.png=PATH (other words on that sheet).

Units are about 30 cm. x goes right, y goes away from the viewer, z goes up.
"""
import math
import random
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

HERE = Path(__file__).resolve().parent
_args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = Path(_args[0]) if _args else HERE / "out"
OPT = dict(one.split("=", 1) for one in _args[1:])

LANG = OPT.get("lang", "en")  # the language on the papers


def lin(h):
    v = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in v] + [1]


# ---------------------------------------------------------------- materials
_made = {}


def _new(key):
    m = bpy.data.materials.new(str(key)[:60])
    m.use_nodes = True
    n = m.node_tree.nodes
    return m, n, m.node_tree.links, n["Principled BSDF"]


def _noise(n, l, scale, stretch, detail=8, offset=False):
    """Noise in the object's own coordinates; with offset, each object gets its own piece."""
    tc, mp, no = n.new("ShaderNodeTexCoord"), n.new("ShaderNodeMapping"), n.new("ShaderNodeTexNoise")
    mp.inputs["Scale"].default_value = stretch
    no.inputs["Scale"].default_value = scale
    no.inputs["Detail"].default_value = detail
    l.new(tc.outputs["Object"], mp.inputs[0])
    if offset:
        info, mul = n.new("ShaderNodeObjectInfo"), n.new("ShaderNodeVectorMath")
        mul.operation = "SCALE"
        mul.inputs[0].default_value = (37, 53, 71)
        l.new(info.outputs["Random"], mul.inputs["Scale"])
        l.new(mul.outputs[0], mp.inputs["Location"])
    l.new(mp.outputs[0], no.inputs["Vector"])
    return no


def mat(color, rough=.6, sss=.0, coat=.0, metal=.0, glow=0, grain=0, scale=60, stretch=(1, 1, 1), sheen=0, through=0):
    """grain: 0..1 surface tooth. sheen: cloth fuzz. through: light passing a thin sheet."""
    key = (color, rough, sss, coat, metal, glow, grain, scale, stretch, sheen, through)
    if key in _made:
        return _made[key]
    m, n, l, b = _new(key)
    c = lin(color)
    for name, v in (("Base Color", c), ("Roughness", rough), ("Subsurface Weight", sss), ("Coat Weight", coat), ("Metallic", metal), ("Sheen Weight", sheen)):
        b.inputs[name].default_value = v
    if sss:
        b.inputs["Subsurface Scale"].default_value = .12
    if glow:
        b.inputs["Emission Color"].default_value = c
        b.inputs["Emission Strength"].default_value = glow
    if grain:
        no = _noise(n, l, scale, stretch)
        bu = n.new("ShaderNodeBump")
        bu.inputs["Strength"].default_value = grain * .5
        bu.inputs["Distance"].default_value = .02
        l.new(no.outputs["Fac"], bu.inputs["Height"])
        l.new(bu.outputs[0], b.inputs["Normal"])
        mx = n.new("ShaderNodeMix")
        mx.data_type = "RGBA"
        mx.inputs["A"].default_value = [x * (1 - .28 * grain) for x in c[:3]] + [1]
        mx.inputs["B"].default_value = [min(1, x * (1 + .12 * grain)) for x in c[:3]] + [1]
        l.new(no.outputs["Fac"], mx.inputs["Factor"])
        l.new(mx.outputs["Result"], b.inputs["Base Color"])
    if through:
        _let_through(n, l, b, through, c)
    _made[key] = m
    return m


def _let_through(n, l, b, amount, c):
    tr, mx = n.new("ShaderNodeBsdfTranslucent"), n.new("ShaderNodeMixShader")
    tr.inputs[0].default_value = c
    mx.inputs[0].default_value = amount
    out = n["Material Output"]
    l.new(b.outputs[0], mx.inputs[1])
    l.new(tr.outputs[0], mx.inputs[2])
    l.new(mx.outputs[0], out.inputs[0])


def wood(light, dark, along="x", scale=1.0, rough=.5):
    """Planed wood: long grain, a few darker rings, and each board cut from another place."""
    key = ("wood", light, dark, along, scale, rough)
    if key in _made:
        return _made[key]
    m, n, l, b = _new(key)
    long = {"x": (.22, 3.2, 3.2), "y": (3.2, .22, 3.2), "z": (3.2, 3.2, .22)}[along]
    broad = _noise(n, l, 1.6 * scale, long, 4, True)
    fine = _noise(n, l, 16 * scale, long, 10, True)
    ramp = n.new("ShaderNodeValToRGB")
    a, z = lin(light), lin(dark)
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = .36, .68
    ramp.color_ramp.elements[0].color, ramp.color_ramp.elements[1].color = a, z
    ring = n.new("ShaderNodeMath")
    ring.operation = "PINGPONG"
    ring.inputs[1].default_value = .105
    l.new(broad.outputs["Fac"], ring.inputs[0])
    mix = n.new("ShaderNodeMath")
    mix.operation = "MULTIPLY_ADD"
    mix.inputs[1].default_value = 2.4
    l.new(ring.outputs[0], mix.inputs[0])
    half = n.new("ShaderNodeMath")
    half.operation = "MULTIPLY"
    half.inputs[1].default_value = .72
    l.new(fine.outputs["Fac"], half.inputs[0])
    l.new(half.outputs[0], mix.inputs[2])
    l.new(mix.outputs[0], ramp.inputs[0])
    l.new(ramp.outputs[0], b.inputs["Base Color"])
    bu = n.new("ShaderNodeBump")
    bu.inputs["Strength"].default_value = .22
    bu.inputs["Distance"].default_value = .02
    l.new(fine.outputs["Fac"], bu.inputs["Height"])
    l.new(bu.outputs[0], b.inputs["Normal"])
    b.inputs["Roughness"].default_value = rough
    _made[key] = m
    return m


def printed(name, rough=.75, glow=0, through=0):
    """A sheet with something written or shown on it, from art/textures/out."""
    key = ("printed", str(name), rough, glow, through)
    if key in _made:
        return _made[key]
    m, n, l, b = _new(key)
    t = n.new("ShaderNodeTexImage")
    name = OPT.get(f"paper.{name}", name)
    path = Path(name) if Path(name).is_absolute() else OUT / "textures" / LANG / name
    t.image = bpy.data.images.load(str(path))
    b.inputs["Roughness"].default_value = rough
    l.new(t.outputs["Color"], b.inputs["Base Color"])
    if glow:
        l.new(t.outputs["Color"], b.inputs["Emission Color"])
        b.inputs["Emission Strength"].default_value = glow
        m["glow"] = True
    if through:
        tr, mx = n.new("ShaderNodeBsdfTranslucent"), n.new("ShaderNodeMixShader")
        l.new(t.outputs["Color"], tr.inputs[0])
        mx.inputs[0].default_value = through
        l.new(b.outputs[0], mx.inputs[1])
        l.new(tr.outputs[0], mx.inputs[2])
        l.new(mx.outputs[0], n["Material Output"].inputs[0])
    _made[key] = m
    return m


def knit(color):
    """Wool: a small bumpy weave with fuzz."""
    key = ("knit", color)
    if key in _made:
        return _made[key]
    m, n, l, b = _new(key)
    c = lin(color)
    tc, vo = n.new("ShaderNodeTexCoord"), n.new("ShaderNodeTexVoronoi")
    vo.inputs["Scale"].default_value = 26
    vo.inputs["Randomness"].default_value = .35
    l.new(tc.outputs["Object"], vo.inputs["Vector"])
    bu = n.new("ShaderNodeBump")
    bu.invert = True
    bu.inputs["Strength"].default_value = .55
    bu.inputs["Distance"].default_value = .03
    l.new(vo.outputs["Distance"], bu.inputs["Height"])
    l.new(bu.outputs[0], b.inputs["Normal"])
    b.inputs["Base Color"].default_value = c
    b.inputs["Roughness"].default_value = .95
    b.inputs["Sheen Weight"].default_value = .5
    _made[key] = m
    return m


# ---------------------------------------------------------------- shapes
def _fin(o, m, smooth=True):
    o.data.materials.clear()
    o.data.materials.append(m)
    if smooth and o.type == "MESH":
        o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons))
    return o


def mesh(name, verts, faces, m, smooth=False, uvs=None):
    d = bpy.data.meshes.new(name)
    d.from_pydata(verts, [], faces)
    o = bpy.data.objects.new(name, d)
    bpy.context.collection.objects.link(o)
    if uvs:
        layer = d.uv_layers.new()
        for loop in d.loops:
            layer.data[loop.index].uv = uvs[loop.vertex_index]
    return _fin(o, m, smooth)


def box(p, s, m, bevel=.03, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(location=p, rotation=rot)
    o = bpy.context.object
    o.scale = [v / 2 for v in s]
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    b = o.modifiers.new("b", "BEVEL")
    b.width = min(bevel, min(s) * .49)
    b.segments = 4
    return _fin(o, m)


def sheet(w, h, m, curl=.04, thick=.008, seed=0, at=(0, 0, 0), rot=(0, 0, 0)):
    """One sheet of paper, w by h, lying down, its corners a little lifted. It has UVs."""
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=30, y_subdivisions=30, size=1)
    o = bpy.context.object
    for v in o.data.vertices:
        x, y = v.co.x, v.co.y
        wave = abs(2 * x) ** 3 * .55 * (1 + .6 * math.sin(seed * 1.7 + 3 * y)) + abs(2 * y) ** 3 * .45 * (1 + .6 * math.sin(seed + 3 * x))
        v.co = (x * w, y * h, curl * wave)
    q = o.modifiers.new("s", "SOLIDIFY")
    q.thickness = thick
    o.location, o.rotation_euler = at, rot
    return _fin(o, m)


def ball(p, s, m, seg=64):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, location=p)
    o = bpy.context.object
    o.scale = s if hasattr(s, "__len__") else (s,) * 3
    return _fin(o, m)


def limbs(chains, m, voxel=.03, smooth=10):
    """One soft body from chains of [(point, radius), ...]. A radius may be (x, y, z)."""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=1)
    one = bpy.context.object
    base, tris = [v.co.copy() for v in one.data.vertices], [tuple(q.vertices) for q in one.data.polygons]
    bpy.data.objects.remove(one)
    verts, faces = [], []
    for chain in chains:
        balls = []
        for (p, r), (q, s) in zip(chain, chain[1:] or chain):
            r, s = (Vector(v if hasattr(v, "__len__") else (v,) * 3) for v in (r, s))
            p, q = Vector(p), Vector(q)
            n = max(1, int((q - p).length / (min(*r, *s) * .4)))
            balls += [(p.lerp(q, i / n), r.lerp(s, i / n)) for i in range(n + 1)]
        for at, r in balls:
            start = len(verts)
            verts += [(at.x + v.x * r.x, at.y + v.y * r.y, at.z + v.z * r.z) for v in base]
            faces += [tuple(start + i for i in t) for t in tris]
    o = mesh("limbs", verts, faces, m, True)
    a = o.modifiers.new("r", "REMESH")
    a.mode, a.voxel_size, a.use_smooth_shade = "VOXEL", voxel, True
    b = o.modifiers.new("s", "SMOOTH")
    b.factor, b.iterations = .5, smooth
    return o


def cyl(p, r, h, m, rot=(0, 0, 0), bevel=.02, r2=None, sides=64):
    bpy.ops.mesh.primitive_cone_add(vertices=sides, radius1=r, radius2=r if r2 is None else r2, depth=h, location=p, rotation=rot)
    o = bpy.context.object
    b = o.modifiers.new("b", "BEVEL")
    b.width = bevel
    b.segments = 4
    b.limit_method = "ANGLE"
    return _fin(o, m, sides > 12)


def lathe(profile, m, at=(0, 0, 0), sides=64, squash=(1, 1)):
    """Turn a profile [(radius, z), ...] round the z axis, as on a lathe or a wheel."""
    pts = _smooth(profile)
    verts = [(r * math.cos(2 * math.pi * k / sides) * squash[0], r * math.sin(2 * math.pi * k / sides) * squash[1], z) for r, z in pts for k in range(sides)]
    faces = [(i * sides + k, i * sides + (k + 1) % sides, (i + 1) * sides + (k + 1) % sides, (i + 1) * sides + k) for i in range(len(pts) - 1) for k in range(sides)]
    o = mesh("lathe", verts, faces, m, True)
    o.location = at
    return o


def _smooth(profile, steps=8):
    """Catmull-Rom through the points; a point given twice stays a sharp corner."""
    out = []
    p = [profile[0], *profile, profile[-1]]
    for i in range(1, len(p) - 2):
        a, b, c, d = p[i - 1:i + 3]
        for k in range(steps):
            t = k / steps
            out.append(tuple(.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3) for j in (0, 1)))
    out.append(profile[-1])
    return [(max(r, .0005), z) for r, z in out]


def tube(pts, r, m, sharp=False):
    c = bpy.data.curves.new("t", "CURVE")
    c.dimensions = "3D"
    c.bevel_depth = 1
    c.bevel_resolution = 6
    c.resolution_u = 16
    c.use_fill_caps = True
    s = c.splines.new("BEZIER")
    s.bezier_points.add(len(pts) - 1)
    for i, (b, q) in enumerate(zip(s.bezier_points, pts)):
        b.co = q
        b.handle_left_type = b.handle_right_type = "VECTOR" if sharp else "AUTO"
        b.radius = r[i] if hasattr(r, "__len__") else r
    o = bpy.data.objects.new("t", c)
    bpy.context.collection.objects.link(o)
    c.materials.append(m)
    return o


def cut(points, m, thick=.05, bevel=.008, at=(0, 0, 0)):
    """A shape cut from thick card, standing up: points are (x, z), its face toward -y."""
    c = bpy.data.curves.new("cut", "CURVE")
    c.dimensions = "2D"
    c.fill_mode = "BOTH"
    c.extrude = thick / 2
    c.bevel_depth = bevel
    c.bevel_resolution = 6
    s = c.splines.new("POLY")
    s.points.add(len(points) - 1)
    for one, (x, z) in zip(s.points, points):
        one.co = (x, z, 0, 1)
    s.use_cyclic_u = True
    o = bpy.data.objects.new("cut", c)
    bpy.context.collection.objects.link(o)
    o.rotation_euler = (math.pi / 2, 0, 0)
    o.location = at
    c.materials.append(m)
    return o


class Group:
    """Everything made inside the block becomes one thing that can be placed and outlined."""

    def __init__(self, name, at=(0, 0, 0), turn=0, tilt=0, size=1, flat=False):
        self.name, self.place, self.flat = name, Matrix.LocRotScale(Vector(at), (Matrix.Rotation(turn, 3, "Z") @ Matrix.Rotation(tilt, 3, "X")).to_quaternion(), Vector((size,) * 3)), flat

    def __enter__(self):
        self.before = set(bpy.data.objects)
        return self

    def __exit__(self, *_):
        bpy.context.view_layer.update()
        self.objects = [o for o in bpy.data.objects if o not in self.before]
        for o in self.objects:
            if o.parent is None:
                o.matrix_world = self.place @ o.matrix_world
        bpy.context.view_layer.update()


# ---------------------------------------------------------------- light and camera
def area(loc, power, size, color=(1, .95, .86), to=(0, 0, 0), size_y=None):
    d = bpy.data.lights.new("a", "AREA")
    d.energy, d.size, d.color = power, size, color
    if size_y:
        d.shape, d.size_y = "RECTANGLE", size_y
    o = bpy.data.objects.new("a", d)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    o.visible_camera = False
    return o


def sun(frm, power, color, soft=.02):
    d = bpy.data.lights.new("s", "SUN")
    d.energy, d.color, d.angle = power, color, soft
    o = bpy.data.objects.new("s", d)
    bpy.context.collection.objects.link(o)
    o.rotation_euler = (-Vector(frm)).to_track_quat("-Z", "Y").to_euler()
    return o


def lamp(loc, power, radius=.08, color=(1, .72, .4)):
    d = bpy.data.lights.new("p", "POINT")
    d.energy, d.shadow_soft_size, d.color = power, radius, color
    o = bpy.data.objects.new("p", d)
    bpy.context.collection.objects.link(o)
    o.location = loc
    return o


def camera(loc, to, lens=50, blur=0, shift=(0, 0), focus=None):
    if "eye" in OPT:  # another camera, asked for from outside
        loc, to = (tuple(map(float, OPT[k].split(","))) for k in ("eye", "to"))
        lens, shift = float(OPT.get("lens", lens)), (0, 0)
    c = bpy.data.cameras.new("c")
    o = bpy.data.objects.new("c", c)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    c.lens, c.shift_x, c.shift_y = lens, *shift
    if blur:
        c.dof.use_dof = True
        c.dof.focus_distance = (Vector(focus or to) - Vector(loc)).length
        c.dof.aperture_fstop = blur
    bpy.context.scene.camera = o
    return o


def start(sky=(1, .97, .9), strength=.5, clear=False):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _made.clear()
    random.seed(4)
    s = bpy.context.scene
    w = bpy.data.worlds.new("w")
    s.world = w
    w.use_nodes = True
    b = w.node_tree.nodes["Background"]
    b.inputs[0].default_value = (*sky, 1)
    b.inputs[1].default_value = strength
    s.render.film_transparent = clear
    return s


def outline(group, w, h):
    """The convex outline of a group in the picture, in percent from the top left."""
    from bpy_extras.object_utils import world_to_camera_view
    s = bpy.context.scene
    s.render.resolution_x, s.render.resolution_y = w, h
    graph = bpy.context.evaluated_depsgraph_get()
    pts = set()
    for o in group.objects:
        if o.type not in ("MESH", "CURVE") or o.get("quiet"):
            continue
        e = o.evaluated_get(graph)
        d = e.to_mesh()
        for v in d.vertices:
            q = world_to_camera_view(s, s.camera, o.matrix_world @ v.co)
            pts.add((round(min(max(q.x, 0), 1) * 100, 2), round(min(max(1 - q.y, 0), 1) * 100, 2)))
        e.to_mesh_clear()
    pts = sorted(pts)

    def half(seq):
        out = []
        for p in seq:
            while len(out) > 1 and (out[-1][0] - out[-2][0]) * (p[1] - out[-2][1]) - (out[-1][1] - out[-2][1]) * (p[0] - out[-2][0]) <= 0:
                out.pop()
            out.append(p)
        return out[:-1]
    hull = half(pts) + half(pts[::-1])
    keep = [hull[0]]
    for p in hull[1:]:
        if math.dist(p, keep[-1]) > .9:
            keep.append(p)
    return keep


def shoot(name, w, h, samples=None, exposure=0, look="AgX - Medium High Contrast"):
    s = bpy.context.scene
    q = float(OPT.get("scale", 1))
    s.render.engine = "CYCLES"
    s.cycles.samples = int(OPT.get("samples", samples or 160))
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 8
    p = bpy.context.preferences.addons["cycles"].preferences
    try:
        p.compute_device_type = "METAL"
        p.get_devices()
        for d in p.devices:
            d.use = True
        s.cycles.device = "GPU"
    except TypeError:
        print("no Metal here, using the CPU")
    s.view_settings.view_transform = "AgX"
    s.view_settings.look = look
    s.view_settings.exposure = float(OPT.get("exposure", exposure))
    s.render.resolution_x, s.render.resolution_y = int(w * q), int(h * q)
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGBA" if s.render.film_transparent else "RGB"
    OUT.mkdir(parents=True, exist_ok=True)
    name = OPT.get("name", name)
    s.render.filepath = str(OUT / f"{name}.png")
    bpy.ops.render.render(write_still=True)
    print("made", name)
