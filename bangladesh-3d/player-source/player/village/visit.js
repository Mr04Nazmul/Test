// He himself in the mosque. At the door he steps out of his sandals and puts
// them side by side, goes in, and from then on it is seen like a film: at the
// time of prayer he stands in the row and prays with the others, at any other
// time he sits down there. Then out again, into the sandals.
import * as T from 'three'
import {frame,strike,library} from '../school/poses.js'
import {folkPoses} from './poses.js'
import {sandals,ownFeet} from '../body/feet.js'
import {MOSQUES,SERMON,turn,dayOf,rakats,lasts,shelf} from './plan.js'
const V=T.Vector3,Q=T.Quaternion,Y=new V(0,1,0),{sin,cos,abs,min,max,hypot,atan2,PI,floor}=Math,near=(a,b)=>atan2(sin(a-b),cos(a-b)),ease=(x,a=0,b=1)=>{const k=min(1,max(0,(x-a)/(b-a)));return k*k*(3-2*k)},mix=(a,b,k)=>a+(b-a)*k
const PRAY=['qiyam','itidal','takbir','to-ruku','ruku','rise','to-sujud','sujud','to-jalsa','from-jalsa','up','up-jalsa','jalsa','tasleem','dua-sit','mat','mat-lap','shoes','rack']
const U=1.134,BACK=-.34,SHOES=5.6
// Where a sandal is while he takes it off: [aside, up, ahead, turned].
const sandal=(k,f)=>{const w=ease(f,.60,.78);return [k*mix(.098,.062,w)*U,.05*sin(PI*w),mix(.045,.17,w)*U,k*mix(.16,.02,w)]}
const shoes=({u,hipY,wave})=>({shoes:[56,SHOES,(h,f)=>{
 const L=ease(f,.05,.19),R=ease(f,.21,.35),q=ease(f,.38,.54)*(1-ease(f,.84,.98)),ahead=[mix(0,BACK,L)*u,mix(0,BACK,R)*u],z=(ahead[0]+ahead[1])/2
 const sway=-.055*sin(PI*ease(f,.02,.21))+.05*sin(PI*ease(f,.19,.37))
 h.hips(sway*u,mix(hipY,.43*u,q),z-.17*u*q);h.pelvis(.42*q);h.bend(.05+.62*q,.07+.86*q,.09+1.02*q,.26+.72*q,.40+.60*q)
 for(const s of [0,1]){const k=s?-1:1,a=s?R:L;h.step(s,[k*.085*u,h.sole+.10*u*sin(PI*a)+.03*u*q*(s?1:.2),ahead[s]],[mix(.12,.30,q),.2,1],.12*sin(PI*a)+.30*q*(s?1:.25),.16)
  const [x,y,zz]=sandal(k,f),w=ease(f,.48,.58)*(1-ease(f,.80,.90)),hang=[k*.205*u,mix(hipY-.13*u,.42*u,q),z+mix(.04,.10,q)*u],to=[x+k*.055*u,y+.095*u,zz-.055*u];h.lay(s,hang.map((v,i)=>mix(v,to[i],w)),[.8,-.3,-.8],[mix(.05,-.15,w),mix(-1,-.75,w),mix(.15,.75,w)],[mix(1,.6,w),mix(0,.6,w),.1],.4)}
},1],
 // On to the shelf with them, or off it, with the left hand.
 rack:[28,2.8,(h,f)=>{const k=ease(f,.06,.42)*(1-ease(f,.56,.96));h.hips(0,hipY-.012*u*k,-.05*u*k);h.pelvis(.20*k);h.bend(.04+.22*k,.05+.32*k,.07+.38*k,.12+.42*k,.16+.50*k);for(const s of [0,1])h.step(s,[(s?-1:1)*.085*u,h.sole,0],[.12,.1,1],0,.16)
  const S=[.205,hipY/u-.13,.05],to=[.075,.80,.44];h.hold(0,S.map((v,i)=>mix(v,to[i],k)*u),[mix(.8,1,k),mix(-.3,-.8,k),mix(-.8,-.5,k)]);h.hold(1,[-.205*u,hipY-(.13-.02*k)*u,(.05-.02*k)*u],[.8,-.3,-.8])},1]})
