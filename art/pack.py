"""Turns the pictures in art/out into the files the pages load, and the outlines into code.
  python art/pack.py        (needs Pillow 11.3 or later, for AVIF)
"""
import json
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SOURCE, TARGET = ROOT / "art" / "out", ROOT / "pictures"
TARGET.mkdir(exist_ok=True)
total = 0


def save(im, name, quality, webp=0):
    global total
    im.save(TARGET / f"{name}.avif", quality=quality, speed=2)
    sizes = [(TARGET / f"{name}.avif").stat().st_size]
    if webp:
        im.save(TARGET / f"{name}.webp", quality=webp, method=6)
        sizes.append((TARGET / f"{name}.webp").stat().st_size)
    total += sum(sizes)
    print(name, im.size, " ".join(f"{s / 1024:.0f}KB" for s in sizes))


def load(name, size, mode="RGB"):
    path = SOURCE / f"{name}.png"
    if not path.exists() or (len(sys.argv) > 1 and not any(name.startswith(one) for one in sys.argv[1:])):
        return None
    im = Image.open(path).convert(mode)
    return im if im.size == size else im.resize(size, Image.LANCZOS)


# name: size, AVIF quality, WebP quality, and whether a half-size copy goes with it
FILES = {
    **{f"room-wide-{n}": ((1920, 816), 70, 78, True) for n in range(3)},
    **{f"room-tall-{n}": ((900, 1400), 70, 0, False) for n in range(3)},
    "porch-wide": ((1920, 900), 66, 78, True), "porch-tall": ((900, 1120), 64, 0, False),
    "club-wide": ((1920, 800), 66, 78, True), "club-tall": ((900, 900), 64, 0, False),
    **{f"photo-{n}": ((1100, 688), 60, 74, False) for n in ("lanterns", "kimchi", "azalea", "bell", "moon")},
    **{f"swatch-{n}": (s, 82, 0, False) for n, s in {"cork": (640, 640), "cloth-red": (400, 400), "cloth-green": (400, 400), "wood-dark": (1600, 90), "wood-pine": (1600, 933), "felt": (640, 640), "wood-ash": (1600, 90)}.items()},
}
for name, (size, avif, webp, half) in FILES.items():
    im = load(name, size)
    if im:
        save(im, name, avif, webp)
        if half:
            save(im.resize((1280, round(size[1] * 1280 / size[0])), Image.LANCZOS), f"{name}-1280", avif)
im = load("seal", (520, 760), "RGBA")
if im:  # only the seal itself, without the air round it
    im = im.crop(im.getchannel("A").point(lambda a: 255 * (a > 24)).getbbox())
    save(im.resize((96, round(im.height * 96 / im.width)), Image.LANCZOS), "seal", 80, 86)
for name, size in {"still": (1500, 760), "letter": (1500, 760)}.items():
    im = load(name, size, "RGBA")
    if im:
        save(im, name, 66, 80)

frames = {}
for frame in ("wide", "tall"):
    path = SOURCE / f"room-{frame}.json"
    if not path.exists():
        continue
    frames[frame] = {}
    for name, points in json.loads(path.read_text()).items():
        if name == "door":
            points = [points[0], points[1], points[3], points[2]]
        xs, ys = [p[0] for p in points], [p[1] for p in points]
        x, y, w, h = min(xs), min(ys), max(xs) - min(xs), max(ys) - min(ys)
        inside = " ".join(f"{(px - x) / w * 100:.1f},{(py - y) / h * 100:.1f}" for px, py in points)
        frames[frame][name] = {"x": round(x, 2), "y": round(y, 2), "w": round(w, 2), "h": round(h, 2), "points": inside}
if len(frames) == 2:
    lines = [f'  {frame}: {{\n' + "".join(f'    {name}: {{ x: {v["x"]}, y: {v["y"]}, w: {v["w"]}, h: {v["h"]}, points: "{v["points"]}" }},\n' for name, v in things.items()) + "  },\n" for frame, things in frames.items()]
    (ROOT / "js" / "room-map.js").write_text("// Where each thing stands in the picture of the room, in percent. Made by art/pack.py.\nexport const ROOM = {\n" + "".join(lines) + "};\n")
print(f"{total / 1024:.0f}KB in all")
