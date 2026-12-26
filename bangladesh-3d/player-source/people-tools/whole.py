"""The dressed body cast anew as one closed, smooth skin: no gaps, no torn edges."""
import scipy.sparse.csgraph,sys,time,numpy as np,cv2,trimesh,fast_simplification,xatlas,scipy.sparse as sp
from scipy.ndimage import distance_transform_edt,gaussian_filter,label,binary_fill_holes
from scipy.spatial import cKDTree
from skimage import measure
from glb import Glb
import village as V_
from village import base,dress
from people import PEOPLE
HD='/work/ai/head/'
HEM={1:.925,3:.525,5:.885,6:.885};H=.002;C=.0036;S='/work/glb/'
st=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def samples(P,F,step,rng):
    a,b,c=P[F[:,0]],P[F[:,1]],P[F[:,2]];ar=np.linalg.norm(np.cross(b-a,c-a),axis=1)/2;n=np.maximum(3,np.ceil(ar/step**2)).astype(int);f=np.repeat(np.arange(len(F)),n);u=rng.random((len(f),2));s=u.sum(1)>1;u[s]=1-u[s]
    return f,np.c_[1-u.sum(1),u]
def smooth(P,F,n,l=.5,m=-.52):
    e=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);A=sp.coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(len(P),len(P))).tocsr();A.data[:]=1;D=sp.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
    for i in range(n):
        for k in(l,m):P=P+k*(D@P-P)
    return P,D
def cast(X,near,plug,lo,hi,jx,jy):
    """level field on a box; near: tree of the surface"""
    ax=[np.arange(np.floor(lo[i]/H),np.ceil(hi[i]/H)+1)*H for i in range(3)];sh=tuple(map(len,ax));occ=np.zeros(sh,bool);o=np.array([a[0] for a in ax]);k=np.round((X-o)/H).astype(int);ok=((k>=0)&(k<sh)).all(1);occ[tuple(k[ok].T)]=1
    U=distance_transform_edt(~occ).astype(np.float32)*H;band=np.argwhere(U<.0095);U[tuple(band.T)]=near.query(band*H+o,workers=2)[0]
    xx,yy,zz=np.meshgrid(*ax,indexing='ij',sparse=True)
    if plug:U[(np.abs(yy-plug[0])<H*1.1)&((xx**2+(zz-plug[1])**2)<plug[2]**2)]=0
    R=.0062-.0028*st(np.abs(xx),jx-.02,jx+.02)-.002*(1-st(yy,.10,.16))
    # solid inside: whatever a slice of the wall goes all the way round is flesh
    fr=U>R
    for i in range(sh[0]):
        if abs(ax[0][i])>.20:fr[i]=~binary_fill_holes(~fr[i])
    c=np.abs(ax[0])<.31
    if c.any():
        for i in range(sh[1]):
            if ax[1][i]<jy-.02:fr[c,i]=~binary_fill_holes(~fr[c,i])
    j0=int(np.searchsorted(ax[1],jy-.05))
    for i in range(sh[0]):   # the shoulders are solid too, on both sides of the neck
        if .078<abs(ax[0][i])<.32:fr[i,j0:]=~binary_fill_holes(~fr[i,j0:])
    l,_=label(fr);b=np.unique(np.r_[l[0].ravel(),l[-1].ravel(),l[:,0].ravel(),l[:,-1].ravel(),l[:,:,0].ravel(),l[:,:,-1].ravel()]);out=np.isin(l,b[b>0]);del l,fr
    D=distance_transform_edt(~out).astype(np.float32)*H;t=np.clip((U-R)/H,-1,1);D=np.where(out,-np.minimum(U-R,.01),D-H*.5);D=gaussian_filter(D,.9)-(R-C*st(R,.0034,.0062)-.0016*(1-st(R,.0034,.0062)));return D.astype(np.float32),o
