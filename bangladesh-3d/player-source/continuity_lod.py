"""Run in Blender 4.3.2. Reuse the nursery RNG sequence, including discarded twigs."""
src=open('delta_plants.py').read().split("export(trees,")[0]
exec(src.split('def tree(')[0])
original=Batch.limb
def woody(self,pts,radii,N=6):
    r=radii[0]
    if r==.012 or (level==2 and r==.042):return
    original(self,pts,radii, min(N,5 if level==1 else 3))
Batch.limb=woody
src='def tree('+src.split('def tree(')[1]
src=src.replace('B.surface([0,.52,1],1,blade)','''if n or (level==2 and f not in (0,3)):continue
                    # Carry each terminal spray on its parent branch.
                    length=(.96 if level==1 else 1.45)*(.84+.16*cos(a))
                    reach=polar(a)*length
                    side=polar(a+pi/2)*length*.62
                    start=mid-.16*reach
                    def cluster(u,k,t):
                        pos=start+t*reach+side*(2*u-1)+up*length*(.53*t*(1-t)+droop*t*.74)
                        return pos,u,1-t,gain*(.84+.14*t)
                    B.surface([0,.56,1] if level==1 else [0,1],1,cluster)''')
all_trees=[]
for level in (1,2):
    exec(src)
    for o in trees:
        o.name='L'+str(level)+o.name.replace('.001','')
        o.location.y+=30*(level-1)
        if o.name.endswith('Leaf'):o.data.materials[0]=spray
    all_trees+=trees
export(all_trees,'crowns')
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('Crowns.blend'),compress=True)
