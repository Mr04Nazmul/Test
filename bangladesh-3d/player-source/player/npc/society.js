// Many minds in one village: what they see and hear, what they do about it, and
// how often each of them is thought about. The world outside is asked through
// `world`: {now, hour, sight(a,b), path(m,to), step(m,dt), say(m,line), body(m)}.
import {createMind,choose,sel,seq,clamp,near,min,max,hypot,atan2,sin,cos,PI,floor} from './mind.js'

// Loud: how far it is heard, in metres. Danger from 0 to 1.
export const EVENTS={
 horn:{loud:32,danger:.18},accident:{loud:45,danger:.55},argument:{loud:16,danger:.25},fight:{loud:28,danger:.6},injured:{loud:9,danger:.3},
 police:{loud:40,danger:.1},gathering:{loud:42,danger:0},loudspeaker:{loud:85,danger:0},danger:{loud:55,danger:.9},talk:{loud:7,danger:0},
 shout:{loud:26,danger:.3},bribe:{loud:4,danger:0},approach:{loud:0,danger:0},gift:{loud:5,danger:0},vandalism:{loud:22,danger:.35}}
export const REACTIONS=['flee','watch','intervene','join','record','police','help','shelter','ignore']
const CELL=12

export function hash(){
 const map=new Map(),key=(x,z)=>floor(x/CELL)*8192+floor(z/CELL)
 return {clear(){map.clear()},put(o){const k=key(o.x,o.z),l=map.get(k);if(l)l.push(o);else map.set(k,[o])},
  near(x,z,r,f){const a=floor((x-r)/CELL),b=floor((x+r)/CELL),c=floor((z-r)/CELL),d=floor((z+r)/CELL);for(let i=a;i<=b;i++)for(let j=c;j<=d;j++){const l=map.get(i*8192+j);if(l)for(const o of l)if((o.x-x)**2+(o.z-z)**2<=r*r)f(o)}}}
}

