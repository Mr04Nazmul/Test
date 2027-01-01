// A farmer's yard (গৃহস্থ বাড়ি) as it lies beside the road: the cow shed under
// tin, a mud house (structures.js), a straw stack, paddy drying on a mat, the hand
// thresher. Thatch, tin, bamboo and clay are scans (Poly Haven, CC0).
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {yards} from './grove.js'
import {wear} from './nature.js'
import {TILE,bera} from './flora.js'
const {sin,cos,PI,hypot,floor,max,min,atan2}=Math,V=T.Vector3
const lot=(x,z,k=0)=>{const v=sin(x*12.9898+z*78.233+k*37.719)*43758.5453;return v-floor(v)}
const pic=id=>{const t=new T.TextureLoader().load('./'+id);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t}
const mats={}
function materials(){
 const m=(id,o={})=>{const q=new T.MeshStandardMaterial({map:id?pic(id):null,roughness:.95,side:T.DoubleSide,vertexColors:true,...o});q.userData.preserve=true;return q}
 Object.assign(mats,{tin:m('dheutin.jpg',{roughness:.55,metalness:.25}),chal:m('chal.jpg',{shadowSide:T.BackSide}),mati:m('brown_mud_dry.jpg'),clay:m('clay_plaster_diff.jpg'),bamboo:m('bamboo_wall_diff.jpg'),plain:m(null),dhan:m(null,{map:grains(),roughness:.8})})
}
// Paddy: thousands of grains, each with its light and its dark side.
function grains(){
 const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#6d4a1c';g.fillRect(0,0,256,256)
 const tone=['#b58436','#c89a4a','#a3742c','#d5ab5d','#93672a','#bd8d40','#7f5822']
 for(let i=0;i<5200;i++){const x=lot(i,1)*256,y=lot(i,2)*256,a=lot(i,3)*PI,l=3.4+1.4*lot(i,4);for(const X of [x-256,x,x+256])for(const Y of [y-256,y,y+256]){if(X<-6||X>262||Y<-6||Y>262)continue;g.fillStyle='rgba(50,30,8,.55)';g.beginPath();g.ellipse(X+.7,Y+.9,l,1.5,a,0,2*PI);g.fill();g.fillStyle=tone[i%7];g.beginPath();g.ellipse(X,Y,l,1.35,a,0,2*PI);g.fill()}}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t
}
// Boxes, sheets and rods, a list of corners for each material.
function builder(){
 const parts={},of=k=>parts[k]??={p:[],u:[],c:[]},col=new T.Color()
 const tri=(k,a,b,c,ua,ub,uc,tone=0xffffff)=>{const g=of(k);g.p.push(...a,...b,...c);g.u.push(...ua,...ub,...uc);col.set(tone);for(let i=0;i<3;i++)g.c.push(col.r,col.g,col.b)}
 const quad=(k,a,b,c,d,w,h,tone)=>{tri(k,a,b,c,[0,0],[w,0],[w,h],tone);tri(k,a,c,d,[0,0],[w,h],[0,h],tone)}
 const me={tri,quad,
  box(k,x,y,z,w,h,d,tone,s=1){const X=[x-w/2,x+w/2],Y=[y,y+h],Z=[z-d/2,z+d/2],P=(i,j,l)=>[X[i],Y[j],Z[l]]
   quad(k,P(0,0,1),P(1,0,1),P(1,1,1),P(0,1,1),w*s,h*s,tone);quad(k,P(1,0,0),P(0,0,0),P(0,1,0),P(1,1,0),w*s,h*s,tone);quad(k,P(1,0,1),P(1,0,0),P(1,1,0),P(1,1,1),d*s,h*s,tone);quad(k,P(0,0,0),P(0,0,1),P(0,1,1),P(0,1,0),d*s,h*s,tone);quad(k,P(0,1,1),P(1,1,1),P(1,1,0),P(0,1,0),w*s,d*s,tone)},
  rod(k,a,b,r,tone,n=7){const A=new V(...a),D=new V(...b).sub(A),q=new T.Quaternion().setFromUnitVectors(new V(0,1,0),D.clone().normalize()),L=D.length(),at=(i,t)=>new V(cos(i/n*2*PI)*r,t*L,sin(i/n*2*PI)*r).applyQuaternion(q).add(A).toArray();for(let i=0;i<n;i++)quad(k,at(i+1,0),at(i,0),at(i,1),at(i+1,1),.2,L,tone)},
  // Turned things: a bowl, a jar, a drum. Rows of [radius, height].
  turn(k,x,y,z,rows,tone,n=14){for(let j=1;j<rows.length;j++)for(let i=0;i<n;i++){const at=(j,i)=>[x+rows[j][0]*cos(i/n*2*PI),y+rows[j][1],z+rows[j][0]*sin(i/n*2*PI)];quad(k,at(j-1,i+1),at(j-1,i),at(j,i),at(j,i+1),.3,.3,tone)}},
  // Corrugated sheet between four corners: a, b along the eaves, c, d along the top.
  ribs(a,b,c,d){const L=hypot(b[0]-a[0],b[2]-a[2]),n=Math.round(L/.042),up=.017,at=(p,q,t,i)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t+up*[0,1,0,-1][i%4],p[2]+(q[2]-p[2])*t];for(let i=0;i<n;i++){const s=lot(floor(i/18),3);quad('tin',at(a,b,i/n,i),at(a,b,(i+1)/n,i+1),at(d,c,(i+1)/n,i+1),at(d,c,i/n,i),.02,1,[0xb9bec0,0xa39a90,0xc9cfd0,0x9c8574][floor(s*4)])}},
  // A roof of thatch: corners of one slope, the ridge last; straw hangs over the eaves.
  thatch(a,b,c,d,seed){const w=hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),n=6,m=8,at=(i,j)=>{const u=i/m,v=j/n,q=e=>{const x=a[e]+(b[e]-a[e])*u,y=d[e]+(c[e]-d[e])*u;return x+(y-x)*v};return [q(0)+.03*sin(i*2.1+j),q(1)+.09*sin(v*PI)+.035*sin(i*1.7+seed+j*2),q(2)]}
   for(let i=0;i<m;i++)for(let j=0;j<n;j++){const s=w/3,U=(i,j)=>[i/m*s+seed*.13,j/n*.97];tri('chal',at(i,j),at(i+1,j),at(i+1,j+1),U(i,j),U(i+1,j),U(i+1,j+1),0xd8d2c4);tri('chal',at(i,j),at(i+1,j+1),at(i,j+1),U(i,j),U(i+1,j+1),U(i,j+1),0xd8d2c4)}
   const k=Math.round(w*64);for(let i=0;i<k;i++){const t=(i+lot(i,seed))/k,p=[0,1,2].map(e=>a[e]+(b[e]-a[e])*t),h=.05+.17*lot(i,seed,1)**2+.05*lot(i,seed,4),o=[(b[0]-a[0])/w*.010,0,(b[2]-a[2])/w*.010],out=.05*(lot(i,seed,2)-.3);tri('plain',[p[0]-o[0],p[1]+.05,p[2]-o[2]],[p[0]+o[0],p[1]+.05,p[2]+o[2]],[p[0]+out*o[2]*88,p[1]-h,p[2]-out*o[0]*88],[0,0],[0,0],[0,0],[0x8e7f5c,0x75664a,0xa3946c][i%3])}},
  hip(x,z,w,d,y,h,over,seed){const X=w/2+over,Z=d/2+over,r=max(0,X-Z)*.9,P=(a,b)=>[x+a,y,z+b],R=[[x-r,y+h,z],[x+r,y+h,z]];me.thatch(P(-X,Z),P(X,Z),R[1],R[0],seed);me.thatch(P(X,-Z),P(-X,-Z),R[0],R[1],seed+1);me.thatch(P(X,Z),P(X,-Z),R[1],R[1],seed+2);me.thatch(P(-X,-Z),P(-X,Z),R[0],R[0],seed+3);me.rod('chal',[x-r-.2,y+h+.02,z],[x+r+.2,y+h+.02,z],.13,0xb9ad93,8)},
  // A straw stack as it is thrown up round a bamboo: armful laid over armful, each
  // hanging out over the one below, combed down by the rain, eaten hollow at the
  // foot where the cows pull at it, and what fell off lying about.
  heap(x,z,R,H){
   const n=44,rows=[],T_=9,out=t=>t<.42?.93+.17*sin(t/.42*PI*.62):max(.045,1.09*Math.pow(max(0,1-(t-.42)/.60),.80))
   for(let j=0;j<=T_*3;j++)rows.push(j/(T_*3))
   const ring=(t,q)=>{const l=t*T_+.42*sin(q*2+1)+.30*sin(q*5+t*7)+.25*sin(q*3-t*19),f=l-floor(l),lay=floor(l);return R*(out(t)*(1+.05*sin(q*3+t*4)+.028*sin(q*7+lay*2.1))+.034*(1-f)*min(1,f/.42)*(t>.03&&t<.96?1:0)+.03*(lot(floor(q*9),lay)-.5)-(t<.16?.14*(1-t/.16)*max(0,sin(q*1.5+.6)):0))}
   const at=(j,i)=>{const t=rows[j],q=(i%n)/n*2*PI,r=ring(t,q);return [x+.05*t+r*cos(q),LIFT+H*(t-.012*sin(q*4+j)*(j?1:0)),z+r*sin(q)]}
   const tones=[0xd9c18c,0xc7ab74,0xe2cd9b,0xb79b68,0xcdb684]
   for(let j=1;j<rows.length;j++)for(let i=0;i<n;i++){const lay=floor((j-1)/3),U=(j,i)=>[i/n*2.6+.21*lay,.03+rows[j]*.88],p=at(j-1,i+1),q=at(j-1,i),r=at(j,i),d=at(j,i+1),c=rows[j]<.12?0x9a7f55:tones[floor(lot(floor(i/3),lay,5)*5)];tri('chal',p,q,r,U(j-1,i+1),U(j-1,i),U(j,i),c);tri('chal',p,r,d,U(j-1,i+1),U(j,i),U(j,i+1),c)}
   // Single straws: those that hang from the edge of each armful, and some that stick out.
   const straw=(a,b,w,c)=>{const dx=b[0]-a[0],dz=b[2]-a[2],l=hypot(dx,dz)||1,ox=-dz/l*w,oz=dx/l*w;tri('plain',[a[0]-ox,a[1],a[2]-oz],[a[0]+ox,a[1],a[2]+oz],b,[0,0],[0,0],[0,0],c)}
   const dry=[0x9c8149,0xae9358,0x7d6438,0xbfa76c,0x6a5530,0x8f7542]
   for(let i=0;i<3600;i++){const t=.02+.95*Math.pow(lot(i,1),1.12),q=i*2.39996+.1*lot(i,7),r=ring(t,q),stray=lot(i,6)>.86,l=(stray?.16:.09)+.17*lot(i,2),e=q+(stray?1.1:.35)*(lot(i,3)-.5)*l/max(r,.12)*2,o=stray?.05+.09*lot(i,4):.012+.03*lot(i,4),t2=t-l/H,r2=(t2>0?ring(t2,e):ring(0,e)+.05)+o,y=LIFT+H*t
    straw([x+.05*t+(r-.012)*cos(q),y,z+(r-.012)*sin(q)],[x+.05*t+r2*cos(e),max(LIFT+.012,y-l*(stray?.55:1)),z+r2*sin(e)],.0026+.0020*lot(i,8),dry[i%6])}
   // Fallen straw round the foot.
   for(let i=0;i<620;i++){const q=i*2.39996,r=R*(.98+.85*Math.pow(lot(i,11),2.1)),e=lot(i,12)*2*PI,l=.10+.2*lot(i,13),y=LIFT+.008+.03*lot(i,14)*max(0,1.5-r/R);straw([x+r*cos(q),y,z+r*sin(q)],[x+r*cos(q)+l*cos(e),y+.006,z+r*sin(q)+l*sin(e)],.0045,dry[(i*5)%6])}
   me.rod('bamboo',[x+.05,H*.93,z],[x+.09,H+.62,z+.02],.032,0xaab09c)
   // The knot of straw bound round the pole keeps the rain out.
   me.turn('chal',x+.05,LIFT+H*.96,z,[[.13,0],[.15,.05],[.10,.13],[.045,.17]],0xc7ab74,10)},
  done(){return Object.entries(parts).map(([k,g])=>{const o=new T.BufferGeometry();for(const [n,a,s] of [['position',g.p,3],['uv',g.u,2],['color',g.c,3]])o.setAttribute(n,new T.Float32BufferAttribute(a,s));if(k==='chal'||k==='dhan')return [k,toCreasedNormals(o,1.1)];o.computeVertexNormals();return [k,o]})}
 };return me
}
const LIFT=.09
// Boxes nobody walks through: x, y, z, w, h, d.
const solids=[[-7.9,1,-1.9,.16,2.4,.16],[-5,1,-1.9,.16,2.4,.16],[-2.1,1,-1.9,.16,2.4,.16],[-7.9,1.3,2,.16,2.9,.16],[-5,1.3,2,.16,2.9,.16],[-2.1,1.3,2,.16,2.9,.16],[-5,.65,-2,5.9,1.3,.1],[-5,.3,-.95,5,.6,.7],[7.2,1.1,4,1.7,2.3,1.7],[-.9,.6,3.6,1.3,1.1,.8]]
function homestead(){
 const b=builder(),n=40,edge=(i,r)=>{const a=i/n*2*PI,k=1+.05*sin(a*3+1)+.035*sin(a*7);return [cos(a)*Math.abs(cos(a))**-.35*8.6*k*r,sin(a)*Math.abs(sin(a)+1e-6)**-.35*6*k*r]}
 // The yard: trodden clay, a hand higher than the land, swept bare.
 for(let i=0;i<n;i++)for(const [r,s,y,h] of [[0,.5,LIFT,LIFT],[.5,.93,LIFT,LIFT-.01],[.93,1.06,LIFT-.01,-.12]]){const P=(i,r,y)=>{const [x,z]=edge(i,r);return [x,y,z]},a=P(i,r,y),c=P(i,s,h),d=P(i+1,s,h),e=P(i+1,r,y),U=p=>[p[0]/2.6,p[2]/2.6];b.tri('mati',a,d,c,U(a),U(d),U(c),0x8f938d);b.tri('mati',a,e,d,U(a),U(e),U(d),0x8f938d)}
 // Cow shed.
 for(const x of [-7.9,-5,-2.1])for(const [z,h] of [[-1.9,2.12],[2,2.72]])b.rod('bamboo',[x,0,z],[x,h,z],.065,0xb4bcae)
 for(const [z,h] of [[-1.9,2.1],[2,2.7]])b.rod('bamboo',[-8.4,h,z],[-1.6,h,z],.05,0xa8ac98)
 for(const x of [-7.9,-5,-2.1])b.rod('bamboo',[x,2.06,-2.4],[x,2.78,2.5],.045,0xa8ac98)
 b.ribs([-8.7,2.86,2.75],[-1.3,2.86,2.75],[-1.3,2.1,-2.6],[-8.7,2.1,-2.6])
 b.quad('bamboo',[-8,.05,-1.98],[-2,.05,-1.98],[-2,1.35,-1.98],[-8,1.35,-1.98],3.4,.75,0xaab09c);b.quad('bamboo',[-8,.05,-1.9],[-8,.05,.6],[-8,1.25,.6],[-8,1.25,-1.9],1.4,.7,0xaab09c)
 for(const x of [-7,-5.4,-3.8,-2.7]){b.turn('clay',x,LIFT,-.95,[[.27,0],[.40,.2],[.44,.42],[.40,.47],[.36,.42],[.30,.22]],0xd49a72);b.turn('plain',x,LIFT+.30,-.95,[[.37,0],[.22,.10],[0,.16]],0x9a8a4c)}
 b.rod('bamboo',[-8,.75,-.45],[-2,.72,-.45],.04,0xc0a878)
 // The mud house beside it is one of the village's own (structures.js), with its door,
 // its room and whoever lives there.
 // Paddy drying on a mat, a heap not yet spread.
 b.quad('bamboo',[.6,LIFT+.02,4.9],[4.2,LIFT+.02,4.7],[4.3,LIFT+.02,2.6],[.7,LIFT+.02,2.8],4,2.4,0xc8b896);
 // Raked into furrows with the foot, thin towards the edge.
 {const n=60,m=26,P=(i,j)=>{const u=i/n,v=j/m,e=min(1,8*min(u,1-u,v,1-v)),w=.03*sin(i*.7)+.025*sin(j*1.9+i*.3);return [.88+u*3.05+(e<.3?w:0),LIFT+.024+e*(.016+.012*sin(u*82+.5*sin(v*9))+.005*lot(i,j)),4.66-v*1.78-.19*u+(e<.3?w:0)]},U=p=>[p[0]*2.2,p[2]*2.2];for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=P(i,j),b_=P(i+1,j),c=P(i+1,j+1),d=P(i,j+1);b.tri('dhan',a,b_,c,U(a),U(b_),U(c),0xf4ead8);b.tri('dhan',a,c,d,U(a),U(c),U(d),0xf4ead8)}}
 // Poured out of a basket: it slides until it lies as steep as grain will lie.
 {const n=40,m=12,R=.66,P=(j,i)=>{const t=j/m,q=(i%n)/n*2*PI,k=1+.06*sin(q*2+1)+.03*sin(q*5)+.018*sin(q*11+j);return [5.2+R*t*k*cos(q),LIFT+.44*Math.pow(1-t,.92)*(1-.12*(1-t))+.012*(lot(i%n,j)-.5)*(t<1?1:0),4.4+R*t*k*sin(q)]},U=p=>[p[0]*2.2,p[2]*2.2+p[1]*1.4];for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=P(j,i),b_=P(j,i+1),c=P(j+1,i+1),d=P(j+1,i);b.tri('dhan',a,b_,c,U(a),U(b_),U(c),0xffffff);b.tri('dhan',a,c,d,U(a),U(c),U(d),0xffffff)}
  for(let i=0;i<240;i++){const q=i*2.39996,r=R*(1+.45*lot(i,21)**2),e=lot(i,22)*2*PI,x=5.2+r*cos(q),z=4.4+r*sin(q),l=.011;b.tri('plain',[x-l*cos(e),LIFT+.012,z-l*sin(e)],[x+l*cos(e),LIFT+.012,z+l*sin(e)],[x-l*.6*sin(e),LIFT+.02,z+l*.6*cos(e)],[0,0],[0,0],[0,0],0xb08038)}}
 // The straw, thrown round a bamboo.
 b.heap(7.2,4,1.12,2.45)
 // The thresher trodden by foot: a drum with wire teeth between two cheeks.
 for(const e of [-.6,.6]){b.box('plain',-.9+e,LIFT,3.6,.05,.95,.75,0x3c5a4c);b.box('plain',-.9+e,LIFT,3.6,.09,.07,1.05,0x4a3424)}
 for(let i=0;i<14;i++){const a=i/14*2*PI,c=(i+1)/14*2*PI,P=(x,a,r=.31)=>[-.9+x,.74+r*sin(a),3.6+r*cos(a)];b.quad('plain',P(-.56,a),P(.56,a),P(.56,c),P(-.56,c),1,1,i%2?0x5b4330:0x453222);for(let k=0;k<8;k++){const x=-.48+k*.137;b.tri('plain',P(x-.03,a),P(x+.03,a),P(x,a+.05,.39),[0,0],[0,0],[0,0],0x8d8f8c)}}
 b.box('plain',-.9,.98,3.27,1.24,.04,.5,0x4d6a58)
 // Water jars, a broom of coconut ribs, firewood under the eaves.
 for(const [x,z,s] of [[.25,-.55,1],[-.2,-.85,.85],[-1.1,-1.3,.9]])b.turn('clay',x,LIFT,z,[[.09,0],[.2,.09],[.235,.2],[.19,.32],[.09,.39],[.08,.43],[.125,.48]].map(([r,h])=>[r*s,h*s]),0xb8674a)
 for(let i=0;i<15;i++)b.rod('bamboo',[-1.2+.02*i,LIFT+.06+.09*floor(i/5),-3.7+.11*(i%5)],[-.1,LIFT+.06+.09*floor(i/5),-3.7+.12*(i%5)],.045,0x9a7a56,5)
 return b
}
async function cow(){
 const at='./fauna/cow',[meta,bytes,map]=await Promise.all([fetch(at+'.json').then(r=>r.json()),fetch(at+'.bin').then(r=>r.arrayBuffer()),new T.TextureLoader().loadAsync(at+'.webp')])
 map.colorSpace=T.SRGBColorSpace;const f=new Int16Array(bytes);let from=0;for(const [k,v] of Object.entries(meta.clips)){if(k==='idle')break;from+=v[0]*meta.count*3}
 const p=new Float32Array(meta.count*3);let low=9;for(let i=0;i<p.length;i++){p[i]=f[from+i]/8192;if(i%3===1)low=min(low,p[i])}for(let i=1;i<p.length;i+=3)p[i]-=low
 // The texture has its seams; the shape is smooth across them.
 const w=new T.BufferGeometry();w.setAttribute('position',new T.BufferAttribute(p,3));w.setIndex(meta.index);w.computeVertexNormals();const N=w.attributes.normal,g=new T.BufferGeometry(),P=[],M=[];for(const i of meta.index){P.push(p[i*3],p[i*3+1],p[i*3+2]);M.push(N.getX(i),N.getY(i),N.getZ(i))}
 g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(M,3));g.setAttribute('uv',new T.Float32BufferAttribute(meta.uv,2))
 // Black and white, as the milk cows are; every one patched in its own way.
 const m=new T.MeshStandardMaterial({map,roughness:.85,side:T.DoubleSide});m.onBeforeCompile=s=>{s.vertexShader='varying vec3 hide;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nhide=position+modelMatrix[3].xyz*.37;');s.fragmentShader='varying vec3 hide;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  {float k=dot(diffuseColor.rgb,vec3(.3,.59,.11));float n=sin(hide.z*3.1+1.7*sin(hide.y*3.3))+sin(hide.x*4.7+hide.y*2.9+1.1*sin(hide.z*5.3))+.35*sin(hide.z*11.+hide.y*9.);vec3 coat=mix(vec3(.62,.58,.52),vec3(.016,.015,.015),smoothstep(-.05,.1,n));diffuseColor.rgb=coat*(.55+3.2*k);}`)}
 return [g,m]
}
export function gohal(scene,{mark}){
 if(!yards.length)return
 wear(yards.flatMap(({x,z,a})=>[-5.5,-1.8,1.8,5.5].map(k=>[x+k*cos(a),z-k*sin(a),5.3])))
 materials();const shapes=homestead().done(),out=scene.userData.extensionSolids??=[],panel=new T.PlaneGeometry(1,1).translate(0,.5,0),up=new V(0,1,0)
 {const [x,y,w,h]=TILE.bera,q=panel.attributes.uv;for(let i=0;i<4;i++)q.setXY(i,(x+2+q.getX(i)*(w-4))/2048,1-(y+2+(1-q.getY(i))*(h-4))/1024)}
 const row=mergeGeometries([0,1].map(i=>panel.clone().scale(2.75,1.4+.1*(i%2),1).translate(-7+i*2.72,0,-5.9-.1*(i%2))))
 for(const y of yards){
  const g=new T.Group();g.name='Gohal';g.position.set(y.x,2,y.z);g.rotation.y=y.a;y.g=g
  for(const [k,o] of shapes){const m=new T.Mesh(o,mats[k]);m.castShadow=k!=='mati';m.receiveShadow=true;g.add(m)}
  
  const f=new T.Mesh(row,bera);f.castShadow=true;g.add(f)
  for(const [x,Y,z,w,hh,d] of solids)out.push({pos:new V(x,Y+LIFT,z).applyAxisAngle(up,y.a).add(new V(y.x,2,y.z)),size:new V(w,hh,d),q:new T.Quaternion().setFromAxisAngle(up,y.a),type:w>1?'soil':'wood'})
  // The yard itself bears him too: four slabs under its rounded shape, or his feet would sink into the clay.
  for(const [hx,hz] of [[7.75,2.7],[7,3.8],[5.9,4.6],[4,5.2]])out.push({pos:new V(y.x,2+LIFT-.1,y.z),size:new V(hx*2,.2,hz*2),q:new T.Quaternion().setFromAxisAngle(up,y.a),type:'soil'})
  g.updateMatrixWorld(true);g.traverse(o=>{o.matrixAutoUpdate=false;o.userData.preserve=true});g.visible=false;scene.add(g);mark(y.x,y.z,9)
 }
 cow().then(([g,m])=>{for(const y of yards)for(const [x,z,a,s] of [[-6.2,.5,PI,.98],[-4.5,.62,PI+.12,1.04],[-2.95,.45,PI-.15,.9]]){const o=new T.Mesh(g,m);o.scale.setScalar(s);o.position.set(x,LIFT,z);o.rotation.y=a;o.castShadow=o.receiveShadow=true;y.g.add(o);o.updateMatrixWorld(true);o.matrixAutoUpdate=false}}).catch(()=>{})
}
export function streamGohal(cam,q){const p=cam.position,far=[95,130,170,210,250][q]+p.y;for(const y of yards)if(y.g)y.g.visible=hypot(p.x-y.x,p.z-y.z)<far}
