// What people know of what happens, and how it goes from mouth to mouth.
// Nobody knows a thing because it is so: he saw it, he heard a noise, or somebody
// told him. Who saw it with his own eyes knows who it was; who only heard the cry
// knows that something happened, and where; who was told believes it more or less,
// as he trusts the one who tells it and likes the one it is told of. On its way a
// story grows, and a man without scruples puts his enemy's name into it. Whoever
// was there and tells it as it was puts it right again.
import {feel,remember,relate,bond,clamp,hash,EVENTS} from './person.js'
import {kinship,closeness} from './house.js'
const {min,max,abs,hypot,exp,atan2,sin,cos}=Math
// weight: how much it is worth telling. loud: how far it is heard, in metres.
export const NEWS={
 run:{weight:.95,loud:38,good:-1},hit:{weight:.85,loud:24,good:-1},rob:{weight:.85,loud:20,good:-1},home:{weight:.4,loud:0,good:-.5},
 fight:{weight:.7,loud:28,good:-.6},quarrel:{weight:.42,loud:13,good:-.35},accident:{weight:.6,loud:38,good:0},
 treat:{weight:.4,loud:0,good:.8},refused:{weight:.26,loud:0,good:-.3},brought:{weight:.75,loud:0,good:1},sorry:{weight:.55,loud:0,good:.7},peace:{weight:.4,loud:0,good:.7}}
