# Packs the pictures and shapes taken from the scanned trees (bake.html) into
# dal.webp (sprays of leaves), dur.webp (whole trees from eight sides) and kath.js.
import json,sys,base64,numpy as np
from PIL import Image,ImageFilter
O,SITE,SRC=sys.argv[1:4]
def lift(im,gain,warm=(1,1,1),red=0,gamma=.86):
    a=np.asarray(im.convert('RGBA')).astype(float)/255;c=a[...,:3]**gamma*gain*np.array(warm)
    if red:
        g=c.mean(-1,keepdims=True);n=np.random.default_rng(3).random((8,8));n=np.asarray(Image.fromarray((n*255).astype('u1')).resize(im.size,3))/255.
        leaf=(a[...,1]>a[...,0]*.93)[...,None];h=np.linspace(1.25,.25,im.size[1])[:,None] if red>1 else 1
        m=(np.clip((n*h-.30)*6,0,1))[...,None]*leaf;c=c*(1-m)+m*(g*np.array([3.1,.62,.30])+np.array([.05,0,0]))
    return np.clip(c,0,1),a[...,3]
def bleed(c,al): # colour runs on under the clear parts, so small pictures get no dark rims
    k=(al>.5).astype(float)[...,None];f=c*k;w=k.copy();out=f.copy();got=k>0
    for r in (2,4,8,16,40):
        def B(x):
            for ax in (0,1):
                p=np.cumsum(np.concatenate([np.zeros_like(x.take([0],ax)),x],ax),ax);n=x.shape[ax];hi=np.minimum(np.arange(n)+r+1,n);lo=np.maximum(np.arange(n)-r,0);x=(p.take(hi,ax)-p.take(lo,ax))/(2*r+1)
            return x
        ff,ww=B(f),B(w);new=(~got)&(ww>.004);out=np.where(new,ff/np.maximum(ww,1e-6),out);got|=new
    return np.where(got,out,c[al>.5].mean(0) if (al>.5).any() else 0)
def tile(im,size,**k):
    c,al=lift(im,**k);c=bleed(c,al);im=Image.fromarray((np.dstack([c,al])*255).astype('u1'),'RGBA');r=im.split();return Image.merge('RGBA',[x.resize((size,size),Image.LANCZOS) for x in r])
G={'koroi':dict(gain=1.30,warm=(.90,1.03,.74)),'aam':dict(gain=1.25,warm=(.98,1.04,.8)),'mehgoni':dict(gain=1.18,warm=(1.12,1.0,.72)),'jhop':dict(gain=1.35,warm=(.95,1.04,.66))}
dal=Image.new('RGBA',(2048,2560));dur=Image.new('RGBA',(2048,1280))
rows=['koroi','aam','mehgoni','jhop','lal']
for y,n in enumerate(rows):
    src='koroi' if n=='lal' else n;k=dict(G[src])
    for i in range(4): dal.paste(tile(Image.open(f'{O}/{src}-chunks-{i}.png'),512,red=n=='lal',**k),(i*512,y*512))
    for i in range(8): dur.paste(tile(Image.open(f'{O}/{src}-views-{i}.png'),256,red=2*(n=='lal'),**k),(i*256,y*256))
dal.save(SITE+'/dal.webp',quality=82,alpha_quality=85,method=6,exact=True);dur.save(SITE+'/dur.webp',quality=84,alpha_quality=90,method=6,exact=True)
sheet=Image.open('orig-sheet.webp').convert('RGBA');g=tile(Image.open(f'{O}/ghash-0.png'),512,gain=1.42,warm=(.82,1.0,.66));sheet.paste(g,(1024,0));sheet.save(SITE+'/gachpala.webp',quality=86,alpha_quality=90,method=6,exact=True)
b=lambda a:base64.b64encode(a.tobytes()).decode();out={}
for n in rows[:4]:
    d=json.load(open(f'{O}/{n}.json'));S=max(d['size'])*1.2;w=[]
    for lv in (0,1):
        P=[];N=[];I=[];o=0
        for m in d['wood']:
            if m['lv']!=lv: continue
            p=np.array(m['P']).reshape(-1,3);P.append(p);N.append(np.array(m['N']).reshape(-1,3));I.append(np.array(m['I'])+o);o+=len(p)
        P,N,I=map(np.concatenate,(P,N,I));assert o<65536;w.append([b((P/S*32767).round().astype('<i2')),b((N*127).round().clip(-127,127).astype('i1')),b(I.astype('<u2'))])
    c=np.array(d['centres'])[:,:3];out[n]={'S':round(S,4),'size':[round(x,3) for x in d['size']],'half':round(d['half'],4),'wood':w if n!='jhop' else [],'at':b((c/S*32767).round().astype('<i2'))}
open(SRC+'/kath.js','w').write('// Trunks and boughs of scanned trees (Poly Haven, CC0), made light by scan/bake.html.\nexport default '+json.dumps(out,separators=(',',':'))+'\n')
