"""The land round the first square kilometre: roads, villages, fields, woods. Shapely 2.
Writes outskirts.json. The old layout.json and parcels.json are read and never changed."""
from shapely.geometry import Point,Polygon,LineString,box
from shapely.ops import unary_union
from shapely.strtree import STRtree
from shapely import prepare
import json,random
from collections import Counter,defaultdict
from math import sin,cos,hypot,atan2,pi,ceil
random.seed(2071)
LIMIT=1000;EDGE=LIMIT-14
L=json.load(open('layout.json'));P=json.load(open('parcels.json'));A=json.load(open('alignments.json'))
def river(z):return 266+41*sin((z-244)*.008)+22*sin(z*.016)+.19*max(0,z-180)
# Same numbers as `hills` in nature.js.
HILLS=[(-50,-770,75,88,17),(115,-790,58,96,15),(-262,-775,74,100,20),(110,-946,64,42,10),(-255,-935,68,50,13)]
ponds=[(-650,185,36,30),(-28,686,38,30),(700,170,31,36),(-618,-672,36,30),(620,-775,112,68)]
bridges=[('o-bridge-n','o-ring-n',-600,4.4),('o-bridge-s','o-ring-s',740,4.4)]
decks={r:(river(z)-29,river(z)+29,z,w,i) for i,r,z,w in bridges}
n,s=decks['o-ring-n'],decks['o-ring-s']
fish=[(round(river(z)-62,1),z) for z in (670,610,550)]
raw=[ # id, width, points passed through
('o-trunk-w',6.6,[(-477,68),(-560,58),(-660,70),(-760,92),(-880,84),(-990,70)]),
('o-trunk-e',6.6,[(486,70),(580,62),(680,80),(780,92),(880,78),(990,66)]),
('o-council-s',5.6,[(-130,482),(-142,580),(-118,660),(-110,740),(-128,850),(-112,990)]),
('o-council-n',5.6,[(-162,-485),(-172,-600),(-158,-700),(-157,-820),(-165,-900),(-150,-990)]),
('o-ring-w',4.4,[(-760,-600),(-775,-420),(-750,-230),(-765,-60),(-760,92),(-740,260),(-770,420),(-745,600),(-720,740)]),
('o-ring-n',4.4,[(-760,-600),(-600,-588),(-425,-605),(-300,-596),(-172,-600),(-60,-606),(60,-600),(130,-600),(n[0]-14,-600),(n[1]+14,-600),(400,-600),(560,-606),(770,-590)]),
('o-ring-s',4.4,[(-720,740),(-560,752),(-400,735),(-250,745),(-110,740),(40,748),(180,740),(s[0]-14,740),(s[1]+14,740),(480,740),(620,752),(750,740)]),
('o-ring-e',4.4,[(770,-590),(760,-420),(778,-250),(755,-90),(780,92),(765,240),(778,330),(790,420),(765,600),(750,740)]),
('o-north-w',5,[(-465,-211),(-560,-222),(-660,-215),(-750,-230)]),
('o-north-e',5,[(468,-240),(560,-262),(660,-250),(778,-250)]),
('o-west-n',4.4,[(-410,-445),(-432,-520),(-425,-605)]),
('o-east-n',4.5,[(419,-453),(412,-540),(400,-600)]),
('o-lane3-n',3.6,[(83,-461),(102,-530),(60,-600)]),
('o-west-s',4.4,[(-447,416),(-540,500),(-640,620),(-720,740)]),
('o-east-s',4.5,[(459,435),(540,520),(640,630),(750,740)]),
('o-south-e',4,[(443,328),(560,345),(680,322),(778,330)]),
('o-dhan',2.8,[(-8,456),(16,550),(50,640),(40,748)]),
('o-tea',3.2,[(60,-600),(40,-680),(39,-790),(37,-880),(-30,-906),(-165,-900)]),
('o-tea-w',2.8,[(-300,-596),(-352,-680),(-358,-800),(-350,-900),(-300,-994)]),
('o-jele',3,[(180,740),*fish]),
('o-w1',3,[(-660,70),(-594,140),(-598,240),(-660,282),(-740,260)]),
('o-w2',3,[(-598,240),(-540,300),(-560,380),(-650,400),(-770,420)]),
('o-w3',2.8,[(-880,84),(-900,220),(-862,330),(-770,420)]),
('o-s1',3,[(-142,580),(-60,606),(50,640)]),
('o-s2',3,[(-250,745),(-262,820),(-195,872),(-128,850)]),
('o-s3',3,[(40,748),(64,830),(0,892),(-128,850)]),
('o-e1',3,[(680,80),(644,130),(645,215),(700,252),(765,240)]),
('o-e2',3,[(780,92),(862,140),(880,240),(778,330)]),
('o-n1',3,[(-600,-588),(-548,-660),(-566,-742),(-660,-752),(-700,-680),(-760,-600)]),
('o-n2',3,[(-775,-420),(-660,-400),(-580,-450),(-600,-588)]),
('o-b1',3,[(560,-606),(462,-690),(470,-800),(540,-890),(690,-890),(778,-800),(770,-590)]),
('o-c1',3,[(480,740),(492,830),(600,872),(620,752)]),
('o-ban',2.4,[(-560,752),(-604,860),(-710,892),(-820,820),(-720,740)]),
]
def smooth(pts,flat=None):
 """Centripetal curve through every point, sampled about every six metres."""
 out=[]
 for i in range(len(pts)-1):
  p=[pts[max(0,i-1)],pts[i],pts[i+1],pts[min(len(pts)-1,i+2)]]
  if i==0:p[0]=(2*p[1][0]-p[2][0],2*p[1][1]-p[2][1])
  if i==len(pts)-2:p[3]=(2*p[2][0]-p[1][0],2*p[2][1]-p[1][1])
  d=hypot(p[2][0]-p[1][0],p[2][1]-p[1][1]);k=ceil(d/6)
  t=[0]
  for a,b in zip(p,p[1:]):t.append(t[-1]+max(.1,hypot(b[0]-a[0],b[1]-a[1]))**.5)
  for j in range(k):
   u=t[1]+(t[2]-t[1])*j/k
   def q(c):
    a=[((t[m+1]-u)*p[m][c]+(u-t[m])*p[m+1][c])/(t[m+1]-t[m]) for m in range(3)]
    b=[((t[m+2]-u)*a[m]+(u-t[m])*a[m+1])/(t[m+2]-t[m]) for m in range(2)]
    return ((t[2]-u)*b[0]+(u-t[1])*b[1])/(t[2]-t[1])
   x,z=q(0),q(1)
   if flat and flat[0]-12<x<flat[1]+12:z=flat[2]   # dead straight over the bridge
   out.append((round(x,2),round(z,2)))
 return out+[tuple(map(float,pts[-1]))]
