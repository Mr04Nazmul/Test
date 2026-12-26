"""The outer ring of the land, from one kilometre to a kilometre and a half from the
middle. Goes on where outskirts.py ends, with the same rules, and leaves everything
that stands there as it is. Writes outlands.json."""
import outskirts as O
from outskirts import *
LIMIT=1500;O.EDGE=EDGE=LIMIT-14
# Same numbers as `hills` and `wilds` in nature.js.
TEA=[(40,-1118,112,88,20),(-226,-1114,56,86,15),(-424,-1112,88,90,18),(-55,-1365,84,100,22),(-300,-1366,112,98,24)]
WILD=[(1000,-1300,190,165,34),(815,-1345,110,112,19),(1215,-1330,130,130,22)]
ponds=[(900,1366,170,78),(-1010,-1100,120,70),(1105,330,46,36),(-1130,560,44,34)]
bridges=[('o-bridge-n2','p-ring-n',-1240,5),('o-bridge-s2','p-ring-s',1240,5)]
decks={r:(river(z)-29,river(z)+29,z,w,i) for i,r,z,w in bridges}
n,s=decks['p-ring-n'],decks['p-ring-s']
raw=[
('p-trunk-w',6.6,[(-990,70),(-1110,58),(-1250,70),(-1370,84),(-1490,70)]),
('p-trunk-e',6.6,[(990,66),(1110,58),(1250,70),(1370,82),(1490,66)]),
('p-council-s',5.6,[(-112,990),(-104,1110),(-112,1240),(-122,1370),(-112,1490)]),
('p-council-n',5.6,[(-150,-990),(-153,-1110),(-160,-1240),(-164,-1370),(-150,-1490)]),
('p-tea-w',2.8,[(-300,-994),(-308,-1110),(-312,-1240)]),
('p-ring-n',5,[(-1250,-1230),(-1100,-1244),(-920,-1228),(-740,-1242),(-560,-1232),(-312,-1240),(-160,-1240),(40,-1234),(n[0]-14,-1240),(n[1]+14,-1240),(430,-1236),(580,-1190),(740,-1110),(900,-1070),(1080,-1062),(1250,-1080)]),
('p-ring-s',5,[(-1250,1240),(-1090,1226),(-900,1244),(-700,1230),(-500,1246),(-300,1232),(-112,1240),(80,1250),(260,1236),(s[0]-14,1240),(s[1]+14,1240),(680,1240),(860,1226),(1060,1246),(1250,1240)]),
('p-ring-w',5,[(-1250,-1230),(-1264,-1050),(-1240,-850),(-1258,-640),(-1244,-420),(-1262,-180),(-1250,70),(-1238,250),(-1256,430),(-1244,640),(-1262,860),(-1240,1060),(-1250,1240)]),
('p-ring-e',5,[(1250,-1080),(1262,-900),(1240,-740),(1256,-610),(1244,-400),(1260,-160),(1250,70),(1238,250),(1254,430),(1242,640),(1260,860),(1240,1060),(1250,1240)]),
('p-link-nw',4.4,[(-775,-420),(-900,-436),(-1060,-410),(-1244,-420)]),
('p-link-sw',4.4,[(-770,420),(-900,436),(-1070,420),(-1256,430)]),
('p-link-ne',4.4,[(770,-590),(800,-552),(900,-544),(1080,-590),(1256,-610)]),
('p-link-se',4.4,[(790,420),(920,436),(1080,420),(1254,430)]),
('p-link-s',4.4,[(-720,740),(-740,850),(-745,960),(-760,1100),(-700,1230)]),
('p-link-n',4.4,[(690,-890),(720,-1000),(740,-1110)]),
# lanes of the villages
('p-w1',3,[(-1110,58),(-1072,150),(-1100,250),(-1238,250)]),
('p-w2',3,[(-1370,84),(-1410,190),(-1370,300),(-1238,250)]),
('p-w3',3,[(-1262,-180),(-1370,-170),(-1420,-60),(-1370,84)]),
('p-e1',3,[(1110,58),(1080,150),(1130,232),(1238,250)]),
('p-e2',3,[(1370,82),(1412,190),(1370,290),(1238,250)]),
('p-s1',3,[(-300,1232),(-316,1340),(-240,1400),(-122,1370)]),
('p-s2',3,[(-122,1370),(-10,1410),(84,1350),(80,1250)]),
('p-s3',3,[(-300,1232),(-290,1120),(-210,1080),(-104,1110)]),
('p-c1',3,[(680,1240),(690,1130),(600,1070),(524,1120),(s[1]+30,1240)]),
('p-n1',3,[(-1240,-850),(-1130,-800),(-1130,-690),(-1258,-640)]),
('p-n2',3,[(-1240,-850),(-1370,-800),(-1390,-680),(-1258,-640)]),
('p-k1',3,[(1242,640),(1130,690),(1120,810),(1260,860)]),
('p-k2',3,[(1242,640),(1370,700),(1380,810),(1260,860)]),
('p-b1',3,[(-1262,860),(-1380,900),(-1390,1030),(-1240,1060)]),
('p-b2',3,[(-1262,860),(-1130,900),(-1120,1010),(-1240,1060)]),
('p-h1',3,[(1262,-900),(1370,-860),(1380,-760),(1240,-740)]),
('p-h2',3,[(900,-1070),(930,-960),(1080,-930),(1262,-900)]),
('p-t1',3,[(-560,-1232),(-600,-1340),(-520,-1410),(-440,-1390),(-430,-1236)]),
]
roads=[dict(id=i,width=w,points=smooth(p,decks.get(i)),material='earth') for i,w,p in raw]
new={r['id']:LineString(r['points']) for r in roads};O.lines.clear();O.lines.update(new);O.roads[:],before=roads,O.roads[:]
old=box(-1000,-1000,1000,1000)
water=[LineString([(river(z),z) for z in range(-1600,1601,4)]).buffer(29)]+[oval(p,5) for p in ponds]
hills=[Polygon([(x+w*1.02*cos(t*pi/18),z+d*1.02*sin(t*pi/18)) for t in range(36)]) for x,z,w,d,_ in TEA+WILD]
oldsites=[Polygon([at(s,i*s['w']/2,j*s['d']/2) for i,j in [(-1,-1),(-1,1),(1,1),(1,-1)]]) for s in O.sites]
oldfields=[box(*f) for f in O.fields];oldwater=[oval(p,5) for p in O.ponds]
for r in roads:
 l=new[r['id']];w=r['width']/2
 for h in hills:assert l.distance(h)>w+.4,('road on a hill',r['id'],h.centroid)
 for q,p in zip(water[1:]+oldwater,ponds+O.ponds):assert l.distance(q)>w,('road in a pond',r['id'],p)
 for q,p in zip(oldsites,O.sites):assert l.distance(q)>w+.5,('road through a yard',r['id'],p['id'],p['x'],p['z'])
 for q in oldfields:assert l.distance(q)>w+1.5,('road through a field',r['id'],q.bounds)
 assert l.intersection(water[0]).length==0 or r['id'] in decks,('road in the river',r['id'])
