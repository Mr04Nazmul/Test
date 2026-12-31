"""Leaves, fronds, grass and bamboo of the village (gachpala.webp), put together
from photographs of real ones: ambientCG LeafSet005/013/022/023/024, Foliage001/006/002
and Poly Haven bamboo_wall, all CC0.   python3 gachpala.py <scans dir> <out.webp>"""
import sys, glob, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance
from scipy import ndimage as nd
src, out = sys.argv[1:3]; R = random.Random(7)
def cut(name):
    c = Image.open(glob.glob(f'{src}/leaf/{name}/*Color.png')[0]).convert('RGB'); o = Image.open(glob.glob(f'{src}/leaf/{name}/*Opacity.png')[0]).convert('L')
    a = np.array(o); lab, n = nd.label(a > 90); im = c.copy(); im.putalpha(o); got = []
    for i, s in enumerate(nd.find_objects(lab)):
        h, w = s[0].stop - s[0].start, s[1].stop - s[1].start
        if h * w < 2500: continue
        m = np.array(im.crop((s[1].start, s[0].start, s[1].stop, s[0].stop))); m[..., 3] = np.where(lab[s] == i + 1, m[..., 3], 0)
        got.append(Image.fromarray(m))
    return got
L22, L23, L24, L13, F1, F6, F2 = [cut(n) for n in ('LeafSet022', 'LeafSet023', 'LeafSet024', 'LeafSet013', 'Foliage001', 'Foliage006', 'Foliage002')]
L22 = [l for l in L22 if l.height > 300]; L23 = [l.rotate(90, expand=True) for l in L23]; F6 = [f for f in F6 if f.width < 60]
K = 2
def tint(im, rgb, sat=1.):
    a = im.split()[3]; b = ImageEnhance.Color(im.convert('RGB')).enhance(sat); m = np.array(b, float) * np.array(rgb)
    b = Image.fromarray(np.clip(m, 0, 255).astype('uint8')); b.putalpha(a); return b
def lay(tile, leaf, x, y, ang, length, wide=1., flip=False, tone=1.):
    """The foot of the leaf at x, y; ang 0 points up, clockwise."""
    s = length * K / leaf.height; w = max(2, int(leaf.width * s * wide)); h = max(2, int(leaf.height * s))
    l = leaf.resize((w, h), Image.LANCZOS)
    if flip: l = l.transpose(Image.FLIP_LEFT_RIGHT)
    l = tint(l, (tone,) * 3); c = Image.new('RGBA', (2 * h + 2 * w,) * 2); m = c.width // 2; c.paste(l, (m - w // 2, m - h)); c = c.rotate(-ang, Image.BICUBIC)
    b = c.getbbox(); c = c.crop(b); X, Y = int(x * K + b[0] - m), int(y * K + b[1] - m); cx, cy = max(0, -X), max(0, -Y); c = c.crop((cx, cy, min(c.width, tile.width - X), min(c.height, tile.height - Y))) if X < tile.width and Y < tile.height and cx < c.width and cy < c.height else None
    if c and c.width and c.height: tile.alpha_composite(c, (max(0, X), max(0, Y)))
def tile(w, h): return Image.new('RGBA', (w * K, h * K))
def line(t, pts, col, w): ImageDraw.Draw(t).line([(x * K, y * K) for x, y in pts], fill=col, width=int(w * K), joint='curve')
sheet = Image.new('RGBA', (2048 * K, 1024 * K)); put = lambda t, x, y: sheet.paste(t, (x * K, y * K))
def twigs():  # hanging: from above down, long narrow leaves
    t = tile(256, 1024)
    for i in range(6):
        x = 26 + i * 41; ph = R.random() * 6; f = lambda y: x + 9 * math.sin(y / 190 + ph) * min(1, y / 200); end = 1015 - R.random() * 230
        line(t, [(f(y), y) for y in range(0, int(end), 12)], (112, 104, 58, 255), 2.1)
        y = 4
        while y < end:
            for s in (-1, 1): lay(t, R.choice(L22 + L13[3:5]), f(y), y, s * R.uniform(140, 166), R.uniform(38, 60), .5, s > 0, R.uniform(.62, 1.02))
            y += R.uniform(12, 18)
    return t
def frond():  # the foot below
    t = tile(256, 1024); n = 92
    for i in range(n):
        u = i / n; y = 1000 - 940 * u
        for s in (-1, 1): lay(t, R.choice(F1[:8]), 128, y, s * (62 - 40 * u + R.uniform(-6, 6)), (145 * math.sin(math.pi * min(1, .16 + .8 * u)) ** .7 + 14), .62, s > 0, R.uniform(.95, 1.45))
    line(t, [(128, 1022), (128, 500)], (168, 160, 96, 255), 7); line(t, [(128, 500), (128, 60)], (150, 155, 84, 255), 4); return t
