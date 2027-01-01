// One person, whoever it is: a farmer, a pupil, a policeman, the chairman. Who he
// is, what he lacks, what he feels, what he owns, whom he knows, what he remembers,
// and how all of that weighs when he has to choose. Nothing here draws or moves
// anything (check-universal.mjs runs it without the game); index.js keeps all of
// them, and the places where they act ask `weigh` and `means` what it is to be.
const {min,max,abs}=Math
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x
const pos=x=>x>0?x:0
export const hash=k=>{let h=7;for(const c of String(k))h=h*31+c.charCodeAt(0)|0;h=Math.imul(h^h>>>15,0x2c1b3c6d);h=Math.imul(h^h>>>12,0x297a2d39);return ((h^h>>>15)>>>0)/4294967296}
const pick=(l,q)=>l[q*l.length|0]
// ---- who he is ---------------------------------------------------------------------
// Always the same for the same person, so none of this has to be saved.
export function nature(id,sort){
 const q=k=>hash(id+k);return {sort,social:.25+.75*q('s'),curious:.2+.8*q('c'),kind:.3+.7*q('k'),lazy:q('l'),calm:q('q'),play:sort==='child'?.5+.5*q('p'):0,
  courage:.15+.8*q('b'),temper:.1+.8*q('t'),honest:.2+.8*q('h'),patient:q('w'),clever:.2+.8*q('v'),thrift:q('m'),pride:q('r')}
}
// What each trade brings in for an hour of it, and what one of them has on him.
// Who sells or drives for hire earns by the customer and not by the hour.
export const JOBS={
 farmer:{hour:42,has:[20,260]},labourer:{hour:46,has:[10,180]},fisher:{hour:38,has:[15,220]},boatman:{hour:40,has:[15,200]},imam:{hour:55,has:[150,700]},muezzin:{hour:40,has:[60,350]},
 teacher:{hour:110,has:[200,1400]},police:{hour:105,has:[200,1300]},officer:{hour:110,has:[200,1200]},worker:{hour:55,has:[40,500]},guard:{hour:60,has:[60,500]},servant:{hour:38,has:[20,240]},
 driver:{hour:0,has:[30,420]},puller:{hour:0,has:[10,210]},seller:{hour:0,has:[80,520]},shopkeeper:{hour:0,has:[300,2600]},tea:{hour:44,has:[20,220]},
 housewife:{hour:0,has:[10,260]},elder:{hour:0,has:[5,160]},chairman:{hour:400,has:[20000,90000]},trader:{hour:180,has:[2000,20000]},pupil:{hour:0,has:[0,32]},other:{hour:45,has:[20,420]}}
const MEN=['Rafiq','Shamsul','Abul','Harun','Matin','Jabbar','Kuddus','Idris','Salam','Bashir','Nasir','Faruk','Majid','Hakim','Aziz','Ratan','Swapan','Manik','Khokon','Dulal','Alal','Jamal','Kamal','Liton','Babul','Selim','Mintu','Hasan'],WOMEN=['Amena','Rokeya','Shefali','Nasima','Moyna','Jahanara','Halima','Kulsum','Rabeya','Sufia','Parul','Shahida','Maleka','Hasina','Bilkis','Josna'],BOYS=['Sajib','Rakib','Tanvir','Rony','Shanto','Emon','Nayeem','Rifat','Sabbir','Hridoy','Arif','Joy'],GIRLS=['Mim','Sumi','Tania','Ritu','Lamia','Jui','Keya','Mitu','Shila','Popy','Nipa','Bristi'],LAST=['Mia','Ali','Sheikh','Uddin','Hossain','Mondal','Sardar','Talukdar']
const LIKES=['tea','sweets','football','fishing','gossip','songs','cards','cricket','betel','walks','cats','radio']
export function identify(id,o={}){
 const q=k=>hash(id+'#'+k),sort=o.sort||(o.age<18?'child':o.woman?'woman':'man'),woman=!!o.woman||sort==='woman',job=JOBS[o.job]?o.job:'other'
 const age=o.age??(sort==='child'?6+(q('age')*11|0):o.old?58+(q('age')*18|0):woman?24+(q('age')*30|0):26+(q('age')*32|0))
 const n={...nature(id,sort),...(o.traits||{})};if(sort==='child')n.play=max(n.play,.5)
 return {id,sort,woman,age,job,title:o.title||job,house:o.house??null,name:o.name||pick(sort==='child'?woman?GIRLS:BOYS:woman?WOMEN:MEN,q('name'))+' '+pick(LAST,hash((o.house??id)+'#family')),nature:n,likes:[pick(LIKES,q('l1')),pick(LIKES,q('l2'))]}
}
// How much two like each other, 0 to 1; who shares a roof does.
export function liking(a,b,kin,since=0){const [x,y]=a<b?[a,b]:[b,a];return clamp(.08+.84*hash(x+'|'+y)+(kin?.5:0)+since)}

