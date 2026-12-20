from pathlib import Path
from read_bvh import read, savgol_filter, np
import argparse
import json
parser=argparse.ArgumentParser()
parser.add_argument('source',type=Path,help='local copy of CMU 02_05.bvh')
parser.add_argument('--output',type=Path,default=Path('player/cmuStrike0205.json'))
args=parser.parse_args()
source=args.source
p,m,dt=read(source)
a,b,base=832,916,820
f=m['Hips'][base,:,2].copy();f[1]=0;f/=np.linalg.norm(f)
x=np.cross(np.array([0,1,0]),f)
T=np.array([x,[0,1,0],f])
o=p['Hips'][a].copy()
o[1]=min(p['LeftToeBase'][base,1],p['RightToeBase'][base,1])
scale=1.53/(p['Head'][base,1]-o[1])
keys=['Hips','Spine1','Head','LeftForeArm','RightForeArm','LeftHand','RightHand','LeftLeg','RightLeg','LeftFoot','RightFoot']
v={k:savgol_filter((p[k]-o)@T.T*scale,9,2,axis=0) for k in keys}
offset=v['Hips'][a].copy();offset[1]=0
for k in keys:v[k]-=offset
def yaw(vec):
 q=vec@T.T
 return np.arctan2(-q[:,2],q[:,0])
hip=savgol_filter(np.unwrap(yaw(p['LeftUpLeg']-p['RightUpLeg'])),9,2)
chest=savgol_filter(np.unwrap(yaw(p['LeftArm']-p['RightArm'])),9,2)
out=[]
for i in range(a,b+1,3):
 row=[round(float(t),4) for k in keys for t in v[k][i]]
 row += [round(float(hip[i]-hip[a]),4),round(float(chest[i]-chest[a]),4)]
 out.append(row)
assert len(out)==29 and all(len(r)==35 for r in out)
meta={'source':'CMU Graphics Lab trial 02_05','startFrame1Based':a+1,'endFrame1Based':b+1,'sampleHz':round(1/(3*dt)), 'keys':keys,'frames':out}
dst=args.output
dst.write_text(json.dumps(meta,separators=(',',':'))+'\n')
print(len(out),out[0],out[10])