roads=[dict(id=i,width=w,points=smooth(p,decks.get(i)),material='earth') for i,w,p in raw]
lines={r['id']:LineString(r['points']) for r in roads}
def oval(p,extra):x,z,w,h=p;return Polygon([(x+(w*1.12+extra)*cos(t*pi/18),z+(h*1.12+extra)*sin(t*pi/18)) for t in range(36)])
water=[LineString([(river(z),z) for z in range(-1100,1101,4)]).buffer(29)]+[oval(p,5) for p in ponds]
hills=[Polygon([(x+w*1.02*cos(t*pi/18),z+d*1.02*sin(t*pi/18)) for t in range(36)]) for x,z,w,d,_ in HILLS]
old=box(-500,-500,500,500)
ways=[lines[r['id']].buffer(r['width']/2+.55) for r in roads]
ways+=[LineString(A.get(r['id'],r['points'])).buffer(r['width']/2+.55) for r in L['roads']]
for r in roads:
 for h in hills:assert lines[r['id']].distance(h)>r['width']/2+.4,('road on a hill',r['id'])
 for w,p in zip(water[1:],ponds):assert lines[r['id']].distance(w)>r['width']/2,('road in a pond',r['id'],p)
 cut=lines[r['id']].intersection(water[0]).length
 assert cut==0 or r['id'] in decks,('road in the river',r['id'])
invalid=unary_union([old,*water,*hills,*ways]);prepare(invalid)
sites=[];polys=[];count=Counter()
def at(s,u,v):
 a=s['a'];return [round(s['x']+u*cos(a)+v*sin(a),3),round(s['z']+v*cos(a)-u*sin(a),3)]
def place(kind,w,d,streets,quota,center,label=None,near=0):
 options=[]
 for r in roads:
  if r['id'] not in streets:continue
  line=lines[r['id']]
  for side in (-1,1):
   t=w/2+3
   while t<line.length-w/2-3:
    p,a0,b0=line.interpolate(t),line.interpolate(t-w/2),line.interpolate(t+w/2)
    dx,dz=b0.x-a0.x,b0.y-a0.y;a=atan2(-dz*side,dx*side)
    dep=d/2+r['width']/2+1.5
    x=p.x-sin(a)*dep;z=p.y-cos(a)*dep
    t+=w/2 if quota==1 else w+random.uniform(.7,1.45 if kind=='shop' else 5)
    if max(abs(x),abs(z))>EDGE-14:continue
    s=dict(x=round(x,3),z=round(z,3),a=round(a,6),kind=kind,street=r['id'],w=w,d=d)
    poly=Polygon([at(s,i*w/2,j*d/2) for i,j in [(-1,-1),(-1,1),(1,1),(1,-1)]])
    if invalid.intersects(poly):continue
    s['access']=[at(s,0,d/2),[round(p.x,3),round(p.y,3)]]
    options.append((hypot(x-center[0],z-center[1]),s,poly))
 for score,s,poly in sorted(options,key=lambda o:o[0]):
  if near and score>near:break
  if any(poly.distance(p)<.5 for p in polys):continue
  s['id']='o'+kind+'-'+str(count[kind]);count[kind]+=1;s['variant']=random.randrange(100000)
  if label:s['label']=label
  sites.append(s);polys.append(poly);quota-=1
  if not quota:return
 if quota and not near:raise ValueError((kind,center,quota))
