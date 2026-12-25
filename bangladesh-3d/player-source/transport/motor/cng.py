# The three-wheeled auto-rickshaw. bpy: python cng.py [folder for pictures]
from kit import *
paint = mat('Paint', '0b7a3e', .05, .30, coat=1)
black = mat('Black', '14171a', .1, .42)
frame = mat('Frame', '0a6b37', .1, .42)
hood = mat('Hood', '1b211f', 0, .82, two=True)
vinyl = mat('Vinyl', '7a1f1c', 0, .48)
piping = mat('Piping', 'd9c9a0', 0, .55)
tyre_m = mat('Tyre', '1b1b1c', 0, .88)
rubber = mat('Rubber', '191a1b', 0, .78)
steel = mat('Steel', '9ea3a6', .85, .38)
chrome = mat('Chrome', 'd8dcdf', 1, .12)
cage = mat('Cage', 'aeb4b6', .7, .36)
alloy = mat('Alloy', '85898b', .75, .48)
rust = mat('Pipe', '5a4438', .55, .68)
glass = mat('Glass', 'b9cfcb', .1, .05, alpha=.2, two=True)
lens = mat('Lens', 'eef4f5', .1, .05, alpha=.28, two=True)
head = mat('LampHead', 'dfe6e8', .5, .18, glow='fff0cf')
brake = mat('LampBrake', 'a01510', 0, .2, glow='ff2a14', coat=1)
bl = mat('LampBlinkL', 'd9780e', 0, .2, glow='ff8a00', coat=1)
br = mat('LampBlinkR', 'd9780e', 0, .2, glow='ff8a00', coat=1)
signs = mat('Signs', 'ffffff', 0, .5, image='cng.png', two=True)
mirror = mat('Mirror', 'e8eef0', 1, .03)

ROOT = Node('Body')
R, RW = .205, .105
FZ, RZ, TX = 1.05, -.95, .555

# ---- the shell --------------------------------------------------------------------
# Plan of the nose and the windscreen at height v: how wide, how far forward.
def nose(u, v, out=0):
    """u -1..1 round the front from right to left, v 0 floor .. 1 sill of the screen."""
    a = u * pi / 2; w = lerp(.475, .535, v); front = lerp(1.07, .895, v ** 1.15); back = .56 - .02 * v
    e = lerp(.78, .62, v); belly = .035 * sin(pi * v)
    y0 = .325 + .20 * exp(-(u / .34) ** 4)
    return Vector((spow(sin(a), e) * (w + out + belly * .3), lerp(y0, 1.035, v), back + (front - back + belly + out) * spow(cos(a), e)))
def screen(u, v, out=0):
    a = u * pi / 2; w = lerp(.535, .515, v); front = lerp(.895, .655, v); back = lerp(.54, .40, v); e = .40
    return Vector((spow(sin(a), e) * (w + out), lerp(1.035, 1.555, v), back + (front - back + out) * spow(cos(a), .62)))
