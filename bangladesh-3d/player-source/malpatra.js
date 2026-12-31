// What stands about a shop or a house: strings of packets, notices on the wall,
// firewood, sacks, drums, bricks, dung cakes drying, a gourd climbing the wall.
// Each place is put together once, when one first comes near it. It has no colliders:
// everything leans close to walls which have.
import * as T from 'three'
import {stores,homes} from './structures.js'
import {vine,spray} from './flora.js'
import {clearView} from './sight.js'
const {sin,cos,PI,floor,hypot,abs,max}=Math,V=T.Vector3
const NOTES=[['বাকি চাহিয়া','লজ্জা দিবেন না','#f4efe2','#9c1f1a'],['মোবাইল','রিচার্জ করা হয়','#e9c42c','#23306b'],['খাঁটি সরিষার','তেল পাওয়া যায়','#e8e2d0','#1d5b33'],['কৃষি মেলা','রূপনগর মাঠ','#c9dfc4','#8c1d18']]
let sheetM=null
function sheet(){
 if(sheetM)return sheetM
 const c=document.createElement('canvas');c.width=c.height=1024;const x=c.getContext('2d'),map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 x.fillStyle='#d8d4c8';x.fillRect(0,0,1024,1024)
 const notes=()=>{NOTES.forEach(([a,b,bg,ink],i)=>{const X=i*256;x.fillStyle=bg;x.fillRect(X,0,256,256);x.fillStyle=ink;x.textAlign='center';x.fillRect(X,0,256,26);x.fillRect(X,226,256,30);x.font='800 50px "Baloo Da 2","Noto Sans Bengali",sans-serif';x.fillText(a,X+128,104,236);x.font='700 38px "Baloo Da 2","Noto Sans Bengali",sans-serif';x.fillText(b,X+128,166,236)
   // sun and rain have been at the paper
   for(let k=0;k<70;k++){const u=sin(k*91.7+i*13)*.5+.5,v=sin(k*47.3+i*5)*.5+.5;x.fillStyle=k%3?'rgba(226,218,196,.22)':'rgba(70,55,35,.13)';x.beginPath();x.ellipse(X+u*256,v*256,6+22*abs(sin(k)),3+12*abs(cos(k*3)),k,0,7);x.fill()}});map.needsUpdate=true}
 notes();document.fonts?.ready.then(notes)
 const pic=(url,X,Y,w,h=w,tone)=>{const im=new Image();im.onload=()=>{x.drawImage(im,X,Y,w,h);if(tone){x.fillStyle=tone;x.globalCompositeOperation='multiply';x.save();x.beginPath();x.rect(X,Y,w,h);x.clip();x.fillRect(X,Y,w,h);x.restore();x.globalCompositeOperation='source-over'}map.needsUpdate=true};im.src=url}
 for(let i=0;i<8;i++)pic(`./market/packet${i}.jpg`,i*128,256,128,128,'#e6dccb')
 pic('./village/wood.jpg',0,512,256);pic('./chhal.jpg',256,512,256);pic('./market/brickc.jpg',512,512,256);pic('./chal.jpg',768,512,256)
 pic('./khosha.jpg',0,768,256);pic('./mati.jpg',256,768,256)
 // woven sacking
 x.fillStyle='#b59a6c';x.fillRect(512,768,256,256);for(let i=0;i<64;i++)for(let j=0;j<64;j++){const k=(i+j)%2;x.fillStyle=`rgba(${k?70:235},${k?50:210},${k?25:160},${.16+.2*abs(sin(i*12.9+j*78.2))})`;x.fillRect(512+i*4,768+j*4,4,4)}
 sheetM=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,alphaTest:.01});sheetM.userData.preserve=true
 // What leans in front of a shop gives way where it would hide him, as leaves do (sight.js).
 sheetM.onBeforeCompile=s=>clearView(s);sheetM.customProgramCacheKey=()=>'malpatra';return sheetM
}
const CELL={wood:[0,512,256],bark:[256,512,256],brick:[512,512,256],straw:[768,512,256],wall:[0,768,256],earth:[256,768,256],sack:[512,768,256],blank:[800,800,120]}
const note=i=>[i*256,0,256],packet=i=>[(i%8)*128,256,128]
function builder(){
 const p=[],n=[],u=[],c=[],ix=[]
 const uv=([x,y,w],a,b)=>[(x+3+a*(w-6))/1024,1-(y+3+(1-b)*(w-6))/1024]
 const face=(P,N,cell,tone,q=[[0,0],[1,0],[1,1],[0,1]])=>{const o=p.length/3;P.forEach((v,i)=>{p.push(...v);n.push(...N);u.push(...uv(cell,...q[i]));const k=tone;c.push((k>>16&255)/255,(k>>8&255)/255,(k&255)/255)});ix.push(o,o+1,o+2,o,o+2,o+3)}
 const self={face,p,
  box(cell,tone,x,y,z,w,h,d,a=0,uvk=1){const C=cos(a),S=sin(a),at=(X,Y,Z)=>[x+X*C+Z*S,y+Y,z-X*S+Z*C],no=(X,Y,Z)=>[X*C+Z*S,Y,-X*S+Z*C];w/=2;h/=2;d/=2
   for(const [N,P] of [[[0,0,1],[[-w,-h,d],[w,-h,d],[w,h,d],[-w,h,d]]],[[0,0,-1],[[w,-h,-d],[-w,-h,-d],[-w,h,-d],[w,h,-d]]],[[1,0,0],[[w,-h,d],[w,-h,-d],[w,h,-d],[w,h,d]]],[[-1,0,0],[[-w,-h,-d],[-w,-h,d],[-w,h,d],[-w,h,-d]]],[[0,1,0],[[-w,h,d],[w,h,d],[w,h,-d],[-w,h,-d]]]])face(P.map(q=>at(...q)),no(...N),cell,tone)},
  // A round thing about an axis from A to B, with a radius at each of its rings.
  round(cell,tone,A,B,rad,sides=8,end){const a=new V(...A),b=new V(...B),d=b.clone().sub(a).normalize(),x=new V(abs(d.y)>.9?1:0,abs(d.y)>.9?0:1,0).cross(d).normalize(),z=new V().crossVectors(d,x),m=rad.length-1
   const P=(i,j)=>{const t=j/m,r=rad[j],q=i/sides*2*PI;return a.clone().lerp(b,t).addScaledVector(x,cos(q)*r).addScaledVector(z,sin(q)*r).toArray()}
   for(let j=0;j<m;j++)for(let i=0;i<sides;i++){const q=(i+.5)/sides*2*PI,N=x.clone().multiplyScalar(cos(q)).addScaledVector(z,sin(q)).toArray();face([P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1)],N,cell,tone,[[i/sides,j/m],[(i+1)/sides,j/m],[(i+1)/sides,(j+1)/m],[i/sides,(j+1)/m]])}
   for(const j of [0,m])if(rad[j]>.01)for(let i=0;i<sides;i+=2)face([a.clone().lerp(b,j/m).toArray(),P(i,j),P(i+1,j),P(i+2,j)],(j?d:d.clone().negate()).toArray(),end||cell,tone,[[.5,.5],[.5+.5*cos(i/sides*6.28),.5+.5*sin(i/sides*6.28)],[.5+.5*cos((i+1)/sides*6.28),.5+.5*sin((i+1)/sides*6.28)],[.5+.5*cos((i+2)/sides*6.28),.5+.5*sin((i+2)/sides*6.28)]])},
  done(m,mat){const g=new T.BufferGeometry();for(const [k,a,s] of [['position',p,3],['normal',n,3],['uv',u,2],['color',c,3]])g.setAttribute(k,new T.Float32BufferAttribute(a,s));g.setIndex(ix);g.computeBoundingSphere();const o=new T.Mesh(g,mat);o.matrixAutoUpdate=false;o.matrix.copy(m);o.matrixWorldNeedsUpdate=true;return o}}
 return self
}
const dice=s=>()=>((s=Math.imul(s^s>>>15,2246822519)+0x9e3779b9|0)>>>0)/4294967296
// Things that stand by a side wall. e: which side, X: the wall, z: where along it.
const things={
 wood(b,r,e,X,z){for(let j=0;j<5;j++)for(let i=0;i<7-(j>3?2:0);i++){const y=.08+j*.115,Z=z-.42+i*.13+(j%2)*.06,R=.045+.025*r();b.round(CELL.bark,[0xd8c8b4,0xb8a48e,0xe6d8c4][floor(r()*3)],[X+e*.05,y,Z],[X+e*(.42+.14*r()),y+.02*r(),Z+.03*r()],[R,R*.95],6,CELL.wood)}},
 sacks(b,r,e,X,z){for(let i=0;i<3;i++){const y=[.0,.0,.34][i],Z=z+[-.3,.32,.02][i],t=[0xe6dcc4,0xf2f0e8,0xd9cdb2][floor(r()*3)];b.round(CELL.sack,t,[X+e*.30,y,Z],[X+e*(.28+.05*r()),y+.44,Z+.04],[.20,.26,.27,.24,.13,.16],10)}},
 drum(b,r,e,X,z){const t=[0x2c5f9e,0x3f7fb0,0x8a4a2a,0x47705a][floor(r()*4)];b.round(CELL.wall,t,[X+e*.34,0,z],[X+e*.34,.86,z],[.27,.29,.275,.29,.275,.29,.27],14);if(r()<.6)b.box(CELL.wood,0xc8b8a0,X+e*.34,.885,z,.5,.03,.52,r())},
 bricks(b,r,e,X,z){for(let j=0;j<5;j++)for(let i=0;i<3+(j<3);i++)for(const k of [0,1])b.box(CELL.earth,[0xb0644a,0xa4583e,0xbd755a,0x94553f][floor(r()*4)],X+e*(.14+k*.13),.04+j*.075,z-.4+i*.26+.02*r(),.115,.07,.245,.06*(r()-.5))},
 poles(b,r,e,X,z){for(let i=0;i<5;i++){const Z=z-.3+i*.13;b.round(CELL.straw,[0xa9a060,0xb8a878,0x8f8a58][i%3],[X+e*(.5+.1*r()),0,Z],[X+e*.06,2.2+.5*r(),Z+.3*(r()-.5)],[.032,.03,.024],6)}},
 crates(b,r,e,X,z){for(let i=0;i<3;i++){const y=[.0,.0,.27][i],Z=z+[-.27,.28,.03][i];for(let k=0;k<3;k++)for(const q of [-1,1]){b.box(CELL.wood,0xd8c0a0,X+e*.3+q*.19,y+.05+k*.085,Z,.015,.065,.5,0);b.box(CELL.wood,0xc9b090,X+e*.3,y+.05+k*.085,Z+q*.25,.38,.065,.015,0)}b.box(CELL.wood,0xa89070,X+e*.3,y+.03,Z,.37,.02,.48)}},
 basket(b,r,e,X,z){b.round(CELL.sack,0xd0b080,[X+e*.32,0,z],[X+e*.32,.24,z],[.17,.24,.28],12);b.round(CELL.straw,0xe0c890,[X+e*.32,.16,z],[X+e*.32,.3,z],[.24,.15,.02],10)},
 dung(b,r,e,X,z){for(let j=0;j<4;j++)for(let i=0;i<7;i++)if(r()<.88){const y=.55+j*.27+.03*r(),Z=z-.85+i*.27+.04*r(),R=.10+.02*r();b.round(CELL.earth,[0x7a6848,0x6d5c40,0x857250][floor(r()*3)],[X,y,Z],[X+e*.035,y,Z],[R,R*.72],8)}},
}
const vineAt=(r,e,X,z,H)=>{ // a gourd that has climbed the wall
 const P=[],N=[],U=[],C=[],I=[];for(let i=0;i<34;i++){const t=(i+.5)/34,y=.15+H*t,w=.22+.42*t+(y>2.2?.7:0),Z=z+(r()-.5)*2*w,s=.55+.4*r(),q=spray(3,[0,2,3][i%3]),tilt=(r()-.5)*1.6,A=cos(tilt)*s/2,B=sin(tilt)*s/2,out=X+e*(.05+.12*r()),o=P.length/3,k=.8+.5*r()
  for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){P.push(out+e*(b>0?.0:.10)*r(),y+a*B+b*A,Z+a*A-b*B);N.push(e*.8,.6,0);U.push((q[0]+4+(a+1)/2*504)/2048,1-(q[1]+4+(1-b)/2*504)/2560);C.push(k*.8,k*.95,k*.6)}I.push(o,o+1,o+2,o,o+2,o+3)}
 const g=new T.BufferGeometry();for(const [k,a,s] of [['position',P,3],['normal',N,3],['uv',U,2],['color',C,3]])g.setAttribute(k,new T.Float32BufferAttribute(a,s));g.setIndex(I);g.computeBoundingSphere();return new T.Mesh(g,vine)}
