// The flag at a school: a real piece of cloth. It hangs down the pole when the
// air is still, and streams to whichever side the wind blows.
import * as T from 'three'
import {wind,puff,FULL} from './wind.js'
const {sin,cos,min,PI,sqrt}=Math,hypot=(a,b,c=0)=>sqrt(a*a+b*b+c*c)
const W=2.3,H=1.38,N=30,M=18,STEP=1/75,POLE=.055
function paint(){
 const c=document.createElement('canvas');c.width=640;c.height=384;const x=c.getContext('2d')
 // Ten to six; the disc a fifth of the length wide, a little towards the pole.
 x.fillStyle='#006a4e';x.fillRect(0,0,640,384);x.fillStyle='#f42a41';x.beginPath();x.arc(288,192,128,0,PI*2);x.fill()
 x.globalAlpha=.05;x.fillStyle='#000';for(let i=0;i<640;i+=4)x.fillRect(i,0,1,384);for(let i=0;i<384;i+=4)x.fillRect(0,i,640,1)
 x.globalAlpha=.25;x.fillRect(0,0,5,384);x.fillRect(630,0,2,384)
 const m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace;m.anisotropy=4;return m
}
// Soft creases of cotton that has been folded and rained on, and its weave.
function creases(){
 const w=512,h=307,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),d=x.createImageData(w,h);let seed=7;const r=()=>(seed=seed*16807%2147483647)/2147483647
 const lines=Array.from({length:46},()=>{const corner=r()<.55,a=corner?(r()<.5?1:-1)*(.1+r()*.9):r()*PI;return {x:corner?0:r()*w,y:corner?(a>0?0:h):r()*h,c:cos(a),s:sin(a),l:60+r()*230,w:3+r()*8,k:(r()<.5?-1:1)*(8+r()*20)}})
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  let v=128+4*((i&1)^(j&1))+7*sin(i*.05+2*sin(j*.04))+5*sin(j*.07-i*.03)
  for(const q of lines){const u=(i-q.x)*q.c+(j-q.y)*q.s,t=-(i-q.x)*q.s+(j-q.y)*q.c+6*sin(u*.03);if(u>0&&u<q.l&&t>-24&&t<24)v+=q.k*Math.exp(-t*t/q.w/q.w)*sin(PI*u/q.l)}
  // Pressed once in the middle each way.
  v-=12*Math.exp(-((i-w/2)**2)/6)+12*Math.exp(-((j-h/2)**2)/6)
  const o=(j*w+i)*4;d.data[o]=d.data[o+1]=d.data[o+2]=v;d.data[o+3]=255
 }
 x.putImageData(d,0,0);const m=new T.CanvasTexture(c);m.anisotropy=4;return m
}
// x, y, z: where the upper corner is tied to the pole.
export function cloth(x,y,z){
 const n=(N+1)*(M+1),p=new Float32Array(n*3),old=new Float32Array(n*3),vel=new Float32Array(n*3),links=[],id=(i,j)=>j*(N+1)+i
 const dx=W/N,dy=H/M,TIES=[0,2,4,6,8,10,12,14,16,18],tied=new Uint8Array(n);for(const j of TIES)tied[id(0,j)]=1;const C=new Float32Array(n),S=new Float32Array(n),L=new Float32Array(n),hem=[1,0];let time=x+z,carry=0
 for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){const k=id(i,j)*3;p[k]=x+POLE+i*dx*.35;p[k+1]=y-j*dy-i*dx*.9;p[k+2]=z+.12*sin(i*.7)*min(1,i/4)}
 for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){
  if(i<N)links.push([id(i,j),id(i+1,j),dx,1]);if(j<M)links.push([id(i,j),id(i,j+1),dy,1])
  if(i<N&&j<M){const d=hypot(dx,dy);links.push([id(i,j),id(i+1,j+1),d,.2],[id(i+1,j),id(i,j+1),d,.2])}
  if(i<N-2)links.push([id(i,j),id(i+3,j),dx*3,.012]);if(j<M-2)links.push([id(i,j),id(i,j+3),dy*3,.012])
 }
 // Threads first, then what keeps it from skewing and creasing sharply.
 for(let k=links.length-1;k>=0;k--)if(tied[links[k][0]]&&tied[links[k][1]])links.splice(k,1)
 links.sort((a,b)=>(b[3]===1)-(a[3]===1));const count=links.length,threads=links.filter(l=>l[3]===1).length
 const U3=Int32Array.from(links,l=>l[0]*3),V3=Int32Array.from(links,l=>l[1]*3),LEN=Float32Array.from(links,l=>l[2]),K=Float32Array.from(links,l=>l[3])
 const FA=Float32Array.from(links,l=>tied[l[0]]?0:tied[l[1]]?1:.5),FB=FA.map(v=>1-v)
 old.set(p)
 function step(dt){
  time+=dt;const gust=puff(x,z)*FULL,g=gust*min(1,10/(gust*hypot(wind.x,wind.z)+.01)),ux=wind.x*g,uz=wind.z*g,U=hypot(ux,uz),beat=1.4+U*.75
  for(let k=0;k<n*3;k++)vel[k]=(p[k]-old[k])/dt
  // Eddies shed by the pole run along the cloth, faster in a stronger wind.
  for(let k=0;k<n;k++){const a=k*3,d=hypot(p[a]-x,p[a+2]-z),e=p[a+1]-y,w=.36*sin(time*beat*1.55-d*2.7+e*1.7)+.24*sin(time*beat*2.6-d*4.9-e*3.4)+.16*sin(time*beat*3.9-d*8.3+e*6.1);C[k]=cos(w);S[k]=sin(w);L[k]=U*(.10*sin(time*1.7+d*2.2)+.07*sin(time*beat*1.9-d*5.7+(p[a+2]-z+p[a]-x)*3))}
  const add=(a,b,c)=>{ // the air pushing on one small triangle
   a*=3;b*=3;c*=3
   const e=p[b]-p[a],f=p[b+1]-p[a+1],h=p[b+2]-p[a+2],q=p[c]-p[a],r=p[c+1]-p[a+1],s=p[c+2]-p[a+2]
   let nx=f*s-h*r,ny=h*q-e*s,nz=e*r-f*q;const l=hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l
   const q0=a/3,co=C[q0],si=S[q0]
   const rx=ux*co-uz*si-(vel[a]+vel[b]+vel[c])/3,ry=L[q0]-(vel[a+1]+vel[b+1]+vel[c+1])/3,rz=ux*si+uz*co-(vel[a+2]+vel[b+2]+vel[c+2])/3
   const hit=rx*nx+ry*ny+rz*nz,speed=hypot(rx,ry,rz),k=min(1.5*speed*dt,.3)*hit,t=min(.05*speed*dt,.1)
   for(const v of [a,b,c]){vel[v]+=(nx*k+rx*t)/2;vel[v+1]+=(ny*k+ry*t)/2;vel[v+2]+=(nz*k+rz*t)/2}
  }
  for(let j=0;j<M;j++)for(let i=0;i<N;i++){const a=id(i,j),b=id(i+1,j),c=id(i,j+1),d=id(i+1,j+1);if((i+j)&1){add(a,c,b);add(b,c,d)}else{add(a,c,d);add(a,d,b)}}
  const calm=1-.5*dt
  for(let k=0;k<n;k++){const a=k*3;if(tied[k])continue;vel[a+1]-=9.8*dt;for(let c=0;c<3;c++){old[a+c]=p[a+c];p[a+c]+=T.MathUtils.clamp(vel[a+c]*calm,-14,14)*dt}}
  // The hem runs in a cord along the pole, on the side the wind blows to.
  const tx=U>.3?ux/U:hem[0],tz=U>.3?uz/U:hem[1],q=min(1,dt*3);hem[0]+=(tx-hem[0])*q;hem[1]+=(tz-hem[1])*q;const hl=hypot(...hem)||1
  for(const j of TIES){const a=id(0,j)*3;p[a]=old[a]=x+hem[0]/hl*POLE;p[a+1]=old[a+1]=y-j*dy;p[a+2]=old[a+2]=z+hem[1]/hl*POLE}
  for(let r=0;r<11;r++){
   // The last rounds only see to it that no thread is torn long.
   const last=r>7
   if(r===8){for(let k=0;k<n;k++){const i=k%(N+1);if(!i)continue;const a=k*3,b=(k-i)*3,e=p[a]-p[b],f=p[a+1]-p[b+1],h=p[a+2]-p[b+2],l=hypot(e,f,h),most=i*dx*1.04;if(l>most){const m=most/l;p[a]=p[b]+e*m;p[a+1]=p[b+1]+f*m;p[a+2]=p[b+2]+h*m}}}
   const m0=last?threads:count
   for(let q=0;q<m0;q++){
    const a=U3[q],b=V3[q],A=FA[q],B=FB[q],len=LEN[q],e=p[b]-p[a],f=p[b+1]-p[a+1],h=p[b+2]-p[a+2],l=sqrt(e*e+f*f+h*h)||1e-6
    if(last&&l<len*1.05)continue
    // Cloth folds more easily than it stretches.
    const m=(l-len)/l*(last?1:K[q]*(l<len?.13:1.12)),u=m*A,v=m*B
    p[a]+=e*u;p[a+1]+=f*u;p[a+2]+=h*u;p[b]-=e*v;p[b+1]-=f*v;p[b+2]-=h*v
   }
  }
  for(let k=0;k<n;k++){if(tied[k])continue;const a=k*3,e=p[a]-x,h=p[a+2]-z,l=hypot(e,h);if(l<POLE&&p[a+1]<y+.15){const m=POLE/(l||1);p[a]=x+(l?e*m:POLE);p[a+2]=z+h*m}}
 }
  return {p,n,links,step,update(dt){carry=min(carry+dt,.05);while(carry>=STEP){step(STEP);carry-=STEP}}}
}
let crease
const flags=[],look=new T.Vector3(),ahead=new T.Vector3();let map
export function hoist(scene,at){
 const c=cloth(at.x,at.y,at.z),g=new T.BufferGeometry(),uv=[],index=[]
 for(let j=0;j<=M;j++)for(let i=0;i<=N;i++)uv.push(i/N,1-j/M)
 for(let j=0;j<M;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i;index.push(a,a+N+1,a+1,a+1,a+N+1,a+N+2)}
 g.setAttribute('position',new T.BufferAttribute(c.p,3).setUsage(T.DynamicDrawUsage));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals()
 g.boundingSphere=new T.Sphere(new T.Vector3(at.x,at.y-H,at.z),3.6)
 const m=new T.MeshStandardMaterial({map:map??=paint(),bumpMap:crease??=creases(),bumpScale:2.2,side:T.DoubleSide,roughness:.94})
 // The sun shines through thin cloth.
 m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
  #if NUM_DIR_LIGHTS > 0
  outgoingLight+=.12*diffuseColor.rgb*directionalLights[0].color*max(0.,-dot(normal,directionalLights[0].direction));
  #endif
  #include <opaque_fragment>`)}
 const o=new T.Mesh(g,m);o.name='School flag';o.castShadow=true;o.userData.preserve=true;scene.add(o);for(let i=0;i<270;i++)c.step(STEP)
 flags.push({c,g,o,at})
}
export function fly(dt,cam){for(const f of flags){
 const far=cam.position.distanceTo(f.at);f.o.visible=far<420;if(far>240)continue
 // Unseen behind his back it may rest.
 if(far>12&&look.subVectors(f.at,cam.position).dot(cam.getWorldDirection(ahead))<0)continue
 f.c.update(dt);f.g.attributes.position.needsUpdate=true;f.g.computeVertexNormals()
}}
