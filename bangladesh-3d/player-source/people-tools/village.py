import numpy as np,cv2,sys,zlib,functools,trimesh
from clean import *
from body import rast
from glb import Glb
from scipy.ndimage import gaussian_filter,distance_transform_edt
def sm(x,a,b):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def tolab(c):return cv2.cvtColor(np.float32(np.asarray(c)).reshape(1,-1,3) if np.ndim(c)<3 else np.float32(c),cv2.COLOR_RGB2LAB)
def torgb(c):return cv2.cvtColor(np.float32(c),cv2.COLOR_LAB2RGB)
@functools.lru_cache(None)
def base(i):
    a=mend(i)
    if i==2:
        # the second eye was smeared in the source: take the mirror of the good one
        lm=a['lm'];im=a['face'].astype(np.float32)/255;ye=y2px(lm['eye'],lm['H']);ex=[th2px(t) for t in lm['ex']];a0,a1=[int(round(v)) for v in ex];yy=int(round(ye));h0,h1,w=22,24,36;src=im[yy-h0:yy+h1,a0-w:a0+w][:,::-1].copy();yr,xr=np.mgrid[-h0:h1,-w:w];al=(sm(1-(xr/w)**4-((yr-1)/23.)**4,0,.45))[...,None];dst=im[yy-h0:yy+h1,a1-w:a1+w];sh=np.median(dst[-6:],axis=(0,1))/np.median(src[-6:],axis=(0,1));im[yy-h0:yy+h1,a1-w:a1+w]=dst*(1-al)+src*sh*al;a['face']=(im.clip(0,1)*255).astype(np.uint8)
    return a
