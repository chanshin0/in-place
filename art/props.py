"""The things in the pictures: the five tools, the pad and the seal, people, trees, hills.

Each stands with its foot at the origin and faces -y, toward the viewer.
"""
import math
import random

import bpy

from kit import Group, ball, box, cyl, knit, lathe, limbs, lin, mat, mesh, printed, sheet, tube, wood

UP = math.pi / 2
PINE = ("#c69259", "#94602f")
DARK = ("#7a5030", "#4a2d19")
PAPER = "#f8f4e6"


def pine_wood(along="x", scale=1.0):
    return wood(*PINE, along, scale)


def dark_wood(along="x", scale=1.0):
    return wood(*DARK, along, scale)


def pin(x, z, y=-.06, color="#c9a24a"):
    ball((x, y, z), (.05, .035, .05), mat(color, .25, coat=.6, metal=.5))


# ---------------------------------------------------------------- the five tools
def schedule(w=2.7):
    """The week on one large sheet, hanging from a wooden strip."""
    k = w * 1130 / 1500
    sheet(w, k, printed("schedule.png"), .07, .012, 2, (0, -.05, k / 2), (UP, 0, 0)).name = "week"
    box((0, -.08, k + .02), (w + .16, .14, .13), dark_wood(), .03)
    tube([(-w * .3, -.04, k + .08), (0, 0, k + .22), (w * .3, -.04, k + .08)], .012, mat("#d8c9a4", .9), True)
    pin(0, k + .23, -.03)


def board(w=3.1, h=2.0, photos=("p-azalea.png", "p-moon.png", "p-lanterns.png", "p-kimchi.png")):
    """Cork in a wooden frame, with sixteen years of notices on it."""
    box((0, 0, h / 2), (w - .1, .06, h - .1), mat("#bf8f5c", .95, grain=1, scale=26), .01)
    f = dark_wood()
    fz = dark_wood("z")
    for z in (.06, h - .06):
        box((0, -.045, z), (w + .02, .17, .13), f, .03)
    for x in (-w / 2 + .06, w / 2 - .06):
        box((x, -.04, h / 2), (.13, .16, h), fz, .03)
    spots = [(-.33, .72, .92, .1), (.31, .74, .86, -.07), (-.29, .28, .82, -.09), (.33, .27, .88, .06)]
    for i, ((x, z, s, r), photo) in enumerate(zip(spots, photos)):
        sheet(s, s * 640 / 900, printed(photo, .35), .035, .01, i, (x * w, -.055 - .004 * i, z * h), (UP, r, 0))
        pin(x * w, z * h + s * .3, -.1, ("#3e6f64", "#c9a24a")[i % 2])
    for i, (x, z, s, r) in enumerate([(-.01, .7, .56, -.06), (.03, .27, .54, .09)]):
        sheet(s, s * 760 / 700, printed(f"note{i + 1}.png"), .06, .008, i + 5, (x * w, -.075, z * h), (UP, r, 0))
        pin(x * w, z * h + s * .46, -.12, ("#c9a24a", "#3e6f64")[i % 2])


def binder(w=1.5):
    """Paper slips on two rings in a cloth cover, resting on a small slope."""
    d = w * 1.2
    t = .62
    cloth = mat("#7c3a33", .95, grain=.8, scale=120, sheen=.3)
    lean = (t, 0, 0)

    def on(x, up, out):
        return (x, up * math.cos(t) - out * math.sin(t), up * math.sin(t) + out * math.cos(t))
    box(on(0, d / 2, .04), (w, d, .07), cloth, .03, lean)
    for i in range(9):
        r = random.uniform(-.018, .018)
        sheet(w * .84, d * .88, mat(PAPER, .8), .012, .012, i, on(r, d / 2, .09 + i * .017), (t, 0, r))
    sheet(w * .84, d * .88, printed("slip2.png"), .02, .01, 3, on(.03, d / 2 + .02, .25), (t, 0, -.05))
    sheet(w * .84, d * .88, printed("slip.png"), .05, .01, 1, on(-.01, d / 2, .275), (t, 0, .025)).name = "slip"
    for x in (-.22, .22):
        a = [on(x * w, d * .885, .08), on(x * w, d * .9, .4), on(x * w, d * 1.0, .4), on(x * w, d * 1.02, .06)]
        tube(a, .026, mat("#c9ccc6", .2, metal=1))
    for i, c in enumerate(("#d9ac3f", "#6e9a86", "#d48aa0")):
        box(on(w * .455, d * (.78 - i * .17), .16 + i * .03), (.12, d * .12, .012), mat(c, .7), .005, lean)
    side = pine_wood("y")
    for x in (-w * .36, w * .36):
        mesh("wedge", [(x - .05, 0, 0), (x + .05, 0, 0), (x + .05, d * .82, 0), (x - .05, d * .82, 0), (x - .05, d * .82, d * .55), (x + .05, d * .82, d * .55)],
             [(0, 1, 2, 3), (3, 2, 5, 4), (0, 4, 5, 1), (0, 3, 4), (1, 5, 2)], side)