// ---- what he lacks ---------------------------------------------------------------------
// What grows in him while he goes about his day.
export function grow(w,dt,moving){
 const n=w.nature,up=(k,v)=>w[k]=min(1,max(0,w[k]+v*dt))
 up('company',n.social/150);up('thirst',(moving?1.5:1)/520);up('tired',moving?(.5+n.lazy)/260:-1/120);up('bored',n.curious/70);up('play',n.play/60)
}
// Of several wishes the best, if it is worth leaving his work for.
export const decide=(wishes,least=.62)=>{let best=null;for(const w of wishes)if(w&&w.worth>=least&&(!best||w.worth>best.worth))best=w;return best}

export function person(id,spec={}){
 const who=identify(id,spec),q=k=>hash(id+k),[a,b]=JOBS[who.job].has,w={id,who,nature:who.nature,sort:who.sort,
  company:q('1'),thirst:q('2')*.8,tired:q('3')*.6,bored:q('4'),play:q('5'),hunger:.08+.34*q('6'),
  joy:.42+.16*q('7'),sad:0,anger:0,fear:0,stress:.05+.12*q('8'),health:1,money:Math.round(spec.money??a+(b-a)*q('9')**1.7),
  bonds:new Map(),short:[],long:[],habits:{},log:[],goal:null,next:0,t:0,lived:0,meal:null,doing:'stand',seen:0,at:null}
 return w
}
// Pain and hunger are soon seen to; what he feels comes and goes by itself as well.
const COST={walk:1,play:1.25,work:.34,ride:.16,study:.05,stand:.02,talk:-.1,sit:-.35,rest:-1,eat:-.6,pray:-.3,home:-.8,sleep:-2,down:0}
export function live(w,dt,doing='stand',o={}){
 if(!(dt>0))return w
 const n=w.nature,up=(k,v)=>w[k]=clamp(w[k]+v*dt),c=COST[doing]??0,asleep=doing==='sleep',effort=c>=.3
 w.doing=doing
 up('company',asleep?0:doing==='talk'||doing==='play'?-1/60:n.social/150);up('thirst',(effort?1.5:asleep?.25:1)/520)
 up('tired',c>0?c*(.5+n.lazy)/260:c/120);up('bored',asleep?0:doing==='work'||doing==='walk'?n.curious/70:n.curious/90);up('play',asleep?0:n.play/60)
 if(doing!=='eat')up('hunger',(asleep?.35:effort?1.35:1)/1650)
 // Hungry, worn out or without a penny he is not himself.
 const hungry=pos(w.hunger-.68)/.32,worn=pos(w.tired-.78)/.22,poor=(o.broke??w.money<15)&&w.sort!=='child'?1:0
 const to=(k,v,t)=>w[k]+=(v-w[k])*(1-Math.exp(-dt/t))
 to('stress',clamp(.06+.42*hungry+.34*worn+.20*poor+.3*w.fear+(1-w.health)*.4),150)
 to('fear',0,55+70*(1-n.courage));to('anger',clamp(.30*hungry*(.4+n.temper)),70+110*n.temper*(1.2-n.calm));to('sad',clamp((1-w.health)*.3+.1*poor),asleep?180:420)
 to('joy',clamp(.52+.12*(n.social-.6)-.26*hungry-.16*worn-.5*w.sad-.25*w.stress-.25*w.anger+(doing==='play'?.25:doing==='talk'?.12:0)),110)
 if(w.health<1)up('health',(asleep?3:1)/900)
 w.lived+=dt;return w
}
// What the day's work pays him, in taka.
export const wage=(w,dt,hour=114)=>JOBS[w.who.job].hour*dt/hour*(.85+.3*w.nature.clever)*(w.tired>.9?.7:1)
// How sure of himself he is just now.
export const confidence=w=>clamp(.25+.5*w.nature.courage+.25*(w.joy-.5)-.55*w.fear-.3*w.stress-.25*w.tired*w.tired+.25*w.anger*w.nature.temper-(1-w.health)*.4)
// How briskly he goes: heavy when he is tired, hungry or sad, quick when angry or afraid.
export const vigour=w=>clamp(1-.24*pos(w.tired-.55)/.45-.12*pos(w.hunger-.7)/.3-.14*pos(w.sad-.3)/.7-(1-w.health)*.2+.10*pos(w.anger-.35)/.65+.12*pos(w.fear-.4)/.6+.06*pos(w.joy-.65)/.35,.66,1.16)
// The one word for how he is: what is strongest in him, if it is strong enough.
export function mood(w){
 const l=[['afraid',w.fear*1.15],['angry',w.anger*1.1],['sad',w.sad],['hungry',pos(w.hunger-.7)*2.4],['tired',pos(w.tired-.78)*3],['stressed',w.stress*.9],['happy',pos(w.joy-.55)*1.9]]
 let best='calm',v=.34;for(const [k,x] of l)if(x>v){best=k;v=x}return best
}

