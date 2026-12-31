// The player lays hands on somebody. Whoever belongs to him hears it and comes:
// the guards, the son, the workers. They shout, they fight with their fists as
// the village does; the women cry for help, one rings the police. And afterwards
// it is not forgotten: they keep him out until he has said that he is sorry.
import {HOUSE} from './roster.js'
import {FRAY} from '../words.js'
const {hypot,atan2,sin,cos,max,min,random}=Math
const GRUDGE=600,FAMILY=['motaleb','saleha','rashed','nadia']
export function alarm({G,S,B,out,P}){
 const {ph,s,c,manor,ground}=G,of=id=>S.minds.get(id),me=p=>hypot(p.x-s.p.x,p.z-s.p.z),A={on:null,grudge:0,calls:0,came:0,thrown:0}
 const inside=()=>{const [a,b]=manor.site.local(s.p.x,s.p.z);return Math.abs(a)<12&&b<8.4&&b>-24},gate=()=>manor.at([.2,11.3,0])
 // Words about the house belong to the house: in the street nobody is told to leave it.
 const home=()=>inside()||me(gate())<9
 const isHouse=m=>HOUSE.includes(m.id),clock=()=>ph.temper?.clock||0
 // One voice after the other, and nobody says the same again at once.
 let hush=0;const said=new Map()
 const shout=(m,id,force)=>{if(!m||!id||!force&&(S.now_()<hush||S.now_()-(said.get(id)??-99)<14))return false;said.set(id,S.now_());hush=S.now_()+out.X.shout(m,id)+.3;return true}
 const spent=m=>m.gone||m.held||m.inCar||m.frozen||(m.floored||-999)>S.now_()-90
 const near=(m,r)=>hypot(m.x-A.on.whom.x,m.z-A.on.whom.z)<r
 const stands=(m,v)=>['family','friend',...v.roles.has('police')?[]:['authority']].includes(m.recognise(v))
 // Who stands by him: his family, his friends, those who work for him.
 function helpers(v){
  const l=S.list.filter(m=>m!==v&&!spent(m)&&!m.woman&&!m.roles.has('police')&&m.traits.courage>=.5&&near(m,isHouse(v)?140:70)&&(isHouse(v)&&isHouse(m)||stands(m,v)||m.voter&&m.traits.courage>.6&&!m.inside&&near(m,22)&&m.opinion(v.id)>=m.opinion('player')))
  return l.sort((a,b)=>(a.voter?40:0)-(b.voter?40:0)+me(a)-me(b)).slice(0,isHouse(v)?7:4)
 }
 // Nothing between the two that a man cannot step through.
 const ray=new ph.R.Ray({x:0,y:0,z:0},{x:0,y:0,z:1})
 function open(m,h=1.15){
  const dx=s.p.x-m.x,dz=s.p.z-m.z,d=hypot(dx,dz);if(d<.7)return true;if(Math.abs(s.p.y-m.y)>.6)return false
  for(const k of [-.2,.2]){ray.origin={x:m.x+dx/d*.3+dz/d*k,y:m.y+h,z:m.z+dz/d*.3-dx/d*k};ray.dir={x:dx/d,y:0,z:dz/d};if(ph.world.castRay(ray,max(.1,d-.6),true,undefined,undefined,undefined,undefined,c=>!c.isSensor()&&(!c.parent()||c.parent().isFixed())))return false}
  return true
 }
 // Where to stand to get at him: beside him, with room round it, on this side of
 // the wall. A man between a desk and a chair is reached from the free floor.
 const free_=(x,z)=>ph.ways.level(Math.round(x*2),Math.round(z*2),s.p.y)>=0
 function beside(m){
  let best=null,val=-1e9;const a0=atan2(m.x-s.p.x,m.z-s.p.z)
  for(const r of [1.1,1.7,2.4,3.1])for(let i=0;i<10;i++){const a=a0+i*.628,x=s.p.x+sin(a)*r,z=s.p.z+cos(a)*r;if(!free_(x,z))continue
   let n=0;for(const [u,w] of [[.5,0],[-.5,0],[0,.5],[0,-.5],[.5,.5],[-.5,-.5],[.5,-.5],[-.5,.5]])n+=free_(x+u,z+w)?1:0
   const v=n*.5-r*.35+cos(i*.628)*.3+random()*.5;if(v>val&&n>=4&&open({x,y:s.p.y,z})){val=v;best={x,z,y:s.p.y}}}
  return best||{x:s.p.x,z:s.p.z,y:s.p.y}
 }
 // Wedged between the furniture where nobody sees him: he comes by another door.
 function round_(m){
  if(open(m)||me(m)<3.5)return null
  return [[-5.6,-15.6],[5.2,-16.6],[-4,-12.6],[1,-12.6],[5.2,-20],[0,6.7]].map(p=>manor.at([...p,0])).filter(w=>me(w)>3.5&&!open(w)).sort((a,b)=>me(a)-me(b))[0]
 }
 function*defend(m,delay){
  yield*S.wait(delay);if(!A.on)return;const v=A.on.whom
  if(m.inside){m.inside=false;yield*S.wait(.2)}
  m.seat=null;m.clip=null;m.fsm.to('fighting');A.came++
  let t=0,cried=random()*1.5,look=0,free=false,blind=false,dt=0,held=0,best=1e9,fails=0
  try{while(A.on&&!spent(m)){
   const a=B.actor(m),d=me(m)
   if((cried-=dt||.05)<0&&d<26){cried=5+4*random();const id=v.id==='motaleb'&&A.on.blows?(m.id==='rashed'?'w4':m.roles.has('guard')?'w3':'w5'):isHouse(v)&&home()?'w8':null;if(id)shout(m,id);else if(S.now_()>=hush){hush=S.now_()+4;S.say(m,S.any(m,FRAY.rage))}}
   if(a?.out||a?.beaten>(m.roles.has('guard')?1:0)&&!(a.angry>0)&&!a.fall){m.floored=S.now_();return}
   if((look-=dt)<0){look=.3;const v=!!a&&d<8&&open(m);free=v||free&&d<3&&!blind;blind=!v}
   if(a&&d<8&&!a.fall&&free){
    // From here on he fights as everybody in the village does.
    a.away=null;a.brave=true;a.fearful=0;a.quarrel=null;a.riled=clock()+6;if(!(a.angry>2))a.angry=5
    held=0;best=1e9;t+=dt=yield;continue
   }
   if(a){a.angry=0;a.riled=0;a.away=a.quarrel=null;a.fearful=0}
   if(a?.fall){dt=yield;continue}
   const at={x:s.p.x,z:s.p.z},to=beside(m),walk=S.go(m,to,{pace:3.7,stop:.5,most:14,state:'fighting'});let k=0
   while(A.on){dt=yield;const r=walk.next(dt);k+=dt;const n=me(m);if(n<best-.4){best=n;held=0}else held+=dt;if(r.done||held>2.5||k>.5&&(n<8&&B.actor(m)&&open(m)||hypot(at.x-s.p.x,at.z-s.p.z)>2.5))break}
   walk.return?.();m.want=null;look=0
   // He gets nowhere here: a few steps to one side, and on from there.
   if(held>2.5){held=0;best=1e9;const y=random()*6.28,q={x:m.x+sin(y)*2.4,z:m.z+cos(y)*2.4};if(++fails>2&&A.on?.house){const w=round_(m);if(w){fails=0;m.x=w.x;m.z=w.z;m.y=w.y;const a=B.actor(m);if(a){a.body.setTranslation({x:w.x,y:w.y+a.h/2+.03,z:w.z},true);a.vx=a.vz=0}else B.clear(m)}}yield*S.go(m,q,{pace:2.4,stop:.6,most:1.6,state:'fighting'})}
   if(me(m)<3&&!B.actor(m)){m.face=atan2(s.p.x-m.x,s.p.z-m.z);m.clip='angry';yield*S.wait(.4);m.clip=null}else dt=yield
  }}finally{m.clip=null;m.want=null;m.face=undefined;const a=B.actor(m);if(a){a.angry=0;a.riled=0;a.tell=null}m.fsm.to('idle')}
 }
 // Those who cannot fight keep away from him, cry out, and one of them rings.
 function*panic(m,rings){
  yield*S.wait(.4+random());m.seat=null;m.clip=null;if(m.woman)shout(m,isHouse(m)?'w6':null)
  if(me(m)<9)yield*S.go(m,S.away(m,s.p,11),{pace:3,state:'fleeing',most:9})
  if(rings){m.face=atan2(s.p.x-m.x,s.p.z-m.z);yield*S.wait(1);if(m.id!=='shafiq'||!A.on?.place||!shout(m,'w7',true))S.say(m,S.any(m,S.lines.police));yield*S.stay(m,{time:4.5,clip:'phone',state:'alert'});m.remember('called-police',{weight:.6});ph.law?.summon?.({name:m.nick||m.name});A.calls++}
  let t=0;while(A.on&&t<40){m.clip='cower';t+=yield}m.clip=null
 }
 // He himself gets away from the fists, behind those who help him.
 function*beset(m){
  m.seat=null;m.clip=null;let t=0
  while(A.on&&t<90){const a=B.actor(m);if(!a||!a.away&&!(a.angry>0)&&!a.fall){if(me(m)<8)yield*S.go(m,S.away(m,s.p,12),{pace:2.8,state:'fleeing',most:5});else{m.face=atan2(s.p.x-m.x,s.p.z-m.z);m.clip='angry';yield*S.wait(.5);m.clip=null}}t+=yield}
  m.clip=null;m.face=undefined
 }
 // `only`: nobody was struck, he is merely not to be here; then his men come and that is all.
 function start(v,only){
  const now=S.now_();A.on={whom:v,since:now,last:now,blows:0,house:isHouse(v),place:isHouse(v)&&home()}
  if(!only)v.order({name:'beset',pri:7.5,run:()=>beset(v)})
  helpers(v).forEach((m,i)=>m.order({name:'defend',pri:8,run:()=>defend(m,.5+i*.45+random()*.5)}))
  if(only)return;out.mission.hit?.(v);const rest=S.list.filter(m=>m!==v&&!spent(m)&&!m.inside&&!m.has('defend')&&!m.roles.has('police')&&near(m,30)&&(A.on.house&&isHouse(m)||stands(m,v)))
  const rings=rest.find(m=>m.id==='shafiq')||rest.find(m=>!m.roles.has('nophone'))||rest[0]
  for(const m of rest)m.order({name:'panic',pri:6.8,run:()=>panic(m,m===rings)})
  if(A.on.house&&!rings){const o=of('shafiq');if(o&&!spent(o))o.order({name:'panic',pri:6.8,run:()=>panic(o,true)})}
 }
 function stop(why){
  const o=A.on;if(!o)return;A.on=null;o.whom.drop('beset')
  // Kept out of the house is who struck somebody there, or one of the family anywhere.
  if(o.place||FAMILY.includes(o.whom.id))A.grudge=GRUDGE
  if(o.house){const v=o.whom.id==='motaleb'&&!spent(o.whom)?o.whom:null
   if(why!=='held'&&me(o.whom)<22&&v&&o.blows&&!B.actor(v)?.fall)shout(v,'w9',true)
   if(why==='beaten')c.tell('চেয়ারম্যানের লোকেরা আপনাকে হারিয়ে দিল');else if(o.place&&home())c.tell('চেয়ারম্যানের বাড়িতে এখন আপনার ঢোকা নিষেধ। গেটে গিয়ে মাফ চাইতে পারেন।')}
 }
 // Every blow of his that lands, on whomever it lands.
 function struck(a,name){
  const m=a.mind_||a.crowd?.mind;if(!m||m.roles.has('police'))return
  const now=S.now_(),k=name==='shove'?.5:1
  m.relate('player',{like:-.16*k,trust:-.14*k});m.remember('struck',{who:'player',weight:.6+.3*k,good:-1});m.feel({fear:.12*k,anger:.25*k});m.health=max(.25,m.health-.04*k)
  // In the great brawl of the story everybody is at blows already.
  if(out.mission.fightAt?.on)return
  if(A.on&&(A.on.whom===m||m.has('defend'))){A.on.last=now;if(A.on.whom===m){A.on.blows+=k;if(m.id==='motaleb'&&A.on.blows>=2)shout(m,'w1')}
   if(m===A.on.whom&&(A.on.blows>=3||a.vital<62)&&!a.away&&!a.fall)ph.temper?.flee(a,null)
   return}
  m.shoved=(m.shoved_>now-20?m.shoved||0:0)+k;m.shoved_=now;if(m.shoved<1)return
  if(!A.on||A.on.last<now-4&&!A.on.house){if(A.on)stop();start(m);A.on.blows=k
   if(m.id==='motaleb')shout(m,inside()?'w2':'w1',true);else if(m.id==='karim')shout(m,'w12',true)
   for(const o of S.list)if(o!==m&&!o.inside&&stands(o,m)&&hypot(o.x-m.x,o.z-m.z)<60)o.relate('player',{like:-.2,trust:-.2})}
 }
 // ---- every frame ---------------------------------------------------------------------------
 let hooked=null,out_=0,warned=-99,there=0,swing=null
 A.tick=dt=>{
  if(ph.struck&&ph.struck!==hooked){const was=ph.struck;hooked=ph.struck=(a,name)=>{was(a,name);try{struck(a,name)}catch(e){out.errors.push('alarm '+(e.stack||e))}}}
  A.grudge=max(0,A.grudge-dt)
  // Going for one who sits: he gets up, and the next one lands.
  if(s.strike&&s.strike!==swing&&!s.custody){for(const m of S.list)if(m.seat&&!m.inCar&&!m.frozen&&!m.inside&&me(m)<1.7&&!m.has('beset')&&(m.x-s.p.x)*sin(s.angle)+(m.z-s.p.z)*cos(s.angle)>.2*me(m)){if(!A.on)start(m);if(m.id==='motaleb')shout(m,inside()?'w2':'w1');if(!m.has('beset'))m.order({name:'beset',pri:7.5,run:()=>beset(m)});break}}
  swing=s.strike
  const o=A.on
  if(o){
   if(s.voice?.quiet)s.voice.aired()
   const now=S.now_()
   if(s.custody||s.jail)stop('held')
   else if(s.beat>0||o.beat){
    // Beaten: they stop at once, carry him to the gate and shut it behind him.
    o.beat=(o.beat||0)+dt;for(const m of S.list)if(m.has('defend')){m.drop('defend')}
    if(o.beat>1&&!o.told){o.told=true;shout(S.list.filter(m=>m.roles.has('guard')&&!m.inside).sort((a,b)=>me(a)-me(b))[0],o.place?'w8':null,true)}
    if(!s.beat&&!s.fall&&!s.down||o.beat>14){const put=o.house&&inside();stop('beaten');if(put){A.thrown++;out.mission.run_?.((function*(){yield*out.U.dark('গার্ডরা আপনাকে ধরে গেটের বাইরে রেখে এল',()=>{const p=manor.at([.2,13.4,0]);s.p.set(p.x,ground(p.x,p.z)+.1,p.z);s.fight=0;ph.place?.()})})(),'out')}}
   }else{
    const far=o.house?!inside()&&me(o.whom)>18&&me(gate())>16:me(o.whom)>30,fighters=S.list.some(m=>m.has('defend'))
    out_=far?out_+dt:0;if(out_>7||now-o.last>(fighters?100:25))stop('away')
   }
   return
  }
  // Not wanted there: he is told so once, and then they come for him.
  if(A.grudge>0&&inside()&&!s.custody&&!out.mission.scene&&!s.riding){
   const g=S.list.filter(m=>m.roles.has('guard')&&!spent(m)&&!m.inside).sort((a,b)=>me(a)-me(b))[0];there+=dt
   if(g&&there>1&&S.now_()-warned>25){warned=S.now_();shout(g,'w10',true);if((g.doing()?.pri??0)<6)g.order({name:'warn',pri:6,*run(){yield*S.go(g,()=>({x:s.p.x+1.2,z:s.p.z+1.2,y:s.p.y}),{pace:2.4,stop:1,most:9});g.face=atan2(s.p.x-g.x,s.p.z-g.z);g.clip='stop';yield*S.wait(4);g.clip=null;g.face=undefined}})}
   if(g&&there>14){there=0;start(g,true);g.order({name:'defend',pri:8,run:()=>defend(g,.1)})}
  }else there=max(0,there-dt*2)
 }
 // To say that he is sorry, at the gate or to himself.
 A.offers=add=>{
  if(!A.grudge||A.on||s.custody||s.fight>0)return;const m=of('motaleb'),fine=min(500,max(0,s.money|0))
  if(me(gate())<2.6||m&&!m.inside&&!m.inCar&&me(m)<3)add('sorry','মাফ চান'+(fine?' (৳'+String(fine).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d])+' জরিমানা)':''),()=>{s.money-=fine;A.grudge=0;for(const id of HOUSE){const o=of(id);if(!o)continue;o.anger=0;o.relate('player',{like:.22,trust:.15});const b=B.actor(o);if(b){b.fearful=0;b.beaten=0}}if(m&&!m.inside&&me(m)<12)shout(m,'w11',true);c.tell('চেয়ারম্যান এবারের মতো মাফ করলেন। এখন ঢুকতে পারেন।');c.save?.()})
 }
 // Somebody who hears of it from his own mind and wants to join.
 A.join=function*(m,e){if(!A.on||spent(m)||m.has('defend'))return;m.order({name:'defend',pri:8,run:()=>defend(m,0)});yield}
 A.save=()=>({g:Math.round(A.grudge)});A.load=o=>{A.grudge=o?.g||0}
 return A
}
