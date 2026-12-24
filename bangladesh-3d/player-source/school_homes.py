"""Homes near the secondary school (স্কুলপাড়া).

The nearest of the first 200 homes was 270 m from the school gate, too far for
children to walk. This adds house plots of the usual size along the roads round
the school, where nothing stands, each with its own gate on the road. Run once
on parcels.json without 'home-220'; parcel-audit.py checks the result."""
import json,math,random
from shapely.geometry import LineString,Polygon,Point,box
from shapely.ops import unary_union
P=json.load(open('parcels.json'));L=json.load(open('layout.json'));A=json.load(open('alignments.json'));plant=json.load(open('planting.json'))
assert not any(s['id']=='home-220' for s in P['sites'])
W,D,GAP=16,19,2.6
wide={r['id']:r['width'] for r in L['roads']};roads={r['id']:LineString(r['points']) for r in L['roads']};bent={r['id']:LineString(A.get(r['id'],r['points'])) for r in L['roads']}
def rect(s,m=0):
 c,v=math.cos(s['a']),math.sin(s['a']);w,d=s['w']/2+m,s['d']/2+m
 return Polygon([(s['x']+c*i+v*j,s['z']+c*j-v*i) for i,j in [(-w,-d),(-w,d),(w,d),(w,-d)]])
taken=[Polygon(b['parcel']).buffer(3) for b in L['buildings']]+[rect(s) for s in P['sites']]
taken+=[Polygon([(x+(w+4)*math.cos(t/16*math.pi),z+(h+4)*math.sin(t/16*math.pi)) for t in range(32)]) for x,z,w,h in L['ponds']]
taken+=[box(*b).buffer(2) for b in L['fields']+L['orchards']]
# Raised ground, and a clear strip in front of the school for the rickshaws.
taken+=[Polygon([(a+(w+3)*math.cos(t/16*math.pi),b+(d+3)*math.sin(t/16*math.pi)) for t in range(32)]) for a,b,w,d in [(-42,-444,65,73),(18,-483,61,80),(26,-407,61,50)]]
taken+=[box(64,-226,146,-206)]
taken=unary_union(taken);made=[];GATE=Point(105,-209)
def river(z):return 266+41*math.sin((z-244)*.008)+22*math.sin(z*.016)
spots=[]
for id in ['north','lane3','school-drive','orchard','office-lane','council']:
 r=roads[id];n=int(r.length/1.5)
 for k in range(n):
  p,q=r.interpolate(k*1.5),r.interpolate(k*1.5+.5);dx,dz=(q.x-p.x)*2,(q.y-p.y)*2
  for side in(1,-1):
   # The house faces the road: its own +z runs to the middle of it.
   fx,fz=-dz*side,dx*side;a=math.atan2(fx,fz);off=wide[id]/2+1+D/2
   s=dict(x=round(p.x-fx*off,3),z=round(p.y-fz*off,3),a=round(a,6),kind='home',street=id,w=W,d=D)
   f=(math.sin(s['a']),math.cos(s['a']));g=[s['x']+f[0]*D/2,s['z']+f[1]*D/2];e=roads[id].interpolate(roads[id].project(Point(*g)))
   s['access']=[[round(v,3) for v in g],[round(e.x,3),round(e.y,3)]]
   spots.append((p.distance(GATE),s))
spots.sort(key=lambda t:t[0])
corridor=unary_union([bent[k].buffer(wide[k]/2+.8) for k in roads]+[roads[k].buffer(wide[k]/2+.8) for k in roads])
for far,s in spots:
 if far>235 or len(made)>=84:break
 q=rect(s);x,z=s['x'],s['z']
 if q.intersects(corridor) or q.intersects(taken) or any(q.distance(rect(o))<GAP for o in made):continue
 if abs(math.dist(s['access'][0],s['access'][1])-(wide[s['street']]/2+1))>.12 or x>river(z)-34 or abs(x)>480:continue
 # The gate must open on this road and not across another plot.
 if any(LineString(s['access']).intersects(rect(o)) for o in made):continue
 made.append(s)
rnd=random.Random(1971);n0=220
for i,s in enumerate(made):s['id']='home-%d'%(n0+i);s['variant']=rnd.randrange(1000,60000)
# Trees: those of the plots move to the corners of the yard, as at the other
# homes; whatever is left over in the way of a house or its gate is not planted.
corners=[(-6.8,-7.2),(6.8,6.2),(-6.8,6.2),(6.8,-7.2)]
blocks=[(s,rect(s,.9).union(LineString([(s['x'],s['z']),s['access'][1]]).buffer(1.7))) for s in made];used={}
from shapely.strtree import STRtree
index=STRtree([b for _,b in blocks])
def hit(x,z):
 h=index.query(Point(x,z),predicate='intersects');return made[int(h[0])] if len(h) else None
def corner(s):
 k=used.get(s['id'],0)
 if k>=len(corners):return None
 used[s['id']]=k+1;u,v=corners[k];c,w=math.cos(s['a']),math.sin(s['a']);return [round(s['x']+c*u+w*v,3),round(s['z']+c*v-w*u,3)]
moved=dropped=0
for t in plant:
 x,z=P['moved'].get(t['id'],[t['x'],t['z']]);s=hit(x,z)
 if s:
  c=corner(s);assert c,'no corner left';P['moved'][t['id']]=c;moved+=1
keep=[]
for t in P['trees']:
 s=hit(t['x'],t['z'])
 if s:
  c=corner(s) if t['radius']<6.5 and used.get(s['id'],0)<3 else None
  if not c:dropped+=1;continue
  t['x'],t['z']=c;moved+=1
 keep.append(t)
P['trees']=keep;P['sites']+=made
json.dump(P,open('parcels.json','w'),ensure_ascii=False)
print(len(made),'homes;',moved,'trees moved into the yards,',dropped,'left out')
