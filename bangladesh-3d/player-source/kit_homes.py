"""Village houses. The front wall stands on z=0 with the veranda in front of it,
the room runs back to z=-DEEP, and the floor is at FL."""
from kit_base import *
from kit_shops import (row, shelf, jar, bottle, sack, fullsack, basket, heap, fruit, stool, table, cutglass, kettle, pots,
                       cloth_fold, garment, rafters, tin_roof, gablet, OLD, DARK, PALE, FABCELL, tins)
FL, W, DEEP, TALL, VER = .32, 3.5, 5.4, 2.85, 1.7
DOOR = (3.0, 4.0, FL, FL + 2.08)                       # along the front wall, which starts at x=-3.5
FRONT = [DOOR, (.75, 1.85, FL + .85, FL + 1.95), (5.15, 6.25, FL + .85, FL + 1.95)]
SIDE = [(1.0, 2.0, FL + .85, FL + 1.95), (3.55, 4.45, FL + .85, FL + 1.95)]
BACK = [(4.6, 5.7, FL + .95, FL + 1.95)]
SHELL = {n: 'HomeTin' for n in ('RoomA', 'RoomB')}
BLUE, GREEN = 0x3f7f9c, 0x3c7a5c

def window(u, x, z, w, y0, y1, ry, far, open_=1.25, color=0xffffff):
    """Iron bars, a wooden frame and two shutters folded back against the wall."""
    with u.at(x, 0, z, ry):
        h, c = y1 - y0, (y0 + y1) / 2
        if far: u.box('paint', 0x1a1c1c, 0, c, -.02, w, h, .02, 0)
        else:
            for s in (-1, 1): u.box('wood', PALE, s * w / 2, c, 0, .06, h + .06, .17); u.box('wood', PALE, 0, c + s * h / 2, 0, w + .1, .06, .18)
            for i in range(1, 9): u.tube('metal', 0x2c2f2e, [(-w / 2 + w * i / 9, y0, 0), (-w / 2 + w * i / 9, y1, 0)], .007, 5)
            for k in (.33, .67): u.box('metal', 0x2c2f2e, 0, y0 + h * k, 0, w, .02, .008, 0)
        for s in (-1, 1):
            with u.at(s * w / 2, 0, .09, s * -(-open_)):
                for a in ((0,) if far else (0, 1, 2)):
                    if far: u.box('joinery', color, s * w / 4, c, .0, w / 2, h, .03, 0)
                    else: u.box('joinery', color, s * (w / 4), y0 + h * (a + .5) / 3, .0, w / 2 - .02, h / 3 - .012, .028)
                if not far: u.box('joinery', color, s * .04, c, .016, .05, h, .02); u.box('joinery', color, s * (w / 2 - .04), c, .016, .05, h, .02)
def openings(u, far, mat_z=0):
    for a, b, lo, hi in FRONT[1:]: window(u, (a + b) / 2 - W, mat_z, b - a, lo, hi, 0, far)
    for a, b, lo, hi in SIDE:
        for s in (-1, 1): window(u, s * W, -(a + b) / 2, b - a, lo, hi, s * pi / 2, far)
    for a, b, lo, hi in BACK: window(u, W - (a + b) / 2, -DEEP, b - a, lo, hi, pi, far)
    if not far:
        for s in (-1, 1): u.box('wood', PALE, s * .53, FL + 1.04, 0, .06, 2.1, .2)
        u.box('wood', PALE, 0, FL + 2.1, 0, 1.12, .07, .2); u.box('wood', PALE, 0, FL + .008, .0, 1.0, .02, .2)
def base(u, far, color=0xa79f90, mud=False):
    m = 'clay' if mud else 'plaster'
    u.box(m, color, 0, FL / 2 - .02, -DEEP / 2 + VER / 2, 2 * W + .3, FL, DEEP + VER + .3, .03 if mud else 0)
    if not far:
        u.surface(m, color, 14, 14, lambda a, v: (-W - .12 + (2 * W + .24) * a, FL, VER + .12 - (DEEP + VER + .24) * v), None, False)
        for i in range(2): u.box(m, color, 0, .1 * (2 - i) - .05, VER + .28 + .28 * i, 1.7 + .2 * i, .1 * (2 - i) + .02, .3, .02)
    u.solid(0, FL / 2 - .02, -DEEP / 2 + VER / 2, 2 * W + .3, FL + .02, DEEP + VER + .3, 'concrete')
    for i in range(2): u.solid(0, .1 * (2 - i) - .05, VER + .28 + .28 * i, 1.7 + .2 * i, .1 * (2 - i) + .02, .3, 'concrete')
def walls(u, mat, color, far, thick=.14, top=TALL, inner=None):
    g = 1.3 if far else .5
    f = [] if far else None
    u.wall(mat, color, (-W, 0), (W, 0), FL - .05, top, thick, FRONT, g, inner)
    for s in (-1, 1):
        a, b = ((W, 0), (W, -DEEP)) if s > 0 else ((-W, -DEEP), (-W, 0))
        h = SIDE if s > 0 else [(DEEP - q, DEEP - p, lo, hi) for p, q, lo, hi in SIDE]
        u.wall(mat, color, a, b, FL - .05, top, thick, h, g, inner)
    u.wall(mat, color, (W, -DEEP), (-W, -DEEP), FL - .05, top, thick, BACK, g, inner)
