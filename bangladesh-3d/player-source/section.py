"""Assemble a linked crop study along the game's floodplain bund at X=101."""
import bpy,os,random,math
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
bpy.context.preferences.filepaths.save_version=0
rng=random.Random(241)
def load(file,names):
    with bpy.data.libraries.load(os.path.abspath(file+'.blend')) as (src,dst):
        dst.objects=names.copy()
    return dict(zip(names,dst.objects))
assets=load('Delta-Nursery',['Dhan','Grain','Short','Mango0Wood','Mango0Leaf'])
assets.update(load('Floodplain',['Brassica','Mustard']))
# Geometry Nodes creates a fresh mesh. Assign the material on its output.
for key in ['Dhan','Short']:
    asset=assets[key]
    group=asset.modifiers[0].node_group
    out=next(n for n in group.nodes if n.type=='GROUP_OUTPUT')
    socket=out.inputs[0].links[0].from_socket
    node=group.nodes.new('GeometryNodeSetMaterial')
    node.location=(235,0);out.location=(500,0)
    mat=bpy.data.materials.new('Paddy '+key)
    mat.diffuse_color=(.28,.36,.042,1) if key=='Dhan' else (.13,.24,.04,1)
    node.inputs['Material'].default_value=mat
    group.links.new(socket,node.inputs['Geometry'])
    group.links.new(node.outputs['Geometry'],out.inputs[0])
def place(name,x,y,z,w,h,angle):
    o=assets[name].copy()
    scene.collection.objects.link(o)
    o.location=(x,y,z);o.scale=(w,w,h);o.rotation_euler.z=angle
for i in range(-10,11):
    if not i:continue
    for j in range(32):
        x=i*.46+rng.uniform(-.045,.045);y=j*.48+rng.uniform(-.05,.05)
        a=rng.uniform(0,6.28);h=rng.uniform(.82,1.1)
        if i<0:
            place('Dhan',x,y,0,1.56,h,a)
            if j%2:place('Grain',x,y,0,1.56,h,a)
        else:
            place('Brassica',x,y,0,.89,h*1.3,a)
            place('Mustard',x,y,0,1,h,a)
for j in range(110):place('Short',rng.uniform(-.32,.32),j*.14,.105,1,.6,j)
for kind in ('Wood','Leaf'):place('Mango0'+kind,2.9,17,0,.82,.82,1.1)
bpy.ops.mesh.primitive_grid_add(x_subdivisions=130,y_subdivisions=100,size=24,location=(0,9,0))
ground=bpy.context.object
for v in ground.data.vertices:
    x,y,_=v.co;v.co.z=.145*max(0,1-(x/.43)**2)+.012*math.sin(y*4+x)
ground.data.materials.append(assets['Mango0Wood'].data.materials[0].copy())
m=ground.data.materials[0];m.name='Silt'
for n in m.node_tree.nodes:
    if n.type=='TEX_IMAGE':n.image=bpy.data.images.load(os.path.abspath('../market/earthc.jpg'))
for uv in ground.data.uv_layers.active.data:uv.uv*=9
scene.world=bpy.data.worlds.new('Sky');scene.world.use_nodes=True
bg=scene.world.node_tree.nodes.get('Background')
bg.inputs[0].default_value=(.66,.81,1,1);bg.inputs[1].default_value=.82
bpy.ops.object.light_add(type='SUN',location=(-8,7,6))
sun=bpy.context.object;sun.data.energy=3.2;sun.data.angle=.082
sun.rotation_euler=(-sun.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(0,1,1.14))
c=scene.camera=bpy.context.object;c.data.lens=30
c.rotation_euler=(Vector((0,9,1.05))-c.location).to_track_quat('-Z','Y').to_euler()
scene.render.engine='CYCLES';scene.cycles.samples=5;scene.cycles.use_denoising=False
scene.render.resolution_x=780;scene.render.resolution_y=440;scene.render.resolution_percentage=100
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('Bund.blend'),compress=True)
scene.render.filepath=os.path.abspath('proof/bund.png')
bpy.ops.render.render(write_still=True)
