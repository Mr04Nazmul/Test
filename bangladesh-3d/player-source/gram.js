// What stands by the roads and in the fields: posts painted red and white, lamps
// on concrete poles, wires from one to the next, scarecrows, cut rice in sheaves.
// The farm yards are in gohal.js, trees and grass in flora.js.
//
// Everything stands clear of roads, gates, yards, trees and the places where the
// children play (`open`), always at the same spots, and is drawn by squares.
import * as T from 'three'
import {roads,sites,fields,line,LIMIT} from './land.js'
import {clearance} from './nature.js'
import {worn} from './worn.js'
import {pasture} from './player/habitat.js'
import {airUniforms,airCode,airFrond} from './wind.js'
import {clearView} from './sight.js'
import trees from './grove.js'
import {gohal,streamGohal} from './gohal.js'
const {sin,cos,PI,hypot,abs,min,max,floor,atan2}=Math,V=T.Vector3
const lot=(x,z,k=0)=>{const v=sin(x*12.9898+z*78.233+k*37.719)*43758.5453;return v-floor(v)}

// ---- shapes -------------------------------------------------------------------
// Triangles with a colour each; `uv.y` is how far a corner gives way to the wind.
const paint=new T.Color()
function shape(){
 const p=[],c=[],u=[],me={
  tri(a,b,d,col,la=0,lb=la,ld=lb){p.push(...a,...b,...d);paint.set(col);for(let i=0;i<3;i++)c.push(paint.r,paint.g,paint.b);u.push(0,la,0,lb,0,ld);return me},
  quad(a,b,d,e,col,l0=0,l1=l0){return me.tri(a,b,d,col,l0,l0,l1).tri(a,d,e,col,l0,l1,l1)},
  // A round bar from a to b, thicker or thinner towards its end.
  bar(a,b,r,s=r,n=6,col=0xffffff,l0=0,l1=l0,cap=true){
   const A=new V(...a),D=new V(...b).sub(A),q=new T.Quaternion().setFromUnitVectors(new V(0,1,0),D.clone().normalize()),L=D.length()
   const at=(i,t)=>new V(cos(i/n*2*PI)*(t?s:r),t*L,sin(i/n*2*PI)*(t?s:r)).applyQuaternion(q).add(A).toArray()
   for(let i=0;i<n;i++){me.quad(at(i+1,0),at(i,0),at(i,1),at(i+1,1),col,l0,l1);if(cap)me.tri(at(i,1),at(i+1,1),b,col,l1).tri(at(i+1,0),at(i,0),a,col,l0)}
   return me
  },
  done(){const g=new T.BufferGeometry();for(const [k,a,n] of [['position',p,3],['color',c,3],['uv',u,2]])g.setAttribute(k,new T.Float32BufferAttribute(a,n));g.computeVertexNormals();g.computeBoundingSphere();return g}
 };return me
}
const mix=(a,b,t)=>paint.set(a).lerp(new T.Color(b),t).getHex()
function post(){
 const s=shape();for(const [a,b,c] of [[-.2,.3,0xb8322a],[.3,.62,0xeee7d6],[.62,.92,0xb8322a],[.92,1.02,0xeee7d6]])s.bar([0,a,0],[0,b,0],.105,.1,8,c)
 return s.done()
}
const POLE=7.6
function pole(){
 const s=shape(),grey=0x9c978b
 s.bar([0,-.4,0],[0,POLE,0],.15,.085,9,grey).bar([0,1.5,0],[0,1.9,0],.146,.143,9,0x2c2b28)
 s.bar([-.62,POLE-.45,0],[.62,POLE-.45,0],.035,.035,5,0x5b5a55)
 for(const x of [-.55,0,.55])s.bar([x,x?POLE-.42:POLE,0],[x,x?POLE-.24:POLE+.17,0],.045,.03,6,0x6a3626)
 // The arm with the lamp reaches over the road (+z).
 for(let i=0;i<6;i++){const q=t=>[0,POLE-1.6+.95*sin(t*PI/2),2.1*(1-cos(t*PI/2))];s.bar(q(i/6),q((i+1)/6),.032,.03,5,0x77766f,0,0,false)}
 s.bar([0,POLE-.65,2.02],[0,POLE-.72,2.62],.05,.085,6,0x8b8a82)
 return s.done()
}
function wire(){
 const s=shape(),n=9,at=t=>[0,-4*t*(1-t),t]
 for(let i=0;i<n;i++)s.bar(at(i/n),at((i+1)/n),.012,.012,3,0x1d1f1f,0,0,false)
 return s.done()
}
// A sheaf of rice as it lies in the stubble: bound in the middle, ears to one side.
function sheaf(){
 const s=shape()
 for(let i=0;i<46;i++){
  const a=i*2.39996,q=Math.sqrt((i+.5)/46),k=lot(i,3),w=.011,x=q*cos(a),y=q*sin(a)
  const P=(z,r)=>[x*r+.02*(k-.5),.1+max(-.085,y*r*.8),z],g=mix(0xa4813a,0xdcb95f,k)
  const A=P(-.46-.1*k,.17),B=P(0,.075),C=P(.38+.1*k,.2),D=P(.56+.14*k,.31);D[1]=max(.02,D[1]-.05)
  s.tri([A[0]-w,A[1],A[2]],[A[0]+w,A[1],A[2]],B,g).tri([C[0]-w,C[1],C[2]],B,[C[0]+w,C[1],C[2]],g)
  s.tri([C[0]-w*2.4,C[1],C[2]],[C[0]+w*2.4,C[1]+.012,C[2]],D,mix(0xb98522,0xe9c04c,k))
 }
 return s.bar([0,.1,-.035],[0,.1,.035],.092,.092,8,0x8a6a2e).done()
}
function scarecrow(){
 const s=shape(),bamboo=0xa98f55
 s.bar([0,-.25,0],[0,1.72,0],.034,.028,6,bamboo).bar([-.84,1.4,0],[.84,1.43,0],.024,.02,6,bamboo)
 // An old checked shirt: rings of cloth, blue with pale and red threads.
 const check=(i,j)=>i%4===0?0x8d95a1:j%3===0?0x70303a:(i+j)%2?0x2c4670:0x233a60
 const ring=(y,rx,rz,n=16)=>Array.from({length:n},(_,i)=>{const a=i/n*2*PI,f=1+.07*sin(i*2.7+y*9);return [rx*f*cos(a),y,rz*f*sin(a)]})
 const body=[[.66,.29,.19,1],[.78,.275,.18,.75],[.9,.265,.17,.5],[1.02,.255,.165,.3],[1.14,.25,.16,.15],[1.26,.25,.155,0],[1.38,.23,.14,0],[1.47,.12,.1,0]]
 for(let j=1;j<body.length;j++){const a=ring(...body[j-1].slice(0,3)),b=ring(...body[j].slice(0,3));for(let i=0;i<16;i++){const k=(i+1)%16;s.quad(a[k],a[i],b[i],b[k],check(i,j),.35*body[j-1][3],.35*body[j][3])}}
 for(const e of [-1,1]){
  const cuff=[];for(let j=0;j<7;j++){const x=e*(.2+j*.075),r=.1+.006*j;cuff.push(Array.from({length:8},(_,i)=>{const a=i/8*2*PI;return [x,1.405-.03*(j/6)+r*sin(a)*(sin(a)<0?1.35:.62),r*.8*cos(a)]}))}
  for(let j=1;j<7;j++)for(let i=0;i<8;i++){const k=(i+1)%8,q=e>0?[cuff[j-1][i],cuff[j-1][k],cuff[j][k],cuff[j][i]]:[cuff[j-1][k],cuff[j-1][i],cuff[j][i],cuff[j][k]];s.quad(...q,check(i*2+(j%2),j),.05*j,.05*j+.05)}
  for(let i=0;i<20;i++){const k=lot(i,e),a=i*2.4;s.tri([e*.64,1.40+.03*sin(a),.03*cos(a)],[e*.64,1.41+.03*sin(a),.03*cos(a)+.012],[e*(.82+.12*k),1.36+.11*sin(a)-.05*k,.13*cos(a)],mix(0x9a7634,0xe0bd6c,k),0,.3)}
 }
 for(let i=0;i<30;i++){const k=lot(i,9),a=i*2.4;s.tri([.2*cos(a),.72,.13*sin(a)],[.2*cos(a+.09),.72,.13*sin(a+.09)],[.26*cos(a),.40+.13*k,.18*sin(a)],mix(0x9a7634,0xe0bd6c,k),0,.3)}
 // The head: a cooking pot, black from the fire, with a face in lime.
 const R=.165,pot=(i,j)=>{const a=i/14*2*PI,b=j/9*PI,r=R*sin(b);return [r*sin(a),1.72-R*.88*cos(b),r*cos(a)]}
 for(let j=0;j<9;j++)for(let i=0;i<14;i++)s.quad(pot(i,j),pot(i+1,j),pot(i+1,j+1),pot(i,j+1),j%4===1?0x1c1917:0x24201d)
 const face=(x,y,r=R+.006)=>[r*sin(x)*cos(y),1.72+R*.9*sin(y)+0,r*cos(x)*cos(y)],lime=0xf1ecdd
 const dot=(x,y,r,c,out=R+.006)=>{for(let i=0;i<10;i++)s.tri(face(x,y,out),face(x+r*cos(i*PI/5),y+r*sin(i*PI/5),out),face(x+r*cos((i+1)*PI/5),y+r*sin((i+1)*PI/5),out),c)}
 for(const e of [-1,1]){dot(e*.42,.2,.2,lime);dot(e*.42,.18,.085,0x171412,R+.012)
  for(let i=0;i<4;i++)s.quad(face(e*(.18+.13*i),.44+.05*sin(i)),face(e*(.31+.13*i),.44+.05*sin(i+1)),face(e*(.31+.13*i),.51+.05*sin(i+1)),face(e*(.18+.13*i),.51+.05*sin(i)),lime).quad(face(e*(.18+.13*i),.51+.05*sin(i)),face(e*(.31+.13*i),.51+.05*sin(i+1)),face(e*(.31+.13*i),.44+.05*sin(i+1)),face(e*(.18+.13*i),.44+.05*sin(i)),lime)}
 for(let i=-5;i<5;i++){const y=k=>-.42+.011*k*k,a=face(i*.12,y(i)),b=face(i*.12+.12,y(i+1)),c=face(i*.12+.12,y(i+1)+.085),d=face(i*.12,y(i)+.085);s.quad(a,b,c,d,lime)}
 for(let i=0;i<12;i++){const a=i/12*2*PI,b=(i+1)/12*2*PI;s.quad([.1*sin(a),1.85,.1*cos(a)],[.1*sin(b),1.85,.1*cos(b)],[.125*sin(b),1.895,.125*cos(b)],[.125*sin(a),1.895,.125*cos(a)],0x2b2622)}
 // A torn gamcha round the neck, one end loose.
 for(let i=0;i<12;i++){const a=i/12*2*PI,b=(i+1)/12*2*PI;s.quad([.13*sin(a),1.47,.12*cos(a)],[.13*sin(b),1.47,.12*cos(b)],[.09*sin(b),1.55,.08*cos(b)],[.09*sin(a),1.55,.08*cos(a)],i%2?0xb02a25:0xd9cdb6)}
 for(let i=0;i<6;i++)for(let k=0;k<3;k++){const x=.02+k*.045,y=1.49-i*.075,z=.165+.012*i;s.quad([x,y-.075,z+.012],[x+.045,y-.075,z+.012],[x+.045,y,z],[x,y,z],(i+k)%2?0xb02a25:0xd9cdb6,.12*(i+1),.12*i)}
 return s.done()
}
// ---- what they are drawn with ---------------------------------------------------
const cloth=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
cloth.onBeforeCompile=s=>{airUniforms(s);s.vertexShader=airCode+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+airFrond(.35,.035));clearView(s)}
cloth.customProgramCacheKey=()=>'wayside'
const lampOn=new T.MeshBasicMaterial({color:0x6e6a5c}),pool=new T.MeshBasicMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false,vertexColors:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4})
// The light hanging in the mist below a lamp: a soft picture that always faces him.
const halo=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`varying vec2 q;void main(){q=position.xy;vec4 c=viewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);vec3 up=viewMatrix[1].xyz;vec3 side=normalize(cross(up,vec3(0.,0.,1.)));gl_Position=projectionMatrix*vec4(c.xyz+side*q.x+up*q.y,1.);}`,
 fragmentShader:`varying vec2 q;void main(){float d=length(q),down=max(0.,-q.y),beam=smoothstep(1.25,.0,abs(q.x)/(.35+down*.95))*smoothstep(6.8,.6,down)*step(q.y,0.)*smoothstep(0.,.5,down+.12);float k=.30*beam*exp(-down*.34)+.55*exp(-d*2.6)+.10*exp(-d*.75);k*=smoothstep(7.,4.,d);gl_FragColor=vec4(vec3(1.,.80,.50)*k,1.);}`})
