// One who thinks: who he is, what he feels, whom he knows and what he remembers.
// Nothing here draws or moves anything, so it can be checked without the game
// (check-brain.mjs). society.js lets many of them live together.
export const {min,max,abs,hypot,atan2,sin,cos,PI,floor}=Math
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x
export const near=(a,b)=>atan2(sin(a-b),cos(a-b))
export const seeded=text=>{let h=1779033703;for(const c of String(text))h=Math.imul(h^c.codePointAt(0),3432918353),h=h<<13|h>>>19;return()=>{h=h+0x6D2B79F5|0;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const TRAITS=['courage','aggression','honesty','curiosity','warmth','greed','pride']

// What he is doing now, and what may follow it. Anything may be broken off by a
// fall; nobody walks on while he lies there.
export const STATES={
 idle:['going','working','talking','alert','fleeing','fighting','hurt','seated','sleeping','riding','watching'],
 going:['idle','working','talking','alert','fleeing','fighting','hurt','seated','sleeping','riding','watching'],
 working:['idle','going','talking','alert','fleeing','fighting','hurt','seated','riding','watching'],
 talking:['idle','going','working','alert','fleeing','fighting','hurt','seated','riding','watching'],
 seated:['idle','going','talking','alert','fleeing','fighting','hurt','sleeping','riding','working','watching'],
 watching:['idle','going','alert','fleeing','fighting','hurt','talking','working','seated','riding'],
 alert:['idle','going','working','talking','fleeing','fighting','hurt','watching','seated','riding'],
 fleeing:['idle','going','alert','hurt','fighting','surrendered'],
 fighting:['idle','going','alert','fleeing','hurt','surrendered'],
 surrendered:['idle','going','alert','hurt','arrested'],
 arrested:['idle','going','riding'],
 riding:['idle','going','seated','alert','hurt','arrested'],
 sleeping:['idle','going','alert','hurt'],
 hurt:['idle','going','alert','fleeing','arrested','surrendered'],
}
export function machine(first='idle',table=STATES){
 const m={state:first,since:0,log:[],
  can:to=>to===m.state||!!table[m.state]?.includes(to),
  to(next,now=0){if(next===m.state)return true;if(!m.can(next))return false;m.log.push([m.state,next]);if(m.log.length>12)m.log.shift();m.state=next;m.since=now;return true}}
 return m
}

export function createMind(spec,now=()=>0){
 const r=seeded(spec.id),traits={};for(const t of TRAITS)traits[t]=clamp(spec.traits?.[t]??.25+.5*r())
 const m={
  id:spec.id,name:spec.name,nick:spec.nick||'',age:spec.age??floor(20+45*r()),woman:!!spec.woman,job:spec.job||'',
  home:spec.home||null,work:spec.work||null,traits,schedule:spec.schedule||[],roles:new Set(spec.roles||[]),party:spec.party||null,
  loyalty:spec.loyalty??.5,fear:0,anger:0,trust:spec.trust??.5,money:spec.money??floor(200+3000*r()),health:1,stamina:1,calm:{fear:0,anger:spec.temper??0},
  short:[],long:[],relations:new Map(),tasks:[],goal:null,fsm:machine(),seed:r,
  x:spec.at?.[0]??spec.home?.[0]??0,z:spec.at?.[1]??spec.home?.[1]??0,y:spec.at?.[2]??0,yaw:0,vx:0,vz:0,pace:1.15,lod:2,next:r()*.4,spec}
 for(const [id,v] of Object.entries(spec.knows||{}))m.relations.set(id,{kind:v.kind||'friend',trust:v.trust??.6,like:v.like??.6})

 // ---- whom he knows --------------------------------------------------------------
 m.bond=id=>m.relations.get(id)||null
 m.relate=(id,o)=>{const b=m.relations.get(id)||{kind:'known',trust:.5,like:.5};if(o.kind)b.kind=o.kind;if(o.trust)b.trust=clamp(b.trust+o.trust);if(o.like)b.like=clamp(b.like+o.like);if(!o.kind&&['known','friend','enemy'].includes(b.kind))b.kind=b.like<.2?'enemy':b.like>.72?'friend':'known';m.relations.set(id,b);return b}
 // Family first, then who has a say, then friends and enemies, by person and by side.
 m.recognise=o=>{
  if(!o)return 'stranger';const b=m.relations.get(o.id)
  if(b?.kind==='family')return 'family';if(o.roles?.has('police'))return 'authority'
  if(b?.kind==='enemy'||b&&b.like<.2)return 'enemy';if(b?.kind==='boss')return 'authority'
  if(b?.kind==='friend'||b?.kind==='colleague')return 'friend'
  if(m.party&&o.party&&o.party!==m.party&&m.loyalty>.65&&o.loyalty>.65)return 'enemy'
  if(m.party&&o.party===m.party&&m.loyalty>.5)return 'friend'
  return b?'known':'stranger'
 }
 // ---- what he remembers -------------------------------------------------------------
 // The last few minutes in detail; what mattered stays, and fades slowly if small.
 m.remember=(kind,o={})=>{
  const e={kind,who:o.who||null,x:o.x??m.x,z:o.z??m.z,t:now(),weight:clamp(o.weight??.3),good:o.good||0,note:o.note||''}
  const old=m.short.find(q=>q.kind===kind&&q.who===e.who&&e.t-q.t<20);if(old){old.t=e.t;old.weight=clamp(old.weight+.05);old.times=(old.times||1)+1;return old}
  m.short.push(e);if(m.short.length>12)settle(m.short.shift());return e
 }
 const settle=e=>{if(e.weight<.35)return;const same=m.long.find(q=>q.kind===e.kind&&q.who===e.who);if(same){same.weight=clamp(max(same.weight,e.weight)+.08);same.times=(same.times||1)+(e.times||1);same.t=e.t;same.good=e.good||same.good}else m.long.push({...e});if(m.long.length>24){m.long.sort((a,b)=>b.weight-a.weight);m.long.length=24}}
 m.digest=()=>{for(const e of m.short.splice(0))settle(e);for(const e of m.long)if(e.weight<.7)e.weight-=.03;m.long=m.long.filter(e=>e.weight>.2)}
 m.age_=t=>{while(m.short.length&&now()-m.short[0].t>240)settle(m.short.shift())}
 m.recall=(kind,who)=>[...m.short,...m.long].filter(e=>(!kind||e.kind===kind)&&(!who||e.who===who)).sort((a,b)=>b.weight-a.weight)[0]||null
 // How he thinks of somebody, from 0 to 1, from the bond and from all he remembers.
 m.opinion=who=>{let v=m.relations.get(who)?.like??m.trust;for(const e of [...m.short,...m.long])if(e.who===who)v+=e.good*e.weight*.35;return clamp(v)}
 m.feel=o=>{if(o.fear)m.fear=clamp(m.fear+o.fear*(1.25-traits.courage));if(o.anger)m.anger=clamp(m.anger+o.anger*(.5+traits.aggression));if(o.trust)m.trust=clamp(m.trust+o.trust)}
 m.ease=dt=>{const k=dt/75;m.fear+=clamp(m.calm.fear-m.fear,-k,k);m.anger+=clamp(m.calm.anger-m.anger,-k*.8,k*.8);const run=hypot(m.vx,m.vz)>2.2;m.stamina=clamp(m.stamina+dt*(run?-.035:.03));if(m.health<1&&m.fsm.state!=='fighting')m.health=clamp(m.health+dt/900)}

 // ---- what he has to do ------------------------------------------------------------------
 // A pile of tasks, the most pressing on top. A task is a coroutine: broken off,
 // it just waits where it is, and goes on when what broke it off is done.
 m.order=(task,again=false)=>{
  if(!again&&task.name&&m.tasks.some(t=>t.name===task.name))return null
  const top=m.tasks[0],t={pri:3,...task,it:null,runs:0};let i=0;while(i<m.tasks.length&&m.tasks[i].pri>=t.pri)i++
  m.tasks.splice(i,0,t);if(i===0&&top?.it){top.halted=(top.halted||0)+1;top.pause?.(m)
   // What he was about is laid down with it: where he was going, what his hands did, his chair.
   m.want=null;m.vx=m.vz=0;if(!m.inCar){top.kept={clip:m.clip,seat:m.seat,face:m.face,x:m.x,z:m.z};m.clip=m.seat=null;m.face=undefined}}return t
 }
 m.drop=name=>{const gone=m.tasks.filter(t=>t.name===name||name===undefined&&!t.fixed);m.tasks=m.tasks.filter(t=>!gone.includes(t));for(const t of gone){t.it?.return?.();t.end?.(m,false)}return gone.length}
 m.doing=()=>m.tasks[0]||null
 m.has=name=>m.tasks.some(t=>t.name===name)
 m.run=dt=>{
  const t=m.tasks[0];if(!t)return false
  if(m.top!==t){m.top=t;const k=t.kept;t.kept=null
   // Taken up again. Whoever has left his chair behind begins anew and walks back to it.
   if(k&&t.it&&!m.inCar){if(k.seat&&Math.hypot(k.x-m.x,k.z-m.z)>2){const it=t.it;t.it=null;it.return?.()}else{m.clip=k.clip;m.seat=k.seat;m.face=k.face}}
   if(t.it)t.resume?.(m)}
  try{t.it??=t.run(m,t);const r=t.it.next(dt);if(r.done){m.tasks=m.tasks.filter(o=>o!==t);t.end?.(m,true)}}
  catch(e){m.tasks=m.tasks.filter(o=>o!==t);t.end?.(m,false);m.error=e;m.trouble?.(e,t)}
  return true
 }
 // ---- kept from one game to the next ---------------------------------------------------------
 const r2=x=>+x.toFixed(2)
 m.save=()=>{m.digest_?.();return {x:r2(m.x),z:r2(m.z),y:r2(m.y),f:r2(m.fear),a:r2(m.anger),t:r2(m.trust),m:m.money,h:r2(m.health),l:r2(m.loyalty),p:m.party,g:m.goal?.id||null,
  k:[...m.short.filter(e=>e.weight>=.35),...m.long].slice(-24).map(e=>[e.kind,e.who,r2(e.weight),e.good,Math.round(e.x),Math.round(e.z),e.times||1,e.note]),b:[...m.relations].filter(([id,b])=>{const v=spec.knows?.[id];return !v||abs((v.trust??.6)-b.trust)+abs((v.like??.6)-b.like)>.02}).map(([id,b])=>[id,b.kind,r2(b.trust),r2(b.like)])}}
 m.load=o=>{if(!o)return;Object.assign(m,{x:o.x,z:o.z,y:o.y,fear:o.f,anger:o.a,trust:o.t,money:o.m,health:o.h,loyalty:o.l,party:o.p});m.long=(o.k||[]).map(([kind,who,weight,good,x,z,times,note])=>({kind,who,weight,good,x,z,times,note,t:now()}));for(const [id,kind,trust,like] of o.b||[])m.relations.set(id,{kind,trust,like})}
 return m
}

// ---- small behaviour trees ----------------------------------------------------------------------
// A leaf gives true, false or 'on' while it is still at it.
export const sel=(...l)=>(m,dt)=>{for(const f of l){const r=f(m,dt);if(r)return r}return false}
export const seq=(...l)=>(m,dt)=>{for(const f of l){const r=f(m,dt);if(r!==true)return r}return true}
export const not=f=>(m,dt)=>!f(m,dt)
export const every=(s,f)=>{const last=new WeakMap();return (m,dt)=>{const t=(last.get(m)??0)-dt;if(t>0){last.set(m,t);return false}last.set(m,s);return f(m,dt)}}
// The best of some wishes; what he is at already counts a little more, so that
// he does not waver between two.
export function choose(m,wishes,stick=.08){let best=null,score=-1e9;for(const w of wishes){const v=w.score(m)+(m.goal?.id===w.id?stick:0);w.last=v;if(v>score){score=v;best=w}}return best&&{...best,value:score}}
