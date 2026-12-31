// Life goes on without him: nobody greets who only walks by, the river has its
// boatmen and fishers, a vehicle that passes his own is no wreck afterwards.
// node check-life.mjs http://localhost:8111/ [greet|river|touch|porter|press|pair|ride|pass] [report]
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
const [,,url='http://localhost:8111/',only='',report='']=process.argv
const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const p=await b.newPage({viewport:{width:320,height:240}});p.setDefaultTimeout(900000);const errors=[];p.on('pageerror',e=>errors.push(e.message))
await p.goto(url+'?play&capture&noopening&logic&transport=roadster&motion&drive&eco',{timeout:120000});await p.waitForFunction(()=>window.test?.game?.school?.ready&&test.game.politics?.ready)
await p.evaluate(()=>{const G=window.G=test.game;window.up=G.update.bind(G);test.draw=()=>{};G.update=()=>{};
 window.at=t=>{G.school.set(t);up(1/30,true)}
 window.run=async(t,input,f)=>{const n=Math.round(t*30);for(let i=0;i<n;i++){Object.assign(G.c.input,{x:0,y:0,run:false,...input?.()});G.school.set(G.school.second+1/30);up(1/30,true);f?.(i);if(i%30===0)await new Promise(r=>setTimeout(r,4))}}})
const ok=(v,m)=>{if(report){if(!v)console.log('NOT',m)}else assert.ok(v,m)}
if(!only||only==='greet'){
 const r=await p.evaluate(async()=>{const {s,ph,school}=G,V=ph.village,P=G.politics,out=[]
  // Everyone near him who turns to him or lifts the hand.
  const watch=()=>{const was=new Map(),n={salam:0,heed:0,near:new Set()};return {n,f(){const all=[...V.people,...school.people,...school.guests,...(G.people?.residents||[])]
   for(const q of all){const x=q.px??q.x,z=q.pz??q.z;if(!(Math.hypot(x-s.p.x,z-s.p.z)<9)||q.hid)continue;n.near.add(q);const a=q.clip==='salam'||q.rig?.current==='Salam',h=!!q.heed||q.act?.k==='greet'||!!q.talking,w=was.get(q)||[];if(a&&!w[0])n.salam++;if(h&&!w[1])n.heed++;was.set(q,[a,h])}}}}
  at(1240);s.p.set(-88,P.P.W(-88,100).y+.1,100);ph.place();await run(6)
  // What is said to him by people who are at their own business.
  const said=[],mind=school.mind,say0=mind.say;mind.say=(q,l,...a)=>{const r=say0(q,l,...a);if(Math.hypot((q.px??q.x)-s.p.x,(q.pz??q.z)-s.p.z)<4.5)said.push(l);return r}
  const go=async(x,z,t,w)=>run(t,()=>{const dx=x-s.p.x,dz=z-s.p.z;if(Math.hypot(dx,dz)<.5)return;s.yaw=Math.PI-Math.atan2(dx,dz);return {x:0,y:1}},w)
  // Close past people who stand, talk or work, one after the other.
  for(const [name,x0,z0] of [['bazaar',-10,100],['village',-88,100]]){
   s.p.set(x0,4,z0);ph.place();await run(3);const w=watch();said.length=0;let k=0;const done=new Set()
   for(let i=0;i<30&&k<12;i++){const q=[...V.people].filter(q=>!q.hid&&!done.has(q)&&!(q.par?.m&&Math.hypot(q.px-q.par.m.x,q.pz-q.par.m.z)<16)&&!q.leg?.room&&!q.leg?.bed&&!q.leg?.pray&&q.px===q.px&&Math.abs(q.ground-s.p.y)<2).sort((a,b)=>Math.hypot(a.px-s.p.x,a.pz-s.p.z)-Math.hypot(b.px-s.p.x,b.pz-s.p.z))[0];if(!q)break;done.add(q)
    const a=(q.yaw||0),X=q.px+Math.sin(a)*1.3,Z=q.pz+Math.cos(a)*1.3;s.p.set(X-Math.cos(a)*5,(q.ground??q.py)+1.1,Z+Math.sin(a)*5);ph.place();await run(.3);k++;await go(X+Math.cos(a)*6,Z-Math.sin(a)*6,5,w.f)}
   out.push({name:name+', past '+k,salam:w.n.salam,heed:w.n.heed,said:said.length,near:w.n.near.size})
   // And he who stands before somebody and looks at him is answered.
   let asked=0,answered=0;for(const q of [...V.people].sort((a,b)=>Math.hypot(a.px-x0,a.pz-z0)-Math.hypot(b.px-x0,b.pz-z0))){if(asked>5)break;const g=q.leg;if(q.hid||q.px!==q.px||g?.k!=='stay'||g.room||g.bed||g.pray||g.wet||g.recite||g.listens||g.sermon||g.bathing)continue
    if(q.par?.m&&Math.hypot(q.px-q.par.m.x,q.pz-q.par.m.z)<16)continue // in the mosque he is a guest
    // From before him or from one side, wherever there is room to stand; not on a counter.
    let h=!!q.heed;    for(const e of [0,.9,-.9,1.8,-1.8]){const a=(q.yaw||0)+e,to=()=>Math.atan2(q.px-s.p.x,q.pz-s.p.z),far=()=>Math.hypot(q.px-s.p.x,q.pz-s.p.z);s.p.set(q.px+Math.sin(a)*2.8,(q.ground??q.py)+1.1,q.pz+Math.cos(a)*2.8);ph.place()

     // He walks up to him, as one does, and stops.
     await run(3,()=>far()>1.5?(s.yaw=Math.PI-to(),{x:0,y:.6}):null,()=>{if(q.heed)h=true});if(Math.abs(s.p.y-(q.ground??q.py))>.3||far()>1.85||Math.cos(to()-s.angle)<.8)continue
     asked++;await run(4,()=>{if(q.heed)h=true});if(h)answered++;else (out.not??=[]).push([q.a.id,g.clip,g.work,q.a.role].join(' '));break}}
   out.at(-1).asked=asked;out.at(-1).answered=answered}
  return out});console.table(r)
 ok(r.every(q=>q.near>5),'he met people');ok(r.reduce((n,q)=>n+q.salam+q.heed,0)<=3,'they leave him who walks by alone')
 ok(r.every(q=>q.asked>2)&&r.reduce((n,q)=>n+q.answered,0)>=.6*r.reduce((n,q)=>n+q.asked,0),'he who stands before somebody is answered')}
