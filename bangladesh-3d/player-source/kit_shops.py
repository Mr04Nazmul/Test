"""Village shops: three kinds of stall and what each trade keeps in it.
Front line z=0, the street at +z, the back wall at z=-3.6, floor at FL."""
from kit_base import *
FL, W, D = .16, 2.9, 3.6
OLD, DARK, PALE = 0xab8c6d, 0x7a5c44, 0xcdb28c
GLASSY = [(0, 0), (.085, 0), (.1, .012), (.102, .19), (.094, .215), (.076, .228), (.078, .24), (0, .24)]

def shelf(u, x0, x1, ys, z, depth, color=OLD, ry=0, posts=True):
    L = x1 - x0; c = (x0 + x1) / 2
    for y in ys: u.box('wood', color, c, y, z, L, .026, depth)
    if posts:
        n = max(1, round(L / 1.15))
        for i in range(n + 1):
            for s in (-1, 1): u.box('wood', color, x0 + L * i / n * .996 + .002 * L, (FL + ys[-1] + .1) / 2, z + s * (depth / 2 - .02), .045, ys[-1] + .1 - FL, .04)
def jar(u, x, y, z, food, cap=0xb3261c, s=1, kind='balls'):
    u.lathe('glass', 0xcfe2dc, GLASSY, x, y, z, 12, s)
    u.lathe('paint', food, [(0, .008), (.088, .008), (.093, .03), (.092, .15), (.06, .172), (0, .178)], x, y, z, 10, s)
    r = u.r
    for i in range(7):
        a = i * 2.4; d = .06 * math.sqrt(i / 7); c = [v * r.uniform(.8, 1.25) for v in rgb(food)]
        if kind == 'balls': u.ball('paint', c, x + s * d * cos(a), y + s * .168, z + s * d * sin(a), .024 * s, n=6, m=4)
        else: u.box('paint', c, x + s * d * cos(a), y + s * .17, z + s * d * sin(a), .05 * s, .012 * s, .05 * s, 0, .3, a, .3)
    u.cyl('paint', cap, x, y + .232 * s, z, .088 * s, .03 * s, 12)
def bottle(u, x, y, z, color, cap=0xc22a1e, s=1, label=None):
    u.lathe('paint', color, [(0, 0), (.036, 0), (.04, .01), (.04, .17), (.03, .2), (.014, .225), (.013, .25), (0, .25)], x, y, z, 9, s)
    u.cyl('paint', cap, x, y + .245 * s, z, .017 * s, .022 * s, 7)
    if label: u.label(label, x, y + .1 * s, z + .0415 * s, .062 * s, .07 * s)
def sack(u, x, z, r_, h, grain, y=FL, label=None, full=.92, ry=0):
    """An open jute or plastic sack with its mouth rolled down."""
    k = u.r.uniform(0, 6)
    wob = lambda a, v: 1 + .035 * sin(3 * a + k) + .03 * sin(5 * a + 7 * v)
    col = 0xd9d0b8 if label else 0xb08f5c
    prof = [(.80, 0), (.98, .10), (1.04, .35), (1.0, .7), (.93, .93), (1.02, .97), (1.05, .92), (1.03, .87)]
    n = 16
    def fn(a, v):
        i = min(len(prof) - 2, int(v * (len(prof) - 1))); t = v * (len(prof) - 1) - i
        R = prof[i][0] + (prof[i + 1][0] - prof[i][0]) * t; Y = prof[i][1] + (prof[i + 1][1] - prof[i][1]) * t; A = -2 * pi * a
        return (x + r_ * R * wob(A, v) * cos(A), y + h * Y, z + r_ * R * wob(A, v) * sin(A))
    u.surface('cloth', col, n, 7, fn, lambda a, v: (a * 6 * r_, v * h))
    u.surface('grain', grain, 14, 3, lambda a, v: (x + r_ * .95 * v * cos(-2 * pi * a), y + h * full + r_ * .3 * (1 - v * v) + .008 * sin(a * 40 + v * 9), z + r_ * .95 * v * sin(-2 * pi * a)), lambda a, v: (v * cos(2 * pi * a) * r_ * 4, v * sin(2 * pi * a) * r_ * 4), flip=True)
    if label: u.label(label, x + sin(ry) * r_ * 1.05, y + h * .48, z + cos(ry) * r_ * 1.05, r_ * 1.1, h * .55, ry, rx=-.03)
def fullsack(u, x, y, z, w, h, d, label=None, ry=0, color=0xd9d0b8):
    with u.at(x, y + h / 2, z, ry):
        e = lambda t: abs(t) ** .5 * (1 if t > 0 else -1)
        u.surface('cloth', color, 12, 8, lambda a, v: (w / 2 * e(cos(-2 * pi * a)) * sin(pi * v) ** .35, -h / 2 * cos(pi * v), d / 2 * e(sin(-2 * pi * a)) * sin(pi * v) ** .35), lambda a, v: (a * 2, v * 1))
        if label:
            if h < w: u.label(label, 0, h / 2 - .004, 0, w * .6, d * .7, rx=-pi / 2); u.label(label, 0, 0, d / 2 + .002, w * .6, h * .8)
            else: u.label(label, 0, 0, d / 2 + .004, w * .75, h * .5)
def basket(u, x, y, z, r_, h, color=0xb58a4c, n=16):
    u.surface('bera', color, n, 3, lambda a, v: (x + r_ * (.72 + .28 * v) * cos(-2 * pi * a), y + h * v, z + r_ * (.72 + .28 * v) * sin(-2 * pi * a)), lambda a, v: (a * r_ * 5, v * h * 2))
    u.tube('bera', 0xa37a3e, [(x + r_ * 1.0 * cos(2 * pi * i / n), y + h, z + r_ * sin(2 * pi * i / n)) for i in range(n + 1)], .013, 5)
    u.surface('bera', 0x7d5c30, n, 1, lambda a, v: (x + r_ * .8 * v * cos(-2 * pi * a), y + h * .35, z + r_ * .8 * v * sin(-2 * pi * a)), flip=True)
def heap(u, shape, x, y, z, r_, layers=3, step=None):
    """A pile laid by hand: rings that get smaller upwards. shape(x,y,z,i)"""
    k = 0; step = step or .075
    for l in range(layers):
        R = r_ * (1 - l / layers * .8); yy = y + l * step * .78; ring = R - step * .5
        while ring > step * .4:
            n = max(1, int(2 * pi * ring / step))
            for i in range(n):
                a = 2 * pi * i / n + l * .7 + ring * 9; shape(x + ring * cos(a), yy, z + ring * sin(a), k); k += 1
            ring -= step
            if l < layers - 1 and ring < R - step * 1.8: break
        if l == layers - 1: shape(x, yy + step * .3, z, k)
def fruit(u, color, rad, ry=None, vary=.14, stem=None):
    c0 = rgb(color)
    def f(x, y, z, i):
        t = 1 + u.r.uniform(-vary, vary); c = [min(1, v * t) for v in c0]
        u.ball('paint', c, x, y + (ry or rad), z, rad * u.r.uniform(.92, 1.06), ry or rad, None, 6, 4)
        if stem and i % 2 == 0: u.box('paint', stem, x, y + 2 * (ry or rad), z, .01, .016, .01, 0)
    return f
def long_veg(u, color, r_, l, tip=.5, cap=None):
    c0 = rgb(color)
    def f(x, y, z, i):
        a = u.r.uniform(-.35, .35) + (i % 2) * .2; c = [v * u.r.uniform(.85, 1.15) for v in c0]; dx, dz = cos(a) * l / 2, sin(a) * l / 2; b = .02
        u.tube('paint', c, [(x - dx, y + r_ * .7, z - dz), (x - dx * .8, y + r_, z - dz * .8), (x, y + r_ + b * .3, z), (x + dx * .8, y + r_, z + dz * .8), (x + dx, y + r_ * .7, z + dz)], r_, 6, r_ * tip)
        if cap: u.ball('paint', cap, x - dx, y + r_, z - dz, r_ * .9, n=6, m=4)
    return f
def strips(u, cells, x, y, z, n=6, w=.11, h=.13):
    """Sachets sold by the strip, hanging from the beam."""
    u.tube('paint', 0x222222, [(x, y + .08, z), (x, y, z)], .003, 4)
    for i in range(n): u.label(cells[i % len(cells)], x + .004 * sin(i), y - h * (i + .5), z + .006 * sin(i * 2.1), w, h * .97, .12 * sin(i + x * 9), .05 * cos(i), two=True)
def scale(u, x, y, z):
    """Counter scale with two pans and iron weights."""
    u.box('metal', 0x1f5a4a, x, y + .05, z, .34, .09, .14, .01)
    u.cyl('metal', 0x1f5a4a, x, y + .09, z, .016, .13)
    u.box('metal', 0x9a9a92, x, y + .2, z, .42, .016, .018)
    for s in (-1, 1): u.lathe('metal', 0xc9b36a, [(0, .006), (.09, .006), (.12, .03), (.123, .03), (.09, 0), (0, 0)], x + s * .2, y + .205, z, 14)
    for i in range(3): u.cyl('metal', 0x2b2b2b, x + .3 + i * .055, y, z + .06, .022 - i * .004, .035 - i * .006, 6)
def eggs(u, x, y, z, layers=3):
    for l in range(layers):
        u.box('paint', 0x9a8f7c, x, y + .02 + l * .052, z, .3, .03, .3, 0)
    for i in range(5):
        for j in range(5): u.ball('paint', [v * u.r.uniform(.9, 1.05) for v in rgb(0xd9a679)], x - .12 + i * .06, y + layers * .052 + .012, z - .12 + j * .06, .022, .03, None, 6, 5)
def bananas(u, x, y, z, hands=3):
    u.tube('paint', 0x6f7a2c, [(x, y + .32, z), (x, y - hands * .13, z)], .017, 6)
    for h in range(hands):
        for i in range(9):
            a = 2 * pi * i / 9 + h * .4; c = [v * u.r.uniform(.88, 1.1) for v in rgb([0xe5bd2a, 0xd8b22c, 0xb9ae30][h % 3])]
            f = lambda t: (x + (.03 + .12 * sin(t * 1.9)) * cos(a), y - h * .13 - .02 - .02 * t + .10 * t * t * 1.0, z + (.03 + .12 * sin(t * 1.9)) * sin(a))
            u.tube('paint', c, [f(0), f(.35), f(.7), f(1)], .017, 5, .009)
