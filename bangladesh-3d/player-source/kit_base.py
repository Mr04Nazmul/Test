"""Small modelling library for village_kit.py: metres, x right, y up, z towards the street.
Every surface lands in one mesh per material, with texture coordinates in metres."""
import math, random, json, os
import numpy as np
import bpy, bmesh
from mathutils import Matrix, Vector, Euler
sin, cos, pi = math.sin, math.cos, math.pi
CELLS = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'labels.json')))
SCALE = dict(limewash=2.6, clay=2.4, wood=1.5, tin=2.2, plaster=2.6, brick=2.2, bera=1.3, thatch=1.4, cloth=.5)

def rgb(h):
    """sRGB hex to linear."""
    c = [((h >> s) & 255) / 255 for s in (16, 8, 0)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c]

class Unit:
    def __init__(self, name, seed=1):
        self.name, self.parts, self.solids, self.marks = name, {}, [], {}
        self.r = random.Random(seed); self.m = Matrix(); self.stack = []
    def push(self, x=0, y=0, z=0, ry=0, rx=0, rz=0, s=1):
        self.stack.append(self.m)
        self.m = self.m @ Matrix.Translation((x, y, z)) @ Euler((rx, ry, rz), 'YXZ').to_matrix().to_4x4() @ Matrix.Scale(s, 4)
        return self
    def pop(self): self.m = self.stack.pop()
    def at(self, *a, **k):
        u = self
        class C:
            def __enter__(s): u.push(*a, **k); return u
            def __exit__(s, *e): u.pop()
        return C()
    def solid(self, x, y, z, w, h, d, kind='wood', tilt=0):
        p = self.m @ Vector((x, y, z)); e = self.m.to_euler('YXZ')
        self.solids.append([round(v, 3) for v in (*p, w, h, d, e.y)] + [kind] + ([round(tilt, 4)] if tilt else []))
    def mark(self, name, x, y, z, a=0):
        p = self.m @ Vector((x, y, z))
        self.marks.setdefault(name, []).append([round(v, 3) for v in (*p, a)])
    def add(self, mat, color, verts, faces, uvs=None, smooth=False, colors=None):
        """uvs: one per face corner. Without them the face is projected in metres."""
        # Two-sided faces need corners of their own.
        if uvs is None and len({frozenset(f) for f in faces}) < len(faces):
            for f in faces: self.add(mat, color, [verts[i] for i in f], [tuple(range(len(f)))], None, smooth)
            return
        P = self.parts.setdefault(mat, dict(v=[], f=[], uv=[], c=[], s=[]))
        base = len(P['v']); m = self.m
        world = [m @ Vector(v) for v in verts]
        P['v'] += [tuple(v) for v in world]
        col = rgb(color) if isinstance(color, int) else color
        P['c'] += colors if colors else [col] * len(verts)
        k = 1 / SCALE.get(mat, 1); ox, oy = self.r.random() * 5, self.r.random() * 5
        for i, f in enumerate(faces):
            P['f'].append([base + j for j in f]); P['s'].append(smooth)
            if uvs is not None: P['uv'] += uvs[i]
            else:
                a, b, c = (Vector(verts[f[j]]) for j in (0, 1, 2)); n = (b - a).cross(c - a)
                ax = max(range(3), key=lambda t: abs(n[t])); q = [t for t in (0, 1, 2) if t != ax]
                if ax == 1: q = [0, 2]
                elif ax == 0: q = [2, 1]
                P['uv'] += [((verts[j][q[0]]) * k + ox, (verts[j][q[1]]) * k + oy) for j in f]
    # Boxes with a small chamfer; the grain of wood follows the longest side.
    def box(self, mat, color, x, y, z, w, h, d, b=None, rx=0, ry=0, rz=0, solid=None):
        if b is None: b = .006 if mat in ('wood',) else .004 if mat in ('metal', 'paint') else 0
        b = min(b, w * .3, h * .3, d * .3)
        with self.at(x, y, z, ry, rx, rz):
            v, f = [], []
            X, Y, Z = w / 2, h / 2, d / 2
            if b <= .0012:
                v = [(sx * X, sy * Y, sz * Z) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
                f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
            else:
                idx = {}
                for sx in (-1, 1):
                    for sy in (-1, 1):
                        for sz in (-1, 1):
                            for a in range(3):
                                p = [sx * (X - b), sy * (Y - b), sz * (Z - b)]; p[a] += (sx, sy, sz)[a] * b
                                idx[(sx, sy, sz, a)] = len(v); v.append(tuple(p))
                def quad(*ks): f.append(tuple(idx[k] for k in ks))
                for a in range(3):
                    o = [i for i in range(3) if i != a]
                    for s in (-1, 1):
                        ks = []
                        for p, q in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                            t = [0, 0, 0]; t[a] = s; t[o[0]] = p; t[o[1]] = q; ks.append((*t, a))
                        if (s > 0) == (a == 1): ks.reverse()
                        quad(*ks)
                    for p in (-1, 1):
                        for q in (-1, 1):
                            t0 = [0, 0, 0]; t0[a] = -1; t0[o[0]] = p; t0[o[1]] = q
                            t1 = list(t0); t1[a] = 1
                            quad((*t0, o[0]), (*t1, o[0]), (*t1, o[1]), (*t0, o[1]))
                for sx in (-1, 1):
                    for sy in (-1, 1):
                        for sz in (-1, 1): quad((sx, sy, sz, 0), (sx, sy, sz, 1), (sx, sy, sz, 2))
                # outward everywhere
                g = []
                for q in f:
                    a_, b_, c_ = (Vector(v[i]) for i in q[:3]); c = sum((Vector(v[i]) for i in q), Vector()) / len(q)
                    g.append(q if (b_ - a_).cross(c_ - a_).dot(c) > 0 else q[::-1])
                f = g
            long = max(range(3), key=lambda a: (w, h, d)[a]); k = 1 / SCALE.get(mat, 1)
            ox, oy = self.r.random() * 7, self.r.random() * 7; uv = []
            for q in f:
                a_, b_, c_ = (Vector(v[i]) for i in q[:3]); n = (b_ - a_).cross(c_ - a_)
                ax = max(range(3), key=lambda t: abs(n[t])); o = [t for t in range(3) if t != ax]
                V_ = long if long in o else (1 if 1 in o else 2); U = [t for t in o if t != V_][0]
                uv.append([(v[i][U] * k + ox, v[i][V_] * k + oy) for i in q])
            tone = 1 + (self.r.random() - .5) * (.22 if mat == 'wood' else .04)
            self.add(mat, [c * tone for c in rgb(color)] if isinstance(color, int) else color, v, f, uv)
        if solid: self.solid(x, y, z, w, h, d, solid if isinstance(solid, str) else 'wood')
    def surface(self, mat, color, n, m, fn, uv=None, smooth=True, shade=None, flip=False):
        """fn(u,v) -> xyz over an n by m grid."""
        v = [fn(i / n, j / m) for j in range(m + 1) for i in range(n + 1)]
        f, t = [], []
        for j in range(m):
            for i in range(n):
                q = [j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i]
                if flip: q.reverse()
                f.append(q)
                if uv: t.append([uv((k % (n + 1)) / n, (k // (n + 1)) / m) for k in q])
        col = None
        if shade:
            b = rgb(color); col = [[c * shade(i / n, j / m) for c in b] for j in range(m + 1) for i in range(n + 1)]
        self.add(mat, color, v, f, t if uv else None, smooth, col)
    def wall(self, mat, color, p, q, y0, y1, thick=.13, holes=(), seg=.55, inner=None):
        """A wall from p to q (x,z) with rectangular openings (from, to, low, high) along its length."""
        (x0, z0), (x1, z1) = p, q; L = math.hypot(x1 - x0, z1 - z0); a = math.atan2(-(z1 - z0), x1 - x0)
        xs = sorted({0, L, *[h[0] for h in holes], *[h[1] for h in holes]}); ys = sorted({y0, y1, *[h[2] for h in holes], *[h[3] for h in holes]})
        with self.at(x0, 0, z0, a):
            for i in range(len(xs) - 1):
                for j in range(len(ys) - 1):
                    A, B, C, D = xs[i], xs[i + 1], ys[j], ys[j + 1]; cx, cy = (A + B) / 2, (C + D) / 2
                    if any(h[0] < cx < h[1] and h[2] < cy < h[3] for h in holes): continue
                    n, m = max(1, round((B - A) / seg)), max(1, round((D - C) / seg)); k = 1 / SCALE.get(mat, 1)
                    for s in (1, -1):
                        z = s * thick / 2; c = color if s > 0 or inner is None else inner
                        self.surface(mat, c, n, m, lambda u, v: (A + (B - A) * u, C + (D - C) * v, z), lambda u, v: ((A + (B - A) * u + x0 + z0) * k, (C + (D - C) * v) * k), False, flip=s < 0)
                    def edge(fix, lo, hi, across):
                        g = (lambda u, v: (fix, lo + (hi - lo) * u, thick * (v - .5))) if across else (lambda u, v: (lo + (hi - lo) * u, fix, thick * (v - .5)))
                        self.surface(mat, color, max(1, round((hi - lo) / seg)), 1, g, None, False)
                    inside = lambda X, Y: 0 < X < L and y0 < Y < y1 and not any(h[0] < X < h[1] and h[2] < Y < h[3] for h in holes)
                    if not inside(A - .01, cy): edge(A, C, D, True)
                    if not inside(B + .01, cy): edge(B, C, D, True)
                    if not inside(cx, D + .01): edge(D, A, B, False)
                    if not inside(cx, C - .01) and C > y0 + .01: edge(C, A, B, False)
                    self.solid(cx, cy, 0, B - A, D - C, max(thick, .1), 'concrete')
    def ribbed(self, mat, color, o, along, down, pitch=.11, amp=.016, n=2, lap=.86, far=False, flat=False):
        """Corrugated sheet: o corner, `along` across the ribs, `down` along them."""
        o, a, d = Vector(o), Vector(along), Vector(down); L = a.length; N = a.cross(d).normalized()
        cols = 1 if far else round(L / pitch) * 4; k = 1 / SCALE['tin']; b = rgb(color); v, f, uv, c = [], [], [], []
        rnd = self.r; tones = [1 + (rnd.random() - .5) * .22 for _ in range(int(L / lap) + 2)]; m = 1 if far else n
        for j in range(m + 1):
            for i in range(cols + 1):
                u = i / cols; s = u * L; w = 0 if far else amp * sin(2 * pi * s / pitch) + .004 * (int(s / lap) % 2)
                v.append(tuple(o + a * u + d * (j / m) + N * w)); t = tones[int(s / lap)] * (1 if far else 1 + .13 * sin(2 * pi * s / pitch))
                c.append([x * t for x in b])
        for j in range(m):
            for i in range(cols):
                q = [j * (cols + 1) + i, j * (cols + 1) + i + 1, (j + 1) * (cols + 1) + i + 1, (j + 1) * (cols + 1) + i]
                f.append(q); uv.append([((p % (cols + 1)) / cols * L * k, (p // (cols + 1)) / m * d.length * k) for p in q])
        self.add(mat, color, v, f, uv, True, c)
    def lathe(self, mat, color, prof, x=0, y=0, z=0, n=14, s=1, smooth=True, tint=None):
        v, f, uv = [], [], []
        for r_, h in prof:
            for i in range(n): v.append((x + s * r_ * cos(2 * pi * i / n), y + s * h, z + s * r_ * sin(2 * pi * i / n)))
        for j in range(len(prof) - 1):
            for i in range(n):
                k = (i + 1) % n; q = (j * n + i, (j + 1) * n + i, (j + 1) * n + k, j * n + k)
                if prof[j][0] < 1e-5: q = (q[0], q[1], q[2])
                elif prof[j + 1][0] < 1e-5: q = (q[0], q[1], q[3])
                f.append(q); uv.append([((i + (t in (2, 3))) / n, prof[j + (t in (1, 2))][1]) for t in range(len(q))])
        col = None
        if tint: col = [rgb(tint(h)) for r_, h in prof for i in range(n)]
        self.add(mat, color, v, f, uv, smooth, col)
    def cyl(self, mat, color, x, y, z, r_, h, n=12, r2=None, caps=True):
        r2 = r_ if r2 is None else r2
        self.lathe(mat, color, [(r_, 0), (r2, h)], x, y, z, n)
        if caps: self.lathe(mat, color, [(r2, h), (0, h)], x, y, z, n, smooth=False)
    def tube(self, mat, color, pts, r_, n=6, r2=None, caps=False):
        pts = [Vector(p) for p in pts]; v, f, uv = [], [], []; k = 1 / SCALE.get(mat, 1); run = 0
        side = None
        for i, p in enumerate(pts):
            d = (pts[min(i + 1, len(pts) - 1)] - pts[max(0, i - 1)]).normalized()
            if side is None: side = d.orthogonal().normalized()
            side = (side - d * side.dot(d)).normalized(); up = d.cross(side)
            R = r_ if r2 is None else r_ + (r2 - r_) * i / (len(pts) - 1)
            if i: run += (p - pts[i - 1]).length
            for j in range(n):
                a = 2 * pi * j / n; v.append(tuple(p + side * (R * cos(a)) + up * (R * sin(a))))
        L = [0]
        for i in range(1, len(pts)): L.append(L[-1] + (pts[i] - pts[i - 1]).length)
        for i in range(len(pts) - 1):
            for j in range(n):
                q = (i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j); f.append(q)
                uv.append([(j / n * .3, L[i] * k), ((j + 1) / n * .3, L[i] * k), ((j + 1) / n * .3, L[i + 1] * k), (j / n * .3, L[i + 1] * k)])
        if caps:
            for i in (0, len(pts) - 1):
                f.append(tuple(i * n + j for j in range(n))); uv.append([(0, 0)] * n)
        self.add(mat, color, v, f, uv, True)
    def pole(self, a, b, r_, color=0xc2a26a, mat='wood', n=7, knots=0):
        self.tube(mat, color, [a, b], r_, n, r_ * .92, True)
        if knots:
            a, b = Vector(a), Vector(b)
            for i in range(1, knots): 
                p = a.lerp(b, i / knots); d = (b - a).normalized() * .007
                self.tube(mat, 0x8f7443, [p - d, p + d], r_ * 1.1, n)
    def ball(self, mat, color, x, y, z, rx, ry=None, rz=None, n=8, m=6, tilt=0):
        ry, rz = ry or rx, rz or rx
        with self.at(x, y, z, 0, 0, tilt):
            self.surface(mat, color, n, m, lambda u, v: (rx * cos(2 * pi * u) * sin(pi * v), -ry * cos(pi * v), rz * sin(2 * pi * u) * sin(pi * v)), lambda u, v: (u, v), flip=True)
    def label(self, cell, x, y, z, w, h, ry=0, rx=0, rz=0, two=False, puff=0, crop=(0, 0, 1, 1), n=1):
        i = CELLS.index(cell); e = .004; X, Y = i % 8, i // 8; a, b, c, d = crop
        U = lambda u: (X + e * 8 + (a + (c - a) * u) * (1 - e * 16)) / 8; V = lambda v: 1 - (Y + 1 - e * 8 - (b + (d - b) * v) * (1 - e * 16)) / 8
        with self.at(x, y, z, ry, rx, rz):
            for s in ((1, -1) if two else (1,)):
                k = 3 if puff else n
                self.surface('label', 0xffffff, k, k, lambda u, v: (s * (u - .5) * w, (v - .5) * h, s * (puff * (sin(pi * u) * sin(pi * v)) ** .6 + (.0008 if two else 0))), lambda u, v: (U(u), V(v)), bool(puff))
    def pack(self, cell, x, y, z, w, h, d, ry=0, side=0xdddddd):
        """A carton: printed on front and back, plain at the sides."""
        with self.at(x, y + h / 2, z, ry):
            self.label(cell, 0, 0, d / 2, w, h); self.label(cell, 0, 0, -d / 2, w, h, pi)
            X, Y, Z = w / 2, h / 2, d / 2
            v = [(-X, -Y, -Z), (X, -Y, -Z), (X, Y, -Z), (-X, Y, -Z), (-X, -Y, Z), (X, -Y, Z), (X, Y, Z), (-X, Y, Z)]
            self.add('paint', side, v, [(3, 7, 6, 2), (0, 4, 7, 3), (1, 2, 6, 5)])
    def pouch(self, cell, x, y, z, w, h, ry=0, rx=0):
        self.label(cell, x, y + h / 2, z, w, h, ry, rx, two=True, puff=w * .17)

ENGINE_READY = False
def tris(u): return sum(sum(len(f) - 2 for f in p['f']) for p in u.parts.values())

def build(u):
    """One Blender object per material."""
    out = []
    for mat, P in u.parts.items():
        me = bpy.data.meshes.new(f'{u.name}.{mat}')
        # Blender has z up; the exporter turns it back.
        me.from_pydata([(x, -z, y) for x, y, z in P['v']], [], P['f'])
        uv = me.uv_layers.new(name='UVMap'); uv.data.foreach_set('uv', np.array(P['uv'], dtype='f').ravel())
        me.polygons.foreach_set('use_smooth', P['s'])
        c = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
        c.data.foreach_set('color', np.hstack([np.array(P['c'], dtype='f'), np.ones((len(P['c']), 1), 'f')]).ravel())
        me.materials.append(bpy.data.materials.get(mat) or bpy.data.materials.new(mat))
        me.update(); o = bpy.data.objects.new(me.name, me); bpy.context.collection.objects.link(o); out.append(o)
    return out

def shade(objs, around=(), distance=.9, strength=.9, floor=.2, samples=24):
    """Ambient occlusion from Cycles, multiplied into the vertex colours."""
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = samples; sc.cycles.device = 'CPU'
    if not sc.world: sc.world = bpy.data.worlds.new('World')
    sc.world.light_settings.distance = distance
    bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, -.005)); ground = bpy.context.object
    for o in bpy.data.objects: o.hide_render = o not in objs and o not in around and o is not ground
    for o in objs:
        me = o.data; n = len(me.vertices)
        ao = me.color_attributes.new('AO', 'FLOAT_COLOR', 'POINT')
        me.color_attributes.active_color = ao
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
        a = np.empty(n * 4, 'f'); me.color_attributes['AO'].data.foreach_get('color', a); a = a.reshape(-1, 4)[:, :1]
        c = np.empty(n * 4, 'f'); me.color_attributes['Color'].data.foreach_get('color', c); c = c.reshape(-1, 4)
        c[:, :3] *= np.maximum(floor, 1 - strength * (1 - a)); me.color_attributes['Color'].data.foreach_set('color', c.ravel())
        me.color_attributes.remove(me.color_attributes['AO']); me.color_attributes.active_color = me.color_attributes['Color']
        me.color_attributes.render_color_index = 0
    bpy.data.objects.remove(ground)
