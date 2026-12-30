// The village talks: neighbours with each other, children on the way and in the
// yard, the teacher to the class, traders to whoever passes, and he himself.
import book from './talk.json'
import {calls} from './keepers'
import {now as air,fits,reply} from './sense.js'
import {hour,weather} from '../sky.js'
import {secondOf} from './school/clock.js'
import {line as spirit,LINES as SPIRIT,BACK} from './moods.js'
import {register} from './said.js'
import {RECALL,ROOM} from './recall.js'
register([SPIRIT,BACK,RECALL,ROOM,calls.slice()].map(x=>({...x})));for(const k of ['SOLO','KEEP','SE','RK','T'])register(book[k]);register(book.ME)
const {hypot,max,random,floor}=Math
// What is said to him when nobody else is there, and what he has an answer to.
const TOHIM=['কী ভাই, ভালো? চা খাইবেন?','শরীরটা কেমন এখন?','ভালো আছো? বাসার সবাই ভালো?']
const pick=l=>l[floor(random()*l.length)]
export function chatter(s,ph,{people,school,shops,tell}){
 const used=new Map(),plan=[];let clock=0,next=3,last='',fight=0,custody=null,stage=null,jailed=0,idle=0,using=null
 const mind=()=>ph.temper,me={id:'me',voice:'me',h:1.78,model:{position:s.p}}
 // Not the same words again before others had their turn.
 const fresh=(l,key=x=>x)=>{let best=[],old=1e9;for(const x of l){if(!fits(key(x)))continue;const t=used.get(key(x))??-1;if(t<old){old=t;best=[x]}else if(t===old)best.push(x)}const x=pick(best);used.set(key(x),clock);return x}
 const later=(dt,f)=>plan.push([clock+dt,f])
 const length=line=>max(1.4,line.length*.085)
 const spoken=(who,line)=>{const v=s.voice.speaking.get(who);return v?v.until-clockOf()-1.2:length(line)},clockOf=()=>s.voice.clock
 // Spoken to, he answers what was said, and says nothing where there is no answer.
 const answer=(line,wait,chance=1)=>{const a=reply(line);if(a&&random()<chance)later(wait,()=>{if(!s.sleep&&!s.fall&&!mind().mishap&&!ph.fray?.tense&&!(s.fight>0)&&!s.custody)mind().say(me,a)})}
 const own=(k,wait=0,chance=1)=>{if(random()>chance)return;const line=fresh(book.ME[k]);later(wait,()=>{if(!s.sleep&&!s.fall&&!(k==='greet'&&(mind().mishap||s.fight>0))&&!(k==='cops'&&s.custody))mind().say(me,line)})}
 // ---- who is there -------------------------------------------------------------
 const calm=a=>a.model&&!a.away&&!a.quarrel&&!a.fall&&!a.angry&&!a.aboard&&!a.dodge&&!a.calling&&!a.meet&&!a.veiled&&!a.strike&&!a.talk&&!a.devout?.busy&&!(a.point>0)&&!((a.fearful||0)>mind().clock)
 const off=p=>hypot(p.x-s.p.x,p.z-s.p.z)
 const free=who=>!s.voice.talking(who)
 function grown(){
  const l=[]
  for(const a of people.residents)if(!a.police&&calm(a)&&free(a.id))l.push({a,at:a.model.position,d:off(a.model.position)})
  for(const a of shops.staff.values())if(!a.order&&free(a.id))l.push({a,shop:true,at:a.model.position,d:off(a.model.position)})
  return l.filter(x=>x.d<15).sort((x,y)=>x.d-y.d)
 }
 function talk(x,y,q,a){
  mind().say(x.a,q);const t=spoken(x.a.id,q)+.25
  const until=mind().clock+t+length(a)+1.2;if(!x.shop)x.a.talk={who:y.a,until};if(!y.shop)y.a.talk={who:x.a,until}
  later(t,()=>{if(y.a.model&&!y.a.away&&!y.a.fall&&!(s.fight>0)&&!ph.fray?.tense)mind().say(y.a,a)})
  return t+length(a)
 }
 function village(){
  const l=grown();if(!l.length)return 0
  for(const x of l)for(const y of l)if(x!==y&&hypot(x.at.x-y.at.x,x.at.z-y.at.z)<(x.shop||y.shop?11:7)&&Math.abs(x.at.y-y.at.y)<1.5&&!(x.a.talked>clock)&&random()<.75){x.a.talked=y.a.talked=clock+14;const [q,a]=fresh(book.V,v=>v[0]);return talk(x,y,q,a)}
  const x=l.find(x=>!(x.a.talked>clock));if(!x)return 0
  x.a.talked=clock+13+random()*8
  if(x.shop){const line=random()<.35?calls[x.a.b.type]:fresh(book.KEEP);mind().say(x.a,line);return length(line)}
  // Alone with him near: a word to him, and he answers.
  if(x.d<6&&!s.riding&&!s.custody&&random()<.6){const q=x.a.mood&&(x.a.mood==='cross'||x.a.mood==='scold'||random()<.6)?spirit(x.a.id,mind().lady(x.a),x.a.mood,x.a.brave):fresh(TOHIM);mind().say(x.a,q);x.a.talk={who:s,until:mind().clock+length(q)+2};answer(q,spoken(x.a.id,q)+.4,.8);return length(q)+2}
  const line=fresh(book.SOLO);mind().say(x.a,line);return length(line)
 }
 function yard(){
  if(s.visit)return 0
  const say=school.mind.say,near=[...school.people,...school.sellers,...school.ricks].filter(p=>p.dist<14&&!p.act&&p.leg&&free(p)&&!(p.talked>clock)&&p.px===p.px).sort((a,b)=>a.dist-b.dist)
  if(!near.length)return 0
  const done=(p,line)=>{p.talked=clock+16+random()*10;say(p,line);return length(line)}
  const boss=near.find(p=>p.a.teacher&&p.leg.k==='stay');if(boss&&(boss.clip==='teach'||boss.inClass)&&random()<.8)return done(boss,fresh(book.T))
  const trade=near.find(p=>p.a.seller||p.rider);if(trade&&random()<.35)return trade.a.seller?(trade.here===false?0:done(trade,fresh(book.SE))):done(trade,fresh(book.RK))
  const kids=near.filter(p=>p.a.kind&&!p.inClass&&!p.leg.bed);
  for(const x of kids.slice(0,8)){const y=kids.find(y=>y!==x&&hypot(x.px-y.px,x.pz-y.pz)<3.2&&Math.abs(x.py-y.py)<1);if(!y)continue
   const [q,a]=fresh(boss?book.K.filter(v=>!/স্যার/.test(v[0]+v[1])):book.K,v=>v[0]);y.talked=clock+16;const t=done(x,q);later((spoken(x,q)||t)+.2,()=>{if(!y.act)say(y,a)});return t+length(a)}
  return 0
 }
 function police(){
  const a=people.residents.filter(a=>a.police&&a.model&&!a.aboard&&!a.fall&&!a.strike&&free(a.id)&&off(a.model.position)<11&&!(a.talked>clock)).sort((x,y)=>off(x.model.position)-off(y.model.position))[0]
  if(!a||s.fight>0||ph.law?.state.stage)return 0
  a.talked=clock+25;const L=ph.law?.state,line=(L?.hurt?.size>1||s.lived-(s.freed??-1e9)<900)&&random()<.7?pick(RECALL.police):fresh(book.PL.slice(0,3));mind().say(a,line);return length(line)
 }
 // ---- himself --------------------------------------------------------------------
 function himself(dt){
  const L=ph.law?.state,st=L?.stage||null
  if(s.custody!==custody){
   if(s.custody==='held'&&!custody){own('arrest',1.6);own('arrest',8,.8)}
   if(s.custody==='cell'){own('jail',5);jailed=clock+34}
   if(!s.custody&&custody==='cell')own('free',2)
   custody=s.custody
  }
  if(custody==='cell'&&clock>jailed){jailed=clock+45;own('jail')}
  if(st!==stage){if(st==='chase'&&!s.custody)own('cops',1.4,.8);stage=st}
  if(L&&L.give!==me.give){me.give=L.give;if(L.give)own('give',.2)}
  if(s.using!==using){if(using==='eat'&&!s.custody)own('eat',.5);using=s.using}
  if(s.ouch){s.ouch=false;own('ouch',.7)}
  if(s.fight>0&&fight<=0&&!s.custody)own('hit',.3,.6);fight=s.fight||0
  if(s.custody||s.sleep||s.visit){idle=0;return}
  idle=hypot(s.motionX||0,s.motionZ||0)<.2&&!s.using?idle+dt:0
  if(idle>38){idle=-25;own('idle')}
  for(const [k,on] of [['tired',s.stamina<9],['hungry',s.hunger>78],['thirsty',s.thirst>78]])if(on&&clock-(used.get(k)??-999)>(k==='tired'?45:150)){used.set(k,clock);own(k,.2);break}
 }
 const kinds=[village,yard,police]
 return {
  // Something to ask, with its answer, that nobody has said for a while.
  topic(){const l=book.V.filter(([q])=>fits(q)&&clock-(used.get(q)??-999)>120);if(!l.length)return null;const v=pick(l);used.set(v[0],clock);return v},
  met(a,line){line=ph.said?.last(a.id)??line;answer(line,spoken(a.id,line)+.35,.85)},buy(){own('buy')},own,village,yard,police,plan,
  tick(dt){
   clock+=dt;{const h=hour();air.dark=h>.25&&h<.71;air.rain=weather==='Rain';air.t=secondOf(h)}
   for(let i=plan.length;i--;)if(plan[i][0]<=clock){const [[,f]]=plan.splice(i,1);f()}
   himself(dt)
   if(clock<next)return
   if(s.visit||mind().mishap||ph.fray?.tense||ph.brain?.scene||s.fight>0||ph.law?.state.stage==='chase'||s.custody==='held'){next=clock+2;return}
   next=clock+1
   // Whoever had no turn last time comes first.
   for(const f of [...kinds].sort((a,b)=>(a===last)-(b===last))){if(f===yard&&!school.ready)continue;const t=f();if(t){last=f;next=clock+t+1+random()*2.6;return}}
  }}
}
