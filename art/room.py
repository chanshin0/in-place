"""The front desk, seen from the visitor's chair. One room, two framings, three lights.
  blender -b --factory-startup -P art/room.py -- art/out frame=wide light=0,1,2
Writes room-<frame>-<lang>-<light>.png, or with map=1 only what the page needs to know about the
picture: a cut-out of every tool, and where the papers and the screen lie, in percent.

For a film, import build() and move the camera: build(frame, light, door) makes the room and takes
no picture. light is a step or a dict like those in LIGHTS, door is 0 (shut) to 1 (as it stands).
"""
import json
import math
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from kit import *  # noqa: E402,F403
from props import *  # noqa: E402,F403

WALL = 3.0

# Where things stand: (x, y, z), turn, size. The camera stays level, so upright things stay
# upright, and is shifted down to the desk. `middle` is the height on the wall it is centred on.
FRAMES = {
    "wide": dict(
        px=(2400, 1100), eye=(0, -12.5, 3.7), across=18, middle=1.675,
        door=dict(x=-6.5, w=4.0, top=4.2),
        schedule=((-2.5, WALL - .05, 1.74), 0, 1.04), board=((4.55, WALL - .08, 1.72), 0, 1.0),
        guestbook=((-5.8, -.4, 0), .06, 1.0), binder=((-3.05, -.1, 0), -.04, .98), ledger=((1.15, .75, 0), -.05, 1.04),
        pad=((4.35, -.75, 0), -.08, .98), seal=((5.75, -.1, 0), 0, .86), tin=(6.15, -.55, 0), pencil=((3.85, -.58, .13), .16),
        lamp=(-.95, 1.55, 0), shelf=(7.75, 2.45), vase=(7.15, 1.0, 0), cup=(2.95, .6, 0),
    ),
    "tall": dict(
        px=(1125, 1750), eye=(0, -12.5, 6.5), across=7.8, middle=1.17,
        door=dict(x=-2.12, w=2.7, top=4.35),
        schedule=((1.72, WALL - .05, 3.52), 0, .74), board=((1.72, WALL - .08, 1.42), 0, .65),
        guestbook=((-1.42, -2.55, 0), .06, .9), binder=((-.42, .1, 0), -.03, .84), ledger=((1.85, .55, 0), -.05, .84),
        pad=((.66, -2.75, 0), -.06, .88), seal=((1.76, -2.7, 0), 0, .84), tin=(2.12, -1.72, 0), pencil=((.18, -2.55, .13), .2),
        lamp=None, shelf=None, vase=None, cup=None,
    ),
}

# The morning in three steps. The desk lamp is lit until the sun is over the ridge. sky is
# five colors from the ridges up; near is how wide the warm air round the sunrise is.
LIGHTS = [
    dict(sky=["#ffcfa0", "#fbe0c0", "#cfdfe4", "#94bfe0", "#6ea6d6"], glow=1.0, near=(5, "#ffc394"), low=.05,
         out=((.3, .9, .4), 1.5, (.78, .86, 1)), sun=None, disc=None, mist="#e9ecec",
         lamp=1.7, fill=(330, (.46, .68, 1)), world=((.33, .56, 1), .95), exposure=.86, screen=.72),
    dict(sky=["#ffd39a", "#fde3b4", "#e9ecd9", "#b5d8e6", "#8ac0de"], glow=1.12, near=(8, "#ffd08c"), low=.6,
         out=((.3, .5, .6), 1.2, (.9, .93, 1)), sun=((-.4, .84, .34), 4.4, (1, .74, .46)), disc=("#ffdf9c", 3), mist="#f7ecd6",
         lamp=.5, fill=(600, (.95, .95, 1)), world=((.86, .89, .95), .66), exposure=.62, screen=.75),
    dict(sky=["#e6f0e6", "#cfe6ec", "#a9d5ea", "#85c1e2", "#68aedb"], glow=1.2, near=(5, "#fff0c4"), low=.88,
         out=((.4, .2, .8), 1.6, (1, .97, .9)), sun=((-.46, .78, .44), 7, (1, .86, .62)), disc=("#ffefc0", 4), mist="#f2f4ec",
         lamp=0, fill=(700, (1, .97, .9)), world=((.96, .96, .94), .74), exposure=.82, screen=.6),
]


