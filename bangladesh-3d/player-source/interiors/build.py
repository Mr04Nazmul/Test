"""Original Rupnagar workshop fittings, metres. Blender Z up, front toward -Y."""
import bpy as b, bmesh, math, os
from math import pi,sin,cos
from mathutils import Vector
b.ops.wm.read_factory_settings(use_empty=True)
dest=os.path.dirname(os.path.abspath(__file__))
def mat(name,color,r=.55,m=0):
 a=b.data.materials.new(name);a.use_nodes=True
 p=a.node_tree.nodes.get('Principled BSDF').inputs
 p['Base Color'].default_value=[(v/255)**2.2 for v in bytes.fromhex(color)]+[1]
 p['Metallic'].default_value=m;p['Roughness'].default_value=r
 return a
oak=mat('OiledTimber','935936');dark=mat('Teak','593524');iron=mat('Gunmetal','373d3f',.4,.51)
steel=mat('Steel','c1c7cb',.28,.83);brass=mat('Brass','bb924a',.31,.67)
hide=mat('Leather','702823',.49);ink=mat('Rubber','202020',.71);cream=mat('Ceramic','f0e8d0',.24)
green=mat('Enamel','1f665a',.32,.19);red=mat('Lid','bc3521');tea=mat('Tea','ad5621',.2)
blue=mat('Indigo','284c7a');gold=mat('Cane','c89152');grey=mat('Denim','4b5056')
def group(name,parent=None,pos=(0,0,0)):
 global root
 root=b.data.objects.new(name,None);b.context.collection.objects.link(root)
 root.parent=parent;root.location=pos
 return root
def mesh(m,bm,pos,bevel=0,name='Detail'):
 if bevel:
  bmesh.ops.bevel(bm,geom=list(bm.edges),offset=bevel,segments=3,affect='EDGES')
 bm.normal_update()
 uv=bm.loops.layers.uv.new()
 for f in bm.faces:
  k=max(range(3),key=lambda i:abs(f.normal[i]))
  for l in f.loops:l[uv].uv=[l.vert.co[i]*2 for i in range(3) if i!=k]
 data=b.data.meshes.new(name);bm.to_mesh(data);bm.free()
 o=b.data.objects.new(name,data);o.parent=root;o.location=pos
 b.context.collection.objects.link(o);data.materials.append(m)
 return o
def pad(m,x,y,z,w,d,h,r=.005):
 bm=bmesh.new();bmesh.ops.create_cube(bm,size=1)
 bmesh.ops.scale(bm,vec=(w,d,h),verts=list(bm.verts))
 return mesh(m,bm,(x,y,z),min(r,.47*min(w,d,h)))
def turn(m,x,y,z,profile,n=32):
 bm=bmesh.new();prev=None
 for r,h in profile:
  ring=[bm.verts.new((r*cos(i*2*pi/n),r*sin(i*2*pi/n),h)) for i in range(n)]
  if prev:
   for i in range(n):bm.faces.new((prev[i-1],prev[i],ring[i],ring[i-1])).smooth=True
  else:bm.faces.new(ring[::-1])
  prev=ring
 bm.faces.new(prev)
 return mesh(m,bm,(x,y,z))
def rod(m,a,c,r,n=12):
 d=Vector(c)-Vector(a)
 o=turn(m,*a,[(r,0),(r,d.length)],n);o.rotation_euler=d.to_track_quat('Z','Y').to_euler();return o
def hoop(m,x,y,z,r,t,vertical=False):
 bm=bmesh.new();rows=[]
 for i in range(32):
  a=pi*i/16
  rows.append([bm.verts.new(((r+t*cos(j*pi/4))*cos(a),(r+t*cos(j*pi/4))*sin(a),t*sin(j*pi/4))) for j in range(8)])
 for i in range(32):
  for j in range(8):bm.faces.new((rows[i-1][j-1],rows[i][j-1],rows[i][j],rows[i-1][j])).smooth=True
 o=mesh(m,bm,(x,y,z));o.rotation_euler.x=pi/2 if vertical else 0;return o
group('Chair')
turn(steel,0,0,0,[(.304,0),(.31,.016),(.29,.036),(.14,.069),(.087,.091),(.087,.28),(.067,.29),(.067,.4)])
turn(iron,0,0,.33,[(.12,0),(.18,.046),(.18,.08)])
pad(iron,0,0,.41,.52,.48,.055,.024)
pad(hide,0,0,.485,.53,.51,.126,.058)
pad(iron,0,.236,.777,.54,.076,.54,.035).rotation_euler.x=-.11
for j in range(5):
 pad(hide,(j-2)*.104,.181,.777,.107,.117,.528,.048).rotation_euler.x=-.11
