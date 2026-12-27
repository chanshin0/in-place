"""The smaller pictures, from the same bench: the seal, the four things in place, the letter tray.
  blender -b --factory-startup -P art/small.py -- art/out [only=seal|still|letter] [lang=en|ko]
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from kit import *  # noqa: E402,F403
from props import *  # noqa: E402,F403
from room import LIGHTS  # noqa: E402


def morning(clear=True):
    light = LIGHTS[2]
    start(*light["world"], clear=clear)
    sun((-.55, .35, .75), 4.2, (1, .88, .68), .03)
    area((-4, -6, 7), 420, 5, light["fill"][1])


def seal_alone():
    """Cut out, for the button that presses it."""
    morning()
    seal(1)
    camera((.25, -6, 2.1), (0, 0, .5), 150)
    shoot("seal", 520, 760, 128)


def table():
    """Only the shadow of the table is kept, so the picture lies on the page itself."""
    bpy.ops.mesh.primitive_plane_add(size=60)
    bpy.context.object.is_shadow_catcher = True


def still():
    """The four things in place: a word on paper, the old binder, the seal, two cups."""
    morning()
    table()
    with Group("binder", (-1.15, .5, 0), .16, size=1.1):
        binder()
    with Group("pad", (.55, -1.35, 0), -.16, size=1.0):
        pad()
    pencil((-.02, -1.02, .13), .06)
    with Group("seal", (1.75, -.2, 0), size=1.15):
        seal()
    with Group("tin", (2.4, -.85, 0)):
        ink_tin()
    with Group("vase", (.6, 1.0, 0), size=1.25):
        vase(3)
    for x, y, c in ((2.75, .5, "#e9ece2"), (3.3, .0, "#a9bfb4")):
        with Group("cup", (x, y, 0), size=1.25):
            cup(c)
    camera((.9, -11, 5.4), (.9, 0, .62), 72)
    shoot(f"still-{LANG}", 1500, 760, 160)


def envelope(k=1.0, ink="#2f5b4e"):
    paper = mat("#f3e7cd", .85, grain=.25, scale=30)
    w, h = 1.7 * k, 1.1 * k
    sheet(w, h, paper, .02, .03, 2, (0, h / 2, .02))
    mesh("flap", [(-w / 2 + .01, h, .045), (w / 2 - .01, h, .045), (0, h * .42, .075)], [(0, 2, 1)], mat("#e9d9b8", .85, grain=.25, scale=30)).modifiers.new("s", "SOLIDIFY").thickness = .012
    cyl((0, h * .46, .09), .11 * k, .03, mat(ink, .4, coat=.3), bevel=.012)


def letter():
    """The tray by the window, where letters from other sites wait."""
    morning()
    table()
    tray, side = pine_wood(), dark_wood()
    box((0, .8, .05), (4.2, 2.3, .1), tray, .03)
    for y in (-.33, 1.93):
        box((0, y, .16), (4.3, .1, .3), side, .03)
    for x in (-2.12, 2.12):
        box((x, .8, .16), (.1, 2.3, .3), dark_wood("y"), .03)
    for x, y, z, r in ((-.75, .25, .1, .16), (.62, .12, .13, -.12), (-.1, .0, .22, .04)):
        with Group("envelope", (x, y, z), r, size=1.05):
            envelope()
    with Group("seal", (2.85, -.1, 0), size=1.15):
        seal()
    with Group("vase", (-2.75, .7, 0), size=1.3):
        vase(8)
    camera((.1, -11, 6.2), (.1, .5, .42), 68)
    shoot("letter", 1500, 760, 160)


if __name__ == "__main__":
    for name, scene in dict(seal=seal_alone, still=still, letter=letter).items():
        if OPT.get("only", name) == name:
            scene()