def ledger(w=2.1, glow=.9):
    """The one screen in the room, with the leave ledger open on it."""
    h = w * .72
    shell = mat("#ddd6c2", .42, sss=.05, coat=.25)
    box((0, .16, .42 + h / 2), (w, .3, h), shell, .11)
    box((0, .42, .42 + h / 2), (w * .7, .34, h * .66), shell, .14)
    box((0, .0, .45 + h / 2), (w * .9, .05, h * .84), mat("#2e3431", .4), .02)
    s = sheet(w * .87, w * .87 * 800 / 1280, printed("ledger.png", .25, glow), 0, .004, 0, (0, -.035, .46 + h / 2), (UP, 0, 0))
    s.name = "screen"
    ball((w * .42, .0, .5), .022, mat("#7fc79c", glow=2))
    cyl((0, .2, .22), .12, .46, shell, bevel=.02)
    lathe([(.0, .1), (.3, .09), (.44, .03), (.45, 0), (.45, 0)], shell, (0, .2, 0), squash=(1.1, .8))
    base = mat("#cfc7b1", .5, coat=.15)
    box((0, -.72, .05), (w * .84, .56, .08), base, .04, (.05, 0, 0))
    key = mat("#f0ead9", .5, coat=.1)
    for r in range(4):
        n = 11 if r else 6
        for c in range(n):
            wide = w * .77 / n
            box((-w * .385 + wide * (c + .5), -.92 + r * .13, .105 + r * .006), (wide * .84, .105, .05), key, .015)


def guestbook(w=2.0):
    """The guest notebook, open at this morning, with its ribbon."""
    d = w * .62
    box((0, d / 2, .03), (w * 1.05, d * 1.07, .05), mat("#2f5b4e", .9, grain=.6, scale=100, sheen=.3), .02)
    for side, name in ((-1, "pagel.png"), (1, "pager.png")):
        for layer in range(6):
            leaf = _page(side, w / 2 * (1 - .006 * (5 - layer)), d, .055 + layer * .012, printed(name) if layer == 5 else mat(PAPER, .8))
            leaf.name = name[:5] if layer == 5 else "leaf"
    tube([(.03, d * 1.0, .17), (.05, d * .4, .2), (.1, .02, .15), (.13, -.2, .03), (.1, -.36, .02)], .018, mat("#b7607f", .6, sheen=.4))


def _page(side, w, d, z, m):
    """Half of an open book: it rises from the spine and falls to the edge."""
    n = 24
    verts, uvs, faces = [], [], []
    for i in range(n + 1):
        t = i / n
        up = z + .13 * math.sin(math.pi * min(1, t * 1.15)) * (1 - t * .55) + .02
        for v in (0, 1):
            verts.append((side * t * w, v * d, up))
            uvs.append((t if side > 0 else 1 - t, v))
    for i in range(n):
        a = [2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1]
        faces.append(a if side > 0 else a[::-1])
    o = mesh("page", verts, faces, m, True, uvs)
    q = o.modifiers.new("s", "SOLIDIFY")
    q.thickness = .01
    return o


def pad(w=1.35):
    """The pad where a request is written, and a pencil."""
    d = w * 1300 / 1100
    for i in range(7):
        sheet(w, d, mat(PAPER, .85), .012, .012, i, (random.uniform(-.008, .008), d / 2, .012 + i * .014), (0, 0, random.uniform(-.012, .012)))
    sheet(w, d, printed("pad.png"), .06, .01, 8, (0, d / 2, .118), (0, 0, .01)).name = "request"
    box((0, d - .03, .08), (w * 1.02, .1, .19), mat("#2f5b4e", .85, sheen=.3), .02)


