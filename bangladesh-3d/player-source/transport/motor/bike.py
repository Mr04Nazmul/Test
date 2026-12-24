# The motorcycles: python bike.py commuter|naked|sport [folder for pictures]
from kit import *
KIND = sys.argv[1]
S = dict(
 commuter=dict(wb=1.27, rf=.298, rr=.300, wf=.074, wr=.084, rim=.232, paint='15181c', accent='c01c1f', rake=26, head=.815, peg=(.215, .315, .02), grip=(.355, 1.005, .10), seat=(.795, -.24)),
 naked=dict(wb=1.35, rf=.299, rr=.304, wf=.100, wr=.134, rim=.222, paint='123f9c', accent='d8dde2', rake=25, head=.82, peg=(.215, .345, -.13), grip=(.365, .985, .17), seat=(.80, -.28)),
 sport=dict(wb=1.33, rf=.299, rr=.306, wf=.100, wr=.142, rim=.222, paint='b3151b', accent='f1f2f2', rake=24, head=.80, peg=(.205, .395, -.25), grip=(.335, .875, .235), seat=(.815, -.30)))[KIND]
com, nak, spo = KIND == 'commuter', KIND == 'naked', KIND == 'sport'
paint = mat('Paint', S['paint'], .25, .24, coat=1); accent = mat('Accent', S['accent'], .1, .3, coat=1, two=True)
black = mat('Black', '131517', .1, .46); plastic = mat('Plastic', '1b1d1f', 0, .66)
frame = mat('Frame', '17191b', .35, .4); vinyl = mat('Vinyl', '161616', 0, .62)
tyre_m = mat('Tyre', '1a1a1b', 0, .88); rubber = mat('Rubber', '171818', 0, .8)
steel = mat('Steel', '9ba0a4', .9, .32); chrome = mat('Chrome', 'dde0e3', 1, .10); alloy = mat('Alloy', '8c9093', .75, .46)
engine = mat('Engine', '24272a' if not com else '7d8184', .6, .48); fins = mat('Fins', '2b2e31' if not com else '8a8e91', .65, .5)
wheelm = mat('Wheel', '1a1c1e', .5, .36, coat=.5); disc = mat('Disc', 'a9adaf', .95, .28); gold = mat('Gold', 'b98a35', .8, .34)
pipe = mat('Pipe', '6d6058', .85, .36); chain = mat('Chain', '6b5a3c', .8, .45)
lens = mat('Lens', 'eef4f5', .1, .04, alpha=.25, two=True); glass = mat('Glass', '30363a', .1, .05, alpha=.55, two=True)
head = mat('LampHead', 'dfe6e8', .5, .16, glow='f4f6ff' if not com else 'fff0cf'); brake = mat('LampBrake', 'a01010', 0, .18, glow='ff2214', coat=1)
bl = mat('LampBlinkL', 'd9780e', 0, .2, glow='ff8a00', coat=1); br = mat('LampBlinkR', 'd9780e', 0, .2, glow='ff8a00', coat=1)
signs = mat('Signs', 'ffffff', 0, .5, image='bike.png', two=True); mirror = mat('Mirror', 'e8eef0', 1, .03)

FZ, RZ = S['wb'] / 2, -S['wb'] / 2; RF, RR = S['rf'], S['rr']; rk = radians(S['rake'])
ROOT = Node('Body')
hy = S['head']; hz = FZ - (hy - RF) * math.tan(rk) - .038 / cos(rk)
HEAD = Node('Head', ROOT, (0, hy, hz), -rk); FORK = Node('Fork', HEAD); fi = FORK.world.inverted()
F = lambda x, y, z: fi @ Vector((x, y, z))
ay = F(0, RF, FZ)
SL = Node('Slider', FORK, tuple(ay)); si = SL.world.inverted(); D = lambda x, y, z: si @ Vector((x, y, z))
def upright(name, parent, at):
    n = Node(name, parent, at); r = rk if parent is SL else 0
    if r: n.tilt = r; n.local = Matrix.Translation(Vector(at)) @ Matrix.Rotation(r, 4, 'X'); n.world = parent.world @ n.local
    return n
def dots(m, n, r, k, x, R, side=1, o=0):
    for i in range(n): a = 2 * pi * i / n + o; lathe(m, [(k, 0), (0, .0006 * side)][::side], (x, r * cos(a), r * sin(a)), 'x', 8)
def spring(m, a, b, r, w, turns, n=14):
    a, b = Vector(a), Vector(b); d = b - a; e = d.normalized(); u = e.orthogonal().normalized(); v = e.cross(u)
    tube(m, [a + d * (i / (turns * n)) + (u * cos(2 * pi * i / n) + v * sin(2 * pi * i / n)) * r for i in range(turns * n + 1)], w, 6)

# ---- wheels ---------------------------------------------------------------------------------------
def wheel(n, R, w, front):
    rim = S['rim']; hw = w * .36
    with into(n):
        tyre(tyre_m, R, w, rim, 'road', 34)
        ring = [(rim + .008, -hw), (rim + .009, -hw - .005), (rim - .004, -hw - .006), (rim - .014, -hw + .004), (rim - .024, -hw * .45), (rim - .028, 0), (rim - .024, hw * .45), (rim - .014, hw - .004), (rim - .004, hw + .006), (rim + .009, hw + .005), (rim + .008, hw)]
        lathe(wheelm, ring[::-1][::-1], n=52)
        for s in (-1, 1): lathe(accent if not com else alloy, [(rim + .0065, (hw + .0062) * s), (rim - .003, (hw + .0070) * s)][::-s], n=52)
        k = 5 if not com else 6
        for i in range(k):
            a = 2 * pi * i / k
            for t in ((-.16, .16) if not com else (0,)):
                p = []
                for j in range(7):
                    q = j / 6; r = lerp(.036, rim - .020, q); b = a + t * (q ** 1.4) * (1 if not com else 0); p.append(Vector((0, r * cos(b), r * sin(b))))
                tube(wheelm, p, [lerp(.017, .010, j / 6) if not com else lerp(.019, .013, abs(j / 6 - .3)) for j in range(7)], 8, up=(1, 0, 0), flat=1.05)
        lathe(wheelm, [(.0, -.052), (.030, -.052), (.042, -.040), (.044, -.02), (.040, 0), (.044, .02), (.042, .040), (.030, .052), (0, .052)], n=24)
        lathe(steel, [(0, -.06), (.012, -.06), (.012, .06), (0, .06)], n=12)
        rod(rubber, (.004, rim - .026, .02), (.012, rim - .052, .024), .0035)
        if front or not com:
            x = -.064 if front else -.058; r = .132 if front else .105; r = r if not com else .118
            lathe(disc, [(r, x - .002), (r, x + .002), (r - .036, x + .002), (r - .036, x - .002), (r, x - .002)], n=44, angle=20)
            for q in range(3): dots(black, 14, r - .009 - q * .0095, .0032, x - .0021, 0, -1, q * .16); dots(black, 14, r - .009 - q * .0095, .0032, x + .0021, 0, 1, q * .16)
            for i in range(6): a = i * pi / 3; tube(wheelm if front else black, [(x, (r - .038) * cos(a), (r - .038) * sin(a)), (x + .006, .040 * cos(a + .35), .040 * sin(a + .35))], [.007, .009], 6, flat=.6); bolt(steel, x - .003, (r - .040) * cos(a), (r - .040) * sin(a), .005, side=-1)
        else:
            lathe(alloy, [(0, -.055), (.060, -.055), (.074, -.050), (.078, -.030), (.078, -.012), (0, -.012)], n=30); 
        if not front:  # sprocket, chain side
            lathe(steel, [(.082, .054), (.082, .058), (.040, .058), (.040, .054), (.082, .054)], n=40, angle=20)
            for i in range(40): a = 2 * pi * i / 40; box(steel, .056, .084 * cos(a), .084 * sin(a), .004, .006, .006, rot=(a, 0, 0))