# Trees that stood where a road now runs.
clear=unary_union([new[r['id']].buffer(r['width']/2+1.3) for r in roads]);prepare(clear)
cut=[i for i,t in enumerate(O.trees) if clear.intersects(Point(t[0],t[1]))]
ways=[new[r['id']].buffer(r['width']/2+.55) for r in roads]
O.invalid=invalid=unary_union([old,*water,*hills,*ways]);prepare(invalid)
had=len(O.sites);oldtrees=len(O.trees)
villages=[
('রাঙামাটিয়া','🏺',(-1250,120),['p-trunk-w','p-ring-w','p-w1','p-w2','p-w3'],12,56),
('হিজলতলা','🌳',(1250,130),['p-trunk-e','p-ring-e','p-e1','p-e2'],12,50),
('কদমতলী বাজার','🏮',(-120,1270),['p-council-s','p-ring-s','p-s1','p-s2','p-s3'],16,56),
('সোনারচর','⛵',(600,1200),['p-ring-s','p-c1'],6,30),
('বকুলপুর','🌼',(-1250,-740),['p-ring-w','p-n1','p-n2'],8,42),
('কাঞ্চনপুর','🌾',(1250,750),['p-ring-e','p-k1','p-k2'],8,42),
('শিমুলিয়া','🌺',(-1250,960),['p-ring-w','p-b1','p-b2'],8,40),
('পাহাড়তলী','🏕️',(1200,-880),['p-ring-e','p-ring-n','p-h1','p-h2'],8,38),
('সবুজটিলা','🍃',(-500,-1290),['p-ring-n','p-t1','p-council-n'],6,30),
]
for name,icon,c,streets,shops,homes in villages:
 place('board',5,1.6,streets,1,c,label=name)
 main=[k for k in streets if 'trunk' in k or 'ring' in k or 'council' in k] or streets
 place('shop',6.6,11,main,shops,c)