def pencil(at, turn, length=1.25, color="#d9a441"):
    x, y, z = at
    c, s = math.cos(turn), math.sin(turn)

    def on(t):
        return (x + c * t, y + s * t, z + .036)
    rot = (0, UP, turn)
    cyl(on(length / 2), .034, length, mat(color, .35, coat=.6), rot, .003, sides=6)
    cyl(on(length + .055), .033, .11, mat("#e6c79a", .7), rot, .001, r2=.009, sides=24)
    cyl(on(length + .12), .01, .03, mat("#2a2a2c", .4), rot, .001, r2=.001, sides=16)
    cyl(on(-.04), .035, .08, mat("#c7c7c0", .25, metal=1), rot, .003)
    cyl(on(-.105), .034, .07, mat("#cf8e8a", .8), rot, .01)


def seal(size=1.0):
    """A turned wooden handle on a square seal, beside its tin of vermilion."""
    z = size
    lathe([(.13 * z, .2 * z), (.12 * z, .3 * z), (.085 * z, .46 * z), (.1 * z, .6 * z), (.17 * z, .74 * z), (.18 * z, .86 * z), (.12 * z, .97 * z), (0, 1.0 * z)], wood("#a8683a", "#6d3c1d", "z", 1.4, .32))
    lathe([(.14 * z, .2 * z), (.155 * z, .22 * z), (.155 * z, .25 * z), (.13 * z, .27 * z)], mat("#c79a45", .22, metal=1))
    box((0, 0, .13 * z), (.36 * z, .36 * z, .17 * z), dark_wood(), .02)
    box((0, 0, .025 * z), (.31 * z, .31 * z, .05 * z), mat("#b32c1b", .5), .006)


def ink_tin(r=.3):
    lathe([(0, 0), (r, 0), (r, 0), (r, .13), (r * .97, .14), (r * .9, .13), (r * .88, .09)], mat("#b9b4a4", .28, metal=.9))
    lathe([(r * .88, .08), (r * .84, .115), (r * .5, .125), (0, .12)], mat("#b32c1b", .75, grain=.6, scale=30))


# ---------------------------------------------------------------- small company
def desk_lamp(on=0.0):
    brass = mat("#b98b46", .3, metal=1)
    lathe([(0, .07), (.3, .06), (.36, .03), (.36, 0), (.36, 0)], brass)
    tube([(0, 0, .05), (0, 0, 1.2)], .03, brass)
    shade = mat("#f4dfb2", .8, through=.6, glow=on, grain=.3, scale=80)
    lathe([(.27, 1.82), (.3, 1.8), (.46, 1.42), (.58, 1.06), (.58, 1.05)], shade)
    ball((0, 0, 1.3), .1, mat("#ffdca0", glow=on * 14))


def kettle(size=1.0):
    iron = mat("#3f4a47", .45, coat=.15, grain=.5, scale=40)
    k = size
    lathe([(0, 0), (.3 * k, 0), (.42 * k, .08 * k), (.46 * k, .26 * k), (.36 * k, .44 * k), (.18 * k, .5 * k), (.17 * k, .52 * k), (.1 * k, .56 * k), (0, .57 * k)], iron)
    ball((0, 0, .62 * k), .05 * k, iron)
    tube([(.4 * k, 0, .22 * k), (.58 * k, 0, .34 * k), (.68 * k, 0, .47 * k)], [.075 * k, .055 * k, .04 * k], iron)
    tube([(-.3 * k, 0, .42 * k), (-.3 * k, 0, .82 * k), (.0, 0, 1.0 * k), (.3 * k, 0, .82 * k), (.3 * k, 0, .42 * k)], .026 * k, mat("#8a6a42", .5))


def cup(color="#dfe5da", tea=True, k=1.0):
    lathe([(0, .02 * k), (.1 * k, 0), (.11 * k, .03 * k), (.17 * k, .12 * k), (.19 * k, .3 * k), (.18 * k, .31 * k), (.16 * k, .28 * k), (.13 * k, .12 * k), (0, .08 * k)], mat(color, .22, sss=.1, coat=.7))
    if tea:
        cyl((0, 0, .235 * k), .165 * k, .01, mat("#a8762c", .08, coat=1), bevel=.001)


