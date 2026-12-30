// What an election brings with it: posters and banners with both faces and their
// marks, ropes over the road, the offices under cloth, the stage, the booths,
// horns on the roofs. Nothing of it is there before somebody has put it up.
import * as T from 'three'
import {site,matter,picture,font,letters} from './build.js'
const V=T.Vector3,Q=T.Quaternion,M=T.Matrix4,Y=new V(0,1,0),{sin,cos,PI,min,max,hypot,atan2,random}=Math
export const SIDES={tal:{name:'মোতালেব হোসেন',mark:'তালগাছ',ink:'#0d5b36',light:'#e9f4e2',sun:'#c8202c',cloth:0x1f7a4a,cloth2:0xc8202c,face:'motaleb',call:'মোতালেব চেয়ারম্যানকে'},ana:{name:'আব্দুল করিম',mark:'আনারস',ink:'#8a4a00',light:'#fff2cf',sun:'#1c4f9c',cloth:0xe0a02a,cloth2:0x1c4f9c,face:'karim',call:'আব্দুল করিম ভাইকে'}}
// ---- the two marks, drawn --------------------------------------------------------------
export function palm(g,x,y,h){g.save();g.translate(x,y);g.fillStyle='#4a3420';g.beginPath();g.moveTo(-h*.045,0);g.quadraticCurveTo(-h*.02,-h*.3,-h*.026,-h*.62);g.lineTo(h*.026,-h*.62);g.quadraticCurveTo(h*.02,-h*.3,h*.045,0);g.fill()
 for(let i=0;i<13;i++){const a=-PI*1.08+i/12*PI*1.16,l=h*(.30+.03*(i%2)),cx=l*cos(a),cy=-h*.66+l*sin(a);g.strokeStyle='#17512b';g.lineWidth=h*.012;g.beginPath();g.moveTo(0,-h*.64);g.lineTo(cx,cy);g.stroke();g.fillStyle=i%2?'#1f7a3c':'#2b8f49';g.beginPath();for(let k=0;k<=8;k++){const b=a-.62+k/8*1.24,r=h*(k%2?.155:.10);g.lineTo(cx*.62+r*cos(b),-h*.66+(cy+h*.66)*.62+r*sin(b))}g.lineTo(cx*.45,-h*.66+(cy+h*.66)*.45);g.fill()}
 for(const [a,b] of [[-.05,-.6],[.05,-.6],[0,-.565],[.09,-.575]]){g.fillStyle='#33231a';g.beginPath();g.arc(a*h,b*h,h*.034,0,7);g.fill()}g.restore()}
export function pineapple(g,x,y,h){g.save();g.translate(x,y);const w=h*.23,H=h*.62;g.fillStyle='#e8a21b';g.beginPath();g.ellipse(0,-H/2,w,H/2,0,0,7);g.fill();g.save();g.clip();g.strokeStyle='#9a5a08';g.lineWidth=h*.012;for(let i=-9;i<10;i++){g.beginPath();g.moveTo(i*w*.42-w*2,0);g.lineTo(i*w*.42+w*2,-H*1.3);g.moveTo(i*w*.42+w*2,0);g.lineTo(i*w*.42-w*2,-H*1.3);g.stroke()}g.restore()
 for(let i=0;i<11;i++){const a=-PI/2+(i-5)*.21*(i%2?1:.8),l=h*(.40-Math.abs(i-5)*.028);g.fillStyle=i%2?'#1c7a36':'#35994c';g.beginPath();g.moveTo(-w*.35,-H+h*.02);g.quadraticCurveTo(l*.4*cos(a)-w*.2,-H+l*.55*sin(a),l*cos(a),-H+l*sin(a));g.quadraticCurveTo(l*.5*cos(a)+w*.25,-H+l*.4*sin(a),w*.35,-H+h*.02);g.fill()}g.restore()}