def spray(leaves, n, size, wide, stems, colour=None, reach=235):
    t = tile(512, 512); pts = []
    for k in range(stems):
        a = R.uniform(0, 2 * math.pi); r = R.uniform(.55, 1) * reach; x, y = 256 + r * math.cos(a), 256 + r * math.sin(a)
        line(t, [(256, 256), (x, y)], (96, 80, 52, 255), 2.6); pts += [(256 + (x - 256) * q, 256 + (y - 256) * q, a) for q in [R.uniform(.12, 1) ** .75 for _ in range(n // stems)]]
    R.shuffle(pts)
    for j, (x, y, a) in enumerate(pts):
        l = R.choice(leaves); tone = .5 + .55 * j / len(pts) + R.uniform(-.08, .1)
        lay(t, tint(l, colour, .1) if colour else l, x, y, math.degrees(a) + 90 + R.uniform(-75, 75), size * R.uniform(.75, 1.2), wide, R.random() < .5, tone)
    return t
def tuft():
    t = tile(512, 512)
    for i in range(300):
        k = i / 300; x = 256 + R.gauss(0, 92); x = min(480, max(32, x)); lay(t, R.choice(F6 + F1[:7]), x, 511, (x - 256) * .13 + R.uniform(-20, 20), R.uniform(.3, 1) * (490 - abs(x - 256) * .8), .5, R.random() < .5, .6 + .75 * k)
    return t
def fence():  # split bamboo, two and a half metres of it, uneven above
    t = tile(512, 512); b = Image.open(f'{src}/ph/bamboo_wall_diff.jpg').convert('RGB').resize((1024 * K, 1024 * K)); x = 2
    while x < 500:
        w = R.uniform(9, 15); top = R.uniform(8, 62) if R.random() < .85 else R.uniform(70, 150); sx = R.randrange(0, 900); q = b.crop((int(sx * K), 0, int((sx + w) * K), int(512 * K))).convert('RGBA'); g = R.uniform(.75, 1.25)
        sh = np.array(q, float); u = np.linspace(-1, 1, sh.shape[1])[None, :, None]; grey = sh[..., :3].mean(-1, keepdims=True); sh[..., :3] = np.clip((sh[..., :3] * .45 + grey * np.array([1.02, .95, .78]) * .55) * g * 1.55 * (1 - .5 * u * u), 0, 255)
        q = Image.fromarray(sh.astype('uint8')); q = q.crop((0, int(top * K), q.width, q.height)); c = Image.new('RGBA', t.size); c.paste(q, (int(x * K), int(top * K))); t.alpha_composite(c.rotate(R.uniform(-.9, .9), Image.BICUBIC, center=(x * K, 512 * K))); x += w + R.uniform(.5, 3)
    for y in (128, 372):
        for d, c in ((0, (164, 142, 92, 255)), (4, (118, 98, 58, 255))): line(t, [(0, y + d), (256, y + d + 3), (512, y + d)], c, 7 if not d else 3)
    return t
def kochu():  # taro, a few big hearts on long stalks
    t = tile(512, 512)
    for i, (x, y, a, l) in enumerate([(120, 250, -38, 175), (395, 235, 42, 180), (250, 190, 8, 185), (180, 380, -70, 140), (350, 385, 72, 140), (300, 320, 24, 150)]):
        line(t, [(256, 511), ((x + 256) / 2 + (x - 256) * .1, (y + 511) / 2 - 20), (x, y)], (118, 150, 62, 255), 6); lay(t, L23[i % len(L23)], x, y, 180 + a * -.55 if i < 3 else a + 180 * (a > 0) - 180 * (a < 0) - a * .3, l, 1.12, i % 2 > 0, .82 + .06 * i)
    return t
def flowers():
    t = tile(512, 512); d = ImageDraw.Draw(t)
    for i in range(40): x = 256 + R.gauss(0, 95); lay(t, R.choice(L24 + L22), x, R.uniform(330, 500), R.uniform(-80, 80), R.uniform(60, 105), .8, False, R.uniform(.55, .95))
    for i in range(13):
        x, y = R.uniform(70, 440), R.uniform(60, 330); line(t, [(256 + (x - 256) * .3, 505), (256 + (x - 256) * .8, (y + 420) / 2), (x, y)], (104, 128, 66, 255), 2.5)
        for p in range(6):
            a = p * math.pi / 3 + x; px, py, r = x + 11 * math.cos(a), y + 9 * math.sin(a), 9; v = 255 - R.randrange(26); d.ellipse([(px - r) * K, (py - r * .8) * K, (px + r) * K, (py + r * .8) * K], fill=(v, v, v - 9, 255))
        d.ellipse([(x - 5) * K, (y - 4) * K, (x + 5) * K, (y + 4) * K], fill=(228, 186, 58, 255))
    return t
put(twigs(), 0, 0); put(frond(), 256, 0); put(spray(L22 + L24, 330, 56, .85, 17), 512, 0); put(spray(L24 + L13, 330, 36, .9, 17, (1.85, .92, 1.12)), 512, 512)
put(tuft(), 1024, 0); put(fence(), 1536, 0); put(kochu(), 1024, 512); put(flowers(), 1536, 512)
a = np.array(sheet.resize((2048, 1024), Image.LANCZOS))
# Colour runs on under the edges, or they turn black from afar.
idx = nd.distance_transform_edt(a[..., 3] < 128, return_distances=False, return_indices=True); a[..., :3] = a[..., :3][tuple(idx)]
im = Image.fromarray(a); im.save(out, quality=84, method=6, exact=True, alpha_quality=80)
v = Image.new('RGBA', im.size, (120, 130, 160, 255)); v.alpha_composite(im); v.convert('RGB').save(sys.argv[3]) if len(sys.argv) > 3 else None
