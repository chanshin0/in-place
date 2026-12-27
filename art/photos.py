"""The five photographs on the old notice board: small sets, one camera, one light each.
  blender -b --factory-startup -P art/photos.py -- art/out [only=lanterns]
"""
import math
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from kit import *  # noqa: E402,F403
from props import *  # noqa: E402,F403


def sky(top, low, y=16, strength=1.0):
    """A painted cloth behind the set."""
    m, n, l, b = [None] * 4
    m = bpy.data.materials.new("sky")
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    tc, sp, rp, em = n.new("ShaderNodeTexCoord"), n.new("ShaderNodeSeparateXYZ"), n.new("ShaderNodeValToRGB"), n.new("ShaderNodeEmission")
    l.new(tc.outputs["Generated"], sp.inputs[0])
    l.new(sp.outputs[1], rp.inputs[0])
    rp.color_ramp.elements[0].color, rp.color_ramp.elements[1].color = lin(low), lin(top)
    rp.color_ramp.elements[0].position, rp.color_ramp.elements[1].position = .35, .8
    l.new(rp.outputs[0], em.inputs[0])
    em.inputs[1].default_value = strength
    l.new(em.outputs[0], n["Material Output"].inputs[0])
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, y, 5), rotation=(UP, 0, 0))
    o = bpy.context.object
    o.scale = (60, 24, 1)
    o.data.materials.append(m)


def ground(f, m, w=26, y0=-6, y1=15, n=90):
    verts = [(-w / 2 + w * i / n, y0 + (y1 - y0) * j / n) for j in range(n + 1) for i in range(n + 1)]
    faces = [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)]
    return mesh("ground", [(x, y, f(x, y)) for x, y in verts], faces, m, True)


COATS = ["#a9552f", "#3b6458", "#5b5a7d", "#b98635", "#7c3a33", "#3f6075", "#8a6a86", "#5f7a4a"]


def lantern(x, y, z, lit=8):
    """A paper lantern in a small wooden frame, hanging from a hand."""
    frame = mat("#5b3d26", .8)
    box((x, y, z - .3), (.26, .26, .34), mat("#ffd08a", .7, glow=lit), .03)
    for dz in (-.12, -.49):
        box((x, y, z + dz), (.31, .31, .045), frame, .01)
    for dx in (-.13, .13):
        for dy in (-.13, .13):
            box((x + dx, y + dy, z - .3), (.03, .03, .38), frame, .004)
    tube([(x - .1, y, z - .1), (x, y, z + .02), (x + .1, y, z - .1)], .012, frame)


def lanterns():
    """Seven people going up through the snow in one line, each with a light."""
    start((.2, .3, .5), .62)
    sky("#2c4a72", "#9db4c8", strength=.6)
    hill = lambda x, y: .2 * y + .16 * math.sin(x * .6 + 1) + .07 * math.sin(y * 1.3 + x)  # noqa: E731
    trail = lambda y: -2.5 + .62 * y + .5 * math.sin(y * .62)  # noqa: E731

    def snow(x, y):
        dip = math.exp(-((x - trail(y)) / .55) ** 2)
        return hill(x, y) - .16 * dip
    ground(snow, mat("#eef3f8", .75, sss=.2, grain=.3, scale=18), 26, -6, 15, 150)
    for i in range(7):
        y = -.6 + i * 1.38
        x = trail(y)
        turn = -math.atan2(.62 + .31 * math.cos(y * .62), 1)
        swing = .1 if i % 2 else -.06
        with Group("walker", (x, y, snow(x, y) - .02), turn, size=.8):
            person(COATS[i % 8], scarf=["#f1e4bd", "#e4c9c0", "#dfe6da"][i % 3], hat=COATS[(i * 3 + 1) % 8], look=(.25, -.2, 0)[i % 3], hands=[(-.5, .1 + swing, .98), (.56, .34, 1.12)])
            lantern(.58, .4, 1.06)
        c, s = math.cos(turn), math.sin(turn)
        lx, ly = x + (.58 * c - .4 * s) * .8, y + (.58 * s + .4 * c) * .8
        lamp((lx, ly - .18, snow(x, y) + .62), 15, .14, (1, .62, .28))
    for i in range(34):  # the steps already taken
        y = -3.4 + i * .32
        x = trail(y) + (.12 if i % 2 else -.12)
        ball((x, y, snow(x, y) + .005), (.075, .13, .03), mat("#a9bdd2", .9), 16)
    for i, (x, y, k) in enumerate([(-5.4, 3.5, 1.5), (-4.0, 7.2, 1.35), (5.4, 2.6, 1.55), (7.6, 6, 1.5), (-7.6, 6.4, 1.6), (.4, 11, 1.2)]):
        with Group("t", (x, y, hill(x, y) - .1), size=k):
            pine(1, i, "#33604f", True)
    r = random.Random(3)
    for _ in range(170):
        ball((r.uniform(-6, 6), r.uniform(-3.5, 7), r.uniform(0, 7)), r.uniform(.014, .034), mat("#ffffff", .8, glow=.5), 8)
    sun((-.5, -.3, 1), .7, (.55, .7, 1), .3)
    camera((-1.3, -8.2, 2.9), (-.5, 2, 1.75), 42)
    shoot("photo-lanterns", 1100, 688, 160, .35)


