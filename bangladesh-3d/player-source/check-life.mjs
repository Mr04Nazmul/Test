// Life goes on without him: nobody greets who only walks by, the river has its
// boatmen and fishers, a vehicle that passes his own is no wreck afterwards.
// node check-life.mjs http://localhost:8111/ [greet|river|pass] [report]
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
const [,,url='http://localhost:8111/',only='',report='']=process.argv
const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const p=await b.newPage({viewport:{width:320,height:240}});p.setDefaultTimeout(900000);const errors=[];p.on('pageerror',e=>errors.push(e.message))
await p.goto(url+'?play&capture&noopening&logic&transport=roadster&motion&drive&eco',{timeout:120000});await p.waitForFunction(()=>window.test?.game?.school?.ready&&test.game.politics?.ready)
await p.evaluate(()=>{const G=window.G=test.game;window.up=G.update.bind(G);test.draw=()=>{};G.update=()=>{};
 window.run=async(t,input,f)=>{const n=Math.round(t*30);for(let i=0;i<n;i++){Object.assign(G.c.input,{x:0,y:0,run:false,...input?.()});up(1/30,true);f?.(i);if(i%30===0)await new Promise(r=>setTimeout(r,4))}}})
const ok=(v,m)=>{if(report){if(!v)console.log('NOT',m)}else assert.ok(v,m)}
if(!only||only==='greet'){
 const r=await p.evaluate(async()=>{const {s,ph,school}=G,V=ph.village,P=G.politics,out=[]
  // Everyone near him who turns to him or lifts the hand.
  const watch=()=>{const was=new Map(),n={salam:0,heed:0,near:new Set()};return {n,f(){const all=[...V.people,...school.people,...school.guests,...(G.people?.residents||[])]
   for(const q of all){const x=q.px??q.x,z=q.pz??q.z;if(!(Math.hypot(x-s.p.x,z-s.p.z)<9)||q.hid)continue;n.near.add(q);const a=q.clip==='salam'||q.rig?.current==='Salam',h=!!q.heed||q.act?.k==='greet'||!!q.talking,w=was.get(q)||[];if(a&&!w[0])n.salam++;if(h&&!w[1])n.heed++;was.set(q,[a,h])}}}}
  school.set(1240);s.p.set(-88,P.P.W(-88,100).y+.1,100);ph.place();await run(6)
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
 const r=await p.evaluate(async()=>{const {s,ph,school}=G,V=ph.village;school.set(500);s.p.set(232,3,109);ph.place();await run(12);const R=V.river;if(!R)return {none:true}
  const {crews,shore,people}=R,o={on:crews.filter(c=>c.on).length,shown:people.filter(p=>!p.hid).length,clips:[...new Set(people.map(p=>p.clip))].join(),rows:[],ground:9,meet:99,nets:0,lost:0}
  const {bank,river}=await Promise.resolve(window.world_||{}),z0=crews.filter(c=>c.row).map(c=>c.z),lo=[...z0],hi=[...z0],thrown=new Set()
  for(let k=0;k<12;k++)await run(20,null,i=>{if(i%6)return;crews.filter(c=>c.row).forEach((c,j)=>{lo[j]=Math.min(lo[j],c.z);hi[j]=Math.max(hi[j],c.z)})
   const f=ph.boats.fleet.map(b=>b.body.translation());for(const c of crews){f.forEach((q,j)=>{if(j!==c.b)o.meet=Math.min(o.meet,Math.hypot(q.x-c.x,q.z-c.z))});for(const e of [-4,0,4])o.ground=Math.min(o.ground,-ph.boats.deep?.(c.x+e*Math.sin(c.a),c.z+e*Math.cos(c.a))||9);for(const m of c.men)if(Math.hypot(m.p.px-c.x,m.p.pz-c.z)>4||m.p.py<0||m.p.py>1.1)o.lost++}
   for(const p of people)if(p.clip==='net-throw')thrown.add(p.a.id)})
  o.rows=lo.map((l,j)=>+(hi[j]-l).toFixed(1));o.nets=thrown.size;o.meet=+o.meet.toFixed(1);delete o.ground
  s.p.set(150,3,109);ph.place();school.set(school.second);const night=[];school.set(1800);night.push(1800);await run(4);o.night=night[0]??null;o.asleep=people.filter(p=>!p.hid).length;return o});console.log(r)
 if(!r.none){ok(r.on===6&&r.shown>=12,'boats and fishers are there');ok(r.rows.every(v=>v>40),'the boatmen row along the river');ok(r.nets>=3,'nets are thrown');ok(r.meet>4.2,'no boat runs into another');ok(!r.lost,'each stands in his boat');ok(r.asleep===0,'at night nobody is out')}else ok(false,'no river people')}
if(!only||only==='pass'){
 const r=await p.evaluate(async()=>{const {s,ph,school,c}=G,P=G.politics,tr=ph.transport,F=ph.fares,X=-88,Z=100,o=[];school.set(500);let inp={x:0,y:0};const ang=b=>{const q=b.rotation();return Math.acos(Math.max(-1,Math.min(1,1-2*(q.x*q.x+q.z*q.z))))*57.3}
  const step=(t,f)=>{for(let i=0;i<Math.max(1,Math.round(t*60));i++){school.set(500);Object.assign(c.input,{...inp,run:false});f?.();up(1/60,true)}}
  P.settle();s.p.set(X,P.P.W(X,Z).y+.1,Z+1);ph.place();F.off=true;step(1);tr.deliver('easybike',{x:X,y:s.p.y+.05,z:Z},Math.PI/2);for(let i=0;i<20&&!s.riding;i++)step(.5);step(1);const B=tr.cart.body
  for(const dir of [1,-1])for(const off of [2.2,1.7,1.2,.4]){for(const f of [...F.list])F.vanish(f);B.setTranslation({x:X,y:P.P.W(X,Z).y+.05,z:Z},true);B.setRotation({x:0,y:Math.sin(Math.PI/4),z:0,w:Math.cos(Math.PI/4)},true);B.setLinvel({x:0,y:0,z:0},true);B.setAngvel({x:0,y:0,z:0},true);step(.6)
   let f;for(let i=0;i<60&&!(f=F.list[0]);i++)await F.appear('easybike');if(!f){o.push({dir,off,none:true});continue}
   const z=Z+off;f.v.ai.put(X-14*dir,z,dir*Math.PI/2);f.run=(function*(){for(;;)yield})();f.waits=null;f.v.ai.follow([[X-13*dir,z],[X,z],[X+14*dir,z],[X+22*dir,z]],{speed:7});let loose=false,mine=0,his=0;step(7,()=>{loose||=!!f.hit;mine=Math.max(mine,ang(B));his=Math.max(his,ang(f.v.car.body))});o.push({dir,off,loose,mine:mine|0,his:his|0})}
  return o});console.table(r);ok(r.every(q=>!q.none&&!q.loose&&q.mine<30&&q.his<30),'who passes by stays on his wheels')}
await b.close();ok(!errors.length,errors.join('\n'));console.log('life ok')