import mix
QS=.95
GX,GY=np.meshgrid(np.arange(N)+.5,np.arange(N)+.5)
HX,HY=np.meshgrid((np.arange(2*N)+.5)/2,(np.arange(2*N)+.5)/2)
def facepaint(p,a):
    """the face map of this person: tone, eyes, beard, age"""
    lm=a['lm'];H=lm['H'];rng=np.random.default_rng(zlib.crc32(p['id'].encode()));im=a['face'].astype(np.float32)/255
    ye,yn,ym,yc=[y2px(lm[k],H) for k in('eye','nose','mouth','chin')];ex=[th2px(t) for t in lm['ex']];mid=(ex[0]+ex[1])/2;L=tolab(im)
    ck=L[int(yn)-22:int(yn)+4,int(mid)+38:int(mid)+70].reshape(-1,3);skin=np.median(ck,axis=0)
    im=cv2.resize(im,(2*N,2*N),interpolation=cv2.INTER_CUBIC).clip(0,1);GX,GY=HX,HY
    # fine skin the small source picture could not hold
    M2=2*N;nz=lambda q:(lambda z:z/z.std())(gaussian_filter(rng.normal(size=(M2,M2)),q));pore,fine,soft=nz(1.5),nz(.7),nz(13);L=tolab(im);isskin=sm(np.hypot(L[...,1],L[...,2]),7,13)*sm(L[...,0],16,26)
    flat=cv2.bilateralFilter(im.astype(np.float32),9,.07,5);sharp=flat+.95*(flat-gaussian_filter(flat,(3.2,3.2,0)))+.38*(flat-gaussian_filter(flat,(11,11,0)));im=sharp*(1+(.024*pore+.016*fine+.014*soft)*isskin)[...,None]
    def strokes(mask,n,col,ln,angf,op=.55,wd=1):
        nonlocal im
        ys,xs=np.nonzero(mask>.02);w=mask[ys,xs]
        if not len(ys):return
        k=rng.choice(len(ys),n,p=w/w.sum());lay=np.zeros((M2,M2),np.float32);order=rng.random(n)
        for j in k:
            x,y=(xs[j]+rng.random())/2,(ys[j]+rng.random())/2;an=angf(x,y)+rng.normal()*.28;l=ln*rng.uniform(.6,1.35);cv2.line(lay,(int(x*16),int(y*16)),(int((x+np.cos(an)*l)*16),int((y+np.sin(an)*l)*16)),float(rng.uniform(.45,1)),wd,cv2.LINE_AA,3)
        lay=(lay*op)[...,None];im=im*(1-lay)+np.array(col,np.float32)*lay
    # hairs of the brows, one by one
    for sd,e in zip((-1,1),ex):
        br=sm(skin[0]-9-L[...,0],0,12)*(GY<ye-11)*(GY>ye-44)*sm(48-np.abs(GX-e),0,8);n=int(min(900,br.sum()/7))*(p.get('mix',{}).get('eyes',p['head'])!=2);woman=p['head'] in(2,4)
        if n:strokes(br,n,(.045,.035,.03) if not p.get('grey',0)>.6 else (.30,.29,.28),4.6 if woman else 6,lambda x,y,sd=sd,e=e:(-.55 if sd>0 else np.pi+.55)+((x-e)*sd)/48*.75*sd,.62)
    dx=np.abs(GX-mid);hc=p.get('beardc',(.05,.043,.04))
    tq=(dx/50)**2;mou=sm(GY-(yn+11+tq*13),0,5)*sm(ym-5+tq*15-GY,0,5)*sm(50-dx,0,14)*(1-.35*np.exp(-(dx/3.5)**2));jaw=sm(GY-(ym+4-sm(dx,40,120)*58),0,16)*sm(yc+16-dx*.12-GY,0,14)*sm(150-dx,0,16)*(1-np.exp(-((dx/38)**4+((GY-ym-3)/13)**4)));chin=sm(GY,ym+16,ym+24)*sm(yc+8-GY,0,10)*sm(34-dx,0,10)
    k=p.get('paint','');grow=lambda m,o:im*(1-o*m[...,None])+np.array(hc)*o*m[...,None];down=lambda x,y:np.pi/2-(x-mid)/75
    ed=2.2*gaussian_filter(rng.normal(size=(M2,M2)),5)*9;jaw=sm(GY+ed-(ym+2-sm(dx,40,120)*62),0,30)*sm(yc+16-dx*.12-GY,0,14)*sm(150-dx,0,16)*(1-np.exp(-((dx/37)**4+((GY-ym-3)/12)**4)))
    wob=1.1*nz(4);ta=lambda b,t:t*np.clip(1-(dx/b)**2,0,1)**.75;gap=1-.45*np.exp(-(dx/2.6)**2)
    thin=sm(ta(50,4.6)-np.abs(GY+wob-(ym-13+(dx/50)**2*9)),-1.4,2.6)*gap;thick=sm(ta(62,9.5)-np.abs(GY+wob-((yn+ym)/2+2+(dx/62)**2*17)),-1.6,4)*gap;goat=sm(GY,ym+13,ym+20)*sm(yc+13-GY,0,9)*sm(31-dx,0,11)
    side=lambda x,y:np.pi/2-np.sign(x-mid)*min(1.15,.25+abs(x-mid)/45)
    if 'b' in k:im=grow(jaw,.50);strokes(jaw,8500,hc,5.5,down,.55);strokes(jaw,900,np.array(hc)*1+.13,5,down,.35)
    if 'c' in k:im=grow(goat,.45);strokes(goat,1500,hc,6,down,.7)
    if 'm' in k:im=grow(thin,.42);strokes(thin,1500,hc,5.5,side,.75)
    if 'M' in k:im=grow(thick,.5);strokes(thick,3000,hc,8,side,.8);strokes(thick,260,np.array(hc)+.14,7,side,.45)
    if 's' in k:q=np.maximum(jaw*.9,thick);im=im*(1-.10*q[...,None]);strokes(q,4200,hc,1.5,down,.42)
    # eyes: round iris under the lids, pupil, wet light
    ic=np.array(p.get('iris',(.17,.09,.045)));ew,eh=p.get('eye',(24,8.5) if p.get('mix',{}).get('eyes',p['head'])==2 else (23,8.5));lay=im.copy()
    for s,e in zip((-1,1),ex):
        dy=GY-ye;dxx=GX-e;r=np.hypot(dxx,dy+.5);open_=sm(1.0-((dxx)/ew)**2-((dy)/eh)**2,-.05,.28);iris=sm(11.2-r,0,1.6)*open_;rim=sm(r,6.5,11)*.6;fib=1+.22*np.sin(np.arctan2(dy,dxx)*23+s)
        c=ic*((1.35-rim)*fib)[...,None]*(1-.45*sm(-dy,1,8))[...,None];white=np.array([.60,.545,.50])*(1-.32*sm(-dy,1,7)-.2*sm(np.abs(dxx),14,22))[...,None]
        w=(open_*sm(r,10.5,12)*.62)[...,None];lay=lay*(1-w)+white*w;w=iris[...,None];lay=lay*(1-w)+c*w;w=(sm(4.8-r,0,1.3)*open_)[...,None];lay=lay*(1-w)+.012*w;w=(np.exp(-((dxx+3.2)**2+(dy+3.4)**2)/2.6)*open_)[...,None];lay=lay*(1-w)+.92*w
        lid=np.exp(-((dy+eh*np.sqrt(np.clip(1-(dxx/ew)**2,0,1))+.6)/1.05)**2)*sm(ew+2-np.abs(dxx),0,4);w=(lid*p.get('lash',.62))[...,None];lay=lay*(1-w)+np.array([.035,.025,.022])*w
    im=lay
    if p.get('lips'):
        L=tolab(im);w=(sm(1-((GX-mid)/36)**2-((GY-ym-1)/11)**2,0,.5)*sm(tolab(im)[...,1],skin[1]+1,skin[1]+6)*.55)[...,None];im=im*(1-w)+np.array(p['lips'])*w
    if p.get('notip'):  # no teep on the brow
        m=(((GX-mid)/14)**2+((GY-ye+38)/17)**2<1).astype(np.uint8);im=cv2.inpaint((im.clip(0,1)*255).astype(np.uint8),m,7,cv2.INPAINT_TELEA)/255.*(1+.025*pore*m)[...,None]
    if p.get('old'):
        o=p['old'];d=0
        for y0 in(-62,-74,-87):d=d+np.exp(-((GY-ye-y0-2*np.sin(GX*.045+y0))/1.3)**2)*sm(62-dx,0,30)
        d=d+1.2*np.exp(-((dx-(20+.62*(GY-yn+8)))/2.4)**2)*sm(GY,yn-8,yn)*sm(ym+8-GY,0,14)+.9*sum(np.exp(-((GY-ye-15-3*0+((GX-e)/20)**2*4)/1.6)**2)*sm(24-np.abs(GX-e),0,8) for e in ex);im=im*np.exp(-.20*o*d*isskin)[...,None]
    return im.clip(0,1),skin