// ---- what happens to him ---------------------------------------------------------------------
// fear, anger, sad, joy, stress, health; how long it is remembered; good or bad.
export const EVENTS={
 hit:{fear:.55,anger:.5,sad:.2,joy:-.4,stress:.35,health:-.16,weight:.9,good:-1},run:{fear:.6,anger:.35,sad:.2,joy:-.5,stress:.4,health:-.3,weight:.95,good:-1},
 rob:{fear:.25,anger:.55,sad:.4,joy:-.5,stress:.55,weight:.9,good:-1},kin:{fear:.1,anger:.38,sad:.42,joy:-.35,stress:.3,weight:.75,good:-1},seen:{fear:.3,anger:.1,joy:-.18,stress:.18,weight:.5,good:-.6},
 push:{anger:.24,joy:-.08,stress:.05,weight:.3,good:-.4},home:{fear:.2,anger:.25,stress:.15,weight:.45,good:-.5},near:{fear:.35,anger:.12,stress:.1,weight:.25,good:-.3},
 good:{joy:.25,sad:-.12,anger:-.2,fear:-.15,stress:-.1,weight:.45,good:.8},helped:{joy:.25,sad:-.2,fear:-.2,stress:-.2,weight:.65,good:1},treat:{joy:.3,sad:-.2,stress:-.15,weight:.5,good:.9},gave:{joy:.12,weight:.3,good:.4},
 talk:{joy:.10,sad:-.10,anger:-.08,stress:-.08,weight:.15,good:.25},comfort:{joy:.14,sad:-.32,anger:-.2,fear:-.15,stress:-.2,weight:.45,good:.8},game:{joy:.25,sad:-.15,stress:-.15,weight:.25,good:.5},
 fed:{joy:.08,stress:-.12,anger:-.15,weight:.1,good:.2},hungry:{sad:.12,stress:.14,joy:-.1,weight:.3,good:-.3},refused:{sad:.10,anger:.08,stress:.06,weight:.3,good:-.4},paid:{joy:.06,stress:-.05,weight:.05,good:.2},
 snub:{sad:.05,anger:.04,weight:.15,good:-.25},quarrel:{anger:.3,joy:-.15,stress:.15,weight:.45,good:-.6}}