def vase(seed=1, k=1.0):
    """A small jar with one branch of azalea."""
    r = random.Random(seed)
    lathe([(0, 0), (.13 * k, 0), (.24 * k, .12 * k), (.26 * k, .3 * k), (.12 * k, .46 * k), (.09 * k, .52 * k), (.11 * k, .57 * k), (.08 * k, .55 * k)], mat("#9fb3a6", .25, sss=.05, coat=.6))
    for _ in range(4):
        a = r.uniform(0, 6.28)
        lean = r.uniform(.25, .5) * k
        top = (math.cos(a) * lean, math.sin(a) * lean * .5, r.uniform(1.0, 1.45) * k)
        mid = (top[0] * .35, top[1] * .35, .85 * k)
        tube([(0, 0, .4 * k), mid, top], [.018 * k, .014 * k, .007 * k], mat("#5e4632", .8))
        for _ in range(7):
            t = r.uniform(.35, 1.05)
            at = [mid[i] + (top[i] - mid[i]) * t + r.uniform(-.07, .07) * k for i in range(3)]
            flower(at, r.uniform(.075, .11) * k, r)


def flower(at, size, r, colors=("#d8628f", "#e78fb0", "#c94a7c")):
    """Five paper petals."""
    m = mat(r.choice(colors), .7, sss=.15, through=.25)
    tx, ty, tz = r.uniform(-.9, .9), r.uniform(-.9, .4), r.uniform(0, 6.28)
    verts, faces = [(0, 0, 0)], []
    for i in range(5):
        a = i * 2 * math.pi / 5
        base = len(verts)
        for d, rad, z in ((-.52, .62, .3), (-.3, 1, .52), (0, 1.1, .5), (.3, 1, .52), (.52, .62, .3)):
            verts.append((math.cos(a + d) * rad * size, math.sin(a + d) * rad * size, z * size))
        faces += [(0, base + j, base + j + 1) for j in range(4)]
    o = mesh("flower", verts, faces, m, True)
    o.location, o.rotation_euler = at, (tx + .9, ty, tz)
    return o


# ---------------------------------------------------------------- outside
def person(coat="#b4552c", scarf="#efe1b8", hair="#35291f", bun=True, hat=None, pose="stand", look=0.0, hands=None, trousers="#4a4f5c", k=1.0):
    """Someone, seen best from behind; their front is +y. pose is "stand" or "sit" (legs crossed,
    on a floor). look turns the head. hands are two points, left and right, that they reach."""
    wool, cloth, skin = knit(coat), mat(trousers, .95, grain=.5, scale=60, sheen=.2), mat("#e3b893", .6, sss=.2)
    up = .82 if pose == "stand" else 0
    with Group("body", size=k):
        limbs([  # the coat: hem, waist, shoulders, neck
            [((0, 0, up + .1), (.4, .3, .12)), ((0, 0, up + .42), (.36, .26, .2)), ((0, .01, up + .82), (.37, .25, .18)), ((0, .01, up + .98), (.27, .2, .14)), ((0, .02, up + 1.1), (.15, .14, .1))],
            *[[((x * .3, 0, up + .93), .16), ((x * .4, 0, up + .88), .15)] for x in (-1, 1)],
            *[_arm(x, up, hand) for x, hand in zip((-1, 1), hands or [(-.5, .1, up + .16), (.5, .1, up + .16)])],
        ], wool, .028, 8)
        for x, y, z in hands or [(-.5, .1, up + .16), (.5, .1, up + .16)]:
            ball((x, y + .03, z - .05), (.085, .095, .1), skin, 32)
        # the hem, so that it reads as a coat
        lathe([(.37, up + .02), (.43, up - .01), (.44, up + .05), (.4, up + .1)], wool, squash=(1, .76))
        if pose == "stand":
            for x in (-.17, .17):
                limbs([[((x, 0, .95), .19), ((x * 1.05, .02, .5), .15), ((x * 1.1, 0, .16), .125)]], cloth, .03, 6)
                limbs([[((x * 1.1, -.04, .1), (.13, .15, .1)), ((x * 1.2, .17, .075), (.125, .17, .08))]], mat("#6b4a33", .75), .025, 6)
                box((x * 1.14, .06, .02), (.27, .46, .05), mat("#3a2c22", .9), .02)
        else:
            for x in (-1, 1):  # knees out to the sides, shins folded in front
                limbs([[((x * .2, .05, .17), .2), ((x * .66, .3, .19), .17), ((x * .72, .38, .17), .155), ((-x * .02, .62, .12), .115)]], cloth, .03, 6)
        with Group("head", (0, .02, up + 1.12), look):
            wrap = knit(scarf)  # one loose turn, higher at the nape, and an end hanging down the back
            loop = [((math.cos(a) * .165, math.sin(a) * .15, .075 - math.sin(a) * .035 + .012 * math.sin(3 * a)), .072 + .012 * math.sin(2 * a + 1)) for a in (i * math.pi / 8 for i in range(17))]
            limbs([loop, [((.1, -.2, .07), (.08, .05, .07)), ((.14, -.275, -.08), (.085, .035, .08)), ((.16, -.31, -.3), (.095, .032, .08))]], wrap, .02, 5)
            ball((0, .02, .42), (.26, .265, .295), skin)
            ball((0, .285, .4), (.032, .04, .035), skin, 24)
            for x in (-1, 1):
                ball((x * .26, .0, .4), (.035, .06, .075), skin, 24)
                ball((x * .1, .265, .455), .024, mat("#2b221c", .4), 16)
                ball((x * .15, .235, .375), (.05, .02, .036), mat("#e29a84", .8), 16)
            strands = mat(hair, .55, grain=1, scale=22, stretch=(6, 6, .7), sheen=.2)
            if hat:
                ball((0, -.03, .4), (.272, .262, .25), strands)
                lathe([(.285, .5), (.29, .56), (.27, .68), (.15, .8), (0, .83)], knit(hat), (0, .01, 0))
                lathe([(.28, .46), (.32, .48), (.315, .58), (.285, .6)], knit(hat), (0, .01, 0))
                ball((0, 0, .87), .08, knit("#f1ead8"))
            else:
                limbs([[((0, -.045, .5), (.275, .25, .25)), ((0, -.07, .36), (.262, .22, .22))], [((-.17, .11, .59), (.12, .1, .1)), ((.17, .11, .59), (.12, .1, .1))]], strands, .022, 6)
                if bun:
                    ball((0, -.14, .82), (.135, .13, .12), strands)
                    lathe([(.1, 0), (.12, .015), (.1, .03)], mat("#b7607f", .6), (0, -.12, .73))


