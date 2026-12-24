# The police pickup, a crew cab with an open bed. python pickup.py [folder for pictures]
# The driver's place, the front doors, the step and the wheel stay where cabin.js
# and precinct.js have them: he gets in and out by those measures.
from kit import *
blue = mat('Paint', '10275c', .3, .24, coat=1); white = mat('White', 'e9ebea', .05, .28, coat=1)
black = mat('Black', '121416', .1, .45); plastic = mat('Plastic', '1a1c1e', 0, .68); inner = mat('Inner', '34373a', 0, .8)
seat_m = mat('Vinyl', '23262b', 0, .7); tyre_m = mat('Tyre', '19191a', 0, .9); rubber = mat('Rubber', '161718', 0, .82)
steel = mat('Steel', '9aa0a4', .85, .34); chrome = mat('Chrome', 'd9dde0', 1, .10); alloy = mat('Alloy', 'a9aeb2', .85, .28)
glass = mat('Glass', '26343a', .2, .05, alpha=.52, two=True); lens = mat('Lens', 'eef4f5', .1, .04, alpha=.25, two=True)
head = mat('LampHead', 'e2e8ea', .5, .15, glow='fff3dc'); brake = mat('LampBrake', '9c0f10', 0, .18, glow='ff2214', coat=1)
bl = mat('LampBlinkL', 'd9780e', 0, .2, glow='ff8a00', coat=1); br = mat('LampBlinkR', 'd9780e', 0, .2, glow='ff8a00', coat=1)
red = mat('LampBarL', 'b3101c', 0, .15, glow='ff1426', coat=1); blu = mat('LampBarR', '1038c0', 0, .15, glow='1450ff', coat=1)
signs = mat('Signs', 'ffffff', 0, .45, image='police.png', two=True); mirror = mat('Mirror', 'e8eef0', 1, .03); wood = mat('Bench', '6d5136', 0, .7)
R, RW, TX, FZ, RZ = .385, .255, .79, 1.34, -1.75
DH = .87   # the front door's hinge
ROOT = Node('Body')
DOORS = {1: Node('DoorL', ROOT, (.913, 0, DH)), -1: Node('DoorR', ROOT, (-.913, 0, DH))}

# ---- the side of the body: how far out it is at each height and length ------------------------------
def half(z): # plan
    return .905 - .10 * step(1.55, 2.34, z) ** 1.6 - .012 * step(-2.2, -2.95, z)
def belt(z): # top of the painted side
    return lerp(1.185, 1.215, step(1.2, -.9, z)) - .035 * step(1.0, 2.25, z)
def out(y, z):
    """The section: tucked under at the sill, full at the shoulder, turned in at the belt."""
    t = (y - .50) / .72; w = half(z) - .055 * max(0, 1 - t * 3.2) ** 2 - .040 * max(0, t - .80) ** 1.4 * 3.2 + .010 * sin(pi * min(1, max(0, t)))
    w -= .010 * exp(-((y - .985) / .018) ** 2) * step(2.0, 1.7, z)                       # the pressed line
    for c in (FZ, RZ):                                                               # swollen over the wheels
        d = hypot(z - c, (y - .40) * 1.05); w += .040 * exp(-((d - .47) / .10) ** 2) * step(.42, .52, y + .15 * abs(z - c))
    return w
def low(z):
    y = .455
    for c in (FZ, RZ):
        d = .465 ** 2 - (z - c) ** 2
        if d > 0: y = max(y, .385 + sqrt(d) * .97)
    return y
def pane(s, a, b, nu, nv, y0=None, y1=None, m=blue, off=0, node=ROOT):
    """A piece of the side between a (rear) and b (front)."""
    def f(u, v):
        z = lerp(a, b, u) if s < 0 else lerp(b, a, u); p = y0(z) if y0 else low(z); q = y1(z) if y1 else belt(z); y = lerp(p, q, v); return Vector((s * (out(y, z) + off), y, z)) - Vector(node.at)
    with into(node): grid(m, nu, nv, f, thick=.012, angle=45)
GAP = .005
FD, RD = (-.495, .866), (-1.305, -.505)   # front and rear doors
for s in (-1, 1):
    pane(s, .876, 1.93, 40, 16)                             # wing
    pane(s, *FD, 20, 16, node=DOORS[s]); pane(s, *RD, 26, 16)
    pane(s, -1.40, -1.315, 4, 16); pane(s, -2.96, -1.44, 50, 16)
    # sill
    with into(ROOT):
        grid(blue, 20, 4, lambda u, v: Vector((s * (.872 - .07 * v), .46 - .10 * v, lerp(-1.24, .84, u))), thick=.02, angle=60)
        A = [(s * (out(.385 + .465 * sin(a), FZ + .465 * cos(a)) + .004), .385 + .455 * sin(a), FZ + .465 * cos(a)) for a in np.linspace(.16, pi - .16, 30)]; B = [(s * (out(.385 + .465 * sin(a), RZ + .465 * cos(a)) + .004), .385 + .455 * sin(a), RZ + .465 * cos(a)) for a in np.linspace(.16, pi - .16, 30)]
        for q in (A, B): tube(plastic, q, .026, 8, flat=1.25)
        for c in (FZ, RZ):
            grid(plastic, 26, 4, lambda u, v: Vector((s * lerp(.50, .885, v), .385 + .46 * sin(lerp(-.1, pi + .1, u)), c + .46 * cos(lerp(-.1, pi + .1, u)))), thick=-.006); box(rubber, s * .80, .30, c - .475, .25, .26, .012, .004)
            box(plastic, s * .50, .55, c, .01, .55, .90)
        # running board
        box(plastic, s * .955, .425, -.21, .165, .045, 1.95, .018); 
        for i in range(24): box(steel, s * .965, .449, -1.10 + i * .078, .105, .006, .022, .002, 1)
        for z in (-1.0, -.2, .6): box(black, s * .84, .40, z, .20, .035, .05, .01)

