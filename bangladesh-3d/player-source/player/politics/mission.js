// ক্ষমতার লড়াই: from the first word in the chairman's office to the count of the
// votes, and what comes of it. The mission waits until he takes it; once taken it
// each stage has something for him to do, and the next begins when that is done, not
// by the clock; what there is to do depends on whose side he is on (E.q holds how far
// he has come in this stage). What he does changes how it ends.
import * as T from 'three'
import layout from '../../layout.json'
import {clock} from '../school/clock.js'
import {HOMES} from './places.js'
import {WORKERS,HOUSE} from './roster.js'
import {bn} from './ui.js'
import {said} from './stagecraft.js'
import {tally,choice,wish} from './vote.js'
const {hypot,min,max,atan2,sin,cos,PI,random,floor,abs,round}=Math
export const STAGES=[null,
 {id:'news',name:'নির্বাচনের ঘোষণা'},{id:'posters',name:'পোস্টার লাগানো'},{id:'mics',name:'মাইকে প্রচার'},{id:'doors',name:'ঘরে ঘরে প্রচার'},
 {id:'money',name:'রাতের গোপন বৈঠক'},{id:'rally',name:'জনসভা ও মিছিল'},{id:'vote',name:'ভোটের দিন'},{id:'after',name:'ফলাফলের পরে'}]
