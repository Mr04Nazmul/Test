// The chairman, his household, Karim's people, the officers and the voters have a
// schedule and the schemes of the election. What they lack and feel weighs in
// with that: a hungry one goes to eat, a worn out one sits down, a poor one does
// not leave his work, and somebody kind goes over to one who is sad. A mission
// has the first word: its tasks stand above these, and nobody is called from them.
import {weather,umbrella,patience} from '../npc/brain/life.js'
const {hypot,max}=Math
export function needs({S,ph,P,hour}){
 const F=ph.folk,done={eat:0,tea:0,rest:0,share:0,without:0,comfort:0,rain:0,hears:0,deed:0},of=m=>F.of(m);if(!F)return {done}
 const bad=m=>m.inCar||m.fsm.state==='sleeping'||m.has?.('react')||m.seat!=null&&m.fsm.state==='working'
 const count=(k,m)=>{done[k]++;F.note(k,of(m))}
 const stall=m=>{const q=P.at('teastall',m);return {...q,d:hypot(q.x-m.x,q.z-m.z)}},lodge=m=>m.home&&{x:m.home[0],z:m.home[1],y:m.home[2],d:hypot(m.home[0]-m.x,m.home[1]-m.z)}
 const open=()=>hour()>6&&hour()<21.5,FOOD=15,TEA=10
 const friend=m=>{let b=null,l=.3;for(const o of S.list)if(o!==m&&!o.gone&&!o.frozen&&!o.inCar&&hypot(o.x-m.x,o.z-m.z)<12&&(o.doing()?.pri??0)<2){const v=F.like(o,m);if(v>l&&F.gives(o,m,FOOD)){l=v;b=o}}return b}
 // He thinks the way out first: bought at the stall, at home, or asked for.
 function way(m){const w=of(m),shop=open()?stall(m):null,home=lodge(m),from=w.money<FOOD&&shop?friend(m):null,r=F.means(w,{price:FOOD,shop:shop&&shop.d,home:home&&home.d,food:w.house.pantry+w.house.purse,giver:from&&hypot(from.x-m.x,from.z-m.z)});return r&&{...r,shop,home,from}}
 // In the rain: to the nearest roof, each by his own nature, and on when it is over.
 const roofed=m=>ph.shelter?.over(m.x,m.y??ph.ground?.(m.x,m.z)??2,m.z)
 const wet=m=>{
  if(m.sheltered>F.age)return .93;if(m.slot){ph.shelter.leave(m.slot);m.slot=null}if((m.wetting||-1)>F.age)return .9;const w=of(m);if(!ph.sky?.raining()||bad(m)||m.lod>1||m.range>75||!ph.shelter||(m.rained||-1)>F.age||m.dining||m.sipping)return -1
  const r=roofed(m);if(r===null)return -1;if(r){m.rained=F.age+8;return -1}
  m.seeks??={};const q=ph.shelter.find(m.seeks,m.x,m.z,m.y??2,{far:true});if(q===undefined)return -1;m.seeks=null;m.dry=q
  const a=weather(w,{hard:ph.sky.shower.k,storm:ph.sky.stormy(),cover:umbrella(w),dry:q?hypot(q.x-m.x,q.z-m.z):null});F.note('rain '+a.k,w);if(a.k!=='shelter'||!q){m.rained=F.age+40;return -1}m.wetting=F.age+12;return .9
 }
 // People come to the chairman and his rival with what troubles them: he hears them out.
 const asks=m=>{
  const w=of(m);if(!/chairman/.test(w.who.job)||bad(m)||m.lod>1||(m.heard||-1)>F.age)return -1;let b=0;m.plea=null
  for(const q of F.around(m.x,m.z,9,(v,o)=>v!==w&&v.sort!=='child'&&o.traits&&!o.frozen&&!o.inCar&&(o.doing?.()?.pri??0)<2)){const v=q.w,x=.24+.3*w.nature.kind+.14*w.nature.pride+.5*max(v.sad,v.stress,v.money<60?.45:0,v.anger)+.15*F.like(m,q.b);if(x>b){b=x;m.plea=q.b}}
  return m.plea?F.weigh(w,'help',b):-1
 }
 // What he has taken on for somebody: the steps come from npc/brain/deeds.js.
 const L={
  deed:{id:'deed',score:m=>{const d=of(m).deed;return d&&!bad(m)?d.worth:-1},task:m=>{const w=of(m),d=w.deed;return d&&{key:'deed',*run(){count('deed',m);let dt=.03;const at={x:0,y:0,z:0};while(w.deed===d){at.x=m.x;at.z=m.z;at.y=m.y;const o=F.deeds.step(d,at,dt);if(!o)return;if(o.go){const gx=o.x,gz=o.z;const walk=S.go(m,()=>({x:gx,z:gz}),{pace:o.pace,stop:o.stop,most:3});let r=walk.next(0);while(!r.done&&w.deed===d){dt=yield;at.x=m.x;at.z=m.z;const q=F.deeds.step(d,at,dt||.03);if(!q||!q.go||hypot(q.x-gx,q.z-gz)>1){walk.return?.();break}r=walk.next(dt)}}else{if(o.yaw!==undefined)m.face=o.yaw;m.clip=o.clip;dt=yield}}m.clip='idle'}}}},
  rain:{id:'rain',score:wet,task:m=>{const q=m.dry,w=of(m);return q&&{key:'rain',*run(){if(m.slot)ph.shelter.leave(m.slot);m.slot=ph.shelter.take(q);m.sheltered=F.age+22;m.wetting=-1;count('rain',m);try{yield*S.go(m,{x:q.x,z:q.z},{pace:2.2*F.vigour(w),stop:.35,most:20});m.face=q.yaw;let t=0;const long=patience(w,ph.sky.stormy());while(t<long&&ph.sky.raining()){m.sheltered=F.age+4;m.clip='idle';yield*S.wait(1.5);t+=1.5}}finally{m.sheltered=0;if(m.slot){ph.shelter.leave(m.slot);m.slot=null}m.rained=F.age+30}}}}},
  hears:{id:'hears',score:asks,task:m=>{const o=m.plea;m.heard=F.age+180;return o&&{key:'hears',*run(){const w=of(m),v=of(o);yield*S.go(m,()=>o,{pace:1.25,stop:1.3,most:12});if(!S.chat(m,o,9))return;yield*S.wait(5);v.stress*=.6;v.anger*=.7;F.feel(v,'comfort',.6);if(v.money<60&&w.money>200&&w.nature.kind>.35)F.share(m,o,50);F.relate(v,w.id,.08);F.gossip(v,w,{again:3,most:3});count('hears',m)}}}},
  eat:{id:'eat',score:m=>{const w=of(m);if(m.dining)return .98;if(w.hunger<.62||bad(m)||w.meal!==null)return -1;if((m.fed||-1)>F.age)return -1;return F.weigh(w,'eat',.12+.74*w.hunger)},task:m=>{
   const c=way(m),w=of(m);if(!c){m.fed=F.age+60;F.feel(w,'hungry',.5);count('without',m);return null}
   return {key:'eat',*run(){
    F.aim(w,'eat',w.hunger,c.path.join('>'));let paid=false
    for(const k of c.path){
     if(k==='shop')yield*S.go(m,c.shop,{pace:1.2*F.vigour(w)})
     if(k==='home')yield*S.go(m,c.home,{pace:1.2*F.vigour(w)})
     if(k==='ask'){yield*S.go(m,()=>c.from,{pace:1.2,stop:1.1,most:14});m.face=Math.atan2(c.from.x-m.x,c.from.z-m.z);m.clip='talk';yield*S.wait(3);m.clip='idle';if(!F.share(c.from,m,FOOD)){m.fed=F.age+60;return}count('share',c.from)}
     if(k==='buy'){if(!F.pay(w,null,FOOD,'food')){m.fed=F.age+60;return}paid=true;m.clip='pay';yield*S.wait(1.4)}
    }
    const part=paid?1:F.serve(w);m.dining=true;try{yield*S.stay(m,{time:14,clip:'eat',state:'seated'})}finally{m.dining=false}F.eat(w,part);m.fed=F.age+90;count('eat',m)}}}},
  tea:{id:'tea',score:m=>{const w=of(m);if(m.sipping)return .97;if(w.thirst<.72||bad(m)||m.sort==='child'||!open()||(m.sipped||-1)>F.age)return -1;const q=stall(m);return q.d>55?-1:F.weigh(w,'tea',.84*w.thirst-q.d*.003,{cost:TEA})},task:m=>({key:'tea',*run(){const w=of(m);F.aim(w,'tea',w.thirst);m.sipped=F.age+200;yield*S.go(m,stall(m),{pace:1.15*F.vigour(w)});if(!F.pay(w,null,TEA,'tea'))return;m.sipping=true;try{yield*S.stay(m,{time:12,clip:'eat',state:'seated'})}finally{m.sipping=false}w.thirst=0;w.stress*=.7;count('tea',m)}})},
  comfort:{id:'comfort',score:m=>{const w=of(m);if(w.nature.kind<.5||bad(m)||(m.cheered||-1)>F.age||m.lod>1)return -1;let b=0;m.sorry=null;S.grid.near(m.x,m.z,9,o=>{if(o===m||o.gone||o.frozen||o.lod>1||(o.doing()?.pri??0)>1)return;const v=of(o);if(v.sad>.3){const x=.3+.45*w.nature.kind+.35*v.sad+.25*F.like(m,o);if(x>b){b=x;m.sorry=o}}});return m.sorry?F.weigh(w,'comfort',b):-1},task:m=>{const o=m.sorry;m.cheered=F.age+150;if(!o)return null;return {key:'comfort',*run(){yield*S.go(m,()=>o,{pace:1.3,stop:1.3,most:12});if(S.chat(m,o,8)){F.met(m,o);count('comfort',m)}}}}},
 }
 // What two of them say to each other is news for the one brain as well, and what
 // the cast does in the open the village sees. Of the schemes of a mission nobody
 // learns in this way: those are told by the mission itself.
 const chat=S.chat;S.chat=(a,b,t)=>{const r=chat(a,b,t);if(r)F.gossip(of(a),of(b));return r}
 const TOLD={fight:'fight',argument:'quarrel'};S.on('*',e=>{const k=TOLD[e.kind];if(k&&e.who&&e.who!=='player'&&!e.quiet)F.happen(k,{who:S.of(e.who),whom:e.whom&&S.of(e.whom),x:e.x,z:e.z})})
 // A procession, a loudspeaker on a rickshaw, a horn, the police coming: no news, but
 // whoever is near hears it and makes up his mind whether to look.
 const LOUD={gathering:34,loudspeaker:28,police:30,horn:14},last={};S.on('*',e=>{const r=LOUD[e.kind];if(!r||e.x===undefined||e.kind==='horn'&&e.who==='player'||F.age-(last[e.kind]??-99)<4)return;last[e.kind]=F.age;F.notice(e.kind,{x:e.x,z:e.z,loud:r,who:e.who})})
 S.wishes.push(L.deed,L.eat,L.tea,L.comfort,L.rain,L.hears)
 // What was there already now asks how he is as well.
 const by=id=>S.wishes.find(w=>w.id===id),day=by('routine'),rest=by('rest'),d0=day.score,r0=rest.score,t0=rest.task
 day.score=m=>{const w=of(m),s=S.slot(m);return d0(m)+(w.money<60&&s&&!/sleep|rest|loiter|visit/.test(s.what)?.10:0)}
 rest.score=m=>{const w=of(m);return max(r0(m),w.tired>.78&&!bad(m)?F.weigh(w,'rest',.28+.45*w.tired+.1*w.nature.lazy):0)}
 rest.task=m=>{const t=t0(m);return {...t,*run(){const w=of(m);F.aim(w,'rest',w.tired);yield*t.run();w.tired*=.5;count('rest',m)}}}
 return {done,way,L}
}
