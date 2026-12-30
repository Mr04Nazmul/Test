// The two who stand for election, put together from the figures of the village:
// the body of one, the head of another, both on the same skeleton. Then what
// makes them who they are: a belly, a moustache, greying hair, a gold watch.
//   npm i @gltf-transform/core @gltf-transform/extensions meshoptimizer sharp
//   node leaders.mjs <folder with the figures> <where to>
import {NodeIO,Document} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer'
import sharp from 'sharp'
const [,,from,to]=process.argv,{abs,min,max,hypot,exp,sin,cos,PI,sqrt,atan2}=Math
await MeshoptDecoder.ready;await MeshoptEncoder.ready
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder})
const sm=(x,a,b)=>{const k=min(1,max(0,(x-a)/(b-a)));return k*k*(3-2*k)},gauss=(x,m,s)=>exp(-(((x-m)/s)**2)/2)
const read=async n=>{const d=await io.read(from+'/'+n+'.glb'),r=d.getRoot(),mesh=r.listMeshes()[0],skin=r.listSkins()[0],names=skin.listJoints().map(j=>j.getName()),ib=skin.getInverseBindMatrices(),part=k=>mesh.listPrimitives().find(p=>p.getMaterial().getName()===k)
 // Where a joint is in the pose the figure was made in: the inverse is a turn and a shift.
 const joint=k=>{const m=ib.getElement(names.findIndex(j=>j.endsWith(k)),[]),s=m[0]**2+m[1]**2+m[2]**2;return [0,1,2].map(i=>-(m[i*4]*m[12]+m[i*4+1]*m[13]+m[i*4+2]*m[14])/s)}
 return {d,r,mesh,skin,names,joint,part}}
const pixels=async p=>{const t=p.getMaterial().getBaseColorTexture(),{data,info}=await sharp(Buffer.from(t.getImage())).removeAlpha().raw().toBuffer({resolveWithObject:true});return {data,w:info.width,h:info.height,t}}
const keep=async(p,q=86)=>{p.t.setImage(new Uint8Array(await sharp(p.data,{raw:{width:p.w,height:p.h,channels:3}}).webp({quality:q}).toBuffer())).setMimeType('image/webp')}
// For each texel the point of the body it is on.
function where(prim,w,h){
 const P=prim.getAttribute('POSITION'),U=prim.getAttribute('TEXCOORD_0'),I=prim.getIndices(),map=new Float32Array(w*h*3).fill(NaN),a=[],u=[]
 for(let t=0;t<I.getCount();t+=3){const p=[0,1,2].map(k=>{const i=I.getScalar(t+k);return {p:P.getElement(i,[]),u:U.getElement(i,[]).map((v,j)=>v*(j?h:w))}}),[A,B,C]=p.map(q=>q.u),D=(B[0]-A[0])*(C[1]-A[1])-(C[0]-A[0])*(B[1]-A[1]);if(abs(D)<1e-9)continue
  for(let y=max(0,Math.floor(min(A[1],B[1],C[1])-1));y<=min(h-1,max(A[1],B[1],C[1])+1);y++)for(let x=max(0,Math.floor(min(A[0],B[0],C[0])-1));x<=min(w-1,max(A[0],B[0],C[0])+1);x++){const X=x+.5,Y=y+.5,b=((X-A[0])*(C[1]-A[1])-(C[0]-A[0])*(Y-A[1]))/D,c=((B[0]-A[0])*(Y-A[1])-(X-A[0])*(B[1]-A[1]))/D,g=1-b-c;if(min(b,c,g)<-.6/sqrt(abs(D))-.02)continue;const o=(y*w+x)*3,inside=min(b,c,g)>=0;if(!inside&&map[o]===map[o])continue;for(let k=0;k<3;k++)map[o+k]=p[0].p[k]*g+p[1].p[k]*b+p[2].p[k]*c}}
 return map
}
const noise=(x,y)=>{const n=sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)}
const isSkin=(r,g,b)=>r>58&&r<236&&r>b*1.22&&r>g*1.10&&(r-b)/max(1,r)>.2
const mean=(img,ok)=>{let n=0,s=[0,0,0];for(let i=0;i<img.data.length;i+=3)if(ok(i,img.data[i],img.data[i+1],img.data[i+2])){n++;for(let k=0;k<3;k++)s[k]+=img.data[i+k]}return s.map(v=>v/max(1,n))}
// New shading after the shape was changed.
function relight(prim){const P=prim.getAttribute('POSITION'),N=prim.getAttribute('NORMAL'),I=prim.getIndices(),key=new Map(),of=[],sum=[];const v=[];for(let i=0;i<P.getCount();i++){P.getElement(i,v);const k=v.map(x=>Math.round(x*2e4)).join();if(!key.has(k)){key.set(k,sum.length);sum.push([0,0,0])}of[i]=key.get(k)}
 for(let t=0;t<I.getCount();t+=3){const q=[0,1,2].map(k=>I.getScalar(t+k)),[a,b,c]=q.map(i=>P.getElement(i,[])),u=b.map((x,i)=>x-a[i]),w=c.map((x,i)=>x-a[i]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];for(const i of q)for(let k=0;k<3;k++)sum[of[i]][k]+=n[k]}
 const o=[];for(let i=0;i<P.getCount();i++){const s=sum[of[i]],l=hypot(...s)||1;N.getElement(i,o);const m=s.map((x,k)=>x/l*.8+o[k]*.2),e=hypot(...m)||1;N.setElement(i,m.map(x=>x/e))}}
