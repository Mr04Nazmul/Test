// Life goes on without him: nobody greets who only walks by, the river has its
// boatmen and fishers, a vehicle that passes his own is no wreck afterwards.
// node check-life.mjs http://localhost:8111/ [greet|river|touch|pass] [report]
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
if(!only||only==='pass'){
 const r=await p.evaluate(async()=>{const {s,ph,school,c}=G,P=G.politics,tr=ph.transport,F=ph.fares,X=-88,Z=100,o=[];at(500);let inp={x:0,y:0};const ang=b=>{const q=b.rotation();return Math.acos(Math.max(-1,Math.min(1,1-2*(q.x*q.x+q.z*q.z))))*57.3}
  const step=(t,f)=>{for(let i=0;i<Math.max(1,Math.round(t*60));i++){at(500);Object.assign(c.input,{...inp,run:false});f?.();up(1/60,true)}}
  P.settle();s.p.set(X,P.P.W(X,Z).y+.1,Z+1);ph.place();F.off=true;step(1);tr.deliver('easybike',{x:X,y:s.p.y+.05,z:Z},Math.PI/2);for(let i=0;i<20&&!s.riding;i++)step(.5);step(1);const B=tr.cart.body
  for(const dir of [1,-1])for(const off of [2.2,1.7,1.2,.4]){for(const f of [...F.list])F.vanish(f);B.setTranslation({x:X,y:P.P.W(X,Z).y+.05,z:Z},true);B.setRotation({x:0,y:Math.sin(Math.PI/4),z:0,w:Math.cos(Math.PI/4)},true);B.setLinvel({x:0,y:0,z:0},true);B.setAngvel({x:0,y:0,z:0},true);step(.6)
   let f;for(let i=0;i<60&&!(f=F.list[0]);i++)await F.appear('easybike');if(!f){o.push({dir,off,none:true});continue}
   const z=Z+off;f.v.ai.put(X-14*dir,z,dir*Math.PI/2);f.run=(function*(){for(;;)yield})();f.waits=null;f.v.ai.follow([[X-13*dir,z],[X,z],[X+14*dir,z],[X+22*dir,z]],{speed:7});let loose=false,mine=0,his=0;step(7,()=>{loose||=!!f.hit;mine=Math.max(mine,ang(B));his=Math.max(his,ang(f.v.car.body))});o.push({dir,off,loose,mine:mine|0,his:his|0})}
  return o});console.table(r);ok(r.every(q=>!q.none&&!q.loose&&q.mine<30&&q.his<30),'who passes by stays on his wheels')}
await b.close();ok(!errors.length,errors.join('\n'));console.log('life ok')
