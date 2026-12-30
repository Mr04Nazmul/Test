# conv.py <source> <name> : the user's model in the game's measure, few materials, few nodes
import bpy,sys,math
import numpy as np
from mathutils import Matrix,Vector
f,name=sys.argv[-2:]
if f.endswith('.blend'): bpy.ops.wm.open_mainfile(filepath=f,use_scripts=False)
else:
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f)
S=bpy.context.scene
for a in list(bpy.data.objects):
    if a.animation_data:
        a.animation_data_clear()
bpy.context.view_layer.update()
G=Matrix(((0,-1,0,0),(1,0,0,0),(0,0,1,0),(0,0,0,1)))   # source -> out (x left, y back, z up)
def game(x,y,z): return Vector((x,-z,y))               # game's own measure -> out
SPEC={
 'porag':dict(group={'Steering':'Fork','Fork':'Fork','Headlight':'Fork','FrontWheel':'Front','LeftWheel':'RearL','RightWheel':'RearR'},three=True,axle=(.93,.23,.79,.48,.23),rake=.236,
   grips=(.34,1.10,.655),spots={'Seat':(0,.685,.13),'Lamp':(0,.80,1.02),'PegL':(.17,.30,.50),'PegR':(-.17,.30,.50),'Pillion':(.22,.72,-.70)}),
 'easybike':dict(group={'Steering':'Fork','Fork':'Fork','FrontWheel':'Front','LeftWheel':'RearL','RightWheel':'RearR'},three=True,axle=(1.03,.26,.93,.51,.26),rake=.236,
   grips=(.34,1.08,.785),spots={'Seat':(0,.685,.30),'Lamp':(0,.80,1.12),'PegL':(.17,.30,.66),'PegR':(-.17,.30,.66),'Pillion':(.22,.74,-.92)}),
 'tractor':dict(group={'Steering':'Fork','FrontL':'FrontL','FrontR':'FrontR','RearL':'RearL','RearR':'RearR','Rotor':'Rotor'},four=True,
   spots={'Seat':(0,1.18,-.36),'Lamp':(0,1.14,1.96),'PegL':(.25,.74,.22),'PegR':(-.25,.74,.22)}),
 'tiller':dict(group={'RearL':'RearL','RearR':'RearR','Rotor':'Rotor','Flywheel':'Fly','Pulley':'Pulley'},two=True,spots={'Lamp':(0,.98,1.14)}),
}[name]
W={'Body':Matrix.Identity(4)};P={'Body':None}
def node(n,parent,at,tilt=0): W[n]=Matrix.Translation(game(*at))@Matrix.Rotation(tilt,4,'X');P[n]=parent
src={o.name:(G@o.matrix_world).translation for o in S.objects if o.type=='EMPTY'}
def pt(n): q=src[n];return (q.x,q.z,-q.y)
if SPEC.get('three'):
    fz,fr,rz,tx,rr=SPEC['axle'];k=SPEC['rake'];h=.62-fr
    node('Head','Body',(0,.62,fz-math.tan(k)*h),-k);W['Fork']=W['Head'].copy();P['Fork']='Head'
    node('Front','Fork',(0,fr,fz));node('RearL','Body',pt('LeftWheel'));node('RearR','Body',pt('RightWheel'))
    for s,a in ((1,'L'),(-1,'R')): node('Grip'+a,'Fork',(SPEC['grips'][0]*s,*SPEC['grips'][1:]))
elif SPEC.get('four'):
    for n in ('FrontL','FrontR','RearL','RearR'): node(n,'Body',pt(n))
    node('Rotor','Body',pt('Rotor'))
    k=.62;node('Helm','Body',pt('Steering'),-k);W['Fork']=W['Helm'].copy();P['Fork']='Helm'
else:
    for a,b in (('RearL','RearL'),('RearR','RearR'),('Rotor','Rotor'),('Fly','Flywheel'),('Pulley','Pulley')): node(a,'Body',pt(b))
