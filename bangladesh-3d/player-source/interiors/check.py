"""Read packed asset metadata and verify the names linked by fittings.js."""
import json,struct,re
from pathlib import Path
d=Path(__file__).parent
f=(d/'Workshop.glb').open('rb')
magic,version,size,length,kind=struct.unpack('<4sIII4s',f.read(20))
assert (magic,version,kind)==(b'glTF',2,b'JSON')
a=json.loads(f.read(length));assert size==(d/'Workshop.glb').stat().st_size
names=[a['nodes'][i]['name'] for i in a['scenes'][0]['nodes']]
assert len(names)==len(set(names))==32
assert not set(re.findall(r'add\("([A-Za-z]+)"',(d/'fittings.js').read_text()))-set(names)
assert {'Thumb','Finger'}<={n.get('name') for n in a['nodes']}
assert 'EXT_meshopt_compression' in a['extensionsRequired']
def count(i):
 node=a['nodes'][i]
 triangles=sum(count(c) for c in node.get('children',[]))
 if 'mesh' in node:
  for p in a['meshes'][node['mesh']]['primitives']:
   assert {'NORMAL','TEXCOORD_0','POSITION'}<=p['attributes'].keys()
   triangles+=a['accessors'][p['indices']]['count']//3
 return triangles
summary={a['nodes'][i]['name']:count(i) for i in a['scenes'][0]['nodes']}
assert all(summary.values())
print(size,'bytes;',len(names),'models;',sum(summary.values()),'triangles across named roots')
(d/'mesh-inventory.json').write_text(json.dumps(summary,indent=2))