def tint(im,ref,p,grey=0,hairc=None,pos=None,rng=None,keep=0):
    """skin to the wanted tone, hair to the wanted grey. ref: Lab of the untouched skin"""
    L=tolab(im);ch=np.hypot(L[...,1],L[...,2]);sk=(sm(ch,6,12)*sm(L[...,0],14,24))[...,None];k=np.array(p['tone'])/torgb(ref.reshape(1,1,3))[0,0];out=im*(1-sk+sk*k)
    if grey or hairc:
        h=(1-sk[...,0])*sm(46-L[...,0],0,14)*(1-keep);n=gaussian_filter(rng.normal(size=h.shape),(2.2,.7));n/=n.std();g=np.clip(grey+.10*n*min(1,grey*3),0,1)*h;tgt=np.array(hairc or(.52,.51,.50))*(.55+1.6*im.mean(-1,keepdims=True)+.07*n[...,None]);out=out*(1-g[...,None])+tgt*g[...,None]
    if p.get('dye'):
        h=(sm(14-ch,0,5)*(1-keep))[...,None];out=out*(1-h)+np.array(p['dye'])*(im.mean(-1,keepdims=True)/.45)*h
    return out.clip(0,1)
def mould(P,lm,hair,q,gate):
    """q: about -1..1 each"""
    P=P.copy();g=lambda *a:q.get(a[0],0);R=np.hypot(P[:,0],P[:,2]-lm['z0']);ye,yn,ym,yc=lm['eye'],lm['nose'],lm['mouth'],lm['chin'];z0=lm['z0'];front=sm(P[:,2]-z0,-.01,.045)
    fr=lambda y,s=.012:np.median(P[(np.abs(P[:,0])<.012)&(np.abs(P[:,1]-y)<s)&(P[:,2]>z0),2]);zm=fr(ym);G=lambda y,s:np.exp(-((P[:,1]-y)/s)**2);X=lambda c,s:np.exp(-((np.abs(P[:,0])-c)/s)**2);D=np.zeros_like(P);x,y,z=P.T;up=sm(y,yc-.03,yc+.03)
    D[:,0]+=x*(.10*g('wide')*up+.24*g('jaw')*G(ym-.012,.034)*sm(y,yc-.05,yc)+.10*g('temple')*G(ye+.035,.035));D[:,2]+=(z-z0)*.05*g('deep')*up
    D[:,1]+=-.016*g('long')*sm(ye-y,0,ye-yc)*sm(y,yc-.07,yc-.01)+.02*g('fore')*sm(y,ye+.02,ye+.09)
    ck=X(.052,.022)*G(yn+.004,.026)*front;D[:,0]+=np.sign(x)*.013*g('cheek')*ck;D[:,2]+=.007*g('cheek')*ck
    ns=np.exp(-(x/.021)**2)*G(yn+.006,.017)*front;D[:,0]+=x*.62*g('nose')*ns;br=np.exp(-(x/.011)**2)*G((yn*1.2+ye*.8)/2,.022)*front;D[:,2]+=.011*g('bridge')*br+.007*g('tip')*np.exp(-(x/.013)**2)*G(yn+.004,.012)*front;D[:,1]+=-.010*g('nlen')*np.exp(-(x/.018)**2)*G(yn+.002,.013)*front
    mt=np.exp(-(x/.034)**2)*G(ym,.013)*front;D[:,0]+=x*.34*g('mouth')*mt;D[:,1]+=(y-ym)*.60*g('lips')*mt+.0045*g('smile')*(np.abs(x)/.026).clip(0,1.3)**2*mt;D[:,2]+=.0045*g('lips')*np.exp(-(x/.024)**2)*G(ym,.011)*front
    Re=.088
    for s,t in zip((-1,1),lm['ex']):
        cx=Re*np.sin(t);e=np.exp(-(((x-cx)/.021)**2+((y-ye)/.015)**2))*front;D[:,0]+=(x-cx)*.34*g('eyes')*e+s*.0045*g('gap')*e;D[:,1]+=(y-ye)*.42*g('eyes')*e+s*(x-cx)*.22*g('slant')*e
    D[:,1]+=.006*g('brow')*G(ye+.021,.012)*front*np.exp(-(x/.06)**2);D[:,2]+=.005*g('ridge')*G(ye+.017,.011)*front*np.exp(-(x/.05)**2)
    cn=np.exp(-(x/.028)**2)*G(yc+.012,.019)*front;D[:,2]+=.009*g('chin')*cn;D[:,1]-=.005*g('chin')*cn
    ear=sm(np.abs(x),.075,.088)*G((ye+yn)/2,.03);D[:,0]+=np.sign(x)*.006*g('ears')*ear
    if q.get('hair'):
        c=np.array([0,ye+.035,z0-.015]);v=P-c;D+=(v*np.array([1,1.15,1])*.10*q['hair'])*(hair*sm(y,ye-.05,ye+.06))[:,None]
    return P+D*gate[:,None]