def tinwalls(u, color, far):
    """Upright sheets nailed to a frame, cut out round the openings."""
    def run(o, d, L, holes):
        n = Vector((-d[1], 0, d[0]))
        xs = sorted({0, L, *[h[0] for h in holes], *[h[1] for h in holes]})
        for a, b in zip(xs, xs[1:]):
            hs = [h for h in holes if h[0] <= a + .001 and h[1] >= b - .001]; ys = [(FL - .05, TALL)]
            for h in hs: ys = [(p, q) for lo, hi in ys for p, q in ((lo, min(hi, h[2])), (max(lo, h[3]), hi)) if q - p > .02]
            for lo, hi in ys:
                p = (o[0] + d[0] * a, hi, o[1] + d[1] * a)
                u.ribbed('tin', color, p, (d[0] * (b - a), 0, d[1] * (b - a)), (0, lo - hi, 0), far=far, pitch=.1, amp=.012)
                c = (o[0] + d[0] * (a + b) / 2, (lo + hi) / 2, o[1] + d[1] * (a + b) / 2)
                u.solids.append([round(v, 3) for v in (*c, (b - a) if abs(d[0]) > .5 else .1, hi - lo, .1 if abs(d[0]) > .5 else (b - a), 0)] + ['concrete'])
    run((-W, 0), (1, 0), 2 * W, FRONT); run((W, 0), (0, -1), DEEP, SIDE); run((-W, -DEEP), (0, 1), DEEP, [(DEEP - q, DEEP - p, a, b) for p, q, a, b in SIDE]); run((W, -DEEP), (-1, 0), 2 * W, BACK)
def frame(u, color=OLD):
    for x in (-W + .06, -.55, .55, W - .06): u.box('wood', color, x, (FL + TALL) / 2, -.06, .1, TALL - FL, .1)
    for x in (-W + .06, 0, W - .06): u.box('wood', color, x, (FL + TALL) / 2, -DEEP + .06, .1, TALL - FL, .1)
    for s in (-1, 1): u.box('wood', color, s * (W - .06), (FL + TALL) / 2, -DEEP / 2, .1, TALL - FL, .1); u.box('wood', color, s * (W - .06), TALL - .03, -DEEP / 2, .09, .1, DEEP)
    for z in (-.06, -DEEP + .06): u.box('wood', color, 0, TALL - .03, z, 2 * W, .1, .09)
    for y in (FL + .42,):
        u.box('wood', color, 0, y, -DEEP + .05, 2 * W - .1, .06, .05)
        for s in (-1, 1): u.box('wood', color, s * (W - .05), y, -DEEP / 2, .05, .06, DEEP - .1); u.box('wood', color, s * 2.05, y, -.05, 2.8, .06, .05)
def gable(u, far, tone, wallmat='tin', wallcolor=0xb4b8b6, thatch=False, rise=1.35):
    y0, y1, z0, z1 = TALL - .02, TALL + rise, -DEEP - .55, .45
    for s in (-1, 1): gablet(u, wallmat, wallcolor, s, y0, y1, .5, DEEP, W)
    if thatch:
        zm = -DEEP / 2; n, m = (4, 3) if far else (18, 7); half = W + .5
        for s in (-1, 1):
            f = lambda a, v: ((a - .5) * 2 * half * (1 - .02 * sin(pi * v)), y1 + .16 + (y0 - .12 - y1) * v ** .92 + .10 * ((2 * a - 1) ** 2) * (1 - v) * -1.2, zm + s * (DEEP / 2 + .62) * v)
            u.surface('thatch', 0xb7a271, n, m, f, lambda a, v: (a * 2 * half / 1.4, v * 2.6), flip=s < 0)
            u.surface('thatch', 0x8e7a50, n, 1, lambda a, v: (lambda p: (p[0], p[1] - .16 * v, p[2] - s * .05 * v))(f(a, 1)), lambda a, v: (a * 2 * half / 1.4, v * .15), flip=s < 0)
            u.surface('thatch', 0x8e7a50, n, 2, lambda a, v: (lambda p: (p[0], p[1] - .15, p[2]))(f(a, v)), None, flip=s > 0)
        u.box('thatch', 0x9d8a5c, 0, y1 + .17, zm, 2 * half - .1, .1, .42, .04)
    else: tin_roof(u, z0, z1, y0, y1, W, tone, far, .42)
    if not far:
        zm = -DEEP / 2
        for i in range(5):
            x = -W + .1 + i * (W - .1) / 2
            for z in (z0 + .1, z1 - .1): u.pole((x, y1 - .06, zm), (x, y0 - .05, z), .038, 0x9b7d52)
        for t in (.3, .65):
            for z in (z0, z1): u.pole((-W - .3, y1 - .035 + (y0 - y1) * t, zm + (z - zm) * t), (W + .3, y1 - .035 + (y0 - y1) * t, zm + (z - zm) * t), .026, 0x9b7d52)
        for x in (-W / 2, W / 2): u.pole((x, TALL, -DEEP), (x, TALL, 0), .045, 0x9b7d52)
def veranda(u, far, tone, posts='wood', rail=True, thatch=False, y=TALL - .1):
    z = VER - .05
    if thatch: u.surface('thatch', 0xb7a271, 3 if far else 14, 2 if far else 4, lambda a, v: (-W - .4 + (2 * W + .8) * a, y + .02 - .55 * v, .02 + (VER + .4) * v), lambda a, v: (a * 6, v * 1.6), flip=True); u.surface('thatch', 0x8e7a50, 3 if far else 14, 1, lambda a, v: (-W - .4 + (2 * W + .8) * a, y - .53 - .13 * v, VER + .42 - .04 * v), lambda a, v: (a * 6, v * .1), flip=True); u.surface('thatch', 0x7d6c48, 3, 2, lambda a, v: (-W - .4 + (2 * W + .8) * a, y - .08 - .55 * v, .02 + (VER + .4) * v))
    else: u.ribbed('tin', tone, (-W - .4, y, .04), (2 * W + .8, 0, 0), (0, -.45, VER + .4), far=far)
    top = y - .45 * (z / (VER + .4)) - .03 - (.1 if thatch else 0)
    for x in (-W + .08, -1.15, 1.15, W - .08):
        if posts == 'masonry': u.box('limewash', 0xf0ede4, x, (FL + top) / 2, z, .24, top - FL, .24, .01); u.box('limewash', 0xe2ddd0, x, FL + .1, z, .32, .2, .32, .01)
        elif posts == 'bamboo': u.pole((x, FL - .1, z), (x, top + .02, z), .05, knots=0 if far else 8)
        else:
            u.box('wood', OLD, x, (FL + top) / 2, z, .11, top - FL, .11, .012)
            if not far: u.box('wood', PALE, x, FL + .12, z, .17, .22, .17, .015)
        u.solid(x, (FL + top) / 2, z, .2, top - FL, .2)
    u.box('wood', OLD, 0, top + .02, z, 2 * W + .3, .09, .09)
    if not far:
        for i in range(6): x = -W + .1 + i * (2 * W - .2) / 5; u.pole((x, y - .05, .1), (x, y - .47, VER + .34), .03, 0x9b7d52)
        if rail:
            for s in (-1, 1):
                a, b = sorted((s * 1.2, s * (W - .14))); L = b - a
                for h in (.16, .74): u.box('joinery', 0xffffff, (a + b) / 2, FL + h, z, L, .05, .05)
                for i in range(13): u.box('joinery', 0xffffff, a + L * (i + .5) / 13, FL + .45, z, .03, .56, .03)
                u.solid((a + b) / 2, FL + .4, z, L, .8, .07)