FW = upright('Front', SL, (0, 0, 0)); wheel(FW, RF, S['wf'], True)

# ---- fork ---------------------------------------------------------------------------------------------
fx = .092 if com else .098
top = F(0, hy, hz)
fork_axis = lambda x, h: Vector((x, ay.y + h, ay.z))      # along the legs, h above the axle
usd = spo
with into(FORK):
    L = -ay.y + .05
    for s in (-1, 1):
        if usd: rod(gold, fork_axis(s * fx, .21), fork_axis(s * fx, L + .02), .0255, 16); lathe(black, [(0, 0), (.0255, 0), (.024, .012), (0, .012)], fork_axis(s * fx, L + .02), 'y', 16)
        else: rod(chrome, fork_axis(s * fx, .18), fork_axis(s * fx, L + .02), .0165, 14); lathe(black, [(.018, 0), (.016, .012), (0, .014)], fork_axis(s * fx, L + .02), 'y', 14)
    for h, d in ((L - .012, .05), (L - .19, .055)):
        box(black, 0, ay.y + h, ay.z * .55, .115, .024, .07, .009)
        for s in (-1, 1): box(black, s * .068, ay.y + h, ay.z * .8, .06, .024, .052, .009, rot=(0, s * .35, 0)); lathe(black, [(.031, -.013), (.034, 0), (.031, .013)], fork_axis(s * fx, h), 'y', 18)
    lathe(steel, [(0, 0), (.017, 0), (.015, .012), (0, .014)], (0, ay.y + L, 0), 'y', 6, angle=20)
    # handlebar
    gx, gy, gz = S['grip']; g = F(gx, gy, gz); tl = L + .035
    for s in (-1, 1):
        e = Vector((s * g.x, g.y, g.z)); m = Vector((s * .10, ay.y + tl, ay.z * .5))
        if spo: a = fork_axis(s * fx, L - .045); lathe(black, [(.034, -.016), (.036, 0), (.034, .016)], a, 'y', 16); q = a + Vector((s * .02, 0, 0))
        else: q = Vector((s * .045, ay.y + tl, ay.z * .45)); box(black, s * .045, ay.y + L + .015, ay.z * .45, .028, .055, .036, .008)
        inner = e + (Vector((s * -.14, (.004 if not spo else .008), .035 if not spo else .03)))
        if spo: rod(black, q, e, .011, 10); d = (e - q).normalized()
        else:
            tube(chrome if com else black, bends([(0, ay.y + tl, ay.z * .45), q + Vector((s * .03, 0, 0)), Vector((s * .135, lerp(ay.y + tl, e.y, .95), lerp(ay.z * .45, e.z, .22))), inner, e], .035, 5), .011, 10); d = (e - inner).normalized()
        tube(rubber, [e - d * t for t in np.linspace(-.004, .120, 30)], [.0165 + .0014 * (i % 2) for i in range(30)], 12); lathe(rubber, [(0, 0), (.022, 0), (.022, .006), (.015, .008)], e - d * .126, 'x', 14); lathe(steel, [(0, -.012), (.013, -.012), (.013, .012), (0, .012)], e + d * .016 * 1, 'x', 12)
        box(black, *(e - d * .150), .040, .040, .036, .009); box(plastic, *(e - d * .148 + Vector((0, .006, -.018))), .026, .016, .006, .002); box(accent if s < 0 else plastic, *(e - d * .150 + Vector((0, -.006, -.018))), .012, .010, .006, .002)
        spot('GripL' if s > 0 else 'GripR', *(e - d * .058))
        f = Vector((0, 0, 1)); lv = [e - d * .172 + f * .018, e - d * .150 + f * .047, e - d * .06 + f * .060 + Vector((0, -.006, 0)), e + d * .012 + f * .048 + Vector((0, -.010, 0))]
        tube(alloy if com else black, curve(lv, 4), [.0065] * 4 + [.0055] * 8 + [.0075], 6, flat=.55)
        if s < 0 or spo: box(black, *(e - d * .170 + f * .03 + Vector((0, .022, 0))), .044, .028, .034, .006)
        # mirror
        if not spo:
            mb = e - d * .165 + Vector((0, .02, .01)); mt = mb + Vector((s * .055, .165, -.03)); tube(black, curve([mb, mb + Vector((s * .008, .07, 0)), mt], 6), .0050, 6)
            c = mt + Vector((s * .035, .03, .0)); 
            grid(black, 20, 6, lambda u, v: c + Vector((s * .062 * spow(cos(2 * pi * u), .7) * sin(v * pi / 2) * -1 * s, .036 * spow(sin(2 * pi * u), .7) * sin(v * pi / 2), .022 * cos(v * pi / 2))), angle=70)
            lathe(mirror, [(0, 0), (1, 0)], (0, 0, 0), 'z', 4) if False else grid(mirror, 20, 1, lambda u, v: c + Vector((.059 * spow(cos(2 * pi * u), .7) * v, .034 * spow(sin(2 * pi * u), .7) * v, -.001)))
    # cables
    for s, x in ((1, .02), (-1, -.03), (-1, -.01)): e = Vector((s * (g.x - .17), g.y, g.z + .03)); tube(rubber, curve([e, e + Vector((-s * .06, .035, .07)), Vector((x, ay.y + L - .06, .075)), Vector((x, ay.y + L - .26, .03))], 7), .0036, 5)
    if front_disc := True: tube(rubber, curve([Vector((-(g.x - .17), g.y, g.z + .03)), Vector((-.10, ay.y + L + .05, .11)), Vector((-fx - .012, ay.y + L - .22, ay.z + .05)), Vector((-fx + .002, ay.y + .24, ay.z - .045))], 7), .0040, 5)
    # headlamp and clocks that turn with the bar
    if not spo:
        ly = hy + (.015 if com else -.02); lz = hz + (.165 if com else .175)
        lp = lambda x, y, z: F(x, ly + y, lz + z)
        if com:   # square lamp in a small cowl
            def cowl(u, v):
                a = lerp(-.15, pi + .15, u); k = lerp(1, .62, v ** 1.6); return lp(.128 * spow(cos(a), .55) * k, .012 + (.115 * spow(sin(a), .6) if sin(a) > 0 else .10 * sin(a)) * k + .11 * v ** 1.5, .045 - .15 * v)
            grid(paint, 32, 10, cowl, thick=.004, angle=60)
            grid(paint, 24, 8, lambda u, v: lp(.128 * spow(cos(lerp(pi - .15, 2 * pi + .15, u)), .55) * lerp(1, .8, v), .012 + .10 * spow(sin(lerp(pi - .15, 2 * pi + .15, u)), .6) * lerp(1, .7, v), .045 - .10 * v), thick=.004, angle=60)
            grid(glass, 14, 6, lambda u, v: lp(lerp(.078, -.078, 1 - u) * (1 - .25 * v), .128 + .10 * v, -.005 - .085 * v + .015 * sin(pi * u)), angle=80)
            wl, hl, my = .108, .078, .010
        else:     # a low, pointed face
            def cowl(u, v):
                x = (2 * u - 1); y = lerp(-.115, .135, v); w = lerp(.055, .128, step(0, .62, v)) * lerp(1, .55, step(.68, 1, v)); return lp(w * x, y, .050 - .16 * abs(x) ** 2.4 * lerp(.8, 1, v) - .115 * step(.45, 1, v) - .02 * (1 - v))
            grid(paint, 28, 18, lambda u, v: cowl(u, v), thick=.005, angle=55)
            grid(black, 12, 6, lambda u, v: lp(lerp(-.058, .058, u) * (1 - .3 * v), .118 + .085 * v, -.048 - .06 * v + .012 * sin(pi * u)), thick=.003, angle=70)
            wl, hl, my = .092, .054, -.018
        sq = lambda a, w, h, z: lp(w * spow(cos(a), .55), my + h * spow(sin(a), .55), z)
        zz = .046 if com else .044
        tube(black, [sq(2 * pi * i / 40, wl, hl, zz) for i in range(40)], .007, 6, closed=True)
        grid(chrome, 40, 6, lambda u, v: sq(2 * pi * u, wl * lerp(1, .22, v), hl * lerp(1, .22, v), zz + .002 - .055 * sin(v * pi / 2)), angle=60)
        grid(head, 20, 3, lambda u, v: sq(2 * pi * u, wl * .3 * (1 - v), hl * .36 * (1 - v), zz - .020 + .012 * sin(v * pi / 2)))
        grid(lens, 40, 5, lambda u, v: sq(2 * pi * u, wl * (1 - v), hl * (1 - v), zz + .006 + .016 * sin(v * pi / 2)))
        if nak:
            for s in (-1, 1): tube(head, [cowl(.5 + s * lerp(.16, .43, i / 8), .70 - .03 * i / 8) + Vector((0, .002, .003)) for i in range(9)], .0055, 6)
        spot('Lamp', *lp(0, my, zz + .04))
        c = lp(0, .155 if com else .165, -.105); M = Matrix.Translation(c) @ Matrix.Rotation(rk - .75, 4, 'X')
        box_ = lambda m, x, y, z, w, h, d, r: emit_box(M, m, x, y, z, w, h, d, r)
        def emit_box(M, m, x, y, z, w, h, d, r):
            n0 = len(PARTS); box(m, x, y, z, w, h, d, r); PARTS[n0]['v'] = [M @ q for q in PARTS[n0]['v']]
        box_(black, 0, -.02, 0, .20, .05, .115, .016)
        Mx = M; decal(signs, (1024, 0, 1664, 640), lambda u, v: Mx @ Vector((lerp(.085, .0, u), .0065, lerp(-.045, .045, v))), 1, 1); decal(signs, (1420, 680, 2020, 1010), lambda u, v: Mx @ Vector((lerp(-.012, -.088, u), .0065, lerp(-.024, .026, v))), 1, 1)
        for s, m in ((1, bl), (-1, br)): a = lp(s * .155, -.02 if com else -.03, -.04); rod(black, lp(s * .095, -.02 if com else -.03, -.05), a, .007); box(m, *a, .058, .034, .044, .012)