def _arm(x, up, hand):
    """A sleeve from the shoulder to a hand, the elbow a little out and down."""
    s, h = (x * .4, 0, up + .88), hand
    reach = math.dist(s, h)
    out = math.sqrt(max(0, .41 ** 2 - (reach / 2) ** 2)) + .04
    e = ((s[0] + h[0]) / 2 + x * out * .75, (s[1] + h[1]) / 2 - out * .35, (s[2] + h[2]) / 2 - out * .3)
    return [(s, .15), (e, .125), (h, .1)]


def backpack(color="#3f6075", k=1.0):
    cloth = mat(color, .9, grain=.6, scale=90, sheen=.3)
    box((0, 0, .5 * k), (.72 * k, .42 * k, .96 * k), cloth, .16 * k)
    box((0, -.24 * k, .34 * k), (.5 * k, .16 * k, .4 * k), mat("#35505f", .9, grain=.6, scale=90), .07 * k)
    box((0, -.06 * k, .98 * k), (.62 * k, .44 * k, .16 * k), mat("#35505f", .9, grain=.6, scale=90), .07 * k)
    tube([(-.1 * k, 0, 1.02 * k), (0, 0, 1.2 * k), (.1 * k, 0, 1.02 * k)], .028 * k, mat("#8a6a42", .7))
    for x in (-.16, .16):
        box((x * k, -.29 * k, .7 * k), (.06 * k, .03 * k, .5 * k), mat("#8a6a42", .7), .01)
    tube([(-.42 * k, 0, 1.08 * k), (.42 * k, 0, 1.08 * k)], .1 * k, knit("#c9b98a"))