villages=[ # name, icon, centre, streets, shops, homes
('শাপলাডাঙা','🪷',(-680,150),['o-trunk-w','o-ring-w','o-w1','o-w2','o-w3'],10,62),
('পলাশপুর হাট','🛖',(-90,720),['o-council-s','o-ring-s','o-s1','o-s2','o-s3','o-dhan'],16,66),
('সোনাডাঙা','🌻',(745,130),['o-trunk-e','o-ring-e','o-e1','o-e2','o-south-e'],10,54),
('কুসুমপুর','🌺',(-640,-590),['o-ring-n','o-ring-w','o-n1','o-n2'],8,46),
('জেলেপাড়া','🛶',(215,650),['o-jele','o-ring-s'],4,20),
('বিলপাড়া','🦆',(560,-640),['o-ring-n','o-b1','o-ring-e'],4,28),
('চরপাড়া','🏝️',(540,780),['o-c1','o-ring-s','o-east-s'],4,24),
('চা শ্রমিক পাড়া','🍵',(70,-640),['o-ring-n','o-tea','o-lane3-n','o-council-n'],4,14),
]
for name,icon,c,streets,shops,homes in villages:
 place('board',5,1.6,streets,1,c,label=name)
 main=[k for k in streets if 'trunk' in k or 'ring' in k or 'council' in k] or streets
 place('shop',6.6,11,main,shops,c)
for k,c,st in [('masjid',(-690,180),1),('masjid',(-60,760),1),('masjid',(730,190),1),('masjid',(-640,-640),1),('masjid',(560,-660),1),('madrasa',(-150,640),1),('madrasa',(850,150),1),
  ('hall',(-700,60),1),('eidgah',(-20,860),1),('graves',(-250,800),1),('graves',(-880,240),1),('bus',(-790,80),1),('bus',(-110,790),1),('bus',(800,90),1),('stand',(-140,745),1),('stand',(740,90),1),('stand',(-560,-590),1)]:
 b=k in('bus','stand');place(k,13 if b else 22,10 if b else 22,list(lines),1,c)
for name,icon,c,streets,shops,homes in villages:place('home',16,19,streets,homes,c,near=330)
place('home',16,19,['o-west-s','o-east-s','o-north-w','o-north-e','o-trunk-w','o-trunk-e','o-south-e'],34,(0,0),near=700)
place('farm',30,34,['o-north-w','o-north-e','o-west-s','o-east-s','o-ring-w','o-ring-e','o-west-n','o-east-n'],22,(0,0),near=900)
lots=unary_union(polys);prepare(lots)
print('sites',dict(count))
# Paddy in whole 11 x 18 m beds, the widest first, on ground nobody else has.
taken=unary_union([invalid,lots.buffer(3),*[LineString(s['access']).buffer(3) for s in sites]]);prepare(taken)
wood=[(-690,820,150),(-930,-860,110),(900,840,110)]
groves=unary_union([Point(x,z).buffer(r) for x,z,r in wood]);prepare(groves)
fields=[];boxes=[]
spots=[(x,z) for x in range(-EDGE+20,EDGE-20,14) for z in range(-EDGE+20,EDGE-20,14)];random.shuffle(spots)
for (u,v),most in [((12,7),5),((9,6),7),((7,4),8),((5,4),6)]:
 for x,z in spots:
  if not most:break
  b=box(x,z,x+11*u,z+18*v)
  if b.bounds[2]>EDGE-8 or b.bounds[3]>EDGE-8 or taken.intersects(b) or groves.intersects(b) or any(b.distance(q)<(60 if u>8 else 26) for q in boxes):continue
  fields.append([x,z,x+11*u,z+18*v]);boxes.append(b);most-=1
