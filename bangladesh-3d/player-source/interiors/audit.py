import json,re,struct,collections,pathlib
P=pathlib.Path
layout=json.load(open('layout.json'))['buildings']
sites=json.load(open('parcels.json'))['sites']
catalog=[s.split() for s in re.findall('^  "([^"]+)",',open('player/goods.js').read().split('].map')[0],re.M)]
assert len(catalog)==18
records=[]
for i,b in enumerate([b for b in layout if b['id'].startswith('shop')]+[b for b in sites if b['kind']=='shop']):
 branch=i>=17
 t=[1,0,3,2,4,5,8,10,9,7,13,12,16,17][(i-17)%14] if branch else i
 records.append(dict(serial=i,site=b['id'],type=t,name=catalog[t][0],position=[b['x'],2,b['z']],yaw=b['a'] if branch else b['rotation']*3.141592653589793/180,branch=branch,goods=[a.split(':')[0] for a in catalog[t][1:]]))
assert len(records)==51
def inspect(p):
 with p.open('rb') as f:
  f.seek(12);size=struct.unpack('<I',f.read(4))[0];f.read(4);a=json.loads(f.read(size))
 return dict(meshes=len(a.get('meshes',[])),joints=[len(x['joints']) for x in a.get('skins',[])],clips=[x.get('name') for x in a.get('animations',[])])
def manifest():
 return {str(p):inspect(p) for folder in ['../villagers','..','player','transport'] for p in sorted(P(folder).glob('*.glb'))}
P('interiors/audit.json').write_text(json.dumps(dict(shops=records,buildings=layout,sites=sites,models=manifest()),ensure_ascii=False,indent=1))
print(collections.Counter(a['name'] for a in records))