def tree(k=1.0, color="#3d6b52", seed=0, snow=False):
    """A felted pine: soft tiers, one on another, on a stick."""
    r = random.Random(seed)
    cyl((0, 0, .3 * k), .1 * k, .7 * k, mat("#6b452a", .9, grain=.6), bevel=.01, sides=16)
    c = [int(color[i:i + 2], 16) for i in (1, 3, 5)]
    levels = 4
    for i in range(levels):
        t = i / (levels - 1)
        rad, z, hi = (.84 - .5 * t) * k, (.5 + 1.5 * t) * k, (1.0 - .12 * t) * k
        shade = "#" + "".join(f"{max(0, min(255, int(v * (.86 + .28 * t) + r.uniform(-6, 6)))):02x}" for v in c)
        felt = mat(shade, .95, grain=.9, scale=24, sheen=.35)
        lean = (r.uniform(-.03, .03) * k, r.uniform(-.03, .03) * k, 0)
        lathe([(0, z + .1 * k), (rad * .7, z + .02 * k), (rad * .96, z), (rad, z + .09 * k), (rad * .82, z + hi * .3), (rad * .42, z + hi * .68), (rad * .13, z + hi * .96), (0, z + hi)], felt, lean, 40)
        if snow:
            lathe([(rad * .93, z + .17 * k), (rad * .95, z + .2 * k), (rad * .8, z + hi * .37), (rad * .42, z + hi * .74), (rad * .13, z + hi * 1.02), (0, z + hi * 1.05)], mat("#f3f6f8", .8, sss=.2), lean, 40)


def bush(k=1.0, seed=0, bloom=True):
    r = random.Random(seed)
    for _ in range(9):
        ball((r.uniform(-.4, .4) * k, r.uniform(-.2, .2) * k, r.uniform(.1, .3) * k), r.uniform(.18, .27) * k, mat("#4d7a50", .95, grain=1, scale=24, sheen=.3), 24)
    if bloom:
        for _ in range(95):
            a, b = r.uniform(0, 6.28), r.uniform(-.1, 1.5)
            flower((math.cos(a) * math.cos(b) * .62 * k, math.sin(a) * math.cos(b) * .4 * k, (.2 + math.sin(b) * .42) * k), r.uniform(.07, .11) * k, r)


def pine(k=1.0, seed=0, color="#3f6b4c", snow=False):
    """A red pine of the kind that grows on these ridges: a bent trunk, flat clouds of needles."""
    r = random.Random(seed)
    bark = mat("#94573a", .95, grain=1, scale=14, stretch=(1, 1, .4))
    side = r.choice((-1, 1))
    spine = [(0, 0, 0), (side * .16, 0, .8), (-side * .1, .05, 1.6), (side * .14, 0, 2.3), (side * .05, 0, 2.9)]
    with Group("pine", size=k):
        tube(spine, [.12, .1, .085, .06, .03], bark)
        c = [int(color[i:i + 2], 16) for i in (1, 3, 5)]
        crowns = [(spine[2], -side * .72, .62), (spine[2], side * .6, .5), (spine[3], side * .72, .6), (spine[3], -side * .52, .52), (spine[4], 0, .66)]
        for i, ((x, y, z), dx, w) in enumerate(crowns):
            at = (x + dx, y + r.uniform(-.25, .25), z + r.uniform(.12, .3))
            if dx:
                tube([(x, y, z - .12), (x + dx * .5, at[1] * .5, z + .02), (at[0], at[1], at[2] - .05)], [.045, .035, .02], bark)
            shade = "#" + "".join(f"{max(0, min(255, int(v * (.84 + .09 * i) + r.uniform(-5, 5)))):02x}" for v in c)
            puffs = [[((at[0] + r.uniform(-.55, .55) * w, at[1] + r.uniform(-.4, .4) * w, at[2] + r.uniform(-.03, .1)), (r.uniform(.34, .5) * w * 1.25, r.uniform(.34, .5) * w, .16 + .07 * w))] for _ in range(9)]
            limbs(puffs, mat(shade, .97, grain=1, scale=16, sheen=.4), .045, 3)
            if snow:
                limbs([[((p[0], p[1], p[2] + .1), (q[0] * .86, q[1] * .86, q[2] * .8))] for ((p, q),) in puffs], mat("#f1f5f9", .8, sss=.2, grain=.3, scale=20), .045, 4)


