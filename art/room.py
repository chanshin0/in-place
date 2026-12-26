"""The front desk, seen from the visitor's chair. One room, two framings, three lights.
  blender -b --factory-startup -P art/room.py -- art/out frame=wide light=0,1,2
Writes room-<frame>-<light>.png and room-<frame>.json, the outline of every tool in percent.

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
        px=(1920, 816), eye=(0, -12.5, 3.7), across=18, middle=1.3,
        door=dict(x=-6.35, w=4.1, top=4.35),
        schedule=((-2.1, WALL - .05, 1.42), 0, .96), board=((2.55, WALL - .08, 1.4), 0, 1.0),
        guestbook=((-4.6, -.55, 0), .08, 1.0), binder=((-2.0, -.3, 0), -.04, 1.02), ledger=((1.55, .7, 0), -.06, 1.06),
        pad=((4.35, -.85, 0), -.1, .98), seal=((5.6, -.2, 0), 0, 1.05), tin=(5.75, -.95, 0), pencil=((4.0, -.45, .12), .62),
        lamp=(-.35, 1.5, 0), shelf=(6.75, 2.35), vase=(6.55, 1.0, 0), cup=(-3.1, .9, 0),
    ),
    "tall": dict(
        px=(900, 1400), eye=(0, -12.5, 4.2), across=7.2, middle=2.0,
        door=dict(x=-1.9, w=2.6, top=3.85),
        schedule=((1.62, WALL - .05, 2.3), 0, .8), board=((1.62, WALL - .08, .5), 0, .76),
        guestbook=((-1.98, -.1, 0), .08, .8), binder=((-.12, .05, 0), -.03, .82), ledger=((1.75, .3, 0), -.06, .84),
        pad=((-1.0, -2.3, 0), -.06, .9), seal=((.72, -1.7, 0), 0, .95), tin=(1.42, -2.1, 0), pencil=((-1.3, -1.85, .12), .62),
        lamp=None, shelf=None, vase=(2.4, -1.5, 0), cup=(-2.3, -1.4, 0),
    ),
}

# The morning in three steps. The desk lamp is lit until the sun is over the ridge.
LIGHTS = [
    dict(top="#2c5c92", low="#a5c0d4", sky=.95, out=((.3, .8, .5), 1.3, (.55, .72, 1)), sun=None, disc=None,
         lamp=1.0, fill=(330, (.6, .76, 1)), world=((.38, .56, .88), .46), exposure=.75, screen=.95),
    dict(top="#7fb0cf", low="#fbcf98", sky=1.15, out=((.3, .5, .6), 1.1, (.86, .9, 1)), sun=((-.4, .84, .34), 3.6, (1, .7, .42)), disc=(.7, "#ffd58a", 3),
         lamp=.45, fill=(420, (.95, .94, 1)), world=((.78, .82, .92), .5), exposure=.25, screen=.75),
    dict(top="#6fb4dc", low="#d9ecec", sky=1.35, out=((.4, .2, .8), 1.6, (1, .97, .9)), sun=((-.46, .78, .44), 7, (1, .86, .62)), disc=(.86, "#ffe9a8", 4),
         lamp=0, fill=(620, (1, .96, .88)), world=((.95, .95, .92), .66), exposure=.45, screen=.6),
]


def sky(light, x, sun_at=None):
    m = bpy.data.materials.new("sky")
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    tc, sp, rp, em = n.new("ShaderNodeTexCoord"), n.new("ShaderNodeSeparateXYZ"), n.new("ShaderNodeValToRGB"), n.new("ShaderNodeEmission")
    l.new(tc.outputs["Generated"], sp.inputs[0])
    l.new(sp.outputs[1], rp.inputs[0])
    rp.color_ramp.elements[0].color, rp.color_ramp.elements[1].color = lin(light["low"]), lin(light["top"])
    rp.color_ramp.elements[0].position, rp.color_ramp.elements[1].position = .4, .57
    l.new(rp.outputs[0], em.inputs[0])
    if sun_at:  # the air is warmer round the sun
        geo, far, fade, mix = n.new("ShaderNodeNewGeometry"), n.new("ShaderNodeVectorMath"), n.new("ShaderNodeMapRange"), n.new("ShaderNodeMix")
        far.operation, mix.data_type = "DISTANCE", "RGBA"
        far.inputs[1].default_value = sun_at
        l.new(geo.outputs["Position"], far.inputs[0])
        l.new(far.outputs["Value"], fade.inputs[0])
        fade.interpolation_type = "SMOOTHERSTEP"
        for name, v in (("From Min", 0), ("From Max", 6.5), ("To Min", 1), ("To Max", 0)):
            fade.inputs[name].default_value = v
        l.new(fade.outputs[0], mix.inputs["Factor"])
        l.new(rp.outputs[0], mix.inputs["A"])
        mix.inputs["B"].default_value = lin(light["disc"][1])
        l.new(mix.outputs["Result"], em.inputs[0])
    em.inputs[1].default_value = light["sky"]
    l.new(em.outputs[0], n["Material Output"].inputs[0])
    bpy.ops.mesh.primitive_plane_add(size=1, location=(x, 40, 2), rotation=(UP, 0, 0))
    o = bpy.context.object
    o.scale = (90, 50, 1)
    o.data.materials.append(m)
    o.visible_shadow = False
    o.visible_diffuse = False


def beyond(f, x, z, y):
    """The point at depth y that is seen through (x, z) on the wall."""
    ex, ey, ez = f["eye"]
    k = (y - ey) / (WALL - ey)
    return (ex + (x - ex) * k, y, ez + (z - ez) * k)


def outside(f, light):
    d = f["door"]
    k = d["w"] / 4.1
    left, mid, top = d["x"] - d["w"] / 2, d["x"] - d["w"] * .2, d["top"]
    sky(light, mid * 3, beyond(f, mid + .5 * k, top * light["disc"][0], 40) if light["disc"] else None)
    if light["disc"]:
        up, color, glow = light["disc"]
        o = ball(beyond(f, mid + .5 * k, top * up, 34), 1.35 * k, mat(color, glow=glow))
        o.visible_shadow = o.visible_diffuse = False
    for crest, height, color, y, seed in ((.62, 3.4, "#9cc3c4", 29, 5), (.47, 3.0, "#74ab98", 23, 12), (.34, 2.4, "#5a9273", 18, 21)):
        at = beyond(f, mid, top * crest, y)
        ridge(46, at[2] - height * .8, height, color, y, seed).location.x = at[0]
    low = beyond(f, mid, .25, 14)[2]
    bpy.ops.mesh.primitive_plane_add(size=1, location=(mid * 1.6, 13, low))
    g = bpy.context.object
    g.scale = (40, 9, 1)
    g.data.materials.append(mat("#83a062", .95, grain=.9, scale=3))
    for i, (tx, y, s) in enumerate([(-1.15, 13, 1.35), (-.72, 15, 1.05), (.95, 12.5, 1.5), (.52, 15.5, 1.0), (1.35, 14.5, 1.3), (-1.5, 15, 1.2)]):
        x, _, _ = beyond(f, mid + tx * k, 0, y)
        with Group("t", (x, y, low - .05), size=s * (.45 + .55 * k)):
            tree(1, "#457a5c", i)
    for i, (tx, y) in enumerate([(-1.0, 10.2), (.85, 10.0)]):
        x, _, _ = beyond(f, mid + tx * k, 0, y)
        with Group("b", (x, y, low + .25), size=1.25 * (.4 + .6 * k)):
            bush(1, i)
    # the porch, and the guest on its edge
    for i in range(5):
        box((mid, WALL + .5 + i * .5, -.72), (12, .47, .14), pine_wood(), .03)
    x, _, _ = beyond(f, mid + .38 * k, 0, 5.1)
    with Group("guest", (x, 5.1, -.66), .1, size=1.12 * (.3 + .7 * k)):
        person()
    x, _, _ = beyond(f, mid - .74 * k, 0, 4.7)
    with Group("bag", (x, 4.9, -.66), .25, size=1.12 * (.3 + .7 * k)):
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
    tall = 12 if d["top"] > 4 else (d["top"] + .2) * 2
    for x in (left - .11, right + .11):
        box((x, WALL - .02, 0), (.24, .44, tall), post, .03)
    box((d["x"], WALL - .02, d["top"] + .1), (d["w"] + .44, .47, .22), beam, .03)
    box((0, WALL - .03, -.05), (28, .12, .5), beam, .03)
    # one paper panel slid aside, behind the frame
    pw = d["w"] * .4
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
            lamp((x, y - .1, 1.25), 95 * light["lamp"], .2)
    elif light["lamp"]:
        lamp((3.0, -.9, 2.9), 190 * light["lamp"], .35)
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
    with Group("vase", f["vase"], size=1.05):
        vase(3)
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


def outlines(frame, tools):
    """Where each tool and the open door are in the picture, for the page's buttons."""
    from bpy_extras.object_utils import world_to_camera_view
    f = FRAMES[frame]
    d, s = f["door"], bpy.context.scene
    marks = {name: outline(group, *f["px"]) for name, group in tools.items()}
    corners = [(d["x"] + sx * d["w"] / 2, WALL, z) for sx in (-1, 1) for z in (-.3, d["top"])]
    seen = [world_to_camera_view(s, s.camera, Vector(p)) for p in corners]
    marks["door"] = [(round(v.x * 100, 2), round((1 - v.y) * 100, 2)) for v in seen]
    return marks


if __name__ == "__main__":
    frame = OPT.get("frame", "wide")
    for step in map(int, OPT.get("light", "0,1,2").split(",")):
        tools = build(frame, step, float(OPT.get("door", 1)))
        if "eye" not in OPT:
            OUT.mkdir(parents=True, exist_ok=True)
            (OUT / f"room-{frame}.json").write_text(json.dumps(outlines(frame, tools)))
        shoot(f"room-{frame}-{step}", *FRAMES[frame]["px"], 192, LIGHTS[step]["exposure"])
