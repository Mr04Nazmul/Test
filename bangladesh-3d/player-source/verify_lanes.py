"""Audit exported Blender triangles in game coordinates, including the road crown."""
import json, struct, numpy as np
with open('../lanes.glb','rb') as f:
    f.seek(12)
    n,kind=struct.unpack('<II',f.read(8))
    doc=json.loads(f.read(n))
    f.read(8)
    data=f.read()
def attr(i):
    a=doc['accessors'][i];v=doc['bufferViews'][a['bufferView']]
    count=a['count']*(3 if a['type']=='VEC3' else 1)
    return np.frombuffer(data,{5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']],count,v.get('byteOffset',0)+a.get('byteOffset',0))
expected={r['id'] for r in json.load(open('layout.json'))['roads']}
triangles=0
for node in doc['nodes']:
    if 'mesh' not in node:continue
    expected.remove(node['name'])
    mesh=doc['meshes'][node['mesh']]['primitives'][0]
    pos=attr(mesh['attributes']['POSITION']).reshape(-1,3)
    abc=pos[attr(mesh['indices']).reshape(-1,3)]
    signed=np.cross(abc[:,1]-abc[:,0],abc[:,2]-abc[:,0])[:,1]
    assert np.all(signed>0) or np.all(signed<0), node['name']
    assert np.all(np.isfinite(pos))
    triangles+=len(abc)
assert not expected
print('Road triangles',triangles)
