import bpy,os
bpy.ops.wm.read_factory_settings(use_empty=True)
path=os.environ.get('CAR_ROOT','/dev/shm/GenericPassengerCars')
bpy.ops.import_scene.fbx(filepath=path+'/models/import/suv.fbx')
for o in bpy.context.scene.objects:
 if o.type=='MESH': print(o.name,tuple(o.dimensions),[m.name for m in o.data.materials])
print([m.name for m in bpy.data.materials])
for m in bpy.data.materials:
 m.use_nodes=True
 nodes=m.node_tree.nodes
 shader=next(n for n in nodes if n.type=='BSDF_PRINCIPLED')
 for socket in shader.inputs:
  for l in list(socket.links):m.node_tree.links.remove(l)
 tex={'Body':'SUVBlack','Wheel':'wheel_E_Diffuse'}.get(m.name.split('.')[0])
 if tex:
  n=nodes.new('ShaderNodeTexImage')
  n.image=bpy.data.images.load(path+'/textures/'+tex+'.png')
  n.image.pack()
  m.node_tree.links.new(n.outputs[0],shader.inputs['Base Color'])
 else:shader.inputs['Base Color'].default_value=(.045,.08,.1,1)
 shader.inputs['Roughness'].default_value=.33
for o in bpy.context.scene.objects:
 if o.type=='MESH':o.data.update()
dest=os.path.dirname(os.path.abspath(__file__))+'/SUV'
bpy.ops.wm.save_as_mainfile(filepath=dest+'.blend',compress=True)
bpy.ops.export_scene.gltf(filepath=dest+'.glb',export_format='GLB',export_image_format='JPEG',export_jpeg_quality=88)