def tins(u, x, y, z, color, label=None, s=1):
    u.cyl('metal', color, x, y, z, .055 * s, .15 * s, 12)
    if label: u.label(label, x, y + .075 * s, z + .0565 * s, .08 * s, .1 * s)
def bench(u, x, z, w, h=.46, ry=0, y=0, d=.3):
    with u.at(x, y, z, ry):
        for s in (-1, 1): u.box('wood', PALE, 0, h - .02, s * d / 4, w, .035, d / 2 - .012, .008)
        for s in (-1, 1):
            for t in (-1, 1): u.box('wood', OLD, s * (w / 2 - .14), h / 2 - .03, t * (d / 2 - .045), .05, h - .02, .05, rx=-t * .10)
            u.box('wood', OLD, s * (w / 2 - .14), h * .42, 0, .035, .05, d * .7)
        u.box('wood', OLD, 0, h * .40, 0, w - .3, .045, .03)
        u.solid(0, h / 2, 0, w, h, d); u.mark('bench', 0, h, 0, 0)
def table(u, x, z, w, d, h=.74, y=FL, color=OLD, top=None):
    with u.at(x, y, z):
        u.box('wood', color, 0, h - .018, 0, w, .036, d, .008)
        if top: u.box('paint', top, 0, h + .002, 0, w - .01, .006, d - .01, 0)
        for s in (-1, 1):
            for t in (-1, 1): u.box('wood', color, s * (w / 2 - .06), h / 2 - .02, t * (d / 2 - .06), .055, h - .04, .055)
            u.box('wood', color, s * (w / 2 - .06), h - .08, 0, .03, .07, d - .16)
        for t in (-1, 1): u.box('wood', color, 0, h - .08, t * (d / 2 - .06), w - .16, .07, .03)
        u.solid(0, h / 2, 0, w, h, d)
def counter(u, x0=-2.55, x1=.85, z=-.42, d=.56, h=.86, color=OLD, front='wood', glass=False):
    """The counter the shopkeeper stands behind. Returns the height of its top."""
    c, L, y = (x0 + x1) / 2, x1 - x0, FL + h
    if glass:
        u.box('wood', color, c, FL + .16, z, L, .32, d, .008)
        for s in (-1, 1): u.box('metal', 0xb9bdb8, c, FL + (h if s > 0 else .33), z + d / 2 - .012, L, .022, .022)
        for i in range(4):
            for s in (-1, 1): u.box('metal', 0xb9bdb8, x0 + .012 + (L - .024) * i / 3, FL + h / 2 + .16, z + s * (d / 2 - .012), .02, h - .32, .02)
        u.box('glass', 0xcfe2e2, c, FL + (h + .32) / 2, z + d / 2 - .01, L - .03, h - .34, .006, 0)
        u.box('glass', 0xcfe2e2, c, y - .005, z, L, .01, d, 0); u.box('glass', 0xcfe2e2, c, FL + .58, z - .02, L - .04, .006, d - .1, 0)
    else:
        n = round(L / .17)
        for i in range(n): u.box('wood', color, x0 + L * (i + .5) / n, FL + h / 2 - .03, z + d / 2 - .012, L / n - .006, h - .08, .022)
        for s in (-1, 1): u.box('wood', color, c + s * (L / 2 - .015), FL + h / 2 - .03, z, .028, h - .08, d - .02)
        u.box('wood', DARK, c, FL + .05, z + d / 2, L, .08, .03)
        u.box('wood', PALE, c, y - .02, z + .02, L + .1, .04, d + .1, .01)
    u.solid(c, FL + h / 2, z, L, h, d)
    return y
def stool(u, x, z, y=FL, h=.44):
    with u.at(x, y, z):
        u.box('wood', PALE, 0, h - .015, 0, .32, .03, .26, .008)
        for s in (-1, 1):
            for t in (-1, 1): u.box('wood', OLD, s * .12, h / 2 - .02, t * .09, .04, h - .03, .04, rx=-t * .08, rz=s * .08)
        u.solid(0, h / 2, 0, .32, h, .26)
def cutglass(u, x, y, z, up=False, s=1):
    p = [(0, 0), (.021, 0), (.022, .004), (.027, .08), (.0255, .08), (.0205, .008), (0, .008)] if up else [(.027, 0), (.022, .078), (.021, .08), (0, .08)]
    u.lathe('glass', 0xdcebe8, p, x, y, z, 9, s)
def kettle(u, x, y, z, s=1, color=0x9fa3a2, ry=0):
    with u.at(x, y, z, ry, s=s):
        u.lathe('metal', color, [(0, 0), (.10, 0), (.13, .025), (.135, .08), (.115, .135), (.075, .16), (.075, .168), (.05, .18), (.012, .186), (.012, .2), (.02, .21), (0, .22)], n=18)
        u.tube('metal', color, [(.115, .06, 0), (.165, .085, 0), (.19, .13, 0), (.215, .165, 0)], .022, 8, .012)
        u.tube('metal', 0x2b2622, [(-.075, .15, 0), (-.085, .22, 0), (-.05, .275, 0), (0, .29, 0), (.05, .275, 0), (.085, .22, 0), (.075, .15, 0)], .007, 6)
def light(u, y=2.36, z=-1.5, x=0):
    u.tube('paint', 0x1c1c1c, [(x, y + .36, z), (x, y + .06, z)], .004, 4)
    u.cyl('paint', 0x2a2420, x, y + .02, z, .018, .05, 8); u.mark('bulb', x, y - .02, z)

# ---- the three stalls ------------------------------------------------------
def tin_roof(u, z0, z1, y0, y1, half, color, far, over=.32):
    zm = (z0 + z1) / 2
    u.ribbed('tin', color, (-half - over, y1, zm), (2 * (half + over), 0, 0), (0, y0 - y1, z1 - zm), far=far)
    u.ribbed('tin', color, (half + over, y1, zm), (-2 * (half + over), 0, 0), (0, y0 - y1, z0 - zm), far=far)
    u.box('tin', 0xa9a49a, 0, y1 + .012, zm, 2 * (half + over), .03, .26, 0)
def awning(u, far, kind, color):
    z0, z1, y0, y1 = .12, 1.75, 2.62, 2.16
    if kind == 'tin':
        u.ribbed('tin', color, (-W - .2, y0, z0), (2 * W + .4, 0, 0), (0, y1 - y0, z1 - z0), far=far)
    else:
        sag = lambda x, v: -.10 * abs(sin(x * 2 * pi)) ** 1.0 * sin(pi * v) - .03 * sin(pi * v)
        u.surface('cloth', color, 6 if far else 24, 2 if far else 7, lambda a, v: (-W - .15 + (2 * W + .3) * a, y0 + .06 + (y1 - y0) * v + sag(a, v), z0 + (z1 - z0 + .1) * v), lambda a, v: (a * 6, v * 1.7), flip=True)
        u.surface('cloth', color, 6 if far else 24, 1, lambda a, v: (-W - .15 + (2 * W + .3) * a, y1 + .06 - .16 * v - .03 * v * sin(a * 47), z1 + .1), lambda a, v: (a * 6, v * .2), flip=True)
    for i in (-1, 0, 1):
        if i or kind == 'tin' or 1:
            if i == 0: continue
            u.pole((i * (W - .05), 0, z1 - .12), (i * (W - .05), y1 + .02, z1 - .12), .045, knots=0 if far else 7)
            u.solid(i * (W - .05), 1.05, z1 - .12, .09, 2.1, .09)
    u.pole((-W - .1, y1 + .0, z1 - .12), (W + .1, y1 + .0, z1 - .12), .04, knots=0 if far else 9)
    if not far:
        for i in range(6): u.pole((-W + .1 + i * (2 * W - .2) / 5, y0 - .03, z0), (-W + .1 + i * (2 * W - .2) / 5, y1 - .02, z1), .028)
        for s in (-1, 1): u.pole((s * (W - .05), 1.72, z1 - .12), (s * (W - .55), y1, z1 - .12), .022)
def signboard(u, y=3.02, z=.17):
    u.box('wood', DARK, 0, y, z, 5.0, .72, .04, .01)
    for s in (-1, 1): u.box('wood', OLD, 0, y + s * .36, z + .02, 5.08, .045, .05); u.box('wood', OLD, s * 2.52, y, z + .02, .045, .76, .05)
def planks(u):
    """The numbered boards that shut the front at night, stacked aside."""
    for i in range(5): u.box('wood', [OLD, PALE, 0x7b6650][i % 3], -W + .18 + i * .035, 1.14, .12 + i * .04, .26, 1.95, .026, rx=-.05, rz=.012 * (i % 3))
def floor(u, color=0x9d9789):
    u.surface('plaster', color, 12, 9, lambda a, v: (-W - .12 + (2 * W + .24) * a, FL, .22 - (D + .4) * v), lambda a, v: (a * 2.2, v * 1.5), False)
    u.box('plaster', color, 0, FL / 2, -D / 2 - .0, 2 * W + .22, FL - .004, D + .38, 0)
    u.solid(0, FL / 2, -D / 2, 2 * W + .24, FL, D + .4, 'concrete')
def frame(u, y=2.6):
    for x in (-W, 0, W):
        for z in (-D, -D / 2, 0):
            if x == 0 and z != -D: continue
            u.box('wood', OLD, x, y / 2 + .05, z, .1, y - .06, .1)
    for z in (-D, 0): u.box('wood', OLD, 0, y, z, 2 * W + .1, .11, .08)
    for x in (-W, W):
        u.box('wood', OLD, x, y, -D / 2, .08, .1, D)
        for h in (.75, 1.65): u.box('wood', OLD, x * .985, h, -D / 2, .05, .06, D - .1)
    for h in (.75, 1.65): u.box('wood', OLD, 0, h, -D + .045, 2 * W - .1, .06, .05)
