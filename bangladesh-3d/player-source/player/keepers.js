// The people who keep the shops. Those of the nearest shops are there, behind
// their own counter; asked for something they fetch, weigh, brew or cook it and
// put it into his hand, across the counter or where he sits.
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {loadCaptures,createRig} from './body/captures.js'
import {createActivities} from './body/activities.js'
import {standingArms} from './arms.js'
import {bodies} from './figures.js'
import {createManner,manners} from './body/manner.js'
import {product} from './goods'
import {speakingFace} from './lips.js'
import {showResident} from './face/mind.js'
import {stores} from '../structures.js'
import {devotion} from './devotion.js'
const V=T.Vector3,Y=new V(0,1,0),{atan2,sin,cos,abs,min,max,hypot,PI}=Math,near=(a,b)=>atan2(sin(a-b),cos(a-b))
const DOWN=new V(0,-1,0),figures=['shop1','shop2','shop3','shop4','shop5','shop6'],TALL=1.67,MOST=2,HOME=[-.6,-1.05],post=b=>b.type===9?[1.15,-1.15]:HOME
// In front of the counter there is a way between the two benches.
const GATE=[1.2,-1],DOOR=[1.2,.36],GAP=[.05,.42],YARD=[.05,1.8]
export const calls=['আসেন ভাই, কী লাগবে?','বসেন ভাই, চা দেই?','তাজা সবজি আছে ভাই','নদীর তাজা মাছ, দেখেন','মিষ্টি আম আছে ভাই','কোন চাল নিবেন ভাই?','আসেন, কাপড় দেখেন','মাপ দিবেন ভাই?','কী ওষুধ লাগবে?','বসেন ভাই, চুল কাটবেন?','বসেন ভাই, গরম ভাত আছে','টাটকা মিষ্টি আছে ভাই','চাকায় হাওয়া লাগবে?','রিচার্জ লাগবে ভাই?','কী জিনিস লাগবে?','খাতা কলম লাগবে?','ভালো বীজ আছে ভাই','বসেন, ফুচকা দেই?']
export function keepers(scene,ph,s,tell,sound,skull=()=>null,now=()=>800){
 const loader=new GLTFLoader(new T.LoadingManager()).setMeshoptDecoder(MeshoptDecoder),files=new Map(),staff=new Map()
 const {world,R}=ph;let captures=null,loading=false,look=0,clock=0,retry=0
 const local=(b,p)=>p.clone().applyMatrix4(b.inverse),there=(b,x,y,z)=>new V(x,y,z).applyMatrix4(b.matrix)
 async function hire(b){
  loading=true
  try{
   captures??=await loadCaptures()
   const id=figures[b.serial%figures.length]
   if(!files.has(id))files.set(id,await loader.loadAsync('./characters/gram/'+id+'.glb'))
   if(b.out)throw Error('gone meanwhile')
   const body=clone(files.get(id).scene),box=new T.Box3().setFromObject(files.get(id).scene,true),k=TALL/(box.max.y-box.min.y),model=new T.Group()
   body.scale.multiplyScalar(k);body.position.y=-box.min.y*k;model.add(body);model.name='keeper '+b.id
   model.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.frustumCulled=false;o.castShadow=false;o.receiveShadow=true}})
   const rig=createRig(model,captures);model.updateMatrixWorld(true)
   const ankle=rig.bones.LeftFoot.getWorldPosition(new V()).y,level=rig.bones.Hips.parent.worldToLocal(new V(0,rig.stand('Walk',ankle),0)).y
   const own=manners(id,b.serial),stride=rig.clip('Walk',level,own.swing,{as:'Walk'}),pace=captures.clips.Walk.stride*rig.leg/stride.duration*own.step,mixer=new T.AnimationMixer(model)
   const idle=mixer.clipAction(standingArms(model,b.serial)).play(),walk=mixer.clipAction(stride);walk.play().setEffectiveWeight(0);idle.time=b.serial*.7
   const hull=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased());world.createCollider(R.ColliderDesc.capsule(.55,.24),hull)
   const a={b,id:b.id,appearance:bodies[id],h:TALL,lip:speakingFace(model,id),figure:id,model,rig,mixer,idle,walk,pace,hull,acting:createActivities(rig,model,model),manner:createManner(rig,model,own),free:1,x:post(b)[0],z:post(b)[1],yaw:0,speed:0,floor:.16,steps:[],rest:4+Math.random()*8,said:-99,mix:0}
   staff.set(b.id,a);mixer.update(0);scene.add(model);place(a);hull.setTranslation(hull.nextTranslation(),true)
  }catch(e){if(!b.out){retry=clock+15;console.warn('No shopkeeper',b.id,e)}}
  // A figure nobody wears any more leaves the phone's memory.
  for(const [id,{scene:old}] of files)if(files.size>3&&![...staff.values()].some(a=>a.figure===id)&&!ph.people?.wears?.(id)){
   old.traverse(o=>{if(!o.isMesh)return;o.geometry.dispose();o.skeleton?.dispose();for(const t of Object.values(o.material))if(t?.isTexture)t.dispose();o.material.dispose()});files.delete(id)
  }
  loading=false
 }
 // ---- not at his work ---------------------------------------------------------
 // Hit, or told to get out, he is a person like any other in the village: he
 // runs, quarrels or hits back, and comes back to his shop when it is over.
 const NATURE=['flee','quarrel','fight','flee','quarrel']
 const beside=reach=>{let best=null;for(const a of staff.values()){const p=a.model.position,x=p.x-s.p.x,z=p.z-s.p.z,d=hypot(x,z);if(d<reach&&abs(p.y-s.p.y)<.6&&(x*sin(s.angle)+z*cos(s.angle))/(d||1)>-.2){best=a;reach=d}}return best}
 function stepOut(a){
  const b=a.b,nature=b.nature??=NATURE[b.serial%5],p=a.model.position.clone(),yaw=a.model.rotation.y
  a.order&&settle(a,false);b.kettle&&(b.kettle.hidden=false);a.acting.stop()
  a.mixer.stopAllAction();a.model.removeFromParent();world.removeRigidBody(a.hull);staff.delete(b.id);b.out=true
  const r=ph.people.adopt({id:'keeper-'+b.id,name:'দোকানদার',role:b.title,figure:a.figure,appearance:a.appearance,i:b.serial%6,keeper:b,nature,x:p.x,z:p.z,since:clock,
   home(r){ph.people.dismiss(r);b.out=false;tell(b.title+': দোকান আবার খোলা')},gone(){b.out=false}},files.get(a.figure),captures,p,yaw)
  if(!r)b.out=false
  return r
 }
 const voiced=(a,line)=>s.voice?.say(a.b.id,a.appearance===6||a.appearance===1?'m1':'m2',line,()=>{const p=a.model.position;return {x:p.x,y:p.y+1.5,z:p.z}},+a.figure===3?.94:1)
 ph.rouse=test=>{const a=beside(test?1.9:2.3);if(test)return !!a;return a&&stepOut(a)}
 function evict(b){
  const a=staff.get(b.id),r=a&&stepOut(a);if(!r)return false
  const mind=ph.temper;r.wantsCall=true;ph.law?.crime('evict',r,1.5)
  if(b.nature==='flee')mind.flee(r,mind.SAY.evicted.flee[b.serial%2])
  else if(b.nature==='fight'){mind.say(r,mind.SAY.evicted.fight[b.serial%2],3);r.angry=14;s.fight=3}
  else mind.scold(r,[mind.SAY.evicted.quarrel[b.serial%2],mind.SAY.quarrel[b.serial%3],mind.SAY.quarrel[3],mind.SAY.quarrel[4]],()=>{r.calling={t:0}})
  return true
 }
 function dismiss(a){
  if(a.order)settle(a,false)
  a.b.kettle&&(a.b.kettle.hidden=false)
  a.lip?.drop();a.mixer.stopAllAction();a.model.removeFromParent();world.removeRigidBody(a.hull);staff.delete(a.b.id)
 }
 // At night he sits down behind his counter until somebody comes. He does not
 // pray there: that is done in the mosque only.
 function devout(a,d){
  const lib=ph.village?.lib?.[a.appearance===6?'06':'05'];if(!lib||a.b.type===9)return
  a.devout??=devotion(lib,a.rig.bones);if(!a.devout)return
  const t=now(),quiet=!a.order&&!a.acting.id&&!a.steps.length
  const night=t>2420||t<66
  if(night&&quiet&&d>4.6)a.devout.sit('mat');else if(a.devout.w&&!a.steps.length)a.devout.rise()
 }
 function place(a){
  const p=there(a.b,a.x,0,a.z)
  if(a.z>-.02||a.floor!==.16){const hit=a.z>.02&&ph.cast(p.clone().setY(p.y+.6),DOWN,1.2,a.hull);a.floor=T.MathUtils.damp(a.floor,hit?.6-hit.timeOfImpact:a.z>.02?a.floor:.16,14,1/60);if(a.z<-.05&&abs(a.floor-.16)<.004)a.floor=.16}
  p.y+=a.floor;a.model.position.copy(p);a.model.rotation.y=a.yaw+a.b.a
  a.hull.setNextKinematicTranslation({x:p.x,y:p.y+.81,z:p.z})
 }
 ph.staff=staff;ph.keeperAt=id=>staff.get(id);ph.shopSay=(id,line)=>{const a=staff.get(id);if(a&&!a.order&&!a.devout?.w)voiced(a,line)}
 // One step of a job at a time. Every step says when it is done.
 function walk(a,x,z,dt){
  const dx=x-a.x,dz=z-a.z,d=hypot(dx,dz);if(d<.05){a.want=0;return true}
  const to=atan2(dx,dz),off=near(to,a.yaw);a.yaw+=T.MathUtils.clamp(off,-6*dt,6*dt)
  a.want=abs(off)>.9?0:min(1.15,.35+d*1.6);const go=min(d,a.speed*dt);a.x+=dx/d*go;a.z+=dz/d*go;return false
 }
 const turn=(a,to,dt)=>{const off=near(to,a.yaw);a.want=0;a.yaw+=T.MathUtils.clamp(off,-5*dt,5*dt);return abs(off)<.08}
 function way(a,x,z){
  // Out from behind the counter, or back in again.
  const inside=a.z<.05,out=z>.05,path=[]
  if(inside&&out)path.push(GATE,DOOR);if(!inside&&!out)path.push(...(a.z>.8?[YARD,GAP]:[]),DOOR,GATE)
  if(out&&z>.75&&(inside||a.z<.75))path.push(GAP,YARD)
  if(out&&z<=.75&&a.z>.75)path.push(YARD,GAP)
  return [...path,[x,z]]
 }
 const go=(x,z)=>{let path;return (a,dt)=>{path??=way(a,x,z);while(path.length&&walk(a,...path[0],dt))path.shift();return !path.length}}
 const face=y=>(a,dt)=>turn(a,y,dt)
 const act=(id,meet)=>{let on=false;return (a,dt)=>{a.want=0;if(!on){on=true;a.acting.start(id,typeof meet==='function'?meet(a):meet);return false}return a.acting.id!==id}}
 const run=f=>a=>{f(a);return true}
 const pause=t=>(a,dt)=>{a.want=0;return (t-=dt)<=0}
 const spot=()=>s.p
 // To him, and into his hand.
 function hand(item,then,seated){
  let path=null,to=null,wait=0,stage='go',time=0,told=0
  return (a,dt)=>{
   const b=a.b,p=local(b,spot()),far=hypot(p.x-a.x,p.z-a.z);wait+=dt
   if(hypot(p.x,p.z-1)>9.5||s.riding||s.boating||s.swim||s.fall){a.want=0;if(wait>14&&stage==='go'){settle(a,false);tell(b.title+': ভাই, আপনার জিনিস ফেরত রাখলাম');voiced(a,'ভাই, আপনার জিনিস ফেরত রাখলাম')}if(stage!=='give')return !a.order}
   if(stage==='go'){
    if(seated&&!s.rest){a.want=0;turn(a,0,dt);if(clock-told>7){told=clock;tell('বেঞ্চে বসেন ভাই, এনে দিচ্ছি');voiced(a,'বেঞ্চে বসেন ভাই, এনে দিচ্ছি')}return false}
    const seat=s.rest&&s.seated,f=new V(sin(s.angle-b.a),0,cos(s.angle-b.a)),counter=!s.rest&&p.z>-.1&&p.z<.95&&p.x>-2.8&&p.x<.95
    const roams=[1,10,11,17,7,8,9].includes(b.type)
    if(!counter&&!roams&&p.z>-.1){a.want=0;walk(a,...post(b),dt);if(clock-told>7){told=clock;tell('কাউন্টারে আসেন ভাই');voiced(a,'কাউন্টারে আসেন ভাই')}return false}
    const goal=seat&&s.bench?.over?[p.x-f.x*.02+(a.x<p.x?-.62:.62),p.z+f.z*.1]:counter?[T.MathUtils.clamp(p.x,-2.3,.6),-.98]:seat?[p.x+f.x*.84,p.z+f.z*.84]:(()=>{const c=p.z>.6?[.05-p.x,1.9-p.z]:[1.2-p.x,-.9-p.z],l=hypot(...c)||1;return [p.x+c[0]/l*.82,p.z+c[1]/l*.82]})()
    if(!to||hypot(goal[0]-to[0],goal[1]-to[1])>.22){to=goal;path=way(a,...to)}
    while(path.length&&walk(a,...path[0],dt))path.shift()
    if(!path.length&&(seat||s.speed<.35)&&!s.meet&&s.ground&&!s.jumpStage&&!s.vault&&!s.strike){stage='face';time=0}
    return false
   }
   const want=atan2(p.x-a.x,p.z-a.z),right=turn(a,want,dt);time+=dt
   if(stage==='face'){
    // Across the counter he steps up to it.
    const close=!s.rest&&a.z<0&&p.z>.45
    if(!s.rest)s.meet={go:close?new V(0,0,-.7).transformDirection(b.matrix).multiplyScalar(.7):new V(),face:want+PI+b.a,errand:true}
    const ready=!close&&s.rest||abs(near(want+PI+b.a,s.angle))<.16&&s.speed<.15
    if(far>2.05){s.meet=null;stage='go';return false}
    if(!(right&&ready)&&time<2.2)return false
    const mid=a.model.position.clone().lerp(s.p,counterish(a)?.52:.5);mid.y=(s.rest?s.p.y+.86:s.p.y+1.10)
    const thing=i=>i.good?{thing:show(i.good),r:.03}:i
    a.acting.start('give',{point:mid,...thing(item)});s.use='take';s.with={point:mid,...thing(item),then};stage='give';time=0;return false
   }
   if(time>1.45&&!a.acting.id){if(s.meet?.errand)s.meet=null;a.order?.done?.();settle(a,true);return true}
   if(time>3){if(s.meet?.errand)s.meet=null;settle(a,true);return true}
   return false
  }
 }
 const counterish=a=>a.z<0
 // The thing itself, its middle where the hand is.
 function show(good){
  const o=product(good),box=new T.Box3().setFromObject(o,true),mid=box.getCenter(new V()),size=box.getSize(new V()),g=new T.Group(),k=min(1,.34/max(size.x,size.y,size.z))
  o.position.sub(mid);o.position.y-=min(.03,size.y*.2);const h=new T.Group();h.scale.setScalar(k);h.add(o);g.add(h);return g
 }
 function settle(a,done){const o=a.order;if(!o)return;a.order=null;if(!done)o.back?.();if(!done){a.acting.stop();a.steps=[];if(a.b.kettle)a.b.kettle.hidden=false;if(s.meet?.errand)s.meet=null}}
 const home=b=>[go(...post(b)),face(0)]
 const at=(b,x,y,z)=>there(b,x,y,z),busy=(x,z,time,pace=1)=>act('work',a=>({point:at(a.b,x,1.06,z),until:time,pace}))
 // How each kind of order is carried out.
 const jobs={
  tea:()=>[go(-1.42,-1.0),face(0),run(a=>{a.b.kettle.hidden=true}),act('pour',a=>({point:at(a.b,-1.36,1.2,-.62)})),run(a=>{a.b.kettle.hidden=false;a.acting.start('carry',{cup:'tea'})}),hand({cup:'tea'},'tea')],
  water:()=>[go(-.9,-1.15),face(PI),act('fetch',a=>({cup:'water',shelf:at(a.b,-.9,1.25,-1.72)})),run(a=>a.acting.start('carry',{cup:'water'})),hand({cup:'water'},'water')],
  cig:()=>[go(-.5,-1.15),face(PI),act('fetch',a=>({cig:true,shelf:at(a.b,-.5,1.35,-1.72)})),run(a=>a.acting.start('carry',{cig:true})),hand({cig:true},'smoke')],
  // Dished up at the counter and eaten here.
  meal:(good,seated)=>[go(-.5,-1.0),face(0),busy(-.5,-.52,3.2),run(a=>a.acting.start('carry',{thing:show(good),r:.03})),hand({good},'eat',seated)],
  goods:(good,weigh)=>[...(weigh?[go(-1.3,-1.0),face(0),busy(-1.3,-.5,1.8),go(-.3,-1.0),face(0),busy(-.3,-.5,1.7,.6)]
    :[go(-.8,-1.2),face(PI),act('fetch',a=>({thing:show(good),r:.03,shelf:at(a.b,-.9,1.35,-1.75)}))]),run(a=>a.acting.start('carry',{thing:show(good),r:.03})),hand({good})],
  // Something done to him or for him, without anything changing hands.
  serve:(time,height,pace=1)=>{
   let path,to,t=0,on=false,done=false
   return [(a,dt)=>{
    const b=a.b,p=local(b,s.p),f=new V(sin(s.angle-b.a),0,cos(s.angle-b.a)),hair=b.type===9,k=hair?-(s.bench?.back||.5)-.40:.62,w=hair?.40:0
    if(hypot(p.x,p.z)>8){settle(a,false);return true}
    const goal=height?[p.x+f.x*k-f.z*w,p.z+f.z*k+f.x*w]:[-.5,-1]
    if(!on){
     if(!to||hypot(goal[0]-to[0],goal[1]-to[1])>.25){to=goal;path=way(a,...to)}
     while(path.length&&walk(a,...path[0],dt))path.shift()
     if(path.length)return false
     if(!turn(a,height?atan2(p.x-a.x,p.z-a.z):0,dt))return false
     on=true;if(height&&!s.rest)s.meet={go:new V(),face:s.angle,errand:true}
     if(hair)a.acting.start('trim',{until:time,scalp:()=>skull()?.getWorldPosition(new V())||s.p.clone().setY(s.p.y+height)})
     else a.acting.start('work',{point:height?s.p.clone().setY(s.p.y+height):at(b,-.5,1.06,-.52),until:time,pace})
    }
    a.want=0;t+=dt;if(!a.acting.id&&t>.5&&!done){done=true;if(s.meet?.errand)s.meet=null;a.order?.done?.();settle(a,true);return true}
    return done
   }]
  }
 }
 function order(b,kind,args,done,back){
  const a=staff.get(b.id);if(!a||a.order||a.devout?.w>.2)return false
  a.acting.cancel();a.order={done,back,kind};a.steps=[...jobs[kind](...args),...home(b)];return true
 }
 // A customer of his, one of the village: he goes over to him, brings what he
 // wants from the shelf and weighs or packs it; the barber cuts his hair.
 function attend(a){
  const l=ph.village?.buyers?.(a.b.id)||[];if(!l.length)return
  const p=l[Math.floor(Math.random()*l.length)],b=a.b,q=local(b,new V(p.px,p.py,p.pz)),here=()=>p.leg?.shop===b.id&&p.leg.k==='stay'&&!p.hid&&!p.down&&!p.fray
  if(!sells(a,p))return
  // The tea stall is where the news of the village meets: he hears it and passes it on.
  {const F=ph.folk,w=F?.of(a),v=F?.of(p);if(w&&v){F.met(a,p);if((w.did??={}).news!==p.leg){w.did.news=p.leg;F.gossip(v,w,{most:a.b.type===0?3:1});F.note('duty serve',w)}}}
  if(p.leg.chair){
   if(b.type!==9)return
   const f=[sin(p.yaw-b.a),cos(p.yaw-b.a)],k=-.90,w=.40,x=q.x+f[0]*k-f[1]*w,z=q.z+f[1]*k+f[0]*w,cut=act('trim',()=>({until:16+Math.random()*10,scalp:()=>new V(p.px,p.py+1.36,p.pz)}))
   a.steps=[go(x,z),face(atan2(q.x-x,q.z-z)),(a,dt)=>{if(!here()){a.acting.cancel();return true}return cut(a,dt)},...home(b)];return
  }
  if(b.type===9)return
  const x=T.MathUtils.clamp(q.x,-2.1,.5),X=T.MathUtils.clamp(x+(Math.random()-.5)*1.2,-2.0,.4)
  a.steps=[go(x,-1.02),face(0),pause(1+Math.random()),go(X,-1.15),face(PI),act('work',a=>({point:at(b,X,1.25,-1.7),until:1.6+Math.random(),pace:.7})),go(x,-1.02),face(0),busy(x,-.5,2+Math.random()*2),pause(1.5)]
 }
 // Something happens in front of his shop: he has his goods to mind, and his own heart.
 // In the rain he draws what stands at the edge in under the roof.
 const at_=a=>{const p=a.model.position;return {x:p.x,y:p.y,z:p.z}}
 // What he has taken on for somebody he does from behind his counter.
 function deals(a,dt){
  const d=ph.folk?.of(a)?.deed;if(!d){a.signs=null;return false}const o=ph.folk.deeds.step(d,at_(a),dt);a.signs=o&&!o.go?o.clip:null;if(!o)return false
  turn(a,o.yaw===undefined?0:T.MathUtils.clamp(near(o.yaw,a.b.a),-1.1,1.1),dt);return true
 }
 function stirred(a){
  const F=ph.folk,w=F?.of(a);if(!w?.event)return false
  const e=w.event.e,q=local(a.b,new V(e.x,s.p.y,e.z)),c=F.answer(w,{post:true,d:0});if(!c||c.k==='ignore'||a.b.type===9)return false
  const x=T.MathUtils.clamp(q.x,-2.1,.5),look=()=>face(T.MathUtils.clamp(atan2(q.x-x,q.z+1.02),-1.2,1.2)),hold=t=>{let n=t;return (a,dt)=>(n-=dt)<0};a.acting.stop();a.does=a.chore=null
  if(c.k==='flee')a.steps=[go(x,-1.45),look(),hold(4+4*(1-w.nature.courage)),go(x,-1.02),look(),hold(2)]
  else if(c.k==='guard')a.steps=[go(x,-1.02),look(),hold(2),act('work',()=>({point:at(a.b,x,1.05,-.5),until:3,pace:1})),look(),hold(5)]
  else{a.steps=[go(x,-1.02),look(),hold(5+4*w.nature.curious)];if(c.k==='help'||c.k==='fetch'){const o=F.around(e.x,e.z,24,(o,b)=>b!==a&&o.sort!=='child'&&!b.down)[0];if(o){F.summon(o.w,c.e);F.note('calls help',w)}}}
  F.note('keeper '+c.k,w);return true
 }
 function rained(a){const F=ph.folk,w=F?.of(a);if(!w||a.b.type===9||!ph.sky?.raining()){a.cleared=false;return false}if(a.cleared)return false;a.cleared=true;a.steps=[-1.7,-.6,.4].flatMap(x=>[go(x,-1.02),face(0),act('work',()=>({point:at(a.b,x,1.05,-.45),until:2.2,pace:1}))]);F.note('keeper rain',w);return true}
 // Between two customers he looks to himself: eats what he has brought along, has
 // his tea, or sits it out on his feet when he is worn out. Else there is work.
 function own(a){
  const F=ph.folk,w=F?.of(a);if(!w)return false
  const n=ph.village?.buyers?.(a.b.id)?.length||0,l=[{k:'eat',worth:F.weigh(w,'eat',.14+.74*w.hunger-.06*n)},{k:'tea',worth:F.weigh(w,'tea',.84*w.thirst-.06*n)},{k:'rest',worth:F.weigh(w,'rest',.24+.45*w.tired+.1*w.nature.lazy-.1*n)}],o=F.decide(l)
  if(!o)return false;F.aim(w,o.k,o.worth);F.note('keeper '+o.k,w);a.chored=0
  if(o.k==='rest')a.chore='rest';else{a.acting.start(o.k);if(a.acting.id!==o.k)return false;a.does=o.k;a.chore='stand'}return true
 }
 function busied(a,dt){
  const F=ph.folk,w=F.of(a);a.chored+=dt
  if(a.does){if(a.acting.id===a.does)return true;if(a.chored>4){if(a.does==='eat')F.eat(w,F.serve(w));else w.thirst=0}a.does=a.chore=null;return false}
  if(a.chored>24||w.tired<.35){a.chore=null;w.tired*=.7;return false}return true
 }
 // What is bought of him is paid: who cannot pay is served only by one with a heart.
 const COSTS=[20,10,25,30,20,15,40,30,25,30,50,20]
 function sells(a,p){
  const F=ph.folk;if(!F||p.leg===p.bought)return true;p.bought=p.leg;const v=COSTS[a.b.type]||20;if(F.pay(p,a,v,'goods'))return true
  const w=F.of(a),q=F.of(p);const is=w&&q?F.standing(w,q):null;if(is!=='enemy'&&w&&q&&(is==='friend'||w.nature.kind+.4*F.like(w,q)>.85)){F.feel(q,'treat',.6);F.relate(q,w.id,.06);F.note('on credit',w);return true}
  if(q)F.feel(q,'refused');F.note('cannot pay',q);return false
 }
 function update(dt){
  clock+=dt
  if((look-=dt)<0){
   look=.4
   const close=stores.map(b=>[hypot(b.matrix.elements[12]-s.p.x,b.matrix.elements[14]-s.p.z),b]).filter(([d])=>d<24).sort((a,b)=>a[0]-b[0])
   for(const a of staff.values()){const i=close.findIndex(([,b])=>b===a.b);if(!a.order&&(i<0||i>MOST))dismiss(a)}
   const next=close.slice(0,MOST).find(([d,b])=>d<19&&!staff.has(b.id)&&!b.out);if(next&&!loading&&clock>retry)hire(next[1])
  }
  for(const a of [...staff.values()]){
   const p=local(a.b,s.p),d=hypot(p.x-a.x,p.z-a.z)
   a.want=0;devout(a,d);if(a.chore&&(a.order||a.steps.length)){if(a.does&&a.acting.id===a.does)a.acting.stop();a.does=a.chore=null}
   if(a.steps.length){if(a.steps[0](a,dt))a.steps.shift()}
   else if(!a.devout?.w&&!a.acting.id&&deals(a,dt));
   else if(!a.devout?.w&&!(a.chore&&busied(a,dt))){
    if(!a.steps.length&&!a.acting.id||ph.folk?.of(a)?.event)if(stirred(a)||rained(a)){place(a);continue}
    turn(a,d<5&&p.z>-1?T.MathUtils.clamp(atan2(p.x-a.x,p.z-a.z),-1.1,1.1):0,dt)
    if(d<3.4&&clock-a.said>240&&!s.message&&!s.riding&&(!s.voice||s.voice.quiet)){a.said=clock;s.voice?.aired();ph.temper.say(a,calls[a.b.type])}
    if(!a.steps.length&&!a.acting.id){const l=ph.brain?.shop(a.b);if(l){const q=local(a.b,s.p),x=T.MathUtils.clamp(q.x,-2.1,.5);a.serves=9;if(a.b.type!==9)a.steps=[go(x,-1.02),face(0),run(a=>{if(l!==true)voiced(a,l)}),...Array.from({length:5},()=>(a,dt)=>{const q=local(a.b,s.p);return turn(a,T.MathUtils.clamp(atan2(q.x-a.x,q.z-a.z),-1.1,1.1),dt)}),pause(4)]}}
    if((a.serves=(a.serves??2)-dt)<0&&!a.acting.id&&d>1.4){a.serves=4+Math.random()*7;attend(a)}
    if(!a.steps.length&&(a.rest-=dt)<0&&!a.acting.id&&(a.rest=9+Math.random()*14,d<2.2||!own(a))&&a.b.type!==9){a.acting.start('work',{point:at(a.b,a.x+(Math.random()-.5)*.3,1.05,-.5),until:2.5+Math.random()*2,pace:.7})}
   }
   a.speed=T.MathUtils.damp(a.speed,a.want,9,dt);a.mix=T.MathUtils.damp(a.mix,min(1,a.speed/.55),10,dt)
   a.walk.setEffectiveWeight(a.mix);a.idle.setEffectiveWeight(1-a.mix);a.walk.timeScale=max(.3,a.speed/a.pace)
   place(a)
   // The mixer leaves alone what the clip holds still: undo what the hands and head did.
   a.devout?.undo();if(a.own)for(const [b,q] of a.own)b.quaternion.copy(q)
   a.manner.before();a.mixer.update(dt);a.own??=a.rig.joints.map(b=>[b,new T.Quaternion()]);for(const [b,q] of a.own)q.copy(b.quaternion)
   a.model.updateMatrixWorld(true);a.free=T.MathUtils.damp(a.free,a.acting.id||a.devout?.w?0:1,7,dt);a.manner.update(dt,{still:a.want<.05&&a.speed<.12,speed:a.speed,free:a.free});a.manner.fingers()
   a.acting.update(dt,1);showResident(a,s,ph,dt);if(!a.order)ph.temper.gesture(a,dt);ph.manner?.bones(a,dt);a.devout?.update(dt);a.model.updateMatrixWorld(true);a.acting.seat()
  }
 }
 return {update,order,staff,stores,evict,at:b=>staff.get(b.id),jobs}
}
