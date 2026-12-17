"""Blender 4.3.2. Additional nursery assets in metres, local +Z up."""
exec(open('delta_plants.py').read().split('def tree(')[0])
plants=[]
for species,length,width,bend,n in [('Areca',1.85,.29,.91,26),('Date',2.75,.37,.63,43),('Coconut',3.39,.52,1.14,48)]:
 for v in range(2):
    A=Batch()
    def axis(t):return V((.09*v*t*t,length*t,length*(.49*t-bend*.76*t*t)))
    A.limb([axis(i/16) for i in range(17)],[.032-.03*i/16 for i in range(17)],5)
    for side in [-1,1]:
        for i in range(n):
            t=.085+.91*(i+.19*side)/n
            span=width*sin(t*pi)**.51*(1+.13*cos(i*3.6+v))
            def pinna(u,j,s):
                f=(u-.5)*(.09 if species!='Date' else .054)*(1-s**2)
                droop=(.24 if species=='Date' else .81)*s*s
                return axis(t)+V((side*span*s,.58*span*s+f,span*(.26*s-droop+.19*s*sin(i*4+v))-.35*abs(f))),u,t,.63+.22*s+.12*cos(3*i)
            A.surface([0,.46,.82,1],2,pinna)
    plants.append(A.object(species+str(v),green))
A=Batch()
for k in range(12):
    a=k*2.4;D=polar(a);side=polar(a+pi/2)
    def leaf(u,j,t):
        w=sin(pi*t)**.65*(u-.5)
        return D*(.29*t)+side*w*.21+up*(.12*t+.14*sin(t*2.3)+.07*abs(w)+.026*sin(k)*t),u,t,.45+.41*t
    A.surface([0,.24,.55,.83,1],2,leaf)
plants.append(A.object('Brassica',green))
A=Batch()
for i in range(5):
    p=polar(2.4*i)*.117+up*(.74+.09*sin(i*3))
    A.limb([O,p*.54,p],[.008,.005,.002],3)
    for j in range(6):
        a=j*2.4
        q=p+polar(a)*.032-up*.014*j
        A.surface([0,1],1,lambda u,k,t:(q+V(((u-.5)*.044,(t-.5)*.042,.021*t*sin(a))),u,t,1))
plants.append(A.object('Mustard',straw))
for i,o in enumerate(plants):o.location=((i%3)*1.65,(i//3)*3.6,1 if i<6 else 0)
export(plants,'floodplain')
scene.world=bpy.data.worlds.new('Monsoon');scene.world.use_nodes=True
scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.71,.82,.92,1)
scene.world.node_tree.nodes.get('Background').inputs[1].default_value=.84
bpy.ops.object.light_add(type='SUN',location=(-6,-5,8));lamp=bpy.context.object
lamp.data.energy=2.5;lamp.data.angle=.155;lamp.rotation_euler=(-lamp.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add();scene.camera=bpy.context.object
scene.camera.location=(6,-9,8);scene.camera.rotation_euler=(V((1.5,3,.7))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
scene.render.engine='CYCLES';scene.cycles.use_denoising=False;scene.cycles.samples=6
scene.render.resolution_x=700;scene.render.resolution_y=540;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='JPEG'
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('Floodplain.blend'),compress=True)
scene.render.filepath=os.path.abspath('proof/floodplain.jpg')
bpy.ops.render.render(write_still=True)