def rafters(u, y0, y1, z0, z1):
    zm = (z0 + z1) / 2
    for i in range(5):
        x = -W + i * W / 2
        for z in (z0, z1): u.pole((x, y1 - .06, zm), (x, y0 - .03, z), .035, 0x9b7d52)
    for t in (.33, .72):
        for z in (z0, z1): u.pole((-W - .2, y1 - .035 + (y0 - y1) * t, zm + (z - zm) * t), (W + .2, y1 - .035 + (y0 - y1) * t, zm + (z - zm) * t), .026, 0x9b7d52)
def gablet(u, mat, color, s, y0, y1, over, d=D, w=W):
    """Closes the end under the roof, up to the slope, and the strip above front and back wall."""
    e = y0 + (y1 - y0) * over / (over + d / 2) - .015
    pts = [(s * w, y0 - .02, -d - .03), (s * w, y0 - .02, .03), (s * w, e, .03), (s * w, y1 - .03, -d / 2), (s * w, e, -d - .03)]
    u.add(mat, color, pts, [(0, 1, 2, 3, 4)]); u.add(mat, color, pts, [(4, 3, 2, 1, 0)])
    if s > 0:
        for z in (.0, -d): u.box(mat, color, 0, (y0 + e) / 2, z, 2 * w, e - y0 + .04, .06, 0)
def shell_tin(far):
    u = Unit('ShopTin' + ('Far' if far else ''), 3); floor(u)
    c = 0xa7acab
    u.ribbed('tin', c, (W, 2.62, -D), (-2 * W, 0, 0), (0, -2.5, 0), far=far)
    for s in (-1, 1):
        u.ribbed('tin', c, (s * W, 2.62, -D if s < 0 else 0), (0, 0, D if s < 0 else -D), (0, -2.5, 0), far=far)
        gablet(u, 'tin', c, s, 2.6, 3.36, .35)
        u.solid(s * W, 1.4, -D / 2, .1, 2.6, D, 'concrete')
    u.solid(0, 1.4, -D, 2 * W, 2.6, .1, 'concrete')
    if not far: frame(u); rafters(u, 2.62, 3.36, -D - .3, .3); planks(u); light(u)
    tin_roof(u, -D - .35, .35, 2.6, 3.38, W, 0x9a8f86, far); awning(u, far, 'tin', 0xa09a90); signboard(u); return u
def shell_brick(far):
    u = Unit('ShopBrick' + ('Far' if far else ''), 5); floor(u, 0xa39a8a); g = 1.4 if far else .5
    u.wall('plaster', 0xe8e2d2, (W, -D), (-W, -D), 0, 2.7, .14, seg=g)
    for s in (-1, 1):
        u.wall('plaster', 0xe8e2d2, (s * W, -D), (s * W, .05), 0, 2.7, .14, seg=g)
        u.box('plaster', 0xe8e2d2, s * (W - .1), 1.35, .06, .34, 2.7, .28, 0)
        if not far:
            # Plaster gone at the foot: the bricks show.
            for z, w, h in ((-.5, .8, .45), (-2.3, 1.1, .3), (-3.1, .5, .7)): u.box('brick', 0xffffff, s * (W + .071), h / 2, z, .012, h, w, 0)
        gablet(u, 'plaster', 0xddd6c4, s, 2.68, 3.44, .38)
    u.box('plaster', 0xe8e2d2, 0, 2.58, .06, 2 * W, .26, .2, 0)
    if not far: rafters(u, 2.7, 3.44, -D - .3, .3); planks(u); light(u)
    tin_roof(u, -D - .35, .4, 2.68, 3.46, W, 0xa5603f, far); awning(u, far, 'cloth', 0x2f6f9c); signboard(u, 3.06, .22); return u
def shell_pucca(far):
    u = Unit('ShopPucca' + ('Far' if far else ''), 7); floor(u, 0xb0aa9c); g = 1.4 if far else .5
    u.wall('plaster', 0xe6e6da, (W, -D), (-W, -D), 0, 2.86, .14, seg=g)
    for s in (-1, 1):
        u.wall('plaster', 0xe6e6da, (s * W, -D), (s * W, .05), 0, 2.86, .14, seg=g)
        u.box('plaster', 0xe6e6da, s * (W - .08), 1.43, .06, .36, 2.86, .36, 0)
    u.box('plaster', 0xd9d6ca, 0, 2.93, -D / 2 + .1, 2 * W + .7, .16, D + .9, 0)
    for s in (-1, 1): u.box('plaster', 0xd9d6ca, s * (W + .28), 3.2, -D / 2 + .1, .1, .4, D + .8, 0)
    u.box('plaster', 0xd9d6ca, 0, 3.2, .5, 2 * W + .66, .4, .1, 0); u.box('plaster', 0xd9d6ca, 0, 3.2, -D - .3, 2 * W + .66, .4, .1, 0)
    if not far:
        # A rolled-up shutter in its housing, and rods left for another storey.
        u.cyl('metal', 0x8d938f, 0, 0, 0, 0, 0, 3)
        with u.at(-W + .28, 2.62, -.1, 0, 0, -pi / 2): u.cyl('metal', 0x8f9692, 0, 0, 0, .13, 2 * W - .56, 14)
        for s in (-1, 1): u.box('metal', 0x7c827f, s * (W - .29), 1.45, -.08, .05, 2.6, .07)
        for x in (-W, W):
            for z in (-D, .3):
                for i in range(3): u.tube('metal', 0x6d4a35, [(x + i * .05, 3.0, z), (x + i * .05 + .03, 3.75 + .1 * i, z + .02 * i)], .008, 4)
        light(u); planks
    awning(u, far, 'cloth', 0xd26b2a); signboard(u, 3.2, .57); return u

# ---- what each trade keeps ------------------------------------------------
def fit(i):
    u = Unit('Fit%d' % i, 100 + i); r = u.r; FITS[i](u, r); return u