def kimchi():
    start((.8, .88, .9), .7)
    sky("#c9d6d2", "#e9e6d6", strength=.9)
    ground(lambda x, y: -.02, mat("#b9a582", .95, grain=.6, scale=10))
    for i in range(9):
        box((-4 + i, 4.6, 1.6), (.94, .1, 3.2), dark_wood("z"), .02)
    top = pine_wood()
    for j in range(3):
        box((0, .1 + j * .48, .98), (7.4, .46, .12), top, .03)
    for x in (-3.3, 3.3):
        for y in (.1, 1):
            box((x, y, .46), (.16, .16, .92), top, .02)
    r = random.Random(7)
    leaf, red = mat("#dfe6ae", .5, sss=.2, grain=.4, scale=18), mat("#c23f22", .45, sss=.15, grain=.7, scale=20, coat=.3)
    for i in range(13):
        x = -3.2 + i * .53 + r.uniform(-.06, .06)
        y = .1 + (i % 3) * .42
        m = red if i % 2 else leaf
        for k in range(7):
            a = k * .9
            ball((x + .05 * math.cos(a), y + .1 * math.sin(a), 1.17 + .02 * k), (.24 - .015 * k, .15, .12), m, 24)
        if not i % 2:
            ball((x - .2, y, 1.18), (.1, .09, .08), mat("#f6f4e2", .5))
    for x in (-1.7, 1.5):
        lathe([(0, 0), (.42, .02), (.55, .28), (.56, .3), (.5, .28), (.36, .08), (0, .05)], mat("#8f9d97", .3, metal=.8), (x, .1, 1.05))
        ball((x, .1, 1.16), (.46, .46, .12), red, 24)
    for i in range(6):
        x = -3 + i * 1.2
        with Group("p", (x, 1.95, 0), math.pi + r.uniform(-.12, .12), size=.92):
            person(COATS[i], scarf=["#f1e4bd", "#dfe6da"][i % 2], hat=COATS[(i + 3) % 8], hands=[(-.2, .72, 1.36), (.2, .76, 1.36)], look=r.uniform(-.35, .35))
        for s in (-1, 1):
            ball((x + s * .19, 1.22, 1.23), .105, mat("#d8452f", .4, coat=.4), 24)
    area((-4, -5, 7), 700, 4, (1, .95, .86), (0, 1, 1))
    sun((-.5, -.7, .9), 2.2, (1, .93, .8), .05)
    camera((0, -6.4, 3.5), (0, 1.3, 1.25), 43)
    shoot("photo-kimchi", 1100, 688, 96)


def azalea():
    start((.75, .88, 1), .7)
    sky("#a9cfe2", "#f3eecf", strength=1.05)
    slope = lambda x, y: max(0, y * .42) + .25 * min(3, abs(x)) * .4 - .1  # noqa: E731
    ground(slope, mat("#6e9458", .95, grain=.9, scale=7))
    r = random.Random(2)
    stone = [mat(c, .9, grain=.8, scale=9) for c in ("#c3c2b6", "#aeb0a6", "#d2cfc0")]
    for i in range(12):
        box((r.uniform(-.06, .06), i * .62, i * .27 + .02), (2.3 + r.uniform(-.2, .2), .72, .3), stone[i % 3], .07, (0, 0, r.uniform(-.03, .03)))
    for i in range(7):
        for s in (-1, 1):
            x, y = s * (1.9 + r.uniform(0, .5)), i * 1.15 - .6
            with Group("b", (x, y, slope(x, y)), size=r.uniform(1.15, 1.6)):
                bush(1, i * 2 + (s > 0))
    for i, (x, y) in enumerate([(-4.6, 4), (4.7, 5), (-3.8, 8), (3.6, 9), (6.2, 2.5), (-6.2, 1.5)]):
        with Group("t", (x, y, slope(x, y)), size=1.7):
            pine(.8, i, "#4f8558")
    sun((-.6, -.35, .8), 4, (1, .9, .72), .03)
    camera((.3, -5.6, 1.9), (0, 3, 1.8), 34)
    shoot("photo-azalea", 1100, 688, 96, -.2)


