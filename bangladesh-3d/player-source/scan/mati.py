# The trodden silt of the delta: Poly Haven "dirt" (CC0), its marks and clods
# shaded into the colour. python3 -I scan/mati.py <dirt_diff> <dirt_nor_gl> <site root>
import sys,numpy as np
from PIL import Image,ImageFilter
D,N,O=sys.argv[1:4]
c=np.asarray(Image.open(D).convert('RGB')).astype(float)/255;n=np.asarray(Image.open(N).convert('RGB')).astype(float)/127.5-1
s=(n[...,0]*.75+n[...,1]*.55);s=(s-s.mean())/s.std()
low=np.asarray(Image.open(D).convert('L').filter(ImageFilter.GaussianBlur(60))).astype(float)/255
c=c/low[...,None]*(low.mean()*.6+low*.4)[...,None]
c=c*np.clip(1+.13*s,.5,1.7)[...,None]
g=c.mean((0,1));c=c/g*np.array([.500,.430,.350]);c=c+.15*(c-c.mean((0,1)))
Image.fromarray((c.clip(0,1)*255).astype('u1')).save(O+'/mati.jpg',quality=88)
Image.open(N).convert('RGB').save(O+'/mati_nor.jpg',quality=86);Image.open(N).convert('RGB').resize((512,512),1).save(O+'/phone/mati_nor.jpg',quality=88)