for k,c,st in [('masjid',(-1290,40),1),('masjid',(1290,40),1),('masjid',(-80,1300),1),('masjid',(-1240,-700),1),('masjid',(1260,700),1),('masjid',(-1250,980),1),('masjid',(1200,-860),1),('masjid',(620,1140),1),
  ('madrasa',(-1100,160),1),('madrasa',(1390,190),1),('madrasa',(-240,1390),1),('hall',(1220,60),1),('eidgah',(0,1400),1),('graves',(-1390,200),1),('graves',(1140,820),1),('graves',(-250,1100),1),
  ('bus',(-1200,70),1),('bus',(1200,70),1),('bus',(-110,1200),1),('bus',(-160,-1200),1),('stand',(-1280,80),1),('stand',(1280,80),1),('stand',(-150,1240),1),('stand',(1230,-1070),1)]:
 b=k in('bus','stand');place(k,13 if b else 22,10 if b else 22,list(new),1,c)
for name,icon,c,streets,shops,homes in villages:place('home',16,19,streets,homes,c,near=330)
place('farm',30,34,['p-ring-w','p-ring-e','p-ring-s','p-ring-n','p-link-sw','p-link-se'],20,(0,0),near=2000)
sites=O.sites[had:];lots=unary_union(O.polys);prepare(lots)
print('sites',dict(Counter(s['kind'] for s in sites)))
wood=[(-1385,-1380,100),(1385,1385,95),(-1385,1385,95),(-960,-1390,90),(1400,-420,85),(-1400,-420,85),(1110,1130,85),(-1000,1110,85)]
taken=unary_union([invalid,lots.buffer(3),*[LineString(s['access']).buffer(3) for s in sites]]);prepare(taken)
groves=unary_union([Point(x,z).buffer(r) for x,z,r in wood]);prepare(groves)
fields=[];boxes=[]
spots=[(x,z) for x in range(-EDGE+20,EDGE-20,14) for z in range(-EDGE+20,EDGE-20,14)];random.shuffle(spots)
for (u,v),most in [((12,7),7),((9,6),9),((7,4),8),((5,4),6)]:
 for x,z in spots:
  if not most:break
  b=box(x,z,x+11*u,z+18*v)
  if b.bounds[2]>EDGE-8 or b.bounds[3]>EDGE-8 or taken.intersects(b) or groves.intersects(b) or any(b.distance(q)<(60 if u>8 else 26) for q in boxes):continue
  fields.append([x,z,x+11*u,z+18*v]);boxes.append(b);most-=1
