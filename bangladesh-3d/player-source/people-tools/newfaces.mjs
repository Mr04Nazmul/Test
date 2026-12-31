// New people out of those there are. A face is the mean of two others, eye on eye and
// mouth on mouth, in shape as in colour, which makes a third one with a softer skin;
// then eyes, nose, mouth, jaw and height of the head are set for this one alone. Skin,
// hair and clothes get colours of their own. The marks and the flat picture by which a
// face moves (player/face) are made along with it. Afterwards: crowd.mjs.
//   TOOLS=<folder with sharp and @gltf-transform> node people-tools/newfaces.mjs [names]
import fs from 'fs'
import {createRequire} from 'module'
import {pathToFileURL} from 'url'
import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer'
import {faceOf} from '../player/figures.js'
import {PEOPLE,BEARDS} from './newfaces.people.mjs'
const tool=createRequire(pathToFileURL((process.env.TOOLS||process.cwd())+'/x.js')),sharp=tool('sharp'),{NodeIO}=tool('@gltf-transform/core'),{ALL_EXTENSIONS}=tool('@gltf-transform/extensions')
const {abs,min,max,hypot,exp,sin,floor,round,sqrt,log}=Math,at=new URL('../../characters/',import.meta.url),out=process.env.OUT?pathToFileURL(process.env.OUT+'/'):at,marksFile=new URL('../player/face/marks.json',import.meta.url)
await MeshoptDecoder.ready;await MeshoptEncoder.ready
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder})
const sm=(x,a,b)=>{const k=min(1,max(0,(x-a)/(b-a)));return k*k*(3-2*k)},gauss=(x,m,s)=>exp(-(((x-m)/s)**2)/2),lum=(r,g,b)=>r*.3+g*.59+b*.11,mixed=(a,b,k)=>a+(b-a)*k
const MARKS=JSON.parse(fs.readFileSync(marksFile))
const N=1024,FRAME=.2,X0=-.1,Y0=.18 // the flat view of a face, in metres of a grown person of 1.7
async function read(n){
 const d=await io.read(new URL(`gram/${n}.glb`,at).pathname),r=d.getRoot(),mesh=r.listMeshes()[0],skin=r.listSkins()[0],names=skin.listJoints().map(j=>j.getName()),ib=skin.getInverseBindMatrices(),part=k=>mesh.listPrimitives().find(p=>p.getMaterial().getName()===k)
 const joint=k=>{const m=ib.getElement(names.findIndex(j=>j.endsWith(k)),[]),s=m[0]**2+m[1]**2+m[2]**2;return [0,1,2].map(i=>-(m[i*4]*m[12]+m[i*4+1]*m[13]+m[i*4+2]*m[14])/s)}
 return {n,d,r,mesh,names,joint,part,u:unit(mesh)}
}
function unit(mesh){let lo=1e9,hi=-1e9;for(const p of mesh.listPrimitives()){const a=p.getAttribute('POSITION');lo=min(lo,a.getMin([])[1]);hi=max(hi,a.getMax([])[1])}return (hi-lo)/1.7}
async function pixels(p){const t=p.getMaterial().getBaseColorTexture(),{data,info}=await sharp(Buffer.from(t.getImage())).removeAlpha().raw().toBuffer({resolveWithObject:true});return {data:Float32Array.from(data),w:info.width,h:info.height,t}}
const keep=async(p,q)=>{p.t.setImage(new Uint8Array(await sharp(Buffer.from(Uint8ClampedArray.from(p.data)),{raw:{width:p.w,height:p.h,channels:3}}).webp({quality:q}).toBuffer())).setMimeType('image/webp')}
function triangles(I,U,w,h,put,grow=0){
 for(let t=0;t<I.length;t+=3){const a=I[t],b=I[t+1],c=I[t+2],ax=U[a*2]*w,ay=U[a*2+1]*h,bx=U[b*2]*w,by=U[b*2+1]*h,cx=U[c*2]*w,cy=U[c*2+1]*h,D=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);if(abs(D)<1e-9)continue
  const e=grow?-.6/sqrt(abs(D))-.02:0
  for(let y=max(0,floor(min(ay,by,cy)-1));y<=min(h-1,max(ay,by,cy)+1);y++)for(let x=max(0,floor(min(ax,bx,cx)-1));x<=min(w-1,max(ax,bx,cx)+1);x++){const X=x+.5,Y=y+.5,q=((X-ax)*(cy-ay)-(cx-ax)*(Y-ay))/D,r=((bx-ax)*(Y-ay)-(X-ax)*(by-ay))/D,p=1-q-r,m=min(p,q,r);if(m<e)continue;put(y*w+x,a,b,c,p,q,r,m>=0,D)}}
}
// For each texel the point of the head (or body) it is on.
function where(P,I,U,w,h){const map=new Float32Array(w*h*3).fill(NaN);triangles(I,U,w,h,(o,a,b,c,p,q,r,inside)=>{o*=3;if(!inside&&map[o]===map[o])return;for(let k=0;k<3;k++)map[o+k]=P[a*3+k]*p+P[b*3+k]*q+P[c*3+k]*r},1);return map}
const arrays=p=>({P:Float32Array.from(p.getAttribute('POSITION').getArray()),I:p.getIndices().getArray(),U:(()=>{const a=p.getAttribute('TEXCOORD_0'),o=new Float32Array(a.getCount()*2),v=[];for(let i=0;i<a.getCount();i++){a.getElement(i,v);o[i*2]=v[0];o[i*2+1]=v[1]}return o})()})
const sample=(img,w,h,ch,x,y,o)=>{x=min(w-1.001,max(0,x-.5));y=min(h-1.001,max(0,y-.5));const i=floor(x),j=floor(y),f=x-i,g=y-j;for(let k=0;k<ch;k++){const a=(j*w+i)*ch+k;o[k]=(img[a]*(1-f)+img[a+ch]*f)*(1-g)+(img[a+w*ch]*(1-f)+img[a+w*ch+ch]*f)*g}return o}
// The face from the front: colour and depth. P in metres from the head joint.
function front({P,I,U},img){
 const F=new Float32Array(P.length/3*2);for(let i=0;i<P.length/3;i++){F[i*2]=(P[i*3]-X0)/FRAME;F[i*2+1]=(Y0-P[i*3+1])/FRAME}
 const z=new Float32Array(N*N).fill(-9),col=new Float32Array(N*N*3).fill(NaN),v=[];triangles(I,F,N,N,(o,a,b,c,p,q,r,_,D)=>{if(D>0)return;const d=P[a*3+2]*p+P[b*3+2]*q+P[c*3+2]*r;if(d<=z[o])return;z[o]=d;sample(img.data,img.w,img.h,3,(U[a*2]*p+U[b*2]*q+U[c*2]*r)*img.w,(U[a*2+1]*p+U[b*2+1]*q+U[c*2+1]*r)*img.h,v);for(let k=0;k<3;k++)col[o*3+k]=v[k]})
 return {z,col,at(x,y,o){return sample(col,N,N,3,(x-X0)/FRAME*N,(Y0-y)/FRAME*N,o)},deep(x,y){return z[min(N-1,max(0,round((Y0-y)/FRAME*N-.5)))*N+min(N-1,max(0,round((x-X0)/FRAME*N-.5)))]}}
}
// ---- the points by which two faces are laid on each other
const NAMES=['a0','a1','au','al','ab0','ab1','b0','b1','bu','bl','bb0','bb1','m0','m1','ml','mu','md','n','n0','n1','chin','j0','j1','c0','c1','t0','t1','t']
function points(id,f){
 const M=MARKS[id]||MARKS[faceOf[id]],o={};for(const [k,i] of [['a',0],['b',3]]){const [x,y,h,t]=M[i],[u,l]=M[i+1],[p,q,r,s]=M[i+2];o[k+'0']=[x-h,y-h*t];o[k+'1']=[x+h,y+h*t];o[k+'u']=[x,y+u];o[k+'l']=[x,y-l];o[k+'b0']=[p,q];o[k+'b1']=[r,s]}
 const [x,y,w,t]=M[6],[a,b,c,n]=M[7];Object.assign(o,{m0:[x-w,y-w*t],m1:[x+w,y+w*t],ml:[x,y+a],mu:[x,y+b],md:[x,y-c],n:[x,y+n],n0:[x-.0175,y+n+.003],n1:[x+.0175,y+n+.003]})
 let zf=-9;for(let v=y-.004;v<y+.02;v+=.001)zf=max(zf,f.deep(x,v));let chin=y-.03;while(chin>y-.052&&f.deep(x,chin)-f.deep(x,chin-.006)<.010&&f.deep(x,chin)>zf-.030)chin-=.0005
 const side=(Y,s)=>{let v=.02;while(v<.085&&f.deep(x+s*v,Y)>zf-.062)v+=.0005;return [x+s*v,Y]},eye=(M[0][1]+M[3][1])/2
 Object.assign(o,{chin:[x,chin],j0:side(y,-1),j1:side(y,1),c0:side(eye-.03,-1),c1:side(eye-.03,1),t0:[x-.055,.172],t1:[x+.055,.172],t:[x,.172]});o.zf=(f.deep(...o.n0)+f.deep(...o.n1)+f.deep(o.a1[0]+.004,o.a1[1])+f.deep(o.b0[0]-.004,o.b0[1]))/4
 return o
}
// A thin plate laid through the points.
function plate(from,to){
 const n=NAMES.length,L=n+3,A=Array.from({length:L},()=>new Float64Array(L+2)),K=r=>r>0?r*log(r):0,S=20,p=NAMES.map(k=>from[k].map(v=>v*S))
 for(let i=0;i<n;i++){for(let j=0;j<n;j++)A[i][j]=K((p[i][0]-p[j][0])**2+(p[i][1]-p[j][1])**2)+(i===j?.002:0);A[i][n]=A[n][i]=1;A[i][n+1]=A[n+1][i]=p[i][0];A[i][n+2]=A[n+2][i]=p[i][1];for(let c=0;c<2;c++)A[i][L+c]=to[NAMES[i]][c]-from[NAMES[i]][c]}
 for(let i=0;i<L;i++){let b=i;for(let r=i;r<L;r++)if(abs(A[r][i])>abs(A[b][i]))b=r;[A[i],A[b]]=[A[b],A[i]];for(let r=0;r<L;r++)if(r!==i){const f=A[r][i]/A[i][i];if(f)for(let c=i;c<L+2;c++)A[r][c]-=f*A[i][c]}}
 const W=A.map((r,i)=>[r[L]/r[i],r[L+1]/r[i]])
 return (x,y)=>{const X=x*S,Y=y*S;let dx=W[n][0]+W[n+1][0]*X+W[n+2][0]*Y,dy=W[n][1]+W[n+1][1]*X+W[n+2][1]*Y;for(let i=0;i<n;i++){const k=K((X-p[i][0])**2+(Y-p[i][1])**2);dx+=W[i][0]*k;dy+=W[i][1]*k}const l=max(1,hypot(dx,dy)/.016);return [x+dx/l,y+dy/l]}
}
// What makes this one different from the mean of the two.
function own(o,{eyes=1,gap=0,brow=0,nose=1,noseY=0,mouth=1,lips=1,mouthY=0,jaw=1,cheek=1,chin=0}){
 const about=(ks,c,kx,ky)=>ks.forEach(k=>{o[k]=[c[0]+(o[k][0]-c[0])*kx,c[1]+(o[k][1]-c[1])*ky]}),move=(ks,x,y)=>ks.forEach(k=>{o[k]=[o[k][0]+x,o[k][1]+y]}),half=(a,b)=>[(o[a][0]+o[b][0])/2,(o[a][1]+o[b][1])/2]
 for(const [k,s] of [['a',-1],['b',1]]){about([k+'0',k+'1',k+'u',k+'l'],half(k+'0',k+'1'),1+(eyes-1)*.7,1+(eyes-1)*1.7);move([k+'0',k+'1',k+'u',k+'l',k+'b0',k+'b1'],s*gap/2,0);move([k+'b0',k+'b1'],0,brow)}
 about(['n0','n1'],half('n0','n1'),nose,1);move(['n','n0','n1'],0,noseY);const m=half('m0','m1');about(['m0','m1'],m,mouth,1);about(['mu','md'],m,1,lips);move(['m0','m1','ml','mu','md'],0,mouthY);move(['chin'],0,chin)
 about(['j0','j1'],half('j0','j1'),jaw,1);about(['c0','c1'],half('c0','c1'),cheek,1);return o
}
const isSkin=(r,g,b)=>r>58&&r<240&&r>b*1.22&&r>g*1.10&&(r-b)/max(1,r)>.2,skinny=(r,g,b)=>sm((r-b)/max(1,r),.18,.34)*sm(r,52,84)
// Blurred by boxes, three times over; `m` is the weight of each texel.
function blur(src,w,h,rad){let a=src;for(let pass=0;pass<3;pass++)for(const [n,m,step,line] of [[w,h,1,w],[h,w,w,1]]){const o=new Float32Array(a.length);for(let j=0;j<m;j++){let s=0;const at_=i=>a[j*line+min(n-1,max(0,i))*step];for(let i=-rad;i<=rad;i++)s+=at_(i);for(let i=0;i<n;i++){o[j*line+i*step]=s/(2*rad+1);s+=at_(i+rad+1)-at_(i-rad)}}a=o}return a}
function relight(prim){const P=prim.getAttribute('POSITION'),Q=prim.getAttribute('NORMAL'),I=prim.getIndices(),key=new Map(),of=[],sum=[],v=[];for(let i=0;i<P.getCount();i++){P.getElement(i,v);const k=v.map(x=>round(x*2e4)).join();if(!key.has(k)){key.set(k,sum.length);sum.push([0,0,0])}of[i]=key.get(k)}
 for(let t=0;t<I.getCount();t+=3){const q=[0,1,2].map(k=>I.getScalar(t+k)),[a,b,c]=q.map(i=>P.getElement(i,[])),u=b.map((x,i)=>x-a[i]),w=c.map((x,i)=>x-a[i]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];for(const i of q)for(let k=0;k<3;k++)sum[of[i]][k]+=n[k]}
 const o=[];for(let i=0;i<P.getCount();i++){const s=sum[of[i]],l=hypot(...s)||1;Q.getElement(i,o);const m=s.map((x,k)=>x/l*.8+o[k]*.2),e=hypot(...m)||1;Q.setElement(i,m.map(x=>x/e))}}
