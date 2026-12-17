# Blender 4.3.2, run from player-source. Design coordinates in metres, Y up.
import bpy,math,os
from math import sin,cos,pi,exp
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(name,h,metal=0,r=.62):
 m=bpy.data.materials.new(name);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF').inputs
 p['Base Color'].default_value=[(a/255)**2.2 for a in bytes.fromhex(h)]+[1]
 p['Metallic'].default_value=metal;p['Roughness'].default_value=r
 return m
green=mat('Evergreen','225c40',.27,.21);blue=mat('Marine','193568',.28,.24)
black=mat('Graphite','171a20');rim=mat('Machined','a2a6a8',.79,.27);steel=mat('Gunmetal','545660',.6,.35)
def start():
 global parts
 parts={}
def grid(m,n,k,f):
 v,q=parts.setdefault(m,([],[]));a=len(v)
 for i in range(n+1):
  for j in range(k+1):
   x,y,z=f(i/n,j/k);v.append((x,-z,y))
   b=len(v)-1
   if i*j:q.append((b-k-2,b-1,b,b-k-1))
def finish(name):
 root=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(root)
 for m,(v,q) in parts.items():
  d=bpy.data.meshes.new(m.name);d.from_pydata(v,[],q);d.materials.append(m)
  o=bpy.data.objects.new(name+'_'+m.name,d);bpy.context.collection.objects.link(o);o.parent=root
  for p in d.polygons:p.use_smooth=True
def rings(m,profile,f,n=48):
 grid(m,n,len(profile)-1,lambda u,v:f(2*pi*u,*profile[round(v*(len(profile)-1))]))
start()
def hood(u,v):
 t=u*2-1;z=.935+1.39*v
 w=.928-.128*(z/2.36)**10
 y=1.185+.103*cos((z-.38)*1.02)-.057*max(0,z-1.76)
 h=.076*(1-t**8)+.036*exp(-((abs(t)-.71+.15*v)**2)/.004)+.023*(1-v)*exp(-(t/.49)**6)
 return t*w,y+h-.024*v**12,z-.115*v*t**4
grid(green,64,26,hood)
grid(green,64,4,lambda u,v:(hood(u,1)[0],1.033*v+(1-v)*hood(u,1)[1],hood(u,1)[2]+.01*sin(pi*v)))
for side in [-1,1]:
 for z in [-1.34,1.34]:
  for m,p in [(blue,[(.392,.982),(.399,1.012),(.418,1.014),(.451,1.001),(.484,.955),(.512,.928)]),(black,[(.385,.91),(.387,.995),(.399,1.003)])]:
   grid(m,40,len(p)-1,lambda u,v:(side*p[round(v*(len(p)-1))][1],.403+p[round(v*(len(p)-1))][0]*sin(u*pi),z+p[round(v*(len(p)-1))][0]*cos(u*pi)))
 # recessed fog housing perimeter
 for m,profile in [(blue,[(1.24,2.32),(1.12,2.376),(1,2.392),(.91,2.364)]),(black,[(.91,2.364),(.85,2.36)])]:
  def squ(x):return math.copysign(abs(x)**.53,x)
  rings(m,profile,lambda a,r,z:(side*(.709+.145*r*squ(cos(a))+.017*sin(a)),.594+.104*r*squ(sin(a)),z-.024*cos(a)))
finish('Coachwork')
start()
def spin(a,r,x):return x,r*cos(a),r*sin(a)
rings(black,[(.196,-.12),(.282,-.123),(.333,-.10),(.344,-.078),(.344,.078),(.331,.103),(.302,.121),(.273,.128),(.222,.125),(.197,.114)],spin)
for radius in [.224,.231,.285,.309]:
 rings(black,[(radius,.124),(radius+.002,.13),(radius+.004,.124)],spin)
rings(rim,[(.207,-.115),(.212,.116),(.208,.128),(.196,.13),(.188,.121),(.187,.025)],spin)
rings(steel,[(0,.056),(.164,.056),(.164,.074),(0,.074)],spin)
rings(rim,[(.077,.081),(.081,.117),(.072,.137),(.039,.138),(.036,.149),(0,.15)],spin)
for i in range(6):
 a=i*pi/3
 for s in [-1,1]:
  rings(rim,[(.058,.094),(.072,.136),(.107,.14),(.172,.127),(.20,.119),(.20,.09),(.06,.089)],lambda t,r,x:spin(a+s*(r-.05)*1.24+.016*squ(cos(t))/r,r,x+.004*squ(sin(t))),10)
 rings(black,[(.013,.137),(.013,.141),(0,.141)],lambda t,r,x:(x,.054*cos(a)+r*cos(t),.054*sin(a)+r*sin(t)),12)
 rings(rim,[(.009,.141),(.009,.15),(0,.151)],lambda t,r,x:(x,.054*cos(a)+r*cos(t),.054*sin(a)+r*sin(t)),6)
for i in range(44):
 for j in range(-2,3):
  rings(black,[(.343,1),(.353,.87),(.354,0)],lambda t,r,k:spin((i+.29*(j%2))*pi/22+.048*k*squ(cos(t))+.021*k*sin(t),r-.005*(abs(j)==2),j*.038+.017*k*squ(sin(t))),8)
finish('Wheel')
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('patrol.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=os.path.abspath('player/patrol.glb'),export_format='GLB')
