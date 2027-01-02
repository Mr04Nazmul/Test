// What somebody else wants of them: a neighbour, a mission, he who plays. Nobody is
// moved by it like a puppet. He is asked, and says yes or no as he is; what he has
// agreed to he does by the same legs, with the same heart and memory as all he does,
// drops it when something worse happens before him, and takes it up again.
//   F.ask(b,{from,pay,risk,effort,good,kind})   {yes, worth, why}
//   F.deed(b,{kind,from,pay,steps,till,worth})  a deed: {state, i, why, stop()}
// steps, one after the other:
//   {to:{x,z}|person|'player'|f, pace, stop, most}   {follow:person|'player', until, most}
//   {do:clip, for, at}   {wait:seconds|f, clip, at}  {meet:person, for}
//   {tell:person, of?}   {give:taka, to}             {call:f(w,deed)}
// Whoever draws a body asks `step` where it has to go or stand; of him whom nobody
// draws only the way and the time are counted.
//   F.missions.register(id,{…}), start, stage, end, state, link    see missions() below
import {clamp,feel,relate,remember,weigh,bond} from './person.js'
const {hypot,atan2,max,min,floor}=Math
export const KINDS={errand:{effort:.2},search:{effort:.35,good:.8},follow:{effort:.15},witness:{risk:.5,good:.5},help:{effort:.3,good:.8},work:{effort:.45},campaign:{effort:.4},message:{effort:.15},police:{risk:.55,good:.3},harm:{risk:.7,good:-1},lie:{good:-.6},family:{effort:.15,good:.6}}
// Would he? What speaks for it and what against it, as he is and feels just now.
export function consent(w,o,F){
 const K=KINDS[o.kind]||{},n=w.nature,pay=o.pay||0,risk=o.risk??K.risk??0,effort=o.effort??K.effort??.2,good=o.good??K.good??0,from=o.from||null
 const like=from==='player'?clamp(.45+1.1*bond(w,'player').like):from?F.like(w,from):.45,stand=from?F.standing(w,from):null,kin=from&&from!=='player'?!!F.kin(w,from):false,need=clamp(1-w.money/220)
 const l=[['likes',(like-.45)*.75],['kin',kin?.34:0],['friend',stand==='friend'?.16:0],['enemy',stand==='enemy'?-.6:0],['money',pay?min(.5,pay/(70+w.money*.25))*(.45+.45*n.thrift+.5*need):0],['kind',good>0?good*(n.kind-.25)*.8:0],['wrong',good<0?good*(n.honest*.75+.1-.3*need*(pay?1:0)):0],['risk',-risk*(1.15-n.courage)*.8],['tired',-effort*(.25+.5*n.lazy+.55*max(0,w.tired-.5))],['afraid',-.4*w.fear],['angry',-.35*w.anger*(from?1:.4)],['hungry',-.3*max(0,w.hunger-.7)],['curious',.12*(n.curious-.4)]]
 let v=.55;for(const e of l)v+=e[1];const yes=v>=.5,why=l.sort((a,b)=>yes?b[1]-a[1]:a[1]-b[1])[0][0]
 return {yes,worth:clamp(v),why,like}
}
export function deeds(F){
 const live=new Set(),out={live,done:{asked:0,yes:0,no:0,done:0,failed:0,abstract:0},errors:F.errors};let n=0
 const person=b=>b&&b.who?b:F.of(b),body=w=>F.queue.find(q=>q.w===w)?.b||null
 const place=(t,d)=>{if(typeof t==='function')t=t(d);if(!t)return null;if(t==='player')return F.me?.()||null;if(typeof t==='string'||t.who||t.soul||t.a||t.traits||t.model){const w=person(t);if(!w)return null;const b=body(w),p=w.deed&&w.deed.x!==undefined&&!w.deed.drawn?w.deed:b&&F.where(b);return p?{x:p.x,z:p.z,w}:w.at&&{x:w.at.x,z:w.at.z,w}}return t}
 // Who minds a shop does not leave it: what can be done at the counter he does.
 const tied=b=>!!b&&(b.hull!==undefined&&!!b.b||!!b.keeper&&b.steps!==undefined),leaves=o=>o.steps?.some(s=>s.to||s.follow)||/search|follow|campaign|witness/.test(o.kind||'')
 out.place=place;out.body=body
 out.ask=(b,o={})=>{
  const w=person(b);if(!w)return {yes:false,why:'nobody',worth:0};out.done.asked++;const r=consent(w,o,F);if(w.deed&&(o.worth??.7)<=w.deed.worth)Object.assign(r,{yes:false,why:'busy'});else if(w.passing)Object.assign(r,{yes:false,why:'on his way'});else if(tied(body(w))&&leaves(o))Object.assign(r,{yes:false,why:'shop'});out.done[r.yes?'yes':'no']++
  // To be asked in earnest and to say no leaves something between the two.
  if(o.from&&!r.yes&&o.from!=='player'){const v=person(o.from);if(v&&v!==w)relate(v,w.id,-.02)}F.note((r.yes?'agrees ':'declines ')+(o.kind||'errand'),w);return r
 }
 const finish=(d,state,why)=>{
  if(d.state==='done'||d.state==='failed')return;d.state=state;d.why=why||null;live.delete(d);if(d.w.deed===d)d.w.deed=null;out.done[state]++;F.learn(d.w,'duty',state==='done'?1:-1)
  if(state==='done'&&d.pay){if(d.from==='player')d.w.money+=d.pay;else if(d.from)F.pay(d.from,d.w,d.pay,'deed')}
  try{d.end?.(d,state)}catch(e){F.fail(e)}F.cry('deed',{w:d.w,d,state,why})
 }
 out.give=(b,o)=>{
  const w=person(b);if(!w||w.passing||!o.steps?.length||tied(body(w))&&leaves(o))return null;if(w.deed){if(w.deed.worth>=(o.worth??.7))return null;finish(w.deed,'failed','other')}
  const p=body(w)&&F.where(body(w))||w.at,d={id:++n,worth:.7,till:240,...o,w,i:0,t:0,age:0,state:'waiting',drawn:false,held:-9,x:p?.x,z:p?.z,y:p?.y};d.stop=why=>finish(d,'failed',why||'stopped');w.deed=d;w.next=0;live.add(d);F.aim(w,d.kind||'deed',d.worth);return d
 }
 const next=d=>{d.i++;d.t=0;d.at=null;d.said=false;if(d.i>=d.steps.length)finish(d,'done')}
 // What he does now: {go,x,z,pace} or {yaw,clip}, or null when it is over.
 const go={go:true,x:0,z:0,pace:1.25,stop:.6},hold={yaw:undefined,clip:'idle'}
 function still(d,clip,at){hold.clip=clip;hold.yaw=at?atan2(at.x-d.x,at.z-d.z):undefined;return hold}
 out.step=(d,at,dt)=>{
  if(d.state==='done'||d.state==='failed')return null;if(at){d.x=at.x;d.z=at.z;if(at.y!==undefined)d.y=at.y;d.held=F.age;d.drawn=true}
  d.state='doing';d.t+=dt;const s=d.steps[d.i]
  try{
   if(s.call){s.call(d.w,d);if(d.state==='doing')next(d);return d.state==='done'?null:still(d,'idle')}
   if(s.give){F.pay(d.w,s.to==='player'?null:s.to,s.give,'deed');next(d);return still(d,d.w.sort==='child'?'idle':'pay',place(s.to,d))}
   if(s.tell){const o=person(s.tell);if(o){F.gossip(d.w,o,{again:1,most:2});if(s.of)F.summon(o,s.of)}next(d);return still(d,'talk',place(s.tell,d))}
   if(s.to||s.follow){
    const q=place(s.to||s.follow,d);if(!q){finish(d,'failed','gone');return null}
    const l=hypot(q.x-d.x,q.z-d.z),near=s.stop??(s.follow?1.5:q.w||s.to==='player'?1.2:.5)
    if(s.follow){if(s.until?.(d)||d.t>(s.most??120)){if(!s.until||s.until(d)){next(d);return still(d,'idle',q)}finish(d,'failed','lost');return null}
     if(l>(s.lose??30)){finish(d,'failed','lost');return null}if(l<near+(d.going?0:.7)){d.going=false;return still(d,s.clip||'idle',q)}d.going=true;Object.assign(go,{x:q.x,z:q.z,stop:near,pace:min(s.pace??3.1,1+.55*(l-near))*F.vigour(d.w)});return go}
    if(l<=near+.05){next(d);return d.state==='done'?null:still(d,'idle',q)}
    d.far??=l;if(d.t>(s.most??14+d.far/(s.pace||1.25)*2.1)){d.far=null;if(s.skip){next(d);return still(d,'idle',q)}finish(d,'failed','way');return null}
    Object.assign(go,{x:q.x,z:q.z,stop:near,pace:(s.pace??1.25)*F.vigour(d.w)});return go
   }
   if(s.meet){const q=place(s.meet,d);if(!q){next(d);return still(d,'idle')}if(d.t>(s.for??5)){F.met(d.w,q.w);next(d);return still(d,'idle',q)}return still(d,d.t%4.6<2.8?s.clip||'talk':'chat',q)}
   const long=s.do?s.for??3:s.wait;if(typeof long==='function'?long(d):d.t>long){if(typeof long==='function'&&d.t<.2)return still(d,s.clip||'idle',place(s.at,d));next(d);return still(d,s.do||s.clip||'idle',place(s.at,d))}
   return still(d,s.do||s.clip||'idle',s.at&&place(s.at,d))
  }catch(e){F.fail(e);finish(d,'failed','error');return null}finally{if(d.t===0)d.far=null}
 }
 // The part that draws him lets him go, or has never had him: then only time passes.
 out.tick=dt=>{
  for(const d of [...live]){
   d.age+=dt;if(d.age>d.till){finish(d,'failed','late');continue}if(F.age-d.held<1.2)continue;d.drawn=false
   const b=body(d.w),q=b&&F.where(b),P=F.me?.();if(q&&P&&hypot(q.x-P.x,q.z-P.z)<55){d.wait=(d.wait||0)+dt;if(d.wait>(d.patience??70))finish(d,'failed','busy');continue}
   // One whom nobody can see goes his way in thought.
   d.wait=0;if(d.x===undefined)continue;out.done.abstract++;const o=out.step(d,null,dt);if(o?.go){const l=hypot(o.x-d.x,o.z-d.z)||1,v=min(l,o.pace*dt);d.x+=(o.x-d.x)/l*v;d.z+=(o.z-d.z)/l*v}
  }
 }
 return out
}
// ---- missions ------------------------------------------------------------------------------------
// A mission is a list of stages over the same people. It asks them, gives them deeds,
// hears what happens (every `on` of F), and is kept with the saved game.
//   {begin(data,q) → false: not now,  every, chance, auto(F) → data | null,
//    stages:{name:{enter(q), tick(q,dt), on:{kind(e,q)}, most, late}}, ended(q,result)}
export function missions(F){
 const defs=new Map(),live=new Map(),past=new Map(),hooks=new Map(),out={defs,live,past};let look=0
 const safe=(f,...a)=>{try{return f?.(...a)}catch(e){F.fail(e)}}
 const stageOf=q=>defs.get(q.id)?.stages?.[q.stage]
 function hear(kind){if(hooks.has(kind))return;hooks.set(kind,F.on(kind,e=>{for(const q of [...live.values()])safe(stageOf(q)?.on?.[kind],e,q)}))}
 out.register=(id,def)=>{defs.set(id,{every:0,chance:1,...def});for(const k in def.stages||{})for(const e in def.stages[k].on||{})hear(e);const q=live.get(id);if(q&&q.raw){q.raw=false;const r=def.resume?safe(def.resume,q):false;if(r===false)live.delete(id);else safe(stageOf(q)?.enter,q)}return ()=>{live.delete(id);defs.delete(id)}}
 out.start=(id,data={})=>{const D=defs.get(id);if(!D||live.has(id))return null;const q={id,stage:null,data,t:0,all:0};if(safe(D.begin,data,q)===false)return null;live.set(id,q);F.cry('mission',{id,state:'start',q});out.stage(id,Object.keys(D.stages)[0]);return live.get(id)||null}
 out.stage=(id,name)=>{const q=live.get(id);if(!q||!defs.get(id)?.stages?.[name])return false;q.stage=name;q.t=0;F.cry('mission',{id,state:name,q});safe(stageOf(q).enter,q);return true}
 out.end=(id,result='done')=>{const q=live.get(id);if(!q)return false;live.delete(id);const p=past.get(id)||{n:0};past.set(id,{n:p.n+1,day:F.day,at:F.age,result});safe(defs.get(id)?.ended,q,result);F.cry('mission',{id,state:'end',result,q});return true}
 out.state=id=>{const q=live.get(id),p=past.get(id),D=defs.get(id);if(D?.link){const v=safe(D.link);if(v)return v}return q?{on:true,stage:q.stage,t:q.t,data:q.data,n:p?.n||0}:p?{on:false,...p}:null}
 // A mission that is run elsewhere (the election): the same questions, the same news.
 out.link=(id,state)=>{let was=null;defs.set(id,{link:state,stages:{},every:0,chance:1,tickLink(){const v=safe(state);const k=v&&(v.on?v.stage:v.done?'end':null);if(k!==was){was=k;if(k!==null)F.cry('mission',{id,state:k,result:v.result,q:v})}}})}
 out.tick=dt=>{
  for(const q of [...live.values()]){q.t+=dt;q.all+=dt;const S=stageOf(q);if(!S)continue;if(S.most&&q.t>S.most)safe(S.late||(()=>out.end(q.id,'late')),q);else safe(S.tick,q,dt)}
  if((look-=dt)>0)return;look=2.5;for(const [id,D] of defs){D.tickLink?.();if(!D.auto||live.has(id))continue;const p=past.get(id);if(p&&p.day===F.day&&F.age-p.at<1e6||D.tried===F.day)continue;const d=safe(D.auto,F);if(!d)continue;if(F.hash(id+F.day+'?')>D.chance){D.tried=F.day;continue}out.start(id,d)}
 }
 out.save=()=>({l:[...live.values()].map(q=>[q.id,q.stage,Math.round(q.t),JSON.parse(JSON.stringify(q.data,(k,v)=>k[0]==='_'||typeof v==='function'?undefined:v))]),p:[...past].map(([k,v])=>[k,v.n,v.day,v.result])})
 out.load=o=>{const list=l=>Array.isArray(l)?l.filter(e=>Array.isArray(e)&&typeof e[0]==='string'):[];for(const [id,stage,t,data] of list(o?.l))if(typeof stage==='string')live.set(id,{id,stage,t:+t||0,all:+t||0,data:data||{},raw:true});for(const [id,n,day,result] of list(o?.p))past.set(id,{n:+n||0,day,result,at:F.age})}
 return out
}