export function feel(w,kind,k=1){
 const e=EVENTS[kind];if(!e)return w;const n=w.nature,F=1.35-.8*n.courage,A=.45+1*n.temper
 const add=(f,v)=>{if(v)w[f]=clamp(w[f]+v*k)}
 add('fear',e.fear&&e.fear*(e.fear>0?F:1));add('anger',e.anger&&e.anger*(e.anger>0?A:1));add('sad',e.sad&&e.sad*(e.sad>0?.7+.6*n.kind:1));add('joy',e.joy);add('stress',e.stress&&e.stress*(e.stress>0?1.3-.6*n.calm:1));add('health',e.health)
 return w
}
// The last things in detail; what mattered stays and the small things go.
export function remember(w,kind,o={}){
 if(w.m)return w.m.remember(kind,{who:o.who,x:o.x,z:o.z,weight:o.weight??EVENTS[kind]?.weight,good:o.good??EVENTS[kind]?.good,note:o.note})
 const E=EVENTS[kind]||{},e={kind,who:o.who??null,x:o.x,z:o.z,t:w.lived,weight:clamp(o.weight??E.weight??.3),good:o.good??E.good??0,times:1}
 const old=w.short.find(q=>q.kind===kind&&q.who===e.who&&e.t-q.t<30);if(old){old.t=e.t;old.times++;old.weight=clamp(old.weight+.04);return old}
 w.short.push(e);while(w.short.length>8)settle(w,w.short.shift());return e
}
function settle(w,e){
 if(e.weight<.4)return;const same=w.long.find(q=>q.kind===e.kind&&q.who===e.who);if(same){same.weight=clamp(max(same.weight,e.weight)+.06);same.times+=e.times;same.t=e.t;same.x=e.x;same.z=e.z}else w.long.push(e)
 if(w.long.length>12){w.long.sort((a,b)=>b.weight-a.weight);w.long.length=12}
}
export const memories=w=>w.m?[...w.m.short,...w.m.long]:[...w.short,...w.long]
export const recall=(w,kind,who)=>{let b=null;for(const e of memories(w))if((!kind||e.kind===kind)&&(who===undefined||e.who===who)&&(!b||e.weight>b.weight))b=e;return b}
// A place where something bad was done to him he goes round for a while.
export function dreads(w,x,z,r=9){let v=0;for(const e of w.m?[]:memories(w))if(e.good<=-.6&&e.x!==undefined&&w.lived-e.t<1500&&abs(e.x-x)<r&&abs(e.z-z)<r)v=max(v,e.weight*(1.2-w.nature.courage));return v}
// What has grown between the two since they know each other.
export function bond(w,id){return w.m?(b=>b?{like:b.like-.5,trust:b.trust-.5}:{like:0,trust:0})(w.m.bond(id)):w.bonds.get(id)||{like:0,trust:0}}
export function relate(w,id,like=0,trust=like){
 if(w.m)return w.m.relate(id,{like,trust})
 const b=w.bonds.get(id)||{like:0,trust:0};b.like=clamp(b.like+like,-.6,.5);b.trust=clamp(b.trust+trust,-.6,.5);w.bonds.delete(id);w.bonds.set(id,b)
 if(w.bonds.size>24){let k=null,v=9;for(const [i,o] of w.bonds)if(abs(o.like)+abs(o.trust)<v){v=abs(o.like)+abs(o.trust);k=i}w.bonds.delete(k)}
 return b
}

