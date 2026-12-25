// His sandals come off. The figure is one piece with them, so without them he
// gets feet of his own: made here from round shapes grown together, moved by
// the same bones, below trousers that are turned up. And the sandals, cut out of
// the figure, are things that can be carried and put down.
import * as T from 'three'
const V=T.Vector3,{max,min,abs,sqrt,hypot,sin,cos,PI,floor}=Math,HEM=.142,TOP=.104
const LEATHER='float lum=dot(diffuseColor.rgb,vec3(.3,.6,.1)),strap=(1.-smoothstep(.085,.15,lum))*smoothstep(.12,.24,(diffuseColor.r-diffuseColor.b)/max(diffuseColor.r,.004));'
export function feet(model){
 const bare={value:new T.Vector2(0,0)};let mesh=null
 model.traverse(o=>{if(!o.isSkinnedMesh)return;mesh??=o;const m=o.material,compile=m.onBeforeCompile,key=m.customProgramCacheKey
  m.onBeforeCompile=function(s,r){compile.call(this,s,r);s.uniforms.bare=bare
   s.vertexShader='varying vec3 vFoot;\n'+s.vertexShader.replace('void main() {','void main() {\nvFoot=position;')
   s.fragmentShader='varying vec3 vFoot;uniform vec2 bare;\n'+s.fragmentShader.replace('void main() {','void main() {\nif(vFoot.y<'+HEM+'&&(vFoot.x>0.?bare.x:bare.y)>.5)discard;')}
  m.customProgramCacheKey=function(){return key.call(this)+'bare'};m.needsUpdate=true})
 const out={bare,mesh,own:null};out.set=(l,r)=>{bare.value.set(l?1:0,r?1:0);if(out.own){out.own[0].visible=!!l;out.own[1].visible=!!r}};return out
}
// Where a sandal lies on the figure: its middle and which way it points.
function lie(mesh,k){
 const p=mesh.geometry.attributes.position,l=[];for(let i=0;i<p.count;i++)if(p.getY(i)<.045&&p.getX(i)*k>0)l.push([p.getX(i),p.getZ(i)])
 let z0=9,z1=-9;for(const [,z] of l){z0=min(z0,z);z1=max(z1,z)}const L=z1-z0,mean=(a,b)=>{let x=0,z=0,n=0;for(const q of l)if(q[1]>=a&&q[1]<=b){x+=q[0];z+=q[1];n++}return [x/n,z/n]},h=mean(z0,z0+L*.25),t=mean(z1-L*.25,z1)
 return {yaw:Math.atan2(t[0]-h[0],t[1]-h[1]),x:(h[0]+t[0])/2,z:(z0+z1)/2,L}
}
export function sandals(mesh){
 const g=mesh.geometry,p=g.attributes.position,index=g.index,out=[]
 for(const k of [1,-1]){
  const o0=lie(mesh,k),c=cos(o0.yaw),n0=sin(o0.yaw),along=i=>(p.getX(i)-o0.x)*n0+(p.getZ(i)-o0.z)*c
  // Without the hem of the trousers, which hangs down behind.
  const list=[],on=i=>p.getY(i)<+TOP&&p.getX(i)*k>0&&(along(i)>(p.getY(i)>.062?.004:-.030)||p.getY(i)<.040)
  for(let i=0;i<index.count;i+=3){const t=[0,1,2].map(j=>index.getX(i+j));if(t.every(on))list.push(...t)}
  const map=new Map(),pos=[],nor=[],uv=[],idx=[];for(const i of list){let n=map.get(i);if(n===undefined){map.set(i,n=pos.length/3);pos.push(p.getX(i),p.getY(i),p.getZ(i));nor.push(g.attributes.normal.getX(i),g.attributes.normal.getY(i),g.attributes.normal.getZ(i));uv.push(g.attributes.uv.getX(i),g.attributes.uv.getY(i))}idx.push(n)}
  const s=new T.BufferGeometry();s.setAttribute('position',new T.Float32BufferAttribute(pos,3));s.setAttribute('normal',new T.Float32BufferAttribute(nor,3));s.setAttribute('uv',new T.Float32BufferAttribute(uv,2));s.setIndex(idx);s.translate(-o0.x,0,-o0.z);s.rotateY(-o0.yaw)
  const m=new T.MeshStandardMaterial({map:mesh.material.map,roughness:.8,side:T.DoubleSide});m.onBeforeCompile=q=>{q.fragmentShader=q.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{'+LEATHER+'if(strap<.4)discard;}')};m.customProgramCacheKey=()=>'sandal'
  const o=new T.Mesh(s,m);o.castShadow=o.receiveShadow=true;o.visible=false;o.userData.preserve=true;out.push(o)
 }
 return out
}
// ---- the foot: a left one, heel at -z, the big toe at -x, in metres -----------
const smooth=(a,b,k)=>{const h=max(0,k-abs(a-b))/k;return min(a,b)-h*h*k*.25}
const TOES=[
 [[-.028,.024,.058,.0150],[-.030,.0225,.092,.0135],[-.0275,.0155,.120,.0143]],
 [[-.008,.025,.060,.0105],[-.0065,.0245,.094,.0088],[-.0050,.0120,.1165,.0090]],
 [[ .0085,.023,.055,.0100],[ .0105,.0220,.086,.0083],[ .0122,.0110,.1070,.0085]],
 [[ .0235,.021,.047,.0095],[ .0265,.0195,.075,.0079],[ .0285,.0100,.0945,.0081]],
 [[ .0365,.018,.036,.0092],[ .0405,.0165,.060,.0078],[ .0425,.0098,.0775,.0080]]]
const BODY=[
 [[0,.037,-.098,.0335],[-.006,.034,-.02,.0300]],[[.012,.028,-.080,.027],[.030,.022,.018,.0210]],
 [[-.006,.034,-.02,.0290],[-.022,.027,.052,.0235]],[[-.022,.026,.052,.0235],[.030,.020,.030,.0185]],
 [[-.002,.088,-.060,.0350],[-.010,.050,.020,.0265]],[[-.010,.050,.020,.0255],[-.010,.030,.060,.0190]],
 [[0,.075,-.066,.0345],[0,.142,-.070,.0350]],[[0,.045,-.108,.020],[0,.13,-.098,.0165]]]
function cone(x,y,z,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],px=x-a[0],py=y-a[1],pz=z-a[2],t=max(0,min(1,(px*dx+py*dy+pz*dz)/(dx*dx+dy*dy+dz*dz)));return sqrt((px-dx*t)**2+(py-dy*t)**2+(pz-dz*t)**2)-(a[3]+(b[3]-a[3])*t)}
const ball=(x,y,z,a,b,c,r)=>sqrt((x-a)**2+(y-b)**2+(z-c)**2)-r
function shape(x,y,z){
 let d=9;for(const [a,b] of BODY)d=smooth(d,cone(x,y,z,a,b),.022)
 d=smooth(d,ball(x,y,z,-.031,.090,-.052,.0125),.014);d=smooth(d,ball(x,y,z,.031,.079,-.064,.0125),.014)
 // The hollow of the sole on the inner side.
 const h=(sqrt(((x+.040)/.026)**2+(y/.017)**2+((z+.018)/.050)**2)-1)*.017;d=-smooth(-d,h,.012)
 let t=9;if(z>.02)for(const [a,b,c] of TOES)t=smooth(t,smooth(cone(x,y,z,a,b),cone(x,y,z,b,c),.006),.0025)
 d=smooth(d,t,z>.075?.003:.010)
 return -smooth(-d,y-.0005,.006)                                   // flat where he stands
}
// The skin of that shape as a net of quads; cells far from it are passed over.
let made=null
function foot(){
 if(made)return made
 const s=.0031,X0=-.056,Y0=-.004,Z0=-.142,nx=36,ny=72,nz=92,B=4,F=new Float32Array(nx*ny*nz),at=(i,j,k)=>i+nx*(j+ny*k)
 for(let k=0;k<nz;k+=B)for(let j=0;j<ny;j+=B)for(let i=0;i<nx;i+=B){
  const c=shape(X0+(i+1.5)*s,Y0+(j+1.5)*s,Z0+(k+1.5)*s),skip=abs(c)>s*B*1.35+.004
  for(let c3=k;c3<min(nz,k+B);c3++)for(let c2=j;c2<min(ny,j+B);c2++)for(let c1=i;c1<min(nx,i+B);c1++)F[at(c1,c2,c3)]=skip?c:shape(X0+c1*s,Y0+c2*s,Z0+c3*s)}
 const P=[],I=[],id=new Int32Array(nx*ny*nz).fill(-1),E=[[0,1],[0,2],[0,4],[1,3],[1,5],[2,3],[2,6],[3,7],[4,5],[4,6],[5,7],[6,7]]
 for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
  const f=[0,1,2,3,4,5,6,7].map(b=>F[at(i+(b&1),j+(b>>1&1),k+(b>>2))]);let n=0,a=[0,0,0];const neg=f.filter(v=>v<0).length;if(!neg||neg===8)continue
  for(const [p,q] of E)if(f[p]<0!==f[q]<0){const t=f[p]/(f[p]-f[q]);n++;for(let c=0;c<3;c++)a[c]+=(p>>c&1)+((q>>c&1)-(p>>c&1))*t}
  id[at(i,j,k)]=P.length/3;P.push(X0+(i+a[0]/n)*s,Y0+(j+a[1]/n)*s,Z0+(k+a[2]/n)*s)}
 const D=[1,nx,nx*ny];for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const o=at(i,j,k),v=F[o]<0;for(let c=0;c<3;c++){if(v===F[o+D[c]]<0)continue;const u=D[(c+1)%3],w=D[(c+2)%3],q=[id[o],id[o-u],id[o-u-w],id[o-w]];if(q.some(x=>x<0))continue;I.push(...(v?[q[0],q[1],q[2],q[0],q[2],q[3]]:[q[0],q[2],q[1],q[0],q[3],q[2]]))}}
 // Colour: warmer at heel, joints and toes, the nails pale, dark between the toes.
 const N=[],C=[],e=.0012,skin=new T.Color(),base=new T.Color('#b57e5f'),warm=new T.Color('#a5644a'),nail=new T.Color('#d3a591')
 for(let i=0;i<P.length;i+=3){const [x,y,z]=[P[i],P[i+1],P[i+2]],g=[shape(x+e,y,z)-shape(x-e,y,z),shape(x,y+e,z)-shape(x,y-e,z),shape(x,y,z+e)-shape(x,y,z-e)],l=hypot(...g)||1;const n=g.map(v=>v/l);N.push(...n)
  const open=max(0,min(1,.35+shape(x+n[0]*.009,y+n[1]*.009,z+n[2]*.009)/.009*.65));let w=max(0,1-hypot(y-.02,z+.125)/.04)*.7;for(const t of TOES)w=max(w,.55*max(0,1-hypot(x-t[1][0],y-t[1][1]-.008,z-t[1][2])/.012),.6*max(0,1-hypot(x-t[2][0],y-t[2][1],z-t[2][2]-.008)/.013))
  skin.copy(base).lerp(warm,w);for(const [j,t] of TOES.entries()){const c=t[2],r=c[3],u=(x-c[0])/(r*.66),v=(z-c[2]-r*.18)/(r*.80);if(n[1]>.35&&u*u+v*v<1)skin.copy(nail)}
  if(y<.004)skin.lerp(nail,.35);skin.multiplyScalar((.55+.45*open)*(.97+.06*sin(x*911+z*677)*sin(y*813)));C.push(skin.r,skin.g,skin.b)}
 return made={P,N,C,I}
}
// Both feet for this figure, and the turned-up hem over each.
export function ownFeet(mesh){
 const g=mesh.geometry,p=g.attributes.position,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,f=foot()
 return [1,-1].map(k=>{
  const o=lie(mesh,k),c=cos(o.yaw),n=sin(o.yaw),size=(o.L-.022)/.2665,P=[],N=[],C=[],I=[...f.I]
  if(k<0)for(let i=0;i<I.length;i+=3)[I[i+1],I[i+2]]=[I[i+2],I[i+1]]
  const near=[];for(let i=0;i<p.count;i++)if(p.getX(i)*k>0&&p.getY(i)<.30)near.push(i)
  const shin=near.filter(i=>p.getY(i)>.146&&p.getY(i)<.19);let ax=0,az=0;for(const i of shin){ax+=p.getX(i)/shin.length;az+=p.getZ(i)/shin.length}
  for(let i=0;i<f.P.length;i+=3){const x=f.P[i]*k*size,y=f.P[i+1]*size,z=(f.P[i+2]+.0015)*size,X=o.x+x*c+z*n,Z=o.z-x*n+z*c,u=T.MathUtils.smoothstep(y,.07,.18);
   // The ankle goes up into the middle of the trouser leg.
   P.push(X+(ax-(o.x-.066*size*n))*u,y,Z+(az-(o.z-.066*size*c))*u);N.push(f.N[i]*k*c+f.N[i+2]*n,f.N[i+1],-f.N[i]*k*n+f.N[i+2]*c)}
  C.push(...f.C)
  // The hem: as wide as the leg is there, rolled outwards, and closed below.
  const M=36,R=new Float32Array(M);for(const i of shin){const x=p.getX(i)-ax,z=p.getZ(i)-az,q=floor((Math.atan2(z,x)/(2*PI)+1)*M)%M;R[q]=max(R[q],hypot(x,z))}
  for(let i=0;i<M;i++)if(!R[i])R[i]=(R[(i+1)%M]+R[(i+M-1)%M])/2||.06;const S=R.map((_,i)=>(R[(i+M-1)%M]+2*R[i]+R[(i+1)%M])/4)
  const rows=[[-.030,.158,0],[-.003,.141,.25],[.0035,.137,1],[.0055,.142,1],[.0055,.176,1.12],[.003,.181,1],[-.004,.182,.5]],cloth=new T.Color('#2b2a2d'),first=P.length/3
  rows.forEach(([d,y,l],j)=>{for(let i=0;i<=M;i++){const a=(i%M+.5)/M*2*PI,r=S[i%M]+d;P.push(ax+r*cos(a),y,az+r*sin(a));const up=j<2?-1:j>4?.7:0,flat=j<2?0:1,l0=hypot(up,flat);N.push(cos(a)*flat/l0,up/l0,sin(a)*flat/l0);C.push(cloth.r*l,cloth.g*l,cloth.b*l)}})
  for(let j=0;j<rows.length-1;j++)for(let i=0;i<M;i++){const a=first+j*(M+1)+i,b=a+M+1;I.push(a,b,a+1,b,b+1,a+1)}
  // Each point moves as the nearest one of the figure does.
  const B=[],W=[],cells=new Map(),q=v=>floor(v/.02);for(const i of near){const key=q(p.getX(i))*1e4+q(p.getY(i))*100+q(p.getZ(i));(cells.get(key)||cells.set(key,[]).get(key)).push(i)}
  for(let i=0;i<P.length;i+=3){let best=near[0],d=9;for(let r=1;r<4&&d>8;r++)for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++)for(let e=-r;e<=r;e++)for(const j of cells.get((q(P[i])+a)*1e4+(q(P[i+1])+b)*100+q(P[i+2])+e)||[]){const h=(p.getX(j)-P[i])**2+(p.getY(j)-P[i+1])**2+(p.getZ(j)-P[i+2])**2;if(h<d){d=h;best=j}}
   for(let a=0;a<4;a++){B.push(si.getComponent(best,a));W.push(sw.getComponent(best,a))}}
  const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('normal',new T.Float32BufferAttribute(N,3));G.setAttribute('color',new T.Float32BufferAttribute(C,3));G.setAttribute('skinIndex',new T.Uint16BufferAttribute(B,4));G.setAttribute('skinWeight',new T.Float32BufferAttribute(W,4));G.setIndex(I)
  const m=new T.SkinnedMesh(G,new T.MeshStandardMaterial({vertexColors:true,roughness:.62}));m.name='Bare foot';m.bind(mesh.skeleton,mesh.bindMatrix);m.position.copy(mesh.position);m.quaternion.copy(mesh.quaternion);m.scale.copy(mesh.scale);m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.visible=false;m.userData.preserve=true;mesh.parent.add(m);return m
 })
}