even = lambda u: math.asin(max(-1, min(1, spow(u * 2 - 1, 1.35)))) / (pi / 2)
with into(ROOT):
    grid(paint, 64, 30, lambda u, v: nose(even(1 - u), v), thick=.006, angle=60)
    # pressed ridges, seams and beading of the front sheet
    for v in (.30,): tube(paint, [nose(even(i / 48), v, .002) for i in range(49)], .006, 6)
    tube(black, [nose(even(i / 60), 0, .002) for i in range(61)], .009, 6)
    tube(paint, [nose(even(i / 60), .985, .006) for i in range(61)], .015, 8)
    for s in (-1, 1): tube(frame, [nose(s, i / 10) for i in range(11)], .014, 8)
    # badge and number plate
    c = nose(0, .93, .012); lathe(chrome, [(0, .006), (.026, .005), (.030, 0)], (0, c.y, c.z), 'z', 24, rot=(-.22, 0, 0))
    # headlamp in its bowl
    hy, hz = .815, 1.0
    lathe(paint, [(.055, -.12), (.098, -.07), (.112, -.01), (.114, .018)], (0, hy, hz), 'z', 40)
    lathe(chrome, [(.114, .012), (.118, .022), (.114, .036), (.101, .040), (.097, .032)], (0, hy, hz), 'z', 40)
    lathe(chrome, [(.098, .030), (.082, -.004), (.052, -.030), (.02, -.042), (0, -.044)], (0, hy, hz), 'z', 36)
    lathe(head, [(0, .004), (.013, .0), (.017, -.012), (.014, -.04)], (0, hy, hz), 'z', 16)
    lathe(lens, [(.099, .033), (.075, .047), (.04, .055), (0, .058)], (0, hy, hz), 'z', 36)
    for i in range(9): rod(lens, (-.08 + i * .02, hy - sqrt(max(0, .09 ** 2 - (-.08 + i * .02) ** 2)), hz + .044), (-.08 + i * .02, hy + sqrt(max(0, .09 ** 2 - (-.08 + i * .02) ** 2)), hz + .044), .0016, 4)
    for s, m in ((1, bl), (-1, br)):
        a = nose(s * .60, .66, .0); n = (nose(s * .60, .66, .02) - a).normalized(); yaw = atan2(n.x, n.z)
        box(black, a.x + n.x * .012, a.y, a.z + n.z * .012, .098, .062, .03, .010, rot=(0, yaw, 0)); box(m, a.x + n.x * .028, a.y, a.z + n.z * .028, .084, .048, .024, .010, rot=(0, yaw, 0))
    decal(signs, (0, 0, 1000, 480), lambda u, v: (lerp(-.17, .17, u), .555 + .15 * v, nose(0, .1).z + .034 - .012 * v), 1, 1)
    box(black, 0, .63, nose(0, .1).z + .012, .355, .165, .024, .006, rot=(-.08, 0, 0))
    # windscreen, its rubber, the posts and the wiper
    grid(glass, 40, 6, lambda u, v: screen(even(1 - u), .03 + .94 * v, -.004), angle=80)
    edge = [screen(even(i / 48), .02) for i in range(49)] + [screen(1, i / 10) for i in range(1, 10)] + [screen(even(1 - i / 48), .98) for i in range(49)] + [screen(-1, 1 - i / 10) for i in range(1, 10)]
    tube(rubber, edge, .0125, 6, closed=True)
    for s in (-1, 1):
        tube(frame, [screen(s * .985, i / 8, .008) for i in range(0, 9)], .0145, 8)
        q = [screen(s * .52, i / 6, .004) for i in range(7)]; tube(rubber, q, .008, 6)
    tube(black, [(.02, 1.045, .915), (.06, 1.09, .902), (.17, 1.36, .786)], .005, 6); tube(rubber, [(.04, 1.24, .842), (.17, 1.36, .792), (.29, 1.475, .72)], .006, 6)
    lathe(black, [(.018, 0), (.018, .03), (0, .034)], (.02, 1.04, .905), 'z', 14)
    # inside of the nose: dash, shelf, meter box, dial
    box(black, 0, .955, .82, .58, .03, .14, .012); box(black, 0, .80, .90, .50, .28, .03, .012)
    box(mat('Meter', 'c9a227', 0, .5), .37, 1.035, .75, .19, .13, .11, .014)
    decal(signs, (640, 1120, 1340, 1420), lambda u, v: (lerp(.445, .295, u), 1.03 + .055 * v, .694), 1, 1); decal(signs, (1360, 1120, 2020, 1420), lambda u, v: (lerp(.425, .315, u), .985 + .035 * v, .694), 1, 1)

    # ---- floor, sills, bulkhead -----------------------------------------------------------
    half = lambda z: lerp(.60, .475, step(-.05, .62, z))
    grid(black, 2, 20, lambda u, v: ((2 * u - 1) * -half(lerp(-.62, .98, v)) * (1 if v < .85 else sqrt(max(0, 1 - ((v - .85) / .15) ** 2)) * .98 + .02), .335, lerp(-.62, .98, v)), thick=.03, angle=30)
    for i in range(17): box(rubber, 0, .338, -.30 + i * .052, half(-.30 + i * .052) * 1.82, .006, .018, .002, 1)
    for s in (-1, 1):
        tube(paint, [(s * half(z) , .325, z) for z in np.linspace(-.62, .60, 16)], .030, 8, flat=1.35)
        tube(chrome, [(s * (half(z) + .027), .335, z) for z in np.linspace(-.5, .52, 14)], .006, 6)
    # ---- rear body: one sheet round from door to door ------------------------------------------
    W, ZB, ZR = .625, -.60, -1.285
    def shell(u, v, out=0):
        """u -1 (right door) .. 1 (left door) round the back, v up."""
        t = u * 3; k = .10  # corner radius share
        L = (ZB - ZR)
        # side runs, rounded corner, back
        if abs(t) > 1.0:
            q = (abs(t) - 1) / 2; x, z = W, lerp(ZR + .13, ZB, q)
        else:
            a = abs(t); 
            if a > .74: c = (a - .74) / .26 * pi / 2; x, z = W - .13 + .13 * sin(c), ZR + .13 - .13 * cos(c)
            else: x, z = (W - .13) * a / .74, ZR
        n = 1 if t >= 0 else -1; bulge = .022 * sin(pi * min(1, v * 1.05)) - .03 * v ** 3
        dx, dz = (1, 0) if abs(t) > 1 else ((0, -1) if abs(t) <= .74 else (sin((abs(t) - .74) / .26 * pi / 2), -cos((abs(t) - .74) / .26 * pi / 2)))
        low = .345
        if abs(t) > 1:
            d = .285 ** 2 - (z - RZ) ** 2
            if d > 0: low = max(low, .20 + sqrt(d))
        else: low = lerp(.345, .40, 1 if abs(t) < .74 else 1 - (abs(t) - .74) / .26)
        y = lerp(low, .955, v)
        return Vector((n * (x + dx * (bulge + out)), y, z + dz * (bulge + out)))
    grid(paint, 96, 12, lambda u, v: shell(1 - 2 * u, v), thick=.006, angle=50)
    tube(black, [shell(lerp(-1, 1, i / 126), 0, .004) for i in range(127)], .011, 6)
    tube(chrome, [shell(lerp(-1, 1, i / 126), 1, .008) for i in range(127)], .009, 6)
    tube(paint, [shell(lerp(-1, 1, i / 126), .62, .002) for i in range(127)], .006, 6)
    # flared arches and mud flaps
    for s in (-1, 1):
        A = [(s * (W + .022), .20 + .285 * sin(a), RZ + .285 * cos(a)) for a in np.linspace(.5, pi - .5, 22)]
        tube(paint, A, .021, 8)
        grid(black, 20, 3, lambda u, v: (s * lerp(.40, .625, v), .20 + .28 * sin(lerp(.2, pi - .2, u)), RZ + .28 * cos(lerp(.2, pi - .2, u))), thick=-.004)
        box(rubber, s * .545, .245, RZ - .295, .20, .19, .008, .003)
    # the back: engine door with louvres, lamps, plate, words
    zb = ZR - .024
    grid(paint, 10, 8, lambda u, v: (lerp(-.335, .335, u), lerp(.44, .775, v), zb - .008 - .006 * (sin(pi * u) * sin(pi * v)) ** .3), angle=60)
    tube(black, bends([(-.34, .435, zb - .004), (.34, .435, zb - .004), (.34, .78, zb - .004), (-.34, .78, zb - .004), (-.34, .436, zb - .004)], .03), .005, 6)
    for i in range(7):
        for s in (-1, 1): grid(paint, 8, 4, lambda u, v: (s * .17 + lerp(-.13, .13, u), .475 + i * .0235 + .015 * v, zb - .013 - .013 * sin(pi * v) ** .5 * min(1, 6 * u, 6 * (1 - u))), angle=80)
    for s in (-1, 1): box(black, s * .17, .546, zb - .006, .275, .170, .012, .004)
    lathe(chrome, [(.016, 0), (.016, -.016), (0, -.019)], (0, .75, zb - .012), 'z', 16)
    for s in (-1, 1): box(steel, s * .28, .787, zb - .008, .055, .022, .012, .004)
    for s, m in ((1, bl), (-1, br)):
        box(black, s * .435, .70, zb - .012, .135, .20, .034, .014); box(brake, s * .435, .733, zb - .030, .115, .105, .026, .010); box(m, s * .435, .637, zb - .030, .115, .058, .026, .010)
        lathe(brake, [(0, -.008), (.026, -.006), (.03, 0)], (s * .43, .50, zb - .008), 'z', 18)
    decal(signs, (0, 512, 2048, 712), lambda u, v: shell(lerp(.215, -.215, u) , .80 + .165 * v, .004), 8, 2)
    box(black, 0, .37, zb - .035, .46, .012, .02, .003); decal(signs, (0, 0, 1000, 480), lambda u, v: (lerp(-.15, .15, 1 - u) * 1, .335 + .144 * v, zb - .046), 1, 1); box(black, 0, .407, zb - .040, .315, .152, .008, .006)
    tube(black, bends([(-.60, .33, ZR + .12), (-.60, .33, ZR - .055), (.60, .33, ZR - .055), (.60, .33, ZR + .12)], .09, 6), .019, 10)
    for s in (-1, 1): rod(black, (s * .36, .33, ZR - .055), (s * .36, .37, ZR + .06), .012, 8)
    for s in (-1, 1): decal(signs, (0, 920, 1300, 1090), lambda u, v: shell(s * (lerp(.92, .40, u) if s > 0 else lerp(.40, .92, u)) , .74 + .20 * v, .004), 12, 2)

    # ---- frame tubes: posts, roof hoops --------------------------------------------------------------
    TOP = 1.53
    for s in (-1, 1):
        tube(frame, bends([(s * .60, .33, -.05), (s * .605, .95, -.05), (s * .585, TOP, -.05)], .2, 6), .0145, 8)
        tube(frame, bends([(s * .615, .94, -.60), (s * .592, TOP, -.60)], .2, 6), .0135, 8)
        tube(frame, [(s * .51, 1.548, .42), (s * .55, 1.545, .20), (s * .578, TOP, -.05), (s * .582, TOP, -.60), (s * .575, TOP - .04, -1.10)], .0135, 8)
        rod(frame, (s * .60, .955, -.60), (s * .605, .955, -.05), .010, 6)
    for z, w, y in ((.40, .51, 1.548), (-.05, .578, TOP), (-.60, .582, TOP), (-1.10, .575, 1.49)): tube(frame, [(w * a, y + .085 * (1 - abs(a) ** 2.6), z) for a in np.linspace(-1, 1, 17)], .012, 6)

    # ---- hood ----------------------------------------------------------------------------------------------
    P = curve([(1.548, .725), (1.610, .60), (1.668, .28), (1.692, -.15), (1.690, -.62), (1.655, -1.0), (1.565, -1.215), (1.40, -1.285), (1.16, -1.305), (.965, -1.30)], 8); n = len(P)
    def canvas(u, v, lift=0):
        t = v * (n - 1); i = min(int(t), n - 2); q = P[i].lerp(P[i + 1], t - i); d = (P[min(n - 1, i + 1)] - P[max(0, i - 1)] if i else P[1] - P[0]).normalized(); N = Vector((-d.y, d.x)) # outward (y,z)
        N = Vector((-d.y, d.x)) if -d.y > 0 or d.x < 0 and d.y < 0 else N
        a = 2 * u - 1; z = q.y; w = lerp(.622, .55, step(-.1, .6, z)); drop = .125 * lerp(1, .30, step(.05, .60, z)) * (1 - (1 - abs(a) ** 3.4) ** .55) + .02 * a * a
        sag = .010 * (sin(pi * ((z + .05) / .55)) ** 2) * (1 - abs(a) ** 6) if z > -1.05 else 0
        f = 1 - .02 * abs(a) ** 8; out = Vector((0, 1, 0)) if t < 0 else Vector((0, max(0, 1 - (max(0, -z - .95) / .35)), 0)); back = max(0, min(1, (-z - 1.0) / .28))
        down = Vector((0, -(1 - back), back)); rip = .0022 * sin(z * 70) * abs(a) ** 6
        return Vector((-a * w * f, q.x, z)) + down * (drop + sag - lift) + Vector((rip, 0, 0))
    grid(hood, 32, 50, lambda u, v: canvas(u, v), thick=.005, angle=70)
    for v in (.02, .985): tube(hood, [canvas(i / 40, v, .003) for i in range(41)], .0085, 6)
    for z_ in (.23, .40, .58): tube(hood, [canvas(i / 40, z_, .003) for i in range(41)], .0045, 5)
    for e in (.004, .996): tube(hood, [canvas(e, i / 50, .002) for i in range(46)], .0075, 6)
    # side cloths behind the doors, with rolled seams
    for s in (-1, 1):
        def side(u, v): 
            z = lerp(-.615, -1.165 + .05 * step(.7, 1, v), u); return Vector((s * (lerp(.624, .606, v) + .010 * sin(pi * v) * sin(pi * u) + .003 * sin(u * 25 + v * 4)), lerp(.955, 1.562 - .035 * step(.5, 1, u), v), z))
        grid(hood, 14, 10, side if s < 0 else (lambda u, v: side(1 - u, v)), thick=.004, angle=70)
        tube(hood, [side(0, i / 10) for i in range(11)], .008, 6)
        for i in range(6): lathe(steel, [(.008, 0), (.007, s * .004), (0, s * .005)][::s], side(.05 + i * .17, .035) + Vector((s * .004, 0, 0)), 'x', 10)
    # rear window of clear plastic
    tube(piping, bends([(-.28, 1.13, -1.315), (.28, 1.13, -1.315), (.28, 1.36, -1.305), (-.28, 1.36, -1.305), (-.28, 1.131, -1.315)], .04), .0055, 6)
    grid(mat('Window', '6d7f7c', .1, .12), 6, 4, lambda u, v: (lerp(-.275, .275, 1 - u), lerp(1.135, 1.355, v), -1.314 + .01 * v))
    decal(signs, (0, 730, 2048, 900), lambda u, v: (lerp(-.33, .33, 1 - u), lerp(1.005, 1.06, v), -1.317), 4, 1)

    # ---- grilles --------------------------------------------------------------------------------------------------
    def gate(a, b, c, d, nx, ny, lock=0):
        tube(cage, bends([a, b, c, d, a], .035), .0085, 8); weave(cage, (a, b, c, d), nx, ny, .0030)
        m = (Vector(a) + Vector(d)) / 2; n_ = (Vector(b) + Vector(c)) / 2; rod(cage, m, n_, .0065, 6)
    for s in (-1, 1):
        gate((s * .612, .40, -.565), (s * .612, .40, -.085), (s * .585, 1.505, -.085), (s * .59, 1.505, -.565), 9, 21)
        box(steel, s * .622, .95, -.105, .018, .055, .03, .004); rod(steel, (s * .628, .95, -.15), (s * .628, .95, -.06), .005, 6)
        for y in (.6, 1.35): lathe(steel, [(0, -.03), (.009, -.03), (.009, .03), (0, .03)], (s * .607, y, -.585), 'y', 10)
    # bulkhead between driver and passengers: panel below, grille above
    box(paint, 0, .60, -.05, 1.16, .52, .018, .006); gate((-.585, .88, -.05), (.585, .88, -.05), (.565, 1.52, -.05), (-.565, 1.52, -.05), 21, 12)
    # ---- seats -------------------------------------------------------------------------------------------------------------
    def cushion(x, y, z, w, h, d, tilt=0, ribs=0, back=False):
        M = Matrix.Translation((x, y, z)) @ Euler((tilt, 0, 0)).to_matrix().to_4x4()
        def top(u, v, e=1):
            a, b = 2 * u - 1, 2 * v - 1; k = (1 - abs(a) ** 7) ** .3 * (1 - abs(b) ** 5) ** .35
            return Vector((a * w / 2, (h * .5) * k + h * .12 * k - (.007 * abs(cos(pi * ribs * u)) ** 14 if ribs else 0) * k, -b * d / 2))
        grid(vinyl, 30, 10, lambda u, v: M @ top(u, v)); grid(vinyl, 20, 5, lambda u, v: M @ (top(1 - u, v) * 1.0 * Vector((1, 0, 0)).length * 1 if False else Vector((top(1 - u, v).x, -top(1 - u, v).y * .7, top(1 - u, v).z))))
        tube(piping, [M @ Vector(q) for q in bends([(-w / 2, 0, -d / 2), (w / 2, 0, -d / 2), (w / 2, 0, d / 2), (-w / 2, 0, d / 2), (-w / 2, .0, -d / 2 + .001)], .03)], .0055, 6)
    cushion(0, .635, .17, .64, .13, .36, .04, 6); box(paint, 0, .455, .17, .60, .25, .32, .02)
    cushion(0, .86, -.005, .60, .08, .24, 1.45, 6)
    cushion(0, .625, -.80, 1.14, .15, .44, .06, 9); box(paint, 0, .50, -.60, 1.12, .10, .02, .006); cushion(0, .91, -1.10, 1.14, .11, .50, 1.33, 9)
    # gas bottle below the passengers' bench
    lathe(mat('Bottle', '6f7577', .3, .5), [(0, -.40), (.05, -.395), (.09, -.36), (.105, -.30), (.105, .30), (.09, .36), (.05, .395), (0, .40)], (0, .455, -.76), 'x', 20)
    # ---- engine, axle and exhaust behind and below ---------------------------------------------------------------------------------
    box(alloy, 0, .36, -1.02, .34, .20, .26, .04); lathe(alloy, [(0, -.14), (.09, -.14), (.105, -.11), (.105, .11), (.09, .14), (0, .14)], (0, .30, -.95), 'x', 24)
    for i in range(8): box(alloy, .05, .40 + i * .016, -1.13, .17, .006, .17, .003, 1)
    for s in (-1, 1):
        rod(steel, (s * .13, .285, RZ), (s * (TX - .06), R, RZ), .014, 10)
        for a, b in ((.15, .275), (.43, .215)): lathe(rubber, [(.02, 0), (.042, s * .012), (.026, s * .025), (.04, s * .037), (.024, s * .05), (.034, s * .06), (.018, s * .07)], (s * a, b, RZ), 'x', 16)
        tube(black, bends([(s * .30, .33, -.60), (s * .46, .22, RZ + .02), (s * .49, R, RZ)], .05), .024, 8, flat=.7)
        # spring and damper
        q = [(s * .44 + .034 * cos(a), .235 + .19 * a / (2 * pi * 6), RZ + .06 + .034 * sin(a)) for a in np.linspace(0, 2 * pi * 6, 84)]; tube(black, q, .006, 5)
        rod(steel, (s * .44, .22, RZ + .06), (s * .44, .45, RZ + .06), .012, 8)
    lathe(rust, [(0, -.19), (.05, -.185), (.058, -.16), (.058, .16), (.05, .185), (0, .19)], (.13, .275, -1.20), 'x', 20); tube(rust, bends([(.0, .36, -1.12), (-.05, .30, -1.18), (-.06, .275, -1.20)], .04), .016, 8); tube(rust, bends([(.29, .275, -1.20), (.36, .27, -1.23), (.38, .26, -1.34)], .04), .014, 8)
    # what he treads on
    box(rubber, -.17, .40, .56, .075, .012, .085, .004, rot=(-.5, 0, 0)); rod(steel, (-.17, .345, .62), (-.17, .395, .57), .008)
    box(rubber, .17, .385, .55, .075, .012, .085, .004, rot=(-.4, 0, 0))
    # mirrors on the screen posts, horn, side rail
    for s in (-1, 1):
        tube(black, bends([(s * .54, 1.10, .57), (s * .64, 1.15, .62), (s * .69, 1.24, .62)], .04), .006, 6)
        lathe(black, [(0, .024), (.05, .018), (.066, .004), (.066, -.006)], (s * .70, 1.29, .62), 'z', 26); lathe(mirror, [(.062, -.004), (0, -.0045)][::-1], (s * .70, 1.29, .62), 'z', 26)
    # places for the driver
    spot('Seat', 0, .70, .16); spot('PegL', .17, .40, .53); spot('PegR', -.17, .42, .52); spot('Lamp', 0, hy, hz + .06); spot('Pillion', .25, .70, -.76)

