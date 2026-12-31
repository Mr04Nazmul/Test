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
        m=(np.clip((n*h-.40)*6,0,1))[...,None]*leaf;c=c*(1-m)+m*(g*np.array([2.35,.66,.34])+np.array([.05,0,0]))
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
def bansh(): # a hanging twig of bamboo: narrow leaves in fans, the twig enters from above
    from PIL import ImageDraw
    rnd=np.random.default_rng(31);K=3;im=Image.new('RGBA',(512*K,512*K));d=ImageDraw.Draw(im)
    def leaf(x,y,a,L,W,c):
        n=14;L_=[];R_=[];mid=[];px,py=x,y
        for i in range(n+1):
            t=i/n;aa=a+(np.pi/2-a)*.35*t*t;w=W*np.sin(np.pi*min(1,t*.93+.07))**.8*(1-t**4)
            mid.append((px,py));L_.append((px-np.sin(aa)*w,py+np.cos(aa)*w));R_.append((px+np.sin(aa)*w,py-np.cos(aa)*w));px+=np.cos(aa)*L/n;py+=np.sin(aa)*L/n
        f=lambda k:tuple(int(min(255,v*k)) for v in c)+(255,)
        d.polygon(L_+mid[::-1],fill=f(1.10));d.polygon(R_+mid[::-1],fill=f(.84));d.line(mid,fill=f(1.45),width=2)
    stems=[((256,0),(256,470)),((256,70),(110,360)),((256,95),(405,370)),((256,200),(170,470)),((256,230),(345,480)),((256,20),(60,190)),((256,30),(455,200))]
    for layer in range(3):
        for (x0,y0),(x1,y1) in stems:
            m=max(6,int(np.hypot(x1-x0,y1-y0)/26));d.line([(x0*K,y0*K),(x1*K,y1*K)],fill=(96,98,52,255),width=5)
            for i in range(m):
                t=(i+rnd.random())/m;x=(x0+(x1-x0)*t)*K;y=(y0+(y1-y0)*t)*K;base=np.arctan2(y1-y0,x1-x0);e=1 if i%2 else -1
                c=[(70,104,40),(88,122,50),(58,90,36),(112,136,60),(150,142,72)][rnd.choice(5,p=[.34,.27,.24,.11,.04])];k=.62+.22*layer
                leaf(x,y,base+e*rnd.uniform(.25,.95),rnd.uniform(62,112)*K,rnd.uniform(4.2,7)*K,tuple(v*k for v in c))
    im=im.resize((512,512),1);a=np.asarray(im).astype(float)/255;c=a[...,:3]/np.maximum(a[...,3:],.05)*np.minimum(1,a[...,3:]*1.0) if False else a[...,:3]
    al=a[...,3];c=bleed(c/np.maximum(al,.3)[...,None]*1.0,al);return Image.fromarray((np.dstack([c,al]).clip(0,1)*255).astype('u1'),'RGBA')
def kola(): # two banana leaves, tip downward: ribs, tears, a scorched edge. Pale, as they are tinted later.
    rnd=np.random.default_rng(12);out=np.zeros((512,512,4))
    Y,X=np.mgrid[0:512,0:256];n=lambda s:np.asarray(Image.fromarray((rnd.random((s*2,s))*255).astype('u1')).resize((256,512),3))/255.
    for k in range(2):
        v=(Y+.5)/512;u=(X+.5)/128-1;half=.93*np.clip(np.sin(np.pi*np.clip(v*.97+.015,0,1)),0,1)**.42*np.where(v<.06,v/.06,1);d=np.abs(u);side=(u>0)*1
        along=v-d*.10                                    # side ribs lean to the tip
        rib=.5+.5*np.sin(along*2*np.pi*62);fine=.5+.5*np.sin(along*2*np.pi*190+3*n(9))
        c=.74+.07*rib+.05*fine+.16*(n(5)-.5)+.10*(n(23)-.5)-.10*d
        rgb=np.dstack([c*.96,c,c*.86]);rgb[d<.035]=[1.0,1.0,.78];al=(d<half).astype(float)
        for s in (0,1):
            for q in range(7+9*k):
                at=rnd.uniform(.12,.95);deep=rnd.uniform(.15,.75);w=rnd.uniform(.003,.012)*(1+k)
                cut=(side==s)&(np.abs(along-at)<w*np.clip((d-deep)/(1-deep),0,1)*1.6);al[cut]=0
        burn=np.clip((d/np.maximum(half,.01)-.80-.25*(n(14)-.35)-.0*k)*7,0,1)*(.55+.45*k)
        rgb=rgb*(1-burn[...,None])+np.array([.80,.60,.36])*(.55+.5*n(31))[...,None]*burn[...,None]
        out[:,k*256:k*256+256]=np.dstack([rgb,al])
    c=bleed(out[...,:3],out[...,3]);return Image.fromarray((np.dstack([c,out[...,3]]).clip(0,1)*255).astype('u1'),'RGBA')
dal=Image.new('RGBA',(2048,2560));dur=Image.new('RGBA',(2048,1280))
rows=['koroi','aam','mehgoni','jhop','lal']
for y,n in enumerate(rows):
    src='koroi' if n=='lal' else n;k=dict(G[src])
    for i in range(4): dal.paste(tile(Image.open(f'{O}/{src}-chunks-{i}.png'),512,red=n=='lal',**k),(i*512,y*512))
    for i in range(8): dur.paste(tile(Image.open(f'{O}/{src}-views-{i}.png'),256,red=2*(n=='lal'),**k),(i*256,y*256))
dal.save(SITE+'/dal.webp',quality=82,alpha_quality=85,method=6,exact=True);dur.save(SITE+'/dur.webp',quality=84,alpha_quality=90,method=6,exact=True)
sheet=Image.open('orig-sheet.webp').convert('RGBA');g=tile(Image.open(f'{O}/ghash-0.png'),512,gain=1.12,warm=(.80,.99,.64));sheet.paste(g,(1024,0));sheet.paste(kola(),(512,512));from PIL import ImageEnhance;[sheet.paste(Image.merge('RGBA',(*ImageEnhance.Color(q.convert('RGB')).enhance(.80).split(),q.split()[3])),(x,0)) for x in (512,1024) for q in [sheet.crop((x,0,x+512,512)).convert('RGBA')]];sheet.paste(bansh(),(512,0));sheet.save(SITE+'/gachpala.webp',quality=86,alpha_quality=90,method=6,exact=True)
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