function make(s){
 const b=builder(),r=dice(floor(s.x*13+s.z*7)|1),g=new T.Group(),W=s.shop?2.965:3.56,names=s.shop?['sacks','crates','drum','poles','wood','bricks']:['wood','drum','poles','bricks','basket','wood']
 for(const e of [-1,1]){const X=e*W
  let z=s.shop?-3.1:-4.7;for(let i=0;i<(s.shop?2:3);i++){const k=names[floor(r()*names.length)];if(r()<.8&&s.free(e,z))things[k](b,r,e,X,z);z+=s.shop?1.25:1.55}
  if(s.shop){const n=1+floor(r()*3);for(let i=0;i<n;i++){const Z=-.75-i*.86-.1*r(),y=1.45+.3*r(),w=.29,h=.36,a=(r()-.5)*.12,x=X+e*.012;b.face([[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x,y+v*h+u*a*w,Z-e*u*w]),[e,0,0],note(floor(r()*4)),0xd9d2c2)}}
  else if(s.kind==='HomeMud'||s.kind==='HomeBera'){if(e>0)things.dung(b,r,e,X,-3)}
  if(!s.shop&&(e>0)===(r()<.5)&&s.kind!=='HomeTwo')g.add(vineAt(r,e,X+e*.02,-2.78,2.5))
 }
 if(s.shop)for(const e of [-1,1])for(let q=0;q<2+(r()<.5);q++){const x=e*(2.62-q*.24),i0=floor(r()*8),Z=.34+.05*q;b.round(CELL.straw,0x555044,[x,2.28,Z],[x,.98+.2*q,Z],[.004,.004],3);for(let k=0;k<5-q;k++){const y=2.06-k*.225,a=(r()-.5)*.9,C=.085*cos(a),S=.085*sin(a);for(const f of [0,1])b.face([[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+u*C,y+v*.105,Z+u*S+(f?-.012:.012)]),[-S/.085*(f?-1:1),0,(f?-1:1)*C/.085],packet(i0+q),0xf0ece4)}}
 // Leaves, straw and paper that nobody has swept up.
 for(let i=0;i<46;i++){const x=(r()-.5)*(s.shop?7.6:9),z=s.shop?.4+2.4*r():2.6+2.2*r(),a=r()*6.3,w=.02+.05*r(),h=.012+.03*r(),y=s.shop?.028:.03;b.face([[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+u*w*cos(a)+v*h*sin(a),y+(u>0?.012*r():0),z-u*w*sin(a)+v*h*cos(a)]),[0,1,0],i%9?CELL.straw:CELL.blank,[0xa08a58,0x7d6a42,0xc2ad74,0x6a5c3a][floor(r()*4)])}
 const o=b.done(s.m,sheet());o.name='Malpatra';o.castShadow=o.receiveShadow=true;for(const v of g.children){v.matrixAutoUpdate=false;v.matrix.copy(s.m);v.castShadow=v.receiveShadow=true;v.name='Malpatra vine'}
 const all=new T.Group();all.name='Malpatra';all.add(o,...g.children);return all
}
let places=null,scene0=null
export function malpatra(scene,kitchens=[]){
 scene0=scene;places=[...stores.map(s=>({shop:true,x:s.matrix.elements[12],z:s.matrix.elements[14],m:s.matrix,free:()=>true})),...homes.map(h=>({x:h.x,z:h.z,m:h.matrix,kind:h.kind,free:(e)=>e<0}))]
}
let wait=0
export function streamMalpatra(cam,q){
 if(!places||typeof document==='undefined')return
 const p=cam.position,far=[34,44,56,68,80][q]
 let made=0;for(const s of places){const d=hypot(s.x-p.x,s.z-p.z)+max(0,p.y-12);if(d<far&&!s.g&&!made){s.g=make(s);scene0.add(s.g);made=1}if(s.g)s.g.visible=d<far+6}
}