def row(n, a, b): return [a + (b - a) * (k + .5) / n for k in range(n)]
FOODS = [0xc98a34, 0xb4611f, 0xe0c27a, 0x7a3b1c, 0xd9a24c, 0xc44a28, 0xe8dcb0]
def goods_wall(u, cells, ys, z=-3.32, x0=-2.65, x1=2.65, depth=.34, tall=.24, skip=.08):
    for l, y in enumerate(ys):
        x = x0 + .1; k = l * 5
        while x < x1 - .12:
            c = cells[(k // 3 + l) % len(cells)]; w = u.r.choice((.15, .17, .2)); h = tall * u.r.uniform(.8, 1.05)
            if u.r.random() > skip:
                if c.startswith(('bis', 'chip', 'det', 'spice', 'salt', 'milk', 'nood', 'seed')): u.pouch(c, x + w / 2, y + .015, z + .07 + u.r.uniform(-.02, .02), w, h, u.r.uniform(-.15, .15), -.1); u.pouch(c, x + w / 2, y + .015, z - .04, w, h, 0, -.08)
                else: u.pack(c, x + w / 2, y + .013, z + .03, w * .92, h * .8, .1, u.r.uniform(-.06, .06), 0xe8e4da)
            x += w + .012; k += 1
SNACK = ['bis1', 'chip1', 'bis2', 'chip2', 'bis3', 'chip3', 'bis4', 'nood1']; WASH = ['det1', 'soap1', 'det2', 'soap2', 'soap3']; COOK = ['spice1', 'salt', 'spice2', 'milk', 'spice3', 'tea1', 'tea2']
def grocery(u, r):
    ys = [FL + .1, FL + .55, FL + 1.0, FL + 1.45, FL + 1.9]; shelf(u, -2.75, 2.75, ys, -3.34, .36)
    goods_wall(u, WASH, [ys[0]], tall=.3); goods_wall(u, COOK, [ys[1]]); goods_wall(u, SNACK, ys[2:4], tall=.27); goods_wall(u, ['milk', 'tea1', 'nood1', 'tea2'], [ys[4]], tall=.24)
    for x, z in ((-2.68, -2.0),):
        with u.at(x, 0, z, pi / 2):
            shelf(u, -.95, .95, ys[:4], 0, .3)
            for k, y in enumerate(ys[:4]):
                for j, q in enumerate(row(6, -.9, .9)):
                    if k % 2: bottle(u, q, y + .013, 0, [0xd8a21e, 0x7c3a18, 0xc9d8d2, 0xe0b52c][(j + k) % 4], s=1.25, label=['spice2', 'tea2', 'salt', 'spice3'][(j + k) % 4])
                    else: tins(u, q, y + .013, 0, 0xb9b7ae, COOK[(j + k) % 7], 1.15)
    y = counter(u)
    for j, x in enumerate(row(6, -2.5, -.85)): jar(u, x, y, -.3, FOODS[j % 7], [0xb3261c, 0x1f6a9a, 0x2a7a44][j % 3], 1.08, 'balls' if j % 2 else 'flat')
    for j, x in enumerate(row(5, -2.45, -.95)): jar(u, x, y, -.56, FOODS[(j + 3) % 7], 0xd8a020, .95, 'flat' if j % 2 else 'balls')
    scale(u, -.42, y, -.36); eggs(u, .55, y, -.42)
    for j, (x, z, g, l) in enumerate(((1.2, -.25, 0xefe6cf, 'sack1'), (1.72, -.2, 0xe7d9a8, None), (2.25, -.25, 0xd9822e, None), (2.62, -1.0, 0xefe9d8, 'sack2'), (2.62, -1.55, 0xc9a24a, None))): 
        if j != 0 or True: sack(u, x + (.0 if j else .0), z + (.62 if j < 3 else 0), .2, .52, g, 0 if j < 3 else FL, l, ry=0 if j < 3 else -pi / 2)
    u.solid(1.72, .26, .4, 1.4, .52, .4); u.solid(2.62, .4, -1.3, .42, .5, 1.0)
    for j, x in enumerate((-2.6, -2.38, -2.16, -1.94, -1.0, -.78, .2, .42)): strips(u, [['chip3', 'spice1'], ['det1'], ['tea2'], ['spice2'], ['chip1'], ['chip2'], ['det2'], ['match']][j], x, 2.42, .02, 5)
    bananas(u, .98, 2.15, .1, 3)
    for k in range(4): u.pack('cig', -.62 + .0 * k, y + k * .024, -.62, .09, .022, .06, .1 * k, 0x9c1717)
    u.label('baki', .3, FL + .5, -.13, .52, .4); u.label('calendar', 1.6, FL + 2.0, -3.1, .3, .4)
    fullsack(u, 2.55, FL, -2.55, .5, .22, .75, 'sack1'); fullsack(u, 2.55, FL + .2, -2.55, .5, .22, .75, 'sack2', .1)
    u.solid(2.55, FL + .22, -2.55, .5, .44, .8); stool(u, -1.8, -1.15)
def tea(u, r):
    ys = [FL + .55, FL + 1.0, FL + 1.45]; shelf(u, -2.75, .6, ys, -2.0, .3)
    goods_wall(u, ['bis1', 'bis2', 'bis3', 'chip1', 'chip3', 'nood1'], ys, -2.0, -2.7, .55, tall=.26)
    y = counter(u, -2.6, .8)
    for j, x in enumerate(row(5, -.55, .72)): jar(u, x, y, -.28, FOODS[j], [0xb3261c, 0x1f6a9a][j % 2], 1.05, 'flat')
    # The clay stove with its fire, the big kettle and the milk pan.
    with u.at(-1.98, y, -.4):
        u.lathe('plaster', 0x8a5d3e, [(.2, 0), (.215, .05), (.19, .2), (.165, .21), (.15, .18), (.15, .03), (0, .03)], n=18); u.box('paint', 0x120a07, 0, .08, .2, .16, .11, .03, .02)
        for a in range(3): u.box('metal', 0x222222, .15 * cos(a * 2.1), .218, .15 * sin(a * 2.1), .05, .02, .05)
        u.mark('stove', 0, .2, 0)
    u.mark('kettle', -1.98, y + .23, -.4)
    with u.at(-1.5, y, -.45):
        u.lathe('metal', 0xb8bab6, [(0, .0), (.12, 0), (.15, .03), (.155, .11), (.165, .115), (.15, .1), (.0, .095)], n=18); u.lathe('paint', 0xe9d9b8, [(.147, .1), (0, .1)], n=18)
        u.tube('metal', 0x9a9c98, [(.05, .1, 0), (.12, .22, 0), (.17, .30, .02)], .006, 5)
    u.lathe('metal', 0xc3c5c0, [(0, .004), (.17, .004), (.19, .02), (.195, .02), (.17, 0), (0, 0)], -.98, y, -.38, 20)
    for j in range(9): cutglass(u, -.98 + .055 * ((j % 3) - 1) * 1.15, y + .006, -.38 + .06 * (j // 3 - 1))
    u.mark('glasses', -.98, y, -.38)
    u.lathe('paint', 0x2468a5, [(0, 0), (.17, 0), (.2, .3), (.21, .3), (.21, .31), (0, .3)], 1.75, FL, -1.2, 16); u.solid(1.75, FL + .15, -1.2, .4, .3, .4)
    u.lathe('plaster', 0xa65f3c, [(0, 0), (.1, 0), (.19, .1), (.2, .2), (.13, .3), (.08, .33), (.1, .37), (.07, .37), (.06, .33), (0, .3)], 2.35, FL, -1.6, 18)
    bananas(u, .98, 2.12, .12, 3); bananas(u, -2.62, 2.12, .12, 2)
    for j, x in enumerate((-2.3, -2.08, -.3, -.08, .14, .5)): strips(u, [['chip1'], ['chip3'], ['chip2'], ['bis2'], ['spice1'], ['match']][j], x, 2.42, .04, 5)
    # Cigarettes in a small case, matches on the string.
    u.box('wood', PALE, -.72, y + .07, -.58, .34, .14, .12)
    for k in range(4): u.label('cig', -.84 + k * .08, y + .09, -.518, .072, .11)
    u.label('teaprice', 1.9, 1.75, -.0, .5, .62); u.label('baki', -.9, FL + .48, -.13, .5, .38); u.label('news', -2.0, FL + .47, -.129, .5, .5)
    bench(u, -1.55, 1.02, 1.9); bench(u, 1.55, .95, 1.7, ry=.0); bench(u, 1.95, -1.9, 1.3, ry=0, y=FL); table(u, 1.95, -2.55, 1.25, .5, top=0x2d6f66)
    for x in (-.3, .2): cutglass(u, 1.95 + x, FL + .75, -2.5, True)
    u.solid(-1.05, .9, -2.0, 3.4, 1.6, .32)
def slope_baskets(u, r, items, deep=True):
    """Produce on a stepped stand in front, with more in baskets behind."""
    for k, (z, h) in enumerate(((.12, .34), (-.42, .60))):
        u.box('wood', OLD, -.85, h - .02, z, 3.5, .035, .56, .008)
        for x in row(4, -2.75, 1.05): u.box('wood', DARK, x, h / 2, z, .06, h - .02, .46)
        for j, x in enumerate(row(4, -2.6, .9)):
            f = items[(j + k * 4) % len(items)]; basket(u, x, h, z, .36, .13); heap(u, f[0], x, h + .07, z, .3, f[1], f[2])
        u.solid(-.85, h / 2, z, 3.5, h, .56)
def vegetables(u, r):
    P = lambda c, a, b, **k: fruit(u, c, a, b, **k)
    items = [(P(0xa8824a, .034, .028), 3, .074), (P(0xb5495a, .032, .029), 3, .07), (P(0xc9301c, .035, .03, stem=0x3f7a28), 3, .076), (long_veg(u, 0x3d1b46, .03, .19, .8, 0x4c7a2e), 3, .085),
             (long_veg(u, 0x4f8a34, .024, .2, .9), 3, .075), (long_veg(u, 0xd9691a, .02, .17, .25, 0x5a8a34), 3, .068), (long_veg(u, 0x3f8f2a, .008, .08, .3), 3, .05), (P(0xb9c77a, .085, .075, stem=0x5d7a2a), 2, .18)]
    slope_baskets(u, r, items)
    for j, x in enumerate((-2.4, -1.9)): 
        for i in range(5): u.ball('paint', [v * r.uniform(.8, 1.1) for v in rgb(0x8fae4a)], x + .1 * cos(i * 2), FL + .1 + .13 * (i // 3), -2.9 + .12 * sin(i * 2), .11, n=9, m=6)
    for i in range(3): u.ball('paint', 0xc8752a, -.9 + i * .36, FL + .13, -2.9, .19, .13, None, 12, 6)
    shelf(u, -2.75, 2.75, [FL + 1.0, FL + 1.5], -3.35, .32); 
    for j, x in enumerate(row(9, -2.6, 2.6)): basket(u, x, FL + 1.015, -3.33, .19, .12, n=10); heap(u, items[j % 4][0], x, FL + 1.07, -3.33, .15, 1, .08)
    fullsack(u, 2.45, FL, -2.7, .6, .28, .85, 'sack4'); fullsack(u, 2.4, FL + .26, -2.7, .6, .26, .85, None, .15, 0xb08f5c); u.solid(2.45, FL + .27, -2.7, .65, .55, .85)
    table(u, -.6, -1.75, .9, .45, .7); scale(u, -.6, FL + .71, -1.75); stool(u, -1.6, -1.6)
    for i in range(5): long_veg(u, 0x7fae3a, .05, .62, .7)(-2.55, FL + 1.52 + i * .0, -3.32, i) if i < 1 else None
    u.label('clean', 1.7, 2.0, -3.17, .4, .35)
def fishshop(u, r):
    def fishy(c, l):
        def f(x, y, z, i):
            a = r.uniform(-.25, .25) + (0 if i % 2 else pi)
            with u.at(x, y + l * .1, z, a):
                u.surface('label', 0xffffff, 8, 5, lambda p, v: (l * (p - .5), l * .17 * sin(pi * min(1, p * 1.15 + .02)) ** .7 * -cos(pi * v) , l * .10 * sin(pi * min(1, p * 1.15 + .02)) ** .8 * sin(pi * v) * 1.0), lambda p, v: ((2 + .15 + .6 * p) / 8, 1 - (7 + .2 + .6 * v) / 8))
                u.surface('paint', c, 8, 2, lambda p, v: (l * (p - .5), l * .175 * sin(pi * min(1, p * 1.15 + .02)) ** .7 * (1 if True else 0) , l * .06 * (v - .3)))
                u.add('paint', c, [(l * .42, 0, .004), (l * .6, l * .15, .004), (l * .55, 0, .004), (l * .6, -l * .13, .004)], [(0, 1, 2), (0, 2, 3), (2, 1, 0), (3, 2, 0)]); u.ball('paint', 0x111111, -l * .38, l * .03, l * .045, l * .017, n=6, m=4)
        return f
    # Aluminium trays on a wet cement counter, banana leaf under the fish.
    u.box('plaster', 0xaaa79c, -.85, .36, -.2, 3.5, .72, .95, 0); u.solid(-.85, .36, -.2, 3.5, .72, .95)
    for j, x in enumerate(row(4, -2.55, .85)):
        u.box('metal', 0xb9bfc0, x, .74, -.2, .8, .03, .82, .01)
        for s in (-1, 1): u.box('metal', 0xb9bfc0, x + s * .39, .775, -.2, .02, .07, .82, 0); u.box('metal', 0xb9bfc0, x, .775, -.2 + s * .4, .8, .07, .02, 0)
        u.box('paint', 0x4f8a2e, x, .757, -.2, .74, .004, .76, 0)
        l = [.42, .5, .27, .2][j]; f = fishy([0x5d6a6c, 0x4a5658, 0x6d6f60, 0x5a4a2c][j], l)
        for a in range([4, 3, 6, 8][j]):
            for b in range(2): f(x + (b - .5) * .3 * (l < .3), .765 + .03 * (b if l > .3 else 0), -.5 + .62 * a / [3, 2, 5, 7][j], a + b)
    for i in range(3): u.lathe('metal', 0xa9adab, [(0, 0), (.25, 0), (.33, .16), (.345, .165), (.32, .15), (0, .12)], -2.1 + i * .85, FL, -2.7, 18); u.lathe('paint', 0x5f7f86, [(.31, .13), (0, .13)], -2.1 + i * .85, FL, -2.7, 18)
    u.box('wood', PALE, 1.4, FL + .16, -1.2, .4, .32, .4, .02); u.solid(1.4, FL + .16, -1.2, .4, .32, .4); u.box('metal', 0x7f8685, 1.4, FL + .335, -1.2, .3, .012, .09)
    u.box('paint', 0xe4ecef, 2.3, FL + .3, -2.6, .8, .6, .55, .03); u.box('paint', 0x2f73b0, 2.3, FL + .62, -2.6, .84, .05, .59, .02); u.solid(2.3, FL + .3, -2.6, .8, .6, .55)
    table(u, -.4, -1.5, .8, .4, .7); scale(u, -.4, FL + .71, -1.5); u.label('clean', -1.2, 1.7, -3.5, .6, .5)
    with u.at(1.1, FL, -2.9): u.tube('metal', 0x777777, [(0, 1.7, 0), (0, .3, 0)], .02, 6)
def fruits(u, r):
    P = lambda c, a, b=None, **k: fruit(u, c, a, b, **k)
    items = [(P(0xc43524, .038), 3, .082), (P(0xe08a1e, .037, .034), 3, .08), (P(0x9fb23a, .036), 3, .078), (P(0xd8b32a, .045, .037), 3, .095), (P(0x8fbf3f, .03), 3, .066), (P(0xd9772a, .036), 4, .078), (P(0x6e1a33, .036), 3, .078), (P(0x9a6a3a, .05), 3, .1)]
    slope_baskets(u, r, items)
    for j, x in enumerate((-2.62, -2.2, -1.8, .55, .95)): bananas(u, x, 2.1, .1, 4 if j % 2 else 3)
    for j in range(4): u.box('wood', PALE, -2.2 + j * .62, FL + .17, -2.9, .55, .3, .42, .006); heap(u, items[j][0], -2.2 + j * .62, FL + .31, -2.9, .17, 2, .085)
    for i in range(4): u.ball('paint', [v * r.uniform(.8, 1.1) for v in rgb(0x2f6a2a)], 1.2 + .33 * (i % 3), FL + .16 + .24 * (i // 3), -2.7, .17, .16, None, 14, 9)
    shelf(u, -2.75, 2.75, [FL + 1.1, FL + 1.6], -3.35, .3)
    for j, x in enumerate(row(10, -2.6, 2.6)): basket(u, x, FL + 1.115, -3.33, .17, .11, n=10); heap(u, items[j % 7][0], x, FL + 1.17, -3.33, .13, 1, .078)
    table(u, -.6, -1.75, .9, .45, .7); scale(u, -.6, FL + .71, -1.75); u.label('news', -.95, FL + .72, -1.7, .2, .2, rx=-pi / 2); stool(u, -1.6, -1.6)
def rice(u, r):
    for k, z in enumerate((.35, -.25)):
        for j, x in enumerate(row(6, -2.7, .95)):
            sack(u, x, z, .25, .5 + .16 * k, [0xf2ead6, 0xe9dcb4, 0xf6f1e4, 0xd8842f, 0xd9b64a, 0x6d5a34, 0xf0e4c8][(j + k * 3) % 7], 0 if k == 0 else FL, ['sack1', 'sack2'][j % 2])
    u.solid(-.88, .3, .05, 3.6, .62, 1.1)
    for l in range(5):
        for j in range(4 - (l > 3)): fullsack(u, -2.2 + j * .98 + .05 * (l % 2), FL + l * .23, -3.05, .92, .26, .62, ['sack1', 'sack2'][(j + l) % 2], r.uniform(-.04, .04), [0xd9d0b8, 0xe4decb][l % 2])
    for l in range(4): fullsack(u, 2.35, FL + l * .23, -1.9, .62, .26, .95, ['sack2', 'sack1'][l % 2], pi / 2 * 0 + r.uniform(-.05, .05))
    u.solid(-.75, FL + .6, -3.05, 3.95, 1.2, .65); u.solid(2.35, FL + .48, -1.9, .65, .95, .95)
    # The beam scale for whole sacks.
    u.tube('metal', 0x555555, [(1.45, 2.5, -.7), (1.45, 1.75, -.7)], .008, 5); u.tube('metal', 0x5b4a36, [(.95, 1.75, -.7), (1.95, 1.75, -.7)], .016, 6)
    for s in (-1, 1):
        for a in (-1, 1): u.tube('metal', 0x777777, [(1.45 + s * .48, 1.74, -.7), (1.45 + s * .48 + a * .17, 1.0, -.7)], .004, 4)
        u.box('wood', PALE, 1.45 + s * .48, .99, -.7, .4, .025, .4)
    table(u, -1.0, -1.7, .9, .5, .7); u.pack('book3', -.85, FL + .7, -1.7, .2, .02, .26); stool(u, -1.0, -2.2); u.label('calendar', 1.0, 1.9, -3.52, .36, .46)
def cloth_fold(u, cell, x, y, z, w, h, d, rz=0):
    i = CELLS.index(cell)
    for k in range(3): u.box('paint', 0xffffff, 0, -9, 0, .0001, .0001, .0001, 0) if False else None
    n = max(1, round(h / .05))
    for k in range(n):
        yy = y + h * (k + .5) / n; t = u.r.uniform(-.008, .008)
        u.label(cell, x + t, yy, z + d / 2, w, h / n * .92, crop=(0, .1 * k, 1, .1 * k + .22)); u.label(cell, x + t, yy + h / n * .46, z, w, d, rx=-pi / 2, crop=(0, 0, 1, .8))
FABRIC = ['lungi1', 'print1', 'shirt', 'print2', 'lungi2', 'saree', 'print3', 'gamcha']
def garment(u, cell, x, y, z, w=.5, h=.68, kind='shirt', ry=0):
    with u.at(x, y, z, ry):
        u.tube('metal', 0x888888, [(0, .1, 0), (0, .03, 0), (-w * .36, -.05, 0), (w * .36, -.05, 0), (0, .03, 0)], .004, 4)
        def body(a, v):
            half = (w * .40 if kind == 'shirt' else w * .5) * (1 + .1 * v); X = (a - .5) * 2 * half
            top = -.02 - .06 * abs(a - .5) * 2 if kind == 'shirt' else 0
            return (X, top - h * v, .035 * sin(a * 11 + v * 2) * (.3 + v) + (.04 if v < .3 else .03))
        i = CELLS.index(cell); U = lambda a, v: ((i % 8 + .04 + .92 * a) / 8, 1 - (i // 8 + .04 + .92 * v) / 8)
        u.surface('label', 0xffffff, 10, 6, body, U); u.surface('label', 0xc8c8c8, 10, 6, lambda a, v: (lambda p: (p[0], p[1], -p[2]))(body(a, v)), U, flip=True)
        if kind == 'shirt':
            for s in (-1, 1): u.surface('label', 0xffffff, 3, 3, lambda a, v: (s * (w * .34 + .15 * v + (a - .5) * .12), -.06 - .2 * v - .03 * a * s, .02 * cos(a * 6)), lambda a, v: U(a * .3, v * .4)); u.surface('label', 0xffffff, 3, 3, lambda a, v: (s * (w * .34 + .15 * v + (a - .5) * .12), -.06 - .2 * v - .03 * a * s, -.02 * cos(a * 6)), lambda a, v: U(a * .3, v * .4), flip=True)
def clothing(u, r):
    ys = [FL + .1, FL + .5, FL + .9, FL + 1.3, FL + 1.7]; shelf(u, -2.75, 2.75, ys, -3.33, .42)
    for l, y in enumerate(ys):
        for j, x in enumerate(row(11, -2.72, 2.72)): cloth_fold(u, FABRIC[(j * 3 + l * 5) % 8], x, y + .013, -3.33, .4, r.uniform(.2, .33), .34)
    y = counter(u, color=0x9c7f5c)
    for j, x in enumerate(row(5, -2.4, .6)): cloth_fold(u, FABRIC[(j * 5 + 1) % 8], x, y, -.42, .42, .06 + .05 * (j % 3), .34)
    # Nothing hangs where the shopkeeper stands and looks out.
    for j, x in ((j, x) for j, x in enumerate(row(9, -2.75, 2.75)) if j not in (2, 3, 4)): garment(u, ['shirt', 'print1', 'lungi1', 'print3', 'saree', 'shirt', 'lungi2', 'print2', 'gamcha'][j], x, 2.3, .08 - .1 * (j % 2), kind='shirt' if j in (0, 2, 5, 6) else 'cloth', w=.52, h=.7 if j in (0, 2, 5, 6) else .85)
    for s in (-1, 1): u.pole((-W, 2.41, .08 - .05 * (s + 1)), (W, 2.41, .08 - .05 * (s + 1)), .012, 0x777777, 'metal')
    stool(u, 1.9, -1.4); u.label('calendar', 1.9, 2.3, -3.1, .3, .38)
def tailor(u, r):
    # A treadle machine on its iron stand, by the front where the light is.
    for x in (-1.75, .55):
        with u.at(x, FL, -.55):
            u.box('wood', 0x7b4a26, 0, .74, 0, .92, .035, .44, .008); u.solid(0, .38, 0, .92, .76, .44)
            for s in (-1, 1):
                for t in (-1, 1): u.tube('metal', 0x1d1d1d, [(s * .4, .72, t * .16), (s * .36, .4, t * .06), (s * .42, .02, t * .2)], .014, 6)
                u.box('metal', 0x1d1d1d, s * .4, .1, 0, .03, .03, .34)
            u.box('metal', 0x1d1d1d, 0, .12, 0, .42, .02, .26); u.box('metal', 0x1d1d1d, 0, .36, -.1, .74, .03, .02)
            with u.at(.3, .38, .14, 0, 0, 0): u.tube('metal', 0x1d1d1d, [(.15 * cos(a * pi / 8), .15 * sin(a * pi / 8), 0) for a in range(17)], .01, 5)
            u.box('metal', 0x111111, .02, .775, 0, .42, .03, .16, .01); u.box('metal', 0x111111, .16, .87, 0, .09, .19, .1, .02); u.box('metal', 0x111111, 0, .97, 0, .38, .08, .08, .02); u.box('metal', 0x111111, -.16, .9, 0, .07, .14, .075, .015)
            u.box('metal', 0xc9a13a, 0, .972, .042, .22, .03, .003, 0); u.tube('metal', 0xb9bdb8, [(-.16, .84, 0), (-.16, .79, 0)], .004, 4)
            with u.at(.225, .95, 0, pi / 2): u.tube('metal', 0xb9bdb8, [(.06 * cos(a * pi / 6), .06 * sin(a * pi / 6), 0) for a in range(13)], .01, 5)
            u.surface('label', 0xffffff, 8, 4, lambda a, v: (-.42 + .5 * a, .762 + .02 * sin(a * 9) * v, .2 - .36 * v), lambda a, v: ((FABCELL('print1')[0] + a) / 8, 1 - (FABCELL('print1')[1] + v) / 8))
        stool(u, x, -1.12)
    table(u, 0, -2.2, 2.2, .85, .8, color=0x9a7c58); cloth_fold(u, 'shirt', -.6, FL + .81, -2.2, .6, .05, .5); cloth_fold(u, 'print3', .3, FL + .81, -2.25, .5, .1, .45)
    u.box('metal', 0x888888, .8, FL + .82, -2.1, .2, .012, .03, 0, 0, .5); u.box('metal', 0x888888, .8, FL + .82, -2.1, .2, .012, .03, 0, 0, .15)
    ys = [FL + .5, FL + 1.0, FL + 1.5]; shelf(u, -2.75, 2.75, ys, -3.36, .34)
    for l, y in enumerate(ys):
        for j, x in enumerate(row(9, -2.7, 2.7)): cloth_fold(u, FABRIC[(j * 5 + l * 3) % 8], x, y + .013, -3.36, .44, r.uniform(.15, .32), .28)
    for j, x in ((j, x) for j, x in enumerate(row(7, -2.7, 2.7)) if j not in (2, 3)): garment(u, ['shirt', 'print2', 'shirt', 'saree', 'lungi1', 'print1', 'shirt'][j], x, 2.3, -.05, kind='shirt', h=.7)
    u.pole((-W, 2.41, -.05), (W, 2.41, -.05), .012, 0x777777, 'metal')
    for j in range(10): u.cyl('paint', [0xc02a2a, 0x2a5ac0, 0xe0b020, 0x2a8a4a, 0xf2f2f2][j % 5], -2.55 + .055 * (j % 5), FL + 1.93, -2.9 + .06 * (j // 5), .018, .05, 7)
    u.box('wood', OLD, -2.44, FL + 1.915, -2.87, .4, .025, .18)
def FABCELL(c): i = CELLS.index(c); return i % 8, i // 8
def pharmacy(u, r):
    ys = [FL + .1 + .33 * k for k in range(7)]; shelf(u, -2.75, 2.75, ys, -3.35, .3, 0xd9d6cc)
    for l, y in enumerate(ys):
        x = -2.66
        while x < 2.6:
            w = r.choice((.09, .12, .15)); h = r.uniform(.1, .24)
            if r.random() > .06:
                if r.random() < .16: bottle(u, x + w / 2, y + .013, -3.33, r.choice((0x5a2c12, 0xf2efe6, 0x7a3a18)), 0xf0f0f0, .95, 'med%d' % r.randrange(6))
                else: u.pack('med%d' % r.randrange(6), x + w / 2, y + .013, -3.33, w, h, .12, 0, 0xf3f2ec)
            x += w + .008
    y = counter(u, glass=True, color=0xcfcabb)
    for k, yy in enumerate((FL + .33, FL + .585)):
        for j, x in enumerate(row(13, -2.5, .8)): u.pack('med%d' % ((j + k * 2) % 6), x, yy, -.42 + .1 * (j % 2), .17, .07 + .03 * (j % 3), .1, 0, 0xf3f2ec)
    u.box('paint', 0xe8e8e2, -2.2, y + .09, -.42, .3, .18, .22, .02); jar(u, .5, y, -.42, 0xf4f4f0, 0x2a7a44, .9); u.box('metal', 0xbfc4c2, -1.4, y + .03, -.42, .22, .05, .14)
    u.label('clean', 2.0, 2.2, -3.18, .5, .36); stool(u, 1.9, -1.5)
    for s in (0, pi / 2): u.box('paint', 0xc01818, 2.45, 2.3, .3, .5, .14, .03, 0, rz=s)
def barber(u, r):
    for j, x in enumerate((-1.55, .15)):
        with u.at(x, 0, -2.0):
            u.box('metal', 0x8f9593, 0, FL + .03, 0, .5, .05, .5); u.cyl('metal', 0x8f9593, 0, FL + .05, 0, .06, .33)
            u.box('paint', 0xa02a2a, 0, FL + .45, 0, .52, .1, .5, .03); u.box('paint', 0xa02a2a, 0, FL + .82, .27, .5, .62, .09, .03, rx=.14); u.box('paint', 0xa02a2a, 0, FL + 1.2, .34, .26, .15, .08, .03, rx=.14)
            for s in (-1, 1): u.box('paint', 0x2a1a1a, s * .3, FL + .66, .0, .07, .05, .42, .015); u.box('metal', 0x8f9593, s * .3, FL + .54, .1, .03, .2, .03)
            u.box('metal', 0x8f9593, 0, FL + .16, -.36, .36, .03, .16)
            u.solid(0, FL + .25, 0, .5, .5, .5); u.solid(0, FL + .85, .3, .5, .75, .1); u.mark('chair', 0, FL + .5, 0, pi)
    u.box('wood', 0x7b5a3c, -.7, FL + .84, -3.38, 3.6, .035, .36, .008); u.solid(-.7, FL + .8, -3.38, 3.6, .12, .36)
    for x in (-1.55, .15):
        u.box('wood', 0x6a4a30, x, FL + 1.5, -3.52, .92, 1.1, .05); u.box('mirror', 0xb9c8cc, x, FL + 1.5, -3.49, .82, 1.0, .008, 0)
    for j, x in enumerate(row(12, -2.4, 1.0)): bottle(u, x, FL + .86, -3.4, [0x2a6ab0, 0xe8e2d0, 0x2f8a4a, 0xd8a020, 0xf2f2f2, 0xb02a4a][j % 6], [0xf0f0f0, 0x222222][j % 2], .8 + .3 * (j % 2))
    u.box('metal', 0xaab0ae, -.7, FL + .87, -3.25, .18, .01, .03); u.box('paint', 0x1a1a1a, -.45, FL + .87, -3.27, .17, .012, .035)
    u.surface('label', 0xffffff, 8, 5, lambda a, v: (-2.55 + .02 * sin(v * 9), 1.7 - .6 * v, -1.8 + .5 * a + .02 * sin(a * 12)), lambda a, v: ((FABCELL('gamcha')[0] + a) / 8, 1 - (FABCELL('gamcha')[1] + v) / 8)); u.surface('label', 0xffffff, 8, 5, lambda a, v: (-2.56 + .02 * sin(v * 9), 1.7 - .6 * v, -1.8 + .5 * a + .02 * sin(a * 12)), lambda a, v: ((FABCELL('gamcha')[0] + a) / 8, 1 - (FABCELL('gamcha')[1] + v) / 8), flip=True)
    u.label('cutprice', 1.7, 1.9, -3.52, .6, .7); u.label('calendar', 2.4, 1.95, -3.52, .36, .48); bench(u, 2.2, -2.3, 1.7, ry=pi / 2, y=FL); bench(u, -1.4, .95, 1.8); u.label('news', 2.2, FL + .465, -2.0, .3, .4, rx=-pi / 2)
def pots(u, x, y, z, s=1, food=0xc77a24):
    u.lathe('metal', 0xb9bbb8, [(0, 0), (.15, 0), (.2, .04), (.205, .2), (.225, .21), (.225, .22), (.195, .21), (.19, .17)], x, y, z, 18, s); u.lathe('paint', food, [(.192, .17), (.1, .185), (0, .18)], x, y, z, 14, s)
def restaurant(u, r):
    y = counter(u, -2.6, .3)
    for j, x in enumerate(row(5, -2.5, -.1)): pots(u, x, y, -.42, 1.0, [0xf4efe2, 0xd6962a, 0xa8481c, 0x9c5a24, 0x5d7a2c][j]); u.tube('metal', 0xb0b2ae, [(x + .05, y + .16, -.42), (x + .2, y + .38, -.36)], .007, 5)
    for x in (-1.75, .35):
        table(u, x, -2.35, 1.5, .7, .74, top=0xd8d2c0); bench(u, x, -3.0, 1.4, ry=0, y=FL); bench(u, x, -1.68, 1.4, ry=0, y=FL)
        for s in (-1, 1): u.lathe('metal', 0xc3c7c6, [(0, .004), (.085, .004), (.115, .018), (.118, .018), (.09, 0), (0, 0)], x + s * .4, FL + .75, -2.35, 16)
        u.lathe('paint', 0xf4efe2, [(.08, .006), (.05, .035), (0, .045)], x + .4, FL + .75, -2.35, 12); u.lathe('metal', 0xb9bcba, [(0, 0), (.05, 0), (.06, .1), (.04, .16), (.05, .2), (0, .2)], x, FL + .75, -2.35, 12); cutglass(u, x + .14, FL + .75, -2.25, True, 1.2); cutglass(u, x - .14, FL + .75, -2.45, True, 1.2)
    table(u, 2.2, -.75, .9, .5, .76, color=0x7b5a3c); u.box('paint', 0x3a3a3a, 2.0, FL + .8, -.75, .2, .08, .16, .01); u.pack('book3', 2.4, FL + .76, -.75, .18, .02, .24); stool(u, 2.2, -1.3)
    shelf(u, 1.6, 2.75, [FL + .9, FL + 1.3], -3.4, .28)
    for l in (0, 1):
        for j in range(4): u.lathe('metal', 0xc3c7c6, [(0, 0), (.115, .015), (.12, .02 + .012 * 6), (0, .08)], 1.78 + j * .27, FL + .915 + .4 * l, -3.4, 14)
    u.label('menu', 1.1, 1.95, -3.52, .6, .72); u.label('clean', -1.0, 2.0, -3.52, .5, .4); bench(u, -1.4, 1.0, 1.8)
def sweets(u, r):
    y = counter(u, glass=True, color=0x9a7a54)
    tr = [(0xf5efe2, .032), (0xe08a1e, .034), (0x8a4a20, .036), (0xf3dca0, .032), (0xe9b53a, .03), (0xf2ece0, .036)]
    for l, yy in enumerate((FL + .33, FL + .59)):
        for j, x in enumerate(row(6, -2.52, .82)):
            u.lathe('metal', 0xc6c9c4, [(0, 0), (.2, 0), (.225, .035), (.23, .035), (.2, .005), (0, .005)], x, yy, -.42, 18); c, q = tr[(j + l * 2) % 6]; heap(u, fruit(u, c, q, q * .9, .07), x, yy + .006, -.42, .17, 3 if l else 2, q * 2.1)
    for j, x in enumerate((-2.2, -1.65, -1.1)): u.lathe('metal', 0xbfc2be, [(0, 0), (.16, 0), (.2, .06), (.2, .2), (.215, .21), (.19, .19), (0, .17)], x, y, -.42, 18); u.lathe('paint', [0xf3efe4, 0xe8d6a8, 0x7a4020][j], [(.188, .17), (0, .172)], x, y, -.42, 14); [u.ball('paint', [0xfaf6ea, 0xf0dfb4, 0x8f4c24][j], x + .09 * cos(k * 1.26), y + .175, -.42 + .09 * sin(k * 1.26), .034, n=8, m=5) for k in range(5)]
    scale(u, .3, y, -.42); shelf(u, -2.75, 1.0, [FL + .7, FL + 1.2, FL + 1.7], -3.36, .32)
    for l in range(3):
        for j, x in enumerate(row(14, -2.68, .95)): u.pack(['bis3', 'milk', 'saree'][(j // 3 + l) % 3], x, FL + .713 + .5 * l, -3.34, .23, .07 * (1 + (j + l) % 4), .2, 0, 0xf0d9c0)
    table(u, 1.95, -2.4, 1.2, .65, .74, top=0xe2ded0); bench(u, 1.95, -3.0, 1.2, ry=0, y=FL); bench(u, 1.95, -1.78, 1.2, ry=0, y=FL); u.label('calendar', 1.95, 2.0, -3.52, .36, .48); bench(u, -1.4, 1.0, 1.8)
def wheel(u, x, y, z, r_=.31, rx=0, ry=0, spokes=12):
    with u.at(x, y, z, ry, rx):
        u.tube('paint', 0x17181a, [(r_ * cos(a * pi / 12), r_ * sin(a * pi / 12), 0) for a in range(25)], .019, 6); u.tube('metal', 0xc3c6c4, [(r_ * .93 * cos(a * pi / 12), r_ * .93 * sin(a * pi / 12), 0) for a in range(25)], .008, 4)
        for i in range(spokes): u.tube('metal', 0xb8bbb9, [(0, 0, .02 * (1 if i % 2 else -1)), (r_ * .93 * cos(i * 2 * pi / spokes), r_ * .93 * sin(i * 2 * pi / spokes), 0)], .0022, 3)
        u.tube('metal', 0x9a9d9b, [(0, 0, -.04), (0, 0, .04)], .017, 7, None, True)
def cycle(u, r):
    # One machine upside down on its saddle, waiting for a tube.
    with u.at(-.4, 0, .75, .12):
        for s in (-1, 1): wheel(u, s * .52, .72, 0)
        A, B, C, E = (-.52, .72, 0), (-.06, .66, 0), (-.16, .2, 0), (.36, .3, 0)
        for a, b in ((A, B), (A, C), (B, C), (B, E), (C, E), (E, (.52, .72, 0))): u.tube('metal', 0x1c4a6a, [a, b], .014, 7)
        u.tube('metal', 0xb9bcba, [(.32, .08, -.25), (.36, .1, 0), (.32, .08, .25)], .011, 6); u.box('paint', 0x2a1a12, -.18, .1, 0, .24, .05, .13, .02); u.tube('metal', 0x777777, [(.08 * cos(a * pi / 8) - .06, .66 + .08 * sin(a * pi / 8), .05) for a in range(17)], .007, 4)
        u.solid(0, .5, 0, 1.6, 1.0, .3)
    for j, x in enumerate(row(8, -2.7, 2.7)): u.tube('paint', 0x1b1b1c, [(x + .3 * cos(a * pi / 10) * .95, 2.05 + .32 * sin(a * pi / 10), -.02 - .06 * (j % 2)) for a in range(21)], .018, 6)
    u.pole((-W, 2.38, -.05), (W, 2.38, -.05), .02)
    for j, x in enumerate(row(5, -2.6, 1.2)): wheel(u, x, 1.75, -3.5, .3)
    y = counter(u, -2.55, -.2); 
    for j, x in enumerate(row(5, -2.4, -.4)): u.box('metal', 0x6b706e, x, y + .02, -.36, .2, .018, .035, 0, 0, .4 * (j - 2))
    for j in range(6): u.lathe('metal', 0xc0c4c2, [(0, 0), (.03, 0), (.028, .018), (.012, .028), (0, .028)], -2.3 + j * .09, y, -.6, 10)
    shelf(u, -2.75, 1.2, [FL + .4, FL + .85], -3.35, .34)
    for l in (0, 1):
        for j, x in enumerate(row(9, -2.65, 1.1)): u.pack(['match', 'med1', 'soap3'][j % 3], x, FL + .413 + .45 * l, -3.32, .3, .16 + .05 * (j % 3), .24, 0, 0xb08a58)
    u.cyl('paint', 0xb02418, 1.7, FL, -1.0, .05, .5, 10); u.tube('metal', 0x888888, [(1.7, FL + .5, -1.0), (1.7, FL + .72, -1.0)], .009, 5); u.tube('metal', 0x333333, [(1.56, FL + .72, -1.0), (1.84, FL + .72, -1.0)], .014, 6); u.tube('paint', 0x111111, [(1.75, FL + .05, -1.0), (2.0, FL + .03, -.8), (2.1, FL + .25, -.6)], .01, 5)
    u.lathe('metal', 0x9aa09e, [(0, 0), (.2, 0), (.28, .13), (.29, .13), (.26, .1), (0, .1)], 2.3, FL, -1.6, 16); u.lathe('paint', 0x4a5a58, [(.26, .1), (0, .1)], 2.3, FL, -1.6, 14); stool(u, 1.1, -1.4); wheel(u, 2.55, .47, -2.8, .31, 0, pi / 2 - .3); u.label('news', -1.6, FL + .5, -.13, .5, .5)
def recharge(u, r):
    y = counter(u, glass=True, color=0x2a4a7a)
    for l, yy in enumerate((FL + .335, FL + .59)):
        for j, x in enumerate(row(11, -2.5, .8)):
            with u.at(x, yy + .055, -.36, 0, -.7): u.box('paint', 0x15161a, 0, 0, 0, .085, .165, .011, .004); u.label('phone', 0, 0, .0065, .076, .15)
    u.box('paint', 0x1b1c20, -2.1, y + .16, -.42, .42, .28, .025, .006, rx=-.2); u.label('phone', -2.1, y + .163, -.404, .39, .25, rx=-.2); u.box('paint', 0x2a2b30, -2.1, y + .012, -.28, .42, .02, .14, .004)
    ys = [FL + .5, FL + .95, FL + 1.4, FL + 1.85]; shelf(u, -2.75, 2.75, ys, -3.36, .28, 0x8c8f96)
    for l, yy in enumerate(ys):
        for j, x in enumerate(row(17, -2.7, 2.7)): u.pack(['phone', 'med2', 'phone', 'book3'][(j + l) % 4], x, yy + .013, -3.34, .18, .2 + .06 * ((j + l) % 3), .1, 0, 0xe9ebf0)
    for j, x in enumerate(row(9, -2.6, .8)): u.tube('paint', [0xf2f2f2, 0x1a1a1a, 0xd02a2a][j % 3], [(x + .05 * cos(a * pi / 5), 2.12 + .16 * sin(a * pi / 5), -.02) for a in range(11)], .005, 4)
    u.pole((-W, 2.34, -.02), (1.0, 2.34, -.02), .01, 0x888888, 'metal'); u.label('recharge', 1.95, 1.75, -3.17, .6, .62); u.label('recharge', .1, FL + .16, -.129, .5, .26); u.label('recharge', -2.0, FL + .16, -.129, .5, .26); stool(u, 1.9, -1.4)
def hardware(u, r):
    for j, x in enumerate(row(13, -2.7, 2.7)):
        k = j % 5
        with u.at(x, 0, -3.45):
            u.pole((0, .7, 0), (0, 2.0, 0), .015, 0xb58c58)
            if k in (0, 3): u.box('metal', 0x5d6265, .0, 2.03, .07, .2, .02, .2, .004, rx=.5)
            elif k == 1: u.box('metal', 0x4d5255, 0, .62, 0, .22, .32, .02, .004)
            elif k == 2: u.surface('bera', 0xc9a45a, 10, 4, lambda a, v: ((.03 + .12 * v) * cos(2 * pi * a), .72 - .38 * v, (.03 + .05 * v) * sin(2 * pi * a)))
            else: [u.tube('metal', 0x5d6265, [(.05 * t, .7, 0), (.07 * t, .42, .02)], .007, 4) for t in (-1, 0, 1)]
    y = counter(u, -2.55, .85); c = [0xb02a20, 0x2a5aa0, 0x2a8a50, 0xd8a020]
    for j, x in enumerate(row(7, -2.45, .75)):
        u.box('wood', OLD, x, y + .05, -.42, .4, .1, .4, .004); [u.box('metal', 0x7d8284, x + r.uniform(-.15, .15), y + .11, -.42 + r.uniform(-.15, .15), .06, .012, .012, 0, 0, r.uniform(0, 3)) for _ in range(9)]
    for j in range(5): u.lathe('paint', c[j % 4], [(0, 0), (.13, 0), (.165, .26), (.175, .265), (.155, .25), (.12, .02), (0, .02)], 1.3 + .38 * (j % 4) , FL + .0 if j < 4 else FL + .1, -2.4 + .1 * (j % 2), 14)
    for j in range(4): u.tube('cloth', [0xc9a45a, 0x2a6ab0, 0xe8e2d0, 0x3a8a4a][j], [(1.35 + j * .42 + .13 * cos(a * .7), 2.05 + .15 * sin(a * .7) - .002 * a, -.02 + .004 * (a % 5)) for a in range(36)], .013, 5)
    u.pole((-W, 2.36, -.02), (W, 2.36, -.02), .02)
    for j, x in enumerate((-2.5, -2.05, -1.6, -1.15, -.7, -.25)): 
        if j % 2: u.lathe('metal', 0x9aa09e, [(0, 0), (.15, .02), (.2, .1), (.21, .1), (.16, 0), (0, -.02)], x, 2.0, .0, 14)
        else: u.lathe('paint', c[j % 4], [(0, 0), (.1, 0), (.13, .2), (.14, .2), (.12, .18), (0, .02)], x, 2.02, .0, 12); u.tube('metal', 0x888888, [(x - .13, 2.22, 0), (x, 2.35, 0), (x + .13, 2.22, 0)], .004, 4)
    for j in range(6): u.cyl('metal', c[j % 4], -2.45 + .2 * j, FL, -2.2, .085, .2, 12)
    for l in range(3): u.ribbed('tin', 0xb0b4b2, (2.0 + l * .03, FL + 1.8, -1.2 + l * .02), (0, 0, -.8), (.15, -1.8, 0)); 
    u.solid(2.1, FL + .9, -1.6, .2, 1.8, .85); stool(u, -.6, -1.4)
def stationery(u, r):
    ys = [FL + .1 + .4 * k for k in range(6)]; shelf(u, -2.75, 2.75, ys, -3.35, .32); B = ['book1', 'book3', 'book2', 'book4', 'book3']
    for l, y in enumerate(ys):
        x = -2.68; k = l * 2
        while x < 2.6:
            if (k + l) % 4 == 3:
                n = r.randrange(4, 9); [u.pack(B[(k + l) % 5], x + .11, y + .013 + q * .024, -3.33 + r.uniform(-.01, .01), .19, .021, .26, r.uniform(-.06, .06), 0xf0ead8) for q in range(n)]; x += .24
            else:
                c = [0x17653f, 0xa2341c, 0x234c93, 0x7a2e78, 0xc78a1a, 0x1a7a86][r.randrange(6)]
                for q in range(6): h = r.uniform(.22, .28); u.box('paint', c if q % 3 else 0xe8e2d2, x + .016, y + .013 + h / 2, -3.33, .028, h, .19, 0); x += .031
                x += .015
            k += 1
    y = counter(u, glass=True, color=0x8a6a48)
    for l, yy in enumerate((FL + .335, FL + .59)):
        for j, x in enumerate(row(10, -2.5, .8)): u.pack(B[(j + l) % 5], x, yy, -.4, .2, .03 + .02 * (j % 3), .27, 0, 0xf0ead8); u.label(B[(j + l) % 5], x, yy + .032 + .02 * (j % 3), -.4, .19, .26, rx=-pi / 2)
    for j, x in enumerate((-2.3, -1.9, -1.5)): 
        u.cyl('paint', [0x2a5aa0, 0xb02a20, 0x2a8a50][j], x, y, -.42, .05, .11, 12)
        for k in range(9): a = k * .7; u.tube('paint', [0xe0a020, 0x1f4fa0, 0xc02020, 0x222222][k % 4], [(x + .02 * cos(a), y + .02, -.42 + .02 * sin(a)), (x + .05 * cos(a), y + .2, -.42 + .05 * sin(a))], .004, 5)
    u.ball('paint', 0x2a78b8, .3, y + .19, -.42, .12, n=18, m=12); u.cyl('metal', 0x333333, .3, y, -.42, .07, .03); u.label('news', -.6, y + .004, -.42, .4, .45, rx=-pi / 2)
    for j, x in enumerate(row(7, -2.6, 2.6)): strips(u, [B[j % 5]], x, 2.42, .02, 2, .2, .27)
    stool(u, 1.9, -1.4)
def agriculture(u, r):
    y = counter(u, -2.55, .6); 
    for j, x in enumerate(row(9, -2.45, .5)): u.pouch(['seed1', 'seed2'][j % 2], x, y + .004, -.32, .16, .22, 0, -.25); u.pouch(['seed2', 'seed1'][j % 2], x, y + .004, -.45, .16, .22, 0, -.25)
    for l in range(5):
        for j in range(3): fullsack(u, -2.15 + j * .98, FL + l * .23, -3.05, .92, .26, .62, ['sack3', 'sack4', 'sack3'][(j + l) % 3], r.uniform(-.05, .05), 0xe9e7de)
    u.solid(-1.17, FL + .6, -3.05, 2.95, 1.2, .65)
    for j, (x, g) in enumerate(((1.15, 0xc9a24a), (1.68, 0x6a5a2c), (2.2, 0xe0c890), (2.6, 0xd8b04a))): sack(u, x, .45, .23, .5, g, 0, 'sack4' if j % 2 else None)
    u.solid(1.85, .25, .45, 1.8, .5, .46)
    for j in range(3):
        with u.at(1.0 + j * .55, FL, -3.2): u.box('paint', [0x2a7ab0, 0xd8a020, 0x2a8a50][j], 0, .28, 0, .36, .5, .2, .05); u.cyl('paint', 0x222222, 0, .53, 0, .06, .04); u.tube('paint', 0x222222, [(.18, .1, .05), (.3, .1, .15), (.28, .7, .2), (.2, .95, .2)], .012, 5); u.tube('metal', 0xc9a13a, [(.2, .95, .2), (.12, 1.35, .2)], .007, 5)
    u.solid(1.55, FL + .3, -3.2, 1.6, .6, .3); shelf(u, -2.75, 2.75, [FL + 1.55, FL + 1.95], -3.42, .26, posts=False)
    for l in (0, 1):
        for j, x in enumerate(row(20, -2.7, 2.7)): bottle(u, x, FL + 1.563 + .4 * l, -3.42, [0xf0efe6, 0x2a8a50, 0xd8a020, 0x2a5aa0][(j + l) % 4], [0xc02020, 0x222222][j % 2], 1.1, ['seed1', 'med1', 'sack3', 'seed2'][(j + l) % 4])
    for j, x in enumerate((-2.5, -2.0, -1.5)): u.pole((x, 2.35, -.02), (x + .1, 1.0, -.02), .014, 0xb58c58)
    stool(u, -.8, -1.4); u.label('clean', 2.3, 1.9, -3.52, .4, .35)
def fuchka(u, r):
    # The glass box stacked with shells, on its painted stand.
    u.box('wood', 0xb83a24, -.9, .42, -.2, 2.2, .82, .72, .01); [u.box('wood', [0xe8b52a, 0x1f7a58][j % 2], -1.85 + j * .32, .42, .17, .22, .6, .012) for j in range(7)]; u.solid(-.9, .42, -.2, 2.2, .84, .72)
    for s in (-1, 1):
        for t in (-1, 1): u.box('metal', 0xc3a13a, -1.45 + s * .48, 1.12, -.2 + t * .28, .025, .58, .025)
    u.box('glass', 0xcfe2e2, -1.45, 1.12, .09, .95, .56, .006, 0); u.box('metal', 0xc02a20, -1.45, 1.42, -.2, 1.05, .035, .66, .01)
    for i in range(110): u.ball('paint', [v * r.uniform(.85, 1.12) for v in rgb(0xd69a45)], -1.45 + r.uniform(-.42, .42), .87 + (i // 28) * .052 + r.uniform(0, .015), -.2 + r.uniform(-.22, .22), .03, .024, None, 6, 4)
    pots(u, -.6, .84, -.25, .8, 0xc9a45a); pots(u, -.15, .84, -.25, .8, 0x4a2c14)
    for j in range(5): u.lathe('metal', 0xc3c7c6, [(0, 0), (.1, .012), (.105, .03), (0, .035)], .55, FL + .75 + j * .018, -1.7, 14)
    for j, c in enumerate((0x3f8a2a, 0xc04030, 0xe0d8c0, 0x8a5a2a)): u.lathe('metal', 0xb9bcba, [(0, 0), (.05, 0), (.075, .05), (.07, .05), (0, .035)], -.75 + j * .17, .84, .06, 12); u.ball('paint', c, -.75 + j * .17, .875, .06, .055, .022, None, 8, 4)
    table(u, .3, -1.7, 1.2, .5, .74); shelf(u, -2.75, 2.75, [FL + 1.1, FL + 1.55], -3.4, .28, posts=False)
    for l in (0, 1):
        for j, x in enumerate(row(12, -2.6, 2.6)): bottle(u, x, FL + 1.113 + .45 * l, -3.4, [0x8a1c10, 0xd8a020, 0xc9d8d2][(j + l) % 3], s=1.2, label=['spice1', 'spice2', 'salt'][(j + l) % 3])
    bench(u, -1.3, 1.1, 1.9); bench(u, 1.5, 1.0, 1.7); bench(u, 1.9, -2.6, 1.4, ry=0, y=FL)
    for i in range(6): u.ball('paint', [v * r.uniform(.8, 1.1) for v in rgb(0xb98a4a)], -2.4 + .09 * (i % 3), FL + .05 + .07 * (i // 3), -2.6, .045, n=7, m=5)
FITS = [grocery, tea, vegetables, fishshop, fruits, rice, clothing, tailor, pharmacy, barber, restaurant, sweets, cycle, recharge, hardware, stationery, agriculture, fuchka]
def shops(): return [f(far) for f in (shell_tin, shell_brick, shell_pucca) for far in (False, True)] + [fit(i) for i in range(18)]
def small():
    k = Unit('Kettle', 9); kettle(k, 0, 0, 0); g = Unit('Glass', 9); cutglass(g, 0, 0, 0, True); return [k, g]