function dye(r,g,b,[turn=0,sat=1,light=1]){
 const M=max(r,g,b),m=min(r,g,b),d=M-m;let h=d?M===r?((g-b)/d+6)%6:M===g?(b-r)/d+2:(r-g)/d+4:0;h=(h+turn/60+12)%6;const V=min(255,M*light),s=min(1,(M?d/M:0)*sat),f=k=>{const x=(k+h)%6;return V-V*s*max(0,min(x,4-x,1))};return [f(5),f(3),f(1)]
}
async function picture(flat,id){
 const col=flat.col;for(let pass=0,left=1;left&&pass<400;pass++){left=0;const add=[];for(let i=N;i<N*N-N;i++)if(col[i*3]!==col[i*3]){let c=0,s=[0,0,0];for(const d of [-1,1,-N,N])if(col[(i+d)*3]===col[(i+d)*3]){c++;for(let q=0;q<3;q++)s[q]+=col[(i+d)*3+q]}if(c)add.push([i,s.map(x=>x/c)]);else left++}for(const [i,s] of add)col.set(s,i*3)}
 const a=round(.02/FRAME*N),m=round(.16/FRAME*N);await sharp(Buffer.from(Uint8ClampedArray.from(col,x=>x===x?x:90)),{raw:{width:N,height:N,channels:3}}).extract({left:a,top:a,width:m,height:m}).resize(256,256).webp({quality:90}).toFile(new URL(`faces/${id}.webp`,out).pathname)
}
async function make(id,p){
 const B=await read(p.body),H=await read(p.face[0]),G=await read(p.face[1]),share=p.share??.5,doc=B.d,buffer=B.r.listBuffers()[0],hb=B.joint('Head')
 const metres=(F)=>{const s=arrays(F.part('Head')),j=F.joint('Head');for(let i=0;i<s.P.length;i++)s.P[i]=(s.P[i]-j[i%3])/F.u;return s}
 const h=metres(H),g=metres(G),hi=await pixels(H.part('Head')),gi=await pixels(G.part('Head')),fh=front(h,hi),fg=front(g,gi),ph=points(p.face[0],fh),pg=points(p.face[1],fg)
 const goal=own(Object.fromEntries(NAMES.map(k=>[k,ph[k].map((v,i)=>mixed(v,pg[k][i],share))])),p.own||{}),toGoal=plate(ph,goal),toG=plate(goal,pg)
 let zf=-9;for(let i=0;i<h.P.length;i+=3)if(abs(h.P[i])<.02&&h.P[i+1]>.03&&h.P[i+1]<.075)zf=max(zf,h.P[i+2])
 // ---- the skin
 const at0=where(h.P,h.I,h.U,hi.w,hi.h),n=hi.w*hi.h,ref=(f,q)=>{let s=[0,0,0],k=0;const o=[];for(let y=q.md[1]+.012;y<q.ab0[1]+.02;y+=.002)for(let x=-.045;x<.045;x+=.002){f.at(x,y,o);if(o[0]===o[0]&&isSkin(...o)&&o[0]>90){k++;o.forEach((v,c)=>s[c]+=v)}}return s.map(v=>v/max(1,k))},mh=ref(fh,ph),mg=ref(fg,pg),tint=mh.map((v,i)=>v/mg[i])
 const keepf=new Float32Array(n),place=new Float32Array(n*2).fill(NaN),v=[],D=hi.data,near=(x,y,a,b,rx,ry)=>1-sm(hypot((x-(a[0]+b[0])/2)/rx,(y-(a[1]+b[1])/2)/ry),.8,1.25)
 for(let i=0;i<n;i++){const x=at0[i*3],y=at0[i*3+1],z=at0[i*3+2];if(x!==x)continue
  if(z>zf-.10&&abs(x)<.09&&y>-.06&&y<.2){const [X,Y]=toGoal(x,y);place[i*2]=X;place[i*2+1]=Y
   const seen=sm(z,fh.deep(x,y)-.010,fh.deep(x,y)-.004),w=(p.blend??share)*seen*sm(z,zf-.078,zf-.052)*(1-sm(abs(X),.050,.066))*sm(Y,goal.chin[1]+(p.beard?.03:.004),goal.chin[1]+(p.beard?.05:.018))*(1-sm(Y,goal.ab0[1]+.014,goal.ab0[1]+.030))
   if(w>.002){fg.at(...toG(X,Y),v);if(v[0]===v[0])for(let k=0;k<3;k++)D[i*3+k]=mixed(D[i*3+k],v[k]*tint[k],w)}
   for(const k of ['a','b']){keepf[i]=max(keepf[i],near(X,Y,goal[k+'0'],goal[k+'1'],.0205,.0115),near(X,Y,goal[k+'b0'],goal[k+'b1'],.027,.0085))}
   keepf[i]=max(keepf[i],near(X,Y,goal.m0,goal.m1,.032,.013),.75*near(X,Y,goal.n0,goal.n1,.017,.0055))}
 }
 // Smooth: what is fine is taken out, edges stay (a guided filter); then the light and
 // dark patches are evened. Eyes, brows, lips and hair keep what they have.
 {const soft=p.soft??1,L=new Float32Array(n),K=new Float32Array(n),_=0;for(let i=0;i<n;i++){const [r,G_,b]=D.subarray(i*3,i*3+3);L[i]=lum(r,G_,b);K[i]=at0[i*3]===at0[i*3]?skinny(r,G_,b):0}
  const K1=blur(K,hi.w,hi.h,2),R=9,EPS=13**2;for(let c=0;c<3;c++){const ch=new Float32Array(n);for(let i=0;i<n;i++)ch[i]=D[i*3+c];const m=blur(ch,hi.w,hi.h,R),mm=blur(ch.map(x=>x*x),hi.w,hi.h,R),A=new Float32Array(n),Bb=new Float32Array(n);for(let i=0;i<n;i++){const s=max(0,mm[i]-m[i]**2);A[i]=s/(s+EPS);Bb[i]=m[i]*(1-A[i])}const a=blur(A,hi.w,hi.h,4),b=blur(Bb,hi.w,hi.h,4);for(let i=0;i<n;i++){const w=soft*K1[i]*(1-keepf[i])*.92;D[i*3+c]=mixed(ch[i],a[i]*ch[i]+b[i],w)}}
  // The dark seam under the jaw of those who shave: filled with the skin round it.
  const round_=(w,rad)=>{const b=blur(w,hi.w,hi.h,rad);return [b,[0,1,2].map(c=>blur(w.map((q,i)=>q*D[i*3+c]),hi.w,hi.h,rad))]}
  for(let i=0;i<n;i++){L[i]=lum(D[i*3],D[i*3+1],D[i*3+2]);K[i]=K1[i]*(1-keepf[i])*sm(L[i],50,85)}
  if(!p.beard){const [b,m]=round_(K,16);for(let i=0;i<n;i++){const x=at0[i*3],y=at0[i*3+1],z=at0[i*3+2];if(x!==x||b[i]<.01)continue;const up=max(0,abs(x)-.045)*1.3,low=(1-sm(y,ph.m0[1]-.012+up,ph.m0[1]+.008+up))*max(sm(abs(x),.030,.045),1-sm(y,ph.chin[1]-.004,ph.chin[1]+.012),1-sm(z,zf-.07,zf-.045)),M=[0,1,2].map(c=>m[c][i]/b[i]),w=low*(1-sm(L[i]/lum(...M),.76,1));for(let k=0;k<3;k++)D[i*3+k]=mixed(D[i*3+k],M[k],w);K[i]=max(K[i],w)}}
  const [bb,m]=round_(K,20),all=[0,0,0];let c=0;for(let i=0;i<n;i++)if(K[i]>.5&&place[i*2]===place[i*2]){for(let k=0;k<3;k++)all[k]+=D[i*3+k];c++}
  for(let i=0;i<n;i++)if(bb[i]>.02&&K1[i]>.02)for(let k=0;k<3;k++)D[i*3+k]*=mixed(1,min(1.5,max(.7,(all[k]/c/(m[k][i]/bb[i]))**(.62*soft))),max(K1[i],K[i])*(1-keepf[i]*.6))
  // No oily shine on brow and nose.
  const mid=lum(...all)/c;for(let i=0;i<n;i++){const l=lum(D[i*3],D[i*3+1],D[i*3+2])/mid;if(l>1.06&&keepf[i]<1)for(let k=0;k<3;k++)D[i*3+k]=mixed(D[i*3+k],all[k]/c*(1.06+(l-1.06)*.35),sm(l,1.06,1.2)*K1[i]*(1-keepf[i])*.85*soft)}
 }
 // The colour of the skin, of the lips and the whites of the eyes.
 const now=(()=>{let s=[0,0,0],c=0;for(let i=0;i<n;i++)if(place[i*2]===place[i*2]&&keepf[i]<.1&&abs(place[i*2])<.05&&isSkin(D[i*3],D[i*3+1],D[i*3+2])){c++;for(let k=0;k<3;k++)s[k]+=D[i*3+k]}return s.map(q=>q/c)})(),turn=(p.skin||now).map((q,k)=>q/now[k])
 for(let i=0;i<n;i++){let r=D[i*3],G_=D[i*3+1],b=D[i*3+2];const x=place[i*2],y=place[i*2+1],in_=x===x,s=max(skinny(r,G_,b),in_?sm(at0[i*3+2],zf-.08,zf-.05)*(1-sm(y,goal.ab0[1]+.012,goal.ab0[1]+.03))*sm(lum(r,G_,b),30,70):0);[r,G_,b]=[r,G_,b].map((q,k)=>q*mixed(1,turn[k],s))
  if(in_&&at0[i*3+2]>zf-.06){
   const lip=1-sm(hypot((x-(goal.m0[0]+goal.m1[0])/2)/((goal.m1[0]-goal.m0[0])/2*1.02),(y-(goal.mu[1]*.5+goal.md[1]*.5))/((goal.mu[1]-goal.md[1])/2*.98)),.62,1.02);if(p.lips&&lip>0){const l=lum(r,G_,b)/95;p.lips.forEach((q,k)=>{const w=lip*.55;if(k===0)r=mixed(r,q*l,w);if(k===1)G_=mixed(G_,q*l,w);if(k===2)b=mixed(b,q*l,w)})}
   for(const e of ['a','b']){const c=near(x,y,goal[e+'0'],goal[e+'1'],.0135,.0062)*sm(lum(r,G_,b),85,125);if(c>0){const l=lum(r,G_,b)*1.16;r=mixed(r,l*1.04,c*.6);G_=mixed(G_,l,c*.6);b=mixed(b,l*.95,c*.6)}
    const chk=goal[e==='a'?'c0':'c1'],q=gauss(x,chk[0]*.62,.013)*gauss(y,goal.n[1]+.012,.012)*(p.blush??0);r*=1+.05*q;G_*=1-.07*q;b*=1-.05*q}
  }
  if(p.hair&&max(r,G_,b)-min(r,G_,b)<36&&(!in_||at0[i*3+1]>.10||at0[i*3+2]<zf-.07)){const f=sin((i%hi.w)*127.1+floor(i/hi.w*.3)*311.7)*43758.5,k=p.hair[3]*(.7+.3*(f-floor(f))),l=lum(r,G_,b)/60;r=mixed(r,p.hair[0]*(.55+.45*l),k);G_=mixed(G_,p.hair[1]*(.55+.45*l),k);b=mixed(b,p.hair[2]*(.55+.45*l),k)}
  if(p.stache&&in_&&at0[i*3+2]>zf-.05){const X=x-(goal.m0[0]+goal.m1[0])/2,a=abs(X),top=mixed(goal.mu[1],goal.n[1],.62)-a*.2,low=goal.mu[1]-.0002-a*.1,m=sm(y,low-.0018,low+.0018)*(1-sm(y,top-.0025,top+.0015))*(1-sm(a,.022,.030))*p.stache,f=sin((i%hi.w)*12.9+floor(i/hi.w*.25)*78.2)*43758.5,q=.72+.28*(f-floor(f));r=mixed(r,34,m*q);G_=mixed(G_,28,m*q);b=mixed(b,26,m*q)}
  D[i*3]=r;D[i*3+1]=G_;D[i*3+2]=b}
 // Only made softer: shape, clothes and marks stay as they are.
 if(p.only){hi.t=H.part('Head').getMaterial().getBaseColorTexture();await keep(hi,92);await io.write(new URL(`gram/${id}.glb`,out).pathname,H.d);if(MARKS[id])await picture(front(h,hi),id);console.log(id,'softer');return null}
 // ---- the shape. Hair, cap and glasses follow the head.
 const [wide,tall]=p.head||[1,1],zoom=B.u,forms=(x,y,z)=>{const f=sm(z,zf-.125,zf-.045)*(1-sm(y,.165,.195))*sm(y,-.055,-.025);if(f>0){const [X,Y]=toGoal(x,y);let dz=0;const q=toG(X,Y),za=fh.deep(x,y),zb=fg.deep(...q);if(za>-8&&zb>-8)dz=share*min(.012,max(-.012,(zb-pg.zf)-(za-ph.zf)))*(1-sm(abs(X),.040,.058))*sm(Y,goal.chin[1],goal.chin[1]+.012)*(1-sm(Y,.145,.17))*sm(z,za-.012,za-.004);x+=(X-x)*f;y+=(Y-y)*f;z+=dz*f}
  const s=sm(y,-.05,.03);return [x*mixed(1,wide,s),y>0?y*tall:y,z*mixed(1,1+(wide-1)*.5,s)]}
 for(const k of ['Head','Wear']){const q=B.part(k);if(q){B.mesh.removePrimitive(q);q.dispose()}}
 const acc=(t,a,nrm)=>doc.createAccessor().setType(t).setArray(a).setNormalized(!!nrm).setBuffer(buffer)
 const bring=(F,src,material)=>{const q=doc.createPrimitive().setIndices(acc('SCALAR',new Uint16Array(src.getIndices().getArray()))).setMaterial(material),j=F.joint('Head');for(const s of src.listSemantics()){const a=src.getAttribute(s);let arr=a.getArray().slice();if(s==='JOINTS_0')arr=Uint16Array.from(arr,x=>max(0,B.names.indexOf(F.names[x])));if(s==='POSITION'){arr=Float32Array.from(arr);for(let i=0;i<arr.length;i+=3){const o=forms(...[0,1,2].map(c=>(arr[i+c]-j[c])/F.u));for(let c=0;c<3;c++)arr[i+c]=o[c]*zoom+hb[c]}}q.setAttribute(s,acc(a.getType(),arr,a.getNormalized()))}B.mesh.addPrimitive(q);return q}
 const hp=bring(H,H.part('Head'),doc.createMaterial('Head').setBaseColorTexture(doc.createTexture('head').setImage(H.part('Head').getMaterial().getBaseColorTexture().getImage()).setMimeType('image/webp')).setMetallicFactor(0).setRoughnessFactor(.74))
 const W=p.wear===null?null:p.wear?await read(p.wear):H,wp=W?.part('Wear');if(wp){const s=wp.getMaterial(),t=s.getBaseColorTexture(),m=doc.createMaterial('Wear').setBaseColorFactor(s.getBaseColorFactor()).setMetallicFactor(s.getMetallicFactor()).setRoughnessFactor(s.getRoughnessFactor()).setDoubleSided(s.getDoubleSided());if(t)m.setBaseColorTexture(doc.createTexture('wear').setImage(t.getImage()).setMimeType('image/webp'));const q=bring(W,wp,m);if(t&&p.veil){const im=await pixels(q);for(let i=0;i<im.data.length;i+=3)im.data.set(dye(im.data[i],im.data[i+1],im.data[i+2],p.veil),i);await keep(im,86)}}
 const bp=B.part('Material_0'),ba=arrays(bp),bi=await pixels(bp),bw=where(ba.P,ba.I,ba.U,bi.w,bi.h),E=bi.data
 // Bare are the feet, the neck with the breast, and the arms from the end of the sleeve on.
 {const s=[0,0,0];let c=0;for(let i=0;i<E.length;i+=3)if(abs(bw[i])>.68&&isSkin(E[i],E[i+1],E[i+2])){c++;for(let k=0;k<3;k++)s[k]+=E[i+k]}
  const f=p.skin.map((q,k)=>q*.87/(s[k]/c)),rg=s[0]/s[1],rb=s[0]/s[2],like=(r,G_,b,k=1)=>r>50&&abs(log(r/max(1,G_)/rg))<.17*k&&abs(log(r/max(1,b)/rb))<.32*k
  const sari=['shefali','nasima','amina','rokeya'].includes(p.body),woman=['moyna','moriom','shefali','nasima','amina','rokeya'].includes(p.body),bin=Array.from({length:60},()=>[0,0]);for(let i=0;i<E.length;i+=3){const x=abs(bw[i]);if(x>.3&&x<.9&&bw[i+1]>1.2){const q=bin[floor((x-.3)*100)];q[0]++;if(like(E[i],E[i+1],E[i+2]))q[1]++}}
  let k0=40;while(k0>0&&(bin[k0-1][0]<20||bin[k0-1][1]/bin[k0-1][0]>.72))k0--;const sleeve=.3+k0/100;console.log(id,'sleeve',sleeve)
  for(let i=0;i<E.length;i+=3){if(bw[i]!==bw[i])continue;const [r,G_,b]=E.subarray(i,i+3),x=abs(bw[i]),y=bw[i+1],arm=x>.28&&y>1.2,bare=arm?max(sm(x,sleeve-.004,sleeve+.004),x>sleeve-.035&&like(r,G_,b)?1:0):y<.105||y>(sari?1.34:woman?1.47:1.36)&&x<(sari?.15:woman?.07:.015+(y-1.36)*.42)&&like(r,G_,b)||y>1.50&&x<.066&&like(r,G_,b,sari?1:2)?1:0
   const skin=[r,G_,b].map((q,k)=>q*mixed(1,f[k],skinny(r,G_,b))),up=p.cloth?dye(r,G_,b,p.cloth):[r,G_,b],lo=p.low?dye(r,G_,b,p.low):p.hem?[r,G_,b]:up,w=p.hem?sm(y,p.hem-.004,p.hem+.004):1
   E.set(skin.map((q,k)=>mixed(mixed(lo[k],up[k],w),q,bare)),i)}}
 if(p.stout){const a=bp.getAttribute('POSITION'),k=p.stout;for(let i=0;i<a.getCount();i++){a.getElement(i,v);const [x,y,z]=v,side=1-sm(abs(x),.23,.30),b=gauss(y,1.06,.15),c=gauss(y,1.28,.14)*.45;if(y>.55&&side>0){const f=sm(z,-.02,.10);v[2]+=k*side*(f*(.07*b+.03*c)*gauss(x,0,.16)-(1-f)*.012*b);v[0]*=1+k*side*(.13*b+.05*c+.05*gauss(y,.8,.14));a.setElement(i,v)}}relight(bp)}
 hi.t=hp.getMaterial().getBaseColorTexture();await keep(hi,92);await keep(bi,86);relight(hp)
 for(const o of [...B.r.listAccessors(),...B.r.listMaterials(),...B.r.listTextures()])if(o.listParents().every(q=>q===B.r))o.dispose()
 fs.mkdirSync(new URL('gram/',out),{recursive:true});fs.mkdirSync(new URL('faces/',out),{recursive:true});await io.write(new URL(`gram/${id}.glb`,out).pathname,doc)
 // ---- marks and flat picture of the finished head
 const u=unit(B.mesh),fin=arrays(hp);for(let i=0;i<fin.P.length;i++)fin.P[i]=(fin.P[i]-hb[i%3])/u;const flat=front(fin,hi),k=zoom/u,T=q=>[q[0]*mixed(1,wide,sm(q[1],-.05,.03))*k,max(q[1],q[1]*tall)*k],Q=Object.fromEntries(NAMES.map(q=>[q,T(goal[q])])),row=[]
 for(const e of ['a','b']){const a=Q[e+'0'],b=Q[e+'1'],c=[(a[0]+b[0])/2,(a[1]+b[1])/2];row.push([...c,(b[0]-a[0])/2,(b[1]-a[1])/(b[0]-a[0])],[Q[e+'u'][1]-c[1],c[1]-Q[e+'l'][1],0,0],[...Q[e+'b0'],...Q[e+'b1']])}
 {const a=Q.m0,b=Q.m1,c=[(a[0]+b[0])/2,(a[1]+b[1])/2];row.push([...c,(b[0]-a[0])/2,(b[1]-a[1])/(b[0]-a[0])],[Q.ml[1]-c[1],Q.mu[1]-c[1],c[1]-Q.md[1],Q.n[1]-c[1]])}
 await picture(flat,id)
 console.log(id,p.face.join('+'),'chin',ph.chin[1].toFixed(3),pg.chin[1].toFixed(3),'jaw',(ph.j1[0]-ph.j0[0]).toFixed(3),(pg.j1[0]-pg.j0[0]).toFixed(3),'skin',now.map(round).join())
 return row.map(r=>r.map(x=>+x.toFixed(5)))
}
// SOFT=1 with names: those who are there already get the soft skin, once. The new ones
// are to be made before, from the faces as they were.
const list=process.argv.slice(2),added={};fs.mkdirSync(new URL('gram/',out),{recursive:true});fs.mkdirSync(new URL('faces/',out),{recursive:true})
for(const id of list.length?list:Object.keys(PEOPLE)){const row=await make(id,process.env.SOFT?{only:true,body:id,face:[id,id],share:0,blend:0,beard:BEARDS.includes(id),soft:id==='rokeya'?.45:BEARDS.includes(id)?.6:.75}:PEOPLE[id]);if(row)added[id]=row}
if(process.env.OUT)fs.writeFileSync(new URL('marks.json',out),JSON.stringify(added));else{Object.assign(MARKS,added);fs.writeFileSync(marksFile,'{\n'+Object.entries(MARKS).map(([k,v])=>JSON.stringify(k)+':'+JSON.stringify(v)).join(',\n')+'\n}\n')}
