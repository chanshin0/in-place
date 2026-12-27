"""Out with the guest. The same doorway as in room.py, seen from outside now: the desk, the lamp
and the old tools stand where they were, and two people sit on the porch with tea.
  blender -b --factory-startup -P art/porch.py -- art/out frame=wide|tall lang=en|ko
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from kit import *  # noqa: E402,F403
from props import *  # noqa: E402,F403
from room import LIGHTS, guest, sky  # noqa: E402

FRAMES = {
    "wide": dict(px=(2400, 1100), across=16.6, middle=2.62, end=-2.35, door=(-7.5, -3.3), panel=1.15, desk=-5.35, seats=(1.45, 4.05), size=1.22, bag=(-.55, .75), kettle=(5.75, .3)),
    "tall": dict(px=(1125, 1400), across=7.4, middle=3.2, end=-1.05, door=(-4.6, -1.65), panel=.55, desk=-2.62, seats=(.42, 2.42), size=1.0, bag=(-.88, .35), kettle=(3.3, -.55)),
}
# What is seen of the papers from out here keeps its titles; the lines are only lines, because what
# they say depends on what the visitor changed.
for paper in ("schedule", "ledger", "slip"):
    OPT.setdefault(f"paper.{paper}.png", f"{paper}-far.png")
EDGE = 2.0  # the wall of the house, and the edge of the porch


def house(f):
    left, right = f["door"]
    end, top = f["end"], 4.0
    plaster, post, beam = mat("#ece6d3", .95, grain=.22, scale=7), dark_wood("z"), dark_wood()
    for x0, x1, z0, z1 in ((-12, left, 0, 5.18), (right, end, 0, 5.18), (left, right, top, 5.18)):
        box(((x0 + x1) / 2, EDGE + .14, (z0 + z1) / 2), (x1 - x0, .24, z1 - z0), plaster, .001)
    for x in (left - .11, right + .11, end - .1):
        box((x, EDGE, 2.4), (.24, .44, 4.8), post, .03)
    box(((-12 + end) / 2, EDGE, top + .1), (12 + end, .46, .2), beam, .03)
    box(((-12 + end) / 2, EDGE, .06), (12 + end, .46, .12), beam, .03)
    # the side wall, as thick as a wall is, up to the roof, on its sill and its stones
    y0, y1, over = EDGE + .1, 7.6, lambda y: 5.06 + (y - 1.7) * math.tan(.2)
    side = [(y0, 0), (y1, 0), (y1, over(y1)), (y0, over(y0))]
    xs = (end - .48, end - .06)
    mesh("side", [(x, y, z) for x in xs for y, z in side], [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], plaster)
    box((end - .24, (y0 + y1) / 2, .12), (.5, y1 - y0, .26), dark_wood("y"), .03)
    box((end - .24, (y0 + y1) / 2, 2.55), (.46, y1 - y0, .18), dark_wood("y"), .03)
    box((end - .24, y1 - .1, 3.05), (.5, .24, 6.3), post, .03)
    box((end - .24, (y0 + y1) / 2 + .1, -.75), (.62, y1 - y0, 1.5), mat("#b9b4a4", .95, grain=.8, scale=6), .06)
    # the paper door, slid as far as it goes
    px, w = left + f["panel"] / 2, f["panel"]
    box((px, EDGE + .05, top / 2), (w, .012, top), mat("#f6efdc", .9, through=.62, grain=.25, scale=30), .001)
    for x in (px - w / 2 + .05, px + w / 2 - .05):
        box((x, EDGE, top / 2), (.1, .1, top), pine_wood("z"), .015)
    for i in range(1, 3):
        box((px - w / 2 + w * i / 3, EDGE, top / 2), (.035, .05, top), pine_wood("z"), .006)
    for i in range(1, 11):
        box((px, EDGE, top * i / 11), (w, .05, .035), pine_wood(), .006)
    # the eave: rafters, a board, round tiles
    for i in range(16):
        x = end - .1 - i * .62
        box((x, EDGE - .7, 4.86), (.14, 2.0, .15), dark_wood("y"), .02)
    tile = mat("#4c5856", .75, grain=.5, scale=16)
    out, rise = end + .62, math.tan(.2)  # it reaches out over the side wall, and back over the room
    box(((-12 + out) / 2, 4.1, 5.14 + 2.4 * rise), (12 + out, 7.9, .1), tile, .02, (.2, 0, 0))
    box((out - .05, 4.1, 5.04 + 2.4 * rise), (.12, 7.9, .24), dark_wood("y"), .02, (.2, 0, 0))
    for i in range(24):
        x = out - .1 - i * .42
        tube([(x, EDGE - 1.8, 4.98), (x, EDGE + 6, 4.98 + 7.8 * rise)], .1, tile)
        cyl((x, EDGE - 1.82, 4.98), .115, .05, mat("#5d6a67", .7), (UP, 0, 0), .01)


def desk(f):
    """My desk, a few steps inside, with the lamp left on."""
    x, y, top = f["desk"], 4.9, 1.05
    w = 4.4 if f["panel"] > 1 else 3.0
    box((x, y, top - .07), (w, 1.9, .14), pine_wood(), .03)
    box((x, y - .7, top / 2 - .1), (w - .3, .1, top - .1), pine_wood(), .02)
    back = 7.2
    box(((f["end"] - 12.4) / 2, back + .1, 2.4), (f["end"] + 12, .2, 4.8), mat("#ece6d3", .95, grain=.22, scale=7), .001)
    box(((f["end"] - 12.4) / 2, 5, -.1), (f["end"] + 12, 6, .1), pine_wood(), .01)
    wide = f["panel"] > 1
    with Group("ledger", (x + (.55 if wide else .22), y - .1, top), -.05, size=.78):
        ledger(glow=.75)
    with Group("lamp", (x - .62 if wide else x - .95, y + .2, top), size=.86):
        desk_lamp(.75)
    lamp((x - .62, y + .1, top + 1.1), 70, .25)
    area((x, y - .8, 3.9), 130, 2.5, (1, .84, .6), (x, 6.5, 1.2))
    if wide:
        with Group("binder", (x - 1.45, y - .45, top), .1, size=.62):
            binder()
    with Group("schedule", (x + (.45 if wide else .1), back - .06, 2.15), size=.8):
        schedule()
    if wide:
        with Group("board", (x - 2.2, back - .08, 2.35), size=.62):
            board()


def hills(light, frame):
    x = 4 if frame == "wide" else 1.5
    lift = 0 if frame == "wide" else .5
    sky(light, 0, (26 if frame == "wide" else 13, 40, 7), [z + lift for z in (2.5, 5.0, 8.0, 12, 18)])
    for y, base, height, color, seed in ((33, .4, 6.4, "#9dbfc6", 5), (26, -.8, 5.0, "#79a79c", 12), (19.5, -1.9, 3.7, "#5b8a68", 26)):
        before = set(bpy.data.objects)
        mountain(58, base + lift, height, color, y, seed)
        for o in set(bpy.data.objects) - before:
            o.location.x += x
        mist(x, y - 5.6, base + lift + .3, 70, height * 1.1, light["mist"], .5)
    bpy.ops.mesh.primitive_plane_add(size=1, location=(4, 11.5, -1.3))
    g = bpy.context.object
    g.scale = (70, 19, 1)
    g.data.materials.append(mat("#84a064", .95, grain=.9, scale=3))


def porch(frame):
    f, light = FRAMES[frame], LIGHTS[2]
    start(*light["world"])
    hills(light, frame)
    trees = [(-.2, 9.5, 1.6, 3), (8.6, 8, 1.75, 4), (6.6, 13, 1.5, 6), (3.0, 14, 1.3, 9), (11.2, 12, 1.7, 8)] if frame == "wide" else [(-.6, 9.5, 1.35, 3), (4.0, 8.5, 1.5, 4), (1.7, 14, 1.25, 9)]
    for x, y, k, seed in trees:
        with Group("t", (x, y, -1.35), size=k):
            pine(1, seed)
    # azaleas out on the grass, where the whole of each can be seen
    for i, (x, y) in enumerate([(-.6, 9.4), (1.0, 10.2), (4.4, 9.2), (5.6, 10.4), (10.2, 9.3), (12.6, 10)] if frame == "wide" else [(-.3, 9.6), (1.75, 10.6), (4.6, 9.7)]):
        with Group("b", (x, y, -1.3), size=1.5):
            bush(1, i)
    house(f)
    desk(f)
    for i in range(9):
        box((random.uniform(-.3, .3), EDGE - .36 - i * .74, -.12), (30, .73, .22), pine_wood(), .02)
    # two people, turned a little to each other, one cup each
    (gx, yx), k = f["seats"], f["size"]
    guest((gx, 1.0, 0), k, "sit", -.42, -.5, [(-.36, .44, .36), (.36, .44, .36)])
    with Group("you", (yx, 1.0, 0), .42, size=k * 1.05):
        person("#3f7565", "#efe6cd", "#2c241d", bun=False, pose="sit", look=.5, hands=[(-.36, .44, .36), (.36, .44, .36)], trousers="#5b5148")
    mx = (gx + yx) / 2
    lathe([(0, .03), (.52, .03), (.6, .06), (.6, .1), (.54, .09), (0, .07)], dark_wood(), (mx, -.1, 0))
    for x, y, color in ((.12, -.3, "#e9ece2"), (.36, -.02, "#a9bfb4")):
        with Group("cup", (mx + x, y, .08), size=.72):
            cup(color)
    with Group("kettle", (mx - .2, .02, .08), .5, size=.6):
        kettle()
    with Group("bag", (*f["bag"], 0), .32, size=k * .82):
        backpack()
    sun((.62, .5, .62), 5.2, (1, .87, .66), .02)
    sun(*light["out"], .5)
    area((2, -9, 7), 900, 7, (1, .96, .9), (1, 0, 1))
    w, h = f["px"]
    long = f["across"] * max(1, h / w)
    camera((0, -11, 3.3), (0, 1, 3.3), 36 * 12 / long, shift=(0, (f["middle"] - 3.3) / long))
    shoot(f"porch-{frame}-{LANG}", w, h, 160, .3)


porch(OPT.get("frame", "wide"))
