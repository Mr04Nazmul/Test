// What people have made in the tea garden: the gate on the road, the way up, the
// round house at the top, the shed where the leaf is weighed, and the women who
// pluck it.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {brick,plank} from './market.js'
import {hills} from './nature.js'
import {walk,TOP,GATE,SHED,ROW,PEAK,climb} from './teapath.js'
import {reach,pos} from './player/body/reach.js'
const {sin,cos,PI,hypot,atan2,sqrt,min,max,floor}=Math,V=T.Vector3
// Places to sit, as errands.js wants them.
export const rests=[]
const groups=[]
let ground=()=>2,house,basket
const rnd=i=>{const v=sin(i*91.7+3.1)*43758.5453;return v-floor(v)}
// ---- building ---------------------------------------------------------------
function yard(){
 const parts=new Map(),solids=[]
 const put=(mat,g,m,rgb=[1,1,1])=>{
  g=(g.index?g.toNonIndexed():g.clone()).applyMatrix4(m);const n=g.attributes.position.count,c=new Float32Array(n*3),old=g.attributes.color
  for(let i=0;i<n;i++)for(let k=0;k<3;k++)c[i*3+k]=rgb[k]*(old?old.array[i*3+k]:1)
  g.setAttribute('color',new T.BufferAttribute(c,3));for(const k of Object.keys(g.attributes))if(!['position','normal','uv','color'].includes(k))g.deleteAttribute(k)
  ;(parts.get(mat)||parts.set(mat,[]).get(mat)).push(g)
 }
 // The picture on a box is as large on a long side as on a short one.
 const cube=(w,h,d,k=1)=>{const g=new T.BoxGeometry(w,h,d),u=g.attributes.uv;for(let i=0;i<24;i++){const f=i>>2,a=f<2?d:w,b=f===2||f===3?d:h;u.setXY(i,u.getX(i)*a*k,u.getY(i)*b*k)}return g}
 const frame=(x,y,z,yaw=0)=>new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z)
 return {parts,solids,put,cube,frame,
  solid(m,w,h,d,type='wood'){const p=new V(),q=new T.Quaternion();m.decompose(p,q,new V());solids.push({pos:p,size:new V(w,h,d),q,type})}}
}
const local=(m,x,y,z,yaw=0,tilt=0,roll=0)=>m.clone().multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(tilt,yaw,roll,'YXZ')).setPosition(x,y,z))
const paint=(c,k=1)=>{const q=new T.Color(c);return [q.r*k,q.g*k,q.b*k]}
function board(text,small){
 const c=document.createElement('canvas');c.width=1024;c.height=224;const x=c.getContext('2d')
 x.fillStyle='#0d4a34';x.fillRect(0,0,1024,224);x.strokeStyle='#e9c46a';x.lineWidth=8;x.strokeRect(14,14,996,196)
 x.fillStyle='#fff3cf';x.textAlign='center';x.font='bold 104px "Noto Sans Bengali",sans-serif';x.fillText(text,512,122,940);x.fillStyle='#e9c46a';x.font='44px "Noto Sans Bengali",sans-serif';x.fillText(small,512,186,940)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return new T.MeshStandardMaterial({map,roughness:.8})
}
// A round basket, wider at the mouth, and what is in it.
const weaveBasket=(r,h)=>new T.LatheGeometry([[r*.02,0],[r*.62,0],[r*.76,h*.3],[r*.92,h*.72],[r,h*.97],[r*1.05,h],[r*.97,h*1.0],[r*.88,h*.72],[r*.7,h*.35]].map(p=>new T.Vector2(...p)),18)
function heap(r,h,n,l){
 const p=[],c=[],nn=[];for(let i=0;i<n;i++){
  const a=i*2.4,q=sqrt((i+.5)/n),x=r*q*cos(a),z=r*q*sin(a),y=h*(1-q*q)+.012*rnd(i),b=rnd(i+7)*6.3,g=.25+.7*rnd(i+3),ux=cos(b)*l,uz=sin(b)*l,s=.75+.5*rnd(i+9),t=[.16*s,.34*s,.05*s]
  p.push(x-ux,y,z-uz,x-uz*.32,y+l*g*.5,z+ux*.32,x+ux,y+l*g,z+uz,x-ux,y,z-uz,x+ux,y+l*g,z+uz,x+uz*.32,y+l*g*.5,z-ux*.32);for(let k=0;k<6;k++){c.push(...t);nn.push(x*.6/r,1,z*.6/r)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(nn,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Array(p.length/3*2).fill(.5),2));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.normalizeNormals();return g
}
export function teaHouse(scene,height,{soil,straw,poles,weave}){
 ground=height;house=new T.Group();house.name='Tea garden';scene.add(house)
 let Y=yard();const {cube,frame}=Y,put=(...a)=>Y.put(...a),solid=(...a)=>Y.solid(...a)
 const of=(m,o={})=>{const k=m.clone();k.vertexColors=true;k.side=T.DoubleSide;Object.assign(k,o);k.onBeforeCompile=m.onBeforeCompile;k.customProgramCacheKey=m.customProgramCacheKey;return k}
 const wood=of(plank),masonry=of(brick),thatch=of(straw),wicker=of(weave),leaf=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),lime=new T.MeshStandardMaterial({vertexColors:true,roughness:.9}),petal=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),timber=paint(0xd9a878,1.5),bamboo=paint(0xc9a866),cream=paint(0xe9dfc4)
 // Petals and leaves are lit alike from both sides.
 for(const m of [leaf,petal]){m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0','1.0'))};m.customProgramCacheKey=()=>'petal'}
 const tube=(r,h,n=9,top=1)=>new T.CylinderGeometry(r*top,r,h,n)
 // ---- the gate: two pillars, the name over the way, a low wall with flowers
 {const [x,z]=GATE,y=height(x,z),G=frame(x,y,z,PI/2)
  for(const k of [-1,1]){
   const m=local(G,k*2.15,1.45,0);put(masonry,cube(.62,3.3,.62,.8),m,[1,.92,.86]);solid(m,.62,3.3,.62,'concrete')
   put(lime,cube(.8,.14,.8),local(G,k*2.15,3.15,0),cream);put(lime,cube(.7,.1,.7),local(G,k*2.15,3.27,0),cream);put(lime,new T.SphereGeometry(.17,14,10),local(G,k*2.15,3.47,0),cream);put(lime,cube(.76,.2,.76),local(G,k*2.15,.1,0),cream)
   const w=local(G,k*4.15,.42,0);put(masonry,cube(3.4,1.1,.3,.8),w,[1,.92,.86]);solid(w,3.4,1.1,.3,'concrete');put(lime,cube(3.5,.09,.42),local(G,k*4.15,1.0,0),cream)
  }
  put(wood,cube(3.9,.14,.16),local(G,0,2.42,0),timber);put(wood,cube(3.9,.14,.16),local(G,0,3.2,0),timber)
  const sign=board('রূপনগর চা বাগান','স্বাগতম')
  for(const k of [1,-1]){const o=new T.Mesh(new T.PlaneGeometry(3.6,.72),sign);o.applyMatrix4(local(G,0,2.81,k*.06,k>0?0:PI));house.add(o)}
  put(wood,cube(3.66,.78,.1),local(G,0,2.81,0),timber)
 }
 // ---- the round house at the top
 const round=([x,z],walk)=>{let low=99,high=-99;for(let i=0;i<16;i++){const h=height(x+3.4*cos(i*PI/8),z+3.4*sin(i*PI/8));low=min(low,h);high=max(high,h)}
  // Its way in looks down the path.
  const gone=walk.at(-2),face=atan2(gone[0]-x,gone[1]-z),y=max(high,height(x,z))+.16,G=frame(x,y,z,face),R=3.05
  const base=tube(3.42,y-low+.5,8).rotateY(PI/8),bu=base.attributes.uv;for(let i=0;i<bu.count;i++)bu.setXY(i,bu.getX(i)*17,bu.getY(i)*(y-low+.5)*.8);put(masonry,base,local(G,0,-(y-low+.5)/2-.07,0),[1,.9,.84]);put(lime,tube(3.56,.09,8).rotateY(PI/8),local(G,0,-.045,0),paint(0xa9805e))
  for(const a of [0,PI/4])solid(local(G,0,-.6,0,a),6.55,1.2,2.76,'concrete'),solid(local(G,0,-.6,0,a+PI/2),6.55,1.2,2.76,'concrete')
  for(let i=1;i<4;i++){const m=local(G,0,-.17*i-.45,3.28+.3*i+.02);put(masonry,cube(1.9,.9,.34,.8),m,[1,.9,.84]);solid(m,1.9,.9,.34,'concrete')}
  const at=i=>{const a=(i+.5)*PI/4;return [R*sin(a),R*cos(a),a]}
  for(let i=0;i<8;i++){
   const [px,pz]=at(i),[qx,qz]=at((i+1)%8),m=local(G,px,1.2,pz);put(wood,tube(.075,2.4,10,.9),m,timber);solid(m,.15,2.4,.15)
   const mx=(px+qx)/2,mz=(pz+qz)/2,a=(i+1)*PI/4,l=hypot(qx-px,qz-pz)
   put(wood,cube(l+.12,.13,.1),local(G,mx,2.36,mz,a),timber)
   for(const k of [-1,1])put(wood,cube(.62,.06,.06),local(G,mx+k*cos(a)*(l/2-.27),2.13,mz-k*sin(a)*(l/2-.27),a,0,k*-.75),timber)
   if(i===7)continue // the way in
   put(wood,cube(l,.07,.07),local(G,mx,.93,mz,a),timber);for(let k=1;k<8;k++)put(wood,cube(.035,.5,.035),local(G,px+(qx-px)*k/8,.68,pz+(qz-pz)*k/8,a),timber)
   solid(local(G,mx,.5,mz,a),l,1,.09)
   // Benches along the rail, one's back to the view or not.
   if(i===0||i===6)continue
   const n=[-sin(a),-cos(a)],bx=mx+n[0]*.32,bz=mz+n[1]*.32,L=l-.34;for(const k of [-.13,0,.13])put(wood,cube(L-.1*(k+.13),.045,.115),local(G,bx+n[0]*k,.445,bz+n[1]*k,a),paint(0xf0c090,1.7));for(const k of [-1,1])put(wood,cube(.07,.42,.34),local(G,bx+k*cos(a)*(L/2-.2),.21,bz-k*sin(a)*(L/2-.2),a),timber)
   solid(local(G,bx,.235,bz,a),L,.47,.38);const seat=new V(bx,.4675,bz).applyMatrix4(G);rests.push(Object.assign(seat,{a:a+PI+face,wall:true}))
  }
  // Thatch in two steps, thick at the eaves, and the rafters under it.
  const roof=(r0,y0,r1,y1,n=40)=>{const pts=[];for(let i=0;i<=8;i++){const t=i/8;pts.push(new T.Vector2(r0+(r1-r0)*t,y0+(y1-y0)*(t+.16*t*(t-1)*1.6)))}const g=new T.LatheGeometry([new T.Vector2(max(.02,r0-.5),y0+.02),new T.Vector2(r0-.04,y0-.13),...pts],n),u=g.attributes.uv,p=g.attributes.position;for(let i=0;i<p.count;i++)u.setXY(i,u.getX(i)*9,hypot(p.getX(i),p.getZ(i))*.7);const col=[];for(let i=0;i<p.count;i++){const b=.86+.2*rnd(floor(u.getX(i)*40));col.push(b,b,b)}g.setAttribute('color',new T.Float32BufferAttribute(col,3));return g}
  put(thatch,roof(4.15,2.3,.9,4.0),G,[1,.93,.78]);put(thatch,roof(1.55,3.82,.03,4.95,28),G,[1,.93,.78]);put(wood,tube(.05,.5,8,.3),local(G,0,5.1,0),timber)
  for(let i=0;i<16;i++){const a=(i+.5)*PI/8,s=[3.9,.55],m=(s[0]+s[1])/2;put(poles,tube(.035,hypot(s[0]-s[1],1.72),6),local(G,m*sin(a),3.0,m*cos(a),a,-atan2(s[0]-s[1],1.72)),bamboo)}
 }
 round(TOP,walk)
 // ---- the shed by the gate: here the leaf is weighed
 {const [x,z]=SHED,y=height(x,z),G=frame(x,y,z,2.3)
  for(const [i,k] of [[-1,-1],[1,-1],[-1,1],[1,1]]){const h=k<0?2.15:2.55,m=local(G,i*1.9,h/2-.1,k*1.25);put(poles,tube(.06,h+.2,9),m,bamboo);solid(m,.12,h,.12)}
  for(const k of [-1,1])put(poles,tube(.045,4.5,8).rotateZ(PI/2),local(G,0,k<0?2.1:2.5,k*1.25),bamboo)
  put(thatch,cube(4.9,.16,3.7,.8),local(G,0,2.42,0,0,-.158),[1,.93,.78]);for(let i=0;i<7;i++)put(poles,tube(.025,3.5,6).rotateX(PI/2),local(G,-2.1+i*.7,2.31,0,0,-.158),bamboo)
  const t=local(G,-.75,.72,-.75);put(wood,cube(1.5,.05,.6),t,timber);for(const [i,k] of [[-1,-1],[1,-1],[-1,1],[1,1]])put(wood,cube(.06,.8,.06),local(G,-.75+i*.66,.32,-.75+k*.24),timber);solid(local(G,-.75,.37,-.75),1.5,.75,.6)
  // The scales hang from the beam.
  const iron=paint(0x3b3f41);put(lime,cube(.012,.6,.012),local(G,.95,2.0,1.0),iron);put(lime,new T.CylinderGeometry(.15,.15,.06,20).rotateX(PI/2),local(G,.95,1.62,1.0),iron);put(lime,new T.CylinderGeometry(.13,.13,.012,20).rotateX(PI/2),local(G,.95,1.62,1.036),cream);put(lime,cube(.012,.45,.012),local(G,.95,1.26,1.0),iron)
  const big=weaveBasket(.33,.42),full=heap(.30,.17,260,.05),bask=(i,k,h,s=1)=>{const m=local(G,i,h,k,i*3).multiply(new T.Matrix4().makeScale(s,s,s));put(wicker,big,m,[.95,.78,.5]);put(leaf,full,m.clone().multiply(new T.Matrix4().makeTranslation(0,.36,0)))}
  bask(.95,1.0,.62,.95);for(const [i,k,s] of [[.35,-.8,1],[1.1,-.75,1.1],[1.55,-.1,1],[-1.45,.55,1.05],[-.75,.8,.92]]){bask(i,k,0,s);solid(local(G,i,.22,k),.52,.44,.52)}
 }
 // ---- bougainvillea by the gate, marigold up the way
 const bloom=(n,seed,r,h,tones,green)=>{const p=[],c=[],nn=[],card=(x,y,z,l,t,up)=>{const a=rnd(seed++)*6.3,e=rnd(seed++)*1.2-.3,ux=cos(a)*l,uz=sin(a)*l,k=.8+.4*rnd(seed++);p.push(x-uz*.45,y,z+ux*.45,x+uz*.45,y,z-ux*.45,x+ux,y+l*e,z+uz);for(let i=0;i<3;i++){c.push(t[0]*k,t[1]*k,t[2]*k);nn.push(x/r*.8,1,z/r*.8)}}
  for(let i=0;i<n;i++){const a=i*2.4,q=sqrt((i+.5)/n),y=h*(.12+.88*rnd(i+seed))*sqrt(1-q*q*.75),x=r*q*cos(a),z=r*q*sin(a),f=rnd(i*3+seed)<(y>h*.35?.55:.15);card(x,y,z,f?.075:.10,f?tones[floor(rnd(i)*tones.length)]:green,.6)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(nn,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Array(p.length/3*2).fill(0),2));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.normalizeNormals();return g}
 const pink=bloom(900,5,.85,1.45,[[1.15,.07,.42],[1.3,.16,.62],[1.0,.05,.55]],[.07,.17,.03]),gold=bloom(150,77,.24,.42,[[1.3,.50,.02],[1.35,.78,.04]],[.06,.17,.03])
 for(const [i,k,s] of [[-3.1,.75,1],[3.1,.75,1.1],[-4.9,.7,.8],[4.9,.7,.85],[-3.4,-.75,.8],[3.5,-.75,.9]]){const x=GATE[0]+k,z=GATE[1]-i;put(petal,pink,frame(x,height(x,z)-.05,z,i).multiply(new T.Matrix4().makeScale(s,s,s)))}
 // ---- the way up, a little hollow, on the ground as it is
 const ribbon=walk=>{
 const curve=new T.CatmullRomCurve3(walk.map(([x,z])=>new V(x,0,z)),false,'centripetal'),N=Math.round(curve.getLength()/.45),pts=curve.getSpacedPoints(N),P=[],U=[],C=[],I=[];let edge=0
 pts.forEach((p,i)=>{const a=pts[max(0,i-1)],b=pts[min(N,i+1)],l=hypot(b.x-a.x,b.z-a.z),sx=-(b.z-a.z)/l,sz=(b.x-a.x)/l
  for(let j=0;j<7;j++){const u=(j-3)/3,w=.86+.1*sin(i*.31)+.05*sin(i*.83+u*3),x=p.x+sx*u*w,z=p.z+sz*u*w,o=Math.abs(u);P.push(x,height(x,z)+(o>.9?-.05:.055-.018*(1-o)),z);U.push(u*.5,i*.45/2);const d=(.80+.12*sin(i*.7+j)+.12*o);C.push(d*1.0,d*.86,d*.70);if(i&&j){const k=i*7+j;I.push(k-8,k-1,k,k-8,k,k-7)}}
  if(i%7===3&&i>14&&i<N-16)for(const k of [-1,1]){if(rnd(++edge)<.3)continue;const x=p.x+sx*k*1.12,z=p.z+sz*k*1.12;put(petal,gold,frame(x,height(x,z)-.03,z,edge))}})
 {const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals()
  if(g.attributes.normal.getY(10)<0){for(let i=0;i<I.length;i+=3)[I[i+1],I[i+2]]=[I[i+2],I[i+1]];g.setIndex(I);g.computeVertexNormals()}
  const o=new T.Mesh(g,soil.vertexColors?soil:of(soil));o.receiveShadow=true;house.add(o)}
 }
 ribbon(walk)
 const close=(x,z)=>{
 for(const [m,list] of Y.parts){const o=new T.Mesh(mergeGeometries(list),m);if(m===poles)o.material=of(poles);o.castShadow=o.receiveShadow=true;house.add(o)}
 for(const o of house.children){o.userData.preserve=true;o.matrixAutoUpdate=false;o.updateMatrix()}
 // The thatch stops nobody but the camera (player/physics.js).
 for(const g of Y.parts.get(thatch)||[]){const c=new V(),at=Float32Array.from(g.attributes.position.array);g.computeBoundingBox();g.boundingBox.getCenter(c);for(let i=0;i<at.length;i+=3){at[i]-=c.x;at[i+1]-=c.y;at[i+2]-=c.z}Y.solids.push({pos:c,q:new T.Quaternion(),cover:at})}
 ;(scene.userData.extensionSolids??=[]).push(...Y.solids);groups.push({g:house,x,z})
 }
 close(-8,-762)
 // ---- the lookout on the high hill in the north-east
 house=new T.Group();house.name='Lookout';scene.add(house);Y=yard()
 round(PEAK,climb);ribbon(climb)
 {const x=climb[0][0]+2.6,z=climb[0][1]-3.2,G=frame(x,height(x,z),z,0),sign=board('নীলটিলা','উপরে ওঠার পথ')
  for(const k of [-1,1]){const m=local(G,k*1.25,1.05,0);put(wood,cube(.12,2.3,.12),m,timber);solid(m,.12,2.3,.12)}
  put(wood,cube(2.7,.66,.08),local(G,0,1.75,0),timber);for(const k of [1,-1]){const o=new T.Mesh(new T.PlaneGeometry(2.6,.57),sign);o.applyMatrix4(local(G,0,1.75,k*.05,k>0?0:PI));house.add(o)}}
 close(1000,-1190)
 const tan=weaveBasket(.19,.36),tc=new Float32Array(tan.attributes.position.count*3);for(let i=0;i<tc.length;i+=3)tc.set([.95,.78,.5],i);tan.setAttribute('color',new T.BufferAttribute(tc,3))
 basket={wicker,leaf,g:tan,h:heap(.17,.10,120,.045),s:mergeGeometries([-1,1].map(k=>new T.TubeGeometry(new T.CatmullRomCurve3([[.12,.32,.13],[.12,.385,.19],[.115,.40,.265],[.11,.34,.345],[.125,.22,.375],[.155,.11,.33],[.165,.05,.2],[.1,.04,.10]].map(([x,y,z])=>new V(k*x,y,z))),26,.008,5))),cord:new T.MeshLambertMaterial({color:0x9a5a32})}
}
export function streamHouse(cam,q){for(const {g,x,z} of groups)g.visible=hypot(cam.position.x-x,cam.position.z-z)<[230,280,330,400,480][q]}
// ---- the women ---------------------------------------------------------------
// They stand on the footpaths between the rows, pluck for a while and go a step on.
const names=[['লক্ষ্মী',2],['সাবিত্রী',4],['মালতী',2],['ফুলমণি',4],['রাধা',2]]
export function pickers(s){
 const [a,b,w,d]=hills[0],step=ROW/min(w,d)
 return names.map(([name,look],i)=>{
  // Beside the way up, now on this side, now on that.
  const ring=[49,42,35,28,14][i]-.52,f0=[-.02,.33,-.02,.52,-.25][i],at=f=>{const t=ring*step;return [a+w*t*cos(f),b+d*t*sin(f)]}
  const [x,z]=at(f0),[bx,bz]=at(f0+.08)
  const p={id:(look===2?'02':'04')+'-tea'+i,name,role:'চা শ্রমিক',h:1.54+.02*i,appearance:look,x,z,bx,bz,y:ground(x,z)+.03,i:i%6,retry:0,progress:0}
  let f=f0,way=1,left=3+i*1.7,t=i*2.1,work=0
  p.duty=(a0,q,range)=>{
   if(p.beaten||p.fearful||p.quarrel||p.away||p.act||range<2.1&&!p.met)return null
   left-=1/60;const [gx,gz]=at(f),dx=gx-q.x,dz=gz-q.z,off=hypot(dx,dz)
   if(left<0){left=9+7*rnd(floor(t)+i);f+=way*.95/(ring*step*sqrt((w*w+d*d)/2));if(Math.abs(f-f0)>.09)way=f>f0?-1:1}
   p.busy=off<.35
   if(!p.busy)return {go:true,dx:dx/off,dz:dz/off,free:false,pace:.75}
   return {go:false,dx:0,dz:0,free:false,yaw:atan2(a-q.x,b-q.z)}
  }
  p.after=(me,dt)=>{
   const r=me.rig?.bones;if(!r)return
   if(me.pack?.parent!==me.model){me.pack=new T.Group();me.pack.add(new T.Mesh(basket.g,basket.wicker),new T.Mesh(basket.h,basket.leaf));me.pack.children[1].position.y=.31;me.pack.add(new T.Mesh(basket.s,basket.cord));for(const o of me.pack.children)o.castShadow=true;me.model.add(me.pack)}
   const yaw=me.model.rotation.y,fx=sin(yaw),fz=cos(yaw),l=(x,y,z)=>new V(x*fz+z*fx,y,-x*fx+z*fz)
   const back=pos(r.Spine1||r.Spine2||r.Spine),k=me.model.worldToLocal(back.clone().add(l(0,-.21,-.255)));me.pack.position.copy(k);me.pack.rotation.set(-.10,0,0)
   work+=((p.busy&&me.action==='Idle'&&!me.knock&&!me.strike&&!me.fall?1:0)-work)*min(1,dt*3);if(work<.02)return
   t+=dt
   // Both hands pick by turns; now and then a handful goes over the shoulder.
   const throwing=T.MathUtils.smoothstep(sin(t*.62+i),.90,.985)
   const y0=ground(me.model.position.x+fx*.62,me.model.position.z+fz*.62)+.90
   for(const [side,n] of [['Left',1],['Right',-1]]){
    const u=t*3.1+(n>0?0:PI),dip=max(0,sin(u)),goal=l(n*(.16+.07*sin(t*.9+n)),0,.40+.10*sin(t*1.3+n*2)+.05*dip).add(me.model.position);goal.y=y0+.13-.13*dip
    if(n<0&&throwing>0)goal.lerp(pos(r.RightArm).add(l(-.05,.20,-.10)),throwing)
    reach(r[side+'Arm'],r[side+'ForeArm'],r[side+'Hand'],goal,l(n*.8,-1,-.3),work)
   }
   if(r.Neck){r.Neck.rotateX(.26*work*(1-throwing));me.model.updateMatrixWorld(true)}
  }
  return p
 })
}