async function make({name,body,head,shape,face,paint,drop=['Wear'],keepWear=false,watch}){
 const B=await read(body),H=await read(head),doc=B.d,buffer=B.r.listBuffers()[0],hb=B.joint('Head'),hh=H.joint('Head'),shift=hb.map((v,i)=>v-hh[i])
 for(const k of ['Head',...drop]){const p=B.part(k);if(p){B.mesh.removePrimitive(p);p.dispose()}}
 // The other head, its bones found by their names.
 const bring=(src,material)=>{const p=doc.createPrimitive().setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint16Array(src.getIndices().getArray())).setBuffer(buffer)).setMaterial(material)
  for(const s of src.listSemantics()){const a=src.getAttribute(s);let arr=a.getArray().slice();if(s==='POSITION')for(let i=0;i<arr.length;i++)arr[i]+=shift[i%3];if(s==='JOINTS_0')arr=Uint16Array.from(arr,j=>max(0,B.names.indexOf(H.names[j])));p.setAttribute(s,doc.createAccessor().setType(a.getType()).setArray(arr).setNormalized(a.getNormalized()).setBuffer(buffer))}
  B.mesh.addPrimitive(p);return p}
 const src=H.part('Head'),tex=doc.createTexture('head').setImage(src.getMaterial().getBaseColorTexture().getImage()).setMimeType('image/webp'),skinM=doc.createMaterial('Head').setBaseColorTexture(tex).setMetallicFactor(0).setRoughnessFactor(src.getMaterial().getRoughnessFactor())
 const hp=bring(src,skinM);if(keepWear&&H.part('Wear')){const s=H.part('Wear').getMaterial();bring(H.part('Wear'),doc.createMaterial('Wear').setBaseColorFactor(s.getBaseColorFactor()).setMetallicFactor(s.getMetallicFactor()).setRoughnessFactor(s.getRoughnessFactor()))}
 const bp=B.part('Material_0'),v=[],bodyP=bp.getAttribute('POSITION')
 const himg=await pixels(hp),bimg=await pixels(bp),hw=where(hp,himg.w,himg.h)
 // His hands and feet have the colour of his face.
 {const lum=c=>c[0]*.3+c[1]*.59+c[2]*.11,bw=where(bp,bimg.w,bimg.h),mask=(i,r,g,b)=>isSkin(r,g,b)&&(abs(bw[i])>.42||bw[i+1]<.30||bw[i+1]>1.47),m0=mean(bimg,mask),m1=mean(himg,(i,r,g,b)=>isSkin(r,g,b)&&hw[i+1]>hb[1]&&hw[i+1]<hb[1]+.16&&hw[i+2]>hb[2]+.06),f=m1.map((x,k)=>x/m0[k]);console.log(name,'skin',m0.map(Math.round),m1.map(Math.round))
  for(let i=0;i<bimg.data.length;i+=3){const [r,g,b]=bimg.data.subarray(i,i+3);if(!mask(i,r,g,b))continue;const w=sm((r-b)/r,.2,.32);for(let k=0;k<3;k++)bimg.data[i+k]=min(255,bimg.data[i+k]*(1+(f[k]-1)*w))}}
 paint?.(himg,hw,hb,bimg)
 await keep(himg,90);await keep(bimg,84)
 for(let i=0;i<bodyP.getCount();i++){bodyP.getElement(i,v);shape?.(v,B);bodyP.setElement(i,v)}
 const hpP=hp.getAttribute('POSITION');for(let i=0;i<hpP.getCount();i++){hpP.getElement(i,v);face?.(v,hb);hpP.setElement(i,v)}
 for(const p of B.mesh.listPrimitives())if(p.getMaterial().getName()==='Wear'&&face){const a=p.getAttribute('POSITION');for(let i=0;i<a.getCount();i++){a.getElement(i,v);face(v,hb);a.setElement(i,v)}}
 relight(bp);relight(hp)
 if(watch){
  const hand=B.joint('LeftHand'),arm=B.joint('LeftForeArm'),ax=hand.map((x,i)=>arm[i]-x),L=hypot(...ax),at=hand.map((x,i)=>x+ax[i]/L*.018);let ry=0,rz=0,c=[0,0],n=0
  for(let i=0;i<bodyP.getCount();i++){bodyP.getElement(i,v);if(abs(v[0]-at[0])<.012&&abs(v[1]-at[1])<.05&&abs(v[2]-at[2])<.05){n++;c[0]+=v[1];c[1]+=v[2]}}c=c.map(x=>x/n);for(let i=0;i<bodyP.getCount();i++){bodyP.getElement(i,v);if(abs(v[0]-at[0])<.012&&abs(v[1]-at[1])<.05&&abs(v[2]-at[2])<.05){ry=max(ry,abs(v[1]-c[0]));rz=max(rz,abs(v[2]-c[1]))}}
  ry+=.004;rz+=.004;console.log(name,'wrist',ry.toFixed(3),rz.toFixed(3),n)
  const pos=[],nor=[],idx=[],ring=(half,t,N=32)=>{const o=pos.length/3;for(let i=0;i<=N;i++){const a=i/N*2*PI,cy=cos(a),cz=sin(a);for(const [x,r,nx,nr] of [[-half,0,-1,0],[-half,t,-.7,.7],[half,t,.7,.7],[half,0,1,0]]){pos.push(at[0]+x,c[0]+cy*(ry+r),c[1]+cz*(rz+r));nor.push(nx,cy*nr,cz*nr)}}for(let i=0;i<N;i++)for(let k=0;k<3;k++){const a=o+i*4+k,b=a+4;idx.push(a,a+1,b,b,a+1,b+1)}}
  ring(.0085,.0028);const o=pos.length/3,M=24,y=c[0]+ry;for(const [r,h,nr,ny] of [[.0185,.000,1,0],[.0185,.008,.9,.4],[.0155,.0095,0,1],[0,.0095,0,1]])for(let i=0;i<=M;i++){const a=i/M*2*PI;pos.push(at[0]+cos(a)*r,y+h,c[1]+sin(a)*r);nor.push(cos(a)*nr,ny,sin(a)*nr)}for(let k=0;k<3;k++)for(let i=0;i<M;i++){const a=o+k*(M+1)+i,b=a+M+1;idx.push(a,b,a+1,b,b+1,a+1)}
  const count=pos.length/3,J=new Uint16Array(count*4),W=new Float32Array(count*4),j=B.names.findIndex(q=>q.endsWith('LeftForeArm'));for(let i=0;i<count;i++){J[i*4]=j;W[i*4]=1}
  const acc=(t,a)=>doc.createAccessor().setType(t).setArray(a).setBuffer(buffer)
  B.mesh.addPrimitive(doc.createPrimitive().setMaterial(doc.createMaterial('Wear').setBaseColorFactor([.86,.58,.20,1]).setMetallicFactor(.85).setRoughnessFactor(.28)).setIndices(acc('SCALAR',Uint16Array.from(idx))).setAttribute('POSITION',acc('VEC3',Float32Array.from(pos))).setAttribute('NORMAL',acc('VEC3',Float32Array.from(nor))).setAttribute('TEXCOORD_0',acc('VEC2',new Float32Array(count*2))).setAttribute('JOINTS_0',acc('VEC4',J)).setAttribute('WEIGHTS_0',acc('VEC4',W)))
 }
 for(const o of [...B.r.listAccessors(),...B.r.listMaterials(),...B.r.listTextures()])if(o.listParents().every(p=>p===B.r))o.dispose()
 await io.write(to+'/'+name+'.glb',doc)
}
const hairy=(r,g,b)=>max(r,g,b)-min(r,g,b)<34
// Thinned hair turns grey, black hair greys at the temples.
const hair=(k,grey)=>(img,w,h,mark)=>{}
await make({name:'motaleb',body:'hujur',head:'shop5',watch:true,
 shape(v){const [x,y,z]=v,arm=sm(abs(x),.23,.30),b=gauss(y,1.06,.15),c=gauss(y,1.28,.14)*.45,side=1-arm;if(y>.55&&side>0){const front=sm(z,-.02,.10);v[2]+=side*(front*(.070*b+.030*c)*gauss(x,0,.16)-(1-front)*.012*b);v[0]*=1+side*(.13*b+.05*c+.05*gauss(y,.8,.14))}},
 face(v,h){const y=v[1]-h[1],z=v[2]-h[2],low=gauss(y,.035,.045)*sm(y,-.09,-.01);v[0]=h[0]+(v[0]-h[0])*(1+.095*low+.03*gauss(y,.10,.05));if(z>0)v[2]+=.007*gauss(y,-.005,.022)},
 paint(img,at,h){
  for(let i=0;i<img.data.length;i+=3){let [r,g,b]=img.data.subarray(i,i+3);const x=at[i]-h[0],y=at[i+1]-h[1],z=at[i+2]-h[2],known=x===x,n=noise(i/3%img.w*.7,Math.floor(i/3/img.w)*.2),f=noise(i/3%img.w,Math.floor(i/3/img.w))
   // Short hair, dark grey, almost white over the ears only.
   if(hairy(r,g,b)&&(!known||y>.10||z<.02)){const l=(r+g+b)/3,side=known?gauss(abs(x),.085,.02)*gauss(y,.10,.03):0,t=l*(.62+.16*side)+4;[r,g,b]=[t*1.02,t,t*.99]}
   if(known&&z>.045){
    // A trimmed moustache over the upper lip, straight below, thin at the ends.
    const X=x+.004,u=abs(X),top=.0655-u*.20-(u<.004?.0035:0),low=.0505-u*.12,e=.0022,m=sm(y,low-e,low+e)*(1-sm(y,top-e,top+e))*(1-sm(u,.029,.034))
    if(m>0){const s=.62+.38*n,c=[30+34*f*f,27+32*f*f,26+31*f*f],k=min(1,m*(.70+.45*s));r+=(c[0]-r)*k;g+=(c[1]-g)*k;b+=(c[2]-b)*k}
    // What 54 years have drawn into the face.
    let d=0;const line=(p,q,w)=>{d=max(d,(1-sm(abs(p),0,w))*q)}
    for(const [Y,q] of [[.158,.24],[.171,.28],[.184,.20]])line(y-Y-.0035*sin(x*52),q*(1-sm(abs(x),.035,.055)),.0020)
    line(u-(.026+(.082-y)*.36),.30*sm(y,.034,.046)*(1-sm(y,.078,.090)),.0028)
    line(y-.088+(u-.03)*.22,.20*gauss(u,.032,.012),.0024);for(const s of [-.4,0,.4])line(y-.118-(u-.052)*s,.22*sm(u,.049,.053)*(1-sm(u,.062,.069)),.0016)
    line(u-.0085-(y-.120)*.1,.26*gauss(y,.128,.008),.0016)
    r*=1-d*.85;g*=1-d;b*=1-d}
   img.data[i]=max(0,min(255,r));img.data[i+1]=max(0,min(255,g));img.data[i+2]=max(0,min(255,b))}
 }})