def sky(light, x, sun_at, heights):
    """The far sky: one smooth run of color through five heights, warmer where the sun comes up."""
    m = bpy.data.materials.new("sky")
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    geo, sp, fit, rp, em = n.new("ShaderNodeNewGeometry"), n.new("ShaderNodeSeparateXYZ"), n.new("ShaderNodeMapRange"), n.new("ShaderNodeValToRGB"), n.new("ShaderNodeEmission")
    l.new(geo.outputs["Position"], sp.inputs[0])
    low, high = heights[0], heights[-1]
    fit.inputs["From Min"].default_value, fit.inputs["From Max"].default_value = low, high
    l.new(sp.outputs[2], fit.inputs[0])
    l.new(fit.outputs[0], rp.inputs[0])
    ramp = rp.color_ramp
    ramp.interpolation = "B_SPLINE"
    while len(ramp.elements) < len(light["sky"]):
        ramp.elements.new(.5)
    for one, z, color in zip(ramp.elements, heights, light["sky"]):
        one.position, one.color = (z - low) / (high - low), lin(color)
    l.new(rp.outputs[0], em.inputs[0])
    if sun_at:
        far, fade, mix = n.new("ShaderNodeVectorMath"), n.new("ShaderNodeMapRange"), n.new("ShaderNodeMix")
        far.operation, mix.data_type = "DISTANCE", "RGBA"
        far.inputs[1].default_value = sun_at
        l.new(geo.outputs["Position"], far.inputs[0])
        l.new(far.outputs["Value"], fade.inputs[0])
        fade.interpolation_type = "SMOOTHERSTEP"
        for name, v in (("From Min", 0), ("From Max", light["near"][0]), ("To Min", .9), ("To Max", 0)):
            fade.inputs[name].default_value = v
        l.new(fade.outputs[0], mix.inputs["Factor"])
        l.new(rp.outputs[0], mix.inputs["A"])
        mix.inputs["B"].default_value = lin(light["near"][1])
        l.new(mix.outputs["Result"], em.inputs[0])
    em.inputs[1].default_value = light["glow"]
    l.new(em.outputs[0], n["Material Output"].inputs[0])
    bpy.ops.mesh.primitive_plane_add(size=1, location=(x, 40, 2), rotation=(UP, 0, 0))
    o = bpy.context.object
    o.scale = (110, 60, 1)
    o.data.materials.append(m)
    o.visible_shadow = False
    o.visible_diffuse = False


def guest(at, size, pose="stand", turn=0.0, look=.5, hands=None):
    with Group("guest", at, turn, size=size):
        person("#c05a2e", "#f1e4bd", pose=pose, look=look, hands=hands)


def beyond(f, x, z, y):
    """The point at depth y that is seen through (x, z) on the wall."""
    ex, ey, ez = f["eye"]
    k = (y - ey) / (WALL - ey)
    return (ex + (x - ex) * k, y, ez + (z - ez) * k)


def outside(f, light):
    """What is seen through the door: the ridges in their mist, two pines, the porch, the guest."""
    d = f["door"]
    k = d["w"] / 4.0
    mid, top = d["x"] - d["w"] * .18, d["top"]
    sun_x = mid + .75 * k
    sky(light, mid * 3, beyond(f, sun_x, top * max(light["low"], .5), 40), [beyond(f, mid, top * t, 40)[2] for t in (.45, .6, .74, .92, 1.35)])
    if light["disc"]:
        color, glow = light["disc"]
        o = ball(beyond(f, sun_x, top * light["low"], 34), 1.15 * k, mat(color, glow=glow))
        o.visible_shadow = o.visible_diffuse = False
    for crest, height, color, y, seed in ((.7, 5.4, "#86a9b4", 32, 5), (.5, 4.0, "#5f9088", 25, 12), (.33, 2.8, "#4f7d5e", 19, 21)):
        at = beyond(f, mid, top * crest, y)
        before = set(bpy.data.objects)
        mountain(40, at[2] - height * .62, height, color, y, seed)
        for o in set(bpy.data.objects) - before:
            o.location.x += at[0]
        mist(at[0], y - 5.6, at[2] - height * .75, 60, height * 1.1, light["mist"], .5)
    low = beyond(f, mid, .1, 14)[2]
    bpy.ops.mesh.primitive_plane_add(size=1, location=(mid * 1.6, 12, low))
    g = bpy.context.object
    g.scale = (40, 10, 1)
    g.data.materials.append(mat("#84a064", .95, grain=.9, scale=3))
    for i, (tx, y, s) in enumerate([(-1.0, 11.5, 1.25), (1.1, 12.5, 1.35)]):
        x, _, _ = beyond(f, mid + tx * k, 0, y)
        with Group("t", (x, y, low - .05), size=s * (.45 + .55 * k)):
            pine(1, i + 3)
    for i, tx in enumerate((-1.25, .95)):
        x, _, _ = beyond(f, mid + tx * k, 0, 8.6)
        with Group("b", (x, 8.6, low + .1), size=1.1 * (.4 + .6 * k)):
            bush(1, i)
    # the porch, and the guest who has just come up to it, the pack set down beside her
    for i in range(8):
        box((mid, 2.45 + i * .5, -.72), (14, .47, .14), pine_wood(), .03)
    size = 1.12 * (.25 + .75 * k)
    x, _, _ = beyond(f, mid + .12 * k, 0, 5.0)
    guest((x, 5.0, -.65), size, turn=-.35, look=-.5)
    x, _, _ = beyond(f, mid - .82 * k, 0, 4.7)
    with Group("bag", (x, 4.7, -.65), .3, size=size * .86):
        backpack()