# ---- roof, posts, glass ------------------------------------------------------------------------------------
ZW0, ZW1, YR = 1.02, .45, 1.835  # foot and head of the windscreen, roof
def upper(z, y): # half width of the cabin above the belt
    return lerp(.848, .700, (y - 1.20) / (YR - 1.20))
def ws(u, v): # windscreen, u right to left
    x = 2 * u - 1; w = lerp(.800, .665, v); return Vector((x * w, lerp(1.215, 1.800, v), lerp(ZW0, ZW1, v) + .075 * (1 - x * x) - .02 * sin(pi * v)))
def roof(u, v, d=0):
    x = 2 * u - 1; z = lerp(ZW1 + .02, -1.42, v); w = .725 + .012 * sin(pi * v); y = YR + .055 * (1 - abs(x) ** 2.6) - .055 * step(.86, 1, abs(x)) - .012 * step(.85, 1, v) - .02 * step(.12, 0, v)
    ribs = .006 * sum(exp(-((abs(x) - q) / .035) ** 2) for q in (.22, .56)) * step(.05, .15, v) * step(.97, .87, v)
    return Vector((-x * w, y + ribs + d, z + .07 * (1 - x * x) * (1 - v)))
with into(ROOT):
    grid(white, 44, 24, roof, thick=.03, angle=60)
    grid(inner, 12, 8, lambda u, v: roof(1 - u, v) * 1 + Vector((0, -.045, 0)), thick=0)
    grid(glass, 26, 8, lambda u, v: ws(u, lerp(.02, .985, v)), angle=80)
    tube(rubber, [ws(i / 26, .0) for i in range(27)] + [ws(1, i / 8) for i in range(1, 8)] + [ws(1 - i / 26, 1) for i in range(27)] + [ws(0, 1 - i / 8) for i in range(1, 8)], .014, 6, closed=True)
    grid(black, 26, 2, lambda u, v: ws(u, lerp(.93, 1, v)) + Vector((0, .002, .004)), angle=80)
    for s in (-1, 1):
        # front post, middle post, rear post, gutter
        tube(blue, [Vector((s * lerp(.842, .705, t), lerp(1.19, YR - .005, t), lerp(ZW0 + .015, ZW1 - .01, t))) for t in np.linspace(0, 1, 9)], .036, 10, flat=.8)
        tube(blue, [Vector((s * lerp(.706, .722, t), YR + .002 - .012 * step(.8, 1, t), lerp(ZW1 - .01, -1.38, t))) for t in np.linspace(0, 1, 14)], .026, 8)
        grid(black, 3, 6, lambda u, v: Vector((s * (upper(0, lerp(1.20, YR, v)) + .002), lerp(1.20, YR - .01, v), lerp(-.575, -.50, u if s < 0 else 1 - u))), thick=.03)
        grid(blue, 8, 8, lambda u, v: Vector((s * (upper(0, lerp(1.205, YR, v)) + .004), lerp(1.205, YR - .005, v), lerp(lerp(-1.42, -1.40, v), lerp(-1.23, -1.30, v), u if s < 0 else 1 - u))), thick=.03)
        # rear side glass
        q = lambda u, v: Vector((s * (upper(0, lerp(1.225, YR - .03, v)) - .008), lerp(1.225, YR - .035, v), lerp(lerp(-1.22, -1.28, v), -.585, u if s < 0 else 1 - u))); grid(glass, 8, 6, q, angle=80)
        tube(rubber, [q(i / 8, 0) for i in range(9)] + [q(1, i / 6) for i in range(1, 7)] + [q(1 - i / 8, 1) for i in range(1, 9)] + [q(0, 1 - i / 6) for i in range(1, 6)], .009, 6, closed=True)
        tube(chrome, [(s * (out(belt(z) - .002, z) + .002), belt(z) + .004, z) for z in np.linspace(-1.36, -.51, 12)], .009, 6)
    # back wall of the cabin with its window
    grid(blue, 16, 6, lambda u, v: Vector((lerp(.83, -.83, u) * (1 if v < .5 else 1), lerp(.62, 1.25, v), -1.42 - .01 * sin(pi * u))), thick=.03)
    for s in (-1, 1): box(blue, s * .69, 1.52, -1.418, .10, .60, .035, .01)
    box(blue, 0, 1.79, -1.418, 1.40, .10, .035, .01); grid(glass, 8, 4, lambda u, v: Vector((lerp(.655, -.655, u), lerp(1.24, 1.75, v), -1.428)), angle=80); rod(rubber, (0, 1.24, -1.432), (0, 1.75, -1.432), .008)

    # ---- bonnet and front ------------------------------------------------------------------------------------------------
    EX, EZ = (0, .30, .49, .62, .735, .80, .845, .90), (2.352, 2.338, 2.305, 2.255, 2.145, 2.05, 1.945, 1.90)
    def hood(u, v):
        x = 2 * u - 1; a = abs(x); ze = float(np.interp(a * .853, EX, EZ)); z = lerp(1.05 + .075 * (1 - x * x), ze, v); zs = lerp(1.05, 1.94, v)
        w = lerp(out(belt(zs), zs) - .007, .853, v)
        y = belt(zs) + .003 + .082 * (1 - a ** 3) * (1 - .30 * v) + .018 * exp(-((a - lerp(.66, .58, v)) / .07) ** 2) * step(0, .12, v) * step(1, .85, v)
        return Vector((x * w, lerp(y, lerp(1.128, belt(1.94), a ** 3), v ** 7), z))
    grid(blue, 48, 26, lambda u, v: hood(1 - u, v), thick=.02, angle=55)
    grid(plastic, 30, 5, lambda u, v: Vector((lerp(-.80, .80, u), 1.205 + .022 * v, lerp(1.13, .99, v) + .075 * (1 - (2 * u - 1) ** 2))), thick=.01)
    for x in (.12, -.52): tube(black, [(x, 1.243, 1.10), (x - .04, 1.262, 1.085)], .010, 8); tube(rubber, [ws((x - .05 + i * .068) / 1.6 + .5, .045 + .012 * i) + Vector((0, .004, .010)) for i in range(9)], .0065, 5)
    # wings turn into the front
    def nosep(u, y, o=0): # plan of the front, u -1..1
        a = abs(u); z = 2.335 - .20 * max(0, (a - .52) / .48) ** 2.4 * 1.0; x = lerp(0, .80, a); return Vector((math.copysign(x, u), y, z + .055 * (1 - (a / 1) ** 2) + o))
    gy0, gy1 = .735, 1.060
    # grille
    grid(black, 20, 6, lambda u, v: nosep(lerp(-.60, .60, u), lerp(gy0, gy1, v), -.045), thick=.01)
    for i in range(4): tube(chrome if i in (0, 3) else plastic, [nosep(q, gy0 + .03 + i * .085, -.002) for q in np.linspace(-.585, .585, 22)], .017 if i in (0, 3) else .014, 8, flat=1.2)
    tube(chrome, [nosep(q, gy1 + .005, .004) for q in np.linspace(-.61, .61, 22)] + [nosep(.625, (gy0 + gy1) / 2, .0)] + [nosep(q, gy0 + .0, .004) for q in np.linspace(.57, -.57, 22)] + [nosep(-.625, (gy0 + gy1) / 2, .0)], .016, 8, closed=True)
    for i in range(23): rod(black, nosep(-.55 + i * .05, gy0 + .02, -.02), nosep(-.55 + i * .05, gy1 - .02, -.02), .004, 4)
    lathe(chrome, [(.056, -.02), (.056, .004), (.048, .010), (.044, .004), (0, .004)], nosep(0, .90, .02), 'z', 28); tube(chrome, [nosep(0, .90, .026) + Vector((.022 * cos(a), .034 * sin(a), 0)) for a in np.linspace(0, 2 * pi, 20)][:-1], .005, 6, closed=True)
    # headlamps wrapping round the corner
    for s, m in ((1, bl), (-1, br)):
        lamp = net([[(s * x, y, z) for x, y, z in q] for q in ([(.500, 1.075, 2.325), (.64, 1.085, 2.270), (.765, 1.098, 2.130), (out(1.108, 1.93), 1.108, 1.930)], [(.500, .985, 2.362), (.655, .985, 2.305), (.795, .995, 2.150), (out(1.04, 1.93), 1.040, 1.930)], [(.505, .885, 2.360), (.660, .875, 2.305), (.800, .885, 2.155), (out(.985, 1.93), .985, 1.930)])])
        G = (lambda u, v: lamp(u, 1 - v)) if s < 0 else (lambda u, v: lamp(1 - u, 1 - v)); sg = lambda d: d
        G = (lambda u, v: lamp(1 - u, 1 - v)) if s < 0 else (lambda u, v: lamp(u, 1 - v))
        inn = lambda d: (lambda u, v: G(u, v) + Vector((-s * d * .3, 0, -d)))
        grid(chrome, 20, 8, lambda u, v: G(u, v) + Vector((-s * .35, 0, -1)) * (.05 * (sin(pi * u) * sin(pi * v)) ** .5), angle=70)
        for t, r in ((.20, .060), (.50, .055)):
            c = lamp(t, .48); n = Vector((s * (.25 + t * .8), 0, 1)).normalized(); yaw = atan2(n.x, n.z); c = c - n * .034
            lathe(black, [(r + .006, -.02), (r + .008, .010), (r, .014)], c, 'z', 28, rot=(0, yaw, 0)); lathe(chrome, [(r, .012), (r * .7, -.008), (.02, -.02)], c, 'z', 28, rot=(0, yaw, 0)); lathe(head, [(r * .72, -.008), (r * .6, .010), (r * .3, .020), (0, .022)][::-1][::-1], c, 'z', 24, rot=(0, yaw, 0))
        grid(m, 8, 5, lambda u, v: (lamp(lerp(.76, .97, u if s > 0 else 1 - u), 1 - lerp(.12, .88, v)) + Vector((-s * .006, 0, -.004))), angle=70)
        tube(head, [lamp(i / 14 * .74 + .02, .93) + Vector((0, 0, .002)) for i in range(15)], .007, 6)
        grid(lens, 20, 6, lifted(G, .004), angle=80); tube(black, [lamp(i / 20, 0) for i in range(21)] + [lamp(1, i / 6) for i in range(1, 6)] + [lamp(1 - i / 20, 1) for i in range(21)] + [lamp(0, 1 - i / 6) for i in range(1, 6)], .006, 6, closed=True)
        # wing corner under and over the lamp
        w1 = net([[(s * x, y, z) for x, y, z in q] for q in ([(.505, .882, 2.350), (.660, .872, 2.298), (.800, .882, 2.150), (out(.98, 1.93), .980, 1.93)], [(.51, .80, 2.360), (.67, .80, 2.312), (.815, .80, 2.170), (out(.84, 1.93), .84, 1.93)], [(.51, .70, 2.355), (.67, .70, 2.305), (.815, .70, 2.165), (out(.68, 1.93), .68, 1.93)])]); grid(blue, 18, 8, (lambda u, v: w1(u, 1 - v)) if s > 0 else (lambda u, v: w1(1 - u, 1 - v)), thick=.008, angle=60)
        w2 = net([[(s * x, y, z) for x, y, z in q] for q in ([(.49, 1.128, 2.296), (.62, 1.135, 2.247), (.745, 1.148, 2.130), (out(belt(1.93), 1.93), belt(1.93), 1.93)], [(.50, 1.078, 2.322), (.64, 1.087, 2.268), (.765, 1.100, 2.130), (out(1.112, 1.93), 1.112, 1.93)])]); grid(blue, 18, 4, (lambda u, v: w2(u, 1 - v)) if s > 0 else (lambda u, v: w2(1 - u, 1 - v)), thick=.008, angle=60)
        grid(black, 14, 6, lambda u, v: nosep(s * lerp(.35, 1.0, u if s > 0 else 1 - u), lerp(.42, 1.09, v), -.075), thick=.004)
    grid(blue, 30, 3, lambda u, v: nosep(lerp(-.62, .62, u), lerp(1.070, 1.125, v), -.012 - .055 * v), thick=.01, angle=70)
    # bumper with fog lamps and the lower opening
    def bump(u, v, o=0):
        a = lerp(-1, 1, u); x = spow(sin(a * pi / 2), .80) * .925; k = max(0, abs(a) - .45) / .55; z = 2.415 - .50 * k ** 2.6; bow = .035 * sin(pi * v) ** .6; return Vector((x * (1 + o * .3) + math.copysign(bow * k * .5, a), lerp(.415, .735, v) + (.05 * k ** 2) * (1 - v), z + bow + .05 * (1 - (a) ** 2) + o - .05 * (1 - v) ** 2))
    grid(blue, 56, 12, bump, thick=.012, angle=60)
    grid(black, 24, 4, lambda u, v: bump(lerp(.29, .71, u), lerp(.18, .62, v), .004), angle=70)
    for i in range(3): tube(plastic, [bump(t, .26 + i * .13, .008) for t in np.linspace(.295, .705, 18)], .010, 6)
    for s in (-1, 1):
        c = bump(.5 + s * .295, .42, .004); lathe(black, [(.075, -.01), (.078, .006), (.062, .012), (.056, 0)], c, 'z', 28, rot=(0, s * .28, 0)); lathe(head, [(.055, .002), (.03, .012), (0, .015)], c, 'z', 24, rot=(0, s * .28, 0))
    box(black, 0, .665, 2.505, .54, .15, .012, .004); decal(signs, (0, 780, 1000, 1260), lambda u, v: Vector((lerp(-.235, .235, u), lerp(.612, .718, v), 2.513)), 1, 1)
    grid(plastic, 20, 4, lambda u, v: bump(lerp(.12, .88, u), 0) + Vector((0, -.09 * v, -.10 * v)), thick=.01)
    # bull bar
    for s in (-1, 1): tube(chrome, bends([(s * .36, .42, 2.44), (s * .37, .60, 2.545), (s * .36, 1.02, 2.505), (s * .30, 1.135, 2.44), (0, 1.145, 2.45)], .08, 6), .031, 14)
    for y in (.80, .97): tube(chrome, [(x, y, 2.545 - .06 * (x / .36) ** 2 * 0 - .10 * (y - .60) * .4) for x in np.linspace(-.36, .36, 9)], .020, 10)

    # ---- bed ------------------------------------------------------------------------------------------------------------------
    for i in range(1): grid(inner, 20, 20, lambda u, v: Vector((lerp(.80, -.80, 1 - u) * -1, .735 + .008 * (sin(u * pi * 18) > 0), lerp(-2.90, -1.44, v))), angle=30)
    for s in (-1, 1):
        grid(inner, 14, 3, lambda u, v: Vector((s * .80, lerp(.73, 1.20, v), lerp(-2.92, -1.44, u))), thick=s * .01); box(inner, s * .70, .80, RZ, .22, .16, .86, .05)
        grid(plastic, 24, 4, lambda u, v: Vector((s * lerp(.785, .905, v) * 1, belt(-2) + .012 + .012 * sin(pi * v), lerp(-2.955, -1.44, u))), thick=.012, angle=60)
        # bench along the side for the constables
        box(wood, s * .55, 1.09, -2.18, .30, .035, 1.36, .01); box(wood, s * .755, 1.38, -2.18, .025, .16, 1.36, .01)
        for z in (-1.62, -2.18, -2.74): rod(steel, (s * .45, .74, z), (s * .45, 1.08, z), .014, 8)
        # tubes of the canopy
    for z in (-1.52, -2.18, -2.84): tube(black, bends([(-.845, 1.20, z), (-.83, 1.66, z), (-.62, 1.88, z), (.62, 1.88, z), (.83, 1.66, z), (.845, 1.20, z)], .12, 6), .021, 10)
    for x, y in ((-.79, 1.70), (.79, 1.70), (-.84, 1.42), (.84, 1.42), (0, 1.88)): rod(black, (x, y, -1.52), (x, y, -2.84), .014, 8)
    # tailgate, its lamps, bumper, plate
    zt = -2.965
    def gate_(u, v): return Vector((lerp(.755, -.755, u), lerp(.665, 1.205, v), zt - .020 * sin(pi * v) - .012 * (sin(pi * u) * sin(pi * v)) ** .3))
    grid(blue, 30, 12, gate_, thick=.045, angle=50); box(plastic, 0, 1.205, zt + .02, 1.51, .03, .07, .012); box(black, 0, 1.10, zt - .037, .24, .062, .022, .010); box(chrome, 0, 1.105, zt - .050, .17, .022, .012, .005)
    decal(signs, (0, 0, 2048, 420), lambda u, v: gate_(lerp(.10, .90, u), lerp(.24, .74, v)) + Vector((0, 0, -.0065)), 14, 6)
    for s, m in ((1, bl), (-1, br)):
        box(black, s * .832, .925, zt - .002, .150, .50, .045, .022); box(brake, s * .834, 1.055, zt - .024, .128, .22, .032, .016); box(m, s * .834, .89, zt - .024, .128, .095, .032, .014); box(head if False else white, s * .834, .765, zt - .024, .128, .095, .030, .014)
    tube(chrome, bends([(-.92, .52, -2.80), (-.90, .52, -3.05), (.90, .52, -3.05), (.92, .52, -2.80)], .09, 6), .055, 14, flat=1.15); box(plastic, 0, .59, -3.05, .62, .025, .13, .008)
    box(black, 0, .632, zt - .032, .50, .13, .012, .004); decal(signs, (0, 780, 1000, 1260), lambda u, v: Vector((lerp(.21, -.21, u), lerp(.578, .686, v), zt - .040)), 1, 1)
    # ---- chassis --------------------------------------------------------------------------------------------------------------------
    for s in (-1, 1):
        box(black, s * .42, .52, -.30, .08, .14, 5.0, .01); tube(black, curve([(s * .52, .52, RZ + .60), (s * .54, .44, RZ + .1), (s * .54, .53, RZ - .62)], 8), .030, 6, flat=.5); rod(black, (s * .50, .45, RZ + .05), (s * .46, .68, RZ + .16), .022, 10)
        rod(steel, (s * .18, .42, FZ), (s * .62, R, FZ), .018, 10); tube(black, [(s * .34, .40, FZ - .16), (s * .60, .33, FZ), (s * .34, .40, FZ + .16)], .020, 8)
        q = [(s * .52 + .055 * cos(a), .40 + .26 * a / (2 * pi * 6), FZ + .055 * sin(a)) for a in np.linspace(0, 12 * pi, 84)]; tube(black, q, .009, 5)
    rod(black, (-.66, R, RZ), (.66, R, RZ), .045, 14); lathe(black, [(0, -.12), (.10, -.10), (.14, 0), (.10, .10), (0, .12)], (.05, R, RZ), 'x', 20); rod(steel, (.05, .40, RZ + .12), (0, .46, .50), .035, 12)
    tube(steel, curve([(-.28, .42, .9), (-.30, .38, 0), (-.30, .40, -1.2), (-.34, .58, RZ), (-.40, .40, -2.3), (-.44, .40, -2.98)], 6), .028, 10); lathe(steel, [(0, -.30), (.08, -.28), (.085, .28), (0, .30)], (-.30, .40, -.75), 'z', 18)
    box(black, 0, .50, 1.35, .60, .30, .80, .05); grid(plastic, 4, 4, lambda u, v: Vector((lerp(-.82, .82, u), .47, lerp(-1.40, 1.0, v))), thick=.02)

    # ---- inside --------------------------------------------------------------------------------------------------------------------------
    box(inner, 0, .52, -.20, 1.66, .06, 2.35, .01); box(rubber, 0, .555, -.20, 1.60, .012, 2.3, .004)
    dash = net([[(x * .80, y, z + .05 * (1 - x * x)) for x in np.linspace(-1, 1, 7)] for y, z in ((1.235, .985), (1.245, .72), (1.215, .56), (1.10, .515), (.92, .55), (.70, .70))]); grid(plastic, 30, 20, lambda u, v: dash(1 - u, v), thick=.015, angle=60)
    for i, x in enumerate((-.475, -.325)):
        c = Vector((x, 1.225, .535)); M = Matrix.Translation(c) @ Matrix.Rotation(-1.15, 4, 'X'); lathe(black, [(.068, -.02), (.070, .012), (.062, .014)], c, 'z', 24, rot=(pi + .42, 0, 0))
        decal(signs, (i * 400, 1660, i * 400 + 380, 2040), lambda u, v: c + Vector((lerp(.060, -.060, u), lerp(-.055, .055, v), lerp(-.024, .022, v) - .004)), 1, 1)
    box(black, 0, 1.06, .505, .26, .20, .03, .01); box(plastic, 0, .72, -.05, .19, .30, .95, .03); rod(steel, (0, .86, .20), (0, 1.0, .17), .009); lathe(black, [(0, -.03), (.024, -.02), (.027, .005), (.018, .025), (0, .03)], (0, 1.01, .168), 'y', 16)
    box(black, .12, 1.10, .485, .07, .13, .035, .01); tube(rubber, curve([(.12, 1.04, .48), (.17, .92, .42), (.10, .85, .46), (.06, .95, .49)], 6), .004, 5)  # the radio set
    def chair(x, z, w):
        loft(seat_m, [(z - .27, .905, w * .45, .055, .085, .5, .5), (z - .16, .915, w * .5, .060, .095, .45, .5), (z + .10, .930, w * .5, .060, .095, .45, .5), (z + .27, .945, w * .49, .050, .085, .5, .5), (z + .32, .93, w * .44, .03, .055, .6, .6)], 30, 4)
        n0 = len(PARTS); loft(seat_m, [(-.32, 0, w * .44, .055, .055, .5, .5), (-.22, 0, w * .5, .068, .06, .45, .5), (.10, 0, w * .48, .062, .06, .45, .5), (.30, 0, w * .40, .050, .05, .5, .5), (.35, 0, w * .33, .03, .03, .6, .6)], 30, 4); M = Matrix.Translation((x, 1.235, z - .335)) @ Matrix.Rotation(-pi / 2 - .20, 4, 'X'); Mx = Matrix.Translation((x, 0, 0))
        PARTS[n0 - 1]['v'] = [Mx @ q for q in PARTS[n0 - 1]['v']]; PARTS[n0]['v'] = [M @ q for q in PARTS[n0]['v']]
        box(inner, x, .74, z, w * .8, .26, .46, .03)
    for x in (-.401, .401): chair(x, -.12, .54); box(seat_m, x, 1.665, -.525, .27, .18, .10, .045, rot=(-.15, 0, 0)); rod(steel, (x - .06, 1.52, -.50), (x - .06, 1.62, -.515), .006); rod(steel, (x + .06, 1.52, -.50), (x + .06, 1.62, -.515), .006)
    for x in (-.40, .40): chair(x, -.92, .74)
    # rear-view mirror
    box(black, 0, 1.745, .455, .24, .062, .02, .010); grid(mirror, 1, 1, lambda u, v: Vector((lerp(.112, -.112, u), lerp(1.722, 1.768, v), .4445)))
    # light bar on the roof
    box(black, 0, 1.915, -.10, 1.18, .035, .24, .012)
    for s, m in ((1, red), (-1, blu)): box(m, s * .335, 1.975, -.10, .50, .095, .225, .030); [rod(chrome, (s * (.13 + i * .068), 1.945, -.10), (s * (.13 + i * .068), 2.010, -.10), .012, 6) for i in range(7)]
    box(white, 0, 1.970, -.10, .165, .085, .20, .02); box(black, 0, 1.970, .004, .10, .055, .012, .004)
    for s in (-1, 1): box(black, s * .56, 1.89, -.10, .05, .055, .16, .01)
    rod(black, (.62, 1.86, -1.25), (.60, 2.55, -1.42), .0035, 5)
    decal(signs, (0, 430, 2048, 760), lambda u, v: hood(lerp(.20, .80, u), lerp(.82, .56, v)) + Vector((0, .005, 0)), 30, 12)

