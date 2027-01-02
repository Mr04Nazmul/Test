// What follows when he has harmed enough people. One brawl brings nobody: only
// after eight different ones, or something grave, does somebody ring the
// station, and not every time; afterwards there is peace for some minutes. They go
// to where it happened, and whoever has gone from there is not found. At the station itself they come out on foot; else a car comes by road; two policemen get out, look for him,
// run after him, and lose him if he runs: only one who stands still or gives
// himself up is taken. Caught, he is handcuffed behind his back, led
// by the arm to the station if it is near, else to the car, put on the bench in its back, driven there,
// asked what he did and locked in the cell until his time is over or bail paid.
import {register} from './said.js'
import * as T from 'three'
import {reach,pos,setRot} from './body/reach.js'
import {patrol,YARD} from './patrol.js'
import {byRoad,offRoad,onRoad} from './school/plan.js'
import {wading,SWIM} from './wade.js'
const V=T.Vector3,Q=T.Quaternion,Y=new V(0,1,0),{sin,cos,hypot,atan2,abs,min,max,PI,floor,ceil}=Math
const diff=(a,b)=>atan2(sin(a-b),cos(a-b)),pick=a=>a[floor(Math.random()*a.length)],ease=T.MathUtils.smoothstep
const bn=n=>String(n).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d])
const LINES={
 seen:['ওই যে! দাঁড়া!','এই, দাঁড়াও! পুলিশ!','থামো বলছি!'],
 chase:['পালাবি কই? দাঁড়া!','থাম! আর এক পা নড়বি না!','ওই, ধর ওরে!'],
 fight:['পুলিশের গায়ে হাত! এত সাহস!','এইবার তোর খবর আছে!'],
 grab:['হাত পিছে নে!','নড়বি না! হাত পিছে!'],
 cuffed:['চল, থানায় চল।','আর চালাকি করিস না। চল!'],
 walk:['সোজা হাঁট।','গাড়িতে ওঠ।','জলদি পা চালা।'],
 lost:['কই গেল?','এইদিকেই তো ছিল…','আশেপাশে খোঁজো!'],
 off:['পাওয়া গেল না, চলো থানায় যাই।','আবার পাইলে ছাড়ুম না।'],
 desk:['স্যার, এই লোক মারামারি করছে।','নাম লেখো। মারামারি, শান্তি ভঙ্গ… ঠিক আছে, হাজতে ঢুকাও।'],
 cell:['ভিতরে যা।','এইখানে বইসা ভাব কী করছস।'],
 jail:['চুপচাপ বইসা থাক।','কান্নাকাটি কইরা লাভ নাই।','আর মারামারি করবি?','রাতে রুটি পাবি।'],
 free:['যা, ছাড়া পাইলি। আর যেন না দেখি!','ভালো হইয়া যা। এইবার যা।'],
 theft:['ওই! ওই! থানার গাড়ি নিয়া যাইতেছে! ধর!','চোর! গাড়ি থেইকা নাম!'],
 keepoff:['এই, গাড়িতে হাত দিবি না!','ওই মিয়া, ওইটা পুলিশের গাড়ি!'],
 counter:['এই যে ভাই, এইপাশে আসছেন ক্যান? সামনে যান।','ওইপাশে যান! এইটা পুলিশের জায়গা।','শেষবার কইতেছি, বাইর হন!'],
 lean:['হাত ছাড়! ধরা দে!','ছাইড়া দিমু ভাবছস?','আয় এইদিকে!','খাড়া কইতাছি!'],
 duty:['কী সাহায্য করতে পারি?','জিডি করতে আসছেন?','থানায় ভিড় করবেন না ভাই।'],
}
// The cell, its door and the office, in the world.
const CELL={x:106.15,z:81.7},DOOR={x:105.92,z:84.75},DESK={x:102.35,z:84.45}
{const {desk,cell,...rest}=LINES;register(rest)}
export function law({scene,s,c,ph,man,people,bank,police,cam,ground,school}){
 const {mind}=people,walk=mind.walk,human=()=>man.rge
 const state={grip:0,heat:0,play:null,stage:null,car:null,men:[],lost:0,said:-9,clock:0,calls:0}
 const say=(a,l,t)=>mind.say(a,typeof l==='string'?l:pick(l),t)
 const foot=a=>{const p=a.body.translation();return {x:p.x,y:p.y-a.h/2,z:p.z}},far=(a,q=s.p)=>{const p=foot(a);return hypot(p.x-q.x,p.z-q.z)}
 // Whom he has beaten or run over lately, and what is worse than a brawl.
 const MANY=8,GRAVE=3,PEACE=300,hurt=new Map();state.grave=0;state.more=0;state.hurt=hurt
 state.calm=0
 const due=()=>state.clock>state.calm&&(hurt.size>=MANY||state.grave>=GRAVE)
 const level=()=>T.MathUtils.clamp((hurt.size>=MANY?1+(hurt.size>=12)+(hurt.size>=16):0)+(state.grave>0?1+floor(state.grave/3.4):0)+state.more,1,3)
 // ---- what is on the screen ----------------------------------------------------
 const ui=document.createElement('div');ui.className='law';ui.hidden=true
 ui.style.cssText='position:fixed;z-index:48;left:12px;top:78px;display:flex;flex-direction:column;align-items:flex-start;gap:5px;pointer-events:none;font-family:system-ui,sans-serif'
 const sign=document.createElement('div');sign.style.cssText='background:#1220388c;color:#ffe29d;padding:2px 8px;border-radius:10px;font-weight:600;font-size:11px;line-height:1.5;white-space:nowrap'
 const row=document.createElement('div');row.style.cssText='display:flex;gap:8px'
 ui.append(sign,row);document.body.append(ui)
 const dim=document.createElement('div');dim.style.cssText='position:fixed;inset:0;z-index:47;background:#05070a;opacity:0;pointer-events:none;transition:opacity .35s';document.body.append(dim)
 let shown='',list=[]
 function show(text,buttons=[]){
  const key=text+'|'+buttons.map(b=>b[0]).join('|');list=buttons
  if(key===shown)return;
  // Small, under his picture, out of the way of what is to be seen.
  if(text||buttons.length){const q=document.querySelector('#game .status')?.getBoundingClientRect();if(q?.width){ui.style.left=q.left+'px';ui.style.top=q.bottom+6+'px'}}
  const same=shown.split('|').slice(1).join('|')===buttons.map(b=>b[0]).join('|');shown=key;ui.hidden=!text&&!buttons.length;sign.textContent=text;sign.hidden=!text
  if(same&&row.children.length===buttons.length)return
  row.replaceChildren(...buttons.map(([label],i)=>{const b=document.createElement('button');b.textContent=label;b.style.cssText='pointer-events:auto;min-height:36px;font-size:13px;white-space:nowrap;padding:4px 13px;border-radius:18px;border:1px solid #e6cc88;background:#132638f2;color:#fff;font:600 15px system-ui,sans-serif';b.onclick=()=>{const f=list[i]?.[1];f?.()};return b}))
 }
 // ---- handcuffs, and hands held up ----------------------------------------------
 const steel=new T.MeshStandardMaterial({color:0xc6ccd0,roughness:.22,metalness:.9}),cuffs=new T.Group();cuffs.visible=false;scene.add(cuffs)
 const rings=[1,-1].map(()=>{const o=new T.Group(),r=new T.Mesh(new T.TorusGeometry(.036,.0052,8,28),steel);r.rotation.x=PI/2;const lock=new T.Mesh(new T.BoxGeometry(.022,.014,.012),steel);lock.position.set(0,0,-.040);o.add(r,lock);cuffs.add(o);return o})
 const links=Array.from({length:4},()=>{const o=new T.Mesh(new T.TorusGeometry(.0085,.0021,6,14),steel);cuffs.add(o);return o})
 cuffs.traverse(o=>{if(o.isMesh)o.castShadow=true})
 let cuffed=0,want=0,up=0,wantUp=0,behind=0
 // The right one first, then the left one to it.
 const taken=side=>side==='Right'?ease(cuffed,0,.42):ease(cuffed,.5,.93)
 ph.custodyPose=(h,dt)=>{
  cuffed=T.MathUtils.clamp(cuffed+Math.sign(want-cuffed)*dt/1.05,0,1);if(abs(want-cuffed)<dt/1.05)cuffed=want
  up=T.MathUtils.damp(up,wantUp,6,dt)
  const b=h.bones,q=h.model.quaternion,l=(x,y,z)=>new V(x,y,z).applyQuaternion(q)
  // He pulls and twists for a moment when they lay hands on him.
  if(state.pull>0){state.pull=max(0,state.pull-dt);const w=ease(state.pull,0,.5)*ease(.8-state.pull,0,.12),t=state.pull*9.5;b.Spine.rotateX(.10*w);b.Spine1.rotateY(.17*w*sin(t));b.Spine2.rotateY(.13*w*sin(t+.5));b.Spine2.rotateZ(.06*w*sin(t*.7));b.Head.rotateY(-.24*w*sin(t+.3));h.model.updateMatrixWorld(true)}
  if(up>.01&&cuffed<1){
   for(const [side,k] of [['Left',1],['Right',-1]]){const w=up*(1-taken(side));const goal=pos(b[side+'Arm']).add(l(k*.17,.36,.10));reach(b[side+'Arm'],b[side+'ForeArm'],b[side+'Hand'],goal,l(k,-.35,-.1),w)}
   h.model.updateMatrixWorld(true)
  }
  cuffs.visible=cuffed>.44&&h.group.visible&&s.fall<=0;rings[0].visible=cuffed>.95;for(const o of links)o.visible=cuffed>.95
  if(cuffed<.01)return
  // Both wrists together over the small of the back, the elbows out behind.
  const hips=pos(b.Hips),sat=s.seated?1:0
  for(const [side,k] of [['Left',1],['Right',-1]]){
   const w=taken(side);if(w<.01)continue
   const goal=hips.clone().add(l(k*.058,.075+.03*sat,-.195)),hand=b[side+'Hand']
   // On the way there the hands go round the body, not through it.
   const now=pos(hand),mid=hips.clone().add(l(k*.33,.05,-.10)),u=w
   const way=now.multiplyScalar((1-u)**2).addScaledVector(mid,2*u*(1-u)).addScaledVector(goal,u*u)
   reach(b[side+'Arm'],b[side+'ForeArm'],hand,way,l(k*1,-.05,-.75))
   b[side+'ForeArm'].updateMatrixWorld(true)
   // Backs of the hands to each other, the fingers down and slack.
   const down=l(-k*.30,-.93,-.12).normalize(),palm=l(-k*.25,.05,-1).projectOnPlane(down).normalize(),turn=h.acting.hands[side].turn({point:null,fingers:down,palm})
   setRot(hand,hand.getWorldQuaternion(new Q()).slerp(turn,w));h.acting.hands[side].close?.(.32,w)
  }
  h.model.updateMatrixWorld(true)
  if(cuffs.visible){
   const p=['Left','Right'].map(n=>{const hand=pos(b[n+'Hand']),arm=pos(b[n+'ForeArm']),axis=hand.clone().sub(arm).normalize();return {at:hand.addScaledVector(axis,-.012),axis}})
   p.forEach(({at,axis},i)=>{const to=p[1-i].at.clone().sub(at).projectOnPlane(axis).normalize(),z=to.negate();rings[i].position.copy(at);rings[i].quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(axis.clone().cross(z),axis,z))})
   links.forEach((o,i)=>{o.position.lerpVectors(p[0].at,p[1].at,.36+i*.093);o.position.y-=.006*sin(PI*(i+.5)/4);o.quaternion.copy(q).multiply(new Q().setFromEuler(new T.Euler(i%2?PI/2:0,0,0)))})
  }
 }
 // ---- policemen on seats --------------------------------------------------------
 const pose=[]
 // Into a car and out of it on their own legs. Marks are [part of the way, out
 // from the middle of the car, up, forward]; the foot next to the car goes in
 // over the sill while the other one stands on the running board.
 const mark=(list,u)=>{let i=0;while(i<list.length-2&&u>list[i+1][0])i++;const a=list[i],b=list[i+1],w=ease(u,a[0],b[0]);return [1,2,3].map(j=>a[j]+(b[j]-a[j])*w)}
 const FRONT={time:.85,hips:[[0,1.40,.93,-.14],[.26,1.26,.95,-.10],[.50,.98,1.12,-.08],[.72,.62,1.10,-.17],[1,.401,1.04,-.24]],
  outer:[[0,1.52,.09,-.10],[.14,1.52,.09,-.10],[.24,1.16,.56,-.02],[.32,.95,.56,0],[.68,.95,.56,0],[.84,.76,.95,.20],[1,.52,.76,.36]],
  inner:[[0,1.32,.09,-.14],[.34,1.32,.09,-.14],[.48,1.02,.66,.02],[.60,.62,.92,.22],[.76,.30,.76,.36],[1,.28,.76,.36]],
  hold:{outer:[.88,1.52,.36],inner:[.42,1.32,.34]}}
 // Up the two steps at the back, bent under the hoops, and round onto the bench.
 const REAR={time:1.35,rear:true,hips:[[0,.12,.93,-4.35],[.22,.12,1.02,-3.95],[.44,.10,1.34,-3.40],[.64,.08,1.52,-2.86],[.82,.22,1.42,-2.58],[1,.57,1.195,-2.52]],
  outer:[[0,.24,.09,-4.32],[.08,.24,.09,-4.32],[.22,.22,.45,-3.78],[.40,.22,.45,-3.78],[.56,.18,.86,-2.95],[.80,.14,.84,-2.72],[1,.16,.79,-2.64]],
  inner:[[0,.02,.09,-4.32],[.24,.02,.09,-4.32],[.40,.02,.68,-3.42],[.56,.02,.68,-3.42],[.72,.06,.86,-2.66],[1,.16,.79,-2.40]],hold:{outer:[.82,1.62,-2.95],inner:[-.4,1.4,-2.9]}}
 function climb(a,c,u){
  const car=state.car.ai,{plan,k}=c,b=a.rig.bones,m=a.model,at=v=>car.local(k*v[0],v[1],v[2])
  const spine=sin(PI*min(1,u*1.05))*.86;b.Spine.rotateX(spine*.45);b.Spine1.rotateX(spine*.35);b.Head.rotateX(-spine*.35);m.updateMatrixWorld(true)
  m.position.add(at(mark(plan.hips,u)).sub(pos(b.Hips)));m.updateMatrixWorld(true)
  const q=car.q,l=(x,y,z)=>new V(k*x,y,z).applyQuaternion(q),outer=k>0?'Left':'Right',inner=k>0?'Right':'Left'
  for(const [side,list,n] of [[outer,plan.outer,1],[inner,plan.inner,-1]]){reach(b[side+'UpLeg'],b[side+'Leg'],b[side+'Foot'],at(mark(list,u)),l(n*.15,.45,1))}
  const w=ease(u,.06,.24)*(1-ease(u,.74,.94))
  if(w>.01)for(const [side,g,n] of [[outer,plan.hold.outer,1],[inner,plan.hold.inner,-1]]){const goal=at(g);if(goal.distanceTo(pos(b[side+'Arm']))<.78)reach(b[side+'Arm'],b[side+'ForeArm'],b[side+'Hand'],goal,l(n*.6,-1,-.3),w)}
  m.updateMatrixWorld(true)
 }
 // One who sits in a room, not in a car, is as solid there as on his feet.
 function sitting(a,where,solid=false){
  a.solid=solid
  // `where` gives the seat now: the hips, the way it faces, and its hands.
  let t=Math.random()*3,first=true;a.climb=null
  a.aboard=(a,dt)=>{
   t+=dt;const {p,q,hands,feet}=where(),{rig,model}=a
   if(solid){const o=a.body.translation();if(!a.body.isEnabled())a.body.setEnabled(true);if(hypot(o.x-p.x,o.z-p.z)>.02||abs(o.y-p.y-.30)>.02)a.body.setTranslation({x:p.x,y:p.y+.30,z:p.z},true)}
   if(first){first=false;a.slide=null;if(where.way&&hypot(model.position.x-p.x,model.position.z-p.z)<3.4){a.blend?.start(.55);a.climb={...where.way,t:0,dir:1,turn:model.quaternion.clone()}}else if(model.position.distanceTo(p)<4){a.blend?.start(.7);a.slide={was:model.position.clone(),turn:model.quaternion.clone(),t:0}}}
   rig.sample('Bench',2.4+1.2*(.5+.5*sin(t*.4)),pose);rig.joints.forEach((b,i)=>b.quaternion.copy(pose[i]))
   model.quaternion.copy(q);model.position.copy(p);model.updateMatrixWorld(true)
   const back=.30;rig.bones.Spine.rotateX(-back*.5);rig.bones.Spine1.rotateX(-back*.3);rig.bones.Head.rotateX(back*.3+.04*sin(t*.7));rig.bones.Head.rotateY(.25*sin(t*.31));model.updateMatrixWorld(true)
   model.position.add(p.clone().sub(pos(rig.bones.Hips)));model.updateMatrixWorld(true)
   const l=(x,y,z)=>new V(x,y,z).applyQuaternion(q)
   for(const [side,k] of [['Left',1],['Right',-1]]){
    const b=rig.bones;if(feet){const goal=p.clone().add(l(k*.12,feet[0],feet[1]));reach(b[side+'UpLeg'],b[side+'Leg'],b[side+'Foot'],goal,l(k*.2,.5,1))}
    const g=hands?.[side]||pos(b[side+'Leg']).lerp(pos(b[side+'UpLeg']),.25).add(l(0,.10,0));reach(b[side+'Arm'],b[side+'ForeArm'],b[side+'Hand'],g,l(k*.8,-1,-.4))
   }
   const way=a.climb
   if(way){way.t=min(way.plan.time,way.t+dt);const e=way.t/way.plan.time,u=way.dir>0?e:1-e;
    if(way.dir>0)model.quaternion.copy(way.turn).slerp(way.plan.rear?state.car.ai.q:q,ease(u,0,.28)).slerp(q,way.plan.rear?ease(u,.66,1):1*ease(u,.1,.3));else model.quaternion.copy(q).slerp(way.turn,ease(e,way.plan.rear?.2:.45,way.plan.rear?.6:1))
    climb(a,way,u);if(e>=1&&way.dir>0)a.climb=null;a.blend?.apply(dt);model.updateMatrixWorld(true);return}
   const n=a.slide;if(n&&n.t<.8){n.t+=dt;const w=1-ease(n.t,0,.8);model.position.lerp(n.was,w);model.position.y+=.10*sin(PI*w);model.quaternion.slerp(n.turn,w)}
   a.blend?.apply(dt);model.updateMatrixWorld(true)
  }
  if(!solid)a.body?.setEnabled(false)
 }
 function rise(a,x,z,yaw){
  if(!a.aboard)return;a.aboard=null;if(!a.model)return
  const from=a.model.position.clone(),f=ph.floor(new V(x,s.p.y>1?max(1.6,s.p.y):2.1,z),1.2,3.2),y=(f?.y??ground(x,z))
  a.body.setEnabled(true);a.body.setTranslation({x,y:y+a.h/2+.03,z},true);a.blend?.start(.6);a.pose.settle?.();a.model.rotation.set(0,yaw,0);a.shift=from.sub(new V(x,y,z));a.nav={};a.vx=a.vz=a.vy=0
 }
 // ---- in the water ----------------------------------------------------------------
 const water=wading(ph,s,bank,d=>{if(d<30)c.a.play('wade')})
 const inWater=()=>s.swim||water.wet(s.p.x,s.p.y,s.p.z)
 // On the slope of a bank, where the map knows no way yet.
 const low=(a,p)=>a.wet||p.y-a.h/2<1.25&&bank(p.x,p.z)<7
 // Straight there, swimming or wading; round what holds him up.
 function straight(a,p,x,z,dt,pace,stop=.5){
  const k=a.task,dx=x-p.x,dz=z-p.z,l=hypot(dx,dz);if(l<stop)return null
  if(a.blocked>.3&&!(k.bend>0)){k.bend=.9;k.way=-(k.way||1);a.blocked=0;k.jams=(k.jams||0)+1}
  else if(!(a.blocked>0)&&!(k.bend>0))k.jams=max(0,(k.jams||0)-dt*.3)
  // Held up for good, under a bank too steep for him: out where he came in.
  if(k.jams>6&&a.shore){k.jams=0;const g=ph.floor(new V(a.shore.x,3,a.shore.z),.5,4);if(g){a.body.setTranslation({x:a.shore.x,y:g.y+a.h/2+.03,z:a.shore.z},true);a.vx=a.vz=a.vy=0;a.nav={}}}
  k.bend=max(0,(k.bend||0)-dt);const t=k.bend>0?1.25*k.way:0,u=dx*cos(t)+dz*sin(t),w=dz*cos(t)-dx*sin(t)
  return {face:false,go:true,dx:u/l,dz:w/l,free:true,pace:min(a.afloat?SWIM*(.82+.36*sin((a.stroke||0)*PI)):a.wet?min(pace,1.9):pace,.8+l*2)}
 }
 // ---- what a policeman does next ---------------------------------------------------
 function duty(a,p,range,dt,brawl){
  const k=a.task||{k:'stand'};a.wave=0
  // Those who have him in their hands do not shoulder him about, nor stand in the view.
  const own=!!s.custody&&state.men.includes(a);if(a.collider&&own!==!!a.close){a.close=own;if(own){a.groups=a.collider.collisionGroups();a.collider.setCollisionGroups(0x0002fffb)}else a.collider.setCollisionGroups(a.groups)}
  if(a.angry>0&&!s.custody&&range<3.4&&!s.fall)return brawl.tick(a,p,range,dt)
  a.guard=max(0,(a.guard||0)-dt*3)
  if(a.wet&&(a.afloat||a.depth>.8)&&k.k!=='chase'&&k.k!=='escort'&&a.shore){const m=straight(a,p,a.shore.x,a.shore.z,dt,2.4,.3);if(m)return m}
  // Lost to view, he is looked for where he was seen last, and round about there.
  if(k.k==='chase'&&state.hidden>1&&state.last_){
   const q=state.last_,l=hypot(q.x-p.x,q.z-p.z)
   if(!k.there){const m=low(a,p)?straight(a,p,q.x,q.z,dt,3):mind.go(a,p,q.x+(k.side||0),q.z,dt,3.3,1.2);if(m&&l>1.6&&(k.seek=(k.seek||0)+dt)<14)return m;k.there=true;k.goal=null}
   k.hunt=(k.hunt||0)+dt;if(!k.goal||hypot(k.goal.x-p.x,k.goal.z-p.z)<1||k.hunt>k.next){k.goal=walk.refuge(foot(a),{x:q.x+sin(k.hunt*9+a.h*50)*4,z:q.z+cos(k.hunt*7+a.h*50)*4},a.body,5,12);k.next=k.hunt+6}
   return (low(a,p)?straight(a,p,k.goal.x,k.goal.z,dt,2):mind.go(a,p,k.goal.x,k.goal.z,dt,2.8,.8))||{face:false,go:false,dx:0,dz:0,free:false}
  }
  if(k.k==='chase'){
   k.there=false;k.seek=0
   // Into the water after him, and out of it again.
   if(low(a,p)||inWater()||s.boating){
    // The map knows no way into the water: along it as long as it helps.
    k.direct=max(0,(k.direct||0)-dt)
    if(!low(a,p)&&!k.direct&&range>9&&!(range<60&&walk.sees(foot(a),s.p,a.body))){const m=mind.go(a,p,s.p.x,s.p.z,dt,4.8,.9,1.6);if(m?.go)return m;k.direct=4}
    if(range<1.02&&!s.boating)return {face:true,go:false,dx:0,dz:0,free:false}
    const m=straight(a,p,s.p.x,s.p.z,dt,state.fled>0?max(1.3,min(3.3,s.speed*.78)):4.6,.6);if(m)return m
    return {face:true,go:false,dx:0,dz:0,free:false}
   }
   const d=range
   // He tore himself loose: a moment to get after him again.
   // Heavy boots and a full stomach: whoever runs gets away from them.
   const winded=state.fled>0?max(1.3,min(3.3,s.speed*.78)):9
   if((k.balk=max(0,(k.balk||0)-dt))>0)return {face:true,go:false,dx:0,dz:0,free:false}
   k.run=(k.run||0)+(d>2?dt:-dt*2);if(k.run<0)k.run=0 // Out of breath after a while.
   // They run to where he will be, not to where he is; the second one farther
   // ahead, to cut him off. One who puts his hands up is walked up to.
   const lead=d>2.2&&!state.give?min(1.5,d/(a.rank?6:4.2)):0,side=k.side||0
   const x=s.p.x+(d>3?cos(s.angle)*side:0)+T.MathUtils.clamp(s.motionX||0,-5,5)*lead,z=s.p.z-(d>3?sin(s.angle)*side:0)+T.MathUtils.clamp(s.motionZ||0,-5,5)*lead
   if(d<1.02)return {face:true,go:false,dx:0,dz:0,free:false}
   // One lays hold of him; the other bars the way from a step off.
   if(d<1.8&&s.speed<1.2&&state.men.some(b=>b!==a&&b.model&&!b.fall&&b.task?.k==='chase'&&far(b)<d))return {face:true,go:false,dx:0,dz:0,free:false}
   const m=mind.go(a,p,x,z,dt,min(winded,state.give&&d<7?2.4:d>2?5-.2*(a.rank||0)-1.3*ease(k.run,8,26):2.9),.85,s.p.y);if(m){m.face=m.face||d<2.2;return m}
   return {face:true,go:false,dx:0,dz:0,free:false}
  }
  if(k.k==='go'){
   const m=!k.done&&(mind.go(a,p,k.x,k.z,dt,k.pace||1.5,k.stop||.22)||low(a,p)&&bank(k.x,k.z)>0&&straight(a,p,k.x,k.z,dt,k.pace||1.5,k.stop||.22));if(m){k.t=(k.t||0)+dt;return m}
   k.done=true;return {yaw:k.yaw,face:k.yaw===undefined,go:false,dx:0,dz:0,free:false}
  }
  // In front of him to one side, going round him and never through him.
  if(k.k==='post'){
   const now=atan2(p.x-s.p.x,p.z-s.p.z),g=now+T.MathUtils.clamp(diff(k.face+k.side*.75,now),-.55,.55),x=s.p.x+sin(g)*1.3,z=s.p.z+cos(g)*1.3,dx=x-p.x,dz=z-p.z,l=hypot(dx,dz)
   return {yaw:atan2(s.p.x-p.x,s.p.z-p.z),go:l>.10,dx,dz,free:true,pace:min(2,l*4)}
  }
  if(k.k==='escort'){
   // Half a step behind him, at his left, with a hand on his arm.
   // Something in his way there, a post or the corner of a car: behind him for a
   // while, where he has just walked himself.
   if(a.blocked>.12&&!(k.round>0))k.round=1.5;k.round=max(0,(k.round||0)-dt)
   const [u,w]=k.round?[0,-.66]:k.off||[.50,-.16],f=s.angle,x=s.p.x+cos(f)*u+sin(f)*w,z=s.p.z-sin(f)*u+cos(f)*w,dx=x-p.x,dz=z-p.z,l=hypot(dx,dz)
   // Held up somewhere for good, he is let through to him.
   k.late=l>1.2?(k.late||0)+dt:0
   // Too narrow for three abreast: the second one falls in behind.
   if(k.second&&(k.tight=l>.55?(k.tight||0)+dt:0)>.9){k.off=[-.15,-1.05];k.grip=k.second=null}
   if(k.late>3.2){k.late=0;a.nav={};for(const [e,g] of [[u,w],[-u,w],[0,-.8],[.7,-.7],[-.7,-.7]]){const q={x:s.p.x+cos(f)*e+sin(f)*g,z:s.p.z-sin(f)*e+cos(f)*g},y=ph.floor(new V(q.x,s.p.y+.3,q.z),.6,2)?.y
    if(y!==undefined&&abs(y-s.p.y)<.7){const o=a.model.position.clone();a.body.setTranslation({x:q.x,y:y+a.h/2+.03,z:q.z},true);p.x=q.x;p.y=y+a.h/2+.03;p.z=q.z;a.shift=o.sub(new V(q.x,y,q.z));if(a.shift.length()>4)a.shift=null;a.vx=a.vz=a.vy=0;state.helped=(state.helped||0)+1;break}}}
   if(l>1.6){const m=low(a,p)||inWater()?straight(a,p,x,z,dt,4.2,.3):mind.go(a,p,x,z,dt,4.2,.3);if(m)return m}
   return {yaw:k.off&&!k.beside?atan2(s.p.x-p.x,s.p.z-p.z):f,go:l>.04,dx,dz,free:true,pace:min(3.6,l*6)}
  }
  if(k.k==='look'){const t=k.t=(k.t||0)+dt;if(!k.goal||hypot(k.goal.x-p.x,k.goal.z-p.z)<1||t>k.next){k.goal=walk.refuge(mind.foot(a,p),{x:p.x+sin(t*9)*3,z:p.z+cos(t*7)*3},a.body,5,11);k.next=t+6}
   return mind.go(a,p,k.goal.x,k.goal.z,dt,2.1,.8)||{face:false,go:false,dx:0,dz:0,free:false}}
  return {yaw:k.yaw,face:k.yaw===undefined,go:false,dx:0,dz:0,free:false}
 }
 // The hand on his arm, or both hands at his wrists.
 function hands(a){
  const k=a.task,h=human();a.hold=T.MathUtils.damp(a.hold||0,k?.grip?1:0,7,1/60);if(a.hold<.02||!a.rig||!h?.group.visible)return
  const b=a.rig.bones,q=a.model.quaternion,l=(x,y,z)=>new V(x,y,z).applyQuaternion(q),near=g=>g.distanceTo(pos(b.Spine2))<.95
  if(k?.grip==='search'){
   const u=k.u||0,left=u<.5,w=ease(u%.5,0,.10)*(1-ease(u%.5,.40,.5)),down=ease(u%.5,.08,.42),n=left?1:-1
   const from=pos(h.bones.Spine2).add(l(n*.19,-.06,.02)),to=pos(h.bones[(left?'Left':'Right')+'UpLeg']).add(l(n*.10,-.22,.04)),g=pos(h.bones[(left?'Left':'Right')+'Hand']).add(l(n*.02,.03,-.05)).lerp(from.lerp(to,down),w)
   if(near(g))reach(b[(left?'Left':'Right')+'Arm'],b[(left?'Left':'Right')+'ForeArm'],b[(left?'Left':'Right')+'Hand'],g,l(n*.7,-1,-.2),a.hold)
   const o=left?'Right':'Left',m=pos(h.bones[o+'Hand']).add(l(-n*.02,.03,-.05));if(near(m))reach(b[o+'Arm'],b[o+'ForeArm'],b[o+'Hand'],m,l(-n*.7,-1,-.2),a.hold)
  }else if(a.grip==='wrists'||k?.grip==='wrists'){for(const [side,n] of [['Left',1],['Right',-1]]){
   // While he takes the right wrist back, the other hand keeps him by the arm.
   const hold=side==='Left'?1-ease(cuffed,.40,.52):0,g=pos(h.bones[side+'Hand']).add(l(n*.02,.02,-.05)).lerp(pos(h.bones.LeftArm).lerp(pos(h.bones.LeftForeArm),.55).add(l(.05,0,-.05)),hold);if(near(g))reach(b[side+'Arm'],b[side+'ForeArm'],b[side+'Hand'],g,l(n*.7,-1,-.2),a.hold)}}
  else{
   // The one at his left has his left arm in the right hand, the one at his right the other.
   const [his,own,n]=k?.grip==='right'||!k?.grip&&a.held==='right'?['Right','Left',-1]:['Left','Right',1];if(k?.grip)a.held=k.grip
   const g=pos(h.bones[his+'ForeArm']).lerp(pos(h.bones[his+'Arm']),.34).add(l(n*.035,0,-.035));if(near(g))reach(b[own+'Arm'],b[own+'ForeArm'],b[own+'Hand'],g,l(-n*.7,-1,-.3),a.hold)
   for(const d of ['Index','Middle','Ring','Pinky'])for(let j=1;j<=3;j++)b[own+'Hand'+d+j]?.rotateX(.5*a.hold)
   return
  }
  for(const o of ['Left','Right'])for(const d of ['Index','Middle','Ring','Pinky'])for(let j=1;j<=3;j++)b[o+'Hand'+d+j]?.rotateX(.5*a.hold)
 }
 const officer=(id,x,z,more)=>people.officer(id,x,z,{duty,buoy:water.buoy,after:(a,dt)=>{water.pose(a,dt);hands(a)},progress:0,...more})
 // The two who are always at the station: at the desk, and at the gate.
 const desk=officer('desk',YARD.x,YARD.z-4.85,{name:'এসআই হাসান',rank:2,appearance:6,figure:'kabir',face:0,y:2.12,task:{k:'stand',yaw:0},facing:0})
 const guard=officer('guard',YARD.x-3.7,YARD.z+7.4,{name:'কনস্টেবল রফিক',appearance:6,figure:'rubel',h:1.72,face:0,y:2.06,task:{k:'stand',yaw:0},facing:0})
 // What the two at the station do when nothing else is asked of them: a round when
 // the post grows dull, tea or a bite when they need it, a rest against the wall.
 // Anything that happens calls them back at once.
 const pos0=a=>a.body.translation(),post=(still)=>still?{k:'stand',yaw:0}:{k:'go',x:YARD.x-3.7,z:YARD.z+7.4,yaw:0,pace:1.3}
 let off=3;const ROUND=[[3.7,7.4],[3.4,4.6],[3.7,7.4]]
 function breaks(){
  const F=ph.folk;if(!F)return
  for(const a of [guard,desk]){
   const w=a.model&&F.of(a);if(!w)continue;const busy=a.fall||a.angry>0||state.play||s.custody||state.stage
   // Somebody has been run over, two are at each other: the one at the gate goes there,
   // looks to it, writes down what people say, and comes back to his post.
   if(w.event&&!busy){const r=F.answer(w,{lying:false});if(r&&a===guard&&!/ignore|flee/.test(r.k)&&r.d<62&&r.e.kind!=='horn'){if(a.acting?.id)a.acting.stop();a.does=a.round=null;a.chored=0;a.chore='case';a.case={e:r.e,v:r.v,t:0};const b=r.e,u=atan2(pos0(a).x-b.x,pos0(a).z-b.z),at=walk.refuge?{x:b.x+1.5*sin(u),z:b.z+1.5*cos(u)}:b;a.task={k:'go',x:at.x,z:at.z,pace:2.7};police.gate(true);F.note('guard case',w);F.aim(w,'help',r.worth,b.kind)}}
   if(a.shuts&&!busy&&a.task?.done){a.shuts=false;police.gate(false)}
   if(a.chore==='case'){
    const c=a.case;c.t+=.5;if(busy||c.t>70){a.chore=a.case=null;if(!busy){a.task=post();a.shuts=true}continue}
    if(c.back){if(a.task.done||a.task.k!=='go'){a.chore=a.case=null;a.task=post(true);police.gate(false)}continue}
    if(a.task.done||c.t>34){c.there??=c.t;if(!c.did&&c.t-c.there>1.5){c.did=true;const o=c.e.who&&F.people.get(c.e.who);if(c.v&&!c.v.m){F.event('helped',c.v,{who:w.id})}if(o&&!o.m){o.anger*=.3;o.stress=min(1,o.stress+.2)}for(const q of F.around(c.e.x,c.e.z,9,x=>x!==w&&x.sort!=='child').slice(0,2))F.gossip(q.w,w,{again:1,most:2})}if(c.t-c.there>9){c.back=true;a.task={...post(),k:'go',pace:1.4}}}
    continue
   }
   if(a.chore){
    a.chored+=.5;if(busy){if(a.acting?.id===a.does)a.acting.stop();a.chore=a.round=null;continue}
    if(a.does){if(!a.acting.id){if(a.does==='eat')F.eat(w);else w.thirst=0;a.chore=a.does=null}}
    else if(a.round){if(a.task.done||a.chored>16){a.chored=0;if(!a.round.length){a.round=a.chore=null;w.bored*=.3}else{const [x,z]=a.round.shift();a.task={k:'go',x:YARD.x+x,z:YARD.z+z,yaw:0,pace:1.15}}}}
    else if(w.tired<.45||a.chored>40)a.chore=null
    continue
   }
   if(busy||a.acting?.id||far(a)<2.6||state.clock<(a.pausing??=12))continue
   const l=[{k:'eat',worth:F.weigh(w,'eat',.12+.74*w.hunger,{cost:20})},{k:'tea',worth:F.weigh(w,'tea',.84*w.thirst,{cost:10})},{k:'rest',worth:F.weigh(w,'rest',.24+.45*w.tired+.1*w.nature.lazy)}]
   if(a===guard)l.push({k:'round',worth:F.weigh(w,'round',.3+.42*w.bored)-(ph.sky?.raining()?.35:0)})
   const o=F.decide(l);a.pausing=state.clock+14;if(!o)continue;F.aim(w,o.k,o.worth);F.note('guard '+o.k,w);a.chored=0
   if(o.k==='eat'||o.k==='tea'){if(a===desk&&o.k==='eat'){F.pay(w,null,20,'food');F.eat(w);continue}if(a===desk){F.pay(w,null,10,'tea');w.thirst=0;continue}if(F.pay(w,null,o.k==='eat'?20:10,o.k)&&a.acting){a.acting.start(o.k);a.does=o.k;a.chore='stand'}}
   else if(o.k==='round'){a.chore='walk';a.round=ROUND.map(q=>[...q]);a.task={k:'stand',done:true,yaw:0}}
   else a.chore='rest'
  }
 }
 const deskSeat=()=>({p:new V(YARD.x,2.60,YARD.z-4.80),q:new Q(),feet:[-.44,.36],hands:{Left:new V(YARD.x+.20,3.13,YARD.z-4.33),Right:new V(YARD.x-.17,3.13,YARD.z-4.35)}})
 sitting(desk,deskSeat,true)
 // ---- the script ----------------------------------------------------------------------
 // Each part runs until it is done, a step at a time.
 const until=function*(f,most=1e9){let t=0;while(!f()&&t<most)t+=yield;return t<most}
 const rest=t=>until(()=>false,t)
 function*fade(f){state.dark=true;dim.style.opacity=1;yield*rest(.45);f();yield*rest(.12);dim.style.opacity=0;state.dark=false}
 function crew(){
  const car=state.car
  while(state.men.length<2){const i=state.men.length;state.men.push(officer('patrol-'+i+'-'+(state.calls),car.ai.at.x,car.ai.at.z,{far:true,name:i?'কনস্টেবল আলম':'এএসআই করিম',appearance:6,figure:i?'jamal':'shop1',h:i?1.72:1.70,rank:i?0:1,face:0}))}
  state.men.forEach((a,i)=>{if(!a.aboard)seatIn(a,i?1:-1)})
 }
 // Out of the door of the station, one after the other, and into the car.
 function*muster(car){
  for(const i of [0,1])state.men.push(officer('patrol-'+i+'-'+state.calls,YARD.x+(i?-.75:.55),YARD.z+(i?-1.9:-.55),{far:true,name:i?'কনস্টেবল আলম':'এএসআই করিম',appearance:6,figure:i?'jamal':'shop1',h:i?1.72:1.70,rank:i?0:1,face:0,y:2.1,facing:0,task:{k:'stand',yaw:0}}))
  yield*until(()=>state.men.every(a=>a.model),7);if(!state.men.every(a=>a.model))return
  say(state.men[0],police.driving||state.stolen?LINES.theft:'গাড়ি বাইর কর! জলদি!',2.6)
  // He may stand beside them: then they take him on foot.
  if(!wheels()&&hypot(s.p.x-YARD.x,s.p.z-YARD.z)<13&&!state.stolen)return
  car.ai||patrol(car,ph,{ground,ahead,around}).take()
  yield*both(getIn(state.men[0],-1),getIn(state.men[1],1))
  if(!state.men.every(a=>a.aboard))for(const [i,a] of state.men.entries())if(!a.aboard)seatIn(a,i?1:-1)
 }
 // In front: the driver at the wheel on the right, the other at his left.
 const wheel=()=>{const car=state.car.ai,r=.165;return n=>car.local(-.401+n*r,1.31,.205)}
 const via=(f,plan,k)=>Object.assign(f,{way:{plan,k}})
 const seatIn=(a,k)=>sitting(a,via(()=>{const car=state.car.ai;return {p:car.local(k*.401,1.04,-.24),q:car.q.clone(),feet:[-.30,.60],hands:k<0?{Left:car.local(-.401+.165,1.32,.20),Right:car.local(-.401-.165,1.32,.20)}:null}},FRONT,k))
 const inBack=a=>sitting(a,via(()=>{const car=state.car.ai;return {p:car.local(.57,1.195,-2.52),q:car.q.clone().multiply(new Q().setFromAxisAngle(Y,-PI/2)),feet:[-.40,.42]}},REAR,1))
 // The same way back; ends on his feet beside the car.
 function*climbOut(a,plan,k,yaw){
  if(!a.aboard||!a.model)return;a.climb={plan,k,t:0,dir:-1,turn:new Q().setFromAxisAngle(Y,yaw)};a.blend?.start(.3)
  yield*until(()=>!a.aboard||!a.climb||a.climb.t>=plan.time,plan.time+.4)
 }
 const beside=(k,z=-.12)=>state.car.ai.local(k*1.42,0,z)
 function*getOut(a,k){
  const car=state.car;car.want[k]=true;yield*rest(.16)
  const p=beside(k),yaw=car.ai.at.yaw+k*PI/3,fits=p=>ph.standing({x:p.x,y:car.ai.at.y+.05,z:p.z})&&ph.ways.free(p.x,p.z,ground(p.x,p.z))&&!ph.ways.pocket(p.x,p.z,car.ai.at.y,[...around(),box(car.ai.at.x,car.ai.at.z,car.ai.at.yaw)])
  if(fits(p)){yield*climbOut(a,FRONT,k,yaw);rise(a,p.x,p.z,yaw)}
  // A wall right beside the door: out wherever there is room.
  else{const q=[beside(k,-1.2),beside(k,.9),beside(-k),beside(-k,-1.2),car.ai.local(k*.5,0,-4.1),car.ai.local(k*.5,0,3.5)].find(fits)||beside(k,-1.2);rise(a,q.x,q.z,yaw)}
  yield*rest(.1);car.want[k]=false
 }
 // Two things at once.
 function*both(...g){let live=g.map(x=>[x,x.next()]);while(live.some(([,r])=>!r.done)){const dt=yield;live=live.map(([x,r])=>[x,r.done?r:x.next(dt)])}}
 function*getIn(a,k){
  if(!a.model||a.aboard)return
  const p=beside(k);a.task={k:'go',x:p.x,z:p.z,pace:3.8,yaw:state.car.ai.at.yaw};{const n=far(a,p);yield*until(()=>a.task.done||far(a,p)<.6||a.fall,1.4+n*.55)}
  state.car.want[k]=true;yield*rest(.2);seatIn(a,k);yield*rest(.85);state.car.want[k]=false;yield*rest(.1)
 }
 // What else stands about on wheels, for a car that has to get past it.
 function around(){
  const own=state.car?.car.body,list=[]
  ph.world.forEachRigidBody(b=>{if(b===own||b.handle===own?.handle||!b.userData?.vehicle||!b.isEnabled())return
   const p=b.translation(),f=new V(0,0,1).applyQuaternion(b.rotation()),l=hypot(f.x,f.z)||1,big=police.cars.some(a=>a.car.body.handle===b.handle),k=big?-.27:0
   if(p.y>-1)list.push([p.x+f.x*k,p.z+f.z*k,f.x/l,f.z/l,big?.95:.72,big?2.75:1.5])})
  return list
 }
 const box=(x,z,yaw)=>[x-sin(yaw)*.27,z-cos(yaw)*.27,sin(yaw),cos(yaw),1.08,2.85]
 // Standing like this, is there room behind it to put somebody in, and can he be
 // walked there? The place itself, behind the steps.
 const backOf=(x,z,yaw,l=4.65,u=0)=>({x:x-sin(yaw)*l+cos(yaw)*u,z:z-cos(yaw)*l-sin(yaw)*u})
 const open_=(x,z,yaw)=>{const y=ground(x,z);return [[3.5,0],[4.1,0],[4.65,0],[5.3,0],[4.65,.75],[4.65,-.75],[4.1,.6]].every(([l,u])=>{const p=backOf(x,z,yaw,l,u),g=ground(p.x,p.z);return abs(g-y)<.5&&ph.ways.free(p.x,p.z,g)})}
 // Where to put the car for that, looked for from where it stands: usually it
 // need not move at all. Gives the way there, or null.
 function berth(car){
  state.way=null;const a=car.ai,him={x:s.p.x,y:s.p.y,z:s.p.z},more=around(),tried=[]
  const goal=(x,z,yaw,g)=>{
   if(g>0&&!ph.ways.room(x,z,yaw,more))return false
   if(!open_(x,z,yaw)||tried.some(t=>hypot(t[0]-x,t[1]-z)<1.3&&abs(diff(t[2],yaw))<.4)||tried.length>9)return false
   const p=backOf(x,z,yaw);if(hypot(p.x-him.x,p.z-him.z)>26)return false
   return (function*(){const w=yield*ph.ways.walkable(him,{...p,y:ground(p.x,p.z)},[...more,box(x,z,yaw)]);if(w&&w.l<30+g){state.way=w.points;return true}tried.push([x,z,yaw]);return false})()
  }
  return ph.ways.run(ph.ways.steer(a.at,goal,{more:[...more,[him.x,him.z,0,1,1,1]],most:42,limit:7000}))
 }
 // Who is in front of the car: him, those of the village, those of the school.
 function ahead(at,v,shift,dir=1,near=0){
  let best=null;const fx=sin(at.yaw)*dir,fz=cos(at.yaw)*dir,look=near||5+v*1.6
  const test=(x,z,y,stop,wide=.35)=>{if(abs(y-at.y)>1.6)return;const dx=x-at.x,dz=z-at.z,f=dx*fx+dz*fz,l=(dx*fz-dz*fx)*dir;if(f>1.9&&f<look&&abs(l+shift)<1.12+wide&&(!best||f-2.55<best.d))best={d:f-2.55,stop}}
  if(!s.custody)test(s.p.x,s.p.z,s.p.y,true,.3)
  for(const a of people.residents)if(a.model&&!a.aboard&&!(s.custody&&state.men.includes(a))){
   // Somebody lying there is not driven over either.
   if(a.fall){const h=a.rig?.bones.Hips;if(h){const q=pos(h);test(q.x,q.z,at.y,true,.7)}continue}
   const p=a.body.translation();test(p.x,p.z,p.y-a.h/2,a.police,.2)
  }
  for(const p of ph.village?.people||[])if(p.dist<70&&!p.hid&&p.px===p.px&&p.px!==undefined&&!p.leg?.room)test(p.px,p.pz,p.ground??at.y,!!p.down,.25)
  for(const set of [school.people,school.ricks,school.strays])if(set)for(const p of set)if(p.dist<110&&p.px===p.px)test(p.px,p.pz,p.py??at.y,false,p.half>.4?.6:.25)
  return best
 }
 const free=()=>!state.play&&!s.custody&&!s.jail
 // The road from where the car is to him, ending beside the road nearest to him.
 function route(car,x,z,home=false){
  const a=car.ai,here=[a.at.x,a.at.z],inside=here[1]<YARD.gate+1&&abs(here[0]-YARD.x)<7.6&&here[1]>80
  const back=inside?null:outwards(a.at),from=back?.at(-1)||here,last=!home&&field?.way
  const way=byRoad(inside?[YARD.x,YARD.gate+4]:from,home?[YARD.x,YARD.gate+4]:last?last[0]:[x,z]);if(!way)return null
  const pts=way.map(p=>[p[0],p[1]]);if(inside)pts.unshift(here,...(here[0]>104?[[YARD.x+1.6,94]]:[]),[YARD.x,YARD.gate+.5])
  // A little to the left, as one drives here.
  const out=pts.map((p,i)=>{if(inside&&i<3)return p;const q=pts[min(pts.length-1,i+1)],o=pts[max(0,i-1)],dx=q[0]-o[0],dz=q[1]-o[1],l=hypot(dx,dz)||1,w=(way[min(way.length-1,max(0,i))]?.[2]||3),k=min(1.1,max(0,w/2-1.25));return [p[0]+dz/l*k,p[1]-dx/l*k]})
  if(back)out.unshift(here,...back)
  if(last){out.push(...last.slice(1));field.driven=last}
  if(home)out.push([YARD.x,YARD.gate+2.2],[YARD.x,YARD.gate-1.5],[YARD.x,YARD.z+3.6])
  return out
 }
 // The way over open ground from the road to him: as near as a car can get. It
 // is asked for as soon as they set out, and looked for bit by bit.
 let field=null
 function approach(){
  const x=s.p.x,z=s.p.z;if(field?.job)field.job.dead=true
  field={x,z,way:null,done:false}
  if(offRoad(x,z)<1.2){field.done=true;return}
  field.job=ph.ways.ask({x,y:s.p.y,z},null,{most:115,road:onRoad})
 }
 function reach_(){
  if(!field||field.done)return !!field
  if(!field.job.done)return false
  field.done=true;const w=field.job.way;field.job=null;if(!w)return true
  field.foot=w.points.filter(p=>!p.car).reverse()
  // From the road to him, but for the last few steps.
  const pts=w.points.filter(p=>p.car).map(p=>[p.x,p.z]).reverse();let cut=max(0,4.6-(w.change?hypot(w.change.x-field.x,w.change.z-field.z):0))
  while(pts.length>1&&cut>0){const a=pts.at(-1),b=pts.at(-2),l=hypot(a[0]-b[0],a[1]-b[1]);if(l>cut){const k=cut/l;pts[pts.length-1]=[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];break}cut-=l;pts.pop()}
  if(pts.length>1)field.way=pts
  return true
 }
 // The way back to the road from out there.
 function outwards(at){
  const w=field?.driven;if(!w||offRoad(at.x,at.z)<1)return null
  let k=0,d=1e9;w.forEach((p,i)=>{const l=hypot(p[0]-at.x,p[1]-at.z);if(l<d){d=l;k=i}})
  return w.slice(0,max(1,k)).reverse()
 }
 const length=p=>p.slice(1).reduce((n,q,i)=>n+hypot(q[0]-p[i][0],q[1]-p[i][1]),0)
 // Where they are going: to him if they can see him, else to where it happened.
 const seesHim=()=>{const o=state.scene,a=state.car?.ai;return !o||state.give||!!state.stolen&&police.driving||hypot(s.p.x-o.x,s.p.z-o.z)<28||!!a&&hypot(a.at.x-s.p.x,a.at.z-s.p.z)<30}
 const target=()=>seesHim()?s.p:state.scene
 function*driveTo(){
  const car=state.car,a=car.ai;let goal=null,t=0,away=0,first=true,all=0,tail=0
  for(;;){
   const {x,z}=target(),there=seesHim();all+=1/60
   // Whatever keeps them, they do not try for ever.
   if(all>75)return 'lost'
   if(!field||hypot(x-field.x,z-field.z)>9&&field.done&&t>1.5&&!(moving()&&t<4))approach()
   if(!reach_()&&!goal){t+=yield;if(t<6)continue}
   if(!goal||field.done&&field!==goal.field){
    const way=route(car,x,z);if(!way)return false
    goal={x,z,field};t=0;const long=length(way)
    // From far away it is on the way already: he sees it come round the corner.
    if(first&&long>130&&hypot(a.at.x-x,a.at.z-z)>95){
     // Somewhere on the way, over a hundred metres of road from him and out of his reach.
     let left=0,k=-1,p=null;for(let i=way.length-2;i>=0&&!p;i--){const [u,w]=[way[i+1],way[i]],l=hypot(w[0]-u[0],w[1]-u[1]);for(let e=max(0,112-left);e<l;e+=4){const q=[u[0]+(w[0]-u[0])*e/l,u[1]+(w[1]-u[1])*e/l];if(hypot(q[0]-x,q[1]-z)>62&&hypot(q[0]-s.p.x,q[1]-s.p.z)>62){p=q;k=i;break}}left+=l}
     if(p){way.splice(0,k+1,p);a.put(p[0],p[1],atan2(way[1][0]-p[0],way[1][1]-p[1]))}}
    first=false;a.follow(way,{speed:wheels()?14:18.5})
   }
   const d=hypot(a.at.x-s.p.x,a.at.z-s.p.z);if(d<95&&state.men.length<2)crew()
   if(!there&&(!a.busy||hypot(a.at.x-x,a.at.z-z)<7)){a.stop();return 'lost'}
   police.gate(a.at.z<YARD.gate+5&&abs(a.at.x-YARD.x)<8||police.gateOpen&&hypot(a.at.x-YARD.x,a.at.z-YARD.gate)<9)
   // He is on wheels himself: they stay behind him, and give up when he has
   // been out of sight for long.
   if(d<14)state.close=true
   const flees=fleeing();away=d>(state.close?48:110)&&t>1?away+1/60:max(0,away-1/30);if(flees)tail+=1/60
   if(flees&&(away>(state.close?4:12)||tail>28))return 'lost'
   if(flees&&!a.busy){if(d>7&&(goal.age=(goal.age||0)+1/60)>.5){field=null;goal=null;t=0;approach()}t+=yield;continue}
   if(!a.busy)return true
   if(d<6.2&&!a.turning&&!flees){a.stop();return true}
   if(d<16&&a.speed<.6&&a.blocked>2.5&&!flees){a.stop();return true}
   t+=yield
  }
 }
 // On something faster than a man's legs.
 const wheels=()=>s.riding?ph.transport?.cart:police.driving?police.seat.car?.car:null
 const moving=()=>{const w=wheels();return !!w&&abs(w.speed)>2.6}
 const fleeing=()=>!!wheels()&&!state.give&&(state.idle||0)<1.6
 // As far as this from the gate everything is done on foot: they come running, and
 // he is walked in. Nobody starts a car for that.
 const within=()=>abs(s.p.x-YARD.x)<=7.6&&s.p.z>79.5&&s.p.z<=YARD.gate-.6
 const NEAR=70,near_=()=>hypot(s.p.x-YARD.x,s.p.z-YARD.gate)<NEAR
 function*sally(){
  state.calls++;state.car=null;state.close=true;state.fled=0;state.idle=0
  yield*until(()=>state.men.every(a=>a.model),.1)
  for(const i of [0,1])state.men.push(officer('foot-'+i+'-'+state.calls,YARD.x+(i?-.75:.55),YARD.z+(i?-1.9:-.55),{far:true,name:i?'কনস্টেবল আলম':'এএসআই করিম',appearance:6,figure:i?'jamal':'shop1',h:i?1.72:1.70,rank:i?0:1,face:0,y:2.1,facing:0,task:{k:'stand',yaw:0}}))
  const men=state.men,off=()=>{for(const a of men)people.dismiss(a);state.men=[]}
  yield*until(()=>men.every(a=>a.model),12);if(!men.every(a=>a.model)){off();return 'car'}
  police.gate(true);say(men[0],LINES.seen,2.4);state.stage='chase'
  // Out through the gate first, once it is open: or they look for a way round it
  // while it is still shut, and stand behind the wall.
  if(!within()){
   for(const [i,a] of men.entries())a.task={k:'go',x:YARD.x+(i?-.9:.9),z:YARD.gate-1.4,pace:3.6,stop:.5}
   yield*until(()=>police.gateOpen||within(),4)
   for(const [i,a] of men.entries())a.task={k:'go',x:YARD.x+(i?-1:1),z:YARD.gate+2.6,pace:4.4,stop:.7}
   yield*until(()=>within()||men.every(a=>!a.model||a.fall||a.task.done||far(a)<4),6)
   for(const a of men)a.nav={}
  }
  for(;;){
   for(const [i,a] of men.entries())a.task={k:'chase',side:i?1.1:-1.1}
   const end=yield*chase(men)
   if(end==='caught')return yield*arrest(men)
   // Off on wheels: now they do need the car.
   if(end==='drive'){say(men[0],'গাড়ি বাইর কর! জলদি!',2.4);for(const a of men)a.task={k:'go',x:YARD.x,z:YARD.gate-1,pace:4};yield*until(()=>men.every(a=>!a.model||far(a)>30||a.task.done),14);off();return 'car'}
   break
  }
  c.tell('পুলিশ আপনাকে খুঁজে পায়নি');pardon();say(men[0],LINES.off)
  // Back to the station the way they came, and in.
  state.stage='leaving';for(const [i,a] of men.entries())a.task={k:'go',x:YARD.x+(i?-1:.6),z:YARD.z-1.2,pace:2,stop:.8}
  yield*until(()=>men.every(a=>!a.model||a.task.done||far(a)>45),120);off();if(hypot(s.p.x-YARD.x,s.p.z-YARD.gate)>5)police.gate(false);state.stage=null
 }
 // Not found: it is not forgotten, but they look for him no more.
 const pardon=()=>{state.calm=state.clock+PEACE;state.scene=null;state.heat*=.3;hurt.clear();state.grave=0;state.more=0;state.witness=null}
 function*pursuit(){
  state.stage='called';state.fled=0;state.tired=false;state.scene={x:s.p.x,y:s.p.y,z:s.p.z};yield*rest(1)
  // Here at their own door: they come out and run, no car is needed for that.
  if(!wheels()&&!state.stolen&&near_()){const end=yield*sally();if(end!=='car')return end}
  const car=police.cars.filter(a=>!a.civil&&!(police.driving&&police.seat.car===a)&&(!police.seat.car||police.seat.state==='out'||police.seat.car!==a)).sort((a,b)=>hypot(a.g.position.x-YARD.x,a.g.position.z-91)-hypot(b.g.position.x-YARD.x,b.g.position.z-91))[0]
  if(!car){state.stage=null;return}
  state.car=car;state.calls++;state.close=false;state.idle=0
  // Near the station he sees them run out to the car and get in.
  if(hypot(car.g.position.x-YARD.x,car.g.position.z-91)<9&&hypot(s.p.x-YARD.x,s.p.z-YARD.z)<70)yield*muster(car)
  if(s.custody)return
  car.ai||patrol(car,ph,{ground,ahead,around}).take();car.siren=true;state.stage='coming'
  field=null
  const [A,B]=[0,1];let hunt=0
  for(;;){
   {const way=yield*driveTo();if(way==='lost'||!way&&!state.men.length)break}
   if(state.men.length<2)crew()
   yield*until(()=>state.men.every(a=>a.model),30);if(!state.men.every(a=>a.model))break
   if(s.custody)break
   const men=state.men,out=men.every(a=>!a.aboard);men[B].task={k:'chase',side:1.1};men[A].task={k:'chase',side:-1.1}
   yield*until(()=>car.ai.speed<.5,3)
   if(!out)yield*both(getOut(men[A],-1),(function*(){yield*rest(.12);yield*getOut(men[B],1)})())
   // The way on foot is known already from looking for the way of the car.
   if(field?.foot?.length&&hypot(s.p.x-field.x,s.p.z-field.z)<4)for(const a of men)a.nav={way:field.foot.map(p=>({...p})),whole:true,rest:1,see:.3}
   state.stage='chase';say(men[A],LINES.seen,2.4)
   const end=yield*chase(men);if(end==='caught'){return yield*arrest(men)}
   if(end==='drive'&&hunt++<1){say(men[A],'গাড়িতে ওঠ! জলদি!');yield*both(getIn(men[A],-1),getIn(men[B],1));state.stage='coming';continue}
   // He is gone. They look about for a while and drive home.
   state.stage='search';for(const a of men)a.task={k:'look'};say(men[A],LINES.lost)
   let seen=false,t=0
   while(t<(state.tired?1.5:8)){t+=yield;if(state.fled<=0&&!state.tired&&men.some(a=>a.model&&far(a)<11&&walk.sees(foot(a),s.p,a.body))){seen=true;break}}
   if(seen){say(men[B],LINES.seen);for(const [i,a] of men.entries())a.task={k:'chase',side:i?1.1:-1.1};state.stage='chase';const end=yield*chase(men);if(end==='caught')return yield*arrest(men)}
   break
  }
  if(state.men[0]?.model)say(state.men[0],LINES.off)
  c.tell('পুলিশ আপনাকে খুঁজে পায়নি');pardon();yield*leave()
 }
 function*leave(){
  const {car,men}=state;state.stage='leaving';car.siren=false
  if(men.length)yield*both(...men.map((a,i)=>getIn(a,i?1:-1)))
  const way=route(car,0,0,true);if(way)car.ai.follow(way,{speed:10})
  yield*until(()=>{police.gate(hypot(car.ai.at.x-YARD.x,car.ai.at.z-YARD.gate)<16);return !car.ai.busy||hypot(car.ai.at.x-s.p.x,car.ai.at.z-s.p.z)>120},90)
  clear();state.stage=null
 }
 // The car back in its place, the crew off.
 function clear(){
  const {car,men}=state;for(const a of men)people.dismiss(a);state.men=[]
  if(car?.ai){const i=police.cars.indexOf(car);car.ai.put(i?107:102,i?92:91,0);car.ai.free();car.siren=false;car.want={};car.tailWant=0;state.car=null}
  if(hypot(s.p.x-YARD.x,s.p.z-YARD.gate)>5)police.gate(false)
 }
 // The ground is only there round the player. One who fell far behind has kept
 // running meanwhile: he comes on from where he would be by now.
 function nearer(a){
  const f=foot(a),way=atan2(f.x-s.p.x,f.z-s.p.z)
  for(const r of [58,48,38])for(const t of [0,.4,-.4,.8,-.8,1.3,-1.3]){
   const x=s.p.x+sin(way+t)*r,z=s.p.z+cos(way+t)*r,g=ph.floor(new V(x,s.p.y+.8,z),.3,3)
   if(!g||g.y<-.4||ph.world.intersectionWithShape({x,y:g.y+a.h/2+.12,z},{x:0,y:0,z:0,w:1},new ph.R.Capsule(a.h/2-.3,.3)))continue
   a.body.setTranslation({x,y:g.y+a.h/2+.03,z},true);a.vy=0;a.nav={};return
  }
 }
 // A shut door does not keep them out: not where he is behind it.
 function knock(a){const p=foot(a),f=far(a)<14&&ph.moving.find(f=>!f.open&&abs(f.door.y-p.y)<1.6&&hypot(f.door.x-p.x,f.door.z-p.z)<1.5);if(f){c.door(f);say(a,'দরজা খোল! পুলিশ!',2)}}
 // Runs until he is caught, has got away, or is off on wheels.
 ph.afield=()=>state.stage==='chase'||state.stage==='leaving'||state.spare.length?[...state.men,...state.spare].filter(a=>a.model&&!a.aboard&&far(a)>12).map(a=>new V().copy(a.body.translation())):[]
 // The one who has him, and the one nearest after that, take him along.
 const first=(men,a)=>men.sort((x,y)=>x===a?-1:y===a?1:(x.model?far(x):99)-(y.model?far(y):99))
 // More of them, from where he does not look.
 state.spare=[]
 function backup(men){
  for(const r of [30,26,22])for(const t of [0,.5,-.5,1,-1,1.5,-1.5]){
   const w=PI-s.yaw+PI+t,x=s.p.x+sin(w)*r,z=s.p.z+cos(w)*r,g=ph.floor(new V(x,s.p.y+1.5,z),.5,4.5)
   if(!g||g.y<.4||ph.world.intersectionWithShape({x,y:g.y+.98,z},{x:0,y:0,z:0,w:1},new ph.R.Capsule(.55,.3)))continue
   const i=men.length;men.push(officer('more-'+i+'-'+floor(state.clock*10),x,z,{far:true,name:'কনস্টেবল আলম',appearance:6,figure:i%2?'jamal':'rubel',h:1.71,rank:0,face:0,y:g.y+.05,facing:0,task:{k:'chase',side:i%2?2.2:-2.2}}));return
  }
 }
 // Two are enough for all the rest: the others walk off, and are gone.
 function relieve(men){
  for(const a of men.splice(2)){state.spare.push(a);a.angry=0;const w=atan2(a.model?foot(a).x-s.p.x:1,a.model?foot(a).z-s.p.z:0);a.task={k:'go',x:s.p.x+sin(w)*45,z:s.p.z+cos(w)*45,pace:2.2,stop:1};a.off=state.clock}
 }
 function*chase(men){try{return yield*chase_(men)}finally{state.grip=s.grabbed=0;state.hidden=0;relieve(men)}}
 function*chase_(men){
  state.grip=0;let near=0,gone=0,off=0,cry=0,water=0,met=false,t=0,run=0,cling=0
  state.hidden=0;state.calling=0;state.last_=null;for(const a of men)if(a.task)a.task.there=false
  for(;;){
   const dt=yield,up=men.filter(a=>a.model&&!a.fall),d=min(99,...up.map(a=>far(a)))
   if((cry-=dt)<0&&d<20&&up.length){cry=4.5+Math.random()*3;say(pick(up),men.some(a=>a.angry>0)?LINES.fight:LINES.chase,2.2)}
   for(const a of up)if(!a.wet&&(far(a)>88&&!(met&&state.hidden>0)||foot(a).y<-1.5))nearer(a)
   for(const a of up)knock(a)
   for(const a of men)if(a.task?.k!=='chase')a.task={k:'chase',side:men.indexOf(a)?1.1:-1.1}
   off=moving()&&d>9?off+dt:max(0,off-dt);if(off>2.2)return 'drive'
   if(s.boating||s.swim){water+=dt;if(water>4&&water%11<dt&&d<20&&up.length)say(up[0],['পানি থেইকা উঠ!','কতক্ষণ পানিতে থাকবি? উঠ!'])}
   // Until they have seen him they go where he was said to be.
   // After that only what they see counts. Out of their sight the stars flash and
   // they search round the place where he was seen last; long enough, and he is rid
   // of them, the longer the more he is wanted.
   t+=dt;if((gone-=dt)<=0){gone=.2;const on=up.some(a=>far(a)<7||far(a)<(s.short||s.stoop?17:26)&&walk.sees(foot(a),s.p,a.body));met||=on&&d<30
    state.seen=on||!met&&t<45&&d<90}
   if(state.seen){state.hidden=max(0,min(state.hidden,2)-dt*4);if(!state.hidden)state.last_={x:s.p.x,z:s.p.z}}else{state.hidden+=dt;state.last_??={x:s.p.x,z:s.p.z}}
   state.escape=[0,14,22,32][level()];if(state.hidden>state.escape){state.tired=true;return 'lost'}
   // Running from them in plain sight makes it worse, and more of them come.
   if(state.seen&&met&&!state.give)run+=dt;if(run>35&&state.more<2&&level()<3){run=0;state.more++}
   if(met&&level()>1&&men.length<1+level()&&!state.give&&t>(state.calling||0)){state.calling=t+7;backup(men)}
   if(!up.length){if((near-=dt)<-25)return 'lost';continue}
   // They take him only when he lets them: hands up, or standing there and
   // waiting for it. One who moves or fights tears himself loose.
   const willing=state.give||state.idle>3.2
   // Hands on him: the hold grows firmer as long as they stay close, with two of
   // them and when he is out of breath sooner. Getting clear, he shakes it off.
   {const on=foot_=>!s.riding&&!police.driving&&!s.boating&&!s.vault&&!s.jumpStage&&(s.ground||s.swim)&&abs(foot_.y-s.p.y)<.95
    const n=up.filter(b=>!(b.stun>45)&&!b.knock&&far(b)<(s.swim?1.6:1.42)&&on(foot(b))).length
    if(n&&!willing&&!(state.fled>0)&&s.speed<1.6){state.grip+=dt*(n>1?.44:.25)*(1.45-.7*min(1,(s.stamina??100)/100))*(s.speed>2.6?.5:1);if(state.grip>.12)s.stamina=max(0,(s.stamina??100)-dt*9)}
    else state.grip=max(0,state.grip-dt*(state.fled>0?3:.8));s.grabbed=n?min(1,state.grip):0}
   state.pinned=false
   // Holding on to the boat till he has to leave it.
   if(s.boating){const v=s.p.distanceTo(state.boat||s.p)/dt;state.boat=s.p.clone();cling=up.some(a=>far(a)<2.9)&&v<1.6?cling+dt:max(0,cling-dt);if(cling>(state.give?.6:2.2)&&ph.boats.mode==='pilot'){cling=0;say(up[0],LINES.lean,1.8);ph.boats.toggle()}}else state.boat=null
   // Up on a bench or a low wall he is within arm's reach a little farther off.
   for(const a of up)a.grab=far(a)<2.7&&s.speed<.6&&abs(foot(a).y-s.p.y)<1.45?(a.grab||0)+dt:0
   const a=up.find(a=>(far(a)<(s.swim?1.6:1.28)||a.grab>1.3)&&abs(foot(a).y-s.p.y)<(s.jumpStage?.6:1.45))||
    // High up on something where they cannot come: he is fetched down, if he has given up.
    ((state.give||state.idle>7)&&s.ground?up.find(a=>far(a)<2.1&&abs(foot(a).y-s.p.y)<3):null)
   if(!a){near=max(0,near-dt);continue}
   // Off the saddle or out of the car first.
   if(!willing&&state.grip<1){
    near=max(0,near-dt);if(police.driving||s.riding){state.pinned=abs(wheels()?.speed||0)<1;continue}
    state.pinned=state.idle>.35
    // They grab at him, and he pulls away.
    if(!s.fall&&!s.strike&&!s.boating&&!s.swim&&s.ground&&!s.vault&&!s.jumpStage&&far(a)<1.2&&state.idle<.5&&state.grip<.55&&(state.tug=(state.tug||0)+dt)>.55){
     state.tug=-1.6;const f=foot(a),l=far(a)||1;s.stumble={x:(s.p.x-f.x)/l,z:(s.p.z-f.z)/l,k:.12};c.a.play('cloth');say(a,LINES.lean,1.8);for(const b of up)if(far(b)<2)b.task.balk=1.25+Math.random()*.6}
    continue}
   if(police.driving){if(abs(police.seat.car.car.speed)<.6&&police.seat.ready)police.seat.leave();continue}
   if(s.riding){if(abs(ph.transport?.cart?.speed||0)<1.4)ph.transport.ride.toggle();continue}
   if(s.pushing&&ph.transport?.id==='tiller'){ph.transport.ride.toggle();continue}
   if(s.rest){if(s.rest==='down'&&s.seated)s.rest='up';continue}
   if(s.boating||s.vault||s.jumpStage||s.pushing||!s.ground&&!s.swim)continue
   if(s.fall>0){near=.5;continue}
   if(state.grip>=1){s.strike=null;first(men,a);return 'caught'}
   if(s.strike&&!state.give){near=max(0,near-dt);continue}
   near+=dt*(state.give?3:s.speed<2?1.7:.75)*(up.length>1&&up.every(b=>far(b)<1.6)?1.4:1)
   if(near>.55){first(men,a);return 'caught'}
  }
 }
 // ---- taken -----------------------------------------------------------------------------
 const halt=()=>{s.meet={go:new V(),face:s.angle,law:true}}
 // He is walked somewhere, not carried: along the ground, round what is there.
 function*lead(x,z,{pace=2.5,stop=.22,face=null,most=8+hypot(x-s.p.x,z-s.p.z)/pace*1.7,direct=false,way=null}={}){
  const n=state.leading={hard:true};if(way)Object.assign(n,{way:way.map(p=>({...p})),whole:true,rest:1,see:.3})
  state.snags=[]
  const go=new V(),been={t:0,x:s.p.x,z:s.p.z};let t=0,stuck=0,wait=0;s.meet={go,face:null,law:true}
  for(;;){
   const l=hypot(x-s.p.x,z-s.p.z);if(l<stop)break
   const q=direct?{x:(x-s.p.x)/l,z:(z-s.p.z)/l,l}:walk.toward(n,s.p,x,z,1/60,{self:ph.actor.body,stop})
   if(!q)break
   // He does not go without the one who holds him.
   const A=state.men.find(a=>a.model&&a.task?.k==='escort'&&a.task.grip),slack=!direct&&A&&far(A)>1.9&&wait<5;if(slack)wait+=1/60
   if(q.waiting)stuck=0
   // To and fro on one spot is no way to get there either.
   if((been.t+=1/60)>4){if(!slack&&!q.waiting&&hypot(s.p.x-been.x,s.p.z-been.z)<1.1)stuck=9;been.t=0;been.x=s.p.x;been.z=s.p.z}
   go.set(q.x,0,q.z).multiplyScalar(slack||q.waiting?0:min(pace,.6+l*2.2));if(slack)stuck=0
   s.meet.face=null
   const dt=yield;t+=dt;stuck=s.speed<.18?stuck+dt:max(0,stuck-dt*2)
   // Something there that is on no map: from now on it is, and he is led round it.
   if(!direct&&stuck>1.2&&state.snags.length<6&&!(n.snag>t)){n.snag=t+1.6;stuck=.2;const l=hypot(q.x,q.z)||1;state.snags.push([s.p.x+q.x/l*.5,s.p.z+q.z/l*.5,0,1,.2,.2]);n.way=null;if(n.job)n.job.dead=true;n.job=null;n.rest=n.see=n.aside=0;n.free=false}
   if(t>most||stuck>(direct?3:5)){yield*fade(()=>{s.p.set(x,(ph.floor(new V(x,s.p.y+.3,z),1,3)?.y??s.p.y)+.02,z);ph.place()});break}
  }
  go.set(0,0,0);if(face!==null){s.meet.face=face;yield*until(()=>abs(diff(face,s.angle))<.12,2)}else s.meet.face=s.angle
 }
 // Up into the back of the car and down from it, with their hands under his
 // arms: along the steps, not against them.
 function*lift(points,face,time){
  halt();s.meet.face=face;const at=[s.p.clone(),...points],l=at.slice(1).map((p,i)=>p.distanceTo(at[i])),all=l.reduce((a,b)=>a+b,0)||1
  for(let t=0;t<1;){t=min(1,t+(yield)/time);let d=ease(t,0,1)*all,i=0;while(i<l.length-1&&d>l[i])d-=l[i++];s.p.lerpVectors(at[i],at[i+1],min(1,d/(l[i]||1)));s.ground=true;s.verticalSpeed=0;ph.place()}
 }
 const click=()=>{c.a.play('door');c.a.play('pickup')}
 function stopAll(){if(s.using)s.use='stop';s.strike=null;s.seek=null;s.strafe=false;s.fight=0;s.lay=false;s.carry&&c.act('drop')}
 function*cuff(A,B){
  // From behind: he is turned round, both hands are taken back, one ring, then the other.
  // Taken down from what he stands on, or out from behind it.
  {const f=foot(A),l=far(A);if(l>1.35||abs(s.p.y-f.y)>.4&&l<2.9){const a=s.p.clone(),way=atan2(s.p.x-f.x,s.p.z-f.z)
   // To where there is room for him beside the one who has him.
   const b=[0,.6,-.6,1.2,-1.2,1.9,-1.9,2.6,-2.6,PI].map(t=>{const p=new V(f.x+sin(way+t)*.62,0,f.z+cos(way+t)*.62);p.y=(ph.floor(new V(p.x,f.y+.3,p.z),1,2)?.y??f.y)+.02;return p}).find(p=>abs(p.y-f.y)<.45&&ph.standing(p))||new V(f.x,f.y+.02,f.z)
   halt();for(let t=0;t<1;){t=min(1,t+(yield)/.4);const e=ease(t,0,1);s.p.lerpVectors(a,b,e);s.p.y+=sin(PI*e)*.12;ph.place()}}}
  const f=foot(A),face=atan2(s.p.x-f.x,s.p.z-f.z);halt();s.meet.face=face;A.task={k:'escort',off:[0,-.56],grip:'wrists'};A.after=hands
  if(A.model)say(A,LINES.grab,2.2);state.pull=.8
  // The other one comes round to where he would run to.
  let side=1;if(B?.model){const q=foot(B);side=sin(atan2(q.x-s.p.x,q.z-s.p.z)-face)<0?-1:1;B.task={k:'post',face,side}}
  film(()=>-(face-side*.95),.95)
  yield*until(()=>abs(diff(face,s.angle))<.25&&far(A)<.8,1.6)
  yield*rest(.12);want=1;yield*until(()=>cuffed>=.45,1.5);click();yield*until(()=>cuffed>=.98,1.5);click();wantUp=0;yield*rest(.15)
 }
 // One hand stays on the cuffs, the other goes down his sides and his pockets.
 function*search(A){
  A.task={k:'escort',off:[0,-.50],grip:'search',u:0};c.a.play('cloth')
  for(let t=0;t<1.3;){t+=yield;A.task.u=t/1.3}
 }
 // From in front and to one side, or from wherever there is room for the view.
 let picked=0,pickedAt=-9
 function clearView(){
  if(state.clock-pickedAt<.4)return -(s.angle+picked)
  pickedAt=state.clock;let best=1e9;const eye=new V(s.p.x,s.p.y+1.3,s.p.z)
  for(const o of [.75,-.75,.3,-.3,1.4,-1.4,2.1,-2.1,2.7,-2.7]){
   const y=s.angle+o,room=ph.sweep(eye,new V(sin(y),.22,cos(y)).normalize(),3.9,.3,null)
   const c=(3.9-room)*2.2+abs(abs(o)-.75)*.35+abs(diff(-y,s.yaw))*.45;if(c<best){best=c;picked=o}
  }
  return -(s.angle+picked)
 }
 // The view goes round so that he sees what is done with him, unless he turns it himself.
 let shotOf=null
 function film(yaw,ease_=.9,time=9){shotOf={yaw,k:ease_,last:s.yaw,t:time}}
 function camera(dt){
  if(!shotOf)return;const f=shotOf;if((f.t-=dt)<0||abs(s.yaw-f.last)>1e-4||s.first||s.custody!=='held'){shotOf=null;return}
  s.yaw+=T.MathUtils.clamp(diff(f.yaw(),s.yaw)*min(1,2.1*dt),-1.5*dt,1.5*dt);f.last=s.yaw
 }
 // Out of the water first, between the two of them, to the nearest bank he can climb.
 function*landing(A,B){
  A.task={k:'escort',off:[.62,-.22],grip:'arm'};if(B?.model)B.task={k:'escort',off:[-.62,-.22],grip:'right',beside:true};say(A,LINES.grab,2.2)
  const near=state.car?.ai?.at||s.p;let best=null,least=1e9
  for(let i=0;i<28;i++){const t=i*PI/14;for(let r=1.5;r<70;r+=1.5){
   const x=s.p.x+sin(t)*r,z=s.p.z+cos(t)*r;if(ground(x,z)<1.1||bank(x,z)<0)continue
   const X=x+sin(t)*1.2,Z=z+cos(t)*1.2,top=ph.floor(new V(X,8,Z),0,8)?.y
   // Not under a bridge or a landing stage.
   if(top!==undefined&&top-ground(X,Z)>.5)break
   const k=r+.12*hypot(X-near.x,Z-near.z)+(walk.clear({x:s.p.x,y:0,z:s.p.z},x,z,ph.actor.body)?0:14);if(k<least){least=k;best={x:X,z:Z}}break}}
  if(best)yield*lead(best.x,best.z,{direct:true,pace:1.7,stop:.5,most:14+least*1.6})
  if(inWater()&&best){const y=ph.floor(new V(best.x,3,best.z),.5,4)?.y??ground(best.x,best.z);yield*fade(()=>{s.p.set(best.x,y+.02,best.z);ph.place()})}
  yield*until(()=>[A,B].every(a=>!a?.model||!a.wet),2.5)
 }
 // The word across the picture, as it slows down for a moment.
 const word=document.createElement('div');word.className='busted';word.style.cssText='position:fixed;inset:0;z-index:49;display:grid;place-items:center;pointer-events:none;opacity:0;transition:opacity .3s;background:linear-gradient(#0000 34%,#07122299 44%,#07122299 56%,#0000 66%);color:#7fb2ff;font:800 clamp(30px,8vh,64px) system-ui,sans-serif;letter-spacing:.02em;text-shadow:0 2px 10px #000'
 word.textContent='ধরা পড়েছেন';document.body.append(word);let worded=0
 function busted(){worded=2.3;word.style.opacity=1;s.stop={t:.7,k:.4}}
 function*arrest(men){
  const [A,B]=men,car=state.car
  s.custody='held';state.grip=s.grabbed=0;stopAll();state.give=false;state.stage='held';for(const a of men){a.angry=0;a.guard=0;a.strike=null}
  // Written down now, so that leaving the game is no way out of it.
  const sentence=level();s.jail={left:[0,45,75,120][sentence],level:sentence,from:'caught'};c.save()
  if(car)car.siren=false
  busted();if(inWater())yield*landing(A,B)
  yield*cuff(A,B)
  yield*search(A);say(A,LINES.cuffed)
  A.task={k:'escort',grip:'arm'};film(clearView,.9,30)
  // Taken near the station: there is nothing to drive for. The car they may have
  // come in stays where it is, and is fetched while he is in the cell.
  if(!car||near_()){
   if(car){car.want={};car.tailWant=0;car.ai.ramp(false)}
   const before={k:'go',x:100.7,z:s.p.z>YARD.gate?98.2:84.6,pace:1.6},outside=()=>hypot(s.p.x-YARD.x,s.p.z-YARD.gate)
   if(outside()<14){police.gate(true);B.task=before}
   if(!within()){
    // Between the two of them as far as the gate; the second one opens it.
    if(outside()>=14){B.task={k:'escort',off:[-.50,-.16],grip:'right',second:true,beside:true};say(A,LINES.walk[0])}
    yield*both(lead(YARD.x+1.7,YARD.gate+2.4,{pace:2.7}),(function*(){yield*until(()=>outside()<13,60);police.gate(true);if(B.task!==before)B.task={...before,z:98.2,pace:3.6}})())
    yield*lead(YARD.x+1.7,YARD.gate-1.6)}
   return yield*inside(A,B)
  }
  yield*place(A,B)
  const tail=car.ai.local(-1.7,0,-3.9),toTail=()=>B.task={k:'go',x:tail.x,z:tail.z,pace:4,yaw:car.ai.at.yaw}
  // Between the two of them as far as the car; the second one opens it.
  if(hypot(tail.x-s.p.x,tail.z-s.p.z)>7.5)B.task={k:'escort',off:[-.50,-.16],grip:'right',second:true,beside:true};else toTail()
  car.tailWant=0
  const way_=()=>{let l=8,p=s.p;for(const q of state.way||[spot]){l+=hypot(q.x-p.x,q.z-p.z)/2.7*1.7;p=q}return l}
  const spot=car.ai.local(0,0,-4.65);let open=false
  yield*both((function*(){yield*lead(spot.x,spot.z,{pace:2.7,stop:.35,way:state.way,most:way_()});open=true})(),(function*(){if(B.task.k==='escort'){yield*until(()=>open||hypot(spot.x-s.p.x,spot.z-s.p.z)<5.5,40);toTail()}yield*until(()=>B.task.done||far(B,tail)<.7||open,40);car.tailWant=1;car.ai.ramp(true);c.a.play('door');yield*rest(.35);if(Math.random()<.7)say(A,LINES.walk)})())
  car.tailWant=1;car.ai.ramp(true);yield*board(A,B)
  yield*home(A,B)
 }
 // If he cannot be got to its back where the car stands, because of a fence, a
 // wall or a ditch, it is driven to where he can.
 function*place(A,B){
  const {car}=state,job=berth(car);yield*until(()=>job.done,6);if(!job.done){job.dead=true;return}
  const way=job.way;state.berth=way?way.length*.15:null;if(!way?.length)return
  say(A,'গাড়িটা ঘুরাইয়া আন!',2.2);B.task={k:'stand'};yield*getIn(B,-1)
  if(!B.aboard){B.task={k:'stand'};return}
  car.ai.play(way);yield*until(()=>!car.ai.busy,50);car.ai.stop();yield*until(()=>car.ai.speed<.1,1);yield*getOut(B,-1)
 }
 const deck=(x,z)=>state.car.ai.local(x,.745,z)
 function*board(A,B){
  const car=state.car,a=car.ai;yield*lead(...xz(a.local(0,0,-4.42)),{stop:.25,face:a.at.yaw,most:4})
  A.task={k:'escort',off:[.1,-.62],grip:null};s.stoop=true;yield*rest(.08)
  c.a.play('cloth');yield*lift([a.local(0,.30,-3.95),a.local(0,.62,-3.35),deck(-.02,-2.8),deck(-.05,-1.95)],a.at.yaw,1.15)
  // Turned round with his back to the bench at the left side, and down.
  s.meet.face=a.at.yaw+PI/2;yield*until(()=>abs(diff(s.meet.face,s.angle))<.3,1.2)
  s.meet=null;s.bench={back:.50,top:.36,angle:s.angle};s.rest='down';yield*until(()=>s.seated==='sit',4)
  s.stoop=false;s.custody='ride';ride();{const d=beside(-1);B.task={k:'go',x:d.x,z:d.z,pace:3.4,yaw:a.at.yaw}}
  const p=a.local(.4,0,-4.3);A.task={k:'go',x:p.x,z:p.z,pace:2.6,yaw:a.at.yaw,stop:.35};yield*until(()=>A.task.done,1.6);inBack(A);yield*rest(1)
  car.tailWant=0;c.a.play('door');yield*getIn(B,-1);a.ramp(false)
 }
 const xz=v=>[v.x,v.z]
 // While he is on the bench he goes where the car goes.
 let riding=false
 function ride(){if(riding)return;riding=true;ph.onBoard(state.car.car.body,-1.95)}
 // While the picture is made: he sits in the car as it is drawn, between two
 // steps of the world and tilted like it, and not where the last step left him.
 const M=new T.Matrix4(),N=new T.Matrix4(),ONE=new V(1,1,1),was=new T.Matrix4()
 function present(){
  if(!riding||!state.car?.ai||s.custody!=='ride')return null
  const a=state.car.ai,g=human().group,seen=a.local(-.05,.735,-1.95),q=a.q.clone()
  N.compose(true_.p,new Q().setFromAxisAngle(Y,true_.yaw),ONE).invert();M.compose(seen,q,ONE).multiply(N)
  const p=g.position.clone(),r=g.quaternion.clone();g.updateMatrix();was.multiplyMatrices(M,g.matrix).decompose(g.position,g.quaternion,new V());g.updateMatrixWorld(true)
  M.decompose(cuffs.position,cuffs.quaternion,new V());cuffs.updateMatrixWorld(true)
  return ()=>{g.position.copy(p);g.quaternion.copy(r);g.updateMatrixWorld(true);cuffs.position.set(0,0,0);cuffs.quaternion.identity()}
 }
 const true_={p:new V(),yaw:0}
 function carry(dt){
  const a=state.car.ai,p=a.local(-.05,.735,-1.95),h=human();s.p.copy(p);s.angle=a.at.yaw+PI/2;s.ground=true;s.speed=0;true_.p.copy(p);true_.yaw=a.at.yaw
  ph.actor.body.setTranslation({x:p.x,y:p.y+.85,z:p.z},true);h.model.rotation.y=s.angle
 }
 function*home(A,B){
  const car=state.car,a=car.ai;state.stage='ride';state.skip=false
  let way=route(car,0,0,true);a.follow(way,{speed:17});let t=0,cut=false
  while(a.busy||!cut&&a.shut){
   t+=yield;police.gate(hypot(a.at.x-YARD.x,a.at.z-YARD.gate)<17)
   // A long way is not driven to the end before his eyes.
   // Nor does it force its way through anything where there is no way out for it.
   if(!cut&&(a.shut||a.left>70&&!a.turning&&(state.skip||t>4.5))){cut=true;state.skip=false
    yield*fade(()=>{const west=way.at(-5)?.[0]<YARD.x||true,x=YARD.x-(way.length>5&&way[way.length-6][0]>YARD.x?-30:30);a.put(x,101,x<YARD.x?PI/2:-PI/2);way=route(car,0,0,true);a.follow(way,{speed:15})})}
   if(t>140){a.put(YARD.x,YARD.z+3.6,PI);break}
  }
  a.stop();state.stage='held';police.gate(true)
  yield*until(()=>a.speed<.3,1.5)
  yield*both((function*(){yield*getOut(B,-1);const at=a.local(-1.35,0,-4.0);B.task={k:'go',x:at.x,z:at.z,pace:3.6,yaw:a.at.yaw}})(),(function*(){yield*rest(.5)
  car.tailWant=1;c.a.play('door');a.ramp(true);yield*rest(.2)
  const down=a.local(.12,0,-4.45);yield*climbOut(A,REAR,1,a.at.yaw+PI);rise(A,down.x,down.z,a.at.yaw+PI)})())
  yield*rest(.05);say(A,'নাম!');s.stoop=true
  s.rest='up';yield*until(()=>!s.rest,4)
  riding=false;s.custody='held';ph.offBoard();ph.place();halt()
  A.task={k:'escort',off:[.55,.9]}
  const out=a.local(0,0,-4.42);c.a.play('cloth');yield*lift([deck(-.02,-2.8),a.local(0,.62,-3.35),a.local(0,.30,-3.95),new V(out.x,(ph.floor(new V(out.x,a.at.y+.5,out.z),.5,2)?.y??a.at.y)+.02,out.z)],a.at.yaw+PI,1.05);s.stoop=false
  A.task={k:'escort',grip:'arm'};B.task={k:'go',x:100.7,z:84.6,pace:1.6}
  car.tailWant=0;a.ramp(false)
  yield*inside(A,B)
 }
 function*inside(A,B){
  police.gate(false);const side=104.0
  if(s.p.z>89.5){yield*lead(side,94.2);yield*lead(side,88.2)}yield*lead(YARD.x+.2,86.9);B.task={k:'go',x:100.7,z:84.6,pace:3}
  yield*lead(DESK.x,DESK.z,{face:PI,stop:.16});A.task={k:'escort',grip:'arm'}
  yield*rest(.15);say(A,LINES.desk[0],2.8);yield*rest(2);if(desk.model)say(desk,LINES.desk[1],4);yield*rest(2.2)
  yield*lead(104.6,85.05);police.cell(0);state.cell=1;c.a.play('door')
  yield*lead(DOOR.x,DOOR.z,{stop:.18});say(A,LINES.cell[0]);yield*lead(DOOR.x+.02,82.9,{stop:.2,direct:true});yield*lead(CELL.x,CELL.z,{stop:.2,face:PI})
  yield*until(()=>far(A)<1.1,2.5)
  A.task={k:'escort',off:[0,-.56],grip:'wrists'};yield*until(()=>far(A)<.8,1.5);yield*rest(.1);click();want=0;yield*until(()=>cuffed<.5,2);click();yield*until(()=>cuffed<=.02,2)
  A.task={k:'go',x:DOOR.x+.05,z:84.55,pace:2.4,yaw:PI};yield*until(()=>A.task.done&&foot(A).z>84.0,6)
  state.cell=0;yield*rest(.3);click();s.meet=null;s.custody='cell'
  say(A,LINES.cell[1]);s.jail.from='cell';s.jail.left=max(s.jail.left,20);state.heat=0;hurt.clear();state.grave=0;state.more=0;state.calm=state.clock+PEACE;c.save()
  yield*rest(1.5);A.task={k:'go',x:104.4,z:84.9,pace:1.1,yaw:PI*.9}
  yield*jail(A)
 }
 // Locked up. Time goes by; it goes faster asleep; bail ends it.
 function*jail(A){
  state.stage='cell';let talk=9
  if(state.car?.ai){const {car}=state,i=police.cars.indexOf(car);car.ai.put(i?107:102,i?92:91,0);car.ai.free();car.want={};car.tailWant=0;state.car=null}
  while(s.jail.left>0&&!state.bail){
   const dt=yield;s.jail.left-=dt*(state.sleep?14:1);if((talk-=dt)<0){talk=16+Math.random()*12;if(A?.model&&far(A)<9)say(A,LINES.jail)}
   if(state.sleep){dim.style.opacity=.93;s.energy=min(100,s.energy+dt*3);s.fatigue=max(0,s.fatigue-dt*4)}
   // Nobody leaves through the bars.
   if(s.p.z>83.45||s.p.x<104.9){s.p.set(CELL.x,2.15,CELL.z);ph.place()}
  }
  state.sleep=false;dim.style.opacity=0;const paid=state.bail;state.bail=false
  if(A?.model){A.task={k:'go',x:DOOR.x+.75,z:84.75,pace:1.3,yaw:PI};yield*until(()=>A.task.done,7)}
  click();state.cell=1;s.custody=null;s.jail=null;s.freed=s.lived;state.calm=state.clock+PEACE;state.stage='free';state.heat=0
  if(A?.model)say(A,LINES.free,3.5);c.tell(paid?'জামিনে ছাড়া পেলেন':'সাজা শেষ, আপনি মুক্ত');c.save()
  yield*until(()=>s.p.z>84.2,40);yield*until(()=>hypot(s.p.x-DOOR.x,s.p.z-83.6)>2.2,30);state.cell=0
  yield*until(()=>hypot(s.p.x-YARD.x,s.p.z-YARD.z)>16,60);clear();state.stage=null
 }
 // Begun again in the middle of a sentence: he is in the cell.
 function*resume(){
  s.custody='cell';s.p.set(CELL.x,2.15,CELL.z);ph.place();s.jail.left=Math.min(240,Math.max(10,+s.jail.left||30))
  const A=officer('warder',104.4,84.9,{name:'কনস্টেবল আলম',appearance:6,figure:'jamal',h:1.72,face:0,y:2.12,task:{k:'stand',yaw:PI*.9},facing:PI*.9});state.men=[A];yield*jail(A)
 }
 // ---- what counts --------------------------------------------------------------------------
 function crime(kind,who,weight=1){
  if(s.custody||s.jail)return
  who=who?.crowd||who
  state.heat=min(12,state.heat+weight);state.last=state.clock;if(kind!=='rob'||who)ph.memory?.wrong({hit:'run',blow:'hit',evict:'hit',rob:'rob'}[kind]||'seen',who?.police?null:who)
  if(['theft','rob','trespass'].includes(kind)||who?.police)state.grave=min(9,state.grave+(who?.police?1:weight))
  else{
   // One too many: now somebody has had enough of it, and rings them.
   const was=hurt.size;hurt.set(who||kind,state.clock);if(hurt.size!==was&&hurt.size===MANY&&free())state.witness=min(state.witness??99,3.5)
  }
  if(who?.police&&!state.play){say(who,LINES.fight);raise(who,1.2)}
 }
 // Somebody rings the station.
 function raise(who,after=0){if(!free()||!due())return;state.ring={t:after}}
 // Not everybody who saw it wants to have to do with them.
 function call(who){if(!free()||!due()||Math.random()<.5)return;state.heat=max(1,state.heat);c.tell((who?.name?who.name:'কেউ একজন')+' পুলিশে ফোন করেছে!');raise(who,.4)}
 // An attack on a man of standing in his own house: they come for one, too.
 function summon(who){state.grave=max(state.grave,GRAVE);if(!free()||!due())return false;state.heat=max(1,state.heat);c.tell((who?.name||'কেউ একজন')+' পুলিশে ফোন করেছে!');raise(who,.4);return true}
 ph.struck=(a,name)=>{
  if(a.police)state.grip=max(0,state.grip-.4)
  const down=a.fall||(a.stun||0)>70;crime('blow',a,a.police?2.2:name==='shove'?.6:down?1.6:1)
  mind.hurt(a);people.brawl.rally(a);mind.alarm(a);if(a.police)a.angry=4
  // If nobody else does, some passer-by will have seen it.
  state.witness??=13
 }
 // Of the school and its sellers, who are drawn in another way.
 function other(kind,weight,who){crime(kind,who||null,weight);if(due())state.witness=min(state.witness??99,kind==='rob'?7:10)}
 // Sitting down in one of their cars: the whole station is after him at once.
 function theft(car){
  if(s.custody||s.jail||car.taken)return
  car.taken=true;state.stolen=car;state.grave=max(3.4,state.grave);state.heat=min(12,max(3.4,state.heat+2.6));state.last=state.clock
  const near=[guard,desk].filter(a=>a.model&&!a.fall&&far(a)<26);if(near[0])say(near[0],LINES.theft,2.6)
  c.tell('থানার গাড়ি চুরি! পুলিশ পিছু নিচ্ছে');if(free()){state.witness=null;state.ring={t:.3}}
 }
 // His hand is only on the door yet.
 function touched(){
  if(s.custody||state.play)return
  if(guard.model&&!guard.fall&&far(guard)<22){say(guard,LINES.keepoff,2.4);guard.task={k:'go',x:s.p.x,z:s.p.z,pace:3.4,stop:1.4}}
 }
 // Behind the counter is no place for him: told twice, then taken for it.
 let inside_=0,told=0
 function counter(dt){
  const there=abs(s.p.x-YARD.x)<2.1&&s.p.z>80.6&&s.p.z<83.3&&!s.custody&&!s.jail
  if(!there||!desk.model||desk.fall){inside_=max(0,inside_-dt);if(!inside_)told=0;return}
  inside_+=dt
  if(told<3&&inside_>.5+told*3.6){say(desk,LINES.counter[told],2.8);told++;if(told===2&&guard.model&&!guard.fall)guard.task={k:'go',x:YARD.x-2.5,z:85.1,pace:2.4,stop:.5}}
  if(told>=3&&inside_>11.5&&free()){inside_=told=0;crime('trespass',null,1.6);raise(desk,.2)}
 }
 let bars=0
 const ahead_=new V()
 function tick(dt,input){
  ph.ways.standing=[...s.custody&&state.snags||[],...police.cars.filter(a=>!a.away&&Math.hypot(a.g.position.x-s.p.x,a.g.position.z-s.p.z)<70&&!(a.ai&&a.ai.speed>.5)).map(a=>{const v=ahead_.set(0,0,1).applyQuaternion(a.g.quaternion);return box(a.g.position.x,a.g.position.z,atan2(v.x,v.z))})];ph.ways.tick(2.4)
  state.clock+=dt
  // How long he has done nothing to get away.
  const w=wheels(),stirs=hypot(input.x,input.y)>.18||s.strike||s.vault||s.jumpStage||s.fall>0||(w?abs(w.speed)>1:s.speed>.75&&!s.stumble)
  state.idle=stirs?0:(state.idle||0)+dt
  // Running from them, and for a while after: they do not get him then.
  state.fled=!state.give&&!s.custody&&!s.meet&&(s.speed>2.1||input.run&&s.speed>1.1&&hypot(input.x,input.y)>.3)?5:max(0,(state.fled||0)-dt)
  counter(dt)
  if(worded>0&&(worded-=dt)<=0)word.style.opacity=0
  for(const a of [...state.spare])if(!a.model||far(a)>24||state.clock-a.off>45){state.spare.splice(state.spare.indexOf(a),1);people.dismiss(a)}
  // A car left somewhere is fetched back once he is far from it.
  for(const a of police.cars)if(!a.civil&&a.taken&&!police.driving&&!a.ai&&a!==state.car){const p=a.g.position;if(hypot(p.x-YARD.x,p.z-91)<8||hypot(p.x-s.p.x,p.z-s.p.z)>95){if(hypot(p.x-YARD.x,p.z-91)>=8)police.garage(a);a.taken=false;if(state.stolen===a)state.stolen=null}}
  if(!state.started){state.started=true;if(s.jail){state.play=resume();state.play.next()}}
  if(free()){
   if(state.witness!==undefined&&state.witness!==null&&(state.witness-=dt)<0){state.witness=null;if(state.heat>=1)call(null)}
   if(state.ring&&(state.ring.t-=dt)<0){state.ring=null;state.witness=null;state.play=pursuit();state.play.next()}
   if(state.clock-(state.last||0)>40)state.heat=max(0,state.heat-dt*.03)
   // Forgotten after some quiet minutes.
   if(state.clock-(state.last||0)>150&&(hurt.size||state.grave)){hurt.clear();state.grave=0}
  }else state.witness=state.ring=null
  if(state.play){const r=state.play.next(dt);if(r.done){state.play=null;if(!s.custody&&state.stage!=='free')state.stage=null}}
  for(const a of police.cars)if(!a.civil)a.ai?.tick(dt)
  bars=T.MathUtils.damp(bars,state.cell?1:0,3.2,dt);if(abs(bars-(state.barsAt??-1))>.0004)police.cell((state.barsAt=bars)*1.72)
  // At the desk he sits again when there is nothing to do.
  if(desk.model&&!desk.aboard&&!desk.fall&&!(desk.angry>0)&&!state.play&&far(desk)>4){const f=foot(desk);if(hypot(f.x-YARD.x,f.z-YARD.z+4.85)<.9)sitting(desk,deskSeat,true);else desk.task={k:'go',x:YARD.x,z:YARD.z-5.55,pace:1.4,stop:.7}}
  for(const a of [desk,guard])if(a.model&&!a.fall&&!(a.angry>0)&&!s.custody&&far(a)<3&&state.clock-(a.spoke||-60)>45&&!state.play&&a.chore!=='rest'){a.spoke=state.clock;say(a,LINES.duty)}
  if((off-=dt)<0){off=.5;breaks()}
  if(guard.model&&!guard.round&&!guard.fall&&!(guard.angry>0)&&!state.play){const f=foot(guard);if(hypot(f.x-guard.x,f.z-guard.z)>1&&guard.task.k!=='go')guard.task={k:'go',x:guard.x,z:guard.z,yaw:0};else if(guard.task.done)guard.task={k:'stand',yaw:0}}
  if(state.give&&state.stage!=='chase'&&state.stage!=='coming')state.give=false
  if(state.give&&!s.custody){wantUp=1;if(!s.meet&&s.ground)halt();if(hypot(input.x,input.y)>.5){state.give=false;s.meet=null}}
  if(!state.give)wantUp=0
  sound();screen();camera(dt)
  if(riding){police.around(dt,null,input);carry(dt);ph.advanceRide();return true}
  return false
 }
 let siren=-1
 function sound(){
  const car=state.car;let k=0;if(car?.siren){const d=hypot(car.g.position.x-s.p.x,car.g.position.z-s.p.z);k=max(0,1-d/170)**2}
  if(abs(k-siren)>.004){siren=k;c.a.siren?.(k)}
 }
 function screen(){
  const star='★'.repeat(level())+'☆'.repeat(3-level()),d=state.car?.ai?hypot(state.car.ai.at.x-s.p.x,state.car.ai.at.z-s.p.z):0
  if(s.custody==='cell'){const n=ceil(max(0,s.jail?.left||0)),bail=100*(s.jail?.level||1);return show('হাজত · বাকি '+bn(floor(n/60))+':'+bn(String(n%60).padStart(2,'0')),[['জামিন ৳'+bn(bail),()=>{if(s.money>=bail){s.money-=bail;state.bail=true}else c.tell('জামিনের টাকা নেই')}],[state.sleep?'জাগুন':'ঘুমিয়ে সময় কাটান',()=>{state.sleep=!state.sleep;if(!state.sleep)dim.style.opacity=0}]])}
  if(s.custody)return show('',state.stage==='ride'&&!state.dark&&(state.car?.ai?.left>95)?[['এগিয়ে যান',()=>{state.skip=true}]]:[])
  // How far he may still go before they are called.
  if(!state.stage&&hurt.size>=MANY-2&&hurt.size<MANY&&state.clock-(state.last||0)<12)return show('আর মারলে পুলিশ আসবে')
  if(state.stage==='called')return show(star)
  if(state.stage==='coming')return show(star+(d?' '+bn(Math.round(d/10)*10)+' মি':''),d&&d<45&&!s.riding&&!police.driving&&!state.give?[['আত্মসমর্পণ',()=>{state.give=true}]]:[])
  if(state.stage==='chase'&&state.hidden>.6)return show((state.clock%.8<.4?star:'☆☆☆')+' লুকান '+bn(ceil(max(0,state.escape-state.hidden)))+' সে')
  if(state.stage==='chase')return show(star+(state.grip>.12?' ছুটে যান!':''),!state.give&&!s.riding&&!police.driving&&!s.boating?[['আত্মসমর্পণ',()=>{state.give=true}]]:[])
  if(state.stage==='search')return show(star+' লুকান')
  show('')
 }
 // For the little map: where they are, and where they look for him.
 s.law=()=>{
  if(!['coming','chase','search','called'].includes(state.stage)||s.custody)return null
  const at=state.men.filter(a=>a.model&&!a.aboard).map(a=>{const p=foot(a);return [p.x,p.z]}),q=state.car?.ai?.at;if(q&&state.men.some(a=>a.aboard))at.push([q.x,q.z])
  return {at,red:state.clock%.7<.35,around:state.stage==='chase'&&state.hidden>1?state.last_:null}
 }
 return {tick,theft,touched,crime,call,summon,other,state,get field(){return field},get free(){return free()},get due(){return free()&&due()},get cuffed(){return cuffed},present,desk,guard}
}
