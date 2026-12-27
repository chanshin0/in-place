"""The Slow Walkers' room, at seven in the evening: another house, made at the same bench.
Blue felt and ash instead of plaster and pine; one bulb instead of the sun.
  blender -b --factory-startup -P art/club.py -- art/out frame=wide|tall lang=en|ko
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from kit import *  # noqa: E402,F403
from props import *  # noqa: E402,F403

ASH = ("#dcc39a", "#b99868")
FRAMES = {
    "wide": dict(px=(2400, 1000), across=15.6, middle=2.3, hats=[-6.25, -5.05, -3.85, -2.65, -1.45, -.25], board=(3.95, 1.0)),
    "tall": dict(px=(1125, 1125), across=7.2, middle=2.2, hats=[-2.95, -1.9, -.85], board=(1.72, .72)),
}
WOOL = ["#c78a35", "#8b3f3a", "#dfd6bd", "#4f7460", "#b8623b", "#6c5b86"]


def boots(color):
    leather = mat(color, .6, grain=.5, scale=30, coat=.1)
    for s in (-1, 1):
        x = s * .25
        ball((x, -.18, .17), (.19, .36, .17), leather)
        lathe([(.17, .12), (.19, .3), (.18, .52), (.2, .62), (.17, .64), (.13, .5)], leather, (x, .02, 0), squash=(1, 1.15))
        box((x, -.14, .04), (.36, .76, .09), mat("#3a2c22", .9), .04)
        lathe([(.19, .56), (.24, .6), (.23, .7), (.17, .72)], knit("#e9e0c8"), (x, .02, 0), squash=(1, 1.15))
        for i in range(3):
            tube([(x - .09, -.2 + i * .06, .3 + i * .07), (x, -.25 + i * .06, .33 + i * .07), (x + .09, -.2 + i * .06, .3 + i * .07)], .016, mat("#e8c46a", .8))


def beanie(color):
    lathe([(.3, .06), (.31, .15), (.28, .34), (.16, .47), (0, .5)], knit(color))
    lathe([(.29, 0), (.34, .03), (.335, .13), (.3, .16)], knit(color))
    ball((0, 0, .56), .1, knit("#f1ead8"))


def club(frame):
    f = FRAMES[frame]
    start((.3, .38, .6), .4)
    felt = mat("#4a6b88", .98, grain=.8, scale=70, sheen=.6)
    ash, ashz = wood(*ASH), wood(*ASH, "z")
    box((0, 3.12, 3), (30, .24, 9), felt, .001)
    box((0, 3.02, .1), (30, .12, .34), ash, .03)
    for i in range(6):
        box((random.uniform(-.3, .3), 2.6 - i * .82, -.1), (30, .81, .2), wood(*ASH, "x", .9), .02)
    # a rail of pegs: a hat for each walker, a stick, and a pair of boots under it
    xs = f["hats"]
    box(((xs[0] + xs[-1]) / 2, 2.96, 2.8), (xs[-1] - xs[0] + 1.1, .1, .3), ash, .04)
    for i, x in enumerate(xs):
        cyl((x, 2.76, 2.8), .06, .36, ashz, (UP - .25, 0, 0), .02)
        with Group("hat", (x, 2.62, 2.46), size=1.12, tilt=.12):
            beanie(WOOL[i])
        with Group("boots", (x * .92, 1.85, 0), random.uniform(-.12, .12), size=.95):
            boots(("#7a4a2c", "#5d4330", "#8a5a38", "#4a3a30", "#94643c", "#6b4a35")[i])
        top = (x + .56, 2.7, 2.25)
        if i % 2 == 0 and x + .8 < f["board"][0] - 2.7 * f["board"][1]:
            tube([(x + .5, 2.2, .02), (x + .54, 2.5, 1.2), top], .035, wood("#b98a58", "#7d5530", "z"))
            ball(top, .07, wood("#b98a58", "#7d5530", "z"))
    # the board with the sheet everyone signs
    bx, k = f["board"]
    with Group("board", (bx, 2.94, .85), size=k):
        box((0, 0, 1.6), (5.1, .06, 3.2), mat("#c39a68", .95, grain=1, scale=26), .01)
        for z in (.05, 3.15):
            box((0, -.045, z), (5.24, .17, .16), ash, .03)
        for x in (-2.55, 2.55):
            box((x, -.04, 1.6), (.16, .16, 3.2), ashz, .03)
        sheet(2.1, 2.1 * 1620 / 1300, printed("signup.png"), .06, .012, 2, (-1.15, -.07, 1.62), (UP, .02, 0))
        pin(-1.15, 2.8, -.13)
        sheet(1.8, 1.8 * 820 / 1100, printed("map.png"), .05, .01, 4, (1.22, -.07, 2.32), (UP, -.04, 0))
        pin(1.22, 2.9, -.12)
        sheet(1.1, 1.1 * 900 / 800, printed("clubnote.png"), .06, .01, 6, (1.05, -.07, .85), (UP, .05, 0))
        pin(1.05, 1.44, -.12)
        with Group("bell", (2.05, -.12, .9)):
            lathe([(.02, .26), (.09, .24), (.12, .12), (.17, 0), (.16, 0)], mat("#d2a548", .25, metal=1))
    # the bulb that everybody meets under
    x = bx - (4.1 if frame == "wide" else 1.9)
    tube([(x, 1.4, 8), (x, 1.4, 5.35 if frame == "wide" else 4.75)], .02, mat("#2c2a28", .6))
    z = 5.05 if frame == "wide" else 4.45
    lathe([(.1, .36), (.13, .3), (.5, .06), (.62, -.12), (.61, -.12)], mat("#e9e2cf", .4, coat=.4), (x, 1.4, z))
    ball((x, 1.4, z - .1), .15, mat("#ffdca0", glow=12))
    lamp((x, 1.0, z - .3), 380, .16, (1, .74, .44))
    area((-6, -9, 6), 520, 6, (1, .84, .66), (-2, 1, 1.5))
    w, h = f["px"]
    long = f["across"] * max(1, h / w)
    camera((0, -12.5, 3.4), (0, 3, 3.4), 36 * 15.5 / long, shift=(0, (f["middle"] - 3.4) / long))
    shoot(f"club-{frame}-{LANG}", w, h, 128, .3)


club(OPT.get("frame", "wide"))