# ---- steering: column, bar, fork, mudguard -----------------------------------------------------------------------------------
RAKE = -.30
HEAD = Node('Head', ROOT, (0, .62, .86), RAKE)
FORK = Node('Fork', HEAD)
fz = FORK.world.inverted()
def F(x, y, z): return fz @ Vector((x, y, z))
with into(FORK):
    rod(black, (0, -.20, 0), (0, .46, 0), .022, 12)
    # bar with its cowl, as on a scooter
    by = .455
    loft(black, [(-.10, by + .02, .055, .02, -.02, .8, .8), (-.05, by + .02, .115, .042, -.045, .7, .7), (.0, by + .02, .13, .052, -.055, .7, .7), (.055, by + .012, .11, .045, -.05, .7, .7), (.09, by + .005, .05, .02, -.02, .8, .8)], 28, 6)
    decal(signs, (0, 1120, 600, 1720), lambda u, v: (lerp(.052, -.052, 1 - u) * -1, by + .066 + .012 * v, lerp(-.062, .035, v)), 1, 1)
    tube(steel, bends([(-.335, by - .005, -.075), (-.11, by, -.02), (.11, by, -.02), (.335, by - .005, -.075)], .05, 5), .0115, 10)
    for s in (-1, 1):
        d = Vector((s * .225, -.005, -.055)).normalized(); a = Vector((s * .335, by - .005, -.075))
        tube(rubber, [a - d * t for t in np.linspace(-.004, .118, 22)], [.0165 + .0014 * (i % 2) for i in range(22)], 12); lathe(rubber, [(.0, .0), (.02, .0), (.02, .008), (.014, .012)], a - d * .122, 'x', 14)
        # levers
        tube(chrome, bends([(s * .185, by, -.015), (s * .20, by - .004, .035), (s * .345, by - .012, .012)], .025), .0055, 6, flat=.6); box(black, s * .17, by, -.022, .05, .042, .045, .01)
        spot('GripL' if s > 0 else 'GripR', *(a - d * .055))
    # leading arm on one side, wheel in front of the column
    ax = F(0, R, FZ); k = F(.105, .47, .97)
    tube(paint, bends([(0, -.17, 0), k + Vector((-.06, .02, -.03)), k, F(.105, .30, .90)], .05), .024, 10)
    rod(black, F(.105, .30, .90), F(.105, R, FZ), .021, 8)
    q = [F(.085, 0, 0) + Vector((0, 0, 0)) for _ in range(1)]
    lo, hi = F(.105, .235, 1.02), F(.105, .46, .985); ax_ = (hi - lo); e1 = Vector((1, 0, 0)); e2 = ax_.normalized().cross(e1)
    tube(black, [lo + ax_ * (a / (2 * pi * 7)) + e1 * .030 * cos(a) + e2 * .030 * sin(a) for a in np.linspace(0, 2 * pi * 7, 90)], .0055, 5); rod(steel, lo, hi, .012, 8)
    rod(steel, F(-.075, R, FZ), F(.12, R, FZ), .010, 10)
    # deep mudguard
    def guard(u, v):
        a = lerp(-.42, pi * .93, u); w = .083 + .012 * sin(pi * u); c = 2 * v - 1; r = .268 + .012 * u - .10 * max(0, abs(c) - .45) ** 1.5 * 2.2 * (1 + .8 * sin(pi * min(1, max(0, u)))) 
        return F(-w * spow(sin(c * pi / 2), .85), R + r * sin(a), FZ + r * cos(a))
    grid(paint, 40, 18, guard, thick=.004, angle=60); tube(black, [guard(i / 40, 0) for i in range(41)] , .005, 6); tube(black, [guard(i / 40, 1) for i in range(41)], .005, 6)
    tube(chrome, [guard(i / 20 * .55 + .12, .5) + Vector((0, .004, .002)) for i in range(21)], .006, 6)
    for s in (-1, 1): rod(black, F(s * .075, R, FZ), F(s * .083, .40, 1.16), .005)
    WH = ax