# ---- livery on the sides ---------------------------------------------------------------------------------------------------------
def band(s, a, b, node, nu=10):
    U = lambda u: lerp(b, a, u) if s > 0 else lerp(a, b, u)
    with into(node):
        clear = lambda y, z: max(y, low(z) + .030)   # nothing hangs into the wheel arch
        def on(u, y, o): y = clear(y, U(u)); return Vector((s * (out(y, U(u)) + o), y, U(u))) - Vector(node.at)
        grid(white, nu * 2, 10, lambda u, v: on(u, lerp(clear(.775, U(u)), .985, v), .0045), angle=70)
        t = lambda z: (z + 3) / 5.2 * 3.2; f0 = t(U(0)); f1 = t(U(1))
        grid(signs, nu * 2, 4, lambda u, v: on(u, lerp(.715, .775, v), .0050), uv=lambda u, v: ((lerp(f0, f1, u)) , 1 - lerp(1629, 1501, v) / 2048), angle=70)
for s in (-1, 1):
    band(s, *FD, DOORS[s], 14); band(s, *RD, ROOT, 10); band(s, -2.94, -1.44, ROOT, 24); band(s, .880, 1.925, ROOT, 24); band(s, -1.40, -1.315, ROOT, 2)
    def word(node, cell, z0, z1, y0, y1, nu=14): # z0 the front end
        U = lambda u: lerp(z0, z1, u) if s > 0 else lerp(z1, z0, u)
        with into(node): decal(signs, cell, lambda u, v: Vector((s * (out(lerp(y0, y1, v), U(u)) + .0062), lerp(y0, y1, v), U(u))) - Vector(node.at), nu, 4)
    D = DOORS[s]; dark = blue
    # the name in blue on the white band would be lost: it goes on the blue above and below
    word(D, (0, 0, 2048, 420), .74, -.36, .995, 1.185); word(ROOT, (0, 1280, 1400, 1470), -.62, -1.22, 1.03, 1.125, 8)
    word(ROOT, (0, 430, 2048, 760), -1.62, -2.80, 1.02, 1.18, 20); word(ROOT, (1420, 1280, 2020, 1470), 1.72, 1.24, 1.035, 1.145, 8)
    # ---- the front doors: skin behind, glass, frame, handle, mirror, pull ---------------------------------------------------------
    hx = Vector(D.at)
    with into(D):
        g = lambda u, v: Vector((s * (upper(0, lerp(1.225, YR - .03, v)) - .004), lerp(1.225, YR - .035, v), 0)) - hx
        def gl(u, v): # u rear to front; the front edge leans with the post
            y = lerp(1.225, YR - .035, v); fr = lerp(.955, .50, (y - 1.19) / (YR - 1.19)); q = g(0, v); return Vector((q.x, q.y, lerp(-.480, min(.85, fr - .045), u) - DH))
        G2 = (lambda u, v: gl(u, v)) if s < 0 else (lambda u, v: gl(1 - u, v)); grid(glass, 10, 8, G2, angle=80)
        tube(black, [gl(i / 12, 0) for i in range(13)] + [gl(1, i / 10) for i in range(1, 11)] + [gl(1 - i / 12, 1) for i in range(1, 13)] + [gl(0, 1 - i / 10) for i in range(1, 10)], .017, 8, closed=True)
        tube(chrome, [Vector((s * (out(belt(z) - .002, z) + .002), belt(z) + .004, z)) - hx for z in np.linspace(-.49, .82, 14)], .009, 6)
        # handle where his hand looks for it
        box(black, s * .012, 1.161, -1.181, .012, .062, .24, .005); tube(chrome, bends([(s * .006, 1.161, -1.285), (s * .035, 1.161, -1.265), (s * .035, 1.161, -1.095), (s * .006, 1.161, -1.075)], .02), .0145, 8)
        # inside: panel, pull
        grid(inner, 10, 8, lambda u, v: Vector((s * (out(lerp(.52, 1.19, v), .2) - .075) - hx.x, lerp(.52, 1.19, v), lerp(-1.33, -.06, u))), thick=s * .012); tube(black, bends([(s * -.062, 1.08, -.86), (s * -.102, 1.08, -.84), (s * -.102, 1.08, -.60), (s * -.062, 1.08, -.58)], .02), .011, 8); box(plastic, s * -.085, .80, -.66, .05, .10, .62, .02)
        # mirror
        tube(black, curve([(s * -.045, 1.275, -.10), (s * .07, 1.285, -.075), (s * .13, 1.30, -.08)], 5), .018, 8, flat=.7)
        c = Vector((s * .20, 1.375, -.085)); 
        grid(black, 24, 8, lambda u, v: c + Vector((.105 * spow(cos(2 * pi * u), .6) * sin(v * pi / 2) * -1, .100 * spow(sin(2 * pi * u), .6) * sin(v * pi / 2), .075 * cos(v * pi / 2))), angle=70)
        grid(mirror, 24, 1, lambda u, v: c + Vector((.096 * spow(cos(2 * pi * u), .6) * v * -1, .091 * spow(sin(2 * pi * u), .6) * v, -.002)))
    with into(ROOT):  # handle of the rear door
        z = -1.17; tube(chrome, bends([(s * .90, 1.150, z - .10), (s * .932, 1.150, z - .08), (s * .932, 1.150, z + .08), (s * .90, 1.150, z + .10)], .02), .0135, 8)