def walls(f, open_to=1.0):
    d = f["door"]
    plaster = mat("#ece6d3", .95, grain=.22, scale=7)
    left, right = d["x"] - d["w"] / 2, d["x"] + d["w"] / 2
    # one skin with a hole in it, so that no seam shows; the pieces behind it keep the light out
    xs, zs = (-14, left, right, 14), (-4, -.75, d["top"], 9)
    mesh("wall", [(x, WALL, z) for z in zs for x in xs],
         [(r * 4 + c, r * 4 + c + 1, r * 4 + c + 5, r * 4 + c + 4) for r in range(3) for c in range(3) if (r, c) != (1, 1)], plaster)
    for x0, x1, z0, z1 in ((-14, left, -4, 9), (right, 14, -4, 9), (left, right, d["top"], 9), (left, right, -4, -.75)):
        box(((x0 + x1) / 2, WALL + .125, (z0 + z1) / 2), (x1 - x0, .24, z1 - z0), plaster, .001)
    post, beam = dark_wood("z"), dark_wood()
    tall = 12 if d["x"] < -4 else (d["top"] + .2) * 2
    for x in (left - .11, right + .11):
        box((x, WALL - .02, 0), (.24, .44, tall), post, .03)
    box((d["x"], WALL - .02, d["top"] + .1), (d["w"] + .44, .47, .22), beam, .03)
    for x0, x1 in ((-14, left - .2), (right + .2, 14)):  # the rail stops at the door
        box(((x0 + x1) / 2, WALL - .03, -.05), (x1 - x0, .12, .5), beam, .03)
    # one paper panel slid aside, behind the frame
    pw = d["w"] * .36
    px, h = right - pw / 2 - (d["w"] - pw) * (1 - open_to), d["top"] + .7
    z = d["top"] - h / 2
    paper = mat("#f6efdc", .9, through=.62, grain=.25, scale=30)
    box((px, WALL + .17, z), (pw, .012, h), paper, .001)
    for x in (px - pw / 2 + .06, px + pw / 2 - .06):
        box((x, WALL + .12, z), (.12, .1, h), pine_wood("z"), .015)
    for i in range(1, 4):
        box((px - pw / 2 + pw * i / 4, WALL + .13, z), (.035, .05, h), pine_wood("z"), .006)
    for i in range(1, 12):
        if i % 4:
            box((px, WALL + .135, d["top"] - h * i / 12), (pw, .05, .035), pine_wood(), .006)


def desk():
    for i in range(7):
        w = 1.02
        box((random.uniform(-.4, .4), 1.72 - i * (w + .008), -.13), (30, w, .26), pine_wood(), .02)


def put(name, f, make):
    at, turn, size = f[name]
    with Group(name, at, turn, size=size) as g:
        make()
    return g


