// What several surfaces share: how wet the ground is, who walks or drives through
// the grass, and the rings and foam on the water. The shaders read these arrays
// directly, so nothing is drawn or updated one by one.
import * as T from 'three'
export const rain={value:0}
// Where he stands: x, z, radius, and 1 while he is on foot (the first of them).
export const press={value:Array.from({length:8},()=>new T.Vector4(0,0,1,0))}
// ---- grass under the foot ---------------------------------------------------------
//
// A sheet of numbers lies over the land round him, a point every 17 centimetres:
// which way the grass there is pushed, how far it is down, and how much it still
// quivers. A foot, a hoof or a wheel presses its own shape into it. Half of that
// springs up again in a second or two, the rest rises over a minute or so: behind
// whoever walked through long grass one sees for a while where he went.
const N=112,CELL=.17,SPAN=N*CELL,HALF=SPAN/2-.6,TAU=Math.PI*2
const down=new Float32Array(N*N),dx=new Float32Array(N*N),dz=new Float32Array(N*N),stir=new Float32Array(N*N),out=new Uint8Array(N*N*4).fill(128)
for(let i=0;i<N*N;i++)out[i*4+2]=out[i*4+3]=0
const sheet=new T.DataTexture(out,N,N,T.RGBAFormat,T.UnsignedByteType);sheet.wrapS=sheet.wrapT=T.RepeatWrapping;sheet.magFilter=sheet.minFilter=T.LinearFilter;sheet.generateMipmaps=false;sheet.needsUpdate=true
export const bent={value:sheet},middle={value:new T.Vector4(0,0,0,HALF)}
let busy=0,since=0,X0=1e9,Z0=1e9
const wrap=i=>((i%N)+N)%N
// `(ux, uz)` the way it goes, `k` how firmly, `round`: pushed out to all sides rather than along.
function stamp(x,z,r,ux,uz,k,round,shiver){
 if(!(Math.abs(x-middle.value.x)<HALF&&Math.abs(z-middle.value.y)<HALF))return
 busy=70;const R=r+CELL,a0=Math.ceil((x-R)/CELL),a1=Math.floor((x+R)/CELL),b0=Math.ceil((z-R)/CELL),b1=Math.floor((z+R)/CELL)
 for(let b=b0;b<=b1;b++)for(let a=a0;a<=a1;a++){
  const px=a*CELL-x,pz=b*CELL-z,d=Math.hypot(px,pz),f=1-Math.max(0,Math.min(1,(d-r*.55)/(R-r*.55)));if(!f)continue
  const i=wrap(b)*N+wrap(a),w=f*k,q=round/Math.max(d,.06),gx=ux*(1-round)+px*q,gz=uz*(1-round)+pz*q
  if(w>=down[i]-.12){const m=.35+.65*w;dx[i]+=(gx-dx[i])*m;dz[i]+=(gz-dz[i])*m}
  if(w>down[i])down[i]=w
  if(shiver*f>stir[i])stir[i]=shiver*f
 }
}
const last=new Map()
/** Something walks or rolls there; its way is taken from where it was before. */
export function tread(id,x,z,radius,k=1){
 if(!Number.isFinite(x+z)||Math.abs(x-middle.value.x)>HALF||Math.abs(z-middle.value.y)>HALF){last.delete(id);return}
 const at=last.get(id)||last.set(id,{x,z,ux:0,uz:0}).get(id),mx=x-at.x,mz=z-at.z,l=Math.hypot(mx,mz)
 if(l>1.5){at.x=x;at.z=z;return}
 if(l>.05){at.ux=mx/l;at.uz=mz/l;at.x=x;at.z=z}
 stamp(x,z,radius,at.ux,at.uz,k,.35,l>.05?1:0)
}
// His own two feet, one after the other, and his legs brushing through what is tall.
const soles=[{down:false},{down:false}]
export function walkIn(x,z,ux,uz,speed,feet){
 press.value[0].set(x,z,.46,1);if(!Number.isFinite(x+z))return
 const go=Math.min(1,speed/1.2)
 stamp(x,z,.24,ux,uz,.30+.18*go,1-.55*go,go)
 feet.forEach((f,i)=>{if(f&&f.up<.16)stamp(f.x,f.z,.13,ux,uz,.97,.25,go>.1&&!soles[i].down?1:0);if(f)soles[i].down=f.up<.16})
}
export const nobody=()=>{press.value[0].w=0}
export function springBack(dt,x,z){
 if(!Number.isFinite(x+z))return
 // The sheet goes with him; what comes in at its edge is untouched.
 if(Math.hypot(x-X0,z-Z0)>HALF){down.fill(0);stir.fill(0);dx.fill(0);dz.fill(0);last.clear();busy=1;X0=x;Z0=z}
 else{
  const a=Math.round(X0/CELL),b=Math.round(x/CELL),c=Math.round(Z0/CELL),d=Math.round(z/CELL)
  for(let i=Math.min(a,b);i<Math.max(a,b);i++){const n=wrap(i+(N>>1));for(let j=0;j<N;j++){const o=j*N+n;down[o]=stir[o]=0}}
  for(let i=Math.min(c,d);i<Math.max(c,d);i++){const n=wrap(i+(N>>1));for(let j=0;j<N;j++){const o=n*N+j;down[o]=stir[o]=0}}
  X0=x;Z0=z
 }
 middle.value.x=x;middle.value.y=z
 since+=Math.min(dt||0,.1);if(!(busy>0)||since<.033)return
 const t=since;since=0;busy-=t;const quick=1-Math.exp(-t*1.5),slow=Math.exp(-t*.028),calm=Math.exp(-t*1.1)
 for(let i=0,o=0;i<N*N;i++,o+=4){
  let v=down[i];if(v===0&&stir[i]===0){out[o+2]=out[o+3]=0;continue}
  const set=v*.62;if(v>.5)v-=(v-Math.max(.5,set))*quick;else v=v*slow-.0012*t;if(v<.012)v=0;down[i]=v
  const s=stir[i]*calm;stir[i]=s<.01?0:s
  out[o]=128+127*Math.max(-1,Math.min(1,dx[i]));out[o+1]=128+127*Math.max(-1,Math.min(1,dz[i]));out[o+2]=255*Math.min(1,v);out[o+3]=255*stir[i]
 }
 sheet.needsUpdate=true
}
// Every blade asks for itself: beside the footprint it stands, in it it lies, with
// its tip where the foot was going.
export const trodden=`
 {vec3 at0=(instanceMatrix*vec4(transformed,1.)).xyz;vec2 from=abs(at0.xz-middle.xy);
 if(max(from.x,from.y)<middle.w&&middle.w>0.){
  vec4 lie=texture2D(bent,(at0.xz+.5*${CELL.toFixed(3)})/${SPAN.toFixed(4)});
  if(lie.b+lie.a>.01){
   mat3 turn=mat3(instanceMatrix);float tallness=length(turn[1]),h=max(0.,transformed.y)*tallness,k=lie.b;
   // stiff at the root, so the stalk bends more the higher one looks
   vec2 way=(lie.rg*255.-128.)/127.;way/=max(1.,length(way));
   float q=lie.a*h*.22;way=way*h*k*.93+q*vec2(sin(airTime*13.+at0.x*9.),cos(airTime*11.+at0.z*9.));
   vec3 go=vec3(way.x,0.,way.y);
   transformed+=vec3(dot(turn[0],go)/dot(turn[0],turn[0]),0.,dot(turn[2],go)/dot(turn[2],turn[2]));
   transformed.y*=1.-.90*k*k*(1.6-.6*k);
  }
 }}`
