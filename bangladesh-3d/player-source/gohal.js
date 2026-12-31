// A farmer's yard (গৃহস্থ বাড়ি) as it lies beside the road: the cow shed under
// tin, huts of mud under thatch, a straw stack, paddy drying on a mat, the hand
// thresher. Thatch, tin, bamboo and clay are scans (Poly Haven, CC0).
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
 Object.assign(mats,{tin:m('dheutin.jpg',{roughness:.55,metalness:.25}),chal:m('chal.jpg'),mati:m('brown_mud_dry.jpg'),clay:m('clay_plaster_diff.jpg'),bamboo:m('bamboo_wall_diff.jpg'),plain:m(null)})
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
  heap(x,z,R,H){const n=20,rows=[[1,0],[1.05,.1],[1.07,.26],[1,.42],[.86,.58],[.62,.75],[.34,.89],[.07,1]],at=(j,i)=>{const [r,y]=rows[j],q=(i%n)/n*2*PI,k=1+.045*sin(q*3+j)+.03*sin(q*7+j*2.1);return [x+R*r*k*cos(q),H*y+LIFT,z+R*r*k*sin(q)]}
   for(let j=1;j<rows.length;j++)for(let i=0;i<n;i++){const U=(j,i)=>[i/n*2.4,.04+rows[j][1]*.85],a=at(j-1,i+1),b=at(j-1,i),c=at(j,i),d=at(j,i+1);tri('chal',a,b,c,U(j-1,i+1),U(j-1,i),U(j,i),0xe6cf9c);tri('chal',a,c,d,U(j-1,i+1),U(j,i),U(j,i+1),0xe6cf9c)}
   for(let i=0;i<520;i++){const v=lot(i,1)*(rows.length-1.01),j=floor(v),f=v-j,a=i*2.39996,r=R*(rows[j][0]+(rows[j+1][0]-rows[j][0])*f)*1.03,y=LIFT+H*(rows[j][1]+(rows[j+1][1]-rows[j][1])*f),l=.10+.2*lot(i,2),w=.007,e=a+.3*(lot(i,3)-.5),o=.03+.07*lot(i,4);tri('plain',[x+r*cos(a)-w*sin(a),y,z+r*sin(a)+w*cos(a)],[x+r*cos(a)+w*sin(a),y,z+r*sin(a)-w*cos(a)],[x+(r+o)*cos(e),max(LIFT,y-l),z+(r+o)*sin(e)],[0,0],[0,0],[0,0],[0x8a7444,0xa58c55,0x6f5c36,0xb79e66][i%4])}
   me.rod('bamboo',[x,H*.9,z],[x+.05,H+.6,z],.035,0xaab09c)},
  done(){return Object.entries(parts).map(([k,g])=>{const o=new T.BufferGeometry();for(const [n,a,s] of [['position',g.p,3],['uv',g.u,2],['color',g.c,3]])o.setAttribute(n,new T.Float32BufferAttribute(a,s));o.computeVertexNormals();return [k,o]})}
 };return me
}
const LIFT=.09
// Boxes nobody walks through: x, y, z, w, h, d.
const solids=[[-7.9,1,-1.9,.16,2.4,.16],[-5,1,-1.9,.16,2.4,.16],[-2.1,1,-1.9,.16,2.4,.16],[-7.9,1.3,2,.16,2.9,.16],[-5,1.3,2,.16,2.9,.16],[-2.1,1.3,2,.16,2.9,.16],[-5,.65,-2,5.9,1.3,.1],[-5,.3,-.95,5,.6,.7],[1.9,1,-3.9,4.2,2,3],[6.7,.9,-3.3,2.9,1.8,2.6],[7.1,1.1,1.4,1.7,2.3,1.7],[-.9,.6,3.6,1.3,1.1,.8]]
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
 // Hut of mud, hipped thatch; a smaller one for the kitchen.
 const hut=(x,z,w,d,h,seed,rh)=>{b.box('clay',x,0,z,w+.5,.26,d+.6,0x9a9c94,.4);b.box('clay',x,.2,z,w,h,d,0xb9bdb4,.35);b.box('plain',x-.35*(seed%2?1:-1),.26,z+d/2+.02,.82,1.55,.05,0x4d3524);for(const e of [-.43,.43])b.box('plain',x-.35*(seed%2?1:-1)+e,.26,z+d/2+.03,.07,1.62,.08,0x37261a);b.box('plain',x+.95*(seed%2?1:-1),.95,z+d/2+.01,.5,.5,.05,0x2b2019);for(const e of [-.14,0,.14])b.rod('bamboo',[x+.95*(seed%2?1:-1)+e,.95,z+d/2+.05],[x+.95*(seed%2?1:-1)+e,1.45,z+d/2+.05],.014,0xcbb58a,5);for(const [a,c] of [[-1,1],[1,1]])b.rod('bamboo',[x+a*(w/2+.35),0,z+c*(d/2+.45)],[x+a*(w/2+.35),h+.18,z+c*(d/2+.45)],.05,0xaab09c);b.hip(x,z,w,d,h+.05,rh,.68,seed)}
 hut(1.9,-3.9,4.1,2.9,1.95,1,1.65);hut(6.7,-3.3,2.7,2.4,1.7,4,1.25)
 // Paddy drying on a mat, a heap not yet spread.
 b.quad('bamboo',[.3,LIFT+.02,1.9],[3.9,LIFT+.02,1.7],[4,LIFT+.02,-.4],[.4,LIFT+.02,-.2],4,2.4,0xc8b896);for(let i=0;i<16;i++)for(let j=0;j<8;j++){const P=(i,j)=>[.62+i*.187,LIFT+.035+.018*(i%2)*(j%8?1:0)+.008*lot(i,j),1.6-j*.215-.012*i];const c=[0xa87a30,0x9a6d2a,0xb1853a][floor(lot(i,j,2)*3)];b.quad('plain',P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1),1,1,c)}
 b.turn('plain',4.7,LIFT,.7,[[.62,0],[.5,.14],[.27,.31],[0,.42]],0xa0742c,16)
 // The straw, thrown round a bamboo.
 b.heap(7.1,1.4,1.12,2.45)
 // The thresher trodden by foot: a drum with wire teeth between two cheeks.
 for(const e of [-.6,.6]){b.box('plain',-.9+e,LIFT,3.6,.05,.95,.75,0x3c5a4c);b.box('plain',-.9+e,LIFT,3.6,.09,.07,1.05,0x4a3424)}
 for(let i=0;i<14;i++){const a=i/14*2*PI,c=(i+1)/14*2*PI,P=(x,a,r=.31)=>[-.9+x,.74+r*sin(a),3.6+r*cos(a)];b.quad('plain',P(-.56,a),P(.56,a),P(.56,c),P(-.56,c),1,1,i%2?0x5b4330:0x453222);for(let k=0;k<8;k++){const x=-.48+k*.137;b.tri('plain',P(x-.03,a),P(x+.03,a),P(x,a+.05,.39),[0,0],[0,0],[0,0],0x8d8f8c)}}
 b.box('plain',-.9,.98,3.27,1.24,.04,.5,0x4d6a58)
 // Water jars, a broom of coconut ribs, firewood under the eaves.
 for(const [x,z,s] of [[4.35,-1.95,1],[4.8,-2.2,.85],[-1.1,-1.3,.9]])b.turn('clay',x,LIFT,z,[[.09,0],[.2,.09],[.235,.2],[.19,.32],[.09,.39],[.08,.43],[.125,.48]].map(([r,h])=>[r*s,h*s]),0xb8674a)
 for(let i=0;i<15;i++)b.rod('bamboo',[7.6+.02*i,LIFT+.06+.09*floor(i/5),-1.7+.11*(i%5)],[8.7,LIFT+.06+.09*floor(i/5),-1.7+.12*(i%5)],.045,0x9a7a56,5)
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
 const row=mergeGeometries([0,1,2,3,4,5].map(i=>panel.clone().scale(2.75,1.4+.1*(i%2),1).translate(-7+i*2.72,0,-5.9-.1*(i%2))))
 for(const y of yards){
  const g=new T.Group();g.name='Gohal';g.position.set(y.x,2,y.z);g.rotation.y=y.a;y.g=g
  for(const [k,o] of shapes){const m=new T.Mesh(o,mats[k]);m.castShadow=k!=='mati';m.receiveShadow=true;g.add(m)}
  
  const f=new T.Mesh(row,bera);f.castShadow=true;g.add(f)
  for(const [x,Y,z,w,hh,d] of solids)out.push({pos:new V(x,Y+LIFT,z).applyAxisAngle(up,y.a).add(new V(y.x,2,y.z)),size:new V(w,hh,d),q:new T.Quaternion().setFromAxisAngle(up,y.a),type:w>1?'soil':'wood'})
  g.updateMatrixWorld(true);g.traverse(o=>{o.matrixAutoUpdate=false;o.userData.preserve=true});g.visible=false;scene.add(g);mark(y.x,y.z,9)
 }
 cow().then(([g,m])=>{for(const y of yards)for(const [x,z,a,s] of [[-6.2,.5,PI,.98],[-4.5,.62,PI+.12,1.04],[-2.95,.45,PI-.15,.9]]){const o=new T.Mesh(g,m);o.scale.setScalar(s);o.position.set(x,LIFT,z);o.rotation.y=a;o.castShadow=o.receiveShadow=true;y.g.add(o);o.updateMatrixWorld(true);o.matrixAutoUpdate=false}}).catch(()=>{})
}
export function streamGohal(cam,q){const p=cam.position,far=[95,130,170,210,250][q]+p.y;for(const y of yards)if(y.g)y.g.visible=hypot(p.x-y.x,p.z-y.z)<far}