// ---- how he chooses ------------------------------------------------------------------------------
// What each feeling and each lack does to each kind of wish. In an even temper
// all of it is nothing, and the wish is worth what it was worth.
const SWAY={
 greet:{joy:.35,sad:-.15,anger:-.55,fear:-.5,stress:-.2,hunger:-.22,tired:-.2},join:{joy:.35,sad:-.1,anger:-.45,fear:-.4,stress:-.15,hunger:-.2,tired:-.15},
 visit:{joy:.4,sad:-.3,anger:-.6,fear:-.9,stress:-.25,hunger:-.25,tired:-.25},look:{joy:.1,sad:-.25,anger:-.1,fear:-.3,stress:-.15,hunger:-.2,tired:-.2},
 play:{joy:.45,sad:-.45,anger:-.3,fear:-.7,stress:-.3,hunger:-.45,tired:-.7},rest:{sad:.12,anger:-.15,fear:-.5,stress:.15,hunger:.05,tired:.15},
 tea:{joy:.05,stress:.12,sad:.05,fear:-.4,hunger:.1,tired:.1},eat:{fear:-.5,anger:-.05,stress:.05},help:{anger:-.25,fear:-.45,stress:-.1,hunger:-.1,tired:-.2},care:{anger:-.4,fear:-.55,stress:-.1,tired:-.15},
 comfort:{joy:.1,anger:-.5,fear:-.3,stress:-.15},work:{joy:.05,sad:-.2,fear:-.4,stress:.1,hunger:-.3,tired:-.5},ride:{tired:.35,hunger:.05,stress:.05},fight:{joy:-.1,anger:.7,fear:-.8,tired:-.45,hunger:-.1},chase:{anger:.45,fear:-.7,tired:-.6,hunger:-.15},
 flee:{fear:.8,anger:-.4,tired:-.15},home:{sad:.25,fear:.35,tired:.3,hunger:.1,stress:.1},round:{tired:-.6,bored:.2,fear:-.1,hunger:-.2},call:{joy:.1,tired:-.5,hunger:-.1,stress:.15},share:{joy:.2,anger:-.6,stress:-.3},serve:{tired:-.25,anger:-.2,stress:.05}}
// Nothing below that is felt as a lack at all.
const QUIET={sad:.18,anger:.18,fear:.12,stress:.28,hunger:.62,tired:.72,bored:.6}
export const felt=(w,k)=>k==='joy'?w.joy-.5:pos(w[k]-QUIET[k])/(1-QUIET[k])
export function weigh(w,kind,worth,{cost=0,at=null}={}){
 const S=SWAY[kind];if(S)for(const k in S)worth+=S[k]*felt(w,k)
 if(cost){if(w.money<cost)return -1;worth-=(.10+.45*w.nature.thrift)*cost/(w.money+cost)}
 if(at)worth-=.5*dreads(w,at.x,at.z)
 // He has found out what does him good.
 return worth+(w.habits[kind]||0)
}
// What came of it, from -1 to 1: next time he is the readier for it, or the less.
export function learn(w,kind,good){w.habits[kind]=clamp((w.habits[kind]||0)*.97+.025*good,-.12,.12)}
export function aim(w,kind,worth,why){w.goal={k:kind,worth:+worth.toFixed(3),why:why||mood(w),t:w.lived};return w.goal}