for n,at in SPEC['spots'].items(): node(n,'Body',at)
# materials
IMG={'Hood vinyl':'Hood','Headlining':'Hood','Chilli red vinyl':'Vinyl','Embossed saddle':'Vinyl','Model marking':'Signs','Speedometer':'Meter','Rear sign':'Signs2','Waterproof ripstop':'Hood','Canopy underside':None,'Agricultural tyres':None,'Dusty traction rubber':None,'Granular iron':None,'Warning plate':'Signs2','Tachometer face':'Meter','Enamel badge':'Signs','Rotary badge':'Signs3'}
FLAT={'Agricultural tyres':(.012,.012,.012),'Dusty traction rubber':(.035,.030,.024),'Granular iron':(.045,.045,.045),'Canopy underside':(.012,.02,.03)}
LAMP={'High beam':'LampHead','Projector active':'LampHead','Running light':'LampHead','Fluted reflector':'Chrome','Reflector':'Chrome','Stop active':'LampBrake','Stop lens':'LampBrake','Ruby tail lens':'LampBrake','Amber lens':'Blink','Amber indicator':'Blink','Safety glass':'Glass'}
mats={}
def material(key,srcm=None):
    if key in mats: return mats[key]
    m=bpy.data.materials.new('x');m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'].inputs
    base={'Enamel':(None,.3,.3),'Metal':(None,.75,.32),'Matte':(None,.02,.62),'Chrome':(None,.95,.16)}
    if key in base:
        b['Metallic'].default_value,b['Roughness'].default_value=base[key][1:]
        v=m.node_tree.nodes.new('ShaderNodeVertexColor');v.layer_name='Color';m.node_tree.links.new(v.outputs['Color'],b['Base Color'])
    elif key.startswith('Lamp'):
        c={'LampHead':(.77,.82,.84),'LampBrake':(.36,.006,.004),'LampBlinkL':(.7,.19,.002),'LampBlinkR':(.7,.19,.002)}[key];e={'LampHead':(1,.9,.72),'LampBrake':(1,.016,.007),'LampBlinkL':(1,.25,0),'LampBlinkR':(1,.25,0)}[key]
        b['Base Color'].default_value=(*c,1);b['Roughness'].default_value=.16;b['Metallic'].default_value=.1;b['Emission Color'].default_value=(*e,1);b['Emission Strength'].default_value=0
    elif key=='Glass': b['Base Color'].default_value=(.35,.6,.66,1);b['Alpha'].default_value=.16;b['Roughness'].default_value=.05;m.surface_render_method='BLENDED'
    else:
        o=next(n for n in srcm.node_tree.nodes if n.type=='TEX_IMAGE' and n.image and n.image.colorspace_settings.name!='Non-Color')
        t=m.node_tree.nodes.new('ShaderNodeTexImage');t.image=o.image;m.node_tree.links.new(t.outputs['Color'],b['Base Color']);b['Roughness'].default_value=.55
        sb=next(n for n in srcm.node_tree.nodes if n.type=='BSDF_PRINCIPLED').inputs['Alpha']
        if sb.links: m.node_tree.links.new(t.outputs['Alpha'],b['Alpha']);m.surface_render_method='DITHERED'
    m.name=key;m.use_backface_culling=key not in('Glass','Hood');mats[key]=m;return m