# ---- steering wheel: the rim turns about its own column ------------------------------------------------------------------------------
HELM = Node('Helm', ROOT, (-.401, 1.29, .235), -.98); RIM = Node('Rim', HELM); r = .175
with into(HELM): rod(plastic, (0, -.03, 0), (0, -.34, 0), .030, 14); rod(black, (.03, -.07, -.02), (.16, -.06, -.04), .007); rod(black, (-.03, -.07, -.02), (-.16, -.06, -.04), .007)
with into(RIM):
    tube(rubber, [(r * cos(a), 0, r * sin(a)) for a in np.linspace(0, 2 * pi, 49)[:-1]], .0135, 10, closed=True, up=(0, 1, 0))
    loft(black, [(-.05, -.012, .055, .018, .02, .6, .6), (0, -.012, .072, .024, .02, .55, .55), (.05, -.012, .045, .018, .02, .6, .6)], 24, 5)
    for a in (0, pi, pi / 2): tube(black, [(.05 * cos(a), -.010, .05 * sin(a)), (r * cos(a), 0, r * sin(a))], [.022, .012], 8, flat=.5)
with into(ROOT):
    for x, y, h in ((-.505, .735, .06), (-.415, .745, .06), (-.305, .745, .10)): box(rubber, x, y, .545, .058, h, .014, .005, rot=(-.5, 0, 0)); rod(black, (x, y, .55), (x, y + .16, .62), .007)

