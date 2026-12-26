# Tools for building the motor vehicles. Everything is written in the game's own
# measure: metres, X to the left of the driver, Y up, Z forward.
import bpy, bmesh, math, os, sys
import numpy as np
from mathutils import Vector, Matrix, Euler
from mathutils.bvhtree import BVHTree
from math import sin, cos, pi, sqrt, exp, atan2, hypot, radians

HERE = os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True)
lerp = lambda a, b, t: a + (b - a) * t
def step(a, b, x):
    t = min(1, max(0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)
def spow(x, e): return math.copysign(abs(x) ** e, x)

# ---- materials ---------------------------------------------------------------
MATS, SOFT = {}, {}
def mat(name, h, metal=0, rough=.5, coat=0, alpha=1, glow=None, two=False, image=None, soft=0, normal=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    t = m.node_tree; p = t.nodes['Principled BSDF']; i = p.inputs
    i['Base Color'].default_value = [(a / 255) ** 2.2 for a in bytes.fromhex(h)] + [1]
    i['Metallic'].default_value = metal; i['Roughness'].default_value = rough
    if coat: i['Coat Weight'].default_value = coat; i['Coat Roughness'].default_value = .06
    if alpha < 1: i['Alpha'].default_value = alpha; m.surface_render_method = 'BLENDED'
    if glow: i['Emission Color'].default_value = [(a / 255) ** 2.2 for a in bytes.fromhex(glow)] + [1]; i['Emission Strength'].default_value = 0
    if image:
        n = t.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(os.path.join(HERE, image), check_existing=True)
        t.links.new(n.outputs['Color'], i['Base Color'])
        if image.endswith('.png'): t.links.new(n.outputs['Alpha'], i['Alpha']); m.surface_render_method = 'DITHERED'
    if normal:
        n = t.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(os.path.join(HERE, normal), check_existing=True); n.image.colorspace_settings.name = 'Non-Color'
        q = t.nodes.new('ShaderNodeNormalMap'); t.links.new(n.outputs['Color'], q.inputs['Color']); t.links.new(q.outputs['Normal'], i['Normal'])
    m.use_backface_culling = not two
    MATS[name] = m; return m

# ---- nodes and parts -----------------------------------------------------------
NODES, PARTS = {}, []
class Node:
    def __init__(s, name, parent=None, at=(0, 0, 0), tilt=0):
        """`at` in the parent's own frame, `tilt` a turn about X in radians."""
        s.name, s.parent, s.at, s.tilt = name, parent, at, tilt
        s.local = Matrix.Translation(Vector(at)) @ Matrix.Rotation(tilt, 4, 'X')
        s.world = (parent.world if parent else Matrix.Identity(4)) @ s.local
        NODES[name] = s
CUR = [None]
class into:
    def __init__(s, node): s.n = node
    def __enter__(s): s.o = CUR[0]; CUR[0] = s.n; return s.n
    def __exit__(s, *a): CUR[0] = s.o
def emit(m, v, f, uv=None, angle=40, frame=None):
    v = [Vector(p) for p in v]
    if frame is not None: v = [frame @ p for p in v]
    PARTS.append(dict(node=CUR[0], mat=m, v=v, f=[tuple(q) for q in f], uv=uv, angle=angle))
def spot(name, x, y, z, parent=None):
    n = Node(name, parent or CUR[0], (x, y, z)); n.empty = True; return n

# ---- shapes ----------------------------------------------------------------------
def box(m, x, y, z, w, h, d, r=.0, seg=2, rot=None, taper=None):
    """Box with rounded edges. `taper`: how much narrower and shorter the top is."""
    b = bmesh.new(); bmesh.ops.create_cube(b, size=1)
    for q in b.verts:
        k = (1, 1) if not taper or q.co.y < 0 else taper
        q.co = Vector((q.co.x * w * k[0], q.co.y * h, q.co.z * d * k[1]))
    if r: bmesh.ops.bevel(b, geom=b.edges[:], offset=min(r, .49 * min(w, h, d)), segments=seg, profile=.5, affect='EDGES')
    M = Matrix.Translation((x, y, z)) @ (Euler(rot, 'YXZ').to_matrix().to_4x4() if rot else Matrix.Identity(4))
    b.verts.ensure_lookup_table(); b.verts.index_update()
    emit(m, [M @ q.co for q in b.verts], [[q.index for q in f.verts] for f in b.faces], angle=50 if r else 20); b.free()
def curve(p, n, closed=False):
    """Points along a smooth line through p."""
    p = [Vector(a) for a in p]; k = len(p); out = []
    if k == 2 and not closed: return [p[0].lerp(p[1], i / n) for i in range(n + 1)]
    segs = k if closed else k - 1
    for i in range(segs):
        a, b, c, d = (p[(i - 1) % k], p[i], p[(i + 1) % k], p[(i + 2) % k]) if closed else (p[max(0, i - 1)], p[i], p[i + 1], p[min(k - 1, i + 2)])
        for j in range(n):
            t = j / n
            out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    if not closed: out.append(p[-1])
    return out
def bends(p, r=.03, n=4):
    """A bent tube's centre line: straight runs with round corners."""
    p = [Vector(a) for a in p]; out = [p[0]]
    for a, b, c in zip(p, p[1:], p[2:]):
        k = min(r, (a - b).length * .48, (c - b).length * .48); s, e = b + (a - b).normalized() * k, b + (c - b).normalized() * k
        out += [s.lerp(b, i / n).lerp(b.lerp(e, i / n), i / n) for i in range(n + 1)]
    return out + [p[-1]]
def tube(m, p, r, n=8, closed=False, cap=True, flat=1, up=None):
    """Tube along points. r is a number or one per point; flat squashes it."""
    p = [Vector(a) for a in p]; k = len(p); R = r if hasattr(r, '__len__') else [r] * k
    T = []
    for i in range(k):
        a, b = (p[(i - 1) % k], p[(i + 1) % k]) if closed else (p[max(0, i - 1)], p[min(k - 1, i + 1)]); T.append((b - a).normalized())
    u = Vector(up) if up else (Vector((0, 1, 0)) if abs(T[0].y) < .9 else Vector((0, 0, 1)))
    u = (u - T[0] * u.dot(T[0])).normalized(); v = []; f = []
    for i in range(k):
        if i:
            q = T[i - 1].rotation_difference(T[i]); u = q @ u; u = (u - T[i] * u.dot(T[i])).normalized()
        w = T[i].cross(u)
        for j in range(n):
            a = 2 * pi * j / n; v.append(p[i] + (w * cos(a) + u * sin(a) * flat) * R[i])
    for i in range(k if closed else k - 1):
        for j in range(n):
            a, b = i * n + j, i * n + (j + 1) % n; c, d = ((i + 1) % k) * n + (j + 1) % n, ((i + 1) % k) * n + j; f.append((a, b, c, d))
    if cap and not closed: f.append(tuple(range(n))[::-1]); f.append(tuple((k - 1) * n + j for j in range(n)))
    emit(m, v, f, angle=50)
def rod(m, a, b, r, n=6): tube(m, [a, b], r, n)
AXES = {'x': lambda r, a, h: (h, r * cos(a), r * sin(a)), 'y': lambda r, a, h: (r * sin(a), h, r * cos(a)), 'z': lambda r, a, h: (r * cos(a), r * sin(a), h)}
def lathe(m, prof, at=(0, 0, 0), axis='x', n=32, a0=0, a1=2 * pi, rot=None, angle=35):
    """Turned shape. prof: [(radius, along the axis)...]"""
    full = abs(a1 - a0 - 2 * pi) < 1e-6; k = len(prof); cols = n if full else n + 1
    M = Matrix.Translation(at) @ (Euler(rot, 'YXZ').to_matrix().to_4x4() if rot else Matrix.Identity(4))
    v = [M @ Vector(AXES[axis](r, a0 + (a1 - a0) * i / n, h)) for i in range(cols) for r, h in prof]; f = []
    for i in range(n):
        for j in range(k - 1):
            a, b = i * k + j, ((i + 1) % cols) * k + j
            q = [a, b, b + 1, a + 1]
            if prof[j][0] == 0: q = [a, b + 1, a + 1]
            elif prof[j + 1][0] == 0: q = [a, b, a + 1]
            f.append(q)
    emit(m, v, f, angle=angle)
def grid(m, nu, nv, fn, thick=0, uv=None, angle=40, wrap=False, frame=None):
    """Surface fn(u,v), u and v from 0 to 1. `thick` gives it a second side."""
    P = [[Vector(fn(i / nu, j / nv)) for j in range(nv + 1)] for i in range(nu + 1)]
    v = [p for r in P for p in r]; f = []; W = nv + 1
    for i in range(nu):
        for j in range(nv): f.append((i * W + j, (i + 1) * W + j, (i + 1) * W + j + 1, i * W + j + 1))
    U = [(uv(i / nu, j / nv) if uv else (i / nu, j / nv)) for i in range(nu + 1) for j in range(nv + 1)]
    if thick:
        N = [Vector() for _ in v]
        for q in f:
            c = (v[q[2]] - v[q[0]]).cross(v[q[3]] - v[q[1]])
            for a in q: N[a] += c
        o = len(v); v = v + [p - n.normalized() * thick if n.length > 1e-12 else p.copy() for p, n in zip(v, N)]; U = U + U
        g = [tuple(a + o for a in q[::-1]) for q in f]
        rim = [i * W for i in range(nu + 1)], [i * W + nv for i in range(nu + 1)][::-1], [j for j in range(W)][::-1], [nu * W + j for j in range(W)]
        for e in rim:
            for a, b in zip(e, e[1:]): g.append((b, a, a + o, b + o))
        f = f + g
    emit(m, v, f, uv=U, angle=angle, frame=frame)
def loft(m, secs, n=24, k=6, axis='z', cap=True, angle=40):
    """Skin over cross sections (z, y centre, half width, up, down, e_top, e_bottom[, x])
    along Z, smoothed between them."""
    S = np.array([list(s) + [0] * (8 - len(s)) for s in secs], float); t = np.arange(len(S))
    from_t = np.linspace(0, len(S) - 1, (len(S) - 1) * k + 1)
    # monotone cubic
    D = np.diff(S, axis=0); M = np.zeros_like(S); M[0], M[-1] = D[0], D[-1]
    for i in range(1, len(S) - 1):
        a, b = D[i - 1], D[i]; M[i] = np.where(a * b > 0, 2 * a * b / np.where(a + b == 0, 1, a + b), 0)
    v, f = [], []
    for q in from_t:
        i = min(int(q), len(S) - 2); x = q - i; y = 1 - x
        s = S[i] * (1 + 2 * x) * y * y + S[i + 1] * (3 - 2 * x) * x * x + x * y * (M[i] * y - M[i + 1] * x)
        for j in range(n):
            a = 2 * pi * j / n; c, d = cos(a), sin(a); e = s[5] if d >= 0 else s[6]
            v.append((s[7] + s[2] * spow(c, e), s[1] + (s[3] if d >= 0 else abs(s[4])) * spow(d, e), s[0]))
    K = len(from_t); flip = secs[-1][0] > secs[0][0]
    for i in range(K - 1):
        for j in range(n):
            q = (i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j); f.append(q if flip else q[::-1])
    if cap:
        a, b = tuple(range(n)), tuple((K - 1) * n + j for j in range(n)); f += [a[::-1], b] if flip else [a, b[::-1]]
    emit(m, v, f, angle=angle)
def net(rows):
    """A smooth surface through a lattice of points; gives fn(u along a row, v down the rows)."""
    Q = [[Vector(p) for p in r] for r in rows]
    def cr(p, t):
        n = len(p) - 1; i = min(int(t * n), n - 1); x = t * n - i; b, c = p[i], p[i + 1]; a = p[i - 1] if i else b * 2 - c; d = p[i + 2] if i + 2 <= n else c * 2 - b
        return .5 * ((2 * b) + (c - a) * x + (2 * a - 5 * b + 4 * c - d) * x * x + (3 * b - a - 3 * c + d) * x ** 3)
    return lambda u, v: cr([cr(r, u) for r in Q], v)
def lifted(fn, d):
    """The same surface, d further out along its normal."""
    def g(u, v):
        e = 1e-3; a, b = max(0, u - e), min(1, u + e); c, f = max(0, v - e), min(1, v + e)
        return fn(u, v) + (fn(b, v) - fn(a, v)).cross(fn(u, f) - fn(u, c)).normalized() * d
    return g
def plate(m, pts, x0, x1, r=0, axis='x', seg=1):
    """An outline [(z,y)...] cut from sheet between x0 and x1."""
    b = bmesh.new(); vs = [b.verts.new({'x': (x0, y, z), 'y': (z, x0, y), 'z': (z, y, x0)}[axis]) for z, y in pts]; f = b.faces.new(vs)
    e = bmesh.ops.extrude_face_region(b, geom=[f]); d = {'x': (x1 - x0, 0, 0), 'y': (0, x1 - x0, 0), 'z': (0, 0, x1 - x0)}[axis]
    bmesh.ops.translate(b, verts=[q for q in e['geom'] if isinstance(q, bmesh.types.BMVert)], vec=d)
    bmesh.ops.recalc_face_normals(b, faces=b.faces[:])
    if r: bmesh.ops.bevel(b, geom=b.edges[:], offset=r, segments=seg, affect='EDGES')
    b.verts.index_update(); emit(m, [q.co.copy() for q in b.verts], [[q.index for q in g.verts] for g in b.faces], angle=35); b.free()
def bolt(m, x, y, z, r=.006, axis='x', h=.005, side=1):
    lathe(m, [(r, 0), (r, h * side), (0, h * side)] if side > 0 else [(0, h * side), (r, h * side), (r, 0)], (x, y, z), axis, 6, angle=20)
def decal(m, cell, fn, nu=6, nv=2, lift=0):
    """A picture from the sheet of signs laid on fn(u,v); cell=(x0,y0,x1,y1) in pixels of 2048."""
    x0, y0, x1, y1 = [c / 2048 for c in cell]
    grid(m, nu, nv, fn, uv=lambda u, v: (lerp(x0, x1, u), 1 - lerp(y1, y0, v)))
def weave(m, corners, nx, ny, r=.0035):
    """A grille of rods between four corners (lower a, lower b, upper b, upper a)."""
    a, b, c, d = [Vector(p) for p in corners]
    for i in range(1, nx): rod(m, a.lerp(b, i / nx), d.lerp(c, i / nx), r, 4)
    for i in range(1, ny): rod(m, a.lerp(d, i / ny), b.lerp(c, i / ny), r, 4)

def tyre(m, R, w, rim, tread='road', n=64, x=0):
    """Tyre about the X axis at the node's own middle, with grooves cut in its tread."""
    h = w / 2; H = R - rim; prof = []
    for i in range(23):
        a = lerp(-1.22, 1.22, i / 22) * pi / 1.22 * .5 * 1.12
        prof.append((rim + H * (.46 + .54 * spow(cos(a), .62) if abs(a) < pi / 2 else .46 - .5 * (abs(a) - pi / 2)), h * spow(sin(max(-pi / 2, min(pi / 2, a))), .86) * (1 if abs(a) < pi / 2 else 1 - 1.1 * (abs(a) - pi / 2))))
    prof = [(rim - .004, -h * .7)] + prof + [(rim - .004, h * .7)]
    k = len(prof); v = []; f = []
    N = n * 3
    for i in range(N):
        a = 2 * pi * i / N
        for j, (r, s) in enumerate(prof):
            t = abs(s) / h; g = 0
            if r > R - H * .36:
                if tread == 'road': g = .0045 * ((i + (j if s > 0 else -j)) % 9 < 2 and .12 < t < .93) + .004 * (t < .10)
                elif tread == 'rib': g = .004 * (j % 4 == 0) + .003 * (i % 6 < 1 and t > .7)
                elif tread == 'block': g = .009 * (((i + (3 if j % 6 < 3 else 0)) % 6 < 2) or j % 3 == 0)
                g *= step(R - H * .36, R - H * .2, r)
            v.append((x + s, (r - g) * cos(a), (r - g) * sin(a)))
    for i in range(N):
        for j in range(k - 1):
            a, b = i * k + j, ((i + 1) % N) * k + j; f.append((a, b, b + 1, a + 1))
    emit(m, v, f, angle=32)

# ---- shading into the vertices, and out of the door -----------------------------------
def assemble(shade=True, dust=('8d7657', .0, .55, .5), rays=40, reach=.45, floor=True):
    """One object per node, its parts by material. The light that reaches each corner and
    the dust that has settled on it go into the vertex colours."""
    rng = np.random.default_rng(3); allv, allf = [], []
    for p in PARTS:
        W = p['node'].world if p['node'] else Matrix.Identity(4); o = len(allv); p['w'] = [W @ q for q in p['v']]; allv += p['w']
        if MATSOF(p['mat']) not in ('Glass', 'Lens', 'Signs'): allf += [tuple(a + o for a in q) for q in p['f']]
    if floor: o = len(allv); allv += [Vector(q) for q in [(-6, 0, -6), (-6, 0, 6), (6, 0, 6), (6, 0, -6)]]; allf.append((o, o + 1, o + 2, o + 3))
    tree = BVHTree.FromPolygons(allv, allf) if shade else None
    d = rng.normal(size=(rays, 3)); d /= np.linalg.norm(d, axis=1)[:, None]; dirs = [Vector(q) for q in d]
    tint = np.array([(a / 255) ** 2.2 for a in bytes.fromhex(dust[0])]); objs = {}
    empties = {}
    for name, n in NODES.items():
        o = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(o); empties[name] = o
    C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))  # Y up to Z up
    Ci = C.inverted()
    for name, n in NODES.items():
        o = empties[name]
        if n.parent: o.parent = empties[n.parent.name]
        o.matrix_local = C @ n.local @ Ci
    groups = {}
    for p in PARTS: groups.setdefault((p['node'].name if p['node'] else None, p['mat'].name), []).append(p)
    tris = 0
    for (node, mname), ps in groups.items():
        m = MATS[mname]; v, f, uv, w, ang = [], [], [], [], []
        for p in ps:
            o = len(v); v += p['v']; w += p['w']; f += [tuple(a + o for a in q) for q in p['f']]
            uv += p['uv'] or [(q.x * 2 + q.z * 2, q.y * 2) for q in p['v']]; ang += [p['angle']] * len(p['f'])
        d = bpy.data.meshes.new(f'{node}_{mname}'); d.from_pydata([C @ q for q in v], [], f); d.materials.append(m)
        for q in d.polygons: q.use_smooth = True
        # sharp where the surface breaks
        bm = bmesh.new(); bm.from_mesh(d); bm.faces.ensure_lookup_table()
        for e in bm.edges:
            if len(e.link_faces) == 2:
                a, b = e.link_faces
                if a.calc_area() < 1e-12 or b.calc_area() < 1e-12: continue
                e.smooth = a.normal.angle(b.normal, 0) < radians(ang[a.index])
        bm.to_mesh(d); bm.free()
        L = d.uv_layers.new(name='UVMap'); idx = np.zeros(len(d.loops), int); d.loops.foreach_get('vertex_index', idx)
        L.data.foreach_set('uv', np.array(uv, float)[idx].ravel())
        col = np.ones((len(v), 4))
        clear = mname in ('Glass', 'Lens') or mname.startswith(('Lamp', 'Signs'))
        if shade and not clear:
            N = np.zeros((len(v), 3))
            for q in f:
                c = (w[q[2]] - w[q[0]]).cross(w[q[-1]] - w[q[1]])
                for a in q: N[a] += c
            for i, q in enumerate(w):
                nn = Vector(N[i]);
                if nn.length < 1e-14: continue
                nn.normalize(); s = q + nn * .0035; hit = 0; tot = 0
                for r in dirs:
                    c = r.dot(nn)
                    if c < 0: r = -r; c = -c
                    tot += c; h = tree.ray_cast(s, r, reach)
                    if h[0] is not None: hit += c * (1 - (h[3] / reach) ** .8 * .75)
                ao = 1 - hit / tot; ao = .16 + .84 * ao ** 1.15
                low = 1 - step(dust[1], dust[2], q.y); g = 7.3
                noise = .5 + .5 * sin(q.x * 31 + 3 * sin(q.z * 17)) * sin(q.z * 23 + 2 * sin(q.y * 29))
                k = dust[3] * low * (.35 + .65 * noise) + .10 * max(0, nn.y) * noise + .22 * (1 - ao) * low
                if mname in ('Tyre', 'Rubber'): k *= .55
                base = np.array(m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value[:3])
                want = base * (1 - k) + tint * k; peak = max(1e-4, base.max())
                col[i, :3] = np.clip(want / np.maximum(base, .02 * peak + 1e-3), 0, 1) * ao if base.max() > .25 else ao * (1 - k) + k * .9
        A = d.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER')
        A.data.foreach_set('color', col[idx].astype(np.float32).ravel())
        o = bpy.data.objects.new(f'{node}_{mname}', d); bpy.context.collection.objects.link(o)
        if node: o.parent = empties[node]
        objs[(node, mname)] = o; d.calc_loop_triangles(); tris += len(d.loop_triangles)
        # Vertex colours also in Blender's own render.
        t = m.node_tree
        if not clear and not any(q.type == 'VERTEX_COLOR' for q in t.nodes):
            p = t.nodes['Principled BSDF']; vc = t.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Color'
            mix = t.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 1
            old = p.inputs['Base Color']
            if old.links: t.links.new(old.links[0].from_socket, mix.inputs['A'])
            else: mix.inputs['A'].default_value = old.default_value
            t.links.new(vc.outputs['Color'], mix.inputs['B']); t.links.new(mix.outputs['Result'], old)
    print('triangles', tris); return tris