with into(SL):
    leg = lambda x, h: Vector((x, h, 0))
    for s in (-1, 1):
        if usd: rod(chrome, leg(s * fx, .06), leg(s * fx, .24), .0195, 14); lathe(black, [(0, -.03), (.024, -.03), (.027, .0), (.027, .06), (.022, .075), (0, .075)], leg(s * fx, 0), 'y', 16)
        else: lathe(alloy if com else black, [(0, -.022), (.018, -.022), (.022, -.005), (.0225, .05), (.0245, .07), (.0245, .23), (.027, .235), (.027, .262), (.018, .268)], leg(s * fx, 0), 'y', 18); lathe(rubber, [(.021, .264), (.0225, .27), (.020, .285), (.0166, .288)], leg(s * fx, 0), 'y', 16)
        lathe(steel, [(0, s * .024), (.011, s * .024), (.011, s * -.02)][::s], leg(s * fx, 0), 'x', 6)
    rod(steel, leg(-fx, 0), leg(fx, 0), .008, 10)
    # caliper
    cx = -.066; a0 = rk + 2.55; r = .118 if not com else .104
    cz, cy = r * cos(pi - .55), r * sin(pi - .55); c = D(cx, RF + cy, FZ + cz); box(gold if spo else black, c.x, c.y, c.z, .050, .078, .046, .010, rot=(.55 + rk * 0, 0, 0)); box(steel, c.x - .026, c.y, c.z, .004, .040, .020, .002, rot=(.55, 0, 0))
    # mudguard
    gw = S['wf'] / 2 + .014; gr = RF + .022
    def guard(u, v):
        a = lerp(.35 if com else .55, 2.75 if com else 2.55, u); c = 2 * v - 1; k = sin(pi * min(1, max(0, u))) ** .25 if not com else 1
        return D(-gw * spow(sin(c * pi / 2), .9) * (.75 + .25 * k), RF + (gr - .040 * abs(c) ** 2.6 - (.05 * max(0, abs(c) - .9) * 10 * step(.3, .5, u) * step(.75, .55, u) if False else 0)) * sin(a), FZ + (gr - .040 * abs(c) ** 2.6) * cos(a))
    grid(paint, 36, 14, guard, thick=.003, angle=60)
    for s in (-1, 1):  # its stays, reaching down to the legs
        grid(paint if not com else steel, 8, 4, lambda u, v: D(s * lerp(gw - .002, fx + .004 - .02 * 0, v ** .8), RF + lerp(gr - .045, .21, v) * sin(lerp(1.75, 2.25, u)) , FZ + lerp(gr - .045, .21, v) * cos(lerp(1.75, 2.25, u))), thick=s * .003, angle=60)
    if com: decal(signs, (0, 0, 1000, 640), lambda u, v: D(lerp(-.085, .085, u), 0, 0) + Vector((0, .355 + .10 * v, .02 + .0)), 1, 1) if False else None

