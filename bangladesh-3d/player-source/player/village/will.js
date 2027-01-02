// A will of their own. plan.js lays out what each of them has to do that day;
// this is what goes through his head meanwhile. Everybody has his nature, what
// he lacks grows with the time (company, rest, something to drink, something to
// see), he knows whom he likes and whom he does not greet, and he keeps his eyes
// open. Out of all that is possible where he is, he chooses by himself what is
// worth most to him now, leaves his way for it, and goes back to his work.
// Nobody is told what to do, and nothing here waits for him who plays.
// Who he is, what he lacks and feels and what he owns is kept in npc/brain: here it
// only says what those of the village can do about it.
import {onRoad,sites} from '../school/plan.js'
import {nature,liking,grow,decide,hash} from '../npc/brain/person.js'
import {TALK} from '../brain.js'
export {nature,liking,grow,decide,hash}
const {sin,cos,atan2,hypot,min,max,abs,PI,floor}=Math

const TEA=10,WORKS=/sow|weed|hoe/
export function wills({out,s,ph,me,now,fight,say,lines,told,near}){
 const book=new Map(),since=new Map(),met=new Map(),done={greet:0,join:0,play:0,look:0,rest:0,tea:0,help:0,care:0,visit:0,snub:0,news:0,eat:0,quarrel:0,endure:0,shared:0,see:0,mend:0,part:0,duty:0,event:0,deed:0,fetch:0,flee:0,watch:0},pairs=new Set(),F=ph.folk
 let turn=0,visited=-60,cared=-60,pair=0
 const key=(a,b)=>a<b?a+'|'+b:b+'|'+a,d2=(p,q)=>hypot(p.px-q.px,p.pz-q.pz)
 const sortOf=p=>p.a.student?'child':p.a.role==='woman'?'woman':'man'
 const head=(id,sort)=>{let w=book.get(id);if(!w){const q=k=>hash(id+k);book.set(id,w={id,nature:nature(id,sort),company:q('1'),thirst:q('2')*.8,tired:q('3')*.6,bored:q('4'),play:q('5'),next:now()+q('6')*4,log:[]});if(book.size>600)book.delete(book.keys().next().value)}return w}
 const will=p=>F?.of(p)||head(p.a.id,sortOf(p))
 // What a wish is worth to him as he feels just now; what it costs him counts too.
 const worth=(w,k,v,o)=>F?F.weigh(w,k,v,o):v
 const like=(p,q)=>F?F.like(p,q):liking(p.a.id,q.a.id,!!p.a.home&&p.a.home===q.a.home,since.get(key(p.a.id,q.a.id))||0)
 const warm=(p,q,v)=>{if(F){F.relate(will(p),q.a.id,v);F.relate(will(q),p.a.id,v);return}const k=key(p.a.id,q.a.id);since.set(k,min(.4,max(-.4,(since.get(k)||0)+v)))}
 const note=(w,k,who)=>{w.log.push([k,who??null,now()]);if(w.log.length>8)w.log.shift();done[k]++;F?.note(k,w)}
 // May he leave what he is at? Not in prayer or on the way to it, not at table or
 // in bed, not with a load, an animal, a net or a customer; not when he is late already.
 const STAYS=/meal|quilt|basket|linen|book|cook|dishes|bed|lie|angle|net|pour|scrub|load|steer|steady|buy|attend/
 function free(p){
  const g=p.leg;return !!g&&!p.fray&&!p.down&&!p.hid&&!p.heed&&!p.stranger&&!p.astray&&!p.refuge&&!p.afloat&&!(p.dread>now())&&p.px===p.px&&p.px!==undefined&&p.py!==undefined&&p.lag<(p.held_?200:24)&&!p.shelve
   &&g.dress!=='white'&&!g.pray&&!g.bed&&!g.room&&!g.bathing&&!g.wet&&!g.wash&&!g.recite&&!g.sermon&&!g.listens&&!g.rig&&!g.shop&&(!g.tool||g.tool==='broom'||g.tool==='hoe')&&!g.bench&&!STAYS.test(g.clip||'')&&p.o&&p.o.y!==p.o.y&&p.src?.role!=='friday'
 }
 const quiet=()=>me.on&&!ph.brain?.scene&&!ph.fray?.tense&&!(s.fight>0)&&!s.custody
 const open=(x,z,y)=>ph.ways.free(x,z,y)&&!onRoad(x,z)&&!ph.danger.over(x,y,z,.5)
 // A place beside the way where two can stand, as near to both as there is.
 function aside(x,z,y,r=4.5){for(let d=0;d<=r;d+=.75)for(let i=0;i<(d?10:1);i++){const a=i*.628+d,X=x+sin(a)*d,Z=z+cos(a)*d;if(open(X,Z,y)&&open(X+.6,Z,y)&&open(X-.6,Z,y)&&!out.people.some(p=>p.px!==undefined&&!p.hid&&hypot(p.px-X,p.pz-Z)<.5&&!free(p)))return {x:X,z:Z}}return null}
 // ---- the things he may do ---------------------------------------------------------
 // Each is one head for fray.js, which walks him there and back: aim() tells it
 // where he goes or how he stands, and null when he has had enough.
 function begin(p,kind,long,aim,end){
  const m={will:kind,p,t:0,stuck:0,live:true,over:false};m.aim=(_,x,y,z,dt)=>{m.t+=dt;if(!m.over&&(!/visit|care|deed/.test(kind)&&ph.attention?.spoken?.(x,z,y)||m.t>long||m.stuck>2||!quiet()))m.over=true;const q=m.over?null:aim(m,x,y,z,dt);if(!q){if(!m.ended){m.ended=m.over=true;m.live=false;F?.learn(will(p),kind,m.stuck>2?-1:1);end?.(m)}}else if(q.go&&F)q.pace*=F.vigour(will(p));return q}
  fight.join(p,m);return m
 }
 const to=(x,z,X,Z,pace=1.15)=>({go:true,x:X,z:Z,yaw:atan2(X-x,Z-z),pace})
 // Two stand together and talk; whoever likes them both may come and join.
 function meet(p,q,duty){
  const c=aside((p.px+q.px)/2,(p.pz+q.pz)/2,p.ground);if(!c)return false
  const a=atan2(p.px-q.px,p.pz-q.pz),good=like(p,q),c_={at:c,ring:[],a,t0:now(),till:0,long:7+16*good*(will(p).nature.social+will(q).nature.social)/2,said:0,who:[]}
  const enter=(o,i)=>{const turn=a+[0,PI,PI/2,-PI/2][i],X=c.x+sin(turn)*.45,Z=c.z+cos(turn)*.45,slot={o,x:X,z:Z,there:false};c_.ring.push(slot);c_.who.push(o)
   slot.m=begin(o,'greet',60,(m,x,y,z)=>{
    const l=hypot(X-x,Z-z);if(!slot.there&&l>.3){if(m.t>14)return null;return to(x,z,X,Z,l>5?1.5:1.15)}slot.there=true
    const here=c_.ring.filter(e=>e.there&&!e.m?.over);if(here.length>1&&!c_.till)c_.till=now()+c_.long
    if(duty&&c_.till&&!c_.dealt&&now()>c_.till-c_.long*.35){c_.dealt=true;duty()}
    if(c_.till?now()>c_.till+slot.i*.35:m.t>15)return null
    if(c_.till&&here.length<2)return null
    // He looks at the one who is speaking, and at the other when he speaks himself.
    const on=here.filter(e=>e.o!==o),speaker=here[floor((now()-c_.t0)/3.1)%here.length],e=speaker&&speaker.o!==o?speaker:on[0]
    m.mate=e?.o||null;m.says=speaker?.o===o
    if(!e)return {yaw:atan2(c.x-x,c.z-z),clip:'idle'}
    return {yaw:atan2(e.o.px-x,e.o.pz-z),clip:speaker?.o===o?'talk':'chat'}
   },()=>{if(c_.ring.every(e=>!e.m||e.m.over))pairs.delete(c_)});slot.i=i}
  c_.enter=enter;enter(p,0);enter(q,1);pairs.add(c_);pair++
  for(const [x,y] of [[p,q],[q,p]]){const w=will(x);w.company=max(0,w.company-.75);w.bored*=.5;note(w,'greet',y.a.id)}
  warm(p,q,.04);const before=F?.news.stats.told;F?.met(p,q);met.set(key(p.a.id,q.a.id),now());if(F){const n=F.news.stats.told-before;done.news+=n;if(n)c_.long+=5
   // It is he who plays they talk about, and he stands near enough to hear it.
   c_.about=n>0&&[p,q].some(o=>[...will(o).knows?.values()||[]].some(e=>e.who==='player'&&/hit|run|rob/.test(F.news.list.get(e.i)?.kind)))}else{tell(p,q);tell(q,p)}return true
 }
 // What one has lived through with him who plays, the other knows afterwards.
 function tell(p,q){const M=ph.memory,bad=M?.bad(p)||0;if(bad>3&&like(p,q)>.45&&!(M.bad(q)>1)){M.heard?.(q);done.news++}}
 // Children run after each other until they are out of breath.
 function play(p,q){
  const c={x:p.px,z:p.pz},g={it:q,goal:null,swap:0,end:now()+11+9*hash(p.a.id+now())},y=p.ground
  const point=()=>{for(let i=0;i<14;i++){const a=Math.random()*6.283,d=2.5+Math.random()*5,X=c.x+sin(a)*d,Z=c.z+cos(a)*d;if(open(X,Z,y)&&hypot(X-g.it.px,Z-g.it.pz)>2)return {x:X,z:Z}}return null}
  for(const o of [p,q])begin(o,'play',26,(m,x,_,z,dt)=>{
   const other=o===p?q:p;if(now()>g.end||!other.fray||other.down)return null
   if(now()<g.swap)return {yaw:atan2(other.px-x,other.pz-z),clip:'idle'}
   if(g.it===o){const l=hypot(other.px-x,other.pz-z);if(l<.95){g.it=other;g.goal=null;g.swap=now()+.7;return {yaw:atan2(other.px-x,other.pz-z),clip:'idle'}}return to(x,z,other.px,other.pz,2.7)}
   if(!g.goal||hypot(g.goal.x-x,g.goal.z-z)<.6)g.goal=point();if(!g.goal)return {yaw:atan2(other.px-x,other.pz-z),clip:'idle'}
   return to(x,z,g.goal.x,g.goal.z,2.45)
  })
  for(const [x,o] of [[p,q],[q,p]]){const w=will(x);w.play=0;w.tired=min(1,w.tired+.3);F?.feel(w,'game');note(w,'play',o.a.id)}warm(p,q,.06);return true
 }
 // He stops and looks: at a vehicle that comes by, at somebody he knows, at him.
 function look(p,at){const w=will(p),long=1.8+2.4*w.nature.curious;w.bored=0;note(w,'look');begin(p,'look',long,(m,x,y,z)=>{const q=at();return q&&{yaw:atan2(q.x-x,q.z-z),clip:m.t>.8&&w.nature.curious>.6?'watch':'idle'}});return true}
 // Tired of walking, he sits down on his heels beside the way for a while.
 function rest(p){const c=aside(p.px+1.2*cos(p.yaw||0),p.pz-1.2*sin(p.yaw||0),p.ground,3.5);if(!c)return false;const w=will(p),yaw=(p.yaw||0)+1.2*(w.nature.calm-.5);w.tired=0;note(w,'rest');begin(p,'rest',11+16*w.nature.lazy,(m,x,y,z)=>hypot(c.x-x,c.z-z)>.35&&!m.sat?to(x,z,c.x,c.z):(m.sat=true,{yaw,clip:'attend'}));return true}
 // A glass of water or tea: to the stall, a few words, and on.
 function tea(p,c){const w=will(p);if(F&&!F.pay(w,c.shop||null,TEA,'tea'))return false;w.thirst=0;w.stress*=.7;note(w,'tea');begin(p,'tea',40,(m,x,y,z)=>{if(!m.sat&&hypot(c.x-x,c.z-z)>.45)return to(x,z,c.x,c.z,1.25);m.sat??=m.t;return m.t-m.sat>9+6*w.nature.calm?null:{yaw:atan2(c.fx-x,c.fz-z),clip:(m.t-m.sat)%6<2.4?'talk':'idle'}});return true}
 // Hungry he looks where there is something to be had: bought at a stall, at home,
 // or with what a friend gives him. He has thought out the whole way before he goes.
 const FOOD={1:15,10:50,11:20},HOMES=new Map(sites.map(h=>[h.id,h]))
 // He goes out of his way for a shop whose keeper he likes, and past the one of his enemy.
 function stall(p,money){let b=null,m=26;for(const o of ph.village?.stores||[]){const at=F?.people.get('shop-'+o.id),is=at&&F.standing(p,at),far=is==='enemy'?20:is==='friend'?-5:0;const price=FOOD[o.type];if(!price||price>money)continue;const e=o.matrix.elements,d=hypot(e[12]-p.px,e[14]-p.pz);if(d<m+6)for(const x of [-.8,.5,1.7,-1.9]){const X=e[0]*x+e[8]*2.5+e[12],Z=e[2]*x+e[10]*2.5+e[14],l=hypot(X-p.px,Z-p.pz)+far;if(l<m&&open(X,Z,p.ground)){m=l;b={x:X,z:Z,fx:e[12],fz:e[14],price,d:max(0,l-far),shop:'shop-'+o.id};break}}}return b}
 function yard(p){const h=HOMES.get(p.a.home?.id);if(!h)return null;const d=hypot(h.gate[0]-p.px,h.gate[1]-p.pz);if(d>34)return null;for(const k of [.55,.35,.2]){const x=h.gate[0]+(h.door[0]-h.gate[0])*k,z=h.gate[1]+(h.door[1]-h.gate[1])*k;if(open(x,z,p.ground))return {x,z,fx:h.gate[0],fz:h.gate[1],d}}return null}
 function hungry(p){
  const w=will(p),all=stall(p,1e9),own=stall(p,w.money),home=yard(p);let from=null
  if(!own&&all)for(const q of out.people)if(q!==p&&free(q)&&d2(p,q)<9&&q.a.role!=='talib'&&(!from||d2(p,q)<d2(p,from))&&F.gives(q,p,all.price))from=q
  const shop=own||all,way=F.means(w,{price:shop?.price,shop:shop&&shop.d,home:home&&home.d,food:w.house.pantry+w.house.purse,giver:from&&d2(p,from)})
  return way&&{way:way.path,cost:way.cost,shop,home,from}
 }
 function eat(p,c){
  const w=will(p),l=[...c.way];note(w,'eat');F.aim(w,'eat',w.hunger,l.join('>'));let at=null,t0=0
  // Whom he asks stands still for him and hears him out.
  const asked=c.from&&l.includes('ask')?begin(c.from,'help',30,(m,x,y,z)=>l.includes('ask')||m.t<1?{yaw:atan2(p.px-x,p.pz-z),clip:m.near?'talk':'idle'}:null):null
  begin(p,'eat',75,(m,x,y,z,dt)=>{
   const k=l[0];if(!k)return null
   if(k==='ask'){const q=c.from,d=hypot(q.px-x,q.pz-z);if(q.down||!asked||asked.over)return null;if(d>1.1)return to(x,z,q.px,q.pz,1.25);asked.near=true;t0+=dt;if(t0>3){t0=0;l.shift();if(!F.share(q,p,c.shop.price))return null;done.shared++}return {yaw:atan2(q.px-x,q.pz-z),clip:'talk'}}
   if(k==='shop'||k==='home'){at=k==='shop'?c.shop:c.home;const d=hypot(at.x-x,at.z-z);if(l[1]==='ask'&&d>2){const n=l.shift();l.splice(1,0,n);return to(x,z,c.from.px,c.from.pz)}if(d>.45)return to(x,z,at.x,at.z,1.3);l.shift();return {yaw:atan2(at.fx-x,at.fz-z),clip:'idle'}}
   if(!t0){if(k==='buy'){if(!F.pay(w,c.shop.shop,c.shop.price,'food'))return null}else m.share=F.serve(w)}
   t0+=dt;if(t0>13){l.shift();F.eat(w,m.share??1);return null}
   return {yaw:atan2(at.fx-x,at.fz-z),clip:t0%4.2<3?(p.lib?.clips.bite?'bite':'eat'):'idle'}
  });return true
 }
 // Out of the rain by a way round corners, when no roof lies open before him.
 function dry(p,q,long){const slot=ph.shelter.take(q);begin(p,'dry',long+20,(m,x,y,z)=>{if(!m.there&&hypot(q.x-x,q.z-z)>.35)return to(x,z,q.x,q.z,2.3);m.there??=m.t;return m.t-m.there>long||!ph.sky.raining()&&m.t-m.there>4?null:{yaw:q.yaw,clip:'idle'}},()=>ph.shelter.leave(slot));return true}
 const rows=new Set()
 // ---- the duties of his trade (npc/brain/life.js says which) -----------------------------
 // With somebody: they stand together, and before they part it is settled. Alone: he
 // squats down by the crop or looks over what there is to look over. For the errand of
 // a child there has to be a shop.
 const fields=new Map(),crop=p=>{const h=HOMES.get(p.a.home?.id);if(p.farm)return !onRoad(p.px,p.pz);if(!h)return false;const k=floor(p.px/6)+':'+floor(p.pz/6);let v=fields.get(k);if(v===undefined){v=!onRoad(p.px,p.pz)&&hypot(h.gate[0]-p.px,h.gate[1]-p.pz)<28;if(fields.size>900)fields.clear();fields.set(k,v)}return v}
 function work(p){
  const w=will(p),l=[];for(const q of out.people)if(q!==p&&q.px!==undefined&&d2(p,q)<11&&abs(p.ground-q.ground)<.6&&free(q)){const v=will(q);if(v.sort!==w.sort&&w.sort!=='child'&&v.sort!=='child'&&p.a.home!==q.a.home)continue;l.push({w:v,b:q,d:d2(p,q)})}
  const shop=w.sort==='child'?stall(p,1e9):null,c=F.duty(w,{list:l,field:crop(p),shop:!!shop});if(!c)return null
  return {k:'duty',worth:c.worth,go:()=>{
   if(c.with){const q=c.with.b;if(!free(q)||!meet(p,q,()=>F.fulfil(w,c.with.w,c.k)))return false}
   else if(c.D.shop){begin(p,'duty',45,(m,x,y,z)=>{if(!m.sat&&hypot(shop.x-x,shop.z-z)>.45)return to(x,z,shop.x,shop.z,1.6);if(!m.sat){m.sat=m.t;F.fulfil(w,shop.shop&&F.of(shop.shop),c.k)}return m.t-m.sat>5?null:{yaw:atan2(shop.fx-x,shop.fz-z),clip:'talk'}})}
   else{const yaw=(p.yaw||0)+.9;begin(p,'duty',c.D.time,m=>{if(!m.fin&&m.t>c.D.time*.7){m.fin=true;F.fulfil(w,null,c.k)}return {yaw,clip:c.D.does==='attend'||m.t>2.5?'attend':'idle'}})}
   note(w,'duty',c.k);return true}}
 }
 // ---- what happens before him ----------------------------------------------------------------
 // To him who lies there, or for somebody who can help, or away from it, or only so
 // near that he can see it. Afterwards he goes back to what he was at.
 const reach=(p,e)=>F.around(p.px,p.pz,18,(o,b)=>b!==p&&/police|teacher|elder|imam|shopkeeper|chairman|officer/.test(o.who.job)&&!F.news.known(o,e.i)&&!(b.fray||b.down))[0]
 function clearWay(p,x,z,d){for(let i=0;i<9;i++){const a=atan2(p.px-x,p.pz-z)+(i%2?1:-1)*Math.ceil(i/2)*.38;for(const r of [d,d*.6]){const X=p.px+r*sin(a),Z=p.pz+r*cos(a);if(open(X,Z,p.ground)&&ph.ways.line(p.px,p.pz,p.ground,X,Z)!==null)return {x:X,z:Z}}}return null}
 function stirred(p){
  const w=will(p),ev=w.event;if(!ev)return false;const e0=ev.e,lies=()=>{const v=e0.whom&&F.queue.find(q=>q.w.id===e0.whom)?.b;return v&&(v.down&&v.down.k!=='stand'||v.fall)?v:null}
  const t=reach(p,e0),a=F.answer(w,{lying:!!lies(),reach:!!t,road:onRoad(p.px,p.pz)});if(a&&a.k!=='help')w.left={id:a.e.whom,t:now()};if(!a||a.k==='ignore'||a.d>24)return false
  const e=a.e,body=()=>lies()&&F.where(lies())||e,face=(x,z,clip)=>{const b=body();return {yaw:atan2(b.x-x,b.z-z),clip}};note(w,'event',e.kind)
  if(a.k==='help'){const v=lies();note(w,'help',e.whom)
   if(v?.down&&!out.people.some(o=>o.fray?.tend===v)&&out.people.includes(v)){const f=fight.enlist(p);f.will=true;f.tend=v;f.tended=0;f.cared=false;return true}
   begin(p,'help',34,(m,x,y,z)=>{const b=body();if(!m.there&&hypot(b.x-x,b.z-z)>1.25)return to(x,z,b.x,b.z,2.6);if(!m.there){m.there=m.t;if(a.v){F.event('helped',a.v,{who:w.id});F.relate(a.v,w.id,.1)}}return m.t-m.there>(lies()?15:5)?null:face(x,z,lies()?'attend':'talk')});return true}
  if(a.k==='fetch'){note(w,'fetch',t.w.id);begin(p,'fetch',40,(m,x,y,z)=>{const q=m.told?body():F.where(t.b);if(!q)return null;if(!m.there&&hypot(q.x-x,q.z-z)>(m.told?3:1.4))return to(x,z,q.x,q.z,2.7);if(!m.told){m.told=m.t;F.gossip(w,t.w,{again:1});F.summon(t.w,e)}if(m.t-m.told<2)return {yaw:atan2(q.x-x,q.z-z),clip:'talk'};if(!m.there&&hypot(body().x-x,body().z-z)>3)return to(x,z,body().x,body().z,2.2);m.there??=m.t;return m.t-m.there>6?null:face(x,z,'watch')});return true}
  if(a.k==='part'){for(const r of rows)if(!r.over&&r.p!==p&&r.q!==p&&hypot(r.p.px-e.x,r.p.pz-e.z)<4)return part(p,r);begin(p,'part',22,(m,x,y,z)=>{if(!m.there&&hypot(e.x-x,e.z-z)>1.6)return to(x,z,e.x,e.z,2.2);if(!m.there){m.there=m.t;const o=e.who&&F.people.get(e.who);if(o&&a.v)F.ties.mend(o,a.v,.05)}return m.t-m.there>5?null:{yaw:atan2(e.x-x,e.z-z),clip:'talk'}});return true}
  if(a.k==='flee'||a.k==='aside'){const c=clearWay(p,e.x,e.z,a.k==='flee'?10:2.2);if(!c)return false;note(w,'flee',e.kind);begin(p,'flee',a.k==='flee'?16:6,(m,x,y,z)=>{if(!m.there&&hypot(c.x-x,c.z-z)>.5)return to(x,z,c.x,c.z,a.k==='flee'?2.9:2);m.there??=m.t;return m.t-m.there>(a.k==='flee'?4+4*(1-w.nature.courage):1.5)?null:{yaw:atan2(e.x-x,e.z-z),clip:a.k==='flee'&&m.t-m.there<1.8?'cower':'idle'}});return true}
  // To look at it: as near as others do who do not help, each at a place of his own.
  const long=6+7*w.nature.curious,near=a.d<5?null:wayTo(p,{i:{x:e.x,z:e.z}});if(a.d>26)return false
  note(w,'watch',e.kind);w.bored=0;begin(p,'watch',long+12,(m,x,y,z)=>{if(near&&!m.there&&hypot(near.x-x,near.z-z)>.5)return to(x,z,near.x,near.z,1.6);m.there??=m.t;return m.t-m.there>long?null:{yaw:atan2(e.x-x,e.z-z),clip:m.t-m.there>1&&w.nature.curious>.4?'watch':'idle'}});return true
 }
 // Two who cannot stand each other, and one of them in a rage: words, no fists.
 function quarrel(p,q){
  const row={p,q,t:now(),over:false};rows.add(row);F.happen('quarrel',{who:p,whom:q,x:p.px,y:p.ground,z:p.pz})
  const w=will(p);note(w,'quarrel',q.a.id);for(const [x,o] of [[p,q],[q,p]])begin(x,'quarrel',7+2*hash(x.a.id),(m,X,_,Z)=>o.fray&&!o.down&&!row.over?{yaw:atan2(o.px-X,o.pz-Z),clip:(m.t%4.4<2.2)===(x===p)?'scold':'idle'}:null)
  for(const [x,o] of [[p,q],[q,p]]){F.feel(will(x),'quarrel',.5);F.remember(will(x),'quarrel',{who:o.a.id})}w.anger*=.55;warm(p,q,-.10);F.standing(p,q);F.standing(q,p);met.set(key(p.a.id,q.a.id),now());return true
 }
 // Somebody who is fond of both goes between them, and they let it be.
 function part(p,row){
  const w=will(p);note(w,'part',row.p.a.id);begin(p,'part',16,(m,x,y,z)=>{
   const a=row.p,b=row.q,X=(a.px+b.px)/2,Z=(a.pz+b.pz)/2,l=hypot(X-x,Z-z);if(!m.there&&l>1.15){if(row.over||!a.fray&&!b.fray)return null;return to(x,z,X,Z,2)}
   if(!m.there){m.there=m.t;if(!row.over){row.over=true;F.ties.mend(will(a),will(b),.07);for(const o of [a,b]){F.relate(will(o),w.id,.06);F.happen('peace',{who:p,whom:o,x,y,z})}}}
   return m.t-m.there>4?null:{yaw:atan2(X-x,Z-z),clip:'talk'}});return true
 }
 // He goes over to the one he fell out with; the other takes his hand, or does not.
 function mend(p,q){
  const w=will(p),v=will(q),yes=F.ties.accept(w,v);note(w,'mend',q.a.id);met.set(key(p.a.id,q.a.id),now())
  const other=begin(q,'greet',26,(m,x,y,z)=>m.t>20||m.off?null:{yaw:atan2(p.px-x,p.pz-z),clip:m.near?m.t%4<2.2?'talk':'chat':'idle'})
  begin(p,'mend',26,(m,x,y,z)=>{const l=hypot(q.px-x,q.pz-z);if(!m.there&&l>.95){if(other.over)return null;return to(x,z,q.px,q.pz,1.3)}m.there??=m.t;other.near=true
   const t=m.t-m.there;if(t>2.5&&!m.done){m.done=true;if(yes){F.ties.mend(w,v);F.standing(w,v);F.standing(v,w);F.gossip(w,v);F.happen('peace',{who:p,whom:q,x,y,z})}else{F.feel(w,'refused');F.relate(w,v.id,-.02);other.off=true}}
   if(t>(yes?9:3.6)){other.off=true;return null}return {yaw:atan2(q.px-x,q.pz-z),clip:t<1.6?'salam':t%4<2?'talk':'chat'}});return true
 }
 // A cry, and he has not seen what it was: he goes to where it came from, asks those
 // who were there, and stands about for a while.
 // Only as far as the way is open before him: he need not stand there, he wants to see.
 function wayTo(p,c){
  const dx=c.i.x-p.px,dz=c.i.z-p.pz,l=hypot(dx,dz)||1,most=min(17,l-3-2*hash(p.a.id+'r'));let to=null
  for(let d=.6;d<most;d+=.6){const X=p.px+dx/l*d,Z=p.pz+dz/l*d;if(!ph.ways.free(X,Z,p.ground)||ph.danger.over(X,p.ground,Z,.5))break;if(d>1.5&&open(X,Z,p.ground))to={x:X,z:Z}}
  return to
 }
 function see(p,c){
  const w=will(p),{x:X,z:Z}=c.to;c.e.looked=true;note(w,'see');w.bored=0
  begin(p,'see',46,(m,x,y,z)=>{if(!m.there&&hypot(X-x,Z-z)>.5)return to(x,z,X,Z,1.7);m.there??=m.t;const t=m.t-m.there;if(t>1.5&&!m.asked){m.asked=true;let b=null,d=8;for(const q of out.people)if(q!==p&&!q.hid&&d2(p,q)<d&&F.news.known(will(q),c.i)?.who){d=d2(p,q);b=q}if(b){m.by=b;F.gossip(will(b),w,{again:3,most:2})}}
   return t>7+6*w.nature.curious?null:m.by&&t<5?{yaw:atan2(m.by.px-x,m.by.pz-z),clip:'talk'}:{yaw:atan2(c.i.x-x,c.i.z-z),clip:'watch'}});return true
 }
 // He goes up to him who plays: because he likes him, or because he lies there.
 function visit(p,why){
  const w=will(p);if(why==='care')cared=now();else visited=now();note(w,why);w.company=max(0,w.company-.5)
  begin(p,why,why==='care'?16:15,(m,x,y,z)=>{
   const dx=x-me.x,dz=z-me.z,l=hypot(dx,dz)||1;if(why==='visit'&&(l>11||me.speed>2.4||me.wide>.5)||why==='care'&&!s.fall&&m.said)return m.t>1&&l<3&&!m.bye?(m.bye=m.t,{yaw:atan2(-dx,-dz),clip:'idle'}):m.bye&&m.t-m.bye<1.2?{yaw:atan2(-dx,-dz),clip:'idle'}:null
   if(l>1.75&&!m.there)return to(x,z,me.x+dx/l*1.35,me.z+dz/l*1.35,why==='care'?2.6:1.25);m.there=true
   if(!m.said){m.said=m.t;if(why==='care')say(p,lines.shock[floor(Math.random()*lines.shock.length)]);else{p.known=true;say(p,'আসসালামু আলাইকুম!')}}
   else if(why==='visit'&&!m.more&&m.t-m.said>3.4&&s.voice?.quiet!==false){m.more=true;told(p)}
   if(m.t-m.said>(why==='care'?6:8.5))return null
   return {yaw:atan2(-dx,-dz),clip:why==='visit'&&m.t-m.said<1.6?'salam':(m.t-m.said)%4<2.6?'talk':'idle'}
  });return true
 }
 // Something he has promised to somebody, or a mission wants of him: npc/brain/deeds.js
 // says step by step where he goes and what he does; he is the one who does it.
 const idle=f=>!f||!f.mind&&!f.tend&&!f.hit&&(f.will||f.home),able=p=>idle(p.fray)&&!p.foe?.away&&!p.foe?.quarrel&&!(p.foe?.angry>0)&&!p.down&&!p.hid&&!p.afloat&&p.px===p.px&&p.px!==undefined&&p.py!==undefined&&!p.leg?.pray&&!p.leg?.bed&&!p.leg?.room&&!p.leg?.rig&&!p.leg?.wet&&!p.leg?.bathing
 function deed(p,w){
  const d=w.deed;if(!d||!able(p))return false;p.heed=null
  // While nobody saw him he has gone on: there he is now.
  if(d.x!==undefined&&!d.drawn&&p.dist>30&&hypot(d.x-p.px,d.z-p.pz)>4){p.px=d.x;p.pz=d.z;p.ground=p.py=ph.level?.(d.x,d.z)??p.ground}
  const at={x:0,y:0,z:0};note(w,'deed',d.kind);begin(p,'deed',d.till+30,(m,x,y,z,dt)=>{if(w.deed!==d)return null;at.x=x;at.y=y;at.z=z;const o=F.deeds.step(d,at,dt);return o&&(o.go?to(x,z,o.x,o.z,o.pace):{yaw:o.yaw??p.yaw,clip:o.clip})});return true
 }
 // ---- what he sees, and what he makes of it -------------------------------------------
 function think(p){
  const w=will(p),n=w.nature,t=now(),moving=p.leg.k==='move',wishes=[];w.next=t+1.1+1.4*n.calm
  if(F&&w.event&&stirred(p))return
  const fresh=(k,d)=>!w.log.some(e=>e[0]===k&&t-e[2]<d),slack=moving?0:.06
  // Somebody lies there and nobody is with him: that goes before everything else.
  // (What he has just thought about it stands for a while.)
  const hurt=out.people.find(q=>q!==p&&q.down&&!(w.left&&t-w.left.t<20&&w.left.id===F?.of(q)?.id)&&q.down.k!=='stand'&&!q.hid&&d2(p,q)<13&&!out.people.some(o=>o.fray?.tend===q));if(hurt&&n.sort!=='child'&&fresh('help',20))wishes.push({k:'help',worth:worth(w,'help',.7+.5*n.kind),go:()=>{note(w,'help',hurt.a.id);const f=fight.enlist(p);f.will=true;f.tend=hurt;f.tended=0;f.cared=false;return true}})
  const d=hypot(p.px-me.x,p.pz-me.z),same=abs(me.y-p.ground)<1.1
  if(s.fall&&same&&d<11&&n.sort!=='child'&&t-cared>12&&(ph.memory?.bad(p)||0)<2)wishes.push({k:'care',worth:worth(w,'care',.7+.45*n.kind-d*.02),go:()=>visit(p,'care')})
  // Who is near him: whom he likes he stops for, whom he does not like he does not see.
  for(const q of out.people){
   if(q===p||q.px===undefined||q.hid||q.down)continue;const l=d2(p,q);if(l>9)continue
   const kin=like(p,q),k=key(p.a.id,q.a.id),last=met.get(k)??-999
   if(!free(q)||will(q).nature.sort==='child'!==(n.sort==='child'))continue
   if(n.sort==='child'){if(l<8&&fresh('play',75)&&will(q).play>.3&&w.play>.45)wishes.push({k:'play',worth:worth(w,'play',.35+.5*w.play+.3*kin-l*.02),go:()=>play(p,q)});continue}
   if(F&&(w.anger>.45&&kin<.3||w.anger>.2&&F.standing(w,will(q))==='enemy')&&l<4.5&&n.sort==='man'&&will(q).nature.sort==='man'&&t-last>60&&fresh('quarrel',120))wishes.push({k:'quarrel',worth:.3+.75*w.anger*(.6+.6*n.temper)-.3*n.calm,go:()=>quarrel(p,q)})
   if(F&&n.sort===will(q).nature.sort&&l<8&&abs(p.ground-q.ground)<.6&&w.anger<.3&&F.bond(w,q.a.id).like<-.06&&t-last>150&&fresh('mend',300))wishes.push({k:'mend',worth:worth(w,'greet',.28+.42*n.kind+.25*n.patient-.35*n.pride+(F.kin(p,q)?.25:0)),go:()=>mend(p,q)})
   if(t-last<240||abs(p.ground-q.ground)>.6)continue
   if(kin<.2){if(l<3&&moving){met.set(k,t);done.snub++}continue}
   // A man does not stop a woman of another house on the road.
   if(n.sort!==will(q).nature.sort&&p.a.home!==q.a.home)continue
   // Somebody he is fond of looks sad: he does not go by.
   const low=F?max(0,will(q).sad-.25):0;wishes.push({k:'greet',worth:worth(w,'greet',.55*w.company+.25*will(q).company+.45*kin-l*.035+slack+.8*low*n.kind),go:()=>meet(p,q)})
  }
  if(F&&n.sort!=='child'){
   for(const r of rows){if(t-r.t>12){rows.delete(r);continue}if(r.over||r.p===p||r.q===p||d2(p,r.p)>13)continue;wishes.push({k:'part',worth:worth(w,'help',.22+.4*n.kind+.3*n.courage+.25*max(like(p,r.p),like(p,r.q))),go:()=>part(p,r)})}
   const c=F.news.wonder(w,p.px,p.pz,24);if(c&&(c.to=wayTo(p,c))&&!out.people.some(o=>o.fray?.mind?.will==='see'&&++c.n>3))wishes.push({k:'see',worth:worth(w,'look',.34+.5*n.curious+.1*n.courage-c.d*.005,{at:null}),go:()=>see(p,c)})
  }
  for(const c of pairs)if(c.ring.length<4&&c.till-t>6&&n.sort!=='child'&&c.ring.every(e=>!e.m.over&&will(e.o).nature.sort===n.sort)){const l=hypot(c.at.x-p.px,c.at.z-p.pz);if(l<9)wishes.push({k:'join',worth:worth(w,'join',.6*w.company+.4*max(...c.who.map(o=>like(p,o)))-l*.03),go:()=>{const a=c.a+(c.ring.length===2?PI/2:-PI/2);if(!open(c.at.x+sin(a)*.58,c.at.z+cos(a)*.58,p.ground))return false;c.enter(p,c.ring.length);c.till+=5;w.company=max(0,w.company-.6);note(w,'join');return true}})}
  if(F&&w.hunger>.6&&!p.a.room){
   if(fresh('eat',200)&&fresh('endure',45)){const c=hungry(p);if(c)wishes.push({k:'eat',worth:worth(w,'eat',.18+.78*w.hunger-.12*c.cost),go:()=>eat(p,c)});else if(w.hunger>.8){note(w,'endure');F.feel(w,'hungry',.6);F.aim(w,'endure',w.hunger,'no money, nobody to ask')}}
  }
  if(w.thirst>.75){const l=p.par?.places?.tea||[];let b=null,m=22;for(const q of l){const e=q.out?.[0]||q.p,r=hypot(e[0]-p.px,e[1]-p.pz);if(r<m&&open(e[0],e[1],p.ground)){m=r;b={x:e[0],z:e[1],fx:q.p[0],fz:q.p[1]}}}if(!b&&F){const q=stall(p,1e9);if(q)b=q}if(b&&n.sort==='man')wishes.push({k:'tea',worth:worth(w,'tea',w.thirst*.85-m*.008,{cost:TEA,at:b}),go:()=>tea(p,b)})}
  if((moving||F&&(p.leg.work||WORKS.test(p.leg.clip||'')))&&w.tired>.8&&n.sort!=='woman'&&fresh('rest',60))wishes.push({k:'rest',worth:worth(w,'rest',.4+.3*w.tired+.15*n.lazy+(n.sort==='child'?.05:0)),go:()=>rest(p)})
  // He stands there quite alone, and is somebody one likes to talk to.
  if(same&&d<9&&d>1.5&&me.speed<.3&&near()>5&&t-visited>150&&n.sort==='man'&&!s.riding&&!s.visit&&!s.sleep&&!s.fall&&(ph.memory?.bad(p)||0)<1&&fresh('visit',600))wishes.push({k:'visit',worth:worth(w,'visit',.3+.5*n.social+(ph.memory?.recall(p)?.[0]==='good'?.4:0)+(F?.standing(w,'player')==='friend'?.35:0)-d*.02),go:()=>visit(p,'visit')})
  if(w.bored>.7&&fresh('look',26)){
   const c=ph.danger.list?.find(c=>c.v>1.5&&hypot(c.x-p.px,c.z-p.pz)<15&&abs(c.y-p.ground)<2);if(c)wishes.push({k:'look',worth:worth(w,'look',.3+.45*n.curious),go:()=>look(p,()=>({x:c.x,z:c.z}))})
   else if(same&&d<10&&(me.speed>3.2||s.riding)&&me.on)wishes.push({k:'look',worth:worth(w,'look',.25+.45*n.curious),go:()=>look(p,()=>me)})
  }
  if(F&&fresh('duty',60)&&!wishes.some(x=>/quarrel|mend|part|see/.test(x.k))){const c=work(p);if(c)wishes.push(c)}
  // What comes later may offer more than is written here.
  if(F)for(const o of F.offered(w,{p,x:p.px,z:p.pz,begin,to}))if(o.go)wishes.push(o)
  w.wishes=wishes;const best=decide(wishes.sort((a,b)=>b.worth-a.worth));if(!best)return
  for(const x of wishes)if(x.worth>=.62&&x.go()){if(F&&x.k!=='eat')F.aim(w,x.k,x.worth);return}
 }
 // ---- a little in every frame ------------------------------------------------------------
 function tick(dt){
  const l=out.people;if(!l.length||!ph.ways||!ph.danger)return
  // What grows in them, one sixth of them at a time.
  if(!F){turn=(turn+1)%6;for(let i=turn;i<l.length;i+=6){const p=l[i];if(p.a?.id!==undefined&&p.leg&&p.dist<90)grow(will(p),dt*6,p.leg.k==='move')}}
  if(!quiet())return
  let busy=0;for(const p of fight.active)if(p.fray?.mind?.will||p.fray?.will)busy++
  // Nobody goes on chatting while somebody lies in the road beside him.
  if(F)for(const p of fight.active){const m=p.fray?.mind,ev=m&&/^(greet|look|see|tea|play|rest|join|visit|duty|watch|deed)$/.test(m.will)&&!p.fray.home&&!p.down&&will(p).event;if(!ev||!/^(accident|hit|run|fight|rob|danger)$/.test(ev.e.kind)||m.hears===ev.e||!p.px)continue
   m.hears=ev.e;if(m.will==='watch'&&!ev.asked)continue
   if(stirred(p)&&p.fray.mind!==m){m.over=m.ended=true;m.live=false}}
  // At a counter, or with somebody on a bench: he cannot leave it, but he turns and looks.
  if(F)for(const p of l){const g=p.leg,ev=p.dist<48&&g?.k==='stay'&&!p.fray&&!p.down&&!p.hid&&!g.room&&!g.pray&&/^(talk|chat|idle)$/.test(g.clip||'')&&p.a?.id!==undefined&&will(p).event;if(!ev||p.stare?.e===ev.e||!/^(accident|hit|run|fight|rob|quarrel|danger)$/.test(ev.e.kind)||free(p))continue
   const d=hypot(ev.e.x-p.px,ev.e.z-p.pz);if(d>22||!ev.saw&&d>12)continue;const n=will(p).nature;p.stare={e:ev.e,x:ev.e.x,z:ev.e.z,from:now()+.2+.7*hash(p.a.id+'s'),till:now()+3+8*n.curious*(1-d/40)};note(will(p),'watch',ev.e.kind)}
  if(F)for(const d of F.deeds.live)if(!d.drawn||F.age-d.held>.5){const b=F.deeds.body(d.w);if(b?.par&&b.dist<190)deed(b,d.w)}
  // Two or three thoughts a frame are enough; near him first come, first served.
  let left=2;for(let i=0;i<l.length&&left&&busy<9&&fight.active.size<13;i++){const p=l[(i+(tick.at||0))%l.length];if(p.dist<48&&p.a?.id!==undefined&&free(p)&&now()>will(p).next&&!(p.wx?.k&&p.wx.k!=='under'&&!will(p).event)){left--;tick.at=(i+(tick.at||0)+1)%l.length;const was=fight.active.size;think(p);if(fight.active.size>was)busy+=fight.active.size-was}}
  // What they say to each other, when nobody else is speaking.
  for(const c of pairs){if(!c.till||c.said>2||now()<(c.next||0))continue;const h=c.ring.filter(e=>e.there&&!e.m.over);if(h.length<2||h[0].o.dist>15)continue
   if(s.voice&&!s.voice.quiet)continue;if(h[0].o.a.role==='woman'||h[0].o.a.student){c.said=9;continue}
   const [q,a]=c.about&&!c.said?[TALK.whisper[1],TALK.whisper[3]]:lines.pairs[floor(Math.random()*lines.pairs.length)];c.said+=1;s.voice?.aired?.();if(say(h[0].o,q)){c.next=now()+max(2.4,q.length*.1)+8;c.reply={o:h[1].o,line:a,at:now()+max(2.2,q.length*.1)}}}
  for(const c of pairs)if(c.reply&&now()>c.reply.at){const r=c.reply;c.reply=null;if(r.o.dist<16&&r.o.fray?.mind)say(r.o,r.line)}
 }
 return {stirred,work,meet,tick,will,begin,to,dry,play,hungry,stall,free,like,done,pairs,think,get busy(){return [...fight.active].filter(p=>p.fray?.mind?.will||p.fray?.will).length}}
}