def mountain(width, base, height, color, y, seed, trees=5200, size=.27):
    """One wooded ridge: a worn, uneven line, with small trees all over its near side."""
    r = random.Random(seed)
    waves = [(r.uniform(.8, 1.15) * f, r.uniform(0, 6.28), a) for f, a in ((1, .42), (2.1, .2), (4.3, .08), (9, .03))]

    def crest(x):
        t = x / width * 6.28 * 1.6
        return base + height * (.5 + sum(a * (1 - 2 * math.sqrt(math.sin(t * f * .5 + p) ** 2 + .02)) for f, p, a in waves))

    def on(x, t):
        return (x + .5 * math.sin(t * 9 + x), y - t * 5, crest(x + t * .8) - t * (height + 2.4) - .25 * math.sin(x * 2.3 + t * 7) * t)
    n, d = 150, 16
    verts = [on(-width / 2 + width * i / n, j / d) for j in range(d + 1) for i in range(n + 1)]
    ground = mat(color, .97, grain=.7, scale=3, sheen=.4)
    mesh("mountain", verts, [(j * (n + 1) + i, (j + 1) * (n + 1) + i, (j + 1) * (n + 1) + i + 1, j * (n + 1) + i + 1) for j in range(d) for i in range(n)], ground, True)
    # the trees are four meshes, one a shade, so that a whole wood costs no more than four things
    c = [int(color[i:i + 2], 16) for i in (1, 3, 5)]
    rows, around = 5, 8
    ball_v = [(0, 0, 1)] + [(math.sin(math.pi * j / rows) * math.cos(6.283 * i / around), math.sin(math.pi * j / rows) * math.sin(6.283 * i / around), math.cos(math.pi * j / rows)) for j in range(1, rows) for i in range(around)] + [(0, 0, -1)]
    last = len(ball_v) - 1
    ball_f = [(0, 1 + i, 1 + (i + 1) % around) for i in range(around)] + [(last, last - around + (i + 1) % around, last - around + i) for i in range(around)]
    ball_f += [(1 + j * around + i, 1 + (j + 1) * around + i, 1 + (j + 1) * around + (i + 1) % around, 1 + j * around + (i + 1) % around) for j in range(rows - 2) for i in range(around)]
    for kind in range(4):
        verts, faces = [], []
        for _ in range(trees // 4):
            x, t = r.uniform(-width / 2, width / 2), r.random() ** 1.7 * .8
            s = size * r.uniform(.6, 1.15)
            px, py, pz = on(x, t)
            first = len(verts)
            verts += [(px + v[0] * s * 1.1, py - .1 + v[1] * s * .8, pz + s * .35 + v[2] * s) for v in ball_v]
            faces += [tuple(first + i for i in f) for f in ball_f]
        shade = "#" + "".join(f"{int(v * (.8 + .11 * kind)):02x}" for v in c)
        mesh("wood", verts, faces, mat(shade, .97, grain=.8, scale=2, sheen=.4), True)


def mist(x, y, z, width, height, color="#f3efe2", amount=.75):
    """A bank of morning mist lying between two ridges."""
    m = bpy.data.materials.new("mist")
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    tc, sp, ramp = n.new("ShaderNodeTexCoord"), n.new("ShaderNodeSeparateXYZ"), n.new("ShaderNodeValToRGB")
    no, mul, clear, glow, mix = n.new("ShaderNodeTexNoise"), n.new("ShaderNodeMath"), n.new("ShaderNodeBsdfTransparent"), n.new("ShaderNodeEmission"), n.new("ShaderNodeMixShader")
    l.new(tc.outputs["Generated"], sp.inputs[0])
    l.new(sp.outputs[1], ramp.inputs[0])
    ramp.color_ramp.interpolation = "EASE"
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[0].color = .2, (1, 1, 1, 1)
    ramp.color_ramp.elements[1].position, ramp.color_ramp.elements[1].color = 1, (0, 0, 0, 1)
    no.inputs["Scale"].default_value = 3
    l.new(tc.outputs["Generated"], no.inputs["Vector"])
    mul.operation = "MULTIPLY"
    l.new(ramp.outputs[0], mul.inputs[0])
    l.new(no.outputs["Fac"], mul.inputs[1])
    more = n.new("ShaderNodeMath")
    more.operation, more.use_clamp = "MULTIPLY", True
    more.inputs[1].default_value = amount * 1.8
    l.new(mul.outputs[0], more.inputs[0])
    glow.inputs[0].default_value = lin(color)
    l.new(more.outputs[0], mix.inputs[0])
    l.new(clear.outputs[0], mix.inputs[1])
    l.new(glow.outputs[0], mix.inputs[2])
    l.new(mix.outputs[0], n["Material Output"].inputs[0])
    bpy.ops.mesh.primitive_plane_add(size=1, location=(x, y, z), rotation=(UP, 0, 0))
    o = bpy.context.object
    o.scale = (width, height, 1)
    o.data.materials.append(m)
    o.visible_shadow = o.visible_diffuse = False