// A few steps ahead: from how things are to how he wants them, the cheapest way.
// An action is {name, needs:{fact:true}, gives:{fact:true}, cost}.
export function plan(facts,goal,actions,most=6){
 const key=f=>Object.keys(f).filter(k=>f[k]).sort().join(),done=f=>Object.keys(goal).every(k=>!!f[k]===goal[k]),open=[{f:facts,path:[],cost:0}],best=new Map()
 while(open.length){
  let i=0;for(let j=1;j<open.length;j++)if(open[j].cost<open[i].cost)i=j
  const n=open.splice(i,1)[0];if(done(n.f))return n
  const k=key(n.f);if(best.has(k)||n.path.length>=most)continue;best.set(k,n.cost)
  for(const a of actions)if(Object.keys(a.needs||{}).every(k=>!!n.f[k]===a.needs[k])){const f={...n.f,...a.gives};if(!best.has(key(f)))open.push({f,path:[...n.path,a.name],cost:n.cost+max(.01,a.cost)})}
 }
 return null
}
// He is hungry. Does he buy something, go home to eat, or ask somebody who likes
// him? It depends on what he has, how far it is, and how proud he is.
export function means(w,{price=15,shop=null,home=null,food=1,giver=null}={}){
 const n=w.nature,dear=1.6*price/(price+w.money+1)
 return plan({money:w.money>=price,shop:shop!==null,home:home!==null,food:food>0,giver:giver!==null},{fed:true},[
  {name:'shop',needs:{shop:true},gives:{atShop:true,atHome:false},cost:(shop??0)/40},
  {name:'buy',needs:{atShop:true,money:true},gives:{fed:true},cost:.12+dear*(.3+1.2*n.thrift)},
  {name:'ask',needs:{giver:true,money:false},gives:{money:true},cost:.25+.7*n.pride+(giver??0)/40},
  {name:'home',needs:{home:true},gives:{atHome:true,atShop:false},cost:(home??0)/40+.15*n.lazy},
  {name:'table',needs:{atHome:true,food:true},gives:{fed:true},cost:.08}])
}
export function eat(w,share=1){w.hunger=min(w.hunger,share>=1?.06:max(0,w.hunger-.5*share));w.thirst*=.6;feel(w,'fed',share);return w}

// ---- kept from one game to the next ------------------------------------------------------------------
// A short list of numbers for each of them; who he is follows from his name alone.
const KEEP=['hunger','thirst','tired','company','bored','joy','sad','anger','fear','stress','health']
export function pack(w){
 const o=[KEEP.map(k=>Math.round(w[k]*100)),Math.round(w.money),w.m?0:[...w.bonds].filter(([,b])=>abs(b.like)+abs(b.trust)>.03).map(([id,b])=>[id,Math.round(b.like*100),Math.round(b.trust*100)]),
  w.m?0:[...w.short.filter(e=>e.weight>=.4),...w.long].slice(-10).map(e=>[e.kind,e.who,Math.round(e.weight*100),e.times,Math.round(e.x??0),Math.round(e.z??0),Math.round(w.lived-e.t)]),Object.entries(w.habits).filter(([,v])=>abs(v)>.01).map(([k,v])=>[k,Math.round(v*1000)])]
 while(o.length>2&&(!o.at(-1)||!o.at(-1).length))o.pop();return o
}
export function unpack(w,o){
 if(!Array.isArray(o)||!Array.isArray(o[0]))return false
 const num=(v,d)=>Number.isFinite(v)?v:d;KEEP.forEach((k,i)=>{if(Number.isFinite(o[0][i]))w[k]=clamp(o[0][i]/100)});if(Number.isFinite(o[1]))w.money=max(0,o[1])
 if(w.m)return true
 for(const b of Array.isArray(o[2])?o[2]:[])if(Array.isArray(b))w.bonds.set(b[0],{like:clamp(num(b[1],0)/100,-.6,.5),trust:clamp(num(b[2],0)/100,-.6,.5)})
 for(const e of Array.isArray(o[3])?o[3]:[])if(Array.isArray(e)&&EVENTS[e[0]])w.long.push({kind:e[0],who:e[1],weight:clamp(num(e[2],40)/100),times:num(e[3],1),x:num(e[4],0),z:num(e[5],0),t:w.lived-num(e[6],0),good:EVENTS[e[0]].good})
 for(const h of Array.isArray(o[4])?o[4]:[])if(Array.isArray(h))w.habits[h[0]]=clamp(num(h[1],0)/1000,-.12,.12)
 return true
}