def yardware(u):
    """What stands on the veranda."""
    with u.at(-2.45, FL, .55):
        for x in (-.72, .72):
            for z in (-.17, .17): u.box('wood', OLD, x, .2, z, .06, .4, .06)
        u.box('wood', PALE, 0, .42, 0, 1.65, .045, .42, .01); u.box('wood', OLD, 0, .34, 0, 1.4, .07, .3); u.solid(0, .22, 0, 1.65, .45, .42); u.mark('bench', 0, .445, 0)
    for i, x in enumerate((2.55, 2.98)): u.lathe('clay', 0xc98a5e, [(0, 0), (.08, 0), (.17, .1), (.18, .19), (.12, .28), (.075, .31), (.1, .35), (.07, .35), (.055, .31), (0, .3)], x, FL, .4, 16, 1 - .12 * i)
    u.solid(2.76, FL + .16, .4, .75, .32, .34)
    with u.at(3.2, FL, 1.15, 0, .16): u.pole((0, 0, 0), (0, 1.1, 0), .012, 0xb58c58); u.surface('bera', 0xc9a45a, 8, 2, lambda a, v: (.02 + (a - .5) * (.05 + .2 * v), .42 - .4 * v, .02 * cos(a * 9)), None)
    for s in (-1, 1): 
        with u.at(.62 + .06 * s, FL, .35 + .05 * s, .15 * s): u.box('paint', 0x2a5a9a, 0, .01, 0, .085, .02, .24, .008); u.tube('paint', 0xd8dde2, [(-.04, .02, -.01), (0, .045, -.05), (.04, .02, -.01)], .006, 5)
def home_tin(far):
    u = Unit('HomeTin' + ('Far' if far else ''), 11); base(u, far); tinwalls(u, 0xb9bfbe, far); openings(u, far); gable(u, far, 0xa8a49c); veranda(u, far, 0x9d978c)
    if not far: frame(u); yardware(u)
    return u
def home_bera(far):
    u = Unit('HomeBera' + ('Far' if far else ''), 13); base(u, far, 0x9a7455, True); walls(u, 'bera', 0xc3a474, far, .05); openings(u, far); gable(u, far, 0xa79a8a, 'bera', 0xd0b07c); veranda(u, far, 0x9d978c, 'bamboo', False)
    if not far:
        frame(u, 0x9b7d52); yardware(u)
        for y in (.95, 1.6, 2.35):
            for s in (-1, 1): u.pole((s * W + s * .03, y, -DEEP), (s * W + s * .03, y, 0), .018, 0xb7955c)
            u.pole((-W, y, -DEEP - .03), (W, y, -DEEP - .03), .018, 0xb7955c)
    return u
def home_semi(far):
    u = Unit('HomeSemi' + ('Far' if far else ''), 17); base(u, far, 0xaaa294); walls(u, 'limewash', 0xf0ebdc, far, .15, inner=0xe9ecdf); openings(u, far); gable(u, far, 0xa5603f, 'limewash', 0xe6e0d0); veranda(u, far, 0xa3654a, 'masonry')
    if not far:
        yardware(u)
        for x, w, h in ((-W, 1.0, .5), (W, .8, .35)):
            for z, l in ((-1.0, .7), (-3.6, 1.2), (-4.9, .5)): u.box('brick', 0xffffff, x + (.078 if x > 0 else -.078), FL + h * .3, z, .012, h * (.6 + l * .3), l, 0)
        u.box('plaster', 0x8c867a, 0, FL + .1, .079, 2 * W, .22, .008, 0)
    return u
def home_mud(far):
    u = Unit('HomeMud' + ('Far' if far else ''), 19); base(u, far, 0xa67c58, True); walls(u, 'clay', 0xc39a70, far, .3, inner=0xcfb08a); openings(u, far, .06); gable(u, far, 0, 'clay', 0xb98f66, True, 1.75); veranda(u, far, 0, 'bamboo', False, True)
    if not far:
        yardware(u)
        # White rice-paste patterns painted by hand beside the door.
        for s in (-1, 1):
            for k in range(3):
                for i in range(8): a = i * pi / 4; u.ball('paint', 0xf2ead8, s * .82 + .11 * cos(a), FL + .55 + k * .48 + .11 * sin(a), .155, .034, .018, .004, 6, 4, a)
                u.ball('paint', 0xc8452c, s * .82, FL + .55 + k * .48, .155, .035, .035, .005, 8, 4)
        u.box('clay', 0x7f5638, 0, FL + .14, .155, 2 * W, .3, .012, 0)
    return u
