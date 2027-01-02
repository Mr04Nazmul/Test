// The life of the village beside the school: five prayers a day at every mosque,
// the sermon on Friday, men who fish and bathe in the ponds, women who wash
// behind a curtain, neighbours who meet. plan.js says who is where; this draws
// those near enough and gives the nearest a body.
import {guiseFor,shadeFor} from '../guise.js'
import * as T from 'three'
import {locate,find,DAY,clock} from '../school/plan.js'
import {frame} from '../school/poses.js'
import {riverFolk} from './river.js'
import {crowd} from '../school/crowd.js'
import {colours} from '../school/students.js'
import {bank,river} from '../../world.js'
import {homes,stores} from '../../structures.js'
import {wardrobe} from './dress.js'
import {skinnedLips} from '../lips.js'
import {showPupil} from '../face/mind.js'
import {props} from './props.js'
import {survey,sits,under} from './places.js'
import {spread} from '../../nature.js'
import {azan} from './azan.js'
import {room as inner,dayAt} from './household.js'
import talk from '../talk.json'
import {wills} from './will.js'
import {rains} from './rain.js'
import {mood,line as spirit} from '../moods.js'
import {tilawat} from './tilawat.js'
import {trample} from '../../riparian.js'
import {wear} from '../../nature.js'
import {register} from '../said.js'
import {fray as frays,FRAY} from './fray.js'
import {ROOM} from '../recall.js'
import {farms,goesTo,hands as crewOf,rig} from './fields.js'
import {clusters,open as openShops,market,ORDERS,HAGGLE,KEEPER,answerOf} from './shoppers.js'
import {loadModel} from '../../transport/models.js'
import {furrow} from '../../transport/motor/tiller.js'
import {now as finish,MOSQUES,PRAYERS,START,BREAK,turn,dayOf,parish,village,weekday,friday,shelf,shelves} from './plan.js'
const V=T.Vector3,Q=T.Quaternion,M=T.Matrix4,Y=new V(0,1,0),{sin,cos,abs,min,max,hypot,atan2,PI,floor}=Math
const LUNGI=['#12305c','#5c1420','#1c4a33','#3a2350','#5a3a14','#23262b','#0f4a55','#7a3a1c']
const ADULT=1.67/1.9,diff=(a,b)=>atan2(sin(a-b),cos(a-b)),any=a=>a[floor(Math.random()*a.length)]
const LINES={
 salam:['কী ভাই, ভালো? চা খাইবেন?','আসেন ভাই, বসেন একটু'],
 after:['আল্লাহ আপনার ভালো করুক','সবাই ভালো থাকলেই ভালো।'],
 hostess:['কেমন আছো বাবা?','ভালো আছো? বাসার সবাই ভালো?'],host:['আসেন ভাই, বসেন একটু'],
 going:['নামাজের সময় হইছে, চলেন','আযান দিছে, মসজিদে যাই'],late:['জামাত ধরতে হইব'],
 friday:['আজকে জুমা, তাড়াতাড়ি চলেন','জুমার নামাজে যাইতেছি'],
 fish:['চুপ, মাছ আইতেছে!','আজকে রুই মাছ উঠছে একটা','এই পুকুরে মাছ ভালোই আছে','টোপ খাইতেছে মনে হয়'],
 net:['জালে আজকে ভালো মাছ উঠতেছে','সরেন, জাল ফেলমু','পুঁটি আর তেলাপিয়া উঠছে'],
 garden:['লাল শাক আর ডাঁটা লাগাইছি','ঘাস না বাছলে সবজি হয় না','এইবার বেগুন ভালো হইছে'],
 field:['এইবার ফসল ভালো হইব ইনশাল্লাহ','আইজকাই এই জমিটা শেষ করমু','আইল দিয়া হাঁটেন ভাই, চারা নষ্ট হইব','ঘাস না বাছলে ফসল হয় না'],
 plough:['সরেন ভাই, টিলার আইতেছে!','আর এক চাষ দিলেই মাটি তৈয়ার'],
 haul:['একটু সাইড দেন ভাই, মাথায় বোঝা','আঁটিগুলা তুইলা শেষ করি আগে'],
 noon:['একটু জিরাইয়া লই, আবার নামমু','সকাল থেইকা কাম করতেছি, কোমর ধইরা গেছে'],
 lunch:['আসেন ভাই, এক মুঠ ভাত খাইয়া যান'],
 guest:['কী বাবা, কিছু লাগব?','দাঁড়াও বাবা, তরকারিটা নাইড়া লই','আসো বাবা, রান্না প্রায় শেষ'],
 cook:['ভাত বসাইছি, খাইয়া যান','আজকে ডাল আর শাক রানতেছি'],
 dishes:['এই থালাবাসন ধোয়া কি শেষ হয়!'],
 bath:['পানি একদম ঠান্ডা!','গোসল কইরা নামাজে যামু'],
 curtain:['এইদিকে আইসেন না! গোসল করতেছি','কে ওইখানে? দূরে যান!'],
 sermon:['সত্য কথা বলবেন, কারও হক নষ্ট করবেন না','প্রতিবেশীর খোঁজ রাখবেন, সে যেন না খেয়ে না থাকে','মা-বাবার খেদমত করবেন','গরিবের পাশে দাঁড়াবেন, এটাই আমাদের শিক্ষা'],
}
{const {sermon,...rest}=LINES;register(rest)}
register(FRAY);register([ORDERS,{HAGGLE},KEEPER])
const linesOf=g=>g.work==='buy'?(Math.random()<.22&&![9,10,1].includes(g.type)?HAGGLE:ORDERS[g.type]):LINES[g.work]
register({ask:['জি ভাই, কিছু কইবেন?',...LINES.salam]})
export function villageLife({scene,ph,s,cam,tell,now,height,road,sound,school,tier=1,night=()=>false}){
 const {world,R}=ph,out={ready:false,live:[],people:[],cost:{},errors:[]},draw=crowd(scene,tier>0);draw.group.name='Village people'
 const far=[70,130,150,180,210][tier];let coats,women,shirts,tools,call,reading,clockTime=0,t=0,last=null,looked=-9,working=null
 const seen=new Map(),level=(x,z,near)=>{if(near!==undefined){const h=ph.floor({x,y:near+.3,z,clone(){return new V(x,near+.3,z)}},.7,1.7);if(h&&abs(h.y-near)<.8)return h.y}const k=floor(x*4)*8192+floor(z*4);let y=seen.get(k);if(y===undefined){if(seen.size>20000)seen.clear();y=max(height(x,z),road(x,z));seen.set(k,y)}return y}
 // ---- what they are made of: the school has it already --------------------------
 function make(){
  const {lib,adult,kids,tones}=school.kit;let boy;kids.boy.scene.traverse(o=>{if(o.isMesh&&o.name==='boy2')boy=o})
  const heads=Object.fromEntries(['03','05','06'].map(n=>[n,{scene:adult[n],mesh:'a',limit:64}]));for(const n of ['b1','b2','b3','b4'])heads[n]={scene:kids[n].scene,mesh:n,skin:boy,kid:true,scale:1.2,limit:24}
  coats=wardrobe(draw,adult['03'],lib['03'],heads,140)
  const mesh=(g,n)=>{let m;g.traverse(o=>{if(o.isMesh&&o.name===n)m=o});return m},pair=(n,l)=>['a2','a3'].map((k,i)=>{const m=mesh(adult[n],k);return draw.batch(m.geometry,m.material.map,lib[n],l,'cloth',{shadow:!i,face:i?null:String(+n),drop:skinnedLips(m)})})
  women={'02':pair('02',44),'04':pair('04',44)};shirts={'05':pair('05',16),'06':pair('06',16),'03':null}
  tools=props(draw);out.lib=lib;out.tones=tones
  out.river=riverFolk({ph,s,cam,level,night:()=>night()||t>1660||t<40,person:(a,par)=>{const p=person(a,par);p.leg={k:'stay',clip:'idle'};if(a.home.id==='river'){p.lib=lib['03'];p.py=p.ground=0}return p},talk:p=>{if(!s.voice?.quiet||s.fight>0)return;s.voice.aired();const l=p.leg.tool==='net'?LINES.net:p.leg.tool==='rod'?RIVER:null;if(l)speak(p,any(l));else told(p)},splash:(x,z,g)=>out.splash(x,z,g)});trample(out.river.open);wear(out.river.open)
 }
 const TONE={b1:.55,b2:.35,b3:.5,b4:.7}
 function person(a,par){
  const kid=a.student,woman=a.role==='woman',day=woman?a.look:kid||a.lungi||a.look==='03'?null:a.look,p={a:{...a,build:1,teacher:woman},src:a,par,hint:0,lag:0,side:0,aside:0,held:0,phase:a.phase,fade:1,old:null,clip:'idle',o:{},k:ADULT*(kid?.88:woman?.95:.97+.06*a.shade),half:.27,yaw:null,dist:999,day}
  p.white=new T.Color(a.coat||'#fff').multiplyScalar(1.12);p.shirt=new T.Color(a.shirt||'#fff');p.dye=new T.Color().setHSL(a.shade,.22,.78+.16*(a.shade*7%1))
  // Each his own lungi or pyjama, and a beard, short or long, black or grey.
  const n=a.shade*97%1,w=a.own*89%1;p.low=new T.Vector4(...new T.Color(n<.34?'#f1efe6':LUNGI[floor(w*LUNGI.length)]).toArray(),1)
  p.beard=new T.Vector4(...new T.Color(['#0b0908','#0d0a08','#17110d','#4b4742','#a29d95'][floor(w*4.99)]).toArray(),kid||a.look==='03'||n<.42?0:.35+.65*(n*7%1))
  p.cap=new T.Color(['#ffffff','#ffffff','#f3ecd8','#ffffff','#26221f','#ffffff','#b9a27c','#dfe6ea'][floor(a.phase*7.99)])
  if(kid){const c=colours({head:a.look,kind:'boy',tone:TONE[a.look]||.5,warm:a.shade,hair:.6},out.tones);p.face=c.face;p.hair=c.hair;p.hand=c.face.clone().multiplyScalar(1.7)}else p.hand=(a.look==='03'?new T.Color(1.6,1.45,1.3):new T.Color(2.7,2.3,2.0)).lerp(new T.Color(1,1,1),a.shade*(a.look==='03'?.6:.25))
  // Women have figures of their own, and so has every man who goes in shirt and
  // trousers; of those in a lungi, who differ by shirt, cloth and beard, a few.
  p.guiseOn=woman||day?a.look:!kid&&!a.pious&&a.own>.68?'03':null;if(p.guiseOn){p.guise=guiseFor(p.guiseOn,a.i+a.own*97);p.tint=shadeFor(a.i+a.shade*31)}
  return p
 }
 // ---- the neighbourhoods near him ---------------------------------------------------
 // One is made at a time and a little in each frame; those far off are let go.
 const kept=new Map()
 function*build(m){
  const par=yield*parish(m);par.places=yield*survey(par,{ways:ph.ways,bank,river,level,kids:pupils()});{const open=par.places.ponds.flatMap(d=>[...d.stands,...d.casts,...d.waters].flatMap(q=>[...[0,.33,.66,1].map(k=>[q.p[0]+(q.water[0]-q.p[0])*k,q.p[1]+(q.water[1]-q.p[1])*k,2.4]),...q.out.slice(0,12).map(o=>[o[0],o[1],1.4])]));trample(open);wear(open)};par.group=par.people.map(a=>person(a,par));par.of=new Map(par.group.map(p=>[p.src,p]));par.days=new Map();return par
 }
 // Every other house near him has somebody at home as well: a woman, and an old
 // man where nobody of the neighbourhood lives. In a house of two floors he has
 // the upper one.
 let young=null;const pupils=()=>young??=new Set(school.people.map(p=>p.a.home?.id)),houses=new Map(),NOBODY=ph.nobody={m:null,of:new Map()}
 function lodgers(){
  const taken=new Map();for(const l of out.live)for(const a of l.people)if(a.home?.room&&a.role!=='friday'){const k=taken.get(a.home.id)||taken.set(a.home.id,{n:0,woman:false}).get(a.home.id);k.n++;k.woman||=a.role==='woman'}
  out.lodgers=[]
  for(const h of homes){
   if(abs(h.x-me.x)>52||abs(h.z-me.z)>52||!h.floors[0])continue
   let l=houses.get(h.id);if(!l){if(houses.size>160)houses.clear();houses.set(h.id,l=lodge(h))}
   const k=taken.get(h.id);if(!k?.woman&&(k?.n||0)<3)out.lodgers.push(l.woman(k?.n||0));if(!k)out.lodgers.push(l.man)
  }
 }
 function lodge(h){
  const n=homes.indexOf(h),rnd=k=>{const x=sin(n*12.99+k*78.23)*43758.5453;return x-floor(x)},f=h.floors[0],e=f.matrix.elements,b={x:e[12],z:e[14],a:h.a},q=inner(b,f.room.at(-1),pupils().has(h.id)),up=h.floors[1]
  const from=q.at([0,2.1]),yard=[[-1.9,3.5],[1.9,3.4],[-2.7,3.0],[2.8,3.2]].filter(p=>under(p[0],p[1]+(h.front??.7))).map(p=>q.at(p)).filter(p=>sits(p[0],p[1])&&!ph.danger.over(p[0],level(p[0],p[1]),p[1],.7)&&[[0,0],[.35,0],[-.35,0],[0,.35],[0,-.35]].every(([x,z])=>ph.ways.level(Math.round((p[0]+x)*2),Math.round((p[1]+z)*2),level(p[0],p[1]),.35)>=0)&&ph.ways.line(from[0],from[1],level(...from),p[0],p[1])!==null).map(p=>[p[0],p[1],NaN,h.a+(rnd(p[0])-.5)])
  const make=(o,q,slot)=>{const a={i:20000+n*2+(o.role==='man'),id:'home-'+n+o.role,phase:rnd(1+slot),shade:rnd(3+slot),own:rnd(5+slot),pious:0,pace:1.1,home:{id:h.id},...o},p=person(a,NOBODY),days=new Map();p.lodger=true;p.daily=d=>{let l=days.get(d);if(!l){if(days.size>2)days.clear();days.set(d,l=dayAt({q,slot,role:o.role,seed:n+1,day:d,yard:q.lift||o.role==='woman'?null:yard,start:START,end:BREAK}))}return l};return p}
  const wives=[];return {woman:k=>wives[k]??=make({role:'woman',look:n%2?'04':'02'},q,k),man:make({role:'man',look:['05','06','03'][n%3],lungi:rnd(9)<.7,coat:'#ffffff',shirt:['#8fa9b8','#9aa67e','#c9a67a','#a88f8a','#c2b8a6'][n%5]},up?inner(b,up.room.at(-1),false,up.y-f.y):q,up?0:1)}
 }
 // On the land near him somebody is at work: two or three to a plot.
 const crews=new Map(),hats=/^(05|06)$/;let ours=[];out.hands=[];out.farms=farms;out.stores=stores
 function fields(){
  const d=b=>hypot(b.x-me.x,b.z-me.z)-(ours.includes(b)?14:0);ours=farms.filter(b=>d(b)<(far>100?112:84)).sort((a,b)=>d(a)-d(b)).slice(0,5);out.hands=[]
  // Who has gone from his field to the mosque is seen there too.
  const u=turn(t),m=u>560&&u<900?MOSQUES.find(m=>hypot(m.x-me.x,m.z-me.z)<130):null,gone=m?farms.filter(b=>!ours.includes(b)&&goesTo(b)===m).slice(0,6):[]
  for(const b of [...ours,...gone]){
   let l=crews.get(b.id);if(!l){if(crews.size>22)for(const [k] of crews)if(!ours.some(o=>o.id===k)&&!gone.some(o=>o.id===k)){crews.delete(k);break}
    crews.set(b.id,l=crewOf(b).map(h=>{const rnd=k=>{const x=sin((b.i+1)*12.99+(h.k+3)*37.7+k*78.23)*43758.5453;return x-floor(x)},a={i:40000+b.i*3+h.k,id:b.id+'-'+h.job+h.k,phase:rnd(1),shade:rnd(3),own:rnd(5),pious:0,pace:1.1,home:{id:h.home||'none'},role:'man',look:['05','06','03'][(b.i+h.k)%3],lungi:true,coat:'#ffffff',shirt:['#8fa9b8','#9aa67e','#c9a67a','#a88f8a','#c2b8a6','#b56f5a','#6f8f86'][floor(rnd(8)*7)]},p=person(a,NOBODY),days=new Map()
     p.lodger=p.worker=true;p.farm=b;if(h.mosque)p.par={m:h.mosque,of:new Map(),days:new Map()};p.goes=!!h.mosque;p.hat=rnd(9)<.6;p.daily=d=>{let l=days.get(d);if(!l){if(days.size>2)days.clear();days.set(d,l=h.day(d))}return l};return p}))}
   out.hands.push(...ours.includes(b)?l:l.filter(p=>p.goes))
  }
 }
 // Customers of the shops near him. The shops that lie together are opened one
 // group at a time, and their day is worked out a little in each frame.
 const groups=clusters(stores);let shopwork=null;out.shoppers=[];out.markets=groups
 function*trade(g,day){if(!g.open){yield*openShops(g,{ways:ph.ways,level});g.days=new Map();g.crowd=g.people.map(a=>{const p=person({i:60000+g.i*40+a.k,id:'shopper-'+g.i+'-'+a.k,phase:a.phase,shade:a.shade,own:a.own,pious:0,pace:a.pace,home:{id:a.home.id},role:a.woman?'woman':'man',look:a.look,lungi:!a.woman&&a.own<.6,coat:'#ffffff',shirt:['#8fa9b8','#9aa67e','#c9a67a','#a88f8a','#c2b8a6','#b56f5a','#6f8f86'][a.shirt]},NOBODY);p.lodger=p.worker=p.shopper=true;p.daily=d=>g.days.get(d)?.get(a.k)||g.days.values().next().value?.get(a.k);return p})}
  if(!g.days.has(day)){const v=yield*market(g,day,tier?3:2);for(const k of g.days.keys())if(k<day-1)g.days.delete(k);g.days.set(day,v)}}
 function shopping(day){
  out.shoppers=[];const d=g=>max(0,...[hypot(g.x-me.x,g.z-me.z)]),l=groups.filter(g=>d(g)<(g.near?125:108)).sort((a,b)=>d(a)-d(b)).slice(0,tier?4:3)
  for(const g of groups)if(g.near&&!l.includes(g)){g.near=false;for(const p of g.crowd||[])p.px=undefined}
  for(const g of l){if(g.days?.has(day)){g.near=true;out.shoppers.push(...g.crowd)}else if(!shopwork)shopwork=trade(g,day)}
  const next=turn(t)>BREAK-160&&l.find(g=>g.days?.has(day)&&!g.days.has(day+1));if(next&&!shopwork)shopwork=trade(next,day+1)
 }
 function shopwork_(){const from=performance.now();const most=out.shoppers.length?.9:2.2;while(shopwork&&performance.now()-from<most){let n;try{n=shopwork.next()}catch(e){console.warn('No customers',e);out.errors.push(String(e));shopwork={next:()=>({value:'wait'})};return}if(n.done)shopwork=null;else if(n.value==='wait')return}}
 // Who stands at this counter, or sits in the barber's chair.
 out.keeper=id=>ph.keeperAt?.(id);out.buyers=id=>out.shoppers.filter(p=>p.leg?.shop===id&&p.leg.k==='stay'&&!p.hid&&!p.down&&!p.fray&&(p.leg.counter||p.leg.chair))
 // The tillers they plough with, a few of them, standing where he left it or going before him.
 const tillers=[]
 function ploughs(dt){
  const l=out.hands.filter(p=>p.farm.plough&&p.leg&&p.a.id.includes('plough')).sort((a,b)=>hypot(a.farm.x-me.x,a.farm.z-me.z)-hypot(b.farm.x-me.x,b.farm.z-me.z)).slice(0,2)
  for(const u of tillers)if(u.of&&!l.includes(u.of)){u.of=null;if(u.g)u.g.visible=false;u.body.setEnabled(false)}
  for(const p of l){
   let u=tillers.find(u=>u.of===p)||tillers.find(u=>!u.of)
   if(!u){const body=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0,-70,0));body.userData={fixture:true};world.createCollider(R.ColliderDesc.cuboid(.40,.40,.95).setTranslation(0,.62,.05),body);tillers.push(u={of:null,g:null,body,at:{},turn:0,clods:furrow(scene)});loadModel('tiller').then(g=>{g.visible=false;scene.add(g);u.g=g;u.wheels=['RearL','RearR'].map(n=>g.getObjectByName(n)).filter(Boolean);u.fly=g.getObjectByName('Fly')}).catch(e=>console.warn('No tiller',e))}
   const fresh=u.of!==p;u.of=p
   // Thrown down or chased away he lets go of it, and it stays where it is.
   const has=!p.down&&!p.fray&&!p.astray&&!(p.dread>clockTime)
   if(has||fresh){const x=u.at.x,z=u.at.z;rig(p.farm,p.leg,p.o.d||0,u.at);u.v=fresh||!(dt>0)?0:min(1,hypot(u.at.x-x,u.at.z-z)/dt)}else u.v=0
   const a=u.at,d=hypot(a.x-me.x,a.z-me.z),y=level(a.x,a.z,d<14&&p.ground!==undefined?p.ground:undefined)
   u.runs=!!p.leg.rig;u.busy=u.runs&&u.v>.05;u.turn+=u.v*dt/.35
   if(!u.body.isEnabled())u.body.setEnabled(true)
   turnQ.setFromAxisAngle(Y,a.yaw);if(fresh){u.body.setTranslation({x:a.x,y,z:a.z},true);u.body.setRotation(turnQ,true)}u.body.setNextKinematicTranslation({x:a.x,y,z:a.z});u.body.setNextKinematicRotation(turnQ);u.d=d;u.y=y
   if(!u.g)continue
   u.g.visible=d<far*1.1;u.g.position.set(a.x,y+(u.runs?.004*sin(clockTime*47):0),a.z);u.g.rotation.set(0,a.yaw,0);for(const w of u.wheels)w.rotation.x=u.turn;if(u.runs&&u.fly)u.fly.rotation.x+=dt*19
   if(u.busy&&d<45){u.g.updateMatrixWorld(true);u.clods(u.g,q=>level(q.x,q.z,y)+.065,s.wetGround)}
  }
 }
 // For the engine that is heard, and for who might be in its way.
 out.heard=()=>{let b=null;for(const u of tillers)if(u.of&&u.runs&&u.d<34&&(!b||u.d<b.d))b=u;return b&&{kind:'tiller',at:{x:b.at.x,y:b.y+.6,z:b.at.z},speed:b.v*2.2,d:b.d}}
 out.tillers=tillers
 const before=(p,g)=>{if(!g.rig)return false;const u=tillers.find(u=>u.of===p);if(!u||!me.on)return false;const dx=me.x-u.at.x,dz=me.z-u.at.z,f=dx*sin(u.at.yaw)+dz*cos(u.at.yaw),l=abs(dx*cos(u.at.yaw)-dz*sin(u.at.yaw));if(f>-1&&f<2.5&&l<.95)p.halts=clockTime+1.2;return p.halts>clockTime}
 function*plans(par,day){const v=yield*village(par,par.places,day);par.days.set(day,v);for(const k of par.days.keys())if(k<day-1)par.days.delete(k);return v}
 function neighbours(){
  const me=s.p,near=MOSQUES.map(m=>({m,d:hypot(m.x-me.x,m.z-me.z)})).filter(e=>e.d<(kept.has(e.m.id)?330:285)).sort((a,b)=>a.d-b.d).slice(0,2)
  out.live=out.live.filter(l=>{const on=near.some(e=>e.m===l.m);if(!on)for(const b of l.walls||[])world.removeRigidBody(b);if(!on)l.walls=null;return on})
  if(working)return
  const day=dayOf(school.day,t)
  for(const {m} of near){
   let par=kept.get(m.id)
   if(!par){working={run:build(m),done(v){kept.set(m.id,v);if(kept.size>5)for(const k of kept.keys())if(!out.live.some(l=>l.m.id===k)&&k!==m.id){kept.delete(k);break}}};return}
   const need=[day,...(turn(t)>START+DAY-90?[day+1]:[])].find(d=>!par.days.has(d));if(need!==undefined){working={run:plans(par,need),done(){}};return}
   if(!out.live.includes(par)){out.live.push(par);par.walls=[...par.places.booths.map(curtain),...(m.big?[]:[1,-1].map(k=>rackBody(m,k)))];for(const p of par.group)p.px=undefined}
  }
 }
 function rackBody(m,k){const a=m.slot(k*m.racks.x,m.racks.z),body=world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(a[0],m.floor+.52,a[1]).setRotation(turnQ.setFromAxisAngle(Y,m.a)));body.userData={fixture:true};world.createCollider(R.ColliderDesc.cuboid(.97,.52,.19),body);return body}
 // Nobody walks into the curtain, he neither.
 function curtain(b){const body=world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(b.x,level(b.x,b.z)+1.1,b.z).setRotation(turnQ.setFromAxisAngle(Y,b.a)));body.userData={fixture:true};world.createCollider(R.ColliderDesc.cuboid(.89,1.1,.89),body);return body}
 function work(){const from=performance.now();while(working&&performance.now()-from<2.5){let n;try{n=working.run.next()}catch(e){console.warn('No village today',e);out.errors.push(String(e));working={run:{next:()=>({value:'wait'})},done(){}};return}if(n.done){const w=working;working=null;w.done(n.value);return}if(n.value==='wait')return}}
 // ---- every one of them, every frame ---------------------------------------------------
 const me={x:0,y:0,z:0,speed:0,on:true,wide:.3},was=new V(NaN),turnQ=new Q(),f1={},order=[],grid=new Map()
 const tune=(p,want,dt)=>{p.aside=T.MathUtils.damp(p.aside,want,want?6:2.2,dt);p.side=T.MathUtils.damp(p.side,p.aside,9,dt)}
 // Everybody goes on with what he does when somebody comes by. Whom he stands
 // before and looks at lets the work rest for a moment, turns to him and says a
 // word; now and then a neighbour greets him first. Not in prayer, not in bed.
 const RIVER=LINES.fish.filter(l=>!l.includes('পুকুর'))
 const SQUAT=/^(cook|dishes|weed|cut)$/,SEATED=/cook|dishes|weed|cut|meal|quilt|basket|linen|book|mat|ground|attend|seen|shrink|angle|wudu/
 const hurried=(v,u)=>!!v?.calls?.some(c=>u>c.azan&&u<c.jamaat&&c.jamaat-u<70)
 function heed(p,g,dt,u,v){
  if(p.astray){p.heed=null;return null}
  if(p.heed){const h=p.heed,d=hypot(p.px-me.x,p.pz-me.z);h.t+=dt;if(h.t>h.long||d>(h.far||4.6)||!me.on||s.visit||g.pray||g.bed||p.hid){p.heed=null;p.heeds=clockTime+45}return p.heed}
  if(!me.on||!p.near||p.hid||p.px===undefined||s.visit||s.sleep||s.fall||s.custody||s.fight>0||g.pray||g.bed||g.recite||g.listens||g.sermon||g.wet||g.bathing||g.room||!(clockTime>(p.heeds||0)||!(p.recalled>clockTime)&&(ph.memory?.bad(p)||0)>3))return null
  const d=hypot(p.px-me.x,p.pz-me.z);if(d>((p.recalled>clockTime?0:ph.memory?.bad(p)||0)>3?5:g.k==='move'?2.5:3.3)||me.speed>4.5||abs(me.y-(p.ground??me.y))>1.1||s.riding||ph.police?.driving)return null
  // A wall between them, not just a post: neither from one shoulder nor the other.
  const ux=(p.px-me.x)/(d||1),uz=(p.pz-me.z)/(d||1),wall=k=>ph.cast(new V(me.x+uz*k,me.y+1.35,me.z-ux*k),new V(ux,0,uz),max(.05,d-.35));if(wall(0)&&wall(.28)&&wall(-.28))return null
  const grudge=ph.memory?.bad(p)||0
  if(grudge>1&&ph.memory.age(p)>12&&!(p.recalled>clockTime)){
   const sort=p.a.student?'child':p.a.role==='woman'?'woman':p.a.own<.35?'timid':'bold';p.recalled=clockTime+200;p.known=true
   p.heed={t:0,long:4.6,cross:sort==='bold',salam:false};if(sort!=='bold'&&!SQUAT.test(g.clip))p.dread=clockTime+5
   speak(p,ph.memory.word(p,sort));return p.heed
  }
  if(grudge>3)return null
  const asked=ph.attention.spoken(p.px,p.pz,p.ground)||d<.95&&ph.attention.still>1.1;if(!asked&&!(!p.known&&!p.a.student&&d>1&&p.a.i%4===1&&g.k!=='move'&&cos(atan2(me.x-p.px,me.z-p.pz)-p.yaw)>.5&&ph.attention.hello()))return null
  const first=!asked,bound_=g.k==='move'&&bound(p,g)&&hurried(v,u),was_=p.known;p.known=true
  // The rows are filling: a word over the shoulder is all he has time for.
  if(bound_){p.heeds=clockTime+60;speak(p,p.a.student?LINES.late[0]:'নামাজটা পইড়া আসি ভাই, তারপর কথা কই');return null}
  p.heed={t:0,long:g.k==='move'?3.6:5.2,salam:first||p.greeted};p.greeted=false
  if(clockTime-spoke>1.1&&s.voice?.quiet){s.voice.aired();const woman=p.a.role==='woman';if(p.a.student)speak(p,'ভাইয়া, কেমন আছেন?');else if(g.tool==='rod'&&g.k==='stay')speak(p,any(g.river?RIVER:LINES.fish));else if(g.tool==='net'&&g.k==='stay')speak(p,any(LINES.net));else if(first||!was_)speak(p,woman?(Math.random()<.5?'কেমন আছো বাবা?':LINES.guest[0]):'আসসালামু আলাইকুম!');else if(g.work&&g.work!=='buy'&&LINES[g.work]&&Math.random()<.5)speak(p,any(g.work==='cook'?[...LINES.cook,...LINES.guest]:LINES[g.work]));else if(!woman&&Math.random()<.3)speak(p,'জি ভাই, কিছু কইবেন?');else told(p)}
  return p.heed
 }
 const fight=frays({out,s,ph,me,cam,level,now:()=>clockTime})
 const wet=out.wet=rains({out,ph,s,me,now:()=>clockTime})
 const own=out.will=wills({out,s,ph,me,now:()=>clockTime,fight,say:(p,l)=>{const r=school.mind.say(p,l,3);if(r)p.said=spoke=clockTime;return r},told:p=>told(p),lines:{pairs:talk.V,get shock(){return SHOCK}},near:()=>ph.attention?.still||0})
 out.join=(p,m)=>fight.join(p,m);out.active=fight.active
 function speak(p,line){if(school.mind.say(p,line,3)){p.said=spoke=clockTime;ph.chatter?.met({id:p},line)}}
 // His own salam is returned by whoever stands nearest.
 out.salute=()=>{let best=null,d=4.2;for(const p of out.people){if(p.hid||p.px===undefined||p.leg?.pray||p.leg?.bed||abs(me.y-(p.ground??me.y))>1.1)continue;const l=hypot(p.px-me.x,p.pz-me.z);if(l<d){d=l;best=p}}
  if(!best)return false;best.known=true;best.dread=0;best.guest=clockTime+150;if(best.stranger){best.stranger=null;best.hosted=false;best.clock0=clockTime+5}
  const was=ph.memory?.amends(best);best.heed={t:-.9,long:4.4,salam:!best.leg?.room};speak(best,was&&!best.a.student?ph.memory.sorry(best.a.role==='woman'?'woman':'man'):'ওয়ালাইকুম আসসালাম!');return true}
 // Somebody comes into the room where he sits: who is that, what does he want,
 // and out with him. A greeting makes him a guest. Too close, and it is worse.
 function stranger(p,g,dt){
  const d=hypot(p.px-me.x,p.pz-me.z),here=g.room&&g.k==='stay'&&!g.bed&&!g.bathing&&me.on&&!s.visit&&!s.sleep&&!p.hid&&abs(me.y-(p.ground??me.y))<.9&&d<4.3
  let q=p.stranger
  if(q&&(!g.room||g.bed)){p.stranger=null;return null}
  if(!here){if(q){q.off+=dt;if(q.off>25||p.hid)p.stranger=null}return q&&q.off<1.2?q:null}
  if(!q){
   const ux=(p.px-me.x)/(d||1),uz=(p.pz-me.z)/(d||1);if(d>.7&&ph.cast(new V(me.x,me.y+1.35,me.z),new V(ux,0,uz),max(.05,d-.4)))return null
   q=p.stranger={t:0,step:0,off:0,close:0,next:.5,touch:-9,times:0,known:(ph.memory?.bad(p)||0)>2};if(q.known)q.next=.2
  }
  q.off=0;q.t+=dt;q.d=d
  const sort=p.a.student?'child':p.a.role==='woman'?'woman':'man',guest=p.guest>clockTime
  if(d<.82){q.close+=dt;q.held=clockTime+1.6;if(clockTime-q.touch>4.5&&clockTime-spoke>.6){q.touch=clockTime;speak(p,any(ROOM.near[sort]));q.next=max(q.next,q.t+3);if(++q.times>1||q.close>1.8)q.step=max(q.step,2)}}else q.close=max(0,q.close-dt*.3)
  if(!guest&&q.t>q.next&&clockTime-spoke>1.2){
   // Who remembers him does not ask who he is.
   if(q.known){q.known=false;q.step=3;speak(p,ph.memory.word(p,sort==='man'?'bold':sort));q.next=q.t+5}
   else{const l=ROOM[sort],k=min(q.step,l.length-1);if(q.step<4)speak(p,any(l[k]));q.step++;q.next=q.t+(q.step>3?16:q.step>2?8:6.5);if(q.step===3)ph.memory?.wrong('home',p)}
  }
  return q
 }
 // Run over: he cries out, holds his knee, and somebody near is shocked.
 const HURT={hit:['উফ! লাগছে!','ও বাবা গো!'],sit:['আহ্‌! এইডা কী করলেন!','উফ! লাগছে!']},SHOCK=['আরে আরে! লাগছে নাকি ভাই?','ইশ! খুব ব্যথা পাইছেন?','আস্তে উঠেন ভাই, আস্তে!']
 register([HURT,SHOCK]);const d_=(x,z)=>hypot(x-me.x,z-me.z)
 const kidly=p=>!!p.a.student
 function fallen(p,dt,o){
  p.lag+=dt;p.hid=false;p.near=true
  const up=ph.runover.drive(p,dt,k=>{speak(p,kidly(p)?'ও মাগো!':p.fray?any(FRAY.downed):any(HURT[k]))
   if(k==='sit'&&!p.fray){let n=0;for(const q of out.people)if(q!==p&&!q.down&&!q.hid&&!q.leg?.pray&&!q.leg?.bed&&!q.leg?.room&&q.px!==undefined&&hypot(q.px-p.px,q.pz-p.pz)<9&&n++<1&&!kidly(q))pending={p:q,line:any(SHOCK),at:clockTime+1.6}}})
  p.dist=hypot(p.px-cam.position.x,p.pz-cam.position.z,p.py+1-cam.position.y);if(up){if(p.fray)fight.up(p);else p.astray=[p.px-o.x,p.pz-o.z];p.side=0;p.evX=p.evZ=0}
  const L=(p.lib=lib(p,p.leg)).clips,c=p.clip_;p.lip=0;showPupil(p,s,dt);if(p.drawn!==p.lib){p.old=null;p.fade=1;p.drawn=p.lib}
  if(c!==p.clip){p.old={...frame(L[p.clip]||L.idle,p.phase,{})};p.fade=0;p.pace=c==='flail'?.12:c==='limp'?.3:1;p.clip=c;p.phase=0}
  p.fade=min(1,p.fade+dt/(p.pace||.4));p.phase+=dt/L[c].dur;p.sand=p.sand==='rack'?'rack':'foot'
 }
 const inway=p=>{const dx=s.p.x-p.px,dz=s.p.z-p.pz,f=dx*sin(p.yaw)+dz*cos(p.yaw);return f>.15&&f<6&&abs(dx*cos(p.yaw)-dz*sin(p.yaw))<1.3&&abs(s.p.y-(p.ground??s.p.y))<2.5}
 function move(p,dt,jump,u,v){
  if(p.shelve>0)p.lag+=dt
  const legs=p.daily?p.daily(v):v.plan.get(p.src);if(p.legs!==legs){p.legs=legs;p.hint=0;p.lag=0}
  const T1=max(START,u-p.lag),i=p.hint=find(legs,T1,p.hint),g=legs[i],o=p.o;if(p.leg!==g)p.aim=undefined;p.leg=g;locate(g,T1,o,null)
  if(jump){p.yaw=null;p.lag=p.side=p.aside=0;p.fade=1;p.old=null}
  if(p.down){if(jump||g.hid&&p.dist>40)ph.runover.free(p);else{fallen(p,dt,o);return}}
  if(p.fray){if(jump){fight.release(p,o);p.astray=null}else if(fight.drive(p,dt,o))return}
  p.hid=!!g.hid;p.near=hypot(o.x-me.x,o.z-me.z)<18
  // On his way he goes round whoever stands there, or waits a moment.
  let stop=false,want=0;const fx=sin(o.yaw),fz=cos(o.yaw)
  if(g.k==='move'&&p.near&&!jump){
   const X=o.x+fz*p.side,Z=o.z-fx*p.side,see=(x,z,r,him)=>{const dx=x-X,dz=z-Z,f=dx*fx+dz*fz,l=dx*fz-dz*fx,room=r+.3;if(f<-.1||f>1.9||abs(l)>room+.1)return;const go=l>0?l-room-.1:l+room+.1;if(abs(p.side+go)<1.1&&o.y!==o.y)want=go;else if(f<r+.75&&(him||p.held<2.5))stop=true}
   if(me.on&&abs(me.y-(p.ground??me.y))<1.2)see(me.x,me.z,me.wide,true)
   if(!want&&!stop)for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const q of grid.get((floor(o.x/2)+a)*8192+floor(o.z/2)+b)||[])if(q!==p&&q.px!==undefined&&(q.leg?.k!=='move'||q.stop||fx*sin(q.yaw)+fz*cos(q.yaw)<-.2||q.a.i<p.a.i&&hypot(q.px-X,q.pz-Z)<.8)&&!g.pray)see(q.px,q.pz,.22,false)
  }
  p.held=stop?p.held+dt:max(0,p.held-dt);p.stop=stop
  if(heed(p,g,dt,u,v)&&g.k==='move'||before(p,g))stop=true,p.stop=true
  // Not with him in the way of the net: it stays in the hands until he has gone.
  if(g.tool==='net'&&g.k==='stay'&&/^net-hold/.test(p.clip)&&(p.heed||inway(p))){p.lag+=dt;if(!p.heed&&clockTime-(p.warned??-99)>9){p.warned=clockTime;p.heed={t:0,long:4,salam:false};if(s.voice?.quiet){s.voice.aired();speak(p,LINES.net[1])}}}
  const host=stranger(p,g,dt),up=host&&!(p.guest>clockTime)&&host.step>2
  if(stop)p.lag+=dt;else if(p.lag>0)p.lag=p.dist>80?0:max(0,p.lag-dt*.35)
  // Hurrying home through the rain he gets ahead of his day, and waits for it where he arrives.
  const fast=p.haste>0&&g.k==='move'&&!stop&&!g.rig&&!g.load?p.haste:0;if(fast)p.lag=max(-80,p.lag-dt*fast);else if(p.lag<0&&g.k!=='move')p.lag=min(0,p.lag+dt)
  tune(p,stop?p.side:want?p.side+want:0,dt)
  let x=o.x+fz*p.side,z=o.z-fx*p.side,yaw=o.yaw
  if(me.on&&!s.visit&&!(me.wide>.5&&me.speed>2.1)&&p.near&&!p.hid&&!g.bed&&!(g.bench&&g.k!=='move')&&!(g.k==='stay'&&(g.room||g.tool==='net'||SEATED.test(p.clip)))&&abs(me.y-(p.ground??me.y))<.9){const R0=me.wide>.5?.95:.52,dx=x-me.x,dz=z-me.z,d=hypot(dx,dz);if(d<R0){const n=d>.02?[dx/d,dz/d]:[1,0];x=me.x+n[0]*R0;z=me.z+n[1]*R0}}
  if(p.near&&!p.hid&&!g.pray&&!g.room){const w=ph.danger.inside(x+(p.evX||0),p.ground??me.y,z+(p.evZ||0),.38);if(w){p.evX=(p.evX||0)+w.x*.2;p.evZ=(p.evZ||0)+w.z*.2}else if(p.evX||p.evZ){p.evX*=.97;p.evZ*=.97;if(hypot(p.evX,p.evZ)<.02)p.evX=p.evZ=0}x+=p.evX||0;z+=p.evZ||0}
  // Back on his feet he walks to where he had been going.
  let back=false
  // Afraid of him: backwards out of his way, as far as there is room.
  if(p.dread>clockTime&&!g.room&&!g.pray&&!g.bed&&d_(x,z)<6.5&&me.on&&!jump){
   const d=d_(x,z)||1,[ax,az]=p.astray||[0,0],X=x+ax-me.x,Z=z+az-me.z,l=hypot(X,Z)||1,ux=X/l,uz=Z/l;x+=ax;z+=az;yaw=atan2(ux,uz);p.lag+=dt
   if(l<6&&hypot(ax,az)<7&&!ph.cast(new V(x,(p.ground??me.y)+.6,z),new V(ux,0,uz),.6)&&abs(level(x+ux*.5,z+uz*.5,p.ground)-(p.ground??me.y))<.35){x+=ux*2.3*dt;z+=uz*2.3*dt;p.astray=[ax+ux*2.3*dt,az+uz*2.3*dt];back='run'}else yaw=atan2(-ux,-uz)
  }else if(p.refuge&&jump)wet.leave(p)
  else if(p.refuge){const q=wet.step(p,dt);p.lag+=dt;if(q.over){wet.leave(p);p.astray=[p.px-x,p.pz-z];x=p.px;z=p.pz}else{x=q.x;z=q.z;yaw=q.yaw;back=q.v>1.3?'run':q.v>.05;p.posed=q.clip||'idle'}}
  else if(p.astray){const [ax,az]=p.astray,l=hypot(ax,az),k=max(0,l-.95*dt)/(l||1);if(jump||k<=0||l>30)p.astray=null;else{p.astray=[ax*k,az*k];x+=ax*k;z+=az*k;yaw=atan2(-ax,-az);back=true;p.lag+=dt}}
  // Before the wheels, unless he is quick enough: he who sees it coming jumps aside.
  if(p.near&&!p.hid&&!g.pray&&!g.room&&!g.bed&&!jump&&p.px!==undefined){
   const c=ph.runover.hit(x,p.ground??me.y,z);if(c&&ph.runover.strike(p,c)){if(c.mine||c.own)ph.temper?.alarm(null);return}
   const w=g.k==='move'&&p.a.i%3!==1&&ph.danger.threat(x,p.ground??me.y,z,p.jumps||0,.5);if(w&&w.car.v<8&&sin(yaw)*w.car.ux+cos(yaw)*w.car.uz<.3){p.jumps=w.k;p.evX=(p.evX||0)+w.x*2.3*dt;p.evZ=(p.evZ||0)+w.z*2.3*dt}else if(!w)p.jumps=0
  }
  const e=cam.position,d0=hypot(x-me.x,z-me.z)
  if(host){const a=diff(atan2(me.x-x,me.z-z),yaw);yaw+=up?a:T.MathUtils.clamp(a,-.75,.75)}
  if(p.heed&&g.k==='stay'&&['talk','chat','idle'].includes(g.clip)&&d0<2.6&&!g.pray&&me.on)yaw+=T.MathUtils.clamp(diff(atan2(me.x-x,me.z-z),yaw),-1.1,1.1)*.8
  if(p.heed){const a=diff(atan2(me.x-x,me.z-z),yaw);yaw+=g.rig?0:SQUAT.test(g.clip)?T.MathUtils.clamp(a,-.9,.9):g.k==='move'||/sweep|hoe|sow|stack|talk|chat|idle/.test(g.clip)?a:0}
  const stare=p.stare&&g.k==='stay'&&!p.heed&&!host&&clockTime<p.stare.till&&clockTime>p.stare.from?p.stare:null
  if(stare){const a=diff(atan2(stare.x-x,stare.z-z),yaw);yaw+=g.bench?T.MathUtils.clamp(a,-.6,.6):a}
  // He makes room on the bench for him who sits there already.
  if(g.bench&&g.k!=='move'&&s.rest){const ax=cos(yaw),az=-sin(yaw),dx=x-me.x,dz=z-me.z,l=dx*ax+dz*az;if(abs(dx*az-dz*ax)<.5&&abs(l)<.52&&abs(me.y-o.y)<.8){const w=(l<0?-.52:.52)-l;x+=ax*w;z+=az*w}}
  p.px=x;p.pz=z;p.yaw=p.yaw===null||p.yaw!==p.yaw?yaw:p.yaw+diff(yaw,p.yaw)*(1-Math.exp(-dt*8))
  const y=o.y===o.y?o.y:level(x,z,d0<12?p.ground??me.y:undefined);p.ground=y;p.py=p.py===undefined||jump||p.dist>40?y:T.MathUtils.damp(p.py,y,14,dt)
  p.dist=hypot(x-e.x,z-e.z,y+1-e.y)
  shoe(p,g,dt,jump);if(p.shelve>0)p.yaw+=diff(p.faces,p.yaw)*(1-Math.exp(-dt*9))
  // His own door opens before him.
  if(g.k==='move'&&p.dist<40&&p.src.home){const h=p.src.home,f=(p.house??=homes.find(o=>o.id===h.id)||{}).floors?.[0];if(f?.door&&hypot(x-f.door.x,z-f.door.z)<1.7)school.opening(f)}
  // Poses: a new one is taken up in a third of a second, sitting down in longer.
  let c=g.clip,sp=o.v;if(g.k==='move'&&(stop||sp<.12))c=g.clip==='load'?'loaded':g.clip==='steer'?'steady':'idle';if(fast)sp*=1+fast;if(back){c='walk';sp=p.refuge?Math.min(p.refuge.pace,2.4):back==='run'?2.1:.95}else if(p.refuge)c=p.posed;else if(p.dread>clockTime&&!g.room&&!SQUAT.test(c))c='cower';if(p.shelve>0){c='shelf';sp=0}
  // Him who comes up he looks at: at work he lets the hands rest, seated on the
  // heels he turns his head.
  const h=p.heed
  if(host&&host.off<.5){
   if(up)c=p.a.role==='woman'||p.a.student?host.d<1.3?'cower':'idle':'scold'
   else if(host.held>clockTime&&!(p.guest>clockTime))c='shrink'
   else if(clockTime-(p.said??-99)<4||host.t<3||host.t%11<3.2){const a=diff(atan2(me.x-p.px,me.z-p.pz),p.yaw);c=a>.4?'seen-l':a<-.4?'seen-r':'seen'}
  }else if(h?.cross&&!back&&(c==='idle'||c==='talk'||c==='chat'||c==='sweep'||c==='hoe'||c==='sow'||g.k==='move'&&!g.rig))c='scold'
  else if(h&&g.k!=='bed'){
   if(c==='angle'||c==='net-hold'||c==='net-pull'){const a=diff(atan2(me.x-p.px,me.z-p.pz),p.yaw);c+=a>.5?'-look-l':a<-.5?'-look-r':'-look'}
   else if(SQUAT.test(c)){const a=diff(atan2(me.x-p.px,me.z-p.pz),p.yaw);c=a>.45?'attend-l':a<-.45?'attend-r':'attend'}
   else if(c==='sweep'||c==='hoe'||c==='sow'||c==='stack'||g.k==='move'&&c==='idle')c=h.salam&&h.t<1.9?'salam':'idle'
   else if(h.salam&&h.t<1.9&&(c==='talk'||c==='chat'))c='salam'
  }
  if(stare&&!g.bench&&/^(talk|chat|idle)$/.test(c)&&p.lib.clips.watch)c='watch'
  // One hand holds the umbrella up, whatever the other does.
  if(p.cover&&!p.dried&&/^(walk|idle|talk|chat)$/.test(c)&&out.lib[p.day||'03']?.clips.shade)c=c==='walk'?'shade':'shaded'
  const talk=p.dist<18&&s.voice?.talking(p);p.lip=talk?s.voice.mouth(p):0;if(!p.airs)c=ph.manner?.(p,c,dt,{hot:T1<900&&!ph.sky?.shower?.k?.35:0})??c;showPupil(p,s,dt);if(talk&&(c==='idle'||p.airs&&(c==='talk'||c==='chat')))c=out.lib[p.day||'03']?.clips[p.airs]?p.airs:'talk'
  const L=(p.lib=lib(p,g)).clips;if(!L[c])c='idle'
  if(p.drawn!==p.lib){p.old=null;p.fade=1;p.drawn=p.lib}
  if(c!==p.clip||g.cut&&p.cut!==g){const low=!g.pray&&/sujud|jalsa|mat|ground|dua|wudu|angle|cook|dishes|weed|cut|bench|meal|quilt|basket|linen|book|lie|seen|shrink/.test(c+p.clip)&&c!==p.clip;if(c!==p.clip){p.old={...frame((L[p.clip]||L.idle),p.phase,{})};p.fade=0;p.pace=low?.85:g.pray?.22:.4}p.clip=c;p.phase=g.cut||c==='shelf'?0:p.a.phase;p.cut=g}
  p.low_=p.lodger||g.room?/meal|quilt|basket|linen|book|mat|ground|seen|shrink/.test(p.clip)?.8:0:0
  p.fade=min(1,p.fade+dt/(p.pace||.4))
  if(c==='walk'||c==='shade'||c==='load'||c==='steer')p.phase+=sp*(p.lag>0&&!stop?1.35:1)*dt/(L[c].stride*p.k);else if(g.cut&&g.pray)p.phase=L[c].loop?(T1-g.t0)/L[c].dur:min(1,(T1-g.t0)/min(g.t1-g.t0,L[c].dur*1.15));else p.phase+=dt/L[c].dur
 }
 // His sandals: on his feet, in his hand from the steps on, or on the shelf.
 function shoe(p,g,dt,jump){
  if(g.dress!=='white'||p.o.y!==p.o.y||p.hid||g.room||!p.par.m){p.sand='foot';p.shelve=0;return}
  const m=p.par.m,dx=p.px-m.x,dz=p.pz-m.z,x=dx*cos(m.a)-dz*sin(m.a),z=dx*sin(m.a)+dz*cos(m.a),q=m.racks,wall=m.big?5.9:2.1
  if(jump||p.sand===undefined)p.sand=z<wall||g.k!=='move'?'rack':'hand';else if(p.sand==='foot')p.sand='hand'
  if(p.shelve>0){p.shelve-=dt;if(p.turned!==g&&p.shelve<.68){p.turned=g;p.sand=p.sand==='hand'?'rack':'hand'}return}
  if(g.k!=='move')return
  if(p.turned!==g&&(p.aim??=mark(g,m))[0]<1e8&&hypot(p.o.x-p.aim[0],p.o.z-p.aim[1])<.2){
   if(p.sand==='hand'){const u=p.aim[2],c=min(q.cols-1,max(0,Math.round((abs(u)-q.x+(q.cols-1)*.145)/.29)));p.rackN=((p.a.i*7%q.rows)*q.cols+c)*2+(u>0?1:0)}
   if(p.dist<45){p.shelve=1.5;p.faces=m.a+PI}else{p.turned=g;p.sand=p.sand==='hand'?'rack':'hand'}
  }else if(p.sand==='hand'&&z<wall-.2)p.sand='rack';else if(p.sand==='rack'&&z>(m.big?8.4:3.75))p.sand='hand'
 }
 // The corner of his way where he stands before the shelves.
 function mark(g,m){let best=null,d=.12;const w=g.path;for(let i=0;i<w.n;i++){const dx=w.x[i]-m.x,dz=w.z[i]-m.z,x=dx*cos(m.a)-dz*sin(m.a),z=dx*sin(m.a)+dz*cos(m.a),e=abs(z-m.racks.stand);if(e<d&&abs(abs(x)-m.racks.x)<m.racks.cols*.145+.1){d=e;best=[w.x[i],w.z[i],x]}}return best||[1e9,1e9]}
 const lib=(p,g)=>g.dress==='white'||!p.day?out.lib['03']:out.lib[p.day]
 // ---- drawing ------------------------------------------------------------------------
 const frustum=new T.Frustum(),view=new M(),ball=new T.Sphere(new V(),1.5),m=new M(),n=new M(),q=new Q(),q2=new Q(),pos=new V(),size=new V(),HAND=new M(),h1=new V(),h2=new V(),dir=new V(),one=new T.Color(1,1,1),tone=new T.Color()
 const inview=(x,y,z,r=1.5)=>{ball.center.set(x,y,z);ball.radius=r;return frustum.intersectsSphere(ball)}
 function hand(p,f,side,to){const L=p.lib,e=L.pixels,r=(f.w>.5?f.b:f.a)*L.width*4+L.index[side+'Hand']*12;HAND.set(e[r],e[r+1],e[r+2],e[r+3],e[r+4],e[r+5],e[r+6],e[r+7],e[r+8],e[r+9],e[r+10],e[r+11],0,0,0,1);return to.copy(GRIP[side]).applyMatrix4(HAND).applyMatrix4(m)}
 // Where a bone has carried what was at rest at a place of the figure.
 function part(p,f,name){const L=p.lib,e=L.pixels;if(name==='Head'&&(f.look||f.nod)){const t=L.turn.at,l=f.look,o=f.nod;f.look=f.nod=0;part(p,f,name);f.look=l;f.nod=o;h3.set(t.x,t.y,t.z).applyMatrix4(HAND);return HAND.premultiply(n3.makeTranslation(-h3.x,-h3.y,-h3.z)).premultiply(n3.makeRotationFromEuler(tip.set(o,l,0,'YXZ'))).premultiply(n3.makeTranslation(h3.x,h3.y,h3.z))}const r=(f.w>.5?f.b:f.a)*L.width*4+L.index[name]*12;return HAND.set(e[r],e[r+1],e[r+2],e[r+3],e[r+4],e[r+5],e[r+6],e[r+7],e[r+8],e[r+9],e[r+10],e[r+11],0,0,0,1)}
 const h3=new V(),n3=new M(),tip=new T.Euler()
 const CROWN=new M().makeTranslation(0,1.88,.0)
 const GRIP={Left:new V(.80,1.42,.03),Right:new V(-.80,1.42,.03)}
 const n0=new M(),side=new V(),fore=new V()
 const bar=(b,from,to,len)=>{dir.subVectors(to,from);const l=dir.length();q2.setFromUnitVectors(Y,dir.divideScalar(l||1));b.put(n.compose(from,q2,size.set(1,len||l,1)))}
 // Those with a fare who wear a lungi as the villagers do: the clothes from here,
 // the place and the pose from the school's guests.
 out.vest=p=>{if(!out.lib)return p;const w=person({i:p.a.i,phase:p.a.phase,shade:random(),own:random(),look:pick(['05','06','06','05','03']),lungi:true,shirt:pick(SHIRTS),role:'man'},null);for(const k of ['low','beard','shirt','hand','cap'])p[k]=w[k];p.wears=w.a.look;p.lib=out.lib['03'];p.topi=random()<.18;return p.vest=true,p}
 function vested(p){
  const L=p.lib;frame(L.clips[p.clip]||L.clips.idle,p.phase,f1);let f=f1;if(p.old&&p.fade<1)f={a:p.old.w>.5?p.old.b:p.old.a,b:f1.w>.5?f1.b:f1.a,w:p.fade*p.fade*(3-2*p.fade)}
  f.lip=p.lip||0;f.face=p.pulls;f.look=p.look||0;f.nod=p.nod||0;if(p.down){pos.copy(p.down.pos);q.copy(p.down.q)}else{pos.set(p.px,p.py-L.seat*p.k*p.sat,p.pz);q.setFromAxisAngle(Y,p.yaw)}m.compose(pos,q,size.setScalar(p.k))
  coats.put(p.wears,m,f,p.dist<(tier?24:14)?0:1,{cloth:p.shirt,skin:p.hand,cap:p.topi?p.cap:null,low:p.low,beard:p.beard})
 }
 const pick=l=>l[floor(random()*l.length)],random=Math.random,SHIRTS=['#ffffff','#c9b48c','#8fa7b5','#a9b58a','#b98a78','#d9cfb6','#7d8896','#9c7f68','#cfd8dc','#86a08f','#b7a0b0']
 function paint(p){
  const g=p.leg,L=p.lib;frame(L.clips[p.clip],p.phase,f1);let f=f1
  if(p.old&&p.fade<1){const k=p.fade*p.fade*(3-2*p.fade);f={a:p.old.w>.5?p.old.b:p.old.a,b:f1.w>.5?f1.b:f1.a,w:k}}
  f.lip=p.lip||0;f.face=p.pulls;f.look=p.look||0;f.nod=p.nod||0;pos.set(p.px,p.py,p.pz);q.setFromAxisAngle(Y,p.yaw);if(p.down){pos.copy(p.down.pos);q.copy(p.down.q)}else if(g.bed){if(g.mat){tools.mat.put(n.compose(h1.set(p.px-sin(p.yaw)*.2,p.py-.02,p.pz-cos(p.yaw)*.2),q,size.set(1,1,1)))}pos.x+=sin(p.yaw)*.62;pos.z+=cos(p.yaw)*.62;pos.y+=.1;q.multiply(LYING)}m.compose(pos,q,size.setScalar(p.k));const l=school.guise?school.guise.fine(p.dist):p.dist<(tier?24:14)?0:1
  const white=g.dress==='white'
  if(!white&&p.guise&&p.lib===out.lib[p.guiseOn]&&school.guise?.put(p.guise,m,f,l,p.tint)){}
  else if(white||!p.day)coats.put(p.a.look,m,f,l,{cloth:white?p.white:p.shirt,skin:p.hand,cap:white?p.cap:null,face:p.face,hair:p.hair,bare:white&&p.o.y===p.o.y||g.k==='stay'&&!g.bench&&ON_MAT.test(g.clip)&&p.fade>.6,low:!white&&g.k==='stay'&&!g.bench&&ON_MAT.test(g.clip)?(p.lap??=p.low.clone().setW(2)):p.low,beard:p.beard})
  else (p.a.role==='woman'?women:shirts)[p.day][l].put(m,f,p.dye,one)
  if(p.dist>75||p.down)return
  if(p.sand==='hand'&&p.dist<45){hand(p,f,'Left',h1);h1.y-=.035;tools.sandals.put(n.compose(h1,q2.setFromAxisAngle(Y,p.yaw).multiply(HELD),size.set(.42,1,1)),HIDE[p.a.i%5])}
  // Nobody sits on the bare earth: a mat is spread before he sits down.
  if(g.k==='stay'&&!g.bench&&!g.pray&&!g.bathing&&!white&&!p.fray&&ON_MAT.test(g.clip)&&hypot(p.px-p.o.x,p.pz-p.o.z)<.7){const a=p.o.yaw===p.o.yaw?p.o.yaw:p.yaw;out.mat(p.o.x,p.py,p.o.z,a)}
  // What stands or lies before one who sits at home.
  const lay=g.room||p.lodger?ON_FLOOR[p.clip]:null
  if(lay&&p.fade>.6){pos.set(p.px+sin(p.yaw)*lay[1],p.py+lay[2],p.pz+cos(p.yaw)*lay[1]);tools[lay[0]].put(n.compose(pos,q,size.set(1,1,1)),lay[3]?FABRIC[(p.a.i+(lay[3]>1?2:0))%6]:undefined)}
  // What he has in his hands.
  if(p.hat&&!white){part(p,f,'Head');tools.hat.put(n0.copy(m).multiply(HAND).multiply(CROWN))}
  if(p.cover||p.sheen>0){p.sheen=T.MathUtils.clamp((p.sheen||0)+(p.cover&&!p.fray&&!p.dried?.06:-.06),0,1);if(p.sheen>0)shield(p,f)}
  if(g.load&&!p.fray){part(p,f,'Head');const w=g.lift?T.MathUtils.smoothstep(g.down?1-p.o.f:p.o.f,0,.85):1;pos.set(0,p.hat?2.0:1.93,0).applyMatrix4(HAND).applyMatrix4(m);h1.set(p.px+sin(p.yaw)*.55,p.py+.05,p.pz+cos(p.yaw)*.55);if(w<1){h1.lerp(pos,w);h1.x+=sin(p.yaw)*.30*sin(PI*w);h1.z+=cos(p.yaw)*.30*sin(PI*w);pos.copy(h1)}tools.sheaf.put(n.compose(pos,q2.setFromAxisAngle(Y,p.yaw+.12),size.set(1,1,1)))}
  if(g.cup&&p.fade>.6){hand(p,f,'Right',h1);tools.glass.put(n.compose(h1.setY(h1.y+.01),q,size.set(1,1,1)))}
  if(g.plate&&p.fade>.6){hand(p,f,'Right',h1);hand(p,f,'Left',h2);pos.addVectors(h1,h2).multiplyScalar(.5);pos.y+=.02;tools.plate.put(n.compose(pos,q,size.set(1,1,1)))}
  if(g.tool==='bag'&&!p.fray&&!p.down){hand(p,f,'Left',h1);tools.bag.put(n.compose(h1,q2.setFromAxisAngle(Y,p.yaw+PI/2),size.set(1,1,1)),FABRIC[p.a.i%6])}
  else if(g.tool==='rod'){
   hand(p,f,'Right',h1);const fx=sin(p.yaw),fz=cos(p.yaw)
   if(g.k==='stay'){q2.setFromUnitVectors(Y,dir.set(fx*.80,.60,fz*.80).normalize());tools.rod.put(n.compose(h1,q2,size.set(1,1,1)));h2.copy(h1).addScaledVector(dir,2.68);const w=g.water,b=.012*sin(clockTime*2.1+p.a.i),pull=max(0,sin(clockTime*.37+p.a.i*2))**24;pos.set(h2.x+(w[0]-h2.x)*.55,b-.08*pull,h2.z+(w[1]-h2.z)*.55);bar(tools.line,h2,pos);tools.float.put(n.makeTranslation(pos.x,pos.y,pos.z))}
   else{q2.setFromUnitVectors(Y,dir.set(fx*-.5,.86,fz*-.5).normalize());tools.rod.put(n.compose(h1,q2,size.set(1,1,1)))}
  }else if(g.tool==='oar'){
   // From the upper hand through the lower one into the water behind.
   hand(p,f,'Left',h1);hand(p,f,'Right',h2);dir.subVectors(h2,h1);if(dir.lengthSq()<.01)dir.set(-cos(p.yaw),-.6,sin(p.yaw));dir.normalize();tools.oar.put(n.compose(h1.addScaledVector(dir,-.2),q2.setFromUnitVectors(Y,dir),size.set(1,1,1)))
  }else if(g.tool==='net'){
   hand(p,f,'Right',h1);hand(p,f,'Left',h2);const u=g.k==='stay'?p.phase:0,w=g.water
   const fly=g.clip==='net-throw'?T.MathUtils.clamp((u*1.7-.85)/.85,0,1):0
   if(g.clip==='net-throw'&&fly>0){const y0=1.15,y=(p.py+y0)*(1-fly)+.13*fly+1.1*fly*(1-fly)*2;pos.set(p.px+(w[0]-p.px)*fly,y,p.pz+(w[1]-p.pz)*fly);const r=.35+1.55*fly;tools.disc.put(n.compose(pos,q2.identity(),size.set(r,1,r)));bar(tools.line,h2,pos);p.wetAt=0}
   else if(g.clip==='net-pull'){const k=min(1,(clockTime-(p.pull??=clockTime))/6.4);if(!p.wetAt){p.wetAt=1;p.pull=clockTime;if(p.dist<45)s.volume&&out.splash?.(w[0],w[1],.8)}
    const r=1.9*(1-.8*k),x=w[0]+(p.px-w[0])*k*.72,z=w[1]+(p.pz-w[1])*k*.72;tools.disc.put(n.compose(pos.set(x,.13,z),q2.identity(),size.set(r,.36,r)));bar(tools.line,h2,pos)}
   else{p.pull=undefined;tools.bunch.put(n.compose(pos.copy(h1).setY(h1.y-.38),q2.identity(),size.set(1,1,1)))}
  }else if(g.tool==='broom'){hand(p,f,'Right',h1);const c=cos(p.yaw),n=sin(p.yaw);if(p.clip==='sweep'){hand(p,f,'Left',h2);const w=sin(p.phase*2*PI);dir.set(n*.62+c*-.30*w,-.60,c*.62+n*.30*w)}else dir.set(n*.25,-.95,c*.25);tools.broom.put(n0.compose(h1,q2.setFromUnitVectors(Y,dir.normalize()),size.set(1,1,1)))}
  else if(p.clip==='cook'&&g.work&&p.o){hand(p,f,'Right',h1);const c=cos(p.yaw),n=sin(p.yaw);dir.set(-n*.06,1,-c*.06).normalize();tools.ladle.put(n0.compose(h1,q2.setFromUnitVectors(Y,dir),size.set(1,1,1)))}
  else if(g.tool==='hoe'){hand(p,f,'Right',h1);const c=cos(p.yaw),n=sin(p.yaw)
   if(p.clip==='hoe'){hand(p,f,'Left',h2);dir.subVectors(h2,h1);if(dir.lengthSq()<1e-4)dir.set(0,1,0);dir.normalize()}
   else if(p.clip==='weed'){h1.set(p.px+c*.55,p.py+.03,p.pz-n*.55);dir.set(n,.03,c).normalize()}else dir.set(n*.72,.62,c*.72).normalize()
   side.set(c,0,-n);fore.crossVectors(side,dir).normalize();side.crossVectors(dir,fore);tools.hoe.put(n0.makeBasis(side,dir,fore).setPosition(h1.addScaledVector(dir,-.30)))}
  else if(g.tool==='seed'&&p.clip!=='salam'){hand(p,f,'Left',h1);tools.seed.put(n.compose(h1.setY(h1.y-.10),q2.setFromAxisAngle(Y,p.yaw),size.set(1,1,1)))}
  else if(g.tool==='sickle'&&!g.load){hand(p,f,'Right',h1);const c=cos(p.yaw),n=sin(p.yaw);if(p.clip==='cut')dir.set(n*.75+c*.3,-.12,c*.75-n*.3).normalize();else dir.set(n*.5,-.8,c*.5).normalize();side.set(c,0,-n);fore.crossVectors(side,dir).normalize();side.crossVectors(dir,fore);tools.sickle.put(n0.makeBasis(side,dir,fore).setPosition(h1))}
  else if(g.clip==='pour'){hand(p,f,'Right',h1);const over=h1.y>p.py+1.45;tools.mug.put(n.compose(h1,q2.setFromAxisAngle(dir.set(cos(p.yaw),0,-sin(p.yaw)),over?2.1:.2),size.set(1,1,1)))}
  else if(g.clip==='wudu')tools.pot.put(n.compose(pos.set(p.px+sin(p.yaw)*.62+cos(p.yaw)*.28,p.py,p.pz+cos(p.yaw)*.62-sin(p.yaw)*.28),q,size.set(1,1,1)))
  else if(p.clip==='tilawat'&&g.recite){hand(p,f,'Right',h1);hand(p,f,'Left',h2);pos.addVectors(h1,h2).multiplyScalar(.5);pos.y+=.012;pos.x-=sin(p.yaw)*.035;pos.z-=cos(p.yaw)*.035;tools.mushaf.put(n.compose(pos,q2.setFromAxisAngle(dir.set(cos(p.yaw),0,-sin(p.yaw)),-.50).multiply(q),size.set(1,1,1)))}
  else if(p.clip==='tilawat-mat'&&g.recite){pos.set(p.px+sin(p.yaw)*.47,p.py+.02,p.pz+cos(p.yaw)*.47);tools.rehal.put(n.compose(pos,q,size.set(1,1,1)));pos.y+=.235;tools.mushaf.put(n.compose(pos,q2.setFromAxisAngle(dir.set(cos(p.yaw),0,-sin(p.yaw)),-.12).multiply(q),size.set(1,1,1)))}
  else if(g.clip==='khutba'){hand(p,f,'Right',h1);pos.set(h1.x,p.py,h1.z);tools.staff.put(n.compose(pos,q,size.set(1,max(.5,(h1.y-p.py+.12)/1.15),1)))}
 }
 // The umbrella in the raised hand; the leaf over the head, held or only laid on it.
 function shield(p,f){
  const k=p.covered=p.cover||p.covered,up=p.clip==='shade'||p.clip==='shaded'
  if(k==='umbrella'&&up){hand(p,f,'Right',h1);part(p,f,'Head');h2.copy(CROWN_).applyMatrix4(HAND).applyMatrix4(m);dir.set((h2.x-h1.x)*.55,1,(h2.z-h1.z)*.55).normalize();tools.umbrella.put(n.compose(h1,q2.setFromUnitVectors(Y,dir),size.set(p.sheen,1,p.sheen)))}
  else if(k==='leaf'&&up){hand(p,f,'Right',h1);part(p,f,'Head');h2.copy(CROWN_).applyMatrix4(HAND).applyMatrix4(m);h2.y+=.10;h2.addScaledVector(dir.copy(h1).sub(h2).setY(0),.16);tools.leaf.put(n.compose(h2,q2.setFromAxisAngle(Y,p.yaw+PI),size.setScalar(p.sheen*1.12)));dir.copy(h2).sub(h1);const l=dir.length();h1.addScaledVector(dir,-.18);tools.stalk.put(n.compose(h1,q2.setFromUnitVectors(Y,dir.normalize()),size.set(1,l*1.18*p.sheen,1)))}
 }
 const CROWN_=new V(0,1.83,.02)
 // Two soles against each other, hanging by the straps.
 const HELD=new Q().setFromEuler(new T.Euler(.35,0,PI/2)),HIDE=['#ffffff','#d9b48a','#8b8f98','#c98d62','#5f6470'].map(c=>new T.Color(c).multiplyScalar(1.5))
 const CLOTH=['#3f7d8c','#a5483f','#5d7d3a','#b98a2f','#6b4f8f'].map(c=>new T.Color(c))
 const FABRIC=['#b8464a','#3f6f9c','#5d8a52','#c78a34','#85579a','#2f8f86'].map(c=>new T.Color(c).multiplyScalar(.62)),LYING=new Q().setFromAxisAngle(new V(1,0,0),-PI/2)
 // The mat, and no grass through it.
 out.mat=(x,y,z,a)=>{x+=sin(a)*.20;z+=cos(a)*.20;if(y<2.28)spread(x,z);const k=y<2.28?1:.76;tools.pati.put(n.compose(pos.set(x,y+.012,z),q2.setFromAxisAngle(Y,a),size.set(k,1,k)))}
 const ON_MAT=/^(ground|meal|quilt|linen|basket|book|mat|mat-knee|mat-lap)$/
 const ON_FLOOR={meal:['plate',.40,.028],quilt:['quilt',.34,.09,1],linen:['quilt',.36,.08,2],basket:['basket',.40,.05],book:['book',.33,.26]}
 const used=new Set(),busy=new Set()
 function show(){
  cam.updateMatrixWorld();frustum.setFromProjectionMatrix(view.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));draw.begin();order.length=0
  for(const p of out.people)if(!p.hid&&p.dist<(p.leg?.room?28:far)&&inview(p.px,p.py+.8,p.pz)&&!(p.dist<3&&s.veils?.(p.px,p.py,p.pz)))order.push(p)
  for(const p of out.river?.people||[])if(!p.hid&&p.dist<far*1.25&&inview(p.px,p.py+.8,p.pz))order.push(p)
  for(const p of s.school.guests)if(p.vest&&p.px===p.px&&p.px!==undefined&&p.dist<far*1.25&&!s.unseen?.has(p)&&inview(p.px,p.py+.8,p.pz)&&!(p.dist<3&&s.veils?.(p.px,p.py,p.pz)))vested(p)
  order.sort((a,b)=>a.dist-b.dist);for(const p of order)paint(p);out.drawn=order.length
  // The pupils and the sellers of the school sit on mats too.
  for(const l of [s.school.people,s.school.sellers])for(const p of l||[])if(p.dist<45&&p.clip==='ground'&&!p.act&&p.px===p.px&&inview(p.px,p.py+.3,p.pz))out.mat(p.px,p.py,p.pz,p.yaw)
  const c=cam.position
  for(const l of out.live){
   for(const b of l.places.booths){if(hypot(b.x-c.x,b.z-c.z)>far*1.1)continue;b.y??=level(b.x,b.z);if(!inview(b.x,b.y+1,b.z,1.8))continue;m.compose(pos.set(b.x,b.y,b.z),q.setFromAxisAngle(Y,b.a),size.set(1,1,1));tools.frame.put(m);tools.cloth.put(m,CLOTH[b.tone])}
  }
  ph.people?.craft?.paint(tools)
  // Stoves, dishes and gardens; the fire burns while somebody cooks.
  busy.clear();for(const p of out.people)if(p.leg?.work&&!p.worker&&p.leg.work!=='garden')busy.add(p.src.home.id+p.leg.work)
  for(const l of out.live){
   for(const [id,y] of l.places.yards)for(const k of ['cook','dishes']){const w=y[k]?.thing;if(!w||hypot(w[0]-c.x,w[1]-c.z)>70||!busy.has(id+k)||!l.people.some(a=>a.role==='woman'&&a.home.id===id))continue;w[3]??=level(w[0],w[1]);if(!inview(w[0],w[3],w[1],.6))continue;m.compose(pos.set(w[0],w[3],w[1]),q.setFromAxisAngle(Y,w[2]),size.set(1,1,1));if(k==='dishes')tools.dishes.put(m);else tools.fire.put(n.compose(pos,q,size.set(1,.85+.2*sin(clockTime*13+w[0]),1)))}
   for(const b of l.places.gardens){if(hypot(b.x-c.x,b.z-c.z)>far)continue;b.y??=level(b.x,b.z);if(inview(b.x,b.y,b.z,2.2))tools.bed.put(m.compose(pos.set(b.x,b.y,b.z),q.setFromAxisAngle(Y,b.a),size.set(1,1,1)))}
  }
  // Their sandals stand in pairs on the shelves, each pair in a place of its own.
  used.clear();for(const p of out.people)if(p.sand==='rack'&&!p.hid&&p.dist<60){const o=p.par.m,all=shelves(o);let k=p.rackN??p.a.i*5%all;for(let i=0;i<all&&(k<2||used.has(o.id+k));i++)k=(k+1)%all;used.add(o.id+k);p.rackN=k
   const e=(o.places??=[])[k]??=shelf(o,k);tools.sandals.put(m.compose(pos.set(...e.p.slice(0,1),e.p[2],e.p[1]),q.setFromAxisAngle(Y,e.yaw+PI+.12*sin(k*7)),size.set(1,1,1)),HIDE[p.a.i%5])}
  for(const o of MOSQUES){const d=hypot(o.x-c.x,o.z-c.z);if(d>260)continue
   for(const [x,z,y] of o.horns)for(let k=0;k<4;k++){const a=o.a+k*PI/2+PI/4,r=o.big?.98:.78;tools.horn.put(m.compose(pos.set(x+r*sin(a),y,z+r*cos(a)),q.setFromAxisAngle(Y,a),size.setScalar(1.35)))}
   if(!o.big&&d<90)for(const k of [0,1]){const e=shelf(o,k),x=e.side*o.racks.x,a=o.slot(x,o.racks.z);tools.rack.put(m.compose(pos.set(a[0],o.floor,a[1]),q.setFromAxisAngle(Y,o.a),size.set(1,1,1)))}
   if(d<60){const [x,z,y,w]=o.mic;tools.mic.put(m.compose(pos.set(x+.42*sin(w),y,z+.42*cos(w)),q.setFromAxisAngle(Y,w+PI),size.set(1,1,1)))}}
  draw.end();school.guise?.end()
 }
 // ---- bodies: solid, but put where they are and not pushed there ---------------------------
 const hulls=[],solid=d=>d.setCollisionGroups(0x0010ffff).setSolverGroups(0x00100000),taken=ph.taken
 ph.taken=(x,y,z,v)=>!!taken?.(x,y,z,v)||!v&&hulls.some(h=>h.of&&abs(h.of.ground-y)<.9&&hypot(h.of.px-x,h.of.pz-z)<.42)
 function bodies(){
  const list=[];if(!s.visit&&!(me.wide>.5&&me.speed>1))for(const p of out.river?[...out.people,...out.river.people]:out.people)if(!p.hid&&!p.down&&!p.leg?.bed&&!(p.leg?.room&&p.leg.k!=='stay')&&p.dist<16&&abs(me.y-p.ground)<1.2){const d=hypot(p.px-me.x,p.pz-me.z);if(d<6&&!(p.thin>clockTime))list.push([d,p])}
  list.sort((a,b)=>a[0]-b[0]);const k=min(16,list.length)
  for(let i=0;i<k;i++){const p=list[i][1],h=hulls[i]??=(()=>{const body=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0,-60,0));return {body,shape:world.createCollider(solid(R.ColliderDesc.capsule(.52,.2)),body)}})(),to={x:p.px,y:p.ground+.76,z:p.pz},b=h.body,w=b.translation()
   if(!b.isEnabled())b.setEnabled(true);if(h.of!==p||hypot(w.x-to.x,w.z-to.z)>.5||abs(w.y-to.y)>.3)b.setTranslation(to,true);if(h.of&&h.of!==p&&h.of.hull===h.shape)h.of.hull=null;h.of=p;p.hull=h.shape;b.setNextKinematicTranslation(to)}
  for(let i=k;i<hulls.length;i++)if(hulls[i].of){hulls[i].of.hull=null;hulls[i].of=null;hulls[i].body.setTranslation({x:i*2,y:-60,z:-9},false);hulls[i].body.setEnabled(false)}
  // One who only stands there makes room when somebody wants to get past.
  // But he who sits at his work out in the open, or stands in a boat, stays where
  // he is: there is room to go round him.
  const q=list[0]?.[1],rooted=q=>q.afloat||!q.leg?.room&&q.leg?.k==='stay'&&(SEATED.test(q.clip)||q.leg.tool==='net');if(q&&!q.fray&&list[0][0]<.7&&(s.meddle||s.seek||s.walkTo)&&me.speed<.25){q.press=(q.press||0)+.017;if(q.press>(q.leg?.room&&!s.seek&&!s.walkTo?2.6:.8)){q.press=0;if(!rooted(q))q.thin=clockTime+1.6;else if(!q.heed&&!q.afloat)q.heed={t:0,long:4,salam:false};q.pushes=clockTime-(q.pushedAt??-99)<70?(q.pushes||0)+1:1;q.pushedAt=clockTime;if(s.meddle)ph.memory?.wrong('push',q);if(s.meddle&&!q.leg?.pray&&!q.a.student&&!q.stranger)told(q,q.pushes>1?'curse':'scold')}}else if(q)q.press=0
 }
 // ---- words and sounds -------------------------------------------------------------------------
 let spoke=0,splashed=0,pending=null,pairs=0
 // In the mood he is in; and he who is spoken to answers.
 const temperOf=p=>mood(p.a.i,t,p.day0||0,{sore:clockTime-(p.pushedAt??-99)<50||(ph.memory?.bad(p)||0)>1})
 function told(p,m=temperOf(p)){const l=spirit(p.a.id,p.a.role==='woman',m,!!p.a.student);if(school.mind.say(p,l,3)){p.said=spoke=clockTime;ph.chatter?.met({id:p},l)}}
 // On his way to a prayer that is still to come, or home from one.
 const bound=(p,g)=>{const m=p.par.m,w=g.path,n=w.n-1;return !!m&&hypot(w.x[n]-m.x,w.z[n]-m.z)<17}
 function words(){
  if(pending&&clockTime>pending.at){const {p,line,say}=pending;pending=null;if(say)say();else if(p.dist<14&&!p.hid)school.mind.say(p,line,3);spoke=clockTime;return}
  if(pending||clockTime-spoke<2.4||s.voice&&!s.voice.quiet||!school.mind||s.fight>0||ph.fray?.tense||ph.brain?.scene)return
  let best=null,line='';for(const p of out.people){if(p.dist>11||clockTime-(p.said??-99)<38)continue;const g=p.leg,d=hypot(p.px-me.x,p.pz-me.z)
   if(p.fray||p.stranger&&!(p.guest>clockTime)||p.dread>clockTime||!g.sermon&&!g.bathing&&d<6&&(ph.memory?.bad(p)||0)>3)continue
   if(g.bathing&&d<4.2&&me.on){best=p;line=any(LINES.curtain);break}
   if(p.hid||g.pray||g.recite||g.listens==='quran'||p.a.role==='woman'&&g.clip!=='ground'&&g.clip!=='chat'&&!g.work)continue
   if(g.sermon&&d<16){best=p;line=any(LINES.sermon);p.said=clockTime-31;break}
   if(d>(g.shop?6.5:4.5)||best||s.visit)continue
   // At home: the guest is greeted, if there is nobody asleep.
   if(g.room){if(!g.bed&&d<3.6&&abs(me.y-p.ground)<.9&&g.k==='stay'&&!(p.clock0>clockTime)){best=p;p.clock0=clockTime+(p.hosted?70:28);if(p.hosted&&!p.a.student){told(p);return}p.hosted=true;line=any(p.a.role==='woman'?LINES.hostess:p.a.student?['ভাইয়া, কেমন আছেন?']:LINES.host)}continue}
   if(g.work||g.shop&&g.k==='stay'&&p.said===undefined){best=p;line=any(g.shop?linesOf({...g,work:'buy'}):linesOf(g))}else if(g.clip==='angle'){best=p;line=any(g.river?RIVER:LINES.fish)}else if(g.tool==='net'&&g.k==='stay'){best=p;line=any(LINES.net)}else if(g.wet){best=p;line=any(LINES.bath)}
   else if(g.k==='move'&&g.dress==='white'&&!g.tool){const v=p.par.days?.get(p.day0),u=turn(t),c=v?.calls.find(c=>u>c.azan&&u<c.jamaat);if(bound(p,g)){if(c){best=p;line=c.jamaat-u<45?LINES.late[0]:any(c.jumuah?LINES.friday:LINES.going)}}else if(v?.calls.some(c=>u>c.end&&u<c.end+150)){best=p;line=any(LINES.after)}}
   else if(g.sociable&&!p.a.student){const mate=out.people.find(q=>q!==p&&!q.hid&&q.leg?.sociable&&!q.a.student&&hypot(q.px-p.px,q.pz-p.pz)<2.6);best=p
    if(mate){const [q,a]=talk.V[pairs++%talk.V.length];line=q;mate.said=clockTime;pending={p:mate,line:a,at:clockTime+max(2.2,q.length*.1)}}else if(Math.random()<.7){told(p);return}else line=any(p.a.role==='woman'?LINES.hostess:LINES.salam)}}
  if(best){s.voice?.aired();best.said=clockTime;spoke=clockTime;const said=school.mind.say(best,line,3);if(said&&best.leg.shop){const l=answerOf(line),id=best.leg.shop;pending={at:clockTime+max(1.8,line.length*.1),say:()=>ph.shopSay?.(id,any(l))}}if(said&&!best.leg.shop&&hypot(best.px-me.x,best.pz-me.z)<4.6)ph.chatter?.met({id:best},line)}
 }
 out.splash=(x,z,gain=.5)=>call?.world.once('splash',{at:{x,y:0,z},gain,rate:.9+.2*Math.random(),near:5})
 function water(dt){splashed-=dt;if(splashed>0)return;splashed=.9+Math.random()*1.2;const p=out.people.filter(p=>p.dist<26&&(p.leg.wet||p.leg.bathing));if(p.length){const a=any(p);out.splash(a.px,a.pz,a.leg.bathing?.35:.28)}}
 // How many are at prayer in the mosque that stands there: its sound follows them.
 out.hum=(x,z)=>{const l=out.live.find(l=>hypot(l.m.x-x,l.m.z-z)<8);if(!l)return 0;let k=0;for(const p of l.group)if(p.leg?.pray||p.leg?.listens===true||p.leg?.sermon)k++;return min(1,k/7)}
 // ---- every frame ----------------------------------------------------------------------------------
 function update(dt){
  clockTime+=dt;if(!out.ready){if(!school.ready||!school.kit||!ph.ways)return;if((out.wait=(out.wait||0)+1)<30)return;try{make()}catch(e){console.warn('No village',e);out.errors.push(String(e));out.ready=null}if(out.ready===null){update.off=true;return}call=azan({s,cam,world:sound});reading=tilawat({s,world:sound});out.ready=true}
  const from=performance.now();t=now();const u=turn(t),day=dayOf(school.day,t),jump=last===null||abs(t-last)>5&&!(last>DAY-4&&t<4);last=t
  if(was.x===was.x&&dt>0)me.speed=hypot(s.p.x-was.x,s.p.z-was.z)/dt;was.copy(s.p);me.x=s.p.x;me.y=s.p.y;me.z=s.p.z;me.on=!s.boating&&!s.swim;me.wide=s.riding||ph.police?.driving?.8:.3
  if(clockTime-looked>.5||jump){looked=clockTime;neighbours();lodgers();fields();shopping(day)}work();shopwork_();out.river?.update(dt)
  out.people=[];for(const l of out.live){let v=l.days.get(day);if(!v)continue;for(const p of l.group){if(p.src.role==='friday'&&!v.friday){p.hid=true;p.dist=999;continue}p.day0=day;out.people.push(p)}}
  for(const p of out.lodgers){p.day0=day;out.people.push(p)}
  for(const p of out.hands){p.day0=day;out.people.push(p)}
  for(const p of out.shoppers){p.day0=day;out.people.push(p)}
  for(const p of out.river?.near()||[]){p.day0=day;out.people.push(p)}
  grid.clear();for(const p of out.people)if(p.near&&!p.hid&&p.px!==undefined){const k=floor(p.px/2)*8192+floor(p.pz/2);(grid.get(k)||grid.set(k,[]).get(k)).push(p)}
  for(const p of out.people)move(p,dt,jump||p.px===undefined,u,p.daily?day:p.par.days.get(day))
  ploughs(dt);fight.tick();wet.tick(dt);own.tick(dt);bodies();show();words();water(dt)
  reading.tick(out.people.find(p=>p.leg?.recite&&p.clip===p.leg.clip&&p.fade>=1&&p.dist<70),jump)
  const c=call.tick(dt,u,friday(day),jump)
  if(c)tell(c.jumuah?'আজ শুক্রবার — জুমার আযান হচ্ছে':({fajr:'ফজরের',dhuhr:'যোহরের',asr:'আসরের',maghrib:'মাগরিবের',isha:'এশার'})[c.id]+' আযান হচ্ছে')
  out.cost.ms=T.MathUtils.lerp(out.cost.ms||0,performance.now()-from,.05)
 }
 // Which way they pray here, and a door that opens for one who comes home.
 out.qibla=(x,z)=>{const m=MOSQUES.reduce((a,b)=>hypot(a.x-x,a.z-z)<hypot(b.x-x,b.z-z)?a:b);return m.a+PI};out.open=f=>school.opening?.(f)
 ph.salute=()=>out.salute()
 ph.sitters=()=>out.people.filter(p=>p.leg?.bench&&p.leg.k!=='move'&&!p.hid)
 Object.assign(out,{update:dt=>{if(!update.off)update(dt)},MOSQUES,PRAYERS,kept,draw,me})
 out.plan1=(l,d)=>finish(village(l,l.places,d))
 const live={t:()=>t,today:()=>weekday(dayOf(school.day,t)),call:()=>call,reading:()=>reading,busy:()=>!!working};for(const [k,get] of Object.entries(live))Object.defineProperty(out,k,{get})
 return out
}