export function visits({scene,ph,s,cam,man,village,school,now,tell}){
 const human=man.rge,out={stage:null};if(!human?.poses)return {tick(){},film(){return false}}
 let lib=null,pair=null,joints,hips,play=null,here=null,rest=0,wish=0,w=0,clip='idle',phase=0,once=false,old=null,fade=1,pace=.5,clock=0,shot=null,wants=false,went=false
 const f0={},turned=[],was=new V(),t=()=>turn(now())
 // ---- what is on the screen: nothing but two dark bars, and a way out while he sits -----------
 const css=document.createElement('style');css.textContent='body.film #game,body.film .law,body.film .mount,body.film .ride,body.film #ui{opacity:0!important;pointer-events:none!important}body.film #game *{pointer-events:none!important}.film-bars{position:fixed;inset:0;z-index:60;pointer-events:none;opacity:0;transition:opacity .6s}.film-bars i{position:absolute;left:0;right:0;height:8.5%;background:#000}.film-bars i:first-child{top:0}.film-bars i:nth-child(2){bottom:0}.film-bars b{position:absolute;left:0;right:0;bottom:1.8%;text-align:center;color:#f4ead0;font:600 15px system-ui,sans-serif;transition:opacity .6s}.film-bars button{position:absolute;right:max(16px,env(safe-area-inset-right));bottom:11%;pointer-events:auto;min-height:42px;padding:7px 18px;border-radius:24px;border:1px solid #e6cc88;background:#132638cc;color:#fff;font:600 15px system-ui,sans-serif}.film-bars button[hidden]{display:none}body.film .film-bars{opacity:1}body:not(.film) .film-bars button{display:none}'
 const bars=document.createElement('div');bars.className='film-bars';bars.innerHTML='<i></i><i></i><b></b><button hidden>বের হোন</button>';document.head.append(css);document.body.append(bars)
 const words=bars.querySelector('b'),leave=bars.querySelector('button');leave.onclick=()=>{wants=true;leave.hidden=true}
 const caption=l=>{words.textContent=l}
 // ---- his poses ------------------------------------------------------------------------------
 function dress(){
  lib=human.poses((source,pack,o)=>library(source,pack,o),{adult:true,measure:U,pick:['idle',...PRAY],extra:h=>({...folkPoses(h),...shoes(h)})})
  joints=human.rig.joints;hips=human.bones.Hips;pair=sandals(human.bareFeet.mesh);scene.add(...pair);human.bareFeet.own=ownFeet(human.bareFeet.mesh)
 }
 function pose(c,o={}){if(c===clip&&!o.again)return;old=w>.02?{...frame(lib.clips[clip],phase,{})}:null;clip=c;phase=o.from||0;fade=0;pace=o.pace||.5}
 ph.visitPose=(h,dt)=>{
  w=T.MathUtils.clamp(w+(wish-w>0?dt:-dt)/.55,min(w,wish),max(w,wish));if(!lib||w<=0)return
  joints.forEach((j,i)=>(turned[i]??=new Q()).copy(j.quaternion));was.copy(hips.position)
  fade=min(1,fade+dt/pace);const k=fade*fade*(3-2*fade);strike(lib,joints,hips,frame(lib.clips[clip],phase,f0),old,k)
  const e=ease(w);if(e<1){joints.forEach((j,i)=>j.quaternion.copy(q1.copy(turned[i]).slerp(j.quaternion,e)));hips.position.lerpVectors(was,p1.copy(hips.position),e)}
  h.model.updateMatrixWorld(true)
 }
 const q1=new Q(),p1=new V()
 // ---- places ----------------------------------------------------------------------------------
 const inside=(m,p)=>{const dx=p.x-m.x,dz=p.z-m.z;return [dx*cos(m.a)-dz*sin(m.a),dx*sin(m.a)+dz*cos(m.a)]},at=(m,x,z,y)=>new V(m.x+x*cos(m.a)+z*sin(m.a),y,m.z-x*sin(m.a)+z*cos(m.a))
 const zone=m=>m.big?{w:8.2,back:-6.2,front:10.1,door:11.55,side:2.5}:{w:6.9,back:-8,front:4.55,door:6.0,side:.95}
 const within=(m,p,more=0)=>{const [x,z]=inside(m,p),q=zone(m);return abs(x)<q.w+more&&z>q.back-more&&z<q.front+more&&p.y>1.2&&p.y<m.floor+1.4}
 const calls=m=>village.live.find(l=>l.m===m)?.days.get(dayOf(school.day,now()))
 const ends=c=>c.jamaat+lasts(c.rakat,c.quick)
 const next=m=>calls(m)?.calls.find(c=>t()<ends(c)-9)
 // The place in the row that is his, after those who are coming.
 function seat(m,pray){
  const c=next(m),used=new Set(c?[...c.seats.values()].map(e=>e.p):[m.slots[0].p]);used.add(m.slots[0].p)
  const busy=village.people.filter(p=>p.par.m===m&&!p.hid&&p.leg?.k==='stay'&&p.px!==undefined)
  return m.slots.find(q=>!used.has(q.p)&&(pray||![...m.around,m.foot].some(a=>hypot(a[0]-q.p[0],a[1]-q.p[1])<.7)&&!busy.some(b=>hypot(b.px-q.p[0],b.pz-q.p[1])<.6)))||m.slots.at(-1)
 }
 // ---- going ----------------------------------------------------------------------------------
 const halt=yaw=>{s.meet={go:new V(),face:yaw??s.angle,visit:true}}
 function*wait(d){let k=0;while(k<d)k+=yield}
 function*face(yaw){halt(yaw);let k=0;while(abs(near(yaw,s.angle))>.07&&k<2.2)k+=yield}
 // Along the points, on his own feet; what stops him for long he passes through.
 function*walk(list,yaw,speed=1.2){
  const go=new V();s.meet={go,face:null,visit:true}
  for(const [i,p] of list.entries()){
   const end=i===list.length-1;let stuck=0,all=0
   for(;;){
    const dx=p.x-s.p.x,dz=p.z-s.p.z,d=hypot(dx,dz);if(d<(end?.05:.28))break
    const v=end?min(speed,max(.28,d*2.2)):speed;go.set(dx/d*v,0,dz/d*v);const x=s.p.x,z=s.p.z,dt=yield;all+=dt
    stuck=hypot(s.p.x-x,s.p.z-z)<.18*dt*v+.0005?stuck+dt:max(0,stuck-dt*2)
    if(stuck>.8||all>25){const k=min(d,v*dt);s.p.x+=dx/d*k;s.p.z+=dz/d*k;const f=ph.floor(p1.copy(s.p),.45,.9);if(f&&abs(f.y-s.p.y)<.45)s.p.y=f.y;if(within(here,s.p,-.6))s.p.y=here.floor;out.passed=(out.passed||0)+1;ph.place()}
   }
  }
  if(yaw!==undefined)yield*face(yaw);else halt()
 }
 // From the foot of the steps to before the shelves, and from there to his place.
 const place=(m,x)=>shelf(m,x>0?1:0)
 const toRack=(m,x)=>{const k=.12*Math.sign(x);return (m.big?[[k,10.9],[k,8.6],[k*4,7.55]]:[[k,5.3],[k,3.7],[k*3,3.2]]).map(([x,z])=>at(m,x,z,m.floor)).concat([at(m,place(m,x).x,m.racks.stand-(m.big?.16:0),m.floor)])}
 const path=(m,x,to)=>{const H=m.floor,k=Math.sign(x);return (m.big?[[k*.7,7.0],[k*.12,5.9]]:[[3.0*k,2.7]]).map(([x,z])=>at(m,x,z,H)).concat([at(m,to.x,min(m.aisle,to.z+3),H),new V(to.p[0],H,to.p[1])])}
 // ---- the sandals ------------------------------------------------------------------------------
 const stay=new V();let stayYaw=0
 function lay(f){for(const [i,o] of pair.entries()){const [x,y,z,a]=sandal(i?-1:1,f),c=cos(stayYaw),n=sin(stayYaw);o.position.set(stay.x+x*c+z*n,stay.y+y+.002,stay.z-x*n+z*c);o.rotation.y=stayYaw+a}}
 function off(l,r){human.bareFeet.set(l,r);if(pair){pair[0].visible=!!l;pair[1].visible=!!r}}
 // In his left hand, sole against sole, or on the shelf: `held` goes from 0, where
 // they lie, to 1, in the hand; `rest0` is where that is.
 let held=0,lying='ground';const hq=new Q(),gq=new Q(),hp=new V(),gp=new V(),e0=new T.Euler(0,0,0,'YXZ')
 function shelved(m,x){const e=place(m,x);for(const [i,o] of pair.entries()){const c=cos(e.yaw),n=sin(e.yaw),a=(i?-1:1)*.062;o.position.set(e.p[0]+a*c,e.p[2]+.002,e.p[1]-a*n);o.rotation.set(0,e.yaw,0)}}
 function carry(){
  if(!pair||held<=0||!pair[0].visible||!here)return
  if(lying==='ground')lay(min(phase,.80));else shelved(here,sideOf)
  human.model.updateMatrixWorld(true);const b=human.bones,a=b.LeftHand.getWorldPosition(hp),f=(b.LeftHandMiddle1||b.LeftHandIndex1||b.LeftHand).getWorldPosition(gp);a.lerp(f,1.05);const yaw=human.model.rotation.y
  for(const [i,o] of pair.entries()){const s=i?-1:1;hq.setFromEuler(e0.set(.42,s*.03,-s*PI/2)).premultiply(q1.setFromAxisAngle(Y,yaw));gp.set(a.x+cos(yaw)*s*-.004,a.y-.050,a.z-sin(yaw)*s*-.004);const k=ease(held);o.position.lerp(gp,k);o.quaternion.slerp(hq,k)}
 }
 function*shelve(m,x,down){
  cut('rack',m);yield*face(m.a+PI);pose('rack',{pace:.4});wish=1;phase=0;held=down?1:0;lying='shelf';if(!down)shelved(m,x)
  for(let f=0;f<1;){f=min(1,f+(yield)/2.8);phase=f;held=down?1-ease(f,.36,.50):ease(f,.44,.56);if(!held)shelved(m,x)}
  wish=0;yield*wait(.5)
 }
 function*undress(m,x){
  const q=zone(m),yaw=m.a+PI,p=at(m,x,q.door,s.p.y);cut('door',m);yield*walk([p],yaw,1.15);yield*wait(.35)
  stay.copy(s.p);stayYaw=s.angle;pose('shoes',{pace:.4});wish=1;phase=0;cut('shoes',m)
  lying='ground';for(let f=0;f<1;){f=min(1,f+(yield)/SHOES);phase=f;held=ease(f,.78,.88);if(!held)lay(f);off(f>.10,f>.26)}
  // He stands a step further back now.
  step(BACK*U);wish=0;yield*wait(.6)
 }
 function step(d){s.p.x+=sin(stayYaw)*d;s.p.z+=cos(stayYaw)*d;const f=ph.floor(p1.copy(s.p).setY(s.p.y+.4),.8,1.2);if(f)s.p.y=f.y;ph.place();clip='idle';phase=0;old=null;fade=1;w=0}
 function*wear(m){
  const b=BACK*U,p=new V(stay.x+sin(stayYaw)*b,stay.y,stay.z+cos(stayYaw)*b);cut('shoes',m);yield*walk([p],stayYaw,1);yield*wait(.25)
  // Exactly behind them, and the same movement the other way round.
  s.p.x=p.x;s.p.z=p.z;ph.place();const from=stay.clone();s.p.x=from.x;s.p.z=from.z;s.p.y=from.y;ph.place();w=wish=1;clip='shoes';phase=1;old=null;fade=1
  lying='ground';for(let f=1;f>0;){f=max(0,f-(yield)/SHOES);phase=f;held=ease(f,.78,.88);if(!held)lay(f);off(f>.10,f>.26)}
  held=0;off(0,0);wish=0;yield*wait(.6)
 }
 // ---- the pictures -------------------------------------------------------------------------------
 // Each is given in the mosque's own measures or round him; it drifts a little.
 const SHOTS={
  door:m=>({eye:[-sideOf*2.1,-2.3,1.25],look:[0,0,.95],turn:'m',fov:44,slow:.05}),
  shoes:m=>({eye:[-sideOf*1.55,-1.75,.62],look:[0,-.12,.36],turn:'m',fov:42,slow:.05}),
  rack:m=>({eye:[-sideOf*1.62,1.12,1.55],look:[0,-.22,.70],turn:'m',fov:52,slow:.04}),
  gallery:m=>({fix:m.big?[-sideOf*3.2,7.45,1.5]:[-sideOf*2.6,3.15,1.5],look:[0,0,1.0],fov:52}),
  follow:m=>({eye:[-sideOf*.8,2.9,1.7],look:[0,-.6,1.15],turn:'m',fov:50}),
  enter:m=>({fix:m.big?[sideOf*3.0,1.2,1.75]:[sideOf*2.2,-1.6,1.7],look:[0,0,1.1],fov:46}),
  // Round one who sits or prays: ahead of him is towards the front wall.
  front:()=>({eye:[1.25,-1.75,.95],look:[0,-.05,.55],turn:'m',fov:44,slow:.045}),
  low:()=>({eye:[-1.9,-.75,.50],look:[0,-.15,.55],turn:'m',fov:46,slow:.04}),
  behind:()=>({eye:[-1.5,2.5,1.75],look:[0,-1.1,.65],turn:'m',fov:52,slow:.05}),
  side:()=>({eye:[2.5,.45,1.35],look:[-.4,-.25,.70],turn:'m',fov:46,slow:.05}),
  leave:m=>({fix:m.big?[-sideOf*3.0,1.2,1.9]:[-sideOf*2.6,-3.2,1.8],look:[0,0,1.05],fov:50}),
  porch:m=>({fix:m.big?[-sideOf*3.6,12.6,1.2]:[-sideOf*2.8,7.6,1.2],look:[0,0,1.0],fov:48}),
  wide:m=>({fix:m.big?[-3.0,1.3,3.0]:[-5.2,2.2,2.55],look:[0,-.6,.6],fov:52}),
 }
 const SEATED=['front','behind','low','side'],hipsAt=()=>w>.5?hips.getWorldPosition(p2).y-s.p.y:.9,p2=new V()
 let sideOf=1,since=0,order=0;const eye=new V(),look=new V()
 function cut(name,m=here){shot={...SHOTS[name](m),name,m,fresh:true};since=0}
 const roll=(list,every)=>{if(since>every||!list.includes(shot?.name)){order=(order+1)%list.length;if(list[order]===shot?.name)order=(order+1)%list.length;cut(list[order])}}
 out.film=dt=>{
  if(!s.visit||!shot)return false
  carry();since+=dt;const m=shot.m,c=cos(m.a),n=sin(m.a),round=([x,z,y],k=1)=>p1.set(s.p.x+(x*c+z*n)*k,s.p.y+y,s.p.z+(-x*n+z*c)*k).clone()
  const tall=SEATED.includes(shot.name)?max(0,hipsAt()-.42):0,wider=1+.55*tall,L=round([shot.look[0],shot.look[1],shot.look[2]+.95*tall]);if(shot.fresh)look.copy(L);else look.lerp(L,1-Math.exp(-dt*5))
  const E=shot.fix?at(m,shot.fix[0],shot.fix[1],m.floor+shot.fix[2]-0):round([shot.eye[0],shot.eye[1],shot.eye[2]+.75*tall],(1-min(.22,(shot.slow||0)*since))*wider)
  // Nothing solid between them.
  const d=E.clone().sub(look),l=d.length();d.divideScalar(l);const hit=ph.cast(look,d,l+.15,undefined);if(hit&&hit.timeOfImpact>.35)E.copy(look).addScaledVector(d,max(.5,hit.timeOfImpact-.2))
  if(shot.fresh)eye.copy(E);else eye.lerp(E,1-Math.exp(-dt*4));shot.fresh=false
  cam.position.copy(eye);cam.up.set(0,1,0);cam.lookAt(look);cam.near=.06;cam.fov=shot.fov*(cam.aspect<1?1.35:1);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);man.root.visible=true;man.syncAppearance?.(s,0);return true
 }
 // ---- the whole of it --------------------------------------------------------------------------------
 const SIT=['front','behind','low','side'],ROW=['side','behind','front','wide','low']
 const speaker=m=>village.people.find(p=>p.par.m===m&&(p.leg?.sermon||p.leg?.recite))
 function*settle(m,q,yaw){yield*face(yaw);pose('up-jalsa',{pace:.3,from:1});wish=1;for(let k=0;k<1.7;){k+=yield;phase=max(0,1-k/1.6)}pose('jalsa',{pace:.35});yield*wait(.4)}
 function*rise(){if(clip!=='jalsa'){pose('jalsa',{pace:.8});yield*wait(.85)}pose('up-jalsa',{pace:.3});for(let k=0;k<1.7;){k+=yield;phase=min(1,k/1.6)}}
 // In the row with the others, by the same clock.
 function*pray(m,c){
  const list=rakats(c.rakat,c.quick),lag=.34;caption((c.jumuah?'জুমার':{dhuhr:'যোহরের',asr:'আসরের',maghrib:'মাগরিবের',isha:'এশার',fajr:'ফজরের'}[c.id])+' নামাজ')
  if(t()-c.jamaat-lag>2.4){pose('takbir',{pace:.35});for(let k=0;k<2.1;){k+=yield;phase=min(1,k/2.2)}}
  let last=-1,first=true
  for(;;){
   let u=t()-c.jamaat-lag,i=0;if(u<0){pose('qiyam',{pace:.4});phase+=(yield)/5.2;roll(ROW,8);continue}
   while(i<list.length&&u>=list[i][1]){u-=list[i][1];i++}
   if(i>=list.length)break
   const [name,d]=list[i],k=lib.clips[name];if(i!==last){pose(name,{pace:first&&i>1?.8:.24,again:true});last=i;first=false}
   phase=k.loop?u/k.dur:min(1,u/min(d,k.dur*1.15));if(u>4&&i>1)caption('');roll(ROW,8.5);yield
  }
  caption('')
 }
 function*visit(m,ready){
  const [x0]=inside(m,s.p),q=zone(m);sideOf=x0<0?-1:1;const x=sideOf*q.side;s.visit=true;here=m;wants=false;leave.hidden=true;s.first=false;s.strafe=false;s.use=s.using?'stop':null;document.body.classList.add('film');halt()
  if(ready){stay.copy(at(m,x,q.door,2));const f=ph.floor(stay.clone().setY(3.4),.5,3);if(f)stay.y=f.y;stayYaw=m.a+PI;held=0;lying='shelf';shelved(m,x);off(1,1)}
  else yield*undress(m,x)
  let c=next(m),soon=()=>{c=next(m);return !!c&&t()>c.jamaat-26},mine=seat(m,soon())
  const p=path(m,x,mine)
  if(ready)yield*walk([p.at(-1)],m.a+PI);else{cut('follow',m);yield*walk(toRack(m,x));yield*shelve(m,x,true);cut('gallery',m);yield*walk(p.slice(0,m.big?2:1));cut('enter',m);yield*walk(p.slice(m.big?2:1),m.a+PI)}
  let prayed=false
  for(;;){
   // Time to pray: in the row, and up.
   if(soon()){
    const own=seat(m,true);if(own!==mine&&(t()<c.jamaat||[...c.seats.values()].some(e=>e.p===mine.p))){if(w>.5){yield*rise();wish=0;yield*wait(.5)}mine=own;yield*walk([new V(own.p[0],m.floor,own.p[1])],m.a+PI)}
    leave.hidden=true
    if(t()<c.jamaat-7){if(w<.5)yield*settle(m,mine,m.a+PI);else pose('jalsa',{pace:.8});while(t()<c.jamaat-6){phase+=(yield)/5;roll(SIT,8)}}
    if(w>.5)yield*rise();else{pose('qiyam',{pace:.5});wish=1}
    yield*pray(m,c);prayed=true;break
   }
   if(w<.5)yield*settle(m,mine,m.a+PI)
   const talks=speaker(m),yaw=m.a+PI+(talks?T.MathUtils.clamp(near(atan2(talks.px-s.p.x,talks.pz-s.p.z),m.a+PI),-.35,.35):0);if(clip!=='jalsa')pose('jalsa',{pace:.9});if(s.meet)s.meet.face=yaw;if(leave.hidden&&since>2.5)leave.hidden=false
   phase+=(yield)/6;roll(SIT,10);if(wants)break
  }
  leave.hidden=true;caption('');yield*rise();wish=0;cut('leave',m);yield*wait(.6)
  const back=path(m,x,mine).reverse();yield*walk(back.slice(1,m.big?3:2));cut('gallery',m);yield*walk([...back.slice(m.big?3:2),at(m,place(m,x).x,m.racks.stand-(m.big?.16:0),m.floor)]);yield*shelve(m,x,false);cut('porch',m)
  yield*walk([...toRack(m,x).reverse().slice(1),at(m,x*1.35,q.door-.25,s.p.y),at(m,x*1.35,q.door+.75,s.p.y),at(m,x,q.door+.9,s.p.y)])
  yield*wear(m)
  // Away from the door, and he is his own master again.
  yield*walk([at(m,x,q.door+1.7,s.p.y)],m.a);end(m)
 }
 function end(m){off(0,0);wish=0;s.visit=null;s.meet=null;play=null;shot=null;leave.hidden=true;caption('');document.body.classList.remove('film');s.yaw=PI-s.angle;s.pitch=.2;rest=3;went=true}
 const calm=()=>!s.riding&&!s.boating&&!s.pushing&&!s.swim&&!s.fall&&!s.custody&&!s.jail&&!s.carry&&!s.vault&&!s.jumpStage&&!s.strike&&!s.action&&!s.seat&&!s.rest&&!s.meet&&s.ground&&!ph.police?.driving&&!(s.fight>0)&&!['chase','coming','held'].includes(ph.law?.state.stage)
 let begun=0
 out.tick=dt=>{
  clock+=dt;if(!village.ready||!(dt>0))return;begun+=dt;rest-=dt
  if(play){
   if(s.fall||s.custody||s.swim||s.riding){end(here);return}
   const r=play.next(dt);if(r.done)play=null;return
  }
  const m=MOSQUES.find(m=>hypot(m.x-s.p.x,m.z-s.p.z)<24);if(!m){went=false;return}
  if(!lib)try{dress()}catch(e){console.warn('No visit',e);village.errors.push(String(e));out.tick=()=>{};return}
  const on=within(m,s.p);if(went){if(!within(m,s.p,.4))went=false;return}
  if(on&&rest<=0&&begun>.6&&calm()){play=visit(m,inside(m,s.p)[1]<(m.big?6.4:2.6));play.next()}
 }
 Object.defineProperty(out,'state',{get:()=>({on:!!play,clip,phase,w,shot:shot?.name,seconds:t()})});out.leave=()=>{wants=true}
 return out
}
