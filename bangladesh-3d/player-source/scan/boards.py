# Years of sun and rain on what boards.cjs painted. python3 -I scan/boards.py <in> <khosha.jpg> <site root>
import sys,numpy as np
from PIL import Image,ImageFilter
I,K,O=sys.argv[1:4];k0=Image.open(K).convert('RGB')
def age(n,out,q,metal):
    im=Image.open(f'{I}/{n}.png').convert('RGB').filter(ImageFilter.GaussianBlur(.6));w,h=im.size;c=np.asarray(im).astype(float)/255
    k=np.asarray(k0.resize((1100,1100)).crop((0,0,min(w,1100),h)).resize((w,h))).astype(float).mean(-1)/255;k=(k-k.mean())/k.std()
    rn=np.random.default_rng(sum(map(ord,n)));run=np.repeat(np.asarray(Image.fromarray((rn.random((1,w//5))*255).astype('u1')).resize((w,1),1)),h,0)/255.;y=np.linspace(0,1,h)[:,None]
    c=c*.90+.06;c*=(1+.055*k)[...,None];s=np.clip((run-.62)*2.2,0,1)*(.35+.65*(1-y))*.30;c=c*(1-s[...,None])+np.array([.24,.19,.13])*s[...,None]
    if metal:
        d=np.minimum(np.minimum(np.arange(w)[None],w-1-np.arange(w)[None]),np.minimum(np.arange(h)[:,None],h-1-np.arange(h)[:,None]));r=np.clip((1.35*k-.6-d/16.)*1.4,0,1);c=c*(1-r[...,None])+np.array([.33,.17,.09])*r[...,None]
    else:
        p=np.clip((k-2.0)*2,0,1);c=c*(1-p[...,None])+np.array([.60,.55,.46])*p[...,None]
    Image.fromarray((c.clip(0,1)*255).astype('u1')).save(out,quality=q)
for i in range(17,22):age(f'board{i}',f'{O}/market/board{i}.jpg',90,True)
age('mural',O+'/mural.jpg',86,False)