# ---- wheels ---------------------------------------------------------------------------------------------------------------------------------
def wheel(name, at, s):
    n = Node(name, ROOT, at); rim = .222
    with into(n):
        tyre(tyre_m, R, RW, rim, 'block', 32)
        o = lambda h: h * s
        P = lambda l: l if s > 0 else [(r_, h) for r_, h in l]
        lathe(alloy, [(rim + .006, o(.098)), (rim + .010, o(.106)), (rim - .002, o(.110)), (rim - .014, o(.098)), (rim - .022, o(.05)), (rim - .026, o(-.05)), (rim - .010, o(-.098)), (rim + .006, o(-.104))], n=52)
        lathe(black, [(.0, o(.0)), (.165, o(.0)), (.165, o(-.03)), (0, o(-.03))], n=36); lathe(steel, [(.150, o(.018)), (.150, o(.028)), (.060, o(.028)), (.060, o(.018))], n=40)
        for i in range(6):
            a = i * pi / 3
            for t in (-.17, .17):
                p = [Vector((o(lerp(.094, .086, q) + .012 * sin(pi * q)), lerp(.055, rim - .014, q) * cos(a + t * (1.15 - .55 * q) * .9 + t * q * .4), lerp(.055, rim - .014, q) * sin(a + t * (1.15 - .55 * q) * .9 + t * q * .4))) for q in np.linspace(0, 1, 7)]; tube(alloy, p, [.022, .020, .018, .017, .017, .018, .021], 8, up=(1, 0, 0), flat=.8)
            lathe(steel, [(.011, o(.090)), (.011, o(.106)), (.006, o(.110)), (0, o(.110))], (0, .056 * cos(a + .52), .056 * sin(a + .52)), 'x', 6, angle=20)
        lathe(alloy, [(.078, o(.070)), (.078, o(.094)), (.070, o(.098)), (.038, o(.098)), (.036, o(.108)), (.030, o(.112)), (0, o(.112))], n=30)
        rod(rubber, (o(.09), rim - .02, .02), (o(.11), rim - .045, .02), .004)
for s, a in ((1, 'L'), (-1, 'R')): wheel('Front' + a, (s * TX, R, FZ), s); wheel('Rear' + a, (s * TX, R, RZ), s)

fast = '--fast' in sys.argv
assemble(rays=16 if fast else 40, dust=('8d7657', .1, .85, .45), reach=.55); save('pickup')
pics = [a for a in sys.argv[1:] if not a.startswith('--')]
if pics: look(pics[0] + 'pickup-', [('front', (4.3, 1.75, 5.6), (0, .90, -.15), 50), ('rear', (-4.4, 2.0, -6.0), (0, .95, -.3), 50), ('side', (8.6, 1.4, -.3), (0, .95, -.3), 52), ('cab', (1.9, 1.7, 3.6), (.2, .95, 1.7), 38)], samples=24 if fast else 64, size=(900, 600))
