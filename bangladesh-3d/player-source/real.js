// What several surfaces share: how wet the ground is, who walks or drives through
// the grass, and the rings and foam on the water. The shaders read these arrays
// directly, so nothing is drawn or updated one by one.
import * as T from 'three'
export const rain={value:0}
// x, z, radius and strength of everything that presses the grass down.
export const press={value:Array.from({length:8},()=>new T.Vector4(0,0,1,0))}
let next=1
const last=new Map()
// Who stands there now, and the track he leaves. It rises again in a few seconds.
export function tread(id,x,z,radius,dt){
 const at=last.get(id)
 if(id==='player'){press.value[0].set(x,z,radius,1);return}
 if(at&&Math.hypot(at.x-x,at.z-z)<radius*.55){at.slot.w=1;return}
 const slot=press.value[next];next=next%7+1
 slot.set(x,z,radius,1);last.set(id,{x,z,slot})
}
export function springBack(dt){for(let i=1;i<8;i++)press.value[i].w*=Math.exp(-dt*.42)}
// Blades within reach lean away from the middle and lie down. Whatever would
// still go through his body is pushed out to its side.
export const trodden=`
 for(int i=0;i<8;i++){
  vec2 away=instanceMatrix[3].xz-pressed[i].xy;
  float far=length(away),k=pressed[i].w*(1.-smoothstep(pressed[i].z*.6,pressed[i].z*1.5,far));
  if(k>.01){
   float h=transformed.y;
   mat3 turn=mat3(instanceMatrix);
   vec3 lean=(vec3(away.x,0.,away.y)/max(far,.05))*turn;
   transformed.xz+=lean.xz/max(.05,length(turn[0])*length(turn[0]))*h*length(turn[1])*.75*k;transformed.y=h*(1.-.72*k);
  }
 }`
export const aside=`
 // Nothing fills the picture from right in front of the lens.
 transformed*=smoothstep(.6,2.4,distance(cameraPosition,(instanceMatrix*vec4(0.,transformed.y,0.,1.)).xyz));
 {
  vec3 at=(instanceMatrix*vec4(transformed,1.)).xyz;
  vec2 off=at.xz-pressed[0].xy;float gap=length(off),room=.43*pressed[0].w;
  if(gap<room&&abs(at.y-wader.z-.9)<1.1){
   mat3 turn=mat3(instanceMatrix);
   vec3 go=vec3(off.x,0.,off.y)/max(gap,.02)*(room-gap);
   transformed+=vec3(dot(turn[0],go)/dot(turn[0],turn[0]),0.,dot(turn[2],go)/dot(turn[2],turn[2]));
  }
 }`
export const presses='uniform vec4 pressed[8],wader;\n'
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
