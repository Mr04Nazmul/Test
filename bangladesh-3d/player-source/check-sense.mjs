// What nobody does without a reason: he does not telephone by himself, neither he
// nor the others stand about in the middle of the road, and the words about the
// chairman's house are heard at the house only.
// node check-sense.mjs http://localhost:8111/ [phone|aside|street|house|crowd]
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
const url=process.argv[2]||'http://localhost:8111/',only=process.argv[3]
const groups={
 phone:()=>{put(-60,125);for(let i=0;i<60&&ph.onRoad(s.p.x,s.p.z);i++)put(-60+i*.5,125);s.instinct=true;const did=new Set();step(150,()=>{if(s.using)did.add(s.using);if(s.use)did.add(s.use)});return {did:[...did],ok:!did.has('phone')}},
 // He steps off the road when he has stood there for long, or before that for a vehicle that waits or to greet somebody; a touch of the stick and he stays his own master.
 aside:()=>{const l=[];for(const [x,z] of [[-39,125],[-39,140],[20,100]]){put(x,z);if(!ph.onRoad(s.p.x,s.p.z))continue;s.instinct=true;const a=s.p.clone();let held=false;step(8,()=>{held||=!!s.meet||!!ph.fares?.list.some(f=>f.on&&f.v.ai?.blocked>1&&Math.hypot(f.v.ai.at.x-a.x,f.v.ai.at.z-a.z)<9)});const early=s.p.distanceTo(a);let t=0;while(ph.onRoad(s.p.x,s.p.z)&&t<25){step(1);t++}l.push([x,z,early,t,ph.onRoad(s.p.x,s.p.z),s.p.distanceTo(a),held])}
  put(-39,125);let n=0;while(!s.aside&&n++<600)step(1/30);const began=!!s.aside;Object.assign(c.input,{x:0,y:1});step(.1);const off=!s.aside;Object.assign(c.input,{x:0,y:0});s.instinct=false
  return {l,began,off,ok:l.length>1&&l.every(e=>(e[2]<.3||e[6])&&!e[4]&&e[5]<10)&&began&&off}},
 street:async()=>{const r=await blows('badol',[10,97]);return {...r,ok:!r.said.some(x=>['w8','w10','w7'].includes(x))&&!r.told.some(x=>/ঢোকা/.test(x))&&!r.grudge&&r.on}},
 house:async()=>{const p=P.manor.at([1,-9,0]),r=await blows('motaleb',[p.x,p.z,p.y]);return {...r,ok:r.on&&r.grudge>0&&r.told.some(x=>/ঢোকা নিষেধ|হারিয়ে/.test(x))}},
 crowd:()=>{put(-5,101);const at=new Map();let most=0,sum=0,who;const seen=new Set();step(100,()=>{for(const m of P.S.list){if(m.inside||m.inCar||m.gone||m.range>60)continue;seen.add(m.id);const e=at.get(m);if(!e||Math.hypot(e.x-m.x,e.z-m.z)>.5||!ph.onRoad(m.x,m.z))at.set(m,{x:m.x,z:m.z,t:0});else{e.t+=1/30;if(e.t>4)sum+=1/30;if(e.t>most){most=e.t;who=m.id}}}});return {people:seen.size,most,who,sum,ok:seen.size>4&&most<40&&sum<200}},
}
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),bad=[]
async function measure(name){
 const page=await browser.newPage({viewport:{width:320,height:240}});page.setDefaultTimeout(400000);page.on('pageerror',e=>bad.push(e.message))
 await page.goto(url+'?play&capture&noopening&logic&transport=roadster&motion&drive',{timeout:120000});await page.waitForFunction(()=>window.test?.game?.school?.ready&&test.game.politics?.ready)
 const r=await page.evaluate(async code=>{const G=test.game,S=G.school,s=G.s,c=G.c,ph=G.ph,P=G.politics,up=G.update.bind(G);test.draw=()=>{};G.update=()=>{}
  const step=(t=1/30,f)=>{for(let i=0;i<Math.max(1,Math.round(t*30));i++){S.set(S.second+1/30);f?.();up(1/30,true)}},put=(x,z,y=P.P.W(x,z).y)=>{s.p.set(x,y+.1,z);s.fall=0;ph.place();step(.3)}
  // Two blows at one of the chairman's men there; then he walks away from it.
  const blows=async(id,[x,z,y])=>{const told=[],said=[],t=c.tell,h=P.X.shout,m=P.S.of(id);c.tell=(...a)=>{told.push(a[0]);return t(...a)};P.X.shout=(m,id,q)=>{said.push(id);return h(m,id,q)}
   put(x,z,y);m.inside=false;m.seat=null;m.tasks=[];m.x=s.p.x+1.2;m.z=s.p.z;m.y=s.p.y;P.B.clear(m);m.order({name:'held',pri:7,*run(){for(;;)yield}});let a;for(let i=0;i<300&&!(a=P.B.actor(m));i++){step(.1);await new Promise(r=>setTimeout(r,20))}m.drop('held');if(!a)return {on:false,said,told:['no figure']};for(let i=0;i<2;i++){ph.struck(a,'jab');step(.5)}
   const on=!!P.alarm.on;s.health=100;step(6,()=>{s.health=100});const kept=told.slice();if(P.alarm.on){if(id==='motaleb')P.alarm.on.last=-999;else put(x-60,z+4)}step(12,()=>{s.health=100});return {on,said,told:told.filter(x=>x!==undefined),kept:kept.length,grudge:P.alarm.grudge}}
  S.set(500);up(1/30,true);P.settle();return new Function('G','S','s','c','ph','P','step','put','blows','return ('+code+')()')(G,S,s,c,ph,P,step,put,blows)},groups[name].toString())
 console.log(name.padEnd(8),JSON.stringify(r,(k,v)=>typeof v==='number'?+v.toFixed(2):v));if(!r.ok)bad.push(name);await page.close()
}
await Promise.all((only?[only]:Object.keys(groups)).map(measure));await browser.close();assert.deepEqual(bad,[]);console.log('sense ok')
