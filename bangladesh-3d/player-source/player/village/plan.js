// The day of the people round every mosque: when they pray, wash, fish, visit
// each other and sleep. Nothing here draws anything, so that all of it can be
// checked without the game (check-parish.mjs). Every man, the imam and the
// muezzin too, has his whole day laid out before it begins.
import {DAY,byRoad,polyline,sites,smooth,sample,along} from '../school/plan.js'
import {outer} from '../../land.js'
import {live} from './household.js'
const {sin,cos,PI,hypot,atan2,min,max,floor,abs}=Math
const random=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const shuffle=(l,r)=>{const a=[...l];for(let i=a.length-1;i>0;i--){const j=floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
// ---- when -------------------------------------------------------------------
// Their day begins in the forenoon and goes on through the night until after the
// prayer before sunrise: seconds count on past the end of the clock's day.
// `call` is how long the call itself lasts, as recorded, from first word to last.
export const START=430,BREAK=START+DAY
export const PRAYERS=[
 {id:'dhuhr',name:'যোহর',azan:532,call:154,jamaat:727,rakat:4},
 {id:'asr',name:'আসর',azan:1090,call:154,jamaat:1248,rakat:4},
 {id:'maghrib',name:'মাগরিব',azan:1620,call:154,jamaat:1778,rakat:3},
 {id:'isha',name:'এশা',azan:2110,call:154,jamaat:2266,rakat:4,quick:true},
 {id:'fajr',name:'ফজর',azan:2600,call:188,jamaat:DAY+63,rakat:2}]
// The sermon on Friday, and the second call to prayer before it.
export const SERMON={from:689,to:724}
export const turn=t=>t<START?t+DAY:t                       // clock to their day
export const dayOf=(day,t)=>t<START?day-1:day              // and which one it is
// The game begins on a Thursday, so that the second day is a Friday.
const WEEK=['বৃহস্পতিবার','শুক্রবার','শনিবার','রবিবার','সোমবার','মঙ্গলবার','বুধবার']
export const weekday=day=>WEEK[(day%7+7)%7],friday=day=>(day%7+7)%7===1
// What the row does from the first takbir to the last greeting: [clip, seconds].
const UNIT=n=>[['qiyam',n],['to-ruku',1.1],['ruku',2.2],['rise',1.1],['itidal',.7],['to-sujud',1.7],['sujud',2.1],['to-jalsa',1],['jalsa',.8],['from-jalsa',.9],['sujud',2.1]]
export function rakats(count,quick){
 const n=quick?2.2:count>2?3.6:8,out=[['takbir',2.2]]
 for(let i=1;i<=count;i++){const sits=i===count||i===2;out.push(...UNIT(n),...(sits?[['to-jalsa',1]]:[['up',1.7]]));if(i===2&&count>2)out.push(['jalsa',3],['up-jalsa',1.6])}
 out.push(['jalsa',quick?4:6],['tasleem',7]);if(!quick)out.push(['dua-sit',9]);return out
}
export const lasts=(count,quick)=>rakats(count,quick).reduce((s,[,d])=>s+d,0)
// ---- where --------------------------------------------------------------------
// Half turned towards the one who speaks.
const clampTurn=(p,to)=>{const d=atan2(to[0]-p[0],to[1]-p[1])-p[3];return max(-.5,min(.5,atan2(sin(d),cos(d))*.6))}
const spot=(b,x,z)=>[b.x+x*cos(b.a)+z*sin(b.a),b.z-x*sin(b.a)+z*cos(b.a)]
const MAIN={x:-141,z:44,a:82.22571387800696*PI/180}
// Points of a mosque's own ground plan; `in` and `at` are metres above the ground.
function plan(b){
 const big=b.main,p=(x,z,y,yaw)=>[...spot(b,x,z),y,yaw===undefined?undefined:b.a+yaw],H=big?2.52:2.15,G=2
 const rows=[],n=big?6:5
 for(let j=0;j<n;j++){const row=[];for(let k=big?-12:-10;k<=(big?12:10);k++){
   const x=k*.66,z=big?-2.75+j*1.25:-4.95+j*1.28
   if(big&&abs(abs(x)-3.7)<.5&&min(abs(z+3),abs(z-2.5),abs(z-.9+3),abs(z-.9-2.5))<.6)continue
   if(!big&&z>1.1&&abs(x)>3.4)continue
   row.push({j,x,z,p:p(x,z,H,PI)})}
  rows.push(row.sort((a,c)=>abs(a.x)-abs(c.x)))}
 const enter=big?[[0,18.6],[0,10.5,G],[0,8.6,H],[0,5.9,H],[0,4.75,H]]:[[0,10],[0,5,G],[0,3.7,H],[0,1.0,H]]
 return {id:b.id,big,x:b.x,z:b.z,a:b.a,label:b.label,rows,slots:rows.flat(),enter:enter.map(([x,z,y])=>p(x,z,y)),floor:H,aisle:big?4.75:1.0
  ,imam:p(0,big?-4.55:-6.45,H,PI),mic:p(big?-1.75:1.9,big?-4.9:-7.2,H,PI),pulpit:big?p(2.16,-5.45,3.485,0):p(1.9,-6.9,H,0),slot:(x,z,yaw=PI)=>p(x,z,H,yaw)
  // Where the Quran is read aloud: sitting on the top step of the pulpit, the
  // feet two steps below; and where those sit who listen.
  ,foot:big?p(2.16,-3.72,H):p(1.9,-5.9,H),reader:big?p(2.16,-4.87,3.105,0):p(1.9,-6.9,H,0)
  ,around:(big?[[1.75,-2.75],[2.65,-2.7],[1,-2.35],[3.15,-1.95],[1.55,-1.8],[2.35,-1.7],[.75,-1.35]]:[[1.45,-5.15],[2.35,-5.15],[.7,-5.5],[3.1,-5.5],[1.05,-4.35],[1.9,-4.2],[2.75,-4.35]]).map(([x,z])=>p(x,z,H,atan2((big?2.16:1.9)-x,(big?-5.4:-6.9)-z)))
  ,horns:big?[p(11.1,6,2+14.9)]:[p(-7.14,3,2+9.1),p(7.14,3,2+9.1)]
  // Where sandals are left: on wooden shelves on the veranda, right and left.
  ,racks:big?{x:6.64,z:6.55,first:.188,rise:.29,rows:4,cols:8,stand:7.22}:{x:5.35,z:2.36,first:.13,rise:.29,rows:3,cols:6,stand:3.02}
  ,wash:big?[-2,-1,0,1,2].map(k=>({p:p(-13.15,3+k*1.23,2.32,-PI/2),out:[p(-11.4,3+k*1.23),p(-10.9,10.5),p(-3,14.5)]})):[0,1,2].map(k=>({p:p(-8.75,-3.4+k*1.7,NaN,-PI/2),out:[p(-8.6,-2+k*1.7),p(-8.75,5.6),p(-4,8.2)]}))
  ,yard:big?[p(4.6,13.4,NaN,-.6),p(5.8,14.3,NaN,-2.2),p(-4.8,12.4,NaN,.6),p(-3.9,13.5,NaN,-2.6)]:[p(3.4,6.4,NaN,-.6),p(4.5,7.2,NaN,-2.2),p(-3.6,6.4,NaN,.6),p(-2.7,7.4,NaN,-2.6)]
  ,road:b.road,walk:spot(b,0,big?18.6:10)}
}
// The n-th place for a pair of sandals: the middle shelves fill first. The very
// first one, on either side, is kept for him who plays.
export function shelf(m,n){
 const q=m.racks,s=n%2?1:-1,i=n>>1,c=i%q.cols,r=[2,1,3,0].filter(j=>j<q.rows)[(i/q.cols|0)%q.rows],x=s*(q.x-(q.cols-1)*.145+c*.29)
 return {n,x,side:s,p:m.slot(x,q.z).slice(0,2).concat(m.floor+q.first+q.rise*r),at:m.slot(x,q.stand),yaw:m.a+PI}
}
export const shelves=m=>m.racks.rows*m.racks.cols*2
// From the road to the door by way of the shelves.
const porch=(m,n)=>{const s=shelf(m,2*(2+(n>>1)%(m.racks.cols-2))+n%2),k=s.side,a=m.enter;return m.big?[a[0],a[1],a[2],m.slot(.5*k,7.65),s.at,m.slot(.7*k,7.0),a[3],a[4]]:[a[0],a[1],a[2],m.slot(.4*k,3.2),s.at,m.slot(3.0*k,2.7),m.slot(2.6*k,m.aisle)]}
const masjids=outer.sites.filter(s=>s.kind==='masjid')
export const MOSQUES=[{...MAIN,id:'main',main:true},{x:-295.3,z:247.6,a:-3.006,id:'west'},{x:387.1,z:-111,a:2.842,id:'east'},...masjids.map((s,i)=>({x:s.x,z:s.z,a:s.a,id:'m'+i,label:s.label}))].map(plan)
// ---- one neighbourhood ----------------------------------------------------------
const FIRST='করিম রহিম জব্বার সালাম কাদের মজিদ হাশেম আলম বাদশা রফিক শফিক জলিল মান্নান সোবহান হারুন কামাল জামাল বশির নুরু আজিজ'.split(' ')
const COATS=['#ffffff','#fbf7ea','#fffdf4','#f4ead8','#ffffff','#e8f0f7','#a9c0da','#b5bf98','#c9ab84','#6d83a8','#a7a9a6','#8fb5ac','#b98f86','#5f6e62','#d9cfa6','#c4b6d6'],SHIRTS=['#8fa9b8','#9aa67e','#c9a67a','#a88f8a','#7f93a8','#b9b08f','#8aa39a','#c2b8a6']
// Who lives round a mosque. Made when he first comes near, a little at a time:
// `yield`s between the steps, as `village` does too.
export const now=g=>{for(;;){const n=g.next();if(n.done)return n.value}}
export function*parish(m,seed=1){
 const r=random(seed*7919+floor(m.x)*31+floor(m.z)),all=[...sites.map(s=>({...s,near:true})),...outer.sites.filter(s=>s.kind==='home').map(s=>({id:s.id,x:s.x,z:s.z,a:s.a,n:s.variant,front:.7,access:s.access,door:spot(s,0,.7),gate:s.access[0],small:true}))]
 const close=all.map(b=>({b,d:hypot(b.gate[0]-m.walk[0],b.gate[1]-m.walk[1])})).filter(e=>e.d<(m.big?235:190)).sort((a,b)=>a.d-b.d).slice(0,m.big?60:40)
 // The nearest by road, for they have to be there in time.
 for(const [i,e] of close.entries()){const w=byRoad(e.b.gate,m.walk);e.l=w?w.reduce((s,p,i)=>i?s+hypot(p[0]-w[i-1][0],p[1]-w[i-1][1]):0,0)+hypot(w[0][0]-e.b.gate[0],w[0][1]-e.b.gate[1]):1e9;if(i%4===3)yield}
 const homes=shuffle(close.sort((a,b)=>a.l-b.l).slice(0,14).map(e=>e.b),r),people=[],daily=m.big?21:16,extra=m.big?42:16
 const add=o=>{const i=people.length;people.push({i,id:m.id+'-'+i,phase:r(),shade:r(),pious:r(),own:r(),pace:(m.big?1.5:1.34)+r()*.2,...o})}
 add({role:'imam',look:'03',home:null,coat:'#ffffff',name:'ইমাম সাহেব'})
 add({role:'muezzin',look:'05',home:null,coat:'#f2f6ea',name:'মুয়াজ্জিন'})
 if(homes.length)for(let i=0;i<daily+extra;i++){
  const student=i%5===3,look=student?['b1','b2','b3','b4'][floor(r()*4)]:['05','06','03','05','06'][i%5]
  add({role:i<daily?'man':'friday',look,student,home:homes[i%homes.length],coat:COATS[floor(r()*COATS.length)],shirt:SHIRTS[floor(r()*SHIRTS.length)],lungi:!student&&r()<.6,name:FIRST[floor(r()*FIRST.length)]+(student?'':' মিয়া')})
 }
 for(let i=0;i<min(13,homes.length);i++)add({role:'woman',look:i%2?'04':'02',home:homes[(i*3+1)%homes.length],shade:r()})
 const key=floor(r()*1e6)
 // Boys who live at the mosque and learn the Quran there.
 for(let i=0;i<(m.big?4:2);i++)add({role:'talib',n:i,student:true,look:['b2','b4','b1','b3'][i],home:null,coat:['#ffffff','#eef2f4','#f4f0e2','#e6eee8'][i],shirt:SHIRTS[i%SHIRTS.length],name:FIRST[(i*3+1)%FIRST.length]})
 return {m,people,homes,seed:key}
}
// Everything between two places: out of the one, along the road, into the other.
const flip=l=>[...l].reverse()
export function between(A,B,keep){
 // Within one yard nobody goes round by the gate.
 const own=A.key===B.key,a=own&&B.yard?(A.out||[]).slice(0,A.steps||1):A.out||[],b=own&&A.yard?(B.out||[]).slice(0,B.steps||1):B.out||[],from=a.at(-1)||A.p,to=b.at(-1)||B.p
 let mid=[];if(A.key===B.key&&A.key)mid=[];else if(hypot(from[0]-to[0],from[1]-to[1])>1.5){const w=byRoad(from,to)||[]
  // To the left of the road, a little differently each.
  const shifted=w.map(([x,z,wd],i)=>{const p=w[max(0,i-1)],q=w[min(w.length-1,i+1)],dx=q[0]-p[0],dz=q[1]-p[1],l=hypot(dx,dz)||1,o=max(.1,min(wd/2-.45,.35+keep*1.3));return [x+dz/l*o,z-dx/l*o]})
  mid=shifted.length>2?smooth(shifted):shifted}
 const pts=[A.p,...a,...mid.map(([x,z])=>[x,z,NaN]),...flip(b),B.p].map(p=>[p[0],p[1],p[2]??NaN]),out=[pts[0]]
 for(const p of pts.slice(1))if(hypot(p[0]-out.at(-1)[0],p[1]-out.at(-1)[1])>.05)out.push(p)
 return polyline(out)
}
// Into the row: along the free aisle behind, then forward to his place.
// Straight back from his place to the aisle, but round a pillar that stands there.
const lane=(m,x,z)=>{if(!m.big||z>2.2||abs(abs(x)-3.7)>.62)return [m.slot(x,m.aisle)];const c=x<0?-1:1,w=c*(abs(x)<3.7?2.95:4.45);return [m.slot(w,z+.45),m.slot(w,m.aisle)]}
export const seatIn=(m,s)=>({key:'mosque',p:s.p,out:[...lane(m,s.x,s.z).map(p=>p.slice(0,3)),...flip(porch(m,m.slots.indexOf(s)))],row:s.j})
// ---- one day ----------------------------------------------------------------------
// `places`: {ponds:[{stands,waters}], baths:Map(home→place)}, found by the game.
// Legs like those of the school: stay at p, or move along a path; `dress` is
// 'white' for prayer, 'day' otherwise, and `hid` means he is indoors.
// Who will not come after all, or only when it has begun, is known once the day
// is laid out; then it is done again, so that the rows close up without him.
export function*village(par,places,day,known=new Map(),again=0){
 const {m,people}=par,r=random(par.seed+day*977),plan=new Map(),fri=friday(day)
 const men=people.filter(a=>a.role==='man'),ponds=places.ponds||[],trips=places.trips||(places.trips=new Map())
 // Some days nobody fishes here, on others two to five, some in the morning
 // and some in the afternoon; never the whole village.
 const anglers=ponds.length&&r()<.86?2+floor(r()*4):0,reach0=(a,p)=>hypot(a.home.gate[0]-p.x,a.home.gate[1]-p.z)*(.7+r()*.6),closest=(l,p)=>l.map(a=>({a,d:reach0(a,p)})).sort((x,y)=>x.d-y.d).map(e=>e.a),water=ponds.length?ponds[floor(r()*ponds.length)]:null,grown=water?closest(men.filter(a=>!a.student),water):[]
 for(const a of men)a.jobs=[]
 // Who shares a house shares the room: each has places of his own in it.
 {const n=new Map();for(const a of [...people].sort((a,b)=>(b.role==='woman')-(a.role==='woman')))if(a.home&&a.role!=='friday'){const k=n.get(a.home.id)||0;n.set(a.home.id,k+1);a.slot=k}}
 // Their hours at the water are kept free: who fishes then misses a prayer.
 grown.slice(0,anglers).forEach((a,i)=>{const late=i%2===(day%2),net=i%3===1&&water.casts.length>0;a.jobs.push({kind:'fish',pond:water,net,from:late?870+r()*60:DAY+112+r()*30,length:net?120+r()*40:150+r()*50})})
 const wet=ponds.filter(p=>p.waters.length),tank=wet.length?wet[floor(r()*wet.length)]:null
 if(tank)closest(men.filter(a=>!a.jobs.length),tank).slice(0,3+floor(r()*3)).forEach((a,i)=>a.jobs.push({kind:'bath',pond:tank,from:i<2?START+4+i*22:DAY+116+(i-2)*34+r()*20,length:52+r()*14}))
 const books=new Map(),used=new Map(),claim=(pond,kind)=>{const k=pond.id+kind,n=used.get(k)||0;used.set(k,n+1);return pond[kind][n%pond[kind].length]}
 const homeOf=a=>a.home&&a.home.room&&a.role!=='friday'&&a.slot<3?a.house??={key:a.home.id,room:a.home.room,steps:2,p:a.home.room.spots[a.slot][0],out:[...a.home.room.out,[...a.home.gate]]}:a.home?a.house??={key:a.home.id,hid:true,p:[...spot(a.home,0,a.home.front-1.2),a.home.near?2.32:NaN,a.home.a],out:[[...a.home.door],[...a.home.gate]]}:a.house??={key:'mosque',p:m.slot(a.role==='imam'?-1.7:a.role==='talib'?-4.3-.85*a.n:-3.2,m.big?-4.35:-6.6,a.role==='imam'?.5:.9),out:[m.slot(-.35,m.big?-4.2:-6.3).slice(0,3),...flip(m.enter)]}
 const way=(a,A,B)=>{const k=A.p.slice(0,2).map(v=>v.toFixed(1))+'>'+B.p.slice(0,2).map(v=>v.toFixed(1))+floor(a.own*3);let p=trips.get(k);if(!p)trips.set(k,p=between(A,B,floor(a.own*3)/3));return p}
 // Slots are given out in the order in which they will arrive.
 for(const [i,a] of people.entries())if(a.home){way(a,homeOf(a),seatIn(m,m.slots[0]));if(i%3===2)yield}
 const calls=PRAYERS.map((q,i)=>{
  const jumuah=fri&&q.id==='dhuhr',odds={fajr:.55,dhuhr:.66,asr:.66,maghrib:.88,isha:.74}[q.id]
  const go=people.filter(a=>a.role==='imam'||a.role==='muezzin'||a.role==='talib'||(a.role==='man'&&(jumuah||(a.pious*.6+r()*.4)<odds&&!(a.student&&q.id==='dhuhr'&&false)))||(a.role==='friday'&&jumuah)).filter(a=>known.get(a.id+q.id)!=='no')
  const order=go.filter(a=>a.home).map(a=>({a,d:way(a,homeOf(a),seatIn(m,m.slots[0])).length})).sort((x,y)=>(known.has(x.a.id+q.id)-known.has(y.a.id+q.id))||x.d-y.d)
  const seats=new Map();order.forEach(({a},n)=>seats.set(a,seatIn(m,m.slots[n+1<m.slots.length?n+1:m.slots.length-1])))
  people.filter(a=>a.role==='talib').forEach((a,k)=>seats.set(a,seatIn(m,m.slots[min(m.slots.length-1,order.length+1+k)])))
  return {...q,rakat:jumuah?2:q.rakat,jumuah,seats,order,end:q.jamaat+lasts(jumuah?2:q.rakat,q.quick)}
 })
 for(const a of people){
  yield
  const legs=[],home=homeOf(a);let here=home,t=START,dress='day'
  const stay=(until,clip,o={})=>{if(here.room&&!o.bathing){if(until>t+.01)t=live({push:g=>legs.push(g),t0:t,until,q:here.room,slot:a.slot,role:a.role==='woman'?'woman':a.student?'boy':'man',r,dress});return}if(until>t+.01){legs.push({k:'stay',t0:t,t1:until,clip,p:here.p,dress,...o,...(here.hid?{hid:true}:{})});t=until}}
  const walk=(to,by)=>{ // so as to be there at `by`, or as soon as he can
   const p=way(a,here,to),d=p.length/a.pace+.5;if(p.length<.05){here=to;return}
   if(by!==undefined&&by-d>t)stay(by-d,here.clip||'idle',here.more)
   legs.push({k:'move',t0:t,t1:t+d,clip:'walk',path:p,ramp:.35,dress,...(here.tool&&{tool:here.tool}),...(to.tool&&{tool:to.tool}),v:a.pace});t+=d;here=to}
  const change=to=>{if(dress===to)return;if(here!==home)walk(home);dress=to;stay(t+9,'idle')}
  const reach=(from,to)=>way(a,from,to).length/a.pace+.5
  // Behind the imam everybody follows in his own time, a little after him.
  const row=(c,from=t)=>{const lead=a.role==='imam';let u=c.jamaat;for(const [clip,d] of rakats(c.rakat,c.quick)){u+=d;const end=u+(lead?0:.12+.18*a.own+.5*r()*r());if(end>from+.15)stay(end,clip,{pray:c.id,cut:true})}},pray=c=>row(c)
  if(a.role==='imam'||a.role==='muezzin'||a.role==='talib'){
   dress='white'
   const lead=a.role==='imam',boy=a.role==='talib',ear=boy?1+a.n:0,late=boy?1.5+a.n*1.2:0,rest={...here,out:here.out.slice(0,1)},door=here.out;here=rest
   // Between the prayers the imam reads from the Quran, and the muezzin listens.
   const recite=until=>{if(until-t<40)return;const y={key:'mosque',p:m.reader,out:[m.foot]};here={...here,out:[]};walk(y);stay(until,m.big?'tilawat':'tilawat-mat',{recite:true});walk(rest)}
   const hear=(p,until)=>{if(until-t<40)return;here={...here,out:[]};walk({key:'mosque',p,out:[]},t+14+late);stay(until,'mat',{listens:'quran'});here={...here,out:[]};walk(rest)}
   for(const c of calls){
    const own=lead?{key:'mosque',p:m.imam,out:seatIn(m,{x:0,z:0,p:m.imam,j:0}).out}:boy?c.seats.get(a):seatIn(m,m.slots[0])
    const mic={key:'mosque',p:m.mic,out:own.out},inside=(to,by)=>{here={...here,out:[]};walk({...to,out:[]},by);here=to}
    // Between the prayers they sit there, and stand outside for a while.
    if(here!==rest){here={...here,key:'mosque',out:[]};if(c.azan-t<45)stay(c.azan-12,'mat');else walk(rest)}
    if(lead&&c.id==='dhuhr')recite(c.azan-16);else if(c.id==='dhuhr')hear(m.around[ear],c.azan-14+late)
    const free=c.azan-t-25
    if(!boy&&free>170&&r()<.9){const y={key:'mosque',p:m.yard[lead?0:1],out:[m.enter[0]]};y.clip='chat'
     stay(t+free*.2,'mat');const go=polyline([rest.p,...door,y.p].map(p=>[p[0],p[1],p[2]??NaN])),d=go.length/a.pace;legs.push({k:'move',t0:t,t1:t+d,clip:'walk',path:go,ramp:.35,dress});t+=d;here=y
     stay(c.azan-25-d*1.1,lead?'talk':'chat',{sociable:true});const ret=polyline([y.p,...flip(door),rest.p].map(p=>[p[0],p[1],p[2]??NaN]));legs.push({k:'move',t0:t,t1:t+d,clip:'walk',path:ret,ramp:.35,dress});t+=d;here=rest}
    rest.clip='mat';if(c.azan-t>=25)here=rest
    if(boy){walk({...own,out:[]},c.azan+24+late*3);if(c.jumuah)stay(SERMON.to-1,['mat','mat-lap'][a.n%2],{listens:true});stay(c.jamaat-9,'jalsa');stay(c.jamaat,'qiyam')}
    else if(!lead){walk({...mic,out:[]},c.azan-2);stay(c.azan,'idle');stay(c.azan+c.call,'azan',{azan:c.id});here={...mic,out:[]}
     if(c.jumuah){walk({...own,out:[]});stay(SERMON.from-4,'jalsa');walk({...mic,out:[]});stay(SERMON.from+1,'idle');stay(SERMON.from+14,'azan',{second:true});walk({...own,out:[]});stay(SERMON.to-1,'jalsa');stay(c.jamaat,'qiyam')}
     else{walk({...own,out:[]});stay(c.jamaat-12,'jalsa');stay(c.jamaat,'qiyam')}}
    else if(c.jumuah){walk({key:'mosque',p:m.pulpit,out:m.big?[m.foot]:[]},SERMON.from-6);stay(SERMON.from+14,'idle');stay(SERMON.to-4,'khutba',{sermon:true});walk({...own,out:[]});stay(c.jamaat,'qiyam')}
    else{walk({...own,out:[]},c.jamaat-14);stay(c.jamaat,'qiyam')}
    here=own;pray(c)
   }
   if(lead)recite(BREAK-34);else hear(m.around[ear],BREAK-60+late)
   here={...here,key:'mosque',out:[]};walk(rest);stay(BREAK,'mat')
   plan.set(a,legs);continue
  }
  if(a.role==='woman'){
   // Cooking in the forenoon and again late in the afternoon, the dishes after
   // the meals, the yard swept early and before evening; in between her bath
   // and an hour with the neighbour.
   const bath=places.baths?.get(a.home.id),yard=places.yards?.get(a.home.id)||{},stoop=places.stoops?.get(a.home.id),o=a.own
   const jobs=[[a.own<.55?DAY+135+o*330:START+20+o*60,'bath'],[START+4+o*26,'cook',86],[600+o*20,'cook',80],[960+o*24,'dishes',46],[1400+o*40,'cook',80],[1530+o*30,'sweep'],[DAY+90+o*20,'sweep'],[DAY+152+o*24,'cook',70],...shuffle([720,1060,1290,DAY+262],r).slice(0,2).map(u=>[u,'sit'])].sort((x,y)=>x[0]-y[0])
   for(const [u,job,d] of jobs){
    if(t>u+45||u>BREAK-90)continue
    if(job==='bath'){if(bath&&r()<.85){walk(bath.at,u);here={...bath.at,hid:true};stay(t+48+r()*24,'idle',{bathing:bath});here=bath.at;walk(home)}}
    else if(job==='sit'){if(stoop){walk({...stoop.woman,clip:'ground'},u);stay(t+70+r()*60,r()<.5?'ground':'chat',{sociable:true});walk(home)}}
    else if(job==='sweep'){const l=yard.sweep||[];if(l.length>2){walk({...l[0],tool:'broom'},u);for(const q of l){if(q!==l[0])walk({...q,out:[],tool:'broom'});stay(t+8+r()*4,'sweep',{tool:'broom'})}here={...here,out:l[0].out};walk(home)}}
    else if(yard[job]){walk(yard[job],u);stay(t+d*(.8+.4*r()),job,{work:job});walk(home)}
   }
   stay(BREAK,'idle');plan.set(a,legs);continue
  }
  const work=j=>{
   change('day');if(here!==home)walk(home);const st=claim(j.pond,j.kind==='bath'?'waters':j.net?'casts':'stands'),tool=j.kind==='bath'?null:j.net?'net':'rod',to=tool?{...st,tool}:st
   if((j.from>DAY?BREAK-8:1e9)-max(t,j.from)<2*reach(home,to)+25)return
   stay(max(t,j.from),'idle');walk(to);const stop=min(t+j.length,(j.from>DAY?BREAK-8:1e9)-reach(to,home));if(stop<t+20){walk(home);return}
   if(j.kind==='bath')while(t+4<stop){stay(min(stop,t+9.2),'pour',{wet:true});stay(min(stop,t+7.5),'scrub',{wet:true})}
   else if(!j.net)stay(stop,'angle',{tool,water:st.water})
   else while(t+13<stop){stay(t+3.4,'net-hold',{tool,water:st.water});stay(t+1.7,'net-throw',{tool,water:st.water,cut:true});stay(t+7,'net-pull',{tool,water:st.water})}
   walk(home)
  }
  // Some sit down before the one who reads from the Quran.
  const circle=(from,to)=>a.pious>.2&&!a.student&&a.role==='man'&&!a.jobs?.some(j=>j.from<to&&j.from+j.length>from-40)&&m.around.slice(m.big?5:3).find(p=>book({p},from,to)),aside=p=>({key:'mosque',p,out:[[...m.slot(q0(p)[0],m.aisle).slice(0,3)],...flip(porch(m,40+m.around.indexOf(p)))]}),sits=()=>['mat','mat-lap','mat-knee'][floor(r()*3)]
  const busy=until=>{const j=a.jobs?.[0];return j&&j.from<until?j:null}
  // Free time between prayers is filled with what he has chosen for the day.
  const fill=until=>{
   const room=()=>until-t
   const errand=(place,length,clip,o,cloth='day')=>{change(cloth);const d=reach(here,place),back=reach(place,home)+12;if(room()<d+back+30||!book(place,t+d-6,min(t+d+length,until-back)+6))return false;walk(place);const stop=min(t+length,until-back);const f=typeof clip==='function'?clip:()=>stay(stop,clip,o);f(stop);return true}
   if(a.role==='friday'||a.student&&(t<860||t>DAY+80))return
   // In the garden with hoe and hand while it is light; late in the
   // afternoon and at night the benches of the tea stall.
   if(!a.student&&room()>95&&(t<700||t>826&&t<1540||t>DAY+96)&&r()<.85){const g=places.gardens||[],l=g.filter(q=>hypot(q.x-a.home.gate[0],q.z-a.home.gate[1])<120);if(l.length){const q=l[floor(r()*l.length)].work[floor(r()*2)];errand({...q,tool:'hoe'},80+r()*80,stop=>{for(let k=0;t<stop-1;k++)stay(min(stop,t+(k%2?17:23)),k%2?'weed':'hoe',{tool:'hoe',work:'garden'})})}}
   if(!a.student&&room()>70&&(t<700||t>1350&&t<1600||t>1860&&t<2470)&&r()<.7){const l=(places.tea||[]).filter(q=>hypot(q.p[0]-a.home.gate[0],q.p[1]-a.home.gate[1])<170);for(let k=0;k<3&&l.length;k++)if(errand(l[floor(r()*l.length)],60+r()*90,r()<.5?'bench':'bench-talk',{sociable:true,bench:true}))break}
   // A word with the neighbours by the road or before the mosque.
   for(let n=0;n<2&&room()>110;n++){const p=company(t);if(!p||r()<.25)break;if(!errand(p,50+r()*110,r()<.5?'talk':'chat',{sociable:true},dress))break}
   const y=places.stoops?.get(a.home.id);if(y&&room()>70&&r()<.55){if(here!==home)walk(home);const s=min(until-14,t+60+r()*90);walk(y.man);stay(s,'ground',{sociable:true})}
  }
  for(const c of calls){
   for(let j;j=busy(c.jamaat-60);){a.jobs.shift();fill(j.from-20);work(j)}
   const seat=c.seats.get(a);if(!seat)continue
   if(t<START+2&&c.id==='dhuhr'&&reach(home,seat)<75){const q=circle(START,c.azan+40);if(q){change('white');walk(aside(q));stay(c.azan+26+r()*12,sits(),{listens:'quran'});here={...here,out:[]};here.wait=true}}
   if(!here.wait&&!c.jumuah&&t+reach(here,home)+reach(home,seat)>c.jamaat+25)continue
   const d=reach(home,seat),wash=a.own<.3&&m.wash.length?m.wash[a.i%m.wash.length]:null,by=(c.jumuah?SERMON.from-6:c.jamaat-12)-(wash?26:0)-(m.slots.length-seat.row*2)*.02
   // At the call he leaves what he is doing; from far away a little before it.
   const leave=min(max(c.azan+3+a.own*22,t),by-d-10)
   // After sunset prayer many stay until the night prayer.
   const stays=here.key==='mosque'&&here.wait
   if(!stays){fill(leave-10);change('white');if(here!==home)walk(home);stay(leave,'idle')}
   if(here.key==='mosque'&&!stays)walk(home)
   if(stays){here={...here,out:here.out.slice(0,1)};walk({...seat,out:seat.out.slice(0,1)},c.azan+30);here=seat}
   else if(wash&&book(wash,t,t+45)){const at={key:'mosque',p:wash.p,out:[...wash.out,m.enter[0]]};walk(at);stay(t+11,'wudu',{wash:true});const p=polyline([at.p,...wash.out,...porch(m,m.slots.findIndex(q=>q.p===seat.p)).slice(1),seat.out[0],seat.p].map(p=>[p[0],p[1],p[2]??NaN])),e=p.length/a.pace;legs.push({k:'move',t0:t,t1:t+e,clip:'walk',path:p,ramp:.35,dress});t+=e;here=seat}
   else walk(seat)
   if(c.jumuah&&t<SERMON.to-2)stay(SERMON.to-1,['jalsa','jalsa','mat-lap','jalsa','mat'][floor(a.shade*4.99)],{listens:true,p:[...seat.p.slice(0,3),seat.p[3]+clampTurn(seat.p,m.pulpit)+(r()-.5)*.3]})
   stay(max(t,c.jamaat-9),'jalsa')
   // Whoever comes late joins the row in what it is doing.
   const late=t;if(late<=c.jamaat+.1){stay(c.jamaat,'qiyam');pray(c)}else row(c,late)
   here=seat;const last=m.rows.length-1
   stay(t+(last-seat.row)*3.2+abs(m.slots.find(s=>s.p===seat.p)?.x||0)*.7+r()*2,'dua-sit')
   here.wait=c.id==='maghrib'&&a.own<.25&&calls[3].seats.has(a)||m.big&&c.id==='dhuhr'&&a.own<.5&&calls[1].seats.has(a);if(here.wait){here.clip='jalsa';here={...here,out:here.out};continue}
   if(c.id==='fajr'){const stop=min(DAY+215+r()*100,BREAK-reach(seat,home)-50),q=stop>t+60&&circle(t,stop+4);if(q){here={...here,out:[]};walk({...aside(q),out:[]});here=aside(q);stay(stop,sits(),{listens:'quran'})}}
   // Outside they greet each other before going home.
   if(r()<.4&&c.id!=='fajr'&&c.id!=='isha'){const y=m.yard[a.i%4],to={key:'mosque',p:y,out:[m.enter[0]]},p=polyline([seat.p,...seat.out,y].map(p=>[p[0],p[1],p[2]??NaN])),e=p.length/a.pace;if(!legs.some(()=>false)&&claimYard(a.i%4,t+e)){legs.push({k:'move',t0:t,t1:t+e,clip:'walk',path:p,ramp:.35,dress});t+=e;here=to;stay(t+24+r()*40,'chat',{sociable:true})}}
   walk(home)
  }
  if(t<BREAK){for(let j;j=busy(BREAK);){a.jobs.shift();fill(j.from-20);work(j)}if(t<DAY+100)stay(DAY+100+a.own*40,'idle');fill(BREAK-20);if(here!==home)walk(home);dress='day';stay(BREAK,'idle')}
  while(legs.length&&legs.at(-1).t0>=BREAK)legs.pop();if(legs.at(-1).t1>BREAK&&legs.at(-1).k==='stay')legs.at(-1).t1=BREAK
  plan.set(a,legs)
 }
 let news=0;for(const c of calls)for(const a of c.seats.keys()){const g=plan.get(a).find(g=>g.pray===c.id),k=!g?'no':g.t0>c.jamaat+.5?'late':null,o=known.get(a.id+c.id);if(k&&o!==k&&o!=='no'){known.set(a.id+c.id,k);news++}}
 if(news&&again<4)return yield*village(par,places,day,known,again+1)
 return {day,plan,friday:fri,calls,anglers}
 // Back into the mosque's own measure.
 function q0(p){const dx=p[0]-m.x,dz=p[1]-m.z;return [dx*cos(m.a)-dz*sin(m.a),dx*sin(m.a)+dz*cos(m.a)]}
 // One place, one man; and he goes where somebody is to talk to.
 function book(p,from,to){const l=books.get(p.p)||[];if(l.some(([a,b])=>a<to&&b>from))return false;l.push([from,to]);books.set(p.p,l);return true}
 function company(t){const list=places.talks||[],full=list.filter(p=>(books.get(p.p)||[]).length===0&&list.some(q=>q!==p&&q.group===p.group&&(books.get(q.p)||[]).some(([a,b])=>a<t+90&&b>t+50)));return full.length?full[floor(r()*full.length)]:list[floor(r()*list.length)]}
 function claimYard(k,t){const u=used.get('yard'+k)||0;if(u>t)return false;used.set('yard'+k,t+80);return true}
}
// Where everybody is at a moment: for the checks.
export function whereIs(legs,t){const g=legs.find(l=>t<l.t1)||legs.at(-1);if(g.k==='move'){const p=sample(g.path,along(g,t),{});return {g,x:p.x,z:p.z}}return {g,x:g.p[0],z:g.p[1]}}