def build(frame, step=0, door=1.0):
    """Make the room and set its camera. Returns every tool as a group, by name."""
    f, light = FRAMES[frame], step if isinstance(step, dict) else LIGHTS[step]
    start(*light["world"])
    outside(f, light)
    walls(f, door)
    desk()
    tools = {
        "schedule": put("schedule", f, schedule), "board": put("board", f, board), "guestbook": put("guestbook", f, guestbook),
        "binder": put("binder", f, binder), "ledger": put("ledger", f, lambda: ledger(glow=light["screen"])),
    }
    tools["pad"] = put("pad", f, pad)
    before = set(bpy.data.objects)
    pencil(*f["pencil"])
    tools["pad"].objects += [o for o in bpy.data.objects if o not in before]
    tools["pad"].objects += put("seal", f, seal).objects
    with Group("tin", f["tin"]) as g:
        ink_tin()
    tools["pad"].objects += g.objects
    if f["lamp"]:
        with Group("lamp", f["lamp"], size=1.0):
            desk_lamp(light["lamp"] * .9)
        if light["lamp"]:
            x, y, _ = f["lamp"]
            lamp((x, y - .1, 1.25), 120 * light["lamp"], .25)
            # the same lamp as the wall and the desk give it back: wide and soft
            area((x, -.6, 3.4), 95 * light["lamp"], 4.5, (1, .8, .56), (x, 3, 1.2), 2.2)
            area((x, .2, 4.6), 75 * light["lamp"], 6, (1, .78, .52), (x, 0, 0), 2.5)
    elif light["lamp"]:
        lamp((3.6, -.9, 2.9), 130 * light["lamp"], .4)
        area((1.6, -1.5, 5.2), 130 * light["lamp"], 4, (1, .79, .54), (1, 1.5, 0), 3)
    if f["shelf"]:
        x, z = f["shelf"]
        box((x, WALL - .3, z), (1.9, .6, .09), dark_wood(), .02)
        for s in (-.7, .7):
            box((x + s, WALL - .2, z - .14), (.08, .4, .2), dark_wood("y"), .02)
        with Group("kettle", (x - .35, WALL - .3, z + .045), size=.85):
            kettle()
        for i, c in enumerate(("#e9ece2", "#a9bfb4")):
            with Group("cup", (x + .38 + i * .4, WALL - .3, z + .045), size=.95):
                cup(c, False)
    if f["vase"]:
        with Group("vase", f["vase"], size=1.05):
            vase(3)
    if f["cup"]:
        with Group("cup", f["cup"], size=1.0):
            cup("#e9ece2")
    if light["sun"]:
        sun(*light["sun"], .012)
    sun(*light["out"], .5)
    power, color = light["fill"]
    area((-5, -9, 8), power, 7, color, (0, 1, .5))
    w, h = f["px"]
    x, y, z = f["eye"]
    long = f["across"] * max(1, h / w)
    camera(f["eye"], (x, WALL, z), 36 * (WALL - y) / long, shift=(0, (f["middle"] - z) / long))
    return tools


SURFACES = {"screen": "ledger", "week": "schedule", "slip": "binder", "pagel": "guestbook", "pager": "guestbook", "request": "pad"}


def chart(frame, tools):
    """For the page's buttons and for what it writes over the papers: each tool cut out on its
    own, the corners of each paper (top left, top right, bottom right, bottom left), the door."""
    from bpy_extras.object_utils import world_to_camera_view
    f = FRAMES[frame]
    d, s = f["door"], bpy.context.scene
    s.render.resolution_x, s.render.resolution_y = f["px"]
    bpy.context.view_layer.update()  # so that the camera is where it was put

    def seen(points):
        return [(round(v.x * 100, 3), round((1 - v.y) * 100, 3)) for v in (world_to_camera_view(s, s.camera, Vector(p)) for p in points)]
    where = {"door": seen([(d["x"] + sx * d["w"] / 2, WALL, z) for sx, z in ((-1, d["top"]), (1, d["top"]), (1, -.1), (-1, -.1))])}
    for name in SURFACES:
        o = bpy.data.objects[name]
        v = [p.co for p in o.data.vertices]
        ends = [max(v, key=lambda c, a=a, b=b: a * c.x + b * c.y) for a, b in ((-1, 1), (1, 1), (1, -1), (-1, -1))]
        where[name] = seen([o.matrix_world @ c for c in ends])
    (OUT / f"room-{frame}.json").write_text(json.dumps(where))
    s.render.film_transparent = True
    for name, group in tools.items():
        mine = set(group.objects)
        for o in bpy.data.objects:
            o.hide_render = o not in mine and o.type != "LIGHT"
        OPT["samples"], OPT["scale"] = 4, 1200 / f["px"][0]
        shoot(f"cut-{frame}-{name}", *f["px"])


if __name__ == "__main__":
    frame = OPT.get("frame", "wide")
    if "map" in OPT:
        chart(frame, build(frame))
    else:
        for step in map(int, OPT.get("light", "0,1,2").split(",")):
            build(frame, step, float(OPT.get("door", 1)))
            shoot(f"room-{frame}-{LANG}-{step}", *FRAMES[frame]["px"], 160, LIGHTS[step]["exposure"])
