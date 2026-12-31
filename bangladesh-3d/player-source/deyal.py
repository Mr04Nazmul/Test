"""Plaster for the walls and grass for the ground, out of photo scans (CC0).
python3 deyal.py <folder with the scans> <site root>
painted_plaster_wall and damaged_plaster: polyhaven.com; Grass001, Grass004: ambientcg.com"""
import sys
import numpy as np
from PIL import Image
S,R=sys.argv[1],sys.argv[2]
pic=lambda f,n,m='RGB':np.asarray(Image.open(f'{S}/{f}').convert(m).resize((n,n),Image.LANCZOS),float)/255
def save(a,f,q=86):Image.fromarray((a.clip(0,1)*255+.5).astype('uint8')).save(f'{R}/{f}',quality=q)
def wide(a,r):  # blurred, and still tiling
    n=a.shape[0];f=np.fft.fftfreq(n)*n;g=np.exp(-(f[:,None]**2+f[None]**2)/(2*(n/r/6.28)**2))
    return np.stack([np.fft.ifft2(np.fft.fft2(a[...,i])*g).real for i in range(a.shape[2])],-1)
for n,name in ((1024,'c'),(2048,'hd')):
    p=pic('painted_plaster_wall_diff_2k.jpg',n).mean(2,keepdims=True);d=pic('damaged_plaster_diff_2k.jpg',n)
    g=d.mean(2,keepdims=True);red=(d[...,:1]-d[...,2:]);chip=np.clip((red-.2)/.12,0,1)
    a=.80+1.5*(p-p.mean())+.55*(g-wide(g,.03*n))+.30*(wide(g,.05*n)-g.mean())
    a=a*np.array([1.,.985,.945]);a=a*(1-.42*chip)+.42*chip*np.array([.56,.50,.44])
    save(a,f'market/deyal{name}.jpg',84)
save(pic('damaged_plaster_nor_gl_2k.jpg',1024)*.5+pic('painted_plaster_wall_nor_gl_2k.jpg',1024)*.5,'market/deyaln.jpg')
save(pic('painted_plaster_wall_arm_2k.jpg',1024),'market/deyalarm.jpg')
save(pic('damaged_plaster_disp_2k.jpg',512,'L'),'market/deyalh.jpg')
g=pic('zGrass004/Color.jpg',1024);h=pic('zGrass001/Color.jpg',1024)
save(g*.78+h*.32,'ghash.jpg',85)
save(pic('zGrass004/NormalGL.jpg',1024),'ghash_nor.jpg',85)