export const aside=`
 // Nothing fills the picture from right in front of the lens.
 transformed*=smoothstep(.35,1.3,distance(cameraPosition,(instanceMatrix*vec4(0.,transformed.y,0.,1.)).xyz));
 {
  vec3 at=(instanceMatrix*vec4(transformed,1.)).xyz;
  vec2 off=at.xz-pressed[0].xy;float gap=length(off),room=.17*pressed[0].w*smoothstep(.35,.6,at.y-wader.z); // what is lower his feet tread down
  if(gap<room&&abs(at.y-wader.z-.9)<1.1){
   mat3 turn=mat3(instanceMatrix);
   vec3 go=vec3(off.x,0.,off.y)/max(gap,.02)*(room-gap);
   transformed+=vec3(dot(turn[0],go)/dot(turn[0],turn[0]),0.,dot(turn[2],go)/dot(turn[2],turn[2]));
  }
 }`
export const presses='uniform vec4 pressed[8],wader,middle;uniform sampler2D bent;\n'
// Where he is: x, z, height of his feet, and 1 while he stands in water.
export const wader={value:new T.Vector4(0,0,0,0)}
// Rings on the water: x, z, the moment they began, strength.
export const rings={value:Array.from({length:12},()=>new T.Vector4(0,0,-99,0))}
let ring=0
export function ripple(x,z,t,strength=1){if(!(Number.isFinite(x)&&Number.isFinite(z)&&Number.isFinite(t)&&Number.isFinite(strength)))return;rings.value[ring].set(x,z,t,strength);ring=(ring+1)%12}
// A piece of rough water that repeats without a seam: waves of whole numbers of
// lengths across it, running mostly one way. rg: slope, b: height.
export function waves(n=256){
 const a=new Float32Array(n*n*3),data=new Uint8Array(n*n*4)
 let seed=41;const r=()=>(seed=seed*16807%2147483647)/2147483647
 for(let k=0;k<46;k++){
  const size=2+Math.floor(r()**1.6*26),dir=(r()-.5)*2.5,u=Math.round(size*Math.sin(dir)),v=Math.round(size*Math.cos(dir))||1
  const len=Math.hypot(u,v),amp=.9/len**1.12,ph=r()*6.283
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   // Crests are narrower than troughs.
   const p=6.28319*(u*i+v*j)/n+ph,s=Math.sin(p),c=Math.cos(p),f=1+.55*s,o=(j*n+i)*3
   a[o]+=amp*u*c*f;a[o+1]+=amp*v*c*f;a[o+2]+=amp*s
  }
 }
 const top=[0,1,2].map(c=>{let m=0;for(let i=c;i<a.length;i+=3)m+=a[i]*a[i];return 3*Math.sqrt(m/(n*n))})
 for(let i=0;i<n*n;i++){for(let c=0;c<3;c++)data[4*i+c]=Math.max(0,Math.min(255,127.5+127.5*a[3*i+c]/top[c]));data[4*i+3]=255}
 const t=new T.DataTexture(data,n,n)
 t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true
 return t
}
// The sky that lights the shade was photographed at dawn and is violet. Its light
// and dark stay, the colour becomes that of a hazy blue sky over green land.
export function daySky(t){
 const {data,width,height}=t.image,half=data instanceof Uint16Array
 const get=half?T.DataUtils.fromHalfFloat:x=>x,set=half?x=>T.DataUtils.toHalfFloat(Math.min(60000,x)):x=>x
 const n=data.length/(width*height)
 for(let j=0;j<height;j++){
  const y=1-2*j/height // 1 above, -1 below; the file starts at the top
  const k=T.MathUtils.smoothstep(y,-.06,.05),z=T.MathUtils.smoothstep(y,0,.75)
  const tint=[.84,.80,.64].map((g,c)=>g+([1.04-.30*z,1.01-.05*z,.95+.26*z][c]-g)*k)
  for(let i=0;i<width;i++){
   const o=(j*width+i)*n,v=[0,1,2].map(c=>get(data[o+c])),l=.3*v[0]+.55*v[1]+.15*v[2]
   for(let c=0;c<3;c++)data[o+c]=set(l*tint[c]*.86+v[c]*.14)
  }
 }
 t.needsUpdate=true
}
// Plain cloudy noise that repeats, for soil, dust and worn edges. Even mean of a half.
function clouds(n=256){
 const data=new Uint8Array(n*n*4);let seed=7;const r=()=>(seed=seed*16807%2147483647)/2147483647
 for(let c=0;c<3;c++){
  const a=new Float32Array(n*n);let amp=1,sum=0
  for(let cells=6;cells<n/2;cells*=2){
   const g=Array.from({length:cells*cells},r),S=t=>t*t*(3-2*t)
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=i*cells/n,y=j*cells/n,X=Math.floor(x),Y=Math.floor(y),u=S(x-X),v=S(y-Y),h=(p,q)=>g[(q%cells)*cells+p%cells]
    a[j*n+i]+=amp*((h(X,Y)*(1-u)+h(X+1,Y)*u)*(1-v)+(h(X,Y+1)*(1-u)+h(X+1,Y+1)*u)*v)
   }
   sum+=amp;amp*=.56
  }
  for(let i=0;i<n*n;i++)data[4*i+c]=255*Math.max(0,Math.min(1,.5+(a[i]/sum-.5)*1.9))
 }
 for(let i=3;i<data.length;i+=4)data[i]=255
 const t=new T.DataTexture(data,n,n)
 t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true
 return t
}
export const grain={value:clouds()}