# ---- cloth ---------------------------------------------------------------
ARM=None;CAV=None
def fabric(spec,pos,mask,im,low):
    """spec: dict(c=main colour, kind, d=second colour, e=third, s=size, keep=how much of the old print)"""
    x,y,z=[pos[...,k] for k in range(3)];r=.165;s=np.arctan2(x,z+.02)*r;arm=(np.abs(x)>.24)&(y>1.36);s=np.where(arm,y*1.+z if ARM is None else np.arctan2(y-ARM[0],-(z-ARM[1]))*.06,s);t=np.where(arm,np.abs(x),y);c=np.array(spec['c'],float);d=np.array(spec.get('d',c*.6),float);e=np.array(spec.get('e',d),float);k=spec.get('kind','plain');S=spec.get('s',.04);S=S if ARM is None else 2*np.pi*r/round(2*np.pi*r/S);base=np.ones(im.shape)*c
    tri=lambda v,w:sm(w-np.abs((v/S)%1-.5),-.012,.012)
    mix=lambda b,w,q:b*(1-w[...,None])+q*w[...,None]
    if k in('check','plaid'):
        a,b=tri(s,.22),tri(t,.22);base=mix(base,a*.5,d);base=mix(base,b*.5,d)
        if k=='plaid':base=mix(base,tri(s+S*.5,.035)*.8,e);base=mix(base,tri(t+S*.5,.035)*.8,e)
    if k=='stripe':base=mix(base,tri(s,spec.get('w',.12)),d)
    if k=='bands':base=mix(base,tri(t,.13),d);base=mix(base,tri(t+S*.3,.025),e)
    if k=='print':
        u=s/S;v=t/S;row=np.floor(v);u=u+.5*(row%2);du=(u%1-.5);dv=(v%1-.5);rr=np.hypot(du,dv);an=np.arctan2(dv,du);base=mix(base,sm(.20+.09*np.cos(5*an)-rr,-.02,.03),d);base=mix(base,sm(.055-rr,-.01,.02),e)
    if spec.get('hem'):
        lo,hi=spec['hem'];h=sm(y-lo,-.002,.002)*sm(hi-y,-.002,.002);base=mix(base,h,e);u=(s/.03)%1-.5;v=(y-(lo+hi)/2)/.03;base=mix(base,h*sm(.32-np.abs(u)-np.abs(v),-.03,.03),d)
    if 'coat' in spec:   # a waistcoat, open at the neck, over the shirt
        ax=np.abs(x);v=np.where(z<-.02,1,sm(ax-(.012+.16*np.maximum(y-1.33,0)),-.004,.004))*sm(.195+.2*sm(1.36-y,0,.06)-ax,-.004,.004)*sm(y-spec.get('to',.86),-.003,.003);base=mix(base,v,np.array(spec['coat'],float));bt=np.exp(-((((y-.90)/.085)%1-.5)*.085/.006)**2)*np.exp(-((x-.022)/.006)**2)*(y<1.30)*(z>0)*v;base=mix(base,bt,np.array(spec.get('button',(.75,.68,.5)),float))
    if 'sleeve' in spec:base=mix(base,sm(np.abs(x),.185,.190)*sm(y,1.33,1.36),np.array(spec['sleeve'],float))
    if 'band' in spec:h=np.exp(-((y-spec['band'][0])/spec['band'][1])**8)*((np.abs(x)<.186)|(y<1.33));base=mix(base,h,np.array(spec['band'][2],float))
    if 'neck' in spec:h=sm(.030-np.abs(np.abs(x)-0),0,.004)*sm(y,1.17,1.18)*(z>0);base=mix(base,h*(.55+.45*np.sin(y*420)*np.sin(x*420)),np.array(spec['neck'],float))
    out=base*low[...,None]
    if spec.get('keep'):
        L=tolab(im);h=spec.get('turn',0)*np.pi/180;ab=L[...,1:]@np.array([[np.cos(h),np.sin(h)],[-np.sin(h),np.cos(h)]])*spec.get('sat',1);q=np.dstack([np.clip(L[...,0]*spec.get('lift',1)+spec.get('add',0),0,97),ab]);out=torgb(q).clip(0,1)
    return out
def facemask(a):
    """where the smooth face replaces the coarse one: skin inside the hairline, ears left alone"""
    lm=a['lm'];H=lm['H'];L=tolab(a['face'].astype(np.float32)/255);ch=np.hypot(L[...,1],L[...,2]);ye,yc,ym=[y2px(lm[k],H) for k in('eye','chin','mouth')];i=a['B']['P'] is None
    sk=((ch>(11 if a['id']==3 else 8.5))&(L[...,0]>20)).astype(np.uint8);lim=(np.abs(GX-256)<np.where(GY<ye+60,176,190))&(GY<(ym+4 if a['id']==3 else yc+2))
    m=cv2.morphologyEx((sk&lim).astype(np.uint8),cv2.MORPH_OPEN,np.ones((7,7)));n,lb,st,_=cv2.connectedComponentsWithStats(m);m=(lb==1+np.argmax(st[1:,4])).astype(np.uint8)
    pad=cv2.copyMakeBorder(m,1,1,1,1,cv2.BORDER_CONSTANT,value=0);fl=pad.copy();cv2.floodFill(fl,None,(0,0),2);m=((fl!=2)[1:-1,1:-1]&lim).astype(np.uint8);m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(25,25)))*lim.astype(np.uint8)
    R=a['med'].astype(np.float32).copy();ok=(R>.03)&(m>0);w=gaussian_filter(ok.astype(np.float32),3.2);RS=gaussian_filter(np.where(ok,R,0),3.2)/np.maximum(w,1e-3)
    E=cv2.erode(cv2.copyMakeBorder(m,20,20,20,20,cv2.BORDER_CONSTANT,value=0),np.ones((15,15)))[20:-20,20:-20];E[:26]=0;return m,E,RS