# ---- engine -------------------------------------------------------------------------------------------------
with into(ROOT):
    ex, ey, ez = 0, .345, .055 if com else .05
    # crankcase: joined halves with their covers
    loft(engine, [(ez - .165, ey + .02, .055, .055, -.05, .6, .6), (ez - .12, ey + .015, .085, .075, -.075, .55, .55), (ez, ey, .09, .095, -.09, .55, .55), (ez + .10, ey, .085, .085, -.085, .55, .55), (ez + .15, ey, .055, .05, -.05, .6, .6)], 28, 4)
    lathe(engine, [(0, -.150), (.055, -.149), (.078, -.143), (.092, -.128), (.095, -.08)], (0, ey - .002, ez - .045), 'x', 40)       # clutch, right
    lathe(engine, [(0, -.146), (.028, -.146), (.040, -.138), (.052, -.120), (.055, -.08)], (0, ey - .012, ez + .078), 'x', 30)
    lathe(engine, [(.090, .08), (.086, .118), (.074, .132), (.050, .137), (0, .138)], (0, ey, ez + .055), 'x', 40)                   # magneto, left
    lathe(black if com else accent, [(.036, .1375), (.034, .141), (0, .142)], (0, ey, ez + .055), 'x', 30); lathe(steel, [(.012, .141), (.010, .144), (0, .144)], (0, ey, ez + .055), 'x', 6)
    box(engine, .098, ey + .012, ez - .10, .052, .105, .125, .024)
    lathe(gold if not com else steel, [(0, -.153), (.016, -.153), (.018, -.148), (.018, -.140)], (0, ey + .055, ez + .06), 'x', 14)
    for i in range(8): a = 2 * pi * i / 8 + .2; bolt(steel, -.138, ey - .002 + .088 * cos(a), ez - .045 + .088 * sin(a), .0055, side=-1); bolt(steel, .122, ey + .083 * cos(a), ez + .055 + .083 * sin(a), .0055, side=1)
    # cylinder and head with cooling fins, leaning forward
    ti = radians(14 if com else 18); M = Matrix.Translation((0, ey + .075, ez + .045)) @ Matrix.Rotation(ti, 4, 'X')
    n0 = len(PARTS)
    box(engine, 0, .08, 0, .105, .18, .11, .02)
    for i in range(9): q = .142 + .010 * sin(i * .5); box(fins, 0, .018 + i * .0125, 0, q, .0048, q + .006, .0024, 1)
    for i in range(6): box(fins, 0, .142 + i * .0125, 0, .150 - .003 * i, .0048, .162 - .004 * i, .0024, 1)
    box(engine, 0, .232, 0, .125, .050, .135, .018); lathe(alloy, [(0, .064), (.034, .064), (.038, .058), (.038, .05)][::-1], (0, .195, 0), 'x', 24)
    for s in (-1, 1):
        for q in (-1, 1): bolt(steel, s * .045, .257, q * .048, .007, 'y')
    rod(rubber, (-.06, .19, .03), (-.092, .20, .04), .009, 10)
    for p in PARTS[n0:]: p['v'] = [M @ q for q in p['v']]
    H = lambda x, y, z: M @ Vector((x, y, z))
    tube(rubber, curve([H(-.092, .20, .04), H(-.11, .24, .02), H(-.07, .32, -.02), H(-.02, .35, -.05)], 6), .0038, 6)
    # intake
    rod(black, H(0, .20, -.06), H(0, .215, -.125), .021, 14); box(black, *H(0, .205, -.155), .065, .075, .06, .012); lathe(steel, [(0, 0), (.022, 0), (.022, .03), (0, .034)], H(0, .24, -.155), 'y', 16); box(plastic, 0, .60, -.20 , .15, .16, .15, .03)
    # exhaust
    p0 = H(-.012, .185, .075)
    if com: way = [p0, p0 + Vector((-.012, -.012, .055)), Vector((-.075, .43, ez + .235)), Vector((-.115, .26, ez + .165)), Vector((-.135, .215, ez + .02)), Vector((-.145, .225, ez - .25))]; muf = (Vector((-.150, .232, ez - .27)), Vector((-.165, .325, RZ - .13)))
    elif nak: way = [p0, p0 + Vector((-.008, -.012, .06)), Vector((-.06, .42, ez + .23)), Vector((-.075, .23, ez + .17)), Vector((-.09, .19, ez)), Vector((-.125, .23, ez - .20)), Vector((-.145, .30, ez - .33))]; muf = (Vector((-.150, .31, ez - .35)), Vector((-.175, .455, RZ - .06)))
    else: way = [p0, p0 + Vector((-.006, -.012, .055)), Vector((-.05, .42, ez + .22)), Vector((-.06, .21, ez + .16)), Vector((-.07, .18, ez)), Vector((-.115, .25, ez - .22)), Vector((-.135, .35, ez - .36))]; muf = (Vector((-.142, .365, ez - .38)), Vector((-.18, .52, RZ - .05)))
    way[-1] = muf[0] + (muf[1] - muf[0]) * .04; tube(chrome if com else pipe, curve(way, 8), .0175, 14); lathe(steel, [(.018, -.006), (.030, -.004), (.030, .004), (.018, .006)], p0 + Vector((0, 0, .004)), 'z', 16)
    a, b = muf; q = np.linspace(0, 1, 15); d = b - a
    if com: rr = [.018, .030, .040, .044] + [.045] * 8 + [.043, .036, .022]
    else: rr = [.018, .032, .046, .052] + [.053] * 8 + [.051, .046, .034]
    tube(chrome if com else black, [a + d * t for t in q], rr, 20, flat=1.0 if com else 1.22); rod(black, b - d * .02, b + d * .035, .013, 12)
    n0 = len(PARTS); up_ = Vector((-1, .15, 0)).normalized(); w_ = d.normalized().cross(up_)
    grid(steel if not com else black, 12, 5, lambda u, v: a + d * lerp(.24, .78, u) + (up_ * cos(lerp(-.85, .85, v)) * (1.0 if com else 1.0) + w_ * sin(lerp(-.85, .85, v)) * (1.0 if com else 1.18)) * ((.045 if com else .053) + .006), thick=.002, angle=60)
    if not com: rod(steel, a + d * .93, a + d * .99, .043, 20)
    # kick starter, gear and brake pedals, footrests
    px, py, pz = S['peg']
    if com: tube(steel, bends([(-.10, ey + .02, ez - .125), (-.165, ey + .02, ez - .125), (-.175, ey + .20, ez - .165), (-.225, ey + .215, ez - .165)], .03), .0085, 8); rod(rubber, (-.18, ey + .213, ez - .165), (-.235, ey + .217, ez - .165), .012, 10)
    for s in (-1, 1):
        rod(steel, (s * .09, py - .012, pz), (s * (px - .05), py - .010, pz), .010, 8); tube(rubber, [(s * lerp(px - .06, px + .045, i / 14), py - .006, pz) for i in range(15)], [.0145 - .0018 * (i % 2) for i in range(15)], 10, flat=.75)
        spot('PegL' if s > 0 else 'PegR', s * (px - .015), py + .012, pz)
        if not com: plate(alloy, [(pz + .035, py - .02), (pz + .05, py + .05), (pz - .01, py + .14), (pz - .06, py + .13), (pz - .035, py + .04), (pz - .04, py - .02)], s * .118, s * .126, .003)
        P2 = (s * .20, .40 if com else .47, pz - (.40 if com else .33)); rod(black, (s * .13, P2[1] + (.0 if com else .02), P2[2] + .02), P2, .009, 8); tube(rubber, [(s * lerp(.17, .255, i / 10), P2[1], P2[2]) for i in range(11)], [.0125 - .0016 * (i % 2) for i in range(11)], 8, flat=.75)
        if not com: rod(alloy, (s * .125, P2[1] + .02, P2[2] + .02), (s * .10, .66, P2[2] - .06), .010, 8)
    tube(steel, bends([(.10, ey - .05, pz + .055), (.135, ey - .05, pz + .055), (.145, py + .012, pz + .155), (.205, py + .012, pz + .155)], .025), .0065, 8); rod(rubber, (.165, py + .012, pz + .155), (.212, py + .012, pz + .155), .011, 10)
    tube(steel, bends([(-.12, py - .03, pz + .02), (-.155, py - .03, pz + .06), (-.155, py + .008, pz + .155), (-.205, py + .012, pz + .165)], .025), .0065, 8, flat=1.3); box(steel, -.185, py + .016, pz + .163, .05, .008, .028, .002)

    # ---- frame ------------------------------------------------------------------------------------------------------------
    hb = Vector((0, hy - .13, hz + .06)); ht = Vector((0, hy + .035, hz - .015))
    lathe(frame, [(0, -.10), (.031, -.10), (.031, .09), (0, .09)], (0, hy - .04, hz + .018), 'y', 18, rot=(-rk, 0, 0))
    if spo or nak:
        for s in (-1, 1): tube(frame, curve([(s * .02, hy - .03, hz - .01), (s * .105, hy - .07, hz - .13), (s * .125, .62, -.08), (s * .115, .45, -.18), (s * .10, .36, -.20)], 6), .019, 10, flat=1.7)
    else: tube(frame, curve([(0, hy - .02, hz), (0, hy - .055, hz - .16), (0, .70, -.10), (0, .56, -.19), (0, .36, -.20)], 6), .024, 12)
    tube(frame, curve([(0, hy - .11, hz + .045), (0, .58, hz + .06 - .05), (0, .34, ez + .175), (0, .27, ez + .15)], 6), .019, 10)
    for s in (-1, 1):
        if com: tube(frame, bends([(s * .02, .285, ez + .15), (s * .085, .235, ez + .10), (s * .095, .235, -.17), (s * .10, .40, -.21)], .05), .0125, 8)
        sy = S['seat'][0]; tube(frame, curve([(s * .06, sy - .115, -.02), (s * .10, sy - .105, -.25), (s * .095, sy - (.0 if spo else .075), -.55), (s * .055, sy + (.055 if spo else .0 if nak else -.055), RZ - .08)], 5), .0125, 8)
        rod(frame, (s * .105, .40, -.20), (s * .10, sy - .08, -.48), .011, 8)
    # ---- swinging arm, chain, dampers ------------------------------------------------------------------------------------
    piv = (0, .375, -.20)
    SW = Node('Swing', ROOT, piv); W = lambda x, y, z: (x, y - piv[1], z - piv[2])
    with into(SW):
        sx = S['wr'] / 2 + .030
        for s in (-1, 1):
            tube(steel if com else (alloy if spo else frame), [W(s * .085, .375, -.20), W(s * lerp(.085, sx, .8), .362, -.30), W(s * sx, RR + .01, RZ + .04), W(s * sx, RR, RZ - .045)], [.017, .018, .017, .014], 10, flat=1.5)
            box(steel, *W(s * (sx + .012), RR, RZ - .01), .008, .034, .075, .003); lathe(steel, [(0, s * .012), (.013, s * .012), (.013, 0)][::s], W(s * (sx + .016), RR, RZ), 'x', 6)
        rod(steel, W(-sx, RR, RZ), W(sx, RR, RZ), .008, 10); rod(frame, W(-.09, .375, -.20), W(.09, .375, -.20), .020, 14)
        # chain, upper and lower run, with its guard
        sp = (.056, .352, ez - .115)
        for y1, y2 in ((.034, .084), (-.034, -.084)):
            a, b = Vector(W(.056, sp[1] + y1, sp[2])), Vector(W(.056, RR + y2, RZ)); n = 46
            for i in range(n): c = a.lerp(b, (i + .5) / n); c.y -= .012 * sin(pi * (i + .5) / n) * (1 if y1 < 0 else .3); box(chain, c.x + (.003 if i % 2 else -.0), c.y, c.z, .010 if i % 2 else .015, .011, (b - a).length / n * .98, .002, 1, rot=(-atan2(b.y - a.y, b.z - a.z) if False else atan2(-(b.y - a.y), (b.z - a.z)), 0, 0))
        if com: grid(black, 14, 6, lambda u, v: W(.056 + .024 * cos(lerp(-.2, pi + .2, v)), lerp(sp[1] + .045, RR + .10, u) + .014 * sin(lerp(-.2, pi + .2, v)) - .02 * abs(2 * v - 1) ** 4, lerp(sp[2], RZ - .02, u)), thick=.002, angle=60)
        else: grid(black, 14, 6, lambda u, v: W(.060 + .020 * cos(lerp(0, pi, v)), lerp(sp[1] + .055, RR + .112, u) + .010 * sin(lerp(0, pi, v)), lerp(sp[2] - .04, RZ + .03, u)), thick=.002, angle=60)
        if not com: # hugger and rear caliper
            grid(black, 20, 10, lambda u, v: W(-(S['wr'] / 2 + .008) * spow(sin((2 * v - 1) * pi / 2), .9), RR + (RR + .020 - .035 * abs(2 * v - 1) ** 3) * sin(lerp(.9, 2.2, 1 - u)), RZ - (RR + .020 - .035 * abs(2 * v - 1) ** 3) * cos(lerp(.9, 2.2, 1 - u)) * 1), thick=.003, angle=60); box(black, *W(-.060, RR + .088, RZ + .045), .042, .042, .065, .010, rot=(.5, 0, 0))
        else: rod(steel, W(-.09, RR - .055, RZ + .02), W(-.10, .33, -.12), .005)
        RWN = Node('Rear', SW, W(0, RR, RZ)); wheel(RWN, RR, S['wr'], False)
    if com or nak:
        for s in (-1, 1):
            a, b = Vector((s * (sx + .024), RR + .035, RZ + .045)), Vector((s * .125, .665, RZ + (.17 if com else .20)))
            d = b - a; rod(steel, a, a + d * .6, .015, 10); rod(steel, a, b, .008, 8); spring(chrome if com else accent, a + d * .10, a + d * .80, .0265, .0048, 9)
            for t in (.08, .82): lathe(black, [(0, -.006), (.031, -.006), (.031, .006), (0, .006)], a + d * t, 'y', 18, rot=(-atan2(d.z, d.y) * -1, 0, 0))
            if nak: rod(gold, a + d * .28 + Vector((0, 0, -.045)), a + d * .72 + Vector((0, 0, -.045)), .017, 12)
            for p in (a, b): lathe(black, [(0, -.016), (.016, -.016), (.016, .016), (0, .016)], p, 'x', 12)
    else: a, b = Vector((0, .42, -.27)), Vector((0, .66, -.17)); rod(steel, a, b, .012, 10); spring(accent, a.lerp(b, .1), a.lerp(b, .9), .032, .006, 7)
    # stand
    ST = Node('Stand', ROOT, (.10, .245, -.10))
    with into(ROOT): tube(black, curve([(.098, .238, -.10), (.092, .30, -.12), (.060, .372, -.17)], 6), .015, 8); rod(steel, (.080, .246, -.10), (.122, .246, -.10), .011, 10)
    with into(ST): tube(frame, [(0, 0, 0), (.035, -.10, .015), (.075, -.215, .03)], .0095, 8); box(frame, .085, -.222, .03, .055, .008, .04, .003); spring(steel, (.004, -.01, .012), (.03, -.09, .025), .006, .0015, 8, 8)

    # ---- tank, seat, side covers, tail --------------------------------------------------------------------------------------
    sy, sz = S['seat']
    if com:
        tank = [(hz - .035, .855, .045, .040, -.065, .8, .7), (hz - .075, .868, .100, .072, -.105, .75, .6), (hz - .17, .872, .138, .092, -.125, .72, .55), (hz - .29, .862, .134, .086, -.115, .72, .55), (hz - .39, .840, .100, .056, -.080, .75, .6), (hz - .435, .825, .066, .030, -.050, .8, .7)]
        seat = [(-.055, .800, .070, .024, -.030, .8, .8), (-.10, .795, .096, .036, -.048, .6, .6), (-.24, .775, .126, .034, -.052, .5, .5), (-.42, .785, .134, .040, -.052, .5, .5), (-.60, .802, .130, .040, -.046, .5, .5), (-.70, .815, .108, .030, -.030, .6, .6)]
        tail = [(-.36, .690, .108, .055, -.055, .6, .6), (-.52, .705, .118, .055, -.060, .6, .6), (-.68, .735, .108, .045, -.050, .6, .6), (-.79, .765, .080, .030, -.035, .6, .6)]
    elif nak:
        tank = [(hz - .02, .858, .050, .038, -.06, .8, .7), (hz - .07, .880, .128, .072, -.105, .72, .55), (hz - .16, .895, .172, .092, -.135, .62, .5), (hz - .27, .885, .160, .088, -.125, .62, .5), (hz - .38, .848, .108, .058, -.085, .7, .6), (hz - .445, .820, .070, .028, -.05, .8, .7)]
        seat = [(-.085, .802, .072, .020, -.030, .8, .8), (-.14, .790, .105, .030, -.045, .6, .6), (-.27, .775, .132, .030, -.050, .5, .5), (-.42, .795, .135, .044, -.052, .5, .5), (-.50, .825, .118, .046, -.050, .55, .5), (-.64, .845, .105, .038, -.035, .55, .5), (-.74, .858, .070, .020, -.020, .7, .7)]
        tail = [(-.30, .690, .110, .06, -.045, .6, .6), (-.48, .735, .125, .055, -.055, .55, .6), (-.66, .790, .108, .045, -.050, .55, .6), (-.80, .840, .066, .026, -.030, .6, .7), (-.85, .856, .040, .014, -.016, .7, .7)]
    else:
        tank = [(hz - .02, .850, .055, .035, -.06, .8, .7), (hz - .07, .872, .125, .066, -.105, .7, .55), (hz - .17, .885, .160, .084, -.13, .6, .5), (hz - .28, .870, .145, .078, -.12, .62, .5), (hz - .39, .835, .098, .050, -.08, .7, .6), (hz - .45, .812, .066, .024, -.05, .8, .7)]
        seat = [(-.12, .806, .066, .018, -.030, .8, .8), (-.17, .798, .100, .026, -.045, .6, .6), (-.30, .792, .128, .026, -.050, .5, .5), (-.44, .806, .122, .030, -.05, .5, .5), (-.485, .815, .100, .022, -.045, .6, .5)]
        tail = [(-.32, .705, .110, .06, -.045, .6, .6), (-.48, .770, .128, .075, -.060, .5, .6), (-.62, .840, .110, .060, -.055, .5, .6), (-.78, .905, .068, .030, -.034, .6, .7), (-.86, .930, .040, .014, -.016, .7, .7)]
        loft(vinyl, [(-.50, .868, .070, .026, -.045, .7, .7), (-.54, .886, .092, .032, -.05, .55, .6), (-.66, .925, .085, .028, -.05, .55, .6), (-.75, .955, .052, .014, -.02, .7, .7)], 26, 5)
    loft(paint, tank, 40, 8); loft(vinyl, seat, 32, 6); loft(paint if not com else paint, tail, 30, 6)
    # the shine of a filler cap, knee pads, names
    tz = hz - .165; ty = {'commuter': .963, 'naked': .986, 'sport': .968}[KIND]; lathe(chrome if com else black, [(.040, -.012), (.042, .0), (.036, .007), (.014, .008), (0, .008)], (0, ty, tz), 'y', 30); box(steel, 0, ty + .0095, tz, .010, .004, .022, .001)
    def skin(sec, z, a):
        """A point on a loft at length z and angle a (0 left, 90 top)."""
        for p, q in zip(sec, sec[1:]):
            if q[0] <= z <= p[0]:
                t = (z - p[0]) / (q[0] - p[0]); t = t * t * (3 - 2 * t) * .35 + t * .65; k = [lerp(i, j, t) for i, j in zip(p, q)]; c, d = cos(a), sin(a); e = k[5] if d >= 0 else k[6]
                return Vector((k[2] * spow(c, e), k[1] + (k[3] if d >= 0 else abs(k[4])) * spow(d, e), z))
        return Vector((0, 0, 0))
    row = {'commuter': 680, 'naked': 950, 'sport': 1220}[KIND]
    for s in (-1, 1):
        def on(sec, z, y, out):
            lo, hi_ = -pi / 2, pi / 2
            for _ in range(24):
                m_ = (lo + hi_) / 2
                if skin(sec, z, m_).y < y: lo = m_
                else: hi_ = m_
            q = skin(sec, z, lo); return Vector((s * (q.x + out), y, z))
        z0, z1, y0, y1 = (hz - .095, hz - .295, .832, .884) if not spo else (hz - .12, hz - .33, .815, .865)
        U = (lambda u: lerp(z0, z1, u)) if s > 0 else (lambda u: lerp(z1, z0, u))
        if com: decal(signs, (0, row, 1400, row + 250), lambda u, v: on(tank, U(u), lerp(y0, y1, v), .0045), 16, 6)
        # painted flash
        if not spo: grid(accent, 22, 2, lambda u, v: on(tank, lerp(hz - .085, hz - .36, u) if s < 0 else lerp(hz - .36, hz - .085, u), lerp(.795, .795 + .020 * sin(pi * (u if s < 0 else 1 - u)) ** .6 + .004, v) - .008 * (u if s < 0 else 1 - u), .0035), angle=70)
        # covers below the seat
        pts = (lambda u, v: Vector((s * (.108 + .022 * sin(pi * u) * sin(pi * v)), lerp(lerp(.555, .635, u ** 1.5), lerp(.755, .71, u) if com else lerp(.75, .74, u), v), lerp(-.055, -.40, u) - .05 * (1 - v) * (1 - u) + .05 * (1 - v) * u)))
        grid(paint if com else plastic, 16, 10, pts if s < 0 else (lambda u, v: pts(1 - u, v)), thick=.004, angle=70)
        if com:
            grid(accent, 12, 1, (lambda u, v: pts(lerp(.12, .88, u if s < 0 else 1 - u), lerp(.40, .50, v)) + Vector((s * .004, 0, 0))), angle=70)
            decal(signs, (0, 1490, 1400, 1690), lambda u, v: pts(lerp(.2, .8, u if s > 0 else 1 - u), lerp(.56, .82, v)) + Vector((s * .0045, 0, 0)), 8, 2)
        if nak or spo: # shrouds or the fairing
            if nak:
                sh = net([[(s * x, y, hz + z) for x, y, z in row_] for row_ in (
                    [(.120, .835, .035), (.160, .850, -.04), (.176, .850, -.13), (.166, .835, -.24)],
                    [(.150, .790, .075), (.190, .800, -.01), (.194, .800, -.12), (.168, .800, -.25)],
                    [(.155, .735, .085), (.186, .742, .01), (.180, .752, -.09), (.150, .770, -.22)],
                    [(.120, .690, .060), (.142, .690, .00), (.140, .708, -.07), (.120, .745, -.18)])])
                A = (lambda u, v: sh(u, 1 - v)) if s > 0 else (lambda u, v: sh(1 - u, 1 - v)); grid(paint, 20, 14, A, thick=.004, angle=60)
                grid(accent, 16, 1, lambda u, v: lifted(A, .003)(lerp(.10, .90, u), lerp(.44, .52, v)), angle=70)
                decal(signs, (0, 950, 1400, 1200), lambda u, v: lifted(A, .0045)(lerp(.18, .82, u), lerp(.60, .86, v)), 20, 8)
                grid(black, 6, 4, lambda u, v: lifted(A, .003)(lerp(.80, .93, u) if s > 0 else lerp(.07, .20, u), lerp(.28, .62, v)), angle=70)
        # grab rail
        if not spo: tube(chrome if com else black, bends([(s * .12, sy - .055 + (.045 if nak else 0), -.50), (s * .165, sy + (.0 if com else .03), -.58), (s * .13, sy + (.02 if com else .055), RZ - .15), (0, sy + (.025 if com else .06), RZ - .19)], .04), .0085, 8)
    # ---- lamps and plate behind --------------------------------------------------------------------------------------------------
    te = tail[-1]; tb = te[0]; tyy = te[1]
    if com: loft(brake, [(tb + .03, tyy, .080, .032, -.036, .6, .6), (tb - .02, tyy - .003, .074, .028, -.034, .6, .6), (tb - .032, tyy - .004, .050, .016, -.02, .7, .7)], 26, 4)
    else: 
        for s in (-1, 1): tube(brake, [(s * lerp(.006, .066, i / 6), tyy - .008 + .006 * i / 6, tb - .010 + .055 * (i / 6) ** 1.3) for i in range(7)], [.016] * 6 + [.010], 8, flat=.9)
    gb = RZ - (.23 if com else .20); gt = tb + .03
    grid(plastic, 8, 8, lambda u, v: Vector((lerp(.062, -.062, u) * (1 - .12 * v), lerp(tyy - .04, .47 if com else .56, v), lerp(gt, gb, v ** .8) )), thick=.006, angle=60)
    pc = lerp(tyy - .04, .47 if com else .56, .72); pzz = lerp(gt, gb, .72 ** .8) - .012
    box(black, 0, pc, pzz + .003, .178, .118, .006, .002, rot=(.20, 0, 0)); decal(signs, (0, 0, 1000, 640), lambda u, v: Vector((lerp(.085, -.085, u), pc + lerp(-.054, .054, v), pzz - .0035 + lerp(-.0115, .0115, v))), 1, 1)
    for s, m in ((1, bl), (-1, br)): rod(black, (s * .05, tyy - .07, tb + .015), (s * .115, tyy - .068, tb + .01), .006); box(m, s * .137, tyy - .068, tb + .008, .056, .032, .042, .012)
    grid(plastic, 18, 8, lambda u, v: Vector((lerp(.066, -.066, v), RR + (RR + .045) * sin(lerp(.95, 2.0, u)) - .02 * abs(2 * v - 1) ** 3, RZ + (RR + .045) * cos(lerp(.95, 2.0, u)))), thick=.004, angle=60)
    if com:
        # crash bar in front, guard for a saree on the left
        for s in (-1, 1): tube(chrome, bends([(s * .03, .60, hz + .015), (s * .20, .585, hz + .05), (s * .265, .50, hz + .045), (s * .245, .345, hz + .01), (s * .04, .30, ez + .165)], .06, 5), .0115, 10)
        gx_ = sx + .062; a, b, c, d = (gx_, .30, RZ + .20), (gx_, .30, RZ - .13), (gx_ - .02, .63, RZ - .10), (gx_ - .02, .63, RZ + .24)
        tube(chrome, bends([a, b, c, d, a], .05), .0055, 8); 
        for i in range(1, 9): rod(chrome, Vector(a).lerp(Vector(b), i / 9), Vector(d).lerp(Vector(c), i / 9), .0026, 5)
        tube(chrome, bends([(gx_ - .02, .63, RZ + .10), (.13, .665, RZ + .14)], .02), .006, 6); lathe(black, [(0, 0), (.032, 0), (.040, .02), (.040, .035), (.0, .04)], (.09, .56, hz + .10), 'z', 20)
    if spo:
        # full fairing: nose, bubble, side panels, belly
        ny, nz = .83, hz + .27
        def face(u, v):
            x = 2 * u - 1; y = lerp(.700, .955, v); w = lerp(.060, .172, step(0, .55, v)) * lerp(1, .82, step(.7, 1, v)); back = .035 + .30 * abs(x) ** 2.2; return Vector((x * w, y - .02 * abs(x) ** 3 * (1 - v), nz + .035 * sin(pi * min(1, v * 1.15)) - back * lerp(.62, .9, v) - .13 * v ** 2.2))
        grid(paint, 40, 22, face, thick=.004, angle=55)
        def bub(u, v): q = face(lerp(.10, .90, u), 1); x = 2 * u - 1; return Vector((q.x * lerp(1, .62, v), q.y + .135 * v * (1 - .25 * x * x), q.z - .155 * v ** 1.1 - .02 * x * x * v))
        grid(glass, 26, 10, bub, angle=80); tube(black, [bub(i / 26, 0) for i in range(27)], .004, 6); tube(black, [bub(0, i / 10) for i in range(11)] + [bub(i / 20, 1) for i in range(21)] + [bub(1, 1 - i / 10) for i in range(11)], .0028, 5)
        for s, m in ((1, bl), (-1, br)):
            f = lambda u, v, o: face(.5 + s * lerp(.12, .42, u), lerp(.36, .36 + .20, v) + .16 * u) + Vector((s * o * .35, 0, o))
            grid(black, 14, 6, (lambda u, v: f(u, v, .002)) if s > 0 else (lambda u, v: f(1 - u, v, .002)), angle=70); 
            grid(head, 10, 3, (lambda u, v: f(lerp(.10, .84, u), lerp(.25, .62, v), .005)) if s > 0 else (lambda u, v: f(lerp(.84, .10, u), lerp(.25, .62, v), .005)), angle=70)
            tube(head, [f(i / 12, .94, .005) for i in range(13)], .0035, 6); grid(lens, 14, 6, (lambda u, v: f(u, v, .010)) if s > 0 else (lambda u, v: f(1 - u, v, .010)), angle=80)
            side_ = net([[(s * x, y, z) for x, y, z in row_] for row_ in (
                [(.150, .905, .515), (.172, .880, .40), (.180, .842, .26), (.172, .805, .10), (.150, .780, -.02)],
                [(.140, .825, .580), (.186, .808, .43), (.204, .770, .27), (.194, .725, .10), (.164, .705, -.05)],
                [(.108, .745, .595), (.170, .722, .42), (.200, .668, .27), (.190, .615, .11), (.160, .605, -.04)],
                [(.088, .700, .565), (.138, .632, .36), (.184, .542, .25), (.182, .492, .12), (.158, .482, .00)],
                [(.078, .660, .520), (.112, .522, .31), (.166, .402, .225), (.172, .362, .11), (.158, .352, -.02)],
                [(.072, .632, .490), (.094, .422, .28), (.138, .274, .20), (.150, .244, .08), (.136, .242, -.09)],
                [(.050, .612, .470), (.060, .362, .27), (.050, .197, .19), (.050, .176, .05), (.040, .190, -.14)])])
            A = (lambda u, v: side_(u, 1 - v)) if s > 0 else (lambda u, v: side_(1 - u, 1 - v)); O = lifted(A, .0045); X = lambda u: u if s > 0 else 1 - u
            grid(paint, 32, 30, lambda u, v: A(u, lerp(.36, 1, v)), thick=.005, angle=60); grid(accent, 32, 16, lambda u, v: A(u, lerp(0, .36, v)), thick=.005, angle=60)
            tube(black, [O(i / 30, .36) for i in range(31)], .0035, 6)
            # vents behind the wheel, a stripe, the name
            for i in range(3): grid(black, 10, 4, lambda u, v: O(X(lerp(.52 + i * .13, .60 + i * .13, u if s > 0 else 1 - u) + .06 * (1 - v)), lerp(.45, .60 - .02 * i, v)), angle=70)
            grid(accent, 24, 2, lambda u, v: O(X(lerp(.05, .97, u if s > 0 else 1 - u)), lerp(.665, .685, v)), angle=70)
            decal(signs, (0, 1220, 1400, 1470), lambda u, v: lifted(A, .0065)(X(lerp(.30, .92, u) if s > 0 else lerp(.92, .30, u)), lerp(.715, .90, v)), 26, 8)
            # mirrors on the nose
            q = face(.5 + s * .36, .97); mt = q + Vector((s * .13, .115, -.05)); tube(black, curve([q, q + Vector((s * .05, .07, 0)), mt], 6), .0065, 6, flat=1.8); c = mt + Vector((s * .045, .012, 0))
            grid(paint, 20, 6, lambda u, v: c + Vector((.066 * spow(cos(2 * pi * u), .7) * sin(v * pi / 2) * -1, .034 * spow(sin(2 * pi * u), .7) * sin(v * pi / 2), .030 * cos(v * pi / 2))), angle=70); grid(mirror, 20, 1, lambda u, v: c + Vector((.062 * spow(cos(2 * pi * u), .7) * v, .031 * spow(sin(2 * pi * u), .7) * v, -.001)))
            a = side_(.16, .30); rod(black, a, a + Vector((s * .045, 0, 0)), .006); box(m, *(a + Vector((s * .062, 0, 0))), .050, .026, .046, .010)
        c = Vector((0, .928, hz + .035)); M2 = Matrix.Translation(c) @ Matrix.Rotation(-.85, 4, 'X'); n0 = len(PARTS); box(black, 0, -.02, 0, .165, .040, .085, .014); PARTS[n0]['v'] = [M2 @ q for q in PARTS[n0]['v']]
        decal(signs, (1420, 680, 2020, 1010), lambda u, v: M2 @ Vector((lerp(.066, -.066, u), .004, lerp(-.034, .034, v))), 1, 1); spot('Lamp', 0, ny, nz + .02)
    spot('Seat', 0, sy, sz); spot('Pillion', 0, sy + (.03 if com else .06), sz - .30)

fast = '--fast' in sys.argv
assemble(rays=16 if fast else 44, dust=('8d7657', .0, .45, .5)); save(KIND)
pics = [a for a in sys.argv[2:] if not a.startswith('--')]
if pics: look(pics[0] + KIND + '-', [('front', (1.75, 1.15, 2.0), (0, .56, .05), 50), ('side', (-3.3, .8, .0), (0, .56, -.03), 52), ('rear', (1.9, 1.15, -1.9), (0, .56, -.05), 50), ('cab', (.0, 1.45, -.55), (0, .85, .35), 28)], samples=24 if fast else 64, size=(900, 640))
