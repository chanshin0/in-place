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
    **{f"room-tall-{lang}-{n}": ((1125, 1750), 68, 0, False) for n in range(3) for lang in LANGS},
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
        im = Image.merge("RGB", [band.point(lambda v, m=m, c=c: round(c + (v - m) * .24)) for band, m, c in zip(im.split(), mean, color)])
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



def edges(mask):
    """Every separate shape in a cut-out, as closed runs of corners round it."""
    w, h = mask.size
    on = mask.tobytes()
    inside = lambda x, y: 0 <= x < w and 0 <= y < h and on[y * w + x]  # noqa: E731
    follow = {}
    for y in range(h):
        for x in range(w):
            if on[y * w + x]:  # the four sides that have nothing beyond them, clockwise
                for beyond, start, end in (((x, y - 1), (x, y), (x + 1, y)), ((x + 1, y), (x + 1, y), (x + 1, y + 1)), ((x, y + 1), (x + 1, y + 1), (x, y + 1)), ((x - 1, y), (x, y + 1), (x, y))):
                    if not inside(*beyond):
                        follow.setdefault(start, []).append(end)
    runs = []
    while follow:
        first = at = next(iter(follow))
        run = []
        while at in follow:
            run.append(at)
            to = follow[at].pop()
            if not follow[at]:
                del follow[at]
            at = to
            if at == first:
                break
        area = abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(run, run[1:] + run[:1]))) / 2
        turning = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(run, run[1:] + run[:1]))
        if area > 150 and turning > 0:  # not the holes, not specks
            runs.append(run)
    return runs


def simpler(run, far=1.1):
    """Fewer corners, none further than `far` from the line they stood on."""
    if len(run) < 3:
        return run
    (ax, ay), (bx, by) = run[0], run[-1]
    long = max(((bx - ax) ** 2 + (by - ay) ** 2) ** .5, 1e-6)
    off = [abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / long if long > .01 else ((x - ax) ** 2 + (y - ay) ** 2) ** .5 for x, y in run]
    at = max(range(len(run)), key=off.__getitem__)
    return simpler(run[:at + 1], far)[:-1] + simpler(run[at:], far) if off[at] > far else [run[0], run[-1]]


rooms = {}
for frame in ("wide", "tall"):
    path = SOURCE / f"room-{frame}.json"
    if not path.exists():
        continue
    where = json.loads(path.read_text())
    things = {"door": ([where.pop("door")], (100, 100))}
    for tool in ("schedule", "board", "guestbook", "binder", "ledger", "pad"):
        cut = Image.open(SOURCE / f"cut-{frame}-{tool}.png").getchannel("A").point(lambda a: 255 * (a > 127))
        halves = [(run[:len(run) // 2 + 1], run[len(run) // 2:] + run[:1]) for run in edges(cut)]
        things[tool] = [simpler(a)[:-1] + simpler(b)[:-1] for a, b in halves], cut.size
    lines = []
    for name, (runs, (w, h)) in things.items():
        runs = [[(x / w * 100, y / h * 100) for x, y in run] for run in runs]
        xs, ys = [p[0] for run in runs for p in run], [p[1] for run in runs for p in run]
        x, y, wide, high = min(xs), min(ys), max(xs) - min(xs), max(ys) - min(ys)
        line = "".join("M" + "L".join(f"{(px - x) / wide * 100:.1f} {(py - y) / high * 100:.1f}" for px, py in run) + "Z" for run in runs)
        lines.append(f'    {name}: {{ x: {x:.2f}, y: {y:.2f}, w: {wide:.2f}, h: {high:.2f}, line: "{line}" }},\n')
    papers = "".join(f"    {name}: {json.dumps(corners)},\n" for name, corners in where.items())
    rooms[frame] = "".join(lines), papers
if len(rooms) == 2:
    say = lambda i: "".join(f"  {frame}: {{\n{both[i]}  }},\n" for frame, both in rooms.items())  # noqa: E731
    (ROOT / "js" / "room-map.js").write_text(
        "// Where each thing stands in the picture of the room, in percent, and the line round it, in\n// percent of its own box. Made by art/pack.py.\nexport const ROOM = {\n" + say(0)
        + "};\n\n// The four corners of what is written on: top left, top right, bottom right, bottom left.\nexport const PAPERS = {\n" + say(1) + "};\n")
print(f"{total / 1024:.0f}KB in all")
