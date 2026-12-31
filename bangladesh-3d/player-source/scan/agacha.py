# Lays the pictures of agacha.html out as agacha.webp. Colour runs on under the clear parts.
import sys,numpy as np
from PIL import Image
O,SITE=sys.argv[1:3]
def bleed(im):
    a=np.asarray(im).astype(float)/255;k=(a[...,3:]>.5)*1.;out=a[...,:3]*k;got=k>0;w=k.copy()
    for r in (2,5,12,40):
        def B(x):
            for ax in (0,1):
                p=np.cumsum(np.concatenate([np.zeros_like(x.take([0],ax)),x],ax),ax);n=x.shape[ax];hi=np.minimum(np.arange(n)+r+1,n);lo=np.maximum(np.arange(n)-r,0);x=(p.take(hi,ax)-p.take(lo,ax))/(2*r+1)
            return x
        c,m=B(a[...,:3]*k),B(k);ok=(m>1e-5)&~got;out=np.where(ok,c/np.maximum(m,1e-5),out);got|=ok
    return Image.fromarray((np.dstack([out,a[...,3]]).clip(0,1)*255).astype('u1'),'RGBA')
s=Image.new('RGBA',(2048,1024))
for i in range(8):
    im=Image.open(f'{O}/agacha-{i}.png').convert('RGBA').resize((512,512),3);s.paste(bleed(im),(i%4*512,i//4*512))
s.save(SITE+'/agacha.webp',quality=86,alpha_quality=90,method=6,exact=True)