const DAY=2727,LIVES=2.2*DAY,MOST=36,HOLDS=9
export function news({people,person,like,queue,age,sight=()=>true,dark=()=>false,place,note,tell:cry,believed=()=>{}}){
 const list=new Map(),out={list,stats:{saw:0,heard:0,told:0,false:0,righted:0,doubted:0,rays:0}};let last=0
 const fresh=i=>exp(-(age()-i.t)/1500),known=(w,i)=>w.knows?.get(typeof i==='object'?i.i:i)
 const who_=b=>b==='player'?'player':person(b)?.id??null
 out.known=known
 function put(w,i,o){
  const m=w.knows??=new Map();m.set(i.i,{i:i.i,sure:1,how:'saw',from:null,size:1,who:null,told:0,at:age(),...o})
  if(m.size>HOLDS){let k=null,v=9;for(const [id,e] of m){if(id===i.i)continue;const n=list.get(id),x=n?n.weight*fresh(n)*e.sure:0;if(x<v){v=x;k=id}}m.delete(k)}return m.get(i.i)
 }
 // ---- it happens --------------------------------------------------------------------
 // Whoever is near looks or listens. Not behind a wall, not asleep, not with his back
 // to it unless there was a cry; and by night only what is close.
 out.happen=(kind,{who=null,whom=null,x,y=null,z,k=1,loud,seen}={})=>{
  const N=NEWS[kind];if(!N)return null;const a=who_(who),v=who_(whom);let i=null
  for(const o of list.values())if(o.kind===kind&&o.who===a&&o.whom===v&&age()-o.t<45){i=o;o.t=age();o.k=min(1.5,o.k+.08);if(age()-o.looked<5)return o}
  if(!i){i={i:++last,kind,who:a,whom:v,x,z,t:age(),weight:N.weight*k,good:N.good,k:1};list.set(i.i,i)
   if(list.size>MOST){let o=null,m=9;for(const n of list.values())if(n!==i&&n.weight*fresh(n)<m){m=n.weight*fresh(n);o=n}list.delete(o.i)}}
  i.looked=age();const own=[a,v].map(id=>id&&people.get(id)).filter(Boolean);for(const w of own)put(w,i,{who:a,how:'own'})
  const night=dark(),far=night?11:26,noise=loud??N.loud;let rays=0;const near=[]
  for(const e of queue()){if(own.includes(e.w)||e.w.passing&&!e.w.at)continue;const p=place(e.b);if(!p)continue;const d=hypot(p.x-x,p.z-z);if(d<max(far,noise))near.push([d,e.w,e.b,p])}
  near.sort((p,q)=>p[0]-q[0]);i.saw=new Set();i.heard=new Set()
  for(const [d,w,b,p] of near){
   const asleep=w.doing==='sleep',inside=b.inside||b.hid||asleep,turned=b.yaw??b.model?.rotation?.y,to=atan2(x-p.x,z-p.z),front=turned===undefined||d<2.5||cos(to-turned)>.25
   const heard=d<noise*(inside?.35:1);let saw=false
   if(!inside&&d<far&&(front||heard&&d<15)&&abs((p.y??y??0)-(y??p.y??0))<4&&rays<26){rays++;out.stats.rays++;saw=seen?.(b)??sight(p,{x,y:y??p.y,z},b)}
   if(saw){
    // From afar, or in the dark, he cannot tell who it was, unless he knows him well.
    const sure=clamp(1-d/70-(night?.15:0),.4),knows=d<(night?7:19)||a&&a!=='player'&&abs(bond(w,a).like)>.15,o=known(w,i);i.saw.add(w)
    if(!o||o.sure<sure||!o.who&&knows){put(w,i,{sure,who:knows?a:null,told:o?.told||0});out.stats.saw++;if(!o&&knows&&a&&!w.m){const g=N.good*i.weight*.13;relate(w,a,g*(1+(v&&v!==a?max(0,like(w,people.get(v)||v)-.5):0)))}}
   }else if(heard){i.heard.add(w);if(!known(w,i)){put(w,i,{sure:.45,how:'heard',who:null});out.stats.heard++}}
  }
  cry('news',{i});return i
 }
 out.sawIt=(i,b)=>!!i?.saw?.has(person(b))
 // ---- it is told ------------------------------------------------------------------------
 const opinion=(w,id)=>!id?.length?.5:id==='player'?clamp(.45+1.1*bond(w,'player').like):people.has(id)?like(w,people.get(id)):.45
 out.opinion=opinion
 // What he has to tell this one: what weighs most, is newest, and has to do with him.
 function worth(a,b){
  if(!a.knows)return null;let best=null,v=.13
  for(const e of a.knows.values()){
   const i=list.get(e.i);if(!i){a.knows.delete(e.i);continue}
   const o=known(b,i);if(o&&!(e.who&&(!o.who||o.who!==e.who&&e.sure>o.sure+.15)))continue
   // Nobody tells a bad thing of himself, and hardly one of somebody he is fond of.
   if(e.who===a.id&&i.good<0)continue
   const near=i.whom&&people.has(i.whom)?max(0,like(b,people.get(i.whom))-.5):0,fond=e.who&&i.good<0?max(0,opinion(a,e.who)-.62)*2.2:0
   const s=i.weight*i.k*e.size*fresh(i)*(.35+.65*e.sure)*(.75+.5*a.nature.social)*(1+near)*.88**e.told*(i.whom===a.id?1.4:1)-fond;if(s>v){v=s;best=e}
  }
  return best
 }
 function pass(a,b,e){
  const i=list.get(e.i),o=known(b,i),A=a.nature,B=b.nature,l=like(b,a),trust=clamp(.25+.55*l+.5*bond(b,a.id).trust+.25*(A.honest-.5));e.told++
  let who=e.who,false_=e.false
  // He does not know who it was; but he knows whom he would like it to have been.
  if(!who&&i.good<0&&A.honest<.32&&i.whom!==a.id){const f=foe(a);if(f&&f!==i.whom&&hash(a.id+i.i)<.6){who=f;false_=true;e.who=f;e.false=true;out.stats.false++}}
  const size=clamp(e.size*(1+max(0,.55-A.honest)*(.35+.3*A.temper)),.6,1.5);let sure=e.sure*(.5+.5*trust)
  // Of somebody he thinks highly of he does not like to believe it.
  if(who){const m=opinion(b,who);if(i.good<0)sure+=m>.62?-(m-.62)*1.3:m<.3?(.3-m)*.6:0}sure=clamp(sure)
  out.stats.told++;note('news',a)
  if(sure<.16){out.stats.doubted++;relate(b,a.id,-.02);return false}
  const was=o?.who,n=put(b,i,{sure:max(sure,o?.how==='heard'?.45:0),how:'told',from:a.id,size,who:sure>.24?who:null,told:o?.told||0,...(false_?{false:true}:{})})
  if(was&&was!==n.who&&n.who){if(!b.m)relate(b,was,-i.good*i.weight*.10);out.stats.righted++}
  if(n.who&&n.who!==b.id&&n.who!==was){if(sure>.3)relate(b,n.who,i.good*i.weight*size*sure*(b.m?.07:.16));home(b,i,n);believed(b,i,n)}else home(b,i,n)
  a.told=b.told={kind:i.kind,who:n.who,t:age()};cry('told',{a,b,i,e:n});return true
 }
 // It was one of his own it happened to: that is how the family learns of it.
 function home(b,i,n){
  const v=people.get(i.whom);if(!v||v===b||!b.house||v.house!==b.house||!['hit','run','rob'].includes(i.kind)||n.kin)return
  n.kin=true;const c=closeness(kinship(b.house,b,v)),k=.4+c;feel(b,'kin',k);remember(b,'kin',{who:n.who});if(n.who)relate(b,n.who,-.25*k)
 }
 out.learned=home
 const foe=w=>{let b=null,m=-.12;for(const [id,o] of w.m?[]:w.bonds)if(id!=='player'&&o.like<m){m=o.like;b=id}return b}
 out.foe=foe
 // Two have time for each other: each tells what the other has not heard yet.
 const spoke=new Map()
 out.gossip=(a,b,{again=40,most=1}={})=>{
  if(!a||!b||a===b||a.doing==='sleep'||b.doing==='sleep')return 0;const k=a.id<b.id?a.id+'|'+b.id:b.id+'|'+a.id,t=age();if(t-(spoke.get(k)??-1e9)<again)return 0
  if(!a.knows?.size&&!b.knows?.size)return 0;spoke.set(k,t);if(spoke.size>900)for(const [q,v] of spoke)if(t-v>120)spoke.delete(q)
  let n=0;for(const [x,y] of [[a,b],[b,a]])for(let i=0;i<most;i++){const e=worth(x,y);if(!e||!pass(x,y,e))break;n++}return n
 }
 // Something he heard and did not see, a moment ago and not far off.
 out.wonder=(w,x,z,r=34)=>{let b=null,t=26;for(const e of w.knows?.values()||[]){const i=list.get(e.i);if(!i||e.how!=='heard'||e.looked||e.who)continue;const d=hypot(i.x-x,i.z-z);if(d<r&&d>3&&age()-i.t<t){t=age()-i.t;b={e,i,d,n:0}}}return b}
 out.tick=()=>{for(const i of list.values())if(age()-i.t>LIVES)list.delete(i.i)}
 // ---- to keep ---------------------------------------------------------------------------------
 const r=v=>Math.round(v)
 out.save=()=>[last,[...list.values()].map(i=>[i.i,i.kind,i.who,i.whom,r(i.x),r(i.z),r(age()-i.t),r(i.weight*100),r(i.k*100)])]
 out.load=o=>{if(!Array.isArray(o)||!Array.isArray(o[1]))return;last=+o[0]||0;for(const n of o[1])if(Array.isArray(n)&&NEWS[n[1]]&&Number.isFinite(n[0])&&Number.isFinite(n[6])){list.set(n[0],{i:n[0],kind:n[1],who:n[2],whom:n[3],x:+n[4]||0,z:+n[5]||0,t:age()-n[6],weight:clamp((+n[7]||40)/100),k:clamp((+n[8]||100)/100,.5,1.5),good:NEWS[n[1]].good,looked:-99});last=max(last,n[0])}}
 const HOW=['own','saw','heard','told']
 out.pack=w=>[...w.knows?.values()||[]].filter(e=>list.has(e.i)).map(e=>[e.i,HOW.indexOf(e.how),r(e.sure*100),r(e.size*100),e.who,e.from,e.told,e.false?1:0])
 out.unpack=(w,l)=>{for(const e of Array.isArray(l)?l:[])if(Array.isArray(e)&&list.has(e[0]))put(w,list.get(e[0]),{how:HOW[e[1]]||'told',sure:clamp((+e[2]||40)/100),size:clamp((+e[3]||100)/100,.6,1.5),who:e[4]??null,from:e[5]??null,told:+e[6]||0,kin:true,...(e[7]?{false:true}:{})})}
 return out
}