export function society(world){
 const {now,hour}=world,minds=new Map(),list=[],grid=hash(),out={minds,list,grid,events:[],groups:new Map(),stats:{thought:0,moved:0},heard:[]}
 const listeners=new Map()
 out.on=(kind,f)=>{(listeners.get(kind)||listeners.set(kind,[]).get(kind)).push(f);return()=>{const l=listeners.get(kind);l.splice(l.indexOf(f),1)}}
 out.add=spec=>{const m=createMind(spec,now);m.trouble=(e,t)=>{out.errors.push(m.id+' '+(t?.name||'')+': '+(e?.stack||e))};minds.set(m.id,m);list.push(m);return m}
 out.errors=[]
 out.remove=id=>{const m=minds.get(id);if(!m)return;m.drop();minds.delete(id);list.splice(list.indexOf(m),1);for(const g of out.groups.values())g.of.delete(m)}
 out.of=id=>minds.get(id)

 // ---- senses -----------------------------------------------------------------------------
 // What is in front of him, not behind a wall, and at night only close by.
 out.sees=(m,o,range=world.dark?.()?11:24,angle=1.05)=>{
  const dx=o.x-m.x,dz=o.z-m.z,d=hypot(dx,dz);if(m.fsm.state==='sleeping'||d>range)return false
  if(d>1.6&&Math.abs(near(atan2(dx,dz),m.yaw))>angle)return false
  return d<.8||world.sight?world.sight?.(m,o)??true:true
 }
 out.hears=(m,e)=>{if(!e.loud)return false;const d=hypot(e.x-m.x,e.z-m.z);if(d>e.loud)return false;const asleep=m.fsm.state==='sleeping'?.45:1;return d<e.loud*asleep*(d<7||(world.sight?.(m,e)??true)?1:.62)}
 // Something happens. Everybody near enough hears of it when his turn comes.
 out.emit=(kind,o={})=>{
  const base=EVENTS[kind]||{loud:20,danger:0},e={kind,...base,...o,t:now(),id:out.events.length?out.events.at(-1).id+1:1,seen:new Set()}
  e.of=world.where?.(o.who)||null
  out.events.push(e);if(out.events.length>40)out.events.shift();for(const f of [...listeners.get(kind)||[],...listeners.get('*')||[]])f(e);return e
 }
 // ---- what he does about it ----------------------------------------------------------------
 // Each wish is weighed with his own nature, so no two of them do the same.
 out.weigh=(m,e)=>{
  const T=m.traits,who=minds.get(e.who)||(e.who==='player'?world.player?.():null),whom=minds.get(e.whom),mine=whom&&['family','friend'].includes(m.recognise(whom)),kin=whom&&m.recognise(whom)==='family',foe=who&&m.recognise(who)==='enemy',ally=who&&['family','friend'].includes(m.recognise(who))
  const d=hypot(e.x-m.x,e.z-m.z),close=clamp(1-d/40),young=clamp((45-m.age)/30),duty=m.roles.has('police')||m.roles.has('guard'),D=e.danger,luck=k=>.10*(m.seed()-.5)+(k||0),hurt=1-m.health
  const s={
   flee:D*(1.15-T.courage)*(.35+.6*close)+m.fear*.18+hurt*.4-(kin?.45:mine?.25:0)-(duty?.8:0),
   watch:.20+T.curiosity*.42-D*.20+(e.kind==='gathering'||e.kind==='loudspeaker'?.22:0),
   intervene:D>.12&&!['police','horn'].includes(e.kind)?T.courage*.48+T.honesty*.20+T.warmth*.12+(mine?.28:0)+(duty?.45:0)-D*.22-hurt*.5-m.fear*.2:-1,
   join:(e.kind==='fight'||e.kind==='argument')&&m.party?T.aggression*.62+m.loyalty*.22+m.anger*.4+(mine||ally?.2:0)+(foe?.12:0)-m.fear*.7-hurt*.8-T.honesty*.15-.12:-1,
   record:D>.2&&!m.roles.has('nophone')&&m.age<48&&!e.quiet?T.curiosity*.38+young*.36-D*.06-(mine?.35:0):-1,
   police:D>=.3?T.honesty*.36+(1-T.courage)*.12+T.warmth*.08+D*.10-(e.called?.35:0)-(who&&who.id===m.id?1:0)-(ally?.45:0)-(duty?.1:0):-1,
   help:e.kind==='injured'||e.kind==='accident'?T.warmth*.62+T.honesty*.12+(mine?.4:0)-m.fear*.4:-1,
   shelter:D>.5&&m.home?(1.1-T.courage)*.24+m.age/420+m.fear*.12-(mine?.3:0)-(duty?.9:0):-1,
   ignore:.20+(1-T.curiosity)*.18-D*.34-close*.06+(e.kind==='horn'?.10:0),
  }
  for(const k in s)s[k]+=luck();return s
 }
 out.react=(m,e)=>{const s=out.weigh(m,e);return Object.entries(s).sort((a,b)=>b[1]-a[1])[0][0]}
 function notice(m,e){
  e.seen.add(m.id);if(e.who===m.id||e.t<(m.deaf||0)||m.inCar||m.inside)return
  const saw=out.sees(m,e),heard=!saw&&out.hears(m,e);if(!saw&&!heard)return
  const who=minds.get(e.who),kind=who?m.recognise(who):'stranger',d=hypot(e.x-m.x,e.z-m.z),k=clamp(1-d/60)
  m.remember(e.kind,{who:saw?e.who:null,x:e.x,z:e.z,weight:clamp(e.weight??.2+e.danger*.7),good:saw?e.good||0:0,note:e.note})
  if(e.danger)m.feel({fear:e.danger*k*(saw?.75:.4)*(kind==='authority'?.4:1),anger:e.whom&&['family','friend'].includes(m.recognise(minds.get(e.whom)))?.5:kind==='enemy'?.3:0})
  if(saw&&e.who&&e.good)m.relate(e.who,{like:e.good*.12,trust:e.good*.10})
  if(e.own?.(m,saw))return
  const what=m.reflex?.(e,saw)||out.react(m,e);m.last={kind:e.kind,what,t:now(),d,saw};out.heard.push([m.id,e.kind,what]);if(out.heard.length>200)out.heard.shift()
  if(what==='police')e.called=true
  if(what==='ignore'||m.frozen)return
  const act=out.deeds[what]?.(m,e);if(act)m.order({name:'react',pri:what==='watch'||what==='record'?4:6,...act,event:e})
 }
 // ---- what they can do, as coroutines ------------------------------------------------------------
 // They walk by `path`; whoever does not get on asks for another way.
 function*go(m,to,{pace=1.2,stop=.35,most=600,state='going'}={}){
  if(typeof to==='function')to=to();const dest=to;let tries=0,all=0;m.dest=dest
  try{for(;;){
   if(hypot(dest.x-m.x,dest.z-m.z)<=stop&&Math.abs((dest.y??m.y)-m.y)<1.4)return true
   m.fsm.to(state,now());const from=now();let way=world.path?world.path(m,dest):{done:true,points:[dest]}
   while(!way.done){m.vx=m.vz=0;m.want=null;if(now()-from>8)break;yield}
   const pts=way.points?.length?way.points:[dest];let i=0,stuck=0,last=1e9
   while(i<pts.length){
    const p=pts[i],end=i===pts.length-1,dx=p.x-m.x,dz=p.z-m.z,d=hypot(dx,dz);if(d<(end?stop:.42)&&Math.abs((p.y??m.y)-m.y)<1.6){i++;last=1e9;continue}
    const v=(end?min(pace,max(.45,d*1.8)):pace)*(m.stamina<.12&&pace>2?.6:1)*(m.health<.4?.6:1);m.want={x:dx/d*v,z:dz/d*v,p,i,pts};const dt=yield;all+=dt
    stuck=d<last-.15*v*dt?max(0,stuck-dt):stuck+dt;last=min(last,d)
    if(stuck>2.2||m.bump>1.6){m.bump=0;break}
    if(all>most){m.want=null;return false}
   }
   m.want=null;m.vx=m.vz=0
   if(i>=pts.length&&hypot(dest.x-m.x,dest.z-m.z)<=stop+.6)return true
   if(++tries>4){if(!m.shown){m.x=dest.x;m.z=dest.z;if(dest.y!==undefined)m.y=dest.y;return true}return false}
   if(tries>2)world.unstick?.(m,dest)
  }}finally{m.want=null;m.vx=m.vz=0;m.dest=null}
 }
 function*wait(t){let k=0;while(k<t)k+=yield}
 function*turn(m,yaw){let k=0;m.face=yaw;while(Math.abs(near(yaw,m.yaw))>.12&&k<1.8)k+=yield}
 const beside=m=>{const t=m.doing();return !!t&&(t.name==='day'||t.name==='react')&&!m.frozen}
 function*stay(m,{time=5,clip='idle',yaw,state='working',until,at}={}){
  // Whoever stops for a while does not do it on the road.
  if(!at&&time>=4&&beside(m)){const q=world.aside?.(m);if(q){yield*go(m,q,{pace:1.15,stop:.3,most:10});if(clip==='watch'&&m.doing()?.event)yaw=look(m,m.doing().event)}}
  if(yaw!==undefined)m.face=yaw;m.fsm.to(state,now());m.clip=clip;m.seat=at||null;let k=0;try{while(k<time&&!until?.()){k+=yield}}finally{m.clip=null;m.seat=null;m.face=undefined}}
 const away=(m,e,r)=>{let best=null,val=-1e9;for(let i=0;i<9;i++){const a=atan2(m.x-e.x,m.z-e.z)+(i-4)*.32+(m.seed()-.5)*.3,x=m.x+sin(a)*r,z=m.z+cos(a)*r,free=world.open?world.open(m,x,z):true,v=(free?0:-50)+hypot(x-e.x,z-e.z)-Math.abs(i-4)*.8+(m.home?-.12*hypot(x-m.home[0],z-m.home[1]):0);if(v>val){val=v;best={x,z}}}return best}
 const look=(m,e)=>atan2(e.x-m.x,e.z-m.z),spot=(m,e,r)=>{const a=atan2(m.x-e.x,m.z-e.z)+(m.seed()-.5)*.9;return {x:e.x+sin(a)*r,z:e.z+cos(a)*r}}
 out.say=(m,line)=>{if(!line||m.silent>now())return false;m.silent=now()+3.5;m.spoke={line,t:now()};world.say?.(m,line);return true}
 const LINES={flee:['পালান! পালান!','আমি এইসবের মধ্যে নাই!'],intervene:['থামেন! কী শুরু করছেন?','মারামারি কইরেন না!'],police:['হ্যালো, থানা? তাড়াতাড়ি আসেন।'],record:['ভিডিও করতেছি, সবাই দেখব।'],help:['ধরেন, উনারে ধরেন!','লাগছে নাকি ভাই?'],shelter:['দরজা বন্ধ কর!'],watch:['কী হইছে ওইখানে?'],...world.lines}
 out.lines=LINES
 const any=(m,l)=>l[floor(m.seed()*l.length)]
 out.deeds={
  flee:(m,e)=>({*run(){m.fsm.to('fleeing',now());m.clip=null;out.say(m,any(m,LINES.flee));yield*go(m,away(m,e,18+14*m.seed()),{pace:3.4+m.traits.courage*.5,state:'fleeing',most:14});yield*turn(m,look(m,e));yield*stay(m,{time:4+8*m.seed(),clip:m.fear>.6?'cower':'idle',state:'alert'})}}),
  shelter:(m,e)=>({*run(){out.say(m,any(m,LINES.shelter));yield*go(m,{x:m.home[0],z:m.home[1],y:m.home[2]},{pace:3.0,state:'fleeing',most:60});m.inside=true;try{yield*wait(25+30*m.seed())}finally{m.inside=false}}}),
  watch:(m,e)=>({*run(){m.fsm.to('watching',now());const d=hypot(e.x-m.x,e.z-m.z),r=6+5*m.seed()+e.danger*5;yield*wait(.2+.6*m.seed());yield*turn(m,look(m,e));if(d>r+4&&d<45&&!m.fixed)yield*go(m,spot(m,e,r),{pace:1.3,state:'going',most:30});if(m.seed()<.5)out.say(m,any(m,LINES.watch));yield*stay(m,{time:5+9*m.seed(),clip:'watch',yaw:look(m,e),state:'watching'})}}),
  record:(m,e)=>({*run(){m.fsm.to('watching',now());const r=5+3*m.seed()+e.danger*3;if(hypot(e.x-m.x,e.z-m.z)>r+2)yield*go(m,spot(m,e,r),{pace:1.7,most:25});out.say(m,any(m,LINES.record));m.filming=true;try{yield*stay(m,{time:9+9*m.seed(),clip:'film',yaw:look(m,e),state:'watching'})}finally{m.filming=false}m.footage={kind:e.kind,who:e.who,t:now()};out.emit('filmed',{who:m.id,x:m.x,z:m.z,of:e.kind,loud:0,danger:0})}}),
  police:(m,e)=>({*run(){const d=hypot(e.x-m.x,e.z-m.z);if(d<11&&e.danger>.4)yield*go(m,away(m,e,9),{pace:2.2,most:9});yield*turn(m,look(m,e));out.say(m,any(m,LINES.police));yield*stay(m,{time:4.5,clip:'phone',state:'alert',yaw:look(m,e)});m.remember('called-police',{weight:.5});world.police?.(m,e);yield*stay(m,{time:4,clip:'watch',yaw:look(m,e),state:'watching'})}}),
  help:(m,e)=>({*run(){const o=minds.get(e.whom)||e;yield*go(m,spot(m,o,.9),{pace:2.4,most:25});out.say(m,any(m,LINES.help));yield*stay(m,{time:5,clip:'help',yaw:look(m,o),state:'working'});const w=minds.get(e.whom);if(w){w.health=clamp(w.health+.2);w.relate(m.id,{like:.15,trust:.15});w.remember('helped',{who:m.id,weight:.6,good:1})}m.remember('helped-one',{who:e.whom,weight:.5})}}),
  intervene:(m,e)=>({*run(){yield*go(m,()=>spot(m,e,1.7),{pace:2.2,most:20});out.say(m,any(m,LINES.intervene));yield*stay(m,{time:3.5,clip:'stop',yaw:look(m,e),state:'talking'});for(const id of [e.who,e.whom]){const o=minds.get(id);if(o){o.anger=clamp(o.anger-.25-.25*(o.opinion(m.id)-.3));o.relate(m.id,{trust:.03})}}e.calmed=(e.calmed||0)+1}}),
  join:(m,e)=>({name:'fight',pri:7,*run(){if(e.who==='player'&&world.defend){yield*world.defend(m,e);return}const foe=[...minds.values()].filter(o=>o!==m&&m.recognise(o)==='enemy'&&hypot(o.x-e.x,o.z-e.z)<14).sort((a,b)=>hypot(a.x-m.x,a.z-m.z)-hypot(b.x-m.x,b.z-m.z))[0]||minds.get(e.who);if(!foe||foe===m)return;if(world.fight)yield*world.fight(m,foe,e);else{m.fsm.to('fighting',now());yield*go(m,()=>spot(m,foe,.9),{pace:2.6,state:'fighting',most:10})}}}),
 }
 Object.assign(out,{go,wait,turn,stay,away,any,beside:(m,p)=>world.aside?.(m,p,true)})

 // ---- talk --------------------------------------------------------------------------------
 // Two who like each other stop for a word, and what one knows the other then knows.
 out.chat=(a,b,time=7)=>{
  if(a.has('chat')||b.has('chat')||a.doing()?.pri>2||b.doing()?.pri>2||a.frozen||b.frozen)return false;let mid={x:(a.x+b.x)/2,z:(a.z+b.z)/2,y:a.y};const off=world.aside?.(a,mid);if(off)mid=off;let turn_=0
  // They turn so that neither of the two has the road under him.
  let yaw=atan2(a.x-mid.x,a.z-mid.z),shift=!!off;if(world.onRoad){const y0=yaw,end=(y,k)=>world.onRoad(mid.x+sin(y)*k*.65,mid.z+cos(y)*k*.65);if(world.onRoad(a.x,a.z)||world.onRoad(b.x,b.z))shift=true;if(shift)for(let i=0;i<12;i++){const y=y0+(i%2?1:-1)*Math.ceil(i/2)*PI/6;if(!end(y,1)&&!end(y,-1)){yaw=y;break}}}
  const part=(m,o)=>({name:'chat',pri:2.5,*run(){if(shift||hypot(o.x-m.x,o.z-m.z)>1.7)yield*go(m,shift?{x:mid.x+sin(yaw)*(m===a?.65:-.65),z:mid.z+cos(yaw)*(m===a?.65:-.65),y:mid.y}:()=>{const y=atan2(m.x-mid.x,m.z-mid.z);return {x:mid.x+sin(y)*.65,z:mid.z+cos(y)*.65}},{pace:1.1,stop:shift?.25:undefined,most:shift?11:7});m.fsm.to('talking',now());let k=0;m.clip='talk';try{while(k<time){m.face=atan2(o.x-m.x,o.z-m.z);if(floor(k/3.4)%2===(m===a?0:1)&&turn_!==floor(k/3.4)+1){turn_=floor(k/3.4)+1;/* mostly seen, seldom heard */if(world.quiet?.(m,o)??true)out.say(m,out.topic?.(m,o)||null)}k+=yield}}finally{m.clip=null;m.face=undefined}}})
  a.order(part(a,b));b.order(part(b,a));a.relate(b.id,{like:.015,trust:.01});b.relate(a.id,{like:.015,trust:.01})
  for(const [x,y] of [[a,b],[b,a]]){const n=[...x.short,...x.long].filter(e=>e.weight>.4&&e.kind!=='told'&&!y.recall(e.kind,e.who)).sort((p,q)=>q.weight-p.weight)[0];if(n&&x.opinion(y.id)>.4)y.remember(n.kind,{...n,weight:n.weight*.7*y.opinion(x.id),note:'heard'})}
  return true
 }
 // ---- several who act together ------------------------------------------------------------------
 // A leader and his men: they keep their places behind him, go where he sends
 // them and call each other when one is in trouble.
 out.group=(id,leader,members=[],shape='follow')=>{
  const g={id,leader,of:new Set(members),shape,place(m){const l=g.leader,i=[...g.of].indexOf(m);if(g.shape==='ring'){const a=i/g.of.size*2*PI,r=1.6+g.of.size*.13;return {x:l.x+sin(a)*r,z:l.z+cos(a)*r,yaw:a+PI}}const row=floor(i/2)+1,s=i%2?1:-1,b=row*1.15,c=cos(l.yaw),n=sin(l.yaw);return {x:l.x-n*b+c*s*.75,z:l.z-c*b-n*s*.75,yaw:l.yaw}},
   send(task){for(const m of g.of)m.order(task(m))},follow(time=1e9,pri=3){for(const m of g.of)m.order({name:'follow-'+id,pri,*run(){let k=0;m.fsm.to('going',now());try{while(k<time&&out.groups.has(id)){const p=g.place(m),d=hypot(p.x-m.x,p.z-m.z),fast=hypot(g.leader.vx,g.leader.vz);if(d>14){yield*go(m,()=>g.place(m),{pace:2.6,stop:2,most:20});continue}if(d>.55){const v=min(3.2,max(.5,fast+d*.7));m.want={x:(p.x-m.x)/d*v,z:(p.z-m.z)/d*v,p,free:true}}else{m.want=null;m.face=p.yaw}k+=yield}}finally{m.want=null}}})},
   end(){out.groups.delete(id);for(const m of g.of)m.drop('follow-'+id)}}
  out.groups.set(id,g);return g
 }
 // ---- the day --------------------------------------------------------------------------------------
 // The schedule says from which hour on what; the wishes below weigh it against
 // hunger for rest, company, and what has just happened.
 out.slot=(m,h=hour())=>{const l=m.schedule;if(!l.length)return null;let s=l.at(-1);for(const e of l)if(h>=e.from)s=e;return s}
 const DAY=[
  {id:'routine',score:m=>.62-(m.fear>.6?.3:0),task:m=>{const s=out.slot(m);return s&&{key:s.what+s.from,...(world.routine?.(m,s)||plain(m,s))}}},
  {id:'rest',score:m=>(1-m.stamina)*.75+(1-m.health)*.55,task:m=>({key:'rest',*run(){if(m.home)yield*go(m,{x:m.home[0],z:m.home[1],y:m.home[2]},{pace:1});yield*stay(m,{time:20,clip:'idle',state:'seated'});m.stamina=clamp(m.stamina+.4)}})},
  {id:'hide',score:m=>m.home?m.fear*1.05-m.traits.courage*.3:-1,task:m=>({key:'hide',*run(){yield*go(m,{x:m.home[0],z:m.home[1],y:m.home[2]},{pace:2.4});yield*stay(m,{time:12,state:'alert'})}})},
  {id:'brood',score:m=>m.anger*.7+m.traits.aggression*.1-.2,task:m=>({key:'brood',*run(){yield*stay(m,{time:8,clip:'angry',state:'alert'})}})},
 ]
 const plain=(m,s)=>({*run(){if(s.at)yield*go(m,{x:s.at[0],z:s.at[1],y:s.at[2]},{pace:s.pace||1.15});yield*stay(m,{time:18+12*m.seed(),clip:s.clip||'idle',yaw:s.at?.[3],state:s.state||'working'})}})
 out.wishes=DAY
 function plan(m){
  const base=m.tasks.find(t=>t.pri===1);const goal=choose(m,[...DAY,...m.wishes||[]]);if(!goal)return
  const t=goal.task(m);if(!t)return;if(base&&m.goal?.id===goal.id&&base.key===t.key)return
  if(base){if(base.keep?.())return;m.tasks=m.tasks.filter(o=>o!==base);base.it?.return?.();base.end?.(m,false)}
  m.goal={id:goal.id,key:t.key,value:goal.value};m.order({name:'day',pri:1,...t},true)
 }
 // ---- thinking, the nearer the oftener ---------------------------------------------------------------
 // 0 beside him: ten times a second. 1 in sight. 2 far off: once in two seconds.
 const RATE=[.1,.33,2]
 function think(m,dt){
  out.stats.thought++;m.ease(dt);m.age_()
  for(const e of out.events)if(now()-e.t<6&&!e.seen.has(m.id)){if(hypot(e.x-m.x,e.z-m.z)>max(e.loud,26)){if(now()-e.t>4)e.seen.add(m.id);continue}notice(m,e)}
  const P=world.player?.()
  if(P&&m.lod<2){const d=hypot(P.x-m.x,P.z-m.z),was=m.beside;m.beside=d<3.2&&Math.abs((P.y??m.y)-m.y)<1.6;if(m.beside&&(!was||world.asked?.(m))&&now()>(m.greeted||-1)&&m.fsm.state!=='sleeping'&&(m.doing()?.pri??0)<4&&(world.asked?.(m)??true)){m.greeted=now()+240;m.remember('met',{who:'player',weight:.2});world.greet?.(m,m.recognise(P),m.opinion('player'))}
   if(d<7&&P.fighting&&!m.has('react')&&(m.wary||0)<now()){m.wary=now()+15;notice(m,{kind:'danger',...EVENTS.danger,danger:.6,who:'player',x:P.x,z:P.z,t:now(),seen:new Set()})}}
  if(m.lod<2&&(m.doing()?.pri??0)<2&&m.fsm.state!=='sleeping'&&now()>(m.social||0)&&!m.frozen){m.social=now()+14+30*m.seed();let b=null,s=.45;grid.near(m.x,m.z,5,o=>{if(o===m||o.lod>1||(o.doing()?.pri??0)>1||o.fsm.state==='sleeping'||Math.abs(o.y-m.y)>1)return;const k=m.recognise(o);const v=(k==='family'?.75:k==='friend'?.7:k==='enemy'?-1:.3)*(.5+m.traits.warmth);if(v>s){s=v;b=o}});if(b&&(m.seat==null)&&(b.seat==null))out.chat(m,b);else if(b&&(world.quiet?.(m)??true))out.say(m,out.topic?.(m,b))}
  m.think?.(dt);if(!m.frozen)plan(m)
 }
 // Nobody walks through another one.
 function avoid(m){
  const w=m.want;if(!w)return;let x=0,z=0;const v=hypot(w.x,w.z)||1
  grid.near(m.x,m.z,1.3,o=>{if(o===m||o.inside||o.seat||Math.abs(o.y-m.y)>1)return;const dx=m.x-o.x,dz=m.z-o.z,d=hypot(dx,dz)||.01;if(d>1.1)return;const ahead=(-dx*w.x-dz*w.z)/(d*v),k=(1.1-d)*1.5;x+=dx/d*k;z+=dz/d*k;if(ahead>.4){x+=w.z/v*k*.8;z+=-w.x/v*k*.8}})
  const P=world.player?.();if(P&&Math.abs((P.y??m.y)-m.y)<1.2){const dx=m.x-P.x,dz=m.z-P.z,d=hypot(dx,dz)||.01;if(d<1.05){const k=(1.05-d)*1.8;x+=dx/d*k+w.z/v*k*.7;z+=dz/d*k-w.x/v*k*.7}}
  w.ax=w.x+x*v;w.az=w.z+z*v
 }
 let lapse=0
 out.tick=(dt,focus)=>{
  out.stats.thought=0;out.stats.moved=0;grid.clear();for(const m of list)if(!m.gone)grid.put(m)
  const budget=world.budget??26;lapse++
  for(let i=0;i<list.length;i++){
   const m=list[(i+lapse)%list.length];if(m.gone)continue
   const d=focus?hypot(focus.x-m.x,focus.z-m.z):0;m.range=d;m.lod=d<26?0:d<90?1:2
   m.next-=dt;m.owed=(m.owed||0)+dt;if(m.next<=0&&out.stats.thought<budget){think(m,m.owed);m.next=RATE[m.lod]*(.85+.3*m.seed());m.owed=0}
   // His body goes on every step while he can be seen, else in longer strides.
   m.debt=(m.debt||0)+dt;const every_=m.lod===0?0:m.lod===1?.066:.5;if(m.debt<every_)continue
   const t=min(1,m.debt);m.debt=0;if(!m.frozen){m.run(t)}avoid(m);const w=m.want;m.vx=w?w.ax??w.x:0;m.vz=w?w.az??w.z:0
   if(world.step)world.step(m,t);else{m.x+=m.vx*t;m.z+=m.vz*t}
   const yaw=w&&hypot(m.vx,m.vz)>.15?atan2(m.vx,m.vz):m.face;if(yaw!==undefined&&!m.turned)m.yaw+=clamp(near(yaw,m.yaw),-5*t,5*t)
   out.stats.moved++
  }
 }
 out.save=()=>Object.fromEntries(list.filter(m=>!m.passing).map(m=>[m.id,m.save()]))
 out.load=o=>{for(const m of list)m.load(o?.[m.id])}
 return out
}
export {sel,seq}