def home_pucca(far, two=False):
    u = Unit('Home' + ('Two' if two else 'Pucca') + ('Far' if far else ''), 23 + two); base(u, far, 0xb2ac9f); lift = TALL + .2 - FL
    for k in range(2 if two else 1):
        with u.at(0, lift * k, 0):
            walls(u, 'limewash', 0xf2efe6, far, .16, inner=0xe6ebe4); openings(u, far)
            for x in (-W + .12, -1.2, 1.2, W - .12): u.box('limewash', 0xf2efe6, x, (FL + TALL) / 2, VER - .1, .26, TALL - FL, .26, .01); u.solid(x, (FL + TALL) / 2, VER - .1, .26, TALL - FL, .26, 'concrete')
            u.box('plaster', 0xd8d4c8, 0, TALL + .1, -DEEP / 2 + VER / 2, 2 * W + .6, .2, DEEP + VER + .5, .01); u.solid(0, TALL + .1, -DEEP / 2 + VER / 2, 2 * W + .6, .2, DEEP + VER + .5, 'concrete')
            for s in (-1, 1):
                a, b = sorted((s * (1.33 if not k else .0), s * (W - .25))); L = b - a
                if not far:
                    u.box('limewash', 0xe5e0d2, (a + b) / 2, FL + .78, VER - .1, L, .07, .14); n = round(L / .22)
                    for i in range(n): u.lathe('limewash', 0xf2efe6, [(.045, 0), (.05, .06), (.03, .14), (.055, .32), (.03, .55), (.05, .66), (.045, .75)], a + L * (i + .5) / n, FL, VER - .1, 8)
                else: u.box('limewash', 0xe5e0d2, (a + b) / 2, FL + .4, VER - .1, L, .8, .06, 0)
                u.solid((a + b) / 2, FL + .4, VER - .1, L, .82, .12, 'concrete')
            if two and k:
                u.box('limewash', 0xe5e0d2, -W - .02, FL + .4, VER / 2, .1, .8, VER - .3, 0); u.solid(-W - .02, FL + .4, VER / 2, .1, .8, VER - .3, 'concrete')
    y = TALL + .2 + (lift if two else 0)
    for x, z, w, d in ((0, VER + .2, 2 * W + .6, .12), (0, -DEEP - .2, 2 * W + .6, .12), (-W - .24, -DEEP / 2 + VER / 2, .12, DEEP + VER + .4), (W + .24, -DEEP / 2 + VER / 2, .12, DEEP + VER + .4)): u.box('limewash', 0xe9e4d6, x, y + .28, z, w, .56, d, 0); u.solid(x, y + .28, z, w, .56, d, 'concrete')
    if not far:
        yardware(u); u.cyl('paint', 0x20262a, -1.9, y + .3, -3.8, .55, .9, 20); u.cyl('paint', 0x20262a, -1.9, y + 1.2, -3.8, .5, .12, 20, .2); [u.box('brick', 0xffffff, -1.9 + .4 * s, y + .15, -3.8 + .4 * t, .25, .3, .25, 0) for s in (-1, 1) for t in (-1, 1)]
        for i in range(3):
            for x in (-W - .1, W + .1): u.tube('metal', 0x6d4a35, [(x + .04 * i, y, -DEEP + .06 * i), (x + .04 * i, y + .95 + .08 * i, -DEEP + .07 * i)], .008, 4)
    if two:
        n = 15; rise = lift / n; g = .32; z0 = .8 - g * n  # a tread he can stand on
        for i in range(n):
            h = rise * (i + 1); u.box('plaster', 0xb0aa9d, W + .75, (FL + h) / 2, z0 + g * i, 1.05, FL + h, g + .005, 0)
        # He walks on a slope through the middles of the treads.
        e = math.atan2(rise, g); top = (FL + lift, z0 + g * (n - 1) + g / 2); low = (0, top[1] - top[0] / rise * g); c = ((top[0] + low[0]) / 2 - .3 * math.cos(e), (top[1] + low[1]) / 2 + .3 * math.sin(e))
        u.solid(W + .75, c[0], c[1], 1.05, .6, math.hypot(top[0], top[1] - low[1]), 'concrete', -e)
        # Two steps from the ground up to the plinth.
        for h, z in ((.17, z0 - 2 * g), (.335, z0 - g)): u.box('plaster', 0xb0aa9d, W + .75, h / 2, z, 1.05, h, g + .005, 0)
        u.box('plaster', 0xb0aa9d, W + .62, FL + lift - .1, z0 + g * n + .37, 1.3, .2, 1.05, 0); u.solid(W + .62, FL + lift - .1, z0 + g * n + .37, 1.3, .2, 1.05, 'concrete')
        if not far:
            u.tube('metal', 0x3a4a44, [(W + 1.24, FL + rise + .85, z0), (W + 1.24, FL + lift + .85, z0 + g * n), (W + 1.24, FL + lift + .85, z0 + g * n + .85)], .022, 7)
            for i in range(0, n + 3, 3): u.tube('metal', 0x3a4a44, [(W + 1.24, FL + rise * min(n, i + 1) - .02, z0 + g * i), (W + 1.24, FL + rise * min(n, i + 1) + .87, z0 + g * i)], .012, 5)
    return u