const RUHUL=['ruhul','tara','selim','nurul'],POLL=[366,50,0]
export function mission({G,S,out,P}){
 const {s,c,ph,ground,setNow,now,school,manor}=G,{U,X,K,B,car,life,fleet,fights:F}=out,of=id=>S.of(id),dist=(a,b)=>hypot(a.x-b.x,a.z-b.z),me=p=>hypot(p.x-s.p.x,p.z-s.p.z),W=(x,z,yaw)=>P.W(x,z,yaw),wait=S.wait,any=l=>l[random()*l.length|0],bnk=v=>bn(round(v))
 const fresh=()=>({stage:0,t:0,side:null,talked:false,offer:null,ev:0,reported:false,told:false,bribe:null,pasted:{tal:0,ana:0},own:0,houses:0,heard:0,helped:0,votes:null,voted:null,winner:null,ending:null,chair:'motaleb',broken:null,since:0,jobs:0,arrested:[],done:false,probe:false,dirty:0,q:{}})
 const M={E:fresh(),STAGES,scene:null,errors:out.errors,log:[],get on(){return M.E.stage>0&&M.E.stage<9}};let E=M.E
 const jobs=[],run=(g,name='')=>{const j={g,name,dead:false};jobs.push(j);return j},stopJobs=()=>{for(const j of jobs.splice(0)){j.dead=true;try{j.g.return()}catch(e){out.errors.push(String(e))}}}
 const voters=()=>S.list.filter(m=>m.voter),sideOf=m=>m.party==='tal'?1:-1,men=k=>(k==='tal'?WORKERS:RUHUL).map(of).filter(m=>m&&!m.gone&&!m.held),boss=k=>of(k==='tal'?'motaleb':'karim'),other=k=>k==='tal'?'ana':'tal',camp=k=>k==='tal'?P.CAMP:P.KCAMP
 // ---- what moves a voter ------------------------------------------------------------------
 const sway=(m,k,v)=>{const q=k==='tal'?1:-1,T_=m.traits;m.lean=max(-1.2,min(1.2,m.lean+q*v*(1.15-.5*abs(m.lean))*(m.opinion('player')>.5?1.05:1)));m.stirred=(m.stirred||0)+abs(v);return m.lean}
 const swayAll=(k,v,ok=()=>true)=>{for(const m of voters())if(ok(m))sway(m,k,v*(.6+.8*m.seed()))}
 M.sway=sway;M.swayAll=swayAll
 const pay=(n,why)=>{s.money+=n;c.tell('৳'+bnk(n)+' পেলেন'+(why?' · '+why:''));out.sound('sip',s.p,.2)}
 const rep=(who,like,trust,kind,w=.6)=>{const m=of(who);if(!m)return;m.relate('player',{like,trust});kind&&m.remember(kind,{who:'player',weight:w,good:Math.sign(like)})}
 // ---- where posters may hang: every wall by the road that is really there --------------------------
 let walls=null
 function survey(){
  walls=[];const V=T.Vector3,o=new V(),d=new V(),shops=layout.buildings.filter(b=>/^shop-/.test(b.id))
  for(const b of shops){const front=b.z<100?1:-1
   for(const side of [-1,1])for(let k=0;k<3;k++){const z=b.z+front*(2.1-k*.8),x=b.x+side*5.1;o.set(x,ground(x,z)+1.65,z);d.set(-side,0,0);const h=ph.cast(o,d,3.2);if(!h)continue;const n=h.normal||{x:side,y:0,z:0},t=h.timeOfImpact;d.set(-side,0,0);o.z+=.2;const e=ph.cast(o,d,3.2);if(!e||abs(e.timeOfImpact-t)>.06||t<.45||t>2.6)continue;walls.push({x:x-side*(t-.03),y:o.y,z,yaw:side*PI/2,sx:x-side*(t-.55),sz:z})}
   for(const e of [-3.4,-3.0,3.0,3.4]){const x=b.x+e,z=b.z+front*8.2;o.set(x,ground(x,z)+1.6,z);d.set(0,0,-front);const h=ph.cast(o,d,4.2);if(!h)continue;const t=h.timeOfImpact;o.x+=.18;const q=ph.cast(o,d,4.2);if(!q||abs(q.timeOfImpact-t)>.06||t<.5)continue;walls.push({x,y:o.y,z:z-front*(t-.03),yaw:front>0?0:PI,sx:x,sz:z-front*(t-.55)})}}
  return walls
 }
 const ROPES=[[-18.5,95.9,-18.5,104.1],[1.5,95.9,1.5,104.1],[21,95.9,21,104.1],[45,95.9,45,104.1],[66,95.9,66,104.1],[24.4,120,30.2,120.7]]
 M.walls=()=>walls||survey();M.free=()=>M.walls().filter(w=>!w.by)
 // ---- films --------------------------------------------------------------------------------------
 const L=(x,z,h=0)=>{const p=manor.at([x,z,0]);return {x:p.x,y:p.y+h,z:p.z}},place=(m,n)=>{const p=P.at(n,m);car.riders&&m.inCar&&car.leave;m.tasks.forEach(t=>t.it?.return?.());m.tasks=[];m.seat=null;m.inside=false;B.clear(m);m.x=p.x;m.z=p.z;m.y=p.y;m.yaw=p.seat?.yaw??p.yaw??0;return p}
 const sitAt=(m,n,pri=5)=>{const p=place(m,n);m.order({name:'scene',pri,*run(){yield*S.stay(m,{time:1e6,clip:null,at:p.seat,yaw:p.seat?p.seat.yaw:p.yaw,state:p.seat?'seated':'working'})}})},leaveScene=()=>{for(const m of S.list)if(m.has('scene'))m.drop('scene')}
 function*film(g){if(M.scene)return;M.scene=true;X.begin();try{yield*g}finally{X.end();U.hush();leaveScene();M.scene=null}}
 const chief=()=>of(E.chair==='karim'?'karim':'motaleb')
 function*meeting(){
  const mota=of('motaleb'),pa=of('shafiq'),gate=of('mofiz')
  if(car.trip&&(mota.inCar||pa.inCar||car.where!=='garage')){c.tell('চেয়ারম্যান সাহেব বাইরে আছেন, ফিরলে আসুন');return}
  yield*film((function*(){
   // The gatekeeper lets him in.
   const g=L(2.0,10.3);place(gate,'gatekeeper');Object.assign(gate,{x:g.x,z:g.z,y:g.y});const st=L(.2,11.6);s.p.set(st.x,st.y+.05,st.z);ph.place();gate.order({name:'scene',pri:5,*run(){gate.clip=null;for(;;){gate.face=atan2(s.p.x-gate.x,s.p.z-gate.z);yield}}})
   X.cut(L(5.2,14.6,2.2),L(.6,9.6,1.35),{fov:42,drift:[-.12,0,-.10]});yield*X.turn(gate,.8);yield*X.say(gate,'p1',{name:'দারোয়ান মফিজ'});manor.want.front=true;sitAt(mota,'desk');const q=place(pa,'pa');pa.order({name:'scene',pri:5,*run(){for(;;){pa.face=mota.x&&atan2(s.p.x-pa.x,s.p.z-pa.z);yield}}})
   yield*X.walk([L(0,9.2),L(0,6.4)],1.45);X.cut(L(-6.4,-4.4,3.1),L(-1.6,2.5,1.2),{fov:48,follow:()=>({x:s.p.x,y:s.p.y+1.2,z:s.p.z})});yield*X.walk([L(-1.2,3),L(-3,-2),L(-3.4,-9)],1.7);manor.want.front=false
   X.cut(L(-1.0,-11.6,2.0),L(-5.0,-14.4,1.4),{fov:44,follow:()=>({x:s.p.x,y:s.p.y+1.25,z:s.p.z})});yield*X.walk([L(-5.6,-13.6),L(-5.6,-15.4),L(-4.7,-17.6)],1.4)
   X.cut(L(-6.7,-21.9,1.95),L(-4.4,-18.6,1.3),{fov:52,follow:()=>({x:s.p.x,y:s.p.y+1.3,z:s.p.z})});yield*X.walk([L(-4.7,-18.7),L(-4.35,-19.75)],1.1);yield*X.turn(mota,.5)
   const on=()=>{X.cut(L(-4.0,-19.45,1.62),L(-4.9,-21.45,1.16),{fov:36,drift:[-.012,0,-.012]})},wide=()=>X.cut(L(-6.9,-19.0,1.95),L(-4.4,-20.7,1.05),{fov:50,drift:[.03,0,-.02]}),him=()=>X.cut(L(-5.3,-21.0,1.52),L(-4.35,-19.75,1.42),{fov:40})
   on();yield*X.say(mota,'c1');wide();yield*X.say(mota,'c2');on();yield*X.say(mota,'c3');him();mota.clip=null
   const a=yield*U.ask('আপনি কী বলবেন?',['আপনার সঙ্গে কাজ করব।','আগে ভেবে দেখি।','আমি এসবের মধ্যে নাই।']);E.talked=true;E.offer=a;on()
   if(a===0){yield*X.say(mota,'c4');rep('motaleb',.3,.25,'joined');rep('karim',-.1,-.1);E.side='tal'}else if(a===1){yield*X.say(mota,'c5');rep('motaleb',-.02,0)}else{yield*X.say(mota,'c6');mota.clip='angry';mota.feel({anger:.35});yield*wait(.6);mota.clip=null;rep('motaleb',-.3,-.25,'refused');E.side='free'}
   E.stage=max(1,E.stage);E.t=0;const e=L(.2,11.4);U.reel(true);yield*U.dark(a===0?'আপনি মোতালেব চেয়ারম্যানের দলে যোগ দিলেন':a===1?'সময় আছে। গ্রামে নির্বাচনের হাওয়া লাগছে…':'আপনি স্বাধীন রইলেন',()=>{s.p.set(e.x,e.y+.05,e.z);ph.place()})
  })());M.next=1
 }
 // To the other side: Karim takes his hand.
 function*join(){const k=of('karim');yield*film((function*(){k.order({name:'scene',pri:5,*run(){for(;;){k.face=atan2(s.p.x-k.x,s.p.z-k.z);yield}}});const d=max(.01,me(k)),ux=(s.p.x-k.x)/d,uz=(s.p.z-k.z)/d;yield*wait(.35);X.cut({x:s.p.x+ux*.55+uz*.62,y:s.p.y+1.62,z:s.p.z+uz*.55-ux*.62},{x:k.x,y:k.y+1.35,z:k.z},{fov:44,follow:()=>({x:k.x,y:k.y+1.35,z:k.z})});yield*X.turn(k,.6);yield*X.say(k,'k1');yield*wait(.3)})());E.side='ana';E.q.brief=true;rep('karim',.35,.3,'joined');rep('motaleb',-.4,-.35,'betrayed');rep('rashed',-.3,-.3,'betrayed');c.tell('আপনি করিম সাহেবের পক্ষে যোগ দিলেন');c.save()}
 const own=()=>E.side==='tal'||E.side==='ana'?E.side:null,name_=k=>k==='ana'?'করিম সাহেব':'চেয়ারম্যান সাহেব'
 const known=()=>E.told||E.reported||E.exposed
 const toTal=()=>{E.side='tal';E.q.want=null;rep('motaleb',.25,.2,'joined');rep('karim',-.1,-.1);c.tell('আপনি এখন তালগাছ মার্কার কর্মী');c.save()}
 const putOut=(k,line)=>{if(E.side!==k)return;E.side='free';E.hold=0;drop('me');E.q.brief=E.q.asked=false;c.tell(line);c.save()}
 // Who lifts his hand against his own side is no longer one of them.
 M.hit=v=>{if(!M.on)return;const k=HOUSE.includes(v.id)||v.party==='tal'?'tal':v.party;if(k)putOut(k,(k==='tal'?'চেয়ারম্যান':'করিম সাহেব')+' আপনাকে দল থেকে বের করে দিলেন')}
 // The campaign is made by day.
 function*day(){const h=hour();if(h>17.5||h<6.5)yield*hourTo(420,'পরদিন সকাল')}
 // ---- the stages -----------------------------------------------------------------------------------
 const hourTo=(sec,line)=>U.dark(line,()=>setNow(sec)),hour=()=>out.hour()
 const loops=(m,name,g,pri=3)=>m&&!m.held&&m.order({name,pri,*run(){m.inside=false;yield*g(m)}})
 const end=name=>{for(const m of S.list)m.drop(name)}
 const D={}
 // Karim is to be found among his people.
 const atCamp=()=>{const k=of('karim');if(!k.inCar)loops(k,'campaign',function*(m){for(;;){yield*S.go(m,P.off(P.KCAMP,.2,-2.0),{pace:1.4});yield*S.stay(m,{time:14,clip:any(['talk','talk','watch']),yaw:P.KCAMP[2]+PI,state:'working'})}},2.6)}
 // 1. The word goes round.
 D.news={*run(){
  yield*day()
  K.camp('tal',camp('tal'));K.camp('ana',camp('ana'));for(const k of ['tal','ana'])for(const m of [...men(k),of(k==='tal'?'rashed':'anis')])loops(m,'campaign',function*(m){for(;;){yield*S.go(m,P.camp(camp(k),1+floor(m.seed()*7)),{pace:1.5});yield*S.stay(m,{time:10+10*random(),clip:any(['work','talk','poster','talk']),state:'working'})}})
  atCamp()
  // People come together over tea and at the stalls, and they have one thing to talk of.
  const l=voters().filter(m=>+m.id.slice(1)%8<2);l.forEach((m,i)=>loops(m,'news',function*(m){const a=i/12*2*PI,C=i<12?[-13,97.3]:i<18?[16,102.4]:[46,97.6],r=i<12?1.6+.5*(i%2):1.3,p=W(C[0]+r*sin(a)*1.35,C[1]+r*cos(a)*.75);yield*S.go(m,p,{pace:1.35});for(;;){yield*S.stay(m,{time:9+6*random(),clip:any(['talk','talk','watch','idle']),yaw:atan2(C[0]-p.x,C[1]-p.z),state:'talking'});if(random()<.3&&me(m)<14&&s.voice?.quiet&&(s.voice.aired(),true))X.shout(m,m.woman?any(['v2','v20','v17']):any(['v5','v6','v13','v18']),false);sway(m,random()<.5?'tal':'ana',.02)}}))
  S.emit('gathering',{x:-13,z:97,loud:40})
  const f=yield*hire('easybike',[100,100],[-40,100],'officer');if(!f)return;const g=mic(f,'a3',null,24);for(const p of [[-40,100],[26.5,150],[84,172],[60,100],[-60,100]])yield*f.drive(p,5);g.dead=true;f.end()
 },line:()=>!E.heard?'বাজারের চায়ের দোকানে গিয়ে মানুষের কথা শুনুন':E.q.want?'করিম সাহেবের কার্যালয়ে গিয়ে তাঁর সাথে কথা বলুন':own()&&!E.q.brief?(E.side==='tal'?'চেয়ারম্যানের':'করিম সাহেবের')+' নির্বাচনী কার্যালয়ে গিয়ে কাজ বুঝে নিন':'ঠিক করুন, আপনি কার পাশে থাকবেন',
 k:()=>E.heard?.5:(E.q.tea||0)/14,mark:()=>!E.heard?W(-13,97):E.q.want?(k=>({x:k.x,y:k.y,z:k.z}))(of('karim')):own()&&!E.q.brief?W(...camp(E.side)):null,
 tick(dt){const q=E.q
  if(!E.heard&&me({x:-13,z:97})<6.5&&(q.tea=(q.tea||0)+dt)>7){E.heard=1;c.tell('চায়ের দোকানে সবাই নির্বাচনের কথাই বলছে')}
  // He belongs to nobody yet: now he has heard them, and says where he stands.
  if(E.heard&&!own()&&!q.asked&&!q.want&&!U.asking&&!M.scene&&!out.alarm.on&&!(s.fight>0)&&!s.custody){q.asked=true;run((function*(){
   const l=[['ana','করিম সাহেবের পক্ষে কাজ করব।'],['free','কারও পক্ষে না, নিজের মতো থাকব।']];if(E.offer!==2&&!out.alarm.grudge)l.unshift(['tal','চেয়ারম্যানের পক্ষে কাজ করব।'])
   const a=l[yield*U.ask('নির্বাচনে আপনি কার পাশে থাকবেন?',l.map(q=>q[1]))]?.[0];if(a==='tal')toTal();else if(a==='ana')E.q.want='ana';else{E.side='free';E.q.said=true}})(),'side')}},
 done:()=>E.heard&&(own()?E.q.brief:E.side==='free'&&E.q.said)}
 // 2. Posters. Nothing hangs that nobody has carried there.
 const carried=new Map(),bundle=(m,k)=>{if(m&&!carried.has(m)){const b=K.bundle(k);b.side=k;carried.set(m,b)}},drop=m=>{const b=carried.get(m);if(b){carried.delete(m);if(b.one){K.lay(b.one);b.one=null}K.drop(b)}},
 // While he pastes, the bundle lies at his feet and the one sheet is in his hands.
 putUp=(b,on,x,y,z,yaw)=>{if(on&&!b.one)b.one=K.sheet(b.side);else if(!on&&b.one){K.lay(b.one);b.one=null}if(!on)return false;const u=.5+.5*sin(performance.now()/420);b.one.position.set(x+sin(yaw)*.47,y+1.40+.05*u,z+cos(yaw)*.47);b.one.rotation.set(-.05,yaw+PI,.02*u);b.position.set(x+sin(yaw+1.2)*.45,y+.07,z+cos(yaw+1.2)*.45);b.rotation.set(0,yaw+.4,0);return true}
 function*hanging(m,k){try{for(;;){
  const C=P.camp(camp(k),3),q=P.off(camp(k),1.9,1.5);yield*S.go(m,q,{pace:1.6,stop:.5});yield*S.turn(m,camp(k)[2]);yield*S.stay(m,{time:2.4,clip:'help'});let n=5;bundle(m,k);m.clip='carry'
  while(n-->0){
   const rope=K.ropes.find(r=>r.free.length&&(r.who===undefined||r.who===k)&&r.busy!==m.id&&!r.busy);const rw=random()<.55
   if(rw&&(rope||K.ropes.length<ROPES.length)){
    let r=rope;if(!r){const l=ROPES.find(l=>!K.ropes.some(r=>r.a[0]===l[0]&&r.a[1]===l[1]));if(!l)continue;m.clip='carry';yield*S.go(m,W(l[0]+.5,l[1]+.2),{pace:1.35,stop:.6});if(K.ropes.some(r=>r.a[0]===l[0]&&r.a[1]===l[1]))continue;m.clip='work';yield*wait(4);r=K.rope([l[0],l[1]],[l[2],l[3]]);r.who=k}
    r.busy=m.id;try{while(r.free.length&&n>=0){const u=(r.n-r.free.length+.7)/(r.n+.4),p=r.at(u);m.clip='carry';yield*S.go(m,W(p.x+.45,p.z),{pace:1.2,stop:.5});m.face=r.yaw-PI/2;m.clip='poster';yield*wait(3.2);if(K.hang(k,r))E.pasted[k]++;n--}}finally{r.busy=null}
   }else{
    const l=M.free(),w=l.sort((a,b)=>hypot(a.x-m.x,a.z-m.z)-hypot(b.x-m.x,b.z-m.z))[floor(random()*3)];if(!w||l.length<=12-E.own)break; /* some walls are left for him */w.by=k;m.clip='carry';yield*S.go(m,W(w.sx,w.sz),{pace:1.3,stop:.35});yield*S.turn(m,w.yaw+PI);m.clip='poster';yield*wait(3.4);if(K.paste(k,w.x,w.y,w.z,w.yaw)){E.pasted[k]++;near(w,24,o=>sway(o,k,.03))}}
   m.clip='carry'}
  drop(m);m.clip=null;if(E.pasted[k]>=44)break}}finally{drop(m);m.clip=null}}
 const near=(p,r,f)=>{for(const m of voters())if(hypot(m.x-p.x,m.z-p.z)<r)f(m)}
 // Who belongs to nobody goes round and asks.
 const met=()=>E.q.met?.length||0,talker=()=>{let b=null,d=1e9;for(const m of voters())if(!m.inside&&!m.inCar&&!E.q.met?.includes(m.id)&&me(m)<d){d=me(m);b=m}return b&&{x:b.x,y:b.y,z:b.z,m:b}}
 D.posters={*run(){yield*day();survey();atCamp();for(const k of ['tal','ana'])for(const m of men(k))loops(m,'campaign',m=>hanging(m,k));for(;;)yield},
  line:()=>E.hold?'দেয়ালের সামনে গিয়ে পোস্টার লাগান · হাতে '+bn(E.hold)+'টি · মোট '+bn(E.own)+'/১০':own()?(E.side==='tal'?'চেয়ারম্যানের':'করিম সাহেবের')+' কার্যালয় থেকে পোস্টার নিন · '+bn(E.own)+'/১০':'গ্রামের মানুষকে জিজ্ঞেস করুন তারা কী চায় · '+bn(met())+'/৫ জন',
  k:()=>own()?E.own/10:met()/5,
  mark:()=>E.hold?(w=>w&&W(w.sx,w.sz))(M.free().sort((a,b)=>me(a)-me(b))[0]):own()?W(...camp(E.side)):talker()||W(-13,97),done:()=>own()?E.own>=10||!E.hold&&walls&&!M.free().length:met()>=5||E.own>=10,
  finish(){for(const k of ['tal','ana']){let i=0;while(E.pasted[k]<26&&i++<60){const w=M.free()[0],r=K.ropes.find(r=>r.free.length&&r.who===k)||(K.ropes.length<ROPES.length&&(l=>{const r=K.rope([l[0],l[1]],[l[2],l[3]]);r.who=k;return r})(ROPES.find(l=>!K.ropes.some(r=>r.a[0]===l[0]&&r.a[1]===l[1]))));if(r&&K.hang(k,r)){E.pasted[k]++;continue}if(!w)break;w.by=k;K.paste(k,w.x,w.y,w.z,w.yaw);E.pasted[k]++}swayAll(k,.0016*E.pasted[k])}E.hold=0;drop('me')}}
 // 3. Over the horns.
 function*hire(id,from,to,who,k){let f=null,bad=false;fleet.call(id,from,to).then(x=>f=x).catch(e=>{bad=true;out.errors.push(String(e.stack||e))});while(!f&&!bad)yield;if(!f)return null
  const d=of(who==='officer'?'officer1':who);if(d){d.tasks.forEach(t=>t.it?.return?.());d.tasks=[];d.inside=false;d.seat=null;d.order({name:'driving',pri:5,*run(){try{while(f.on){if(d.inCar!=='driver')f.sit(d,'driver');yield}}finally{if(d.inCar)f.off('driver')}}})}
  f.dress(K.rig(k||'tal',id==='cng'?{y:1.80,z:-.35,w:.70,side:1,sideY:1.02,len:1.5}:id==='easybike'?{y:1.83,z:-.35,w:.70,sideY:1.02,len:1.6}:{}));return f}
 const mic=(f,id,k,gap=17)=>run((function*(){yield*wait(2);while(f.on){const v=X.loud(id,()=>{const p=f.at();return {x:p.x,y:p.y+2.2,z:p.z}},2.8),p=f.at();S.emit('loudspeaker',{who:f.riders.driver?.id,x:p.x,z:p.z,loud:62});if(me(p)<24)U.say('মাইক',v.line,v.t);let t=0;while(t<v.t+.5){v.follow();t+=yield}if(k)near(f.at(),58,m=>sway(m,k,.05));yield*wait(gap+12+10*random())}})(),'mic')
 const ROUND=[[-60,100],[26.5,150],[84,172],[126,166],[100,100],[60,100],[-24,100]]
 D.mics={*run(){yield*day();atCamp();for(const k of ['tal','ana'])loops(of(k==='tal'?'mintu':'tara'),'campaign',function*(m){for(;;)yield});
  const go=function*(k){const f=yield*hire(k==='tal'?'easybike':'cng',k==='tal'?[74,100]:[-40,100],k==='tal'?[20,100]:[10,100],k==='tal'?'sohel':'lokman',k);if(!f){E.q.none=true;return}const op=of(k==='tal'?'mintu':'tara');f.sit(op,'back');op.clip='phone';(M.cars??={})[k]=f;const g=mic(f,k==='tal'?'a1':'a2',k);try{let i=k==='tal'?0:3;while(E.stage===3){
    // The car of his own side does not leave without him.
    if(E.side===k){E.q.wait=true;while(E.side===k&&me(f.at())>22)yield;E.q.wait=false;if(E.side===k){E.q.stops=(E.q.stops??-1)+1;yield*wait(3)}}
    yield*f.drive(ROUND[i%ROUND.length],5.2);yield*wait(1+2*random());i++}}finally{g.dead=true;f.end();op.clip=null;M.cars[k]=null}}
  run(go('tal'),'car');run(go('ana'),'car');for(const k of ['tal','ana'])for(const m of men(k).slice(k==='tal'?0:0).filter(m=>!['sohel','mintu','tara'].includes(m.id)))loops(m,'campaign',m=>hanging(m,k));for(;;)yield},
  line:()=>{const q=E.q;return own()?(q.stops===undefined?'প্রচারের মাইকের গাড়ির কাছে যান':q.wait?'গাড়ি আপনার জন্য দাঁড়িয়ে আছে, কাছে যান':'মাইকের গাড়ির সাথে সাথে চলুন')+' · '+bn(max(0,q.stops||0))+'/৩ মোড়':'দুই পক্ষের মাইকের কথা শুনুন · চেয়ারম্যান '+((q.tal||0)>=10?'✔':'…')+' · করিম '+((q.ana||0)>=10?'✔':'…')},
  k:()=>own()?max(0,E.q.stops||0)/3:(min(10,E.q.tal||0)+min(10,E.q.ana||0))/20,
  mark:()=>{const f=M.cars?.[own()||((E.q.tal||0)<10?'tal':'ana')];return f&&(p=>({x:p.x,z:p.z,y:p.y}))(f.at())},
  tick(dt){for(const k of ['tal','ana']){const f=M.cars?.[k];if(f&&me(f.at())<26)E.q[k]=(E.q[k]||0)+dt}},
  done:()=>{const q=E.q,ok=own()?(q.stops||0)>=3:(q.tal||0)>=10&&(q.ana||0)>=10;if(ok&&own()&&!q.paid){q.paid=true;pay(100,'প্রচারে সাহায্য');rep(boss(E.side).id,.08,.08,'helped')}return ok||q.none},finish(){swayAll('tal',.05);swayAll('ana',.05)}}
 // 4. From door to door.
 const answer=(m,k)=>{const l=m.lean*(k==='tal'?1:-1),H=m.traits,w=m.woman,one=(...q)=>{const r=q.filter(id=>id!==answer.last);return answer.last=any(r.length?r:q)};return l>.35?w?'v12':one('v3','v11'):H.honesty>.62&&H.courage>.5&&k==='tal'?w?one('v2','v17'):one('v6','v16'):abs(l)<.12?w?one('v10','v20'):one('v18','v14'):w?m.age>45?one('v10','v15'):one('v2','v15','v17'):one('v1','v13','v14')}
 function*doors(k,houses){const b=boss(k),crew=men(k).slice(0,2);b.order({name:'campaign',pri:3,*run(){b.inside=false;for(const q of crew)q.inside=false;
  // He begins at the first door; nobody watches him walk through half the village.
  {const d=P.door(houses[0]);if(dist(b,d)>35&&me(b)>25&&me(d)>25)for(const [i,q] of [b,...crew].entries()){q.seat=null;q.x=d.x+3+i*1.2;q.z=d.z+4+i;q.y=ground(q.x,q.z);B.clear(q)}}
  const g=S.group('canvass-'+k,b,crew);g.follow(1e6,3);try{for(let round=0;;round++)for(const h of houses){
   // He does not go without the one who came to help him.
   if(E.side===k){E.q.wait=true;while(E.side===k&&me(b)>14)yield;E.q.wait=false}
   const d=P.door(h),n=atan2(h.x-d.x,h.z-d.z),f={x:d.x+sin(n)*.2,z:d.z+cos(n)*.2,y:d.y};b.visiting=h;yield*S.go(b,f,{pace:1.45,stop:.5,most:240});yield*S.turn(b,n)
   for(let i=0;i<3;i++){b.clip='show';out.sound('wood1',b,.7);yield*wait(.45)}b.clip=null;S.say(b,'আসসালামু আলাইকুম!');yield*wait(1.5+random()*1.5)
   const home=voters().filter(m=>m.house===h.id);if(!home.length){yield*wait(3);continue}
   home.forEach((m,i)=>m.order({name:'called',pri:3.2,*run(){m.inside=false;const c0=cos(n),s0=sin(n);if(dist(m,d)>9||m.lod===2){m.x=d.x+s0*2.6;m.z=d.z+c0*2.6;m.y=ground(m.x,m.z)}yield*S.go(m,W(d.x+s0*1.25+c0*(i-.5)*.9,d.z+c0*1.25-s0*(i-.5)*.9),{pace:1.1,most:14});m.face=n+PI;while(b.visiting===h)yield;m.face=undefined}}))
   let t=0;while(t<9&&dist(home[0],b)>1.9)t+=yield
   for(const m of home){b.face=atan2(m.x-b.x,m.z-b.z);b.clip=m.clip='shake';yield*wait(1.6);b.clip='show';m.clip=null;yield*wait(.9);b.clip='talk';yield*wait(1.6);b.clip='idle';const id=answer(m,k),l=max(1.8,said[id][2]||2);m.clip=['v3','v10','v11','v12','v18','v20'].includes(id)?'talk':'angry';X.shout(m,id);yield*wait(l+.4);m.clip=null
    const w=m.traits.warmth*.05+(b.traits.honesty>.5?.06:.015)+(m.poor>.6&&k==='tal'?.03:0)-(k==='tal'&&m.traits.honesty>.65?.05:0);if(!round)sway(m,k,w);m.remember('canvassed',{who:b.id,weight:.45,good:w>0?1:-1});m.relate(b.id,{like:w,trust:w*.8});E.houses++}
   if(E.side===k&&me(b)<9&&!h.asked){h.asked=true;b.clip='idle';const a=yield*U.ask('পাশের জন আপনার দিকে তাকিয়ে। কী বলবেন?',['আপনাদের অভিযোগটা আগে শুনি।','জিতলে সব ঠিক হয়ে যাবে, কথা দিচ্ছি।','অন্য প্রার্থী ভালো না।'],12);for(const m of home){sway(m,k,a===0?.14:a===1?(m.traits.honesty>.6?-.04:.09):a===2?(m.lean*(k==='tal'?1:-1)>0?.06:-.09):0);if(a>=0){m.relate('player',{like:a===0?.15:0,trust:a===0?.12:a===1?-.02:-.04});m.remember('talked',{who:'player',weight:.5,good:a===0?1:0})}}if(a===0)E.helped++}
   if(me(b)<14&&(E.side===k||!own()))E.q.went=(E.q.went||0)+1
   b.clip=null;b.visiting=null;yield*wait(.6)}}finally{g.end();b.visiting=null;b.clip=null}}})}
 const HOUSES={};D.doors={*run(){yield*day();for(let t=0;t<200&&(of('motaleb').inCar||car.trip);)t+=yield;const l=[...HOMES].filter(h=>voters().some(m=>m.house===h.id)&&h.id!==P.rival.id).sort((a,b)=>hypot(a.x-40,a.z-130)-hypot(b.x-40,b.z-130));HOUSES.tal=l.filter(h=>h.x>30).slice(0,7);HOUSES.ana=l.filter(h=>h.x<=30).slice(0,7);for(const k of ['tal','ana'])yield*doors(k,HOUSES[k]);E.q.on=true;for(;;)yield},
  line:()=>(own()?(E.q.wait?name_(E.side)+' আপনার জন্য অপেক্ষা করছেন, তাঁর কাছে যান':name_(E.side)+'ের সাথে ঘরে ঘরে যান, মানুষের কথা শুনুন'):'যেকোনো প্রার্থীর সাথে গিয়ে দেখুন মানুষ কী বলে')+' · '+bn(min(3,E.q.went||0))+'/৩ বাড়ি',k:()=>(E.q.went||0)/3,
  mark:()=>{const b=own()?boss(E.side):[boss('tal'),boss('ana')].sort((a,b)=>me(a)-me(b))[0];return {x:b.x,y:b.y,z:b.z}},done:()=>(E.q.went||0)>=3||E.q.on&&!(own()?[boss(E.side)]:[boss('tal'),boss('ana')]).some(b=>b.has('campaign')),finish(){const n=max(0,24-E.houses);swayAll('tal',n*.002);swayAll('ana',n*.0028)}}
 // 5. By night.
 const seen=(id,line)=>{if(E['saw_'+id])return;E['saw_'+id]=true;c.tell(line)}
 D.money={*run(){
  yield*hourTo(2140,'রাত নামল…');const mota=of('motaleb'),rs=['rashed','badol','mintu','shafiq'].map(of);if(!mota.inCar){place(mota,'bed').inside;const p=P.at('desk');Object.assign(mota,{x:p.x,z:p.z,y:p.y,inside:false})}sitAt(mota,'desk',5)
  rs.forEach((m,i)=>{if(m.inCar)return;const n=['visitor1','visitor2','office','pa'][i],p=place(m,n);m.order({name:'secret',pri:5,*run(){yield*S.stay(m,{time:1e6,clip:i===2?'watch':null,at:p.seat,yaw:p.seat?p.seat.yaw:atan2(mota.x-p.x,mota.z-p.z)})}})})
  loops(of('karim'),'campaign',function*(m){yield*S.go(m,P.at('kyard'),{pace:1.4});for(;;)yield*S.stay(m,{time:15,clip:any(['idle','phone','watch']),yaw:P.at('kyard').yaw})},2.6)
  life.private=true;const q=E.q;q.at='come'
  // One of his own is called in and is to carry some of it himself. He may, or not.
  if(E.side==='tal'){while(E.side==='tal'&&(me(mota)>4.6||M.scene||out.alarm.on))yield
   if(E.side==='tal'){mota.clip='talk';yield*X.say(mota,'c8');mota.clip=null;const a=yield*U.ask('চেয়ারম্যান আপনার দিকে তিনটা খাম বাড়িয়ে দিলেন। তিন বাড়িতে দিতে হবে।',['খাম নিলাম, পৌঁছে দেব।','মাথা নাড়ি, আর চুপচাপ ভিডিও করি।','এই কাজ আমি করব না।'])
    if(a===0){q.env=voters().filter(m=>m.poor>.35&&m.lean<.6&&HOMES.some(h=>h.id===m.house)).sort((a,b)=>me(W(...HOMES.find(h=>h.id===a.house).door))-me(W(...HOMES.find(h=>h.id===b.house).door))).filter((m,i,l)=>l.findIndex(o=>o.house===m.house)===i).slice(0,3).map(m=>m.id);q.given=0;rep('motaleb',.1,.12);c.tell('তিনটা খাম নিলেন')}
    else if(a===1){E.ev=min(3,E.ev+1);c.tell('প্রমাণ পাওয়া গেল · '+bn(E.ev)+'/৩')}
    else{yield*X.say(mota,'c6');rep('motaleb',-.3,-.3,'refused');putOut('tal','আপনি আর চেয়ারম্যানের দলে নেই')}q.at='out'}}
  // Others have to come near enough to hear it; until then nothing is over.
  if(q.at==='come'){while(me(mota)>17)yield;for(let n=0;n<3;n++){mota.clip='talk';if(me(mota)<17){q.heard=true;yield*X.say(mota,'c8',{name:me(mota)<9?'মোতালেব চেয়ারম্যান (চাপা গলায়)':'জানালা দিয়ে শোনা যায়…'});seen('talk','ভোট কেনার কথা হচ্ছে! ভিডিও করলে প্রমাণ থাকবে।')}mota.clip=null;yield*wait(8)}q.at='out'}
  life.private=false;end('secret');leaveScene();
  // Two of them go out with envelopes, to those who have little.
  const l=voters().filter(m=>m.lean<.45&&m.poor>.35&&HOMES.find(h=>h.id===m.house&&hypot(h.x-95,h.z-150)<115)).sort((a,b)=>b.poor-a.poor);const parts=[l.filter((_,i)=>i%2),l.filter((_,i)=>!(i%2))]
  q.busy=2;['badol','mintu'].forEach((id,i)=>loops(of(id),'bribing',function*(m){for(const v of parts[i].filter(v=>!q.env?.includes(v.id)).slice(0,4)){const h=P.door(HOMES.find(h=>h.id===v.house)),d=W(h.x+.3,h.z+.4);m.careful=true;yield*S.go(m,d,{pace:1.9,stop:.5,most:120});out.sound('wood1',m,.4);yield*wait(1.5)
   v.order({name:'called',pri:3.2,*run(){v.inside=false;if(dist(v,d)>7){v.x=d.x+sin(h.yaw)*2;v.z=d.z+cos(h.yaw)*2;v.y=d.y}yield*S.go(v,()=>({x:m.x+sin(h.yaw)*.95,z:m.z+cos(h.yaw)*.95}),{most:8});v.face=atan2(m.x-v.x,m.z-v.z);yield*wait(9)}});yield*wait(2.5);m.face=atan2(v.x-m.x,v.z-m.z);m.clip='pay';v.clip='pay';M.deal={x:m.x,z:m.z,t:9};X.shout(m,'v7');S.emit('bribe',{who:m.id,whom:v.id,x:m.x,z:m.z,loud:6,danger:.05,quiet:true});yield*wait(3.4)
   const no=v.traits.honesty*.75+v.traits.courage*.25+(v.lean<-.4?.2:0)-v.poor*.35;if(no>.42){v.clip='angry';X.shout(v,v.woman?'v4':'v6');sway(v,'ana',.35);v.remember('bribe',{who:'motaleb',weight:.9,good:-1});v.relate('motaleb',{like:-.25,trust:-.35})}else{v.money+=500;v.clip='salam';sway(v,'tal',.55);v.bought=true;v.remember('bribe',{who:'motaleb',weight:.6,good:1})}E.bribes=(E.bribes||0)+1;yield*wait(2.6);m.clip=v.clip=null;yield*wait(1)}m.careful=false;q.busy--}))
  // Somebody comes to him too.
  yield*wait(12);const j=of('jewel');if(E.side!=='tal'&&!E.bribe)loops(j,'bribing',function*(m){let t=0;while(t<90&&me(m)>2){yield*S.go(m,()=>({x:s.p.x+1,z:s.p.z+1,y:s.p.y}),{pace:2.1,stop:1.3,most:20});t+=20;if(M.scene)return}if(me(m)<3&&!E.bribe){m.face=atan2(s.p.x-m.x,s.p.z-m.z);m.clip='pay';yield*X.say(m,'v7',{clip:'pay'});const a=yield*U.ask('জুয়েল আপনার হাতে খাম দিচ্ছে (৳৫০০)।',['টাকা নেব না।','টাকা নিলাম।','চুপচাপ ভিডিও করি।'],20);E.bribe=a===1?'took':'refused';if(a===1){pay(500);rep('motaleb',.15,.1);swayAll('ana',.01)}else{rep('jewel',-.2,-.2,'refused');if(a===2){E.ev=min(3,E.ev+1);c.tell('প্রমাণ পাওয়া গেল · '+bn(E.ev)+'/৩')}}m.clip=null}})
  for(;;)yield},
  line:()=>{const q=E.q;if(q.env&&E.side==='tal')return 'খাম পৌঁছে দিন · '+bn(q.given)+'/'+bn(q.env.length);if(q.at==='come'||!q.at)return E.side==='tal'?'চেয়ারম্যান রাতে তাঁর অফিস ঘরে ডেকেছেন':'চেয়ারম্যানের বাড়িতে এত রাতে কারা? পেছনের জানালার কাছে গিয়ে শুনুন';if(E.ev)return 'প্রমাণ আছে '+bn(E.ev)+'/৩ · করিম সাহেবকে দিন, থানায় জানান, নাকি চেপে যাবেন?'+(E.ev<3&&q.busy>0?' চাইলে খামওয়ালাদের পিছু নিয়ে আরও প্রমাণ নিন':'');return 'বাদল আর মিন্টু খাম নিয়ে বের হয়েছে। পিছু নিয়ে ভিডিও করুন'},
  k:()=>{const q=E.q;return q.env?q.given/q.env.length:E.ev?.7:q.at==='out'?.4:0},
  mark:()=>{const q=E.q,at=m=>({x:m.x,y:m.y,z:m.z});if(q.env&&E.side==='tal'){const h=HOMES.find(h=>h.id===of(q.env[q.given])?.house);return h&&P.door(h)}if(q.at!=='out')return E.side==='tal'?at(manor.at('visitor')):at(manor.at([-4.2,-23.4,0]));if(E.ev)return at(of('karim'));if(M.deal?.t>0)return W(M.deal.x,M.deal.z);const m=['badol','mintu'].map(of).filter(m=>m.has('bribing')).sort((a,b)=>me(a)-me(b))[0];return m&&at(m)},
  tick(dt){if(M.deal)M.deal.t-=dt},done:()=>{const q=E.q;return q.at==='out'&&!U.asking&&(q.env&&E.side==='tal'?q.given>=q.env.length:E.ev?E.told||E.reported||q.kept:q.busy===0)},finish(){end('bribing');end('secret');life.private=false;const n=max(0,8-(E.bribes||0));for(const v of voters().filter(m=>m.poor>.5&&m.lean<.4).slice(0,n)){if(v.traits.honesty>.55){sway(v,'ana',.3);v.remember('bribe',{who:'motaleb',weight:.9,good:-1})}else{sway(v,'tal',.5);v.bought=true}}E.bribes=(E.bribes||0)+n}}
 // 6. The great meeting, and the others who come past.
 D.rally={*run(){
  yield*hourTo(935,'পরদিন বিকাল');M.row=null;E.q.at='come';const k=E.side==='ana'?'ana':'tal',o=other(k),Gd=P.GROUND,Gd_=P.off(Gd,0,8),b=boss(k);K.stage(k,Gd);const up=(x,z)=>{const p=P.off(Gd,x,z);p.y+=.87;return p}
  // Seats fill, the rest stand at the back.
  const all=voters().filter(m=>!m.inCar).sort((a,b_)=>(b_.lean-a.lean)*(k==='tal'?1:-1)).slice(0,58);all.forEach((m,i)=>loops(m,'rally',function*(m){const st=i<42?K.stageSeat(Gd,i%8,i/8|0):null,p=st?{x:st.x,z:st.z,y:st.floor}:P.off(Gd,-5+((i-42)%16)*.68,12.2+(i%3)*.8);m.inside=false;if(m.lod===2||me(m)>70){const q=P.off(Gd,(i%2?1:-1)*(10+i%5),14+i%7);m.x=q.x;m.z=q.z;m.y=q.y}yield*S.go(m,p,{pace:1.5,stop:.55,most:80});for(;;)yield*S.stay(m,{time:5+4*random(),clip:M.cheer>0?'cheer':'watch',yaw:Gd[2]+PI,at:M.cheer>0?null:st,state:st?'seated':'watching'})}))
  // They do not begin before he is there.
  while(me(Gd_)>42)yield;E.q.at='talk'
  b.inCar||(b.tasks=[],b.inside=false);loops(b,'campaign',function*(m){const q=P.off(Gd,5.6,1);if(dist(m,q)>18){m.x=q.x+4;m.z=q.z+2;m.y=ground(m.x,m.z);B.clear(m)}yield*S.go(m,q,{pace:1.3});yield*S.go(m,up(-1.0,.95),{pace:1,stop:.5,most:10});{const p=up(-1,.95);B.clear(m);m.x=p.x;m.z=p.z;m.y=p.y}for(let n=0;n<14;n++){m.face=Gd[2];m.clip='speech';const id=k==='tal'?'c7':'k2';if(n%2===0){if(me(m)<30)yield*X.say(m,id,{clip:'speech'});else{const v=X.loud(id,()=>B.at(m),2.2);yield*wait(v.t)}near(m,40,v=>sway(v,k,.02));M.cheer=4;if(me(m)<60)X.loud(k==='tal'?'x3':'x2',()=>P.off(Gd,0,8),1.6)}m.clip='speech';yield*wait(8)}m.clip=null})
  for(const [i,m] of men(k).slice(1).entries())loops(m,'campaign',function*(m){yield*S.go(m,P.off(Gd,-5.2+i*5,2.8),{pace:1.6});for(;;)yield*S.stay(m,{time:6,clip:any(['chant','cheer','guard']),yaw:Gd[2]})})
  // The motorcycles, one behind the other, from the west end through the bazaar.
  yield*wait(14);const riders=[men(k)[0],...all.slice(-6).filter(m=>!m.woman)].slice(0,4),bikes=[];for(const [i,m] of riders.entries()){let f=null;fleet.call('commuter',[-60-i*7,100],[20,100]).then(x=>f=x).catch(e=>out.errors.push(String(e)));while(!f)yield;m.tasks.forEach(t=>t.it?.return?.());m.tasks=[];m.inside=false;m.order({name:'riding',pri:5,*run(){try{while(f.on){if(!m.inCar)f.sit(m,'driver');yield}}finally{if(m.inCar)f.off('driver')}}});const fl=K.flag(k);fl.position.set(.18,.7,-.75);f.v.model.add(fl);f.gear=fl;bikes.push(f)}
  M.bikes=bikes;bikes.forEach((f,i)=>run((function*(){yield*wait(i*2.4);for(const p of [[80-i*6,100],[-62+i*6,100],[78-i*6,100]]){yield*f.drive(p,5.5);if(E.stage!==6)break;yield*wait(1+i*1.6)}f.end()})(),'bike'))
  run((function*(){while(bikes.some(f=>f.on)){const f=bikes.find(f=>f.on);X.loud(k==='tal'?'x1':'x2',()=>f.at(),2);S.emit('gathering',{who:riders[0].id,x:f.at().x,z:f.at().z,loud:45});yield*wait(20)}})(),'chant')
  // The others come by on foot, chanting; one word gives another.
  yield*wait(24);const ob=boss(o),om=men(o),gr=S.group('march',ob,om,'follow');ob.inside=false;if(!ob.inCar)loops(ob,'campaign',function*(m){gr.follow(1e6,3);for(const q of om)q.clip='chant';if(dist(m,W(40,100))>60){m.x=-20;m.z=100;m.y=2;for(const q of om){q.x=-22-random()*4;q.z=99+random()*2;B.clear(q)}}yield*S.go(m,W(68,101.5),{pace:1.15});for(const q of om)q.face=PI*0;yield*wait(30);gr.end()})
  run((function*(){for(let i=0;i<3;i++){X.loud(o==='tal'?'x1':'x2',()=>B.at(ob),1.5);yield*wait(20)}})(),'march')
  let t=0;while(t<70&&ob.x<60)t+=yield;const A=of(k==='tal'?'mintu':'ruhul'),Z=of(k==='tal'?'ruhul':'mintu');for(const [a,z] of [[A,Z],[Z,A]])if(!a.inCar)loops(a,'quarrel',function*(m){yield*S.go(m,()=>({x:(m.x*.3+z.x*1.7)/2,z:(m.z*.3+z.z*1.7)/2}),{pace:2,stop:1.3,most:14});for(let i=0;i<5;i++){m.face=atan2(z.x-m.x,z.z-m.z);m.clip='angry';yield*wait(2+random());m.clip='talk';yield*wait(.8)}m.clip=null},5)
  S.emit('argument',{who:A.id,whom:Z.id,x:Z.x,z:Z.z,loud:34,danger:.3,quiet:true});M.row={x:Z.x,z:Z.z,t:26}
  // The police step between.
  const ps=['police1','police2'].map(of);ps.forEach((m,i)=>{m.inside=false;loops(m,'duty',function*(m){yield*S.go(m,()=>({x:(A.x+Z.x)/2+i*.8,z:(A.z+Z.z)/2,y:A.y}),{pace:2.8,stop:1.2,most:45});m.clip='stop';X.shout(m,'v8');A.feel({anger:-.4});Z.feel({anger:-.4});yield*wait(8);m.clip='guard';A.drop('quarrel');Z.drop('quarrel');yield*wait(1e6)},5)});E.q.at='row';while(M.row.t>0)yield;end('quarrel');E.q.at='end';for(;;)yield},
  line:()=>{const a=E.q.at,n=E.side==='ana'?'করিম সাহেবের':'চেয়ারম্যানের';return a==='row'?'দুই পক্ষে কথা কাটাকাটি! কাছে গিয়ে শান্ত করুন, নাহলে পুলিশ সামলাবে':a==='end'?'ঝগড়া থেমেছে':a==='talk'?n+' ভাষণ শুনুন। মিছিলও আসছে':n+' জনসভায় যান, বাজারের পেছনের মাঠে'},k:()=>({talk:.35,row:.75,end:1})[E.q.at]||0,mark:()=>E.q.at==='row'?W(M.row.x,M.row.z):P.off(P.GROUND,0,13),tick(dt){if(M.cheer>0)M.cheer-=dt;if(M.row){M.row.t-=dt;if(M.row.t>0&&!E.calmed&&me(M.row)<5&&s.p){}}if(me(P.off(P.GROUND,0,8))<22)E.atRally=(E.atRally||0)+dt},done:()=>E.q.at==='end',
  finish(){for(const f of M.bikes||[])f.on&&f.end();for(const n of ['rally','campaign','quarrel','duty','march'])end(n);S.groups.get('march')?.end();for(const m of S.list)if(m.party)m.clip=null;swayAll('tal',.05);swayAll('ana',.05);K.hide('stage');for(const p of ['police1','police2','police3'])of(p).inside=true;M.cheer=0}}
 // 7. The day itself.
 const cast_=()=>E.voted&&E.voted!=='…'
 D.vote={*run(){
  yield*hourTo(420,'ভোটের দিন, সকাল');K.polls(POLL);const poll=M.poll={line:[],box:[],in:0,turned:0,left:S.list.filter(m=>m.voter||m.party&&!['rashed'].includes(m.id)).map(m=>m.id)};M.tally={tal:0,ana:0,none:0};const at=(x,z,yaw)=>P.off(POLL,x,z,yaw)
  const post=(id,p,clip)=>{const m=of(id);m.tasks=[];m.inside=false;B.clear(m);Object.assign(m,{x:p.x,z:p.z,y:p.y,seat:null});loops(m,'duty',function*(m){for(;;)yield*S.stay(m,{time:9,clip,yaw:p.yaw,state:'working'})},5)}
  post('officer1',at(-2.1,2.4,PI),'write');post('officer2',at(2.1,2.4,PI),'write');post('police1',at(2.2,12.6,0),'guard');post('police2',at(-2.4,12.6,0),'guard');post('police3',at(3.6,-.4,-PI/2),'guard')
  run((function*(){for(let i=0;i<4;i++){if(me({x:POLL[0],z:POLL[1]})<120||i===0)X.loud('a4',()=>({x:POLL[0],y:5,z:POLL[1]+13}),3);if(me({x:POLL[0],z:POLL[1]})<60)U.say('ঘোষণা',said.a4[1],said.a4[2]);yield*wait(70)}})(),'call')
  // One after the other: name and number, a paper, behind the cloth, into the box.
  const cast=(m,where)=>{const v=choice(m,E);M.tally[v]++;m.voted=v;poll.in++;M.last={id:m.id,where}}
  const queue=poll.line,spot=i=>at(0,4.2+i*.85);let booth=0,next=0
  const voter=(m)=>loops(m,'voting',function*(m){try{
   const o=at((m.seed()-.5)*3,24+6*m.seed());m.inside=false;B.clear(m);m.x=o.x;m.z=o.z;m.y=o.y;queue.push(m);let last=-1
   while(queue[0]!==m||poll.desk){const i=queue.indexOf(m);if(i!==last){last=i;yield*S.go(m,spot(i),{pace:1.25,stop:.25,most:40})}m.face=POLL[2]+PI;m.clip=random()<.01?'talk':null;yield}
   poll.desk=m;yield*S.go(m,at(-.7,2.5),{pace:1.2,most:12});m.face=atan2(at(-2.1,2.4).x-m.x,at(-2.1,2.4).z-m.z);queue.shift();m.clip='show';yield*wait(1.6)
   // Who has been here before is sent away.
   if(m.voted){m.clip=null;poll.turned++;poll.desk=null;yield*S.go(m,at(5,16),{pace:1.4,most:20});return}
   of('officer1').clip='write';yield*wait(.7);poll.desk=null;m.clip=null;const b=booth++%3;yield*S.go(m,at(-3.2+b*3.2,-1.1),{pace:1.3,most:14});m.face=POLL[2]+PI;m.clip='vote';yield*wait(2.6);m.clip=null;yield*S.go(m,at(-.5+b*.5,.45),{pace:1.2,most:12});m.face=POLL[2]+PI;m.clip='pay';yield*wait(.9);cast(m,'box');m.clip=null;yield*S.go(m,at(b?6:-6,6),{pace:1.3,most:14});yield*S.go(m,at(b?7:-7,24),{pace:1.3,most:30})
  }finally{const i=queue.indexOf(m);if(i>=0)queue.splice(i,1);if(poll.desk===m)poll.desk=null;m.inside=true;m.clip=null}},5)
  let rate=0;while(E.stage===7){const dt=yield,there=me({x:POLL[0],z:POLL[1]})<110;rate+=dt
   if(there){if(queue.length<11&&rate>1.1&&poll.left.length){rate=0;const m=of(poll.left.splice(random()*poll.left.length|0,1)[0]);if(m&&!m.held&&!m.inCar&&wish(m,E))voter(m);else if(m)M.tally.none++}}
   // Nobody there to see it: they vote all the same, each for himself.
   else if(rate>2.4&&poll.left.length){rate=0;const m=of(poll.left.shift());if(m){if(wish(m,E))cast(m,'far');else M.tally.none++}}
   if(!poll.left.length&&!queue.length&&!poll.desk&&!S.list.some(m=>m.has('voting')))poll.over=true}},
  line:()=>{const p=M.poll;return p?(cast_()?'আপনার ভোট পড়েছে। বাকিদের ভোট শেষ হলেই গণনা':'প্রাইমারি স্কুলে গিয়ে নিজের ভোট দিন')+' · ভোট পড়েছে '+bn(p.in):'ভোটকেন্দ্র তৈরি হচ্ছে'},k:()=>cast_()?.6+(E.q.after||0)/90:.2,mark:()=>cast_()?null:P.off(POLL,-.7,3.4),
  tick(dt){if(cast_())E.q.after=(E.q.after||0)+dt},done:()=>cast_()&&(M.poll?.over||E.q.after>30),
  finish(){const p=M.poll;if(!p)return;end('voting');for(const id of p.left.splice(0)){const m=of(id);if(!m||m.voted)continue;if(wish(m,E)){const v=choice(m,E);M.tally[v]++;m.voted=v;p.in++}else M.tally.none++}for(const id of ['officer1','officer2','police1','police2','police3']){end('duty');of(id).inside=true}}}
 function*count(){
  const v=tally(M.tally,E),won=v.tal===v.ana?(random()<.5?'tal':'ana'):v.tal>v.ana?'tal':'ana';let a=0,b=0;const n=v.tal+v.ana,seq=[...Array(v.tal).fill(0),...Array(v.ana).fill(1)];for(let i=seq.length;i>1;){const j=random()*i--|0;[seq[i],seq[j]]=[seq[j],seq[i]]}
  const show=(note,close)=>U.board('ভোট গণনা',[['মোতালেব · তালগাছ',a,'#2ea35f'],['আব্দুল করিম · আনারস',b,'#f0b32c']],note,close);show('ব্যালট বাক্স খোলা হচ্ছে…');yield*wait(1.6)
  for(let i=0;i<seq.length;i++){seq[i]?b++:a++;if(i%3===2||i===seq.length-1){show('গণনা চলছে · '+bn(i+1)+'/'+bn(n));yield*wait(.14)}}
  E.votes=v;E.winner=won;const id=won==='tal'?'a5':'a6';X.loud(id,()=>({x:s.p.x+6,y:s.p.y+4,z:s.p.z}),2);show(said[id][1]+' ব্যবধান '+bn(abs(a-b))+' ভোট।');yield*wait(6.5);U.board(null)
 }
 // 8. What comes of it.
 const slotsOf=()=>layout.buildings.filter(b=>/^shop-/.test(b.id)).map(b=>{const f=b.z<100?1:-1,z=b.z+f*3.35;return {x:b.x,z,y:ground(b.x,z)+.12,yaw:f>0?0:PI,w:5.4,h:2.35}})
 const scatter=(p,r=60)=>{for(const m of voters())if(!m.inside&&hypot(m.x-p.x,m.z-p.z)<r&&!m.has('react'))m.order({name:'react',pri:6,...S.deeds[m.traits.courage>.6?'watch':random()<.5?'flee':'shelter'](m,{x:p.x,z:p.z,danger:.7,kind:'fight',who:null})})}
 D.after={*run(){
  yield*count();const V_=E.winner,mota=of('motaleb'),kar=of('karim');E.chair=V_==='tal'?'motaleb':'karim';F.stop=false
  yield*hourTo(1240,'সেদিন বিকাল');for(const m of [mota,kar])if(!m.inCar){m.tasks=[];m.inside=false;m.seat=null}
  for(const m of S.list){if(m.voted){const won=m.voted===V_;m.feel({anger:won?-.1:.12,trust:won?.05:-.05});m.remember('election',{who:E.chair,weight:.8,good:won?1:-1})}}
  if(V_==='ana'){
   // He has lost. He calls them together in the court, and they go to the market.
   place(mota,'court');const l=[of('rashed'),...men('tal')].filter(m=>!m.inCar);l.forEach((m,i)=>{place(m,'court');const p=L(-4.8+i*1.0,-6.6);Object.assign(m,{x:p.x,z:p.z,y:p.y});m.order({name:'angry',pri:5,*run(){for(;;){m.face=atan2(mota.x-m.x,mota.z-m.z);m.clip=m.seed()<.5?'angry':'chant';yield*wait(1.5+random())}}})})
   mota.anger=.9;mota.order({name:'angry',pri:5,*run(){for(;;){mota.face=manor.at([0,0,0]).yaw;mota.clip='angry';yield*wait(3)}}});yield*wait(1)
   if(me(mota)<60)yield*film((function*(){X.cut(L(.6,-3.6,1.9),L(-3,-9,1.3),{fov:44,drift:[-.08,0,-.03]});yield*wait(.6);yield*X.say(mota,'c9',{clip:'angry'})})());else{U.say('খবর','হেরে গিয়ে মোতালেব চেয়ারম্যান লোক জড়ো করছেন!',5);yield*wait(5)}
   K.shutters(slotsOf(),true);const keep=voters().filter(m=>!m.inside)[0];if(keep)X.shout(keep,'v9');const place_=W(24,100);end('angry');M.fightAt={...place_,t:0}
   const foes=[...RUHUL,'anis','lokman'].map(of).filter(m=>!m.held);foes.forEach((m,i)=>{m.inside=false;loops(m,'stand',function*(m){yield*S.go(m,W(31-(i%3)*1.6,98.6+(i/3|0)*2.2+(i%3)*.5),{pace:2,most:60});for(;;)yield*S.stay(m,{time:4,clip:any(['guard','watch','chant']),yaw:PI/2})},5)});loops(kar,'stand',function*(m){m.inside=false;yield*S.go(m,W(20,101),{pace:1.6,most:90});for(;;)yield*S.stay(m,{time:4,clip:'stop',yaw:PI/2})},5)
   // Two by two on motorcycles, the rest run.
   const bk=[];for(let i=0;i<3&&l[i*2];i++){let f=null;fleet.call('commuter',[92-i*7,172],[60,172]).then(x=>f=x).catch(e=>out.errors.push(String(e)));let t=0;while(!f&&t<8)t+=yield;if(!f)break;for(const [m,k] of [[l[i*2],'driver'],[l[i*2+1],'back']])if(m){m.tasks.forEach(t=>t.it?.return?.());m.tasks=[];m.order({name:'riding',pri:5,*run(){try{while(f.on){if(!m.inCar)f.sit(m,k);yield}}finally{if(m.inCar)f.off(k)}}})}bk.push(f)}
   M.bikes=bk;let there=0;bk.forEach((f,i)=>run((function*(){yield*wait(i*1.8);yield*f.drive([32+i*5,100],8);f.end();there++})(),'bike'));let t=0;while(there<bk.length&&t<75)t+=yield;for(const f of bk)f.on&&f.end();const G_=l.filter(m=>!m.held);G_.forEach((m,i)=>{if(dist(m,place_)>25){m.x=36+i;m.z=100+i%3;m.y=ground(m.x,m.z);B.clear(m)}m.anger=.85;m.fear=0})
   S.emit('fight',{who:G_[0].id,whom:foes[0]?.id,x:24,z:100,loud:70,danger:.8});scatter(place_);M.fightAt.on=true;foes.forEach(m=>{m.drop('stand');m.anger=.55});G_.forEach((m,i)=>{const o=foes[i%foes.length];if(o)m.order({name:'fight',pri:7,run:()=>F.fight(m,o,{x:24,z:100})})})
   // The police come when somebody has called them, or when the noise is long enough.
   let w=0;const late=E.called?14:38;while(w<late&&!E.called){w+=yield;if(E.called&&w<14)continue}if(E.called)yield*wait(10);const ps=['police1','police2','police3'].map(of);ps.forEach((m,i)=>{m.inside=false;m.x=88+i;m.z=99+i;m.y=ground(m.x,m.z);B.clear(m);m.order({name:'riot',pri:8,run:()=>F.police(m,W(26+i*2,100))})});out.sound('siren',{x:80,z:99},.8);S.emit('police',{who:'police1',x:60,z:100,loud:80});for(const m of G_)if(m.traits.aggression>.75)m.wanted=true
   let u=0;while(u<95&&(S.list.some(m=>m.has('fight'))||u<20)){u+=yield;M.fightAt.t=u}F.stop=true;M.fightAt.on=false;if(!E.saved||F.falls>4)E.broken='ana';E.arrested=S.list.filter(m=>m.held).map(m=>m.id);if(known())mota.wanted=true;yield*wait(3);F.stop=false;K.shutters(null,false);if(me(kar)<40){yield*X.say(kar,'k4')}
  }else{
   // He has won: through the bazaar with flags; the others sit down on the road.
   K.camp('tal',camp('tal'));mota.x=70;mota.z=98;mota.y=2;B.clear(mota);const l=[of('rashed'),...men('tal')].filter(m=>!m.inCar);l.forEach((m,i)=>{m.tasks=[];m.inside=false;m.x=73+i;m.z=97+i%3;m.y=2;B.clear(m)});const flags=l.slice(0,3).map(m=>[m,K.flag('tal')]);M.flags=flags;if(me(mota)<45)yield*X.say(mota,'c10',{clip:'cheer'})
   const g=S.group('victory',mota,l);loops(mota,'victory',function*(m){g.follow(1e6,4);l.forEach(q=>q.clip='chant');yield*S.go(m,W(-10,99),{pace:1.1});yield*S.go(m,W(60,99),{pace:1.1});g.end()},4);run((function*(){for(let i=0;i<4;i++){X.loud('x1',()=>B.at(mota),1.8);yield*wait(24)}})(),'chant');all_('ana').forEach((m,i)=>loops(m,'protest',function*(m){m.inside=false;yield*S.go(m,W(-34+i*1.1,103+i%2),{pace:1.4,most:90});for(;;)yield*S.stay(m,{time:5,clip:any(['chant','watch','angry']),yaw:PI/2})},4))
   yield*wait(20);if(me(kar)<40)yield*X.say(kar,'k5');yield*wait(60);if(known()){E.probe=true;U.say('খবর','ভোট কেনার প্রমাণে নির্বাচন কমিশন তদন্ত শুরু করেছে।',6);const p=of('police1');p.inside=false;p.x=100;p.z=175;B.clear(p);place(mota,'porch');p.order({name:'riot',pri:8,run:()=>F.arrest(p,mota)});yield*wait(45);E.probe='arrested'}for(const [,f] of flags)f.removeFromParent();M.flags=null}
  M.over=true;for(;;)yield},
  line:()=>M.fightAt?.on?'বাজারে মারামারি! মানুষকে সরান, পুলিশ ডাকুন, আহতকে ধরুন, নাকি সরে যাবেন — আপনার সিদ্ধান্ত':E.votes?(E.winner==='ana'?M.over||E.arrested?.length||E.broken?'করিম সাহেব নতুন চেয়ারম্যান। মারামারি থেমেছে':'করিম সাহেব জিতেছেন। মোতালেবের লোকজন ক্ষেপে আছে':'মোতালেব আবার চেয়ারম্যান। বিজয় মিছিল চলছে'):'ভোট গণনা',k:()=>E.votes?.6:.2,mark:()=>M.fightAt?.on?M.fightAt:E.winner==='tal'&&!of('motaleb').held?(m=>({x:m.x,y:m.y,z:m.z}))(of('motaleb')):null,done:()=>M.over,
  finish(){end('stand');end('protest');end('victory');end('angry');end('riot');F.stop=true;S.groups.get('victory')?.end();for(const f of M.bikes||[])f.on&&f.end();K.shutters(null,false);for(const m of S.list)if(!m.held){if(m.roles.has('police'))m.inside=true;m.clip=null}if(!E.votes){tallyFar();}if(!E.chair)E.chair='motaleb'}}
 const title=st=>st.id==='posters'&&!own()?'মানুষের মনের কথা':st.name
 const all_=k=>S.list.filter(m=>m.party===k&&!m.held&&!m.inCar)
 const tallyFar=()=>{E.votes=tally(M.tally||{tal:0,ana:0,none:0},E);E.winner=E.votes.tal>=E.votes.ana?'tal':'ana';E.chair=E.winner==='tal'?'motaleb':'karim'}
 // ---- from one to the next ----------------------------------------------------------------------------
 let live=null
 function enter(n){
  const was=STAGES[E.stage];if(live){live.dead=true;try{live.g.return()}catch{}}stopJobs();if(E.stage&&E.stage!==n)D[was?.id]?.finish?.();for(const x of ['campaign','news','driving','riding'])end(x);for(const f of [...fleet.list])f.end();for(const m of carried.keys())drop(m)
  if(E.stage===7&&n===8&&!M.tally)M.tally={tal:0,ana:0,none:0}
  if(n>1&&!E.side)E.side='free';E.stage=n;E.t=0;E.q={};M.over=false;M.deal=null;M.filmed=0;for(const m of S.list)m.led_=false;life.campaign=n>=3&&n<9;M.log.push(n);if(n>=9){conclude();return}live=run(D[STAGES[n].id].run(),STAGES[n].id);c.save()
 }
 M.enter=enter;ph.folk?.missions.link('election',()=>({on:M.on,stage:STAGES[E.stage]?.id,done:!!E.done,result:E.winner||null,side:E.side}));M.skip=()=>{if(M.scene||U.asking||!M.on)return;if(E.stage===8&&!E.votes)return;enter(E.stage+1)}
 // On the screen the button asks first: what is left out does not come back.
 const leave=()=>{if(M.scene||U.asking||!M.on)return;run((function*(){if((yield*U.ask('এই ধাপটা বাদ দিয়ে পরের ধাপে যাবেন?',['হ্যাঁ, বাদ দিন','না, এই কাজটাই করব'],15))===0)M.leap=true})(),'leave')}
 // The end of the story, as it came out.
 function conclude(){
  const w=E.winner,o=[];o.push(w==='ana'?'আব্দুল করিম রূপনগরের নতুন চেয়ারম্যান।':'মোতালেব হোসেন আবার চেয়ারম্যান।')
  if(E.probe||w==='ana'&&known())E.ending='justice',o.push('ভোট কেনার প্রমাণে মোতালেবের বিরুদ্ধে তদন্ত চলছে।');else if(E.saved>=2)E.ending='shield',o.push('আপনি মানুষকে মারামারি থেকে সরিয়েছেন; গ্রামের লোক তা ভুলবে না।');else if(E.called)E.ending='order',o.push('আপনার ফোনে পুলিশ সময়মতো এসেছিল।');else if(E.fought)E.ending='fists',o.push('মারামারিতে জড়িয়ে আপনার বদনাম হয়েছে।');else if(E.side==='tal'&&w==='tal')E.ending='power',o.push('ক্ষমতার পাশে থেকে আপনি জিতেছেন, কিন্তু সবাই তা দেখেছে।');else if(E.side==='tal')E.ending='fallen',o.push('আপনার পক্ষ হেরে গেছে।');else if(E.side==='ana'&&w==='tal')E.ending='stood',o.push('করিম সাহেব হেরেছেন, কিন্তু আপনি শেষ পর্যন্ত তাঁর পাশে ছিলেন।');else if(E.side==='ana'&&w==='ana')E.ending='hope',o.push('আপনার পরিশ্রমে গ্রামে নতুন দিন এল।');else E.ending='witness',o.push('আপনি সব দেখেছেন, পক্ষ নেননি।')
  E.arrested=S.list.filter(m=>m.held&&m.party).map(m=>m.id)
  if(E.dirty)o.push('ভোটের আগের রাতে আপনি খাম বিলি করেছিলেন, মানুষ তা মনে রাখবে।')
  if(E.arrested?.length)o.push('গ্রেপ্তার: '+E.arrested.map(i=>of(i)?.name).join(', ')+'।');if(E.side===w&&!(w==='tal'&&known())){pay(w==='tal'?2000:800,'নির্বাচনের কাজ');}
  if(E.fought)for(const m of voters())m.relate('player',{trust:-.06});if(E.saved)for(const m of voters())m.relate('player',{like:.05*E.saved,trust:.05*E.saved})
  E.done=true;E.since=0;life.campaign=false;change();U.board('ক্ষমতার লড়াই · শেষ',[['তালগাছ',E.votes?.tal||0,'#2ea35f'],['আনারস',E.votes?.ana||0,'#f0b32c']],o.join(' '),['ঠিক আছে',()=>{}]);c.save()
 }
 // What stays: the office goes to the winner, his day with it.
 function change(){
  const mota=of('motaleb'),kar=of('karim');if(E.chair==='karim'){kar.job='ইউনিয়ন চেয়ারম্যান';mota.job='সাবেক চেয়ারম্যান';mota.nick='মোতালেব হোসেন';kar.schedule=kar.schedule.map(q=>q.from===9?{...q,what:'loiter',at:'teastall'}:q);mota.schedule=mota.schedule.map(q=>q.what==='office'||q.what==='supporters'?{...q,what:'rest',at:'sofa1'}:q)}
  if(E.done&&E.since<200)for(const k of ['tal','ana'])K.camp(k,camp(k));if(E.broken)lean_(E.broken)
 }
 // A place that was knocked about stays so until somebody puts it right.
 const lean_=k=>{const b=K.camp(k,camp(k)).g;b.rotation.order='YXZ';b.rotation.z=.16;b.rotation.x=-.07;b.position.y-=.16;E.broken=k},mend=()=>{const b=K.camp(E.broken,camp(E.broken)).g;b.rotation.z=b.rotation.x=0;b.position.y+=.16;E.broken=null}
 let fadeAt=0
 function afterwards(dt){
  E.since+=dt;if(E.since>200&&K.shown.has('camp-tal')&&!E.broken){K.hide('camp-tal');K.hide('camp-ana')}if(E.since>120)K.hide('polls');if((fadeAt-=dt)<0&&E.since>90){fadeAt=20;if(K.posters.length)K.fade(1-min(.5,20/900/(max(.02,1-E.since/1500))));if(E.since>1500){K.fade(0);K.clearRopes()}}
  if(E.probe==='arrested'&&!of('motaleb').held&&E.since>300)E.probe='trial';if(E.broken&&E.since>900)mend()
  if(M.job){const j=M.job;U.goal('চেয়ারম্যানের কাজ',j.k===0?'বাড়ি গিয়ে অভিযোগ শুনুন':'ফিরে গিয়ে জানান',j.k/2);mark=j.k===0?W(j.h.door[0],j.h.door[1]):(m=>({x:m.x,y:m.y,z:m.z}))(chief())}}
 // ---- what he can do where he stands ---------------------------------------------------------------------
 let mark=null
 const start=()=>P.W(...(p=>[p.x,p.z])(manor.at([.2,11.3,0])))
 const basin=manor.at([-9.6,-20.4,0])
 M.offers=add=>{
  if(!M.washing&&!M.scene&&hypot(s.p.x-basin.x,s.p.z-basin.z)<1.5)add('wash','হাত-মুখ ধুয়ে নিন',()=>{M.washing=true;run((function*(){s.meet={go:new T.Vector3(),face:s.angle,visit:true};out.sound('splash',s.p,.5);try{yield*wait(3.2)}finally{s.meet=null;M.washing=false}s.hygiene=100;s.mood=min(100,(s.mood||0)+6);c.tell('হাত-মুখ ধোয়া হলো')})(),'wash')})
  if(M.scene||U.asking||s.fight>0&&!M.fightAt?.on||out.alarm.on||out.alarm.grudge&&me(start())<3)return;const k=E.side,kar=of('karim')
  if(!E.stage){const p=start();if(me(p)<2.2&&!car.trip)add('mission','মিশন শুরু করুন — ক্ষমতার লড়াই',()=>run(meeting(),'meeting'));return}
  if(E.stage<8&&(!k||k==='free')&&me(kar)<3&&!kar.inside&&!kar.inCar)add('karim','করিম সাহেবের পক্ষে কাজ করব',()=>run(join(),'join'))
  if(E.stage<5&&!own()&&!out.alarm.grudge&&me(start())<2.5)add('mota','চেয়ারম্যানের পক্ষে কাজ করব',toTal)
  if(E.stage===1&&own()&&!E.q.brief&&me(W(...camp(k)))<5)add('brief','কাজ বুঝে নিন',()=>{E.q.brief=true;const m=S.list.filter(m=>m.party===k&&!m.inside&&me(m)<9).sort((a,b)=>me(a)-me(b))[0];if(m){m.relate('player',{like:.05});m.order({name:'called',pri:3.2,*run(){m.face=atan2(s.p.x-m.x,s.p.z-m.z);m.clip='show';yield*wait(4);m.clip=null;m.face=undefined}})}U.say(m?m.nick||m.name:'কার্যালয়','আগে পোস্টার, তারপর মাইকে প্রচার, তারপর ঘরে ঘরে যাওয়া। শুরু হোক পোস্টার দিয়ে।',6)})
  if(E.stage===2&&!own()&&!E.hold){const m=talker()?.m;if(m&&me(m)<2.4)add('ask','নির্বাচন নিয়ে জিজ্ঞেস করুন',()=>{(E.q.met??=[]).push(m.id);E.helped++;m.relate('player',{like:.08,trust:.1});m.remember('talked',{who:'player',weight:.5,good:1});m.order({name:'called',pri:3.2,*run(){m.face=atan2(s.p.x-m.x,s.p.z-m.z);yield*X.say(m,any(m.woman?['v15','v17','v20']:['v1','v5','v6','v13','v14']));m.face=undefined}})})}
  if(E.stage===2||E.stage===3){for(const q of ['tal','ana'])if(!E.hold&&!(E.stage===2&&E.own>=10)&&me(P.off(camp(q),1.0,-.4))<3.4&&(!k||k==='free'||k===q))add('take','পোস্টার নিন ('+(q==='tal'?'তালগাছ':'আনারস')+')',()=>{E.hold=5;E.holdOf=q;bundle('me',q);c.tell('৫টি পোস্টার নিলেন')})
   if(E.hold){const w=M.free().find(w=>hypot(w.sx-s.p.x,w.sz-s.p.z)<1.6);if(w)add('paste','পোস্টার লাগান',()=>{if(M.pasting)return;M.pasting=true;run((function*(){s.meet={go:new T.Vector3(),face:w.yaw+PI,visit:true};try{yield*wait(1.5)}finally{s.meet=null;M.pasting=false}w.by=E.holdOf;if(K.paste(E.holdOf,w.x,w.y,w.z,w.yaw)){E.pasted[E.holdOf]++;E.own++;E.hold--;out.sound('grass1',w,.4);near(w,30,m=>sway(m,E.holdOf,.05));pay(20);if(!E.hold)drop('me');if(E.own%5===0)rep(boss(E.holdOf).id,.05,.06,'helped')}})(),'paste')})}}
  if(E.stage===5&&E.q.env&&k==='tal'&&!M.giving){const v=of(E.q.env[E.q.given]),h=v&&HOMES.find(h=>h.id===v.house);if(h&&me(P.door(h))<3)add('envelope','দরজায় টোকা দিয়ে খাম দিন',()=>{M.giving=true;run((function*(){try{
   const d=P.door(h);out.sound('wood1',d,.5);v.order({name:'called',pri:3.2,*run(){v.inside=false;if(dist(v,d)>7){v.x=d.x+sin(h.a)*.6;v.z=d.z+cos(h.a)*.6;v.y=d.y;B.clear(v)}yield*S.go(v,()=>({x:s.p.x+.8,z:s.p.z+.5,y:s.p.y}),{most:6});v.face=atan2(s.p.x-v.x,s.p.z-v.z);yield*wait(7)}});yield*wait(3)
   const no=v.traits.honesty*.75+v.traits.courage*.25+(v.lean<-.4?.2:0)-v.poor*.35>.42;v.clip=no?'angry':'pay';X.shout(v,no?v.woman?'v4':'v6':v.woman?'v10':'v11');if(no){sway(v,'ana',.35);v.relate('player',{like:-.2,trust:-.35});v.remember('bribe',{who:'motaleb',weight:.9,good:-1})}else{v.money+=500;sway(v,'tal',.55);v.bought=true;v.remember('bribe',{who:'motaleb',weight:.6,good:1})}
   E.bribes=(E.bribes||0)+1;E.dirty++;yield*wait(2.4);v.clip=null;E.q.given++;c.tell(no?'খাম ফিরিয়ে দিল!':'খাম নিল');if(E.q.given>=E.q.env.length){pay(300,'চেয়ারম্যানের কাজ');rep('motaleb',.12,.15,'helped')}}finally{M.giving=false}})(),'envelope')})}
  if(E.stage===5){const mota=of('motaleb');const talk=life.private&&E.q.heard&&!E.q.f1&&me(mota)<11,deal=M.deal?.t>0&&!M.deal.f&&me(M.deal)<12;if((talk||deal)&&E.ev<3)add('film','ভিডিও করে প্রমাণ রাখুন',()=>{if(talk)E.q.f1=true;else M.deal.f=true;E.ev++;c.tell('প্রমাণ পাওয়া গেল · '+bn(E.ev)+'/৩');const w=S.list.find(m=>['badol','mintu','jewel','habib','alom'].includes(m.id)&&!m.inside&&me(m)<9&&S.sees(m,{x:s.p.x,y:s.p.y,z:s.p.z,id:'player'}));if(w){w.feel({anger:.5});w.clip='angry';rep(w.id,-.3,-.4,'filmed-me',.9);rep('motaleb',-.2,-.4,'filmed-me',.9);c.tell(w.name+' আপনাকে দেখে ফেলেছে!');putOut('tal','ভিডিও করতে দেখে চেয়ারম্যান আপনাকে দল থেকে বের করে দিলেন')}})}
  if(E.stage>=5&&E.ev&&E.stage<9){if(!E.told&&me(kar)<3.4&&!kar.inside)add('tell','করিম সাহেবকে প্রমাণ দিন',()=>{E.told=true;putOut('tal','চেয়ারম্যানের দলে আপনার আর জায়গা নেই');rep('karim',.3,.35,'evidence',1);swayAll('ana',.05*E.ev,m=>m.traits.honesty>.45);rep('motaleb',-.4,-.4);run(X.say(kar,'k3'),'k3');c.save()});if(!E.reported&&(E.stage!==8||M.over))add('report','থানায় ফোন করে জানান',()=>{E.reported=true;swayAll('ana',.03*E.ev);rep('motaleb',-.3,-.4);for(const m of voters())if(m.traits.honesty>.6)m.relate('player',{trust:.06});c.tell('থানা অভিযোগ নিয়েছে, নির্বাচন কর্মকর্তাকে জানানো হবে');c.save()})}
  if(E.stage===5&&E.ev&&E.q.at==='out'&&!E.told&&!E.reported&&!E.q.kept)add('keep','প্রমাণ চেপে যান',()=>{E.q.kept=true;c.tell('আপনি কাউকে কিছু বললেন না। ভিডিওটা আপনার কাছেই রইল')})
  if(E.stage===6&&M.row?.t>0&&!E.calmed&&me(M.row)<7)add('calm','দুই পক্ষকে শান্ত করুন',()=>{E.calmed=true;M.row.t=0;for(const m of S.list)if(m.has('quarrel')){m.drop('quarrel');m.anger=0;m.relate('player',{like:.08,trust:.08})}swayAll(k==='ana'?'ana':k==='tal'?'tal':'ana',.02);c.tell('ঝগড়া থেমেছে')})
  if(E.stage===7&&!E.voted&&M.poll&&me(P.off(POLL,-.7,2.6))<2.6)add('vote','পরিচয় দিয়ে ব্যালট নিন',()=>run((function*(){E.voted='…';s.meet={go:new T.Vector3(),face:POLL[2]+PI,visit:true};const a=yield*U.ask('ব্যালট পেপার। সিল কোথায় দেবেন?',['তালগাছ — মোতালেব হোসেন','আনারস — আব্দুল করিম','ভোট নষ্ট করব']);s.meet=null;E.voted=['tal','ana','none'][a]||'none';M.tally[E.voted]++;if(E.voted!=='none')M.poll.in++;c.tell('আপনার ভোট বাক্সে পড়েছে');c.save()})(),'myvote'))
  if(E.stage===8&&M.fightAt?.on){if(!E.called)add('police','পুলিশে ফোন করুন',()=>{E.called=true;c.tell('পুলিশ আসছে!');rep('police1',.1,.1)})
   const v=S.list.filter(m=>m.voter&&!m.inside&&!m.led_&&me(m)<8);if(v.length)add('save','মানুষকে সরিয়ে নিন',()=>{E.saved=(E.saved||0)+1;for(const m of v){m.led_=true;m.relate('player',{like:.2,trust:.2});m.remember('saved',{who:'player',weight:.9,good:1});m.order({name:'react',pri:6.5,...S.deeds.shelter(m,{})})}c.tell(bn(v.length)+' জনকে নিরাপদে পাঠালেন')})
   const h=S.list.filter(m=>m.party===(k==='tal'?'tal':'ana')&&(m.health<.6||F.isDown(m))&&me(m)<3.2&&!m.held)[0];if(h)add('friend',h.name+'-কে সরিয়ে আনুন',()=>{E.saved=(E.saved||0)+1;h.drop('fight');h.health=min(1,h.health+.3);h.relate('player',{like:.35,trust:.35});h.remember('saved',{who:'player',weight:1,good:1});h.order({name:'react',pri:6.5,run:()=>S.go(h,W(-20,97),{pace:2.4})})})
   if(E.ev&&!E.exposed)add('expose','সবার সামনে ভিডিও দেখান',()=>{E.exposed=true;for(const m of S.list)if(m.party==='tal'&&m.has('fight')&&m.loyalty<.87){m.loyalty=.3;m.drop('fight');m.feel({fear:.6});m.order({name:'react',pri:6.5,run:()=>S.go(m,S.away(m,s.p,25),{pace:2.6})})}for(const m of voters()){m.relate('motaleb',{trust:-.3,like:-.2});m.relate('player',{trust:.1})}c.tell('ভিডিও দেখে মোতালেবের কয়েকজন লোক সরে পড়ল')})}
  if(E.stage>=9){if(E.broken&&me(W(...camp(E.broken)))<4.5)add('mend','ভাঙা কার্যালয় ঠিক করুন',()=>{mend();pay(150,'মেরামত');for(const m of S.list)if(m.party==='ana')m.relate('player',{like:.1,trust:.1})})
   const b=chief();if(!M.job&&!b.inCar&&!b.inside&&!b.held&&me(b)<3)add('job','চেয়ারম্যানের কাজ নিন',()=>{const h=any(HOMES.filter(h=>voters().some(m=>m.house===h.id)&&hypot(h.x-40,h.z-130)<140));M.job={k:0,h}})
   if(M.job?.k===0&&me(W(...M.job.h.door))<4)add('listen','অভিযোগ শুনুন',()=>{const m=voters().find(m=>m.house===M.job.h.id);if(m){m.inside=false;if(me(m)>8){m.x=M.job.h.door[0];m.z=M.job.h.door[1];B.clear(m)}m.order({name:'called',pri:3.2,*run(){yield*S.go(m,()=>({x:s.p.x+.9,z:s.p.z+.9,y:s.p.y}),{most:8});m.face=atan2(s.p.x-m.x,s.p.z-m.z);yield*X.say(m,m.woman?'v2':'v1')}});m.relate('player',{like:.1,trust:.1})}M.job.k=1})
   if(M.job?.k===1&&me(b)<3.2)add('report2','অভিযোগ জানান',()=>{M.job=null;E.jobs++;pay(200,'গ্রামের কাজ');rep(b.id,.05,.08);U.goal()})}
 }
 // What he does with his fists there counts as well.
 S.on('fight',e=>{if(e.who==='player'&&E.stage===8&&M.fightAt?.on)E.fought=true})
 // ---- every frame ---------------------------------------------------------------------------------------------
 M.tick=dt=>{
  if(M.E!==E)E=M.E
  if(M.next&&!M.scene){const n=M.next;M.next=0;enter(n);c.save()}
  for(const j of [...jobs]){if(j.dead){const i=jobs.indexOf(j);if(i>=0)jobs.splice(i,1);try{j.g.return()}catch(e){out.errors.push('end '+j.name+' '+e)}continue}let r;try{r=j.g.next(j.on?dt:undefined);j.on=true}catch(e){out.errors.push(j.name+': '+(e.stack||e));console.error(e);r={done:true}}if(r.done){const i=jobs.indexOf(j);if(i>=0)jobs.splice(i,1)}}
  for(const [m,b] of carried){if(m==='me'){const y=PI-s.angle,a=s.angle??0;if(putUp(b,!!M.pasting,s.p.x,s.p.y,s.p.z,a))continue;b.position.set(s.p.x+sin(a)*.36,s.p.y+1.02,s.p.z+cos(a)*.36);b.rotation.set(0,a,0);continue}const y=(B.actor(m)?.model.position.y??m.y),vis=m.shown!==false&&!m.inside;if(putUp(b,vis&&m.clip==='poster',m.x,y,m.z,m.yaw))continue;b.position.set(m.x+sin(m.yaw)*.36,y+1.02,m.z+cos(m.yaw)*.36);b.rotation.set(0,m.yaw,0);b.visible=m.shown!==false&&!m.inside}
  for(const [m,f] of M.flags||[]){f.position.set(m.x+sin(m.yaw+.6)*.3,m.y+.75,m.z+cos(m.yaw+.6)*.3);f.rotation.y=m.yaw}
  if(M.fightAt?.on){const l=S.list.filter(m=>m.has('fight')&&!m.inside);let x=0,z=0,n=0;/* where most of them are */for(const a of l){const c=l.filter(b=>hypot(a.x-b.x,a.z-b.z)<6);if(c.length>n){n=c.length;x=z=0;for(const b of c){x+=b.x;z+=b.z}}}if(n){M.fightAt.x+=(x/n-M.fightAt.x)*min(1,dt*2);M.fightAt.z+=(z/n-M.fightAt.z)*min(1,dt*2)}}
  // What went from house to house by night is talked of by day.
  if(E.bribes&&E.stage>4&&E.stage<8&&!M.scene&&(M.rumour=(M.rumour??12)-dt)<0){M.rumour=150+90*random();const m=S.list.find(m=>m.voter&&!m.woman&&!m.inside&&!m.bought&&m.shown&&me(m)<9);if(m)X.shout(m,'v19',false)}
  mark=null
  if(!E.stage){K.sign(start(),!M.scene);mark=start();U.goal();return}
  if(M.on){
   const st=STAGES[E.stage],d=D[st.id];if(!M.scene&&!U.asking)E.t+=dt;d.tick?.(dt);mark=d.mark?.();K.sign(mark&&{...mark,y:mark.y??ground(mark.x,mark.z)},!M.scene);U.goal(bn(E.stage)+'/৮ · '+title(st),E.q.ok?'✔ এই ধাপ শেষ':d.line(),min(1,d.k?.()||0),E.stage===8&&!E.votes||M.scene||E.q.ok?null:['ধাপ বাদ দিন ▸',leave])
   if(M.leap&&!U.asking){M.leap=false;M.skip()}
   // Done is done: a word to him, a breath, and on.
   else if(!M.scene&&!U.asking&&(E.q.ok||d.done?.())){if(!E.q.ok){out.sound('bell',s.p,.25);c.tell('✔ '+title(st)+' শেষ')}if((E.q.ok=(E.q.ok||0)+dt)>4)enter(E.stage+1)}
  }else{U.goal();K.sign(null);afterwards(dt);if(M.job)K.sign(mark,true)}
 }
 M.mark=()=>mark;M.run_=run
 M.save=()=>({...E,hold:0,lean:Object.fromEntries(voters().map(m=>[m.id,[round(m.lean*100)/100,m.voted||0,m.bought?1:0]])),posters:K.savePosters(),tally:M.tally})
 M.load=o=>{
  if(!o)return;const {lean,posters,tally:t,...e}=o;E=M.E=Object.assign(fresh(),e);if(t)M.tally=t;for(const [id,[l,v,b]] of Object.entries(lean||{})){const m=of(id);if(m){m.lean=l;m.voted=v||undefined;m.bought=!!b}}K.loadPosters(posters)
  for(const w of M.walls())if((posters?.p||[]).some(p=>!p[1]&&hypot(p[2]-w.x,p[4]-w.z)<.1))w.by='x'
  // From the last checkpoint: the stage he was in starts over, what was done before stays.
  if(E.stage>1&&E.stage<9||E.done&&E.since<200)for(const k of ['tal','ana'])K.camp(k,camp(k));if(E.stage>0&&E.stage<9){if(E.stage===7){for(const m of S.list)m.voted=undefined;E.voted=null}if(E.stage===8){E.votes=null;E.called=false}E.t=0;E.q={};life.campaign=E.stage>=3;live=run(D[STAGES[E.stage].id].run(),'load')}else if(E.done)change()}
 return M
}