def dress(p,b,ring):
    B=b['B'];im=B['im'].astype(np.float32)/255;C=b['C'];pos=B['pos'];out=im.copy();rng=np.random.default_rng(5)
    g=im.mean(-1)
    for name,k in(('top',1),('scarf',2),('low',3),('shoe',4)):
        if name not in p:continue
        m=C==k;mf=m.astype(np.float32);med=np.median(g[m]);sig=p['sig'] if (name=='low' or p['body']==4) and p.get('sig') else 5 if (name=='low' and p['body'] in(1,3)) or (p['body'] in(2,4)) else 2.2;low=gaussian_filter(g*mf,sig)/np.maximum(gaussian_filter(mf,sig),1e-3)/med;low=np.clip(low,.45,1.5)**p.get('fold',.8);low=CAV if (name=='low' or p['body']==4) and p.get('sig') else low;w=(gaussian_filter(mf,.7)*mf)[...,None];q=fabric(p[name],pos,m,im,low*(1+.03*rng.normal(size=low.shape)));out=out*(1-w)+q*w
    ref=np.median(tolab(im)[(C==0)&(np.abs(pos[...,0])>.66)],axis=0);t=tint(im,ref.astype(np.float32),{k:v for k,v in p.items() if k!='dye'});m=(C==0)
    cut=b['lm']['chin']-.045;x,y,z=[pos[...,k] for k in range(3)];zone=(C==0)&(np.abs(x)<.07)&(np.abs(y-cut)<.018)&(z>b['lm']['z0']);own=np.median(im[zone],axis=0) if zone.sum()>30 else torgb(ref.reshape(1,1,3).astype(np.float32))[0,0]
    nk=im*(ring/own);w=(sm(y,cut-.20,cut-.09)*sm(.24-np.abs(x),0,.08))[...,None];t=t*(1-w)+nk*w;full=np.where(m[...,None],t,out)
    # the paint runs on past the edges of every piece, so that no old colour shows along the seams
    inside=cv2.erode((B['hit']>0).astype(np.uint8),np.ones((3,3)))>0;ix=distance_transform_edt(~inside,return_distances=False,return_indices=True);return full[ix[0],ix[1]].clip(0,1)