# ---- inside ---------------------------------------------------------------
def khat(u, x, z, w=1.5, l=2.05, cover='kantha', net=True, ry=0):
    """A turned wooden bed, its head at -z, with the net tied up out of the way."""
    H = .5
    with u.at(x, FL, z, ry):
        for s in (-1, 1):
            for t in (-1, 1): u.lathe('wood', 0x935c38, [(.035, 0), (.05, .05), (.03, .12), (.05, .26), (.05, .5), (.04, .56), (.05, .62), (.03, .7), (0, .74)] if t > 0 else [(.035, 0), (.05, .05), (.03, .12), (.05, .26), (.05, .8), (.04, .9), (.055, .97), (.03, 1.08), (0, 1.12)], s * w / 2, 0, t * l / 2, 10)
            u.box('wood', 0xa5683f, s * w / 2, .36, 0, .05, .16, l - .06)
        for t, h in ((1, .56), (-1, .92)):
            u.box('wood', 0xa5683f, 0, h, t * l / 2, w - .06, .07, .045); u.box('wood', 0xa5683f, 0, .36, t * l / 2, w - .06, .16, .045)
            for i in range(9): u.box('wood', 0xb87a4b, -w / 2 + w * (i + .5) / 9, (h + .4) / 2, t * l / 2, .05, h - .42, .02)
        u.box('wood', PALE, 0, .38, 0, w - .05, .03, l - .05)
        e = lambda t, p=.3: abs(t) ** p * (1 if t > 0 else -1)
        i = CELLS.index(cover); U = lambda a, v: ((i % 8 + .03 + .94 * a) / 8, 1 - (i // 8 + .03 + .94 * v) / 8)
        top = lambda a, v: H - .02 + .035 * (min(1, 7 * a, 7 * (1 - a), 9 * v, 9 * (1 - v))) ** .5 + .006 * sin(a * 9 + v * 5) + .004 * sin(v * 17)
        u.surface('label', 0xffffff, 12, 14, lambda a, v: ((a - .5) * (w - .03), top(a, v), (.5 - v) * (l - .08)), U)
        for s in (-1, 1): u.surface('label', 0xd8d8d8, 10, 2, lambda a, v: (s * (w / 2 + .005 + .012 * sin(a * 23)), H - .02 - .16 * v, s * (.5 - a) * (l - .08)), lambda a, v: U(v * .2, a))
        u.surface('label', 0xd8d8d8, 8, 2, lambda a, v: ((a - .5) * (w - .03), H - .02 - .16 * v, l / 2 - .035 + .01 * sin(a * 19)), lambda a, v: U(a, v * .2))
        for s in ((-1, 1) if w > 1.2 else (0,)): u.surface('cloth', [0xf0ead8, 0xe8d8c0][s > 0], 12, 7, lambda a, v: (s * w * .23 + .30 * e(cos(-2 * pi * a)) * sin(pi * v) ** .4, H + .075 - .075 * cos(pi * v), -l * .36 + .19 * e(sin(-2 * pi * a)) * sin(pi * v) ** .4), lambda a, v: (a * 2, v))
        u.solid(0, .25, 0, w, .5, l); u.solid(0, .5, -l / 2, w, 1.0, .06); u.mark('bed', 0, H + .015, 0, ry); u.mark('bedside', w / 2 + .32, 0, .25, ry)
        if net:
            for s in (-1, 1): u.tube('cloth', 0xe8efe8, [(s * w / 2, 2.1, -l / 2), (s * w / 2 + s * .02, 1.5, -l / 2 + .02), (s * w / 2 + s * .04, 1.05, -l / 2 + .03)], .05, 8, .09); u.pole((s * w / 2, 1.0, -l / 2), (s * w / 2, 2.15, -l / 2), .012, 0xb58c58); u.pole((s * w / 2, .6, l / 2), (s * w / 2, 2.15, l / 2), .012, 0xb58c58)
            u.surface('net', 0xf2f7f0, 6, 6, lambda a, v: ((a - .5) * w, 2.13 - .09 * sin(pi * a) * sin(pi * v), (v - .5) * l), lambda a, v: (a * 60, v * 80))
            for s in (-1, 1): u.surface('net', 0xf2f7f0, 8, 3, lambda a, v: (s * (w / 2 + .02 * sin(a * 30)), 2.13 - (.16 + .1 * abs(sin(a * 9))) * v, (a - .5) * l), lambda a, v: (a * 80, v * 12))
def almirah(u, x, z, ry=0, color=0x5f7f6a, mirror=True):
    with u.at(x, FL, z, ry):
        u.box('paint', color, 0, .95, 0, .95, 1.8, .46, .008)
        for s in (-1, 1): u.box('paint', color, s * .235, .97, .235, .455, 1.68, .02, .006); u.cyl('metal', 0xc9ccc8, s * .05, 1.0, .25, .012, .07, 8)
        if mirror: u.box('mirror', 0xb9c8cc, .235, 1.15, .247, .32, .95, .004, 0)
        for s in (-1, 1):
            for t in (-1, 1): u.box('paint', 0x222222, s * .42, .025, t * .18, .06, .05, .06)
        u.solid(0, .92, 0, .95, 1.85, .48)
        fullsack(u, -.12, 1.85, 0, .5, .2, .36, None, 0, 0x7d3a34); u.box('paint', 0x8a5a3a, .28, 1.95, 0, .3, .2, .3, .01)
def showcase(u, x, z, ry=0):
    r = u.r
    with u.at(x, FL, z, ry):
        w = 1.25
        u.box('wood', 0xa5683f, 0, .28, 0, w, .5, .4, .008)
        for s in (-1, 1): u.box('wood', 0xbd7f4e, s * w / 4, .28, .205, w / 2 - .03, .44, .018); u.box('wood', 0xa5683f, s * (w / 2 - .02), 1.05, 0, .04, 1.06, .4)
        u.box('wood', 0xa5683f, 0, 1.05, -.19, w, 1.06, .02); u.box('wood', 0xbd7f4e, 0, 1.6, 0, w + .08, .05, .46)
        for y in (.86, 1.2): u.box('wood', 0xa5683f, 0, y, 0, w - .06, .02, .34)
        u.box('glass', 0xcfe2e2, 0, 1.05, .19, w - .06, 1.02, .004, 0)
        for j in range(6): u.lathe('paint', 0xf4f2ea, [(0, .004), (.06, .004), (.09, .02), (.092, .02), (.06, 0), (0, 0)], -.5 + j * .035, .65, -.05, 14) if 0 else None
        for j in range(4):
            with u.at(-.46 + j * .3, .65, -.08, 0, -1.25): u.lathe('paint', [0xf6f3ea, 0xe8eef2][j % 2], [(0, 0), (.07, 0), (.105, .02), (.11, .022), (.07, .006), (0, .006)], 0, 0, .1, 16); u.lathe('paint', 0x2f6a9a, [(.098, .021), (.09, .017)], 0, 0, .1, 16)
        for j in range(6): cutglass(u, -.5 + j * .2, .872, 0, True, 1.1)
        for j in range(5): u.lathe('paint', [0xf4f0e4, 0xd8e4ea][j % 2], [(0, 0), (.022, 0), (.04, .05), (.038, .05), (.02, .006), (0, .006)], -.45 + j * .22, 1.212, 0, 12)
        u.lathe('paint', 0x2f6a9a, [(0, 0), (.05, 0), (.07, .1), (.03, .2), (.04, .26), (0, .26)], -.35, 1.625, 0, 12); [u.ball('paint', [0xd8302a, 0xf0b42a, 0xe26a9a][k % 3], -.35 + .07 * cos(k * 2.1), 1.93 + .03 * (k % 2), .07 * sin(k * 2.1), .035, n=6, m=4) for k in range(6)]
        u.label('news', .2, 1.72, 0, .22, .17, 0, -.1); u.box('wood', 0x4a2c18, .2, 1.72, -.012, .27, .22, .015, 0, -.1)
        u.solid(0, .82, 0, w, 1.62, .42)
def alna(u, x, z, ry=0):
    """The clothes rack every house has."""
    with u.at(x, FL, z, ry):
        for s in (-1, 1):
            u.box('wood', 0x935c38, s * .5, .7, 0, .045, 1.4, .045); u.box('wood', 0x935c38, s * .5, .04, 0, .06, .06, .42)
        for y, zz in ((1.36, 0), (1.05, .08), (.72, .1), (.3, .12), (.3, -.1)): u.box('wood', 0xa5683f, 0, y, zz, 1.0, .03, .03)
        for y, zz, c, cx, w, h in ((1.38, 0, 'saree', -.24, .42, .62), (1.38, .0, 'lungi1', .23, .4, .5), (1.07, .08, 'gamcha', -.3, .3, .4), (1.07, .08, 'print2', .1, .4, .46), (.74, .1, 'shirt', -.05, .5, .34)):
            X, Y = FABCELL(c)
            for s in (-1, 1): u.surface('label', 0xffffff if s > 0 else 0xd0d0d0, 8, 4, lambda a, v: (cx + s * (a - .5) * w, y + .005 - h * v * (1 if s > 0 else .8), zz + s * (.02 + .02 * v + .012 * sin(a * 15) * v)), lambda a, v: ((X + .04 + .92 * a) / 8, 1 - (Y + .04 + .92 * v) / 8))
        for s in (-1, 1): u.box('paint', 0x6a3a1a, s * .2, .35, .1, .09, .06, .24, .02)
        u.solid(0, .7, 0, 1.05, 1.4, .2)
def chair(u, x, z, ry=0):
    with u.at(x, FL, z, ry):
        u.box('wood', 0xb87a4b, 0, .44, 0, .42, .03, .42, .008)
        for s in (-1, 1):
            u.box('wood', 0xa5683f, s * .185, .21, .185, .04, .42, .04); u.box('wood', 0xa5683f, s * .185, .47, -.19, .04, .94, .04, rx=-.06)
            u.box('wood', 0xa5683f, s * .185, .2, 0, .025, .03, .36)
        for y in (.62, .75, .88): u.box('wood', 0xb87a4b, 0, y, -.2 - (y - .47) * .06, .36, .065, .018)
        u.solid(0, .23, 0, .42, .46, .42); u.mark('chair', 0, .455, 0, ry)
def fan(u, x, z, y):
    u.cyl('metal', 0x8f9a96, x, y - .26, z, .012, .26, 7); u.cyl('metal', 0x7a5a3c, x, y - .36, z, .1, .1, 16); u.cyl('metal', 0x7a5a3c, x, y - .06, z, .05, .06, 12)
    for i in range(3):
        with u.at(x, y - .33, z, i * 2 * pi / 3): u.box('metal', 0xb09a74, .42, 0, 0, .62, .008, .125, .003, rx=.12)
def fittings(u, y=TALL - .05):
    """Bulb on its flex, fan, and the switchboard by the door."""
    u.tube('paint', 0x1c1c1c, [(-.55, y, -2.4), (-.55, y - .32, -2.4)], .004, 4); u.cyl('paint', 0x2a2420, -.55, y - .37, -2.4, .018, .05, 8); u.mark('bulb', -.55, y - .42, -2.4)
    fan(u, 1.6, -2.7, y); u.box('wood', 0x5a4330, .78, FL + 1.32, -.115, .2, .15, .03); [u.box('paint', 0xf4f2ea, .73 + .05 * i, FL + 1.32, -.133, .035, .05, .012, .003) for i in range(3)]; u.tube('paint', 0x2a2a2a, [(.78, FL + 1.4, -.11), (.78, y, -.11), (-.55, y, -.11), (-.55, y, -2.4)], .005, 4); u.mark('switch', .78, FL + 1.32, -.13)
def curtain(u, x, z, w, y0, y1, cell, ry=0):
    with u.at(x, 0, z, ry):
        X, Y = FABCELL(cell); u.tube('metal', 0x8a8a84, [(-w / 2 - .08, y1 + .03, 0), (w / 2 + .08, y1 + .03, 0)], .009, 6)
        for s in (-1, 1):
            f = lambda a, v: (s * (w / 2 - (.04 + .22 * w * a * (1 - .25 * sin(pi * v * .9)))), y1 + .03 - (y1 - y0 + .1) * v, .02 * sin(a * 20) + .01)
            for k in (0, 1): u.surface('label', 0xffffff, 10, 5, f, lambda a, v: ((X + .04 + .92 * a) / 8, 1 - (Y + .04 + .92 * v) / 8), flip=bool(k) ^ (s > 0))
def common(u, r):
    fittings(u)
    for a, b, lo, hi in FRONT[1:]: curtain(u, (a + b) / 2 - W, -.17, b - a, lo, hi, 'print2')
    for a, b, lo, hi in BACK: curtain(u, W - (a + b) / 2, -DEEP + .17, b - a, lo, hi, 'print2')
def room_a():
    u = Unit('RoomA', 31); r = u.r; common(u, r)
    khat(u, -2.5, -4.1)
    # A woven screen makes the sleeping corner, with a curtain at its end.
    u.box('bera', 0xc9a878, -1.12, FL + 1.05, -4.25, .035, 2.1, 2.0, 0); [u.box('wood', OLD, -1.12, FL + 1.07, z, .06, 2.14, .06) for z in (-5.2, -3.25)]; u.box('wood', OLD, -1.12, FL + 2.13, -4.22, .05, .05, 2.0); u.solid(-1.12, FL + 1.05, -4.25, .07, 2.1, 2.0)
    almirah(u, -.35, -5.05); showcase(u, .95, -5.1); alna(u, 3.2, -3.0, -pi / 2)
    table(u, 2.35, -.95, 1.15, .65, .74, FL, 0xb87a4b, 0x9cc0b4); chair(u, 2.3, -1.62, -pi / 2); chair(u, 1.42, -.98, pi)
    y = FL + .75; u.lathe('glass', 0xb8d8e0, [(0, 0), (.06, 0), (.085, .08), (.06, .2), (.07, .24), (.065, .24), (.055, .2), (.078, .08), (0, .01)], 2.6, y, -.9, 14); [cutglass(u, 2.35 + .1 * k, y, -.75, True, 1.15) for k in range(2)]; u.lathe('paint', 0xf4f2ea, [(0, .004), (.07, .004), (.1, .02), (.07, 0), (0, 0)], 2.1, y, -.95, 16); heap(u, fruit(u, 0xe5bd2a, .022), 2.1, y + .012, -.95, .06, 2, .046); [u.pack(c, 2.75, y + .025 * k, -1.1, .19, .024, .26, .1 * k, 0xf0ead8) for k, c in enumerate(('book1', 'book3', 'book2'))]
    # Trunk with quilts on it, clay pots, rice drum and the prayer mat on its nail.
    with u.at(-2.6, FL, -.75): u.box('paint', 0x2c5a7a, 0, .2, 0, .9, .38, .5, .01); u.box('metal', 0xb0b3ae, 0, .3, .255, .08, .1, .012); [u.box('metal', 0xb0b3ae, s * .3, .2, .252, .03, .38, .008, 0) for s in (-1, 1)]; u.solid(0, .2, 0, .9, .4, .5)
    for k, c in enumerate(('kantha', 'print1', 'print3', 'lungi2')): cloth_fold(u, c, -2.6 + .02 * (k % 2), FL + .4 + .09 * k, -.75, .72, .085, .42)
    u.lathe('clay', 0xa9714a, [(0, 0), (.13, 0), (.24, .16), (.26, .34), (.2, .5), (.14, .55), (.17, .6), (.13, .6), (.1, .54), (0, .53)], -3.12, FL, -2.55, 18); u.solid(-3.12, FL + .3, -2.55, .48, .6, .48)
    X, Y = FABCELL('pati'); u.surface('label', 0xffffff, 6, 8, lambda a, v: (.3 + 1.35 * a, FL + .008 + .003 * sin(a * 9), -2.1 - 1.9 * v), lambda a, v: ((X + .04 + .92 * a) / 8, 1 - (Y + .04 + .92 * v) / 8))
    u.label('calendar', 0, FL + 1.75, -DEEP + .1, .32, .42) if 0 else u.label('calendar', -3.39, FL + 1.55, -2.75, .32, .42, pi / 2)
    u.box('wood', 0x6a4a30, 1.3, FL + 1.55, -.115, .3, .42, .03); u.box('mirror', 0xb9c8cc, 1.3, FL + 1.55, -.134, .24, .36, .006, 0) if 0 else None
    with u.at(3.39, FL + 1.75, -2.78, -pi / 2): u.cyl('paint', 0x1f1f22, 0, 0, 0, 0, 0, 3) if 0 else None; u.box('wood', 0x5a3a20, 0, 0, 0, .34, .26, .02); u.label('news', 0, 0, .012, .3, .22)
    u.lathe('metal', 0xb9bcba, [(0, 0), (.13, 0), (.17, .22), (.18, .22), (.165, .21), (0, .2)], .2, FL, -4.75 + 1.2, 16) if 0 else None
    fullsack(u, 3.05, FL, -4.95, .55, .3, .42, 'sack1', .1); fullsack(u, 3.05, FL + .28, -4.95, .55, .28, .42, 'sack2', -.05); u.solid(3.05, FL + .28, -4.95, .55, .56, .42)
    return u
def room_b():
    u = Unit('RoomB', 37); r = u.r; common(u, r)
    khat(u, -2.55, -4.15, 1.4, 2.0, 'print3', False); khat(u, 2.75, -4.2, 1.05, 1.95, 'kantha', False)
    almirah(u, -.95, -5.05, 0, 0x7a6a5c, False); alna(u, -3.25, -2.3, pi / 2)
    with u.at(.62, FL, -4.95): u.box('paint', 0x8a2f2a, 0, .2, 0, .85, .38, .5, .01); u.box('metal', 0xb0b3ae, 0, .3, .255, .08, .1, .012); u.solid(0, .2, 0, .85, .4, .5)
    for k, c in enumerate(('print2', 'kantha', 'saree')): cloth_fold(u, c, .62, FL + .4 + .09 * k, -4.95, .66, .085, .42)
    shelf(u, 1.0, 2.4, [], -.35, .3) if 0 else None
    with u.at(-2.5, 0, -.3):
        for y in (FL + .45, FL + .95): u.box('wood', OLD, 0, y, 0, 1.3, .028, .3)
        for s in (-1, 1):
            for t in (-1, 1): u.box('wood', OLD, s * .63, FL + .55, t * .13, .045, 1.1, .04)
        for j in range(4): pots(u, -.47 + j * .31, FL + .465, 0, .62, [0xf4efe2, 0xd6962a, 0xb9bbb8, 0x9c5a24][j])
        for j in range(5): tins(u, -.5 + j * .25, FL + .965, 0, [0xb9b7ae, 0xc0452a, 0x2a6a9a][j % 3], ['spice1', 'spice2', 'salt', 'tea1', 'milk'][j], 1.15)
        u.solid(0, FL + .55, 0, 1.3, 1.1, .32)
    table(u, 2.7, -1.0, .95, .55, .72, FL, 0x8a6a48); stool(u, 2.0, -1.05)
    y = FL + .73; kettle(u, 2.9, y, -1.05, .9, ry=2.4); [cutglass(u, 2.5 + .09 * k, y, -.9, True) for k in range(3)]; bottle(u, 2.42, y, -1.15, 0xc9d8d2)
    X, Y = FABCELL('pati'); u.surface('label', 0xffffff, 6, 8, lambda a, v: (-.95 + 1.9 * a, FL + .008 + .003 * sin(a * 9), -1.7 - 1.6 * v), lambda a, v: ((X + .04 + .92 * a) / 8, 1 - (Y + .04 + .92 * v) / 8))
    for k in range(2): u.lathe('metal', 0xc3c7c6, [(0, .004), (.1, .004), (.13, .02), (.133, .02), (.1, 0), (0, 0)], -.4 + .7 * k, FL + .012, -2.4, 16)
    u.lathe('clay', 0xa9714a, [(0, 0), (.13, 0), (.24, .16), (.26, .34), (.2, .5), (.14, .55), (.17, .6), (.13, .6), (.1, .54), (0, .53)], 3.12, FL, -2.55, 18); u.solid(3.12, FL + .3, -2.55, .48, .6, .48)
    u.label('calendar', 3.39, FL + 1.6, -2.75, .32, .42, -pi / 2); basket(u, 1.5, FL, -.5, .2, .24); heap(u, fruit(u, 0xa8824a, .03, .026), 1.5, FL + .16, -.5, .15, 2, .065)
    return u
def leaf(n, s):
    """One of the two halves of the front door, hinged at x=0."""
    u = Unit(n, 41); w, h = .495, 2.04
    for i in range(3): u.box('joinery', 0xffffff, s * w * (i + .5) / 3, h / 2 + .02, 0, w / 3 - .004, h, .032)
    for y in (.25, 1.05, 1.85): u.box('joinery', 0xe8e8e8, s * w / 2, y, -.026, w - .02, .1, .02)
    u.box('joinery', 0xe8e8e8, s * w / 2, 1.45, .02, w - .16, .62, .014); u.box('joinery', 0xe8e8e8, s * w / 2, .62, .02, w - .16, .62, .014)
    for t in (-1, 1): u.tube('metal', 0xb09869, [(s * (w - .06) + .045 * cos(a * pi / 5), 1.0 + .045 * sin(a * pi / 5), t * .036) for a in range(11)], .007, 5)
    if s > 0: u.box('metal', 0x4a4a46, s * (w - .13), 1.2, .036, .22, .025, .02)
    return u
def kitchen():
    """Open kitchen in the yard: clay stoves, firewood and pots."""
    u = Unit('Kitchen', 43); r = u.r
    u.box('clay', 0xa67c58, 0, .06, 0, 2.3, .16, 2.3, .03); u.solid(0, .06, 0, 2.3, .16, 2.3, 'soil')
    for s in (-1, 1):
        for t in (-1, 1): u.pole((s * 1.02, 0, t * 1.02), (s * 1.02, 2.05 + (.3 if t > 0 else 0), t * 1.02), .045, knots=7); u.solid(s * 1.02, 1, t * 1.02, .1, 2, .1)
    u.ribbed('tin', 0x9a8f86, (-1.35, 2.42, 1.4), (0, 0, 0) if 0 else (2.7, 0, 0), (0, -.36, -2.8), n=1); u.pole((-1.2, 2.3, 1.02), (1.2, 2.3, 1.02), .035); u.pole((-1.2, 2.0, -1.02), (1.2, 2.0, -1.02), .035)
    u.surface('bera', 0xd0b07c, 5, 4, lambda a, v: (1.05 - 2.1 * a, .1 + 1.5 * v, -1.05), lambda a, v: (a * 1.6, v * 1.1)); u.surface('bera', 0xd0b07c, 5, 4, lambda a, v: (-1.05 + 2.1 * a, .1 + 1.5 * v, -1.05), lambda a, v: (a * 1.6, v * 1.1)); u.solid(0, .85, -1.05, 2.1, 1.5, .06)
    for k, x in enumerate((-.45, .3)):
        with u.at(x, .13, -.5):
            u.lathe('clay', 0x8a5d3e, [(.3, 0), (.29, .1), (.23, .22), (.19, .23), (.16, .17), (.15, .02), (0, .02)], n=18); u.box('paint', 0x120a07, 0, .09, .27, .2, .13, .06, .02)
            for a in range(3): u.ball('clay', 0x7d5236, .19 * cos(a * 2.1 + .5), .24, .19 * sin(a * 2.1 + .5), .04, n=7, m=5)
            u.tube('wood', 0x6a4a30, [(.03, .06, .2), (.1, .05, .75)], .022, 6); u.tube('wood', 0x7a5a3c, [(-.04, .06, .2), (-.08, .05, .7)], .018, 6)
            pots(u, 0, .27, 0, .85, 0x3a2f28) if k else u.lathe('metal', 0x35302c, [(0, 0), (.12, 0), (.21, .1), (.2, .22), (.13, .28), (.16, .32), (.11, .28), (0, .28)], 0, .27, 0, 16)
    u.solid(-.07, .25, -.5, 1.3, .3, .55)
    for j in range(16): u.pole((.72 + .07 * (j % 4), .18 + .07 * (j // 4), -.9), (.74 + .07 * (j % 4), .18 + .07 * (j // 4), -.05), .03, [0x7a5a3c, 0x8a6a4a, 0x6a4a30][j % 3])
    u.box('wood', PALE, -.6, .2, .45, .3, .05, .2); u.lathe('metal', 0xb9bcba, [(0, 0), (.13, 0), (.17, .22), (.18, .22), (.165, .21), (0, .2)], -.95 + .2, .14, .85, 16) if 0 else None
    with u.at(.45, .13, .55): u.box('plaster', 0x6d6a64, 0, .03, 0, .24, .06, .42, .02); u.cyl('plaster', 0x7d7a74, -.1, .085, 0, .03, .0, 8) if 0 else None; u.tube('plaster', 0x7a776f, [(-.14, .09, .02), (.14, .09, .02)], .032, 9, None, True)
    return u
def glow():
    u = Unit('Glow', 47)
    for a, b, lo, hi in FRONT[1:]: u.surface('glow', 0xffffff, 1, 1, lambda p, v: (a - W + (b - a) * p, lo + (hi - lo) * v, .03))
    for a, b, lo, hi in SIDE:
        for s in (-1, 1): u.surface('glow', 0xffffff, 1, 1, lambda p, v: (s * (W + .03), lo + (hi - lo) * v, -(a + (b - a) * (p if s > 0 else 1 - p))))
    return u
def homes(): return [f(far) for f in (home_tin, home_bera, home_semi, home_mud, home_pucca, lambda far: home_pucca(far, True)) for far in (False, True)] + [room_a(), room_b(), leaf('LeafL', 1), leaf('LeafR', -1), kitchen(), glow()]
