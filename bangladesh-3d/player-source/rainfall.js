// The rain itself: one mesh for all the drops about him and one for the splashes,
// both moved on the graphics chip. A small map of the heights around him, filled a
// few points at a time and only while it rains, stops them at roofs, under trees of
// stone and at the ground, so that it is dry on a veranda and in a room.
import * as T from 'three'
import {wind,FULL} from './wind.js'
const N=40,STEP=1,HALF=N*STEP/2,HIGH=13
export const roofs={at:null}   // (x,y,z) => height of what the rain falls on there; set by the game
export function rainfall(scene){
 const tops=new Float32Array(N*N).fill(-99),seen=new Int32Array(N*N*2).fill(1<<30),map=new T.DataTexture(tops,N,N,T.RedFormat,T.FloatType);map.wrapS=map.wrapT=T.RepeatWrapping;map.needsUpdate=true
 const U={clock:{value:0},eye:{value:new T.Vector3()},lean:{value:new T.Vector2()},much:{value:0},tops:{value:map},tone:{value:new T.Color()},floor0:{value:0}}
 const COMMON=`uniform float clock,much,floor0;uniform vec3 eye;uniform vec2 lean;uniform highp sampler2D tops;attribute vec4 seed;varying float strength;
float top(vec2 p){ivec2 c=ivec2(mod(floor(p/${STEP.toFixed(1)}),${N}.));float h=texelFetch(tops,c,0).r;return h<-90.?floor0:h;}`
 const quads=(n,mk)=>{const g=new T.BufferGeometry(),P=new Float32Array(n*12),S=new Float32Array(n*16),I=new Uint16Array(n*6);let r=7;const rnd=()=>(r=(r*16807)%2147483647)/2147483647
  for(let i=0;i<n;i++){const s=[rnd(),rnd(),rnd(),rnd()];for(let j=0;j<4;j++){P.set(mk[j],(i*4+j)*3);S.set(s,(i*4+j)*4)}I.set([0,1,2,2,1,3].map(k=>i*4+k),i*6)}
  g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('seed',new T.BufferAttribute(S,4));g.setIndex(new T.BufferAttribute(I,1));return g}
 const material=(vertexShader,fragmentShader)=>new T.ShaderMaterial({uniforms:U,vertexShader:COMMON+vertexShader,fragmentShader,transparent:true,depthWrite:false,side:T.DoubleSide})
 // ---- the drops: thin streaks, as long as the eye sees them fall -------------------
 const falls=new T.Mesh(quads(2400,[[-1,0,0],[1,0,0],[-1,1,0],[1,1,0]]),material(`varying float along;
void main(){
 const float W=13.,H=9.;float v=9.+3.*seed.w;
 vec3 way=normalize(vec3(lean.x,-v,lean.y));
 float y=mod(seed.y*H-v*clock,H);vec3 p=vec3(seed.x*2.*W,y,seed.z*2.*W);p.xz-=way.xz/way.y*(-y);
 // The cloud of them goes with him, each drop stays where it falls.
 p.xz=mod(p.xz-eye.xz,2.*W)-W+eye.xz;p.y+=floor0-1.;
 float h=top(p.xz),d=length(p-eye);strength=step(h,p.y)*step(fract(seed.w*7.31+seed.x),.2+.8*much)*smoothstep(.45,1.3,d)*(1.-smoothstep(W*.72,W,d));
 vec3 side=normalize(cross(way,p-eye));along=position.y;
 p+=way*-position.y*(.30+.34*seed.w)+side*position.x*(.0011+.00125*d);
 gl_Position=strength>0.?projectionMatrix*viewMatrix*vec4(p,1.):vec4(2.,2.,2.,1.);
}`,`uniform vec3 tone;varying float strength,along;void main(){gl_FragColor=vec4(tone,.62*strength*(1.-along)*(.35+.65*along)*2.2);
#include <colorspace_fragment>
}`))
 // ---- where they strike: a little crown that opens and is gone ----------------------
 const drops=new T.Mesh(quads(420,[[-1,-1,0],[1,-1,0],[-1,1,0],[1,1,0]]),material(`varying vec2 q;varying float age;
void main(){
 const float W=9.;float beat=clock*2.6+seed.y*7.,n=floor(beat);age=fract(beat);
 vec2 p=fract(seed.xz+vec2(.618,.381)*n)*2.*W;p=mod(p-eye.xz,2.*W)-W+eye.xz;
 float h=top(p),d=length(p-eye.xz);strength=step(seed.w,.2+.8*much)*(1.-smoothstep(W*.55,W,d))*step(-90.,h)*(1.-step(eye.y+.4,h));
 float r=.016+.06*age;q=position.xy;
 gl_Position=strength>0.?projectionMatrix*viewMatrix*vec4(p.x+position.x*r,h+.022,p.y+position.y*r,1.):vec4(2.,2.,2.,1.);
}`,`uniform vec3 tone;varying float strength,age;varying vec2 q;void main(){float r=length(q),ring=smoothstep(.55,.8,r)*(1.-smoothstep(.85,1.,r));float a=(ring+.5*(1.-smoothstep(0.,.3,r))*(1.-age))*(1.-age)*strength*.75;if(a<.01)discard;gl_FragColor=vec4(tone,a);
#include <colorspace_fragment>
}`))
 for(const o of [falls,drops]){o.frustumCulled=false;o.visible=false;o.renderOrder=6;o.userData.preserve=true;o.castShadow=o.receiveShadow=false;o.raycast=()=>{};scene.add(o)}
 falls.name='rain';drops.name='splashes'
 // ---- the heights, a few each frame, the nearest first -------------------------------
 const order=[];for(let i=-N/2;i<N/2;i++)for(let j=-N/2;j<N/2;j++)order.push([i,j,i*i+j*j]);order.sort((a,b)=>a[2]-b[2])
 let turn=0
 function probe(x,y,z,most){
  const ci=Math.floor(x/STEP),cj=Math.floor(z/STEP);let n=0,looked=0,fresh=false
  while(n<most&&looked++<260){const o=order[turn=(turn+1)%order.length];if(o[2]>260)continue
   const i=ci+o[0],j=cj+o[1],k=((j%N+N)%N)*N+(i%N+N)%N;if(seen[k*2]===i&&seen[k*2+1]===j)continue
   seen[k*2]=i;seen[k*2+1]=j;tops[k]=roofs.at((i+.5)*STEP,y,(j+.5)*STEP)??-99;n++;fresh=true}
  if(fresh)map.needsUpdate=true
 }
 return (t,cam,k,power)=>{
  const on=k>.02&&cam.position.y<60;falls.visible=drops.visible=on;if(!on)return
  const p=cam.position;U.clock.value=t%3600;U.eye.value.copy(p);U.much.value=k;U.lean.value.set(wind.x*FULL*.55,wind.z*FULL*.55)
  if(roofs.at){probe(p.x,p.y,p.z,14);U.floor0.value=roofs.ground?roofs.ground(p.x,p.z):p.y-2}else U.floor0.value=p.y-3
  const b=Math.max(.05,Math.min(1,power));U.tone.value.setRGB(.80*b,.86*b,.92*b)
 }
}
