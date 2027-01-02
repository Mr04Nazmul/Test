import {fits} from '../sense.js'
import {moodIn,POSE} from '../moods.js'
import {register} from '../said.js'
// What kind of person each of them is, and what they do about him: one says
// salaam, one wants to show his marks, one is afraid, one plays a trick, a
// teacher tells him off, and three of the big boys look for a quarrel. Whoever
// is busy with him leaves the day's plan for that long. One he frightened runs
// off to some other place and takes his day up again from there.
import * as T from 'three'
const {sin,cos,min,max,abs,hypot,atan2,PI,floor}=Math
const diff=(a,b)=>atan2(sin(a-b),cos(a-b)),pick=a=>a[floor(Math.random()*a.length)]
export const LINES={
 respect:['আসসালামু আলাইকুম ভাইয়া','স্লামালিকুম ভাইয়া, ভালো আছেন?','আদাব ভাইয়া','ভাইয়া, আগে আপনি যান'],
 kind:['ভাইয়া, কেমন আছেন?','ভাইয়া, পানি খাবেন? আমার বোতলে আছে','কিছু লাগলে বইলেন ভাইয়া','ভাইয়া, আমাদের স্কুলটা সুন্দর না?'],
 curious:['ভাইয়া দেখেন, অঙ্কে ৮৭ পাইছি!','ভাইয়া, আপনার বাসা কই?','এই দেখেন, আমার আঁকা ছবি!','ভাইয়া, একটু কথা বলি?','ভাইয়া, আমাদের খেলা দেখতে আসবেন?','দেখেন ভাইয়া, নতুন কলম কিনছি!'],
 shy:['জি… জি ভাইয়া','না… কিছু না','আমি যাই ভাইয়া'],
 prank:['ভাইয়া, আপনার পিছে কুকুর!','ভাইয়া, টাকা পড়ছে আপনার!','ভাইয়া, আপনারে পুলিশ খুঁজতেছে!','ভাইয়া, মাথায় কাক বসছে!'],
 joke:['হা হা হা, বোকা বানাইছি!','হি হি, মিছা কথা!','ধরতে পারবেন না!'],
 fighter:['এই, কী দেখেন? এইটা আমাগো এলাকা!','কে রে তুই? এইখানে কী?','সর সামনে থেইকা!'],
 fight:['আয় দেখি!','আজকে তোর খবর আছে!','বেশি বাড়ছস!'],
 lost:['থাক ভাই, মাফ করেন!','আর করুম না ভাই!','চল চল, পালা!'],
 won:['হইছে, এইবার যা!','আর আসবি না এইদিকে!'],
 afraid:['ও মাগো!','ভাইয়া, মাইরেন না!','পালা! পালা!','আমি কিছু করি নাই!','স্যার! স্যার!'],
 way:['ভাইয়া, একটু যাইতে দেন না','ভাইয়া, দেরি হইয়া যাইতেছে','পথ ছাড়েন ভাইয়া, প্লিজ'],
 wayTeacher:['পথ ছাড়ুন, ক্লাসে যেতে হবে','এভাবে দাঁড়িয়ে আছেন কেন?'],
 wayPuller:['ও ভাই, সাইড দেন!','সামনে থেইকা সরেন ভাই!','ভাই, খ্যাপ আছে, যাইতে দেন'],
 dodge:['আরে আরে! দেইখা চালান!','ও মা! একটুর জন্য!','আস্তে চালান ভাই!'],
 teacher:['কিছু লাগবে আপনার?','অভিভাবক? অফিস ঘরে আসুন','আসসালামু আলাইকুম, বলুন'],
 strict:['এটা স্কুল, শব্দ করবেন না','ক্লাসের সময় এখানে কী চান?','বাচ্চাদের বিরক্ত করবেন না'],
 scold:['লজ্জা করে না বাচ্চাদের গায়ে হাত তুলতে!','এক্ষুনি বের হন স্কুল থেকে!','আমি এখনই পুলিশ ডাকছি!','ভদ্রতা শেখেন নাই?'],
 scolds:['চোখে দেখেন না মিয়া?','বেয়াদব কোথাকার!','এইটা কোন ধরনের ব্যবহার?','মাথা খারাপ নাকি আপনার?'],
 seller:['কী করেন ভাই, দোকান ভাঙবেন নাকি!','ঝগড়া অন্য জায়গায় করেন ভাই'],
 stop:['কই যাইবেন ভাই?','কন ভাই, কই যাইবেন?','জি ভাই, থামছি'],
 full:['ভাই, প্যাসেঞ্জার আছে তো','অন্য রিকশা দেখেন ভাই, সিট খালি নাই'],
 bump:['ওই মিয়া! রিকশাডা ভাঙলেন তো!','চোখ কই রাখেন ভাই!','আমার রিকশার দাম দিব কেডা?','আস্তে ভাই! মানুষ আছে তো!'],
 robAfraid:['নেন ভাই, নিয়া যান, মাইরেন না!','আমারে ছাইড়া দেন ভাই!'],
 robChase:['চোর! চোর! আমার রিকশা নিয়া গেল!','ওই খাড়া! আমার রিকশা দে!','ধর ধর! রিকশা চোর!'],
 robFight:['রিকশায় হাত দিলি ক্যান!','আইজ তোরে ছাড়ুম না!'],
 robCar:['চোর! চোর! আমার গাড়ি নিয়া গেল!','ওই খাড়া! আমার গাড়ি দে!'],
 robKind:['আস্তে চালাইয়েন ভাই, পরে ফেরত দিয়েন','ভাই, এইডাই আমার রুজি, ফেরত দিয়েন কিন্তু'],
 again:['আবার আইতেছে! পালাই!','আমারে ছাইড়া দেন!','ও মা, পিছে পিছে আসে!'],
 calm:['উফ! বাঁচলাম…','ওইদিকে আর যামু না','লোকটা ভালো না, দূরে থাকি','বুকটা এখনো ধড়ফড় করতেছে','অন্য রাস্তা দিয়া যাই'],
 happy:['আজকে দিনটা সুন্দর!','হা হা, মজা হইছে আজকে!','মনটা ভালো আজকে ভাইয়া'],
 rider:['আমার রিকশা! এখন হাঁইটা যাইতে হবে','ও মা, রিকশা নিয়া গেল!'],
 halt:['জি ভাইয়া, বলেন?','জি, দাঁড়াইছি ভাইয়া','কী হইছে ভাইয়া?'],
 bye:['আচ্ছা ভাইয়া, আসি','যাই ভাইয়া, ক্লাস আছে'],
}
{const {stop,...rest}=LINES;register(rest);register({stop})}
const CALM=new Set(['respect','kind','curious','shy','prank','joke','teacher','strict','stop','full','happy','halt','bye'].flatMap(k=>LINES[k]))
// Seeded, so everybody stays who he is.
const share=(i,k)=>{const x=sin(i*127.1+k*311.7)*43758.5453;return x-floor(x)}
export function temper(people,ricks,sellers){
 const kids=people.filter(p=>!p.a.teacher)
 for(const p of kids){const r=share(p.a.i,1);p.nature=r<.36?'respect':r<.52?'kind':r<.68?'curious':r<.9?'shy':'prank'}
 // Exactly three, of the tallest boys of the top classes.
 kids.filter(p=>p.kind==='boy'&&p.a.room.grade>=9).sort((a,b)=>b.a.height-a.a.height).slice(0,9).filter((p,i)=>i%3===0).forEach(p=>p.nature='fighter')
 people.filter(p=>p.a.teacher).forEach((p,i)=>p.nature=i%2?'strict':'teacher')
 ricks.forEach((p,i)=>p.nature=['grumpy','afraid','tough','kindly'][i%4])
 sellers.forEach(p=>p.nature='seller')
}
export function nature({out,me,s,ph,cam,level,now,sound}){
 const {world,R}=ph,WALL=0x00100008
 // ---- words: heard, never written over a head ---------------------------------
 const boxes=Array.from({length:4},()=>({p:null,until:0}))
 out.words=[]
 // Grown people do not cry out like the children: the same feeling in their own words.
 const GROWN={afraid:'afraid',lost:'afraid',again:'again',calm:'calm',happy:'happy',dodge:'dodge'},child=new Map()
 for(const k in GROWN)for(const l of LINES[k])child.set(l,GROWN[k])
 const grown=(p,line)=>{
  if(p.a.student||!(p.par||adult(p)))return line
  const k=child.get(line)||p.par&&LINES.scolds.includes(line)&&'quarrel',l=k&&ph.temper?.SAY[k];if(!l)return line
  const woman=p.a.role==='woman'||lady(p);return woman&&k==='quarrel'?pick(ph.temper.SAY.afraid):woman?pick(l.filter(x=>!/মিয়া|মাস্তান|থানায়/.test(x)))||line:pick(l)
 }
 function say(p,line,time=2.7){
  // Nobody greets or jokes while others are fighting before his eyes.
  if(CALM.has(line)&&ph.fray?.tense)return false
  line=grown(p,line)
  if(!line||p.dist>16||p.leg?.bed||s.visit&&!p.leg?.sermon||!fits(line))return false
  if(ph.said&&!(line=ph.said.choose(p,kindOf(p),line)))return false
  let b=boxes.find(b=>b.p===p)||boxes.find(b=>!b.p)||(p.act&&boxes.reduce((a,b)=>a.until<b.until?a:b));if(!b)return false
  {const l=s.voice?.say(p,kindOf(p),line,()=>({x:p.px,y:p.py+1.3,z:p.pz}),.95+.1*share(p.a.i??0,3))||0;if(l)ph.said?.done(p,line);time=max(time,.3+l)}
  p.airs=p.par?POSE[moodIn(line)]||null:null;b.p=p;b.until=now()+time;p.toned=moodIn(line);p.feels=time;p.spoke=now();out.words.push([p.a.i,p.nature,line]);if(out.words.length>40)out.words.shift();return true
 }
 // Girls and the women who teach do not quarrel with him: they are afraid.
 const lady=p=>p.a.kind==='girl'||!!p.a.teacher&&['02','04'].includes(p.a.look)
 const cry=p=>p.a.teacher?'বাঁচান! বাঁচান!':pick(LINES.afraid)
 const kindOf=p=>p.stray?.guest||p.stray?.car?'rk':p.par?p.a.role==='woman'?'w':p.a.student?'b':p.a.i%2?'m1':'m2':p.a.seller?'se':p.a.teacher?['02','04'].includes(p.a.look)?'tf':'tm':p.rider||p.stray||!p.a.kind?'rk':p.a.kind==='girl'?'g':'b'
 function words(){for(const b of boxes)if(b.p&&(now()>b.until||b.p.dist>18||s.visit&&!b.p.leg?.sermon))b.p=null}
 // ---- on his own feet, away from the plan -----------------------------------
 const ray=new R.Ray({x:0,y:0,z:0},{x:0,y:0,z:0})
 const adult=p=>!!(p.a.teacher||p.a.seller||p.stray||p.rider),same=p=>me.on&&abs(me.y-(p.ground??p.py??me.y))<1.1
 const gap=p=>hypot(p.px-me.x,p.pz-me.z),toHim=(x,z)=>atan2(me.x-x,me.z-z)
 function open(p,a,ux,uz,l=.55){
  ray.origin.x=a.x;ray.origin.y=p.py+.55;ray.origin.z=a.z;ray.dir.x=ux;ray.dir.z=uz
  if(world.castRay(ray,l,true,undefined,WALL))return false
  return abs(level(a.x+ux*l,a.z+uz*l)-level(a.x,a.z))<.3
 }
 // Free to leave what he is doing: on his feet, not on wheels, not in a game.
 // For something serious he also leaves a game or gets up from his seat.
 const URGENT=['flee','reel','tell','fight','deed'],loose=p=>p.leg&&!p.wet&&(p.leg.k==='game'||(p.leg.k==='stay'||p.leg.k==='shift'&&!p.leg.climb)&&!p.leg.bed&&p.leg.clip!=='ride')&&!p.rider&&!p.a.seller&&p.px===p.px
 const free=p=>p.stray||p.leg&&(p.leg.k==='stay'||p.leg.k==='move')&&!p.leg.seat&&!p.leg.bed&&p.leg.clip!=='ride'&&!p.leg.cycle&&!p.actor&&p.sat<.05&&!p.rider&&!p.a.seller&&p.px===p.px
 function begin(p,k,more){
  if(!free(p)&&!(URGENT.includes(k)&&loose(p)))return null
  const play=!!p.actor
  return p.act={k,t:0,x:p.px,z:p.pz,yaw:p.yaw??0,v:0,clip:'idle',still:!play&&p.o.y===p.o.y&&!p.stray,...more}
 }
 function walk(p,a,x,z,v,dt,near=0){
  const dx=x-a.x,dz=z-a.z,l=hypot(dx,dz);if(l<=near+.03||a.still){a.v=0;a.clip='idle';return true}
  let ux=dx/l,uz=dz/l,ok=open(p,a,ux,uz)
  if(!ok)for(const turn of [.6,-.6,1.2,-1.2]){const c=cos(turn),n=sin(turn),q=ux*c+uz*n,w=uz*c-ux*n;if(open(p,a,q,w)){ux=q;uz=w;ok=true;break}}
  if(!ok){a.v=0;a.clip='idle';a.stuck=(a.stuck||0)+dt;return false}
  const step=min(l-near,v*dt);a.x+=ux*step;a.z+=uz*step;a.v=v;a.clip=v>1.9?'run':'walk';a.yaw+=diff(atan2(ux,uz),a.yaw)*min(1,9*dt)
  return false
 }
 const face=(a,dt,yaw=toHim(a.x,a.z))=>{a.yaw+=diff(yaw,a.yaw)*min(1,7*dt)}
 const stand=(a,clip,dt)=>{a.v=0;a.clip=clip;face(a,dt)}
 const home=a=>{a.k='back';a.t=0;a.stuck=0}
 const flee=(p,line)=>{const a=begin(p,'flee',{far:5+share(p.a.i,4)*4,sx:p.px,sz:p.pz});if(line)say(p,line);return a}
 const acts={
  // Stops, right hand to the forehead, a few words, and on.
  greet(p,a,dt){stand(a,a.t<.35?'idle':a.t<1.7?'salam':'talk',dt);if(a.t>(a.long||3.4)||gap(p)>5)home(a)},
  halt(p,a,dt){stand(a,a.t>1&&a.t<3?'talk':'idle',dt);if(a.t>12||gap(p)>4.5){say(p,pick(LINES.bye));home(a)}},
  // Comes up to him to show or tell something.
  come(p,a,dt){
   const d=hypot(me.x-a.x,me.z-a.z)
   if(!a.told&&d>1.25&&a.t<7&&me.speed<3){walk(p,a,me.x,me.z,d>3?2.4:1.35,dt,1.1);if(a.stuck>.6)home(a);return}
   if(!a.told){a.told=a.t;if(d<2.6)say(p,a.line)}
   stand(a,a.shows?'show':'talk',dt)
   if(a.t-a.told>(a.trick?1.3:4.2)){if(a.trick){a.k='laugh';a.t=0;say(p,pick(LINES.joke))}else home(a)}
  },
  laugh(p,a,dt){stand(a,'laugh',dt);if(a.t>2)home(a)},
  // Runs for some other place, out of sight of him if there is one, looks back
  // once there, gets his breath again and goes on from there: not back to where
  // it happened.
  flee(p,a,dt){
   const d=hypot(a.x-me.x,a.z-me.z)
   // Struck at: arms up and head down first, and then away.
   if(a.t<(a.shock||0)){stand(a,'cower',dt);return}
   if(a.still||p.stray&&a.short){if(a.rest===undefined&&d<4&&a.t<3&&!a.still&&!(a.stuck>.25)){const k=1/max(.1,d);walk(p,a,a.x+(a.x-me.x)*k*4,a.z+(a.z-me.z)*k*4,3.2,dt);if(a.v)return}a.rest??=a.t;stand(a,d<3.2?'cower':'idle',dt);if(a.t-a.rest>(d<3?5:2.6))home(a);return}
   if(!a.goal||a.stuck>.5&&(a.tries=(a.tries||0)+1)<7){a.goal=refuge(p,a);a.stuck=0}
   const l=hypot(a.goal[0]-a.x,a.goal[1]-a.z)
   if(l>.8&&a.t<16&&!(a.stuck>.5)){walk(p,a,a.goal[0],a.goal[1],(d<9?3.4:2.7)+share(p.a.i,5)*.6,dt,.4);if(a.t>(a.cry??1.6)&&d<9){a.cry=a.t+4+share(p.a.i,9)*3;if(Math.random()<.5)say(p,pick(LINES.afraid),1.8)}return}
   a.k='shelter';a.t=0;a.leg=p.leg;p.fear=max(p.fear||0,.6);p.shunned=now()+150
  },
  // Where he ran to. He keeps an eye on the man, moves off if he comes after
  // him, and otherwise calms down and takes up his own business again.
  shelter(p,a,dt){
   const d=gap(p);p.fear=max(0,(p.fear||0)-dt/14)
   if(d<4.6&&now()-(p.shunned||0)<0){a.k='flee';a.t=0;a.goal=null;a.tries=0;if(Math.random()<.6)say(p,pick(LINES.again));return}
   a.v=0;a.clip=a.t<3&&d<12?'cower':a.t>5&&a.t<9?'talk':'idle';if(d<16)face(a,dt)
   if(a.t>4&&!a.said){a.said=true;say(p,pick(LINES.calm))}
   if(a.t>9+share(p.a.i,6)*8)home(a)
  },
  // Out of the way of a vehicle.
  // Runs until it cannot reach him any more, and waits there, startled, until it is past.
  dodge(p,a,dt){
   const w=ph.danger.threat(a.x,p.py,a.z,a.side,.95)
   if(w){a.side=w.k;a.gx=a.x+w.x*w.far;a.gz=a.z+w.z*w.far;a.t=min(a.t,2)}
   if(a.stuck>.35){a.stuck=0;if(a.side)a.side=-a.side}
   const l=hypot(a.gx-a.x,a.gz-a.z);if(l>.1&&a.t<2.6){walk(p,a,a.gx,a.gz,4.1,dt);if(a.v)a.ran=a.t;return}
   const c=ph.danger.near(a.x,p.py,a.z),since=a.t-(a.ran||0);a.v=0;a.clip=since<1.1?'cower':'idle';face(a,dt,c?atan2(c.x-a.x,c.z-a.z):undefined)
   if(c&&a.t<30)a.calm=0;else if((a.calm=(a.calm||0)+dt)>.9&&since>1.3)home(a)
  },
  reel(p,a,dt){const k=max(0,1-a.t/.42);if(k&&!a.still){const l=a.push*2.4*k*dt;if(open(p,a,a.dx,a.dz,.3)){a.x+=a.dx*l;a.z+=a.dz*l}}a.v=0;a.clip='reel';if(a.t>.62){const n=a.next;p.act=null;if(n)n();else begin(p,'back')}},
  tell(p,a,dt){
   const d=hypot(me.x-a.x,me.z-a.z);if(d>1.7&&d<11&&a.t<6&&!a.still&&!(a.stuck>.6)&&!a.on){walk(p,a,me.x,me.z,2.1,dt,1.5);return}
   if(!a.on){a.on=a.t;if(d<7)say(p,a.line)}
   stand(a,adult(p)?'scold':'talk',dt);if(a.t-a.on>2.9&&!a.twice&&d<5){a.twice=true;say(p,pick(a.more||LINES.scold))}if(a.t-a.on>5.5)home(a)
  },
  // Pushes and swings at him until one of them has had enough.
  fight(p,a,dt){
   const d=hypot(me.x-a.x,me.z-a.z)
   if(a.t>(a.long||14)||d>10||s.boating||s.riding&&me.speed>2.6&&!a.runs||s.health<12){say(p,pick(LINES.won));home(a);return}
   if(a.blow!==undefined){
    a.v=0;a.clip=a.shove?'push':'jab';face(a,dt);a.blow+=dt
    if(!a.hit&&a.blow>.24){a.hit=true
     if(d<1.2&&!s.fall&&!s.vault&&!s.riding&&!s.rest&&same(p)){
      const dir={x:(me.x-a.x)/(d||1),z:(me.z-a.z)/(d||1)};sound?.(a.shove?'shove':'jab');s.fight=3.2
      s.health=max(5,s.health-(a.shove?.4:1.4));s.injury=min(100,(s.injury||0)+(a.shove?.3:1.2));s.stumble={x:dir.x,z:dir.z,k:a.shove?.28:.14}}}
    if(a.blow>.68){a.blow=undefined;a.wait=a.t+.9+Math.random()*1.1}return
   }
   if(d>.98){walk(p,a,me.x,me.z,d>2.2?3.3:1.5,dt,.9);if(a.stuck>1.5)home(a);return}
   stand(a,'guard',dt)
   if(a.t>(a.wait||.5)&&!s.fall&&!out.people.some(q=>q!==p&&q.act?.blow!==undefined)){a.shove=!a.first||Math.random()<.4;a.first=a.hit=false;a.first=true;a.blow=0;p.phase=0}
  },
  // Runs after his own rickshaw.
  chase(p,a,dt){
   const d=hypot(me.x-a.x,me.z-a.z);if(d>2&&a.t<13&&d<30){walk(p,a,me.x,me.z,3.7,dt,1.5);if(a.t>(a.cry||0)){a.cry=a.t+3.2;say(p,pick(p.stray?.car?LINES.robCar:LINES.robChase))}if(a.stuck>1)a.t=13;return}
   stand(a,'scold',dt);if(a.t>18||d>30){a.k='idle';a.t=0}else if(!a.end){a.end=true;say(p,pick(LINES.scolds))}
  },
  // The police have somebody: he goes and looks (brain.js).
  gawk(p,a,dt){
   const q=ph.brain.aim(a.m,a.x,p.ground??p.py,a.z,dt);if(!q){home(a);return}
   if(q.go&&!a.still){if(walk(p,a,q.x,q.z,q.pace,dt,.2)||a.stuck>.6){a.m.stuck=2;a.stuck=0}return}
   a.v=0;a.clip=q.clip;face(a,dt,q.yaw)
  },
  idle(p,a,dt){a.v=0;a.clip='idle';if(gap(p)<5)face(a,dt)},
  // A seller stays with his goods: he staggers, ducks behind his arms, then has his say.
  // Attacked, or in a fight with him: see village/fray.js.
  fray(p,a,dt,X,Z){ph.fray.guest(p,a,dt,X,Z)},
  ouch(p,a,dt){a.v=0;const d=gap(p),low=p.a.seller.clip==='ground';a.clip=low?(a.t<2.2?'cower':'ground'):a.t<.6?'reel':a.t<2.2?'cower':'scold';if(!low)face(a,dt);if(a.t>(d<4?6.5:4))p.act=null},
  // On to where his own day has him by now. Its hours went on while he was away,
  // so that is further along his way, not the spot he ran from.
  back(p,a,dt,X,Z){
   if(p.stray){a.k='idle';return}
   const l=hypot(X-a.x,Z-a.z)
   if(l<.12||a.still||a.t>40){p.act=null;p.easeX=a.x-X;p.easeZ=a.z-Z;if(hypot(p.easeX,p.easeZ)>9)p.easeX=p.easeZ=0;return}
   // The man still stands there: he rather waits where he is.
   if((p.shunned||0)>now()&&hypot(X-me.x,Z-me.z)<6&&p.leg.k==='stay'&&a.t<30){a.v=0;a.clip='idle';if(gap(p)<12)face(a,dt);return}
   if(p.dist>45){p.act=null;return}
   if(l<2.2||a.stuck>1){const v=1.4,k=min(1,v*dt/l);a.x+=(X-a.x)*k;a.z+=(Z-a.z)*k;a.v=v;a.clip='walk';a.yaw+=diff(atan2(X-a.x,Z-a.z),a.yaw)*min(1,8*dt)}
   else walk(p,a,X,Z,p.o.v>1.8?2.6:1.5,dt)
  },
 }
 // Somewhere else to be: twelve to twenty-five metres off, away from him, on
 // open ground, and best of all behind something he cannot see through.
 function refuge(p,a){
  const off=atan2(a.x-me.x,a.z-me.z);let best=null,most=-9
  for(let i=0;i<11;i++){
   const turn=(Math.random()-.5)*(i<6?1.9:3.6),r=12+Math.random()*13,x=a.x+sin(off+turn)*r,z=a.z+cos(off+turn)*r,y=level(x,z)
   if(!(y>.9)||abs(y-level(a.x,a.z))>.5)continue
   ray.origin.x=a.x;ray.origin.y=p.py+.6;ray.origin.z=a.z;ray.dir.x=(x-a.x)/r;ray.dir.z=(z-a.z)/r;ray.dir.y=0
   const hit=world.castRay(ray,r,true,undefined,WALL),way=hit?hit.timeOfImpact:r;if(way<4)continue
   const k=min(1,(way-.8)/r),g=[a.x+(x-a.x)*k,a.z+(z-a.z)*k],l=hypot(g[0]-me.x,g[1]-me.z)
   ray.origin.x=me.x;ray.origin.y=me.y+1.4;ray.origin.z=me.z;ray.dir.x=(g[0]-me.x)/l;ray.dir.z=(g[1]-me.z)/l
   const hidden=!!world.castRay(ray,l-.5,true,undefined,WALL),v=l+(hidden?8:0)-abs(turn)*2;if(v>most){most=v;best=g}
  }
  return best||[a.x+sin(off)*6,a.z+cos(off)*6]
 }
 function drive(p,dt,X,Z){const a=p.act;a.t+=dt;acts[a.k](p,a,dt,X,Z);return p.act||a}
 // ---- what they make of him --------------------------------------------------
 // Whoever is hungry, worn out, sad or cross is not the one he is on a good day.
 const soul=p=>ph.folk?.of(p)||null,willing=(p,kind,v=.7)=>{const w=soul(p);return !w||ph.folk.weigh(w,kind,v)>=.62}
 let next=0,last=0,struck=null,scare=0
 const busy=()=>out.people.reduce((n,p)=>n+(p.act&&p.act.k!=='back'&&p.act.k!=='flee'?1:0),0)
 const crowdNear=r=>[...out.people,...out.sellers,...out.strays].filter(p=>p.px===p.px&&(!p.a.seller||p.here)&&p.dist<40&&gap(p)<r&&same(p)&&p.leg?.k!=='aboard')
 function meet(p){
  // One who was frightened or hit remembers it: he gives him a wide berth.
  if((p.shunned||0)>now()&&!p.a.seller&&!p.a.teacher&&p.nature!=='fighter'){p.seen=now()+7;if(free(p)&&gap(p)<4.2){flee(p,pick(LINES.again));return true}return false}
  // What he did to them, or to somebody before their eyes.
  const w=ph.memory?.bad(p)||0
  if(w>1&&ph.memory.age(p)>12&&!(p.recalled>now())&&!s.riding&&!p.rider&&gap(p)<4.6){
   p.recalled=now()+70;p.seen=now()+30;const sort=!adult(p)?'child':lady(p)?'woman':'bold',l=ph.memory.word(p,sort)
   if(p.nature==='fighter'&&free(p)&&p.o.y!==p.o.y&&s.health>25){if(begin(p,'fight',{long:12}))return say(p,l)}
   if(sort==='bold')return begin(p,'tell',{line:l})?true:say(p,l)
   if(free(p)&&(w>3||share(p.a.i,9)<.6)){flee(p,l);return true}
   return say(p,l)
  }
  const n=p.nature,d=gap(p),calm=busy()<3&&me.speed<2.2&&!s.riding&&!s.strike
  // Who only walks by is nobody's business: he has to come up to them, but now
  // and then one comes by himself.
  if(!ph.attention.spoken(p.px,p.pz,p.ground)&&!(n!=='shy'&&d<3.6&&ph.attention.hello())){p.seen=now()+.6;return false}
  p.seen=now()+50+share(p.a.i,floor(now()))*60
  if(p.a.seller)return false
  // No heart for it today: he goes by with his head down.
  if(!p.a.teacher&&n!=='fighter'&&!willing(p,n==='curious'||n==='prank'?'visit':'greet')){ph.folk.note('passed by',soul(p));p.seen=now()+25;return false}
  if(n==='teacher'||n==='strict'){if(d<3.4&&!p.leg.seat)return say(p,pick(LINES[n]));p.seen=now()+4;return false}
  if(!free(p)||!calm){const w=n==='fighter'?null:n==='shy'?null:n==='prank'?LINES.joke:n==='curious'?LINES.kind:LINES.respect;return d<4&&w&&!p.a.teacher?say(p,pick(w)):false}
  if(n==='respect'){if(d<3.6&&begin(p,'greet'))return say(p,pick(LINES.respect));p.seen=now()+3;return false}
  if(n==='kind'){if(d<3.6&&begin(p,'greet',{long:4.6}))return say(p,pick(LINES.kind));p.seen=now()+3;return false}
  if(n==='curious'){const i=floor(Math.random()*LINES.curious.length);return !!begin(p,p.o.y===p.o.y?'greet':'come',{line:LINES.curious[i],shows:i%3===0||i===2})}
  if(n==='prank')return !!begin(p,p.o.y===p.o.y?'greet':'come',{line:pick(LINES.prank),trick:true})
  if(n==='shy'){if(d<2.4)return !!(begin(p,'greet',{long:2.2})&&say(p,pick(LINES.shy)));p.seen=now()+3;return false}
  if(n==='fighter'){if(p.o.y===p.o.y||!same(p)||s.health<25||!willing(p,'fight')){p.seen=now()+6;return false}p.seen=now()+150;const a=begin(p,'fight',{long:10});if(a)a.wait=2.6;return a&&say(p,pick(LINES.fighter),3.2)}
 }
 // Something bad happened there: a blow, a theft, somebody nearly run over.
 function alarm(r=7,victim=null){
  let loud=0,told=0;scare=now()
  for(const p of crowdNear(r).sort((a,b)=>gap(a)-gap(b))){
   if(p===victim||p.act&&['fight','reel','chase','flee','fray'].includes(p.act.k))continue
   const n=p.nature,d=gap(p)
   if(lady(p)&&!p.stray){const a=flee(p,loud++<3?cry(p):null);if(a)a.shock=.2+.3*share(p.a.i,3);continue}
   if((n==='teacher'||n==='strict')&&!(soul(p)&&ph.folk.confidence(soul(p))<.22)){if(told++<2)begin(p,'tell',{line:pick(LINES.scold)})||say(p,pick(LINES.scold));continue}
   if(p.a.seller){if(loud++<2)say(p,pick(LINES.seller));continue}
   if(p.stray)continue
   if(n==='fighter'&&p.o.y!==p.o.y&&willing(p,'fight',.75)){if(begin(p,'fight',{long:14}))say(p,pick(LINES.fight));continue}
   if(n==='prank'&&d>3.5){if(begin(p,'laugh'))say(p,'হা হা হা!');continue}
   if(d<5.5||share(p.a.i,7)<.5)flee(p,loud++<2?pick(LINES.afraid):null);else begin(p,'greet',{long:2.5})
  }
 }
 function rob(k,left){ // the puller after his rickshaw has been taken
  // The rickshaw is all he has. What he dares to do for it depends on how he is:
  // worn out he cannot run, in a rage even a timid man goes after it.
  let n=k.nature;const w=soul(left);if(w){const F=ph.folk,c=F.confidence(w);if(n==='tough'&&c<.3)n='grumpy';if(n==='afraid'&&(c>.6||w.anger>.6&&w.money<60))n='grumpy';if(n==='grumpy'&&!willing(left,'chase',.72+.15*(w.money<40)))n=w.tired>.8?'worn':'afraid';F.aim(w,n==='tough'?'fight':n==='grumpy'?'chase':n==='worn'?'rest':'flee',c,'robbed')}
  if(n==='worn'){say(left,pick(LINES.robChase));left.act={...blank(left),k:'idle'}}
  else if(n==='afraid'){say(left,pick(LINES.robAfraid));left.act={...blank(left),k:'flee',far:9,sx:left.px,sz:left.pz}}
  else if(n==='tough'){say(left,pick(k.car?LINES.robCar:LINES.robFight));left.act={...blank(left),k:'fight',long:16,runs:true,wait:.4}}
  else if(n==='kindly'){say(left,pick(LINES.robKind),4);left.act={...blank(left),k:'idle'}}
  else{left.act={...blank(left),k:'chase'}}
  ph.law?.other('rob',3);ph.memory?.wrong('rob',left)
  for(const a of ph.residents||[])if(a.police&&a.model&&!a.fall){const q=a.body.translation();if(hypot(q.x-me.x,q.z-me.z)<16){a.angry=12;out.wanted=now()}}
  alarm(8,left)
 }
 const blank=p=>({t:0,x:p.px,z:p.pz,yaw:p.yaw,v:0,clip:'idle',still:false})
 // The nearest one in front of him.
 function ahead(reach,cone=.45,which=()=>true){
  let best=null;for(const p of [...out.people,...out.sellers,...out.strays,...out.guests.filter(p=>p.sat<.05&&p.leg.clip!=='ride')]){if(p.a.seller&&!p.here||p.px!==p.px||p.dist>12||!which(p)||!same(p)||p.leg?.k==='aboard')continue
   const dx=p.px-s.p.x,dz=p.pz-s.p.z,d=hypot(dx,dz);if(d<reach&&(dx*sin(s.angle)+dz*cos(s.angle))/(d||1)>cone){best={p,d,x:dx/(d||1),z:dz/(d||1)};reach=d}}
  return best
 }
 // His blow. Grown people take it as village/fray.js has it, and so do the three who asked for it; a pupil is out
 // of reach before it lands, and runs for a teacher.
 function blow(name){
  const hit=ahead(1.35,.45,p=>!adult(p)&&!p.guest);if(!hit)return false
  const {p,x,z}=hit,line=pick(LINES.afraid),back={dx:x,dz:z}
  p.hurt=(p.hurt||0)+1
  if(p.nature==='fighter'){
   if(p.o.y===p.o.y){say(p,pick(LINES.lost));return true}
   const out_=p.hurt>=3;if(out_)p.hurt=0
   begin(p,'reel',{...back,push:name==='shove'||name==='kick'?1.1:.7,next:()=>{if(out_){flee(p,pick(LINES.lost));p.seen=now()+240}else{const a=begin(p,'fight',{long:12});if(a){a.wait=.7;a.first=true}say(p,pick(LINES.fight))}}});alarm(6,p);return true
  }
  // Someone smaller: a push only makes him step back; a blow goes past him.
  if(name==='shove')begin(p,'reel',{...back,push:.8,next:()=>flee(p,line)});else{const a=flee(p,line);if(a)a.shock=.45}
  alarm(9,p);return name==='shove'
 }
 // He stands in somebody's way.
 function blocked(p){
  const w=soul(p);if(now()-(p.asked||-9)<(w?3+5*w.nature.patient*(1-w.anger)*(1-.6*w.stress):5))return;p.asked=now();if(w)ph.folk.feel(w,'push',.25)
  if(p.rider){if(now()-last>1.2){last=now();s.bell=true}say(p,pick(LINES.wayPuller));return}
  if(p.a.teacher){say(p,pick(LINES.wayTeacher));return}
  if(p.nature==='fighter'&&free(p)&&p.o.y!==p.o.y){if(p.irked){const a=begin(p,'fight',{long:10});if(a)a.wait=.3;say(p,pick(LINES.fight))}else{p.irked=true;say(p,pick(LINES.fighter))}return}
  say(p,pick(p.nature==='prank'?['ভাইয়া, আপনি কি ট্রাফিক পুলিশ?',...LINES.way]:LINES.way))
 }
 // "Stop": who is in front of him stands still and listens.
 const hail=()=>ahead(3.2,.35,p=>free(p)&&!p.act&&!p.a.seller&&p.leg?.k!=='game')?.p||null
 function halt(p){const a=begin(p,'halt');if(!a)return false;p.seen=now()+60
  if(p.nature==='fighter'&&!a.still){a.k='fight';a.wait=2;a.long=9;say(p,pick(LINES.fighter))}else if(p.a.teacher)say(p,pick(LINES.teacher));else say(p,pick(LINES.halt),3);return true}
 let wasStrike=null
 function tick(dt){
  words()
  const strike=s.strike||null;if(strike&&strike!==wasStrike&&strike.a===null&&now()-scare>6&&crowdNear(5).length)alarm(5);wasStrike=strike
  // Whatever drives at them: those on foot jump aside, those on wheels pull over.
  if(ph.danger.list.some(c=>c.live))for(const p of [...out.people,...out.ricks,...out.strays]){
   if(!(p.dist<110)||p.px!==p.px||p.taken||p.act?.k==='dodge'||p.leg?.k==='aboard'||p.a.seller)continue
   const y=p.ground??p.py??me.y,w=ph.danger.threat(p.px,y,p.pz,p.yield?.until>now()?p.yield.k:0,p.half>.4?1.05:.75);if(!w)continue
   if(p.rider||p.leg?.clip==='ride'||p.leg?.cycle){
    const u=cos(p.yaw??0),n=-sin(p.yaw??0),c=u*w.x+n*w.z
    p.yield=abs(c)>.45?{k:w.k,until:now()+1.1,side:p.side+w.far*(c<0?-1:1)}:{k:w.k,until:now()+.5,side:p.side,cross:true}
   }else if(!p.act||!['flee','reel','fray'].includes(p.act.k)){
    if(begin(p,'dodge',{gx:p.px+w.x*w.far,gz:p.pz+w.z*w.far,side:w.k})&&p.dist<16&&now()-last>1.1&&w.car.v>.8){last=now();say(p,pick(w.car.police&&Math.random()<.4?LINES.afraid:LINES.dodge),1.8)}
   }
  }
  if(now()<next)return;next=now()+.3
  if(!me.on||now()-scare<5||ph.fray?.tense||s.fall||ph.police?.driving)return
  let best=null,d=5.2
  for(const p of out.people){
   if(!(p.dist<14)||p.act||now()<(p.seen||0)||p.leg.k==='aboard'||!same(p))continue
   const l=gap(p),looks=(sin(p.yaw)*(me.x-p.px)+cos(p.yaw)*(me.z-p.pz))/(l||1);const w=l-(p.nature==='fighter'?2.5:0);if(l<5.2&&w<d&&(looks>.1||l<1.7)){d=w;best=p}
  }
  if(best&&now()-last>(best.a.teacher?4:1.7)&&meet(best))last=now()
 }
 const clear=()=>{for(const p of out.people)p.act=null;for(const b of boxes)b.p=null}
 return {say,drive,tick,blocked,alarm,blow,rob,ahead,hail,halt,free,begin,flee,clear,adult,LINES,pick,acts,face,meet,willing}
}