def MATSOF(m): return m.name
def save(name):
    out = os.path.join(HERE, name + '.glb')
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_yup=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_image_format='AUTO', export_animations=False, export_cameras=False, export_lights=False)
    print(name, os.path.getsize(out) // 1024, 'KB')
def look(out, views, target=(0, .8, 0), size=(960, 640), samples=48, hdr='../../../dawn.hdr'):
    """Pictures for the workshop only."""
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = samples; s.cycles.use_denoising = True; s.cycles.max_bounces = 6
    s.render.resolution_x, s.render.resolution_y = size; s.view_settings.view_transform = 'AgX'; s.render.image_settings.file_format = 'JPEG'; s.render.threads_mode = "AUTO"
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; e = w.node_tree.nodes.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(os.path.join(HERE, hdr)); w.node_tree.links.new(e.outputs[0], w.node_tree.nodes['Background'].inputs[0]); w.node_tree.nodes['Background'].inputs[1].default_value = .9
    bpy.ops.mesh.primitive_plane_add(size=60); g = bpy.context.object; gm = bpy.data.materials.new('ground'); gm.use_nodes = True; gm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.23, .19, .15, 1); g.data.materials.append(gm)
    l = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); l.data.energy = 3.2; l.data.angle = .03; l.rotation_euler = (.75, .25, .6); s.collection.objects.link(l)
    c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(c); s.camera = c
    for name, at, to, lens in views:
        c.location = (at[0], -at[2], at[1]); t = Vector((to[0], -to[2], to[1])); c.rotation_euler = (t - c.location).to_track_quat('-Z', 'Y').to_euler(); c.data.lens = lens
        s.render.filepath = out + name + '.jpg'; bpy.ops.render.render(write_still=True)
