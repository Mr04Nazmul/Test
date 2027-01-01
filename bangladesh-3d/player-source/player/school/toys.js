// The things the children play with, all made here. games.js says where each of
// them is; those of one kind are drawn together.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {things} from './games.js'
const {sin,cos,PI,min,max,hypot,sqrt}=Math,V=T.Vector3,Q=T.Quaternion,M=T.Matrix4
const lathe=(p,n=20)=>new T.LatheGeometry(p.map(([r,y])=>new T.Vector2(r,y)),n)
// One geometry from coloured pieces.
function join(list){
 return mergeGeometries(list.map(([g,c])=>{g=g.index?g.toNonIndexed():g;for(const k of Object.keys(g.attributes))if(!['position','normal'].includes(k))g.deleteAttribute(k)
  const n=g.attributes.position.count,a=new Float32Array(n*3),col=new T.Color();for(let i=0;i<n;i++){if(typeof c==='function')col.set(c(g.attributes.position.getX(i),g.attributes.position.getY(i),g.attributes.position.getZ(i)));else col.set(c);col.toArray(a,i*3)}g.setAttribute('color',new T.BufferAttribute(a,3));return g}))
}
// A thin sheet over a grid: f(u,v) gives the point.
function sheet(f,n,m,uv=false){
 const p=[],t=[],w=[];for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){p.push(...f(i/n,j/m));w.push(i/n,j/m)}
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*(m+1)+j,b=a+m+1;t.push(a,b,a+1,b,b+1,a+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(w,2));g.setIndex(t);g.computeVertexNormals();return g
}
function flatten(tris,color){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(tris.flat(2),3));g.computeVertexNormals();return [g,color]}
const canvas=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');f(x,c);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
const SHAPES={
 // Turned wood, painted in rings, grooves for the string, an iron nail below.
 top(){const y=.030,body=[[0,0],[.0035,0],[.0045,y-.004],[.007,y],[.011,y+.006],[.0105,y+.009],[.016,y+.013],[.0155,y+.016],[.022,y+.021],[.0215,y+.024],[.030,y+.031],[.037,y+.040],[.0395,y+.049],[.037,y+.058],[.028,y+.064],[.012,y+.067],[.0095,y+.070],[.0105,y+.078],[.006,y+.082],[0,y+.083]]
  return join([[lathe(body.map(([r,h])=>[r*1.15,h*1.15]),26),(x,h)=>{h/=1.15;return h<y-.002?'#8d9196':h<y+.027?'#d9a765':h<y+.036?'#f4efe2':h<y+.044?'#ffffff':h<y+.050?'#f3c843':h<y+.058?'#ffffff':h<y+.0655?'#f4efe2':'#e8433a'}]])},
 marble(){return join([[new T.SphereGeometry(.021,16,12),'#ffffff']])},
 ring(){return join([[new T.RingGeometry(.94,1,40).rotateX(-PI/2),'#cdbd9c']])},
 // An old cycle tyre and the stick that drives it.
 hoop(){return join([[new T.TorusGeometry(.285,.0165,8,40).rotateY(PI/2),'#26221f'],...Array.from({length:20},(_,i)=>[new T.BoxGeometry(.030,.006,.012).translate(0,.302,0).rotateX(i*PI/10),'#37312c'])])},
 stick(){return join([[new T.CylinderGeometry(.008,.010,1,7).translate(0,.5,0),'#a57a44']])},
 line(){return join([[new T.CylinderGeometry(.0035,.0035,1,3).translate(0,.5,0),'#f4f1e6']])},
 // The dry leaf of an areca palm: the sheath one sits in, pale inside, brown out.
 khol(){const f=(k,o)=>(u,v)=>{const a=(v-.5)*2,z=(u-.5)*1.15,end=sin(PI*(u*.88+.09))**.42,w=.27*end;return [w*a*(1-.10*a*a),.012+.155*Math.abs(a)**2.5*end+.11*max(0,u-.72)**1.3*3.2+o,z]};const out=sheet(f(1,0),20,12),inn=sheet(f(1,.010),20,12)
  return join([[out,(x,y,z)=>z>.35?'#8a6236':'#9d7443'],[inn,(x,y,z)=>Math.abs(x)>.19?'#b08a56':'#cfae78']])},
 stalk(){const leaf=[];for(let i=0;i<14;i++)for(const s of [-1,1]){const h=.55+i*.034;leaf.push([new T.BoxGeometry(.012,.30-.008*i,.002).translate(0,.13,0).rotateZ(-s*(1.0-.03*i)).rotateX(.25*sin(i*2.1)).translate(0,h,0),i%3?'#8a7a3c':'#a58a48'])}return join([[new T.CylinderGeometry(.010,.030,1.02,8).scale(1.3,1,.7).translate(0,.5,0),'#96733f'],...leaf])},
 // White and red paper with a green round in the middle, on two slips of bamboo.
 kite(){const p=(x,y)=>[x,y,.035*(1-(x*x+y*y)*2.2)-.03],W=.56,H=.46;const tri=[];const put=(a,b,c,col)=>tri.push(flatten([[p(...a),p(...b),p(...c)]],col))
  for(const [sx,sy] of [[1,1],[-1,1],[-1,-1],[1,-1]]){const c=(sx*sy>0)?'#ffffff':'#f6f2e6',mid=[sx*W/2,sy*H/2];put([0,0],[sx*W,0],mid,c);put([0,0],mid,[0,sy*H],c==='#ffffff'?'#f6f2e6':'#ffffff')}
  const disc=new T.CircleGeometry(.145,24).translate(0,0,.012);return join([...tri,[disc,'#2c8c5a'],[new T.CylinderGeometry(.005,.005,2*H,5).translate(0,0,-.004),'#b08d57'],[new T.TorusGeometry(W*1.16,.005,4,18,PI*.62).rotateZ(PI*.19).translate(0,-W*.93,-.004),'#b08d57']])},
 ribbon(){return join([[sheet((u,v)=>[(v-.5)*.055,-u*.17,.012*sin(u*PI)],4,1),'#ffffff']])},
 spool(){return join([[new T.CylinderGeometry(.045,.045,.13,16),'#e8e2cf'],[new T.CylinderGeometry(.062,.062,.012,16).translate(0,.07,0),'#9a5b2c'],[new T.CylinderGeometry(.062,.062,.012,16).translate(0,-.07,0),'#9a5b2c'],[new T.CylinderGeometry(.011,.011,.42,8),'#7c4a24']])},
 // Folded from a page: hull, the two flaps, and the peak between them.
 boat(){const L=.105,h=.052,w=.042,b=.018,A=[-L*.62,0,0],B=[L*.62,0,0],E=[-L,h,0],F=[L,h,0],P=[0,h*1.0,w],N=[0,h*1.0,-w],K=[0,h*2.05,0],a=[-L*.45,.002,b],c=[L*.45,.002,b],d=[-L*.45,.002,-b],e=[L*.45,.002,-b]
  return join([flatten([[E,a,P],[a,c,P],[c,F,P],[E,N,d],[d,N,e],[e,N,F],[E,d,a],[F,c,e],[a,d,e],[a,e,c]],'#f7f5ee'),flatten([[[-L*.52,h*.62,w*.35],[L*.52,h*.62,w*.35],K],[[L*.52,h*.62,-w*.35],[-L*.52,h*.62,-w*.35],K]],'#e9e6da')].map(([g,k])=>[g.rotateY(PI/2),k]))},
 mango(){const g=new T.SphereGeometry(.045,16,12),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.10*y/.045;p.setXYZ(i,x*k+.010*(y/.045)**2,y*1.38,z*.86*k)}g.computeVertexNormals();g.rotateX(PI)
  return join([[g,(x,y)=>y>.03?'#8fae3d':y<-.03?'#a9bf4e':'#7d9e35'],[new T.CylinderGeometry(.0028,.0035,.12,5).translate(0,.115,0),'#6d5a34']])},
 stone(){return join([[new T.IcosahedronGeometry(.028,0),'#8b7a66']])},
 jar(){return join([[lathe([[0,0],[.042,0],[.045,.01],[.045,.09],[.034,.105],[.034,.118],[.030,.118]],16),'#c9e3df'],[lathe([[.037,.112],[.037,.128],[0,.128]],16),'#b9a052']])},
 // Hurricane lamp: tank, burner, globe, the two side tubes and the bail.
 lamp(){const teal='#2f7f77',t=[[lathe([[0,0],[.075,0],[.080,.012],[.080,.045],[.055,.062],[.030,.066]],22),teal],[lathe([[.030,.066],[.034,.075],[.028,.088]],16),'#b48a3c'],[lathe([[.030,.23],[.040,.236],[.028,.262],[.034,.275],[0,.285]],18),teal],[new T.TorusGeometry(.085,.0035,5,20,PI).translate(0,.215,0),'#8c8c86']];for(const s of [-1,1])t.push([new T.CylinderGeometry(.006,.006,.21,7).translate(s*.066,.145,0),teal],[new T.CylinderGeometry(.005,.005,.045,6).rotateZ(PI/2).translate(s*.046,.248,0),teal]);return join(t)},
 globe(){return join([[lathe([[.026,.088],[.046,.125],[.048,.155],[.034,.205],[.030,.232]],18),'#ffca75'],[lathe([[0,.095],[.008,.103],[.006,.120],[0,.142]],8),'#fff6cf']])},
 // The set, its table and the aerial on a bamboo pole.
 tv(){const wood='#5a3620',leg='#6b4a2c',t=[[new T.BoxGeometry(.66,.47,.40).translate(0,.835,0),wood],[new T.BoxGeometry(.62,.43,.02).translate(0,.835,.20),'#2a211b'],[new T.CylinderGeometry(.022,.022,.03,14).rotateX(PI/2).translate(.245,.95,.215),'#c9c2ae'],[new T.CylinderGeometry(.022,.022,.03,14).rotateX(PI/2).translate(.245,.875,.215),'#c9c2ae'],[new T.CylinderGeometry(.13,.17,.14,14).rotateX(PI/2).translate(0,.835,-.25),'#1c1816'],[new T.BoxGeometry(1.0,.04,.56).translate(0,.57,0),leg]]
  for(const x of [-1,1]){for(const z of [-1,1])t.push([new T.BoxGeometry(.05,.55,.05).translate(x*.44,.275,z*.23),leg]);t.push([new T.BoxGeometry(.04,.05,.46).translate(x*.44,.20,0),leg]);t.push([new T.CylinderGeometry(.013,.013,.02,8).translate(x*.27,.59,.17),'#222222'])}
  for(let i=0;i<5;i++)t.push([new T.BoxGeometry(.055,.006,.004).translate(.245,.72+.022*i,.212),'#8f8672'])
  return join(t)},
 // The aerial on its bamboo, beside the house.
 mast(){const t=[]
  t.push([new T.CylinderGeometry(.020,.032,5.4,8).translate(0,2.7,0),'#a48a4e']);for(let i=0;i<7;i++)t.push([new T.CylinderGeometry(.034,.034,.018,8).translate(0,.4+i*.75,0),'#7e6838'])
  t.push([new T.CylinderGeometry(.008,.008,1.3,6).rotateX(PI/2).translate(0,5.25,0),'#b9bdbf']);for(let i=0;i<6;i++)t.push([new T.CylinderGeometry(.005,.005,.85-.09*i,5).rotateZ(PI/2).translate(0,5.25,-.57+.22*i),'#c6cacb'])
  return join(t)},
 drop(){return join([[new T.IcosahedronGeometry(.017,1),'#e4f3f4']])},
 slate(){const f='#9c6b38',t=[[new T.BoxGeometry(.30,.010,.20),'#1d2023']];for(const s of [-1,1])t.push([new T.BoxGeometry(.33,.018,.022).translate(0,0,s*.108),f],[new T.BoxGeometry(.022,.018,.238).translate(s*.158,0,0),f]);return join(t)},
 chalk(){return join([[new T.CylinderGeometry(.0055,.0065,.055,8).rotateZ(.9),'#ffffff']])},
}
const COUNT={top:12,marble:60,ring:8,hoop:14,stick:14,line:40,khol:4,stalk:4,kite:5,ribbon:45,spool:5,boat:26,mango:60,stone:5,jar:8,lamp:8,globe:8,tv:3,mast:4,drop:90,slate:6,chalk:6}
const GLOSS={marble:[.08,.0],drop:[.05,0],top:[.32,0],jar:[.12,0],mango:[.42,0],tv:[.5,0],lamp:[.35,.2]}
export function toys(draw){
 const parts={},ready=()=>{
  for(const [k,n] of Object.entries(COUNT)){const [roughness,metalness]=GLOSS[k]||[.78,0]
   const m=k==='globe'?new T.MeshBasicMaterial({vertexColors:true}):new T.MeshStandardMaterial({vertexColors:true,roughness,metalness,side:['khol','kite','ribbon','boat','jar'].includes(k)?T.DoubleSide:T.FrontSide,...(k==='jar'?{transparent:true,opacity:.45,depthWrite:false}:{})})
   if(['kite','ribbon'].includes(k)){m.emissive=new T.Color(0x3a3732)}
   parts[k]=draw.things(SHAPES[k](),m,n,!['line','ring','drop','globe','jar','marble','chalk','ribbon'].includes(k))}
  // Light, dust and rings on the water are pictures that fade out.
  const round=canvas(64,64,x=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.18,'rgba(255,255,255,.75)');g.addColorStop(.45,'rgba(255,255,255,.18)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64)})
  const plane=new T.PlaneGeometry(1,1);parts.glow=draw.things(plane,new T.MeshBasicMaterial({map:round,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}),190,false)
  parts.dust=draw.things(plane.clone(),new T.MeshLambertMaterial({map:round,color:0xc9b592,transparent:true,opacity:.34,depthWrite:false}),60,false)
  const wave=canvas(128,128,x=>{for(const [r,a] of [[58,.85],[44,.4]]){x.strokeStyle='rgba(255,255,255,'+a+')';x.lineWidth=3;x.filter='blur(1.5px)';x.beginPath();x.arc(64,64,r,0,7);x.stroke()}})
  parts.ripple=draw.things(new T.PlaneGeometry(2,2).rotateX(-PI/2),new T.MeshBasicMaterial({map:wave,transparent:true,blending:T.AdditiveBlending,depthWrite:false}),40,false)
  for(const k of ['glow','dust','ripple'])parts[k].o.renderOrder=6
  // The picture on the television and the word on the slates.
  screen=canvas(192,144,x=>x.fillRect(0,0,192,144));const face=sheet((u,v)=>{const a=(u-.5)*2,b=(v-.5)*2;return [a*.205,b*.165,.03*(1-a*a*.5-b*b*.5)]},12,10,true);parts.screen=draw.things(face,new T.MeshBasicMaterial({map:screen,side:T.DoubleSide}),2,false)
  word=canvas(384,256,x=>x.clearRect(0,0,384,256));parts.word=draw.things(new T.PlaneGeometry(.285,.19).rotateX(-PI/2),new T.MeshStandardMaterial({map:word,transparent:true,roughness:1,depthWrite:false}),6,false);made=true
 }
 let made=false,screen,word,drawn=-9,written=-1
 // A match in black and white, with the snow of a weak signal.
 function film(t){
  if(t-drawn<.09&&t>=drawn)return;drawn=t;const x=screen.image.getContext('2d'),W=192,H=144,g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#8d959b');g.addColorStop(.36,'#c5cbcd');g.addColorStop(.38,'#747c78');g.addColorStop(1,'#a3aaa5');x.fillStyle=g;x.fillRect(0,0,W,H)
  const pan=26*sin(t*.5);x.fillStyle='#4c5355';for(let i=0;i<60;i++)x.fillRect((i*17.3+pan*.4)%W,22+(i*7)%26+1.5*sin(t*6+i),4,5)
  x.strokeStyle='#eef2f0';x.lineWidth=2;x.beginPath();x.moveTo(96-pan,54);x.lineTo(70-pan*1.4,H);x.stroke();x.beginPath();x.ellipse(88-pan,96,34,15,0,0,7);x.stroke();x.strokeRect(150-pan,42,30,22)
  const bx=96+48*sin(t*.9)-pan*.4,by=92+24*sin(t*1.37);for(let i=0;i<9;i++){const X=96+(i-4)*21+15*sin(t*(.5+i*.07)+i)-pan+(bx-96)*.35,Y=68+(i*31)%60+8*sin(t*.7+i*2),k=.75+Y/220,s=sin(t*9+i);x.fillStyle=i%2?'#1f2426':'#f6f8f7';x.fillRect(X-3*k,Y-13*k,6*k,9*k);x.fillStyle=i%2?'#f6f8f7':'#2a3032';x.fillRect(X-3*k,Y-4*k,6*k,4*k);x.fillStyle='#50504c';x.fillRect(X-2*k-s*2,Y,2*k,7*k);x.fillRect(X+s*2,Y,2*k,7*k);x.beginPath();x.arc(X,Y-16*k,2.6*k,0,7);x.fill()}
  x.fillStyle='#ffffff';x.beginPath();x.arc(bx,by+10,2.6,0,7);x.fill()
  for(let i=0;i<420;i++){const v=Math.random()*255|0;x.fillStyle='rgba('+v+','+v+','+v+',.45)';x.fillRect(Math.random()*W,Math.random()*H,2.4,1.2)}x.fillStyle='rgba(255,255,255,.16)';x.fillRect(0,(t*42)%H,W,12);screen.needsUpdate=true
 }
 function chalk(f){ // বাংলাদেশ, from the left, as far as he has got
  const n=Math.floor(f*48);if(n===written)return;written=n;const x=word.image.getContext('2d');x.clearRect(0,0,384,256);x.save();x.beginPath();x.rect(0,0,384*min(1,.09+.86*n/40),256);x.clip();x.fillStyle='#eceae2';x.font='600 84px "Noto Sans Bengali","Hind Siliguri","Bangla Sangam MN","Kohinoor Bangla",system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('বাংলাদেশ',192,130,330)
  x.globalCompositeOperation='destination-out';for(let i=0;i<900;i++){x.globalAlpha=.55;x.fillRect((i*73.7)%384,60+(i*37.9)%140,1.6,1.6)}x.restore();x.globalAlpha=1;x.globalCompositeOperation='source-over';word.needsUpdate=true
 }
 const m=new M(),q=new Q(),r=new Q(),e=new T.Euler(0,0,0,'YXZ'),p=new V(),z=new V(),col=new T.Color(),d=new V(),UP=new V(0,1,0),AH=new V(0,0,1),white='#ffffff'
 let eye,facing=new Q()
 function put(kind,x,y,w,o={}){
  const b=parts[kind];if(!b||!(x===x&&y===y&&w===w))return;p.set(x,y,w);const s=o.s??1;z.setScalar(s)
  if(o.to){d.set(o.to[0]-x,o.to[1]-y,o.to[2]-w);const l=d.length();if(l<1e-4)return;q.setFromUnitVectors(UP,d.divideScalar(l));z.set(1,l,1)}
  else if(o.face){d.set(o.face[0]-x,o.face[1]-y,o.face[2]-w).normalize();m.lookAt(d,z.set(0,0,0),UP);q.setFromRotationMatrix(m).multiply(r.setFromAxisAngle(AH,o.spin||0));z.setScalar(s)}
  else if(kind==='glow'||kind==='dust')q.copy(facing)
  else if(o.lean!==undefined){d.set(cos(o.way),0,sin(o.way));q.setFromAxisAngle(d,o.lean).multiply(r.setFromAxisAngle(UP,o.yaw||0))}
  else q.setFromEuler(e.set(o.pitch||0,o.yaw||0,o.roll||0))
  if(o.fade!==undefined)col.setScalar(max(0,o.fade)*.5);else col.set(o.c||white)
  // The nail stays on the ground when the top leans.
  b.put(m.compose(p,q,z),col)
  if(kind==='lamp')parts.globe.put(m)
  if(kind==='tv'&&!o.off){film(now);m.multiply(new M().makeTranslation(-.075,.835,.213));parts.screen.put(m)}
 }
 let now=0
 return {get ready(){return made},make:ready,put,parts,
  begin(cam,clock){eye=cam.position;facing.copy(cam.quaternion);now=clock},
  // set: one game; `hand(set,i,side)` gives the place of a hand, or null if he is too far to be drawn.
  show(set,t,ground,hand,size,where){const c=set.at,far=hypot(c[0]-eye.x,c[1]-eye.z,eye.y-3);if(far>(set.kind==='kite'?240:set.kind==='fire'?80:62))return;things(set,t,ground,put,(i,s)=>hand(set,i,s),size,where)},
  // One who writes at home in the evening: slate, chalk and lamp on his table.
  lesson(x,y,w,yaw,k,f,held){chalk(f);const at=(l,h,a)=>[x+l*k*cos(yaw)+a*k*sin(yaw),y+h*k,w-l*k*sin(yaw)+a*k*cos(yaw)],a=at(0,.772,.37),b=at(0,.7793,.3677);put('slate',...a,{yaw:yaw+PI,pitch:.3});put('word',...b,{yaw:yaw+PI,pitch:.3})
   if(held)put('chalk',held.x,held.y-.03,held.z,{yaw});const l=at(.64,.787,.24);put('lamp',...l,{yaw,s:.9});put('glow',l[0],l[1]+.14,l[2],{s:.42+.015*sin(now*9),c:'#ff9a3c'})},
 }
}