def rast_(px,T,A,TS):
    o=np.zeros((TS,TS,3),np.float32)
    for a in T:
        x=px[a];l=np.maximum(np.floor(x.min(0)-1).astype(int),0);h=np.minimum(np.ceil(x.max(0)+1).astype(int),TS-1);gx,gy=np.meshgrid(np.arange(l[0],h[0]+1),np.arange(l[1],h[1]+1));d=(x[1,0]-x[0,0])*(x[2,1]-x[0,1])-(x[2,0]-x[0,0])*(x[1,1]-x[0,1])
        if abs(d)<1e-9:continue
        cx,cy=gx+.5-x[0,0],gy+.5-x[0,1];b1=(cx*(x[2,1]-x[0,1])-(x[2,0]-x[0,0])*cy)/d;b2=((x[1,0]-x[0,0])*cy-cx*(x[1,1]-x[0,1]))/d;b0=1-b1-b2;e=.7/max(np.sqrt(abs(d)),1);ok=(b0>-e)&(b1>-e)&(b2>-e);ok&=(o[gy,gx].sum(2)==0)|((b0>=0)&(b1>=0)&(b2>=0));o[gy[ok],gx[ok]]=np.stack([b0[ok],b1[ok],b2[ok]],1)@A[a]+1e-9
    return o