bins={}
dg=bpy.context.evaluated_depsgraph_get()
for o in list(S.objects):
    if o.type!='MESH' : continue
    p=o
    while p.parent and p.type!='EMPTY':p=p.parent
    if max(o.dimensions)>12 or p.name.startswith(('Return','Field','Tilled','Cyclo','soil')) or p.type!='EMPTY': continue
    e=o.evaluated_get(dg);m=e.to_mesh();m.calc_loop_triangles();M=G@o.matrix_world;nm=M.to_3x3().inverted().transposed()
    nv=len(m.vertices);co=np.empty(nv*3);m.vertices.foreach_get('co',co);co=co.reshape(-1,3)@np.array(M.to_3x3()).T+np.array(M.translation)
    nt=len(m.loop_triangles);ti=np.empty(nt*3,int);m.loop_triangles.foreach_get('vertices',ti);li=np.empty(nt*3,int);m.loop_triangles.foreach_get('loops',li);mi=np.empty(nt,int);m.loop_triangles.foreach_get('material_index',mi)
    cn=np.empty(len(m.loops)*3);m.corner_normals.foreach_get('vector',cn);cn=cn.reshape(-1,3)@np.array(nm).T;cn/=np.linalg.norm(cn,axis=1)[:,None]+1e-9
    uv=np.zeros((len(m.loops),2))
    if m.uv_layers.active: q=np.empty(len(m.loops)*2);m.uv_layers.active.data.foreach_get('uv',q);uv=q.reshape(-1,2)
    ti=ti.reshape(-1,3);li=li.reshape(-1,3)
    if M.determinant()<0: ti=ti[:,::-1];li=li[:,::-1]
    g=SPEC['group'].get(p.name.split('.')[0],'Body')
    for k in set(mi.tolist()):
        sm=m.materials[k];n=sm.name.split('.0')[0];tt=ti[mi==k];ll=li[mi==k]
        def put(key,tt,ll,col=None):
            material(key,sm);bins.setdefault((g,key),[]).append((co[tt.ravel()],cn[ll.ravel()],uv[ll.ravel()],col))
        if n in LAMP:
            key=LAMP[n]
            if key=='Blink':
                left=co[tt][:,:,0].mean(1)>0
                for w,q in (('LampBlinkL',left),('LampBlinkR',~left)):
                    if q.any(): put(w,tt[q],ll[q])
            elif key=='Chrome': put(key,tt,ll,(.72,.78,.8))
            else: put(key,tt,ll)
        elif IMG.get(n): put(IMG[n],tt,ll)
        else:
            b=next(x for x in sm.node_tree.nodes if x.type=='BSDF_PRINCIPLED').inputs;c=FLAT.get(n) or tuple(b['Base Color'].default_value[:3]);me=b['Metallic'].default_value;ro=b['Roughness'].default_value
            put('Chrome' if me>.9 else 'Metal' if me>.5 else 'Enamel' if me>.15 or ro<.32 else 'Matte',tt,ll,c)
    e.to_mesh_clear()
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
if SPEC.get('four'):
    # where the rim is: hands at ten and two
    L=[q for (g,k),v in bins.items() if g=='Fork' for q in v];A=np.concatenate([q[0] for q in L]);I=np.array(W['Fork'].inverted());B=A@I[:3,:3].T+I[:3,3];r=np.hypot(B[:,0],B[:,1]).max()-.014;print('rim',r,B[:,2].min(),B[:,2].max())
    h=np.median(B[np.hypot(B[:,0],B[:,1])>r-.01][:,2])
    for s,a in ((1,'L'),(-1,'R')): W['Grip'+a]=W['Fork']@Matrix.Translation((s*r*math.sin(1.0),-r*math.cos(1.0),h));P['Grip'+a]='Fork'
E={}
for n in W:
    o=bpy.data.objects.new(n,None);S.collection.objects.link(o);E[n]=o
for n in W:
    if P[n]:E[n].parent=E[P[n]];E[n].matrix_local=W[P[n]].inverted()@W[n]
for (g,key),v in bins.items():
    p=np.concatenate([q[0] for q in v]);n=np.concatenate([q[1] for q in v]);uv=np.concatenate([q[2] for q in v]);I=np.array(W[g].inverted());p=p@I[:3,:3].T+I[:3,3];n=n@I[:3,:3].T
    # corners with the same place and normal are one
    a=np.round(np.concatenate([p*1e5,n*50,(uv*2000 if key in ('Hood','Vinyl') or key.startswith(('Signs','Meter')) else uv*0)],1)).astype(np.int64)
    col=None
    if v[0][3] is not None: col=np.concatenate([np.repeat([q[3]],len(q[0]),0) for q in v]);a=np.concatenate([a,np.round(col*255).astype(np.int64)],1)
    _,first,inv=np.unique(a,axis=0,return_index=True,return_inverse=True);inv=inv.reshape(-1,3)
    ok=(inv[:,0]!=inv[:,1])&(inv[:,1]!=inv[:,2])&(inv[:,0]!=inv[:,2]);inv=inv[ok]
    d=bpy.data.meshes.new(f'{g}_{key}');d.from_pydata(p[first].tolist(),[],inv.tolist());d.materials.append(mats[key])
    d.validate(verbose=False)
    for q in d.polygons:q.use_smooth=True
    d.normals_split_custom_set_from_vertices(n[first].tolist())
    if key in ('Hood','Vinyl') or key.startswith(('Signs','Meter')):
        l=d.uv_layers.new(name='UVMap');ix=np.empty(len(d.loops),int);d.loops.foreach_get('vertex_index',ix);l.data.foreach_set('uv',uv[first][ix].ravel())
    if col is not None:
        c=d.color_attributes.new('Color','FLOAT_COLOR','POINT');c.data.foreach_set('color',np.concatenate([col[first],np.ones((len(first),1))],1).astype(np.float32).ravel())
    o=bpy.data.objects.new(f'{g}_{key}',d);S.collection.objects.link(o);o.parent=E[g]
    print(g,key,len(d.polygons))
bpy.ops.export_scene.gltf(filepath=f'raw-{name}.glb',export_format='GLB',export_yup=True,export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_image_format='WEBP',export_image_quality=80,export_animations=False,export_cameras=False,export_lights=False)