if(!only||only==='river'){
 const r=await p.evaluate(async()=>{const {s,ph,school}=G,V=ph.village;at(500);s.p.set(232,3,109);ph.place();await run(12);const R=V.river;if(!R)return {none:true}
  const {crews,fishers}=R,people=[...R.people,...fishers],o={on:crews.filter(c=>c.on).length,shown:people.filter(p=>!p.hid).length,clips:[...new Set(people.map(p=>p.clip))].join(),rows:[],ground:9,meet:99,nets:0,lost:0}
  const {bank,river}=await Promise.resolve(window.world_||{}),z0=crews.filter(c=>c.row).map(c=>c.z),lo=[...z0],hi=[...z0],thrown=new Set()
  for(let k=0;k<12;k++)await run(20,null,i=>{if(i%6)return;crews.filter(c=>c.row).forEach((c,j)=>{lo[j]=Math.min(lo[j],c.z);hi[j]=Math.max(hi[j],c.z)})
   const f=ph.boats.fleet.map(b=>b.body.translation());for(const c of crews){f.forEach((q,j)=>{if(j!==c.b)o.meet=Math.min(o.meet,Math.hypot(q.x-c.x,q.z-c.z))});for(const e of [-4,0,4])o.ground=Math.min(o.ground,-ph.boats.deep?.(c.x+e*Math.sin(c.a),c.z+e*Math.cos(c.a))||9);for(const m of c.men)if(Math.hypot(m.p.px-c.x,m.p.pz-c.z)>4||m.p.py<0||m.p.py>1.1)o.lost++}
   for(const p of people)if(p.clip==='net-throw')thrown.add(p.a.id)})
  o.rows=lo.map((l,j)=>+(hi[j]-l).toFixed(1));o.nets=thrown.size;o.meet=+o.meet.toFixed(1);delete o.ground
  s.p.set(150,3,109);ph.place();school.set(school.second);const night=[];at(2400);night.push(2400);await run(4);o.night=night[0]??null;o.asleep=people.filter(p=>!p.hid).length;return o});console.log(r)
 if(!r.none){ok(r.on===6&&r.shown>=12,'boats and fishers are there');ok(r.rows.every(v=>v>40),'the boatmen row along the river');ok(r.nets>=3,'nets are thrown');ok(r.meet>4.2,'no boat runs into another');ok(!r.lost,'each stands in his boat');ok(r.asleep===0,'at night nobody is out')}else ok(false,'no river people')}