def body(id,faces=30000,TS=1536):
    t0=time.time();rng=np.random.default_rng(5);g=Glb(S+f'v_{id}.glb');pr=g.j['meshes'][0]['primitives'];ix=[p['material'] for p in pr].index(0);p=pr[ix];at={k:g.acc(v) for k,v in p['attributes'].items()};P=at['POSITION'].astype(float);F=g.acc(p['indices']).reshape(-1,3).astype(int)
    nm=[g.j['nodes'][i]['name'].split(':')[-1] for i in g.j['skins'][0]['joints']];ib=g.acc(g.j['skins'][0]['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);J={n:np.linalg.inv(ib[i])[:3,3] for i,n in enumerate(nm)}
    hd=[g.acc(q['attributes']['POSITION']).astype(float) for q in pr if q['material']];hf=[g.acc(q['indices']).reshape(-1,3).astype(int) for q in pr if q['material']]
    f,w=samples(P,F,.0011,rng);X=(P[F[f]]*w[...,None]).sum(1);near=cKDTree(X);jx=abs(J['LeftHand'][0])+.01
    G_='geo_'+id+'.npz'
    top=P[np.hypot(P[:,0],P[:,2]-J['Neck'][2])<.10][:,1].max();plug=(top-.085,J['Neck'][2],.10)
    if not REPAINT:
        e=.30;zc=J['Neck'][2];rr=np.hypot(X[:,0],X[:,2]-zc);an=np.arctan2(X[:,0],-(X[:,2]-zc));nb=60;ns=(rr>.05)&(rr<.125)&(X[:,1]>top-.10);ty=np.full(nb,np.nan);tr=ty.copy();bn=((an+np.pi)/(2*np.pi)*nb).astype(int)%nb
        for i in range(nb):
            y_=ns&(bn==i)
            if y_.sum()>20:ty[i]=np.percentile(X[y_,1],99.5);tr[i]=np.median(rr[y_&(X[:,1]>ty[i]-.006)])
        ca=(np.arange(nb)+.5)/nb*2*np.pi-np.pi;bk=np.abs(ca)<1.75;lv=np.nanpercentile(ty[bk],70);ok=bk&(ty>lv-.004);ex=[]
        if ok.sum()>5:
            for i in np.nonzero(bk)[0]:
                if not ty[i]>lv-.004:
                    R_=np.interp(ca[i],ca[ok],tr[ok]);y0=lv-.05 if np.isnan(ty[i]) else ty[i]-.004;r0_=R_ if np.isnan(tr[i]) else tr[i];gy,ga=np.meshgrid(np.arange(y0,lv,.0012),np.linspace(ca[i]-.055,ca[i]+.055,10));u_=((gy-y0)/max(lv-y0,1e-3)).ravel();rg=r0_*(1-u_)+R_*u_;ex.append(np.c_[rg*np.sin(ga.ravel()),gy.ravel(),zc-rg*np.cos(ga.ravel())])
        X0=X;X=np.vstack([X]+ex);n3=near;near=cKDTree(X) if ex else near;print(id,'rim filled',len(ex),flush=True);lo,hi=X.min(0)-.016,X.max(0)+.016;V=[];T=[];n=0
        for a,b in((lo[0],-e),(-e,e),(e,hi[0])):
            s=(X[:,0]>a-.03)&(X[:,0]<b+.03);l,h=X[s].min(0)-.016,X[s].max(0)+.016;l[0],h[0]=max(a-.02,lo[0]),min(b+.02,hi[0]);D,o=cast(X[s],near,None,l,h,jx,J['Neck'][1])
            i0=0 if a==lo[0] else int(round((a-o[0])/H));i1=D.shape[0] if b==hi[0] else int(round((b-o[0])/H))+1
            v,t,_,_=measure.marching_cubes(D[i0:i1],0);v=v*H+o+[i0*H,0,0];V.append(v);T.append(t+n);n+=len(v);del D
        X=X0;near=n3;m=trimesh.Trimesh(np.vstack(V),np.vstack(T),process=False);m.merge_vertices(digits_vertex=5);m.update_faces(m.nondegenerate_faces());m.remove_unreferenced_vertices()
        if m.volume<0:m.invert()
        c=trimesh.graph.connected_component_labels(m.edges_unique,len(m.vertices));big=np.bincount(c);m.update_faces((big[c]>1500)[m.faces[:,0]]);m.remove_unreferenced_vertices();t1=time.time()
        v,t=fast_simplification.simplify(m.vertices.astype(np.float32),m.faces.astype(np.int32),target_count=140000);v=v.astype(float);t=t.astype(int);hand=st(np.abs(v[:,0]),jx-.03,jx+.03)[:,None];vs,_=smooth(v,t,9);v2,_=smooth(v,t,2);v=vs*(1-hand)+v2*hand
        fine=trimesh.Trimesh(v,t,process=False);v=v-np.array(fine.vertex_normals)*(.0009*st(v[:,1],.10,.17)[:,None]*(1-hand)+.0006);fine=trimesh.Trimesh(v,t,process=False);fn=np.array(fine.vertex_normals)
        # what nobody can ever see goes: linings, the inside of the trunk
        allm=trimesh.util.concatenate([fine]+[trimesh.Trimesh(a,b,process=False) for a,b in zip(hd,hf)]);ctr=fine.triangles_center;N=fine.face_normals;seen=(ctr[:,1]<.55*J['Hips'][1])|((np.hypot(ctr[:,0],ctr[:,2]-J['Neck'][2])<.17)&(ctr[:,1]>top-.06));ray=trimesh.ray.ray_pyembree.RayMeshIntersector(allm)
        for k in range(28):
            q=np.nonzero(~seen)[0];d=rng.normal(size=(len(q),3));d/=np.linalg.norm(d,axis=1,keepdims=True);d=d+N[q]*1.02;d/=np.linalg.norm(d,axis=1,keepdims=True);seen[q[~ray.intersects_any(ctr[q]+N[q]*.0012,d)]]=1
        for k in range(5):vs_=np.zeros(len(v),bool);vs_[t[seen]]=1;seen=vs_[t].any(1)
        # small blind spots in the middle of the cloth stay, or they would be holes
        u=np.nonzero(~seen)[0]
        if len(u):
            aj=fine.face_adjacency;aj=aj[(~seen[aj]).all(1)];nc,lc=sp.csgraph.connected_components(sp.coo_matrix((np.ones(len(aj)),(aj[:,0],aj[:,1])),(len(t),len(t))),directed=False);cn=np.bincount(lc);seen|=cn[lc]<60
        fine.update_faces(seen);fine.remove_unreferenced_vertices()
        c=trimesh.graph.connected_component_labels(fine.edges_unique,len(fine.vertices));big=np.bincount(c);fine.update_faces((big[c]>120)[fine.faces[:,0]]);fine.remove_unreferenced_vertices()
        q,t=fast_simplification.simplify(np.array(fine.vertices,np.float32),np.array(fine.faces,np.int32),target_count=faces);q=q.astype(float);t=t.astype(int);t2=time.time()
        nk=cKDTree(v);dd,ii=nk.query(q,k=14);gn=np.array(trimesh.Trimesh(q,t,process=False).vertex_normals);NN=(fn[ii]*(np.exp(-(dd/.005)**2)*np.clip((fn[ii]*gn[:,None]).sum(2)-.15,0,1)**2)[...,None]).sum(1)+gn*.02;NN=np.where((NN*gn).sum(1)[:,None]>0,NN,gn);NN/=np.maximum(np.linalg.norm(NN,axis=1,keepdims=True),1e-9)
        # weights: from the old skin, evened out along the new one
        W0=np.zeros((len(P),len(nm)),np.float32);np.put_along_axis(W0,at['JOINTS_0'].astype(int),0,1)
        for k in range(4):np.add.at(W0,(np.arange(len(P)),at['JOINTS_0'][:,k].astype(int)),at['WEIGHTS_0'][:,k])
        dd,ii=near.query(q,k=10,workers=2);k_=np.exp(-(dd/(dd[:,:1]+.003))**2);W=np.zeros((len(q),len(nm)))
        for j in range(10):W+=k_[:,j,None]*(W0[F[f[ii[:,j]]]]*w[ii[:,j]][...,None]).sum(1)
        W/=W.sum(1,keepdims=True);_,L=smooth(q,t,0);hand=st(np.abs(q[:,0]),jx-.06,jx+.0)[:,None]
        for k in range(14):W=W+(L@W-W)*.6*(1-hand*(k>1))
        # new sheet, the colours carried over
        at_=xatlas.Atlas();at_.add_mesh(q.astype(np.float32),t.astype(np.uint32),NN.astype(np.float32));co=xatlas.ChartOptions();co.max_cost=4.;po=xatlas.PackOptions();po.resolution=TS;po.padding=3;po.bilinear=True;at_.generate(co,po);vm,T,UV=at_[0];T=T.astype(int);wr=(np.cross(q[vm][T[:,1]]-q[vm][T[:,0]],q[vm][T[:,2]]-q[vm][T[:,0]])*NN[vm][T].sum(1)).sum(1)<0;T[wr]=T[wr][:,::-1];t3=time.time();np.savez(G_,q=q,t=t,NN=NN,W=W,vm=vm,T=T,UV=UV);print(id,'cast %.0f clean %.0f uv %.0f'%(t1-t0,t2-t1,t3-t2),flush=True)
    z_=np.load(G_);q,t,NN,W,vm,T,UV=[z_[k] for k in('q','t','NN','W','vm','T','UV')];_,L=smooth(q,t,0)
    NN=np.nan_to_num(NN);rim=((np.hypot(q[:,0],q[:,2]-J['Neck'][2])<.19)&(q[:,1]>top-.05))[:,None]
    for k in range(9):
        ln=np.linalg.norm(NN,axis=1,keepdims=True);m_=L@NN;NN=np.where(ln<.5,m_,np.where(k<2,NN*.7+m_*.3,NN*(1-.5*rim)+m_*.5*rim));ln=np.linalg.norm(NN,axis=1,keepdims=True);NN=np.where(ln>1e-3,NN/np.maximum(ln,1e-3),0)
    # collar rims and the skin of the breast lose their last notches
    nr=np.hypot(q[:,0],q[:,2]-J['Neck'][2]);C1=base([x for x in PEOPLE if x['id']==id][0]['body'])['C'];nn_=near.query(q,k=12,workers=2)[1];uv1=((at['TEXCOORD_0'][F[f[nn_]]]*w[nn_][...,None]).sum(2)*C1.shape[0]).astype(int).clip(0,C1.shape[0]-1);bare=((C1[uv1[...,1],uv1[...,0]]==0).mean(1)>.5)&(np.abs(q[:,0])<.17)&(q[:,1]>1.15)
    b_=(L@bare.astype(float));b_=b_*bare;rm=(1-st(nr,.13,.19))*st(q[:,1],top-.05,top-.025)
    a_=np.where(bare,.8*st(b_,.3,.9),0)[:,None];rm=(rm*(a_[:,0]==0))[:,None]
    for k in range(10):q=q+(L@q-q)*a_
    q=q+NN*(.0022*b_)[:,None];gm=np.array(trimesh.Trimesh(q,t,process=False).vertex_normals);a_=np.clip(a_*1.3,0,1);gm=np.where((gm*NN).sum(1)[:,None]<0,-gm,gm);NN=NN*(1-a_)+gm*a_
    for k in range(3):NN=NN+(L@NN-NN)*.5*a_
    NN/=np.maximum(np.linalg.norm(NN,axis=1,keepdims=True),1e-3)
    # little folds the thinning left in smooth cloth are drawn flat
    for k in range(12):
        fnq=np.cross(q[t[:,1]]-q[t[:,0]],q[t[:,2]]-q[t[:,0]]);fnq/=np.maximum(np.linalg.norm(fnq,axis=1,keepdims=True),1e-12);flat=np.linalg.norm(L@NN,axis=1)>.80;bad=((fnq[:,None]*NN[t]).sum(2)<.25).any(1)&flat[t].all(1);bv=np.zeros(len(q),bool);bv[t[bad]]=1
        if not bv.any():break
        q=np.where(bv[:,None],q+(L@q-q)*.7,q)
    print(id,'folds left',int(bad.sum()),flush=True)
    at_=xatlas.Atlas();at_.add_mesh(q.astype(np.float32),t.astype(np.uint32),NN.astype(np.float32));co=xatlas.ChartOptions();co.max_cost=4.;po=xatlas.PackOptions();po.resolution=TS;po.padding=7;po.bilinear=True;at_.generate(co,po);vm,T,UV=at_[0];T=T.astype(int);wr=(np.cross(q[vm][T[:,1]]-q[vm][T[:,0]],q[vm][T[:,2]]-q[vm][T[:,0]])*NN[vm][T].sum(1)).sum(1)<0;T[wr]=T[wr][:,::-1]
    print(id,'sheet',at_.width,at_.height,at_.atlas_count,round(float(at_.utilization),2),len(vm),flush=True)
    px=UV*TS;PM=np.zeros((TS,TS,3),np.float32);NM=np.zeros((TS,TS,3),np.float32);M=np.zeros((TS,TS),bool);Q=q[vm];QN=NN[vm]
    for a in T:
        x=px[a];l=np.maximum(np.floor(x.min(0)-1).astype(int),0);h=np.minimum(np.ceil(x.max(0)+1).astype(int),TS-1);gx,gy=np.meshgrid(np.arange(l[0],h[0]+1),np.arange(l[1],h[1]+1));d=(x[1,0]-x[0,0])*(x[2,1]-x[0,1])-(x[2,0]-x[0,0])*(x[1,1]-x[0,1])
        if abs(d)<1e-9:continue
        cx,cy=gx+.5-x[0,0],gy+.5-x[0,1];b1=(cx*(x[2,1]-x[0,1])-(x[2,0]-x[0,0])*cy)/d;b2=((x[1,0]-x[0,0])*cy-cx*(x[1,1]-x[0,1]))/d;b0=1-b1-b2;eps=.7/max(np.sqrt(abs(d)),1);ok=(b0>-eps)&(b1>-eps)&(b2>-eps);ok&=~M[gy,gx]|((b0>=0)&(b1>=0)&(b2>=0))
        B=np.stack([b0[ok],b1[ok],b2[ok]],1);PM[gy[ok],gx[ok]]=B@Q[a];NM[gy[ok],gx[ok]]=B@QN[a];M[gy[ok],gx[ok]]=1
    # cloth and skin are painted afresh on the new sheet: first which cloth is where, with clean borders, then the colours
    p=dict([x for x in PEOPLE if x['id']==id][0]);b=base(p['body']);C0=b['C'];im0=b['B']['im'];n0=im0.shape[0];wi=w*.94+.02;uv=((at['TEXCOORD_0'][F[f]]*wi[...,None]).sum(1)*n0).astype(int).clip(0,n0-1);C=im0[uv[:,1],uv[:,0]].astype(np.float32)[:,:3];K=C0[uv[:,1],uv[:,0]].astype(int);on=(at['NORMAL'][F[f]]*w[...,None]).sum(1);on/=np.maximum(np.linalg.norm(on,axis=1,keepdims=True),1e-6)
    ys,xs=np.nonzero(M);A=PM[ys,xs];AN=NM[ys,xs];AN/=np.maximum(np.linalg.norm(AN,axis=1,keepdims=True),1e-6)
    sub=rng.permutation(len(X))[:len(X)//7];kt=cKDTree(X[sub]);lowy=.085 if p['body'] in(5,6) else .12
    if p['body'] in(5,6):K[(K==4)&(X[:,1]>.085)]=3
    hem=HEM.get(p['body'])
    if hem:   # the cloth above ends where its edge is, all the way round
        o_=(np.abs(q[:,0])<.26);aq=np.arctan2(q[:,0],q[:,2]);rq=np.hypot(q[:,0],q[:,2]);ed=[];av=np.linspace(-np.pi,np.pi,49)[:-1]
        for a_ in av:
            m_=o_&(np.abs(np.angle(np.exp(1j*(aq-a_))))<.13);ys_=np.arange(hem-.05,hem+.10,.004);pf=np.array([np.percentile(rq[m_&(np.abs(q[:,1]-y_)<.007)],90) if (m_&(np.abs(q[:,1]-y_)<.007)).sum()>2 else np.nan for y_ in ys_]);dp=pf[4:]-pf[:-4];k_=np.nanargmax(dp) if np.isfinite(dp).any() else 0;ed.append(ys_[k_+2] if np.isfinite(dp).any() and dp[k_]>.006 else np.nan)
        ed=np.array(ed);ok=np.isfinite(ed);print(id,'hem',ok.sum(),np.nanmin(ed).round(3),np.nanmax(ed).round(3))
        if ok.sum()>20:
            ed=np.interp(np.arange(-48,96),np.nonzero(np.tile(ok,3))[0]-48,np.tile(ed,3)[np.tile(ok,3)]);ed=np.array([np.median(ed[i-2:i+3]) for i in range(46,98)]);ed=np.convolve(ed,np.ones(3)/3,'same')[2:50];aX=np.arctan2(X[:,0],X[:,2]);eX=np.interp(aX,np.r_[av,np.pi],np.r_[ed,ed[0]]);z_=(np.abs(X[:,1]-eX)<.09)&((K==1)|(K==3))&(np.abs(X[:,0])<.28);K[z_]=np.where(X[z_,1]<eX[z_],3,1)
    sig=np.where(q[:,1]<lowy,.0028,.013);dd,ii=kt.query(q,k=70,workers=2);wv=np.exp(-(dd/sig[:,None])**2)*(.02+np.clip((on[sub][ii]*NN[:,None]).sum(2),0,1))+1e-9;Vt=np.stack([(wv*(K[sub][ii]==c)).sum(1) for c in range(6)],1);Vt/=Vt.sum(1,keepdims=True);soft=st(q[:,1],lowy-.02,lowy+.03)[:,None]
    for k in range(8):Vt=Vt+(L@Vt-Vt)*.6*soft
    VM=np.zeros((TS,TS,6),np.float32)
    for c0 in(0,3):VM[...,c0:c0+3]=rast_(px,T,Vt[vm][:,c0:c0+3],TS)
    if p['body']==4:   # the loose end of the sari is sari too
        d_=st(A[:,0],.14,.16)*st(1.44-A[:,1],0,.02);v_=VM[ys,xs];v_[:,1]+=v_[:,2]*d_;v_[:,2]*=1-d_;VM[ys,xs]=v_
    k_new=VM[ys,xs].argmax(1)
    dd,ii=near.query(A,k=16,workers=2);wg=np.exp(-(dd/(dd[:,:1]*.5+.0015))**2)*(.02+np.clip((on[ii]*AN[:,None]).sum(2),0,1))*np.where(K[ii]==k_new[:,None],1,1e-5)+1e-12;cc=C[ii]
    dv=np.zeros(wg.shape,np.float32)
    for j in range(16):dv+=np.abs(cc-cc[:,j:j+1]).sum(2)*wg[:,j:j+1]
    dv/=wg.sum(1,keepdims=True);keep=wg*np.exp(-(dv/np.maximum(np.where(wg>wg.max(1,keepdims=True)*.05,dv,1e9).min(1,keepdims=True),5)-1)*2.5);out=(cc*keep[...,None]).sum(1)/keep.sum(1,keepdims=True)
    IM=np.zeros((TS,TS,3),np.float32);IM[ys,xs]=out;i_=distance_transform_edt(~M,return_distances=False,return_indices=True);IM=IM[i_[0],i_[1]];PS=PM[i_[0],i_[1]];CN=np.full((TS,TS),255,np.uint8);CN[ys,xs]=k_new
    cl_=CN[i_[0],i_[1]];fl=((cl_==3)|((cl_==1)&(p['body']==4)))&((PS[...,1]<1.36)|((p['body']==4)&(np.abs(PS[...,0])<.24)));PS=PS.copy();lw=q[(q[:,1]>.3)&(q[:,1]<.8)&(np.abs(q[:,0])<.24)];ha=np.percentile(np.abs(lw[:,0]),96);zm=(np.percentile(lw[:,2],2)+np.percentile(lw[:,2],98))/2;hb=(np.percentile(lw[:,2],98)-np.percentile(lw[:,2],2))/2
    ux=PS[fl][:,0]/ha;uz=(PS[fl][:,2]-zm)/hb;q4=np.pi/4/.85;t1_=np.where(uz>0,ux*q4,np.pi-ux*q4);t2_=np.where(ux>0,np.pi/2-uz*q4,-np.pi/2+uz*q4);k_f=st(.97-np.abs(ux),0,.17);th=np.angle(np.exp(1j*t1_)*k_f+np.exp(1j*t2_)*(1-k_f));PS[fl,0]=.165*np.sin(th);PS[fl,2]=.165*np.cos(th)-.02
    qa=q.copy()   # folds: darker in the hollows
    for k in range(6):qa=qa+(L@qa-qa)*.8
    cv=((qa-q)*NN).sum(1)
    for k in range(2):cv=cv+(L@cv-cv)*.6
    V_.CAV=rast_(px,T,np.repeat(np.clip(1-cv*34,.62,1.10)[:,None],3,1)[vm],TS)[i_[0],i_[1]][...,0]
    h=np.load(HD+id+'.npz');skin=h['skin']*p.get('dark',.97);p=dict(p,tone=tuple(skin));p.pop('grey',0);p['sig']=45 if p['body'] in(1,3,4) else 0;V_.ARM=(J['LeftArm'][1],J['LeftArm'][2]);IM=(dress(p,dict(B=dict(im=IM,pos=PS,hit=M),C=CN,lm=b['lm']),skin*.93)*255).astype(np.float32)
    ch_=(CN==0)&(np.abs(PM[...,0])<.17)&(PM[...,1]>1.15)
    if ch_.sum()>50:   # the breast has the colour of the neck
        md=np.median(IM[ch_],0);w_=(cv2.GaussianBlur(((cl_==0)&(np.abs(PS[...,0])<.17)&(PS[...,1]>1.15)).astype(np.float32),(0,0),1.)>.5)[...,None];flat=skin*.93*255*(1+(IM.mean(2,keepdims=True)/md.mean()-1).clip(-.5,.3)*.4);IM=np.where(w_,flat,IM).astype(np.float32)
    # soft borders between the cloths instead of steps
    cf=CN.copy();cf[~M]=CN[i_[0],i_[1]][~M];ed=(cv2.morphologyEx(cf,cv2.MORPH_GRADIENT,np.ones((3,3)))>0).astype(np.float32);ed=np.minimum(cv2.GaussianBlur(ed,(0,0),1.)*1.6,1)[...,None];bl=cv2.GaussianBlur(IM,(0,0),1.3);IM=IM*(1-ed)+bl*ed
    JJ=np.argsort(-W,1)[:,:4];WW=np.take_along_axis(W,JJ,1);WW/=WW.sum(1,keepdims=True)
    pr[ix]=dict(material=0,attributes={});pr.insert(0,pr.pop(ix))
    for k,a in(('POSITION',Q),('NORMAL',QN),('TEXCOORD_0',UV),('JOINTS_0',JJ[vm].astype(np.uint8)),('WEIGHTS_0',WW[vm]),('indices',T.reshape(-1,1).astype(np.uint16))):g.setattr(k,a if a.dtype in(np.uint8,np.uint16) else a.astype(np.float32))
    mt=g.j['materials'][0];mt.pop('normalTexture',0);mt['doubleSided']=True;g.setimg(1,IM.clip(0,255).astype(np.uint8),88);g.save(S+f'v_w_{id}.glb');np.savez(S+f'../face/w_{id}.npz',q=q,t=t)
    return id,len(T),len(Q),'all %.0f'%(time.time()-t0)
if __name__=='__main__':
    REPAINT='-p' in sys.argv
    for i in [a for a in sys.argv[1:] if a!='-p']:print(*body(i),flush=True)