const mark={tal:palm,ana:pineapple}
export async function props({scene,ph,ground}){
 await font();const faces={};await Promise.all(Object.values(SIDES).map(async o=>{const i=new Image();i.src='./politics/'+o.face+'.webp';try{await i.decode();faces[o.face]=i}catch(e){console.warn('no picture',o.face)}}))
 const out={faces,shown:new Set()},S=SIDES
 const face=(g,k,x,y,h)=>{const i=faces[S[k].face];if(i)g.drawImage(i,x-h*.4,y,h*.8,h)}
 const rays=(g,x,y,r,c,n=28)=>{g.save();g.translate(x,y);g.fillStyle=c;for(let i=0;i<n;i+=2){g.beginPath();g.moveTo(0,0);g.lineTo(r*cos(i/n*2*PI),r*sin(i/n*2*PI));g.lineTo(r*cos((i+1)/n*2*PI),r*sin((i+1)/n*2*PI));g.fill()}g.restore()}
 // A poster as they hang everywhere: the face, the name, the mark, the plea.
 const poster=k=>picture(384,544,(g,w,h)=>{const o=S[k];g.fillStyle=o.light;g.fillRect(0,0,w,h);g.globalAlpha=.35;rays(g,w*.36,h*.42,h*.8,k==='tal'?'#bfe0b2':'#ffdc85');g.globalAlpha=1;g.fillStyle=o.ink;g.fillRect(0,0,w,58);letters(g,'রূপনগর ইউনিয়ন পরিষদ নির্বাচন',w/2,30,27,'#fff',w-24)
  face(g,k,w*.36,70,300);mark[k](g,w*.80,330,205);g.fillStyle='#fff';g.strokeStyle=o.ink;g.lineWidth=4;g.beginPath();g.rect(w*.66,342,w*.29,40);g.fill();g.stroke();letters(g,o.mark,w*.805,363,27,o.ink,w*.26)
  g.fillStyle=o.sun;g.fillRect(0,388,w,80);letters(g,o.name,w/2,428,56,'#fff',w-26);letters(g,'চেয়ারম্যান পদে '+o.mark+' মার্কায়',w/2,488,29,o.ink,w-24);letters(g,'ভোট দিন',w/2,522,29,o.sun,w-24)})
 const banner=(k,text)=>picture(1024,256,(g,w,h)=>{const o=S[k];g.fillStyle=k==='tal'?'#0f6a3e':'#f0b32c';g.fillRect(0,0,w,h);g.fillStyle=k==='tal'?'#c8202c':'#1c4f9c';g.fillRect(0,0,w,16);g.fillRect(0,h-16,w,16);face(g,k,124,18,222);g.fillStyle='#fff';g.beginPath();g.arc(w-118,h/2,96,0,7);g.fill();mark[k](g,w-118,h/2+82,166);const c=k==='tal'?'#fff':'#3a1e00';letters(g,text||o.name,w*.5,96,78,c,540);letters(g,text?o.name+' · '+o.mark:o.mark+' মার্কায় ভোট দিন',w*.5,182,50,k==='tal'?'#ffe27a':'#1c3f86',540)})
 const plain=(text,sub,bg='#fff8e8',ink='#1b3b6f')=>picture(1024,220,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.strokeStyle=ink;g.lineWidth=10;g.strokeRect(10,10,w-20,h-20);letters(g,text,w/2,sub?82:h/2,86,ink,w-90);sub&&letters(g,sub,w/2,164,44,'#a01c24',w-90)})
 const time={value:0},lamp=o=>new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.86,metalness:0,...o})
 // Paper and cloth that the wind takes: more at the bottom, where nothing holds it.
 const wind=(m,k,top='uv.y')=>{m.onBeforeCompile=s=>{s.uniforms.blow=time;s.vertexShader='uniform float blow;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 #ifdef USE_INSTANCING
 float who=instanceMatrix[3].x*1.7+instanceMatrix[3].z*2.3;
 #else
 float who=modelMatrix[3].x*1.7;
 #endif
 float free=1.-${top};float gust=.55+.45*sin(blow*.7+who*.13);transformed.z+=free*free*${k.toFixed(3)}*gust*(sin(blow*2.6+who)+.5*sin(blow*5.1+who*2.+uv.x*4.));transformed.x+=free*${(k*.18).toFixed(3)}*sin(blow*1.9+who);`)};m.customProgramCacheKey=()=>'wind'+k+top;return m}
 const sheet=new T.PlaneGeometry(.50,.71,3,5),paper={},hung={},tex={}
 for(const k of ['tal','ana']){const t=tex[k]={poster:poster(k),banner:banner(k),office:banner(k,'নির্বাচনী কার্যালয়'),rally:banner(k,'বিশাল জনসভা')}
  const wall=new T.InstancedMesh(sheet,wind(lamp({map:t.poster}),.012),90),rope=new T.InstancedMesh(sheet,wind(lamp({map:t.poster}),.16),130);for(const m of [wall,rope]){m.count=0;m.frustumCulled=false;m.receiveShadow=true;m.userData.preserve=true;scene.add(m)}wall.name='posters '+k;paper[k]=wall;hung[k]=rope}
 out.tex=tex
 const m4=new M(),q=new Q(),one=new V(1,1,1)
 const put=(mesh,x,y,z,yaw,tilt=0)=>{if(mesh.count>=mesh.instanceMatrix.count)return -1;mesh.setMatrixAt(mesh.count,m4.compose(new V(x,y,z),q.setFromEuler(new T.Euler(0,yaw,tilt,'YXZ')),one));mesh.instanceMatrix.needsUpdate=true;return mesh.count++}
 const list=out.posters=[]
 out.paste=(k,x,y,z,yaw)=>{const i=put(paper[k],x,y,z,yaw,(random()-.5)*.08);if(i>=0)list.push([k,0,x,y,z,yaw]);return i>=0}
 // ---- a rope over the road between two bamboos, with room for ten ------------------------------
 const ropes=out.ropes=[],bamboo=new T.MeshStandardMaterial({color:0xb79a5a,roughness:.8}),cord=new T.MeshStandardMaterial({color:0x8d7a55,roughness:1})
 out.rope=(a,b,h=4.5)=>{
  const A=new V(a[0],ground(...a),a[1]),B=new V(b[0],ground(...b),b[1]),g=new T.Group(),n=10,l=hypot(B.x-A.x,B.z-A.z),yaw=atan2(B.x-A.x,B.z-A.z)+PI/2
  for(const p of [A,B]){const m=new T.Mesh(new T.CylinderGeometry(.035,.05,h+.6,8),bamboo);m.position.set(p.x,p.y+h/2,p.z);m.castShadow=true;g.add(m)}
  const at=u=>new V(A.x+(B.x-A.x)*u,A.y+(B.y-A.y)*u+h-.42*4*u*(1-u),A.z+(B.z-A.z)*u),c=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([0,.25,.5,.75,1].map(at)),16,.009,4),cord);g.add(c);g.traverse(o=>o.userData.preserve=true);scene.add(g)
  const r={g,a,b,h,at,yaw,free:Array.from({length:n},(_,i)=>i),n,foot:[A,B]};ropes.push(r);return r}
 out.hang=(k,r)=>{const i=r.free.shift();if(i===undefined)return false;const p=r.at((i+.7)/(r.n+.4)),j=put(hung[k],p.x,p.y-.36,p.z,r.yaw);if(j>=0)list.push([k,1,p.x,p.y-.36,p.z,r.yaw]);return j>=0}
 out.fade=u=>{const w=Math.round(list.length*u);while(list.length>w)list.splice(random()*list.length|0,1);redo()}
 const redo=()=>{for(const k in paper)paper[k].count=hung[k].count=0;for(const [k,r,x,y,z,a] of list)put((r?hung:paper)[k],x,y,z,a);for(const k in paper)paper[k].instanceMatrix.needsUpdate=hung[k].instanceMatrix.needsUpdate=true}
 out.savePosters=()=>({p:list.map(([k,r,x,y,z,a])=>[k==='tal'?0:1,r,...[x,y,z,a].map(v=>Math.round(v*100)/100)]),r:ropes.map(r=>[r.a,r.b,r.free.length])});out.loadPosters=o=>{if(!o)return;for(const [a,b,n] of o.r||[]){const r=ropes.find(r=>r.a[0]===a[0]&&r.a[1]===a[1])||out.rope(a,b);r.free=r.free.slice(r.free.length-n)}list.length=0;for(const p of o.p||[])list.push([p[0]?'ana':'tal',...p.slice(1)]);redo()}
 out.clearRopes=()=>{for(const r of ropes.splice(0))scene.remove(r.g)}
 // ---- things that stand --------------------------------------------------------------------------
 const {R,world}=ph,built={}
 const flag=(w,h,t,o={})=>{const m=new T.Mesh(new T.PlaneGeometry(w,h,12,4),wind(lamp({map:t,...o}),.05,'max(uv.y,abs(uv.x*2.-1.))'));m.userData.preserve=true;m.castShadow=true;return m}
 const show=(name,make)=>{let b=built[name];if(!b){const solids=[],g=make(solids);b=built[name]={g,solids,bodies:[]};g.updateMatrixWorld(true);ph.ways?.add?.(solids)}
  if(!b.on){b.on=true;scene.add(b.g);for(const k of b.solids)b.bodies.push(world.createCollider(R.ColliderDesc.cuboid(k.size.x/2,k.size.y/2,k.size.z/2).setTranslation(k.pos.x,k.pos.y,k.pos.z).setRotation(k.q||{x:0,y:0,z:0,w:1})))}out.shown.add(name);return b}
 out.hide=name=>{const b=built[name];out.shown.delete(name);if(!b?.on)return;b.on=false;scene.remove(b.g);for(const c of b.bodies.splice(0))world.removeCollider(c,false)}
 const chair=(o,x,z,yaw,color)=>{const c=cos(yaw),s=sin(yaw),p=(dx,y,dz,w,h,d,k={})=>o.box('plain',x+dx*c+dz*s,y,z-dx*s+dz*c,w,h,d,color,{yaw,solid:false,round:.02,...k});p(0,.40,0,.42,.03,.42);p(0,.44,-.21,.42,.42,.03,{tilt:-.14});for(const i of [-1,1]){p(i*.18,0,.17,.035,.41,.035);p(i*.18,0,-.18,.035,.41,.035);p(i*.21,.60,-.02,.035,.03,.38)}}
 const horn=(o,x,y,z,yaw)=>{const f=(r,r2,h,d,c)=>{const g=new T.CylinderGeometry(r2,r,h,20,1,true);g.rotateX(PI/2);g.translate(0,0,d);g.applyMatrix4(new M().compose(new V(x,y,z),new Q().setFromAxisAngle(Y,yaw),one));o.geometry('metal',g,c)};f(.045,.06,.16,-.18,0x6f7477);f(.06,.11,.16,-.02,0xaeb4b6);f(.11,.24,.12,.12,0xc8cdcf);f(.235,.18,.10,.12,0x8d9396)}
 out.camp=(k,[X,Z,A])=>show('camp-'+k,solids=>{
  const o=site([X,Z,A,ground(X,Z)],solids),c=S[k]
  for(const x of [-2.8,2.8])for(const z of [-.4,3.6])o.tube('wood',x,0,z,.045,z<0?2.9:2.5,0xb79a5a,{r2:.035,solid:true})
  for(let i=0;i<7;i++){const x=-2.4+i*.8;o.box('cloth',x,2.62,1.6,.81,.02,4.3,i%2?c.cloth:c.cloth2,{solid:false,tilt:.098})}for(let i=0;i<14;i++)o.box('cloth',-2.6+i*.4,2.62,-.55,.39,.22,.015,i%2?0xffffff:c.cloth2,{solid:false})
  o.box('cloth',0,0,3.62,5.6,2.4,.02,c.cloth,{solid:false});for(let i=0;i<8;i++)o.box('cloth',-2.45+i*.7,.1,3.59,.07,2.25,.02,c.cloth2,{solid:false})
  o.box('wood',0,.70,1.5,1.7,.05,.7,0x8a5a30);for(const x of [-.75,.75])for(const z of [1.22,1.78])o.box('wood',x,0,z,.05,.70,.05,0x6b4423,{solid:false})
  for(let i=0;i<3;i++)for(let j=0;j<5;j++)o.box('plain',-.55+i*.5,.75+j*.035,1.5+(j%2)*.02,.36,.034,.50,j%2?0xf4efe0:0xe4dcc4,{solid:false,yaw:.05*(j%3)})
  for(let j=0;j<11;j++)o.box('plain',1.9,j*.05,2.5,.52,.048,.72,j%2?0xefe8d2:0xd9cfb2,{solid:j===5,yaw:.04*(j%3)})
  for(const [x,z,y] of [[-1.9,.9,.3],[-1.9,2.3,.4],[-1.0,2.6,0],[1.0,2.6,0],[2.0,.8,-.4],[0,2.6,0]])chair(o,x,z,y,k==='tal'?0x1f6a3c:0x1c4f9c)
  horn(o,-2.8,2.9,-.4,PI);horn(o,2.8,2.9,-.4,PI);const g=o.done('camp '+k),b=flag(5.2,1.3,tex[k].office);b.position.set(0,3.35,-.62);b.rotation.y=PI;g.add(b)
  for(const x of [-2.45,2.45]){const f=new T.Mesh(sheet,paper[k].material);f.position.set(x,1.5,-.46);f.rotation.y=PI;g.add(f)}return g})
 // The stage. It looks along its own +z, where they sit.
 out.stage=(k,[X,Z,A])=>show('stage',solids=>{
  const o=site([X,Z,A,ground(X,Z)],solids),c=S[k];o.box('wood',0,0,-.2,8,.85,4.4,0x7d5a36,{far:true});o.box('cloth',0,0,2.02,8,.84,.03,c.cloth,{solid:false});for(let i=0;i<10;i++)o.box('cloth',-3.6+i*.8,.62,2.05,.40,.22,.02,i%2?0xffffff:c.cloth2,{solid:false});o.box('cloth',0,.85,-.2,7.9,.015,4.3,0x8c1c28,{solid:false})
  for(const [i,h] of [[0,.28],[1,.56]])o.box('wood',4.45+.0+(1-i)*.42,0,.9,.42,h,1.2,0x7d5a36);for(const x of [-4,4])for(const z of [-2.3,2])o.tube('wood',x,0,z,.05,4.4,0xb79a5a,{r2:.04,solid:true});for(let i=0;i<10;i++)o.box('cloth',-3.6+i*.8,4.32,-.15,.81,.02,4.5,i%2?c.cloth:0xf3eddc,{solid:false})
  o.box('wood',-1.7,.86,1.2,.62,1.1,.45,0x6b3a1c);o.tube('metal',-1.7,1.96,1.2,.008,.32,0x333333,{tilt:-.3});o.tube('plain',-1.7,2.24,1.11,.028,.09,0x222222)
  for(let i=0;i<5;i++)chair({box:(m,x,y,z,...r)=>o.box(m,x,y+.86,z,...r)},-.6+i*.95,-1.2,0,0xb8232f)
  for(const x of [-4.3,4.3])for(const y of [3.5,3.9])horn(o,x,y,2.1,x<0?-.4:.4);for(let r=0;r<6;r++)for(let i=0;i<8;i++)chair(o,-4.0+i*1.0+(i>3?1:0),5+r*1.15,PI,r%2?0x1c4f9c:0xb8232f)
  const g=o.done('stage'),b=flag(7.8,2.3,tex[k].rally);b.position.set(0,3.0,-2.28);g.add(b);return g})
 out.stageSeat=([X,Z,A],i,r)=>{const s=site([X,Z,A,0],[]),p=s.world(-4+i+(i>3?1:0),5+r*1.15);return {x:p.x,z:p.z,y:ground(p.x,p.z)+.46,yaw:A+PI,floor:ground(p.x,p.z)}}
 // The booths in the yard of the school.
 out.polls=([X,Z,A])=>show('polls',solids=>{
  const o=site([X,Z,A,ground(X,Z)],solids)
  for(let i=0;i<3;i++){const x=-3.2+i*3.2;for(const e of [-.75,.75])for(const z of [-3.1,-1.7])o.tube('wood',x+e,0,z,.03,2.1,0xb79a5a,{r2:.025});o.box('cloth',x,.35,-3.1,1.5,1.7,.02,0xe8e2d0,{solid:false});for(const e of [-.75,.75])o.box('cloth',x+e,.35,-2.4,.02,1.7,1.4,0xe8e2d0,{solid:true});o.box('cloth',x,.75,-1.68,1.5,1.3,.02,0x2c5a94,{solid:false});o.box('wood',x,.78,-2.75,1.1,.04,.5,0x8a5a30,{solid:false})}
  for(const x of [-2.4,2.4]){o.box('wood',x,.72,1.6,1.8,.05,.7,0x8a5a30);for(const e of [-.8,.8])o.box('wood',x+e,0,1.6,.05,.72,.6,0x6b4423,{solid:false});o.box('plain',x+.4,.77,1.6,.30,.03,.42,0xffffff,{solid:false});o.box('plain',x-.4,.77,1.55,.42,.06,.32,0x7a1c22,{solid:false});chair(o,x-.3,2.35,PI,0x1c4f9c);chair(o,x+.4,2.35,PI,0x1c4f9c)}
  o.box('wood',0,0,-.4,1.9,.62,.7,0x8a5a30);for(const x of [-.55,.05,.65]){o.box('glass',x-.05,.62,-.4,.42,.46,.40,0xdfeef5,{solid:false});o.box('plain',x-.05,1.08,-.4,.44,.05,.42,0x1c4f9c,{solid:false,round:.02});o.box('plain',x-.05,1.13,-.4,.16,.012,.03,0x101010,{solid:false});o.box('plain',x-.05,.63,-.4,.36,.12+.1*random(),.34,0xf6f1e4,{solid:false})}
  for(const [x0,x1] of [[-1.0,-1.0],[1.0,1.0]])for(let i=0;i<5;i++){o.tube('wood',x0,0,4+i*2.2,.025,1,0xb79a5a);if(i<4)o.box('plain',x0,.9,5.1+i*2.2,.015,.015,2.2,0xc8202c,{solid:false})}
  for(const x of [-3,3])o.tube('wood',x,0,13.6,.05,3.6,0xb79a5a,{r2:.04,solid:true});const g=o.done('polls'),b=flag(6,1.25,plain('ভোট কেন্দ্র','সোনারগাঁও সরকারি প্রাথমিক বিদ্যালয়'));b.position.set(0,3.0,13.6);g.add(b);return g})
 // On the roof of a vehicle: two horns, and cloth along its sides.
 out.rig=(k,{y=1.9,z=-.3,w=.66,len=1.7,side=1.05,sideY=1.25}={})=>{const o=site([0,0,0,0],[]);horn(o,0,y+.2,z+.34,0);horn(o,0,y+.2,z-.34,PI);o.box('metal',0,y,z,.08,.12,.7,0x3a3d40,{solid:false});const g=o.done('mic '+k);for(const e of [1,-1]){const f=flag(len,.46,tex[k].banner);f.position.set(e*(w+.03),sideY,z);f.rotation.y=e*PI/2;g.add(f)}const f=flag(1.2,.32,tex[k].banner);f.position.set(0,y+.5,z);g.add(f);return g}
 // What they carry: a bundle of posters, a leaflet, a flag for the procession.
 const bundle=new T.BoxGeometry(.36,.11,.50),free=[]
 out.bundle=k=>{const m=free.pop()||new T.Mesh(bundle,[0,1,2,3,4,5].map(i=>new T.MeshStandardMaterial({color:0xf0ead8,roughness:.9})));m.material[2].map=tex[k].poster;m.material[2].needsUpdate=true;m.castShadow=true;m.userData.preserve=true;scene.add(m);return m};out.drop=m=>{scene.remove(m);m.material?.length&&free.push(m)}
 // The one sheet that is in his hands while it goes up.
 const loose={},spare=[];out.sheet=k=>{const m=spare.pop()||new T.Mesh(sheet);m.material=loose[k]??=new T.MeshStandardMaterial({map:tex[k].poster,roughness:.85,side:T.DoubleSide});m.userData.preserve=true;scene.add(m);return m};out.lay=m=>{scene.remove(m);spare.push(m)}
 out.flag=k=>{const g=new T.Group(),p=new T.Mesh(new T.CylinderGeometry(.012,.016,2.1,6),bamboo),f=flag(.9,.42,tex[k].banner);p.position.y=.55;f.position.set(.46,1.35,0);g.add(p,f);g.traverse(o=>o.userData.preserve=true);scene.add(g);return g}
 // ---- the shutters of the bazaar, down when there is trouble ---------------------------------------
 const steel=picture(64,256,(g,w,h)=>{for(let i=0;i<32;i++){const l=g.createLinearGradient(0,i*8,0,i*8+8);l.addColorStop(0,'#9aa3a6');l.addColorStop(.45,'#cfd6d8');l.addColorStop(1,'#6d7678');g.fillStyle=l;g.fillRect(0,i*8,w,8)}}),shut=new T.InstancedMesh(new T.PlaneGeometry(1,1).translate(0,-.5,0),new T.MeshStandardMaterial({map:steel,roughness:.5,metalness:.55,side:T.DoubleSide}),24);shut.count=0;shut.frustumCulled=false;shut.visible=false;shut.userData.preserve=true;scene.add(shut);let slots=[],down=0,want=0
 out.shutters=(l,on)=>{if(l)slots=l;want=on?1:0}
 out.closed=()=>down
 // ---- the sign of the mission -------------------------------------------------------------------------
 const M_=picture(128,128,(g,w)=>{g.beginPath();g.arc(64,64,54,0,7);g.fillStyle='#ffcf2e';g.fill();g.lineWidth=8;g.strokeStyle='#5a3a00';g.stroke();g.font='900 78px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#3a2400';g.fillText('M',64,69)}),sign=new T.Sprite(new T.SpriteMaterial({map:M_,depthWrite:false,fog:false}));sign.scale.setScalar(.85);sign.visible=false;const ring=new T.Mesh(new T.CylinderGeometry(1.1,1.1,1.0,40,1,true),new T.MeshBasicMaterial({color:0xffcf2e,transparent:true,opacity:.28,side:T.DoubleSide,depthWrite:false,fog:false}));ring.visible=false;scene.add(sign,ring)
 out.sign=(p,on=true)=>{sign.visible=ring.visible=!!p&&on;if(p){sign.userData.y=p.y+2.35;sign.position.set(p.x,p.y+2.35,p.z);ring.position.set(p.x,p.y+.35,p.z)}}
 out.tick=(dt,eye)=>{time.value+=dt;if(sign.visible){if(out.eye){const d=out.eye.distanceTo(sign.position);sign.material.opacity=min(1,max(0,(d-1.6)/2));ring.material.opacity=.24*min(1,max(0,(d-2.5)/3))}sign.position.y=sign.userData.y+.12*sin(time.value*2.4);ring.scale.setScalar(1+.05*sin(time.value*3))}
  if(down!==want){down+=Math.sign(want-down)*min(Math.abs(want-down),dt/2.2);shut.visible=down>.01;shut.count=slots.length;slots.forEach((p,i)=>shut.setMatrixAt(i,m4.compose(new V(p.x,p.y+p.h,p.z),q.setFromAxisAngle(Y,p.yaw),new V(p.w,max(.01,p.h*down),1))));shut.instanceMatrix.needsUpdate=true}}
 return out
}