if(!only||only==='touch'){
 const r=await p.evaluate(async()=>{const {s,ph,school,c}=G,V=ph.village,o=[];at(560);s.p.set(232,3,109);ph.place();await run(10);const R=V.river;if(!R?.fishers)return [{who:'nobody with a body'}]
  const mind=school.mind,say0=mind.say;let heard=[];mind.say=(q,l,...a)=>{heard.push([q,l]);return say0(q,l,...a)}
  const temper=ph.temper,say1=temper?.say;if(say1)temper.say=(q,l,...a)=>{heard.push([q,l]);return say1.call(temper,q,l,...a)}
  const talk=q=>heard.filter(h=>h[0]===q||h[0]===q.foe||h[0]?.crowd===q).length,far=q=>Math.hypot(q.px-s.p.x,q.pz-s.p.z),to=q=>Math.atan2(q.px-s.p.x,q.pz-s.p.z)
  for(const q of R.fishers){
   // Straight at him from behind and from either side, for five seconds each.
   let near=9,heed=false,look=false,fell=false;const w=()=>{fell||=!!s.fall;near=Math.min(near,far(q));heed||=!!q.heed;look||=/look|idle|scold/.test(q.clip)};heard=[]
   for(const e of [Math.PI,2.2,-2.2]){const a=q.yaw+e;s.p.set(q.px+Math.sin(a)*3,q.ground+1.4,q.pz+Math.cos(a)*3);ph.place();await run(5,()=>(s.yaw=Math.PI-to(q),{x:0,y:1}),w)}
   await run(3,null,w);o.push({who:q.a.id,tool:q.leg.tool,near:+near.toFixed(2),heed,look,fell,said:talk(q),home:q.a.home.id})}
  for(const [i,q] of R.fishers.entries()){let hurt=false,why='';for(let i=0;i<20&&(s.fall||s.beat>0||s.fight>0||q.fray);i++)await run(1);why=[s.fall||0,s.beat||0,!!q.fray].join();s.p.set(q.px-Math.sin(q.yaw)*2,q.ground+1.4,q.pz);ph.place();await run(.5)
   for(let i=0;i<4;i++){await run(1.2,()=>far(q)>.8?(s.yaw=Math.PI-to(q),{x:0,y:.7}):null);c.act('punch');await run(1.2,null,()=>{hurt||=!!q.fray||!!q.down})}
   o[i].hurt=hurt;if(!hurt)o[i].hurt='no '+why+' '+far(q).toFixed(1)+' '+q.clip;s.p.set(q.spot[0]-Math.sin(q.yaw)*40,3,q.spot[1]);ph.place();s.fight=0;for(const a of V.active||[])V.river&&(a.foe&&(a.foe.angry=0));await run(6)}
  // Aboard with those who work in the boats: they have a body too.
  // On his feet again after the blows first.
  s.p.set(150,3,109);ph.place();for(let i=0;i<20&&(i<2||s.fall||s.beat>0||s.fight>0);i++)await run(1)
  for(const k of [2,4,0]){const C=R.crews[k],q=C.men[0].p;s.boating=false;let near=9,heed=false,said=0;heard=[];const put=()=>{const u=C.men[0].z>0?-1.1:1.1;s.p.set(q.px+Math.sin(C.a)*u,q.py+1.0,q.pz+Math.cos(C.a)*u);ph.place()};put();await run(.6);put()
   await run(4,()=>(s.yaw=Math.PI-to(q),{x:0,y:1}),()=>{near=Math.min(near,far(q));heed||=!!q.heed});o.push({who:'boat '+k,tool:q.leg.tool,near:+near.toFixed(2),heed,said:talk(q),me:[s.p.y.toFixed(1),q.py.toFixed(1),!!s.swim].join()})}
  // Where they go in the evening, and that they come back.
  s.p.set(150,3,109);ph.place();const legs=R.fishers.map(q=>q.daily(0)),gap=legs.flatMap(l=>l.slice(1).map((g,i)=>Math.abs(g.t0-l[i].t1)));o.push({who:'day',gap:Math.max(...gap),hid:legs.filter(l=>l.some(g=>g.hid)).length,walks:legs.filter(l=>l.filter(g=>g.k==='move').length===2).length,err:V.errors.join()})
  return o});console.table(r)
 const m=r.filter(q=>q.home!==undefined),b=r.filter(q=>/^boat/.test(q.who))
 ok(m.length===5&&m.every(q=>q.near>.42&&!q.fell),'nobody walks into a fisher');ok(m.every(q=>q.heed&&q.look&&q.said),'he looks up and says something');ok(m.every(q=>q.hurt===true),'a blow is felt')
 ok(b.length===3&&b.every(q=>q.near>.42&&q.heed),'nor into a boatman');ok(r.at(-1).gap<.01&&r.at(-1).walks===5&&!r.at(-1).err,'they come and go by day')}
