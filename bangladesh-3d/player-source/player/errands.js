// What he can do where he is: doors, lamps, beds, benches, and what the
// shopkeepers do for him. Everything offered here is what the buttons show.
import * as T from 'three'
import {homes,bright,dark} from '../structures.js'
import {rests} from '../teahouse.js'
import {setHour,hour,second} from '../sky'
import {keepers} from './keepers.js'
import {fumes} from './fumes.js'
const V=T.Vector3,CREDIT=300,WAGE=300,CIG=10
const bn=n=>String(n).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d])
export function errands(scene,s,c,ph,man,stalls,near){
 const shop=keepers(scene,ph,s,c.tell,c.a,()=>man.rge?.bones.Head,second),smoke=fumes(scene),floors=homes.flatMap(h=>h.floors)
 s.lights??={};s.due??=0;s.cigs??=0
 for(const f of floors)if(f.id in s.lights)f.lamp.on=s.lights[f.id]
 const dim=document.createElement('div');dim.id='sleep';document.body.append(dim)
 let clock=0,list=[],next=0,asleep=null
 const shut=()=>s.custody||s.fall>0||s.swim||s.riding||s.boating||s.pushing||s.carry||s.strike||s.vault||s.meet||ph.police?.driving
 // He pays when he orders. A little credit is given; it is settled after a night's sleep.
 function pay(price){
  if(!price)return null
  if(s.money>=price){s.money-=price;return null}
  if(s.due+price<=CREDIT){s.due+=price;c.tell('বাকি খাতায় লেখা হলো: ৳'+bn(price));return null}
  return 'টাকা নেই, বাকিও ৳'+s.due+'। ঘুমিয়ে উঠলে আজকের কামাই পাবেন।'
 }
 function ask(b,kind,args,price,done){
  if(shut())return 'আগে হাত খালি করুন।'
  const a=shop.at(b.store);if(b.store.out)return 'দোকানে কেউ নেই।';if(!a)return 'দোকানদার আসছেন, একটু দাঁড়ান।'
  if(a.devout?.busy)return a.steps.length?'দোকানদার নামাজ পড়ছেন, একটু দাঁড়ান।':'দোকানদার উঠছেন, একটু দাঁড়ান।'
  if(a.order)return 'আগের কাজটা শেষ হোক ভাই।'
  const cash=s.money>=price,no=pay(price);if(no)return no
  ph.chatter?.own('buy',.1,.7);shop.order(b.store,kind,args,done,()=>{if(cash)s.money+=price;else s.due-=price;c.save()})
  c.a.play('pickup');c.save();return null
 }
 const mend=()=>{s.health=Math.min(100,s.health+30);s.injury=Math.max(0,s.injury-45);s.limp=0;c.tell('ব্যান্ডেজ করা হলো')}
 // [label, price, kind, arguments, afterwards, what must be so first]
 const chair=b=>!s.rest||s.seated!=='sit'?'আগে চেয়ারে বসুন।':null
 const table=()=>s.rest&&s.seated==='sit'?null:'আগে বেঞ্চে বসুন।'
 const eats=[10,11,17]
 function services(b){
  const meal=eats.includes(b.i)?b.goods.map(g=>[g.label+' খান ৳'+g.price,g.price,'meal',[g,true],null,table]):[]
  return {
   0:[['একটা সিগারেট ৳'+CIG,CIG,'cig',[]],['৫টা সিগারেট ৳'+CIG*5,CIG*5,'goods',[cigs],()=>{s.cigs+=5}]],
   1:[['দুধ চা ৳১০',10,'tea',[]],['একটা সিগারেট ৳'+CIG,CIG,'cig',[]],['৫টা সিগারেট ৳'+CIG*5,CIG*5,'goods',[cigs],()=>{s.cigs+=5}],['এক গ্লাস পানি',0,'water',[]],['সিঙ্গাড়া খান ৳১০',10,'meal',[b.goods.find(g=>g.label==='সিঙ্গাড়া'),false]]],
   7:[['জামা বানান ৳২৫০',250,'serve',[4.5,1.25],()=>{const d=s.market,shirt=60;d.owned[shirt]=(d.owned[shirt]||0)+1;d.held=shirt;c.tell('মাপ নেওয়া হলো, জামা তৈরি')}]],
   8:[['ব্যান্ডেজ করান ৳৪০',40,'serve',[4,1.05],mend]],
   9:[['চুল কাটান ৳৬০',60,'serve',[9,1.38,1.7],()=>{s.hygiene=100;s.mood=Math.min(100,s.mood+12);c.tell('চুল কাটা শেষ, আয়নায় দেখেন ভাই')},chair]],
   10:[...meal,['এক গ্লাস পানি',0,'water',[]]],11:meal,17:meal,
   12:[['চাকায় হাওয়া দিন ৳৫',5,'serve',[3.5],()=>c.tell('চাকায় হাওয়া দেওয়া হলো')]],
   13:[['রিচার্জ ৳২০',20,'serve',[3],()=>c.tell('৳২০ রিচার্জ হয়েছে')],['রিচার্জ ৳৫০',50,'serve',[3],()=>c.tell('৳৫০ রিচার্জ হয়েছে')]]
  }[b.i]||[]
 }
 const cigs={label:'সিগারেট',price:CIG*5,type:'p',id:3}
 function serve(b,i){
  const v=services(b)[i];if(!v)return 'নেই'
  const no=v[5]?.(b);if(no)return no
  return ask(b,v[2],v[3],v[1],v[4])
 }
 // Dry goods come from the shelf; what is sold by weight goes on the scales.
 const buy=(b,good,done)=>ask(b,'goods',[good,[2,3,4,5].includes(b.i)||good.type==='s'],good.price,done)
 const inside=f=>{const q=s.p.clone().applyMatrix4(f.inverse);return Math.abs(q.x)<3.5&&q.z<.05&&q.z>-5.5&&Math.abs(q.y-.32)<.7}
 const at=(p,r,h=.9)=>Math.hypot(p.x-s.p.x,p.z-s.p.z)<r&&Math.abs(p.y-s.p.y)<h
 function lamp(f){const on=!bright(f.lamp,dark());f.lamp.on=on;s.lights[f.id]=on;c.a.play('wood');c.tell(on?'বাতি জ্বলল':'বাতি নিভল')}
 // Round whatever stands in the way.
 function head(goal){
  const path=ph.route(s.p,goal.p);if(!path){c.tell('ওখানে যাওয়ার পথ নেই, একটু সরে দাঁড়ান');return false}
  let long=0,at=s.p;for(const q of path){long+=at.distanceTo(q);at=q}
  s.seek={...goal,path,long:long*1.4,time:0,distance:0};return true
 }
 function bed(f,b){
  if(shut()||s.rest||s.jumpStage||!s.ground)return false
  return s.lay=head({p:b.side.clone(),angle:b.face,back:.54,top:b.p.y-b.side.y,bed:{p:b.p,a:b.a}})
 }
 // The seats are known: which side has room for the feet, and whether there is
 // a table in front, over which bench he then steps.
 function sit(q){
  if(shut()||s.rest||s.jumpStage||!s.ground)return false
  const out=new V(Math.sin(q.a),0,Math.cos(q.a)),along=new V(Math.cos(q.a),0,-Math.sin(q.a)),rel=s.p.clone().sub(q),half=q.chair?0:.55,want=T.MathUtils.clamp(rel.dot(along),-half,half)
  // Beside those who sit there already, not on their laps.
  const others=(ph.sitters?.()||[]).filter(o=>Math.hypot(o.px-q.x,o.pz-q.z)<1.4&&Math.abs(o.py-q.y)<1).map(o=>(o.px-q.x)*along.x+(o.pz-q.z)*along.z),k=[want,...[-4,-3,-2,-1,0,1,2,3,4].map(i=>i*half/4)].filter(k=>others.every(o=>Math.abs(o-k)>.5)).sort((a,b)=>Math.abs(a-want)-Math.abs(b-want))[0]
  if(k===undefined){c.tell('বেঞ্চে জায়গা নেই');return false}
  const mid=q.clone().addScaledVector(along,k),ways=[]
  for(const f of q.chair||q.wall?[1]:[1,-1]){
   const face=out.clone().multiplyScalar(f)
   // A wall or a window there is no table: nobody sits with his knees in it.
   if(!q.chair&&[.55,.95].some(h=>ph.cast(mid.clone().setY(q.y+h),face,.80)))continue
   const table=!q.chair&&ph.cast(mid.clone().setY(q.y+.18),face,.62),angle=Math.atan2(face.x,face.z)
   const from=mid.clone().addScaledVector(face,table?-.48:q.chair?.60:q.wall?.53:.46),floor=ph.footing(from.clone().setY(s.p.y))
   if(!floor||Math.abs(floor.y-s.p.y)>.35)continue
   ways.push({p:floor,angle,back:table?-.50:q.chair?.68:q.wall?.58:.51,upright:!!q.chair,top:q.y-floor.y,over:table?.90:0,cost:from.distanceTo(s.p)-(table?1.5:0)})
  }
  const best=ways.sort((a,b)=>a.cost-b.cost)[0];if(!best){c.tell('এখানে বসার জায়গা নেই');return false}
  return head(best)
 }
 function seat(r){
  const seats=[...stalls.filter(b=>Math.hypot(b.g.position.x-s.p.x,b.g.position.z-s.p.z)<12).flatMap(b=>b.store.benches),...homes.filter(h=>Math.hypot(h.x-s.p.x,h.z-s.p.z)<9).flatMap(h=>[...h.benches,...h.floors.flatMap(f=>f.chairs)]),...rests]
  return seats.filter(q=>at(q,r)).sort((a,b)=>a.distanceToSquared(s.p)-b.distanceToSquared(s.p))[0]
 }
 ph.seatNear=()=>{const q=seat(1.35);return q?sit(q):false}
 function sleep(){
  if(asleep||s.seated!=='lie')return false
  asleep={t:0,done:false};return true
 }
 function wake(){
  const at=hour(),night=at>.4&&at<.79
  setHour(night?.83:(at+.13)%1)
  s.fatigue=0;s.energy=100;s.stamina=100;s.health=Math.min(100,s.health+(night?40:12));s.injury=Math.max(0,s.injury-40);s.mood=Math.min(100,s.mood+10);s.hunger=Math.min(90,s.hunger+14);s.thirst=Math.min(90,s.thirst+16)
  let said=night?'সকাল হয়েছে':'একটু ঘুমিয়ে নিলেন'
  if(night){const owed=Math.min(s.due,WAGE);s.due-=owed;s.money+=WAGE-owed;said+=' · কামাই ৳'+WAGE+(owed?', বাকি শোধ ৳'+owed:'')}
  c.tell(bn(said));c.save()
 }
 function find(){
  const out=[],add=(id,label,run)=>out.length<4&&out.push({id,label,run})
  if(asleep)return out
  if(s.rest){
   const up=()=>c.act('ground')
   if(s.seated==='lie'){add('sleep',dark()?'ঘুমান':'একটু ঘুমান',sleep);add('up','উঠুন',up)}
   if(s.seated==='lie'||s.seated==='sit'&&floors.some(f=>f.y+3>s.p.y&&at(f.door,7)&&inside(f))){const f=floors.find(f=>at(f.door,8,2)&&inside(f));if(f&&s.seated==='lie')add('lamp',bright(f.lamp,dark())?'বাতি নেভান':'বাতি জ্বালান',()=>{lamp(f);return true})}
  }
  if(shut())return out
  const b=near()
  if(b){
   const a=shop.at(b.store),busy=a?.order
   if(!busy&&!s.using&&!b.store?.out){
    const all=services(b)
    for(const [i,v] of all.entries())if(out.length<2&&(b.i!==0||i===0)&&!v[5]?.(b))add('do'+i,bn(v[0]),()=>{const no=serve(b,i);if(no)c.tell(no);return !no})
    // Beside a bench the place on the list is for sitting down.
    if(a&&!s.rest&&out.length<3&&!(!s.seek&&seat(1.6)))add('evict','দোকানদারকে বের করে দিন',()=>shop.evict(b.store))
    if(out.length<4&&!b.store.out)add('shop','দোকান: জিনিস কিনুন',()=>{c.openShop('list');return true})
   }
  }
  // The rickshaws on the road, and whoever comes along it.
  const L=!s.rest&&!s.using&&!s.strike&&s.school?.ready&&s.school.lanes
  if(L){
   const k=L.takeable();if(k)add('take','রিকশা কেড়ে নিন',()=>L.take(k))
   const w=!k&&L.stoppable();if(w)add('stop','রিকশা থামান',()=>L.stop(w))
   const q=!k&&!w&&s.school.mind.hail();if(q)add('hail','এই, দাঁড়াও!',()=>s.school.mind.halt(q))
  }
  // Something to eat from the sellers at the school gate.
  const v=!b&&!s.rest&&!s.using&&s.school?.vendor?.()
  if(v)for(const [i,[name,price,use]] of v.goods.entries())add('gate'+i,bn(name+' ৳'+price),()=>{if(shut()||s.jumpStage||!s.ground)return false;const no=pay(price);if(no){c.tell(bn(no));return false}s.use=use;c.a.play('pickup');c.save();return true})
  if(!s.rest&&!s.using){
   for(const f of floors){
    if(!at(f.door,8,2))continue
    if(at(f.door,1.75))add('door',f.open?'দরজা বন্ধ করুন':'দরজা খুলুন',()=>{c.door(f);return true})
    if(inside(f)){
     for(const b of f.beds)if(at(b.side,1.5)||at(b.p,1.5))add('bed','বিছানায় শুয়ে পড়ুন',()=>bed(f,b))
     add('lamp',bright(f.lamp,dark())?'বাতি নেভান':'বাতি জ্বালান',()=>{lamp(f);return true})
    }
   }
   const q=!s.seek&&seat(1.6);if(q)add('sit',q.chair?'চেয়ারে বসুন':'বেঞ্চে বসুন',()=>sit(q))
  }else if(s.rest&&s.seated==='sit')add('up','উঠুন',()=>c.act('ground'))
  if(s.using==='smoke')add('stub','সিগারেট ফেলুন',()=>c.act('smoke'))
  else if(s.cigs>0&&!s.using&&(b||s.rest))add('smoke','সিগারেট ধরান ('+bn(s.cigs)+'টা)',()=>c.act('smoke'))
  return out
 }
 // Smoke from the lit end, and from him after a draw; steam from tea and kettles.
 const o=new V(),v=new V(),r=(k=1)=>(Math.random()-.5)*k
 let trail=0,breath=0,steam=0,warned=false
 function burning(dt){
  const p=s.using==='smoke'&&s.puff
  if(p?.lit){
   if(!warned){warned=true;c.tell('ধূমপান স্বাস্থ্যের জন্য ক্ষতিকর')}
   trail+=dt*(14+16*p.pull);while(trail>1){trail--;smoke.emit(o.copy(p.tip),v.set(r(.03),.12,r(.03)),{size:.010,grow:.10,life:2+Math.random(),alpha:.30})}
   breath+=dt*34*p.breath;while(breath>1){
    breath--;const push=.55+.5*Math.random();v.set(r(.22),-.10+r(.2),1).applyQuaternion(p.ahead).multiplyScalar(push)
    smoke.emit(o.copy(p.mouth),v,{size:.022,grow:.34,life:2.2+Math.random()*1.4,alpha:.34})
   }
  }
  steam+=dt
  if(steam>.13){
   steam=0
   for(const b of stalls)if(b.store.kettle&&!b.store.kettle.hidden&&Math.hypot(b.g.position.x-s.p.x,b.g.position.z-s.p.z)<13){
    o.set(.2,.18,0).applyMatrix4(b.store.kettle.matrix);smoke.emit(o,v.set(r(.05),.22,r(.05)),{size:.015,grow:.16,life:1.5,alpha:.20})
   }
   if(s.using==='tea'&&man.rge){man.rge.bones.RightHand.getWorldPosition(o);o.y+=.09;smoke.emit(o,v.set(r(.03),.1,r(.03)),{size:.012,grow:.07,life:1,alpha:.14})}
  }
 }
 function update(dt){
  if(!(dt>0))return
  clock+=dt;shop.update(Math.min(.05,dt));burning(dt);smoke.update(dt)
  if(s.lay&&!s.seek&&!s.rest)s.lay=false
  if(asleep){
   asleep.t+=dt;const t=asleep.t;dim.style.opacity=t<1.6?t/1.6:t<2.8?1:Math.max(0,1-(t-2.8)/1.6)
   if(t>2.1&&!asleep.done){asleep.done=true;wake()}
   if(t>4.4){asleep=null;dim.style.opacity=0}
  }
  if(clock>next){next=clock+.15;list=find()}
 }
 function choose(id){const v=id==null?list[0]:list.find(x=>x.id===id);if(!v)return false;const ok=v.run();next=0;return ok!==false}
 return {bn,update,choose,lieOn:bed,sitOn:sit,get list(){return list},services,serve,buy,shop,smoke,find}
}
