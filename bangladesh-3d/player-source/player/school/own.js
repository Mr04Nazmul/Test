// What pupils, teachers, sellers and the men with the rickshaws do because they
// want to and not because the plan of the day has it so: what each lacks and feels
// is known to npc/brain; here is what there is to be had at a school for it. They
// leave what they are at only when there is time enough left to come back to it.
import {weather,umbrella,patience} from '../npc/brain/life.js'
const {hypot,atan2,min,max,floor}=Math
export function ownWill({out,ph,s,me,now,mind,lanes,level}){
 const F=ph.folk,done={dry:0,romp:0,event:0,gather:0,duty:0,deed:0,snack:0,share:0,rest:0,comfort:0,drink:0,call:0,bite:0,mend:0,sit:0,without:0,treat:0},last=new WeakMap();let turn=0
 const {acts,begin,face,say,pick}=mind,of=p=>F.of(p),d2=(p,q)=>hypot(p.px-q.px,p.pz-q.pz),note=(k,p)=>{done[k]++;F.note(k,of(p))}
 // The children have a bite of their own; grown people eat as they do at home.
 const chew=p=>p.lib?.clips.bite?'bite':'eat'
 const left=p=>p.leg?.t1===undefined?1e9:p.leg.t1-F.time()
 const seated=p=>p.leg.seat||p.leg.k==='game'
 // On his own way there, by the map of all ways; false while he is not there yet.
 function go(p,a,x,z,v,dt,stop=.35){
  const l=hypot(x-a.x,z-a.z);if(l<=stop){a.v=0;a.clip='idle';return true}
  const g=ph.temper.walk.toward(a.nav??={},{x:a.x,y:p.ground??p.py,z:a.z},x,z,dt,{stop:stop*.7}),pace=min(v*F.vigour(of(p)),.5+l*2)
  if(!g||g.waiting||g.stuck){a.v=0;a.clip='idle';a.held=(a.held||0)+dt;return false}
  const k=hypot(g.x,g.z)||1,X=a.x+g.x/k*pace*dt,Z=a.z+g.z/k*pace*dt
  if(ph.temper.walk.clear({x:a.x,y:p.ground??p.py,z:a.z},X+g.x/k*.25,Z+g.z/k*.25,null)){a.x=X;a.z=Z;a.held=max(0,(a.held||0)-dt)}else a.held=(a.held||0)+dt
  a.v=pace;a.clip=pace>1.9?'run':'walk';a.yaw+=atan2(Math.sin(atan2(g.x,g.z)-a.yaw),Math.cos(atan2(g.x,g.z)-a.yaw))*min(1,9*dt);return false
 }
 const over=(p,a,kind,good)=>{F.learn(of(p),kind,good);a.k='return';a.t=0;a.held=0;a.nav=null}
 // Back to where the day has him, or to his rickshaw and up again.
 acts.return=(p,a,dt,X,Z)=>{
  const k=p.stray;if(k){if(k.taken){a.k='idle';a.need=null;return}if(go(p,a,k.px,k.pz,1.3,dt,1.5)||a.t>40||a.held>5)out.mount(k);return}
  if(a.still||a.t>45||a.held>3||go(p,a,X,Z,p.o.v>1.8?2.6:1.45,dt,1)){a.need=null;a.k='back';a.t=0;a.stuck=0}
 }
 acts.snack=(p,a,dt)=>{
  const w=of(p),q=a.seller
  if(!a.there){if(a.t>34||a.held>3||!q.here||q.act?.k==='fray')return over(p,a,'eat',-1);if(!go(p,a,a.gx,a.gz,w.hunger>.85&&p.a.room?2.3:1.35,dt))return;a.there=a.t}
  face(a,dt,atan2(q.px-a.x,q.pz-a.z));a.v=0
  if(!a.paid){a.clip=a.t-a.there<1.3?'pay':'idle';if(a.t-a.there>1.5){if(!F.pay(w,of(q),a.price,a.need))return over(p,a,'eat',-1);a.paid=a.t;note(a.need==='drink'?'drink':'snack',p)}return}
  const t=a.t-a.paid;a.clip=t%4<2.9?chew(p):'idle';if(t>8){if(a.need==='drink'){w.thirst=0;w.stress*=.8}else F.eat(w,.75);over(p,a,'eat',1)}
 }
 // To a friend: to ask him for something, or because he sits there so sad.
 acts.friend=(p,a,dt)=>{
  const q=a.mate,w=of(p);if(!a.there){if(q.px!==q.px||d2(q,{px:a.x,pz:a.z})>16||a.t>14||a.held>2||q.act&&q.act.k!=='friendly')return over(p,a,'greet',-1);if(!go(p,a,q.px,q.pz,1.4,dt,1))return;a.there=a.t;if(!q.act)begin(q,'friendly',{mate:p,need:'greet'})}
  face(a,dt,atan2(q.px-a.x,q.pz-a.z));a.v=0;const t=a.t-a.there;a.clip=t%4.6<2.6?'talk':'chat'
  if(t>(a.asks?2.6:6)){
   if(a.duty){a.duty();note('duty',p)}else if(a.asks){if(F.share(q,p,a.price)){note('share',p);a.k='snack';a.t=0;a.there=a.paid=a.nav=null;a.held=0;return}note('without',p)}else if(a.mends){if(F.ties.accept(w,of(q))){F.ties.mend(w,of(q));F.met(p,q);note('mend',p);F.happen('peace',{who:p,whom:q,x:a.x,y:p.py,z:a.z})}else F.feel(w,'refused')}else{F.met(p,q);note('comfort',p)}
   over(p,a,'greet',1)}
 }
 acts.friendly=(p,a,dt)=>{const q=a.mate;face(a,dt,atan2(q.px-a.x,q.pz-a.z));a.v=0;a.clip=a.t%4.6>2.6?'talk':'idle';if(a.t>8||!q.act||q.act.mate!==p){a.need=null;a.k='back';a.t=0;a.stuck=0}}
 // ---- rain: under the nearest roof till it is over, or right out into it
 acts.dry=(p,a,dt)=>{
  if(!a.there){if(a.t>16||a.held>3)return off(p,a);if(!go(p,a,a.gx,a.gz,p.a.teacher?1.9:2.6,dt))return;a.there=a.t}
  a.v=0;const q=near(p,1.7);face(a,dt,q?atan2(q.px-a.x,q.pz-a.z):a.look);a.clip=q&&(a.t+(p.a.i??0))%7<3?'talk':'idle';if(q&&!a.met){a.met=true;F.met(p,q)}
  if(!ph.sky.raining()&&a.t-a.there>2+((p.a.i??0)%5)||a.t>a.long)off(p,a)
 }
 const off=(p,a)=>{if(a.slot){ph.shelter.leave(a.slot);a.slot=null}a.k='return';a.t=0;a.held=0;a.nav=null}
 const near=(p,m)=>{let b=null;for(const q of out.people)if(q!==p&&q.px===q.px&&q.px!==undefined&&!seated(q)){const d=d2(p,q);if(d<m){m=d;b=q}}return b}
 acts.romp=(p,a,dt)=>{
  const w=of(p);if(a.t>a.long||!ph.sky.raining()||left(p)<5){w.play=0;a.k='return';a.t=0;a.held=0;a.nav=null;return}
  w.joy=min(1,w.joy+dt*.012);if(a.still){a.v=0;a.clip='idle';return}
  if(!a.goal||a.held>.6||hypot(a.goal[0]-a.x,a.goal[1]-a.z)<.5){a.held=0;const i=a.hops=(a.hops||0)+1,u=(p.a.i??0)*1.7+i*2.2,r=2+2.4*((i*37+(p.a.i??0)*13)%10)/10;a.cx??=a.x;a.cz??=a.z;a.goal=[a.cx+r*Math.sin(u),a.cz+r*Math.cos(u)];if(!ph.ways.free(...a.goal,p.ground??p.py)||ph.shelter.over(a.goal[0],p.ground??p.py,a.goal[1])){a.goal=null;a.v=0;a.clip='idle';return}}
  go(p,a,a.goal[0],a.goal[1],2.3,dt,.4)
 }
 function wet(p){
  const w=of(p),y=p.ground??p.py;if(!w||p.o.y===p.o.y||seated(p)||p.leg.k!=='stay')return
  const x=p.rains??={until:0};if(x.until>now())return
  const roof=ph.shelter.over(p.px,y,p.pz);if(roof===null)return;if(roof){x.until=now()+5;return}
  if(x.q===undefined){x.seek??={};x.q=ph.shelter.find(x.seek,p.px,p.pz,y,{far:true});if(x.q===undefined)return}
  const a=weather(w,{hard:ph.sky.shower.k,storm:ph.sky.stormy(),school:true,cover:!!p.a.teacher&&umbrella(w),dry:x.q?hypot(x.q.x-p.px,x.q.z-p.pz):null}),q=x.q;p.rains=null
  if(a.k==='shelter'&&q){if(begin(p,'dry',{gx:q.x,gz:q.z,look:q.yaw,slot:ph.shelter.take(q),long:patience(w,ph.sky.stormy())})){note('dry',p);F.aim(w,'home',a.worth,'rain')}}
  else if(a.k==='play'){if(begin(p,'romp',{need:'play',long:14+16*w.nature.play})){note('romp',p);F.aim(w,'play',a.worth,'rain')}}
  ;(p.rains={}).until=now()+20
 }
 // ---- what happens before them: to him who lies there, or away, or only to look; the
 // teacher takes the children off with him.
 acts.to=(p,a,dt)=>{const q=a.at();if(!a.there){if(!q||a.t>14||a.held>2)return off(p,a);if(!go(p,a,q.x,q.z,a.pace||2.3,dt,a.stop||1.2))return;a.there=a.t;a.act?.()}a.v=0;if(q)face(a,dt,atan2(q.x-a.x,q.z-a.z));const t=a.t-a.there;a.clip=a.squat&&t<5?'ground':t%4.4<2.4?'talk':'idle';if(t>(a.long||6))off(p,a)}
 acts.off=(p,a,dt)=>{if(!a.there&&!go(p,a,a.gx,a.gz,2.9,dt,.6)&&a.t<11&&!(a.held>1.5))return;a.there??=a.t;a.v=0;face(a,dt,atan2(a.ex-a.x,a.ez-a.z));a.clip=a.t-a.there<2?'cower':'idle';if(a.t-a.there>6)off(p,a)}
 acts.stare=(p,a,dt)=>{a.v=0;face(a,dt,atan2(a.ex-a.x,a.ez-a.z));a.clip='idle';if(a.t>a.long)off(p,a)}
 const room=(p,x,z)=>{for(let i=0;i<9;i++){const u=atan2(p.px-x,p.pz-z)+(i%2?1:-1)*Math.ceil(i/2)*.4,X=p.px+9*Math.sin(u),Z=p.pz+9*Math.cos(u);if(ph.ways.free(X,Z,p.ground??p.py))return {x:X,z:Z}}return null}
 function startled(p){
  const w=of(p),e0=w?.event?.e;if(!e0)return false;const g=p.a.teacher,body=()=>{const v=e0.whom&&F.queue.find(q=>q.w.id===e0.whom)?.b;return v&&v.down?v:null},a=F.answer(w,{lying:!!body(),school:true,reach:g?null:!!out.people.find(q=>q.a.teacher&&q.px===q.px&&d2(p,q)<30)});if(!a||a.k==='ignore')return false
  const {x,z}=a.e,at=()=>{const v=body();return v?{x:v.px,z:v.pz}:{x,z}};note('event',p)
  if(a.k==='help'||a.k==='part')return begin(p,'to',{at,squat:!!body(),act:()=>{const v=a.v;if(v){F.event('helped',v,{who:w.id});F.relate(v,w.id,.12)}}})
  if(a.k==='fetch'){const t=out.people.filter(q=>q.a.teacher&&q.px===q.px).sort((m,n)=>d2(p,m)-d2(p,n))[0];if(t)return begin(p,'to',{at:()=>({x:t.px,z:t.pz}),pace:2.8,long:3,act:()=>{F.gossip(w,of(t),{again:1});F.summon(of(t),a.e)}})}
  if(a.k==='gather'){let n=0;for(const q of out.people)if(!q.a.teacher&&q.px===q.px&&d2(p,q)<16&&hypot(q.px-x,q.pz-z)<22&&!seated(q)&&(!q.act||q.act.k==='stare')&&n<8){const r=room(q,x,z);if(r&&mind.free(q)){q.act=null;if(begin(q,'off',{gx:r.x,gz:r.z,ex:x,ez:z}))n++}}note('gather',p);return begin(p,'to',{at,stop:7,long:8})}
  if(a.k==='flee'){const r=room(p,x,z);return r&&begin(p,'off',{gx:r.x,gz:r.z,ex:x,ez:z})}
  return begin(p,'stare',{ex:x,ez:z,long:4+5*w.nature.curious})
 }
 // What he has taken on for somebody: step by step from npc/brain/deeds.js.
 acts.deed=(p,a,dt)=>{const d=a.deed,w=of(p);if(w.deed!==d)return off(p,a);if(!d.drawn&&p.dist>30&&hypot(d.x-a.x,d.z-a.z)>4){a.x=d.x;a.z=d.z}spot_.x=a.x;spot_.z=a.z;spot_.y=p.ground??p.py;const o=F.deeds.step(d,spot_,dt);if(!o)return off(p,a);if(o.go){go(p,a,o.x,o.z,o.pace,dt,o.stop);return}a.v=0;a.clip=p.lib?.clips[o.clip]?o.clip:'idle';if(o.yaw!==undefined)face(a,dt,o.yaw)}
 const spot_={x:0,y:0,z:0}
 const takes=p=>{const d=of(p).deed;if(d.x!==undefined&&!d.drawn&&p.dist>30&&hypot(d.x-p.px,d.z-p.pz)>4){p.px=d.x;p.pz=d.z;p.ground=p.py=ph.level?.(d.x,d.z)??p.ground}return begin(p,'deed',{deed:d})}
 // Down on the ground for a while, where he is or beside the way.
 acts.sit=(p,a,dt)=>{a.v=0;const long=a.long??14;a.clip=a.t<long?'ground':'idle';if(a.t>long+.8){of(p).tired*=.55;F.learn(of(p),'rest',1);if(p.stray){a.k='return';a.t=0;return}a.need=null;a.k='back';a.t=0;a.stuck=0}}
 // ---- one who stands behind his goods stays there
 acts.stall=(p,a,dt)=>{
  const w=of(p);a.v=0;a.x=p.px;a.z=p.pz;if(a.does!=='sit')face(a,dt,me.on&&hypot(me.x-p.px,me.z-p.pz)<5?undefined:0)
  a.clip=a.does==='sit'?'ground':a.does==='bite'?(a.t%4<2.9?chew(p):'idle'):a.t%3.4<2?'hail':'talk'
  if(a.t>a.long){if(a.does==='sit')w.tired*=.5;if(a.does==='bite')F.eat(w,1);p.act=null}
 }
 // ---- what there is for it
 function goods(p,most,drink){
  let b=null,m=46;for(const q of out.sellers){if(!q.here||q.act?.k==='fray'||q.down)continue
   for(const g of q.a.seller.goods){if((g[2]==='eat')===!!drink||g[1]>most)continue;const d=d2(p,q)+g[1]*.25;if(d<m){m=d;b={seller:q,price:g[1],gx:q.px+((p.a.i??0)%3-1)*.62,gz:q.pz+1.75,d:d2(p,q)}}}}
  return b
 }
 // Who stands near him and would give him the money for it.
 const giver=(p,v)=>{let b=null,m=0;for(const q of out.people){if(q===p||q.act||!(q.dist<70)||q.px!==q.px||seated(q)||d2(p,q)>9||!mind.free(q))continue;const l=F.like(q,p)+(q.a.teacher?.25:0);if(l>m&&F.gives(q,p,v)){m=l;b=q}}return b}
 function pupil(p){
  const w=of(p),t=left(p),wishes=[],add=(k,worth,go)=>wishes.push({k,worth,go}),grown=!!p.a.teacher;if(!w||t<22||p.o.y===p.o.y)return
  for(const [drink,lack,kind] of [[false,w.hunger,'eat'],[true,w.thirst,'tea']])if(lack>.62){
   let c=goods(p,w.money,drink);if(c&&t>c.d/.7+14)add(kind,F.weigh(w,kind,.16+.74*lack-c.d*.003+(grown?.02:0),{cost:c.price}),()=>begin(p,'snack',{need:drink?'drink':'snack',...c}))
   else if(!c&&!drink&&w.hunger>.7&&(c=goods(p,1e9,false))&&t>c.d/.7+20){const q=giver(p,c.price);if(q)add('eat',F.weigh(w,'eat',.1+.72*lack-.25*w.nature.pride),()=>begin(p,'friend',{need:'ask',mate:q,asks:true,...c}));else if(w.hunger>.82){F.feel(w,'hungry',.4);note('without',p)}}
  }
  if(w.tired>.74&&!grown&&p.o.y!==p.o.y)add('rest',F.weigh(w,'rest',.42+.3*w.tired+.12*w.nature.lazy),()=>begin(p,'sit',{need:'rest',long:9+12*w.nature.lazy})&&(note('rest',p),true))
  if(w.nature.kind>.5)for(const q of out.people){if(q===p||q.act||!(q.dist<60)||d2(p,q)>11||seated(q)||!mind.free(q))continue;const v=of(q);if(v&&v.sad>.3)add('comfort',F.weigh(w,'comfort',.3+.45*w.nature.kind+.35*v.sad+.25*F.like(p,q)),()=>begin(p,'friend',{need:'comfort',mate:q}))}
  if(w.bonds.size&&w.anger<.3&&(p.made||-99)<now())for(const q of out.people){if(q===p||q.act||!(q.dist<60)||d2(p,q)>10||seated(q)||!mind.free(q)||F.bond(w,of(q).id).like>-.06)continue;add('mend',F.weigh(w,'greet',.28+.42*w.nature.kind+.25*w.nature.patient-.3*w.nature.pride),()=>{p.made=now()+200;return begin(p,'friend',{need:'greet',mate:q,mends:true})})}
  for(const o of F.offered(w,{p,begin:(k,m)=>begin(p,k,m),school:true}))if(o.go)wishes.push(o)
  {const l=[];for(const q of out.people)if(q!==p&&!q.act&&q.dist<60&&!seated(q)&&mind.free(q)){const d=d2(p,q);if(d<12)l.push({w:of(q),b:q,d})}const c=F.duty(w,{list:l,school:true});if(c)add('duty',c.worth,()=>begin(p,'friend',{need:'greet',mate:c.with.b,duty:()=>F.fulfil(w,c.with.w,c.k)}))}
  for(const x of wishes.sort((a,b)=>b.worth-a.worth))if(x.worth>=.62&&x.go()){F.aim(w,x.k,x.worth);return}
 }
 function stall(p){
  const w=of(p),busy=out.people.some(q=>q.leg?.shop===p.a.seller.id&&q.dist<60||q.act?.seller===p),wishes=[],add=(k,worth,does,long)=>wishes.push({k,worth,does,long})
  add('eat',F.weigh(w,'eat',.16+.74*w.hunger-(busy?.2:0)),'bite',9);add('rest',F.weigh(w,'rest',.3+.45*w.tired+.1*w.nature.lazy-(busy?.4:0)),'sit',16+14*w.nature.lazy)
  // The less he has taken today the louder he calls.
  if(!busy)add('call',F.weigh(w,'call',(ph.sky.raining()?.1:.42)+.26*w.nature.social+.25*(w.money<120)),'call',4.5)
  const x=F.decide(wishes);if(!x)return;p.act={k:'stall',t:0,x:p.px,z:p.pz,yaw:p.yaw??0,v:0,clip:'idle',still:true,does:x.does,long:x.long,need:x.k==='call'?null:x.k};F.aim(w,x.k,x.worth);note(x.does,p);if(x.does==='call'&&p.dist<12&&now()-(p.said||-99)>45&&(!s.voice||s.voice.quiet)){p.said=now();say(p,p.a.seller.say,3)}
 }
 // His passenger is in class: time enough for a bite, if he can pay for it.
 function puller(k){
  const w=of(k),t=left(k);if(!w||t<95||k.clip!=='seat'||k.taken||k.stray||k.over||k.gone)return
  for(const [drink,lack,kind] of [[false,w.hunger,'eat'],[true,w.thirst,'tea']])if(lack>.6){const c=goods(k,w.money,drink);if(c&&F.weigh(w,kind,.18+.74*lack-c.d*.003,{cost:c.price})>=.62){const p=out.unseat(k);p.act=null;p.leg={k:'stay',clip:'idle'};if(begin(p,'snack',{need:drink?'drink':'snack',still:false,...c}))F.aim(w,kind,lack);else out.mount(k);return}}
 }
 // At break they stand before the sellers, as the day has it: paid is there and then.
 function buys(p){
  const g=p.leg;if(!g?.shop||g.clip!=='eat'||g.k!=='stay'||last.get(p)===g)return;last.set(p,g)
  const w=of(p),q=out.sellers.find(q=>q.a.seller.id===g.shop),v=q?.a.seller.goods[0][1]??10;let good=F.pay(w,q,v,'food')
  if(!good){const f=out.people.find(o=>o!==p&&o.leg?.shop&&d2(o,p)<5&&F.gives(o,p,v));if(f&&F.share(f,p,v)){note('treat',f);good=F.pay(w,q,v,'food')}}
  if(good)w.paid=true;else{note('without',p);F.feel(w,'refused');if(!p.act)begin(p,'sit',{need:'rest',long:12})}
 }
 let next=0
 function tick(){
  if(!out.ready||!ph.temper?.walk)return
  const l=out.people;for(let i=0;i<4&&l.length;i++){const p=l[turn=(turn+1)%l.length];if(!(p.dist<70)||p.px!==p.px)continue;buys(p);if(of(p)?.event&&!p.act&&!seated(p)&&mind.free(p)&&!ph.fray?.tense&&!s.custody&&startled(p))continue;if(ph.sky.raining()&&!p.act&&mind.free(p)&&left(p)>12)wet(p);if(p.act||seated(p)||p.leg.k!=='stay'||p.leg.home||p.leg.shop||!mind.free(p)||(p.thinks||0)>now())continue;const w=of(p);p.thinks=now()+3+3*w.nature.calm;if(me.on&&!s.custody&&!ph.fray?.tense&&!out.people.some(q=>q.act?.k==='flee'))pupil(p)}
  for(const d of F.deeds.live)if(!d.drawn||F.age-d.held>.5){const p=F.deeds.body(d.w);if(p?.a?.room&&p.px===p.px&&(!p.act||/^(return|back|deed)$/.test(p.act.k)&&p.act.deed!==d)&&!p.fray&&!p.down&&!p.leg?.seat&&!p.hid){p.act=null;if(takes(p))note('deed',p)}}
  if(now()<next)return;next=now()+1.1
  // One who was frightened off on his way still goes back to his rickshaw.
  for(const p of out.strays){const k=p.stray;if(p.act?.k==='idle'&&p.act.t>2&&k?.a&&!k.taken&&!k.over&&!p.fray&&!p.down){p.act.k='return';p.act.t=0;p.act.held=0;p.act.nav=null}}
  for(const p of out.sellers)if(p.here&&p.dist<60&&!p.act&&!p.down&&now()>(p.thinks||0)){p.thinks=now()+14+14*of(p).nature.calm;stall(p)}
  for(const k of out.ricks)if(k.dist<60&&now()>(k.thinks||0)){k.thinks=now()+9;puller(k)}
 }
 return {tick,done,pupil,stall,puller,buys,goods,giver,left}
}
