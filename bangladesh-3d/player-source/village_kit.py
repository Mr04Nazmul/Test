"""Houses and shops of the village, made and shaded in Blender.
   python village_kit.py <out dir> [unit ...]     needs the bpy package"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit_base import *
import kit_shops, kit_homes, time
out = sys.argv[1]; only = sys.argv[2:]
bpy.ops.wm.read_factory_settings(use_empty=True)
units = kit_shops.shops() + kit_shops.small() + kit_homes.homes()
info, made = {}, {}
for u in units:
    info[u.name] = dict(solids=u.solids, marks=u.marks, tris=tris(u))
    if not only or u.name in only: made[u.name] = build(u); print(u.name, tris(u), {k: sum(len(f) - 2 for f in p['f']) for k, p in u.parts.items()}, flush=True)
for n, objs in made.items():
    t = time.time(); near = made.get('ShopTin', []) if n.startswith('Fit') else made.get(kit_homes.SHELL.get(n, ''), [])
    far = n.endswith('Far')
    shade(objs, near, 1.1 if 'Shop' in n or n in kit_homes.SHELL.values() else .5, .85, .26, 12 if far else 24); print('shaded', n, round(time.time() - t, 1), flush=True)
json.dump(info, open(os.path.join(out, 'village-kit.json'), 'w'), separators=(',', ':'))
for o in bpy.data.objects: o.hide_render = False
bpy.ops.export_scene.gltf(filepath=os.path.join(out, 'kit-raw.glb'), export_format='GLB', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_materials='PLACEHOLDER' if False else 'EXPORT', export_animations=False, export_yup=True, export_apply=False)
if not only: bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out, 'Village-kit.blend'), compress=True)