def bell():
    start((.8, .88, .92), .7)
    sky("#b9d2d2", "#f1ecd6", strength=1)
    ground(lambda x, y: -.02 + .02 * math.sin(x * 2), mat("#8aa06a", .95, grain=.8, scale=7))
    mountain(26, 1.2, 3.4, "#8fb0a0", 13, 5, 2600, .2)
    mountain(26, .2, 2.6, "#6c9581", 11, 8, 2600, .2)
    for i in range(3):
        box((0, 0, .1 + i * .16), (4.6 - i * .5, 3.6 - i * .5, .18), mat(("#b9b8ab", "#c9c7b9", "#adada1")[i], .9, grain=.7, scale=9), .05)
    post = dark_wood("z")
    for x in (-1.45, 1.45):
        for y in (-1, 1):
            cyl((x, y, 1.9), .13, 2.9, post, bevel=.01)
    for y in (-1, 1):
        box((0, y, 3.25), (3.5, .2, .22), dark_wood(), .03)
    box((0, 0, 3.2), (.24, 2.4, .24), dark_wood("y"), .03)
    tile = mat("#4d5a58", .8, grain=.5, scale=16)
    verts = [(-2.8, -2.2, 3.35), (2.8, -2.2, 3.35), (2.8, 2.2, 3.35), (-2.8, 2.2, 3.35), (-1.2, 0, 4.7), (1.2, 0, 4.7)]
    o = mesh("roof", verts, [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)], tile)
    o.modifiers.new("s", "SOLIDIFY").thickness = .14
    for i in range(19):
        x = -2.7 + i * .3
        t = max(0, min(1, (abs(x) - 1.2) / 1.6))
        tube([(x, -2.26, 3.37), (max(-1.2, min(1.2, x)) if t else x, -.02 - 1.0 * t * 0, 4.76)], .055, tile)
    tube([(-1.3, 0, 4.78), (1.3, 0, 4.78)], .13, tile)
    for s in (-1, 1):
        tube([(s * 1.25, 0, 4.76), (s * 2.86, -2.26, 3.42)], .1, tile)
    bronze = mat("#75754f", .38, metal=.75, grain=.4, scale=14)
    lathe([(.02, 2.95), (.42, 2.92), (.58, 2.6), (.68, 2.0), (.74, 1.35), (.74, 1.3), (.68, 1.3)], bronze)
    for z, r in ((2.72, .55), (1.5, .74)):
        lathe([(r, z - .06), (r + .04, z), (r, z + .06)], bronze)
    tube([(.5, -.55, 1.75), (1.1, -1.4, 1.66), (1.9, -1.8, 1.66), (2.5, -1.86, 1.76)], .045, mat("#dcc791", .95, grain=1, scale=60))
    with Group("p", (2.95, -1.75, 0), .9, size=1.05):
        person("#a9552f", hands=[(-.12, .5, 1.72), (.12, .56, 1.62)])
    for i, (x, y) in enumerate([(-5, 4), (5.4, 5), (-6.6, 2), (6.8, 2.6)]):
        with Group("t", (x, y, 0), size=1.7):
            pine(.8, i + 9, "#4a7a5c")
    sun((-.7, -.6, .75), 4.2, (1, .9, .72), .03)
    camera((-.6, -9.6, 2.3), (.25, 0, 2.25), 44)
    shoot("photo-bell", 1100, 688, 96, -.1)


def moon():
    start((.08, .14, .26), .6)
    sky("#14233c", "#3d5f7c", strength=.6)
    ground(lambda x, y: .12 * math.sin(x * .7) + max(0, y - 2) * .1, mat("#3a5560", .95, grain=.6, scale=8))
    mountain(28, 1.0, 3.8, "#33536b", 13.5, 3, 2600, .2)
    mountain(28, .3, 2.6, "#26425a", 11.5, 14, 2600, .2)
    ball((2.6, 14, 7.0), .95, mat("#ffe9b0", .8, glow=1.5, grain=.5, scale=2))
    for i, (x, y) in enumerate([(-5, 3), (-3.6, 6), (-6.2, 6), (4.8, 4), (6.4, 6), (3.6, 8), (-1.8, 9)]):
        with Group("t", (x, y, .2), size=1.8):
            pine(.8, i, "#27504f")
    stone = mat("#7f8d92", .9, grain=.8, scale=8)
    for i in range(13):
        a = math.pi * i / 12
        box((-2.7 * math.cos(a), 1.2, .05 + .82 * math.sin(a)), (.62, 1.3, .3), stone, .08, (0, -math.atan2(.82 * math.cos(a), 2.7 * math.sin(a) + 1e-6), 0))
    with Group("a", (-.5, 1.1, .95), .1, size=.8):
        person("#7c3a33", pose="stand")
    with Group("b", (.45, 1.2, .92), -.12, size=.8):
        person("#c39a4e", hat="#3f6075", pose="stand")
        lantern(.6, .14, .95)
    lamp((1.1, 1.0, 1.4), 26, .12, (1, .62, .28))
    sun((.45, .5, .8), 1.6, (.7, .84, 1), .03)
    camera((-.2, -7, 1.9), (.1, 2, 2.3), 38)
    shoot("photo-moon", 1100, 688, 96, 1.2)


for name, scene in dict(lanterns=lanterns, kimchi=kimchi, azalea=azalea, bell=bell, moon=moon).items():
    if OPT.get("only", name) == name:
        scene()