def wheel(name, parent, at, s):
    n = Node(name, parent, at)
    if parent is FORK: n.tilt = -RAKE; n.local = Matrix.Translation(Vector(at)) @ Matrix.Rotation(-RAKE, 4, 'X'); n.world = parent.world @ n.local
    with into(n):
        tyre(tyre_m, R, RW, .108, 'rib', 26)
        lathe(steel, [(.112, -.036), (.118, -.040), (.112, -.044), (.100, -.040), (.096, -.022), (.096, .022), (.100, .040), (.112, .044), (.118, .040), (.112, .036)], n=40)
        # pressed steel disc, dished
        for q in (1, -1):
            p = [(.097, .020), (.086, .012), (.070, .018), (.052, .030), (.040, .030), (.040, .038), (.028, .040), (.022, .052), (0, .054)]
            lathe(steel, [(r, h * q) for r, h in (p if q > 0 else p[::-1])], n=40)
            for i in range(4): a = i * pi / 2 + .4; lathe(black, [(.010, .0305 * q), (0, .0308 * q)][::q], (0, .062 * cos(a), .062 * sin(a)), 'x', 10); bolt(steel, .031 * q, .033 * cos(a), .033 * sin(a), .0055, side=q)
        rod(rubber, (.03, .098, 0), (.045, .075, 0), .004)
        lathe(black, [(0, -.045), (.085, -.045), (.085, -.005), (0, -.005)], n=24) if s < 0 else lathe(black, [(0, .005), (.085, .005), (.085, .045), (0, .045)], n=24)
wheel('Front', FORK, WH, 1)
for s, n in ((1, 'RearL'), (-1, 'RearR')): wheel(n, ROOT, (s * TX, R, RZ), -s)

if __name__ == '__main__':
    fast = '--fast' in sys.argv
    assemble(rays=16 if fast else 44); save('cng')
    pics = [a for a in sys.argv[1:] if not a.startswith('--')]
    if pics: look(pics[0] + 'cng-', [('front', (2.3, 1.45, 3.3), (0, .82, .02), 50), ('rear', (-2.2, 1.5, -3.2), (0, .82, -.1), 50), ('side', (4.6, 1.1, 0), (0, .85, -.1), 55), ('cab', (.75, 1.5, -.25), (0, .95, .7), 24)], samples=24 if fast else 64, size=(900, 640))