await make({name:'karim',body:'jobbar',head:'kabir',keepWear:true,
 paint(img,at,h,body){
  for(let i=0;i<img.data.length;i+=3){let [r,g,b]=img.data.subarray(i,i+3);const x=at[i]-h[0],y=at[i+1]-h[1],z=at[i+2]-h[2],known=x===x,l=(r+g+b)/3;if(l<74&&hairy(r,g,b)&&(!known||y>.10||z<.02)){const f=noise(i/3%img.w,Math.floor(i/3/img.w)*.35),side=known?sm(abs(x),.045,.085):.3,k=(f>.62-.30*side?.62:.10)*(.35+.65*side);r+=(150-r)*k;g+=(150-g)*k;b+=(152-b)*k}
   if(known&&z>.045){let d=0;const u=abs(x);for(const Y of [.160,.173])d=max(d,(1-sm(abs(y-Y-.003*sin(x*50)),0,.0019))*.18*(1-sm(u,.03,.05)));d=max(d,(1-sm(abs(u-(.026+(.084-y)*.34)),0,.0026))*.22*sm(y,.036,.046)*(1-sm(y,.078,.090)));r*=1-d*.85;g*=1-d;b*=1-d}
   img.data[i]=r;img.data[i+1]=g;img.data[i+2]=b}
 }})