function glow(){ // the light on the ground and the haze below the lamp
 const p=[],c=[],n=20,on=[1,.62,.25],add=(q,k)=>{p.push(...q);c.push(on[0]*k,on[1]*k,on[2]*k)}
 const M=9,f=r=>.34*(1-r/M)**2.2
 for(let r=0;r<M;r++)for(let i=0;i<n;i++){const at=(r,i)=>[r/M*7.5*cos(i/n*2*PI),.1,r/M*6*sin(i/n*2*PI)],a=at(r,i),b=at(r,i+1),d=at(r+1,i+1),e=at(r+1,i);add(a,f(r));add(d,f(r+1));add(b,f(r));add(a,f(r));add(e,f(r+1));add(d,f(r+1))}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeBoundingSphere();return g
}

// ---- where ------------------------------------------------------------------------
const CELL=84,batches=[],spot=new T.Object3D(),tint=new T.Color()
const near=new Map(),k8=(x,z)=>floor(x/16)*4096+floor(z/16)
const mark=(x,z,r)=>{const k=k8(x,z);(near.get(k)||near.set(k,[]).get(k)).push([x,z,r])}
const crowded=(x,z,r)=>{for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const [a,b,q] of near.get(k8(x+i*16,z+j*16))||[])if(hypot(a-x,b-z)<q+r)return true;return false}
const inField=(x,z,m=0)=>fields.some(([a,b,c,d])=>x>a-m&&x<c+m&&z>b-m&&z<d+m)
// Bazaar, police station and the ground before them are full already.
const busy=(x,z)=>x>-70&&x<130&&z>66&&z<134
let bank,height
function open(x,z,r,field=false){
 if(abs(x)>LIMIT-6||abs(z)>LIMIT-6||busy(x,z)||bank(x,z)<4.5||!field&&inField(x,z,r)||crowded(x,z,r)||worn(x,z)>0)return false
 const free=clearance(x,z);if(!free(x,z))return false
 for(let i=0;i<8;i++)if(!free(x+r*cos(i*PI/4),z+r*sin(i*PI/4)))return false
 return true
}
export const wayside={} // how many of each, for the checks
export function gram(scene,ctx){
 ({bank,height}=ctx)
 const solids=scene.userData.extensionSolids??=[],still=new T.Quaternion(),lists=new Map()
 const put=(kind,x,y,z,yaw=0,sx=1,sy=sx,sz=sx,col=0xffffff,q=null)=>{
  const key=kind+'/'+floor(x/CELL)+'/'+floor(z/CELL);spot.position.set(x,y,z);if(q)spot.quaternion.copy(q);else spot.rotation.set(0,yaw,0);spot.scale.set(sx,sy,sz);spot.updateMatrix()
  if(!lists.has(key))lists.set(key,[]);lists.get(key).push([spot.matrix.clone(),col]);wayside[kind]=(wayside[kind]||0)+1
 }
 const solid=(x,y,z,w,h,type)=>solids.push({pos:new V(x,y+h/2,z),size:new V(w,h,w),q:still,type})
 // Trees first, and before every gate there is room for whoever stops there.
 for(const t of trees)mark(t.x,t.z,t.height>4?1:.6)
 for(const s of sites)if(s.access?.[1])mark(...s.access[1],s.kind==='home'?2.6:4.2)
 gohal(scene,{mark})
 const walk=(r,step,first,f)=>{ // along a road, every `step` metres
  const p=line(r);let left=first,n=0
  for(let i=1;i<p.length;i++){const dx=p[i][0]-p[i-1][0],dz=p[i][1]-p[i-1][1],L=hypot(dx,dz);let d=left;for(;d<L;d+=step)f(p[i-1][0]+dx*d/L,p[i-1][1]+dz*d/L,dx/L,dz/L,n++);left=d-L}
 }
 // Lamp poles on one side of the wide roads, wires between those that see each other.
 for(const r of roads){
  if(r.width<5)continue
  const off=r.width/2+1.5;let last=null
  walk(r,31,12,(x,z,u,w,n)=>{
   for(const shift of [0,4,-4,8,-8]){
    const X=x+u*shift+w*off,Z=z+w*shift-u*off;if(!open(X,Z,.55))continue
    const y=height(X,Z),yaw=atan2(-w,u)
    mark(X,Z,.8);put('pole',X,y,Z,yaw);put('lamp',X-w*2.4,y+POLE-.8,Z+u*2.4,yaw);put('glow',X-w*2.4,max(y,2.1),Z+u*2.4,yaw);put('halo',X-w*2.4,y+POLE-.85,Z+u*2.4);solid(X,y,Z,.3,POLE,'concrete')
    if(last&&hypot(last.X-X,last.Z-Z)<48)for(const s of [-.55,0,.55]){
     const h=s?POLE-.24:POLE+.17,A=new V(last.X+s*cos(last.yaw),last.y+h,last.Z-s*sin(last.yaw)),B=new V(X+s*cos(yaw),y+h,Z-s*sin(yaw)),D=B.clone().sub(A),L=D.length()
     put('wire',A.x,A.y,A.z,0,1,.35+L*.006+.05*lot(X,s),L,0xffffff,new T.Quaternion().setFromEuler(new T.Euler(-Math.asin(D.y/L),atan2(D.x,D.z),0,'YXZ')))
    }
    last={X,Z,y,yaw};return
   }
   last=null
  })
  for(const side of [-1,1])walk(r,18,side>0?5:14,(x,z,u,w)=>{const o=side*(r.width/2+.62),X=x+w*o,Z=z-u*o;if(!open(X,Z,.4))return;const y=height(X,Z);mark(X,Z,.4);put('post',X,y,Z,lot(X,Z)*6);solid(X,y,Z,.2,1,'concrete')})
 }
 // The six lamps of the bazaar hang on poles of their own (landscape.js).
 for(const X of [-30,-10,10,30,50,70]){put('lamp',X,9.56,96.72,PI);put('glow',X,2.12,97.6,PI);put('halo',X,9.5,96.72)}
 // In the rice: scarecrows where it stands, sheaves where it is cut.
 // The same beds as in landscape.js.
 for(const [i,[a,b,c,d]] of fields.entries())for(let x=a+1;x<c-.8;x+=11)for(let z=b+1;z<d-1;z+=18){
  if(pasture.some(([u,v])=>abs(u-x-4.5)<.1&&abs(v-z-8)<.1))continue
  const phase=(i*3+(x-a-1)/11+2*(z-b-1)/18)%7,W=min(c-x,10.45)-1.6,D=min(d-z,17.45)-2,k=lot(x,z)
  if(W<4||D<6)continue
  if([0,3,6].includes(phase)&&k<.3){const X=x+W*(.35+.3*lot(x,z,1)),Z=z+D*(.3+.4*lot(x,z,2));put('crow',X,2.05,Z,lot(x,z,3)*6.3,1.04);solid(X,2,Z,.14,1.9,'wood')}
  if(phase===5){
   for(let u=0;u<4;u++)for(let v=0;v<5;v++){const X=x+.4+W*u/3.2+.5*(lot(x+u,z+v)-.5),Z=z+.4+D*v/4.4+.7*(lot(x+u,z+v,1)-.5);if(lot(X,Z)<.25||hypot(X-x-W*.5,Z-z-D*.5)<1.9)continue;put('sheaf',X,2.07,Z,.9*lot(X,Z,1)+(v%2?0:PI),1+.25*lot(X,Z,2))}
  }
 }
 // One in every farmer's plot, among the crops, out of the way of those who work.
 for(const s of sites)if(s.kind==='farm'){const X=s.x-7.95*cos(s.a)-4*sin(s.a),Z=s.z+7.95*sin(s.a)-4*cos(s.a);put('crow',X,2.18,Z,s.a+.3*(lot(X,Z)-.5),1.12);solid(X,2,Z,.14,2,'wood')}
 const bulb=new T.BoxGeometry(.17,.05,.34),G={
  post:[post(),75],pole:[pole(),190],wire:[wire(),120],crow:[scarecrow(),95],sheaf:[sheaf(),42],
  lamp:[bulb,110,lampOn],glow:[glow(),150,pool],halo:[new T.PlaneGeometry(14,14),170,halo]}
 // Built once and never moved: nobody need ask each of them where it is.
 const all=new T.Group();all.name='Wayside';all.matrixAutoUpdate=false;all.updateMatrixWorld=()=>{};scene.add(all)
 for(const [key,items] of lists){
  const kind=key.split('/')[0],[g,far,m=cloth]=G[kind],o=new T.InstancedMesh(g,m,items.length)
  items.forEach(([mat,c],i)=>{o.setMatrixAt(i,mat);if(m===cloth)o.setColorAt(i,tint.set(c))})
  o.name='Wayside '+kind;o.castShadow=m===cloth&&!/wire/.test(kind);o.receiveShadow=m===cloth
  o.computeBoundingSphere();o.updateMatrixWorld(true);o.matrixAutoUpdate=false;o.userData.preserve=true;o.visible=false
  all.add(o);batches.push({o,far,kind,casts:o.castShadow})
 }
}
let dark=null
export function streamGram(cam,q,night){
 streamGohal(cam,q)
 const p=cam.position,k=[.62,.8,1,1.15,1.35][q],high=p.y>120
 if(dark!==night){dark=night;lampOn.color.set(night?0xffd9a0:0x6e6a5c)}
 for(const b of batches){
  const s=b.o.boundingSphere,d=p.distanceTo(s.center)-s.radius
  b.o.visible=!high&&!((b.kind==='glow'||b.kind==='halo')&&!night)&&d<b.far*k
  if(b.casts)b.o.castShadow=d<(q>1?46:16)
 }
}
