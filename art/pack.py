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


LANGS = ("en", "ko")
# name: size, AVIF quality, WebP quality, and whether a half-size copy goes with it
FILES = {
    **{f"room-wide-{lang}-{n}": ((2400, 1100), 68, 78 * (n == 0), True) for n in range(3) for lang in LANGS},
    **{f"room-tall-{lang}-{n}": ((1125, 1720), 68, 0, False) for n in range(3) for lang in LANGS},
    **{f"porch-wide-{lang}": ((2400, 1100), 64, 78, True) for lang in LANGS}, **{f"porch-tall-{lang}": ((1125, 1400), 64, 0, False) for lang in LANGS},
    **{f"club-wide-{lang}": ((2400, 1000), 64, 78, True) for lang in LANGS}, **{f"club-tall-{lang}": ((1125, 1125), 64, 0, False) for lang in LANGS},
    **{f"photo-{n}": ((1100, 688), 60, 74, False) for n in ("lanterns", "kimchi", "azalea", "bell", "moon")},
    **{f"swatch-{n}": (s, 82, 0, False) for n, s in {"cork": (640, 640), "cloth-red": (400, 400), "cloth-green": (400, 400), "wood-dark": (1600, 90), "wood-ash": (1600, 90)}.items()},
}
for name, (size, avif, webp, half) in FILES.items():
    im = load(name, size)
    if im:
        save(im, name, avif, webp)
        if half:
            save(im.resize((1280, round(size[1] * 1280 / size[0])), Image.LANCZOS), f"{name}-1280", avif)
# The desk tops go on under a whole page: quieter than in the room, and laid end to end without a joint.
for name, color in {"wood-pine": (216, 184, 150), "ash": (222, 200, 166)}.items():
    im = load(f"swatch-{name}", (1600, 1200))
    if im:
        mean = im.resize((1, 1), Image.BOX).getpixel((0, 0))
        im = Image.merge("RGB", [band.point(lambda v, m=m, c=c: round(c + (v - m) * .55)) for band, m, c in zip(im.split(), mean, color)])
        fold = Image.linear_gradient("L").resize((1600, 240))
        top = Image.composite(im.crop((0, 0, 1600, 240)), im.crop((0, 960, 1600, 1200)), fold)
        im.paste(top, (0, 0))
        save(im.crop((0, 0, 1600, 960)), f"swatch-{name}", 74)
im = load("seal", (520, 760), "RGBA")
if im:  # only the seal itself, without the air round it
    im = im.crop(im.getchannel("A").point(lambda a: 255 * (a > 24)).getbbox())
    save(im.resize((96, round(im.height * 96 / im.width)), Image.LANCZOS), "seal", 80, 86)
for name, size in {"still-en": (1500, 760), "still-ko": (1500, 760), "letter": (1500, 760)}.items():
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
