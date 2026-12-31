# mati.jpg: trodden silt (Poly Haven coast_sand_01, CC0); lota.jpg: earth with
# creeping weeds (brown_mud_leaves_01, CC0), its soil brought to the same colour.
import sys,numpy as np
from PIL import Image
D,L,N,SITE=sys.argv[1:5]
def rd(f): return np.asarray(Image.open(f).convert('RGB').resize((1024,1024),Image.LANCZOS)).astype(float)
def wr(a,f,q=84): Image.fromarray(a.clip(0,255).astype('u1')).save(SITE+'/'+f,quality=q,optimize=True)
a=rd(D);want=np.array([172,154,126.]);wr((a-a.mean((0,1)))*1.15+want,'mati.jpg')
b=rd(L);leaf=np.clip((b[...,1]-b[...,0]+6)/22,0,1)[...,None]
soil=b.mean(-1,keepdims=True);soil=(soil-soil[leaf<.1].mean())*1.25+1;tone=np.array([134,117,92.])
earth=tone*(1+(soil-1)/88);green=b*np.array([1.06,1.0,.92])*1.12
wr(earth*(1-leaf)+green*leaf,'lota.jpg')
wr(rd(N),'mati_nor.jpg',80)
