// Everybody under one roof: `ph.folk`. Whatever draws and moves them (the village,
// the school, the residents, the shops, the police, the vehicles for hire, the
// society of politics), each of them is one person here, with one purse, one heart
// and one memory, and goes on living when nobody draws him any more.
//   of(body)            the person of somebody, whatever kind of body he has
//   event(kind,body,o)  something was done to him; his family hears of it
//   seen(kind,x,z,r)    something happened there: those near by saw it
//   pay, share, met     money and words between two
//   on(kind,f)          for whoever wants to know of it
//   offer(kind,f)       one more thing people may wish for (for what comes later)
// Near him who plays they are thought about three times a second, further off once
// in some seconds, and those without a body in long strides, by the hour of day.
import {person,live,wage,feel,remember,relate,bond,weigh,learn,aim,means,eat,vigour,mood,confidence,clamp,pack,unpack,liking,hash,plan,decide,felt,recall,memories,dreads,EVENTS,JOBS} from './person.js'
import {house,enter,kinship,closeness,bring,provide,serve,packed,unpacked,MEAL} from './house.js'
import {spec,doing,redirect} from './bodies.js'
import {news} from './news.js'
import {ties} from './ties.js'
import {deeds,missions} from './deeds.js'
import {duty,fulfil,respond,shaken,grave} from './life.js'
const {min,max,abs,hypot}=Math
export const VERSION=3
// Older forms of the saved list are brought up to the present one here, step by step.
// 1: nobody knew any news yet.
// 2: there were no missions yet.
const UPDATE={1:o=>({...o,v:2}),2:o=>({...o,v:3})}
export function folk({time=()=>0,hour=()=>12,DAY=2727,saved=null,me=()=>({x:0,z:0}),sources=()=>[],harm=null,sight,dark,believed}={}){
 const people=new Map(),houses=new Map(),waiting=new Map(),purses=new Map(),hooks=new Map(),offers=new Map()
 const out={people,houses,cost:{ms:0,lived:0},errors:[],done:{},day:0,age:0,hour,time}
 const note=(k,w)=>{out.done[k]=(out.done[k]||0)+1;const l=w&&(w.acts??=[]);if(l){l.push([k,Math.round(out.age)]);if(l.length>10)l.shift()}}
 out.note=note
 // ---- what was kept ------------------------------------------------------------------
 // A game saved before there was any of this has nothing here: everybody begins anew.
 function take(o){
  if(!o||typeof o!=='object'||!Number.isFinite(o.v)||o.v>VERSION)return false
  for(let v=o.v;v<VERSION;v++){if(!UPDATE[v])return false;o=UPDATE[v](o)}
  if(Number.isFinite(o.d))out.day=o.d;N.load(o.n);for(const [id,p] of Object.entries(o.p||{}))waiting.set(id,p);for(const [id,h] of Object.entries(o.h||{}))purses.set(id,h);return true
 }
 // What is known of what has happened, and who stands how with whom.
 const N=news({people,person:b=>W(b),like:(a,b)=>out.like(a,b),queue:()=>queue,age:()=>out.age,sight,dark,place:b=>where(b),note:(k,w)=>note(k,w),tell:(k,e)=>tell(k,e),believed:(w,i,e)=>believed?.(w,i,e)})
 const T=ties({like:(a,b)=>out.like(a,b),opinion:(a,id)=>N.opinion(a,id),note:(k,w)=>note(k,w),tell:(k,e)=>tell(k,e)})
 Object.assign(out,{news:N,ties:T,gossip:(a,b,o)=>{a=W(a);b=W(b);return a&&b?N.gossip(a,b,o):0},happen:(k,o)=>N.happen(k,o)})
 // kin, friend, enemy, known or stranger; `b` may be 'player'.
 out.standing=(a,b)=>{a=W(a);b=b==='player'?b:W(b);return a&&b&&a!==b?T.standing(a,b):null}
 Object.assign(out,{cry:tell,fail,me,learn});out.deeds=deeds(out);out.missions=missions(out);out.ask=out.deeds.ask;out.deed=out.deeds.give
 out.kept=take(saved);if(out.kept)out.missions.load(saved.q)
 // ---- who is who ------------------------------------------------------------------------
 const home=id=>{let h=houses.get(id);if(!h){h=house(id);h.day=out.day-1;const o=purses.get(id);if(o){unpacked(h,o);purses.delete(id)}houses.set(id,h)}return h}
 function make(id,o,passing){
  let w=people.get(id);if(w)return w
  w=person(id,o);w.passing=!!passing;w.t=out.age;w.seen=out.age;const p=waiting.get(id);if(p){unpack(w,p);if(p[5])N.unpack(w,p[5]);waiting.delete(id);w.back=true}
  w.house=home(w.who.house??'of '+id);enter(w.house,w);people.set(id,w);return w
 }
 // One of the society of politics thinks with a mind of his own: what he feels and
 // owns there is what he feels and owns here, not a second copy of it.
 function join(m){
  const o=spec.mind(m),fresh=!people.has(o.id),w=make(o.id,o),back=w.back;if(!fresh&&w.m===m)return w
  w.m=m;if(back)m.money=w.money
  for(const k of ['fear','anger','health','money'])Object.defineProperty(w,k,{get:()=>m[k],set:v=>{m[k]=v},enumerable:true,configurable:true})
  const T=m.traits;Object.assign(w.nature,{courage:T.courage,temper:T.aggression,honest:T.honesty,curious:T.curiosity,kind:T.warmth,pride:T.pride,thrift:T.greed});m.soul=w;return w
 }
 out.of=b=>{
  if(!b)return null;b=redirect(b);if(b.soul)return b.soul;if(typeof b==='string')return people.get(b)||null
  if(b.traits&&b.fsm)return b.soul=join(b)
  const o=spec(b);if(!o)return null;const w=make(o.id,o,o.passing);b.soul=w;return w
 }
 const W=w=>w&&w.who?w:out.of(w)
 out.kin=(a,b)=>{a=W(a);b=W(b);return a&&b&&a.house===b.house?kinship(a.house,a,b):null}
 // How much the one likes the other: what they always thought of each other, the
 // blood, and what has been between them.
 out.like=(a,b)=>{a=W(a);b=W(b);if(!a||!b)return .4;if(a.m&&b.m)return a.m.opinion(b.id);return liking(a.id,b.id,a.who.house!=null&&a.house===b.house,bond(a,b.id).like)}
 // ---- between two ----------------------------------------------------------------------------
 function tell(k,e){for(const f of hooks.get(k)||[])try{f(e)}catch(x){fail(x)}}
 function fail(e){if(out.errors.length<20)out.errors.push(String(e?.stack||e))}
 out.on=(k,f)=>{(hooks.get(k)||hooks.set(k,[]).get(k)).push(f);return()=>{const l=hooks.get(k);l.splice(l.indexOf(f),1)}}
 out.offer=(k,f)=>{offers.set(k,f);return()=>offers.delete(k)}
 out.offered=(w,ctx)=>{const l=[];for(const [k,f] of offers){const o=f(w,ctx);if(o)l.push({k,...o})}return l}
 out.event=(kind,b,{who=null,k=1,x,z}={})=>{
  const w=W(b);if(!w||!EVENTS[kind])return null;feel(w,kind,k);remember(w,kind,{who,x:x??w.at?.x,z:z??w.at?.z});if(who&&who!==w.id)relate(w,who,EVENTS[kind].good*.1)
  tell(kind,{w,who,k,x,z});tell('*',{kind,w,who,k,x,z});return w
 }
 out.seen=(kind,x,z,r=12,o={})=>{let n=0;for(const e of queue)if(e.w&&e.w.at&&e.w!==o.not&&hypot(e.w.at.x-x,e.w.at.z-z)<r&&e.w.doing!=='sleep'){const k=(o.k??1)*(1-.6*hypot(e.w.at.x-x,e.w.at.z-z)/r);feel(e.w,kind,k);remember(e.w,kind,{who:o.who,x,z});n++}return n}
 out.pay=(a,b,v,what='paid')=>{a=W(a);b=b&&W(b);v=Math.round(v);if(!a||!(v>=0)||a.money<v)return false;a.money-=v;if(b){b.money+=v;feel(b,'paid');if(what!=='fare'||hash(a.id+b.id)<.6)N.gossip(a,b)}note('pay',a);tell('pay',{a,b,v,what});return true}
 // Who has enough and a heart for the other one gives him what he lacks.
 out.gives=(a,b,v)=>{a=W(a);b=W(b);if(!a||!b||a===b||a.m&&a.m.frozen)return false;const l=out.like(a,b),kin=out.kin(a,b);return a.money>=v*(kin?1.3:2.2)&&weigh(a,'share',.28+.45*a.nature.kind+.45*l+(kin?.25:0)-.35*a.nature.thrift)>.62}
 out.share=(a,b,v)=>{
  a=W(a);b=W(b);if(!out.gives(a,b,v)){if(a&&b){feel(b,'refused');relate(b,a.id,-.07);note('refuse',a);const p=a.at;if(p)N.happen('refused',{who:a,whom:b,...spot(p),k:1})}return false}
  a.money-=v;b.money+=v;feel(a,'gave');feel(b,'treat');remember(b,'treat',{who:a.id});remember(a,'gave',{who:b.id});relate(b,a.id,.12);relate(a,b.id,.04);note('share',a);if(a.at)N.happen('treat',{who:a,whom:b,...spot(a.at)});N.gossip(b,a);T.standing(b,a);return true
 }
 // Two have talked: it does both good, the sad one most, if the other has a heart.
 out.met=(a,b)=>{
  a=W(a);b=W(b);if(!a||!b||a===b)return
  for(const [x,y] of [[a,b],[b,a]]){const sad=x.sad>.3||x.stress>.55;feel(x,sad&&y.nature.kind>.5?'comfort':'talk');if(sad&&y.nature.kind>.5){remember(x,'comfort',{who:y.id});note('comfort',y)}relate(x,y.id,sad&&y.nature.kind>.5?.07:.03)
   // An angry man spoils the temper of the other one a little, a merry one lifts it.
   x.joy=clamp(x.joy+.08*(y.joy-.5));if(y.anger>.4)x.anger=clamp(x.anger+.08*x.nature.temper)}
  N.gossip(a,b,{most:out.like(a,b)>.6?2:1});T.standing(a,b);T.standing(b,a)
 }
 const spot=p=>({x:p.x,z:p.z})
 // ---- what happens before them --------------------------------------------------------------
 // Whoever saw or heard it has it on his mind for a moment: those who move him ask
 // `answer` what he does about it. One that is no news (a horn, a speech) is `notice`d.
 const struck=(w,e,saw)=>{if(w.doing==='sleep'||w.passing&&!w.body)return;if(w.event&&w.event.e!==e&&grave(w.event.e.kind)>grave(e.kind)&&out.age-w.event.t<8)return;if(w.event?.e===e&&w.event.saw>=saw)return;w.event={e,saw,t:out.age};w.next=0;if(w.eyes?.e!==e&&(saw||w.at&&hypot(w.at.x-e.x,w.at.z-e.z)<16))w.eyes={e,x:e.x,z:e.z,kind:e.kind,t:out.age,till:out.age+3+5*w.nature.curious};shaken(w,{kind:e.kind,saw},{d:w.at?hypot(w.at.x-e.x,w.at.z-e.z):20})}
 const LIVE=new Set(['accident','run','hit','fight','quarrel','rob'])
 out.on('news',({i})=>{if(!LIVE.has(i.kind)||i.at_&&out.age-i.at_<9)return;i.at_=out.age;const e=i.event=!i.event||out.age-i.event.t>25?{kind:i.kind,i,x:i.x,z:i.z,who:i.who,whom:i.whom,t:out.age,helped:null,fetched:null,stirred:0}:i.event;for(const w of i.saw||[])if(w.id!==e.who&&w.id!==e.whom)struck(w,e,1);for(const w of i.heard||[])struck(w,e,0)})
 out.notice=(kind,{x,z,loud=20,who=null}={})=>{const e={kind,x,z,who,whom:null,t:out.age,stirred:0};for(const q of queue)if(q.w.at&&hypot(q.w.at.x-x,q.w.at.z-z)<loud*(q.b.inside||q.b.hid?.3:1)){const m=q.w.noticed??={};if(out.age-(m[kind]??-999)<(kind==='horn'?7:50))continue;m[kind]=out.age;struck(q.w,e,1)}return e}
 // He has been told of it by one who ran for help.
 out.summon=(w,e)=>{w.event={e,saw:0,t:out.age,asked:true};w.next=0}
 out.answer=(w,c={})=>{
  const q=w.event;if(!q)return null;w.event=null;const e=q.e;if(out.age-q.t>9||!w.at)return null
  const d=hypot(w.at.x-e.x,w.at.z-e.z),v=e.whom&&people.get(e.whom)||null,o={kind:e.kind,saw:q.saw,whom:e.whom,who:e.who,helped:!!e.helped&&e.helped!==w.id,fetched:!!e.fetched}
  if(q.asked){const r=respond(w,{...o,fetched:true,helped:false,saw:1},out,{...c,d:min(d,8),victim:v,reach:false});return r&&{...r,k:r.k==='flee'||r.k==='ignore'&&w.nature.kind>.45?'help':r.k,e,d,v,asked:true}}
  const r=respond(w,o,out,{...c,d,victim:v});if(!r)return null;note('sees '+r.k,w);e.stirred++;if(r.k==='help')e.helped??=w.id;if(r.k==='fetch')e.fetched=w.id
  if(r.k!=='ignore')out.aim(w,r.k,r.worth,e.kind);return {...r,e,d,v}
 }
 out.duty=(w,c)=>duty(w,out,{hour:hour(),list:[],...c});out.fulfil=(w,v,k)=>fulfil(w,v,out,k)
 // Those near a place, the nearest first: who could come and help, whom one may ask for work.
 out.around=(x,z,r,f=()=>true)=>{const l=[];for(const q of queue){const p=q.w.at;if(!p||q.w.doing==='sleep'||q.b.inside||q.b.hid)continue;const d=hypot(p.x-x,p.z-z);if(d<r&&f(q.w,q.b))l.push({w:q.w,b:q.b,d})}return l.sort((a,b)=>a.d-b.d)}
 out.serve=w=>serve(w.house,w)
 // ---- their hours ------------------------------------------------------------------------------
 const meals=h=>h>=6.8&&h<8.6||h>=12.6&&h<14.6||h>=19.8&&h<22
 function stay(w,dt,what,h){
  const at=what==='home'||what==='sleep'
  // Home again: what he has earned goes into the one purse, and there is a plate for him.
  if(at&&!w.in){w.in=true;if(w.earned>0){bring(w.house,w);w.earned=0}}else if(!at&&what!=='eat')w.in=false
  let d=what;if(what==='home'&&(w.hunger>.42&&meals(h)||w.hunger>.8)&&w.meal===null)d='eat'
  if(d==='eat'&&w.meal===null&&w.hunger>.15){w.meal=w.paid?(w.paid=false,1):serve(w.house,w);if(w.meal<1)feel(w,'hungry',.6)}
  if(w.meal!==null){const floor=w.meal>=1?.05:.5;w.hunger=max(min(w.hunger,floor),w.hunger-dt/28);w.thirst=max(.08,w.thirst-dt/40);if(w.hunger<=floor+.001){if(w.meal>=1)feel(w,'fed');w.meal=null}}
  if(d==='work'||what==='ride'&&w.who.job==='puller'){const v=(w.owed||0)+wage(w,dt,DAY/24),n=Math.floor(v);w.owed=v-n;if(n){w.money+=n;w.earned=(w.earned||0)+n}}
  live(w,dt,d)
 }
 out.stay=stay
 // Nobody sees him: what he is at follows from the hour and from his trade.
 function away(w,dt,from){
  let left=min(dt,DAY*2),h=from
  while(left>0){
   const d=min(left,70);h=(h+d/DAY*24)%24
   const what=h<5.4||h>=22.4?'sleep':meals(h)?'home':w.sort==='child'?h>9&&h<16?'study':h>=16&&h<18.4?'play':'home':w.who.job==='housewife'||w.who.job==='elder'?h<18?'stand':'home':h>=8&&h<17.4?w.tired>.9?'sit':'work':h<20?'talk':'home'
   stay(w,d,what,h);if(w.company>.9)w.company=.4;if(w.bored>.9)w.bored=.3;if(w.thirst>.8)w.thirst=.2;left-=d
  }
  w.seen=out.age
 }
 out.away=away
 // ---- a little in every frame -------------------------------------------------------------------
 let queue=[],look=0,at=0,last=null,idle=null,turn=null,passer=null
 const near=d=>d<32?.34:d<95?1:5
 function gather(){
  const P=me();queue=[];N.tick()
  for(const l of sources())for(const b of l||[]){if(!b)continue;const w=out.of(b);if(!w)continue;const q=where(b);if(q){(w.at??={x:0,z:0}).x=q.x;w.at.z=q.z}queue.push({w,b:redirect(b),d:q?hypot(q.x-P.x,q.z-P.z):999});w.seen=out.age;w.body=out.age}
  queue.sort((a,b)=>a.d-b.d)
 }
 const where=b=>b.px!==undefined&&b.px===b.px?{x:b.px,y:b.py,z:b.pz}:b.model?.position||(b.traits&&b.x!==undefined?b:b.x!==undefined&&b.z!==undefined&&!b.b?b:null)
 out.where=where;out.sight=sight
 // Out of sight people meet too: now and then one tells the next what he knows.
 function meets(w){if(w.passing||w.doing==='sleep'||out.age-(w.chats||-99)<14)return;w.chats=out.age;if(passer&&passer!==w&&(w.knows?.size||passer.knows?.size)&&Math.random()<.1+.15*w.nature.social)N.gossip(w,passer,{again:200});passer=w}
 // Who stands there talking with somebody else, in whatever part of the game.
 function beside(w){w.chats=out.age;for(const q of queue)if(q.w!==w&&/talk|stand|rest|sit/.test(q.w.doing)&&q.w.at&&hypot(q.w.at.x-w.at.x,q.w.at.z-w.at.z)<2.3){N.gossip(w,q.w);relate(w,q.w.id,.008);return}}
 out.tick=dt=>{
  if(!(dt>0))return;const t0=performance.now();out.age+=dt;let n=0
  try{
   const t=time(),h=hour();if(last!==null){let j=t-last;if(j<-DAY/2){j+=DAY;out.day++}
    // He slept, or the clock was put on: all of them have lived through these hours too.
    if(j>40&&j<DAY)for(const w of people.values()){away(w,j,(h-j/DAY*24+24)%24);w.t=out.age}}last=t
   if((look-=dt)<0){look=.45;gather();at=0}
   out.deeds.tick(dt);out.missions.tick(dt)
   const budget=26;for(;at<queue.length&&n<budget;at++){const e=queue[at],w=e.w,d=out.age-w.t;if(d<near(e.d))continue;w.t=out.age;n++;stay(w,min(d,12),doing(e.b,w,h),h);if(w.doing==='talk'&&e.d<95&&w.knows?.size&&out.age-(w.chats||-99)>20)beside(w);else if(e.b.b===undefined&&e.b.model===null||e.b.hull&&!e.b.model)meets(w);if(w.at&&harm)harm(w,e)}
   // Those without a body, two at a time, and the houses, one at a time.
   for(let i=0;i<2&&people.size;i++){idle??=people.values();const r=idle.next();if(r.done){idle=null;break}const w=r.value,d=out.age-w.t;if(out.age-(w.body||0)<3||d<15)continue;if(w.passing&&out.age-(w.body||0)>40){people.delete(w.id);w.house.of.delete(w.id);w.house.kin=null;if(!w.house.of.size)houses.delete(w.house.id);continue}w.t=out.age;n++;away(w,d,(h-d/DAY*24+24)%24);meets(w)}
   turn??=houses.values();const r=turn.next();if(r.done)turn=null;else{const o=r.value;if(h>=6.2)provide(o,out.day);if(o.faded!==out.day){if(o.faded!==undefined)for(const w of o.of.values())T.fade(w);o.faded=out.day}
    // Those who sit at home together talk of what the day has brought.
    if(o.of.size>1){const l=[...o.of.values()].filter(w=>w.in&&w.doing!=='sleep');if(l.length>1){const i=Math.random()*l.length|0,j=(i+1+(Math.random()*(l.length-1)|0))%l.length;N.gossip(l[i],l[j],{again:30,most:2})}}}
  }catch(e){fail(e)}
  out.cost.lived=n;out.cost.ms+=(performance.now()-t0-out.cost.ms)*.05
 }
 Object.defineProperty(out,'queue',{get:()=>queue})
 // ---- to keep ----------------------------------------------------------------------------------------
 // Those who were seen last, and every house that is not as it began. Written only
 // when the game is saved: the list makes itself at that moment.
 out.save=(most=420)=>{
  const p={},h={},l=[...people.values()].filter(w=>!w.passing).sort((a,b)=>(b.body||0)-(a.body||0)||(b.long.length-a.long.length)).slice(0,most)
  for(const w of l){const o=pack(w),k=N.pack(w);if(k.length){while(o.length<5)o.push(0);o.push(k)}p[w.id]=o;h[w.house.id]=packed(w.house)}
  let n=l.length;for(const [id,o] of waiting){if(n++>=most)break;p[id]=o}for(const [id,o] of purses)if(Object.keys(h).length<most)h[id]??=o
  return {v:VERSION,d:out.day,n:N.save(),q:out.missions.save(),p,h}
 }
 // The game is saved every few seconds; the list need not be made anew each time.
 let list=null,made=-99;out.record={toJSON(){if(!list||out.age-made>12){made=out.age;list=out.save()}return list}}
 // What one may be told of him, for whoever shows or asks it later.
 out.report=b=>{const w=W(b);if(!w)return null;const r=v=>+v.toFixed(2);return {id:w.id,...w.who,nature:undefined,mood:mood(w),confidence:r(confidence(w)),needs:{hunger:r(w.hunger),thirst:r(w.thirst),tired:r(w.tired),company:r(w.company),bored:r(w.bored),play:r(w.play)},feels:{joy:r(w.joy),sad:r(w.sad),anger:r(w.anger),fear:r(w.fear),stress:r(w.stress)},health:r(w.health),money:w.money,purse:w.house.purse,pantry:w.house.pantry,family:[...w.house.of.values()].filter(o=>o!==w).map(o=>[o.id,kinship(w.house,w,o)]),goal:w.goal,doing:w.doing,memories:memories(w).map(e=>[e.kind,e.who]),friends:[...w.ties||[]].filter(e=>e[1]==='friend').map(e=>e[0]),enemies:[...w.ties||[]].filter(e=>e[1]==='enemy').map(e=>e[0]),knows:[...w.knows?.values()||[]].map(e=>({...N.list.get(e.i),saw:undefined,heard:undefined,...e}))}}
 Object.assign(out,{weigh,learn,aim,means,eat,vigour,mood,confidence,feel,remember,relate,bond,plan,decide,felt,recall,memories,dreads,closeness,MEAL,hash,JOBS})
 return out
}
