// Who goes shopping. The shops that lie together share their customers: these
// come from the houses round about, stand at the counter or sit on the bench,
// go on to the next shop with their bag, and home again. A shop has two or
// three of them in its busy hours, one or none in the slack ones, and nobody
// while the men are at prayer or at night. Each day is worked out beforehand,
// like the others: legs that follow each other without a gap.
import {byRoad,polyline,sites as houses} from '../school/plan.js'
import {outer} from '../../land.js'
import {START,BREAK,PRAYERS,between,friday,SERMON} from './plan.js'
const {sin,cos,hypot,min,max,floor,PI,round}=Math
const random=k=>()=>{k=k+0x6D2B79F5|0;let t=Math.imul(k^k>>>15,1|k);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const door=(b,x,z)=>[b.x+x*cos(b.a)+z*sin(b.a),b.z-x*sin(b.a)+z*cos(b.a)]
// [from, to, how busy], for each kind of shop. The day begins at 430, dusk is at 1730.
const FOOD=[[440,720,1],[720,1080,.45],[1300,1740,1],[1740,2060,.5]],TRADE=[[440,1080,.6],[1290,1700,.85],[1700,2040,.4]]
const BUSY={0:[[440,1080,.6],[1290,1760,1],[1760,2330,.7]],1:[[435,720,1],[720,1080,.5],[1290,1620,1],[1840,2350,1]],2:FOOD,3:FOOD,4:FOOD,5:TRADE,6:TRADE,7:TRADE,8:[[500,1080,.5],[1290,1700,.6],[1700,2330,.7]],9:[[500,1080,.6],[1290,1700,1],[1840,2080,.6]],
 10:[[440,600,.7],[860,1080,1],[1290,1600,.4],[1860,2320,.9]],11:[[600,1080,.4],[1290,1700,.9],[1850,2280,.8]],12:TRADE,13:[[560,1080,.6],[1290,1760,.8],[1840,2280,.6]],14:TRADE,15:[[460,1080,.6],[1290,1720,.9]],16:TRADE,17:[[1290,1760,1],[1840,2120,.8]]}
const rush=(type,t)=>{for(const [a,b,k] of BUSY[type]||TRADE)if(t>=a&&t<b)return k;return 0}
// How many are wanted there: two or three when it is busy.
export const wanted=(type,t,r)=>{const k=rush(type,t),u=r();return !k?0:k>.8?u<.12?1:u<.62?2:3:k>.55?u<.14?0:u<.45?1:u<.88?2:3:u<.35?0:u<.75?1:2}
// Where a man would only be sent: women do not sit at the tea stall.
const MEN=new Set([1,9,10,12,14,16]),SITS=new Set([1,9,10,11]),BAG=new Set([0,2,3,4,5,6,8,11,14,15,16])
// ---- which shops lie together ---------------------------------------------------
export function clusters(stores){
 const left=stores.map(b=>({b,x:b.matrix.elements[12],z:b.matrix.elements[14]})),out=[]
 while(left.length){
  const l=[left.shift()]
  while(l.length<9){let k=-1,d=34;left.forEach((q,i)=>{for(const p of l){const e=hypot(p.x-q.x,p.z-q.z);if(e<d&&hypot(l[0].x-q.x,l[0].z-q.z)<75){d=e;k=i}}});if(k<0)break;l.push(left.splice(k,1)[0])}
  out.push({i:out.length,shops:l.map(q=>q.b),x:l.reduce((s,p)=>s+p.x,0)/l.length,z:l.reduce((s,p)=>s+p.z,0)/l.length})
 }
 return out
}
// What they ask for, by the kind of shop, and what the shopkeeper says to it.
export const ORDERS={0:['এক কেজি ডাল আর আধা লিটার তেল দেন','চিনির কেজি এখন কত?'],1:['কড়া কইরা এক কাপ চা দেন','চায়ে চিনি একটু কম দিয়েন'],2:['বেগুন কত কইরা দিতেছেন?','আধা কেজি কাঁচা মরিচ দেন'],3:['মাছটা টাটকা তো?','এই রুই মাছটা মাপেন দেখি'],4:['এক ডজন কলা দেন','আমগুলা মিষ্টি হইব তো?'],5:['পাঁচ কেজি চাল মাইপা দেন'],6:['এই কাপড়টা একটু দেখান তো','আর কোনো রঙ আছে নাকি?'],7:['জামাটা কবে নিতে পারমু?'],8:['জ্বরের ওষুধ দেন তো'],9:['চুলটা একটু ছোট কইরা দেন'],10:['এক প্লেট ভাত আর মাছ দেন'],11:['আধা কেজি মিষ্টি প্যাকেট কইরা দেন'],12:['চাকাটা লিক হইছে, একটু দেইখা দেন'],13:['একশ টাকা রিচার্জ কইরা দেন'],14:['এক কেজি পেরেক দেন'],15:['একটা খাতা আর একটা কলম দেন'],16:['ধানের ভালো বীজ আছে নাকি?'],17:['ঝাল বেশি দিয়া এক প্লেট দেন']}
export const HAGGLE=['দাম একটু কমান না!']
export const KEEPER={give:['দিতেছি, একটু দাঁড়ান'],good:['একদম ভালো জিনিস, নিশ্চিন্তে নেন'],price:['এর চেয়ে কমে পারমু না, কেনা দামও ওঠে না']}
// Asked about the thing he praises it, asked for less he refuses; asked when, or
// what it costs, he says he will see to it.
export const answerOf=l=>HAGGLE.includes(l)?KEEPER.price:/(টাটকা|হইব) তো|আছে নাকি/.test(l)?KEEPER.good:[KEEPER.give[0]]
let all=null
const length=w=>w.reduce((s,p,i)=>i?s+hypot(p[0]-w[i-1][0],p[1]-w[i-1][1]):0,0)
// The houses they come from: near enough to walk, not all the same.
function*from(c){
 all??=[...houses.map(h=>({id:h.id,door:h.door,gate:h.gate})),...outer.sites.filter(h=>h.kind==='home').map(h=>({id:h.id,door:door(h,0,.7),gate:h.access[0]}))]
 const near=all.map(h=>[hypot(h.gate[0]-c.x,h.gate[1]-c.z),h]).filter(e=>e[0]<330).sort((a,b)=>a[0]-b[0]).slice(0,26),out=[]
 for(const [,h] of near){yield;const w=byRoad(h.gate,[c.x,c.z]);if(w&&length(w)<330)out.push(h);if(out.length>=14)break}
 return out
}
// ---- where they stand and sit, and the way from there to the road -----------------
export function*open(c,{ways,level}){
 const spots=new Map(),jobs=[]
 for(const b of c.shops){
  yield;const e=b.matrix.elements,at=(x,z)=>[e[0]*x+e[8]*z+e[12],e[2]*x+e[10]*z+e[14]],w=byRoad(at(0,5),at(0,5.1))?.[0];if(!w)continue
  const ask=(p,o,y=level(...p))=>jobs.push({b,o,p,j:ways.ask({x:p[0],y,z:p[1]},{x:w[0],y:level(w[0],w[1]),z:w[1]},{most:30}),w})
  if(SITS.has(b.type))for(const q of b.benches){
   if(q.chair&&b.type===9&&spots.has(b.id+'c'))continue;if(q.chair)spots.set(b.id+'c',1)
   // Beside whoever else sits there.
   const inner=q.clone().applyMatrix4(b.inverse).z<0,k=q.chair?0:inner?.2:.36,x=q.x+k*cos(q.a),z=q.z-k*sin(q.a),step=[x+.64*sin(q.a),z+.64*cos(q.a)];ask(step,{seat:true,chair:q.chair,p:[x,z,q.y-.445,q.a]},max(level(...step),q.y-.62))
  }
  // In front of what lies there, or at the counter.
  const z=[2,3,4,5].includes(b.type)?.98:.64
  for(const x of b.type===1?[-2.05]:b.type===9?[]:SITS.has(b.type)?[-2.05,-.45]:[-2.1,-1.2,-.3]){const p=at(x,z);ask(p,{p:[...p,NaN,b.a+PI]})}
 }
 for(let n=0;jobs.some(q=>!q.j.done)&&n<1500;n++)yield 'wait'
 const shops=[]
 for(const b of c.shops){
  const l=jobs.filter(q=>q.b===b&&q.j.done&&q.j.way?.whole).map(q=>({key:b.id,shop:b.id,type:b.type,...q.o,out:[...(q.o.seat?[q.p]:[]),...q.j.way.points.map(p=>[p.x,p.z]).slice(1),[q.w[0],q.w[1]]]}))
  for(const q of jobs)if(q.b===b&&!q.j.done)q.j.dead=true
  if(l.length)shops.push({b,spots:l})
 }
 c.open=shops;c.homes=yield*from(c)
 const r=random(c.i*991+17),n=c.homes.length?min(44,round(shops.length*4)+6):0
 c.people=Array.from({length:n},(_,k)=>{const woman=r()<.32,look=woman?r()<.5?'04':'02':['05','06','03'][k%3];return {k,woman,look,home:c.homes[(k*5+floor(r()*3))%c.homes.length],own:r(),shade:r(),phase:r(),pace:1.05+.3*r(),shirt:floor(r()*7)}})
 c.trips=new Map();return c
}
// Who is there already when the day begins: a few for every shop that opens early.
// The day before ends with their coming.
function early(c,day){
 const r=random(c.i*131+day*577+3),out=new Map(),left=c.people.map(a=>a.k)
 for(const [i,o] of c.open.entries()){const k=wanted(o.b.type,460,r);for(let n=0;n<min(3,k,o.spots.length)&&left.length>8;n++){const j=left.findIndex(k=>{const a=c.people[k];return !a.woman||!MEN.has(o.b.type)&&!o.spots[n].seat});if(j<0)break;out.set(left.splice(j,1)[0],[i,n])}}
 return out
}
// ---- one day ---------------------------------------------------------------------
export function*market(c,day,most=3){
 const r=random(c.i*7919+day*977+5),fri=friday(day),plan=new Map()
 // While the prayer is said only some still buy, the women and those of another faith; on Friday not during the sermon either.
 const quiet=PRAYERS.map(q=>[(fri&&q.id==='dhuhr'?SERMON.from:q.jamaat)-34,q.jamaat+48]),stays=a=>a.woman||a.own<.34,shut=(a,b,who)=>!(who&&stays(who))&&quiet.some(([x,y])=>a<y&&b>x)
 const way=(A,B,own)=>{const id=A.p.slice(0,2).map(v=>v.toFixed(1))+'>'+B.p.slice(0,2).map(v=>v.toFixed(1))+floor(own*3);let p=c.trips.get(id);if(!p)c.trips.set(id,p=between(A,B,floor(own*3)/3));return p}
 const men=c.people.map(a=>({a,home:a.house??={key:a.home.id,p:[a.home.door[0],a.home.door[1],NaN,0],out:[[...a.home.gate]]},t:START,here:null,legs:[],been:[],bag:false}))
 for(const m of men)m.here=m.home
 const shops=c.open.map(o=>({...o,taken:o.spots.map(()=>START),n:0,until:0}))
 {const e=early(c,day);for(const m of men){const s=e.get(m.a.k);if(s){const o=shops[s[0]];m.here=o.spots[s[1]];m.t=START+20+170*r();m.legs.push({dress:'day',k:'stay',t0:START,t1:m.t,clip:m.here.seat?'bench':'idle',p:m.here.p,shop:o.b.id,type:o.b.type,...(m.here.seat?{bench:true,sociable:true}:{work:'buy',counter:true})});o.taken[s[1]]=m.t+2.5;m.been.push(o.b.id)}}}
 const push=(m,g)=>{m.legs.push({dress:'day',...g});m.t=g.t1}
 const stay=(m,to,clip,o={})=>{if(to>m.t+.05)push(m,{k:'stay',t0:m.t,t1:to,clip,p:m.here.p,...o})}
 const walk=(m,to)=>{const p=way(m.here,to,m.a.own);if(p.length>.05)push(m,{k:'move',t0:m.t,t1:m.t+p.length/m.a.pace+.45,clip:'walk',path:p,ramp:.35,v:m.a.pace,...(m.bag&&{tool:'bag'})});m.here=to}
 const goHome=m=>{walk(m,m.home);m.bag=false;m.been=[]}
 function visit(m,o,i,now){
  const q=o.spots[i],far=way(m.here,q,m.a.own).length/m.a.pace+.45,start=max(m.t,now),there=start+far,long=q.seat?140+130*r():88+80*r()
  if(there<o.taken[i])return false
  if(there+long>2390&&there<2700||shut(there-10,there+long,m.a)||!rush(o.b.type,there+long*.4))return false
  stay(m,start,'idle',m.here===m.home?{hid:true}:m.here.gone?{hid:true}:m.idle||{});walk(m,q)
  const S={shop:o.b.id,type:o.b.type},end=m.t+long
  if(q.seat)while(m.t<end-1)stay(m,min(end,m.t+30+30*r()),r()<.5?'bench':'bench-talk',{...S,bench:true,sociable:true,chair:q.chair,...(o.b.type===1&&{cup:true}),...(o.b.type===10&&{plate:true}),...(o.b.type===11&&{plate:true})})
  else{stay(m,m.t+7+4*r(),'talk',{...S,work:'buy',counter:true});while(m.t<end-1)stay(m,min(end,m.t+9+12*r()),r()<.35?'talk':r()<.4?'chat':'idle',{...S,work:'buy',counter:true})}
  if(!q.seat&&BAG.has(o.b.type))m.bag=true
  o.taken[i]=m.t+2.5;m.waits=0;m.been.push(o.b.id);return true
 }
 const open=(o,m,at)=>o.spots.map((q,i)=>i).filter(i=>o.taken[i]<=at&&!(m.a.woman&&(MEN.has(o.b.type)||o.spots[i].seat))),count=(o,t)=>o.taken.filter(e=>e>t+3).length
 for(let t=START;t<2380;t+=8){
  yield
  for(const o of shops){if(t>=o.until){o.n=min(most,o.spots.length,o.near=wanted(o.b.type,t+90,r));o.until=t+(o.near?90+110*r():16)}}
  for(const o of shops.map(o=>[r(),o]).sort((a,b)=>a[0]-b[0]).map(e=>e[1])){
   // He sets out while the one before him is still being served.
   if(count(o,t+38)>=o.n)continue
   // First whoever is done next door, then one from home.
   const free=men.filter(m=>m.t<=t+4&&!m.been.includes(o.b.id)&&m.been.length<8).map(m=>[(m.here===m.home?300:0)+hypot(m.here.p[0]-o.spots[0].p[0],m.here.p[1]-o.spots[0].p[1])+40*r(),m]).sort((a,b)=>a[0]-b[0])
   for(const [,m] of free.slice(0,4)){const l=open(o,m,t+50);if(!l.length)continue;yield;if(visit(m,o,l[floor(r()*l.length)],t))break}
  }
  // Others only pass through: to see somebody in another house, and back again.
  if(t>520&&t<2200&&c.homes.length>2)for(const m of men)if(m.here===m.home&&m.t<=t-20&&r()<.035&&!shut(t,t+120,m.a)){
   const h=c.homes[floor(r()*c.homes.length)];if(h===m.a.home)continue
   yield;stay(m,t,'idle',{hid:true});walk(m,h.call??={key:h.id,gone:true,p:[h.door[0],h.door[1],NaN,0],out:[[...h.gate]]});stay(m,m.t+60+120*r(),'idle',{hid:true})
  }
  for(const m of men)if(m.here!==m.home&&m.t<=t+2){
   if(m.here.gone){yield;goHome(m);continue}
   // Nothing free next door just now: he looks about a little longer, if it is still open.
   const q=m.here;if(m.been.length<8&&(m.waits=(m.waits||0)+1)<4&&rush(q.type,t+30)&&!shut(t,t+30,m.a)&&!q.seat){const o=shops.find(o=>o.b.id===q.shop),i=o.spots.findIndex(e=>e===q);if(o.taken[i]<=m.t+3){stay(m,m.t+18,'chat',{shop:q.shop,type:q.type,work:'buy',counter:true});o.taken[i]=m.t+2.5;continue}}
   m.waits=0;yield;goHome(m)}
 }
 const next=early(c,day+1);for(const m of men){if(m.here!==m.home)goHome(m);const e=next.get(m.a.k);if(e){const q=c.open[e[0]].spots[e[1]],d=way(m.home,q,m.a.own).length/m.a.pace+.45;stay(m,BREAK-d-3-40*m.a.own,'idle',{hid:true});walk(m,q);stay(m,BREAK,q.seat?'bench':'idle',{...(q.seat&&{bench:true})})}else stay(m,BREAK,'idle',{hid:true});plan.set(m.a.k,m.legs)}
 c.last=shops;return plan
}