if(!only||only==='porter'){
 // He who carries baskets, a car parked where he works, and him in the way.
 const r=await p.evaluate(async()=>{const {s,ph}=G,V=s.p.constructor,o={};at(1100);s.p.set(362,3,86);ph.place();await run(3)
  const Y=1.5,N=G.people.residents.find(a=>a.id==='05-Nahid');ph.transport.deliver('cng',{x:368.2,y:s.p.y+.1,z:81.5},Y,undefined,true);await run(1);const C=ph.transport.all.find(u=>u.id==='cng'&&u.slot)
  const at_=()=>N.body.translation(),d=()=>{const n=at_();return Math.hypot(n.x-s.p.x,n.z-s.p.z)},inside=q=>{const c=C.cart.body.translation(),x=Math.sin(Y),z=Math.cos(Y),dx=q.x-c.x,dz=q.z-c.z;return Math.abs(dx*z-dz*x)<.6&&Math.abs(dx*x+dz*z)<1.4}
  // Each thing he carries: always somewhere, never leaping, never in another or in the car.
  o.jump=0;o.lost=0;o.apart=9;o.trips=0;o.under=0;const was=new Map();let on=null
  const f=()=>{const w=N.work;if(!w)return;if(on&&!w.on)o.trips++;on=w.on;const P=w.items.map(i=>i.o.parent?i.o.getWorldPosition(new V()):null);P.forEach((q,k)=>{if(!q){o.lost++;return}const l=was.get(k);if(l)o.jump=Math.max(o.jump,l.distanceTo(q));was.set(k,q);if(w.on===w.items[k].o)return;if(inside(q))o.under++;for(let j=0;j<k;j++)if(P[j]&&w.on!==w.items[j].o)o.apart=Math.min(o.apart,Math.hypot(q.x-P[j].x,q.z-P[j].z))})}
  await run(45,null,f)
  // Breast to breast with him, and the car behind him.
  for(let i=0;i<60;i++){await run(.5,null,f);const n=at_();if(Math.hypot(n.x-367,n.z-83)<1.2&&!N.work?.step)break}
  const n=at_();s.p.set(n.x-.3,s.p.y+.3,n.z+.45);ph.place();let close=0,longest=0,within=0;const t0=o.trips;await run(45,null,()=>{f();if(d()<.75)longest=Math.max(longest,++close);else close=0;if(inside(at_()))within++});o.close=longest/30;o.within=within/30;o.goesOn=o.trips-t0
  // Backwards past the car: it stays there to be seen; behind it he is not hidden by it.
  const there=()=>!(C.model.userData.thinned>.5);let flips=0,v=there();for(const lat of [.98,1.15]){s.p.set(368.2+.2-lat*.07,s.p.y+.1,81.5+lat);ph.place();await run(1);v=there();if(!v)flips+=9;for(let i=0;i<100;i++){s.yaw=Math.PI-1.26;s.p.x-=.02;ph.place();up(1/30,true);if(there()!==v){v=!v;flips++;const e=C.cart.body.translation(),x=Math.sin(Y),z=Math.cos(Y),in_=q=>[(q.x-e.x)*z-(q.z-e.z)*x,(q.x-e.x)*x+(q.z-e.z)*z].map(n=>n.toFixed(2)).join();(o.when??=[]).push(v+' him '+in_(s.p)+' lens '+in_(test.cam.position)+' up '+(test.cam.position.y-s.p.y).toFixed(2))}}}o.flips=flips
  s.p.set(368.2+2.1,s.p.y+.1,81.6);ph.place();await run(1.5,()=>{s.yaw=Math.PI-Y});o.behind=there()
  return o});console.log(r)
 ok(r.lost===0&&r.jump<.35,'what he carries is always somewhere');ok(r.apart>.5&&r.under===0,'each lies in a place of its own');ok(r.trips>=3&&r.goesOn>=1,'and gets there');ok(r.close<4&&r.within<.5,'he does not stay breast to breast, nor in a car');ok(r.flips===0,'a car does not vanish for a corner of it');ok(!r.behind,'nor is he hidden by one')
}
if(!only||only==='press'){
 // Walked straight at for four seconds: nobody is walked through.
 const r=await p.evaluate(async()=>{const {s,ph,school}=G,V=ph.village,o=[]
  for(const [t,x,z] of [[1100,-10,100],[600,-88,100],[700,24,64]]){at(t);s.p.set(x,4,z);ph.place();await run(5);const done=new Set()
   for(let k=0;k<7;k++){const q=[...V.people,...school.people,...school.sellers,...G.people.residents.filter(a=>a.model)].filter(q=>!done.has(q)&&!q.hid&&!q.leg?.room&&!q.leg?.bed&&!q.leg?.pray&&(q.body||q.px===q.px&&q.px!==undefined)&&(q.body||q.leg?.k==='stay'||q.a?.seller&&q.here)).map(q=>{const c=()=>q.body?.translation?q.body.translation():{x:q.px,z:q.pz};return {q,c,g:q.body?q.body.translation().y-q.h/2:q.ground,d:Math.hypot(c().x-s.p.x,c().z-s.p.z)}}).filter(e=>Math.abs(e.g-s.p.y)<2&&e.d<40).sort((a,b)=>a.d-b.d)[0];if(!q)break;done.add(q.q)
    const c=q.c(),a=k*1.9;let spot=null;for(let j=0;j<8&&!spot;j++){const w=a+j*.8,v=ph.footing(new s.p.constructor(c.x+1.6*Math.sin(w),q.g+.2,c.z+1.6*Math.cos(w)));if(v&&Math.abs(v.y-q.g)<.5)spot=v}if(!spot)continue
    s.p.copy(spot);ph.place();let near=9;await run(4,()=>{const c=q.c();s.yaw=Math.PI-Math.atan2(c.x-s.p.x,c.z-s.p.z);return {y:1}},()=>{const c=q.c();if(!q.q.hid&&!q.q.down)near=Math.min(near,Math.hypot(c.x-s.p.x,c.z-s.p.z))})
    o.push({who:q.q.a?.id||q.q.id,clip:q.q.clip||q.q.action,near:+near.toFixed(2),t})}}
  return o});console.table(r)
 ok(r.length>=12&&r.every(q=>q.near>.3),'nobody is walked through')
}
if(!only||only==='pair'){
 // Two who touch do not carry each other off, and everybody has a place of his own.
 const r=await p.evaluate(async()=>{const {s,ph}=G,o={fast:0,his:0,same:[],seen:0},K=G.people.residents.find(a=>a.id==='06-Kabir');
  for(const [t,x,z] of [[480,-30,100],[480,70,100],[1500,-30,100]]){at(t);s.p.set(x,5,z);ph.place();await run(5);const g=G.school.guests.filter(q=>q.px===q.px&&q.px!==undefined&&!q.guest&&q.leg.k==='stay');o.seen+=g.length;for(let a=0;a<g.length;a++)for(let b=a+1;b<g.length;b++)if(Math.hypot(g[a].px-g[b].px,g[a].pz-g[b].pz)<.3)o.same.push(t+' '+g[a].mind.id+'+'+g[b].mind.id)}
  at(1500);s.p.set(107,5,-214);ph.place();for(let i=0;i<30&&!K.body;i++)await run(.5);await run(1)
  let q=s.p.clone(),l=null,i=0;for(const turn of [.012,-.012,.03]){s.p.set(105,s.p.y+.1,-215.6);s.yaw=0;ph.place();await run(.5);q=s.p.clone();l=null;await run(10,()=>{const c=K.body.translation(),near=Math.hypot(c.x-s.p.x,c.z-s.p.z);s.yaw=near>1.3?Math.PI-Math.atan2(c.x-s.p.x,c.z-s.p.z):s.yaw+turn;return {y:i++%150<110?1:0}},()=>{const c=K.body.translation();if(i%10)return;if(l){o.fast=Math.max(o.fast,Math.hypot(s.p.x-q.x,s.p.z-q.z)*3);o.his=Math.max(o.his,Math.hypot(c.x-l.x,c.z-l.z)*3)}q=s.p.clone();l={x:c.x,z:c.z}})}
  return o});console.log(r)
 ok(r.fast<2.8&&r.his<2.8,'two who touch do not carry each other off');ok(r.seen>5&&!r.same.length,'no two stand in one place')
}
if(!only||only==='ride'){
 // Getting on and off, struck, somebody lying in the road, what lies on the ground, and how he holds himself.
 const r=await p.evaluate(async()=>{const {s,ph}=G,F=ph.fares,V=s.p.constructor,o={on:0,off:0,air:0,leap:0};at(1000);s.p.set(0,4,103);ph.place();await run(2);F.want='porag'
  // Nobody sits on the air beside it, and nobody leaps on to the seat.
  const was=new Map(),K=F.KINDS,look=()=>{for(const f of F.list){const b=f.v.car.body.translation(),y=f.yaw,k=K[f.id];for(const q of f.loose||[]){if(q.px!==q.px||q.act||q.down)continue;const dx=q.px-b.x,dz=q.pz-b.z,l=Math.abs(dx*Math.cos(y)-dz*Math.sin(y));if(q.sat>.3&&l>k.w)o.air++;const w=was.get(q);if(w&&w[2]===G.school.second-0)continue;if(w)o.leap=Math.max(o.leap,Math.hypot(q.px-w[0],q.pz-w[1]));was.set(q,[q.px,q.pz])}for(const q of f.riders)if(was.has(q)){o.on++;was.delete(q)}}}
  for(let i=0;i<220&&o.on<2;i++){await run(1,null,look);if(i%8===7){const f=F.list.find(f=>f.waits);if(f){const c=f.stop;s.p.set(c.x+3,c.y+.3,c.z+3);ph.place()}}}
  // Struck, the driver gets down and runs, and the vehicle stays where it is all the while.
  o.gone=0;o.jump=0;let f=null;for(let i=0;i<150&&!f;i++){await run(.4);f=F.list.find(f=>f.id!=='family'&&f.v.ai&&!f.fear&&!f.loose)}F.off=true
  if(f){const b=f.v.car.body,D=f.driver;D.nature='afraid';let c=b.translation(),at0={x:c.x,z:c.z};s.p.set(c.x+1.6*Math.cos(f.yaw),c.y+.1,c.z-1.6*Math.sin(f.yaw));ph.place();up(1/30,true);const R=Math.random;Math.random=()=>.3;F.startle(f);Math.random=R;let l=[D.px,D.py,D.pz]
   for(let i=0;i<60;i++){up(1/30,true);if(F.list.includes(f)){c=b.translation();at0={x:c.x,z:c.z}}if(!f.v.model.visible&&!ph.transport.all.some(u=>u.slot&&u.model.visible&&u.id===f.id&&Math.hypot(u.model.position.x-at0.x,u.model.position.z-at0.z)<1.2))o.gone++;o.jump=Math.max(o.jump,Math.hypot(D.px-l[0],D.py-l[1],D.pz-l[2]));l=[D.px,D.py,D.pz]}o.left=!F.list.includes(f)||!!F.how?.drive;o.how=[f.id,JSON.stringify(F.how),!!f.hit,!!D.out,D.act?.k,f.quit,ph.transport.all.filter(u=>u.id===f.id).map(u=>!!u.slot)].join(' ')}
  // One who lies before it is not driven over.
  F.off=false;let g=null;for(let i=0;i<200&&!g;i++){await run(.3);g=F.list.find(f=>f.id!=='family'&&f.v.ai?.speed>3&&!f.fear)}F.off=true;o.over=0
  if(g){const m=g.v.ai.at,u=Math.sin(m.yaw),w=Math.cos(m.yaw),q=G.school.guest({i:991,build:1,teacher:true,role:'man',phase:.3,look:'06'},'06');Object.assign(q,{sat:0,guest:true,leg:{k:'stay',clip:'idle'},px:m.x+u*9,pz:m.z+w*9,py:m.y,ground:m.y,yaw:0,dist:5});q.o.y=NaN;ph.runover.strike(q,{x:q.px-w,z:q.pz+u,ux:w,uz:-u,half:.5,v:3});q.down.body.setLinvel({x:0,y:0,z:0},true)
   for(let i=0;i<210&&q.down;i++){s.p.set(q.px+w*4,s.p.y,q.pz-u*4);ph.place();up(1/30,true);q.dist=5;q.down.rest=99;ph.runover.drive(q,1/30,()=>{});if(!q.down)break;const b=g.v.car.body.translation(),y=g.yaw,k=K[g.id];for(const h of [.1,.6,1.1,1.65]){const e=new V(0,h,0).applyQuaternion(q.down.q).add(q.down.pos),dx=e.x-b.x,dz=e.z-b.z,F0=dx*Math.sin(y)+dz*Math.cos(y);if(Math.abs(dx*Math.cos(y)-dz*Math.sin(y))<k.w-.1&&F0<k.f-.1&&F0>-k.b+.1){o.over++;o.where??=[g.id,h,'v',g.v.ai?.speed.toFixed(1),'ahead',F0.toFixed(2),'step',i,'body moves',Math.hypot(q.down.body.linvel().x,q.down.body.linvel().z).toFixed(1),!!g.fear,!!g.hit].join(' ')}}}o.lay=true;if(q.down)ph.runover.free(q);const i=G.school.guests.indexOf(q);if(i>=0)G.school.guests.splice(i,1)}
  // Up against the sacks from all sides: his feet stay outside.
  s.p.set(50,4,178.5);ph.place();const N=G.people.residents.find(a=>a.id==='10-Rubel');for(let i=0;i<40&&!(N.work?.items.length&&N.body);i++)await run(.5);o.sack=9
  for(let k=0;k<5&&N.work;k++){const it=N.work.items.find(i=>i.o!==N.work.on);if(!it)break;const c=it.o.position;s.p.set(c.x+1.2*Math.sin(k*1.3),c.y+.15,c.z+1.2*Math.cos(k*1.3));ph.place();await run(2.2,()=>{s.yaw=Math.PI-Math.atan2(c.x-s.p.x,c.z-s.p.z);return {x:0,y:1}},()=>{if(it.o!==N.work?.on&&Math.abs(c.y-s.p.y)<.4)o.sack=Math.min(o.sack,Math.hypot(c.x-s.p.x,c.z-s.p.z))})}
  // At a walk he turns about without throwing himself down.
  const H=n=>{const v=new V();G.man.rge.bones[n].getWorldPosition(v);return v};o.tilt=0;let held=0
  for(const [x,z] of [[40,100],[30,104],[104,-205]]){s.p.set(x,4,z);ph.place();await run(3);for(let i=0;i<200;i++){const a=(i/13|0)*2.3,m=(i/65|0)%2?.45:.9;Object.assign(G.c.input,{x:Math.sin(a)*m,y:Math.cos(a)*m,run:false});up(1/20,true);if(s.fall>0)held=20;if(held-->0||s.vault)continue;o.tilt=Math.max(o.tilt,Math.acos(H('Head').sub(H('Hips')).normalize().y)*57.3)}}
  return o});console.log(r)
 ok(r.on>=1&&r.air===0&&r.leap<.2,'he steps in and sits down inside');ok(r.left&&r.gone===0&&r.jump<.35,'struck, he jumps down or drives off, and the vehicle is there all the while');ok(r.lay&&r.over===0,'nobody is driven over who lies there');ok(r.sack>.36&&r.sack<9,'nobody stands in the sacks');ok(r.tilt<27,'at a walk he keeps himself upright')
}
if(!only||only==='pass'){
 const r=await p.evaluate(async()=>{const {s,ph,school,c}=G,P=G.politics,tr=ph.transport,F=ph.fares,X=-88,Z=100,o=[];at(500);let inp={x:0,y:0};const ang=b=>{const q=b.rotation();return Math.acos(Math.max(-1,Math.min(1,1-2*(q.x*q.x+q.z*q.z))))*57.3}
  const step=(t,f)=>{for(let i=0;i<Math.max(1,Math.round(t*60));i++){at(500);Object.assign(c.input,{...inp,run:false});f?.();up(1/60,true)}}
  P.settle();s.p.set(X,P.P.W(X,Z).y+.1,Z+1);ph.place();F.off=true;step(1);tr.deliver('easybike',{x:X,y:s.p.y+.05,z:Z},Math.PI/2);for(let i=0;i<20&&!s.riding;i++)step(.5);step(1);const B=tr.cart.body
  for(const dir of [1,-1])for(const off of [2.2,1.7,1.2,.4]){for(const f of [...F.list])F.vanish(f);B.setTranslation({x:X,y:P.P.W(X,Z).y+.05,z:Z},true);B.setRotation({x:0,y:Math.sin(Math.PI/4),z:0,w:Math.cos(Math.PI/4)},true);B.setLinvel({x:0,y:0,z:0},true);B.setAngvel({x:0,y:0,z:0},true);step(.6)
   let f;for(let i=0;i<60&&!(f=F.list[0]);i++)await F.appear('easybike');if(!f){o.push({dir,off,none:true});continue}
   const z=Z+off;f.v.ai.put(X-14*dir,z,dir*Math.PI/2);f.run=(function*(){for(;;)yield})();f.waits=null;f.v.ai.follow([[X-13*dir,z],[X,z],[X+14*dir,z],[X+22*dir,z]],{speed:7});let loose=false,mine=0,his=0;step(7,()=>{loose||=!!f.hit;mine=Math.max(mine,ang(B));his=Math.max(his,ang(f.v.car.body))});o.push({dir,off,loose,mine:mine|0,his:his|0})}
  return o});console.table(r);ok(r.every(q=>!q.none&&!q.loose&&q.mine<30&&q.his<30),'who passes by stays on his wheels')}
await b.close();ok(!errors.length,errors.join('\n'));console.log('life ok')