print('fields',len(fields),'ha',round(sum(b.area for b in boxes)/1e4,1))
crops=unary_union([b.buffer(1.5) for b in boxes])
closed=unary_union([invalid,lots.buffer(1.5),crops,*[LineString(s['access']).buffer(2.3) for s in sites]]);prepare(closed)
soil=unary_union([old,*water,*ways,lots.buffer(1.5),crops]);prepare(soil)
def grow(*a,**k):k.setdefault('ground',closed);plant(*a,**k)
for s in sites:
 if s['kind']=='home':
  for sign in (-1,1):
   x,z=at(s,sign*6.75,random.choice([-7,6]));O.cells[int(x//10),int(z//10)].append((x,z));O.trees.append([round(x,1),round(z,1),round(R(5,10),1),round(R(3,5.5),1),round(R(0,6.28),1)])
 if s['kind'] in('home','shop','masjid','madrasa'):
  for i in range(5):grow(*at(s,R(-11,11),-s['d']/2-R(2,15)),R(7,14),4.3)
for r in roads:
 line=new[r['id']]
 for j in range(3,int(line.length)-1,9):
  a,b=line.interpolate(j),line.interpolate(j+1);g=random.choice([-1,1])*(r['width']/2+R(2.8,8));grow(a.x+g*(b.y-a.y),a.y-g*(b.x-a.x),R(6,12),4.3)
for side in (-1,1):
 for z in list(range(-EDGE,-1000,5))+list(range(1000,EDGE,5)):grow(river(z)+side*R(30,50),z,R(6,15),4.3)
for x,z,r in wood:
 for i in range(int(r*r/21)):
  a,d=R(0,6.283),r*R(0,1)**.5;grow(x+d*cos(a),z+d*sin(a),R(9,16),5.2,wide=.42)
for x,z,w,d,h in TEA:
 for i in range(42):
  a,q=R(0,6.283),R(0,.96)**.5;grow(x+q*w*cos(a),z+q*d*sin(a),R(6,10),11,ground=soil,wide=.5)
# The high hills are woods up to near the top, open round the lookout and the way up.
import json as _j
way=LineString(_j.load(open('lookout.json'))['walk']).buffer(3.2)
for x,z,w,d,h in WILD:
 for i in range(int(w*d/34)):
  a,q=R(0,6.283),R(0,1)**.5;X,Z=x+q*w*cos(a),z+q*d*sin(a)
  if hypot(X-1000,Z+1300)>62 and not way.intersects(Point(X,Z)):grow(X,Z,R(8,15),5.6,ground=soil,wide=.45)
for p in ponds:
 for i in range(80):
  a=R(0,6.283);grow(p[0]+(p[2]*1.12+R(6,20))*cos(a),p[1]+(p[3]*1.12+R(6,20))*sin(a),R(4,12),4.6)
for i in range(520):
 x,z=R(-EDGE,EDGE),R(-EDGE,EDGE)
 for j in range(random.randint(3,13)):
  a,d=R(0,6.283),R(0,17);grow(x+d*cos(a),z+d*sin(a),R(3,13),4.4)
trees=O.trees[oldtrees:]
print('trees',len(trees),'cut',len(cut))
zones=[[name,*c,icon] for name,icon,c,*_ in villages]+[['নীলটিলা',1000,-1300,'🏔️'],['হিজল হাওর',900,1366,'🌊'],['পদ্ম বিল',-1010,-1100,'🪷']]
folk=[];names=['কাদের','মরিয়ম','বাবুল','শিউলি','তাহের','গফুর','রমজান','আমেনা','ফারুক','কুলসুম','মনির','হাকিম','জলিল','পারুল','সোহরাব','রোকেয়া','নাসির','বশির']
for name,icon,c,streets,shops,homes in villages:
 own=[s for s in sites if s['kind']=='shop' and hypot(s['x']-c[0],s['z']-c[1])<260][:9]
 for s in own[1::4][:2]:
  k=len(folk);num,_,job,h=who[k%6];line=new[s['street']];t=line.project(Point(s['access'][1]))
  a,b=line.interpolate(max(1,t-6)),line.interpolate(t+6)
  folk.append(dict(id=f'{num}-dur{k}',look=int(num),name=names[k],role=job,h=h,x=round(a.x,2),z=round(a.y,2),bx=round(b.x,2),bz=round(b.y,2)))
print('folk',len(folk))
decklist=[dict(id=i,road=r,points=[[round(a,2),z],[round(b,2),z]],width=w) for r,(a,b,z,w,i) in decks.items()]
json.dump(dict(roads=roads,bridges=decklist,ponds=ponds,fields=fields,sites=sites,trees=trees,zones=zones,folk=folk,cut=cut),open('outlands.json','w'),ensure_ascii=False,separators=(',',':'))
