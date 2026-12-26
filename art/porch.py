"""Out with the guest: two people on the porch, tea between them, the morning full.
  blender -b --factory-startup -P art/porch.py -- art/out frame=wide|tall
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from kit import *  # noqa: E402,F403
from props import *  # noqa: E402,F403
from room import LIGHTS, sky  # noqa: E402

FRAMES = {"wide": dict(px=(1920, 900), across=15, middle=2.35), "tall": dict(px=(900, 1120), across=6.4, middle=2.5)}


def porch(frame):
    f, light = FRAMES[frame], LIGHTS[2]
    start(*light["world"])
    sky(light, 0, (17.6 if frame == "wide" else 8.5, 40, 12.2))
    o = ball((15.7 if frame == "wide" else 8.2, 36, 11.4), 1.7, mat("#ffe9a8", glow=4))
    o.visible_shadow = o.visible_diffuse = False
    for args in ((90, .6, 7.2, "#9cc3c4", 30, 5), (80, -.6, 5.4, "#74ab98", 24, 12), (70, -1.6, 4.0, "#5a9273", 19, 21)):
        ridge(*args)
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 9, -1.3))
    g = bpy.context.object
    g.scale = (60, 18, 1)
    g.data.materials.append(mat("#83a062", .95, grain=.9, scale=3))
    r = random.Random(5)
    for i, (x, y, s) in enumerate([(-6.4, 7, 2.0), (-8.6, 9, 1.7), (-4.6, 11, 1.5), (-10.5, 7, 2.1), (6.6, 8, 1.9), (8.8, 6.5, 2.1), (4.9, 12, 1.4), (11, 9, 1.8), (-2.9, 14, 1.3), (2.6, 14.5, 1.3), (-3.4, 8.5, 1.25), (3.5, 8.8, 1.35)]):
        with Group("t", (x, y, -1.35), size=s):
            tree(1, "#457a5c", i)
    for i, x in enumerate((-7.2, -5.2, -3.1, 3.3, 5.4, 7.4)):
        with Group("b", (x, 3.4 + r.uniform(-.2, .5), -1.0), size=1.35):
            bush(1, i)
    for i in range(6):
        box((r.uniform(-.3, .3), 1.3 - i * .74, -.12), (26, .73, .22), pine_wood(), .02)
    with Group("guest", (-1.25, .7, 0), -.12, size=1.28):
        person()
    with Group("you", (1.3, .7, 0), .14, size=1.36):
        person("#3d6f60", "#efe6cd", "#2c241d", bun=False)
    with Group("bag", (-2.95, .55, 0), .22, size=1.1):
        backpack()
    lathe([(0, .03), (.52, .03), (.6, .06), (.6, .1), (.54, .09), (0, .07)], dark_wood(), (.03, -.25, 0))
    for x, c in ((-.2, "#e9ece2"), (.26, "#a9bfb4")):
        with Group("cup", (x, -.25, .08), size=1.0):
            cup(c)
    with Group("kettle", (2.95, -.1, 0), .5, size=.95):
        kettle()
    sun(*light["sun"], .012)
    sun(*light["out"], .5)
    area((-3, -9, 7), 620, 6, light["fill"][1], (0, 0, 1))
    w, h = f["px"]
    long = f["across"] * max(1, h / w)
    camera((0, -11, 2.9), (0, 1, 2.9), 36 * 12 / long, shift=(0, (f["middle"] - 2.9) / long))
    shoot(f"porch-{frame}", w, h, 192, .15)


porch(OPT.get("frame", "wide"))
