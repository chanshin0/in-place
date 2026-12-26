"""Flat pieces of the room's own materials, for the edges of the opened tools on the page.
  blender -b --factory-startup -P art/swatches.py -- art/out
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from kit import *  # noqa: E402,F403
from props import dark_wood, pine_wood  # noqa: E402

PIECES = {
    "cork": (4, 4, 640, 640, lambda: mat("#c79a68", .95, grain=1, scale=26)),
    "cloth-red": (1.6, 1.6, 400, 400, lambda: mat("#7c3a33", .95, grain=.8, scale=120, sheen=.3)),
    "cloth-green": (1.6, 1.6, 400, 400, lambda: mat("#2f5b4e", .95, grain=.7, scale=110, sheen=.3)),
    "wood-dark": (9, .5, 1600, 90, dark_wood),
    "wood-pine": (12, 7, 1600, 933, pine_wood),
    "felt": (3, 3, 640, 640, lambda: mat("#4a6b88", .98, grain=.8, scale=70, sheen=.6)),
    "wood-ash": (9, .5, 1600, 90, lambda: wood("#dcc39a", "#b99868")),
}
for name, (w, h, px, py, make) in PIECES.items():
    if OPT.get("only", name) != name:
        continue
    start((1, .97, .92), .55)
    m = make()
    if name == "wood-pine":
        for i in range(8):
            box((random.uniform(-1, 1), -3.6 + i * 1.02, -.1), (30, 1.012, .2), m, .015)
    else:
        box((0, 0, -.1), (w * 2, h * 2, .2), m, .001)
    sun((-.5, .5, .8), 2.3, (1, .94, .84), .05)
    camera((0, 0, 10), (0, 0, 0), 36 * 10 / max(w, h))
    bpy.context.scene.camera.rotation_euler = (0, 0, 0)
    shoot(f"swatch-{name}", px, py, 96)