for k in [-1,1]:
 for y in [-.148,.14]:
  rod(steel,(k*.267,y,.405),(k*.304,y,.678),.019)
 pad(dark,k*.30,0,.692,.082,.482,.062,.029)
 rod(steel,(k*.196,-.206,.41),(k*.196,-.493,.158),.016)
 rod(steel,(k*.059,.28,.957),(k*.059,.28,1.19),.011)
pad(hide,0,.235,1.15,.295,.13,.162,.057)
pad(iron,0,-.51,.156,.452,.16,.038,.018)
for j in range(9):pad(ink,j*.046-.184,-.51,.178,.025,.124,.008)
group('Vanity')
for x in [-.83,.83]:
 for y in [-.19,.19]:pad(dark,x,y,.45,.072,.072,.9)
pad(oak,0,0,.792,1.76,.46,.205,.014)
for j in [-1,0,1]:
 pad(dark,.57*j,-.244,.79,.55,.048,.167,.011)
 rod(brass,(.57*j,-.268,.79),(.57*j,-.298,.79),.021)
pad(oak,0,0,.917,1.84,.55,.054,.014)
group('Frame')
for x in [-.85,.85]:pad(dark,x,0,.57,.066,.054,1.14)
for z in [.03,1.11]:pad(dark,0,0,z,1.64,.054,.06)
for x in [-.817,.817]:pad(brass,x,-.029,.57,.009,.009,1.04)
pad(steel,0,.008,.57,1.64,.02,1.02)
group('Shears');pivot=root
for k in [-1,1]:
 group('Thumb' if k==1 else 'Finger',pivot)
 hoop(steel,-.075,k*.015,.003*k,.013,.0024).scale.x=1.21
 hoop(ink,-.075,k*.015,.003*k,.0108,.0015).scale.x=1.21
 rod(steel,(-.06,k*.014,.003*k),(0,0,.0013*k),.0028)
 bm=bmesh.new();vs=[bm.verts.new(p) for p in [(-.007,-.004,0),(.083,0,0),(-.007,.007,0),(.009,0,.002)]]
 for ids in [(0,2,1),(0,1,3),(1,2,3),(2,0,3)]:bm.faces.new([vs[j] for j in ids])
 mesh(steel,bm,(0,0,.0012*k))
 root.rotation_euler.z=k*.13
root=pivot
rod(brass,(0,0,-.005),(0,0,.006),.0045)
group('Scale')
pad(green,0,0,.025,.34,.295,.05,.021)
turn(green,0,0,.05,[(.121,0),(.085,.08),(.062,.191)])
for m,y,r in [(steel,-.13,.116),(cream,-.141,.106)]:
 rod(m,(0,-.035,.149),(0,y,.149),r,40)
for j in range(-12,13):
 a=j*.195
 rod(ink,(.096*sin(a),-.142,.149+.096*cos(a)),(.085*sin(a),-.142,.149+.085*cos(a)),.0014,6)
rod(red,(0,-.145,.149),(-.034,-.145,.22),.0025)
turn(steel,0,0,.242,[(.084,0),(.15,.028),(.17,.06),(.165,.06),(.145,.032),(.08,.005)])
group('Kettle')
turn(steel,0,0,0,[(.095,0),(.122,.025),(.129,.093),(.119,.147),(.08,.182),(.077,.19)])
turn(iron,0,0,.19,[(.084,0),(.074,.012),(.022,.026),(.016,.042),(.025,.048),(.019,.057)])
for j in range(12):
 def arch(i):return (.122*cos(pi*i/12),0,.126+.183*sin(pi*i/12))
 rod(ink if 3<=j<=8 else steel,arch(j),arch(j+1),.012 if 3<=j<=8 else .006)
turn(steel,.08,0,.076,[(.048,0),(.025,.112),(.018,.19),(.014,.19),(.012,.16)]).rotation_euler.y=.91
group('Cup')
turn(cream,0,0,0,[(.029,0),(.036,.01),(.044,.085),(.04,.085),(.034,.014)])
turn(tea,0,0,.073,[(.039,0),(.039,.001)])
hoop(cream,.049,0,.046,.024,.005,True)
group('Stove')
pad(green,0,0,.055,.394,.36,.11,.023)
for r in [.067,.126]:hoop(iron,0,0,.126,r,.011)
for j in range(4):
 a=j*pi/2
 rod(iron,(.164*sin(a),.164*cos(a),.106),(.059*sin(a),.059*cos(a),.147),.008)
