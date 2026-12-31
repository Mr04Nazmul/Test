// Bodies for the minds. Far off a mind is one of the crowd, drawn with all the
// others; near by it gets a figure of its own with a face, solid like everybody.
// Where the figure is, there the mind is: whoever is pushed, struck or thrown
// down thinks from there on.
import * as T from 'three'
import {bodyOf} from '../guise.js'
import {reach,pos,setRot,rot} from '../body/reach.js'
const V=T.Vector3,Q=T.Quaternion,Y=new V(0,1,0),{sin,cos,abs,min,max,hypot,atan2,PI}=Math
const near=(a,b)=>atan2(sin(a-b),cos(a-b)),ease=(x,a=0,b=1)=>{const k=min(1,max(0,(x-a)/(b-a)));return k*k*(3-2*k)}
export function bodies({scene,ph,s,cam,people,school,ground,manor,tier,phone}){
 const HI=[4,6,8,10,12][tier]??6,out={hi:new Map(),lo:new Map(),limit:HI,far:[60,115,125,140,160][tier]??115}
 const v0=new V(),wing=(x,z)=>{const [a,b]=manor.site.local(x,z);return a>-11.4&&a<7.6&&b>-22.5&&b<-12.9?2.32:null}
 // The floor under him. Close to the player it is felt for; elsewhere the map knows.
 out.level=(x,z,y)=>{const w=wing(x,z);if(w!==null)return w;if(hypot(x-s.p.x,z-s.p.z)<30&&y!==undefined){const f=ph.floor(v0.set(x,y+.25,z),.55,1.9);/* a step up, but not onto a cart */if(f&&f.y-y<.45&&y-f.y<1.1)return f.y}return ground(x,z)}
 // ---- the crowd's way of being drawn --------------------------------------------------
 const own=m=>m.spec.police?null:bodyOf(m.spec.figure)
 const kindOf=m=>own(m)||(m.woman?(m.spec.look||'02'):m.spec.look||['05','06'][m.id.length%2])
 let serial=90000
 function lo(m){
  let p=out.lo.get(m);if(p)return p
  p=school.guest({i:serial++,build:m.spec.wide||1,teacher:true,role:m.woman?'woman':'man',phase:m.seed(),look:kindOf(m)},kindOf(m));p.leg={k:'stay',clip:'idle'};p.solid=true;p.mind=m;p.o.v=0;p.bio=m
  // The same man far off as near by, in the same clothes.
  if(own(m)){p.guise=m.spec.figure;p.shade=new T.Color(1,1,1)}
  if(m.spec.cloth)p.cloth.set(m.spec.cloth);else p.cloth.setHSL(m.seed(),.10+.35*m.seed(),.60+.3*m.seed());out.lo.set(m,p);return p
 }
 function dropLo(m){const p=out.lo.get(m);if(!p)return;const i=school.guests.indexOf(p);if(i>=0)school.guests.splice(i,1);if(p.down)ph.runover.free(p);out.lo.delete(m)}
 // What the clips of the crowd are called for each thing he may be at.
 const CLIP={idle:'idle',talk:'talk',watch:'watch',cheer:'cheer',chant:'cheer',cower:'cower',angry:'scold',film:'watch',phone:'chat',stop:'f-stop',help:'attend',work:'crank',poster:'teach',carry:'load',salam:'salam',show:'show',pay:'pay',laugh:'laugh',lean:'lean',sweep:'sweep',cook:'cook',dishes:'dishes',write:'write',hail:'hail',speech:'teach',block:'f-guard',guard:'idle',jab:'f-jab',sore:'f-sore',vote:'write',surrender:'cower',steer:'steer',ride:'seat',pillion:'seat'}
 function drawLo(m,p){
  const sit=m.seat,speed=hypot(m.vx,m.vz)
  if(!p.down&&!p.act){p.px=m.x;p.pz=m.z;p.py=sit?sit.y:m.y;p.yaw=m.yaw}else{m.x=p.px;m.z=p.pz;m.y=p.ground??m.y;m.yaw=p.yaw||m.yaw}
  p.o.v=sit?0:speed;p.sat=sit?1:0;p.guest=!!m.inCar;p.leg.seat=!!sit;p.leg.k=speed>.15&&!sit?'move':'stay'
  let c=speed>1.95?'run':speed>.12?'walk':CLIP[m.clip]||m.clip||'idle';if(sit)c=m.clip==='talk'||m.clip==='chat'?'chat-sit':m.clip==='write'?'write':m.clip==='steer'?'steer':'seat'
  if(!p.lib.clips[c])c=sit?'seat':c.startsWith('f-')?'talk':'idle';p.leg.clip=c
  if(p.down&&!m.fell){m.fell=true;m.halted?.('run over')}else if(!p.down)m.fell=false
 }
 // ---- a figure of his own ----------------------------------------------------------------
 const pose=[]
 function hi(m){
  const spec=m.spec,a=people.officer('npc-'+m.id,m.x,m.z,{police:!!spec.police,rank:spec.rank,figure:spec.figure,appearance:spec.appearance??5,h:spec.h||1.68,i:10,facing:m.yaw,y:m.y+.02,name:m.name,role:m.job,far:true,mind_:m,brave:m.traits.courage>.6})
  a.duty=(a,p,range,dt)=>{
   // He has walked on while his figure was on its way: it joins him where he is now.
   if(!a.joined_){a.joined_=true;const y=m.y+a.h/2+.03;if(hypot(p.x-m.x,p.z-m.z)>.05){a.body.setTranslation({x:m.x,y,z:m.z},true);p.x=m.x;p.y=y;p.z=m.z;a.model.position.set(m.x,m.y,m.z);a.vx=a.vz=0}}
   m.x=p.x;m.z=p.z;m.y=p.y-a.h/2;m.yaw=a.model.rotation.y;m.turned=true
   if(a.fall){if(!m.fell){m.fell=true;m.halted?.('struck');m.health=Math.max(.15,m.health-.12)}return null}m.fell=false
   if(a.angry>0||a.quarrel||a.away||a.fearful>people.mind.clock){m.vexed=true;return null}m.vexed=false
   const w=m.want,vx=w?w.ax??w.x:0,vz=w?w.az??w.z:0,v=hypot(vx,vz)
   if(v>.12)return {dx:vx/v,dz:vz/v,go:true,face:false,pace:v}
   return {dx:0,dz:0,go:false,face:false,yaw:m.face??m.yaw}
  }
  a.fresh_=0;a.after=(a,dt)=>{a.fresh_+=dt;gesture(m,a,dt)};out.hi.set(m,a);return a
 }
 function dropHi(m){const a=out.hi.get(m);if(!a)return;out.hi.delete(m);m.turned=false;people.dismiss(a)}
 // Sitting down as people do: over from where they stood, hands on the knees or
 // where the thing needs them.
 function sitting(m,a){
  let t=0,from=null
  a.aboard=(a,dt)=>{
   const w=m.seat;if(!w)return;t+=dt;const {rig,model}=a,b=rig.bones,p=v1.set(w.x,w.y,w.z),q=w.q||q1.setFromAxisAngle(Y,w.yaw||0)
   from??={p:model.position.clone(),q:model.quaternion.clone()};if(a.body.isEnabled())a.body.setEnabled(false)
   rig.sample('Bench',2.4+1.2*(.5+.5*sin(t*.4+m.id.length)),pose);rig.joints.forEach((j,i)=>j.quaternion.copy(pose[i]))
   model.quaternion.copy(q);model.position.copy(p);model.updateMatrixWorld(true);const back=w.back??.22
   b.Spine.rotateX(-back*.5);b.Spine1.rotateX(-back*.3);b.Head.rotateX(back*.3+.04*sin(t*.7));b.Head.rotateY((w.look??0)+.18*sin(t*.31));model.updateMatrixWorld(true)
   model.position.add(v2.copy(p).sub(pos(b.Hips)));model.updateMatrixWorld(true)
   const l=(x,y,z)=>new V(x,y,z).applyQuaternion(q),feet=w.feet||[-(w.drop??.44),.40],talk=m.clip==='talk'
   for(const [side,k] of [['Left',1],['Right',-1]]){
    reach(b[side+'UpLeg'],b[side+'Leg'],b[side+'Foot'],p.clone().add(l(k*.13,feet[0],feet[1])),l(k*.22,.5,1))
    let g=w.hands?.[side]||pos(b[side+'Leg']).lerp(pos(b[side+'UpLeg']),.25).add(l(0,.10,0))
    if(talk&&!w.hands){const u=.5+.5*sin(t*(k>0?2.6:2.1)+k);g=g.lerp(p.clone().add(l(k*(.20+.06*u),.34+.10*u,.36)),.75)}
    if(m.clip==='phone'&&side==='Right')g=pos(b.Head).add(l(-.11,.02,.05));if(m.clip==='eat'&&side==='Right'){const u=ease(.5+.5*sin(t*2.1));g=p.clone().add(l(-.10,.24,.42)).lerp(pos(b.Head).add(l(-.02,-.02,.12)),u)}
    reach(b[side+'Arm'],b[side+'ForeArm'],b[side+'Hand'],g,l(k*.8,-1,-.4))
   }
   const k=a.fresh_>.4?ease(t,0,w.time||.7):1;if(k<1){model.position.lerpVectors(from.p,v2.copy(model.position),k);model.position.y+=.05*sin(PI*k);model.quaternion.slerpQuaternions(from.q,q2.copy(model.quaternion),k)}
   m.x=w.x;m.z=w.z;m.yaw=w.yaw??m.yaw;a.lip&&(a.lip.value=s.voice?.talking(a.id)?s.voice.mouth(a.id):0);a.blend?.apply(dt);model.updateMatrixWorld(true)
  }
 }
 const v1=new V(),v2=new V(),q1=new Q(),q2=new Q()
 function rise(m,a){
  a.aboard=null;if(!a.model)return;const from=a.model.position.clone(),y=out.level(m.x,m.z,m.y)
  a.body.setEnabled(true);a.body.setTranslation({x:m.x,y:y+a.h/2+.03,z:m.z},true);a.blend?.start(.6);a.pose?.settle?.();a.model.rotation.set(0,m.yaw,0);a.shift=from.sub(v1.set(m.x,y,m.z));a.vx=a.vz=a.vy=0
 }
 // What the hands of a standing man do.
 const arms=(b,side,g,l,k)=>reach(b[side+'Arm'],b[side+'ForeArm'],b[side+'Hand'],g,l,k)
 function gesture(m,a,dt){
  const c=m.clip&&hypot(m.vx,m.vz)<.3||m.clip==='carry'||m.clip==='chant'?m.clip:null;if(c!==m.shownClip){m.shownClip=c;m.gt=0}m.gt=(m.gt||0)+dt;m.gw=max(0,min(1,(m.gw||0)+(c?dt:-dt)/.35));if(c)m.gc=c
  if(m.gw<=0||a.fall||m.vexed)return;const k=ease(m.gw),t=m.gt+m.id.length,b=a.rig.bones,q=a.model.quaternion,l=(x,y,z)=>new V(x,y,z).applyQuaternion(q),S=n=>pos(b[n+'Arm']),out_=[l(.8,-1,-.3),l(-.8,-1,-.3)]
  const L=(x,y,z,w=k)=>arms(b,'Left',S('Left').add(l(x,y,z)),out_[0],w),R=(x,y,z,w=k)=>arms(b,'Right',S('Right').add(l(-x,y,z)),out_[1],w)
  switch(m.gc){
   case'jab':{const u=m.gt<.18?ease(m.gt,0,.18):1-ease(m.gt,.22,.5);R(-.06,.02+.02*u,.12+.40*u);L(-.02,.04,.24);b.Spine.rotateY(.25*u*k);break}
   case'block':R(-.10,.12,.26);L(-.08,.10,.28);b.Spine.rotateX(.12*k);break
   case'sore':R(-.02,-.02,.12);L(-.06,-.30,.16);b.Spine.rotateX(.34*k);b.Head.rotateX(.25*k);break
   case'talk':case'speech':{const u=.5+.5*sin(t*2.3),w=.5+.5*sin(t*1.7+1),big=m.gc==='speech'?1.5:1;R(.02+.08*u,-.20+.16*u*big,.36);if(w>.35||big>1)L(.02+.07*w,-.24+.12*w*big,.34,k*ease(w,.3,.6));b.Head.rotateX(.05*sin(t*2.1)*k);break}
   case'cheer':case'chant':{const u=.5+.5*sin(t*5.2);R(.06,.20+.24*u,.12);if(m.id.length%2)L(.06,.16+.22*u,.12);break}
   case'phone':R(-.05,.21,.10);b.Head.rotateY(-.10*k);b.Head.rotateZ(-.10*k);break
   case'film':R(-.12,.10,.40);L(-.12,.08,.40);break
   case'stop':R(-.04,.08,.46);L(-.04,.04,.44);break
   case'salam':{const u=ease(sin(min(PI,m.gt*1.9)));R(-.08,.18*u-.30*(1-u),.22,k*u);b.Head.rotateX(.18*u*k);break}
   case'shake':{const u=sin(t*9)*.035;R(.0,-.22+u,.46);b.Spine.rotateX(.08*k);break}
   case'poster':{const u=.5+.5*sin(t*1.4);R(-.03+.04*u,.18+.06*u,.44);L(-.03,.20,.43);break}
   case'carry':R(-.06,-.24,.33);L(-.06,-.24,.33);break
   case'show':case'pay':R(.0,-.16,.45);break
   case'cower':case'surrender':R(-.03,.26,.10);L(-.03,.26,.10);b.Spine.rotateX(.28*k);b.Head.rotateX(.2*k);break
   case'help':b.Spine.rotateX(.55*k);R(0,-.42,.34);L(0,-.42,.34);break
   case'angry':{const u=.5+.5*sin(t*6);R(.02,-.05+.12*u,.40);b.Spine.rotateX(.07*k);b.Head.rotateX(.06*sin(t*7)*k);break}
   case'write':case'vote':R(-.10,-.30+.01*sin(t*8),.33);L(-.10,-.32,.30);b.Head.rotateX(.25*k);break
   case'work':case'dishes':case'cook':case'sweep':{const u=sin(t*3);R(-.05,-.32+.06*u,.32);L(-.05,-.32-.06*u,.34);b.Spine.rotateX(.2*k);break}
   case'watch':b.Head.rotateY(.18*sin(t*.6)*k);break
   case'lean':R(-.10,-.34,.16);L(-.10,-.34,.16);break
  }
  a.model.updateMatrixWorld(true)
 }
 // ---- who gets which ------------------------------------------------------------------------
 // The two candidates are known from afar: nobody of the crowd can stand in for them.
 const BOSS=['motaleb','karim'],near=m=>m.range-(m.star||0)-(m.has('defend')||m.has('beset')?14:0)-(BOSS.includes(m.id)?30:0)
 let next=0,order=[]
 out.tick=(dt,list)=>{
  if((next-=dt)<0){next=.35;order=list.filter(m=>!m.gone&&!m.inside&&m.spec.figure&&!m.crowd).map(m=>{m.range=hypot(m.x-s.p.x,m.z-s.p.z)+abs(m.y-s.p.y)*2;return m}).filter(m=>m.range<(out.hi.has(m)?26:19)+(BOSS.includes(m.id)?22:0)).sort((a,b)=>near(a)-near(b));const keep=new Set(order.slice(0,HI))
   for(const m of [...out.hi.keys()])if(!keep.has(m)&&!m.fell)dropHi(m);let made=0;for(const m of keep)if(!out.hi.has(m)&&made++<2)hi(m)}
  for(const m of list){
   const a=out.hi.get(m),hid=m.gone||m.inside;if(hid){if(a)dropHi(m);const p=out.lo.get(m);if(p&&!p.down)dropLo(m);m.shown=false;continue}
   const ready=a?.model;m.shown=m.range<out.far
   if(ready){const p=out.lo.get(m);if(p)dropLo(m);if(m.seat&&!a.aboard)sitting(m,a);else if(!m.seat&&a.aboard)rise(m,a);if(m.filming||m.clip==='phone'){if(!a.acting?.id)a.acting?.start('phone')}else if(a.acting?.id==='phone')a.acting.stop();continue}
   m.turned=false
   if(m.range<out.far&&school.ready)drawLo(m,lo(m));else dropLo(m)
  }
 }
 // One step of a mind without a figure.
 out.step=(m,dt)=>{
  if(out.hi.get(m)?.model)return
  const p=out.lo.get(m);if(p&&(p.down||p.act))return
  if(m.seat){m.x=m.seat.x;m.z=m.seat.z;m.yaw=m.seat.yaw??m.yaw;return}
  const x=m.x+m.vx*dt,z=m.z+m.vz*dt;if(!m.vx&&!m.vz&&m.y>.5&&m.settled===x)return
  const y=out.level(x,z,m.lod<2?m.y:undefined);if(m.lod<2&&m.y>.5&&y-m.y>1.3){m.bump=(m.bump||0)+dt;return}
  m.x=x;m.z=z;m.y+=(y-m.y)*(m.lod===2||abs(y-m.y)>2?1:min(1,dt*14));m.settled=abs(y-m.y)<.02?x:NaN
 }
 out.at=m=>{const a=out.hi.get(m);if(a?.model){const b=a.rig?.bones.Head;return b?b.getWorldPosition(new V()):a.model.position.clone().setY(m.y+1.6)}return new V(m.x,m.y+(m.seat?1.2:1.6),m.z)}
 out.actor=m=>out.hi.get(m)?.model?out.hi.get(m):null
 out.clear=m=>{dropHi(m);dropLo(m)}
 return out
}
