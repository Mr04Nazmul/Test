"""Even skin on the sides of the face and a soft passage from jaw to neck."""
import sys,numpy as np,cv2
from scipy.spatial import cKDTree
from scipy.ndimage import distance_transform_edt
from glb import Glb
from whole import rast_
S='/work/glb/';HD='/work/ai/head/'
st=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def tex(g,m):t=g.j['materials'][m]['pbrMetallicRoughness']['baseColorTexture']['index'];return g.tex(t)
def run(id):
    a=Glb(S+f'v_{id}.glb');g=Glb(S+f'v_w_{id}.glb');im=a.img(tex(a,1)).astype(np.float32);TS=im.shape[0]
    p=[q for q in a.j['meshes'][0]['primitives'] if q['material']==1][0];P=a.acc(p['attributes']['POSITION']);N=a.acc(p['attributes']['NORMAL']);U=a.acc(p['attributes']['TEXCOORD_0']);F=a.acc(p['indices']).reshape(-1,3).astype(int)
    sv=TS/(TS+64.);neck=(U[F][:,:,1].min(1)>sv+.008);HF=F[~neck];NP=P[np.unique(F[neck])]
    X=rast_(U*TS,HF,P,TS);NN=rast_(U*TS,HF,N,TS);M=np.abs(X).sum(2)>0;ys,xs=np.nonzero(M);x=X[ys,xs];n=NN[ys,xs];c=cv2.cvtColor(im/255,cv2.COLOR_RGB2LAB);l=c[ys,xs]
    h=np.load(HD+id+'.npz');k=1.08
    from people import PEOPLE;k=[q for q in PEOPLE if q['id']==id][0].get('size',1.08)
    y0=np.median(x[:,1])*0+(P[:len(h['P']),1]-h['P'][:,1]*k).mean();ye,ym,yn=[h[q]*k+y0 for q in('eye','mouth','nose')];z0=float((P[:len(h['P']),2]-h['P'][:,2]*k).mean()+h['zear']*k)
    front=np.clip(n[:,2],0,1);sk=np.hypot(l[:,1],l[:,2])
    ref=np.median(l[(front>.8)&(np.abs(x[:,1]-yn)<.02)&(np.abs(x[:,0])>.02)],0);skin=(sk>max(7,np.hypot(ref[1],ref[2])*.42))&(l[:,0]>ref[0]*.45)
    beard=(np.abs(x[:,0])<.09)&(x[:,1]<ym)&(front>.3);hairy=(np.hypot(*l[beard][:,1:].T)<np.hypot(ref[1],ref[2])*.5).mean()
    side=np.maximum(st(np.abs(x[:,0]),.026,.044)*st(.95-front,0,.2)*st(np.hypot(np.abs(x[:,0]),(x[:,1]-ym)*1.2),.028,.040),0)*st(ye-.002-x[:,1],0,.014);ear=(x[:,2]<z0+.016)&(x[:,1]>yn-.022);side=side*(~ear)
    if hairy>.5:side=side*st(x[:,1],ym-.004,ym+.012)
    # dark streaks count as skin here, hair does not
    rng=np.random.default_rng(3);sub=rng.permutation(len(x))[:45000];t=cKDTree(x[sub]);tgt=np.nonzero(side>0)[0];ls=l[sub].copy();ws=(.04+front[sub]**2)*np.where(skin[sub],1,.0005)*np.where(l[sub][:,0]>ref[0]*.62,1,.12)*np.where((x[sub][:,2]<z0+.012)&(x[sub][:,1]>yn-.022),.05,1)
    keep=skin|((x[:,1]<yn+.014)&(hairy<.5)&((x[:,2]>z0+.012)|(x[:,1]<yn-.03)));
    if hairy<.5:   # dark islands on the cheek are no hair
        di,ii=t.query(x[tgt],k=260,distance_upper_bound=.017,workers=2);ok=np.isfinite(di);ii=np.where(ok,ii,0);fr=(skin[sub][ii]*ok).sum(1)/np.maximum(ok.sum(1),1);kp=keep[tgt]|(fr>.5)|((x[tgt][:,1]<(ye+yn)/2+.004)&(x[tgt][:,2]>z0+.020));keep[tgt]=kp
    tgt=tgt[keep[tgt]];tc=tgt[rng.permutation(len(tgt))[:9000]];d,i=t.query(x[tc],k=1500,distance_upper_bound=.05,workers=2);ok=np.isfinite(d);i=np.where(ok,i,0);w=np.where(ok,np.exp(-(d/.026)**2),0)*ws[i];out=(ls[i]*w[...,None]).sum(1)/np.maximum(w.sum(1),1e-9)[:,None];good=w.sum(1)>1e-3
    d,i=cKDTree(x[tc][good]).query(x[tgt],k=6);w=np.exp(-(d/.004)**2)+1e-9;q=(out[good][i]*w[...,None]).sum(1)/w.sum(1)[:,None]
    a_=side[tgt][:,None];dk=st(ref[0]*.95-l[tgt][:,0],0,ref[0]*.2)[:,None]*0+1;q[:,0]=q[:,0]*(1-.06*st(np.abs(x[tgt][:,0]),.05,.075))+rng.normal(size=len(q))*.5;l[tgt]=l[tgt]*(1-a_*.94*dk)+q*a_*.94*dk
    # the jaw goes over into the neck
    strip=cv2.cvtColor(im[int(sv*TS)+12:int(sv*TS)+16].mean((0,1)).reshape(1,1,3)/255,cv2.COLOR_RGB2LAB)[0,0];d,_=cKDTree(NP).query(x,distance_upper_bound=.05);hair=~(skin|(x[:,2]>z0));w=((1-st(d,.003,.024))*(x[:,1]<ym-.005)*(~hair))[:,None]*(.0 if hairy>.5 else 1);l=l*(1-w)+strip*w
    c[ys,xs]=l;o=cv2.cvtColor(c,cv2.COLOR_LAB2RGB)*255;e=distance_transform_edt(~M,return_distances=False,return_indices=True);m2=np.arange(TS)<int(sv*TS)-2;oo=o[e[0],e[1]];im2=np.where(M[...,None],o,np.where(m2[:,None,None],oo,im))
    if hairy<=.5:
        t2=cKDTree(P);vs=st(np.abs(P[:,0]),.026,.044)*st(.95-np.clip(N[:,2],0,1),0,.2)*st(ye-.002-P[:,1],0,.014)*(~((P[:,2]<z0+.016)&(P[:,1]>yn-.022)))*(P[:,2]>z0-.03);vs[np.unique(F[neck])]=0;d,i=t2.query(P,k=80,distance_upper_bound=.016);ok=np.isfinite(d);i=np.where(ok,i,0);wv=np.where(ok,np.exp(-(d/.009)**2),0)*np.clip((N[i]*N[:,None]).sum(2)-.2,0,1);A=(N[i]*wv[...,None]).sum(1);A/=np.maximum(np.linalg.norm(A,axis=1,keepdims=True),1e-6);N2=N*(1-vs[:,None]*.85)+A*vs[:,None]*.85;N2/=np.maximum(np.linalg.norm(N2,axis=1,keepdims=True),1e-6)
        pr=g.j['meshes'][0]['primitives'];ix=[q['material'] for q in pr].index(1);pr.insert(0,pr.pop(ix));g.setattr('NORMAL',N2.astype(np.float32));pr.insert(ix,pr.pop(0))
    g.setimg(tex(g,1),im2.clip(0,255).astype(np.uint8),90);g.save(S+f'v_w_{id}.glb');return id,'beard %.2f'%hairy,ref.round(1)
if __name__=='__main__':
    for i in sys.argv[1:]:print(*run(i),flush=True)