rod(ink,(0,-.17,.055),(0,-.205,.055),.032)
group('Jar')
turn(cream,0,0,0,[(.064,0),(.074,.008),(.074,.143),(.061,.16),(.061,.169)])
turn(red,0,0,.169,[(.068,0),(.068,.02),(.062,.024)])
group('Tray')
turn(steel,0,0,0,[(.161,0),(.202,.031),(.205,.038),(.199,.038),(.16,.006)]).scale.y=.78
group('Basket')
for j in range(13):hoop(gold if j%3 else oak,0,0,.006+j*.011,.14+j*.009,.006)
for j in range(22):
 a=pi*j/11;rod(dark,(.14*sin(a),.14*cos(a),0),(.248*sin(a),.248*cos(a),.14),.004,6)
rod(oak,(0,0,0),(0,0,.008),.14,24)
group('Tyre')
hoop(ink,0,0,.338,.319,.019,True);hoop(steel,0,0,.338,.298,.006,True)
rod(iron,(0,-.046,.338),(0,.046,.338),.026)
for j in range(24):
 a=pi*j/12;rod(steel,(0,(-1)**j*.027,.338),(.297*cos(a),0,.338+.297*sin(a)),.0016,5)
group('Hammer')
rod(oak,(-.158,0,.019),(.109,0,.019),.015)
pad(iron,.11,0,.02,.04,.131,.04,.007)
rod(steel,(.11,-.059,.02),(.11,-.08,.02),.02)
group('Bench')
for j in range(3):pad(oak,0,.116*(j-1),.425,1.52,.11,.046,.008)
for k in [-1,1]:
 pad(dark,k*.61,0,.37,.072,.34,.072)
 for a in [-1,1]:rod(dark,(k*.64,a*.15,0),(k*.61,a*.099,.4),.036,8)
rod(dark,(-.63,0,.185),(.63,0,.185),.024)
group('Dispensary')
for k in range(4):
 for j in range(3):
  x=(k-1.5)*.258;z=.111+.222*j
  pad(cream,x,0,z,.256,.314,.218,.012)
  pad(green,x,-.16,z,.224,.014,.134)
  pad(cream,x,-.17,z+.027,.116,.008,.038)
  rod(brass,(x,-.172,z-.032),(x,-.199,z-.032),.013)
group('Pump')
pad(iron,0,0,.018,.25,.085,.036,.012)
turn(red,0,0,.035,[(.031,0),(.027,.45),(.034,.47),(.034,.5)])
rod(steel,(0,0,.53),(0,0,.727),.014)
rod(ink,(-.123,0,.727),(.123,0,.727),.019)
hoop(ink,.133,0,.22,.185,.007,True).scale.x=.61
group('Machine')
pad(dark,0,0,.027,.51,.25,.054,.022)
pad(iron,.152,0,.17,.105,.12,.27,.041)
pad(iron,-.004,0,.301,.4,.12,.093,.042)
pad(iron,-.166,0,.236,.094,.112,.192,.031)
rod(steel,(-.167,0,.06),(-.167,0,.16),.005)
hoop(brass,.243,0,.272,.094,.012,True).rotation_euler=(0,pi/2,0)
rod(steel,(.076,0,.342),(.076,0,.423),.006)
rod(red,(.076,0,.352),(.076,0,.406),.019)
pad(brass,.151,-.062,.188,.065,.006,.04)
group('Rack')
for x in [-.69,.69]:
 pad(iron,x,0,.019,.08,.52,.038)
 rod(steel,(x,0,.03),(x,0,1.68),.016)
rod(steel,(-.74,0,1.68),(.74,0,1.68),.019)
for j,m in enumerate([blue,green,cream,hide,grey,blue,gold]):
 x=-.54+j*.18
 hoop(steel,x,0,1.67,.038,.004,True).rotation_euler=(pi/2,0,pi/2)
 for k in [-1,1]:
  rod(oak,(x,0,1.637),(x,k*.225,1.55),.013)
  pad(m,x,k*.223,1.425,.087,.162,.266,.034).rotation_euler.x=k*.32
 pad(m,x,0,1.216,.093,.414,.68,.04)