print('fields',len(fields),'ha',round(sum(b.area for b in boxes)/1e4,1))
crops=unary_union([b.buffer(1.5) for b in boxes])
# Trees: [x, z, height, radius, turn], by sort.
closed=unary_union([invalid,lots.buffer(1.5),crops,*[LineString(s['access']).buffer(2.3) for s in sites]]);prepare(closed)
soil=unary_union([old,*water,*ways,lots.buffer(1.5),crops]);prepare(soil)
trees=[];cells=defaultdict(list)
def plant(x,z,h,gap,ground=closed,wide=.58):
 x,z=round(x,1),round(z,1)
 if max(abs(x),abs(z))>EDGE or ground.intersects(Point(x,z)):return
 i,j=int(x//10),int(z//10)
 for a in (-1,0,1):
  for b in (-1,0,1):
   if any((x-u)**2+(z-v)**2<gap*gap for u,v in cells[i+a,j+b]):return
 cells[i,j].append((x,z));trees.append([x,z,round(h,1),round(h*wide,1),round(random.random()*6.28,1)])
R=random.uniform
for s in sites:
 if s['kind']=='home':
  for sign in (-1,1):
   x,z=at(s,sign*6.75,random.choice([-7,6]));cells[int(x//10),int(z//10)].append((x,z));trees.append([round(x,1),round(z,1),round(R(5,10),1),round(R(3,5.5),1),round(R(0,6.28),1)])
 if s['kind'] in('home','shop','masjid','madrasa'):
  for i in range(6):plant(*at(s,R(-11,11),-s['d']/2-R(2,15)),R(7,14),4.3)
for r in roads:
 line=lines[r['id']]
 for j in range(3,int(line.length)-1,8):
  a,b=line.interpolate(j),line.interpolate(j+1);g=random.choice([-1,1])*(r['width']/2+R(2.8,8))
  if abs(a.x)<500 and abs(a.y)<500:continue
  plant(a.x+g*(b.y-a.y),a.y-g*(b.x-a.x),R(6,12),4.3)
for side in (-1,1):
 for z in list(range(-EDGE,-500,5))+list(range(500,EDGE,5)):plant(river(z)+side*R(30,50),z,R(6,15),4.3)
for x,z,r in wood:                                   # the sal forest: tall and close
 for i in range(int(r*r/19)):
  a,d=R(0,6.283),r*R(0,1)**.5;plant(x+d*cos(a),z+d*sin(a),R(9,16),5.2,wide=.42)
for x,z,w,d,h in HILLS:                              # thin shade over the tea
 for i in range(42):
  a,q=R(0,6.283),R(0,.96)**.5;plant(x+q*w*cos(a),z+q*d*sin(a),R(6,10),11,ground=soil,wide=.5)
for p in ponds:
 for i in range(70):
  a=R(0,6.283);plant(p[0]+(p[2]*1.12+R(6,20))*cos(a),p[1]+(p[3]*1.12+R(6,20))*sin(a),R(4,12),4.6)
for i in range(330):                                 # bamboo and fruit thickets in the open
 x,z=R(-EDGE,EDGE),R(-EDGE,EDGE)
 for j in range(random.randint(3,15)):
  a,d=R(0,6.283),R(0,17);plant(x+d*cos(a),z+d*sin(a),R(3,13),4.4)
print('trees',len(trees))
decklist=[dict(id=i,road=r,points=[[round(a,2),z],[round(b,2),z]],width=w) for r,(a,b,z,w,i) in decks.items()]
zones=[[name,*c,icon] for name,icon,c,*_ in villages]+[['চা বাগান',-50,-770,'⛰️'],['শাপলা বিল',620,-775,'💧'],['শালবন',-690,820,'🌲']]
# Somebody on the road in every village.
folk=[]
who=[('01','সালাম','চাষি',1.70),('02','জমিলা','গ্রামবাসী',1.58),('03','মজিদ','রিকশাচালক',1.66),('04','রহিমা','গ্রামবাসী',1.56),('05','শফিক','দিনমজুর',1.69),('06','ইদ্রিস','ব্যাপারী',1.68)]
extra=['জব্বার','হালিমা','কুদ্দুস','সুফিয়া','মতিন','আনোয়ার','লতিফ','রাবেয়া','সেলিম','নূরজাহান','হাশেম','মোতালেব']
for name,icon,c,streets,shops,homes in villages:
 # In front of the shops, along the near side of the road.
 own=[s for s in sites if s['kind']=='shop' and hypot(s['x']-c[0],s['z']-c[1])<260][:9]
 for s in own[1::4][:2]:
  k=len(folk);n,nm,job,h=who[k%6];line=lines[s['street']];t=line.project(Point(s['access'][1]))
  a,b=line.interpolate(max(1,t-6)),line.interpolate(t+6)
  folk.append(dict(id=f'{n}-gram{k}',look=int(n),name=nm if k<6 else extra[k-6] if k-6<len(extra) else nm,role=job,h=h,x=round(a.x,2),z=round(a.y,2),bx=round(b.x,2),bz=round(b.y,2)))
json.dump(dict(roads=roads,bridges=decklist,ponds=ponds,fields=fields,sites=sites,trees=trees,zones=zones,folk=folk),open('outskirts.json','w'),ensure_ascii=False,separators=(',',':'))
