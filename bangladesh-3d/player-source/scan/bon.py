# The line of trees that closes every view in the delta (bon.webp), put together
# from the pictures of the scanned trees (dur.webp's sources, see pack.py).
# python3 -I scan/bon.py <pictures of bake.html> <pack.py> <site root>
import sys,numpy as np
from PIL import Image,ImageFilter
O,PACK,SITE=sys.argv[1:4]
src=open(PACK).read();exec(src[src.index('def lift'):src.index('def bansh')])
W,H=2048,256;rnd=np.random.default_rng(8);cut={}
def piece(n,i):
    if (n,i) not in cut:
        im=Image.open(f'{O}/{n}-views-{i}.png').convert('RGBA');cut[n,i]=tile(im,512,**G[n]).crop(im.getchannel('A').point(lambda v:255*(v>40)).getbbox())
    return cut[n,i]
sheet=Image.open(SITE+'/gachpala.webp').convert('RGBA');frond=sheet.crop(tuple(int(v) for v in FROND)) if 'FROND' in globals() else None
out=Image.new('RGBA',(W,H))
def stick(im,x,foot,k,tone):
    im=im.resize((max(2,int(im.width*k)),max(2,int(im.height*k))),1)
    if rnd.random()<.5:im=im.transpose(0)
    a=np.asarray(im).astype(float);v=np.linspace(1.12,.55,a.shape[0])[:,None,None];a[...,:3]=np.clip(a[...,:3]*tone*v,0,255);im=Image.fromarray(a.astype('u1'),'RGBA')
    for q in (-W,0,W):
        X=int(x-im.width/2)+q
        if X<W and X+im.width>0:
            l=Image.new('RGBA',(W,H));l.paste(im,(X,int(foot-im.height)));out.alpha_composite(l)
for row,(n,lo,hi,tone,foot) in enumerate([(46,150,225,(.80,.90,.98),232),(44,110,185,(.72,.78,.72),244),(40,70,150,(.62,.68,.56),252)]):
    for i in range(n):
        q=rnd.random();kind='koroi' if q<.45 else 'aam' if q<.8 else 'mehgoni';im=piece(kind,rnd.integers(8));h=rnd.uniform(lo,hi)*(.75+.25*np.sin(i*.9+row));t=np.array(tone)*rnd.uniform(.8,1.15)
        stick(im,(i+rnd.random())*W/n,foot,h/im.height,t)
    for i in range(70):
        im=piece('jhop',rnd.integers(8));h=rnd.uniform(28,64);stick(im,(i+rnd.random())*W/70,foot+3,h/im.height,np.array(tone)*rnd.uniform(.55,.85))
a=np.asarray(out).astype(float)/255;c=bleed(a[...,:3],a[...,3]);al=a[...,3].copy()
fill=np.clip((np.arange(H)-226)/14,0,1)[:,None];c=np.where((al<.6)[...,None],c*.7,c);al=np.maximum(al,fill)
Image.fromarray((np.dstack([c,al]).clip(0,1)*255).astype('u1'),'RGBA').save(SITE+'/bon.webp',quality=86,alpha_quality=90,method=6,exact=True)