group('Ledger')
for j in range(4):
 for m,z,h in [(blue,.002,.004),(cream,.018,.028),(blue,.034,.004)]:
  pad(m,0,0,z+.037*j,.172,.235,h,.002).rotation_euler.z=.054*j
group('Handset')
pad(ink,0,0,.006,.075,.153,.012,.006)
pad(blue,0,0,.012,.069,.133,.002)
rod(steel,(0,-.071,.012),(0,-.071,.014),.003)
group('Spade')
rod(oak,(0,0,.215),(0,0,1.19),.017)
pad(iron,0,0,.136,.209,.027,.272,.013)
rod(steel,(0,0,.186),(0,0,.352),.026)
for k in [-1,1]:rod(oak,(0,0,1.15),(k*.071,0,1.27),.013)
rod(dark,(-.076,0,1.27),(.076,0,1.27),.017)
group('Pot')
turn(steel,0,0,0,[(.144,0),(.173,.03),(.181,.17),(.192,.189),(.17,.189),(.15,.02)])
turn(tea,0,0,.14,[(.173,0),(.173,.002)])
for k in [-1,1]:hoop(iron,k*.189,0,.136,.048,.009)
group('Spoon')
rod(steel,(-.082,0,.006),(.055,0,.006),.004)
turn(steel,.071,0,.001,[(.005,0),(.019,.009),(.018,.01),(.006,.002)],16).scale.x=1.41
group('Eggs')
pad(oak,0,0,.014,.319,.168,.028)
for i in range(6):
 for j in [-1,1]:
  turn(cream if i%3 else gold,(i-2.5)*.052,j*.034,.015,[(.011,0),(.022,.016),(.021,.031),(.014,.049),(.005,.054)],12)
group('Till')
pad(iron,0,0,.056,.365,.29,.112,.012)
pad(green,0,-.148,.052,.334,.018,.079)
rod(brass,(0,-.154,.055),(0,-.174,.055),.014)
for j in range(5):
 pad(cream,.027*j-.06,0,.113+j*.001,.136,.065,.001)
 pad(green,.027*j-.06,0,.1136+j*.001,.125,.056,.0002)
for j in range(5):rod(brass,(.133,-.09,.112+j*.002),(.133,-.09,.114+j*.002),.013)

group('Grain')
turn(cream,0,0,0,[(.155,0),(.187,.038),(.199,.28),(.19,.364),(.21,.391),(.208,.406),(.19,.405),(.177,.359)])
turn(gold,0,0,.36,[(.181,.001),(.181,.034),(.162,.055),(.074,.101),(.014,.117)])
for k in [0,1]:hoop(blue,0,0,.282+k*.018,.199,.004)
group('Comb')
pad(ink,0,0,.004,.191,.012,.008,.003)
for j in range(32):pad(ink,-.091+.0058*j,.019,.004,.003,.031,.005,.001)
group('Rail')
rod(steel,(-.88,0,0),(.88,0,0),.013)
for k in [-1,1]:rod(iron,(.83*k,0,0),(.83*k,0,.51),.006)
group('Lamp')
tube=mat('Frost','fff9dc')
node=tube.node_tree.nodes.get('Principled BSDF')
node.inputs['Emission Color'].default_value=(1,.87,.68,1)
node.inputs['Emission Strength'].default_value=1.2
pad(iron,0,0,.011,1.29,.059,.054)
rod(tube,(-.583,-.045,.007),(.583,-.045,.007),.018)
for k in [-1,1]:pad(cream,.609*k,-.033,.008,.046,.082,.056)
group('Bin')
turn(blue,0,0,0,[(.102,0),(.143,.32),(.153,.325),(.153,.344),(.137,.344),(.096,.009)])
group('Bottle')
turn(green,0,0,0,[(.044,0),(.05,.018),(.049,.187),(.044,.202),(.021,.221),(.02,.253)])
rod(cream,(0,0,.244),(0,0,.263),.024)
rod(cream,(0,0,.068),(0,0,.153),.05)
group('Clipboard')
pad(dark,0,0,.003,.219,.308,.006)
pad(cream,0,0,.007,.195,.283,.003)
pad(steel,0,.14,.014,.076,.029,.008)
for j in range(11):pad(grey,0,.091-.019*j,.009,.147,.001,.0004)

b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=dest+'/Workshop.blend',compress=True)
b.ops.export_scene.gltf(filepath=dest+'/Workshop.glb',export_format='GLB',export_yup=True)