def build(p,path=None):
    a=base(p['head']);b=base(p['body']);rng=np.random.default_rng(zlib.crc32(p['id'].encode())+1);A=a['B'];lm=a['lm'];H=lm['H'];fa=A['F'];Pa=a['P'];cen=Pa[fa].mean(1);col=np.clip((A['U'][fa].mean(1)*1024).astype(int),0,1023);cl=a['C'][col[:,1],col[:,0]]
    def headtri(a):
        B=a['B'];P=a['P'];F=B['F'];c=P[F].mean(1);q=np.clip((B['U'][F].mean(1)*1024).astype(int),0,1023);k=a['C'][q[:,1],q[:,0]];cut=a['lm']['chin']-.045;b0=np.isin(B['bone'][F],('Head','HeadTop_End','headfront','Neck')).any(1);r=np.hypot(c[:,0],c[:,2]-a['lm']['z0']);L=tolab(B['im'][q[:,1],q[:,0]]/255.)[0]
        up=(c[:,1]>a['lm']['chin']-.012)&(r<.2);strict=(np.hypot(L[:,1]-a['sk'][1],L[:,2]-a['sk'][2])<(7.5 if a.get('id')==1 else 11));nk=(c[:,1]>cut)&(r<.13)&(k==0)&strict;hr=(k==5)&(r<.2)&(c[:,1]>cut-.12)&(L[:,0]<24);bd=(a['B']['im'] is not None)&(a.get('id')==3)&(c[:,1]>cut-.11)&(r<.2)&(c[:,2]>.03)&(np.hypot(L[:,1],L[:,2])<9)&(L[:,0]<78);nape=(a.get('id')==4)&(k==2)&(c[:,1]>cut-.03)&(r<.115)&(c[:,2]<.06);return up|nk|hr|bd|nape
    a['id']=p['head'];b['id']=p['body']
    if p.get('mix'):a=mix.compose(sys.modules[__name__],a,p['mix'])
    ht=headtri(a);bt=~headtri(b);Fh=fa[ht]
    im,skin=facepaint(p,a);kp=np.zeros((2*N,2*N))
    for t in lm['ex']:kp=np.maximum(kp,sm(1.35-((HX-th2px(t))/25)**2-((HY-y2px(lm['eye'],H))/12)**2,0,.5))
    kp=np.maximum(kp,sm(1.2-((HX-256)/34)**2-((HY-y2px(lm['mouth'],H)-1)/8)**2,0,.4)*(p['head']!=3));im=tint(im,skin,p,p.get('grey',0),p.get('greyc'),rng=rng,keep=kp);rest=tint(A['im'].astype(np.float32)/255,skin,p,p.get('grey',0),p.get('greyc'),rng=rng)
    tex=np.zeros((1024,2048,3),np.float32);tex[:,:1024]=im;tex[:,1024:]=rest;im=cv2.resize(im.astype(np.float32),(N,N),interpolation=cv2.INTER_AREA)
    # which triangles use the face map
    Pt=Pa[Fh];th=np.arctan2(Pt[:,:,0],Pt[:,:,2]-lm['z0']);u=th2px(th);v=y2px(Pt[:,:,1],H);cu,cv=u.mean(1),v.mean(1);r=np.hypot(Pt[:,:,0],Pt[:,:,2]-lm['z0']).mean(1);ins=(u>2).all(1)&(u<N-2).all(1)&(v>2).all(1)&(v<N-2).all(1);i0,j0=np.clip(cv.astype(int),0,N-1),np.clip(cu.astype(int),0,N-1);lo=cv2.erode(a['med'].astype(np.float32),np.ones((13,13)));ins&=r>lo[i0,j0]-.0035;ins&=np.ptp(u,axis=1)<90
    ids=np.where(ht)[0];inv={t:k for k,t in enumerate(a['near'])};UVh=np.where(ins[:,None,None],np.stack([u/1024,v/512],-1),np.stack([.5+A['U'][Fh][...,0]*.5,A['U'][Fh][...,1]],-1))
    hairv=np.zeros(len(Pa));Lv=tolab(A['im'][np.clip((A['U'][:,1]*1024).astype(int),0,1023),np.clip((A['U'][:,0]*1024).astype(int),0,1023)]/255.)[0];hairv=sm(11-np.hypot(Lv[:,1],Lv[:,2]),0,4)
    Qp={k:v*QS for k,v in p.get('q',{}).items()};gate=sm(Pa[:,1],lm['chin']-.045,lm['chin']-.01);Q=mould(Pa,lm,hairv,Qp,gate)
    # sit it on the body: necks meet, and the ring takes the size of the neck below
    jb,ja=b['B']['jp'],A['jp'];off=np.zeros(3)
    if p['head']!=p['body']:
        cutb,cuta=b['lm']['chin']-.045,lm['chin']-.045
        def ring(P,F,sel,y):
            q=P[np.unique(F[sel])];q=q[np.abs(q[:,1]-y)<.016];q=q[(np.abs(q[:,0])<.085)];cz=(q[:,2].min()+q[:,2].max())/2;return np.array([0,y,cz]),(np.abs(q[:,0]).max(),np.ptp(q[:,2])/2)
        nb=(b['C'][np.clip((b['B']['U'][b['B']['F']].mean(1)[:,1]*1024).astype(int),0,1023),np.clip((b['B']['U'][b['B']['F']].mean(1)[:,0]*1024).astype(int),0,1023)]==0);ca,ra=ring(Pa,fa,cl==0,cuta+.004);cb,rb=ring(b['P'],b['B']['F'],nb,cutb-.002)
        off=cb-ca;k=1-sm(Q[:,1],cuta,cuta+.05);sx,sz=[np.clip(y_/x_,.8,1.3) for x_,y_ in zip(ra,rb)];Q[:,0]*=1+(sx-1)*k;Q[:,2]=ca[2]+(Q[:,2]-ca[2])*(1+(sz-1)*k);Q=Q+off;p['_ring']=(np.round(off,3).tolist(),round(float(sx),2),round(float(sz),2))
    # normals after moulding
    fn=np.cross(Q[Fh[:,1]]-Q[Fh[:,0]],Q[Fh[:,2]]-Q[Fh[:,0]]);s=np.unique(np.round(Pa/.0012).astype(int),axis=0,return_inverse=True)[1].ravel();n=np.zeros((s.max()+1,3))
    for k in range(3):np.add.at(n,s[Fh[:,k]],fn)
    n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12);Nh=n[s]
    GM=a.setdefault('gm',facemask(a));rv=np.hypot(Pt[:,:,0],Pt[:,:,2]-lm['z0']);inner=(rv<GM[2][np.clip(v.astype(int),0,N-1),np.clip(u.astype(int),0,N-1)]+.0035).all(1)&(np.abs(th)<1.2).all(1)&(np.ptp(u,axis=1)<120);dropt=(ins|inner)&(GM[1][np.clip(v.astype(int),0,N-1),np.clip(u.astype(int),0,N-1)]>0).all(1)&(GM[1][i0,j0]>0);Fh=Fh[~dropt];UVh=UVh[~dropt]
    key=np.c_[Fh.reshape(-1),np.round(UVh.reshape(-1,2)*8192).astype(int)];uq,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();vi=uq[:,0];HP,HN,HU,HF=Q[vi],Nh[vi],UVh.reshape(-1,2)[first],inv.reshape(-1,3)
    # weights: by joint name, from its own rig
    nmb=b['B']['nm'];mp=np.array([nmb.index(x) for x in A['nm']]);HJ,HW=mp[A['J'][vi]].astype(np.uint8),A['W'][vi].astype(np.float32)
    # lining behind the thin gaps that are left
    R=a['med'];LP=[];LU=[];st=8
    cells=[(r_,c_) for r_ in range(10,int(y2px(lm['chin'],H))-14,st) for c_ in range(30,N-30-st,st) if a['hole'][r_:r_+st,c_:c_+st].any() and R[r_:r_+st+1,c_:c_+st+1].min()>.03 and np.ptp(R[r_:r_+st+1,c_:c_+st+1])<.02 and not(p.get('mix') and a['gm'][1][r_:r_+st,c_:c_+st].all())]
    def pt(r_,c_):t=(c_/N*2-1)*TM;q=R[min(r_,N-1),min(c_,N-1)]-.0022;return [q*np.sin(t),H-.03-r_/N*.29,lm['z0']+q*np.cos(t)]
    for r_,c_ in cells:LP+=[pt(r_,c_),pt(r_+st,c_),pt(r_+st,c_+st),pt(r_,c_+st)];LU+=[[c_/1024,r_/512],[c_/1024,(r_+st)/512],[(c_+st)/1024,(r_+st)/512],[(c_+st)/1024,r_/512]]
    if LP:
        LP=np.array(LP);g2=sm(LP[:,1],lm['chin']-.045,lm['chin']-.01);dd=mould(np.vstack([LP,Pa]),lm,np.r_[np.zeros(len(LP)),hairv],Qp,np.r_[g2,gate])[:len(LP)]+off;o=len(HP);k=np.arange(len(LP)//4)*4+o;LN=dd-np.array([0,0,lm['z0']])-off;LN[:,1]=0;LN/=np.linalg.norm(LN,axis=1,keepdims=True)
        jn=nmb.index('Head');HP=np.vstack([HP,dd]);HN=np.vstack([HN,LN]);HU=np.vstack([HU,LU]);HF=np.vstack([HF,np.c_[k,k+1,k+2],np.c_[k,k+2,k+3]]);J=np.zeros((len(dd),4),np.uint8);J[:,0]=jn;W=np.zeros((len(dd),4),np.float32);W[:,0]=1;HJ=np.vstack([HJ,J]);HW=np.vstack([HW,W])
    M,E,RS=GM;st=6;rs,cs=np.arange(6,N-4,st),np.arange(6,N-4,st);on=M[np.ix_(rs,cs)]>0;gi=-np.ones(on.shape,int);gi[on]=np.arange(on.sum());ri,ci=np.nonzero(on);rr,cc=rs[ri],cs[ci];tt=(cc/N*2-1)*TM;q=RS[rr,cc]-.0011*(1-sm(cv2.distanceTransform(M,cv2.DIST_L2,5)[rr,cc],0,14));GP=np.c_[q*np.sin(tt),H-.03-rr/N*.29,lm['z0']+q*np.cos(tt)]
    A_,B_,C_,D2=gi[:-1,:-1],gi[1:,:-1],gi[1:,1:],gi[:-1,1:];ok=(A_>=0)&(B_>=0)&(C_>=0)&(D2>=0);GF=np.vstack([np.c_[A_[ok],B_[ok],C_[ok]],np.c_[A_[ok],C_[ok],D2[ok]]]);g2=sm(GP[:,1],lm['chin']-.045,lm['chin']-.01);GQ=mould(np.vstack([GP,Pa]),lm,np.r_[np.zeros(len(GP)),hairv],Qp,np.r_[g2,gate])[:len(GP)]
    if p['head']!=p['body']:k=1-sm(GQ[:,1],cuta,cuta+.05);GQ[:,0]*=1+(sx-1)*k;GQ[:,2]=ca[2]+(GQ[:,2]-ca[2])*(1+(sz-1)*k);GQ=GQ+off
    fn=np.cross(GQ[GF[:,1]]-GQ[GF[:,0]],GQ[GF[:,2]]-GQ[GF[:,0]]);GN=np.zeros_like(GQ)
    for k in range(3):np.add.at(GN,GF[:,k],fn)
    GN/=np.maximum(np.linalg.norm(GN,axis=1,keepdims=True),1e-12);near=cKDTree(Pa).query(GP)[1];o=len(HP);HP=np.vstack([HP,GQ]);HN=np.vstack([HN,GN]);HU=np.vstack([HU,np.c_[cc/1024,rr/512]]);HF=np.vstack([HF,GF+o]);HJ=np.vstack([HJ,mp[A['J'][near]].astype(np.uint8)]);HW=np.vstack([HW,A['W'][near].astype(np.float32)])
    g=Glb(D_+f'village-0{p["body"]}.glb');Fb=b['B']['F'][bt];used=np.unique(Fb);ix=-np.ones(len(b['P']),int);ix[used]=np.arange(len(used))
    zr=(np.abs(A['pos'][...,0])<.07)&(np.abs(A['pos'][...,1]-(lm['chin']-.045))<.02)&(A['pos'][...,2]>lm['z0'])&(a['C']==0);full=tint(A['im'].astype(np.float32)/255,skin,p);ringc=np.median(full[zr],axis=0) if zr.sum()>30 else np.array(p['tone'])*.8
    body=dress(p,b,ringc);pr=g.prim();old={k:g.attr(k) for k in('NORMAL','TEXCOORD_0','JOINTS_0','WEIGHTS_0')}
    def put(prim,P,N_,U,J,W,F):
        g.j['meshes'][0]['primitives'].insert(0,prim);prim['attributes']={}
        for k,v in(('POSITION',P.astype(np.float32)),('NORMAL',N_.astype(np.float32)),('TEXCOORD_0',U.astype(np.float32)),('JOINTS_0',J.astype(np.uint8)),('WEIGHTS_0',W.astype(np.float32)),('indices',F.reshape(-1,1).astype(np.uint32 if len(P)>65535 else np.uint16))):g.setattr(k,v)
    g.j['meshes'][0]['primitives']=[]
    put(dict(material=0),b['P'][used],b['N'][used],old['TEXCOORD_0'][used],old['JOINTS_0'][used],old['WEIGHTS_0'][used],ix[Fb])
    wear=[];cloth=None
    if p.get('hat'):
        kind=p['hat'];cc_=p.get('hatc')
        if cc_ is None:m=body[(b['C']==2)];cc_=[np.median(m,0),np.percentile(m,8,axis=0)]
        # hair stays under the cloth
        HP,hp,hu,hf,cloth,hw=mix.hat(kind,HP,lm,off,Q,cc_,rng);wear.append((hp,hu,hf,hw))
    if p.get('glasses'):
        px=lambda x,y:RS[int(np.clip(y2px(y,H),0,N-1)),int(np.clip(th2px(x),0,N-1))];xe=[px(t,lm['eye'])*np.sin(t) for t in lm['ex']];sel=(np.abs(GQ[:,1]-off[1]-lm['eye']-.008)<.012)&(np.abs(GQ[:,0])<.05);ff=GQ[:,2][sel].max()+.004;ear=px(1.33,lm['eye'])*np.sin(1.33)+.001;gp,gf=mix.glasses((xe[0],xe[1],lm['eye']+off[1]+.001,ff,ear));wear.append((gp,np.full((len(gp),2),.96),gf,np.ones(len(gp))))
        if cloth is None:cloth=np.full((16,16,3),.03)
    put(dict(material=1),HP,HN,HU,HJ,HW,HF)
    if wear:
        WP=np.vstack([w[0] for w in wear]);WU=np.vstack([w[1] for w in wear]);WH=np.concatenate([w[3] for w in wear]);o=0;WF=[]
        for w in wear:WF.append(w[2]+o);o+=len(w[0])
        WF=np.vstack(WF);fn=np.cross(WP[WF[:,1]]-WP[WF[:,0]],WP[WF[:,2]]-WP[WF[:,0]]);WN=np.zeros_like(WP)
        for k in range(3):np.add.at(WN,WF[:,k],fn)
        n0=97
        if p.get('hat'):
            for r_ in range(36):e=WN[r_*n0]+WN[r_*n0+96];WN[r_*n0]=WN[r_*n0+96]=e
            WN[:n0]=[0,1,0]
        WN/=np.maximum(np.linalg.norm(WN,axis=1,keepdims=True),1e-12)
        if p.get('hat') and ((WP[:n0*20]-WP[:n0*20].mean(0))*WN[:n0*20]).sum()<0:WF=WF[:,::-1];WN*=-1;WN[:n0]=[0,1,0]
        WJ=np.zeros((len(WP),4),np.uint8);WJ[:,0]=nmb.index('Head');WJ[:,1]=nmb.index('Neck');WW=np.zeros((len(WP),4),np.float32);WW[:,0]=WH;WW[:,1]=1-WH;put(dict(material=2),WP,WN,WU,WJ,WW,WF)
    # textures: 0 body normal, 1 body colour, 2 body rough; 3 head colour, 4 head normal
    g.setimg(1,(body*255).astype(np.uint8),86);hmap=gaussian_filter(im.mean(-1),.7);hmap=hmap-gaussian_filter(hmap,6);gx=np.gradient(hmap,axis=1);gy=np.gradient(hmap,axis=0);k=2.0;nm=np.dstack([-gx*k,gy*k,np.ones_like(gx)]);nm/=np.linalg.norm(nm,axis=2,keepdims=True)
    NT=np.zeros((512,1024,3),np.uint8);NT[:,:512]=((nm*.5+.5)*255);NT[:,512:]=cv2.resize(Glb(D_+f'village-0{p["head"]}.glb').img(0),(512,512),interpolation=cv2.INTER_AREA)
    for arr,q in(((tex*255).astype(np.uint8),90),(NT,85)):g.j['images'].append(dict(mimeType='image/webp'));g.setimg(len(g.j['images'])-1,arr,q);g.j['textures'].append(dict(sampler=0,extensions=dict(EXT_texture_webp=dict(source=len(g.j['images'])-1))))
    n=len(g.j['textures']);g.j['materials'].append(dict(name='Head',doubleSided=True,normalTexture=dict(index=n-1,scale=.8),pbrMetallicRoughness=dict(baseColorTexture=dict(index=n-2),metallicFactor=0,roughnessFactor=.66)))
    if wear:
        g.j['images'].append(dict(mimeType='image/webp'));g.setimg(len(g.j['images'])-1,(cloth*255).astype(np.uint8),84);g.j['textures'].append(dict(sampler=0,extensions=dict(EXT_texture_webp=dict(source=len(g.j['images'])-1))));g.j['materials'].append(dict(name='Wear',doubleSided=True,pbrMetallicRoughness=dict(baseColorTexture=dict(index=len(g.j['textures'])-1),metallicFactor=0,roughnessFactor=.88)))
    g.save(path or f"../glb/v_{p['id']}.glb");return p['id'],len(HF),len(Fb),int(ins.sum()),len(cells),p.get('_ring')
D_='/home/user/test/bangladesh-3d/characters/'
def go(p):return build(p)
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    from people import PEOPLE
    pick=[p for p in PEOPLE if len(sys.argv)<2 or p['id'] in sys.argv[1:]]
    with ProcessPoolExecutor(4) as e:
        for r in e.map(go,pick):print(*r)
